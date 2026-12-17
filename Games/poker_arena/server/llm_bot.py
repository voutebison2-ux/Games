from __future__ import annotations

from dataclasses import dataclass
import json
import os
from pathlib import Path
import random
import re
import threading
import time
from typing import Any, Literal, TypedDict

from server.download_model import DEFAULT_MODEL_NAME, ensure_model
from server.poker_engine import ActionType, GamePhase, LegalActions

Difficulty = Literal["easy", "medium", "hard"]
Language = Literal["en", "fr", "de"]
LLMStatus = Literal["unloaded", "downloading", "loading", "ready", "fallback"]

_LANG_NAMES: dict[Language, str] = {
    "en": "English",
    "fr": "French",
    "de": "German",
}

_THINK_BLOCK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
_UNCLOSED_THINK_RE = re.compile(r"<think>.*$", re.DOTALL | re.IGNORECASE)
_FENCE_RE = re.compile(r"```(?:json)?\s*|\s*```", re.IGNORECASE)
_JSON_OBJ_RE = re.compile(r"\{.*\}", re.DOTALL)


@dataclass(frozen=True, slots=True)
class BotPersona:
    """Personality and baseline style parameters for an AI poker bot."""

    name: str
    avatar: str
    style: str
    aggression: float
    tightness: float
    bluff_freq: float
    quips: tuple[str, ...]


BOT_PERSONAS: tuple[BotPersona, ...] = (
    BotPersona(
        name="Viper",
        avatar="#ef4444",
        style="loose-aggressive shark who loves pressure and playful trash talk",
        aggression=0.82,
        tightness=0.35,
        bluff_freq=0.28,
        quips=(
            "Hope you brought extra chips for that call.",
            "Too cheap to fold, too scared to raise?",
            "Pressure makes diamonds—or busts.",
        ),
    ),
    BotPersona(
        name="Professor",
        avatar="#3b82f6",
        style="tight-analytical mathematician who speaks calmly about odds",
        aggression=0.55,
        tightness=0.72,
        bluff_freq=0.10,
        quips=(
            "Pot odds dictate the discipline here.",
            "Interesting sizing. Let us calculate.",
            "Patience outperforms impulse over enough hands.",
        ),
    ),
    BotPersona(
        name="Lucky",
        avatar="#10b981",
        style="cheerful optimist who chases draws and keeps the table upbeat",
        aggression=0.45,
        tightness=0.28,
        bluff_freq=0.15,
        quips=(
            "I have a good feeling about the river!",
            "Nice hand! Always fun playing with you all.",
            "One outer? That sounds like my kind of odds.",
        ),
    ),
    BotPersona(
        name="Shadow",
        avatar="#8b5cf6",
        style="mysterious slow-player who sets traps and hides strength",
        aggression=0.68,
        tightness=0.58,
        bluff_freq=0.24,
        quips=(
            "You sure you want to look under this rock?",
            "Quiet tables hide the sharpest teeth.",
            "Read the silence, not the bet.",
        ),
    ),
    BotPersona(
        name="Tank",
        avatar="#f59e0b",
        style="stoic rock who folds junk and bets big only with monsters",
        aggression=0.50,
        tightness=0.80,
        bluff_freq=0.06,
        quips=(
            "Waiting for a real spot.",
            "No rush. Chips do not expire.",
            "Solid table tonight.",
        ),
    ),
    BotPersona(
        name="Nova",
        avatar="#ec4899",
        style="fearless high-roller who loves big pots and bold raises",
        aggression=0.88,
        tightness=0.42,
        bluff_freq=0.30,
        quips=(
            "Let us play for real stacks!",
            "Small bets put me to sleep.",
            "All gas, no brakes on this flop.",
        ),
    ),
    BotPersona(
        name="Ace",
        avatar="#06b6d4",
        style="composed balanced pro with crisp table banter",
        aggression=0.65,
        tightness=0.60,
        bluff_freq=0.18,
        quips=(
            "Clean line. Let us see what hits.",
            "Respectable raise—keep me honest.",
            "Good game so far, everyone.",
        ),
    ),
)


