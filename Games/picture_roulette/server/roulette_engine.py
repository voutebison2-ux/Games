from __future__ import annotations

import base64
import binascii
from dataclasses import dataclass
import math
import random
import time
from typing import Any, Literal

GamePhase = Literal["lobby", "spinning", "shooting", "result"]
ReadyThreshold = Literal[25, 50, 75]

MIN_FLASH_SECONDS = 1
MAX_FLASH_SECONDS = 10
DEFAULT_FLASH_SECONDS = 5
MAX_IMAGE_DATA_URL_LEN = 7_000_000
ALLOWED_IMAGE_PREFIXES = (
    "data:image/png;base64,",
    "data:image/jpeg;base64,",
    "data:image/jpg;base64,",
    "data:image/webp;base64,",
    "data:image/gif;base64,",
)


@dataclass(slots=True)
class PictureRoulettePlayer:
    """Single participant in a Picture Roulette lobby."""

    player_id: str
    name: str
    avatar: str
    is_bot: bool = False
    ready: bool = False
    survived_count: int = 0
    chosen_count: int = 0
    connected: bool = True


class PictureRouletteMatch:
    """Authoritative Picture Roulette match state machine with host picture and flash duration."""

    def __init__(self, match_id: str) -> None:
        self.match_id = match_id
        self.phase: GamePhase = "lobby"
        self.round_number: int = 0
        self.turn_seq: int = 0
        self.players: list[PictureRoulettePlayer] = []
        self.host_id: str | None = None
        self.lobby_limit: int = 0  # 0 means unlimited
        self.ready_threshold: ReadyThreshold = 50
        self.show_avatars: bool = True
        self.flash_duration_sec: int = DEFAULT_FLASH_SECONDS

        self.chambers: list[str | None] = []
        self.chosen_player_id: str | None = None
        self.chosen_chamber_index: int = 0
        self.spin_seed: int = 0
        self.spin_started_at: float = 0.0
        self.host_image_data: str | None = None
        self.host_image_name: str = ""
        self.host_image_version: int = 0
        self.event_log: list[str] = []
        self._rng = random.Random()

    def _log(self, text: str) -> None:
        self.event_log.append(text)
        if len(self.event_log) > 60:
            self.event_log = self.event_log[-60:]

    def get_player(self, player_id: str) -> PictureRoulettePlayer | None:
        for p in self.players:
            if p.player_id == player_id:
                return p
        return None

    def _sync_host(self) -> None:
        if self.host_id and self.get_player(self.host_id) is not None:
            return
        first_human = next((p for p in self.players if not p.is_bot), None)
        self.host_id = first_human.player_id if first_human else (self.players[0].player_id if self.players else None)

    def add_player(
        self,
        player_id: str,
        name: str,
        avatar: str,
        *,
        is_bot: bool = False,
    ) -> PictureRoulettePlayer:
        existing = self.get_player(player_id)
        if existing is not None:
            existing.name = name
            existing.avatar = avatar
            existing.connected = True
            self._sync_host()
            return existing

        if self.lobby_limit > 0 and len(self.players) >= self.lobby_limit:
            raise ValueError(f"Lobby is full (limit {self.lobby_limit})")

        player = PictureRoulettePlayer(
            player_id=player_id,
            name=name,
            avatar=avatar,
            is_bot=is_bot,
        )
        self.players.append(player)
        self._sync_host()
        self.turn_seq += 1
        self._log(f"{name} joined the cylinder.")
        return player

    def remove_player(self, player_id: str) -> bool:
        idx = next((i for i, p in enumerate(self.players) if p.player_id == player_id), None)
        if idx is None:
            return False
        removed = self.players.pop(idx)
        if self.host_id == player_id:
            self.host_id = None
        self._sync_host()
        self.turn_seq += 1
        self._log(f"{removed.name} left the lobby.")
        if len(self.players) < 2 and self.phase != "lobby":
            self.reset_round()
        return True

    def configure_host(
        self,
        actor_id: str,
        *,
        ready_threshold: int | None = None,
        lobby_limit: int | None = None,
        show_avatars: bool | None = None,
        flash_duration_sec: int | None = None,
    ) -> tuple[bool, str]:
        if actor_id != self.host_id:
            return False, "Only the lobby host can change match settings"
        if ready_threshold is not None:
            if isinstance(ready_threshold, bool) or ready_threshold not in (25, 50, 75):
                return False, "Ready threshold must be 25, 50, or 75"
            self.ready_threshold = ready_threshold  # type: ignore[assignment]
        if lobby_limit is not None:
            if isinstance(lobby_limit, bool) or lobby_limit < 0 or lobby_limit == 1:
                return False, "Lobby limit must be 0 (unlimited) or >= 2"
            self.lobby_limit = int(lobby_limit)
        if show_avatars is not None:
            self.show_avatars = bool(show_avatars)
        if flash_duration_sec is not None:
            if (
                isinstance(flash_duration_sec, bool)
                or not isinstance(flash_duration_sec, int)
                or flash_duration_sec < MIN_FLASH_SECONDS
                or flash_duration_sec > MAX_FLASH_SECONDS
            ):
                return False, f"Flash duration must be an integer between {MIN_FLASH_SECONDS} and {MAX_FLASH_SECONDS} seconds"
            self.flash_duration_sec = flash_duration_sec
        self.turn_seq += 1
        self._check_ready_trigger()
        return True, ""

    def set_host_image(
        self,
        actor_id: str,
        data_url: str | None,
        filename: str = "",
    ) -> tuple[bool, str]:
        if actor_id != self.host_id:
            return False, "Only the lobby host can set the punishment picture"
        if not data_url:
            self.host_image_data = None
            self.host_image_name = ""
            self.host_image_version += 1
            self.turn_seq += 1
            return True, ""
        lower_prefix = data_url[:40].lower()
        if not any(lower_prefix.startswith(prefix) for prefix in ALLOWED_IMAGE_PREFIXES):
            return False, "Invalid image format (PNG, JPEG, WEBP, GIF only)"
        if len(data_url) > MAX_IMAGE_DATA_URL_LEN:
            return False, "Image file too large (max ~5MB)"
        _, b64 = data_url.split(";base64,", 1)
        try:
            decoded = base64.b64decode(b64, validate=True)
        except (binascii.Error, ValueError):
            return False, "Corrupt base64 image payload"
        if not decoded:
            return False, "Empty image payload"

        self.host_image_data = data_url
        clean_name = (filename or "punishment_image").strip()[:48] or "punishment_image"
        self.host_image_name = clean_name
        self.host_image_version += 1
        self.turn_seq += 1
        return True, ""

    def ready_stats(self) -> tuple[int, int, int]:
        total = len(self.players)
        if total == 0:
            return 0, 0, 1
        ready_count = sum(1 for p in self.players if p.ready)
        pct = int(round((ready_count / total) * 100))
        required = max(1, math.ceil((self.ready_threshold / 100.0) * total))
        return ready_count, pct, required

    def set_ready(self, player_id: str, ready: bool) -> tuple[bool, str]:
        if self.phase != "lobby":
            return False, "Round already in progress"
        p = self.get_player(player_id)
        if p is None:
            return False, "Player not in lobby"
        p.ready = bool(ready)
        self.turn_seq += 1
        self._check_ready_trigger()
        return True, ""

    def _check_ready_trigger(self) -> bool:
        if self.phase != "lobby" or len(self.players) < 2:
            return False
        ready_count, _pct, required = self.ready_stats()
        if ready_count >= required:
            self.trigger_spin()
            return True
        return False

    def trigger_spin(self) -> None:
        if not self.players:
            return
        self.round_number += 1
        self.phase = "spinning"
        self.spin_started_at = time.time()
        self.spin_seed = self._rng.randint(1000, 999999)

        chamber_count = max(6, len(self.players))
        chambers: list[str | None] = [p.player_id for p in self.players]
        while len(chambers) < chamber_count:
            chambers.append(None)
        self._rng.shuffle(chambers)
        self.chambers = chambers

        occupied_indices = [i for i, pid in enumerate(chambers) if pid is not None]
        chosen_idx = self._rng.choice(occupied_indices)
        self.chosen_chamber_index = chosen_idx
        self.chosen_player_id = chambers[chosen_idx]
        self.turn_seq += 1
        self._log(f"Round #{self.round_number}: Cylinder spinning!")

    def advance_to_shooting(self) -> None:
        if self.phase != "spinning":
            return
        self.phase = "shooting"
        self.turn_seq += 1

    def finish_round(self) -> None:
        if self.phase not in ("spinning", "shooting"):
            return
        for p in self.players:
            if p.player_id == self.chosen_player_id:
                p.chosen_count += 1
                self._log(f"FLASH! {p.name} got locked on the picture for {self.flash_duration_sec}s!")
            else:
                p.survived_count += 1
        self.phase = "result"
        self.turn_seq += 1

    def reset_round(self) -> None:
        for p in self.players:
            p.ready = False
        self.phase = "lobby"
        self.chosen_player_id = None
        self.chambers = []
        self.turn_seq += 1

    def to_view(self, viewer_id: str | None) -> dict[str, Any]:
        ready_count, ready_pct, required_count = self.ready_stats()
        reveal_chosen = self.phase in ("shooting", "result")
        players_by_id = {p.player_id: p for p in self.players}

        display_chambers = self.chambers if self.chambers else [
            p.player_id for p in self.players
        ] + [None] * max(0, 6 - len(self.players))

        chambers_view: list[dict[str, Any]] = []
        for idx, pid in enumerate(display_chambers):
            p = players_by_id.get(pid) if pid else None
            if p is None:
                chambers_view.append(
                    {
                        "index": idx,
                        "player_id": None,
                        "name": "",
                        "avatar": "",
                        "occupied": False,
                    }
                )
            else:
                hide_identity = not self.show_avatars and not (reveal_chosen and pid == self.chosen_player_id)
                chambers_view.append(
                    {
                        "index": idx,
                        "player_id": pid,
                        "name": "???" if hide_identity else p.name,
                        "avatar": "" if hide_identity else p.avatar,
                        "occupied": True,
                    }
                )

        return {
            "match_id": self.match_id,
            "phase": self.phase,
            "round_number": self.round_number,
            "turn_seq": self.turn_seq,
            "host_id": self.host_id,
            "is_host": viewer_id is not None and viewer_id == self.host_id,
            "lobby_limit": self.lobby_limit,
            "ready_threshold": self.ready_threshold,
            "show_avatars": self.show_avatars,
            "flash_duration_sec": self.flash_duration_sec,
            "ready_count": ready_count,
            "ready_percent": ready_pct,
            "required_ready_count": required_count,
            "target_chamber_index": self.chosen_chamber_index if self.phase != "lobby" else 0,
            "chosen_player_id": self.chosen_player_id if reveal_chosen else None,
            "spin_seed": self.spin_seed,
            "has_host_image": self.host_image_data is not None,
            "host_image_name": self.host_image_name,
            "host_image_version": self.host_image_version,
            "chambers": chambers_view,
            "players": [
                {
                    "player_id": p.player_id,
                    "name": p.name,
                    "avatar": p.avatar,
                    "is_bot": p.is_bot,
                    "is_host": p.player_id == self.host_id,
                    "ready": p.ready,
                    "survived_count": p.survived_count,
                    "chosen_count": p.chosen_count,
                    "connected": p.connected,
                }
                for p in self.players
            ],
            "event_log": list(self.event_log[-30:]),
        }
