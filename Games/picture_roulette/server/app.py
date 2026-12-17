from __future__ import annotations

import argparse
from collections.abc import Callable, Iterator
import json
import os
from pathlib import Path
import queue
import socket
import subprocess
import sys
import tempfile
import threading
from urllib.parse import urlencode
import webbrowser

from flask import Flask, Response, jsonify, request, send_from_directory

from server.lock_overlay import clamp_duration
from server.room_manager import RoomManager

GAME_DIR = Path(__file__).resolve().parent.parent / "game"
FALLBACK_IMAGE = GAME_DIR / "assets" / "default_punishment.png"
DEFAULT_PORT = 54560

LockLauncher = Callable[[bytes, str, float], bool]


def get_lan_ip() -> str:
    """Detect the host PC's primary LAN IPv4 address."""
    sock: socket.socket | None = None
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.settimeout(0.3)
        sock.connect(("10.255.255.255", 1))
        ip = str(sock.getsockname()[0])
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    finally:
        if sock is not None:
            sock.close()
    return "127.0.0.1"


def _mime_to_ext(mime: str) -> str:
    low = mime.lower()
    if "jpeg" in low or "jpg" in low:
        return ".jpg"
    if "webp" in low:
        return ".webp"
    if "gif" in low:
        return ".gif"
    return ".png"


def _default_lock_launcher(image_bytes: bytes, ext: str, duration_sec: float) -> bool:
    if sys.platform != "win32":
        return False
    clamped = clamp_duration(duration_sec)
    fd, tmp_name = tempfile.mkstemp(prefix="pr_lock_", suffix=ext)
    with os.fdopen(fd, "wb") as f:
        f.write(image_bytes)
    subprocess.Popen(
        [
            sys.executable,
            "-m",
            "server.lock_overlay",
            "--image",
            tmp_name,
            "--duration",
            str(clamped),
            "--delete-after",
        ]
    )
    return True


