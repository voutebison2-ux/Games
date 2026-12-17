from __future__ import annotations

import argparse
from collections.abc import Iterator
import json
import os
from pathlib import Path
import queue
import socket
import threading
from urllib.parse import urlencode
import webbrowser

from flask import Flask, Response, jsonify, request, send_from_directory

from server.room_manager import RoomManager

GAME_DIR = Path(__file__).resolve().parent.parent / "game"
DEFAULT_PORT = 54558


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


def create_app(*, auto_timers: bool = True, port: int = DEFAULT_PORT) -> tuple[Flask, RoomManager]:
    """Create the Flask application and RoomManager for Russian Roulette."""
    rooms = RoomManager(auto_timers=auto_timers)
    app = Flask(__name__, static_folder=None)
    lan_ip = get_lan_ip()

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
                "game": "russian_roulette",
                "lan_url": f"http://{lan_ip}:{port}",
                "port": port,
                "rooms_count": rooms.count_rooms(),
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
        room = rooms.get_or_create_room(room_id)
        res = room.configure_host(
            player_id,
            ready_threshold=int(rt) if rt is not None else None,
            lobby_limit=int(ll) if ll is not None else None,
            show_avatars=bool(sa) if sa is not None else None,
        )
        return jsonify(res), (200 if res.get("ok") else 403)

    @app.post("/api/rooms/<room_id>/custom-sound")
    def api_room_custom_sound_post(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        data_url_raw = data.get("data_url")
        data_url = str(data_url_raw) if isinstance(data_url_raw, str) and data_url_raw else None
        filename = str(data.get("filename") or "")
        room = rooms.get_or_create_room(room_id)
        res = room.set_custom_sound(player_id, data_url, filename)
        if res.get("ok"):
            return jsonify(res), 200
        err_msg = str(res.get("error") or "")
        code = 403 if "host" in err_msg.lower() else 400
        return jsonify(res), code

    @app.get("/api/rooms/<room_id>/custom-sound")
    def api_room_custom_sound_get(room_id: str) -> tuple[Response, int] | Response:
        room = rooms.get_or_create_room(room_id)
        decoded = room.get_custom_sound_bytes()
        if decoded is None:
            return jsonify({"ok": False, "error": "No custom sound set"}), 404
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

    @app.get("/")
    def serve_index() -> Response:
        return send_from_directory(GAME_DIR, "index.html")

    @app.get("/<path:asset_path>")
    def serve_asset(asset_path: str) -> Response:
        return send_from_directory(GAME_DIR, asset_path)

    return app, rooms


def main() -> None:
    parser = argparse.ArgumentParser(description="Russian Roulette Host Server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("ROULETTE_PORT", DEFAULT_PORT)))
    parser.add_argument("--open-browser", action="store_true")
    parser.add_argument("--player", default=os.environ.get("COOP_PLAYER_NAME", ""))
    parser.add_argument("--room", default=os.environ.get("COOP_LOBBY_ID", ""))
    parser.add_argument("--lang", default=os.environ.get("COOP_LANG", ""))
    parser.add_argument("--theme", default=os.environ.get("COOP_THEME", ""))
    args = parser.parse_args()

    app, _rooms = create_app(port=args.port)
    lan_ip = get_lan_ip()
    print(f"Russian Roulette listening on http://127.0.0.1:{args.port} (LAN: http://{lan_ip}:{args.port})")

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
