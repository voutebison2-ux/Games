from __future__ import annotations

import random
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server.app import create_app  # noqa: E402
from server.battleship_engine import (  # noqa: E402
    BOARD_SIZE,
    FLEET_SPEC,
    BattleshipMatch,
    CellShotState,
    choose_ai_shot,
    generate_random_fleet,
    validate_placement,
)
from server.llm_bot import LocalLLMBotEngine  # noqa: E402


def _place_standard_fleet(match: BattleshipMatch, player_id: str) -> None:
    for row, (ship_id, _length) in enumerate(FLEET_SPEC):
        ok, err = match.place_ship(player_id, ship_id, row, 0, "H")
        assert ok, f"Failed placing {ship_id}: {err}"


def test_placement_validation_and_bounds() -> None:
    match = BattleshipMatch("TEST-1")
    match.add_player("p1", "Alice", "#0088ff")
    match.add_player("p2", "Bob", "#38bdf8")
    assert match.phase == "placement"

    # Out of bounds
    ok, _ = match.place_ship("p1", "carrier", 0, 7, "H")
    assert not ok

    # Valid placement
    ok, _ = match.place_ship("p1", "carrier", 0, 0, "H")
    assert ok

    # Overlap
    ok, _ = match.place_ship("p1", "battleship", 0, 2, "V")
    assert not ok

    # Incomplete fleet cannot ready
    ok, _ = match.set_ready("p1")
    assert not ok

    # Complete fleet validation
    fleet = generate_random_fleet(random.Random(42))
    ok, err = validate_placement(fleet)
    assert ok, err


def test_firing_sinking_fog_of_war_and_win() -> None:
    match = BattleshipMatch("TEST-2")
    match.add_player("p1", "Alice", "#0088ff")
    match.add_player("p2", "Bob", "#38bdf8")

    _place_standard_fleet(match, "p1")
    _place_standard_fleet(match, "p2")

    assert match.set_ready("p1")[0]
    assert match.set_ready("p2")[0]
    assert match.phase == "battle"
    assert match.current_turn_player_id == "p1"

    # Fog of war: p1 view must NOT expose p2's unhit ships during battle
    p1_view = match.to_view("p1")
    p2_entry = next(p for p in p1_view["players"] if p["player_id"] == "p2")
    assert all(len(s["cells"]) == 0 for s in p2_entry["ships"])

    # Out-of-turn shot rejected
    bad = match.fire_shot("p2", 0, 0)
    assert not bad["ok"]

    # Sink all 5 of p2's ships while p2 fires at empty bottom row/cols
    p2_miss_col = 9
    p2_miss_row = 9
    for row, (ship_id, length) in enumerate(FLEET_SPEC):
        for col in range(length):
            res = match.fire_shot("p1", row, col)
            assert res["ok"]
            assert res["result"] == "hit"
            if col == length - 1:
                assert res["sunk_ship"] == ship_id
            if match.phase == "battle":
                # p2 fires at misses in rows 6..9
                r2 = 6 + (p2_miss_row % 4)
                c2 = p2_miss_col
                res2 = match.fire_shot("p2", r2, c2)
                assert res2["ok"]
                assert res2["result"] == "miss"
                p2_miss_col -= 1
                if p2_miss_col < 0:
                    p2_miss_col = 9
                    p2_miss_row -= 1

    assert match.phase == "finished"
    assert match.winner_id == "p1"

    # Duplicate shot after finish rejected
    after = match.fire_shot("p1", 9, 9)
    assert not after["ok"]

    # On finished, enemy ships are revealed in view
    fin_view = match.to_view("p1")
    p2_fin = next(p for p in fin_view["players"] if p["player_id"] == "p2")
    assert all(len(s["cells"]) > 0 for s in p2_fin["ships"])


def test_ai_shot_selection_difficulties() -> None:
    rng = random.Random(123)
    for diff in ("easy", "medium", "hard"):
        shots: dict[tuple[int, int], CellShotState] = {(0, 0): "miss", (4, 4): "hit"}
        r, c = choose_ai_shot(shots, [5, 4, 3, 3, 2], diff, rng=rng)
        assert 0 <= r < BOARD_SIZE and 0 <= c < BOARD_SIZE
        assert (r, c) not in shots

    # Medium target mode picks orthogonal neighbor of active hit
    shots_target: dict[tuple[int, int], CellShotState] = {(5, 5): "hit"}
    r, c = choose_ai_shot(shots_target, [4, 3], "medium", rng=rng)
    assert (r, c) in {(4, 5), (6, 5), (5, 4), (5, 6)}


def test_flask_api_flow() -> None:
    engine = LocalLLMBotEngine(auto_load=False)
    app, rooms, _ = create_app(llm_engine=engine, auto_schedule_bots=False, start_watchdog=False)
    client = app.test_client()
    try:
        health = client.get("/api/health")
        assert health.status_code == 200
        hdata = health.get_json()
        assert hdata["ok"] is True

        join = client.post(
            "/api/rooms/API-TEST/join",
            json={"name": "Commander", "settings": {"bots_enabled": True, "bot_difficulty": "hard"}},
        )
        assert join.status_code == 200
        jdata = join.get_json()
        pid = jdata["player_id"]
        assert jdata["state"]["phase"] == "placement"

        rand = client.post("/api/rooms/API-TEST/place", json={"player_id": pid, "mode": "randomize"})
        assert rand.status_code == 200

        ready = client.post("/api/rooms/API-TEST/ready", json={"player_id": pid})
        assert ready.status_code == 200
        assert ready.get_json()["state"]["phase"] == "battle"

        fire = client.post("/api/rooms/API-TEST/fire", json={"player_id": pid, "row": 0, "col": 0})
        assert fire.status_code == 200
        assert fire.get_json()["ok"] is True

        chat = client.post("/api/rooms/API-TEST/chat", json={"player_id": pid, "text": "Hello fleet!"})
        assert chat.status_code == 200

        settings = client.post(
            "/api/rooms/API-TEST/settings",
            json={"bots_enabled": True, "bot_difficulty": "easy", "language": "fr"},
        )
        assert settings.status_code == 200
        assert settings.get_json()["settings"]["bot_difficulty"] == "easy"

        rematch = client.post("/api/rooms/API-TEST/rematch")
        assert rematch.status_code == 200
    finally:
        rooms.close_all()
