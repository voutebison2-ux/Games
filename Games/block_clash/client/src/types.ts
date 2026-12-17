export type Lang = "en" | "fr" | "de";
export type Difficulty = "easy" | "medium" | "hard";
export type PieceKind = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export type CellValue = PieceKind | "G" | null;
export type TargetMode = "random" | "lowest" | "ko" | "attackers";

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

export interface BlockStats {
  wins: number;
  matches: number;
  bestScore: number;
  totalLines: number;
  tSpins: number;
}

export interface ActivePiece {
  kind: PieceKind;
  x: number;
  y: number;
  rot: 0 | 1 | 2 | 3;
}

export interface GarbagePacket {
  amount: number;
  senderId: string;
  timer: number;
}

export type MatchPhase = "menu" | "playing" | "roundEnd";
