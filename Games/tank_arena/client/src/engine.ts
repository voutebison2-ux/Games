import { sound } from "./audio";
import { ARENA_H, ARENA_W, TANK_SPAWNS, buildArenaWalls } from "./maps";
import type {
  ArenaId,
  Difficulty,
  MatchMode,
  MatchPhase,
  Particle,
  PickupEntity,
  PickupKind,
  ShellEntity,
  TankEntity,
  TreadMark,
  WallBlock
} from "./types";

const TANK_COLORS = ["#00a8ff", "#ff4757", "#2ed573", "#ffa502", "#a55eea", "#1e90ff"];
const TANK_RADIUS = 20;

export interface TankMatchResult {
  won: boolean;
  winnerName: string;
  score: number;
  kills: number;
  ricochetKills: number;
}

export class TankEngine {
  public walls: WallBlock[] = [];
  public tanks: TankEntity[] = [];
  public shells: ShellEntity[] = [];
  public pickups: PickupEntity[] = [];
  public particles: Particle[] = [];
  public treads: TreadMark[] = [];
  public arena: ArenaId = "courtyard";
  public mode: MatchMode = "elimination";
  public phase: MatchPhase = "menu";
  public timeLeft = 90;
  public elapsed = 0;
  public screenShake = 0;
  public onMatchEnd: ((res: TankMatchResult) => void) | null = null;

  private difficulty: Difficulty = "medium";
  private nextId = 1;
  private pickupTimer = 5;
  private treadTimer = 0;

  constructor() {
    this.walls = buildArenaWalls("courtyard");
  }

  public startMatch(
    playerName: string,
    arena: ArenaId,
    mode: MatchMode,
    botsEnabled: boolean,
    botCount: number,
    difficulty: Difficulty
  ): void {
    this.arena = arena;
    this.mode = mode;
    this.difficulty = difficulty;
    this.walls = buildArenaWalls(arena);
    this.shells = [];
    this.pickups = [];
    this.particles = [];
    this.treads = [];
    this.elapsed = 0;
    this.timeLeft = 90;
    this.pickupTimer = 4;
    this.screenShake = 0;

    const totalBots = botsEnabled ? Math.max(1, Math.min(5, botCount)) : 1;
    const total = 1 + totalBots;
    this.tanks = [];
    for (let i = 0; i < total; i++) {
      const sp = TANK_SPAWNS[i] ?? [100, 100];
      const angle = Math.atan2(ARENA_H / 2 - sp[1], ARENA_W / 2 - sp[0]);
      this.tanks.push({
        id: i === 0 ? "human" : `bot_${i}`,
        name: i === 0 ? playerName : `Bot ${i}`,
        isBot: i > 0,
        color: TANK_COLORS[i % TANK_COLORS.length] ?? "#00a8ff",
        x: sp[0],
        y: sp[1],
        vx: 0,
        vy: 0,
        hullAngle: angle,
        turretAngle: angle,
        hp: 3,
        maxHp: 3,
        armor: 0,
        alive: true,
        reloadTimer: 0,
        dashCooldown: 0,
        dashActiveTimer: 0,
        rapidTimer: 0,
        tripleTimer: 0,
        ricochetBonusTimer: 0,
        kills: 0,
        ricochetKills: 0,
        score: 0,
        respawnTimer: 0,
        aiTurnTimer: 0,
        aiStrafeDir: i % 2 === 0 ? 1 : -1
      });
    }
    this.phase = "playing";
  }

