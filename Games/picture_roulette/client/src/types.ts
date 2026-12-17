export type GamePhase = "lobby" | "spinning" | "shooting" | "result";
export type ReadyThreshold = 25 | 50 | 75;
export type Difficulty = "easy" | "medium" | "hard";
export type Language = "en" | "fr" | "de";
export type ThemeMode = "light" | "dark";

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

export interface BotSettings {
  bots_enabled: boolean;
  bot_count: number;
  bot_difficulty: Difficulty;
}

export interface RouletteStats {
  rounds_played: number;
  times_survived: number;
  times_chosen: number;
  best_streak: number;
}

export interface ChamberView {
  index: number;
  player_id: string | null;
  name: string;
  avatar: string;
  occupied: boolean;
}

export interface RoulettePlayerView {
  player_id: string;
  name: string;
  avatar: string;
  is_bot: boolean;
  is_host: boolean;
  ready: boolean;
  survived_count: number;
  chosen_count: number;
  connected: boolean;
}

export interface RouletteState {
  match_id: string;
  phase: GamePhase;
  round_number: number;
  turn_seq: number;
  host_id: string | null;
  is_host: boolean;
  lobby_limit: number;
  ready_threshold: ReadyThreshold;
  show_avatars: boolean;
  flash_duration_sec: number;
  ready_count: number;
  ready_percent: number;
  required_ready_count: number;
  target_chamber_index: number;
  chosen_player_id: string | null;
  spin_seed: number;
  has_host_image: boolean;
  host_image_name: string;
  host_image_version: number;
  host_image_data_url?: string | null;
  chambers: ChamberView[];
  players: RoulettePlayerView[];
  event_log: string[];
}

export interface HealthResponse {
  ok: boolean;
  game: string;
  lan_url: string;
  port: number;
  rooms_count: number;
  native_lock_available?: boolean;
}
