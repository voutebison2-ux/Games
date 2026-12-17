import { sound } from "./audio";
import { createBag, getCells, getWallKicks } from "./srs";
import type { ActivePiece, CellValue, Difficulty, GarbagePacket, PieceKind, TargetMode } from "./types";

export const BOARD_COLS = 10;
export const BOARD_VISIBLE_ROWS = 20;
export const BOARD_TOTAL_ROWS = 24; // 4 hidden buffer rows at top (0..3)

export interface ClearEvent {
  lines: number;
  attack: number;
  tSpin: boolean;
  b2b: boolean;
  combo: number;
  perfectClear: boolean;
}

export class TetrisBoard {
  public readonly id: string;
  public readonly name: string;
  public readonly isBot: boolean;
  public grid: CellValue[][];
  public active: ActivePiece | null = null;
  public hold: PieceKind | null = null;
  public holdUsed = false;
  public queue: PieceKind[] = [];
  public incomingGarbage: GarbagePacket[] = [];
  public alive = true;
  public score = 0;
  public lines = 0;
  public level = 1;
  public attackSent = 0;
  public kos = 0;
  public tSpins = 0;
  public combo = -1;
  public b2b = false;
  public lastAttackerId: string | null = null;
  public lockTimer = 0;
  public lockResets = 0;
  public gravityTimer = 0;
  public lastRotated = false;
  public flashRows: number[] = [];
  public flashTimer = 0;
  public calloutText = "";
  public calloutTimer = 0;

  private botThinkTimer = 0;
  private botTargetX = 3;
  private botTargetRot: 0 | 1 | 2 | 3 = 0;

  constructor(id: string, name: string, isBot: boolean) {
    this.id = id;
    this.name = name;
    this.isBot = isBot;
    this.grid = Array.from({ length: BOARD_TOTAL_ROWS }, () => Array<CellValue>(BOARD_COLS).fill(null));
    this.refillQueue();
    this.spawnNext();
  }

  private refillQueue(): void {
    while (this.queue.length < 7) {
      this.queue.push(...createBag());
    }
  }

  public spawnNext(): boolean {
    this.refillQueue();
    const kind = this.queue.shift()!;
    this.active = {
      kind,
      x: kind === "O" ? 3 : 3,
      y: 2,
      rot: 0
    };
    this.holdUsed = false;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastRotated = false;
    if (!this.fits(this.active.kind, this.active.x, this.active.y, this.active.rot)) {
      this.alive = false;
      this.active = null;
      return false;
    }
    if (this.isBot) {
      this.planBotMove();
    }
    return true;
  }

  public fits(kind: PieceKind, x: number, y: number, rot: 0 | 1 | 2 | 3): boolean {
    const cells = getCells(kind, rot);
    for (const [cx, cy] of cells) {
      const gx = x + cx;
      const gy = y + cy;
      if (gx < 0 || gx >= BOARD_COLS || gy >= BOARD_TOTAL_ROWS) return false;
      if (gy >= 0 && this.grid[gy]?.[gx] !== null) return false;
    }
    return true;
  }

  public getGhostY(): number {
    if (!this.active) return 0;
    let gy = this.active.y;
    while (this.fits(this.active.kind, this.active.x, gy + 1, this.active.rot)) {
      gy++;
    }
    return gy;
  }

  public moveHorizontal(dx: number): boolean {
    if (!this.alive || !this.active) return false;
    if (this.fits(this.active.kind, this.active.x + dx, this.active.y, this.active.rot)) {
      this.active.x += dx;
      this.lastRotated = false;
      this.resetLockOnMove();
      if (!this.isBot) sound.playMove();
      return true;
    }
    return false;
  }

  public rotate(dir: 1 | -1 | 2): boolean {
    if (!this.alive || !this.active) return false;
    const from = this.active.rot;
    const to = (((from + dir) % 4 + 4) % 4) as 0 | 1 | 2 | 3;
    const kicks = getWallKicks(this.active.kind, from, to);
    for (const [kx, ky] of kicks) {
      if (this.fits(this.active.kind, this.active.x + kx, this.active.y + ky, to)) {
        this.active.x += kx;
        this.active.y += ky;
        this.active.rot = to;
        this.lastRotated = true;
        this.resetLockOnMove();
        if (!this.isBot) sound.playRotate();
        return true;
      }
    }
    return false;
  }

  public holdPiece(): boolean {
    if (!this.alive || !this.active || this.holdUsed) return false;
    const currentKind = this.active.kind;
    if (this.hold === null) {
      this.hold = currentKind;
      this.spawnNext();
    } else {
      const swap = this.hold;
      this.hold = currentKind;
      this.active = { kind: swap, x: 3, y: 2, rot: 0 };
      this.lockTimer = 0;
      this.lockResets = 0;
      if (this.isBot) this.planBotMove();
    }
    this.holdUsed = true;
    if (!this.isBot) sound.playRotate();
    return true;
  }

