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
from server.uno_engine import ACTIVE_COLORS, ActionType, ActiveColor, LegalActions, UnoCard

Difficulty = Literal["easy", "medium", "hard"]
Language = Literal["en", "fr", "de"]
LLMStatus = Literal["unloaded", "downloading", "loading", "ready", "fallback"]

_THINK_BLOCK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
_UNCLOSED_THINK_RE = re.compile(r"<think>.*$", re.DOTALL | re.IGNORECASE)
_FENCE_RE = re.compile(r"```(?:json)?\s*|\s*```", re.IGNORECASE)
_JSON_OBJ_RE = re.compile(r"\{.*\}", re.DOTALL)


@dataclass(frozen=True, slots=True)
class BotPersona:
    """Personality and baseline style parameters for an AI UNO bot."""

    name: str
    avatar: str
    style: str
    aggression: float
    uno_awareness: float
    quips: tuple[str, ...]


BOT_PERSONAS: tuple[BotPersona, ...] = (
    BotPersona(
        name="Viper",
        avatar="#ef4444",
        style="competitive shark who loves Draw Twos and bold color switches",
        aggression=0.85,
        uno_awareness=0.88,
        quips=(
            "Hope you enjoy drawing cards!",
            "Switching colors—good luck!",
            "Watch that hand size!",
        ),
    ),
    BotPersona(
        name="Professor",
        avatar="#3b82f6",
        style="analytical strategist who tracks colors and card counts carefully",
        aggression=0.60,
        uno_awareness=0.95,
        quips=(
            "Probability favors a color change here.",
            "Keep an eye on the discard pile.",
            "Optimal tempo play.",
        ),
    ),
    BotPersona(
        name="Lucky",
        avatar="#10b981",
        style="cheerful optimist who keeps the UNO table friendly and lively",
        aggression=0.45,
        uno_awareness=0.72,
        quips=(
            "What a wild turn!",
            "Nice play! Keep it rolling!",
            "I think my lucky color is coming up.",
        ),
    ),
    BotPersona(
        name="Shadow",
        avatar="#8b5cf6",
        style="quiet tactician who saves Wild Draw Fours for the endgame",
        aggression=0.70,
        uno_awareness=0.90,
        quips=(
            "You did not see that Skip coming.",
            "Wait until I drop my last card.",
            "Careful with that color.",
        ),
    ),
    BotPersona(
        name="Tank",
        avatar="#f59e0b",
        style="steady player who sheds high-point action cards early",
        aggression=0.55,
        uno_awareness=0.80,
        quips=(
            "Clearing points off my hand.",
            "Solid table tonight.",
            "No rush—one card at a time.",
        ),
    ),
    BotPersona(
        name="Nova",
        avatar="#ec4899",
        style="energetic wildcard who loves Reverse chains and fast rounds",
        aggression=0.88,
        uno_awareness=0.78,
        quips=(
            "Reverse! Back to you!",
            "All gas, no brakes!",
            "Too slow on that UNO call!",
        ),
    ),
    BotPersona(
        name="Ace",
        avatar="#06b6d4",
        style="composed balanced pro with crisp table banter",
        aggression=0.68,
        uno_awareness=0.92,
        quips=(
            "Clean play.",
            "Let us see what color sticks.",
            "Good game so far, everyone.",
        ),
    ),
)


class BotDecisionContext(TypedDict):
    persona: BotPersona
    hand: list[UnoCard]
    top_discard: UnoCard
    active_color: ActiveColor
    direction: Literal[1, -1]
    legal: LegalActions
    next_opponent_cards: int
    opponents_summary: str
    recent_actions: list[str]
    recent_chat: list[dict[str, str]]
    difficulty: Difficulty
    language: Language


class BotDecision(TypedDict):
    action: Literal["play", "draw", "pass"]
    card_id: str | None
    chosen_color: ActiveColor | None
    call_uno: bool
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


def dominant_hand_color(hand: list[UnoCard], exclude_id: str | None = None, fallback: ActiveColor = "red") -> ActiveColor:
    counts: dict[ActiveColor, int] = {"red": 0, "yellow": 0, "green": 0, "blue": 0}
    for c in hand:
        if c.id == exclude_id or c.color == "wild":
            continue
        counts[c.color] += 1
    best_color = max(ACTIVE_COLORS, key=lambda col: counts[col])
    if counts[best_color] == 0:
        return fallback
    return best_color


