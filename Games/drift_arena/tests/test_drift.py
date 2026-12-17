from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server.app import create_app  # noqa: E402


def test_config_schema() -> None:
    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    assert cfg["id"] == "drift_arena"
    assert cfg["entry"] == "game/index.html"
    assert isinstance(cfg["max_players_per_server"], int)
    assert (ROOT / "icon.png").is_file()
    assert (ROOT / "banner.png").is_file()
    assert (ROOT / "run.bat").is_file()


def test_flask_health_and_static() -> None:
    app = create_app()
    client = app.test_client()
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["ok"] is True
    assert data["game"] == "drift_arena"

    idx = client.get("/")
    assert idx.status_code == 200
    assert b"./assets/" in idx.data
