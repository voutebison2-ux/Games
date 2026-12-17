from __future__ import annotations

import argparse
from collections.abc import Iterator
import json
import os
from pathlib import Path
import queue
import socket
import threading
import time
from typing import Any
from urllib.parse import urlencode
import webbrowser

from flask import Flask, Response, jsonify, request, send_from_directory

from server.battleship_engine import Orientation
from server.llm_bot import LocalLLMBotEngine
from server.room_manager import RoomManager

GAME_DIR = Path(__file__).resolve().parent.parent / "game"
DEFAULT_PORT = 54556


def get_lan_ip() -> str:
    """Detect the host PC's primary LAN IPv4 address for local multiplayer join links."""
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


def create_app(
    *,
    llm_engine: LocalLLMBotEngine | None = None,
    auto_schedule_bots: bool = True,
    start_watchdog: bool = True,
    port: int = DEFAULT_PORT,
) -> tuple[Flask, RoomManager, LocalLLMBotEngine]:
    """Create the configured Flask application, RoomManager, and LocalLLMBotEngine."""
    engine = llm_engine or LocalLLMBotEngine(auto_load=False)
    rooms = RoomManager(
        engine,
        auto_schedule_bots=auto_schedule_bots,
        start_watchdog=start_watchdog,
    )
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
                "llm_status": engine.status,
                "llm_model": engine.model_name,
                "llm_avg_latency_ms": engine.avg_latency_ms,
                "llm_inference_count": engine.inference_count,
                "llm_error": engine.error_message,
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
        player_id = data.get("player_id")
        pid_str = str(player_id) if player_id else None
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
        removed = room.leave_human(player_id)
        return jsonify({"ok": True, "removed": removed})

    @app.get("/api/rooms/<room_id>/state")
    def api_room_state(room_id: str) -> Response:
        player_id = request.args.get("player_id") or None
        room = rooms.get_or_create_room(room_id)
        snapshot = room.get_snapshot(player_id)
        return jsonify({"ok": True, "room_id": room.room_id, **snapshot})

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
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            },
        )

    @app.post("/api/rooms/<room_id>/place")
    def api_room_place(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        mode = str(data.get("mode") or "place")
        ship_id = str(data.get("ship_id") or "")
        orient_raw = str(data.get("orientation") or "H").upper()
        orientation: Orientation = "V" if orient_raw == "V" else "H"
        try:
            row = int(data.get("row", 0))
            col = int(data.get("col", 0))
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid row or col"}), 400

        room = rooms.get_or_create_room(room_id)
        res = room.place_ship(
            player_id,
            mode=mode,
            ship_id=ship_id,
            row=row,
            col=col,
            orientation=orientation,
        )
        return jsonify(res), (200 if res.get("ok") else 400)

    @app.post("/api/rooms/<room_id>/ready")
    def api_room_ready(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        room = rooms.get_or_create_room(room_id)
        res = room.set_ready(player_id)
        return jsonify(res), (200 if res.get("ok") else 400)

    @app.post("/api/rooms/<room_id>/fire")
    def api_room_fire(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        try:
            row = int(data.get("row", -1))
            col = int(data.get("col", -1))
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid coordinates"}), 400
        room = rooms.get_or_create_room(room_id)
        res = room.fire_shot(player_id, row, col)
        return jsonify(res), (200 if res.get("ok") else 400)

    @app.post("/api/rooms/<room_id>/rematch")
    def api_room_rematch(room_id: str) -> tuple[Response, int] | Response:
        room = rooms.get_or_create_room(room_id)
        ok, msg = room.rematch()
        return jsonify({"ok": ok, "message": msg}), (200 if ok else 400)

    @app.post("/api/rooms/<room_id>/chat")
    def api_room_chat(room_id: str) -> tuple[Response, int] | Response:
        data = request.get_json(silent=True) or {}
        player_id = str(data.get("player_id") or "")
        text = str(data.get("text") or "")
        if not player_id:
            return jsonify({"ok": False, "error": "player_id is required"}), 400
        room = rooms.get_or_create_room(room_id)
        ok, payload = room.handle_chat(player_id, text)
        if not ok:
            return jsonify({"ok": False, "error": payload}), 400
        assert not isinstance(payload, str)
        return jsonify({"ok": True, "message": payload.to_dict()})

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

    return app, rooms, engine


def main() -> None:
    parser = argparse.ArgumentParser(description="Battleship Arena Host Server (0.6B Local LLM)")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("BATTLESHIP_PORT", DEFAULT_PORT)))
    parser.add_argument("--no-llm", action="store_true", help="Skip loading GGUF model (tactical heuristics)")
    parser.add_argument("--open-browser", action="store_true", help="Open game UI in default browser")
    parser.add_argument("--player", default=os.environ.get("COOP_PLAYER_NAME", ""))
    parser.add_argument("--room", default=os.environ.get("COOP_LOBBY_ID", ""))
    parser.add_argument("--lang", default=os.environ.get("COOP_LANG", ""))
    parser.add_argument("--theme", default=os.environ.get("COOP_THEME", ""))
    args = parser.parse_args()

    engine = LocalLLMBotEngine(auto_load=not args.no_llm)
    app, _rooms, _ = create_app(llm_engine=engine, port=args.port)

    lan_ip = get_lan_ip()
    print(f"Battleship Arena host listening on http://127.0.0.1:{args.port} (LAN: http://{lan_ip}:{args.port})")

    if args.open_browser:
        query_dict: dict[str, str] = {}
        if args.player.strip():
            query_dict["player"] = args.player.strip()
        if args.room.strip():
            query_dict["lobby"] = args.room.strip()
        if args.lang.strip():
            query_dict["lang"] = args.lang.strip()
        if args.theme.strip():
            query_dict["theme"] = args.theme.strip()
        qs = f"?{urlencode(query_dict)}" if query_dict else ""
        url = f"http://127.0.0.1:{args.port}/{qs}"
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    app.run(host=args.host, port=args.port, threaded=True, use_reloader=False)


if __name__ == "__main__":
    main()
