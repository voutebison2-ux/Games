from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field
import itertools
import secrets
from typing import Any, Literal, Sequence, TypedDict

Suit = Literal["s", "h", "d", "c"]
GamePhase = Literal["waiting", "preflop", "flop", "turn", "river", "showdown"]
ActionType = Literal["fold", "check", "call", "raise", "all_in"]

VALID_SUITS: tuple[Suit, ...] = ("s", "h", "d", "c")
RANK_CHARS: dict[int, str] = {
    2: "2",
    3: "3",
    4: "4",
    5: "5",
    6: "6",
    7: "7",
    8: "8",
    9: "9",
    10: "T",
    11: "J",
    12: "Q",
    13: "K",
    14: "A",
}
CHAR_TO_RANK: dict[str, int] = {v: k for k, v in RANK_CHARS.items()}
RANK_NAMES: dict[int, str] = {
    2: "Two",
    3: "Three",
    4: "Four",
    5: "Five",
    6: "Six",
    7: "Seven",
    8: "Eight",
    9: "Nine",
    10: "Ten",
    11: "Jack",
    12: "Queen",
    13: "King",
    14: "Ace",
}
RANK_PLURALS: dict[int, str] = {
    2: "Twos",
    3: "Threes",
    4: "Fours",
    5: "Fives",
    6: "Sixes",
    7: "Sevens",
    8: "Eights",
    9: "Nines",
    10: "Tens",
    11: "Jacks",
    12: "Queens",
    13: "Kings",
    14: "Aces",
}
CATEGORY_NAMES: tuple[str, ...] = (
    "High Card",
    "One Pair",
    "Two Pair",
    "Three of a Kind",
    "Straight",
    "Flush",
    "Full House",
    "Four of a Kind",
    "Straight Flush",
    "Royal Flush",
)

_RNG = secrets.SystemRandom()


@dataclass(frozen=True, slots=True)
class Card:
    """Immutable playing card with rank 2..14 (14=Ace) and suit s/h/d/c."""

    rank: int
    suit: Suit

    def __post_init__(self) -> None:
        if not 2 <= self.rank <= 14:
            raise ValueError(f"Invalid card rank: {self.rank}")
        if self.suit not in VALID_SUITS:
            raise ValueError(f"Invalid card suit: {self.suit}")

    def to_code(self) -> str:
        return f"{RANK_CHARS[self.rank]}{self.suit}"

    @classmethod
    def from_code(cls, code: str) -> Card:
        cleaned = code.strip()
        if len(cleaned) != 2:
            raise ValueError(f"Invalid card code: {code!r}")
        rank_char = cleaned[0].upper()
        suit_char = cleaned[1].lower()
        if rank_char not in CHAR_TO_RANK or suit_char not in VALID_SUITS:
            raise ValueError(f"Invalid card code: {code!r}")
        return cls(rank=CHAR_TO_RANK[rank_char], suit=suit_char)  # type: ignore[arg-type]


class Deck:
    """Cryptographically shuffled 52-card standard deck."""

    def __init__(self) -> None:
        self._cards: list[Card] = [
            Card(rank=rank, suit=suit) for suit in VALID_SUITS for rank in range(2, 15)
        ]
        _RNG.shuffle(self._cards)

    def deal(self, count: int = 1) -> list[Card]:
        if count < 0 or count > len(self._cards):
            raise ValueError(f"Cannot deal {count} cards from {len(self._cards)} remaining")
        dealt = self._cards[:count]
        del self._cards[:count]
        return dealt


@dataclass(frozen=True, slots=True)
class HandEvaluation:
    """Evaluated best 5-card poker hand."""

    rank_tuple: tuple[int, ...]
    category: int
    name: str
    best_five: tuple[Card, ...]


def _straight_high(ranks_desc: list[int]) -> int | None:
    unique = sorted(set(ranks_desc), reverse=True)
    if len(unique) != 5:
        return None
    if unique[0] - unique[4] == 4:
        return unique[0]
    if unique == [14, 5, 4, 3, 2]:
        return 5
    return None