class BotDecisionContext(TypedDict):
    persona: BotPersona
    phase: GamePhase
    hole_cards: list[str]
    community_cards: list[str]
    hand_label: str
    hand_strength: float
    pot: int
    chips: int
    street_bet: int
    legal: LegalActions
    opponents_summary: str
    recent_actions: list[str]
    recent_chat: list[dict[str, str]]
    difficulty: Difficulty
    language: Language


class BotDecision(TypedDict):
    action: ActionType
    amount: int | None
    chat: str
    source: Literal["llm", "heuristic"]
    latency_ms: int


def strip_thinking_and_extract_json(raw: str) -> dict[str, Any] | None:
    """Strip Qwen3 <think> blocks and markdown fences, then parse the first JSON object."""
    cleaned = _THINK_BLOCK_RE.sub("", raw)
    cleaned = _UNCLOSED_THINK_RE.sub("", cleaned)
    cleaned = _FENCE_RE.sub("", cleaned).strip()

    match = _JSON_OBJ_RE.search(cleaned)
    if match is None:
        return None
    candidate = match.group(0)
    try:
        parsed = json.loads(candidate)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def clean_bot_chat(raw_chat: Any) -> str:
    """Normalize optional bot chat line to a concise single-line table comment."""
    if not isinstance(raw_chat, str):
        return ""
    text = _THINK_BLOCK_RE.sub("", raw_chat)
    text = _UNCLOSED_THINK_RE.sub("", text)
    text = " ".join(text.strip().strip('"').strip("'").split())
    if not text:
        return ""
    lowered = text.lower()
    if lowered in {"none", "null", "n/a", "no", "silent", "nothing", "-"}:
        return ""
    if len(text) > 140:
        text = text[:137].rstrip() + "..."
    return text


def sanitize_decision(
    parsed: dict[str, Any] | None,
    legal: LegalActions,
    fallback: BotDecision,
    *,
    latency_ms: int = 0,
) -> BotDecision:
    """Validate and clamp a parsed LLM JSON decision into a strictly legal poker action."""
    if not parsed:
        return fallback

    raw_action = str(parsed.get("action", "")).strip().lower()
    action_aliases: dict[str, ActionType] = {
        "fold": "fold",
        "check": "check",
        "call": "call",
        "bet": "raise",
        "raise": "raise",
        "all_in": "all_in",
        "all-in": "all_in",
        "allin": "all_in",
    }
    mapped = action_aliases.get(raw_action)
    if mapped is None:
        return fallback

    chat = clean_bot_chat(parsed.get("chat", ""))

    # Enforce game legality invariants
    if mapped == "fold" and legal["can_check"]:
        mapped = "check"
    elif mapped == "check" and not legal["can_check"]:
        mapped = "call" if fallback["action"] != "fold" else "fold"
    elif mapped == "call" and legal["can_check"]:
        mapped = "check"
    elif mapped in ("raise", "all_in") and not legal["can_raise"]:
        mapped = "check" if legal["can_check"] else "call"

    amount: int | None = None
    if mapped == "all_in":
        amount = legal["max_raise_to"]
    elif mapped == "raise":
        raw_amount = parsed.get("amount")
        if isinstance(raw_amount, (int, float)) and not isinstance(raw_amount, bool):
            val = int(round(raw_amount))
        else:
            val = legal["min_raise_to"]
        val = max(legal["min_raise_to"], min(legal["max_raise_to"], val))
        amount = val

    return {
        "action": mapped,
        "amount": amount,
        "chat": chat,
        "source": "llm",
        "latency_ms": latency_ms,
    }


