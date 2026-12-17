from __future__ import annotations

import base64
from io import BytesIO
import queue
import random
import re
import threading
from typing import Any, Literal, TypedDict
import uuid

from PIL import Image, UnidentifiedImageError

from server.roulette_engine import PictureRouletteMatch

Difficulty = Literal["easy", "medium", "hard"]
Language = Literal["en", "fr", "de"]

SPIN_DURATION_SECONDS = 6.2
MIN_SHOOT_DURATION_SECONDS = 2.2
_ROOM_ID_RE = re.compile(r"[^A-Za-z0-9_-]+")
BOT_NAMES = (
    "Viper",
    "Ghost",
    "Ace",
    "Raven",
    "Shadow",
    "Nova",
    "Blade",
    "Rook",
    "Maverick",
    "Sable",
    "Kestrel",
    "Lynx",
)


class BotSettings(TypedDict):
    bots_enabled: bool
    bot_count: int
    bot_difficulty: Difficulty


def sanitize_room_id(raw: str | None) -> str:
    cleaned = _ROOM_ID_RE.sub("-", (raw or "").strip()).strip("-")
    if not cleaned:
        return "COOP-MAIN"
    return cleaned[:32]


def _pick_avatar_color(name: str) -> str:
    palette = ("#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fbbf24", "#f472b6", "#22d3ee")
    return palette[sum(ord(ch) for ch in name) % len(palette)]


