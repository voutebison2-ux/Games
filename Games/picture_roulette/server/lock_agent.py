from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from typing import Any
from urllib.error import URLError
from urllib.parse import quote
from urllib.request import urlopen

from server.lock_overlay import clamp_duration

DEFAULT_IMAGE_PATH = Path(__file__).resolve().parent.parent / "game" / "assets" / "default_punishment.png"


def _fetch_host_image_to_temp(base_url: str, room_id: str) -> tuple[Path, bool]:
    url = f"{base_url.rstrip('/')}/api/rooms/{quote(room_id)}/host-image"
    try:
        with urlopen(url, timeout=5) as resp:
            if resp.status == 200:
                data = resp.read()
                ctype = resp.headers.get("Content-Type", "image/png").lower()
                ext = ".png"
                if "jpeg" in ctype or "jpg" in ctype:
                    ext = ".jpg"
                elif "webp" in ctype:
                    ext = ".webp"
                elif "gif" in ctype:
                    ext = ".gif"
                fd, tmp_name = tempfile.mkstemp(prefix="pr_lock_", suffix=ext)
                with open(fd, "wb") as f:
                    f.write(data)
                return Path(tmp_name), True
    except Exception:
        pass
    return DEFAULT_IMAGE_PATH, False


def _matches_target(state: dict[str, Any], target_player: str) -> bool:
    chosen_id = state.get("chosen_player_id")
    if not chosen_id:
        return False
    if chosen_id == target_player:
        return True
    needle = target_player.strip().lower()
    if not needle:
        return False
    players = state.get("players")
    if not isinstance(players, list):
        return False
    for p in players:
        if isinstance(p, dict) and p.get("player_id") == chosen_id and not p.get("is_bot"):
            if str(p.get("name", "")).strip().lower() == needle:
                return True
    return False


def watch_room(server_url: str, room_id: str, player_name: str) -> None:
    """Subscribe to SSE state updates and launch the native hard-lock overlay when chosen."""
    base = server_url.rstrip("/")
    stream_url = f"{base}/api/rooms/{quote(room_id)}/stream?player_id=lock_agent"
    triggered_rounds: set[int] = set()
    print(f"[Picture Roulette Lock Agent] Watching {base} room={room_id} for player={player_name!r}")

    while True:
        try:
            with urlopen(stream_url, timeout=30) as resp:
                for raw_line in resp:
                    line = raw_line.decode("utf-8", errors="ignore").strip()
                    if not line.startswith("data: "):
                        continue
                    try:
                        payload = json.loads(line[6:])
                    except json.JSONDecodeError:
                        continue
                    state = payload.get("state") if isinstance(payload, dict) else None
                    if not isinstance(state, dict):
                        continue
                    round_num = int(state.get("round_number") or 0)
                    if state.get("phase") != "shooting" or round_num <= 0:
                        continue
                    if round_num in triggered_rounds:
                        continue
                    if not _matches_target(state, player_name):
                        continue

                    triggered_rounds.add(round_num)
                    duration = clamp_duration(float(state.get("flash_duration_sec") or 5.0))
                    img_path, delete_after = _fetch_host_image_to_temp(base, room_id)
                    cmd = [
                        sys.executable,
                        "-m",
                        "server.lock_overlay",
                        "--image",
                        str(img_path),
                        "--duration",
                        str(duration),
                    ]
                    if delete_after:
                        cmd.append("--delete-after")
                    subprocess.Popen(cmd)
        except KeyboardInterrupt:
            print("\n[Picture Roulette Lock Agent] Stopped.")
            return
        except (URLError, OSError, TimeoutError) as exc:
            print(f"[Picture Roulette Lock Agent] Reconnecting ({exc})...")
            time.sleep(2.0)


def main() -> None:
    parser = argparse.ArgumentParser(description="Picture Roulette Windows LAN Lock Companion")
    parser.add_argument("--server", required=True, help="Host server URL, e.g. http://192.168.1.10:54560")
    parser.add_argument("--room", default="COOP-MAIN", help="Room ID to watch")
    parser.add_argument("--player", required=True, help="Player name or player_id to protect/lock")
    args = parser.parse_args()
    watch_room(args.server, args.room, args.player)


if __name__ == "__main__":
    main()
