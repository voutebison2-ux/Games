"""
Game Catalog, Search Filter & Strict Monochrome Art Renderers (catalog.py)
==========================================================================
Provides:
  - Game catalog metadata (descriptions, genres, rules, tags)
  - Live search filtering (`filter_games`)
  - Strict 3-color monochrome avatar icon renderer (`draw_avatar_icon`)
  - Strict 3-color monochrome game cover thumbnail renderer (`draw_game_thumbnail`)
"""

import math
import tkinter as tk
from typing import Any, Dict, List, Optional


GAME_CATALOG: List[Dict[str, Any]] = [
    {
        "id": "poker",
        "title": "Texas Hold'em Poker",
        "subtitle": "Bluff, bet & survive the showdown",
        "genre": "Cards & Strategy",
        "creator": "CO-OP Studio",
        "max_players": 8,
        "penalty": "Worst hand at showdown (or last folder) gets MAX VOLUME Scratch Cat Meow.",
        "tags": ["poker", "texas", "holdem", "cards", "casino", "chips", "bet", "bluff", "all-in"],
        "description": (
            "Full multiplayer Texas Hold'em over LAN. Each player receives 2 private hole cards "
            "hidden from everyone else on the network across Pre-Flop, Flop, Turn, River, and Showdown "
            "with a complete 7-card hand evaluator.\n\n"
            "Win the pot with the best hand or bluff everyone out. Whoever holds the worst hand "
            "at Showdown (or folds last) triggers the 100% MAX VOLUME Scratch Cat Meow penalty."
        ),
        "how_to_play": [
            "Start with 1,000 chips; blinds (10/20) post automatically.",
            "On your turn: Fold, Check/Call, Raise, or go ALL-IN.",
            "Your 2 hole cards are delivered privately only to your PC.",
            "Showdown loser or last folder triggers the MAX VOLUME Cat Meow.",
        ],
    },
    {
        "id": "roulette",
        "title": "Russian Roulette",
        "subtitle": "6 chambers. 1-5 bullets. Pure nerve.",
        "genre": "Luck & Suspense",
        "creator": "CO-OP Studio",
        "max_players": 8,
        "penalty": "Hit the live chamber = instant MAX VOLUME Scratch Cat Meow.",
        "tags": ["russian", "roulette", "revolver", "gun", "chamber", "bullet", "luck", "spin", "bang"],
        "description": (
            "Load 1 to 5 live rounds into a 6-chamber revolver and pass it around the LAN. "
            "Watch the live danger percentage climb after every safe *CLICK*.\n\n"
            "On your turn, take the odds and PULL TRIGGER — or SPIN CYLINDER & PULL. "
            "Hit a live round and your PC cranks its volume to 100% MAX and plays the Scratch Cat Meow."
        ),
        "how_to_play": [
            "Choose 1 to 5 bullets before starting a round.",
            "On your turn, pick Pull Trigger or Spin & Pull.",
            "Empty chamber = safe *CLICK*; odds rise for the next player.",
            "Live chamber = BANG and MAX VOLUME Scratch Cat Meow.",
        ],
    },
    {
        "id": "quickdraw",
        "title": "Quick Draw Duel",
        "subtitle": "Pure reflexes — don't flinch.",
        "genre": "Reaction Speed",
        "creator": "CO-OP Studio",
        "max_players": 8,
        "penalty": "False-starter or slowest reaction gets MAX VOLUME Scratch Cat Meow.",
        "tags": ["quick", "draw", "reaction", "reflex", "speed", "duel", "fast", "spacebar"],
        "description": (
            "A minimal LAN reflex showdown. Hold still while the arena is locked on WAIT — "
            "clicking early triggers an instant false start.\n\n"
            "The moment the arena flips to DRAW, slam SPACE or click immediately. "
            "Exact millisecond times are compared across every PC; false-starters or the slowest player "
            "trigger the 100% MAX VOLUME Scratch Cat Meow."
        ),
        "how_to_play": [
            "Hold still during the WAIT state.",
            "Clicking early causes an instant FALSE START loss.",
            "As soon as the screen flips to DRAW, press SPACE or click.",
            "Fastest millisecond wins; slowest gets the MAX VOLUME Cat Meow.",
        ],
    },
    {
        "id": "bomb",
        "title": "Ticking Bomb Pass",
        "subtitle": "Type the pass code before detonation.",
        "genre": "Hot Potato",
        "creator": "CO-OP Studio",
        "max_players": 8,
        "penalty": "Holding the bomb at detonation = MAX VOLUME Scratch Cat Meow.",
        "tags": ["bomb", "pass", "hot", "potato", "typing", "fuse", "explode", "boom", "word"],
        "description": (
            "A live bomb with a secret fuse spawns in a random player's hands. "
            "Its pulse accelerates as detonation nears.\n\n"
            "When holding the bomb, type the 4-letter pass code and pick a player (or press Enter) "
            "to throw it away. Whoever holds it when the fuse runs out triggers the 100% MAX VOLUME "
            "Scratch Cat Meow."
        ),
        "how_to_play": [
            "A random player starts with a hidden 10–18s fuse.",
            "Type the 4-letter pass code shown at the top.",
            "Press Enter or click a teammate to pass the bomb.",
            "Caught at BOOM = MAX VOLUME Scratch Cat Meow.",
        ],
    },
]


