export type Lang = "en" | "fr" | "de";
export type Difficulty = "easy" | "medium" | "hard";
export type ArenaId = "citadel" | "crossfire" | "foundry";
export type TileType = 0 | 1 | 2; // 0 = floor, 1 = steel, 2 = crate
export type PowerUpType = "bomb" | "flame" | "speed" | "shield" | "kick";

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

export interface BomberStats {
  wins: number;
  matches: number;
  bestScore: number;
  eliminations: number;
  cratesBroken: number;
}

export interface BomberPlayer {
  id: string;
  name: string;
  isBot: boolean;
  color: string;
  x: number;
  y: number;
  alive: boolean;
  maxBombs: number;
  activeBombs: number;
  flameRange: number;
  speed: number;
  hasShield: boolean;
  hasKick: boolean;
  invulnTimer: number;
  kills: number;
  score: number;
  facingX: number;
  facingY: number;
  aiGoalX: number;
  aiGoalY: number;
  aiThinkTimer: number;
}

export interface BombEntity {
  id: number;
  ownerId: string;
  gx: number;
  gy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  range: number;
  fuse: number;
  maxFuse: number;
  sliding: boolean;
}

export interface FlameCell {
  gx: number;
  gy: number;
  timer: number;
  maxTimer: number;
  ownerId: string;
}

export interface PowerUpEntity {
  id: number;
  gx: number;
  gy: number;
  kind: PowerUpType;
  bobPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export type MatchPhase = "menu" | "countdown" | "playing" | "roundEnd";
