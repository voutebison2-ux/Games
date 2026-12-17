from __future__ import annotations

from dataclasses import dataclass, field
import random
from typing import Any, Literal

BOARD_SIZE = 10
FLEET_SPEC: tuple[tuple[str, int], ...] = (
    ("carrier", 5),
    ("battleship", 4),
    ("cruiser", 3),
    ("submarine", 3),
    ("destroyer", 2),
)
FLEET_LENGTHS: dict[str, int] = dict(FLEET_SPEC)

GamePhase = Literal["waiting", "placement", "battle", "finished"]
Orientation = Literal["H", "V"]
CellShotState = Literal["unknown", "miss", "hit", "sunk"]
Difficulty = Literal["easy", "medium", "hard"]


def coord_label(row: int, col: int) -> str:
    """Format (row, col) as human-readable coordinate like A1..J10."""
    return f"{chr(65 + col)}{row + 1}"


@dataclass(slots=True)
class ShipPlacement:
    """A single ship placed on a 10x10 fleet grid."""

    ship_id: str
    length: int
    row: int
    col: int
    orientation: Orientation
    hits: set[tuple[int, int]] = field(default_factory=set)

    def cells(self) -> list[tuple[int, int]]:
        if self.orientation == "H":
            return [(self.row, self.col + i) for i in range(self.length)]
        return [(self.row + i, self.col) for i in range(self.length)]

    def is_sunk(self) -> bool:
        return len(self.hits) >= self.length

    def to_view(self, reveal_cells: bool) -> dict[str, Any]:
        return {
            "ship_id": self.ship_id,
            "length": self.length,
            "row": self.row if (reveal_cells or self.is_sunk()) else None,
            "col": self.col if (reveal_cells or self.is_sunk()) else None,
            "orientation": self.orientation if (reveal_cells or self.is_sunk()) else None,
            "cells": [[r, c] for r, c in self.cells()] if (reveal_cells or self.is_sunk()) else [],
            "hits": [[r, c] for r, c in sorted(self.hits)],
            "sunk": self.is_sunk(),
        }


@dataclass(slots=True)
class FleetPlayer:
    """A player (human or AI Admiral) in a Battleship match."""

    player_id: str
    name: str
    avatar: str
    is_bot: bool = False
    persona: str = ""
    ships: dict[str, ShipPlacement] = field(default_factory=dict)
    ready: bool = False
    shots_fired: dict[tuple[int, int], Literal["hit", "miss"]] = field(default_factory=dict)
    shots_taken: int = 0
    hits_landed: int = 0
    connected: bool = True

    def reset_board(self) -> None:
        self.ships.clear()
        self.ready = False
        self.shots_fired.clear()
        self.shots_taken = 0
        self.hits_landed = 0

    def all_ships_placed(self) -> bool:
        return len(self.ships) == len(FLEET_SPEC) and all(
            sid in self.ships for sid, _ in FLEET_SPEC
        )

    def ships_remaining(self) -> int:
        return sum(1 for s in self.ships.values() if not s.is_sunk())

    def all_sunk(self) -> bool:
        return self.all_ships_placed() and all(s.is_sunk() for s in self.ships.values())


def validate_ship_placement(
    ships: dict[str, ShipPlacement],
    ship_id: str,
    row: int,
    col: int,
    orientation: Orientation,
) -> tuple[bool, str]:
    """Check whether placing `ship_id` at (row, col, orientation) is valid."""
    if ship_id not in FLEET_LENGTHS:
        return False, f"Unknown ship '{ship_id}'"
    if orientation not in ("H", "V"):
        return False, "Orientation must be 'H' or 'V'"
    length = FLEET_LENGTHS[ship_id]
    candidate = ShipPlacement(ship_id=ship_id, length=length, row=row, col=col, orientation=orientation)
    cells = candidate.cells()
    for r, c in cells:
        if r < 0 or r >= BOARD_SIZE or c < 0 or c >= BOARD_SIZE:
            return False, "Ship extends outside the 10x10 board"

    occupied: set[tuple[int, int]] = set()
    for existing_id, existing_ship in ships.items():
        if existing_id == ship_id:
            continue
        occupied.update(existing_ship.cells())

    for cell in cells:
        if cell in occupied:
            return False, "Ship overlaps an existing vessel"
    return True, ""


