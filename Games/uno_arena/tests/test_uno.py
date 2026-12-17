from __future__ import annotations

from collections import Counter
from pathlib import Path
import sys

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
from server.uno_engine import UnoCard, UnoTable, build_standard_deck


def test_standard_108_card_deck_composition() -> None:
    deck = build_standard_deck()
    assert len(deck) == 108
    assert len({c.id for c in deck}) == 108

    counts = Counter((c.color, c.value) for c in deck)
    for color in ("red", "yellow", "green", "blue"):
        assert counts[(color, "0")] == 1
        for val in ("1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "reverse", "draw2"):
            assert counts[(color, val)] == 2
    assert counts[("wild", "wild")] == 4
    assert counts[("wild", "wild4")] == 4


def test_card_playability_and_wild4_restriction() -> None:
    table = UnoTable("play_rules")
    s1 = table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False)
    table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False)
    assert table.start_round() is True

    table.discard_pile = [UnoCard("top", "red", "5")]
    table.active_color = "red"
    table.current_turn_seat = s1.seat_index

    red_card = UnoCard("r2", "red", "2")
    blue_five = UnoCard("b5", "blue", "5")
    green_nine = UnoCard("g9", "green", "9")
    wild_card = UnoCard("w1", "wild", "wild")
    wild4_card = UnoCard("w4", "wild", "wild4")

    s1.hand = [red_card, blue_five, green_nine, wild_card, wild4_card]
    assert table.is_card_playable(s1, red_card) is True
    assert table.is_card_playable(s1, blue_five) is True
    assert table.is_card_playable(s1, green_nine) is False
    assert table.is_card_playable(s1, wild_card) is True
    # Wild +4 forbidden while holding active color ("red")
    assert table.is_card_playable(s1, wild4_card) is False

    # Remove the red card -> Wild +4 becomes legal even with blue 5 in hand
    s1.hand = [blue_five, green_nine, wild_card, wild4_card]
    assert table.is_card_playable(s1, wild4_card) is True


def test_action_cards_skip_reverse_draw2_wild4() -> None:
    # 3-player game for Skip, Reverse, Draw2, Wild4
    table = UnoTable("actions")
    s0 = table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False)
    s1 = table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False)
    s2 = table.add_player(player_id="p3", name="Charlie", avatar="#fff", is_bot=False)
    table.start_round()

    table.discard_pile = [UnoCard("top", "blue", "3")]
    table.active_color = "blue"
    table.current_turn_seat = s0.seat_index
    table.direction = 1

    c_skip = UnoCard("bskip", "blue", "skip")
    s0.hand = [c_skip, UnoCard("r1", "red", "1")]
    res = table.apply_action("p1", "play", card_id="bskip")
    assert res["ok"] is True
    # Bob (seat 1) skipped -> Charlie (seat 2) is next
    assert table.current_turn_seat == s2.seat_index

    # Charlie plays Reverse -> direction becomes -1, next is Bob (seat 1)
    c_rev = UnoCard("brev", "blue", "reverse")
    s2.hand = [c_rev, UnoCard("g1", "green", "1")]
    assert table.apply_action("p3", "play", card_id="brev")["ok"] is True
    assert table.direction == -1
    assert table.current_turn_seat == s1.seat_index

    # Bob plays Draw2 -> Alice (seat 0 in CCW) draws +2 and is skipped -> Charlie (seat 2)
    alice_before = len(s0.hand)
    c_d2 = UnoCard("bd2", "blue", "draw2")
    s1.hand = [c_d2, UnoCard("y2", "yellow", "2")]
    assert table.apply_action("p2", "play", card_id="bd2")["ok"] is True
    assert len(s0.hand) == alice_before + 2
    assert table.current_turn_seat == s2.seat_index

    # Charlie plays Wild4 choosing green -> Bob (seat 1 in CCW) draws +4 and is skipped -> Alice (seat 0)
    bob_before = len(s1.hand)
    c_w4 = UnoCard("w4", "wild", "wild4")
    s2.hand = [c_w4, UnoCard("r9", "red", "9")]
    assert table.apply_action("p3", "play", card_id="w4", chosen_color="green")["ok"] is True
    assert table.active_color == "green"
    assert len(s1.hand) == bob_before + 4
    assert table.current_turn_seat == s0.seat_index

    # 2-player Reverse acts as Skip
    hu = UnoTable("hu")
    h0 = hu.add_player(player_id="a", name="A", avatar="#fff", is_bot=False)
    hu.add_player(player_id="b", name="B", avatar="#fff", is_bot=False)
    hu.start_round()
    hu.discard_pile = [UnoCard("top", "green", "4")]
    hu.active_color = "green"
    hu.current_turn_seat = h0.seat_index
    h0.hand = [UnoCard("grev", "green", "reverse"), UnoCard("r1", "red", "1")]
    assert hu.apply_action("a", "play", card_id="grev")["ok"] is True
    assert hu.current_turn_seat == h0.seat_index