  public softDrop(): boolean {
    if (!this.alive || !this.active) return false;
    if (this.fits(this.active.kind, this.active.x, this.active.y + 1, this.active.rot)) {
      this.active.y += 1;
      this.lastRotated = false;
      this.score += 1;
      return true;
    }
    return false;
  }

  public hardDrop(): ClearEvent | null {
    if (!this.alive || !this.active) return null;
    let dropped = 0;
    while (this.fits(this.active.kind, this.active.x, this.active.y + 1, this.active.rot)) {
      this.active.y += 1;
      dropped++;
    }
    this.score += dropped * 2;
    if (!this.isBot) sound.playHardDrop();
    return this.lockActivePiece();
  }

  private resetLockOnMove(): void {
    if (!this.active) return;
    if (!this.fits(this.active.kind, this.active.x, this.active.y + 1, this.active.rot) && this.lockResets < 15) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private detectTSpin(): boolean {
    if (!this.active || this.active.kind !== "T" || !this.lastRotated) return false;
    const cx = this.active.x + 1;
    const cy = this.active.y + 1;
    const corners: Array<[number, number]> = [
      [cx - 1, cy - 1],
      [cx + 1, cy - 1],
      [cx - 1, cy + 1],
      [cx + 1, cy + 1]
    ];
    let occupied = 0;
    for (const [x, y] of corners) {
      if (x < 0 || x >= BOARD_COLS || y >= BOARD_TOTAL_ROWS) {
        occupied++;
      } else if (y >= 0 && this.grid[y]?.[x] !== null) {
        occupied++;
      }
    }
    return occupied >= 3;
  }

  public lockActivePiece(): ClearEvent {
    if (!this.active) {
      return { lines: 0, attack: 0, tSpin: false, b2b: false, combo: 0, perfectClear: false };
    }
    const tSpin = this.detectTSpin();
    const cells = getCells(this.active.kind, this.active.rot);
    for (const [cx, cy] of cells) {
      const gx = this.active.x + cx;
      const gy = this.active.y + cy;
      if (gy >= 0 && gy < BOARD_TOTAL_ROWS && gx >= 0 && gx < BOARD_COLS) {
        const row = this.grid[gy];
        if (row) row[gx] = this.active.kind;
      }
    }
    this.active = null;

    const fullRows: number[] = [];
    for (let y = 0; y < BOARD_TOTAL_ROWS; y++) {
      const row = this.grid[y];
      if (row && row.every((c) => c !== null)) {
        fullRows.push(y);
      }
    }

    const cleared = fullRows.length;
    if (cleared > 0) {
      this.flashRows = fullRows;
      this.flashTimer = 0.16;
      for (const ry of fullRows) {
        this.grid.splice(ry, 1);
        this.grid.unshift(Array<CellValue>(BOARD_COLS).fill(null));
      }
      this.lines += cleared;
      this.level = Math.min(15, 1 + Math.floor(this.lines / 10));
      this.combo++;
    } else {
      this.combo = -1;
    }

    const isPerfectClear =
      cleared > 0 && this.grid.every((row) => row.every((c) => c === null));
    const difficultClear = (tSpin && cleared > 0) || cleared >= 4;
    const b2bTriggered = difficultClear && this.b2b;
    if (cleared > 0) {
      this.b2b = difficultClear;
    }
    if (tSpin && cleared > 0) this.tSpins++;

    let attack = 0;
    if (cleared > 0) {
      if (tSpin) {
        attack = cleared === 1 ? 2 : cleared === 2 ? 4 : 6;
      } else {
        attack = cleared === 1 ? 0 : cleared === 2 ? 1 : cleared === 3 ? 2 : 4;
      }
      if (b2bTriggered) attack += 1;
      if (this.combo >= 1) attack += Math.min(4, Math.floor(this.combo / 2) + 1);
      if (isPerfectClear) attack += 6;

      const basePts = tSpin
        ? [0, 800, 1200, 1600][cleared] ?? 1200
        : [0, 100, 300, 500, 800][cleared] ?? 800;
      this.score += basePts * this.level + (b2bTriggered ? 250 : 0) + (isPerfectClear ? 1500 : 0);
      if (!this.isBot) sound.playClear(cleared);
    }

    // Cancel incoming garbage first before emitting outgoing attack
    let remainingAttack = attack;
    while (remainingAttack > 0 && this.incomingGarbage.length > 0) {
      const first = this.incomingGarbage[0];
      if (!first) break;
      if (first.amount <= remainingAttack) {
        remainingAttack -= first.amount;
        this.incomingGarbage.shift();
      } else {
        first.amount -= remainingAttack;
        remainingAttack = 0;
      }
    }
    this.attackSent += remainingAttack;

    if (cleared === 0) {
      this.applyReadyGarbage();
    }

    if (tSpin && cleared > 0) {
      this.calloutText = "T-SPIN!";
      this.calloutTimer = 1.2;
    } else if (isPerfectClear) {
      this.calloutText = "PERFECT!";
      this.calloutTimer = 1.4;
    } else if (cleared === 4) {
      this.calloutText = "QUAD!";
      this.calloutTimer = 1.1;
    } else if (this.combo >= 2) {
      this.calloutText = `${this.combo}x COMBO`;
      this.calloutTimer = 0.9;
    }

    this.spawnNext();
    return {
      lines: cleared,
      attack: remainingAttack,
      tSpin,
      b2b: b2bTriggered,
      combo: Math.max(0, this.combo),
      perfectClear: isPerfectClear
    };
  }

  public queueGarbage(amount: number, senderId: string): void {
    if (!this.alive || amount <= 0) return;
    this.incomingGarbage.push({ amount, senderId, timer: 2.0 });
    this.lastAttackerId = senderId;
  }

  private applyReadyGarbage(): void {
    let totalToAdd = 0;
    const keep: GarbagePacket[] = [];
    for (const pkt of this.incomingGarbage) {
      if (pkt.timer <= 0) {
        totalToAdd += pkt.amount;
      } else {
        keep.push(pkt);
      }
    }
    this.incomingGarbage = keep;
    if (totalToAdd <= 0) return;

    const linesToPush = Math.min(10, totalToAdd);
    const hole = Math.floor(Math.random() * BOARD_COLS);
    for (let i = 0; i < linesToPush; i++) {
      const topRow = this.grid[0];
      if (topRow && topRow.some((c) => c !== null)) {
        this.alive = false;
      }
      this.grid.shift();
      const gRow: CellValue[] = Array<CellValue>(BOARD_COLS).fill("G");
      gRow[hole] = null;
      this.grid.push(gRow);
    }
    if (!this.isBot) sound.playGarbage();
  }

  public totalIncomingGarbage(): number {
    return this.incomingGarbage.reduce((acc, g) => acc + g.amount, 0);
  }

  public maxStackHeight(): number {
    for (let y = 0; y < BOARD_TOTAL_ROWS; y++) {
      const row = this.grid[y];
      if (row && row.some((c) => c !== null)) {
        return BOARD_TOTAL_ROWS - y;
      }
    }
    return 0;
  }

  public step(dt: number, difficulty: Difficulty): ClearEvent | null {
    if (!this.alive) return null;
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.flashTimer === 0) this.flashRows = [];
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
    }
    for (const pkt of this.incomingGarbage) {
      pkt.timer = Math.max(0, pkt.timer - dt);
    }

