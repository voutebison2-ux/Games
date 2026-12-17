import { sound } from "./audio";
import type {
  ArenaId,
  BombEntity,
  BomberPlayer,
  Difficulty,
  FlameCell,
  MatchPhase,
  Particle,
  PowerUpEntity,
  PowerUpType,
  TileType
} from "./types";

export const GRID_W = 13;
export const GRID_H = 11;

const PLAYER_COLORS = ["#00a8ff", "#ff4757", "#2ed573", "#ffa502"];
const SPAWNS: Array<[number, number]> = [
  [1, 1],
  [GRID_W - 2, GRID_H - 2],
  [GRID_W - 2, 1],
  [1, GRID_H - 2]
];

export interface MatchResult {
  won: boolean;
  draw: boolean;
  winnerName: string;
  score: number;
  kills: number;
  cratesBroken: number;
}

export class BomberEngine {
  public grid: TileType[][] = [];
  public players: BomberPlayer[] = [];
  public bombs: BombEntity[] = [];
  public flames: FlameCell[] = [];
  public powerUps: PowerUpEntity[] = [];
  public particles: Particle[] = [];
  public arena: ArenaId = "citadel";
  public phase: MatchPhase = "menu";
  public countdown = 0;
  public elapsed = 0;
  public suddenDeathIndex = 0;
  public suddenDeathTimer = 0;
  public screenShake = 0;
  public cratesBrokenByHuman = 0;
  public onMatchEnd: ((res: MatchResult) => void) | null = null;

  private nextId = 1;
  private spiralOrder: Array<[number, number]> = [];
  private difficulty: Difficulty = "medium";

  constructor() {
    this.buildGrid("citadel");
  }

