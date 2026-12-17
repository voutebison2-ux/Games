"""
Automated Verification Suite for LAN Party Minigames (test_party_system.py)
===========================================================================
Tests:
  1. Scratch Cat Meow WAV synthesis & loser penalty pipeline
  2. Texas Hold'em 7-card hand evaluator & full betting/showdown lifecycle
  3. Russian Roulette engine (pull, spin_and_pull, bullet reveal, loser trigger)
  4. Quick Draw engine (false start & slowest reaction loser)
  5. Ticking Bomb Pass engine (code check, pass, fuse explosion)
  6. End-to-end LAN multiplayer sync over `lan_net.py` (Dedicated Server & Mesh)
"""

import os
import struct
import tempfile
import time
import wave

from lan_net import LANNode, MODE_DEDICATED, MODE_MESH
from minigames import (
    BombPassGame,
    PokerGame,
    QuickDrawGame,
    RussianRouletteGame,
    evaluate_best_hand,
)
from penalty_audio import ensure_all_assets, trigger_loser_penalty


def test_audio_and_penalty() -> None:
    print("=== Test 1: Scratch Cat Meow Synthesis & Penalty Pipeline ===")
    with tempfile.TemporaryDirectory() as tmpdir:
        assets = ensure_all_assets(tmpdir)
        meow_path = assets["meow"]
        assert os.path.isfile(meow_path), "Meow WAV should be generated"

        with wave.open(meow_path, "rb") as wf:
            assert wf.getnchannels() == 1
            assert wf.getsampwidth() == 2
            assert wf.getframerate() == 44100
            frames = wf.readframes(wf.getnframes())
            assert wf.getnframes() > 30000, "Meow WAV should be ~0.84s long"
            samples = struct.unpack(f"<{len(frames)//2}h", frames)
            peak = max(abs(s) for s in samples)
            assert peak > 25000, f"Meow WAV should be loud/normalized (peak={peak})"

        res = trigger_loser_penalty(max_volume=True, base_dir=tmpdir, dry_run=True)
        assert res["volume_ok"] and res["play_ok"]
        print(f"  [OK] Scratch Cat Meow WAV generated ({os.path.getsize(meow_path)} bytes, peak={peak}/32767)")


def test_poker_evaluator_and_game() -> None:
    print("=== Test 2: Texas Hold'em Evaluator & Full Hand Lifecycle ===")
    rf, rf_n = evaluate_best_hand(["AS", "KS", "QS", "JS", "TS", "2D", "3C"])
    sf, sf_n = evaluate_best_hand(["9H", "8H", "7H", "6H", "5H", "KC", "2D"])
    quads, q_n = evaluate_best_hand(["AH", "AD", "AC", "AS", "KH", "2C", "3D"])
    fh, fh_n = evaluate_best_hand(["KH", "KD", "KC", "9S", "9D", "2C", "3C"])
    fl, fl_n = evaluate_best_hand(["AH", "JH", "8H", "4H", "2H", "KC", "QD"])
    wheel, w_n = evaluate_best_hand(["AS", "2D", "3C", "4H", "5S", "KD", "9C"])
    trips, t_n = evaluate_best_hand(["7S", "7D", "7C", "AH", "KS", "2D", "4C"])
    twop, tp_n = evaluate_best_hand(["AS", "AD", "KH", "KC", "9S", "2D", "3C"])
    pair, p_n = evaluate_best_hand(["QS", "QD", "AH", "9C", "5S", "2D", "3C"])
    high, h_n = evaluate_best_hand(["AS", "KD", "9H", "7C", "4S", "2D", "3C"])

    assert rf_n == "Royal Flush" and sf_n == "Straight Flush"
    assert q_n == "Four of a Kind" and fh_n == "Full House"
    assert fl_n == "Flush" and w_n == "Straight"
    assert t_n == "Three of a Kind" and tp_n == "Two Pair"
    assert p_n == "One Pair" and h_n == "High Card"
    assert rf > sf > quads > fh > fl > wheel > trips > twop > pair > high

    # Play a full 3-player showdown hand
    players = [
        {"id": "p1", "name": "Alice", "is_bot": False},
        {"id": "p2", "name": "Bob", "is_bot": False},
        {"id": "p3", "name": "Charlie", "is_bot": False},
    ]
    g = PokerGame(players, round_id=1)
    steps = 0
    while not g.finished and steps < 50:
        tid = g.current_turn_id()
        assert tid is not None
        pub = g.get_public_state()
        if pub["to_call"] > 0:
            assert g.handle_action(tid, "call")
        else:
            assert g.handle_action(tid, "check")
        steps += 1

    assert g.finished and g.phase == "showdown"
    assert len(g.community) == 5
    assert sum(g.chips.values()) == 3000, "Total chips must be conserved"
    assert len(g.winner_ids) >= 1
    print(f"  [OK] Showdown completed in {steps} actions | Winners={g.winner_ids} Losers={g.loser_ids}")

    # Test fold victory -> folder becomes loser
    g2 = PokerGame(players[:2], round_id=2)
    tid = g2.current_turn_id()
    assert tid is not None
    assert g2.handle_action(tid, "fold")
    assert g2.finished and g2.loser_ids == [tid]
    print("  [OK] Fold win assigns Cat Penalty to last folder")


