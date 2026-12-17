from __future__ import annotations

import argparse
import os
from pathlib import Path
import threading
from urllib.parse import urlencode
import webbrowser

from flask import Flask, Response, jsonify, send_from_directory

GAME_DIR = Path(__file__).resolve().parent.parent / "game"
DEFAULT_PORT = 54561


def create_app(*, port: int = DEFAULT_PORT) -> Flask:
    """Create the Flask static and health host server for Bomber Arena."""
    app = Flask(__name__, static_folder=None)

    @app.after_request
    def _add_cors_headers(resp: Response) -> Response:
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        return resp

    @app.get("/api/health")
    def api_health() -> Response:
        return jsonify({"ok": True, "game": "bomber_arena", "port": port})

    @app.get("/")
    def serve_index() -> Response:
        return send_from_directory(GAME_DIR, "index.html")

    @app.get("/<path:asset_path>")
    def serve_asset(asset_path: str) -> Response:
        return send_from_directory(GAME_DIR, asset_path)

    return app


def main() -> None:
    parser = argparse.ArgumentParser(description="Bomber Arena Host Server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("BOMBER_ARENA_PORT", DEFAULT_PORT)))
    parser.add_argument("--open-browser", action="store_true")
    parser.add_argument("--player", default=os.environ.get("COOP_PLAYER_NAME", ""))
    parser.add_argument("--room", default=os.environ.get("COOP_LOBBY_ID", ""))
    parser.add_argument("--lang", default=os.environ.get("COOP_LANG", ""))
    parser.add_argument("--theme", default=os.environ.get("COOP_THEME", ""))
    args = parser.parse_args()

    app = create_app(port=args.port)
    print(f"Bomber Arena listening on http://127.0.0.1:{args.port}")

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
