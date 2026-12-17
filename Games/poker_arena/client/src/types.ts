export type GamePhase =
  | "waiting"
  | "preflop"
  | "flop"
  | "turn"
  | "river"
  | "showdown";

export type ActionType = "fold" | "check" | "call" | "raise" | "all_in";
export type Difficulty = "easy" | "medium" | "hard";
export type LLMStatus =
  | "unloaded"
  | "downloading"
  | "loading"
  | "ready"
  | "fallback"
  | "offline";

export interface BotSettings {
  bots_enabled: boolean;
  bot_count: number;
  bot_difficulty: Difficulty;
}

export interface LegalActions {
  can_fold: boolean;
  can_check: boolean;
  call_amount: number;
  can_raise: boolean;
  min_raise_to: number;
  max_raise_to: number;
  current_bet: number;
  pot_size: number;
}

export interface SidePotView {
  amount: number;
  eligible_player_ids: string[];
  eligible_names: string[];
}

export interface WinnerView {
  player_id: string;
  name: string;
  amount: number;
  hand_name: string;
  best_five: string[];
  pot_index: number;
}

export interface SeatView {
  player_id: string;
  name: string;
  avatar: string;
  is_bot: boolean;
  persona: string;
  seat_index: number;
  chips: number;
  hole_cards: string[];
  street_bet: number;
  hand_contribution: number;
  folded: boolean;
  all_in: boolean;
  last_action: string;
  connected: boolean;
  sitting_out: boolean;
  is_dealer: boolean;
  is_sb: boolean;
  is_bb: boolean;
  is_turn: boolean;
  is_thinking: boolean;
  showdown_hand_name: string;
}

export interface TableState {
  table_id: string;
  max_seats: number;
  phase: GamePhase;
  hand_number: number;
  turn_seq: number;
  small_blind: number;
  big_blind: number;
  starting_chips: number;
  pot: number;
  side_pots: SidePotView[];
  current_bet: number;
  community_cards: string[];
  current_turn_seat: number | null;
  current_turn_player_id: string | null;
  turn_seconds_left: number | null;
  seats: SeatView[];
  legal_actions: LegalActions | null;
  viewer_hand_label: string;
  viewer_hand_strength: number;
  winners: WinnerView[];
  showdown_reveal: boolean;
  can_start_hand: boolean;
  action_log: string[];
  settings?: BotSettings;
}

export interface ChatMessage {
  id: string;
  sender: string;
  sender_id: string;
  is_bot: boolean;
  avatar: string;
  text: string;
  timestamp: number;
  kind: "chat" | "system";
}

export interface HealthResponse {
  ok: boolean;
  llm_status: LLMStatus;
  llm_model: string;
  llm_avg_latency_ms: number;
  llm_inference_count: number;
  llm_error: string;
  lan_url: string;
  port: number;
  rooms_count: number;
}

export interface RoomSummary {
  room_id: string;
  players: number;
  humans: number;
  bots: number;
  max_players: number;
  phase: GamePhase;
  hand_number: number;
}