def test_russian_roulette() -> None:
    print("=== Test 3: Russian Roulette Engine ===")
    players = [
        {"id": "p1", "name": "Alice", "is_bot": False},
        {"id": "p2", "name": "Bob", "is_bot": False},
    ]
    rr = RussianRouletteGame(players, round_id=1, bullets=1)
    assert rr.get_public_state()["revealed_chambers"] is None

    pulls = 0
    while not rr.finished and pulls < 10:
        tid = rr.current_turn_id()
        assert tid is not None
        assert rr.handle_action(tid, "pull")
        pulls += 1

    assert rr.finished and 1 <= pulls <= 6
    pub = rr.get_public_state()
    assert pub["last_event"] == "bang"
    assert len(pub["loser_ids"]) == 1
    assert len(pub["winner_ids"]) == 1
    assert pub["revealed_chambers"] is not None
    print(f"  [OK] Russian Roulette ended on pull #{pulls} | Loser={pub['loser_ids']}")


def test_quickdraw_and_bomb() -> None:
    print("=== Test 4: Quick Draw & Bomb Pass Engines ===")
    players = [
        {"id": "p1", "name": "Alice", "is_bot": False},
        {"id": "p2", "name": "Bob", "is_bot": False},
    ]

    # Quick Draw false start
    qd1 = QuickDrawGame(players, round_id=1)
    assert qd1.handle_action("p1", "draw", now=qd1.go_time - 1.0)
    assert qd1.handle_action("p2", "draw", now=qd1.go_time + 0.25)
    assert qd1.finished and qd1.loser_ids == ["p1"]

    # Quick Draw clean duel
    qd2 = QuickDrawGame(players, round_id=2)
    qd2.tick(now=qd2.go_time + 0.01)
    assert qd2.phase == "go"
    assert qd2.handle_action("p1", "draw", now=qd2.go_time + 0.18)
    assert qd2.handle_action("p2", "draw", now=qd2.go_time + 0.42)
    assert qd2.finished and qd2.winner_ids == ["p1"] and qd2.loser_ids == ["p2"]
    print("  [OK] Quick Draw false-start & reaction-time loser detection verified")

    # Bomb Pass
    bp = BombPassGame(players, round_id=1)
    h0 = bp.holder_id
    other = "p2" if h0 == "p1" else "p1"
    assert not bp.handle_action(h0, "pass_bomb", target_id=other, code="WRONG")
    assert bp.handle_action(h0, "pass_bomb", target_id=other, code=bp.challenge_word)
    assert bp.holder_id == other and bp.passes_count == 1
    assert bp.tick(now=bp.explode_at + 0.1)
    assert bp.finished and bp.loser_ids == [other]
    print("  [OK] Bomb Pass code validation, pass transfer, and explosion verified")


