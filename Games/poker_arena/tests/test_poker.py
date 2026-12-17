from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from server.app import create_app
from server.llm_bot import (
    BOT_PERSONAS,
    BotDecisionContext,
    LocalLLMBotEngine,
    clean_bot_chat,
    heuristic_decision,
    sanitize_decision,
    strip_thinking_and_extract_json,
)
from server.poker_engine import Card, PokerTable, evaluate_best_hand


def _cards(*codes: str) -> list[Card]:
    return [Card.from_code(c) for c in codes]


def test_evaluate_all_ten_categories_and_ties() -> None:
    royal = evaluate_best_hand(_cards("As", "Ks", "Qs", "Js", "Ts", "2d", "3c"))
    sf = evaluate_best_hand(_cards("9h", "8h", "7h", "6h", "5h", "Ad", "Kc"))
    quads = evaluate_best_hand(_cards("Ac", "Ad", "Ah", "As", "Kd", "4s", "2c"))
    full = evaluate_best_hand(_cards("Kh", "Kd", "Kc", "Qs", "Qd", "3h", "2c"))
    flush = evaluate_best_hand(_cards("As", "Js", "9s", "6s", "2s", "Kd", "Qh"))
    straight = evaluate_best_hand(_cards("9c", "8d", "7h", "6s", "5c", "Ah", "2d"))
    wheel = evaluate_best_hand(_cards("As", "2d", "3h", "4c", "5s", "Kd", "Jc"))
    trips = evaluate_best_hand(_cards("Qh", "Qd", "Qc", "As", "9d", "4c", "2h"))
    two_pair = evaluate_best_hand(_cards("Jh", "Jd", "8c", "8s", "Ad", "4c", "2h"))
    one_pair = evaluate_best_hand(_cards("Th", "Td", "Ac", "Ks", "9d", "4c", "2h"))
    high_card = evaluate_best_hand(_cards("Ah", "Kd", "Jc", "9s", "7d", "4c", "2h"))

    assert royal.category == 9
    assert sf.category == 8
    assert quads.category == 7
    assert full.category == 6
    assert flush.category == 5
    assert straight.category == 4 and straight.rank_tuple == (4, 9)
    assert wheel.category == 4 and wheel.rank_tuple == (4, 5)
    assert trips.category == 3
    assert two_pair.category == 2
    assert one_pair.category == 1
    assert high_card.category == 0

    ranked = [royal, sf, quads, full, flush, straight, wheel, trips, two_pair, one_pair, high_card]
    for idx in range(len(ranked) - 1):
        assert ranked[idx].rank_tuple > ranked[idx + 1].rank_tuple

    # Kicker & tie checks
    k1 = evaluate_best_hand(_cards("As", "Kd", "Qh", "Jc", "9s"))
    k2 = evaluate_best_hand(_cards("Ah", "Kc", "Qd", "Js", "8d"))
    assert k1.rank_tuple > k2.rank_tuple
    t1 = evaluate_best_hand(_cards("As", "Kd", "Qh", "Jc", "9s"))
    t2 = evaluate_best_hand(_cards("Ah", "Kc", "Qd", "Js", "9d"))
    assert t1.rank_tuple == t2.rank_tuple


def test_heads_up_order_and_postflop_first_actor() -> None:
    table = PokerTable("hu", max_seats=6, small_blind=10, big_blind=20, starting_chips=1000)
    table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False)
    table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False)
    assert table.start_hand() is True

    assert table.phase == "preflop"
    assert table.dealer_seat == table.sb_seat
    assert table.current_turn_seat == table.sb_seat

    assert table.sb_seat is not None and table.bb_seat is not None
    sb_id = table.seats[table.sb_seat].player_id  # type: ignore[union-attr]
    bb_id = table.seats[table.bb_seat].player_id  # type: ignore[union-attr]
    res1 = table.apply_action(sb_id, "call")
    assert res1["ok"] is True
    assert table.current_turn_seat == table.bb_seat
    res2 = table.apply_action(bb_id, "check")
    assert res2["ok"] is True

    assert table.phase == "flop"
    assert len(table.community_cards) == 3
    assert table.current_turn_seat == table.bb_seat


def test_incomplete_all_in_raise_does_not_reopen_betting() -> None:
    table = PokerTable("inc", max_seats=6, small_blind=10, big_blind=20, starting_chips=1000)
    table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False, chips=1000)
    table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False, chips=1000)
    table.add_player(player_id="p3", name="Charlie", avatar="#fff", is_bot=False, chips=130)
    table.start_hand()

    # Dealer=seat0 Alice, SB=seat1 Bob, BB=seat2 Charlie -> Alice acts first preflop
    assert table.apply_action("p1", "raise", 100)["ok"] is True
    assert table.apply_action("p2", "call")["ok"] is True
    assert table.apply_action("p3", "all_in")["ok"] is True  # to 130 (+30 < 80, incomplete)

    assert table.current_bet == 130
    assert table.current_turn_seat == 0
    legal_alice = table.get_legal_actions("p1")
    assert legal_alice is not None
    assert legal_alice["call_amount"] == 30
    assert legal_alice["can_raise"] is False