  public fireTank(tankId: string): boolean {
    if (this.phase !== "playing") return false;
    const tk = this.tanks.find((t) => t.id === tankId && t.alive);
    if (!tk || tk.reloadTimer > 0) return false;
    tk.reloadTimer = tk.rapidTimer > 0 ? 0.24 : 0.48;

    const bounces = tk.ricochetBonusTimer > 0 ? 3 : 2;
    const angles = tk.tripleTimer > 0 ? [-0.15, 0, 0.15] : [0];
    const muzzleDist = TANK_RADIUS + 10;
    const speed = 480;

    for (const offset of angles) {
      const a = tk.turretAngle + offset;
      const sx = tk.x + Math.cos(a) * muzzleDist;
      const sy = tk.y + Math.sin(a) * muzzleDist;
      this.shells.push({
        id: this.nextId++,
        ownerId: tk.id,
        color: tk.color,
        x: sx,
        y: sy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 5,
        bouncesLeft: bounces,
        bouncedCount: 0,
        life: 3.4
      });
    }

    this.spawnParticles(
      tk.x + Math.cos(tk.turretAngle) * muzzleDist,
      tk.y + Math.sin(tk.turretAngle) * muzzleDist,
      "#ffeaa7",
      6
    );
    if (!tk.isBot) sound.playShot();
    return true;
  }

  public triggerDash(tankId: string): boolean {
    if (this.phase !== "playing") return false;
    const tk = this.tanks.find((t) => t.id === tankId && t.alive);
    if (!tk || tk.dashCooldown > 0) return false;
    tk.dashActiveTimer = 0.22;
    tk.dashCooldown = 2.5;
    this.spawnParticles(tk.x, tk.y, tk.color, 10);
    return true;
  }

  public update(dt: number, moveX: number, moveY: number, aimAngle: number | null): void {
    const clamped = Math.min(0.05, Math.max(0.001, dt));
    this.screenShake = Math.max(0, this.screenShake - clamped * 22);
    this.updateParticles(clamped);
    for (const tr of this.treads) tr.alpha -= clamped * 0.25;
    this.treads = this.treads.filter((tr) => tr.alpha > 0.02);

    if (this.phase !== "playing") return;

    this.elapsed += clamped;
    if (this.mode === "deathmatch") {
      this.timeLeft = Math.max(0, this.timeLeft - clamped);
    }

    this.pickupTimer -= clamped;
    if (this.pickupTimer <= 0 && this.pickups.length < 4) {
      this.pickupTimer = 6.5;
      this.spawnPickup();
    }

    this.treadTimer -= clamped;
    const emitTread = this.treadTimer <= 0;
    if (emitTread) this.treadTimer = 0.09;

    for (const tk of this.tanks) {
      if (!tk.alive) {
        if (this.mode === "deathmatch") {
          tk.respawnTimer -= clamped;
          if (tk.respawnTimer <= 0) this.respawnTank(tk);
        }
        continue;
      }

      tk.reloadTimer = Math.max(0, tk.reloadTimer - clamped);
      tk.dashCooldown = Math.max(0, tk.dashCooldown - clamped);
      tk.dashActiveTimer = Math.max(0, tk.dashActiveTimer - clamped);
      tk.rapidTimer = Math.max(0, tk.rapidTimer - clamped);
      tk.tripleTimer = Math.max(0, tk.tripleTimer - clamped);
      tk.ricochetBonusTimer = Math.max(0, tk.ricochetBonusTimer - clamped);

      if (!tk.isBot) {
        if (aimAngle !== null) tk.turretAngle = aimAngle;
        this.moveTank(tk, moveX, moveY, clamped, emitTread);
      } else {
        this.updateBot(tk, clamped, emitTread);
      }
      this.collectPickups(tk);
    }

    this.updateShells(clamped);
    for (const pu of this.pickups) pu.pulse += clamped * 4;
    this.checkMatchEnd();
  }

