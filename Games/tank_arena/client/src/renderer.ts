import { TankEngine } from "./engine";
import { ARENA_H, ARENA_W } from "./maps";
import type { PickupKind, TankEntity, ThemePalette } from "./types";

export class TankRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public viewScale = 1;
  public viewOffsetX = 0;
  public viewOffsetY = 0;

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

  public screenToArena(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(1, rect.width);
    const cx = (clientX - rect.left) * dpr;
    const cy = (clientY - rect.top) * dpr;
    return {
      x: (cx - this.viewOffsetX) / Math.max(0.01, this.viewScale),
      y: (cy - this.viewOffsetY) / Math.max(0.01, this.viewScale)
    };
  }

  public render(engine: TankEngine, theme: ThemePalette): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const isDark = theme.mode === "dark";

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    const padX = w * 0.04;
    const padTop = h * 0.1;
    const padBot = h * 0.08;
    const scale = Math.min((w - padX * 2) / ARENA_W, (h - padTop - padBot) / ARENA_H);
    const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 2 : 0;
    const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * engine.screenShake * 2 : 0;
    this.viewScale = scale;
    this.viewOffsetX = (w - ARENA_W * scale) / 2 + shakeX;
    this.viewOffsetY = padTop + (h - padTop - padBot - ARENA_H * scale) / 2 + shakeY;

    ctx.translate(this.viewOffsetX, this.viewOffsetY);
    ctx.scale(scale, scale);

    // Arena floor & subtle tactical grid
    ctx.fillStyle = isDark ? "#171a22" : "#e9edf5";
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= ARENA_W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_H);
      ctx.stroke();
    }
    for (let y = 0; y <= ARENA_H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA_W, y);
      ctx.stroke();
    }

    // Tread marks
    for (const tr of engine.treads) {
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.fillStyle = isDark ? `rgba(255,255,255,${tr.alpha * 0.14})` : `rgba(0,0,0,${tr.alpha * 0.14})`;
      ctx.fillRect(-10, -14, 14, 4);
      ctx.fillRect(-10, 10, 14, 4);
      ctx.restore();
    }

    // Human aim sightline (with first ricochet)
    const human = engine.tanks[0];
    if (engine.phase === "playing" && human && human.alive) {
      const ray = engine.computeSightRay(human.x, human.y, human.turretAngle);
      if (ray.length >= 2) {
        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = isDark ? "rgba(0, 168, 255, 0.35)" : "rgba(0, 110, 220, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ray[0]![0], ray[0]![1]);
        for (let i = 1; i < ray.length; i++) {
          ctx.lineTo(ray[i]![0], ray[i]![1]);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Walls
    for (const wall of engine.walls) {
      if (wall.destructible) {
        ctx.fillStyle = wall.hp === 2 ? "#c0622b" : "#9c4318";
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
        ctx.strokeStyle = "#4d230c";
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);
      } else {
        ctx.fillStyle = isDark ? "#333c4d" : "#8d99ae";
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
        ctx.fillStyle = isDark ? "#455066" : "#b4bfcf";
        ctx.fillRect(wall.x + 3, wall.y + 3, wall.w - 6, Math.max(4, wall.h - 8));
      }
    }

    // Pickups
    for (const pu of engine.pickups) {
      this.drawPickup(ctx, pu.x, pu.y, pu.kind, pu.pulse);
    }

    // Shells
    for (const sh of engine.shells) {
      ctx.fillStyle = sh.bouncedCount > 0 ? "#ffd32a" : sh.color;
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.radius + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tanks
    for (const tk of engine.tanks) {
      if (tk.alive) this.drawTank(ctx, tk, isDark);
    }

    // Particles
    for (const pt of engine.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawTank(ctx: CanvasRenderingContext2D, tk: TankEntity, isDark: boolean): void {
    ctx.save();
    ctx.translate(tk.x, tk.y);

    if (tk.armor > 0) {
      ctx.strokeStyle = "#70a1ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hull
    ctx.save();
    ctx.rotate(tk.hullAngle);
    ctx.fillStyle = "#161920";
    ctx.fillRect(-19, -18, 38, 7);
    ctx.fillRect(-19, 11, 38, 7);
    ctx.fillStyle = tk.color;
    ctx.fillRect(-16, -13, 32, 26);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-16, -13, 32, 26);
    ctx.restore();

    // Turret
    ctx.save();
    ctx.rotate(tk.turretAngle);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(4, -3.5, 22, 7);
    ctx.fillStyle = tk.color;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // Name + HP pips
    ctx.font = "700 12px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isDark ? "#f4f4f6" : "#111111";
    ctx.fillText(tk.name, 0, -32);

    const pipW = 9;
    const startX = -((tk.maxHp * pipW + (tk.maxHp - 1) * 3) / 2);
    for (let i = 0; i < tk.maxHp; i++) {
      ctx.fillStyle = i < tk.hp ? "#2ed573" : "rgba(128,128,128,0.4)";
      ctx.fillRect(startX + i * (pipW + 3), -26, pipW, 4);
    }
    ctx.restore();
  }

  private drawPickup(ctx: CanvasRenderingContext2D, x: number, y: number, kind: PickupKind, pulse: number): void {
    const colors: Record<PickupKind, string> = {
      shield: "#70a1ff",
      repair: "#2ed573",
      rapid: "#ffa502",
      triple: "#ff4757",
      ricochet: "#a55eea"
    };
    const labels: Record<PickupKind, string> = {
      shield: "SH",
      repair: "+HP",
      rapid: "RF",
      triple: "3X",
      ricochet: "RC"
    };
    const r = 13 + Math.sin(pulse) * 1.6;
    ctx.fillStyle = colors[kind];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#0e1015";
    ctx.font = "900 10px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labels[kind], x, y + 0.5);
  }
}
