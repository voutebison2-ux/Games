import { BomberEngine, GRID_H, GRID_W } from "./engine";
import { t } from "./i18n";
import type { Lang, PowerUpType, ThemePalette } from "./types";

export class BomberRenderer {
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

  public render(engine: BomberEngine, theme: ThemePalette, lang: Lang): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const isDark = theme.mode === "dark";

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    const padX = w * 0.06;
    const padTop = h * 0.12;
    const padBottom = h * 0.08;
    const availW = Math.max(100, w - padX * 2);
    const availH = Math.max(100, h - padTop - padBottom);
    const tile = Math.floor(Math.min(availW / GRID_W, availH / GRID_H));
    const boardW = tile * GRID_W;
    const boardH = tile * GRID_H;
    const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 2 : 0;
    const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 2 : 0;
    const ox = Math.floor((w - boardW) / 2 + shakeX);
    const oy = Math.floor(padTop + (availH - boardH) / 2 + shakeY);

    // Outer frame shadow
    ctx.fillStyle = isDark ? "#0a0a0e" : "#cfd4dc";
    this.roundRect(ctx, ox - 8, oy - 8, boardW + 16, boardH + 16, 14);
    ctx.fill();

    // Grid tiles
    for (let y = 0; y < GRID_H; y++) {
      const row = engine.grid[y];
      if (!row) continue;
      for (let x = 0; x < GRID_W; x++) {
        const cell = row[x] ?? 0;
        const px = ox + x * tile;
        const py = oy + y * tile;
        const checker = (x + y) % 2 === 0;
        ctx.fillStyle = isDark
          ? checker
            ? "#1c1f27"
            : "#20242e"
          : checker
            ? "#e8ecf2"
            : "#dfe5ee";
        ctx.fillRect(px, py, tile, tile);

        if (cell === 1) {
          this.drawSteelTile(ctx, px, py, tile, isDark);
        } else if (cell === 2) {
          this.drawCrateTile(ctx, px, py, tile, isDark);
        }
      }
    }

    // Power-ups
    for (const pu of engine.powerUps) {
      const px = ox + (pu.gx + 0.5) * tile;
      const py = oy + (pu.gy + 0.5) * tile + Math.sin(pu.bobPhase) * (tile * 0.06);
      this.drawPowerUp(ctx, px, py, tile * 0.34, pu.kind);
    }

