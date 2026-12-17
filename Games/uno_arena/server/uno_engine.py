from __future__ import annotations

from dataclasses import dataclass, field
import random
from typing import Any, Literal, TypedDict

ActiveColor = Literal["red", "yellow", "green", "blue"]
CardColor = Literal["red", "yellow", "green", "blue", "wild"]
CardValue = Literal[
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "skip",
    "reverse",
    "draw2",
    "wild",
    "wild4",
]
GamePhase = Literal["waiting", "playing", "round_over"]
ActionType = Literal["play", "draw", "pass", "call_uno", "catch_uno"]

ACTIVE_COLORS: tuple[ActiveColor, ...] = ("red", "yellow", "green", "blue")
NUMBER_VALUES: tuple[CardValue, ...] = ("0", "1", "2", "3", "4", "5", "6", "7", "8", "9")
ACTION_VALUES: tuple[CardValue, ...] = ("skip", "reverse", "draw2")


@dataclass(frozen=True, slots=True)
class UnoCard:
    """Immutable standard UNO card."""

    id: str
    color: CardColor
    value: CardValue

    def points(self) -> int:
        if self.value in ("wild", "wild4"):
            return 50
        if self.value in ("skip", "reverse", "draw2"):
            return 20
        return int(self.value)

    def short_code(self) -> str:
        prefix = {"red": "R", "yellow": "Y", "green": "G", "blue": "B", "wild": "W"}[self.color]
        val_map = {
            "skip": "skip",
            "reverse": "rev",
            "draw2": "+2",
            "wild": "",
            "wild4": "+4",
        }
        suffix = val_map.get(self.value, self.value)
        return f"{prefix}{suffix}"

    def to_dict(self) -> dict[str, str]:
        return {"id": self.id, "color": self.color, "value": self.value}


