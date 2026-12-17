from __future__ import annotations

from collections import deque
from dataclasses import asdict, dataclass
import queue
import random
import re
import threading
import time
from typing import Any, Literal, TypedDict
import uuid

from server.battleship_engine import (
    BattleshipMatch,
    Difficulty,
    Orientation,
    choose_ai_shot,
)
from server.llm_bot import (
    ADMIRAL_PERSONAS,
    AdmiralPersona,
    Language,
    LocalLLMBotEngine,
)

HUMAN_TURN_TIMEOUT_SECONDS = 45.0
BOT_ACTION_DELAY_SECONDS = 0.55
BOT_CHAT_COOLDOWN_SECONDS = 8.0

_ROOM_ID_RE = re.compile(r"[^A-Za-z0-9_-]+")


class BotSettings(TypedDict):
    bots_enabled: bool
    bot_difficulty: Difficulty


@dataclass(slots=True)
class ChatMessage:
    """Single fleet radio or system event message."""

    id: str
    sender: str
    sender_id: str
    is_bot: bool
    avatar: str
    text: str
    timestamp: float
    kind: Literal["chat", "system"] = "chat"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def sanitize_room_id(raw: str | None) -> str:
    cleaned = _ROOM_ID_RE.sub("-", (raw or "").strip()).strip("-")
    if not cleaned:
        return "COOP-MAIN"
    return cleaned[:32]


def _pick_avatar_color(name: str) -> str:
    palette = ("#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fbbf24", "#f472b6", "#22d3ee")
    idx = sum(ord(ch) for ch in name) % len(palette)
    return palette[idx]


