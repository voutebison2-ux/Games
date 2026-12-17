export type GamePhase = "waiting" | "placement" | "battle" | "finished";
export type Orientation = "H" | "V";
export type ShipId = "carrier" | "battleship" | "cruiser" | "submarine" | "destroyer";
export type CellShotState = "unknown" | "miss" | "hit" | "sunk";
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

export interface CoopPlayerStats {
  matches_played: number;
  matches_won: number;
  ships_sunk: number;
  total_shots: number;
  total_hits: number;
  best_score: number;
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
  bot_difficulty: Difficulty;
}

export interface ShipSpecItem {
  ship_id: ShipId;
  length: number;
}

export interface ShipView {
  ship_id: ShipId;
  length: number;
  row: number | null;
  col: number | null;
  orientation: Orientation | null;
  cells: [number, number][];
  hits: [number, number][];
  sunk: boolean;
}

export interface PlayerBoardView {
  player_id: string;
  name: string;
  avatar: string;
  is_bot: boolean;
  persona: string;
  ready: boolean;
  all_placed: boolean;
  shots_taken: number;
  hits_landed: number;
  accuracy: number;
  ships_remaining: number;
  is_turn: boolean;
  is_thinking: boolean;
  connected: boolean;
  ships: ShipView[];
  incoming_grid: CellShotState[][];
  score: number;
}

export interface LastShotView {
  shooter_id: string;
  shooter_name: string;
  row: number;
  col: number;
  coord: string;
  result: "hit" | "miss";
  sunk_ship: ShipId | null;
}

export interface MatchState {
  match_id: string;
  phase: GamePhase;
  match_number: number;
  turn_seq: number;
  current_turn_player_id: string | null;
  turn_seconds_left: number | null;
  winner_id: string | null;
  last_shot: LastShotView | null;
  players: PlayerBoardView[];
  battle_log: string[];
  fleet_spec: ShipSpecItem[];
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
