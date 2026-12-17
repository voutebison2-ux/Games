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

from server.llm_bot import (
    BOT_PERSONAS,
    BotDecisionContext,
    BotPersona,
    Difficulty,
    Language,
    LocalLLMBotEngine,
)
from server.uno_engine import ActionType, ActiveColor, UnoTable

HUMAN_TURN_TIMEOUT_SECONDS = 45.0
ROUND_AUTO_DEAL_SECONDS = 5.0
BOT_ACTION_DELAY_SECONDS = 0.78
BOT_CHAT_COOLDOWN_SECONDS = 9.0

_ROOM_ID_RE = re.compile(r"[^A-Za-z0-9_-]+")


class BotSettings(TypedDict):
    bots_enabled: bool
    bot_count: int
    bot_difficulty: Difficulty


@dataclass(slots=True)
class ChatMessage:
    """Single table chat or system event message."""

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


class UnoRoom:
    """Thread-safe multiplayer UNO room managing state, chat, bots, and SSE streams."""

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
        self.table = UnoTable(room_id)
        self._lock = threading.RLock()

        self.settings: BotSettings = {
            "bots_enabled": True,
            "bot_count": 3,
            "bot_difficulty": "medium",
        }
        self.language: Language = "en"
        self._bot_personas: dict[str, BotPersona] = {}
        self._chat_history: deque[ChatMessage] = deque(maxlen=120)
        self._subscribers: dict[str, list[queue.Queue[tuple[str, dict[str, Any]]]]] = {}

        self._thinking_bot_id: str | None = None
        self._typing_bot_name: str | None = None
        self._scheduled_turn_key: tuple[int, int] | None = None
        self._turn_deadline: float | None = None
        self._last_bot_chat_ts: float = 0.0
        self._auto_deal_timer: threading.Timer | None = None
        self._closed = False

    def close(self) -> None:
        with self._lock:
            self._closed = True
            if self._auto_deal_timer is not None:
                self._auto_deal_timer.cancel()
                self._auto_deal_timer = None

    def summary(self) -> dict[str, Any]:
        with self._lock:
            seats = self.table.all_seats()
            humans = sum(1 for s in seats if not s.is_bot)
            bots = sum(1 for s in seats if s.is_bot)
            return {
                "room_id": self.room_id,
                "players": len(seats),
                "humans": humans,
                "bots": bots,
                "max_players": self.table.max_seats,
                "phase": self.table.phase,
                "round_number": self.table.round_number,
            }

    def subscribe(self, player_id: str) -> queue.Queue[tuple[str, dict[str, Any]]]:
        q: queue.Queue[tuple[str, dict[str, Any]]] = queue.Queue(maxsize=64)
        with self._lock:
            self._subscribers.setdefault(player_id, []).append(q)
            snapshot = {
                "state": self._serialize_locked(player_id),
                "chat": [m.to_dict() for m in self._chat_history],
                "settings": dict(self.settings),
                "typing_bot": self._typing_bot_name,
            }
            q.put_nowait(("snapshot", snapshot))
        return q

    def unsubscribe(self, player_id: str, q: queue.Queue[tuple[str, dict[str, Any]]]) -> None:
        with self._lock:
            listeners = self._subscribers.get(player_id)
            if not listeners:
                return
            if q in listeners:
                listeners.remove(q)
            if not listeners:
                self._subscribers.pop(player_id, None)

    def _broadcast_locked(self, event: str, payload_fn: Any) -> None:
        for pid, queues in list(self._subscribers.items()):
            payload = payload_fn(pid)
            for q in list(queues):
                try:
                    q.put_nowait((event, payload))
                except queue.Full:
                    try:
                        q.get_nowait()
                        q.put_nowait((event, payload))
                    except queue.Empty:
                        pass

    def _broadcast_state_locked(self) -> None:
        self._broadcast_locked(
            "state",
            lambda pid: {
                "state": self._serialize_locked(pid),
                "settings": dict(self.settings),
            },
        )

    def _push_chat_locked(
        self,
        *,
        sender: str,
        sender_id: str,
        is_bot: bool,
        avatar: str,
        text: str,
        kind: Literal["chat", "system"] = "chat",
    ) -> ChatMessage:
        msg = ChatMessage(
            id=uuid.uuid4().hex[:12],
            sender=sender,
            sender_id=sender_id,
            is_bot=is_bot,
            avatar=avatar,
            text=text,
            timestamp=time.time(),
            kind=kind,
        )
        self._chat_history.append(msg)
        msg_dict = msg.to_dict()
        self._broadcast_locked("chat", lambda _pid: msg_dict)
        return msg

    def _serialize_locked(self, viewer_id: str | None) -> dict[str, Any]:
        seconds_left: int | None = None
        if self._turn_deadline is not None and self.table.current_turn_seat is not None:
            seconds_left = max(0, int(round(self._turn_deadline - time.time())))
        data = self.table.serialize_for_player(
            viewer_id,
            thinking_bot_id=self._thinking_bot_id,
            turn_seconds_left=seconds_left,
        )
        data["settings"] = dict(self.settings)
        return data

    def _unique_human_name_locked(self, requested: str, exclude_player_id: str | None) -> str:
        base = " ".join(requested.strip().split())[:24] or "Player"
        existing_names = {
            s.name.lower()
            for s in self.table.all_seats()
            if s.player_id != exclude_player_id
        }
        if base.lower() not in existing_names:
            return base
        for suffix in range(2, 99):
            candidate = f"{base[:20]}_{suffix}"
            if candidate.lower() not in existing_names:
                return candidate
        return f"{base[:16]}_{uuid.uuid4().hex[:4]}"

    def join_human(
        self,
        *,
        name: str,
        avatar: str = "",
        player_id: str | None = None,
        initial_settings: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            if initial_settings and len(self.table.all_seats()) == 0:
                self._apply_settings_locked(initial_settings, broadcast=False)

            pid = (player_id or "").strip() or f"human_{uuid.uuid4().hex[:10]}"
            existing = self.table.get_seat_by_player(pid)
            clean_name = self._unique_human_name_locked(name, pid)
            clean_avatar = avatar.strip() or _pick_avatar_color(clean_name)

            if existing is not None:
                existing.name = clean_name
                existing.avatar = clean_avatar
                existing.connected = True
            else:
                if len(self.table.all_seats()) >= self.table.max_seats:
                    bot_to_evict = next(
                        (s for s in self.table.all_seats() if s.is_bot),
                        None,
                    )
                    if bot_to_evict is not None:
                        self.table.remove_player(bot_to_evict.player_id)
                        self._bot_personas.pop(bot_to_evict.player_id, None)

                self.table.add_player(
                    player_id=pid,
                    name=clean_name,
                    avatar=clean_avatar,
                    is_bot=False,
                )
                self._push_chat_locked(
                    sender="Table",
                    sender_id="system",
                    is_bot=False,
                    avatar="#d4af37",
                    text=f"{clean_name} joined the table.",
                    kind="system",
                )

            self._sync_bots_locked()
            if self.table.phase == "waiting" and self.table.can_start_round():
                self._start_round_locked()
            else:
                self._broadcast_state_locked()
                self._after_state_change_locked()

            return {
                "player_id": pid,
                "state": self._serialize_locked(pid),
                "chat": [m.to_dict() for m in self._chat_history],
                "settings": dict(self.settings),
            }

    def leave_human(self, player_id: str) -> bool:
        with self._lock:
            seat = self.table.get_seat_by_player(player_id)
            if seat is None or seat.is_bot:
                return False
            name = seat.name
            self.table.remove_player(player_id)
            self._push_chat_locked(
                sender="Table",
                sender_id="system",
                is_bot=False,
                avatar="#d4af37",
                text=f"{name} left the table.",
                kind="system",
            )
            self._sync_bots_locked()
            self._broadcast_state_locked()
            self._after_state_change_locked()
            return True

    def get_snapshot(self, player_id: str | None) -> dict[str, Any]:
        with self._lock:
            return {
                "state": self._serialize_locked(player_id),
                "chat": [m.to_dict() for m in self._chat_history],
                "settings": dict(self.settings),
                "typing_bot": self._typing_bot_name,
            }

    def _apply_settings_locked(self, payload: dict[str, Any], *, broadcast: bool = True) -> None:
        if "bots_enabled" in payload:
            self.settings["bots_enabled"] = bool(payload["bots_enabled"])
        if "bot_count" in payload:
            try:
                cnt = int(payload["bot_count"])
            except (TypeError, ValueError):
                cnt = self.settings["bot_count"]
            self.settings["bot_count"] = max(0, min(7, cnt))
        if "bot_difficulty" in payload:
            diff = str(payload["bot_difficulty"]).strip().lower()
            if diff in ("easy", "medium", "hard"):
                self.settings["bot_difficulty"] = diff  # type: ignore[assignment]
        if "language" in payload:
            lang = str(payload["language"]).strip().lower()
            if lang in ("en", "fr", "de"):
                self.language = lang  # type: ignore[assignment]

        self._sync_bots_locked()
        if self.table.phase == "waiting" and self.table.can_start_round():
            self._start_round_locked()
        elif broadcast:
            self._broadcast_state_locked()
            self._after_state_change_locked()

    def update_settings(self, payload: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            self._apply_settings_locked(payload, broadcast=True)
            return dict(self.settings)

    def _sync_bots_locked(self) -> None:
        humans = [s for s in self.table.all_seats() if not s.is_bot]
        target_bots = (
            0
            if not self.settings["bots_enabled"]
            else min(self.settings["bot_count"], self.table.max_seats - len(humans))
        )
        current_bots = [s for s in self.table.all_seats() if s.is_bot]

        if len(current_bots) > target_bots:
            excess = len(current_bots) - target_bots
            for bot in reversed(current_bots):
                if excess <= 0:
                    break
                if self.table.phase in ("waiting", "round_over") or bot.seat_index != self.table.current_turn_seat:
                    self.table.remove_player(bot.player_id)
                    self._bot_personas.pop(bot.player_id, None)
                    excess -= 1
        elif len(current_bots) < target_bots:
            needed = target_bots - len(current_bots)
            used_names = {s.name for s in self.table.all_seats()}
            for persona in BOT_PERSONAS:
                if needed <= 0:
                    break
                if persona.name in used_names:
                    continue
                bot_id = f"bot_{persona.name.lower()}"
                self._bot_personas[bot_id] = persona
                self.table.add_player(
                    player_id=bot_id,
                    name=persona.name,
                    avatar=persona.avatar,
                    is_bot=True,
                    persona=persona.style,
                )
                used_names.add(persona.name)
                needed -= 1

    def _cancel_auto_deal_locked(self) -> None:
        if self._auto_deal_timer is not None:
            self._auto_deal_timer.cancel()
            self._auto_deal_timer = None

    def _start_round_locked(self) -> bool:
        self._cancel_auto_deal_locked()
        self._sync_bots_locked()
        started = self.table.start_round()
        if started:
            self._thinking_bot_id = None
            self._scheduled_turn_key = None
            self._set_turn_deadline_locked()
        else:
            self._turn_deadline = None
        self._broadcast_state_locked()
        self._after_state_change_locked()
        return started

    def start_next_round(self) -> tuple[bool, str]:
        with self._lock:
            if not self.table.can_start_round():
                return (False, "Need at least 2 players to start a round")
            ok = self._start_round_locked()
            return (ok, "Round dealt" if ok else "Cannot deal round")

    def handle_action(
        self,
        player_id: str,
        action: ActionType,
        *,
        card_id: str | None = None,
        chosen_color: ActiveColor | None = None,
        target_id: str | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            result = self.table.apply_action(
                player_id,
                action,
                card_id=card_id,
                chosen_color=chosen_color,
                target_id=target_id,
            )
            if not result["ok"]:
                return dict(result)

            if result["round_finished"]:
                self._sync_bots_locked()
                self._emit_round_summary_locked()
            else:
                self._maybe_bot_catch_uno_locked(exclude_player_id=player_id)

            self._set_turn_deadline_locked()
            self._broadcast_state_locked()
            self._after_state_change_locked()
            return {
                **result,
                "state": self._serialize_locked(player_id),
            }

    def _maybe_bot_catch_uno_locked(self, exclude_player_id: str) -> None:
        if self.table.phase != "playing":
            return
        vulnerable = [
            s
            for s in self.table.all_seats()
            if len(s.hand) == 1 and s.uno_vulnerable and not s.uno_called
        ]
        if not vulnerable:
            return
        bots = [s for s in self.table.all_seats() if s.is_bot and s.player_id != exclude_player_id]
        if not bots:
            return
        catch_prob = {"easy": 0.2, "medium": 0.45, "hard": 0.78}[self.settings["bot_difficulty"]]
        for target in vulnerable:
            if target.player_id == exclude_player_id:
                continue
            catcher = random.choice(bots)
            if random.random() < catch_prob:
                self.table.apply_action(catcher.player_id, "catch_uno", target_id=target.player_id)

    def _emit_round_summary_locked(self) -> None:
        w = self.table.round_winner
        if not w:
            return
        self._push_chat_locked(
            sender="Dealer",
            sender_id="system",
            is_bot=False,
            avatar="#d4af37",
            text=(
                f"Round #{self.table.round_number}: {w['name']} won +{w['points_gained']} pts "
                f"(Total: {w['total_score']} pts)."
            ),
            kind="system",
        )

    def _set_turn_deadline_locked(self) -> None:
        if self.table.phase != "playing" or self.table.current_turn_seat is None:
            self._turn_deadline = None
            return
        seat = self.table.seats[self.table.current_turn_seat]
        if seat is None or seat.is_bot:
            self._turn_deadline = None
        else:
            self._turn_deadline = time.time() + HUMAN_TURN_TIMEOUT_SECONDS

    def _after_state_change_locked(self) -> None:
        if self._closed:
            return
        if self.table.phase == "round_over":
            self._turn_deadline = None
            self._thinking_bot_id = None
            if self.table.can_start_round() and self._auto_deal_timer is None:
                timer = threading.Timer(ROUND_AUTO_DEAL_SECONDS, self._on_auto_deal_timer)
                timer.daemon = True
                self._auto_deal_timer = timer
                timer.start()
            return

        if self.table.phase == "playing" and self.table.current_turn_seat is not None:
            seat = self.table.seats[self.table.current_turn_seat]
            if seat is not None and seat.is_bot and self.auto_schedule_bots:
                key = (self.table.round_number, self.table.turn_seq)
                if self._scheduled_turn_key != key:
                    self._scheduled_turn_key = key
                    self._thinking_bot_id = seat.player_id
                    self._broadcast_state_locked()
                    worker = threading.Thread(
                        target=self._run_bot_turn,
                        args=(seat.player_id, key),
                        name=f"uno-bot-{seat.name}",
                        daemon=True,
                    )
                    worker.start()

    def _on_auto_deal_timer(self) -> None:
        with self._lock:
            self._auto_deal_timer = None
            if not self._closed and self.table.phase == "round_over" and self.table.can_start_round():
                self._start_round_locked()

    def _run_bot_turn(self, bot_id: str, expected_key: tuple[int, int]) -> None:
        time.sleep(BOT_ACTION_DELAY_SECONDS)

        with self._lock:
            if self._closed or (self.table.round_number, self.table.turn_seq) != expected_key:
                return
            seat = self.table.get_seat_by_player(bot_id)
            legal = self.table.get_legal_actions(bot_id)
            if seat is None or not seat.is_bot or legal is None or not self.table.discard_pile:
                self._thinking_bot_id = None
                return

            persona = self._bot_personas.get(bot_id, BOT_PERSONAS[0])
            next_seat_idx = self.table._step_seat(seat.seat_index, 1)
            next_seat = self.table.seats[next_seat_idx] if next_seat_idx is not None else None
            next_cards = len(next_seat.hand) if next_seat is not None else 7
            opponents_summary = ", ".join(
                f"{s.name}({len(s.hand)} cards, {s.score} pts)"
                for s in self.table.all_seats()
                if s.player_id != bot_id
            )
            recent_chat = [
                {"sender": m.sender, "text": m.text}
                for m in list(self._chat_history)[-4:]
                if m.kind == "chat"
            ]
            ctx: BotDecisionContext = {
                "persona": persona,
                "hand": list(seat.hand),
                "top_discard": self.table.discard_pile[-1],
                "active_color": self.table.active_color,
                "direction": self.table.direction,
                "legal": legal,
                "next_opponent_cards": next_cards,
                "opponents_summary": opponents_summary or "Heads-up",
                "recent_actions": list(self.table.action_log[-6:]),
                "recent_chat": recent_chat,
                "difficulty": self.settings["bot_difficulty"],
                "language": self.language,
            }

        decision = self.llm_engine.decide_action(ctx)

        with self._lock:
            if self._closed:
                return
            self._thinking_bot_id = None
            if (self.table.round_number, self.table.turn_seq) != expected_key:
                return

            if decision["action"] == "play" and decision["call_uno"]:
                self.table.apply_action(bot_id, "call_uno")

            res = self.table.apply_action(
                bot_id,
                decision["action"],
                card_id=decision["card_id"],
                chosen_color=decision["chosen_color"],
            )
            if not res["ok"]:
                safe_legal = self.table.get_legal_actions(bot_id)
                if safe_legal is not None:
                    fallback_act: ActionType = "draw" if safe_legal["can_draw"] else "pass"
                    res = self.table.apply_action(bot_id, fallback_act)

            if decision["chat"]:
                self._push_chat_locked(
                    sender=persona.name,
                    sender_id=bot_id,
                    is_bot=True,
                    avatar=persona.avatar,
                    text=decision["chat"],
                )

            if res.get("round_finished"):
                self._sync_bots_locked()
                self._emit_round_summary_locked()

            self._set_turn_deadline_locked()
            self._broadcast_state_locked()
            self._after_state_change_locked()

    def handle_chat(self, player_id: str, text: str) -> tuple[bool, ChatMessage | str]:
        cleaned = " ".join(text.strip().split())
        if not cleaned:
            return (False, "Message cannot be empty")
        if len(cleaned) > 240:
            cleaned = cleaned[:240]

        reply_bot: tuple[str, BotPersona, list[dict[str, str]], str, bool] | None = None
        with self._lock:
            seat = self.table.get_seat_by_player(player_id)
            if seat is None:
                return (False, "Join the table to chat")

            msg = self._push_chat_locked(
                sender=seat.name,
                sender_id=seat.player_id,
                is_bot=seat.is_bot,
                avatar=seat.avatar,
                text=cleaned,
            )

            if not seat.is_bot and self.auto_schedule_bots:
                bots = [s for s in self.table.all_seats() if s.is_bot]
                if bots:
                    lowered = cleaned.lower()
                    mentioned = next((b for b in bots if b.name.lower() in lowered), None)
                    now = time.time()
                    if mentioned is not None or (now - self._last_bot_chat_ts >= BOT_CHAT_COOLDOWN_SECONDS):
                        chosen = mentioned or random.choice(bots)
                        self._last_bot_chat_ts = now
                        persona = self._bot_personas.get(chosen.player_id, BOT_PERSONAS[0])
                        recent_chat = [
                            {"sender": m.sender, "text": m.text}
                            for m in list(self._chat_history)[-5:]
                            if m.kind == "chat"
                        ]
                        top = self.table.discard_pile[-1].short_code() if self.table.discard_pile else "None"
                        summary = f"Round={self.table.round_number}, Top={top}, Color={self.table.active_color}"
                        reply_bot = (
                            chosen.player_id,
                            persona,
                            recent_chat,
                            summary,
                            mentioned is not None,
                        )

        if reply_bot is not None:
            worker = threading.Thread(
                target=self._run_bot_chat_reply,
                args=reply_bot,
                name="uno-bot-chat",
                daemon=True,
            )
            worker.start()

        return (True, msg)

    def _run_bot_chat_reply(
        self,
        bot_id: str,
        persona: BotPersona,
        recent_chat: list[dict[str, str]],
        summary: str,
        addressed: bool,
    ) -> None:
        with self._lock:
            if self._closed or self.table.get_seat_by_player(bot_id) is None:
                return
            lang = self.language
            self._typing_bot_name = persona.name
            self._broadcast_locked("typing", lambda _pid: {"typing_bot": persona.name})

        time.sleep(0.35)
        reply = self.llm_engine.generate_chat_reply(
            persona,
            recent_chat,
            summary,
            addressed=addressed,
            language=lang,
        )

        with self._lock:
            self._typing_bot_name = None
            self._broadcast_locked("typing", lambda _pid: {"typing_bot": None})
            if self._closed or self.table.get_seat_by_player(bot_id) is None:
                return
            if reply:
                self._push_chat_locked(
                    sender=persona.name,
                    sender_id=bot_id,
                    is_bot=True,
                    avatar=persona.avatar,
                    text=reply,
                )

    def check_turn_timeout(self) -> None:
        with self._lock:
            if (
                self._closed
                or self._turn_deadline is None
                or time.time() < self._turn_deadline
                or self.table.current_turn_seat is None
            ):
                return
            seat = self.table.seats[self.table.current_turn_seat]
            if seat is None or seat.is_bot:
                self._turn_deadline = None
                return
            legal = self.table.get_legal_actions(seat.player_id)
            if legal is None:
                self._turn_deadline = None
                return
            auto_act: ActionType = "pass" if legal["can_pass"] else "draw"
            res = self.table.apply_action(seat.player_id, auto_act)
            if res["ok"]:
                self._push_chat_locked(
                    sender="Table",
                    sender_id="system",
                    is_bot=False,
                    avatar="#d4af37",
                    text=f"{seat.name} timed out ({auto_act}).",
                    kind="system",
                )
                self._set_turn_deadline_locked()
                self._broadcast_state_locked()
                self._after_state_change_locked()


class RoomManager:
    """Registry of active UnoRoom instances with background turn-timeout watchdog."""

    def __init__(
        self,
        llm_engine: LocalLLMBotEngine,
        *,
        auto_schedule_bots: bool = True,
        start_watchdog: bool = True,
    ) -> None:
        self.llm_engine = llm_engine
        self.auto_schedule_bots = auto_schedule_bots
        self._rooms: dict[str, UnoRoom] = {}
        self._lock = threading.Lock()
        self._stop_event = threading.Event()

        if start_watchdog:
            t = threading.Thread(target=self._watchdog_loop, name="uno-watchdog", daemon=True)
            t.start()

    def get_or_create_room(self, room_id: str | None) -> UnoRoom:
        rid = sanitize_room_id(room_id)
        with self._lock:
            room = self._rooms.get(rid)
            if room is None:
                room = UnoRoom(
                    rid,
                    self.llm_engine,
                    auto_schedule_bots=self.auto_schedule_bots,
                )
                self._rooms[rid] = room
            return room

    def list_rooms(self) -> list[dict[str, Any]]:
        with self._lock:
            rooms = list(self._rooms.values())
        return [r.summary() for r in rooms]

    def count_rooms(self) -> int:
        with self._lock:
            return len(self._rooms)

    def _watchdog_loop(self) -> None:
        while not self._stop_event.wait(2.0):
            with self._lock:
                rooms = list(self._rooms.values())
            for r in rooms:
                r.check_turn_timeout()

    def close(self) -> None:
        self._stop_event.set()
        with self._lock:
            rooms = list(self._rooms.values())
        for r in rooms:
            r.close()