    if (!this.active) return null;

    if (this.isBot) {
      return this.stepBot(dt, difficulty);
    }

    const fallInterval = Math.max(0.08, 0.85 - (this.level - 1) * 0.065);
    this.gravityTimer += dt;
    while (this.gravityTimer >= fallInterval) {
      this.gravityTimer -= fallInterval;
      if (this.fits(this.active.kind, this.active.x, this.active.y + 1, this.active.rot)) {
        this.active.y += 1;
        this.lockTimer = 0;
      } else {
        break;
      }
    }

    if (!this.fits(this.active.kind, this.active.x, this.active.y + 1, this.active.rot)) {
      this.lockTimer += dt;
      if (this.lockTimer >= 0.5) {
        return this.lockActivePiece();
      }
    } else {
      this.lockTimer = 0;
    }
    return null;
  }

  private planBotMove(): void {
    if (!this.active) return;
    let bestScore = -1e9;
    let bestX = this.active.x;
    let bestRot: 0 | 1 | 2 | 3 = 0;

    for (let r = 0; r < 4; r++) {
      const rot = r as 0 | 1 | 2 | 3;
      for (let x = -2; x < BOARD_COLS + 1; x++) {
        if (!this.fits(this.active.kind, x, 2, rot)) continue;
        let y = 2;
        while (this.fits(this.active.kind, x, y + 1, rot)) y++;
        const score = this.evaluatePlacement(this.active.kind, x, y, rot);
        if (score > bestScore) {
          bestScore = score;
          bestX = x;
          bestRot = rot;
        }
      }
    }
    this.botTargetX = bestX;
    this.botTargetRot = bestRot;
  }

  private evaluatePlacement(kind: PieceKind, x: number, y: number, rot: 0 | 1 | 2 | 3): number {
    const temp = this.grid.map((row) => [...row]);
    for (const [cx, cy] of getCells(kind, rot)) {
      const gx = x + cx;
      const gy = y + cy;
      if (gy >= 0 && gy < BOARD_TOTAL_ROWS && gx >= 0 && gx < BOARD_COLS) {
        const r = temp[gy];
        if (r) r[gx] = kind;
      }
    }
    let cleared = 0;
    for (let r = 0; r < BOARD_TOTAL_ROWS; r++) {
      if (temp[r]?.every((c) => c !== null)) cleared++;
    }

    const heights = new Array<number>(BOARD_COLS).fill(0);
    let holes = 0;
    for (let c = 0; c < BOARD_COLS; c++) {
      let seenBlock = false;
      for (let r = 0; r < BOARD_TOTAL_ROWS; r++) {
        if (temp[r]?.[c] !== null) {
          if (!seenBlock) {
            heights[c] = BOARD_TOTAL_ROWS - r;
            seenBlock = true;
          }
        } else if (seenBlock) {
          holes++;
        }
      }
    }

    let aggHeight = 0;
    let bumpiness = 0;
    for (let c = 0; c < BOARD_COLS; c++) {
      const h = heights[c] ?? 0;
      aggHeight += h;
      if (c > 0) bumpiness += Math.abs(h - (heights[c - 1] ?? 0));
    }

    return cleared * 1.15 - aggHeight * 0.45 - holes * 0.92 - bumpiness * 0.24;
  }

  private stepBot(dt: number, difficulty: Difficulty): ClearEvent | null {
    if (!this.active) return null;
    this.botThinkTimer -= dt;
    if (this.botThinkTimer > 0) return null;

    const actionDelay = difficulty === "hard" ? 0.09 : difficulty === "medium" ? 0.19 : 0.34;
    this.botThinkTimer = actionDelay;

    if (this.active.rot !== this.botTargetRot) {
      this.rotate(1);
      return null;
    }
    if (this.active.x < this.botTargetX) {
      if (this.moveHorizontal(1)) return null;
    } else if (this.active.x > this.botTargetX) {
      if (this.moveHorizontal(-1)) return null;
    }
    return this.hardDrop();
  }
}

