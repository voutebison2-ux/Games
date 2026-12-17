from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server.app import create_app  # noqa: E402

ALLOWLISTED_EXTS = {
    ".html", ".htm", ".js", ".mjs", ".css", ".json", ".png", ".jpg", ".jpeg",
    ".webp", ".gif", ".svg", ".ico", ".wav", ".mp3", ".ogg", ".woff", ".woff2", ".ttf", ".wasm"
}


def test_config_schema_and_assets() -> None:
    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    assert cfg["id"] == "bomber_arena"
    assert cfg["title"] == "Bomber Arena"
    assert cfg["entry"] == "game/index.html"
    assert isinstance(cfg["max_players_per_server"], int)
    assert cfg["creator"] == "CO-OP"
    assert isinstance(cfg["tags"], list) and len(cfg["tags"]) > 0
    assert cfg["settings"] == ["bots_enabled", "bot_count", "bot_difficulty"]

    icon_path = ROOT / "icon.png"
    banner_path = ROOT / "banner.png"
    assert icon_path.is_file()
    assert banner_path.is_file()
    assert (ROOT / "run.bat").is_file()
    assert (ROOT / "game" / "index.html").is_file()

    with Image.open(icon_path) as icon_img:
        w, h = icon_img.size
        assert w == h and w >= 256

    with Image.open(banner_path) as banner_img:
        w, h = banner_img.size
        assert abs((w / h) - (16 / 9)) < 0.02

    for p in (ROOT / "game").rglob("*"):
        if p.is_file():
            assert p.suffix.lower() in ALLOWLISTED_EXTS


def test_flask_health_and_static() -> None:
    app = create_app()
    client = app.test_client()

    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["ok"] is True
    assert data["game"] == "bomber_arena"

    idx = client.get("/")
    assert idx.status_code == 200
    html = idx.data.decode("utf-8")
    assert "./assets/" in html
    assert '"/assets/' not in html
    assert "http://" not in html and "https://" not in html


def test_gamerules_client_compliance() -> None:
    src_dir = ROOT / "client" / "src"
    files = list(src_dir.glob("*.ts")) + list(src_dir.glob("*.css"))
    assert len(files) >= 6

    forbidden = ["localStorage", "sessionStorage", "document.cookie", "window.open(", ".stopPropagation("]
    for path in files:
        content = path.read_text(encoding="utf-8")
        for token in forbidden:
            assert token not in content, f"Forbidden token {token} found in {path.name}"

    ui_ts = (src_dir / "ui.ts").read_text(encoding="utf-8")
    assert "coop.chat." in ui_ts
    for bad_label in ("[0.6B]", "[0.5B]", "ollama", "fallback"):
        assert bad_label not in ui_ts

    i18n_ts = (src_dir / "i18n.ts").read_text(encoding="utf-8")
    en_match = re.search(r"const EN = \{(.*?)\} as const;", i18n_ts, re.S)
    fr_match = re.search(r"const FR: Record<TranslationKey, string> = \{(.*?)\};", i18n_ts, re.S)
    de_match = re.search(r"const DE: Record<TranslationKey, string> = \{(.*?)\};", i18n_ts, re.S)
    assert en_match and fr_match and de_match

    key_pat = re.compile(r"^\s*([A-Za-z0-9_]+)\s*:", re.M)
    en_keys = set(key_pat.findall(en_match.group(1)))
    fr_keys = set(key_pat.findall(fr_match.group(1)))
    de_keys = set(key_pat.findall(de_match.group(1)))
    assert len(en_keys) >= 35
    assert en_keys == fr_keys == de_keys