def create_app(
    *,
    auto_timers: bool = True,
    port: int = DEFAULT_PORT,
    enable_native_lock: bool = True,
    lock_launcher: LockLauncher | None = None,
) -> tuple[Flask, RoomManager]:
    """Create the Flask application and RoomManager for Picture Roulette."""
    rooms = RoomManager(auto_timers=auto_timers)
    app = Flask(__name__, static_folder=None)
    lan_ip = get_lan_ip()
    launcher = lock_launcher if lock_launcher is not None else _default_lock_launcher
    native_lock_available = bool(enable_native_lock and (lock_launcher is not None or sys.platform == "win32"))

    @app.after_request
    def _add_cors_headers(resp: Response) -> Response:
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        return resp

    @app.route("/api/<path:_subpath>", methods=["OPTIONS"])
    def _api_preflight(_subpath: str) -> Response:
        return Response(status=204)

    @app.get("/api/health")
    def api_health() -> Response:
        return jsonify(
            {
                "ok": True,
                "game": "picture_roulette",
                "lan_url": f"http://{lan_ip}:{port}",
                "port": port,
                "rooms_count": rooms.count_rooms(),
                "native_lock_available": native_lock_available,
            }
        )

    @app.get("/api/rooms")
    def api_rooms() -> Response:
        return jsonify({"ok": True, "rooms": rooms.list_rooms()})

    @app.post("/api/rooms/<room_id>/join")
    def api_room_join(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        name = str(data.get("name") or "Player")
        avatar = str(data.get("avatar") or "")
        pid = data.get("player_id")
        pid_str = str(pid) if pid else None
        settings = data.get("settings") if isinstance(data.get("settings"), dict) else None

        room = rooms.get_or_create_room(room_id)
        try:
            joined = room.join_human(
                name=name,
                avatar=avatar,
                player_id=pid_str,
                initial_settings=settings,
            )
        except ValueError as exc:
            return jsonify({"ok": False, "error": str(exc)}), 409
        return jsonify({"ok": True, "room_id": room.room_id, **joined})

    @app.post("/api/rooms/<room_id>/leave")
    def api_room_leave(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        room = rooms.get_or_create_room(room_id)
        return jsonify({"ok": True, "removed": room.leave_human(player_id)})

    @app.get("/api/rooms/<room_id>/state")
    def api_room_state(room_id: str) -> Response:
        player_id = request.args.get("player_id") or None
        room = rooms.get_or_create_room(room_id)
        return jsonify({"ok": True, "room_id": room.room_id, **room.get_snapshot(player_id)})

    @app.get("/api/rooms/<room_id>/stream")
    def api_room_stream(room_id: str) -> Response:
        player_id = request.args.get("player_id") or "spectator"
        room = rooms.get_or_create_room(room_id)
        sub_q = room.subscribe(player_id)

        def _events() -> Iterator[str]:
            try:
                while True:
                    try:
                        event_name, payload = sub_q.get(timeout=15.0)
                        yield f"event: {event_name}\ndata: {json.dumps(payload, separators=(',', ':'))}\n\n"
                    except queue.Empty:
                        yield ": ping\n\n"
            finally:
                room.unsubscribe(player_id, sub_q)

        return Response(
            _events(),
            mimetype="text/event-stream",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
        )

    @app.post("/api/rooms/<room_id>/ready")
    def api_room_ready(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        ready = bool(data.get("ready", True))
        room = rooms.get_or_create_room(room_id)
        res = room.set_ready(player_id, ready)
        return jsonify(res), (200 if res.get("ok") else 400)

    @app.post("/api/rooms/<room_id>/host-config")
    def api_room_host_config(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        rt = data.get("ready_threshold")
        ll = data.get("lobby_limit")
        sa = data.get("show_avatars")
        fd = data.get("flash_duration_sec")
        room = rooms.get_or_create_room(room_id)
        res = room.configure_host(
            player_id,
            ready_threshold=int(rt) if rt is not None and not isinstance(rt, bool) else rt,
            lobby_limit=int(ll) if ll is not None and not isinstance(ll, bool) else ll,
            show_avatars=bool(sa) if sa is not None else None,
            flash_duration_sec=fd,
        )
        if res.get("ok"):
            return jsonify(res), 200
        err_msg = str(res.get("error") or "")
        code = 403 if "host" in err_msg.lower() else 400
        return jsonify(res), code

    @app.post("/api/rooms/<room_id>/host-image")
    def api_room_host_image_post(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        data_url_raw = data.get("data_url")
        data_url = str(data_url_raw) if isinstance(data_url_raw, str) and data_url_raw else None
        filename = str(data.get("filename") or "")
        room = rooms.get_or_create_room(room_id)
        res = room.set_host_image(player_id, data_url, filename)
        if res.get("ok"):
            return jsonify(res), 200
        err_msg = str(res.get("error") or "")
        code = 403 if "host" in err_msg.lower() else 400
        return jsonify(res), code

    @app.get("/api/rooms/<room_id>/host-image")
    def api_room_host_image_get(room_id: str) -> tuple[Response, int] | Response:
        room = rooms.get_or_create_room(room_id)
        decoded = room.get_host_image_bytes()
        if decoded is None:
            return jsonify({"ok": False, "error": "No host picture set"}), 404
        raw_bytes, mime = decoded
        return Response(raw_bytes, mimetype=mime, headers={"Cache-Control": "no-store"})

    @app.post("/api/rooms/<room_id>/next-round")
    def api_room_next_round(room_id: str) -> Response:
        room = rooms.get_or_create_room(room_id)
        return jsonify(room.next_round())

    @app.post("/api/rooms/<room_id>/settings")
    def api_room_settings(room_id: str) -> Response:
        data = request.get_json(silent=True) or {}
        room = rooms.get_or_create_room(room_id)
        updated = room.update_settings(data if isinstance(data, dict) else {})
        return jsonify({"ok": True, "settings": updated})

    @app.post("/api/local/trigger-lock")
    def api_local_trigger_lock() -> tuple[Response, int] | Response:
        if (request.remote_addr or "") not in ("127.0.0.1", "::1", "localhost"):
            return jsonify({"ok": False, "error": "Localhost only"}), 403
        if not native_lock_available:
            return jsonify({"ok": False, "error": "Native lock disabled"}), 503

        data = request.get_json(silent=True) or {}
        room_id = str(data.get("room_id") or "")
        player_id = str(data.get("player_id") or "")
        raw_round = data.get("round_number")
        if not room_id or not player_id or isinstance(raw_round, bool) or not isinstance(raw_round, int):
            return jsonify({"ok": False, "error": "room_id, player_id, and round_number are required"}), 400

        room = rooms.get_or_create_room(room_id)
        ok, err, duration_sec = room.claim_local_lock(player_id, raw_round)
        if not ok:
            status = 403 if "not the chosen" in err.lower() else 409
            return jsonify({"ok": False, "error": err}), status

        decoded = room.get_host_image_bytes()
        if decoded is not None:
            img_bytes, mime = decoded
            ext = _mime_to_ext(mime)
        elif FALLBACK_IMAGE.is_file():
            img_bytes = FALLBACK_IMAGE.read_bytes()
            ext = ".png"
        else:
            return jsonify({"ok": False, "error": "No punishment image available"}), 404

        clamped = clamp_duration(float(duration_sec))
        launched = launcher(img_bytes, ext, clamped)
        return jsonify({"ok": launched, "duration_sec": clamped})

    @app.get("/")
    def serve_index() -> Response:
        return send_from_directory(GAME_DIR, "index.html")

    @app.get("/<path:asset_path>")
    def serve_asset(asset_path: str) -> Response:
        return send_from_directory(GAME_DIR, asset_path)

    return app, rooms


def main() -> None:
    parser = argparse.ArgumentParser(description="Picture Roulette Host Server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PICTURE_ROULETTE_PORT", DEFAULT_PORT)))
    parser.add_argument("--open-browser", action="store_true")
    parser.add_argument("--player", default=os.environ.get("COOP_PLAYER_NAME", ""))
    parser.add_argument("--room", default=os.environ.get("COOP_LOBBY_ID", ""))
    parser.add_argument("--lang", default=os.environ.get("COOP_LANG", ""))
    parser.add_argument("--theme", default=os.environ.get("COOP_THEME", ""))
    args = parser.parse_args()

    app, _rooms = create_app(port=args.port)
    lan_ip = get_lan_ip()
    print(f"Picture Roulette listening on http://127.0.0.1:{args.port} (LAN: http://{lan_ip}:{args.port})")

    if args.open_browser:
        q: dict[str, str] = {}
        if args.player.strip():
            q["player"] = args.player.strip()
        if args.room.strip():
            q["lobby"] = args.room.strip()
        if args.lang.strip():
            q["lang"] = args.lang.strip()
        if args.theme.strip():
            q["theme"] = args.theme.strip()
        qs = f"?{urlencode(q)}" if q else ""
        threading.Timer(0.6, lambda: webbrowser.open(f"http://127.0.0.1:{args.port}/{qs}")).start()

    app.run(host=args.host, port=args.port, threaded=True, use_reloader=False)


if __name__ == "__main__":
    main()
