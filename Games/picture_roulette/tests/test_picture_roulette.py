from __future__ import annotations

import base64
from io import BytesIO
import json
import math
from pathlib import Path
import sys

from PIL import Image
import pytest

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server.app import create_app  # noqa: E402
from server.lock_overlay import (  # noqa: E402
    LLKHF_ALTDOWN,
    VK_ESCAPE,
    VK_F4,
    VK_LMENU,
    VK_LWIN,
    VK_MENU,
    VK_RMENU,
    VK_RWIN,
    VK_SPACE,
    VK_TAB,
    clamp_duration,
    should_block_key,
)
from server.roulette_engine import MAX_IMAGE_DATA_URL_LEN, PictureRouletteMatch  # noqa: E402


def _make_image_data_url(fmt: str, mime: str) -> str:
    buf = BytesIO()
    img = Image.new("RGB", (32, 32), "#ef4444")
    img.save(buf, format=fmt)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def test_unlimited_and_custom_lobby_limits() -> None:
    match = PictureRouletteMatch("PR-1")
    for i in range(14):
        match.add_player(f"p{i}", f"Player{i}", "#0088ff")
    assert len(match.players) == 14
    assert match.host_id == "p0"

    limited = PictureRouletteMatch("PR-2")
    limited.add_player("h", "Host", "#0088ff")
    ok, err = limited.configure_host("h", lobby_limit=2)
    assert ok, err
    limited.add_player("g1", "Guest1", "#38bdf8")
    with pytest.raises(ValueError):
        limited.add_player("g2", "Guest2", "#f472b6")


def test_ready_thresholds_25_50_75_and_avatar_toggle() -> None:
    match = PictureRouletteMatch("PR-THRESH")
    for i in range(4):
        match.add_player(f"p{i}", f"User{i}", f"https://img/{i}.png")

    assert match.configure_host("p0", ready_threshold=75, show_avatars=False)[0]
    match.set_ready("p0", True)
    match.set_ready("p1", True)
    assert match.phase == "lobby"

    view = match.to_view("p1")
    assert view["show_avatars"] is False
    assert all(ch["avatar"] == "" and ch["name"] == "???" for ch in view["chambers"] if ch["occupied"])

    match.set_ready("p2", True)
    assert match.phase == "spinning"
    assert match.chosen_player_id is not None

    match.advance_to_shooting()
    assert match.phase == "shooting"
    match.finish_round()
    assert match.phase == "result"

    ok_guest, _ = match.configure_host("p1", ready_threshold=25)
    assert not ok_guest

    match.reset_round()
    assert match.configure_host("p0", ready_threshold=25, show_avatars=True)[0]
    match.set_ready("p1", True)
    assert match.phase == "spinning"


def test_flash_duration_validation_1_to_10() -> None:
    match = PictureRouletteMatch("PR-DUR")
    match.add_player("h", "Host", "#0088ff")
    match.add_player("g", "Guest", "#38bdf8")

    for sec in (1, 5, 10):
        ok, err = match.configure_host("h", flash_duration_sec=sec)
        assert ok, err
        assert match.flash_duration_sec == sec

    for bad in (0, -1, 11, 60, True):  # type: ignore[arg-type]
        ok, _ = match.configure_host("h", flash_duration_sec=bad)  # type: ignore[arg-type]
        assert not ok

    ok_guest, _ = match.configure_host("g", flash_duration_sec=7)
    assert not ok_guest