def test_lan_multiplayer_poker_and_penalty_relay() -> None:
    print("=== Test 5: End-to-End LAN Dedicated Server Poker & Private Card Sync ===")
    server = LANNode(name="PartyServer", mode=MODE_DEDICATED, role="server", game_id="TEST_PARTY", discovery_port=55611)
    alice = LANNode(name="Alice", mode=MODE_DEDICATED, role="client", game_id="TEST_PARTY", discovery_port=55611)
    bob = LANNode(name="Bob", mode=MODE_DEDICATED, role="client", game_id="TEST_PARTY", discovery_port=55611)

    bob_states = []
    bob_private = []
    alice_actions = []

    bob.on("event", lambda sid, et, d: bob_states.append(d) if et == "mg_state" else (bob_private.append(d) if et == "mg_private" else None))
    alice.on("event", lambda sid, et, d: alice_actions.append((sid, d)) if et == "mg_action" else None)

    server.start()
    server.start_dedicated_server("PartyServer")
    alice.start()
    bob.start()

    alice.connect_to("127.0.0.1", server.tcp_port)
    bob.connect_to("127.0.0.1", server.tcp_port)
    time.sleep(0.4)

    # Alice acts as Round Master for Poker
    players = [
        {"id": alice.node_id, "name": alice.name, "is_bot": False},
        {"id": bob.node_id, "name": bob.name, "is_bot": False},
    ]
    poker = PokerGame(players, round_id=1)
    pub = poker.get_public_state()
    pub["master_id"] = alice.node_id
    alice.send_event("mg_state", pub)
    alice.send_event("mg_private", poker.get_private_state(bob.node_id), target_peer_id=bob.node_id)
    time.sleep(0.3)

    assert len(bob_states) == 1, "Bob should receive relayed mg_state"
    assert len(bob_private) == 1, "Bob should receive private hole cards via target_peer_id"
    assert len(bob_private[0]["cards"]) == 2
    # Verify Alice's cards are hidden in public state
    alice_pub = [p for p in bob_states[0]["players"] if p["id"] == alice.node_id][0]
    assert alice_pub["cards"] == ["??", "??"], "Opponent hole cards must stay hidden!"

    # Whoever's turn it is folds over LAN
    turn_id = poker.current_turn_id()
    if turn_id == bob.node_id:
        bob.send_event("mg_action", {"game": "poker", "action": "fold"}, target_peer_id=alice.node_id)
        time.sleep(0.3)
        assert len(alice_actions) == 1 and alice_actions[0][0] == bob.node_id
        poker.handle_action(alice_actions[0][0], alice_actions[0][1]["action"])
    else:
        poker.handle_action(alice.node_id, "fold")

    pub2 = poker.get_public_state()
    pub2["master_id"] = alice.node_id
    alice.send_event("mg_state", pub2)
    time.sleep(0.3)

    final_state = bob_states[-1]
    assert final_state["finished"] and len(final_state["loser_ids"]) == 1
    print(f"  [OK] Dedicated Server relayed Poker state, private cards & loser penalty trigger ({final_state['loser_ids']})")

    alice.stop()
    bob.stop()
    server.stop()