  private moveTank(tk: TankEntity, dx: number, dy: number, dt: number, emitTread: boolean): void {
    const len = Math.hypot(dx, dy);
    if (len < 0.01) {
      tk.vx = 0;
      tk.vy = 0;
      return;
    }
    const nx = dx / len;
    const ny = dy / len;
    tk.hullAngle = Math.atan2(ny, nx);
    const speed = tk.dashActiveTimer > 0 ? 390 : 185;
    tk.vx = nx * speed;
    tk.vy = ny * speed;

    const nextX = tk.x + tk.vx * dt;
    if (!this.collidesWall(nextX, tk.y, TANK_RADIUS)) tk.x = nextX;
    const nextY = tk.y + tk.vy * dt;
    if (!this.collidesWall(tk.x, nextY, TANK_RADIUS)) tk.y = nextY;

    if (emitTread) {
      this.treads.push({ x: tk.x, y: tk.y, angle: tk.hullAngle, alpha: 0.45 });
    }
  }

  private collidesWall(cx: number, cy: number, r: number): boolean {
    for (const w of this.walls) {
      const closestX = Math.max(w.x, Math.min(cx, w.x + w.w));
      const closestY = Math.max(w.y, Math.min(cy, w.y + w.h));
      const dx = cx - closestX;
      const dy = cy - closestY;
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }

  private updateShells(dt: number): void {
    const keep: ShellEntity[] = [];
    for (const sh of this.shells) {
      sh.life -= dt;
      if (sh.life <= 0) continue;

      const subSteps = 2;
      const subDt = dt / subSteps;
      let alive = true;

      for (let s = 0; s < subSteps && alive; s++) {
        sh.x += sh.vx * subDt;
        sh.y += sh.vy * subDt;

        // Check wall hit
        for (let wi = 0; wi < this.walls.length; wi++) {
          const w = this.walls[wi];
          if (!w) continue;
          const cx = Math.max(w.x, Math.min(sh.x, w.x + w.w));
          const cy = Math.max(w.y, Math.min(sh.y, w.y + w.h));
          const dx = sh.x - cx;
          const dy = sh.y - cy;
          if (dx * dx + dy * dy <= sh.radius * sh.radius) {
            if (w.destructible) {
              w.hp--;
              this.spawnParticles(sh.x, sh.y, "#e67e22", 8);
              if (w.hp <= 0) {
                this.walls.splice(wi, 1);
                this.spawnParticles(w.x + w.w / 2, w.y + w.h / 2, "#d35400", 14);
              }
              sound.playHit();
              alive = false;
              break;
            }

            if (sh.bouncesLeft <= 0) {
              this.spawnParticles(sh.x, sh.y, "#ffffff", 6);
              alive = false;
              break;
            }

            // Reflect on shallowest penetration axis
            const overlapLeft = Math.abs(sh.x - w.x);
            const overlapRight = Math.abs(w.x + w.w - sh.x);
            const overlapTop = Math.abs(sh.y - w.y);
            const overlapBottom = Math.abs(w.y + w.h - sh.y);
            const minX = Math.min(overlapLeft, overlapRight);
            const minY = Math.min(overlapTop, overlapBottom);
            if (minX < minY) {
              sh.vx = -sh.vx;
              sh.x += sh.vx > 0 ? 4 : -4;
            } else {
              sh.vy = -sh.vy;
              sh.y += sh.vy > 0 ? 4 : -4;
            }
            sh.bouncesLeft--;
            sh.bouncedCount++;
            this.spawnParticles(sh.x, sh.y, "#70a1ff", 5);
            sound.playBounce();
            break;
          }
        }
        if (!alive) break;

        // Check tank hit
        for (const tk of this.tanks) {
          if (!tk.alive) continue;
          if (tk.id === sh.ownerId && sh.bouncedCount === 0 && sh.life > 3.2) continue;
          if (Math.hypot(sh.x - tk.x, sh.y - tk.y) <= TANK_RADIUS + sh.radius) {
            this.damageTank(tk, sh.ownerId, sh.bouncedCount > 0);
            alive = false;
            break;
          }
        }
      }

      if (alive) keep.push(sh);
    }
    this.shells = keep;
  }

  private damageTank(victim: TankEntity, attackerId: string, wasRicochet: boolean): void {
    this.screenShake = Math.min(9, this.screenShake + 4);
    if (victim.armor > 0) {
      victim.armor--;
      this.spawnParticles(victim.x, victim.y, "#70a1ff", 12);
      sound.playHit();
      return;
    }

    victim.hp--;
    this.spawnParticles(victim.x, victim.y, "#ff7f50", 12);
    sound.playHit();

    if (victim.hp <= 0) {
      victim.alive = false;
      victim.respawnTimer = 2.6;
      sound.playExplosion();
      this.spawnParticles(victim.x, victim.y, victim.color, 24);
      if (attackerId !== victim.id) {
        const attacker = this.tanks.find((t) => t.id === attackerId);
        if (attacker) {
          attacker.kills++;
          if (wasRicochet) attacker.ricochetKills++;
          attacker.score += wasRicochet ? 300 : 180;
        }
      }
    }
  }

  private respawnTank(tk: TankEntity): void {
    const sp = TANK_SPAWNS[Math.floor(Math.random() * TANK_SPAWNS.length)] ?? [120, 120];
    tk.x = sp[0];
    tk.y = sp[1];
    tk.hp = tk.maxHp;
    tk.armor = 1;
    tk.alive = true;
  }

  private spawnPickup(): void {
    const kinds: PickupKind[] = ["shield", "repair", "rapid", "triple", "ricochet"];
    for (let attempt = 0; attempt < 15; attempt++) {
      const px = 120 + Math.random() * (ARENA_W - 240);
      const py = 100 + Math.random() * (ARENA_H - 200);
      if (!this.collidesWall(px, py, 24)) {
        const kind = kinds[Math.floor(Math.random() * kinds.length)] ?? "repair";
        this.pickups.push({ id: this.nextId++, x: px, y: py, kind, pulse: 0 });
        return;
      }
    }
  }

  private collectPickups(tk: TankEntity): void {
    const idx = this.pickups.findIndex((p) => Math.hypot(p.x - tk.x, p.y - tk.y) <= TANK_RADIUS + 14);
    if (idx === -1) return;
    const pu = this.pickups[idx];
    if (!pu) return;
    this.pickups.splice(idx, 1);
    tk.score += 40;
    switch (pu.kind) {
      case "shield":
        tk.armor = Math.min(2, tk.armor + 1);
        break;
      case "repair":
        tk.hp = Math.min(tk.maxHp, tk.hp + 1);
        break;
      case "rapid":
        tk.rapidTimer = 7;
        break;
      case "triple":
        tk.tripleTimer = 7;
        break;
      case "ricochet":
        tk.ricochetBonusTimer = 8;
        break;
    }
    if (!tk.isBot) sound.playPickup();
    this.spawnParticles(pu.x, pu.y, "#2ed573", 10);
  }

  private updateBot(bot: TankEntity, dt: number, emitTread: boolean): void {
    const target = this.findNearestEnemy(bot);
    bot.aiTurnTimer -= dt;
    if (bot.aiTurnTimer <= 0) {
      bot.aiTurnTimer = this.difficulty === "hard" ? 0.35 : this.difficulty === "medium" ? 0.55 : 0.85;
      if (Math.random() < 0.45) bot.aiStrafeDir = -bot.aiStrafeDir;
    }

    // Evade nearby incoming shells
    let moveX = 0;
    let moveY = 0;
    const threat = this.shells.find(
      (s) => s.ownerId !== bot.id && Math.hypot(s.x - bot.x, s.y - bot.y) < 150
    );
    if (threat) {
      const perpX = -threat.vy;
      const perpY = threat.vx;
      moveX = perpX * bot.aiStrafeDir;
      moveY = perpY * bot.aiStrafeDir;
      if (this.difficulty === "hard") this.triggerDash(bot.id);
    } else if (target) {
      const dx = target.x - bot.x;
      const dy = target.y - bot.y;
      const dist = Math.hypot(dx, dy);
      const aimX = target.x + target.vx * 0.22 - bot.x;
      const aimY = target.y + target.vy * 0.22 - bot.y;
      const desiredTurret = Math.atan2(aimY, aimX);
      const jitter = this.difficulty === "easy" ? 0.24 : this.difficulty === "medium" ? 0.09 : 0.02;
      bot.turretAngle = desiredTurret + (Math.random() - 0.5) * jitter;

      if (dist > 260) {
        moveX = dx;
        moveY = dy;
      } else if (dist < 140) {
        moveX = -dx;
        moveY = -dy;
      } else {
        moveX = -dy * bot.aiStrafeDir;
        moveY = dx * bot.aiStrafeDir;
      }

      if (this.collidesWall(bot.x + Math.sign(moveX) * 28, bot.y + Math.sign(moveY) * 28, TANK_RADIUS)) {
        moveX = -moveY;
        moveY = moveX;
      }

      if (bot.reloadTimer <= 0 && (this.hasLineOfSight(bot.x, bot.y, target.x, target.y) || Math.random() < 0.28)) {
        this.fireTank(bot.id);
      }
    }

    this.moveTank(bot, moveX, moveY, dt, emitTread);
  }

  private findNearestEnemy(self: TankEntity): TankEntity | null {
    let best: TankEntity | null = null;
    let bestDist = 1e9;
    for (const tk of this.tanks) {
      if (!tk.alive || tk.id === self.id) continue;
      const d = Math.hypot(tk.x - self.x, tk.y - self.y);
      if (d < bestDist) {
        bestDist = d;
        best = tk;
      }
    }
    return best;
  }

  public computeSightRay(x: number, y: number, angle: number): Array<[number, number]> {
    const pts: Array<[number, number]> = [[x, y]];
    let rx = x;
    let ry = y;
    let vx = Math.cos(angle);
    let vy = Math.sin(angle);
    let bounced = false;
    const step = 8;

    for (let i = 0; i < 65; i++) {
      const nx = rx + vx * step;
      const ny = ry + vy * step;
      const hit = this.walls.find((w) => nx >= w.x && nx <= w.x + w.w && ny >= w.y && ny <= w.y + w.h);
      if (hit) {
        pts.push([nx, ny]);
        if (hit.destructible || bounced) break;
        bounced = true;
        const ox = Math.min(Math.abs(nx - hit.x), Math.abs(hit.x + hit.w - nx));
        const oy = Math.min(Math.abs(ny - hit.y), Math.abs(hit.y + hit.h - ny));
        if (ox < oy) vx = -vx;
        else vy = -vy;
      } else {
        rx = nx;
        ry = ny;
      }
    }
    pts.push([rx, ry]);
    return pts;
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const steps = 16;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (this.walls.some((w) => px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h)) {
        return false;
      }
    }
    return true;
  }

  private checkMatchEnd(): void {
    const human = this.tanks[0];
    if (!human) return;
    if (this.mode === "elimination") {
      const alive = this.tanks.filter((t) => t.alive);
      if (alive.length <= 1 || !human.alive) {
        this.phase = "roundEnd";
        const winner = alive[0] ?? this.tanks.reduce((a, b) => (b.score > a.score ? b : a));
        if (winner.id === "human") human.score += 250;
        this.onMatchEnd?.({
          won: winner.id === "human",
          winnerName: winner.name,
          score: human.score,
          kills: human.kills,
          ricochetKills: human.ricochetKills
        });
      }
    } else if (this.timeLeft <= 0) {
      this.phase = "roundEnd";
      const winner = this.tanks.reduce((a, b) => (b.score > a.score ? b : a));
      this.onMatchEnd?.({
        won: winner.id === "human",
        winnerName: winner.name,
        score: human.score,
        kills: human.kills,
        ricochetKills: human.ricochetKills
      });
    }
  }

  private spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
        size: 2.5 + Math.random() * 3.5,
        color
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }
}