def get_game_meta(game_id: str) -> Optional[Dict[str, Any]]:
    for g in GAME_CATALOG:
        if g["id"] == game_id:
            return g
    return None


def filter_games(query: str) -> List[Dict[str, Any]]:
    """Live search filtering across title, genre, tags, and description (title/tag matches first)."""
    q = query.strip().lower()
    if not q:
        return list(GAME_CATALOG)
    terms = [t for t in q.split() if t]
    scored = []
    for g in GAME_CATALOG:
        title_tags = f"{g['title']} {g['genre']} {' '.join(g['tags'])}".lower()
        haystack = f"{title_tags} {g['subtitle']} {g['description']}".lower()
        if all(term in haystack for term in terms):
            priority = 0 if all(term in title_tags for term in terms) else 1
            scored.append((priority, g))
    scored.sort(key=lambda pair: pair[0])
    return [g for _, g in scored]


def _is_light_hex(hex_color: str) -> bool:
    h = (hex_color or "#888888").lstrip("#")
    if len(h) != 6:
        return False
    try:
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
        return (0.299 * r + 0.587 * g + 0.114 * b) > 135
    except Exception:
        return False


def _to_monochrome_shade(hex_color: str) -> str:
    """Convert any legacy hex into a strict neutral monochrome shade (White/Gray/Black)."""
    h = (hex_color or "#A6A6A6").lstrip("#")
    if len(h) != 6:
        return "#A6A6A6"
    try:
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
        lum = int(0.299 * r + 0.587 * g + 0.114 * b)
        return f"#{lum:02x}{lum:02x}{lum:02x}"
    except Exception:
        return "#A6A6A6"