def test_lan_mesh_roulette_sync() -> None:
    print("=== Test 6: End-to-End LAN P2P Mesh Russian Roulette Sync ===")
    p1 = LANNode(name="Mesh_P1", mode=MODE_MESH, role="peer", game_id="TEST_PARTY_M", discovery_port=55612)
    p2 = LANNode(name="Mesh_P2", mode=MODE_MESH, role="peer", game_id="TEST_PARTY_M", discovery_port=55612)

    p2_states = []
    p1_actions = []
    p2.on("event", lambda sid, et, d: p2_states.append(d) if et == "mg_state" else None)
    p1.on("event", lambda sid, et, d: p1_actions.append((sid, d)) if et == "mg_action" else None)

    p1.start()
    p2.start()
    p1.connect_to("127.0.0.1", p2.tcp_port)
    time.sleep(0.35)

    players = [
        {"id": p1.node_id, "name": p1.name, "is_bot": False},
        {"id": p2.node_id, "name": p2.name, "is_bot": False},
    ]
    rr = RussianRouletteGame(players, round_id=1, bullets=3)
    while not rr.finished:
        tid = rr.current_turn_id()
        if tid == p2.node_id:
            p2.send_event("mg_action", {"game": "roulette", "action": "pull"}, target_peer_id=p1.node_id)
            time.sleep(0.12)
            sid, payload = p1_actions.pop(0)
            rr.handle_action(sid, payload["action"])
        else:
            rr.handle_action(p1.node_id, "pull")
        st = rr.get_public_state()
        st["master_id"] = p1.node_id
        p1.send_event("mg_state", st)
        time.sleep(0.1)

    assert p2_states[-1]["finished"] and p2_states[-1]["last_event"] == "bang"
    assert len(p2_states[-1]["loser_ids"]) == 1
    print(f"  [OK] P2P Mesh Russian Roulette synced to BANG! Loser={p2_states[-1]['loser_ids']}")

    p1.stop()
    p2.stop()


from accounts import AVATAR_COLORS, AccountManager, find_duplicate_online_player
from catalog import GAME_CATALOG, filter_games
from i18n import LANGUAGES, STRINGS, THEMES, tr
from updater import (
    apply_zip_update,
    check_github_update,
    is_newer_version,
    normalize_github_repo,
)
import json
import zipfile


def test_accounts_persistence_and_deduplication() -> None:
    print("=== Test 7: Account Persistence, Icons & Anti-Duplicate Person Guard ===")
    with tempfile.TemporaryDirectory() as tmpdir:
        mgr = AccountManager(tmpdir)
        ok, alice = mgr.create_account("Alice", icon_id="cat", avatar_color="#FFFFFF")
        assert ok and alice["username"] == "Alice" and alice["icon_id"] == "cat"

        # Local duplicate creation MUST be rejected (case & whitespace insensitive)
        ok_dup, err = mgr.create_account("  aLiCe  ", icon_id="skull")
        assert not ok_dup and "already exists" in err.lower()

        ok_bob, bob = mgr.create_account("Bob", icon_id="crown", avatar_color="#A6A6A6")
        assert ok_bob
        ok_ren, _ = mgr.update_account("Bob", new_username="ALICE")
        assert not ok_ren

        mgr.record_stats("Alice", won=True, meowed=False, poker_chips=1450)
        assert os.path.isfile(os.path.join(tmpdir, "data", "accounts.json"))
        assert os.path.isfile(os.path.join(tmpdir, "data", "known_players.json"))
        assert os.path.isfile(os.path.join(tmpdir, "data", "session.json"))

        mgr2 = AccountManager(tmpdir)
        reloaded = mgr2.get_account("alice")
        assert reloaded is not None
        assert reloaded["icon_id"] == "cat"
        assert reloaded["avatar_color"] == "#FFFFFF"
        assert reloaded["wins"] == 1 and reloaded["poker_chips"] == 1450

        fake_world = {
            "peer_other": {
                "name": "Alice",
                "updated_at": time.time(),
                "state": {
                    "party_player": True,
                    "username": "Alice",
                    "account_id": alice["account_id"],
                    "joined_at": time.time() - 5.0,
                },
            }
        }
        assert find_duplicate_online_player("ALICE", "different_id", "my_node", fake_world) is not None
        assert find_duplicate_online_player("NewName", alice["account_id"], "my_node", fake_world) is not None
        assert find_duplicate_online_player("Charlie", "other_id", "my_node", fake_world) is None
        print("  [OK] Account file persistence, icons, and local + LAN duplicate blocking verified!")


