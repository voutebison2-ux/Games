import { soundEngine } from "./audio";
import { stepCarPhysics, type CarControlInput, type CarState } from "./physics";
import { buildTrack, type RaceTrack } from "./tracks";
import type { BotSettings, CoopTheme, RaceHud, RacePhase, TrackId } from "./types";

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

const TOTAL_LAPS = 3;
const RIVAL_SPECS = [
  { name: "Vortex", color: "#ef4444", accent: "#fca5a5" },
  { name: "Apex", color: "#f59e0b", accent: "#fde68a" },
  { name: "Cipher", color: "#10b981", accent: "#6ee7b7" },
  { name: "Phantom", color: "#a855f7", accent: "#d8b4fe" },
  { name: "Blaze", color: "#ec4899", accent: "#f9a8d4" },
];

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export interface DriftGameCallbacks {
  onHud: (hud: RaceHud) => void;
  onLapCompleted: (lap: number, totalLaps: number) => void;
  onRaceFinished: (
    position: number,
    score: number,
    driftScore: number,
    bestCombo: number
  ) => void;
}

export class DriftArenaGame {
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private rafId: number | null = null;
  private lastTs = 0;

  private track: RaceTrack;
  private cars: CarState[] = [];
  private skids: SkidMark[] = [];
  private particles: Particle[] = [];
  private phase: RacePhase = "menu";
  private countdownTimer = 3.2;
  private lastCountdownBeep = 4;
  private raceElapsed = 0;
  private bestCombo = 0;
  private prevPlayerLap = 0;
  private hudTick = 0;