# ---------------------------------------------------------------------------
# Strict 3-Color Monochrome Vector Avatar Icon Renderer
# ---------------------------------------------------------------------------
def draw_avatar_icon(
    canvas: tk.Canvas,
    cx: float,
    cy: float,
    radius: float,
    icon_id: str = "cat",
    color: str = "#D9D9D9",
    outline: str = "#737373",
    custom_photo: Optional[Any] = None,
) -> None:
    """Draw a minimal monochrome circular player avatar icon at (cx, cy)."""
    r = radius
    bg_shade = _to_monochrome_shade(color)
    ink = "#111111" if _is_light_hex(bg_shade) else "#FFFFFF"
    mid = "#666666" if _is_light_hex(bg_shade) else "#A6A6A6"

    canvas.create_oval(cx - r, cy - r, cx + r, cy + r, fill=bg_shade, outline=outline, width=2)

    if custom_photo is not None:
        canvas.create_image(cx, cy, image=custom_photo)
        canvas.create_oval(cx - r, cy - r, cx + r, cy + r, outline=outline, width=2)
        return

    s = r * 0.60

    if icon_id == "cat":
        canvas.create_polygon(cx - s * 0.82, cy - s * 0.08, cx - s * 0.68, cy - s * 1.0, cx - s * 0.12, cy - s * 0.50, fill=ink, outline=ink)
        canvas.create_polygon(cx + s * 0.82, cy - s * 0.08, cx + s * 0.68, cy - s * 1.0, cx + s * 0.12, cy - s * 0.50, fill=ink, outline=ink)
        canvas.create_oval(cx - s * 0.78, cy - s * 0.56, cx + s * 0.78, cy + s * 0.78, fill=ink, outline=ink)
        canvas.create_oval(cx - s * 0.40, cy - s * 0.24, cx - s * 0.14, cy + s * 0.04, fill=bg_shade, outline="")
        canvas.create_oval(cx + s * 0.14, cy - s * 0.24, cx + s * 0.40, cy + s * 0.04, fill=bg_shade, outline="")
        canvas.create_polygon(cx - s * 0.14, cy + s * 0.14, cx + s * 0.14, cy + s * 0.14, cx, cy + s * 0.30, fill=mid)

    elif icon_id == "crown":
        pts = [
            cx - s * 0.82, cy + s * 0.52,
            cx - s * 0.90, cy - s * 0.42,
            cx - s * 0.34, cy + s * 0.05,
            cx, cy - s * 0.72,
            cx + s * 0.34, cy + s * 0.05,
            cx + s * 0.90, cy - s * 0.42,
            cx + s * 0.82, cy + s * 0.52,
        ]
        canvas.create_polygon(pts, fill=ink, outline=ink)

    elif icon_id == "skull":
        canvas.create_oval(cx - s * 0.72, cy - s * 0.76, cx + s * 0.72, cy + s * 0.42, fill=ink, outline=ink)
        canvas.create_rectangle(cx - s * 0.40, cy + s * 0.24, cx + s * 0.40, cy + s * 0.74, fill=ink, outline=ink)
        canvas.create_oval(cx - s * 0.42, cy - s * 0.28, cx - s * 0.12, cy + s * 0.04, fill=bg_shade, outline="")
        canvas.create_oval(cx + s * 0.12, cy - s * 0.28, cx + s * 0.42, cy + s * 0.04, fill=bg_shade, outline="")

    elif icon_id == "spade":
        canvas.create_text(cx, cy + 1, text="♠", fill=ink, font=("Segoe UI", max(10, int(r * 1.15)), "bold"))

    elif icon_id == "bolt":
        pts = [
            cx + s * 0.18, cy - s * 0.92,
            cx - s * 0.56, cy + s * 0.08,
            cx + s * 0.02, cy + s * 0.08,
            cx - s * 0.20, cy + s * 0.92,
            cx + s * 0.56, cy - s * 0.12,
            cx - s * 0.02, cy - s * 0.12,
        ]
        canvas.create_polygon(pts, fill=ink, outline=ink)

    elif icon_id == "bomb":
        canvas.create_oval(cx - s * 0.68, cy - s * 0.42, cx + s * 0.68, cy + s * 0.85, fill=ink, outline=ink)
        canvas.create_line(cx, cy - s * 0.42, cx + s * 0.42, cy - s * 0.85, fill=ink, width=2)
        canvas.create_oval(cx + s * 0.26, cy - s * 1.0, cx + s * 0.60, cy - s * 0.68, fill=mid, outline=ink, width=1)

    elif icon_id == "robot":
        canvas.create_rectangle(cx - s * 0.72, cy - s * 0.56, cx + s * 0.72, cy + s * 0.68, fill=ink, outline=ink)
        canvas.create_line(cx, cy - s * 0.56, cx, cy - s * 0.92, fill=ink, width=2)
        canvas.create_rectangle(cx - s * 0.48, cy - s * 0.24, cx + s * 0.48, cy + s * 0.08, fill=bg_shade, outline="")
        canvas.create_line(cx - s * 0.34, cy + s * 0.36, cx + s * 0.34, cy + s * 0.36, fill=bg_shade, width=2)

    elif icon_id == "ghost":
        canvas.create_oval(cx - s * 0.68, cy - s * 0.78, cx + s * 0.68, cy + s * 0.34, fill=ink, outline=ink)
        canvas.create_rectangle(cx - s * 0.68, cy - s * 0.12, cx + s * 0.68, cy + s * 0.68, fill=ink, outline="")
        canvas.create_oval(cx - s * 0.36, cy - s * 0.30, cx - s * 0.10, cy - s * 0.02, fill=bg_shade, outline="")
        canvas.create_oval(cx + s * 0.10, cy - s * 0.30, cx + s * 0.36, cy - s * 0.02, fill=bg_shade, outline="")

    elif icon_id == "star":
        pts = []
        for i in range(10):
            ang = -math.pi / 2 + i * math.pi / 5
            rad = s * 0.90 if i % 2 == 0 else s * 0.38
            pts.extend([cx + rad * math.cos(ang), cy + rad * math.sin(ang)])
        canvas.create_polygon(pts, fill=ink, outline=ink)

    elif icon_id == "fire":
        canvas.create_polygon(
            cx, cy - s * 0.92,
            cx + s * 0.70, cy + s * 0.22,
            cx + s * 0.34, cy + s * 0.80,
            cx - s * 0.34, cy + s * 0.80,
            cx - s * 0.70, cy + s * 0.22,
            fill=ink, outline=ink,
        )
        canvas.create_polygon(
            cx, cy - s * 0.32,
            cx + s * 0.32, cy + s * 0.42,
            cx, cy + s * 0.68,
            cx - s * 0.32, cy + s * 0.42,
            fill=bg_shade, outline="",
        )
    else:
        canvas.create_text(cx, cy, text="?", fill=ink, font=("Segoe UI", max(10, int(r)), "bold"))