def _evaluate_five(cards: Sequence[Card]) -> HandEvaluation:
    if len(cards) != 5:
        raise ValueError(f"Expected 5 cards, got {len(cards)}")

    ranks = sorted((c.rank for c in cards), reverse=True)
    suits = [c.suit for c in cards]
    is_flush = len(set(suits)) == 1
    straight_top = _straight_high(ranks)

    counts = Counter(ranks)
    # Sort groups by (count desc, rank desc)
    groups = sorted(counts.items(), key=lambda item: (item[1], item[0]), reverse=True)
    ordered_ranks = tuple(rank for rank, _ in groups)

    if is_flush and straight_top is not None:
        if straight_top == 14:
            return HandEvaluation(
                rank_tuple=(9, 14),
                category=9,
                name="Royal Flush",
                best_five=tuple(cards),
            )
        return HandEvaluation(
            rank_tuple=(8, straight_top),
            category=8,
            name=f"Straight Flush ({RANK_NAMES[straight_top]} High)",
            best_five=tuple(cards),
        )

    if groups[0][1] == 4:
        quad_rank = groups[0][0]
        kicker = groups[1][0]
        return HandEvaluation(
            rank_tuple=(7, quad_rank, kicker),
            category=7,
            name=f"Four of a Kind ({RANK_PLURALS[quad_rank]})",
            best_five=tuple(cards),
        )

    if groups[0][1] == 3 and groups[1][1] == 2:
        trips_rank = groups[0][0]
        pair_rank = groups[1][0]
        return HandEvaluation(
            rank_tuple=(6, trips_rank, pair_rank),
            category=6,
            name=f"Full House ({RANK_PLURALS[trips_rank]} full of {RANK_PLURALS[pair_rank]})",
            best_five=tuple(cards),
        )

    if is_flush:
        return HandEvaluation(
            rank_tuple=(5, *ranks),
            category=5,
            name=f"Flush ({RANK_NAMES[ranks[0]]} High)",
            best_five=tuple(cards),
        )

    if straight_top is not None:
        return HandEvaluation(
            rank_tuple=(4, straight_top),
            category=4,
            name=f"Straight ({RANK_NAMES[straight_top]} High)",
            best_five=tuple(cards),
        )

    if groups[0][1] == 3:
        trips_rank = groups[0][0]
        kickers = tuple(r for r, cnt in groups[1:] if cnt == 1)
        return HandEvaluation(
            rank_tuple=(3, trips_rank, *kickers),
            category=3,
            name=f"Three of a Kind ({RANK_PLURALS[trips_rank]})",
            best_five=tuple(cards),
        )

    if groups[0][1] == 2 and groups[1][1] == 2:
        high_pair = groups[0][0]
        low_pair = groups[1][0]
        kicker = groups[2][0]
        return HandEvaluation(
            rank_tuple=(2, high_pair, low_pair, kicker),
            category=2,
            name=f"Two Pair ({RANK_PLURALS[high_pair]} & {RANK_PLURALS[low_pair]})",
            best_five=tuple(cards),
        )

    if groups[0][1] == 2:
        pair_rank = groups[0][0]
        kickers = tuple(r for r, cnt in groups[1:] if cnt == 1)
        return HandEvaluation(
            rank_tuple=(1, pair_rank, *kickers),
            category=1,
            name=f"Pair of {RANK_PLURALS[pair_rank]}",
            best_five=tuple(cards),
        )

    return HandEvaluation(
        rank_tuple=(0, *ordered_ranks),
        category=0,
        name=f"High Card ({RANK_NAMES[ranks[0]]})",
        best_five=tuple(cards),
    )


def evaluate_best_hand(cards: Sequence[Card]) -> HandEvaluation:
    """Evaluate the strongest 5-card Texas Hold'em hand from 5 to 7 cards."""
    if len(cards) < 5:
        raise ValueError(f"Need at least 5 cards to evaluate hand, got {len(cards)}")
    best: HandEvaluation | None = None
    for combo in itertools.combinations(cards, 5):
        ev = _evaluate_five(combo)
        if best is None or ev.rank_tuple > best.rank_tuple:
            best = ev
    assert best is not None
    return best