  private playerName = "Player";
  private settings: BotSettings;
  private theme: CoopTheme;
  private engineerMsg = "";
  private keys = new Set<string>();
  private camX = 0;
  private camY = 0;
  private prevRearPos = new Map<string, { lx: number; ly: number; rx: number; ry: number }>();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    trackId: TrackId,
    settings: BotSettings,
    theme: CoopTheme,
    private readonly callbacks: DriftGameCallbacks
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D canvas unavailable");
    this.ctx = context;
    this.settings = { ...settings };
    this.theme = theme;
    this.track = buildTrack(trackId);
    this.handleResize();

    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);

    this.setupGrid();
    this.startLoop();
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }

  setPlayerName(name: string): void {
    this.playerName = name;
    const p = this.cars.find((c) => c.isPlayer);
    if (p) p.name = name;
  }

  setTheme(theme: CoopTheme): void {
    this.theme = theme;
  }

  setSettings(settings: BotSettings): void {
    this.settings = { ...settings };
  }

  setEngineerMsg(msg: string): void {
    this.engineerMsg = msg;
    this.emitHud();
  }

  setTrack(trackId: TrackId): void {
    this.track = buildTrack(trackId);
    if (this.phase === "menu") {
      this.setupGrid();
    }
  }

  startRace(): void {
    this.setupGrid();
    this.phase = "countdown";
    this.countdownTimer = 3.2;
    this.lastCountdownBeep = 4;
    this.raceElapsed = 0;
    this.bestCombo = 0;
    this.prevPlayerLap = 0;
    this.skids = [];
    this.particles = [];
    this.emitHud();
  }

  private setupGrid(): void {
    this.cars = [];
    this.prevRearPos.clear();
    const startPt = this.track.samples[0]!;
    const baseAngle = Math.atan2(startPt.ty, startPt.tx);
    const botCount = this.settings.bots_enabled
      ? Math.max(0, Math.min(5, this.settings.bot_count))
      : 0;

    const diffScale =
      this.settings.bot_difficulty === "hard"
        ? 0.99
        : this.settings.bot_difficulty === "medium"
        ? 0.9
        : 0.78;

    const total = 1 + botCount;
    for (let i = 0; i < total; i++) {
      const isPlayer = i === 0;
      const row = Math.floor(i / 2);
      const lane = i % 2 === 0 ? -38 : 38;
      const back = 42 + row * 68;
      const sx = startPt.x - startPt.tx * back + startPt.nx * lane;
      const sy = startPt.y - startPt.ty * back + startPt.ny * lane;
      const spec = RIVAL_SPECS[(i - 1 + RIVAL_SPECS.length) % RIVAL_SPECS.length]!;
      this.cars.push({
        id: isPlayer ? "player" : `bot_${i}`,
        name: isPlayer ? this.playerName : spec.name,
        isPlayer,
        color: isPlayer ? "#0088ff" : spec.color,
        accent: isPlayer ? "#93c5fd" : spec.accent,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        angle: baseAngle,
        steerAngle: 0,
        nitro: 100,
        boosting: false,
        drifting: false,
        slipAngle: 0,
        driftScore: 0,
        activeDrift: 0,
        driftMultiplier: 1,
        driftHoldTimer: 0,
        lap: 0,
        trackIdx: 0,
        furthestCheckpoint: 0,
        totalProgress: -back * 0.01,
        finished: false,
        finishTime: 0,
        aiSpeedScale: isPlayer ? 1 : diffScale + (Math.random() - 0.5) * 0.05,
        aiLaneOffset: isPlayer ? 0 : (i % 2 === 0 ? -24 : 24),
      });
    }

    const player = this.cars[0];
    if (player) {
      this.camX = player.x;
      this.camY = player.y;
    }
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
    this.keys.add(e.key.toLowerCase());
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private readPlayerInput(): CarControlInput {
    const up = this.keys.has("w") || this.keys.has("arrowup");
    const down = this.keys.has("s") || this.keys.has("arrowdown");
    const left = this.keys.has("a") || this.keys.has("arrowleft");
    const right = this.keys.has("d") || this.keys.has("arrowright");
    return {
      throttle: (up ? 1 : 0) - (down ? 1 : 0),
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      handbrake: this.keys.has(" "),
      boost: this.keys.has("shift"),
    };
  }

  private computeBotInput(bot: CarState): CarControlInput {
    const n = this.track.samples.length;
    const lookAheadIdx = (bot.trackIdx + 9) % n;
    const targetPt = this.track.samples[lookAheadIdx]!;
    const tx = targetPt.x + targetPt.nx * bot.aiLaneOffset;
    const ty = targetPt.y + targetPt.ny * bot.aiLaneOffset;
    const desired = Math.atan2(ty - bot.y, tx - bot.x);
    const diff = normalizeAngle(desired - bot.angle);

    const sharpTurn = Math.abs(diff) > 0.42;
    const speed = Math.hypot(bot.vx, bot.vy);
    return {
      throttle: sharpTurn && speed > 360 ? 0.35 : 1,
      steer: Math.max(-1, Math.min(1, diff * 2.4)),
      handbrake: Math.abs(diff) > 0.72 && speed > 290,
      boost: Math.abs(diff) < 0.14 && bot.nitro > 45,
    };
  }

  private update(dt: number): void {
    if (this.phase === "menu") {
      const p = this.cars[0];
      if (p) {
        this.camX = p.x;
        this.camY = p.y;
      }
      return;
    }

    if (this.phase === "countdown") {
      this.countdownTimer -= dt;
      const ceilSec = Math.ceil(this.countdownTimer);
      if (ceilSec < this.lastCountdownBeep && ceilSec >= 1) {
        this.lastCountdownBeep = ceilSec;
        soundEngine.play("beep");
      }
      if (this.countdownTimer <= 0) {
        this.phase = "racing";
        soundEngine.play("go");
      }
      this.emitHud();
      return;
    }

    if (this.phase === "racing") {
      this.raceElapsed += dt;
    }

    for (const car of this.cars) {
      if (car.finished) continue;
      const input = car.isPlayer ? this.readPlayerInput() : this.computeBotInput(car);
      stepCarPhysics(car, input, this.track, dt);

      if (car.isPlayer) {
        const comboVal = Math.round(car.activeDrift * car.driftMultiplier);
        if (comboVal > this.bestCombo) this.bestCombo = comboVal;
        if (car.lap > this.prevPlayerLap && car.lap < TOTAL_LAPS) {
          this.prevPlayerLap = car.lap;
          soundEngine.play("lap");
          this.callbacks.onLapCompleted(car.lap + 1, TOTAL_LAPS);
        }
      }

      if (car.lap >= TOTAL_LAPS && !car.finished) {
        car.finished = true;
        car.finishTime = this.raceElapsed;
        if (car.activeDrift > 0) {
          car.driftScore += Math.round(car.activeDrift * car.driftMultiplier);
          car.activeDrift = 0;
        }
        if (car.isPlayer) {
          this.phase = "finished";
          soundEngine.play("finish");
          const ordered = this.getStandings();
          const pos = ordered.findIndex((c) => c.isPlayer) + 1;
          const posBonus = Math.max(0, (ordered.length - pos + 1) * 400);
          const finalScore = posBonus + car.driftScore;
          this.callbacks.onRaceFinished(pos, finalScore, car.driftScore, this.bestCombo);
        }
      }

      // Skid marks & smoke particles when drifting
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const rearX = car.x - cos * 16;
      const rearY = car.y - sin * 16;
      const lx = rearX - sin * 9;
      const ly = rearY + cos * 9;
      const rx = rearX + sin * 9;
      const ry = rearY - cos * 9;
      const prev = this.prevRearPos.get(car.id);

      if (car.drifting && prev) {
        this.skids.push({ x1: prev.lx, y1: prev.ly, x2: lx, y2: ly, alpha: 0.5 });
        this.skids.push({ x1: prev.rx, y1: prev.ry, x2: rx, y2: ry, alpha: 0.5 });
        if (this.skids.length > 900) this.skids.splice(0, 2);

        if (Math.random() < 0.65) {
          this.particles.push({
            x: (lx + rx) / 2 + (Math.random() - 0.5) * 8,
            y: (ly + ry) / 2 + (Math.random() - 0.5) * 8,
            vx: -car.vx * 0.15 + (Math.random() - 0.5) * 30,
            vy: -car.vy * 0.15 + (Math.random() - 0.5) * 30,
            radius: 6 + Math.random() * 6,
            alpha: 0.45,
            color: "#e2e8f0",
            life: 0.45,
            maxLife: 0.45,
          });
        }
      }
      if (car.boosting) {
        this.particles.push({
          x: rearX - cos * 6,
          y: rearY - sin * 6,
          vx: -cos * 140 + (Math.random() - 0.5) * 30,
          vy: -sin * 140 + (Math.random() - 0.5) * 30,
          radius: 5,
          alpha: 0.85,
          color: "#38bdf8",
          life: 0.22,
          maxLife: 0.22,
        });
      }
      this.prevRearPos.set(car.id, { lx, ly, rx, ry });
    }

    // Car-to-car soft bumper collision
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) {
        const a = this.cars[i]!;
        const b = this.cars[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = 30;
        if (dist > 0.01 && dist < minD) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const relVx = a.vx - b.vx;
          const relVy = a.vy - b.vy;
          const sep = relVx * nx + relVy * ny;
          if (sep > 0) {
            a.vx -= nx * sep * 0.45;
            a.vy -= ny * sep * 0.45;
            b.vx += nx * sep * 0.45;
            b.vy += ny * sep * 0.45;
            if (a.isPlayer || b.isPlayer) soundEngine.play("bump");
          }
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.radius += dt * 14;
      }
    }

    const player = this.cars[0];
    if (player) {
      const lookX = player.x + player.vx * 0.16;
      const lookY = player.y + player.vy * 0.16;
      this.camX += (lookX - this.camX) * Math.min(1, dt * 8);
      this.camY += (lookY - this.camY) * Math.min(1, dt * 8);
    }

    this.hudTick += dt;
    if (this.hudTick >= 0.08) {
      this.hudTick = 0;
      this.emitHud();
    }
  }

  private getStandings(): CarState[] {
    return [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
  }

  private emitHud(): void {
    const standings = this.getStandings();
    const player = this.cars[0];
    const pos = player ? standings.findIndex((c) => c.id === player.id) + 1 : 1;
    const speedKmh = player ? Math.round(Math.hypot(player.vx, player.vy) * 0.42) : 0;

    this.callbacks.onHud({
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdownTimer)),
      position: pos,
      totalCars: this.cars.length,
      lap: Math.min(TOTAL_LAPS, (player?.lap ?? 0) + 1),
      totalLaps: TOTAL_LAPS,
      speedKmh,
      nitro: Math.round(player?.nitro ?? 100),
      driftScore: Math.round(player?.driftScore ?? 0),
      activeDrift: Math.round(player?.activeDrift ?? 0),
      driftMultiplier: player?.driftMultiplier ?? 1,
      drifting: Boolean(player?.drifting),
      engineerMsg: this.engineerMsg,
      podium: standings.map((c) => ({
        name: c.name,
        isPlayer: c.isPlayer,
        finishTime: c.finishTime,
        driftScore: c.driftScore,
        color: c.color,
      })),
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const isLight = this.theme.mode === "light";

    ctx.fillStyle = isLight ? "#cde2c0" : "#122119";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2 - this.camX, h / 2 - this.camY);

    this.renderTrack(ctx);

    // Skid marks
    ctx.lineWidth = 4;
    for (const s of this.skids) {
      ctx.strokeStyle = `rgba(15, 23, 42, ${s.alpha})`;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }

    // Particles
    for (const p of this.particles) {
      const a = (p.life / p.maxLife) * p.alpha;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Cars
    for (const car of this.cars) {
      this.renderCar(ctx, car);
    }

    ctx.restore();

    // Minimap bottom-right
    this.renderMinimap(ctx, w, h);
  }

  private renderTrack(ctx: CanvasRenderingContext2D): void {
    const pts = this.track.samples;
    if (pts.length === 0) return;

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Outer gravel / barrier border
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
    ctx.closePath();
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = this.track.roadWidth + 44;
    ctx.stroke();

    // Red/white curb stripe
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = this.track.roadWidth + 14;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([28, 28]);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = this.track.roadWidth + 14;
    ctx.stroke();
    ctx.restore();

    // Main asphalt
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = this.track.roadWidth;
    ctx.stroke();

    // Center dashed lane line
    ctx.save();
    ctx.setLineDash([26, 26]);
    ctx.strokeStyle = "rgba(248, 250, 252, 0.25)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Checkered Start/Finish Line
    const s0 = pts[0]!;
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(Math.atan2(s0.ty, s0.tx));
    const halfW = this.track.roadWidth / 2;
    const sq = 16;
    const cols = Math.floor(this.track.roadWidth / sq);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#0f172a";
        ctx.fillRect(-sq + r * sq, -halfW + c * sq, sq, sq);
      }
    }
    ctx.restore();
  }

  private renderCar(ctx: CanvasRenderingContext2D, car: CarState): void {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(-18, -11, 38, 26);

    // Front steerable wheels
    ctx.fillStyle = "#0f172a";
    for (const wy of [-11, 9]) {
      ctx.save();
      ctx.translate(10, wy);
      ctx.rotate(car.steerAngle);
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.restore();
      ctx.fillRect(-15, wy - 2.5, 10, 5);
    }

    // Chassis
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-20, -10, 40, 20, 5);
    ctx.fill();

    // Racing stripe
    ctx.fillStyle = car.accent;
    ctx.fillRect(-18, -2.5, 36, 5);

    // Windshield
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-4, -7.5, 14, 15);
    ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
    ctx.fillRect(2, -6.5, 7, 13);

    // Rear spoiler
    ctx.fillStyle = "#111827";
    ctx.fillRect(-21, -11, 4, 22);

    // Headlights
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(18, -8, 3, 4);
    ctx.fillRect(18, 4, 3, 4);

    ctx.restore();

    // Name tag above car
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(car.name, car.x, car.y - 20);
  }

  private renderMinimap(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const size = 148;
    const x0 = w - size - 16;
    const y0 = h - size - 16;

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0, y0, size, size, 10);
    ctx.fill();
    ctx.stroke();

    const scale = (size - 28) / 2600;
    const cx = x0 + size / 2;
    const cy = y0 + size / 2;

    const pts = this.track.samples;
    if (pts.length > 0) {
      ctx.beginPath();
      ctx.moveTo(cx + pts[0]!.x * scale, cy + pts[0]!.y * scale);
      for (let i = 2; i < pts.length; i += 2) {
        ctx.lineTo(cx + pts[i]!.x * scale, cy + pts[i]!.y * scale);
      }
      ctx.closePath();
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    for (const car of this.cars) {
      ctx.beginPath();
      ctx.arc(cx + car.x * scale, cy + car.y * scale, car.isPlayer ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = car.isPlayer ? "#22c55e" : car.color;
      ctx.fill();
    }

    ctx.restore();
  }
}