def build_standard_deck() -> list[UnoCard]:
    """Create the exact 108-card official UNO deck."""
    cards: list[UnoCard] = []
    idx = 0
    for color in ACTIVE_COLORS:
        cards.append(UnoCard(id=f"c{idx}", color=color, value="0"))
        idx += 1
        for val in ("1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "reverse", "draw2"):
            for _ in range(2):
                cards.append(UnoCard(id=f"c{idx}", color=color, value=val))
                idx += 1
    for _ in range(4):
        cards.append(UnoCard(id=f"c{idx}", color="wild", value="wild"))
        idx += 1
    for _ in range(4):
        cards.append(UnoCard(id=f"c{idx}", color="wild", value="wild4"))
        idx += 1
    return cards


class UnoDeck:
    """Shuffled 108-card UNO draw pile with automatic discard-pile reshuffling."""

    def __init__(self, rng: random.Random | None = None) -> None:
        self._rng = rng or random.Random()
        self._cards: list[UnoCard] = build_standard_deck()
        self._rng.shuffle(self._cards)

    def __len__(self) -> int:
        return len(self._cards)

    def push_back_and_shuffle(self, cards: list[UnoCard]) -> None:
        self._cards.extend(cards)
        self._rng.shuffle(self._cards)

    def draw_one(self, discard_pile: list[UnoCard]) -> UnoCard | None:
        if not self._cards:
            if len(discard_pile) > 1:
                top = discard_pile.pop()
                recycled = list(discard_pile)
                discard_pile.clear()
                discard_pile.append(top)
                self._cards.extend(recycled)
                self._rng.shuffle(self._cards)
            else:
                return None
        return self._cards.pop() if self._cards else None


@dataclass(slots=True)
class Seat:
    """Player or bot seated at a UNO table."""

    player_id: str
    name: str
    avatar: str
    is_bot: bool
    persona: str
    seat_index: int
    score: int = 0
    hand: list[UnoCard] = field(default_factory=list)
    uno_called: bool = False
    uno_vulnerable: bool = False
    last_action: str = ""
    connected: bool = True


class LegalActions(TypedDict):
    playable_card_ids: list[str]
    can_draw: bool
    can_pass: bool
    can_call_uno: bool
    catchable_player_ids: list[str]
    drawn_card_id: str | None


class UnoTable:
    """Stateful multiplayer UNO game engine."""

    def __init__(
        self,
        table_id: str,
        *,
        max_seats: int = 8,
        target_score: int = 500,
        rng: random.Random | None = None,
    ) -> None:
        self.table_id = table_id
        self.max_seats = max(2, min(8, max_seats))
        self.target_score = target_score
        self._rng = rng or random.Random()

        self.seats: list[Seat | None] = [None] * self.max_seats
        self.phase: GamePhase = "waiting"
        self.round_number: int = 0
        self.turn_seq: int = 0
        self.direction: Literal[1, -1] = 1
        self.active_color: ActiveColor = "red"
        self.discard_pile: list[UnoCard] = []
        self.deck: UnoDeck | None = None
        self.starter_seat: int | None = None
        self.current_turn_seat: int | None = None
        self.drawn_card_id: str | None = None
        self.round_winner: dict[str, Any] | None = None
        self.action_log: list[str] = []

    def all_seats(self) -> list[Seat]:
        return [s for s in self.seats if s is not None]

    def get_seat_by_player(self, player_id: str) -> Seat | None:
        for s in self.seats:
            if s is not None and s.player_id == player_id:
                return s
        return None

    def _log(self, msg: str) -> None:
        self.action_log.append(msg)
        if len(self.action_log) > 60:
            self.action_log.pop(0)

    def _ordered_seat_indices(self) -> list[int]:
        return [i for i, s in enumerate(self.seats) if s is not None]

    def _step_seat(self, from_seat: int, steps: int = 1) -> int | None:
        occupied = self._ordered_seat_indices()
        if not occupied:
            return None
        if from_seat not in occupied:
            return occupied[0]
        pos = occupied.index(from_seat)
        nxt = (pos + steps * self.direction) % len(occupied)
        return occupied[nxt]

    def add_player(
        self,
        *,
        player_id: str,
        name: str,
        avatar: str,
        is_bot: bool,
        persona: str = "",
    ) -> Seat:
        existing = self.get_seat_by_player(player_id)
        if existing is not None:
            existing.name = name
            existing.avatar = avatar
            existing.connected = True
            return existing

        free_idx = next((i for i, s in enumerate(self.seats) if s is None), None)
        if free_idx is None:
            raise ValueError("Table is full")

        seat = Seat(
            player_id=player_id,
            name=name,
            avatar=avatar,
            is_bot=is_bot,
            persona=persona,
            seat_index=free_idx,
        )
        self.seats[free_idx] = seat
        self._log(f"{name} joined seat {free_idx + 1}.")
        return seat

    def remove_player(self, player_id: str) -> bool:
        seat = self.get_seat_by_player(player_id)
        if seat is None:
            return False
        idx = seat.seat_index
        was_turn = self.phase == "playing" and self.current_turn_seat == idx
        next_idx = self._step_seat(idx, 1) if was_turn else None

        if self.deck is not None and seat.hand:
            self.deck.push_back_and_shuffle(seat.hand)
        self.seats[idx] = None
        self._log(f"{seat.name} left the table.")

        remaining = self.all_seats()
        if self.phase == "playing":
            if len(remaining) < 2:
                self.phase = "waiting"
                self.current_turn_seat = None
                self.drawn_card_id = None
                for rem in remaining:
                    rem.hand.clear()
                    rem.uno_called = False
                    rem.uno_vulnerable = False
            elif was_turn:
                self.current_turn_seat = next_idx if next_idx != idx else remaining[0].seat_index
                self.drawn_card_id = None
                self.turn_seq += 1
        return True

    def can_start_round(self) -> bool:
        return len(self.all_seats()) >= 2

    def start_round(self) -> bool:
        occupied = self._ordered_seat_indices()
        if len(occupied) < 2:
            self.phase = "waiting"
            self.current_turn_seat = None
            return False

        self.round_number += 1
        self.turn_seq += 1
        self.direction = 1
        self.drawn_card_id = None
        self.round_winner = None
        self.discard_pile = []
        self.deck = UnoDeck(self._rng)

        # Reset scores if someone won the 500-pt match in the previous round
        if any(s.score >= self.target_score for s in self.all_seats()):
            for s in self.all_seats():
                s.score = 0

        for s in self.all_seats():
            s.hand.clear()
            s.uno_called = False
            s.uno_vulnerable = False
            s.last_action = ""

        for _ in range(7):
            for idx in occupied:
                seat = self.seats[idx]
                assert seat is not None
                card = self.deck.draw_one(self.discard_pile)
                if card is not None:
                    seat.hand.append(card)

        # Flip colored number starter card
        rejected: list[UnoCard] = []
        starter: UnoCard | None = None
        while len(self.deck) > 0:
            candidate = self.deck.draw_one(self.discard_pile)
            if candidate is None:
                break
            if candidate.color != "wild" and candidate.value in NUMBER_VALUES:
                starter = candidate
                break
            rejected.append(candidate)

        if rejected:
            self.deck.push_back_and_shuffle(rejected)
        if starter is None:
            starter = self.deck.draw_one(self.discard_pile) or UnoCard("fallback", "red", "0")

        self.discard_pile = [starter]
        self.active_color = starter.color if starter.color != "wild" else "red"

        if self.starter_seat is None or self.starter_seat not in occupied:
            self.starter_seat = occupied[0]
        else:
            self.starter_seat = self._step_seat(self.starter_seat, 1)

        self.current_turn_seat = self.starter_seat
        self.phase = "playing"
        assert self.current_turn_seat is not None
        first_actor = self.seats[self.current_turn_seat]
        assert first_actor is not None
        self._log(
            f"--- Round #{self.round_number} | Starter: {starter.short_code()} | {first_actor.name} goes first ---"
        )
        return True

    def is_card_playable(self, seat: Seat, card: UnoCard) -> bool:
        if not self.discard_pile:
            return False
        if self.drawn_card_id is not None and card.id != self.drawn_card_id:
            return False
        top = self.discard_pile[-1]
        if card.color == "wild":
            if card.value == "wild4":
                return not any(c.color == self.active_color for c in seat.hand)
            return True
        return card.color == self.active_color or card.value == top.value

    def get_legal_actions(self, player_id: str) -> LegalActions | None:
        if self.phase != "playing":
            return None
        seat = self.get_seat_by_player(player_id)
        if seat is None:
            return None

        is_my_turn = self.current_turn_seat == seat.seat_index
        playable_ids = [c.id for c in seat.hand if self.is_card_playable(seat, c)] if is_my_turn else []

        catchable_ids = [
            s.player_id
            for s in self.all_seats()
            if s.player_id != player_id and len(s.hand) == 1 and s.uno_vulnerable and not s.uno_called
        ]
        can_call_uno = (not seat.uno_called) and (
            (is_my_turn and len(seat.hand) == 2 and len(playable_ids) > 0)
            or (len(seat.hand) == 1 and seat.uno_vulnerable)
        )

        if not is_my_turn and not can_call_uno and not catchable_ids:
            return None

        return {
            "playable_card_ids": playable_ids,
            "can_draw": is_my_turn and self.drawn_card_id is None,
            "can_pass": is_my_turn and self.drawn_card_id is not None,
            "can_call_uno": can_call_uno,
            "catchable_player_ids": catchable_ids,
            "drawn_card_id": self.drawn_card_id if is_my_turn else None,
        }

    def _clear_other_uno_vulnerability(self, actor_id: str) -> None:
        for s in self.all_seats():
            if s.player_id != actor_id:
                s.uno_vulnerable = False

    def apply_action(
        self,
        player_id: str,
        action: ActionType,
        *,
        card_id: str | None = None,
        chosen_color: ActiveColor | None = None,
        target_id: str | None = None,
    ) -> dict[str, Any]:
        if self.phase != "playing":
            return {"ok": False, "error": "Round is not active", "round_finished": False}

        seat = self.get_seat_by_player(player_id)
        if seat is None:
            return {"ok": False, "error": "Player not seated", "round_finished": False}

        if action == "call_uno":
            playable_now = (
                self.current_turn_seat == seat.seat_index
                and len(seat.hand) == 2
                and any(self.is_card_playable(seat, c) for c in seat.hand)
            )
            vulnerable_now = len(seat.hand) == 1 and seat.uno_vulnerable
            if seat.uno_called or not (playable_now or vulnerable_now):
                return {"ok": False, "error": "Cannot call UNO right now", "round_finished": False}
            seat.uno_called = True
            seat.uno_vulnerable = False
            seat.last_action = "UNO!"
            self._log(f"{seat.name} called UNO!")
            return {"ok": True, "round_finished": False}

        if action == "catch_uno":
            if not target_id or target_id == player_id:
                return {"ok": False, "error": "Invalid catch target", "round_finished": False}
            target = self.get_seat_by_player(target_id)
            if target is None or len(target.hand) != 1 or not target.uno_vulnerable or target.uno_called:
                return {"ok": False, "error": "Target is not catchable", "round_finished": False}
            assert self.deck is not None
            penalties: list[UnoCard] = []
            for _ in range(2):
                c = self.deck.draw_one(self.discard_pile)
                if c is not None:
                    target.hand.append(c)
                    penalties.append(c)
            target.uno_vulnerable = False
            target.uno_called = False
            target.last_action = "Caught +2"
            self._log(f"{seat.name} caught {target.name}! (+{len(penalties)} cards)")
            return {"ok": True, "round_finished": False}

        if self.current_turn_seat != seat.seat_index:
            return {"ok": False, "error": "Not your turn", "round_finished": False}

        assert self.deck is not None

        if action == "draw":
            if self.drawn_card_id is not None:
                return {"ok": False, "error": "Already drew a card this turn", "round_finished": False}
            self._clear_other_uno_vulnerability(player_id)
            card = self.deck.draw_one(self.discard_pile)
            if card is None:
                seat.last_action = "No cards"
                self._log(f"{seat.name} could not draw (deck empty), turn passed.")
                self.current_turn_seat = self._step_seat(seat.seat_index, 1)
                self.turn_seq += 1
                return {"ok": True, "round_finished": False}

            seat.hand.append(card)
            seat.uno_called = False
            seat.uno_vulnerable = False
            if self.is_card_playable(seat, card):
                self.drawn_card_id = card.id
                seat.last_action = "Drew (Playable)"
                self._log(f"{seat.name} drew a playable card.")
            else:
                seat.last_action = "Drew 1"
                self._log(f"{seat.name} drew 1 card.")
                self.current_turn_seat = self._step_seat(seat.seat_index, 1)
            self.turn_seq += 1
            return {"ok": True, "round_finished": False}

        if action == "pass":
            if self.drawn_card_id is None:
                return {"ok": False, "error": "Must draw before passing", "round_finished": False}
            self._clear_other_uno_vulnerability(player_id)
            self.drawn_card_id = None
            seat.last_action = "Pass"
            self._log(f"{seat.name} passed after drawing.")
            self.current_turn_seat = self._step_seat(seat.seat_index, 1)
            self.turn_seq += 1
            return {"ok": True, "round_finished": False}

        if action == "play":
            if not card_id:
                return {"ok": False, "error": "card_id is required", "round_finished": False}
            card = next((c for c in seat.hand if c.id == card_id), None)
            if card is None:
                return {"ok": False, "error": "Card not in hand", "round_finished": False}
            if not self.is_card_playable(seat, card):
                return {"ok": False, "error": "Card is not playable", "round_finished": False}
            if card.color == "wild":
                if chosen_color not in ACTIVE_COLORS:
                    return {"ok": False, "error": "Choose red, yellow, green, or blue", "round_finished": False}

            self._clear_other_uno_vulnerability(player_id)
            seat.hand.remove(card)
            self.discard_pile.append(card)
            self.drawn_card_id = None

            if card.color == "wild":
                assert chosen_color is not None
                self.active_color = chosen_color
                seat.last_action = f"{card.short_code()} → {chosen_color.upper()}"
                self._log(f"{seat.name} played {card.short_code()} and chose {chosen_color}.")
            else:
                self.active_color = card.color
                seat.last_action = card.short_code()
                self._log(f"{seat.name} played {card.short_code()}.")

            if len(seat.hand) == 1:
                if not seat.uno_called:
                    seat.uno_vulnerable = True
            else:
                seat.uno_called = False
                seat.uno_vulnerable = False

            if len(seat.hand) == 0:
                points = sum(
                    c.points()
                    for other in self.all_seats()
                    if other.player_id != seat.player_id
                    for c in other.hand
                )
                seat.score += points
                self.round_winner = {
                    "player_id": seat.player_id,
                    "name": seat.name,
                    "points_gained": points,
                    "total_score": seat.score,
                    "match_won": seat.score >= self.target_score,
                }
                self.phase = "round_over"
                self.current_turn_seat = None
                self.turn_seq += 1
                self._log(f"{seat.name} wins Round #{self.round_number} (+{points} pts, total {seat.score})!")
                return {"ok": True, "round_finished": True}

            active_count = len(self._ordered_seat_indices())
            if card.value == "skip":
                skipped_idx = self._step_seat(seat.seat_index, 1)
                if skipped_idx is not None and self.seats[skipped_idx] is not None:
                    self.seats[skipped_idx].last_action = "Skipped"  # type: ignore[union-attr]
                self.current_turn_seat = self._step_seat(seat.seat_index, 2)
            elif card.value == "reverse":
                if active_count == 2:
                    other_idx = self._step_seat(seat.seat_index, 1)
                    if other_idx is not None and self.seats[other_idx] is not None:
                        self.seats[other_idx].last_action = "Skipped"  # type: ignore[union-attr]
                    self.current_turn_seat = seat.seat_index
                else:
                    self.direction = -1 if self.direction == 1 else 1
                    self.current_turn_seat = self._step_seat(seat.seat_index, 1)
            elif card.value in ("draw2", "wild4"):
                draw_cnt = 4 if card.value == "wild4" else 2
                victim_idx = self._step_seat(seat.seat_index, 1)
                if victim_idx is not None and self.seats[victim_idx] is not None:
                    victim = self.seats[victim_idx]
                    assert victim is not None
                    for _ in range(draw_cnt):
                        drawn = self.deck.draw_one(self.discard_pile)
                        if drawn is not None:
                            victim.hand.append(drawn)
                    victim.uno_called = False
                    victim.uno_vulnerable = False
                    victim.last_action = f"+{draw_cnt} Skipped"
                    self._log(f"{victim.name} drew {draw_cnt} cards and was skipped.")
                self.current_turn_seat = self._step_seat(seat.seat_index, 2)
            else:
                self.current_turn_seat = self._step_seat(seat.seat_index, 1)

            self.turn_seq += 1
            return {"ok": True, "round_finished": False}

        return {"ok": False, "error": f"Unknown action: {action}", "round_finished": False}

    def serialize_for_player(
        self,
        viewer_id: str | None,
        *,
        thinking_bot_id: str | None = None,
        turn_seconds_left: int | None = None,
    ) -> dict[str, Any]:
        seats_out: list[dict[str, Any]] = []
        for s in self.seats:
            if s is None:
                continue
            reveal_hand = s.player_id == viewer_id or self.phase == "round_over"
            seats_out.append(
                {
                    "player_id": s.player_id,
                    "name": s.name,
                    "avatar": s.avatar,
                    "is_bot": s.is_bot,
                    "persona": s.persona,
                    "seat_index": s.seat_index,
                    "score": s.score,
                    "card_count": len(s.hand),
                    "hand": [c.to_dict() for c in s.hand] if reveal_hand else [],
                    "uno_called": s.uno_called,
                    "uno_vulnerable": s.uno_vulnerable,
                    "last_action": s.last_action,
                    "connected": s.connected,
                    "is_turn": s.seat_index == self.current_turn_seat,
                    "is_thinking": s.player_id == thinking_bot_id,
                }
            )

        turn_seat = (
            self.seats[self.current_turn_seat]
            if self.current_turn_seat is not None
            else None
        )
        legal = self.get_legal_actions(viewer_id) if viewer_id else None
        top_card = self.discard_pile[-1].to_dict() if self.discard_pile else None

        return {
            "table_id": self.table_id,
            "max_seats": self.max_seats,
            "target_score": self.target_score,
            "phase": self.phase,
            "round_number": self.round_number,
            "turn_seq": self.turn_seq,
            "direction": self.direction,
            "active_color": self.active_color,
            "top_discard": top_card,
            "draw_pile_count": len(self.deck) if self.deck is not None else 0,
            "current_turn_seat": self.current_turn_seat,
            "current_turn_player_id": turn_seat.player_id if turn_seat is not None else None,
            "turn_seconds_left": turn_seconds_left,
            "seats": seats_out,
            "legal_actions": legal,
            "round_winner": self.round_winner,
            "can_start_round": self.can_start_round(),
            "action_log": list(self.action_log),
        }