def heuristic_decision(
    ctx: BotDecisionContext,
    rng: random.Random | None = None,
) -> BotDecision:
    """Smart UNO heuristic decision calibrated to difficulty and persona."""
    r = rng or random.Random()
    legal = ctx["legal"]
    hand = ctx["hand"]
    persona = ctx["persona"]
    diff = ctx["difficulty"]

    playable_ids = set(legal["playable_card_ids"])
    playable_cards = [c for c in hand if c.id in playable_ids]

    uno_prob = {"easy": 0.55, "medium": 0.85, "hard": 0.98}[diff]
    will_call_uno = len(hand) == 2 and bool(playable_cards) and (r.random() < uno_prob)

    if not playable_cards:
        act: Literal["draw", "pass"] = "draw" if legal["can_draw"] else "pass"
        return {
            "action": act,
            "card_id": None,
            "chosen_color": None,
            "call_uno": False,
            "chat": "",
            "source": "heuristic",
            "latency_ms": 0,
        }

    if diff == "easy" and len(playable_cards) > 1:
        chosen = r.choice(playable_cards)
    else:
        next_low = ctx["next_opponent_cards"] <= 2

        def card_score(c: UnoCard) -> tuple[int, int]:
            # Prefer non-wild cards first so wilds are saved for emergencies
            non_wild = 1 if c.color != "wild" else 0
            attack_bonus = 0
            if next_low and c.value in ("draw2", "skip", "reverse", "wild4"):
                attack_bonus = 40
            return (non_wild + (1 if attack_bonus > 0 and c.color != "wild" else 0), attack_bonus + c.points())

        chosen = max(playable_cards, key=card_score)

    chosen_color: ActiveColor | None = None
    if chosen.color == "wild":
        chosen_color = dominant_hand_color(hand, exclude_id=chosen.id, fallback=ctx["active_color"])

    chat = ""
    if (chosen.value in ("draw2", "wild4", "skip") and r.random() < 0.25) or r.random() < 0.07:
        chat = r.choice(persona.quips)

    return {
        "action": "play",
        "card_id": chosen.id,
        "chosen_color": chosen_color,
        "call_uno": will_call_uno,
        "chat": chat,
        "source": "heuristic",
        "latency_ms": 0,
    }


def sanitize_decision(
    parsed: dict[str, Any] | None,
    ctx: BotDecisionContext,
    fallback: BotDecision,
    *,
    latency_ms: int = 0,
) -> BotDecision:
    """Validate and clamp a parsed LLM JSON decision into a strictly legal UNO action."""
    if not parsed:
        return fallback

    legal = ctx["legal"]
    hand_by_id = {c.id: c for c in ctx["hand"]}
    playable_set = set(legal["playable_card_ids"])
    raw_action = str(parsed.get("action", "")).strip().lower()
    chat = clean_bot_chat(parsed.get("chat", ""))

    if raw_action == "draw" and legal["can_draw"]:
        return {
            "action": "draw",
            "card_id": None,
            "chosen_color": None,
            "call_uno": False,
            "chat": chat,
            "source": "llm",
            "latency_ms": latency_ms,
        }

    if raw_action == "pass" and legal["can_pass"]:
        return {
            "action": "pass",
            "card_id": None,
            "chosen_color": None,
            "call_uno": False,
            "chat": chat,
            "source": "llm",
            "latency_ms": latency_ms,
        }

    if raw_action == "play":
        cid = str(parsed.get("card_id", "")).strip()
        if cid not in playable_set:
            # Also allow matching by short_code if LLM returned e.g. "R7"
            for candidate_id in playable_set:
                c_obj = hand_by_id.get(candidate_id)
                if c_obj and c_obj.short_code().lower() == cid.lower():
                    cid = candidate_id
                    break
        if cid not in playable_set:
            return fallback

        card = hand_by_id[cid]
        chosen_color: ActiveColor | None = None
        if card.color == "wild":
            raw_col = str(parsed.get("color") or parsed.get("chosen_color") or "").strip().lower()
            if raw_col in ACTIVE_COLORS:
                chosen_color = raw_col  # type: ignore[assignment]
            else:
                chosen_color = dominant_hand_color(ctx["hand"], exclude_id=cid, fallback=ctx["active_color"])

        call_uno = bool(parsed.get("call_uno", fallback["call_uno"])) if len(ctx["hand"]) == 2 else False
        return {
            "action": "play",
            "card_id": cid,
            "chosen_color": chosen_color,
            "call_uno": call_uno,
            "chat": chat,
            "source": "llm",
            "latency_ms": latency_ms,
        }

    return fallback