def test_search_bar_filtering() -> None:
    print("=== Test 8: Discover Search Bar Filtering ===")
    assert len(filter_games("")) == len(GAME_CATALOG) == 4
    assert [g["id"] for g in filter_games("poker")] == ["poker"]
    assert [g["id"] for g in filter_games("russian")] == ["roulette"]
    assert [g["id"] for g in filter_games("revolver")] == ["roulette"]
    assert filter_games("quick")[0]["id"] == "quickdraw"
    assert [g["id"] for g in filter_games("quick draw")] == ["quickdraw"]
    assert [g["id"] for g in filter_games("bomb")] == ["bomb"]
    assert filter_games("definitely_not_a_game") == []
    print("  [OK] Search bar live filtering verified!")


def test_friends_and_dm_chat_persistence() -> None:
    print("=== Test 9: Friends Persistence & Private DM Delivery ===")
    with tempfile.TemporaryDirectory() as tmpdir:
        mgr = AccountManager(tmpdir)
        mgr.create_account("Alice", icon_id="cat")
        assert mgr.add_friend("Alice", {"username": "Bob", "icon_id": "skull", "avatar_color": "#737373"})
        assert mgr.is_friend("Alice", "bob")

        tkey = mgr.dm_thread_key("Alice", "Bob")
        assert tkey == mgr.dm_thread_key("Bob", "Alice")
        mgr.append_chat("global", "Alice", "Hello LAN!")
        mgr.append_chat(tkey, "Alice", "Secret DM to Bob")

        mgr2 = AccountManager(tmpdir)
        assert len(mgr2.get_friends("Alice")) == 1
        assert mgr2.get_chat_messages("global")[-1]["text"] == "Hello LAN!"
        assert mgr2.get_chat_messages(tkey)[-1]["text"] == "Secret DM to Bob"
        assert mgr2.remove_friend("Alice", "Bob")
        assert len(mgr2.get_friends("Alice")) == 0

    # Verify private DM over LAN Delivered ONLY to target peer via Dedicated Server
    srv = LANNode(name="Srv", mode=MODE_DEDICATED, role="server", game_id="TEST_DM", discovery_port=55630)
    a = LANNode(name="Alice", mode=MODE_DEDICATED, role="client", game_id="TEST_DM", discovery_port=55630)
    b = LANNode(name="Bob", mode=MODE_DEDICATED, role="client", game_id="TEST_DM", discovery_port=55630)
    c = LANNode(name="Charlie", mode=MODE_DEDICATED, role="client", game_id="TEST_DM", discovery_port=55630)

    b_dms, c_dms = [], []
    b.on("event", lambda sid, et, d: b_dms.append(d) if et == "dm_chat" else None)
    c.on("event", lambda sid, et, d: c_dms.append(d) if et == "dm_chat" else None)
    srv.start()
    srv.start_dedicated_server("Srv")
    a.start(); b.start(); c.start()
    a.connect_to("127.0.0.1", srv.tcp_port)
    b.connect_to("127.0.0.1", srv.tcp_port)
    c.connect_to("127.0.0.1", srv.tcp_port)
    time.sleep(0.4)

    a.send_event("dm_chat", {"from_name": "Alice", "text": "Only for Bob"}, target_peer_id=b.node_id)
    time.sleep(0.25)
    assert len(b_dms) == 1 and b_dms[0]["text"] == "Only for Bob"
    assert len(c_dms) == 0, "Private DM must NOT leak to other peers!"
    a.stop(); b.stop(); c.stop(); srv.stop()
    print("  [OK] Friends persistence, Global/DM history & private LAN DM isolation verified!")