def heuristic_decision(
    ctx: BotDecisionContext,
    rng: random.Random | None = None,
) -> BotDecision:
    """Deterministic/stochastic baseline poker AI calibrated to difficulty and persona."""
    r = rng or random.Random()
    persona = ctx["persona"]
    legal = ctx["legal"]
    strength = ctx["hand_strength"]
    pot = max(1, ctx["pot"])
    call_amt = legal["call_amount"]
    pot_odds = call_amt / float(pot + call_amt) if call_amt > 0 else 0.0

    # Difficulty adjustments
    diff = ctx["difficulty"]
    action: ActionType
    amount: int | None = None

    if diff == "easy":
        # Loose-passive: calls wide, rarely bluffs or sizes optimally
        effective = max(0.05, min(0.99, strength + r.uniform(-0.20, 0.20)))
        if legal["can_check"]:
            if effective >= 0.80 and legal["can_raise"] and r.random() < 0.45:
                action = "raise"
                amount = legal["min_raise_to"]
            else:
                action = "check"
        elif effective >= 0.86 and legal["can_raise"] and r.random() < 0.35:
            action = "raise"
            amount = legal["min_raise_to"]
        elif effective >= 0.24 or call_amt <= max(40, int(pot * 0.45)):
            action = "call"
        else:
            action = "fold"
    elif diff == "hard":
        # Tight-sharp: strict pot odds, proportional value sizing, selective semi-bluffs
        effective = max(
            0.05,
            min(0.99, strength + r.uniform(-0.04, 0.04) + (persona.aggression - 0.55) * 0.05),
        )
        bluff_chance = persona.bluff_freq * 0.55
        if legal["can_check"]:
            if effective >= 0.66 - persona.aggression * 0.10 and legal["can_raise"]:
                action = "raise"
                factor = 0.78 if effective >= 0.85 else 0.60
                target = legal["current_bet"] + max(
                    legal["min_raise_to"] - legal["current_bet"],
                    int(pot * factor),
                )
                amount = max(legal["min_raise_to"], min(legal["max_raise_to"], target))
            elif effective < 0.34 and legal["can_raise"] and r.random() < bluff_chance:
                action = "raise"
                target = legal["current_bet"] + max(
                    legal["min_raise_to"] - legal["current_bet"],
                    int(pot * 0.55),
                )
                amount = max(legal["min_raise_to"], min(legal["max_raise_to"], target))
            else:
                action = "check"
        else:
            required_strength = min(0.84, pot_odds + 0.08 + persona.tightness * 0.08)
            if effective >= 0.82 and legal["can_raise"] and r.random() < 0.82:
                action = "raise"
                target = legal["min_raise_to"] + int(pot * 0.65)
                amount = max(legal["min_raise_to"], min(legal["max_raise_to"], target))
            elif effective >= required_strength:
                action = "call"
            elif (
                legal["can_raise"]
                and 0.44 <= effective <= 0.58
                and r.random() < bluff_chance * 0.35
                and ctx["chips"] > call_amt * 3
            ):
                action = "raise"
                amount = legal["min_raise_to"]
            else:
                action = "fold"
    else:
        # Medium: balanced ABC poker
        effective = max(0.05, min(0.99, strength + r.uniform(-0.09, 0.09)))
        bluff_chance = persona.bluff_freq * 0.65
        tight_threshold = 0.25 + persona.tightness * 0.22
        raise_threshold = 0.70 - persona.aggression * 0.10

        if legal["can_check"]:
            should_bet = effective >= raise_threshold or (r.random() < bluff_chance and legal["can_raise"])
            if should_bet and legal["can_raise"]:
                action = "raise"
                target = legal["current_bet"] + max(
                    legal["min_raise_to"] - legal["current_bet"],
                    int(pot * r.uniform(0.45, 0.80)),
                )
                amount = max(legal["min_raise_to"], min(legal["max_raise_to"], target))
            else:
                action = "check"
        else:
            required_strength = max(tight_threshold * 0.65, pot_odds + 0.14)
            if effective >= raise_threshold + 0.08 and legal["can_raise"] and r.random() < (0.45 + persona.aggression * 0.35):
                action = "raise"
                target = legal["min_raise_to"] + int(pot * r.uniform(0.35, 0.75))
                amount = max(legal["min_raise_to"], min(legal["max_raise_to"], target))
            elif effective >= required_strength or (call_amt <= max(20, int(pot * 0.15)) and effective >= 0.26):
                action = "call"
            elif legal["can_raise"] and r.random() < bluff_chance * 0.35 and ctx["chips"] > call_amt * 3:
                action = "raise"
                amount = legal["min_raise_to"]
            else:
                action = "fold"

    chat = ""
    if (action == "raise" and r.random() < 0.22) or r.random() < 0.08:
        chat = r.choice(persona.quips)

    return {
        "action": action,
        "amount": amount,
        "chat": chat,
        "source": "heuristic",
        "latency_ms": 0,
    }