class LocalLLMBotEngine:
    """Thread-safe host-PC 0.6B local LLM (Qwen3-0.6B GGUF) engine for UNO bots."""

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
        thread = threading.Thread(target=self.load_sync, name="uno-llm-loader", daemon=True)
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
    ) -> str:
        if self._llm is None or self.status != "ready":
            raise RuntimeError("Local LLM not ready")

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"{user_prompt}\n/no_think"},
        ]

        with self._infer_lock:
            res = self._llm.create_chat_completion(
                messages=messages,
                max_tokens=max_tokens,
                temperature=temperature,
            )
        return str(res["choices"][0]["message"]["content"])

    def decide_action(self, ctx: BotDecisionContext) -> BotDecision:
        """Choose a legal UNO action + optional chat line using the 0.6B local LLM."""
        fallback = heuristic_decision(ctx)
        if self.status != "ready" or self._llm is None:
            return fallback

        legal = ctx["legal"]
        persona = ctx["persona"]
        playable_set = set(legal["playable_card_ids"])
        playable_desc = ", ".join(
            f"{c.id}:{c.short_code()}" for c in ctx["hand"] if c.id in playable_set
        ) or "None"
        hand_desc = ", ".join(f"{c.id}:{c.short_code()}" for c in ctx["hand"])

        lang_label = {"en": "English", "fr": "French", "de": "German"}[ctx["language"]]
        difficulty_hint = {
            "easy": "Play casually.",
            "medium": "Play smart UNO.",
            "hard": "Play sharp tactical UNO.",
        }[ctx["difficulty"]]

        recent_act = "; ".join(ctx["recent_actions"][-4:]) or "None"
        recent_chat_str = (
            " | ".join(f"{m['sender']}: {m['text']}" for m in ctx["recent_chat"][-3:])
            or "None"
        )

        system_prompt = (
            "/no_think\n"
            f"You are {persona.name}, a {persona.style} playing UNO. {difficulty_hint} "
            "Respond ONLY with ONE valid JSON object: "
            '{"action":"play|draw|pass","card_id":"<id or null>","color":"red|yellow|green|blue|null","call_uno":true|false,"chat":"<short witty line in '
            + lang_label
            + ' or empty>"}. '
            "Never reveal your specific hand cards in chat."
        )
        user_prompt = (
            f"Top Discard: {ctx['top_discard'].short_code()} | Active Color: {ctx['active_color']} | "
            f"Direction: {'CW' if ctx['direction'] == 1 else 'CCW'}\n"
            f"Your Hand ({len(ctx['hand'])}): {hand_desc}\n"
            f"Playable: {playable_desc} | CanDraw: {legal['can_draw']} | CanPass: {legal['can_pass']}\n"
            f"Opponents: {ctx['opponents_summary']}\n"
            f"Recent actions: {recent_act}\n"
            f"Recent chat: {recent_chat_str}\n"
            f"Suggested: {fallback['action']} {fallback['card_id'] or ''} {fallback['chosen_color'] or ''}"
        )

        temp = {"easy": 0.65, "medium": 0.35, "hard": 0.2}[ctx["difficulty"]]
        t0 = time.perf_counter()
        try:
            raw = self._chat_complete(
                system_prompt,
                user_prompt,
                max_tokens=110,
                temperature=temp,
            )
            latency_ms = int((time.perf_counter() - t0) * 1000)
            self.inference_count += 1
            self.total_latency_ms += latency_ms
            parsed = strip_thinking_and_extract_json(raw)
            decision = sanitize_decision(parsed, ctx, fallback, latency_ms=latency_ms)
            if decision["chat"]:
                scrubbed = decision["chat"]
                for c in ctx["hand"]:
                    code = c.short_code()
                    if len(code) >= 2:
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

        lang_label = {"en": "English", "fr": "French", "de": "German"}[language]
        chat_lines = "\n".join(f"{m['sender']}: {m['text']}" for m in recent_chat[-5:]) or "(table quiet)"
        system_prompt = (
            f"You are {persona.name}, a {persona.style} at a friendly UNO table. "
            f"Reply in {lang_label} with ONE short natural sentence (max 18 words). No markdown, no quotes."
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
                temperature=0.75,
            )
            latency_ms = int((time.perf_counter() - t0) * 1000)
            self.inference_count += 1
            self.total_latency_ms += latency_ms
            cleaned = clean_bot_chat(raw)
            return cleaned if cleaned else random.choice(persona.quips)
        except Exception:
            return random.choice(persona.quips)