class BattleshipRoom:
    """Thread-safe multiplayer Battleship room managing match state, AI Admiral, chat, and SSE."""

    def __init__(
        self,
        room_id: str,
        llm_engine: LocalLLMBotEngine,
        *,
        auto_schedule_bots: bool = True,
    ) -> None:
        self.room_id = room_id
        self.llm_engine = llm_engine
        self.auto_schedule_bots = auto_schedule_bots
        self.match = BattleshipMatch(room_id)
        self._lock = threading.RLock()

        self.settings: BotSettings = {
            "bots_enabled": True,
            "bot_difficulty": "medium",
        }
        self.language: Language = "en"
        self._bot_personas: dict[str, AdmiralPersona] = {}
        self._chat_history: deque[ChatMessage] = deque(maxlen=120)
        self._subscribers: dict[str, list[queue.Queue[tuple[str, dict[str, Any]]]]] = {}

        self._thinking_bot_id: str | None = None
        self._typing_bot_name: str | None = None
        self._scheduled_turn_key: tuple[int, int] | None = None
        self._turn_deadline: float | None = None
        self._last_bot_chat_ts: float = 0.0
        self._closed = False

    def close(self) -> None:
        with self._lock:
            self._closed = True

    def summary(self) -> dict[str, Any]:
        with self._lock:
            humans = sum(1 for p in self.match.players if not p.is_bot)
            bots = sum(1 for p in self.match.players if p.is_bot)
            return {
                "room_id": self.room_id,
                "players": len(self.match.players),
                "humans": humans,
                "bots": bots,
                "max_players": 2,
                "phase": self.match.phase,
                "match_number": self.match.match_number,
            }

    def _turn_seconds_left(self) -> int | None:
        if self.match.phase != "battle" or self._turn_deadline is None:
            return None
        return max(0, int(round(self._turn_deadline - time.monotonic())))

    def _sync_bots_locked(self) -> None:
        """Ensure an AI Admiral fills slot 2 when bots_enabled is True and only 1 human is present."""
        humans = [p for p in self.match.players if not p.is_bot]
        bots = [p for p in self.match.players if p.is_bot]

        if not self.settings["bots_enabled"] or len(humans) >= 2 or len(humans) == 0:
            for b in bots:
                self.match.remove_player(b.player_id)
                self._bot_personas.pop(b.player_id, None)
            return

        if not bots and len(self.match.players) < 2:
            persona = ADMIRAL_PERSONAS[0]
            bot_id = f"bot_{uuid.uuid4().hex[:8]}"
            self._bot_personas[bot_id] = persona
            self.match.add_player(
                bot_id,
                persona.name,
                persona.avatar,
                is_bot=True,
                persona=persona.style,
            )

        self._ensure_bots_ready_locked()

    def _ensure_bots_ready_locked(self) -> None:
        if self.match.phase != "placement":
            return
        for p in self.match.players:
            if p.is_bot and not p.ready:
                self.match.randomize_fleet(p.player_id)
                self.match.set_ready(p.player_id)

    def _broadcast_locked(self, event_name: str, payload_fn: Any) -> None:
        for viewer_id, queues in list(self._subscribers.items()):
            payload = payload_fn(viewer_id)
            for q in list(queues):
                try:
                    q.put_nowait((event_name, payload))
                except queue.Full:
                    pass

    def _broadcast_state_locked(self) -> None:
        secs = self._turn_seconds_left()
        thinking = self._thinking_bot_id
        settings_copy = dict(self.settings)

        def make_payload(viewer_id: str) -> dict[str, Any]:
            pid = None if viewer_id == "spectator" else viewer_id
            return {
                "state": self.match.to_view(
                    pid,
                    turn_seconds_left=secs,
                    thinking_bot_id=thinking,
                ),
                "settings": settings_copy,
            }

        self._broadcast_locked("state", make_payload)
        self._maybe_schedule_bot_turn_locked()

    def _broadcast_chat_locked(self, msg: ChatMessage) -> None:
        data = msg.to_dict()
        self._broadcast_locked("chat", lambda _vid: data)

    def _broadcast_typing_locked(self, bot_name: str | None) -> None:
        self._typing_bot_name = bot_name
        payload = {"typing_bot": bot_name}
        self._broadcast_locked("typing", lambda _vid: payload)

    def _push_system_chat_locked(self, text: str) -> None:
        msg = ChatMessage(
            id=uuid.uuid4().hex[:10],
            sender="Command",
            sender_id="system",
            is_bot=False,
            avatar="#64748b",
            text=text,
            timestamp=time.time(),
            kind="system",
        )
        self._chat_history.append(msg)
        self._broadcast_chat_locked(msg)

    def _update_turn_deadline_locked(self) -> None:
        if self.match.phase != "battle" or self.match.current_turn_player_id is None:
            self._turn_deadline = None
            return
        actor = self.match.get_player(self.match.current_turn_player_id)
        if actor is not None and not actor.is_bot:
            self._turn_deadline = time.monotonic() + HUMAN_TURN_TIMEOUT_SECONDS
        else:
            self._turn_deadline = None

    def _maybe_schedule_bot_turn_locked(self) -> None:
        if self._closed or not self.auto_schedule_bots:
            return
        if self.match.phase != "battle" or self.match.current_turn_player_id is None:
            self._scheduled_turn_key = None
            return
        actor = self.match.get_player(self.match.current_turn_player_id)
        if actor is None or not actor.is_bot:
            self._scheduled_turn_key = None
            return
        key = (self.match.match_number, self.match.turn_seq)
        if self._scheduled_turn_key == key:
            return
        self._scheduled_turn_key = key
        self._thinking_bot_id = actor.player_id
        bot_id = actor.player_id

        t = threading.Timer(BOT_ACTION_DELAY_SECONDS, self._run_bot_turn, args=(bot_id, key))
        t.daemon = True
        t.start()

    def _run_bot_turn(self, bot_id: str, expected_key: tuple[int, int]) -> None:
        with self._lock:
            if self._closed or self.match.phase != "battle":
                self._thinking_bot_id = None
                return
            if (self.match.match_number, self.match.turn_seq) != expected_key:
                return
            if self.match.current_turn_player_id != bot_id:
                return
            defender = self.match.opponent_of(bot_id)
            if defender is None:
                self._thinking_bot_id = None
                return
            shot_map = self.match.enemy_shot_map(bot_id)
            remaining_lengths = [s.length for s in defender.ships.values() if not s.is_sunk()]
            difficulty = self.settings["bot_difficulty"]

        row, col = choose_ai_shot(shot_map, remaining_lengths, difficulty)

        chat_line = ""
        persona: AdmiralPersona | None = None
        should_chat = False
        battle_summary = ""
        recent_chat_dicts: list[dict[str, str]] = []
        lang: Language = "en"

        with self._lock:
            if self._closed or self.match.phase != "battle":
                self._thinking_bot_id = None
                return
            if (self.match.match_number, self.match.turn_seq) != expected_key:
                return
            res = self.match.fire_shot(bot_id, row, col)
            self._thinking_bot_id = None
            self._update_turn_deadline_locked()
            self._broadcast_state_locked()

            now = time.monotonic()
            if res.get("ok") and (res.get("sunk_ship") or now - self._last_bot_chat_ts >= BOT_CHAT_COOLDOWN_SECONDS and random.random() < 0.28):
                persona = self._bot_personas.get(bot_id)
                if persona is not None:
                    should_chat = True
                    self._last_bot_chat_ts = now
                    lang = self.language
                    battle_summary = f"Shot {res.get('result')}; sunk={res.get('sunk_ship')}; phase={self.match.phase}"
                    recent_chat_dicts = [
                        {"sender": m.sender, "text": m.text}
                        for m in list(self._chat_history)[-4:]
                    ]

        if should_chat and persona is not None:
            chat_line = self.llm_engine.generate_chat_reply(
                persona,
                recent_chat_dicts,
                battle_summary,
                addressed=False,
                language=lang,
            )
            if chat_line:
                with self._lock:
                    if not self._closed:
                        msg = ChatMessage(
                            id=uuid.uuid4().hex[:10],
                            sender=persona.name,
                            sender_id=bot_id,
                            is_bot=True,
                            avatar=persona.avatar,
                            text=chat_line,
                            timestamp=time.time(),
                        )
                        self._chat_history.append(msg)
                        self._broadcast_chat_locked(msg)

    def join_human(
        self,
        *,
        name: str,
        avatar: str = "",
        player_id: str | None = None,
        initial_settings: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            if initial_settings and not any(not p.is_bot for p in self.match.players):
                self._apply_settings_locked(initial_settings)

            clean_name = (name or "Player").strip()[:24] or "Player"
            pid = (player_id or "").strip() or f"p_{uuid.uuid4().hex[:10]}"
            clean_avatar = avatar.strip() or _pick_avatar_color(clean_name)

            existing = self.match.get_player(pid)
            if existing is None and len([p for p in self.match.players if not p.is_bot]) >= 2:
                raise ValueError("Room already has 2 human players")

            if existing is None:
                # Evict bot if a second human joins
                bots = [p for p in self.match.players if p.is_bot]
                if len(self.match.players) >= 2 and bots:
                    for b in bots:
                        self.match.remove_player(b.player_id)
                        self._bot_personas.pop(b.player_id, None)

            self.match.add_player(pid, clean_name, clean_avatar, is_bot=False)
            self._sync_bots_locked()
            self._update_turn_deadline_locked()
            self._push_system_chat_locked(f"{clean_name} joined {self.room_id}.")
            self._broadcast_state_locked()
            return self.get_snapshot(pid) | {"player_id": pid}

    def leave_human(self, player_id: str) -> bool:
        with self._lock:
            player = self.match.get_player(player_id)
            if player is None:
                return False
            name = player.name
            removed = self.match.remove_player(player_id)
            if removed:
                self._sync_bots_locked()
                self._update_turn_deadline_locked()
                self._push_system_chat_locked(f"{name} left {self.room_id}.")
                self._broadcast_state_locked()
            return removed

    def place_ship(
        self,
        player_id: str,
        *,
        mode: str,
        ship_id: str = "",
        row: int = 0,
        col: int = 0,
        orientation: Orientation = "H",
    ) -> dict[str, Any]:
        with self._lock:
            if mode == "randomize":
                ok, err = self.match.randomize_fleet(player_id)
            elif mode == "clear":
                ok, err = self.match.clear_ships(player_id)
            else:
                ok, err = self.match.place_ship(player_id, ship_id, row, col, orientation)
            if not ok:
                return {"ok": False, "error": err}
            self._broadcast_state_locked()
            return {"ok": True, "state": self.match.to_view(player_id)}

    def set_ready(self, player_id: str) -> dict[str, Any]:
        with self._lock:
            self._ensure_bots_ready_locked()
            ok, err = self.match.set_ready(player_id)
            if not ok:
                return {"ok": False, "error": err}
            self._update_turn_deadline_locked()
            self._broadcast_state_locked()
            return {"ok": True, "state": self.match.to_view(player_id)}

    def fire_shot(self, player_id: str, row: int, col: int) -> dict[str, Any]:
        with self._lock:
            res = self.match.fire_shot(player_id, row, col)
            if not res.get("ok"):
                return res
            self._update_turn_deadline_locked()
            self._broadcast_state_locked()
            return {
                **res,
                "state": self.match.to_view(
                    player_id,
                    turn_seconds_left=self._turn_seconds_left(),
                    thinking_bot_id=self._thinking_bot_id,
                ),
            }

    def rematch(self) -> tuple[bool, str]:
        with self._lock:
            ok, err = self.match.reset_for_rematch()
            if ok:
                self._sync_bots_locked()
                self._update_turn_deadline_locked()
                self._broadcast_state_locked()
            return ok, err

    def handle_chat(self, player_id: str, raw_text: str) -> tuple[bool, ChatMessage | str]:
        text = " ".join((raw_text or "").strip().split())
        if not text:
            return False, "Empty message"
        if len(text) > 220:
            text = text[:217] + "..."

        bot_target: tuple[str, AdmiralPersona] | None = None
        recent_dicts: list[dict[str, str]] = []
        battle_summary = ""
        lang: Language = "en"

        with self._lock:
            player = self.match.get_player(player_id)
            if player is None:
                return False, "Player not in room"
            msg = ChatMessage(
                id=uuid.uuid4().hex[:10],
                sender=player.name,
                sender_id=player.player_id,
                is_bot=False,
                avatar=player.avatar,
                text=text,
                timestamp=time.time(),
            )
            self._chat_history.append(msg)
            self._broadcast_chat_locked(msg)

            bots = [p for p in self.match.players if p.is_bot]
            if bots and (time.monotonic() - self._last_bot_chat_ts >= 3.0):
                b = bots[0]
                persona = self._bot_personas.get(b.player_id)
                if persona is not None:
                    self._last_bot_chat_ts = time.monotonic()
                    bot_target = (b.player_id, persona)
                    lang = self.language
                    battle_summary = f"phase={self.match.phase}, match={self.match.match_number}"
                    recent_dicts = [
                        {"sender": m.sender, "text": m.text}
                        for m in list(self._chat_history)[-5:]
                    ]

        if bot_target is not None:
            bid, persona = bot_target
            threading.Thread(
                target=self._send_bot_chat_reply,
                args=(bid, persona, recent_dicts, battle_summary, lang),
                daemon=True,
            ).start()

        return True, msg

    def _send_bot_chat_reply(
        self,
        bot_id: str,
        persona: AdmiralPersona,
        recent_dicts: list[dict[str, str]],
        battle_summary: str,
        lang: Language,
    ) -> None:
        with self._lock:
            if self._closed:
                return
            self._broadcast_typing_locked(persona.name)
        reply = self.llm_engine.generate_chat_reply(
            persona,
            recent_dicts,
            battle_summary,
            addressed=True,
            language=lang,
        )
        with self._lock:
            if self._closed:
                return
            self._broadcast_typing_locked(None)
            if reply:
                msg = ChatMessage(
                    id=uuid.uuid4().hex[:10],
                    sender=persona.name,
                    sender_id=bot_id,
                    is_bot=True,
                    avatar=persona.avatar,
                    text=reply,
                    timestamp=time.time(),
                )
                self._chat_history.append(msg)
                self._broadcast_chat_locked(msg)

    def _apply_settings_locked(self, patch: dict[str, Any]) -> None:
        if isinstance(patch.get("bots_enabled"), bool):
            self.settings["bots_enabled"] = patch["bots_enabled"]
        diff = patch.get("bot_difficulty")
        if diff in ("easy", "medium", "hard"):
            self.settings["bot_difficulty"] = diff
        lang = patch.get("language")
        if lang in ("en", "fr", "de"):
            self.language = lang

    def update_settings(self, patch: dict[str, Any]) -> BotSettings:
        with self._lock:
            self._apply_settings_locked(patch)
            self._sync_bots_locked()
            self._update_turn_deadline_locked()
            self._broadcast_state_locked()
            return dict(self.settings)  # type: ignore[return-value]

    def get_snapshot(self, player_id: str | None) -> dict[str, Any]:
        with self._lock:
            return {
                "state": self.match.to_view(
                    player_id,
                    turn_seconds_left=self._turn_seconds_left(),
                    thinking_bot_id=self._thinking_bot_id,
                ),
                "chat": [m.to_dict() for m in self._chat_history],
                "settings": dict(self.settings),
                "typing_bot": self._typing_bot_name,
            }

    def subscribe(self, player_id: str) -> queue.Queue[tuple[str, dict[str, Any]]]:
        q: queue.Queue[tuple[str, dict[str, Any]]] = queue.Queue(maxsize=64)
        with self._lock:
            self._subscribers.setdefault(player_id, []).append(q)
            snap = self.get_snapshot(None if player_id == "spectator" else player_id)
            q.put_nowait(("snapshot", snap))
        return q

    def unsubscribe(self, player_id: str, q: queue.Queue[tuple[str, dict[str, Any]]]) -> None:
        with self._lock:
            lst = self._subscribers.get(player_id)
            if lst and q in lst:
                lst.remove(q)
                if not lst:
                    self._subscribers.pop(player_id, None)

    def tick_watchdog(self) -> None:
        with self._lock:
            if self._closed or self.match.phase != "battle" or self._turn_deadline is None:
                return
            if time.monotonic() < self._turn_deadline:
                return
            actor_id = self.match.current_turn_player_id
            if not actor_id:
                return
            shot_map = self.match.enemy_shot_map(actor_id)
            defender = self.match.opponent_of(actor_id)
            if defender is None:
                return
            remaining_lengths = [s.length for s in defender.ships.values() if not s.is_sunk()]
            row, col = choose_ai_shot(shot_map, remaining_lengths, "easy")
            self.match.fire_shot(actor_id, row, col)
            self._update_turn_deadline_locked()
            self._broadcast_state_locked()


class RoomManager:
    """Registry of active Battleship rooms with an optional turn timeout watchdog."""

    def __init__(
        self,
        llm_engine: LocalLLMBotEngine,
        *,
        auto_schedule_bots: bool = True,
        start_watchdog: bool = True,
    ) -> None:
        self._llm_engine = llm_engine
        self._auto_schedule_bots = auto_schedule_bots
        self._rooms: dict[str, BattleshipRoom] = {}
        self._lock = threading.RLock()
        self._stop_event = threading.Event()
        if start_watchdog:
            t = threading.Thread(target=self._watchdog_loop, name="battleship-watchdog", daemon=True)
            t.start()

    def _watchdog_loop(self) -> None:
        while not self._stop_event.wait(1.0):
            with self._lock:
                rooms = list(self._rooms.values())
            for r in rooms:
                r.tick_watchdog()

    def get_or_create_room(self, raw_room_id: str | None) -> BattleshipRoom:
        rid = sanitize_room_id(raw_room_id)
        with self._lock:
            room = self._rooms.get(rid)
            if room is None:
                room = BattleshipRoom(
                    rid,
                    self._llm_engine,
                    auto_schedule_bots=self._auto_schedule_bots,
                )
                self._rooms[rid] = room
            return room

    def list_rooms(self) -> list[dict[str, Any]]:
        with self._lock:
            return [r.summary() for r in self._rooms.values()]

    def count_rooms(self) -> int:
        with self._lock:
            return len(self._rooms)

    def close_all(self) -> None:
        self._stop_event.set()
        with self._lock:
            for r in self._rooms.values():
                r.close()
            self._rooms.clear()