def estimate_hand_strength(hole: Sequence[Card], board: Sequence[Card]) -> tuple[float, str]:
    """Return a normalized 0.0-1.0 strength score and readable hand label for any street."""
    if len(hole) < 2:
        return (0.0, "Waiting")

    combined = [*hole, *board]
    if len(combined) >= 5:
        ev = evaluate_best_hand(combined)
        base_by_cat = {
            0: 0.18 + (ev.rank_tuple[1] / 14.0) * 0.14,
            1: 0.42 + (ev.rank_tuple[1] / 14.0) * 0.16,
            2: 0.62 + (ev.rank_tuple[1] / 14.0) * 0.10,
            3: 0.74 + (ev.rank_tuple[1] / 14.0) * 0.08,
            4: 0.80 + (ev.rank_tuple[1] / 14.0) * 0.04,
            5: 0.85 + (ev.rank_tuple[1] / 14.0) * 0.05,
            6: 0.91 + (ev.rank_tuple[1] / 14.0) * 0.04,
            7: 0.96,
            8: 0.99,
            9: 1.00,
        }
        score = min(1.0, base_by_cat.get(ev.category, 0.2))
        # Bonus for flush/straight draws on flop or turn
        if len(board) in (3, 4) and ev.category < 4:
            suit_counts = Counter(c.suit for c in combined)
            if max(suit_counts.values()) == 4:
                score = min(0.75, score + 0.12)
        return (round(score, 3), ev.name)

    # Preflop Chen-style approximation
    c1, c2 = sorted(hole[:2], key=lambda c: c.rank, reverse=True)
    suited = c1.suit == c2.suit
    gap = c1.rank - c2.rank
    if c1.rank == c2.rank:
        label = f"Pocket {RANK_PLURALS[c1.rank]}"
        score = 0.54 + (c1.rank / 14.0) * 0.42
        return (round(min(0.97, score), 3), label)

    high_score = (c1.rank + c2.rank) / 28.0
    suited_bonus = 0.07 if suited else 0.0
    connected_bonus = 0.06 if gap <= 1 else (0.03 if gap == 2 else 0.0)
    broadway_bonus = 0.10 if (c1.rank >= 11 and c2.rank >= 10) else 0.0
    score = min(0.86, max(0.14, high_score * 0.62 + suited_bonus + connected_bonus + broadway_bonus))
    suffix = " Suited" if suited else ""
    label = f"{RANK_NAMES[c1.rank]}-{RANK_NAMES[c2.rank]}{suffix}"
    return (round(score, 3), label)


class LegalActions(TypedDict):
    can_fold: bool
    can_check: bool
    call_amount: int
    can_raise: bool
    min_raise_to: int
    max_raise_to: int
    current_bet: int
    pot_size: int


class SidePotView(TypedDict):
    amount: int
    eligible_player_ids: list[str]
    eligible_names: list[str]


class WinnerView(TypedDict):
    player_id: str
    name: str
    amount: int
    hand_name: str
    best_five: list[str]
    pot_index: int


class ActionResult(TypedDict):
    ok: bool
    error: str | None
    hand_finished: bool
    street_changed: bool
    summary: str


@dataclass(slots=True)
class PlayerSeat:
    """Mutable seat state for a human or bot player at a poker table."""

    player_id: str
    name: str
    avatar: str
    is_bot: bool
    seat_index: int
    chips: int
    persona: str = ""
    hole_cards: list[Card] = field(default_factory=list)
    street_bet: int = 0
    hand_contribution: int = 0
    folded: bool = False
    all_in: bool = False
    acted_this_street: bool = False
    last_action: str = ""
    connected: bool = True
    sitting_out: bool = False

    def is_in_hand(self) -> bool:
        return len(self.hole_cards) == 2

    def can_act(self) -> bool:
        return self.is_in_hand() and not self.folded and not self.all_in and self.chips > 0