# ---------------------------------------------------------------------------
# Strict 3-Color Monochrome Game Cover Thumbnail Renderer
# ---------------------------------------------------------------------------
def draw_game_thumbnail(
    canvas: tk.Canvas,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    game_id: str,
    theme_mode: str = "dark",
) -> None:
    """Draw minimal monochrome geometric cover art inside (x0, y0, x1, y1)."""
    w = max(10.0, x1 - x0)
    h = max(10.0, y1 - y0)
    cx = (x0 + x1) / 2
    cy = (y0 + y1) / 2

    if theme_mode == "light":
        bg = "#EAEAEA"
        mid = "#CFCFCF"
        line = "#737373"
        ink = "#111111"
        inv = "#FFFFFF"
    else:
        bg = "#141414"
        mid = "#262626"
        line = "#737373"
        ink = "#FFFFFF"
        inv = "#0D0D0D"

    canvas.create_rectangle(x0, y0, x1, y1, fill=bg, outline="")

    if game_id == "poker":
        canvas.create_oval(cx - w * 0.40, cy - h * 0.36, cx + w * 0.40, cy + h * 0.36, fill=mid, outline=line, width=2)
        cw, ch = min(46, w * 0.19), min(64, h * 0.56)
        canvas.create_rectangle(cx - cw - 5, cy - ch / 2 - 4, cx - 5, cy + ch / 2 - 4, fill=inv, outline=ink, width=2)
        canvas.create_text(cx - cw / 2 - 5, cy - 4, text="A♠", fill=ink, font=("Segoe UI", 13, "bold"))
        canvas.create_rectangle(cx + 5, cy - ch / 2 + 4, cx + cw + 5, cy + ch / 2 + 4, fill=ink, outline=ink, width=2)
        canvas.create_text(cx + cw / 2 + 5, cy + 4, text="K♥", fill=inv, font=("Segoe UI", 13, "bold"))

    elif game_id == "roulette":
        r = min(w, h) * 0.36
        canvas.create_oval(cx - r, cy - r, cx + r, cy + r, fill=mid, outline=ink, width=2)
        canvas.create_oval(cx - r * 0.18, cy - r * 0.18, cx + r * 0.18, cy + r * 0.18, fill=bg, outline=line, width=2)
        for i in range(6):
            ang = -math.pi / 2 + i * (math.pi / 3)
            hx = cx + r * 0.58 * math.cos(ang)
            hy = cy + r * 0.58 * math.sin(ang)
            hr = r * 0.21
            canvas.create_oval(hx - hr, hy - hr, hx + hr, hy + hr, fill=ink if i == 0 else bg, outline=ink if i == 0 else line, width=2)
            if i == 0:
                canvas.create_oval(hx - hr * 0.38, hy - hr * 0.38, hx + hr * 0.38, hy + hr * 0.38, fill=inv, outline="")

    elif game_id == "quickdraw":
        canvas.create_rectangle(x0, y0, cx, y1, fill=mid, outline="")
        canvas.create_rectangle(cx, y0, x1, y1, fill=bg, outline="")
        canvas.create_line(cx, y0, cx, y1, fill=line, width=1)
        s = min(w, h) * 0.33
        pts = [
            cx + s * 0.20, cy - s,
            cx - s * 0.62, cy + s * 0.10,
            cx + s * 0.04, cy + s * 0.10,
            cx - s * 0.22, cy + s,
            cx + s * 0.62, cy - s * 0.14,
            cx - s * 0.04, cy - s * 0.14,
        ]
        canvas.create_polygon(pts, fill=ink, outline=inv, width=2)

    elif game_id == "bomb":
        r = min(w, h) * 0.28
        canvas.create_oval(cx - r - 9, cy - r + 4, cx + r + 9, cy + r + 22, outline=line, dash=(4, 3), width=2)
        canvas.create_oval(cx - r, cy - r + 13, cx + r, cy + r + 13, fill=ink, outline=ink, width=2)
        canvas.create_line(cx, cy - r + 13, cx + r * 0.65, cy - r - 12, fill=ink, width=3)
        canvas.create_oval(cx + r * 0.65 - 8, cy - r - 20, cx + r * 0.65 + 8, cy - r - 4, fill=inv, outline=ink, width=2)
        canvas.create_text(cx, cy + 13, text="BOOM", fill=inv, font=("Segoe UI", 10, "bold"))