def validate_placement(ships: dict[str, ShipPlacement]) -> tuple[bool, str]:
    """Validate that a complete 5-ship fleet has valid bounds, lengths, and no overlaps."""
    if len(ships) != len(FLEET_SPEC):
        return False, "All 5 ships must be placed"
    occupied: set[tuple[int, int]] = set()
    for ship_id, expected_len in FLEET_SPEC:
        ship = ships.get(ship_id)
        if ship is None or ship.length != expected_len:
            return False, f"Missing or invalid ship '{ship_id}'"
        for r, c in ship.cells():
            if r < 0 or r >= BOARD_SIZE or c < 0 or c >= BOARD_SIZE:
                return False, f"Ship '{ship_id}' out of bounds"
            if (r, c) in occupied:
                return False, f"Ship '{ship_id}' overlaps another ship"
            occupied.add((r, c))
    return True, ""


def generate_random_fleet(rng: random.Random | None = None) -> dict[str, ShipPlacement]:
    """Generate a valid randomized 5-ship fleet."""
    rgen = rng or random.Random()
    for _ in range(200):
        ships: dict[str, ShipPlacement] = {}
        ok_all = True
        for ship_id, length in FLEET_SPEC:
            placed = False
            for _ in range(120):
                orient: Orientation = rgen.choice(["H", "V"])
                max_r = BOARD_SIZE - (length if orient == "V" else 1)
                max_c = BOARD_SIZE - (length if orient == "H" else 1)
                row = rgen.randint(0, max_r)
                col = rgen.randint(0, max_c)
                ok, _ = validate_ship_placement(ships, ship_id, row, col, orient)
                if ok:
                    ships[ship_id] = ShipPlacement(
                        ship_id=ship_id,
                        length=length,
                        row=row,
                        col=col,
                        orientation=orient,
                    )
                    placed = True
                    break
            if not placed:
                ok_all = False
                break
        if ok_all and len(ships) == len(FLEET_SPEC):
            return ships
    raise RuntimeError("Failed to generate random fleet")


def choose_ai_shot(
    enemy_shots: dict[tuple[int, int], CellShotState],
    remaining_ship_lengths: list[int],
    difficulty: Difficulty,
    rng: random.Random | None = None,
) -> tuple[int, int]:
    """Select an untargeted cell for an AI Admiral using Easy/Medium/Hard strategy."""
    rgen = rng or random.Random()
    untargeted = [
        (r, c)
        for r in range(BOARD_SIZE)
        for c in range(BOARD_SIZE)
        if enemy_shots.get((r, c), "unknown") == "unknown"
    ]
    if not untargeted:
        return (0, 0)

    if difficulty == "easy":
        return rgen.choice(untargeted)

    active_hits = [
        (r, c)
        for r in range(BOARD_SIZE)
        for c in range(BOARD_SIZE)
        if enemy_shots.get((r, c)) == "hit"
    ]

    # Target mode for medium and hard: finish unsunk hits
    if active_hits:
        line_candidates: list[tuple[int, int]] = []
        hit_set = set(active_hits)
        for r, c in active_hits:
            if (r - 1, c) in hit_set or (r + 1, c) in hit_set:
                for nr, nc in ((r - 1, c), (r + 1, c)):
                    if 0 <= nr < BOARD_SIZE and 0 <= nc < BOARD_SIZE and enemy_shots.get((nr, nc), "unknown") == "unknown":
                        line_candidates.append((nr, nc))
            if (r, c - 1) in hit_set or (r, c + 1) in hit_set:
                for nr, nc in ((r, c - 1), (r, c + 1)):
                    if 0 <= nr < BOARD_SIZE and 0 <= nc < BOARD_SIZE and enemy_shots.get((nr, nc), "unknown") == "unknown":
                        line_candidates.append((nr, nc))
        if line_candidates:
            return rgen.choice(line_candidates)

        adj_candidates: list[tuple[int, int]] = []
        for r, c in active_hits:
            for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < BOARD_SIZE and 0 <= nc < BOARD_SIZE and enemy_shots.get((nr, nc), "unknown") == "unknown":
                    adj_candidates.append((nr, nc))
        if adj_candidates:
            if difficulty == "medium":
                return rgen.choice(adj_candidates)

    if difficulty == "medium":
        parity = [(r, c) for r, c in untargeted if (r + c) % 2 == 0]
        return rgen.choice(parity if parity else untargeted)

    # Hard mode: probability density heat-map across all valid placements
    scores: dict[tuple[int, int], int] = {cell: 0 for cell in untargeted}
    lengths = remaining_ship_lengths or [2]
    blocked = {
        cell
        for cell, state in enemy_shots.items()
        if state in ("miss", "sunk")
    }
    hit_set = set(active_hits)

    for length in lengths:
        for r in range(BOARD_SIZE):
            for c in range(BOARD_SIZE):
                for dr, dc in ((0, 1), (1, 0)):
                    er = r + dr * (length - 1)
                    ec = c + dc * (length - 1)
                    if er >= BOARD_SIZE or ec >= BOARD_SIZE:
                        continue
                    segment = [(r + dr * i, c + dc * i) for i in range(length)]
                    if any(cell in blocked for cell in segment):
                        continue
                    hit_overlap = sum(1 for cell in segment if cell in hit_set)
                    weight = 1 + hit_overlap * 25
                    for cell in segment:
                        if cell in scores:
                            scores[cell] += weight

    max_score = max(scores.values(), default=0)
    best = [cell for cell, sc in scores.items() if sc == max_score]
    return rgen.choice(best if best else untargeted)