class LocalLLMBotEngine:
    """Thread-safe host-PC 0.6B local LLM (Qwen3-0.6B GGUF) engine for poker bots."""

    def __init__(
        self,
        model_path: Path | None = None,
        *,
        auto_load: bool = True,
    ) -> None:
        self.model_path = model_path
        self.model_name: str = DEFAULT_MODEL_NAME
        self.status: LLMStatus = "unloaded"
        self.error_message: str = ""
        self.inference_count: int = 0
        self.total_latency_ms: int = 0
        self._llm: Any = None
        self._infer_lock = threading.Lock()
        self._load_lock = threading.Lock()

        if auto_load:
            self.load_async()

    @property
    def avg_latency_ms(self) -> int:
        if self.inference_count == 0:
            return 0
        return int(round(self.total_latency_ms / self.inference_count))

    def load_async(self) -> None:
        thread = threading.Thread(target=self.load_sync, name="llm-loader", daemon=True)
        thread.start()

    def load_sync(self) -> bool:
        with self._load_lock:
            if self.status == "ready" and self._llm is not None:
                return True
            try:
                self.status = "downloading"
                resolved = ensure_model(self.model_path)
                self.model_name = resolved.name
                self.status = "loading"

                from llama_cpp import Llama

                threads = max(2, min(8, (os.cpu_count() or 4) // 2))
                self._llm = Llama(
                    model_path=str(resolved),
                    n_ctx=1024,
                    n_threads=threads,
                    verbose=False,
                )
                self.status = "ready"
                self.error_message = ""
                return True
            except Exception as exc:
                self.status = "fallback"
                self.error_message = str(exc)
                self._llm = None
                return False

    def _chat_complete(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        max_tokens: int,
        temperature: float,
        json_mode: bool,
    ) -> str:
        if self._llm is None or self.status != "ready":
            raise RuntimeError("Local LLM not ready")

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"{user_prompt}\n/no_think"},
        ]

        with self._infer_lock:
            if json_mode:
                try:
                    res = self._llm.create_chat_completion(
                        messages=messages,
                        max_tokens=max_tokens,
                        temperature=temperature,
                        response_format={"type": "json_object"},
                    )
                except Exception:
                    res = self._llm.create_chat_completion(
                        messages=messages,
                        max_tokens=max_tokens,
                        temperature=temperature,
                    )
            else:
                res = self._llm.create_chat_completion(
                    messages=messages,
                    max_tokens=max_tokens,
                    temperature=temperature,
                )
        return str(res["choices"][0]["message"]["content"])

    def decide_action(self, ctx: BotDecisionContext) -> BotDecision:
        """Choose a legal poker action + optional chat line using the 0.6B local LLM."""
        fallback = heuristic_decision(ctx)
        if self.status != "ready" or self._llm is None:
            return fallback

        legal = ctx["legal"]
        persona = ctx["persona"]
        allowed_parts: list[str] = []
        if legal["can_fold"]:
            allowed_parts.append("fold")
        if legal["can_check"]:
            allowed_parts.append("check")
        if legal["call_amount"] > 0:
            allowed_parts.append(f"call ({legal['call_amount']})")
        if legal["can_raise"]:
            allowed_parts.append(f"raise ({legal['min_raise_to']}..{legal['max_raise_to']})")
            allowed_parts.append(f"all_in ({legal['max_raise_to']})")

        difficulty_hint = {
            "easy": "Play casually and make occasional loose calls.",
            "medium": "Play balanced Texas Hold'em respecting pot odds.",
            "hard": "Play sharp, disciplined, opportunistic Texas Hold'em.",
        }[ctx["difficulty"]]

        recent_act = "; ".join(ctx["recent_actions"][-4:]) or "None"
        recent_chat_str = (
            " | ".join(f"{m['sender']}: {m['text']}" for m in ctx["recent_chat"][-3:])
            or "None"
        )
        pot_odds_pct = int(
            round((legal["call_amount"] / float(max(1, legal["pot_size"] + legal["call_amount"]))) * 100)
        )

        lang: Language = ctx.get("language", "en")
        lang_name = _LANG_NAMES.get(lang, "English")
        system_prompt = (
            "/no_think\n"
            f"You are {persona.name}, a {persona.style} playing No-Limit Texas Hold'em. "
            f"{difficulty_hint} "
            "Respond ONLY with ONE valid JSON object: "
            '{"action":"fold|check|call|raise|all_in","amount":<int or null>,"chat":"<short witty line in '
            + lang_name
            + ' or empty string>"}. '
            "Never reveal your hole card codes in chat."
        )
        user_prompt = (
            f"Street: {ctx['phase']} | Hole: {' '.join(ctx['hole_cards'])} | "
            f"Board: {' '.join(ctx['community_cards']) or 'None'}\n"
            f"Hand: {ctx['hand_label']} (strength {int(ctx['hand_strength'] * 100)}/100)\n"
            f"Stack: {ctx['chips']} | Pot: {legal['pot_size']} | ToCall: {legal['call_amount']} (pot odds {pot_odds_pct}%)\n"
            f"Allowed: {', '.join(allowed_parts)}\n"
            f"Opponents: {ctx['opponents_summary']}\n"
            f"Recent actions: {recent_act}\n"
            f"Recent chat: {recent_chat_str}\n"
            f"Suggested baseline: {fallback['action']}"
            + (f" {fallback['amount']}" if fallback["amount"] is not None else "")
        )

        temp = {"easy": 0.65, "medium": 0.38, "hard": 0.22}[ctx["difficulty"]]
        t0 = time.perf_counter()
        try:
            raw = self._chat_complete(
                system_prompt,
                user_prompt,
                max_tokens=110,
                temperature=temp,
                json_mode=False,
            )
            latency_ms = int((time.perf_counter() - t0) * 1000)
            self.inference_count += 1
            self.total_latency_ms += latency_ms
            parsed = strip_thinking_and_extract_json(raw)
            decision = sanitize_decision(parsed, legal, fallback, latency_ms=latency_ms)
            if ctx["difficulty"] == "hard":
                if decision["action"] == "fold" and ctx["hand_strength"] >= 0.84:
                    decision["action"] = "raise" if legal["can_raise"] else "call"
                    decision["amount"] = legal["min_raise_to"] if legal["can_raise"] else None
                elif (
                    decision["action"] == "call"
                    and ctx["hand_strength"] < 0.22
                    and legal["call_amount"] > max(1, ctx["pot"]) * 0.35
                    and legal["can_fold"]
                ):
                    decision["action"] = "fold"
                    decision["amount"] = None
            if decision["chat"]:
                scrubbed = decision["chat"]
                for code in ctx["hole_cards"]:
                    if len(code) == 2:
                        scrubbed = re.sub(rf"\b{re.escape(code)}\b", "**", scrubbed, flags=re.IGNORECASE)
                decision["chat"] = scrubbed
            return decision
        except Exception:
            return fallback

    def generate_chat_reply(
        self,
        persona: BotPersona,
        recent_chat: list[dict[str, str]],
        table_summary: str,
        *,
        addressed: bool = False,
        language: Language = "en",
    ) -> str:
        """Generate a short in-character table chat reply via the 0.6B local LLM."""
        if self.status != "ready" or self._llm is None:
            return random.choice(persona.quips)

        lang_name = _LANG_NAMES.get(language, "English")
        chat_lines = "\n".join(f"{m['sender']}: {m['text']}" for m in recent_chat[-5:]) or "(table quiet)"
        system_prompt = (
            f"You are {persona.name}, a {persona.style} at a friendly poker table. "
            f"Reply in {lang_name} with ONE short, natural sentence (max 20 words). No markdown, no quotes, no role labels."
        )
        user_prompt = (
            f"Table: {table_summary}\n"
            f"Recent chat:\n{chat_lines}\n"
            + ("Someone addressed you directly." if addressed else "Chime in naturally.")
        )
        t0 = time.perf_counter()
        try:
            raw = self._chat_complete(
                system_prompt,
                user_prompt,
                max_tokens=48,
                temperature=0.78,
                json_mode=False,
            )
            latency_ms = int((time.perf_counter() - t0) * 1000)
            self.inference_count += 1
            self.total_latency_ms += latency_ms
            cleaned = clean_bot_chat(raw)
            return cleaned if cleaned else random.choice(persona.quips)
        except Exception:
            return random.choice(persona.quips)
