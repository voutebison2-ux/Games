import { soundEngine } from "./audio";
import type { BotSettings, CoopTheme, HudSnapshot, ZoneState } from "./types";

export interface SnakeSkin {
  id: string;
  name: string;
  colors: string[];
  eyeColor: string;
}

export const SNAKE_SKINS: readonly SnakeSkin[] = [
  { id: "neon", name: "Cyber Teal", colors: ["#06b6d4", "#22d3ee", "#0891b2"], eyeColor: "#ffffff" },
  { id: "emerald", name: "Venom Green", colors: ["#10b981", "#34d399", "#059669"], eyeColor: "#ffffff" },
  { id: "crimson", name: "Blaze Red", colors: ["#ef4444", "#f97316", "#dc2626"], eyeColor: "#ffffff" },
  { id: "violet", name: "Plasma Violet", colors: ["#8b5cf6", "#a855f7", "#7c3aed"], eyeColor: "#ffffff" },
  { id: "gold", name: "Solar Gold", colors: ["#eab308", "#facc15", "#ca8a04"], eyeColor: "#111827" },
  { id: "rose", name: "Sakura Pulse", colors: ["#ec4899", "#f472b6", "#db2777"], eyeColor: "#ffffff" },
  { id: "ice", name: "Arctic Blue", colors: ["#3b82f6", "#60a5fa", "#2563eb"], eyeColor: "#ffffff" },
  { id: "rainbow", name: "Prism", colors: ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7"], eyeColor: "#ffffff" },
];

interface Vec2 {
  x: number;
  y: number;
}

interface FoodOrb {
  x: number;
  y: number;
  value: number;
  radius: number;
  color: string;
  pulse: number;
}

interface SnakeEntity {
  id: string;
  name: string;
  isPlayer: boolean;
  skin: SnakeSkin;
  segments: Vec2[];
  angle: number;
  targetAngle: number;
  length: number;
  boosting: boolean;
  alive: boolean;
  kills: number;
  outsideTimer: number;
  aiChangeTimer: number;
}

const WORLD_RADIUS = 2200;
const BASE_SPEED = 205;
const BOOST_SPEED = 355;
const TURN_SPEED = 4.9;
const MIN_LENGTH = 14;
const SEGMENT_SPACING = 6.5;
const FOOD_COUNT = 340;
const FOOD_COLORS = ["#38bdf8", "#34d399", "#fbbf24", "#f472b6", "#a78bfa", "#fb7185"];
const BOT_NAMES = [
  "Viper",
  "Nova",
  "Cobalt",
  "Hydra",
  "Onyx",
  "Zephyr",
  "Krait",
  "Mamba",
  "Apex",
  "Orion",
  "Riptide",
  "Pyro",
  "Echo",
  "Titan",
  "Specter",
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export interface SnakeEngineCallbacks {
  onHud: (hud: HudSnapshot) => void;
  onGameOver: (length: number, kills: number, cause: "wall" | "snake" | "zone", killerName?: string) => void;
  onKill: (victimName: string, totalKills: number) => void;
}

export class SnakeArenaEngine {
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private rafId: number | null = null;
  private lastTs = 0;

  private snakes: SnakeEntity[] = [];
  private foods: FoodOrb[] = [];
  private zone: ZoneState;
  private playerName = "Player";
  private skinIndex = 0;
  private settings: BotSettings;
  private theme: CoopTheme;
  private keysDown = new Set<string>();
  private pointerScreen: Vec2 | null = null;
  private pointerBoost = false;
  private hudTick = 0;
  private zoneSfxCooldown = 0;
  private running = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    settings: BotSettings,
    theme: CoopTheme,
    private readonly callbacks: SnakeEngineCallbacks
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D canvas unavailable");
    this.ctx = context;
    this.settings = { ...settings };
    this.theme = theme;
    this.zone = this.createInitialZone();
    this.handleResize();
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    canvas.addEventListener("mousemove", this.onMouseMove);
    canvas.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);

    this.initFoods();
    this.startLoop();
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.canvas.removeEventListener("mousemove", this.onMouseMove);
    this.canvas.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mouseup", this.onMouseUp);
  }

  setPlayerName(name: string): void {
    this.playerName = name;
    const player = this.snakes.find((s) => s.isPlayer);
    if (player) player.name = name;
  }

  setSkinIndex(idx: number): void {
    this.skinIndex = ((idx % SNAKE_SKINS.length) + SNAKE_SKINS.length) % SNAKE_SKINS.length;
    const player = this.snakes.find((s) => s.isPlayer);
    if (player) player.skin = SNAKE_SKINS[this.skinIndex]!;
  }

  setTheme(theme: CoopTheme): void {
    this.theme = theme;
  }

  setSettings(settings: BotSettings): void {
    this.settings = { ...settings };
  }

  private createInitialZone(): ZoneState {
    return {
      cx: 0,
      cy: 0,
      radius: WORLD_RADIUS * 0.92,
      targetCx: 0,
      targetCy: 0,
      targetRadius: WORLD_RADIUS * 0.92,
      phase: "stable",
      timer: 14,
      cycle: 1,
    };
  }

  startMatch(): void {
    this.snakes = [];
    this.foods = [];
    this.initFoods();
    this.zone = this.createInitialZone();
    this.running = true;

    const playerSkin = SNAKE_SKINS[this.skinIndex]!;
    this.snakes.push(this.spawnSnake("player", this.playerName, true, playerSkin));

    if (this.settings.bots_enabled) {
      const count = clamp(this.settings.bot_count, 0, 15);
      for (let i = 0; i < count; i++) {
        const skin = SNAKE_SKINS[(i + 1) % SNAKE_SKINS.length]!;
        const name = BOT_NAMES[i % BOT_NAMES.length]!;
        this.snakes.push(this.spawnSnake(`bot_${i}`, name, false, skin));
      }
    }
    this.emitHud();
  }

  private spawnSnake(id: string, name: string, isPlayer: boolean, skin: SnakeSkin): SnakeEntity {
    const safeR = Math.max(240, this.zone.radius * 0.65);
    const theta = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * safeR;
    const x = this.zone.cx + Math.cos(theta) * dist;
    const y = this.zone.cy + Math.sin(theta) * dist;
    const angle = Math.random() * Math.PI * 2;
    const startLen = isPlayer ? 24 : 18 + Math.floor(Math.random() * 24);
    const segments: Vec2[] = [];
    for (let i = 0; i < startLen; i++) {
      segments.push({
        x: x - Math.cos(angle) * i * SEGMENT_SPACING,
        y: y - Math.sin(angle) * i * SEGMENT_SPACING,
      });
    }
    return {
      id,
      name,
      isPlayer,
      skin,
      segments,
      angle,
      targetAngle: angle,
      length: startLen,
      boosting: false,
      alive: true,
      kills: 0,
      outsideTimer: 0,
      aiChangeTimer: 0.4 + Math.random() * 1.2,
    };
  }

  private initFoods(): void {
    while (this.foods.length < FOOD_COUNT) {
      this.foods.push(this.createFood(false));
    }
  }

  private createFood(withinZone: boolean): FoodOrb {
    const maxR = withinZone ? Math.max(260, this.zone.radius * 0.9) : WORLD_RADIUS * 0.94;
    const cx = withinZone ? this.zone.cx : 0;
    const cy = withinZone ? this.zone.cy : 0;
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * maxR;
    const big = Math.random() < 0.08;
    return {
      x: cx + Math.cos(a) * d,
      y: cy + Math.sin(a) * d,
      value: big ? 2.8 : 1,
      radius: big ? 9 : 5.5,
      color: FOOD_COLORS[Math.floor(Math.random() * FOOD_COLORS.length)]!,
      pulse: Math.random() * Math.PI * 2,
    };
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "Escape" || e.key === "Tab") return;
    this.keysDown.add(e.key.toLowerCase());
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.key.toLowerCase());
  };

  private onMouseMove = (e: MouseEvent): void => {
    this.pointerScreen = { x: e.clientX, y: e.clientY };
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (e.button === 0) this.pointerBoost = true;
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.pointerBoost = false;
  };

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.update(dt);
      this.render(now / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updateDynamicZone(dt: number): void {
    const z = this.zone;
    z.timer -= dt;

    if (z.phase === "stable") {
      if (z.timer <= 0) {
        const aliveCount = this.snakes.filter((s) => s.alive).length;
        // Dynamically compute next circle radius & shifted center
        const minTarget = clamp(420 + aliveCount * 42, 460, 980);
        const shouldExpand = z.radius <= 660 || (z.cycle % 4 === 0 && z.radius < WORLD_RADIUS * 0.6);

        if (shouldExpand) {
          z.phase = "expanding";
          z.targetRadius = clamp(z.radius + 520, 950, WORLD_RADIUS * 0.9);
          z.targetCx = clamp(z.cx * 0.5 + (Math.random() - 0.5) * 320, -450, 450);
          z.targetCy = clamp(z.cy * 0.5 + (Math.random() - 0.5) * 320, -450, 450);
          z.timer = 9;
        } else {
          z.phase = "shrinking";
          z.targetRadius = Math.max(minTarget, z.radius * 0.66);
          const maxShift = Math.max(80, (z.radius - z.targetRadius) * 0.65);
          const shiftA = Math.random() * Math.PI * 2;
          z.targetCx = clamp(z.cx + Math.cos(shiftA) * maxShift, -WORLD_RADIUS * 0.45, WORLD_RADIUS * 0.45);
          z.targetCy = clamp(z.cy + Math.sin(shiftA) * maxShift, -WORLD_RADIUS * 0.45, WORLD_RADIUS * 0.45);
          z.timer = 11;
        }
      }
    } else {
      const rate = Math.min(1, dt / Math.max(0.5, z.timer + dt));
      z.cx += (z.targetCx - z.cx) * rate;
      z.cy += (z.targetCy - z.cy) * rate;
      z.radius += (z.targetRadius - z.radius) * rate;
      if (z.timer <= 0) {
        z.cx = z.targetCx;
        z.cy = z.targetCy;
        z.radius = z.targetRadius;
        z.phase = "stable";
        z.timer = 12;
        z.cycle += 1;
      }
    }
  }

  private update(dt: number): void {
    if (!this.running) return;

    this.updateDynamicZone(dt);
    if (this.zoneSfxCooldown > 0) this.zoneSfxCooldown -= dt;

    // Respawn bots if bots_enabled
    if (this.settings.bots_enabled) {
      const botsAlive = this.snakes.filter((s) => !s.isPlayer && s.alive).length;
      const targetBots = clamp(this.settings.bot_count, 0, 15);
      if (botsAlive < targetBots && Math.random() < 0.04) {
        const idx = Math.floor(Math.random() * BOT_NAMES.length);
        const skin = SNAKE_SKINS[Math.floor(Math.random() * SNAKE_SKINS.length)]!;
        this.snakes.push(
          this.spawnSnake(`bot_${Date.now()}_${Math.random()}`, BOT_NAMES[idx]!, false, skin)
        );
      }
    }

    // Update inputs / AI steering
    for (const snake of this.snakes) {
      if (!snake.alive) continue;
      if (snake.isPlayer) {
        this.steerPlayer(snake);
      } else {
        this.steerBot(snake, dt);
      }
    }

    // Move snakes
    for (const snake of this.snakes) {
      if (!snake.alive) continue;
      const diff = normalizeAngle(snake.targetAngle - snake.angle);
      const maxTurn = TURN_SPEED * dt;
      snake.angle = normalizeAngle(snake.angle + clamp(diff, -maxTurn, maxTurn));

      const canBoost = snake.boosting && snake.length > MIN_LENGTH + 2;
      const speed = canBoost ? BOOST_SPEED : BASE_SPEED;
      if (canBoost) {
        snake.length = Math.max(MIN_LENGTH, snake.length - dt * 3.8);
        if (Math.random() < 0.35) {
          const tail = snake.segments[snake.segments.length - 1]!;
          this.foods.push({
            x: tail.x + (Math.random() - 0.5) * 10,
            y: tail.y + (Math.random() - 0.5) * 10,
            value: 0.7,
            radius: 4.5,
            color: snake.skin.colors[0]!,
            pulse: 0,
          });
        }
      }

      const head = snake.segments[0]!;
      const nx = head.x + Math.cos(snake.angle) * speed * dt;
      const ny = head.y + Math.sin(snake.angle) * speed * dt;
      snake.segments.unshift({ x: nx, y: ny });

      // Maintain segment spacing
      for (let i = 1; i < snake.segments.length; i++) {
        const prev = snake.segments[i - 1]!;
        const cur = snake.segments[i]!;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy);
        if (d > SEGMENT_SPACING) {
          const ratio = SEGMENT_SPACING / d;
          cur.x = prev.x + dx * ratio;
          cur.y = prev.y + dy * ratio;
        }
      }
      const targetSegs = Math.max(MIN_LENGTH, Math.floor(snake.length));
      while (snake.segments.length > targetSegs) {
        snake.segments.pop();
      }
    }

    // Eat food
    for (const snake of this.snakes) {
      if (!snake.alive) continue;
      const head = snake.segments[0]!;
      const pickupRadiusSq = 28 * 28;
      for (let i = this.foods.length - 1; i >= 0; i--) {
        const f = this.foods[i]!;
        if (distSq(head.x, head.y, f.x, f.y) <= pickupRadiusSq) {
          snake.length += f.value * 0.85;
          this.foods.splice(i, 1);
          if (snake.isPlayer) soundEngine.play("eat");
        }
      }
    }
    while (this.foods.length < FOOD_COUNT) {
      this.foods.push(this.createFood(true));
    }

    // Collisions + Dynamic Circle Drain
    for (const snake of this.snakes) {
      if (!snake.alive) continue;
      const head = snake.segments[0]!;

      // Outer arena wall
      if (Math.hypot(head.x, head.y) >= WORLD_RADIUS - 12) {
        this.killSnake(snake, "wall");
        continue;
      }

      // Dynamic Circle check
      const distFromZone = Math.hypot(head.x - this.zone.cx, head.y - this.zone.cy);
      if (distFromZone > this.zone.radius) {
        snake.outsideTimer += dt;
        snake.length -= dt * 5.2;
        if (snake.isPlayer && this.zoneSfxCooldown <= 0) {
          this.zoneSfxCooldown = 1.2;
          soundEngine.play("zone");
        }
        if (snake.length <= MIN_LENGTH - 3 || snake.outsideTimer > 6.5) {
          this.killSnake(snake, "zone");
          continue;
        }
      } else {
        snake.outsideTimer = Math.max(0, snake.outsideTimer - dt * 2);
      }

      // Head vs other snake bodies
      for (const other of this.snakes) {
        if (!other.alive || other.id === snake.id) continue;
        for (let i = 0; i < other.segments.length; i++) {
          const seg = other.segments[i]!;
          const hitDist = i === 0 ? 18 : 16;
          if (distSq(head.x, head.y, seg.x, seg.y) <= hitDist * hitDist) {
            other.kills += 1;
            if (other.isPlayer) {
              soundEngine.play("kill");
              this.callbacks.onKill(snake.name, other.kills);
            }
            this.killSnake(snake, "snake", other.name);
            break;
          }
        }
        if (!snake.alive) break;
      }
    }

    this.snakes = this.snakes.filter((s) => s.alive || s.isPlayer);

    this.hudTick += dt;
    if (this.hudTick >= 0.12) {
      this.hudTick = 0;
      this.emitHud();
    }
  }

  private steerPlayer(player: SnakeEntity): void {
    let kx = 0;
    let ky = 0;
    if (this.keysDown.has("w") || this.keysDown.has("arrowup")) ky -= 1;
    if (this.keysDown.has("s") || this.keysDown.has("arrowdown")) ky += 1;
    if (this.keysDown.has("a") || this.keysDown.has("arrowleft")) kx -= 1;
    if (this.keysDown.has("d") || this.keysDown.has("arrowright")) kx += 1;

    if (kx !== 0 || ky !== 0) {
      player.targetAngle = Math.atan2(ky, kx);
    } else if (this.pointerScreen) {
      const dx = this.pointerScreen.x - this.width / 2;
      const dy = this.pointerScreen.y - this.height / 2;
      if (Math.hypot(dx, dy) > 8) {
        player.targetAngle = Math.atan2(dy, dx);
      }
    }
    player.boosting = this.pointerBoost || this.keysDown.has(" ");
  }

  private steerBot(bot: SnakeEntity, dt: number): void {
    const head = bot.segments[0]!;
    bot.aiChangeTimer -= dt;
    bot.boosting = false;

    // Priority 1: Stay inside Dynamic Circle & Arena
    const dz = Math.hypot(head.x - this.zone.cx, head.y - this.zone.cy);
    if (dz > this.zone.radius * 0.85 || Math.hypot(head.x, head.y) > WORLD_RADIUS * 0.85) {
      bot.targetAngle = Math.atan2(this.zone.cy - head.y, this.zone.cx - head.x);
      bot.boosting = dz > this.zone.radius * 0.96;
      return;
    }

    // Priority 2: Avoid nearby snake bodies
    const lookAhead = this.settings.bot_difficulty === "hard" ? 165 : this.settings.bot_difficulty === "medium" ? 120 : 80;
    for (const other of this.snakes) {
      if (!other.alive || other.id === bot.id) continue;
      for (let i = 0; i < other.segments.length; i += 3) {
        const seg = other.segments[i]!;
        const d = Math.hypot(seg.x - head.x, seg.y - head.y);
        if (d < lookAhead) {
          bot.targetAngle = Math.atan2(head.y - seg.y, head.x - seg.x);
          return;
        }
      }
    }

    // Priority 3: Seek nearest high-value food
    if (bot.aiChangeTimer <= 0) {
      bot.aiChangeTimer = this.settings.bot_difficulty === "hard" ? 0.35 : 0.8;
      let bestFood: FoodOrb | null = null;
      let bestScore = Infinity;
      for (let i = 0; i < this.foods.length; i += 2) {
        const f = this.foods[i]!;
        const d = Math.hypot(f.x - head.x, f.y - head.y);
        if (d < 420) {
          const sc = d / f.value;
          if (sc < bestScore) {
            bestScore = sc;
            bestFood = f;
          }
        }
      }
      if (bestFood) {
        bot.targetAngle = Math.atan2(bestFood.y - head.y, bestFood.x - head.x);
      } else {
        bot.targetAngle = normalizeAngle(bot.angle + (Math.random() - 0.5) * 1.4);
      }
    }
  }

  private killSnake(snake: SnakeEntity, cause: "wall" | "snake" | "zone", killerName?: string): void {
    snake.alive = false;
    // Drop glowing food orbs along body
    for (let i = 0; i < snake.segments.length; i += 2) {
      const seg = snake.segments[i]!;
      this.foods.push({
        x: seg.x + (Math.random() - 0.5) * 12,
        y: seg.y + (Math.random() - 0.5) * 12,
        value: 2.2,
        radius: 8,
        color: snake.skin.colors[i % snake.skin.colors.length]!,
        pulse: 0,
      });
    }
    if (snake.isPlayer) {
      this.running = false;
      soundEngine.play("die");
      this.emitHud(cause, killerName);
      this.callbacks.onGameOver(Math.floor(snake.length), snake.kills, cause, killerName);
    }
  }

  private emitHud(cause?: "wall" | "snake" | "zone", killerName?: string): void {
    const aliveList = this.snakes
      .filter((s) => s.alive)
      .sort((a, b) => b.length - a.length);
    const player = this.snakes.find((s) => s.isPlayer);
    const rank = player && player.alive ? aliveList.findIndex((s) => s.id === player.id) + 1 : 0;
    const head = player?.segments[0];
    const outsideZone = Boolean(
      player &&
        player.alive &&
        head &&
        Math.hypot(head.x - this.zone.cx, head.y - this.zone.cy) > this.zone.radius
    );

    this.callbacks.onHud({
      alive: Boolean(player?.alive),
      length: Math.floor(player?.length ?? 0),
      kills: player?.kills ?? 0,
      rank,
      totalSnakes: aliveList.length,
      outsideZone,
      zone: { ...this.zone },
      leaderboard: aliveList.slice(0, 8).map((s) => ({
        name: s.name,
        length: Math.floor(s.length),
        isPlayer: s.isPlayer,
        color: s.skin.colors[0]!,
      })),
      cause,
      killerName,
    });
  }

  private render(timeSec: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const isLight = this.theme.mode === "light";

    ctx.fillStyle = isLight ? "#eef2f7" : "#0b0f17";
    ctx.fillRect(0, 0, w, h);

    const player = this.snakes.find((s) => s.isPlayer);
    const camX = player?.segments[0]?.x ?? 0;
    const camY = player?.segments[0]?.y ?? 0;

    ctx.save();
    ctx.translate(w / 2 - camX, h / 2 - camY);

    // Subtle hex/square grid
    const gridSize = 80;
    const startX = Math.floor((camX - w / 2) / gridSize) * gridSize;
    const endX = camX + w / 2 + gridSize;
    const startY = Math.floor((camY - h / 2) / gridSize) * gridSize;
    const endY = camY + h / 2 + gridSize;
    ctx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.06)" : "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridSize) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSize) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Arena outer boundary
    ctx.beginPath();
    ctx.arc(0, 0, WORLD_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
    ctx.lineWidth = 8;
    ctx.stroke();

    // Dynamic Circle danger exterior shading (even-odd ring)
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, WORLD_RADIUS + 400, 0, Math.PI * 2);
    ctx.arc(this.zone.cx, this.zone.cy, Math.max(10, this.zone.radius), 0, Math.PI * 2, true);
    ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
    ctx.fill();
    ctx.restore();

    // Upcoming Target Dynamic Circle (dashed cyan)
    if (this.zone.phase !== "stable") {
      ctx.save();
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(this.zone.targetCx, this.zone.targetCy, Math.max(10, this.zone.targetRadius), 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(6, 182, 212, 0.7)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Active Dynamic Circle border
    ctx.beginPath();
    ctx.arc(this.zone.cx, this.zone.cy, Math.max(10, this.zone.radius), 0, Math.PI * 2);
    ctx.strokeStyle = this.zone.phase === "shrinking" ? "#f97316" : "#ec4899";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Food orbs
    for (const f of this.foods) {
      if (Math.abs(f.x - camX) > w * 0.65 || Math.abs(f.y - camY) > h * 0.65) continue;
      const pulse = 1 + Math.sin(timeSec * 4 + f.pulse) * 0.15;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius * pulse, 0, Math.PI * 2);
      ctx.fillStyle = f.color;
      ctx.fill();
    }

    // Snakes (sorted so leader crown is visible)
    const aliveSorted = this.snakes.filter((s) => s.alive).sort((a, b) => a.length - b.length);
    const leaderId = aliveSorted[aliveSorted.length - 1]?.id;

    for (const s of aliveSorted) {
      const bodyRadius = clamp(10 + Math.sqrt(s.length) * 0.55, 11, 22);
      for (let i = s.segments.length - 1; i >= 0; i--) {
        const seg = s.segments[i]!;
        const taper = i > s.segments.length - 5 ? 0.65 : 1;
        ctx.beginPath();
        ctx.arc(seg.x, seg.y, bodyRadius * taper, 0, Math.PI * 2);
        ctx.fillStyle = s.skin.colors[i % s.skin.colors.length]!;
        ctx.fill();
      }

      const head = s.segments[0]!;
      const eyeOffset = bodyRadius * 0.42;
      const ex1 = head.x + Math.cos(s.angle - 0.55) * eyeOffset;
      const ey1 = head.y + Math.sin(s.angle - 0.55) * eyeOffset;
      const ex2 = head.x + Math.cos(s.angle + 0.55) * eyeOffset;
      const ey2 = head.y + Math.sin(s.angle + 0.55) * eyeOffset;
      ctx.fillStyle = s.skin.eyeColor;
      ctx.beginPath();
      ctx.arc(ex1, ey1, 4, 0, Math.PI * 2);
      ctx.arc(ex2, ey2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(ex1 + Math.cos(s.angle) * 1.4, ey1 + Math.sin(s.angle) * 1.4, 2, 0, Math.PI * 2);
      ctx.arc(ex2 + Math.cos(s.angle) * 1.4, ey2 + Math.sin(s.angle) * 1.4, 2, 0, Math.PI * 2);
      ctx.fill();

      // Crown for #1 leader
      if (s.id === leaderId) {
        ctx.fillStyle = "#facc15";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("👑", head.x, head.y - bodyRadius - 12);
      }

      // Name label
      ctx.fillStyle = isLight ? "#0f172a" : "#f8fafc";
      ctx.font = "600 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.name, head.x, head.y + bodyRadius + 16);
    }

    ctx.restore();

    // Outside-zone pulsing red screen vignette
    if (player?.alive && player.segments[0]) {
      const distZ = Math.hypot(player.segments[0].x - this.zone.cx, player.segments[0].y - this.zone.cy);
      if (distZ > this.zone.radius) {
        const pulse = 0.25 + Math.abs(Math.sin(timeSec * 6)) * 0.25;
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.lineWidth = 22;
        ctx.strokeRect(0, 0, w, h);
      }
    }

    // Minimap (bottom-right)
    this.renderMinimap(ctx, w, h, player);
  }

  private renderMinimap(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    player: SnakeEntity | undefined
  ): void {
    const r = 64;
    const mx = w - r - 18;
    const my = h - r - 18;
    const scale = r / WORLD_RADIUS;

    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dynamic circle on minimap
    ctx.beginPath();
    ctx.arc(
      mx + this.zone.cx * scale,
      my + this.zone.cy * scale,
      Math.max(3, this.zone.radius * scale),
      0,
      Math.PI * 2
    );
    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (this.zone.phase !== "stable") {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(
        mx + this.zone.targetCx * scale,
        my + this.zone.targetCy * scale,
        Math.max(3, this.zone.targetRadius * scale),
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.snakes) {
      if (!s.alive || !s.segments[0]) continue;
      ctx.beginPath();
      ctx.arc(mx + s.segments[0].x * scale, my + s.segments[0].y * scale, s.isPlayer ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fillStyle = s.isPlayer ? "#22c55e" : s.skin.colors[0]!;
      ctx.fill();
    }
    if (player && !player.alive) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.65)";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("KO", mx, my + 4);
    }
    ctx.restore();
  }
}