class BattleshipMatch:
    """Authoritative 2-player 10x10 Battleship match state machine."""

    def __init__(self, match_id: str) -> None:
        self.match_id = match_id
        self.phase: GamePhase = "waiting"
        self.match_number: int = 0
        self.turn_seq: int = 0
        self.players: list[FleetPlayer] = []
        self.current_turn_player_id: str | None = None
        self.winner_id: str | None = None
        self.last_shot: dict[str, Any] | None = None
        self.battle_log: list[str] = []
        self._rng = random.Random()

    def _log(self, msg: str) -> None:
        self.battle_log.append(msg)
        if len(self.battle_log) > 60:
            self.battle_log = self.battle_log[-60:]

    def get_player(self, player_id: str) -> FleetPlayer | None:
        for p in self.players:
            if p.player_id == player_id:
                return p
        return None

    def opponent_of(self, player_id: str) -> FleetPlayer | None:
        for p in self.players:
            if p.player_id != player_id:
                return p
        return None

    def add_player(
        self,
        player_id: str,
        name: str,
        avatar: str,
        *,
        is_bot: bool = False,
        persona: str = "",
    ) -> FleetPlayer:
        existing = self.get_player(player_id)
        if existing is not None:
            existing.name = name
            existing.avatar = avatar
            existing.connected = True
            return existing
        if len(self.players) >= 2:
            raise ValueError("Match room is full (2 players max)")
        player = FleetPlayer(
            player_id=player_id,
            name=name,
            avatar=avatar,
            is_bot=is_bot,
            persona=persona,
        )
        self.players.append(player)
        if len(self.players) == 2 and self.phase == "waiting":
            self.phase = "placement"
            self.turn_seq += 1
            self._log(f"{name} joined. Deploy your fleets!")
        return player

    def remove_player(self, player_id: str) -> bool:
        idx = next((i for i, p in enumerate(self.players) if p.player_id == player_id), None)
        if idx is None:
            return False
        removed = self.players.pop(idx)
        for p in self.players:
            p.reset_board()
        self.phase = "waiting"
        self.current_turn_player_id = None
        self.winner_id = None
        self.last_shot = None
        self.turn_seq += 1
        self._log(f"{removed.name} left the match.")
        return True

    def place_ship(
        self,
        player_id: str,
        ship_id: str,
        row: int,
        col: int,
        orientation: Orientation,
    ) -> tuple[bool, str]:
        if self.phase != "placement":
            return False, "Ships can only be placed during placement phase"
        player = self.get_player(player_id)
        if player is None:
            return False, "Player not in match"
        if player.ready:
            return False, "Fleet is already locked in"
        ok, err = validate_ship_placement(player.ships, ship_id, row, col, orientation)
        if not ok:
            return False, err
        player.ships[ship_id] = ShipPlacement(
            ship_id=ship_id,
            length=FLEET_LENGTHS[ship_id],
            row=row,
            col=col,
            orientation=orientation,
        )
        self.turn_seq += 1
        return True, ""

    def clear_ships(self, player_id: str) -> tuple[bool, str]:
        if self.phase != "placement":
            return False, "Cannot clear ships outside placement phase"
        player = self.get_player(player_id)
        if player is None:
            return False, "Player not in match"
        if player.ready:
            return False, "Fleet is already locked in"
        player.ships.clear()
        self.turn_seq += 1
        return True, ""

    def randomize_fleet(self, player_id: str) -> tuple[bool, str]:
        if self.phase != "placement":
            return False, "Cannot randomize outside placement phase"
        player = self.get_player(player_id)
        if player is None:
            return False, "Player not in match"
        if player.ready:
            return False, "Fleet is already locked in"
        player.ships = generate_random_fleet(self._rng)
        self.turn_seq += 1
        return True, ""

    def set_ready(self, player_id: str) -> tuple[bool, str]:
        if self.phase != "placement":
            return False, "Not in placement phase"
        player = self.get_player(player_id)
        if player is None:
            return False, "Player not in match"
        ok, err = validate_placement(player.ships)
        if not ok:
            return False, err
        player.ready = True
        self.turn_seq += 1
        self._log(f"{player.name}'s fleet is ready.")

        if len(self.players) == 2 and all(p.ready for p in self.players):
            self.phase = "battle"
            self.match_number += 1
            starter = self.players[0]
            self.current_turn_player_id = starter.player_id
            self.winner_id = None
            self.last_shot = None
            self.turn_seq += 1
            self._log(f"Battle #{self.match_number} commenced! {starter.name} fires first.")
        return True, ""

    def fire_shot(self, player_id: str, row: int, col: int) -> dict[str, Any]:
        if self.phase != "battle":
            return {"ok": False, "error": "Match is not in battle phase"}
        if player_id != self.current_turn_player_id:
            return {"ok": False, "error": "Not your turn"}
        if row < 0 or row >= BOARD_SIZE or col < 0 or col >= BOARD_SIZE:
            return {"ok": False, "error": "Shot coordinates out of bounds"}

        attacker = self.get_player(player_id)
        defender = self.opponent_of(player_id)
        if attacker is None or defender is None:
            return {"ok": False, "error": "Opponent missing"}
        if (row, col) in attacker.shots_fired:
            return {"ok": False, "error": "Cell already targeted"}

        hit_ship: ShipPlacement | None = None
        for ship in defender.ships.values():
            if (row, col) in ship.cells():
                hit_ship = ship
                break

        attacker.shots_taken += 1
        sunk_ship_id: str | None = None
        if hit_ship is not None:
            hit_ship.hits.add((row, col))
            attacker.shots_fired[(row, col)] = "hit"
            attacker.hits_landed += 1
            result: Literal["hit", "miss"] = "hit"
            if hit_ship.is_sunk():
                sunk_ship_id = hit_ship.ship_id
                self._log(
                    f"{attacker.name} fired at {coord_label(row, col)} — HIT & SUNK {defender.name}'s {sunk_ship_id}!"
                )
            else:
                self._log(f"{attacker.name} fired at {coord_label(row, col)} — HIT!")
        else:
            attacker.shots_fired[(row, col)] = "miss"
            result = "miss"
            self._log(f"{attacker.name} fired at {coord_label(row, col)} — Miss.")

        self.last_shot = {
            "shooter_id": attacker.player_id,
            "shooter_name": attacker.name,
            "row": row,
            "col": col,
            "coord": coord_label(row, col),
            "result": result,
            "sunk_ship": sunk_ship_id,
        }

        if defender.all_sunk():
            self.phase = "finished"
            self.winner_id = attacker.player_id
            self.current_turn_player_id = None
            self._log(f"Victory! {attacker.name} sunk the entire enemy fleet!")
        else:
            self.current_turn_player_id = defender.player_id

        self.turn_seq += 1
        return {
            "ok": True,
            "result": result,
            "sunk_ship": sunk_ship_id,
            "winner_id": self.winner_id,
        }

    def reset_for_rematch(self) -> tuple[bool, str]:
        for p in self.players:
            p.reset_board()
        self.winner_id = None
        self.current_turn_player_id = None
        self.last_shot = None
        self.phase = "placement" if len(self.players) == 2 else "waiting"
        self.turn_seq += 1
        self._log("Fleets reset for a new engagement!")
        return True, ""

    def compute_score(self, player_id: str) -> int:
        player = self.get_player(player_id)
        opp = self.opponent_of(player_id)
        if player is None or opp is None:
            return 0
        sunk_enemy_ships = sum(1 for s in opp.ships.values() if s.is_sunk())
        accuracy = (player.hits_landed / player.shots_taken) if player.shots_taken > 0 else 0.0
        base = sunk_enemy_ships * 150 + player.hits_landed * 25
        if self.winner_id == player_id:
            surviving_cells = sum(
                s.length - len(s.hits) for s in player.ships.values()
            )
            base += 500 + surviving_cells * 30 + int(round(accuracy * 200))
        return max(0, base)

    def _build_grid_for_target(
        self,
        target: FleetPlayer,
        attacker: FleetPlayer | None,
        reveal_ships: bool,
    ) -> list[list[CellShotState]]:
        grid: list[list[CellShotState]] = [
            ["unknown" for _ in range(BOARD_SIZE)] for _ in range(BOARD_SIZE)
        ]
        sunk_cells: set[tuple[int, int]] = set()
        for ship in target.ships.values():
            if ship.is_sunk():
                sunk_cells.update(ship.cells())

        if attacker is not None:
            for (r, c), res in attacker.shots_fired.items():
                if (r, c) in sunk_cells:
                    grid[r][c] = "sunk"
                else:
                    grid[r][c] = res

        if reveal_ships:
            # Ensure sunk cells stay marked 'sunk'
            for r, c in sunk_cells:
                grid[r][c] = "sunk"
        return grid

    def enemy_shot_map(self, attacker_id: str) -> dict[tuple[int, int], CellShotState]:
        """Return fog-of-war shot states fired by `attacker_id` against their opponent."""
        attacker = self.get_player(attacker_id)
        defender = self.opponent_of(attacker_id)
        if attacker is None or defender is None:
            return {}
        sunk_cells: set[tuple[int, int]] = set()
        for ship in defender.ships.values():
            if ship.is_sunk():
                sunk_cells.update(ship.cells())
        out: dict[tuple[int, int], CellShotState] = {}
        for (r, c), res in attacker.shots_fired.items():
            out[(r, c)] = "sunk" if (r, c) in sunk_cells else res
        return out

    def to_view(
        self,
        viewer_id: str | None,
        *,
        turn_seconds_left: int | None = None,
        thinking_bot_id: str | None = None,
    ) -> dict[str, Any]:
        players_view: list[dict[str, Any]] = []
        for p in self.players:
            opp = self.opponent_of(p.player_id)
            is_viewer = viewer_id == p.player_id
            reveal_ships = is_viewer or self.phase == "finished"
            grid = self._build_grid_for_target(p, opp, reveal_ships)
            ships_list: list[dict[str, Any]] = []
            for ship_id, length in FLEET_SPEC:
                ship = p.ships.get(ship_id)
                if ship is not None:
                    ships_list.append(ship.to_view(reveal_ships))
                else:
                    ships_list.append(
                        {
                            "ship_id": ship_id,
                            "length": length,
                            "row": None,
                            "col": None,
                            "orientation": None,
                            "cells": [],
                            "hits": [],
                            "sunk": False,
                        }
                    )
            accuracy = (
                int(round((p.hits_landed / p.shots_taken) * 100))
                if p.shots_taken > 0
                else 0
            )
            players_view.append(
                {
                    "player_id": p.player_id,
                    "name": p.name,
                    "avatar": p.avatar,
                    "is_bot": p.is_bot,
                    "persona": p.persona,
                    "ready": p.ready,
                    "all_placed": p.all_ships_placed(),
                    "shots_taken": p.shots_taken,
                    "hits_landed": p.hits_landed,
                    "accuracy": accuracy,
                    "ships_remaining": p.ships_remaining() if p.all_ships_placed() else len(FLEET_SPEC),
                    "is_turn": self.phase == "battle" and self.current_turn_player_id == p.player_id,
                    "is_thinking": thinking_bot_id == p.player_id,
                    "connected": p.connected,
                    "ships": ships_list,
                    "incoming_grid": grid,
                    "score": self.compute_score(p.player_id) if self.phase == "finished" else 0,
                }
            )

        return {
            "match_id": self.match_id,
            "phase": self.phase,
            "match_number": self.match_number,
            "turn_seq": self.turn_seq,
            "current_turn_player_id": self.current_turn_player_id,
            "turn_seconds_left": turn_seconds_left,
            "winner_id": self.winner_id,
            "last_shot": self.last_shot,
            "players": players_view,
            "battle_log": list(self.battle_log[-30:]),
            "fleet_spec": [{"ship_id": sid, "length": length} for sid, length in FLEET_SPEC],
        }