def test_three_way_side_pots_and_split_pot() -> None:
    table = PokerTable("pots", max_seats=6, small_blind=10, big_blind=20, starting_chips=1000)
    s0 = table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False, chips=100)
    s1 = table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False, chips=300)
    s2 = table.add_player(player_id="p3", name="Charlie", avatar="#fff", is_bot=False, chips=300)
    table.start_hand()

    s0.hole_cards = _cards("As", "Ah")  # Trips (wins main pot 300)
    s1.hole_cards = _cards("Kd", "7c")  # Ties Charlie on board
    s2.hole_cards = _cards("Kh", "7d")
    assert table.deck is not None
    table.deck._cards = _cards("Ac", "Ks", "2h", "9d", "4c") + table.deck._cards[5:]

    table.apply_action("p1", "all_in")
    table.apply_action("p2", "all_in")
    table.apply_action("p3", "call")

    assert table.phase == "showdown"
    pots = table.compute_side_pots()
    assert len(pots) == 2
    assert pots[0]["amount"] == 300
    assert pots[1]["amount"] == 400
    assert s0.chips == 300
    assert s1.chips == 200
    assert s2.chips == 200


def test_hidden_hole_cards_and_rebuy() -> None:
    table = PokerTable("priv", max_seats=4, small_blind=10, big_blind=20, starting_chips=500)
    table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False, chips=500)
    table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False, chips=500)
    table.start_hand()

    view_p1 = table.serialize_for_player("p1")
    assert view_p1["seats"][0]["hole_cards"] != ["??", "??"]
    assert view_p1["seats"][1]["hole_cards"] == ["??", "??"]

    acting_id = view_p1["current_turn_player_id"]
    assert acting_id is not None
    table.apply_action(acting_id, "fold")
    assert table.phase == "showdown"

    assert table.seats[1] is not None
    table.seats[1].chips = 0
    ok, _msg = table.rebuy("p2")
    assert ok is True
    assert table.seats[1].chips == 500


def test_llm_parsing_and_sanitization() -> None:
    raw = '<think>internal reasoning</think>\n```json\n{"action":"check","amount":0,"chat":"Nice try!"}\n```'
    parsed = strip_thinking_and_extract_json(raw)
    assert parsed is not None and parsed["action"] == "check"

    legal = {
        "can_fold": True,
        "can_check": False,
        "call_amount": 20,
        "can_raise": True,
        "min_raise_to": 40,
        "max_raise_to": 200,
        "current_bet": 20,
        "pot_size": 50,
    }
    fallback = {"action": "call", "amount": None, "chat": "", "source": "heuristic", "latency_ms": 0}
    sanitized = sanitize_decision(parsed, legal, fallback, latency_ms=42)  # type: ignore[arg-type]
    # Illegal check when facing bet must sanitize cleanly to call
    assert sanitized["action"] == "call"
    assert sanitized["source"] == "llm"
    assert clean_bot_chat("<think>hidden</think> Let's play!") == "Let's play!"


def test_flask_api_multiplayer_and_chat() -> None:
    llm = LocalLLMBotEngine(auto_load=False)
    app, rooms, _ = create_app(llm_engine=llm, auto_schedule_bots=False, start_watchdog=False)
    client = app.test_client()

    try:
        j1 = client.post(
            "/api/rooms/testroom/join",
            json={"player_id": "p1", "name": "Alice", "settings": {"bots_enabled": False, "bot_count": 0}},
        ).get_json()
        j2 = client.post(
            "/api/rooms/testroom/join",
            json={"player_id": "p2", "name": "Bob"},
        ).get_json()
        assert j1["ok"] and j2["ok"]
        assert j2["state"]["phase"] == "preflop"

        # Verify private hole card isolation
        s1 = client.get("/api/rooms/testroom/state?player_id=p1").get_json()["state"]
        s2 = client.get("/api/rooms/testroom/state?player_id=p2").get_json()["state"]
        assert s1["seats"][0]["hole_cards"] != ["??", "??"]
        assert s1["seats"][1]["hole_cards"] == ["??", "??"]
        assert s2["seats"][0]["hole_cards"] == ["??", "??"]
        assert s2["seats"][1]["hole_cards"] != ["??", "??"]

        actor = s1["current_turn_player_id"]
        act_res = client.post(
            "/api/rooms/testroom/action",
            json={"player_id": actor, "action": "fold"},
        ).get_json()
        assert act_res["ok"] and act_res["state"]["phase"] == "showdown"

        chat_res = client.post(
            "/api/rooms/testroom/chat",
            json={"player_id": "p1", "text": "Good hand Bob!"},
        ).get_json()
        assert chat_res["ok"] and chat_res["message"]["text"] == "Good hand Bob!"

        lv = client.post("/api/rooms/testroom/leave", json={"player_id": "p2"}).get_json()
        assert lv["ok"]

        set_res = client.post(
            "/api/rooms/testroom/settings",
            json={"language": "fr", "bot_difficulty": "hard"},
        ).get_json()
        assert set_res["ok"] and set_res["settings"]["bot_difficulty"] == "hard"
        assert rooms.get_or_create_room("testroom").language == "fr"
    finally:
        rooms.close()