def test_host_image_upload_formats_validation_and_reset() -> None:
    app, rooms = create_app(auto_timers=False, enable_native_lock=False)
    client = app.test_client()
    try:
        j_host = client.post("/api/rooms/PR-IMG/join", json={"name": "Host"}).get_json()
        j_guest = client.post("/api/rooms/PR-IMG/join", json={"name": "Guest"}).get_json()
        host_id = j_host["player_id"]
        guest_id = j_guest["player_id"]

        for fmt, mime, ext in [
            ("PNG", "image/png", "png"),
            ("JPEG", "image/jpeg", "jpg"),
            ("WEBP", "image/webp", "webp"),
            ("GIF", "image/gif", "gif"),
        ]:
            sample_url = _make_image_data_url(fmt, mime)
            bad = client.post(
                "/api/rooms/PR-IMG/host-image",
                json={"player_id": guest_id, "data_url": sample_url, "filename": f"pic.{ext}"},
            )
            assert bad.status_code == 403

            ok = client.post(
                "/api/rooms/PR-IMG/host-image",
                json={"player_id": host_id, "data_url": sample_url, "filename": f"pic.{ext}"},
            )
            assert ok.status_code == 200
            st = ok.get_json()["state"]
            assert st["has_host_image"] is True
            assert st["host_image_name"] == f"pic.{ext}"

            got = client.get("/api/rooms/PR-IMG/host-image")
            assert got.status_code == 200
            assert got.mimetype == mime
            assert len(got.data) > 20

        # Invalid MIME
        bad_mime = client.post(
            "/api/rooms/PR-IMG/host-image",
            json={"player_id": host_id, "data_url": "data:text/plain;base64,aGVsbG8=", "filename": "x.txt"},
        )
        assert bad_mime.status_code == 400

        # Corrupt base64 / non-image bytes
        corrupt = client.post(
            "/api/rooms/PR-IMG/host-image",
            json={"player_id": host_id, "data_url": "data:image/png;base64,bm90YW5pbWFnZQ==", "filename": "bad.png"},
        )
        assert corrupt.status_code == 400

        # Oversized payload
        oversized = "data:image/png;base64," + ("A" * (MAX_IMAGE_DATA_URL_LEN + 10))
        too_big = client.post(
            "/api/rooms/PR-IMG/host-image",
            json={"player_id": host_id, "data_url": oversized, "filename": "huge.png"},
        )
        assert too_big.status_code == 400

        # Reset restores 404
        rst = client.post(
            "/api/rooms/PR-IMG/host-image",
            json={"player_id": host_id, "data_url": None, "filename": ""},
        )
        assert rst.status_code == 200
        assert rst.get_json()["state"]["has_host_image"] is False
        assert client.get("/api/rooms/PR-IMG/host-image").status_code == 404
    finally:
        rooms.close_all()


def test_lock_overlay_clamp_duration_and_key_blocking() -> None:
    assert clamp_duration(-5.0) == 1.0
    assert clamp_duration(0.0) == 1.0
    assert clamp_duration(1.0) == 1.0
    assert clamp_duration(7.5) == 7.5
    assert clamp_duration(10.0) == 10.0
    assert clamp_duration(99.0) == 10.0
    assert clamp_duration(float("nan")) == 5.0
    assert clamp_duration(float("inf")) == 5.0
    assert not math.isnan(clamp_duration(float("-inf")))

    # Blocked combinations and keys
    assert should_block_key(VK_TAB, LLKHF_ALTDOWN)
    assert should_block_key(VK_F4, LLKHF_ALTDOWN)
    assert should_block_key(VK_ESCAPE, LLKHF_ALTDOWN)
    assert should_block_key(VK_SPACE, LLKHF_ALTDOWN)
    assert should_block_key(VK_LWIN, 0)
    assert should_block_key(VK_RWIN, 0)
    assert should_block_key(VK_ESCAPE, 0)
    assert should_block_key(VK_TAB, 0)
    assert should_block_key(VK_F4, 0)
    assert should_block_key(VK_MENU, 0)
    assert should_block_key(VK_LMENU, 0)
    assert should_block_key(VK_RMENU, 0)
    assert should_block_key(VK_ESCAPE, 0, ctrl_down=True)

    # Normal keys remain allowed
    assert not should_block_key(0x41, 0)  # 'A'
    assert not should_block_key(VK_SPACE, 0)


