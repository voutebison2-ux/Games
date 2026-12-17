from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server.app import create_app  # noqa: E402
from server.roulette_engine import RouletteMatch  # noqa: E402


def test_unlimited_and_custom_lobby_limits() -> None:
    match = RouletteMatch("RR-1")
    # Default limit 0 = unlimited, add 14 players
    for i in range(14):
        match.add_player(f"p{i}", f"Player{i}", "#0088ff")
    assert len(match.players) == 14
    assert match.host_id == "p0"

    # Custom lobby limit enforcement
    limited = RouletteMatch("RR-2")
    limited.add_player("h", "Host", "#0088ff")
    ok, err = limited.configure_host("h", lobby_limit=2)
    assert ok, err
    limited.add_player("g1", "Guest1", "#38bdf8")
    with pytest.raises(ValueError):
        limited.add_player("g2", "Guest2", "#f472b6")


def test_ready_thresholds_25_50_75_and_avatar_toggle() -> None:
    match = RouletteMatch("RR-THRESH")
    for i in range(4):
        match.add_player(f"p{i}", f"User{i}", f"https://img/{i}.png")

    # 75% requires 3/4 players
    assert match.configure_host("p0", ready_threshold=75, show_avatars=False)[0]
    match.set_ready("p0", True)
    match.set_ready("p1", True)
    assert match.phase == "lobby"

    # Avatar hiding in view during lobby
    view = match.to_view("p1")
    assert view["show_avatars"] is False
    assert all(ch["avatar"] == "" and ch["name"] == "???" for ch in view["chambers"] if ch["occupied"])

    # 3rd ready hits 75% -> triggers spin!
    match.set_ready("p2", True)
    assert match.phase == "spinning"
    assert match.chosen_player_id is not None

    match.advance_to_shooting()
    assert match.phase == "shooting"
    match.finish_round()
    assert match.phase == "result"

    # Non-host cannot change host settings
    ok_guest, _ = match.configure_host("p1", ready_threshold=25)
    assert not ok_guest

    # 25% of 4 = 1 player
    match.reset_round()
    assert match.configure_host("p0", ready_threshold=25, show_avatars=True)[0]
    match.set_ready("p1", True)
    assert match.phase == "spinning"


def test_flask_api_and_bundled_chosen_mp3() -> None:
    app, rooms = create_app(auto_timers=False)
    client = app.test_client()
    try:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.get_json()["game"] == "russian_roulette"

        join = client.post(
            "/api/rooms/RR-API/join",
            json={"name": "HostPlayer", "settings": {"bots_enabled": True, "bot_count": 3, "bot_difficulty": "medium"}},
        )
        assert join.status_code == 200
        pid = join.get_json()["player_id"]

        cfg = client.post(
            "/api/rooms/RR-API/host-config",
            json={"player_id": pid, "ready_threshold": 25, "lobby_limit": 0, "show_avatars": False},
        )
        assert cfg.status_code == 200
        assert cfg.get_json()["state"]["ready_threshold"] == 25

        ready = client.post("/api/rooms/RR-API/ready", json={"player_id": pid, "ready": True})
        assert ready.status_code == 200
        assert ready.get_json()["state"]["phase"] == "spinning"

        mp3 = client.get("/assets/chosen.mp3")
        assert mp3.status_code == 200
        assert len(mp3.data) > 1000
    finally:
        rooms.close_all()


def test_host_custom_sound_upload_and_reset() -> None:
    app, rooms = create_app(auto_timers=False)
    client = app.test_client()
    try:
        j_host = client.post("/api/rooms/RR-SND/join", json={"name": "Host"}).get_json()
        j_guest = client.post("/api/rooms/RR-SND/join", json={"name": "Guest"}).get_json()
        host_id = j_host["player_id"]
        guest_id = j_guest["player_id"]

        sample_b64 = "data:audio/mpeg;base64,SUQzAwAAAAAA"

        # Guest rejected with 403
        bad = client.post(
            "/api/rooms/RR-SND/custom-sound",
            json={"player_id": guest_id, "data_url": sample_b64, "filename": "boom.mp3"},
        )
        assert bad.status_code == 403

        # Host upload succeeds
        ok = client.post(
            "/api/rooms/RR-SND/custom-sound",
            json={"player_id": host_id, "data_url": sample_b64, "filename": "boom.mp3"},
        )
        assert ok.status_code == 200
        st = ok.get_json()["state"]
        assert st["has_custom_sound"] is True
        assert st["custom_sound_name"] == "boom.mp3"
        assert st["custom_sound_version"] == 1

        # GET returns decoded audio bytes
        got = client.get("/api/rooms/RR-SND/custom-sound")
        assert got.status_code == 200
        assert got.mimetype == "audio/mpeg"
        assert got.data.startswith(b"ID3")

        # Host reset restores default
        rst = client.post(
            "/api/rooms/RR-SND/custom-sound",
            json={"player_id": host_id, "data_url": None, "filename": ""},
        )
        assert rst.status_code == 200
        assert rst.get_json()["state"]["has_custom_sound"] is False
        assert client.get("/api/rooms/RR-SND/custom-sound").status_code == 404
    finally:
        rooms.close_all()