export class BlockClashMatch {
  public boards: TetrisBoard[] = [];
  public phase: "menu" | "playing" | "roundEnd" = "menu";
  public targetMode: TargetMode = "random";
  public mode: "versus" | "marathon" = "versus";
  public difficulty: Difficulty = "medium";
  public onMatchEnd: ((won: boolean, winnerName: string, human: TetrisBoard) => void) | null = null;

  public start(
    playerName: string,
    mode: "versus" | "marathon",
    botsEnabled: boolean,
    botCount: number,
    difficulty: Difficulty
  ): void {
    this.mode = mode;
    this.difficulty = difficulty;
    this.boards = [new TetrisBoard("human", playerName, false)];
    if (mode === "versus" && botsEnabled) {
      const count = Math.max(1, Math.min(5, botCount));
      for (let i = 1; i <= count; i++) {
        this.boards.push(new TetrisBoard(`bot_${i}`, `Bot ${i}`, true));
      }
    }
    this.phase = "playing";
  }

  public getHuman(): TetrisBoard | undefined {
    return this.boards[0];
  }

  public step(dt: number): void {
    if (this.phase !== "playing") return;
    for (const b of this.boards) {
      if (!b.alive) continue;
      const ev = b.step(dt, this.difficulty);
      if (ev && ev.attack > 0 && this.mode === "versus") {
        this.dispatchAttack(b, ev.attack);
      }
    }

    const human = this.boards[0];
    if (!human) return;
    if (this.mode === "marathon") {
      if (!human.alive) {
        this.phase = "roundEnd";
        this.onMatchEnd?.(false, human.name, human);
      }
      return;
    }

    const alive = this.boards.filter((b) => b.alive);
    if (!human.alive || alive.length <= 1) {
      this.phase = "roundEnd";
      const winner = alive[0] ?? human;
      const won = human.alive && alive.length <= 1;
      this.onMatchEnd?.(won, winner.name, human);
    }
  }

  public dispatchAttack(sender: TetrisBoard, amount: number): void {
    const candidates = this.boards.filter((b) => b.alive && b.id !== sender.id);
    if (candidates.length === 0) return;

    let target = candidates[0]!;
    if (sender.isBot || this.targetMode === "random") {
      target = candidates[Math.floor(Math.random() * candidates.length)]!;
    } else if (this.targetMode === "lowest") {
      target = candidates.reduce((best, cur) => (cur.maxStackHeight() > best.maxStackHeight() ? cur : best));
    } else if (this.targetMode === "ko") {
      target = candidates.reduce((best, cur) => (cur.kos > best.kos ? cur : best));
    } else if (this.targetMode === "attackers") {
      const attacker = candidates.find((c) => c.id === sender.lastAttackerId);
      if (attacker) target = attacker;
    }

    const wasAlive = target.alive;
    target.queueGarbage(amount, sender.id);
    if (wasAlive && !target.alive) {
      sender.kos++;
      sender.score += 500;
    }
  }
}