def test_monochrome_theme_and_languages() -> None:
    print("=== Test 10: Strict 3-Color Monochrome Invariant & 4-Language i18n ===")
    for tname, palette in THEMES.items():
        for k, val in palette.items():
            if k == "name":
                continue
            h = val.lstrip("#")
            assert len(h) == 6, f"Bad hex in {tname}.{k}: {val}"
            r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
            assert r == g == b, f"Non-monochrome color found in {tname}.{k}: {val}"

    for shade in AVATAR_COLORS:
        h = shade.lstrip("#")
        assert h[0:2] == h[2:4] == h[4:6], f"Non-monochrome avatar shade: {shade}"

    en_keys = set(STRINGS["en"].keys())
    for lcode in LANGUAGES:
        assert set(STRINGS[lcode].keys()) == en_keys, f"Missing translations in {lcode}"
        assert tr(lcode, "nav_settings")
    print(f"  [OK] Strict monochrome (White/Gray/Black ONLY) & {len(LANGUAGES)} complete languages verified!")


def test_github_auto_updater() -> None:
    print("=== Test 11: GitHub Auto-Updater (Release Check + Safe ZIP Update) ===")
    assert normalize_github_repo("https://github.com/octocat/coop-app.git") == "octocat/coop-app"
    assert normalize_github_repo("octocat/coop-app") == "octocat/coop-app"
    assert is_newer_version("1.2.0", "1.0.0")
    assert is_newer_version("v2.0.0", "1.9.9")
    assert not is_newer_version("1.0.0", "1.0.0")
    assert not is_newer_version("0.9.9", "1.0.0")

    # Mock GitHub Releases API response
    def mock_release_fetch(url: str) -> bytes:
        assert "/releases/latest" in url
        return json.dumps({
            "tag_name": "v1.5.0",
            "zipball_url": "https://example.invalid/v1.5.0.zip",
            "body": "New features!",
        }).encode("utf-8")

    info = check_github_update("octocat/coop-app", current_version="1.0.0", fetcher=mock_release_fetch)
    assert info["ok"] and info["update_available"] and info["latest_version"] == "1.5.0"

    # End-to-end safe ZIP extraction test (must preserve user data/!)
    with tempfile.TemporaryDirectory() as tmpdir:
        app_dir = os.path.join(tmpdir, "app")
        os.makedirs(os.path.join(app_dir, "data"), exist_ok=True)
        with open(os.path.join(app_dir, "version.py"), "w", encoding="utf-8") as f:
            f.write('APP_VERSION = "1.0.0"\n')
        with open(os.path.join(app_dir, "data", "accounts.json"), "w", encoding="utf-8") as f:
            f.write('{"alice": {"username": "Alice"}}')

        zip_path = os.path.join(tmpdir, "release.zip")
        with zipfile.ZipFile(zip_path, "w") as zf:
            zf.writestr("coop-app-2.0.0/version.py", 'APP_VERSION = "2.0.0"\n')
            zf.writestr("coop-app-2.0.0/coop_party_app.py", "# updated app\n")
            zf.writestr("coop-app-2.0.0/data/accounts.json", '{"should_not_overwrite": true}')

        ok, msg, count = apply_zip_update(zip_path, app_dir)
        assert ok and count == 2, f"Expected 2 updated files, got {ok} / {msg}"
        with open(os.path.join(app_dir, "version.py"), "r", encoding="utf-8") as f:
            assert "2.0.0" in f.read()
        with open(os.path.join(app_dir, "data", "accounts.json"), "r", encoding="utf-8") as f:
            assert "Alice" in f.read(), "User data/accounts.json must be preserved on update!"
        assert os.path.isfile(os.path.join(app_dir, "data", "backup_prev", "version.py"))
        print("  [OK] GitHub version check, safe ZIP install & user data preservation verified!")


if __name__ == "__main__":
    test_audio_and_penalty()
    test_poker_evaluator_and_game()
    test_russian_roulette()
    test_quickdraw_and_bomb()
    test_lan_multiplayer_poker_and_penalty_relay()
    test_lan_mesh_roulette_sync()
    test_accounts_persistence_and_deduplication()
    test_search_bar_filtering()
    test_friends_and_dm_chat_persistence()
    test_monochrome_theme_and_languages()
    test_github_auto_updater()
    print("\nALL 11 CO-OP MINIMAL HUB, UPDATER & MINIGAME TESTS PASSED!")
