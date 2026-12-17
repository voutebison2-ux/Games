export type Lang = "en" | "fr" | "de";

export type BotDifficulty = "easy" | "medium" | "hard";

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
  bot_difficulty: BotDifficulty;
}

export interface CoopLobbyInfo {
  id: string;
  game?: string;
  name: string;
  host?: string;
  members?: number;
  players?: string[];
  max?: number;
}

export type GameMode = "race" | "drift";

export type TrackId =
  | "downtown"
  | "chinatown"
  | "harbor"
  | "airport"
  | "canyon"
  | "strip"
  | "expressway";

export type WeatherKind = "clear" | "rain" | "storm" | "fog";

export type TimeOfDay = "day" | "sunset" | "night";

export type GroundMaterial = "concrete" | "grass" | "water" | "urban_dark" | "sand" | "tarmac";

export type RoadStyle = "city" | "runway" | "highway" | "touge" | "dock";

export type BuildingStyle =
  | "skyscraper"
  | "pagoda_block"
  | "container"
  | "warehouse"
  | "terminal"
  | "atc_tower"
  | "cliff"
  | "casino"
  | "neon_tower";

export interface BuildingDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  height: number;
  tierHeight?: number;
  tier2Height?: number;
  hasHelipad?: boolean;
  hasStorefront?: boolean;
  style: BuildingStyle;
  baseColor: string;
  roofColor: string;
  accentColor: string;
  seed: number;
}

export interface StreetProp {
  x: number;
  y: number;
  height: number;
  kind: "lamp" | "tree" | "palm" | "pylon";
  color: string;
}

export interface BoostPad {
  id: string;
  trackIdx: number;
  x: number;
  y: number;
  angle: number;
  radius: number;
}

export interface MapVoteOption {
  index: number;
  trackId: TrackId;
  weather: WeatherKind;
  timeOfDay: TimeOfDay;
}

export type CarSpecId = "s15" | "ae86" | "rx7";

export interface CarSpec {
  id: CarSpecId;
  name: string;
  color: string;
  accent: string;
  accel: number;
  maxSpeed: number;
  driftGrip: number;
  yawPower: number;
  counterAssist: number;
  statSpeed: number;
  statDrift: number;
  statControl: number;
}

export interface TrackPoint {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  curvature: number;
  distFromStart: number;
}

export type ClippingKind = "apex" | "wall";

export interface ClippingZone {
  id: string;
  kind: ClippingKind;
  startIdx: number;
  endIdx: number;
  midIdx: number;
  side: -1 | 1;
  radius: number;
}

export interface TrackPalette {
  asphalt: string;
  asphaltAlt: string;
  curbA: string;
  curbB: string;
  runoff: string;
  line: string;
  apexGlow: string;
  wallGlow: string;
}

export interface RaceTrack {
  id: TrackId;
  laps: number;
  roadWidth: number;
  roadStyle: RoadStyle;
  points: TrackPoint[];
  totalLength: number;
  clippingZones: ClippingZone[];
  palette: TrackPalette;
  groundMaterial: GroundMaterial;
  buildings: BuildingDef[];
  streetProps: StreetProp[];
  boostPads: BoostPad[];
  heightAmplitude: number;
  heightSeed: number;
}

export type MiniTurboTier = 0 | 1 | 2 | 3;

export interface CarState {
  id: string;
  name: string;
  isPlayer: boolean;
  specId: CarSpecId;
  color: string;
  accent: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  yawRate: number;
  steerAngle: number;
  rpm: number;
  gear: number;
  boostPressure: number;
  bodyRoll: number;
  bodyPitch: number;
  squash: number;
  slipAngle: number;
  driftIntensity: number;
  drifting: boolean;
  driftDir: -1 | 0 | 1;
  driftCharge: number;
  miniTurboTier: MiniTurboTier;
  miniTurboTimer: number;
  nitro: number;
  nitroHeat: number;
  nitroOverheated: boolean;
  nitroOverheatTimer: number;
  nitroBurstTimer: number;
  overboosting: boolean;
  drafting: boolean;
  padCooldowns: Record<string, number>;
  elevation: number;
  boosting: boolean;
  offRoad: boolean;
  onCurb: boolean;
  activeDrift: number;
  driftScore: number;
  combo: number;
  comboGraceTimer: number;
  bestCombo: number;
  lastClipZoneId: string | null;
  clipCooldowns: Record<string, number>;
  wallGrindTimer: number;
  lap: number;
  trackIdx: number;
  furthestCheckpoint: number;
  totalProgress: number;
  finished: boolean;
  finishTime: number;
  lapStartTime: number;
  bestLapMs: number;
  aiSpeedScale: number;
  aiLaneOffset: number;
}

export interface CarControlInput {
  throttle: number;
  steer: number;
  handbrake: boolean;
  boost: boolean;
  nitroBurst: boolean;
}

export type DriftEventKind =
  | "drift_start"
  | "tier_up"
  | "mini_turbo"
  | "combo_link"
  | "apex_clip"
  | "wall_kiss"
  | "wall_crash"
  | "gear_shift"
  | "backfire"
  | "lap"
  | "finish"
  | "nitro_burst"
  | "nitro_overheat"
  | "nitro_vent"
  | "nitro_pad"
  | "slipstream";

export interface DriftEvent {
  kind: DriftEventKind;
  carId: string;
  isPlayer: boolean;
  x: number;
  y: number;
  value: number;
  tier: MiniTurboTier;
  combo: number;
}

export interface PersistedStats {
  bestDriftScore: number;
  bestCombo: number;
  bestLapMs: number;
  totalDriftPoints: number;
  racesCompleted: number;
  racesWon: number;
  selectedCar: CarSpecId;
  selectedTrack: TrackId;
  selectedMode: GameMode;
}

export interface RemotePeerState {
  sender: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  drifting: boolean;
  driftIntensity: number;
  miniTurboTier: MiniTurboTier;
  color: string;
  accent: string;
  lap: number;
  driftScore: number;
  updatedAt: number;
}
