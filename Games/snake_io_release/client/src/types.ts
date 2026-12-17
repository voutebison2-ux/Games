export type Difficulty = "easy" | "medium" | "hard";
export type Language = "en" | "fr" | "de";
export type ThemeMode = "light" | "dark";
export type ZonePhase = "stable" | "shrinking" | "expanding";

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

export interface SnakeStats {
  games_played: number;
  best_length: number;
  total_kills: number;
  best_kills: number;
}

export interface ZoneState {
  cx: number;
  cy: number;
  radius: number;
  targetCx: number;
  targetCy: number;
  targetRadius: number;
  phase: ZonePhase;
  timer: number;
  cycle: number;
}

export interface HudSnapshot {
  alive: boolean;
  length: number;
  kills: number;
  rank: number;
  totalSnakes: number;
  outsideZone: boolean;
  zone: ZoneState;
  leaderboard: Array<{ name: string; length: number; isPlayer: boolean; color: string }>;
  cause?: "wall" | "snake" | "zone";
  killerName?: string;
}