    // Bombs
    for (const b of engine.bombs) {
      const px = ox + b.x * tile;
      const py = oy + b.y * tile;
      const pulse = 1 + Math.sin((1 - b.fuse / b.maxFuse) * Math.PI * 10) * 0.09;
      const r = tile * 0.34 * pulse;

      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(px, py + r * 0.72, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.1, px, py, r);
      grad.addColorStop(0, "#4c5468");
      grad.addColorStop(0.7, "#1e222d");
      grad.addColorStop(1, "#0d0f14");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      // Fuse spark
      const urgent = b.fuse < 0.75;
      ctx.strokeStyle = urgent ? "#ff4757" : "#ffa502";
      ctx.lineWidth = Math.max(2, tile * 0.06);
      ctx.beginPath();
      ctx.moveTo(px + r * 0.35, py - r * 0.55);
      ctx.quadraticCurveTo(px + r * 0.75, py - r * 0.95, px + r * 0.55, py - r * 1.1);
      ctx.stroke();

      ctx.fillStyle = urgent ? "#ff6b81" : "#ffeaa7";
      ctx.beginPath();
      ctx.arc(px + r * 0.55, py - r * 1.1, tile * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flames
    for (const f of engine.flames) {
      const alpha = Math.max(0.15, f.timer / f.maxTimer);
      const px = ox + f.gx * tile;
      const py = oy + f.gy * tile;
      ctx.fillStyle = `rgba(255, 110, 30, ${alpha * 0.92})`;
      this.roundRect(ctx, px + tile * 0.06, py + tile * 0.06, tile * 0.88, tile * 0.88, tile * 0.2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 232, 115, ${alpha})`;
      this.roundRect(ctx, px + tile * 0.22, py + tile * 0.22, tile * 0.56, tile * 0.56, tile * 0.14);
      ctx.fill();
    }

    // Players
    for (const p of engine.players) {
      if (!p.alive) continue;
      const px = ox + p.x * tile;
      const py = oy + p.y * tile;
      const r = tile * 0.34;
      const blink = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 12) % 2 === 0;
      if (blink) continue;

      if (p.hasShield) {
        ctx.strokeStyle = "#70a1ff";
        ctx.lineWidth = Math.max(2, tile * 0.06);
        ctx.beginPath();
        ctx.arc(px, py, r * 1.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath();
      ctx.ellipse(px, py + r * 0.8, r * 0.85, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.5, tile * 0.05);
      ctx.stroke();

      // Visor eyes showing facing direction
      const ex = px + p.facingX * r * 0.26;
      const ey = py + p.facingY * r * 0.22;
      ctx.fillStyle = "#111318";
      this.roundRect(ctx, ex - r * 0.48, ey - r * 0.2, r * 0.96, r * 0.4, r * 0.16);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - r * 0.2, ey, r * 0.12, 0, Math.PI * 2);
      ctx.arc(ex + r * 0.2, ey, r * 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Name tag
      ctx.font = `700 ${Math.max(10, Math.floor(tile * 0.24))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isDark ? "#f4f4f6" : "#111111";
      ctx.fillText(p.name, px, py - r * 1.28);
    }

    // Particles
    for (const pt of engine.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(ox + pt.x * tile, oy + pt.y * tile, pt.size * tile, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Countdown banner
    if (engine.phase === "countdown") {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(ox, oy, boardW, boardH);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.max(28, Math.floor(tile * 1.1))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = engine.countdown > 0.5 ? String(Math.ceil(engine.countdown - 0.3)) : t(lang, "countdownGo");
      ctx.fillText(label, ox + boardW / 2, oy + boardH / 2);
    }

    ctx.restore();
  }

  private drawSteelTile(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, isDark: boolean): void {
    ctx.fillStyle = isDark ? "#384152" : "#94a3b8";
    this.roundRect(ctx, x + 2, y + 2, s - 4, s - 4, 6);
    ctx.fill();
    ctx.fillStyle = isDark ? "#4b5568" : "#cbd5e1";
    this.roundRect(ctx, x + 5, y + 5, s - 10, s - 14, 4);
    ctx.fill();
    ctx.fillStyle = isDark ? "#232a36" : "#64748b";
    ctx.fillRect(x + 7, y + 7, 4, 4);
    ctx.fillRect(x + s - 11, y + 7, 4, 4);
  }

  private drawCrateTile(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, isDark: boolean): void {
    ctx.fillStyle = isDark ? "#b4692c" : "#d9822b";
    this.roundRect(ctx, x + 2, y + 2, s - 4, s - 4, 6);
    ctx.fill();
    ctx.strokeStyle = isDark ? "#7c4215" : "#9c5514";
    ctx.lineWidth = Math.max(1.5, s * 0.05);
    ctx.strokeRect(x + 5, y + 5, s - 10, s - 10);
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 6);
    ctx.lineTo(x + s - 6, y + s - 6);
    ctx.stroke();
  }

  private drawPowerUp(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, kind: PowerUpType): void {
    const colorMap: Record<PowerUpType, string> = {
      bomb: "#00a8ff",
      flame: "#ff5e57",
      speed: "#0be881",
      shield: "#a55eea",
      kick: "#ffd32a"
    };
    const symbolMap: Record<PowerUpType, string> = {
      bomb: "+B",
      flame: "+F",
      speed: ">>",
      shield: "SH",
      kick: "KK"
    };
    ctx.fillStyle = colorMap[kind];
    this.roundRect(ctx, cx - r, cy - r, r * 2, r * 2, r * 0.45);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#0e1015";
    ctx.font = `900 ${Math.max(10, Math.floor(r * 0.88))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbolMap[kind], cx, cy + 1);
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
