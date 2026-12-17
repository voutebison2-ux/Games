from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path
import random
import re
import threading
import time
from typing import Any, Literal

Difficulty = Literal["easy", "medium", "hard"]
Language = Literal["en", "fr", "de"]
LLMStatus = Literal["unloaded", "downloading", "loading", "ready", "fallback"]

DEFAULT_MODEL_NAME = "Qwen3-0.6B-Q4_K_M.gguf"

_LANG_NAMES: dict[Language, str] = {
    "en": "English",
    "fr": "French",
    "de": "German",
}

_THINK_BLOCK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
_UNCLOSED_THINK_RE = re.compile(r"<think>.*$", re.DOTALL | re.IGNORECASE)


@dataclass(frozen=True, slots=True)
class AdmiralPersona:
    """Personality and fallback dialogue for an AI naval commander."""

    name: str
    avatar: str
    style: str
    quips_en: tuple[str, ...]
    quips_fr: tuple[str, ...]
    quips_de: tuple[str, ...]

    def localized_quips(self, lang: Language) -> tuple[str, ...]:
        if lang == "fr":
            return self.quips_fr
        if lang == "de":
            return self.quips_de
        return self.quips_en


ADMIRAL_PERSONAS: tuple[AdmiralPersona, ...] = (
    AdmiralPersona(
        name="Admiral Vance",
        avatar="#38bdf8",
        style="disciplined fleet strategist with crisp naval radio discipline",
        quips_en=(
            "All batteries armed. Show me your formation.",
            "Steady radar sweep—your cruisers cannot hide forever.",
            "Clean salvo. Let us see how your hull holds up.",
        ),
        quips_fr=(
            "Toutes les batteries sont prêtes. Montrez votre formation.",
            "Balayage radar en cours — vos croiseurs ne tiendront pas.",
            "Jolie salve. Voyons si votre coque résiste.",
        ),
        quips_de=(
            "Alle Batterien gefechtsbereit. Zeigen Sie Ihre Formation.",
            "Radar läuft — Ihre Kreuzer bleiben nicht ewig verborgen.",
            "Saubere Salve. Mal sehen, wie Ihr Rumpf hält.",
        ),
    ),
    AdmiralPersona(
        name="Captain Moreau",
        avatar="#a78bfa",
        style="cunning tactical commander who loves feints and flanking salvos",
        quips_en=(
            "My submarines are already beneath your keel.",
            "Careful around the outer sectors, Commander.",
            "You guessed close—almost heard the sonar ping!",
        ),
        quips_fr=(
            "Mes sous-marins sont déjà sous votre quille.",
            "Méfiez-vous des secteurs extérieurs, Commandant.",
            "Tir serré — j'ai presque entendu le sonar !",
        ),
        quips_de=(
            "Meine U-Boote sind bereits unter Ihrem Kiel.",
            "Vorsicht in den äußeren Sektoren, Kommandant.",
            "Knapper Treffer — das Sonar hat fast angeschlagen!",
        ),
    ),
    AdmiralPersona(
        name="Commander Brandt",
        avatar="#f59e0b",
        style="grizzled artillery veteran who speaks in bold maritime metaphors",
        quips_en=(
            "Calibrate rangefinders! No mercy on high seas.",
            "A fine broadside! Keep your damage control ready.",
            "Rough waters ahead for your destroyer.",
        ),
        quips_fr=(
            "Réglez les télémètres ! Sans pitié en haute mer.",
            "Belle bordée ! Préparez vos équipes de réparation.",
            "Mer agitée en vue pour votre destroyer.",
        ),
        quips_de=(
            "Entfernungsmesser kalibrieren! Keine Gnade auf hoher See.",
            "Starke Breitseite! Halten Sie die Leckabwehr bereit.",
            "Raue See voraus für Ihren Zerstörer.",
        ),
    ),
    AdmiralPersona(
        name="Rear Admiral Sato",
        avatar="#10b981",
        style="calm analytical tactician focused on probability grids",
        quips_en=(
            "Grid probability updated. Preparing next salvo.",
            "Interesting scatter pattern. Adjusting targeting matrix.",
            "Good exchange—the sea rewards patience.",
        ),
        quips_fr=(
            "Matrice de probabilité mise à jour. Salve prête.",
            "Schéma de tir intéressant. Ajustement du ciblage.",
            "Bel échange — la mer récompense la patience.",
        ),
        quips_de=(
            "Wahrscheinlichkeitsraster aktualisiert. Nächste Salve bereit.",
            "Interessantes Streumuster. Zielmatrix wird angepasst.",
            "Guter Schlagabtausch — die See belohnt Geduld.",
        ),
    ),
)