def test_draw_pass_play_and_deck_reshuffle() -> None:
    table = UnoTable("draw_flow")
    s0 = table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False)
    s1 = table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False)
    table.start_round()
    assert table.deck is not None

    table.discard_pile = [
        UnoCard("d0", "red", "1"),
        UnoCard("d1", "blue", "2"),
        UnoCard("top", "green", "9"),
    ]
    table.active_color = "green"
    table.current_turn_seat = s0.seat_index
    s0.hand = [UnoCard("r4", "red", "4")]

    # Force deck to have 1 unplayable card (yellow 3) followed by reshuffle
    table.deck._cards = [UnoCard("y3", "yellow", "3")]
    assert table.apply_action("p1", "draw")["ok"] is True
    # Unplayable draw advances turn to Bob
    assert table.current_turn_seat == s1.seat_index
    assert table.drawn_card_id is None

    # Bob draws from empty deck -> recycles d0 & d1 while keeping top green 9
    s1.hand = [UnoCard("y7", "yellow", "7")]
    assert table.apply_action("p2", "draw")["ok"] is True
    assert len(table.discard_pile) == 1
    assert table.discard_pile[0].id == "top"

    # Alice draws playable card -> stays on Alice until she plays or passes
    table.current_turn_seat = s0.seat_index
    table.drawn_card_id = None
    table.deck._cards = [UnoCard("g8", "green", "8")]
    assert table.apply_action("p1", "draw")["ok"] is True
    assert table.current_turn_seat == s0.seat_index
    assert table.drawn_card_id == "g8"
    legal = table.get_legal_actions("p1")
    assert legal is not None
    assert legal["can_pass"] is True
    assert legal["playable_card_ids"] == ["g8"]

    # Passing works and advances turn
    assert table.apply_action("p1", "pass")["ok"] is True
    assert table.current_turn_seat == s1.seat_index


def test_uno_callout_and_catch_penalty() -> None:
    table = UnoTable("uno_call")
    s0 = table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False)
    s1 = table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False)
    table.start_round()

    table.discard_pile = [UnoCard("top", "red", "4")]
    table.active_color = "red"
    table.current_turn_seat = s0.seat_index
    s0.hand = [UnoCard("r5", "red", "5"), UnoCard("b9", "blue", "9")]

    # Play down to 1 card WITHOUT calling UNO
    assert table.apply_action("p1", "play", card_id="r5")["ok"] is True
    assert len(s0.hand) == 1
    assert s0.uno_vulnerable is True

    # Bob catches Alice -> +2 penalty cards
    assert table.apply_action("p2", "catch_uno", target_id="p1")["ok"] is True
    assert len(s0.hand) == 3
    assert s0.uno_vulnerable is False

    # Now test calling UNO before playing down to 1
    table.current_turn_seat = s1.seat_index
    s1.hand = [UnoCard("r6", "red", "6"), UnoCard("y1", "yellow", "1")]
    assert table.apply_action("p2", "call_uno")["ok"] is True
    assert table.apply_action("p2", "play", card_id="r6")["ok"] is True
    assert len(s1.hand) == 1
    assert s1.uno_vulnerable is False
    assert table.apply_action("p1", "catch_uno", target_id="p2")["ok"] is False


