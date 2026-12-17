export type Difficulty = "easy" | "medium" | "hard";
export type Language = "en" | "fr" | "de";
export type ThemeMode = "light" | "dark";
export type TrackId = "harbor" | "neon" | "alpine";
export type RacePhase = "menu" | "countdown" | "racing" | "finished";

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

export interface DriftStats {
  races_played: number;
  races_won: number;
  best_score: number;
  best_drift_combo: number;
  total_drift_points: number;
}

export interface RaceHud {
  phase: RacePhase;
  countdown: number;
  position: number;
  totalCars: number;
  lap: number;
  totalLaps: number;
  speedKmh: number;
  nitro: number;
  driftScore: number;
  activeDrift: number;
  driftMultiplier: number;
  drifting: boolean;
  engineerMsg: string;
  podium: Array<{ name: string; isPlayer: boolean; finishTime: number; driftScore: number; color: string }>;
}