class PokerTable:
    """Authoritative No-Limit Texas Hold'em state machine."""

    def __init__(
        self,
        table_id: str,
        *,
        max_seats: int = 8,
        small_blind: int = 10,
        big_blind: int = 20,
        starting_chips: int = 1000,
    ) -> None:
        self.table_id = table_id
        self.max_seats = max_seats
        self.small_blind = small_blind
        self.big_blind = big_blind
        self.starting_chips = starting_chips

        self.seats: list[PlayerSeat | None] = [None] * max_seats
        self.phase: GamePhase = "waiting"
        self.hand_number: int = 0
        self.turn_seq: int = 0
        self.dealer_seat: int | None = None
        self.sb_seat: int | None = None
        self.bb_seat: int | None = None
        self.current_turn_seat: int | None = None

        self.deck: Deck | None = None
        self.community_cards: list[Card] = []
        self.current_bet: int = 0
        self.last_raise_delta: int = big_blind
        self.last_full_raise_bet: int = 0
        self.showdown_reveal: bool = False
        self.winners: list[WinnerView] = []
        self.action_log: list[str] = []

    def all_seats(self) -> list[PlayerSeat]:
        return [s for s in self.seats if s is not None]

    def get_seat_by_player(self, player_id: str) -> PlayerSeat | None:
        for seat in self.seats:
            if seat is not None and seat.player_id == player_id:
                return seat
        return None

    def total_pot(self) -> int:
        return sum(s.hand_contribution for s in self.all_seats())

    def add_player(
        self,
        *,
        player_id: str,
        name: str,
        avatar: str,
        is_bot: bool,
        persona: str = "",
        chips: int | None = None,
    ) -> PlayerSeat:
        existing = self.get_seat_by_player(player_id)
        if existing is not None:
            existing.name = name
            existing.avatar = avatar
            existing.connected = True
            return existing

        free_idx: int | None = None
        for idx, slot in enumerate(self.seats):
            if slot is None:
                free_idx = idx
                break
        if free_idx is None:
            raise ValueError("Table is full")

        seat = PlayerSeat(
            player_id=player_id,
            name=name,
            avatar=avatar,
            is_bot=is_bot,
            seat_index=free_idx,
            chips=self.starting_chips if chips is None else chips,
            persona=persona,
            sitting_out=(self.phase not in ("waiting", "showdown")),
        )
        self.seats[free_idx] = seat
        return seat

    def remove_player(self, player_id: str) -> bool:
        seat = self.get_seat_by_player(player_id)
        if seat is None:
            return False

        # If player is currently in an active hand, fold them first so pot/turn stays consistent
        if self.phase not in ("waiting", "showdown") and seat.is_in_hand() and not seat.folded:
            if self.current_turn_seat == seat.seat_index:
                self.apply_action(player_id, "fold")
            else:
                seat.folded = True
                seat.last_action = "Left"
                self._log(f"{seat.name} left and folded")
                self._check_post_leave_progression()

        self.seats[seat.seat_index] = None
        if self.dealer_seat == seat.seat_index:
            self.dealer_seat = None
        return True

    def rebuy(self, player_id: str, amount: int | None = None) -> tuple[bool, str]:
        seat = self.get_seat_by_player(player_id)
        if seat is None:
            return (False, "Player not at table")
        if self.phase not in ("waiting", "showdown") and seat.is_in_hand() and not seat.folded:
            return (False, "Cannot rebuy while active in a hand")
        if seat.chips > 0:
            return (False, "Rebuy is available when your stack reaches 0")
        seat.chips = amount if amount and amount > 0 else self.starting_chips
        seat.sitting_out = False
        self._log(f"{seat.name} rebought for ${seat.chips}")
        return (True, f"Rebought for ${seat.chips}")

    def eligible_for_new_hand(self) -> list[PlayerSeat]:
        return [s for s in self.all_seats() if s.chips > 0 and s.connected]

    def can_start_hand(self) -> bool:
        return self.phase in ("waiting", "showdown") and len(self.eligible_for_new_hand()) >= 2

    def _next_seat_matching(
        self,
        from_seat: int,
        predicate: Any,
    ) -> int | None:
        for offset in range(1, self.max_seats + 1):
            idx = (from_seat + offset) % self.max_seats
            seat = self.seats[idx]
            if seat is not None and predicate(seat):
                return idx
        return None

    def _log(self, text: str) -> None:
        self.action_log.append(text)
        if len(self.action_log) > 60:
            del self.action_log[: len(self.action_log) - 60]

    def start_hand(self) -> bool:
        eligible = self.eligible_for_new_hand()
        if len(eligible) < 2:
            self.phase = "waiting"
            self.current_turn_seat = None
            return False

        self.hand_number += 1
        self.turn_seq += 1
        self.deck = Deck()
        self.community_cards = []
        self.winners = []
        self.showdown_reveal = False
        self.current_bet = 0
        self.last_raise_delta = self.big_blind
        self.last_full_raise_bet = 0
        self.action_log = []

        for seat in self.all_seats():
            seat.hole_cards = []
            seat.street_bet = 0
            seat.hand_contribution = 0
            seat.folded = False
            seat.all_in = False
            seat.acted_this_street = False
            seat.last_action = ""
            seat.sitting_out = seat.chips <= 0 or not seat.connected

        active = [s for s in self.all_seats() if not s.sitting_out]
        if self.dealer_seat is None:
            self.dealer_seat = active[0].seat_index
        else:
            next_dealer = self._next_seat_matching(self.dealer_seat, lambda s: not s.sitting_out)
            self.dealer_seat = next_dealer if next_dealer is not None else active[0].seat_index

        assert self.dealer_seat is not None
        if len(active) == 2:
            # Heads-up: dealer is Small Blind, non-dealer is Big Blind
            self.sb_seat = self.dealer_seat
            self.bb_seat = self._next_seat_matching(self.dealer_seat, lambda s: not s.sitting_out)
        else:
            self.sb_seat = self._next_seat_matching(self.dealer_seat, lambda s: not s.sitting_out)
            assert self.sb_seat is not None
            self.bb_seat = self._next_seat_matching(self.sb_seat, lambda s: not s.sitting_out)

        assert self.sb_seat is not None and self.bb_seat is not None

        # Deal 2 hole cards clockwise from SB
        deal_order: list[PlayerSeat] = []
        cursor = self.sb_seat
        for _ in range(len(active)):
            seat = self.seats[cursor]
            assert seat is not None
            deal_order.append(seat)
            nxt = self._next_seat_matching(cursor, lambda s: not s.sitting_out)
            if nxt is None:
                break
            cursor = nxt
        for seat in deal_order:
            seat.hole_cards = self.deck.deal(2)

        # Post blinds
        sb_player = self.seats[self.sb_seat]
        bb_player = self.seats[self.bb_seat]
        assert sb_player is not None and bb_player is not None

        sb_amt = self._post_chips(sb_player, self.small_blind)
        sb_player.last_action = f"SB ${sb_amt}"
        bb_amt = self._post_chips(bb_player, self.big_blind)
        bb_player.last_action = f"BB ${bb_amt}"

        self.current_bet = max(sb_player.street_bet, bb_player.street_bet)
        self.last_full_raise_bet = self.current_bet
        self.last_raise_delta = self.big_blind
        self.phase = "preflop"
        self._log(
            f"Hand #{self.hand_number} dealt ({len(active)} players, blinds ${self.small_blind}/${self.big_blind})"
        )

        # First to act preflop:
        # Heads-up: SB (dealer) acts first preflop
        # 3+ players: UTG (seat after BB) acts first preflop
        if len(active) == 2:
            first = self.sb_seat if sb_player.can_act() else self._next_acting_seat(self.sb_seat)
        else:
            first = self._next_acting_seat(self.bb_seat)

        self.current_turn_seat = first
        if self.current_turn_seat is None or self._count_can_act() < 2 and self._is_betting_closed():
            self._finish_all_in_runout()
        return True

    def _post_chips(self, seat: PlayerSeat, amount: int) -> int:
        paid = min(seat.chips, max(0, amount))
        seat.chips -= paid
        seat.street_bet += paid
        seat.hand_contribution += paid
        if seat.chips == 0:
            seat.all_in = True
        return paid

    def _non_folded_in_hand(self) -> list[PlayerSeat]:
        return [s for s in self.all_seats() if s.is_in_hand() and not s.folded]

    def _count_can_act(self) -> int:
        return sum(1 for s in self.all_seats() if s.can_act())

    def _next_acting_seat(self, from_seat: int) -> int | None:
        return self._next_seat_matching(from_seat, lambda s: s.can_act())

    def get_legal_actions(self, player_id: str) -> LegalActions | None:
        if self.phase in ("waiting", "showdown") or self.current_turn_seat is None:
            return None
        seat = self.seats[self.current_turn_seat]
        if seat is None or seat.player_id != player_id or not seat.can_act():
            return None

        to_call = max(0, self.current_bet - seat.street_bet)
        call_amount = min(seat.chips, to_call)
        can_check = call_amount == 0
        max_raise_to = seat.street_bet + seat.chips
        # Can raise only if player has chips beyond calling AND betting was not closed to them by an incomplete all-in
        can_raise = seat.chips > call_amount and not seat.acted_this_street
        raw_min_raise_to = max(self.big_blind, self.current_bet + self.last_raise_delta)
        min_raise_to = min(max_raise_to, raw_min_raise_to) if can_raise else max_raise_to

        return {
            "can_fold": not can_check,
            "can_check": can_check,
            "call_amount": call_amount,
            "can_raise": can_raise,
            "min_raise_to": min_raise_to,
            "max_raise_to": max_raise_to,
            "current_bet": self.current_bet,
            "pot_size": self.total_pot(),
        }

    def apply_action(
        self,
        player_id: str,
        action: ActionType,
        amount: int | None = None,
    ) -> ActionResult:
        if self.phase in ("waiting", "showdown"):
            return {"ok": False, "error": "Hand is not active", "hand_finished": False, "street_changed": False, "summary": ""}
        if self.current_turn_seat is None:
            return {"ok": False, "error": "No active turn", "hand_finished": False, "street_changed": False, "summary": ""}

        seat = self.seats[self.current_turn_seat]
        if seat is None or seat.player_id != player_id:
            return {"ok": False, "error": "Not your turn", "hand_finished": False, "street_changed": False, "summary": ""}

        legal = self.get_legal_actions(player_id)
        if legal is None:
            return {"ok": False, "error": "Player cannot act", "hand_finished": False, "street_changed": False, "summary": ""}

        summary = ""
        if action == "fold":
            seat.folded = True
            seat.acted_this_street = True
            seat.last_action = "Fold"
            summary = f"{seat.name} folded"
            self._log(summary)
        elif action == "check":
            if not legal["can_check"]:
                return {"ok": False, "error": f"Cannot check facing ${legal['call_amount']}", "hand_finished": False, "street_changed": False, "summary": ""}
            seat.acted_this_street = True
            seat.last_action = "Check"
            summary = f"{seat.name} checked"
            self._log(summary)
        elif action == "call":
            if legal["can_check"]:
                # Treat call with 0 to call gracefully as check
                seat.acted_this_street = True
                seat.last_action = "Check"
                summary = f"{seat.name} checked"
                self._log(summary)
            else:
                paid = self._post_chips(seat, legal["call_amount"])
                seat.acted_this_street = True
                seat.last_action = f"All-In ${paid}" if seat.all_in else f"Call ${paid}"
                summary = f"{seat.name} called ${paid}" + (" (all-in)" if seat.all_in else "")
                self._log(summary)
        elif action in ("raise", "all_in"):
            if not legal["can_raise"]:
                return {"ok": False, "error": "Cannot raise with current stack", "hand_finished": False, "street_changed": False, "summary": ""}

            target_bet = legal["max_raise_to"] if action == "all_in" else (amount if amount is not None else legal["min_raise_to"])
            if target_bet > legal["max_raise_to"]:
                target_bet = legal["max_raise_to"]
            # Allow short all-in even if below min_raise_to
            if target_bet < legal["min_raise_to"] and target_bet < legal["max_raise_to"]:
                return {
                    "ok": False,
                    "error": f"Minimum raise is to ${legal['min_raise_to']}",
                    "hand_finished": False,
                    "street_changed": False,
                    "summary": "",
                }

            need = target_bet - seat.street_bet
            if need <= legal["call_amount"]:
                return {"ok": False, "error": "Raise must exceed call amount", "hand_finished": False, "street_changed": False, "summary": ""}

            previous_bet = self.current_bet
            self._post_chips(seat, need)
            new_street_bet = seat.street_bet
            raise_delta = new_street_bet - self.last_full_raise_bet
            is_full_raise = raise_delta >= self.last_raise_delta

            if new_street_bet > self.current_bet:
                self.current_bet = new_street_bet
            if is_full_raise:
                self.last_raise_delta = raise_delta
                self.last_full_raise_bet = new_street_bet
                for other in self.all_seats():
                    if other.player_id != seat.player_id and other.can_act():
                        other.acted_this_street = False

            seat.acted_this_street = True
            if seat.all_in:
                seat.last_action = f"All-In ${new_street_bet}"
                summary = f"{seat.name} went all-in to ${new_street_bet}"
            elif previous_bet == 0:
                seat.last_action = f"Bet ${new_street_bet}"
                summary = f"{seat.name} bet ${new_street_bet}"
            else:
                seat.last_action = f"Raise ${new_street_bet}"
                summary = f"{seat.name} raised to ${new_street_bet}"
            self._log(summary)
        else:
            return {"ok": False, "error": f"Unsupported action: {action}", "hand_finished": False, "street_changed": False, "summary": ""}

        self.turn_seq += 1
        hand_finished, street_changed = self._advance_state_after_action(seat.seat_index)
        return {
            "ok": True,
            "error": None,
            "hand_finished": hand_finished,
            "street_changed": street_changed,
            "summary": summary,
        }

    def _is_betting_closed(self) -> bool:
        acting_players = [s for s in self.all_seats() if s.can_act()]
        if not acting_players:
            return True
        if len(acting_players) == 1:
            lone = acting_players[0]
            return lone.street_bet >= self.current_bet and (lone.acted_this_street or self.current_bet == 0)
        return all(s.acted_this_street and s.street_bet == self.current_bet for s in acting_players)

    def _check_post_leave_progression(self) -> None:
        if self.phase in ("waiting", "showdown"):
            return
        remaining = self._non_folded_in_hand()
        if len(remaining) <= 1:
            self._award_uncontested(remaining[0] if remaining else None)
            return
        if self._is_betting_closed():
            if self._count_can_act() < 2:
                self._finish_all_in_runout()
            else:
                self._advance_street()

    def _advance_state_after_action(self, last_seat: int) -> tuple[bool, bool]:
        remaining = self._non_folded_in_hand()
        if len(remaining) == 1:
            self._award_uncontested(remaining[0])
            return (True, True)

        if not self._is_betting_closed():
            self.current_turn_seat = self._next_acting_seat(last_seat)
            if self.current_turn_seat is not None:
                return (False, False)

        # Betting round closed
        if self._count_can_act() < 2:
            self._finish_all_in_runout()
            return (True, True)

        advanced_to_showdown = self._advance_street()
        return (advanced_to_showdown, True)

    def _reset_street_bets(self) -> None:
        self.current_bet = 0
        self.last_raise_delta = self.big_blind
        self.last_full_raise_bet = 0
        for seat in self.all_seats():
            seat.street_bet = 0
            seat.acted_this_street = False
            if seat.is_in_hand() and not seat.folded and not seat.all_in:
                seat.last_action = ""

    def _advance_street(self) -> bool:
        assert self.deck is not None
        self._reset_street_bets()

        if self.phase == "preflop":
            self.community_cards.extend(self.deck.deal(3))
            self.phase = "flop"
            self._log(f"Flop: {' '.join(c.to_code() for c in self.community_cards)}")
        elif self.phase == "flop":
            self.community_cards.extend(self.deck.deal(1))
            self.phase = "turn"
            self._log(f"Turn: {self.community_cards[-1].to_code()}")
        elif self.phase == "turn":
            self.community_cards.extend(self.deck.deal(1))
            self.phase = "river"
            self._log(f"River: {self.community_cards[-1].to_code()}")
        elif self.phase == "river":
            self._resolve_showdown()
            return True

        assert self.dealer_seat is not None
        # Postflop first to act: clockwise from dealer
        self.current_turn_seat = self._next_acting_seat(self.dealer_seat)
        if self.current_turn_seat is None:
            self._finish_all_in_runout()
            return True
        return False

    def _finish_all_in_runout(self) -> None:
        assert self.deck is not None
        self._reset_street_bets()
        needed = 5 - len(self.community_cards)
        if needed > 0:
            self.community_cards.extend(self.deck.deal(needed))
            self._log(f"Runout board: {' '.join(c.to_code() for c in self.community_cards)}")
        self._resolve_showdown()

    def _award_uncontested(self, winner: PlayerSeat | None) -> None:
        total = self.total_pot()
        self.phase = "showdown"
        self.showdown_reveal = False
        self.current_turn_seat = None
        if winner is not None and total > 0:
            winner.chips += total
            self.winners = [
                {
                    "player_id": winner.player_id,
                    "name": winner.name,
                    "amount": total,
                    "hand_name": "Uncontested Pot",
                    "best_five": [],
                    "pot_index": 0,
                }
            ]
            self._log(f"{winner.name} won ${total} (everyone else folded)")

    def compute_side_pots(self) -> list[SidePotView]:
        """Compute main and side pots from all hand contributions, merging equal eligible sets."""
        contributors = [s for s in self.all_seats() if s.hand_contribution > 0]
        if not contributors:
            return []

        active_levels = sorted(
            {s.hand_contribution for s in contributors if s.is_in_hand() and not s.folded}
        )
        if not active_levels:
            return []

        raw_pots: list[SidePotView] = []
        prev_level = 0
        for level in active_levels:
            pot_amount = 0
            for seat in contributors:
                if seat.hand_contribution > prev_level:
                    pot_amount += min(seat.hand_contribution, level) - prev_level

            eligible = [
                seat
                for seat in contributors
                if seat.is_in_hand() and not seat.folded and seat.hand_contribution >= level
            ]
            if pot_amount > 0 and eligible:
                eligible_ids = [s.player_id for s in eligible]
                eligible_names = [s.name for s in eligible]
                if raw_pots and raw_pots[-1]["eligible_player_ids"] == eligible_ids:
                    raw_pots[-1]["amount"] += pot_amount
                else:
                    raw_pots.append(
                        {
                            "amount": pot_amount,
                            "eligible_player_ids": eligible_ids,
                            "eligible_names": eligible_names,
                        }
                    )
            prev_level = level

        # Any excess contributed solely above the highest non-folded level (if any) stays covered
        # because all non-folded players' levels are in active_levels; edge case where a folded
        # player somehow put in more than any non-folded player: add to last pot.
        max_active = active_levels[-1]
        leftover = sum(
            max(0, s.hand_contribution - max_active)
            for s in contributors
            if s.folded or not s.is_in_hand()
        )
        if leftover > 0 and raw_pots:
            raw_pots[-1]["amount"] += leftover

        return raw_pots

    def _resolve_showdown(self) -> None:
        self.phase = "showdown"
        self.showdown_reveal = True
        self.current_turn_seat = None

        contenders = self._non_folded_in_hand()
        if not contenders:
            return
        if len(contenders) == 1:
            self._award_uncontested(contenders[0])
            return

        evals: dict[str, HandEvaluation] = {
            s.player_id: evaluate_best_hand([*s.hole_cards, *self.community_cards])
            for s in contenders
        }

        pots = self.compute_side_pots()
        winners_out: list[WinnerView] = []
        dealer_pos = self.dealer_seat if self.dealer_seat is not None else 0

        for pot_idx, pot in enumerate(pots):
            eligible_seats = [
                self.get_seat_by_player(pid)
                for pid in pot["eligible_player_ids"]
            ]
            valid_seats = [s for s in eligible_seats if s is not None]
            if not valid_seats:
                continue

            best_tuple = max(evals[s.player_id].rank_tuple for s in valid_seats)
            pot_winners = [s for s in valid_seats if evals[s.player_id].rank_tuple == best_tuple]
            # Order clockwise from dealer+1 for odd-chip distribution
            pot_winners.sort(key=lambda s: (s.seat_index - dealer_pos - 1) % self.max_seats)

            share, remainder = divmod(pot["amount"], len(pot_winners))
            for idx, winner in enumerate(pot_winners):
                payout = share + (1 if idx < remainder else 0)
                winner.chips += payout
                ev = evals[winner.player_id]
                winners_out.append(
                    {
                        "player_id": winner.player_id,
                        "name": winner.name,
                        "amount": payout,
                        "hand_name": ev.name,
                        "best_five": [c.to_code() for c in ev.best_five],
                        "pot_index": pot_idx,
                    }
                )
                self._log(
                    f"{winner.name} won ${payout}"
                    + (f" (Side Pot {pot_idx})" if pot_idx > 0 else "")
                    + f" with {ev.name}"
                )

        self.winners = winners_out

    def serialize_for_player(
        self,
        viewer_id: str | None,
        *,
        thinking_bot_id: str | None = None,
        turn_seconds_left: int | None = None,
    ) -> dict[str, Any]:
        viewer = self.get_seat_by_player(viewer_id) if viewer_id else None
        viewer_strength = 0.0
        viewer_hand_label = ""
        if viewer is not None and viewer.is_in_hand() and not viewer.folded:
            viewer_strength, viewer_hand_label = estimate_hand_strength(
                viewer.hole_cards, self.community_cards
            )

        seats_payload: list[dict[str, Any]] = []
        for idx in range(self.max_seats):
            seat = self.seats[idx]
            if seat is None:
                continue
            reveal_cards = (
                seat.player_id == viewer_id
                or (self.phase == "showdown" and self.showdown_reveal and seat.is_in_hand() and not seat.folded)
            )
            cards_out: list[str]
            if reveal_cards and seat.is_in_hand():
                cards_out = [c.to_code() for c in seat.hole_cards]
            elif seat.is_in_hand() and not seat.folded:
                cards_out = ["??", "??"]
            else:
                cards_out = []

            showdown_hand_name = ""
            if (
                self.phase == "showdown"
                and self.showdown_reveal
                and seat.is_in_hand()
                and not seat.folded
                and len(self.community_cards) == 5
            ):
                showdown_hand_name = evaluate_best_hand(
                    [*seat.hole_cards, *self.community_cards]
                ).name

            seats_payload.append(
                {
                    "player_id": seat.player_id,
                    "name": seat.name,
                    "avatar": seat.avatar,
                    "is_bot": seat.is_bot,
                    "persona": seat.persona,
                    "seat_index": seat.seat_index,
                    "chips": seat.chips,
                    "hole_cards": cards_out,
                    "street_bet": seat.street_bet,
                    "hand_contribution": seat.hand_contribution,
                    "folded": seat.folded,
                    "all_in": seat.all_in,
                    "last_action": seat.last_action,
                    "connected": seat.connected,
                    "sitting_out": seat.sitting_out,
                    "is_dealer": seat.seat_index == self.dealer_seat,
                    "is_sb": seat.seat_index == self.sb_seat,
                    "is_bb": seat.seat_index == self.bb_seat,
                    "is_turn": seat.seat_index == self.current_turn_seat,
                    "is_thinking": seat.player_id == thinking_bot_id,
                    "showdown_hand_name": showdown_hand_name,
                }
            )

        current_turn_player_id: str | None = None
        if self.current_turn_seat is not None and self.seats[self.current_turn_seat] is not None:
            current_turn_player_id = self.seats[self.current_turn_seat].player_id  # type: ignore[union-attr]

        return {
            "table_id": self.table_id,
            "max_seats": self.max_seats,
            "phase": self.phase,
            "hand_number": self.hand_number,
            "turn_seq": self.turn_seq,
            "small_blind": self.small_blind,
            "big_blind": self.big_blind,
            "starting_chips": self.starting_chips,
            "pot": self.total_pot(),
            "side_pots": self.compute_side_pots(),
            "current_bet": self.current_bet,
            "community_cards": [c.to_code() for c in self.community_cards],
            "current_turn_seat": self.current_turn_seat,
            "current_turn_player_id": current_turn_player_id,
            "turn_seconds_left": turn_seconds_left,
            "seats": seats_payload,
            "legal_actions": self.get_legal_actions(viewer_id) if viewer_id else None,
            "viewer_hand_label": viewer_hand_label,
            "viewer_hand_strength": viewer_strength,
            "winners": self.winners,
            "showdown_reveal": self.showdown_reveal,
            "can_start_hand": self.can_start_hand(),
            "action_log": list(self.action_log[-18:]),
        }