def test_round_win_scoring_and_hand_privacy() -> None:
    table = UnoTable("privacy_score")
    s0 = table.add_player(player_id="p1", name="Alice", avatar="#fff", is_bot=False)
    s1 = table.add_player(player_id="p2", name="Bob", avatar="#fff", is_bot=False)
    table.start_round()

    table.discard_pile = [UnoCard("top", "green", "2")]
    table.active_color = "green"
    table.current_turn_seat = s0.seat_index

    s0.hand = [UnoCard("g7", "green", "7")]
    s1.hand = [
        UnoCard("b5", "blue", "5"),     # 5
        UnoCard("rskip", "red", "skip"),  # 20
        UnoCard("w4", "wild", "wild4"),   # 50
    ]

    # Verify opponent hand is hidden during playing
    view_p1 = table.serialize_for_player("p1")
    assert len(view_p1["seats"][0]["hand"]) == 1
    assert view_p1["seats"][1]["hand"] == []
    assert view_p1["seats"][1]["card_count"] == 3

    # Win round -> score = 5 + 20 + 50 = 75, hands revealed on round_over
    res = table.apply_action("p1", "play", card_id="g7")
    assert res["ok"] is True and res["round_finished"] is True
    assert table.phase == "round_over"
    assert s0.score == 75
    assert table.round_winner is not None
    assert table.round_winner["points_gained"] == 75

    after_view = table.serialize_for_player("p1")
    assert len(after_view["seats"][1]["hand"]) == 3


def test_llm_json_parsing_and_sanitization() -> None:
    raw = '<think>reasoning</think>\n```json\n{"action":"play","card_id":"c1","color":"blue","call_uno":true,"chat":"Watch out!"}\n```'
    parsed = strip_thinking_and_extract_json(raw)
    assert parsed is not None and parsed["action"] == "play"

    hand = [UnoCard("c1", "wild", "wild"), UnoCard("c2", "red", "5")]
    ctx: BotDecisionContext = {
        "persona": BOT_PERSONAS[0],
        "hand": hand,
        "top_discard": UnoCard("top", "green", "2"),
        "active_color": "green",
        "direction": 1,
        "legal": {
            "playable_card_ids": ["c1"],
            "can_draw": True,
            "can_pass": False,
            "can_call_uno": True,
            "catchable_player_ids": [],
            "drawn_card_id": None,
        },
        "next_opponent_cards": 4,
        "opponents_summary": "Alice(4)",
        "recent_actions": [],
        "recent_chat": [],
        "difficulty": "medium",
        "language": "en",
    }
    fallback = heuristic_decision(ctx)
    sanitized = sanitize_decision(parsed, ctx, fallback, latency_ms=25)
    assert sanitized["action"] == "play"
    assert sanitized["card_id"] == "c1"
    assert sanitized["chosen_color"] == "blue"
    assert sanitized["call_uno"] is True
    assert sanitized["source"] == "llm"

    # Illegal card_id falls back cleanly
    bad_parsed = {"action": "play", "card_id": "nonexistent", "chat": "oops"}
    fallback_res = sanitize_decision(bad_parsed, ctx, fallback)
    assert fallback_res["source"] == "heuristic"
    assert clean_bot_chat("<think>x</think> Nice play!") == "Nice play!"


def test_flask_api_multiplayer_and_chat() -> None:
    llm = LocalLLMBotEngine(auto_load=False)
    app, rooms, _ = create_app(llm_engine=llm, auto_schedule_bots=False, start_watchdog=False)
    client = app.test_client()

    try:
        health = client.get("/api/health").get_json()
        assert health["ok"] is True
        assert health["game"] == "uno_arena"

        j1 = client.post(
            "/api/rooms/testroom/join",
            json={"player_id": "p1", "name": "Alice", "settings": {"bots_enabled": False, "bot_count": 0}},
        ).get_json()
        j2 = client.post(
            "/api/rooms/testroom/join",
            json={"player_id": "p2", "name": "Bob"},
        ).get_json()
        assert j1["ok"] and j2["ok"]
        assert j2["state"]["phase"] == "playing"

        s1 = client.get("/api/rooms/testroom/state?player_id=p1").get_json()["state"]
        s2 = client.get("/api/rooms/testroom/state?player_id=p2").get_json()["state"]
        assert len(s1["seats"][0]["hand"]) == 7
        assert s1["seats"][1]["hand"] == []
        assert s2["seats"][0]["hand"] == []
        assert len(s2["seats"][1]["hand"]) == 7

        actor = s1["current_turn_player_id"]
        act_res = client.post(
            "/api/rooms/testroom/action",
            json={"player_id": actor, "action": "draw"},
        ).get_json()
        assert act_res["ok"] is True

        chat_res = client.post(
            "/api/rooms/testroom/chat",
            json={"player_id": "p1", "text": "Good game Bob!"},
        ).get_json()
        assert chat_res["ok"] and chat_res["message"]["text"] == "Good game Bob!"

        lv = client.post("/api/rooms/testroom/leave", json={"player_id": "p2"}).get_json()
        assert lv["ok"] is True
    finally:
        rooms.close()