def test_real_0_6b_llm_decision_and_chat() -> None:
    model_path = ROOT_DIR / "models" / "Qwen3-0.6B-Q4_K_M.gguf"
    if not model_path.exists():
        pytest.fail(f"Model missing at {model_path}")

    llm = LocalLLMBotEngine(model_path=model_path, auto_load=False)
    assert llm.load_sync() is True, f"Failed to load 0.6B model: {llm.error_message}"
    assert llm.status == "ready"

    persona = BOT_PERSONAS[0]
    ctx: BotDecisionContext = {
        "persona": persona,
        "phase": "flop",
        "hole_cards": ["As", "Kd"],
        "community_cards": ["Ah", "7c", "2s"],
        "hand_label": "Pair of Aces",
        "hand_strength": 0.84,
        "pot": 80,
        "chips": 960,
        "street_bet": 0,
        "legal": {
            "can_fold": False,
            "can_check": True,
            "call_amount": 0,
            "can_raise": True,
            "min_raise_to": 20,
            "max_raise_to": 960,
            "current_bet": 0,
            "pot_size": 80,
        },
        "opponents_summary": "Alice($960, bet $0)",
        "recent_actions": ["Alice checks"],
        "recent_chat": [{"sender": "Alice", "text": "Nice flop!"}],
        "difficulty": "medium",
        "language": "en",
    }
    decision = llm.decide_action(ctx)
    assert decision["source"] == "llm"
    assert decision["action"] in ("check", "raise", "all_in")
    if decision["action"] == "raise":
        assert decision["amount"] is not None and 20 <= decision["amount"] <= 960

    reply = llm.generate_chat_reply(
        persona=persona,
        recent_chat=[{"sender": "Alice", "text": "Viper, are you bluffing?"}],
        table_summary="Phase=flop, Pot=$80, Board=Ah 7c 2s",
        addressed=True,
    )
    assert isinstance(reply, str) and len(reply) > 0


def test_bot_difficulty_strategy_and_unique_personas() -> None:
    import random

    persona = BOT_PERSONAS[1]  # Professor
    trash_facing_big_bet: BotDecisionContext = {
        "persona": persona,
        "phase": "river",
        "hole_cards": ["7h", "2c"],
        "community_cards": ["As", "Kd", "Qc", "Js", "9d"],
        "hand_label": "High Card (Ace)",
        "hand_strength": 0.16,
        "pot": 100,
        "chips": 600,
        "street_bet": 0,
        "legal": {
            "can_fold": True,
            "can_check": False,
            "call_amount": 80,
            "can_raise": True,
            "min_raise_to": 160,
            "max_raise_to": 600,
            "current_bet": 80,
            "pot_size": 100,
        },
        "opponents_summary": "Alice($600, bet $80)",
        "recent_actions": ["Alice bets $80"],
        "recent_chat": [],
        "difficulty": "hard",
        "language": "en",
    }
    rng = random.Random(42)
    hard_trash_folds = sum(
        1 for _ in range(20) if heuristic_decision(trash_facing_big_bet, rng)["action"] == "fold"
    )
    assert hard_trash_folds == 20

    easy_trash = {**trash_facing_big_bet, "difficulty": "easy"}
    easy_calls = sum(
        1 for _ in range(20) if heuristic_decision(easy_trash, rng)["action"] == "call"  # type: ignore[arg-type]
    )
    assert easy_calls > 0

    monster_ctx = {
        **trash_facing_big_bet,
        "hole_cards": ["As", "Ad"],
        "hand_label": "Three of a Kind (Aces)",
        "hand_strength": 0.91,
        "difficulty": "hard",
    }
    hard_monster_raises = sum(
        1 for _ in range(20) if heuristic_decision(monster_ctx, rng)["action"] == "raise"  # type: ignore[arg-type]
    )
    assert hard_monster_raises >= 14

    # Distinct persona voices
    names = [p.name for p in BOT_PERSONAS]
    quips = [p.quips for p in BOT_PERSONAS]
    assert len(names) == len(set(names)) == 7
    assert len(quips) == len(set(quips)) == 7
