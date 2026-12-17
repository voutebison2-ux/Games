import { BOARD_COLS, BOARD_TOTAL_ROWS, BOARD_VISIBLE_ROWS, BlockClashMatch, TetrisBoard } from "./board";
import { t } from "./i18n";
import { PIECE_COLORS, getCells } from "./srs";
import type { Lang, PieceKind, ThemePalette } from "./types";

export class BlockClashRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unsupported");
    this.ctx = ctx;
  }

  public resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  }

  public render(match: BlockClashMatch, theme: ThemePalette, lang: Lang): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const isDark = theme.mode === "dark";

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    const human = match.getHuman();
    if (!human) {
      ctx.restore();
      return;
    }

    const topPad = Math.max(58, h * 0.1);
    const botPad = Math.max(46, h * 0.08);
    const availH = Math.max(200, h - topPad - botPad);
    const cell = Math.floor(Math.min((w * 0.34) / BOARD_COLS, availH / BOARD_VISIBLE_ROWS));
    const boardW = cell * BOARD_COLS;
    const boardH = cell * BOARD_VISIBLE_ROWS;
    const hasRivals = match.boards.length > 1;
    const bx = Math.floor(hasRivals ? w * 0.36 - boardW / 2 : (w - boardW) / 2);
    const by = Math.floor(topPad + (availH - boardH) / 2);

    // Hold box (left of main board)
    const sideW = Math.max(76, Math.floor(cell * 3.6));
    this.drawMiniBox(ctx, bx - sideW - 14, by, sideW, sideW, t(lang, "holdLabel"), human.hold, theme, cell * 0.65);

    // Main board
    this.drawMainBoard(ctx, human, bx, by, cell, theme);

    // Next queue (right of main board)
    const nextX = bx + boardW + 14;
    this.drawNextQueue(ctx, nextX, by, sideW, t(lang, "nextLabel"), human.queue.slice(0, 4), theme, cell * 0.62);

    // Rival mini boards
    const rivals = match.boards.slice(1);
    if (rivals.length > 0) {
      const rivalStartX = nextX + sideW + 24;
      const availRivalW = Math.max(180, w - rivalStartX - 24);
      const cols = rivals.length <= 2 ? rivals.length : rivals.length <= 4 ? 2 : 3;
      const rows = Math.ceil(rivals.length / cols);
      const miniCell = Math.max(
        5,
        Math.floor(Math.min((availRivalW / cols - 18) / BOARD_COLS, (availH / rows - 34) / BOARD_VISIBLE_ROWS))
      );
      const miniW = miniCell * BOARD_COLS;
      const miniH = miniCell * BOARD_VISIBLE_ROWS;

      rivals.forEach((rb, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const rx = rivalStartX + col * (miniW + 18);
        const ry = by + row * (miniH + 34);
        this.drawRivalBoard(ctx, rb, rx, ry, miniCell, theme, isDark, t(lang, "koLabel"));
      });
    }

    ctx.restore();
  }

  private drawMainBoard(
    ctx: CanvasRenderingContext2D,
    board: TetrisBoard,
    bx: number,
    by: number,
    cell: number,
    theme: ThemePalette
  ): void {
    const isDark = theme.mode === "dark";
    const bw = cell * BOARD_COLS;
    const bh = cell * BOARD_VISIBLE_ROWS;

    // Incoming garbage bar on left edge
    const incoming = board.totalIncomingGarbage();
    ctx.fillStyle = isDark ? "#1a1d26" : "#dde2eb";
    ctx.fillRect(bx - 10, by, 6, bh);
    if (incoming > 0) {
      const gh = Math.min(bh, incoming * cell);
      ctx.fillStyle = "#ff4757";
      ctx.fillRect(bx - 10, by + bh - gh, 6, gh);
    }

    ctx.fillStyle = isDark ? "#15171e" : "#eef2f7";
    ctx.fillRect(bx, by, bw, bh);

    // Subtle grid lines
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= BOARD_COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(bx + x * cell, by);
      ctx.lineTo(bx + x * cell, by + bh);
      ctx.stroke();
    }
    for (let y = 0; y <= BOARD_VISIBLE_ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(bx, by + y * cell);
      ctx.lineTo(bx + bw, by + y * cell);
      ctx.stroke();
    }

    const startRow = BOARD_TOTAL_ROWS - BOARD_VISIBLE_ROWS;
    for (let y = startRow; y < BOARD_TOTAL_ROWS; y++) {
      const row = board.grid[y];
      if (!row) continue;
      const vy = y - startRow;
      for (let x = 0; x < BOARD_COLS; x++) {
        const val = row[x];
        if (val) {
          this.drawBlock(ctx, bx + x * cell, by + vy * cell, cell, PIECE_COLORS[val], 1);
        }
      }
    }

    // Ghost & active piece
    if (board.active && board.alive) {
      const ghostY = board.getGhostY();
      const cells = getCells(board.active.kind, board.active.rot);
      const col = PIECE_COLORS[board.active.kind];
      for (const [cx, cy] of cells) {
        const gx = board.active.x + cx;
        const gy = ghostY + cy - startRow;
        if (gy >= 0 && gy < BOARD_VISIBLE_ROWS) {
          this.drawBlock(ctx, bx + gx * cell, by + gy * cell, cell, col, 0.24);
        }
      }
      for (const [cx, cy] of cells) {
        const px = board.active.x + cx;
        const py = board.active.y + cy - startRow;
        if (py >= 0 && py < BOARD_VISIBLE_ROWS) {
          this.drawBlock(ctx, bx + px * cell, by + py * cell, cell, col, 1);
        }
      }
    }

    // Line flash
    if (board.flashTimer > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      for (const ry of board.flashRows) {
        const vy = ry - startRow;
        if (vy >= 0 && vy < BOARD_VISIBLE_ROWS) {
          ctx.fillRect(bx, by + vy * cell, bw, cell);
        }
      }
    }

    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);

    if (board.calloutTimer > 0 && board.calloutText) {
      ctx.fillStyle = theme.accent;
      ctx.font = `900 ${Math.max(15, Math.floor(cell * 0.72))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(board.calloutText, bx + bw / 2, by + bh * 0.22);
    }
  }

  private drawRivalBoard(
    ctx: CanvasRenderingContext2D,
    board: TetrisBoard,
    rx: number,
    ry: number,
    cell: number,
    theme: ThemePalette,
    isDark: boolean,
    koLabel: string
  ): void {
    const bw = cell * BOARD_COLS;
    const bh = cell * BOARD_VISIBLE_ROWS;
    ctx.fillStyle = isDark ? "#171922" : "#e8ecf4";
    ctx.fillRect(rx, ry, bw, bh);

    const startRow = BOARD_TOTAL_ROWS - BOARD_VISIBLE_ROWS;
    for (let y = startRow; y < BOARD_TOTAL_ROWS; y++) {
      const row = board.grid[y];
      if (!row) continue;
      const vy = y - startRow;
      for (let x = 0; x < BOARD_COLS; x++) {
        const val = row[x];
        if (val) {
          ctx.fillStyle = PIECE_COLORS[val];
          ctx.fillRect(rx + x * cell, ry + vy * cell, Math.max(1, cell - 0.5), Math.max(1, cell - 0.5));
        }
      }
    }

    if (!board.alive) {
      ctx.fillStyle = "rgba(0,0,0,0.58)";
      ctx.fillRect(rx, ry, bw, bh);
      ctx.fillStyle = "#ff4757";
      ctx.font = `900 ${Math.max(12, Math.floor(bw * 0.26))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(koLabel, rx + bw / 2, ry + bh / 2);
    }

    ctx.strokeStyle = board.alive ? theme.border : "#ff4757";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx, ry, bw, bh);

    ctx.fillStyle = theme.text;
    ctx.font = `700 11px Inter, system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`${board.name} • ${board.score}`, rx, ry + bh + 14);
  }

  private drawMiniBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    piece: PieceKind | null,
    theme: ThemePalette,
    cellSize: number
  ): void {
    ctx.fillStyle = theme.card;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = theme.muted;
    ctx.font = "800 10px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, x + w / 2, y + 14);

    if (piece) {
      this.drawPreviewPiece(ctx, piece, x + w / 2, y + h / 2 + 6, cellSize);
    }
  }

  private drawNextQueue(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    title: string,
    pieces: PieceKind[],
    theme: ThemePalette,
    cellSize: number
  ): void {
    const itemH = Math.max(48, Math.floor(cellSize * 2.8));
    const totalH = 24 + pieces.length * itemH;
    ctx.fillStyle = theme.card;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, totalH);
    ctx.strokeRect(x, y, w, totalH);

    ctx.fillStyle = theme.muted;
    ctx.font = "800 10px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, x + w / 2, y + 14);

    pieces.forEach((p, idx) => {
      this.drawPreviewPiece(ctx, p, x + w / 2, y + 26 + idx * itemH + itemH / 2, cellSize);
    });
  }

  private drawPreviewPiece(
    ctx: CanvasRenderingContext2D,
    kind: PieceKind,
    cx: number,
    cy: number,
    cell: number
  ): void {
    const cells = getCells(kind, 0);
    let minX = 99;
    let maxX = -99;
    let minY = 99;
    let maxY = -99;
    for (const [x, y] of cells) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const pw = (maxX - minX + 1) * cell;
    const ph = (maxY - minY + 1) * cell;
    const ox = cx - pw / 2 - minX * cell;
    const oy = cy - ph / 2 - minY * cell;
    for (const [x, y] of cells) {
      this.drawBlock(ctx, ox + x * cell, oy + y * cell, cell, PIECE_COLORS[kind], 1);
    }
  }

  private drawBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    color: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x + 1, y + 1, s - 2, Math.max(2, s * 0.16));
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x + 1, y + s - Math.max(2, s * 0.18), s - 2, Math.max(2, s * 0.16));
    ctx.restore();
  }
}
