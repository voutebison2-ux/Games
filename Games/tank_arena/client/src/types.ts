export type Lang = "en" | "fr" | "de";
export type Difficulty = "easy" | "medium" | "hard";
export type ArenaId = "courtyard" | "labyrinth" | "fortress";
export type MatchMode = "elimination" | "deathmatch";
export type PickupKind = "shield" | "repair" | "rapid" | "triple" | "ricochet";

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

export interface TankStats {
  wins: number;
  matches: number;
  bestScore: number;
  kills: number;
  ricochetKills: number;
}

export interface WallBlock {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  destructible: boolean;
  hp: number;
}

export interface TankEntity {
  id: string;
  name: string;
  isBot: boolean;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hullAngle: number;
  turretAngle: number;
  hp: number;
  maxHp: number;
  armor: number;
  alive: boolean;
  reloadTimer: number;
  dashCooldown: number;
  dashActiveTimer: number;
  rapidTimer: number;
  tripleTimer: number;
  ricochetBonusTimer: number;
  kills: number;
  ricochetKills: number;
  score: number;
  respawnTimer: number;
  aiTurnTimer: number;
  aiStrafeDir: number;
}

export interface ShellEntity {
  id: number;
  ownerId: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bouncesLeft: number;
  bouncedCount: number;
  life: number;
}

export interface PickupEntity {
  id: number;
  x: number;
  y: number;
  kind: PickupKind;
  pulse: number;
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

export interface TreadMark {
  x: number;
  y: number;
  angle: number;
  alpha: number;
}

export type MatchPhase = "menu" | "playing" | "roundEnd";