class PictureRouletteRoom:
    """Thread-safe multiplayer Picture Roulette room with SSE streaming and round timers."""

    def __init__(self, room_id: str, *, auto_timers: bool = True) -> None:
        self.room_id = room_id
        self.auto_timers = auto_timers
        self.match = PictureRouletteMatch(room_id)
        self._lock = threading.RLock()
        self.settings: BotSettings = {
            "bots_enabled": True,
            "bot_count": 5,
            "bot_difficulty": "medium",
        }
        self.language: Language = "en"
        self._subscribers: dict[str, list[queue.Queue[tuple[str, dict[str, Any]]]]] = {}
        self._closed = False
        self._round_timer: threading.Timer | None = None
        self._claimed_locks: set[tuple[int, str]] = set()

    def close(self) -> None:
        with self._lock:
            self._closed = True
            if self._round_timer is not None:
                self._round_timer.cancel()
                self._round_timer = None

    def summary(self) -> dict[str, Any]:
        with self._lock:
            humans = sum(1 for p in self.match.players if not p.is_bot)
            bots = sum(1 for p in self.match.players if p.is_bot)
            return {
                "room_id": self.room_id,
                "players": len(self.match.players),
                "humans": humans,
                "bots": bots,
                "lobby_limit": self.match.lobby_limit,
                "phase": self.match.phase,
                "round_number": self.match.round_number,
            }

    def _sync_bots_locked(self) -> None:
        humans = [p for p in self.match.players if not p.is_bot]
        bots = [p for p in self.match.players if p.is_bot]
        if not self.settings["bots_enabled"] or not humans:
            for b in bots:
                self.match.remove_player(b.player_id)
            return

        limit = self.match.lobby_limit
        desired_bots = max(0, self.settings["bot_count"])
        if limit > 0:
            desired_bots = min(desired_bots, max(0, limit - len(humans)))

        while len(bots) > desired_bots:
            rem = bots.pop()
            self.match.remove_player(rem.player_id)

        idx = 0
        while len(bots) < desired_bots:
            name = BOT_NAMES[(len(bots) + idx) % len(BOT_NAMES)]
            idx += 1
            bid = f"bot_{uuid.uuid4().hex[:8]}"
            b = self.match.add_player(bid, name, _pick_avatar_color(name), is_bot=True)
            b.ready = False
            bots.append(b)

    def _broadcast_state_locked(self) -> None:
        settings_copy = dict(self.settings)
        for viewer_id, queues in list(self._subscribers.items()):
            pid = None if viewer_id == "spectator" else viewer_id
            payload = {
                "state": self.match.to_view(pid),
                "settings": settings_copy,
            }
            for q in list(queues):
                try:
                    q.put_nowait(("state", payload))
                except queue.Full:
                    pass

    def _schedule_phase_timers_locked(self) -> None:
        if self._closed or not self.auto_timers:
            return
        if self.match.phase == "spinning":
            if self._round_timer is not None:
                self._round_timer.cancel()
            expected_round = self.match.round_number
            self._round_timer = threading.Timer(
                SPIN_DURATION_SECONDS,
                self._on_spin_done,
                args=(expected_round,),
            )
            self._round_timer.daemon = True
            self._round_timer.start()

    def _on_spin_done(self, expected_round: int) -> None:
        with self._lock:
            if self._closed or self.match.round_number != expected_round or self.match.phase != "spinning":
                return
            self.match.advance_to_shooting()
            self._broadcast_state_locked()
            shoot_wait = max(MIN_SHOOT_DURATION_SECONDS, float(self.match.flash_duration_sec) + 1.0)
            self._round_timer = threading.Timer(
                shoot_wait,
                self._on_shoot_done,
                args=(expected_round,),
            )
            self._round_timer.daemon = True
            self._round_timer.start()

    def _on_shoot_done(self, expected_round: int) -> None:
        with self._lock:
            if self._closed or self.match.round_number != expected_round or self.match.phase != "shooting":
                return
            self.match.finish_round()
            self._broadcast_state_locked()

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

            if self.match.lobby_limit > 0 and len(self.match.players) >= self.match.lobby_limit:
                bot = next((p for p in self.match.players if p.is_bot), None)
                if bot is not None:
                    self.match.remove_player(bot.player_id)

            self.match.add_player(pid, clean_name, clean_avatar, is_bot=False)
            self._sync_bots_locked()
            self._broadcast_state_locked()
            return self.get_snapshot(pid) | {"player_id": pid}

    def leave_human(self, player_id: str) -> bool:
        with self._lock:
            removed = self.match.remove_player(player_id)
            if removed:
                self._sync_bots_locked()
                self._broadcast_state_locked()
            return removed

    def set_ready(self, player_id: str, ready: bool) -> dict[str, Any]:
        with self._lock:
            prev_phase = self.match.phase
            ok, err = self.match.set_ready(player_id, ready)
            if not ok:
                return {"ok": False, "error": err}

            if ready and self.match.phase == "lobby":
                bots = [p for p in self.match.players if p.is_bot and not p.ready]
                if bots:
                    random.shuffle(bots)
                    for b in bots:
                        self.match.set_ready(b.player_id, True)
                        if self.match.phase != "lobby":
                            break

            if prev_phase == "lobby" and self.match.phase == "spinning":
                self._schedule_phase_timers_locked()
            self._broadcast_state_locked()
            return {"ok": True, "state": self.match.to_view(player_id)}

    def configure_host(
        self,
        player_id: str,
        *,
        ready_threshold: int | None = None,
        lobby_limit: int | None = None,
        show_avatars: bool | None = None,
        flash_duration_sec: int | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            prev_phase = self.match.phase
            ok, err = self.match.configure_host(
                player_id,
                ready_threshold=ready_threshold,
                lobby_limit=lobby_limit,
                show_avatars=show_avatars,
                flash_duration_sec=flash_duration_sec,
            )
            if not ok:
                return {"ok": False, "error": err}
            self._sync_bots_locked()
            if prev_phase == "lobby" and self.match.phase == "spinning":
                self._schedule_phase_timers_locked()
            self._broadcast_state_locked()
            return {"ok": True, "state": self.match.to_view(player_id)}

    def set_host_image(
        self,
        player_id: str,
        data_url: str | None,
        filename: str = "",
    ) -> dict[str, Any]:
        with self._lock:
            if data_url:
                if ";base64," not in data_url:
                    return {"ok": False, "error": "Invalid image data URL"}
                _, b64 = data_url.split(";base64,", 1)
                try:
                    raw = base64.b64decode(b64, validate=True)
                    with Image.open(BytesIO(raw)) as img:
                        img.verify()
                except (UnidentifiedImageError, OSError, ValueError):
                    return {"ok": False, "error": "Invalid or corrupt image file"}

            ok, err = self.match.set_host_image(player_id, data_url, filename)
            if not ok:
                return {"ok": False, "error": err}
            self._broadcast_state_locked()
            return {"ok": True, "state": self.match.to_view(player_id)}

    def get_host_image_bytes(self) -> tuple[bytes, str] | None:
        with self._lock:
            raw_url = self.match.host_image_data
            if not raw_url or ";base64," not in raw_url:
                return None
            header, b64 = raw_url.split(";base64,", 1)
            mime = header[5:] if header.startswith("data:") else "image/png"
            try:
                return base64.b64decode(b64), mime
            except Exception:
                return None

    def claim_local_lock(self, player_id: str, round_number: int) -> tuple[bool, str, int]:
        with self._lock:
            if round_number <= 0 or round_number != self.match.round_number:
                return False, "Round mismatch", 409
            if self.match.phase not in ("shooting", "result"):
                return False, "Round is not in firing/result phase", 409
            if self.match.chosen_player_id != player_id:
                return False, "Player is not the chosen loser", 403
            key = (round_number, player_id)
            if key in self._claimed_locks:
                return False, "Lock already triggered for this round", 409
            self._claimed_locks.add(key)
            return True, "", self.match.flash_duration_sec

    def next_round(self) -> dict[str, Any]:
        with self._lock:
            self.match.reset_round()
            self._sync_bots_locked()
            self._broadcast_state_locked()
            return {"ok": True}

    def _apply_settings_locked(self, patch: dict[str, Any]) -> None:
        if isinstance(patch.get("bots_enabled"), bool):
            self.settings["bots_enabled"] = patch["bots_enabled"]
        if isinstance(patch.get("bot_count"), int):
            self.settings["bot_count"] = max(0, patch["bot_count"])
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
            self._broadcast_state_locked()
            return dict(self.settings)  # type: ignore[return-value]

    def get_snapshot(self, player_id: str | None) -> dict[str, Any]:
        with self._lock:
            return {
                "state": self.match.to_view(player_id),
                "settings": dict(self.settings),
            }

    def subscribe(self, player_id: str) -> queue.Queue[tuple[str, dict[str, Any]]]:
        q: queue.Queue[tuple[str, dict[str, Any]]] = queue.Queue(maxsize=64)
        with self._lock:
            self._subscribers.setdefault(player_id, []).append(q)
            pid = None if player_id == "spectator" else player_id
            q.put_nowait(("snapshot", self.get_snapshot(pid)))
        return q

    def unsubscribe(self, player_id: str, q: queue.Queue[tuple[str, dict[str, Any]]]) -> None:
        with self._lock:
            lst = self._subscribers.get(player_id)
            if lst and q in lst:
                lst.remove(q)
                if not lst:
                    self._subscribers.pop(player_id, None)


class RoomManager:
    """Registry of active Picture Roulette rooms."""

    def __init__(self, *, auto_timers: bool = True) -> None:
        self._auto_timers = auto_timers
        self._rooms: dict[str, PictureRouletteRoom] = {}
        self._lock = threading.RLock()

    def get_or_create_room(self, raw_room_id: str | None) -> PictureRouletteRoom:
        rid = sanitize_room_id(raw_room_id)
        with self._lock:
            room = self._rooms.get(rid)
            if room is None:
                room = PictureRouletteRoom(rid, auto_timers=self._auto_timers)
                self._rooms[rid] = room
            return room

    def list_rooms(self) -> list[dict[str, Any]]:
        with self._lock:
            return [r.summary() for r in self._rooms.values()]

    def count_rooms(self) -> int:
        with self._lock:
            return len(self._rooms)

    def close_all(self) -> None:
        with self._lock:
            for r in self._rooms.values():
                r.close()
            self._rooms.clear()
