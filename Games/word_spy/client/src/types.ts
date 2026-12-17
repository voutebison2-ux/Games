export type Lang = "en" | "fr" | "de";
export type Difficulty = "easy" | "medium" | "hard";
export type TeamColor = "blue" | "red";
export type CardRole = "blue" | "red" | "neutral" | "assassin";
export type PlayerRole = "operative" | "spymaster";

export interface ThemePalette {
  mode: "light" | "dark";
  bg: string;
  surface: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
}

export interface CoopPlayer {
  name: string;
  description: string;
  image: string;
}

export interface CoopSettings {
  bots_enabled: boolean;
  bot_count: number;
  bot_difficulty: Difficulty;
}

export interface CoopLobbyInfo {
  id: string;
  game?: string;
  name: string;
  host?: string;
  members?: string[];
  players?: number;
  max?: number;
}

export interface CoopChatMessage {
  id: number;
  sender: string;
  is_ai: boolean;
  text: string;
  timestamp?: number;
}

export interface WordSpyStats {
  wins: number;
  matches: number;
  bestScore: number;
  correctGuesses: number;
  assassinHits: number;
}

export interface BoardCard {
  index: number;
  word: string;
  tags: string[];
  role: CardRole;
  revealed: boolean;
}

export interface ClueState {
  word: string;
  count: number;
  guessesLeft: number;
  team: TeamColor;
}

export interface TeamRosterEntry {
  name: string;
  team: TeamColor;
  isBot: boolean;
}

export type MatchPhase = "menu" | "playing" | "roundEnd";
