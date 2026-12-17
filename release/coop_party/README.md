# CO-OP — Minimal LAN Minigames Hub (v1.0.0)

Zero-dependency Python 3 LAN multiplayer minigames launcher with a strict 3-color monochrome UI (**Black** or **White**), animated sidebar, accounts & icons, Friends, Global + Direct Message Chats, GitHub Auto-Updater, and the **100% Max-Volume Scratch Cat Meow** loser penalty.

## Requirements
- Python 3.8+ (uses standard library + `tkinter` only — no `pip install` needed).

## Quick Start
Run on every PC on your LAN:
```bash
python coop_party_app.py
```

Test multiple accounts on one PC:
```bash
python coop_party_app.py --name Alice --icon cat
python coop_party_app.py --name Bob --icon skull
```

Optional Dedicated Central Server:
```bash
python dedicated_server.py --name "MainServer"
```

Run automated test suite:
```bash
python test_party_system.py
```

## Included Minigames
1. **Texas Hold'em Poker** — 2–8 players, private hole cards over LAN, 7-card evaluator, showdown & fold penalties.
2. **Russian Roulette** — Animated 6-chamber revolver (1–5 bullets), Pull Trigger or Spin & Pull.
3. **Quick Draw Duel** — Reflex duel with millisecond timing and false-start detection.
4. **Ticking Bomb Pass** — Hidden-fuse hot potato; type the pass code and throw before detonation.

## Loser Penalty Audio
- Whoever loses a round automatically has their PC master volume set to **100% MAX** and plays the **Scratch Cat Meow** (`assets/scratch_cat_meow.wav`).
- Replace with an official Scratch `Meow.wav` via **Settings → Load Custom Meow.wav** (automatically pushed to all connected LAN PCs).

## GitHub Auto-Update
1. Open **Settings → Version & GitHub Auto-Update** (or edit `DEFAULT_GITHUB_REPO` in `version.py`).
2. Enter your repository (`owner/repo` or full GitHub URL) and click **Check & Update Now**.
3. User data in `data/` (accounts, icons, friends, chats, settings) is preserved across updates.

## Windows Firewall Ports (LAN)
If Windows Firewall blocks discovery or connections, allow Python or open:
- UDP `54545` (Discovery), TCP `54546` (Dedicated Server), and dynamic LAN game ports.