def test_local_trigger_lock_endpoint_and_static_assets() -> None:
    calls: list[tuple[bytes, str, float]] = []

    def fake_launcher(img_bytes: bytes, ext: str, dur: float) -> bool:
        calls.append((img_bytes, ext, dur))
        return True

    app, rooms = create_app(auto_timers=False, enable_native_lock=True, lock_launcher=fake_launcher)
    client = app.test_client()
    try:
        health = client.get("/api/health").get_json()
        assert health["ok"] is True
        assert health["game"] == "picture_roulette"
        assert health["native_lock_available"] is True

        j_host = client.post(
            "/api/rooms/PR-LOCK/join",
            json={"name": "Host", "settings": {"bots_enabled": True, "bot_count": 1}},
        ).get_json()
        host_id = j_host["player_id"]

        cfg = client.post(
            "/api/rooms/PR-LOCK/host-config",
            json={"player_id": host_id, "ready_threshold": 25, "flash_duration_sec": 9},
        )
        assert cfg.status_code == 200
        assert cfg.get_json()["state"]["flash_duration_sec"] == 9

        sample_png = _make_image_data_url("PNG", "image/png")
        assert client.post(
            "/api/rooms/PR-LOCK/host-image",
            json={"player_id": host_id, "data_url": sample_png, "filename": "trap.png"},
        ).status_code == 200

        # Trigger spin and advance to shooting
        client.post("/api/rooms/PR-LOCK/ready", json={"player_id": host_id, "ready": True})
        room = rooms.get_or_create_room("PR-LOCK")
        room.match.advance_to_shooting()
        chosen_id = room.match.chosen_player_id
        assert chosen_id is not None
        other_id = next(p.player_id for p in room.match.players if p.player_id != chosen_id)

        # Non-localhost rejected with 403
        remote = client.post(
            "/api/local/trigger-lock",
            json={"room_id": "PR-LOCK", "player_id": chosen_id, "round_number": room.match.round_number},
            environ_base={"REMOTE_ADDR": "192.168.1.50"},
        )
        assert remote.status_code == 403

        # Wrong round rejected
        wrong_round = client.post(
            "/api/local/trigger-lock",
            json={"room_id": "PR-LOCK", "player_id": chosen_id, "round_number": 999},
        )
        assert wrong_round.status_code == 409

        # Non-loser rejected
        non_loser = client.post(
            "/api/local/trigger-lock",
            json={"room_id": "PR-LOCK", "player_id": other_id, "round_number": room.match.round_number},
        )
        assert non_loser.status_code == 403

        # Actual loser succeeds once with clamped duration <= 10
        ok_lock = client.post(
            "/api/local/trigger-lock",
            json={"room_id": "PR-LOCK", "player_id": chosen_id, "round_number": room.match.round_number},
        )
        assert ok_lock.status_code == 200
        assert ok_lock.get_json()["duration_sec"] == 9.0
        assert len(calls) == 1
        assert calls[0][1] == ".png"
        assert calls[0][2] == 9.0

        # Duplicate trigger in same round rejected
        dup_lock = client.post(
            "/api/local/trigger-lock",
            json={"room_id": "PR-LOCK", "player_id": chosen_id, "round_number": room.match.round_number},
        )
        assert dup_lock.status_code == 409

        # Required CO-OP files and static serving
        for rel in ("config.json", "icon.png", "banner.png", "run.bat", "game/index.html", "game/assets/default_punishment.png"):
            assert (ROOT / rel).is_file(), f"Missing {rel}"

        cfg_json = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
        assert cfg_json["id"] == "picture_roulette"
        assert cfg_json["entry"] == "game/index.html"

        idx_resp = client.get("/")
        assert idx_resp.status_code == 200
        assert b"./assets/" in idx_resp.data

        pun_resp = client.get("/assets/default_punishment.png")
        assert pun_resp.status_code == 200
        assert len(pun_resp.data) > 1000
    finally:
        rooms.close_all()