  private buildSpiral(): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    let left = 0;
    let right = GRID_W - 1;
    let top = 0;
    let bottom = GRID_H - 1;
    while (left <= right && top <= bottom) {
      for (let x = left; x <= right; x++) out.push([x, top]);
      top++;
      for (let y = top; y <= bottom; y++) out.push([right, y]);
      right--;
      if (top <= bottom) {
        for (let x = right; x >= left; x--) out.push([x, bottom]);
        bottom--;
      }
      if (left <= right) {
        for (let y = bottom; y >= top; y--) out.push([left, y]);
        left++;
      }
    }
    return out.filter(([x, y]) => x > 0 && x < GRID_W - 1 && y > 0 && y < GRID_H - 1);
  }

  public buildGrid(arena: ArenaId): void {
    this.arena = arena;
    this.grid = [];
    for (let y = 0; y < GRID_H; y++) {
      const row: TileType[] = [];
      for (let x = 0; x < GRID_W; x++) {
        const isBorder = x === 0 || y === 0 || x === GRID_W - 1 || y === GRID_H - 1;
        const isPillar =
          arena === "citadel"
            ? x % 2 === 0 && y % 2 === 0
            : arena === "crossfire"
              ? (x % 2 === 0 && y % 2 === 0) && !(x === 6 && y === 4) && !(x === 6 && y === 6)
              : x % 2 === 0 && y % 2 === 0 && (x + y) % 4 === 0;
        if (isBorder || isPillar) {
          row.push(1);
        } else {
          row.push(0);
        }
      }
      this.grid.push(row);
    }

    const safeSet = new Set<string>();
    for (const [sx, sy] of SPAWNS) {
      safeSet.add(`${sx},${sy}`);
      safeSet.add(`${sx + (sx === 1 ? 1 : -1)},${sy}`);
      safeSet.add(`${sx},${sy + (sy === 1 ? 1 : -1)}`);
    }

    const crateChance = arena === "crossfire" ? 0.56 : arena === "foundry" ? 0.72 : 0.65;
    for (let y = 1; y < GRID_H - 1; y++) {
      const row = this.grid[y];
      if (!row) continue;
      for (let x = 1; x < GRID_W - 1; x++) {
        if (row[x] === 0 && !safeSet.has(`${x},${y}`) && Math.random() < crateChance) {
          row[x] = 2;
        }
      }
    }
    this.spiralOrder = this.buildSpiral();
  }

  public startMatch(
    playerName: string,
    arena: ArenaId,
    botsEnabled: boolean,
    botCount: number,
    difficulty: Difficulty
  ): void {
    this.difficulty = difficulty;
    this.buildGrid(arena);
    this.bombs = [];
    this.flames = [];
    this.powerUps = [];
    this.particles = [];
    this.elapsed = 0;
    this.suddenDeathIndex = 0;
    this.suddenDeathTimer = 0;
    this.screenShake = 0;
    this.cratesBrokenByHuman = 0;
    this.countdown = 1.6;
    this.phase = "countdown";

    const totalBots = botsEnabled ? Math.max(1, Math.min(3, botCount)) : 1;
    const totalPlayers = 1 + totalBots;
    this.players = [];
    for (let i = 0; i < totalPlayers; i++) {
      const sp = SPAWNS[i] ?? [1, 1];
      this.players.push({
        id: i === 0 ? "human" : `bot_${i}`,
        name: i === 0 ? playerName : `Bot ${i}`,
        isBot: i > 0,
        color: PLAYER_COLORS[i % PLAYER_COLORS.length] ?? "#00a8ff",
        x: sp[0] + 0.5,
        y: sp[1] + 0.5,
        alive: true,
        maxBombs: 1,
        activeBombs: 0,
        flameRange: 2,
        speed: 3.85,
        hasShield: false,
        hasKick: false,
        invulnTimer: 0,
        kills: 0,
        score: 0,
        facingX: 0,
        facingY: 1,
        aiGoalX: sp[0],
        aiGoalY: sp[1],
        aiThinkTimer: 0
      });
    }
  }

  private tileAt(gx: number, gy: number): TileType {
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return 1;
    return this.grid[gy]?.[gx] ?? 1;
  }

  private bombAt(gx: number, gy: number): BombEntity | undefined {
    return this.bombs.find((b) => Math.round(b.x - 0.5) === gx && Math.round(b.y - 0.5) === gy);
  }

  private isWalkableFor(player: BomberPlayer, gx: number, gy: number, allowOwnStandingBomb = false): boolean {
    if (this.tileAt(gx, gy) !== 0) return false;
    const bomb = this.bombAt(gx, gy);
    if (!bomb) return true;
    if (allowOwnStandingBomb) {
      const pgx = Math.floor(player.x);
      const pgy = Math.floor(player.y);
      if (pgx === gx && pgy === gy) return true;
    }
    return false;
  }

  public placeBomb(playerId: string): boolean {
    if (this.phase !== "playing") return false;
    const p = this.players.find((pl) => pl.id === playerId && pl.alive);
    if (!p || p.activeBombs >= p.maxBombs) return false;
    const gx = Math.floor(p.x);
    const gy = Math.floor(p.y);
    if (this.tileAt(gx, gy) !== 0 || this.bombAt(gx, gy)) return false;

    p.activeBombs++;
    this.bombs.push({
      id: this.nextId++,
      ownerId: p.id,
      gx,
      gy,
      x: gx + 0.5,
      y: gy + 0.5,
      vx: 0,
      vy: 0,
      range: p.flameRange,
      fuse: 2.2,
      maxFuse: 2.2,
      sliding: false
    });
    sound.playPlace();
    return true;
  }

  public kickAdjacentBomb(playerId: string): boolean {
    if (this.phase !== "playing") return false;
    const p = this.players.find((pl) => pl.id === playerId && pl.alive && pl.hasKick);
    if (!p) return false;
    const gx = Math.floor(p.x);
    const gy = Math.floor(p.y);
    const tx = gx + p.facingX;
    const ty = gy + p.facingY;
    const bomb = this.bombAt(tx, ty);
    if (!bomb || bomb.sliding) return false;
    bomb.vx = p.facingX * 7.5;
    bomb.vy = p.facingY * 7.5;
    bomb.sliding = true;
    sound.playPlace();
    return true;
  }

  public update(dt: number, inputX: number, inputY: number): void {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    this.screenShake = Math.max(0, this.screenShake - clampedDt * 24);
    this.updateParticles(clampedDt);

    if (this.phase === "menu" || this.phase === "roundEnd") return;
    if (this.phase === "countdown") {
      this.countdown -= clampedDt;
      if (this.countdown <= 0) {
        this.phase = "playing";
      }
      return;
    }

    this.elapsed += clampedDt;
    if (this.elapsed >= 75) {
      this.suddenDeathTimer += clampedDt;
      if (this.suddenDeathTimer >= 1.2 && this.suddenDeathIndex < this.spiralOrder.length) {
        this.suddenDeathTimer = 0;
        const cell = this.spiralOrder[this.suddenDeathIndex++];
        if (cell) {
          const [sx, sy] = cell;
          const row = this.grid[sy];
          if (row) {
            row[sx] = 1;
          }
          for (const pl of this.players) {
            if (pl.alive && Math.floor(pl.x) === sx && Math.floor(pl.y) === sy) {
              this.killPlayer(pl, "sudden_death");
            }
          }
          this.powerUps = this.powerUps.filter((pu) => !(pu.gx === sx && pu.gy === sy));
          this.spawnExplosionParticles(sx + 0.5, sy + 0.5, "#9898a2", 6);
        }
      }
    }

    for (const p of this.players) {
      if (!p.alive) continue;
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - clampedDt);
      if (!p.isBot) {
        this.movePlayer(p, inputX, inputY, clampedDt);
      } else {
        this.updateBot(p, clampedDt);
      }
      this.collectPowerUps(p);
    }

    this.updateBombs(clampedDt);
    this.updateFlames(clampedDt);
    this.checkRoundEnd();
  }

  private movePlayer(p: BomberPlayer, dx: number, dy: number, dt: number): void {
    if (dx === 0 && dy === 0) return;
    const len = Math.hypot(dx, dy);
    const nx = dx / len;
    const ny = dy / len;
    if (Math.abs(nx) >= Math.abs(ny)) {
      p.facingX = nx > 0 ? 1 : -1;
      p.facingY = 0;
    } else {
      p.facingX = 0;
      p.facingY = ny > 0 ? 1 : -1;
    }

    const step = p.speed * dt;
    const radius = 0.34;

    const tryMoveX = (mx: number): void => {
      const nextX = p.x + mx;
      const curGx = Math.floor(p.x);
      const curGy = Math.floor(p.y);
      const targetGx = Math.floor(nextX + (mx > 0 ? radius : -radius));
      if (targetGx === curGx) {
        p.x = nextX;
        return;
      }
      const topGy = Math.floor(p.y - radius * 0.72);
      const botGy = Math.floor(p.y + radius * 0.72);
      if (this.isWalkableFor(p, targetGx, topGy, true) && this.isWalkableFor(p, targetGx, botGy, true)) {
        p.x = nextX;
      } else if (p.hasKick) {
        const b = this.bombAt(targetGx, curGy);
        if (b && !b.sliding) {
          b.vx = Math.sign(mx) * 7.5;
          b.vy = 0;
          b.sliding = true;
        }
      } else {
        // Corner assist centering
        const centerGy = curGy + 0.5;
        if (this.isWalkableFor(p, targetGx, curGy, true) && Math.abs(p.y - centerGy) < 0.38) {
          p.y += Math.sign(centerGy - p.y) * Math.min(Math.abs(centerGy - p.y), step * 0.9);
        }
      }
    };

    const tryMoveY = (my: number): void => {
      const nextY = p.y + my;
      const curGx = Math.floor(p.x);
      const curGy = Math.floor(p.y);
      const targetGy = Math.floor(nextY + (my > 0 ? radius : -radius));
      if (targetGy === curGy) {
        p.y = nextY;
        return;
      }
      const leftGx = Math.floor(p.x - radius * 0.72);
      const rightGx = Math.floor(p.x + radius * 0.72);
      if (this.isWalkableFor(p, leftGx, targetGy, true) && this.isWalkableFor(p, rightGx, targetGy, true)) {
        p.y = nextY;
      } else if (p.hasKick) {
        const b = this.bombAt(curGx, targetGy);
        if (b && !b.sliding) {
          b.vx = 0;
          b.vy = Math.sign(my) * 7.5;
          b.sliding = true;
        }
      } else {
        const centerGx = curGx + 0.5;
        if (this.isWalkableFor(p, curGx, targetGy, true) && Math.abs(p.x - centerGx) < 0.38) {
          p.x += Math.sign(centerGx - p.x) * Math.min(Math.abs(centerGx - p.x), step * 0.9);
        }
      }
    };

    if (nx !== 0) tryMoveX(nx * step);
    if (ny !== 0) tryMoveY(ny * step);
  }

  private collectPowerUps(p: BomberPlayer): void {
    const gx = Math.floor(p.x);
    const gy = Math.floor(p.y);
    const idx = this.powerUps.findIndex((pu) => pu.gx === gx && pu.gy === gy);
    if (idx === -1) return;
    const pu = this.powerUps[idx];
    if (!pu) return;
    this.powerUps.splice(idx, 1);
    p.score += 35;
    switch (pu.kind) {
      case "bomb":
        p.maxBombs = Math.min(5, p.maxBombs + 1);
        break;
      case "flame":
        p.flameRange = Math.min(6, p.flameRange + 1);
        break;
      case "speed":
        p.speed = Math.min(6.1, p.speed + 0.45);
        break;
      case "shield":
        p.hasShield = true;
        break;
      case "kick":
        p.hasKick = true;
        break;
    }
    if (!p.isBot) sound.playPickup();
    this.spawnExplosionParticles(gx + 0.5, gy + 0.5, "#ffd32a", 8);
  }

  private updateBombs(dt: number): void {
    for (const b of this.bombs) {
      if (b.sliding) {
        const nextX = b.x + b.vx * dt;
        const nextY = b.y + b.vy * dt;
        const checkGx = Math.floor(nextX + Math.sign(b.vx) * 0.42);
        const checkGy = Math.floor(nextY + Math.sign(b.vy) * 0.42);
        const blockedByPlayer = this.players.some(
          (pl) => pl.alive && Math.floor(pl.x) === checkGx && Math.floor(pl.y) === checkGy
        );
        const otherBomb = this.bombs.find(
          (ob) => ob.id !== b.id && Math.round(ob.x - 0.5) === checkGx && Math.round(ob.y - 0.5) === checkGy
        );
        if (this.tileAt(checkGx, checkGy) !== 0 || blockedByPlayer || otherBomb) {
          b.x = Math.floor(b.x) + 0.5;
          b.y = Math.floor(b.y) + 0.5;
          b.vx = 0;
          b.vy = 0;
          b.sliding = false;
        } else {
          b.x = nextX;
          b.y = nextY;
        }
        b.gx = Math.floor(b.x);
        b.gy = Math.floor(b.y);
      }
      b.fuse -= dt;
    }

    const toDetonate = this.bombs.filter((b) => b.fuse <= 0);
    for (const bomb of toDetonate) {
      if (this.bombs.some((b) => b.id === bomb.id)) {
        this.detonateBomb(bomb);
      }
    }
  }

  private detonateBomb(bomb: BombEntity): void {
    const idx = this.bombs.findIndex((b) => b.id === bomb.id);
    if (idx === -1) return;
    this.bombs.splice(idx, 1);
    const owner = this.players.find((p) => p.id === bomb.ownerId);
    if (owner) owner.activeBombs = Math.max(0, owner.activeBombs - 1);

    const cx = Math.floor(bomb.x);
    const cy = Math.floor(bomb.y);
    this.screenShake = Math.min(10, this.screenShake + 4.5);
    sound.playExplode();
    this.addFlame(cx, cy, bomb.ownerId);
    this.spawnExplosionParticles(cx + 0.5, cy + 0.5, "#ff7f50", 14);

    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dx, dy] of dirs) {
      for (let dist = 1; dist <= bomb.range; dist++) {
        const tx = cx + dx * dist;
        const ty = cy + dy * dist;
        const tile = this.tileAt(tx, ty);
        if (tile === 1) break;
        if (tile === 2) {
          const row = this.grid[ty];
          if (row) row[tx] = 0;
          this.addFlame(tx, ty, bomb.ownerId);
          this.spawnExplosionParticles(tx + 0.5, ty + 0.5, "#e67e22", 10);
          if (owner) {
            owner.score += 20;
            if (!owner.isBot) this.cratesBrokenByHuman++;
          }
          this.maybeSpawnPowerUp(tx, ty);
          break;
        }
        this.addFlame(tx, ty, bomb.ownerId);
        // Chain-detonate other bombs in the blast path
        const hitBomb = this.bombs.find((b) => Math.floor(b.x) === tx && Math.floor(b.y) === ty);
        if (hitBomb) {
          hitBomb.fuse = 0;
          this.detonateBomb(hitBomb);
        }
        // Destroy exposed power-up
        this.powerUps = this.powerUps.filter((pu) => !(pu.gx === tx && pu.gy === ty));
      }
    }
  }

  private addFlame(gx: number, gy: number, ownerId: string): void {
    const existing = this.flames.find((f) => f.gx === gx && f.gy === gy);
    if (existing) {
      existing.timer = 0.48;
      existing.ownerId = ownerId;
    } else {
      this.flames.push({ gx, gy, timer: 0.48, maxTimer: 0.48, ownerId });
    }
  }

  private maybeSpawnPowerUp(gx: number, gy: number): void {
    if (Math.random() > 0.38) return;
    const roll = Math.random();
    const kind: PowerUpType =
      roll < 0.3 ? "bomb" : roll < 0.6 ? "flame" : roll < 0.8 ? "speed" : roll < 0.91 ? "kick" : "shield";
    this.powerUps.push({ id: this.nextId++, gx, gy, kind, bobPhase: Math.random() * Math.PI * 2 });
  }

  private updateFlames(dt: number): void {
    for (const f of this.flames) {
      f.timer -= dt;
      for (const p of this.players) {
        if (!p.alive || p.invulnTimer > 0) continue;
        if (Math.floor(p.x) === f.gx && Math.floor(p.y) === f.gy) {
          if (p.hasShield) {
            p.hasShield = false;
            p.invulnTimer = 1.4;
            this.spawnExplosionParticles(p.x, p.y, "#70a1ff", 12);
          } else {
            this.killPlayer(p, f.ownerId);
          }
        }
      }
    }
    this.flames = this.flames.filter((f) => f.timer > 0);
    for (const pu of this.powerUps) {
      pu.bobPhase += dt * 4.2;
    }
  }

  private killPlayer(victim: BomberPlayer, attackerId: string): void {
    if (!victim.alive) return;
    victim.alive = false;
    sound.playEliminate();
    this.spawnExplosionParticles(victim.x, victim.y, victim.color, 22);
    if (attackerId !== victim.id) {
      const attacker = this.players.find((p) => p.id === attackerId);
      if (attacker) {
        attacker.kills++;
        attacker.score += 180;
      }
    }
  }

  private checkRoundEnd(): void {
    const alive = this.players.filter((p) => p.alive);
    if (alive.length > 1) return;
    this.phase = "roundEnd";
    const human = this.players[0];
    const winner = alive[0];
    if (winner && winner.id === "human") {
      winner.score += 250;
    }
    const won = Boolean(winner && winner.id === "human");
    const draw = alive.length === 0;
    this.onMatchEnd?.({
      won,
      draw,
      winnerName: winner ? winner.name : "-",
      score: human ? human.score : 0,
      kills: human ? human.kills : 0,
      cratesBroken: this.cratesBrokenByHuman
    });
  }

  private computeDangerGrid(): boolean[][] {
    const danger: boolean[][] = Array.from({ length: GRID_H }, () => Array<boolean>(GRID_W).fill(false));
    for (const f of this.flames) {
      const row = danger[f.gy];
      if (row) row[f.gx] = true;
    }
    for (const b of this.bombs) {
      const cx = Math.floor(b.x);
      const cy = Math.floor(b.y);
      const crow = danger[cy];
      if (crow) crow[cx] = true;
      const dirs: Array<[number, number]> = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      for (const [dx, dy] of dirs) {
        for (let d = 1; d <= b.range; d++) {
          const tx = cx + dx * d;
          const ty = cy + dy * d;
          const tile = this.tileAt(tx, ty);
          if (tile === 1) break;
          const r = danger[ty];
          if (r) r[tx] = true;
          if (tile === 2) break;
        }
      }
    }
    return danger;
  }

  private updateBot(bot: BomberPlayer, dt: number): void {
    bot.aiThinkTimer -= dt;
    const gx = Math.floor(bot.x);
    const gy = Math.floor(bot.y);
    const danger = this.computeDangerGrid();
    const inDanger = Boolean(danger[gy]?.[gx]);

    if (bot.aiThinkTimer <= 0 || inDanger || (gx === bot.aiGoalX && gy === bot.aiGoalY)) {
      bot.aiThinkTimer = this.difficulty === "hard" ? 0.14 : this.difficulty === "medium" ? 0.24 : 0.42;
      const plan = this.findBotNextTile(bot, gx, gy, danger, inDanger);
      bot.aiGoalX = plan.nextX;
      bot.aiGoalY = plan.nextY;

      if (plan.placeBomb && !inDanger) {
        this.placeBomb(bot.id);
      }
    }

    const tx = bot.aiGoalX + 0.5;
    const ty = bot.aiGoalY + 0.5;
    const dx = tx - bot.x;
    const dy = ty - bot.y;
    if (Math.hypot(dx, dy) > 0.06) {
      this.movePlayer(bot, dx, dy, dt);
    }
  }

  private findBotNextTile(
    bot: BomberPlayer,
    sx: number,
    sy: number,
    danger: boolean[][],
    currentlyInDanger: boolean
  ): { nextX: number; nextY: number; placeBomb: boolean } {
    interface Node {
      x: number;
      y: number;
      firstX: number;
      firstY: number;
      dist: number;
    }

    const visited = new Set<string>([`${sx},${sy}`]);
    const queue: Node[] = [{ x: sx, y: sy, firstX: sx, firstY: sy, dist: 0 }];
    let safeFallback: Node | null = null;
    let targetMove: Node | null = null;

    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    const hasAdjacentTarget = (x: number, y: number): boolean => {
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (this.tileAt(nx, ny) === 2) return true;
        if (
          this.players.some(
            (p) => p.alive && p.id !== bot.id && Math.abs(Math.floor(p.x) - nx) + Math.abs(Math.floor(p.y) - ny) <= 1
          )
        ) {
          return true;
        }
      }
      return false;
    };

    while (queue.length > 0) {
      const cur = queue.shift();
      if (!cur) break;

      const isSafe = !danger[cur.y]?.[cur.x];
      if (currentlyInDanger && isSafe && !safeFallback) {
        safeFallback = cur;
        break;
      }
      if (!currentlyInDanger && isSafe && cur.dist > 0) {
        const hasPowerUp = this.powerUps.some((pu) => pu.gx === cur.x && pu.gy === cur.y);
        if (hasPowerUp || hasAdjacentTarget(cur.x, cur.y)) {
          targetMove = cur;
          break;
        }
        if (!safeFallback) safeFallback = cur;
      }

      if (cur.dist >= 7) continue;

      const shuffled = [...dirs].sort(() => Math.random() - 0.5);
      for (const [dx, dy] of shuffled) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (!this.isWalkableFor(bot, nx, ny, false)) continue;
        if (!currentlyInDanger && danger[ny]?.[nx]) continue;
        visited.add(key);
        queue.push({
          x: nx,
          y: ny,
          firstX: cur.dist === 0 ? nx : cur.firstX,
          firstY: cur.dist === 0 ? ny : cur.firstY,
          dist: cur.dist + 1
        });
      }
    }

    const chosen = safeFallback ?? targetMove;
    const canBombNow =
      !currentlyInDanger &&
      bot.activeBombs < bot.maxBombs &&
      hasAdjacentTarget(sx, sy) &&
      (this.difficulty !== "easy" || Math.random() < 0.55);

    if (canBombNow && this.hasEscapeRouteAfterBomb(bot, sx, sy, bot.flameRange, danger)) {
      return { nextX: sx, nextY: sy, placeBomb: true };
    }

    if (chosen) {
      return { nextX: chosen.firstX, nextY: chosen.firstY, placeBomb: false };
    }
    return { nextX: sx, nextY: sy, placeBomb: false };
  }

  private hasEscapeRouteAfterBomb(
    bot: BomberPlayer,
    bx: number,
    by: number,
    range: number,
    existingDanger: boolean[][]
  ): boolean {
    const simDanger = existingDanger.map((row) => [...row]);
    const crow = simDanger[by];
    if (crow) crow[bx] = true;
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dx, dy] of dirs) {
      for (let d = 1; d <= range; d++) {
        const tx = bx + dx * d;
        const ty = by + dy * d;
        const t = this.tileAt(tx, ty);
        if (t === 1) break;
        const r = simDanger[ty];
        if (r) r[tx] = true;
        if (t === 2) break;
      }
    }

    const visited = new Set<string>([`${bx},${by}`]);
    const q: Array<[number, number, number]> = [[bx, by, 0]];
    while (q.length > 0) {
      const item = q.shift();
      if (!item) break;
      const [cx, cy, dist] = item;
      if (!simDanger[cy]?.[cx]) return true;
      if (dist >= 4) continue;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (!this.isWalkableFor(bot, nx, ny, false)) continue;
        visited.add(key);
        q.push([nx, ny, dist + 1]);
      }
    }
    return false;
  }

  private spawnExplosionParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 4.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        size: 0.08 + Math.random() * 0.1,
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
