export type ActiveColor = "red" | "yellow" | "green" | "blue";
export type CardColor = ActiveColor | "wild";
export type CardValue =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "skip"
  | "reverse"
  | "draw2"
  | "wild"
  | "wild4";

export type GamePhase = "waiting" | "playing" | "round_over";
export type ActionType = "play" | "draw" | "pass" | "call_uno" | "catch_uno";
export type Difficulty = "easy" | "medium" | "hard";
export type Language = "en" | "fr" | "de";
export type ThemeMode = "light" | "dark";
export type LLMStatus =
  | "unloaded"
  | "downloading"
  | "loading"
  | "ready"
  | "coop_ai"
  | "fallback"
  | "offline";

export interface CoopTheme {
  mode: ThemeMode;
  bg: string;
  surface: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
}

export interface CoopLobbyInfo {
  id: string;
  game: string;
  name: string;
  host: string;
  members: string[];
  players: number;
  max: number;
}

export interface UnoPlayerStats {
  rounds_played: number;
  rounds_won: number;
  best_score: number;
  total_score: number;
  uno_calls: number;
}

export interface CoopDataResponse {
  ok: boolean;
  data?: unknown;
  tampered?: boolean;
}

export interface CoopLobbyResponse {
  ok: boolean;
  lobby?: CoopLobbyInfo;
  lobbies?: CoopLobbyInfo[];
  error?: string;
}

export interface CoopAiRestrictions {
  language?: Language;
  max_tokens?: number;
  max_chars?: number;
  temperature?: number;
  json_only?: boolean;
  forbidden_words?: string[];
}

export interface CoopAiChatRequest {
  model?: "0.5B" | "0.6B";
  prompt: string;
  system_prompt?: string;
  prompt_prefix?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  restrictions?: CoopAiRestrictions;
}

export interface CoopAiChatResponse {
  ok: boolean;
  reply?: string;
  model?: string;
  backend?: string;
  truncated?: boolean;
  error?: string;
}

export interface BotSettings {
  bots_enabled: boolean;
  bot_count: number;
  bot_difficulty: Difficulty;
}

export interface UnoCardView {
  id: string;
  color: CardColor;
  value: CardValue;
}

export interface LegalActions {
  playable_card_ids: string[];
  can_draw: boolean;
  can_pass: boolean;
  can_call_uno: boolean;
  catchable_player_ids: string[];
  drawn_card_id: string | null;
}

export interface RoundWinnerView {
  player_id: string;
  name: string;
  points_gained: number;
  total_score: number;
  match_won: boolean;
}

export interface SeatView {
  player_id: string;
  name: string;
  avatar: string;
  is_bot: boolean;
  persona: string;
  seat_index: number;
  score: number;
  card_count: number;
  hand: UnoCardView[];
  uno_called: boolean;
  uno_vulnerable: boolean;
  last_action: string;
  connected: boolean;
  is_turn: boolean;
  is_thinking: boolean;
}

export interface TableState {
  table_id: string;
  max_seats: number;
  target_score: number;
  phase: GamePhase;
  round_number: number;
  turn_seq: number;
  direction: 1 | -1;
  active_color: ActiveColor;
  top_discard: UnoCardView | null;
  draw_pile_count: number;
  current_turn_seat: number | null;
  current_turn_player_id: string | null;
  turn_seconds_left: number | null;
  seats: SeatView[];
  legal_actions: LegalActions | null;
  round_winner: RoundWinnerView | null;
  can_start_round: boolean;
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
  game?: string;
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
  round_number: number;
}