def clean_bot_chat(raw_chat: Any) -> str:
    """Normalize optional bot chat line to a concise single-line naval transmission."""
    if not isinstance(raw_chat, str):
        return ""
    text = _THINK_BLOCK_RE.sub("", raw_chat)
    text = _UNCLOSED_THINK_RE.sub("", text)
    text = " ".join(text.strip().strip('"').strip("'").split())
    if not text:
        return ""
    if len(text) > 160:
        text = text[:157].rstrip() + "..."
    return text


def _find_local_gguf() -> Path | None:
    env_path = os.environ.get("BATTLESHIP_MODEL_PATH") or os.environ.get("POKER_MODEL_PATH")
    if env_path and Path(env_path).is_file():
        return Path(env_path)
    base = Path(__file__).resolve().parent.parent
    candidates = [
        base / "models" / DEFAULT_MODEL_NAME,
        base.parent / "poker_arena" / "models" / DEFAULT_MODEL_NAME,
    ]
    for path in candidates:
        if path.is_file():
            return path
    return None


class LocalLLMBotEngine:
    """Thread-safe local 0.6B GGUF responder with clean fallback when offline/unloaded."""

    def __init__(self, *, auto_load: bool = False) -> None:
        self.status: LLMStatus = "fallback"
        self.model_name: str = DEFAULT_MODEL_NAME
        self.error_message: str = ""
        self.inference_count: int = 0
        self.total_latency_ms: int = 0
        self._llm: Any = None
        self._load_lock = threading.Lock()
        self._infer_lock = threading.Lock()

        if auto_load:
            self.start_background_load()

    @property
    def avg_latency_ms(self) -> int:
        if self.inference_count == 0:
            return 0
        return int(round(self.total_latency_ms / self.inference_count))

    def start_background_load(self) -> None:
        thread = threading.Thread(target=self.load_model, name="battleship-llm-loader", daemon=True)
        thread.start()

    def load_model(self) -> bool:
        with self._load_lock:
            if self._llm is not None and self.status == "ready":
                return True
            model_path = _find_local_gguf()
            if model_path is None:
                self.status = "fallback"
                self.error_message = "GGUF model not bundled; using tactical heuristics"
                return False
            try:
                self.status = "loading"
                from llama_cpp import Llama  # type: ignore[import-not-found]

                self._llm = Llama(
                    model_path=str(model_path),
                    n_ctx=1024,
                    n_threads=max(2, min(6, os.cpu_count() or 4)),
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

    def generate_chat_reply(
        self,
        persona: AdmiralPersona,
        recent_chat: list[dict[str, str]],
        battle_summary: str,
        *,
        addressed: bool = False,
        language: Language = "en",
    ) -> str:
        """Generate a short in-character naval radio message via 0.6B LLM or localized fallback."""
        fallback_quips = persona.localized_quips(language)
        if self.status != "ready" or self._llm is None:
            return random.choice(fallback_quips)

        lang_name = _LANG_NAMES.get(language, "English")
        chat_lines = "\n".join(f"{m['sender']}: {m['text']}" for m in recent_chat[-4:]) or "(radio silent)"
        system_prompt = (
            f"You are {persona.name}, a {persona.style} in a Battleship naval match. "
            f"Reply in {lang_name} with ONE short tactical radio sentence (max 20 words). "
            "Never reveal ship coordinates. No markdown or quotes."
        )
        user_prompt = (
            f"Battle state: {battle_summary}\n"
            f"Radio log:\n{chat_lines}\n"
            + ("Someone hailed you directly." if addressed else "Comment briefly on the engagement.")
            + "\n/no_think"
        )
        t0 = time.perf_counter()
        try:
            with self._infer_lock:
                res = self._llm.create_chat_completion(
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    max_tokens=48,
                    temperature=0.72,
                )
            latency_ms = int((time.perf_counter() - t0) * 1000)
            self.inference_count += 1
            self.total_latency_ms += latency_ms
            raw = str(res["choices"][0]["message"]["content"])
            cleaned = clean_bot_chat(raw)
            return cleaned if cleaned else random.choice(fallback_quips)
        except Exception:
            return random.choice(fallback_quips)
