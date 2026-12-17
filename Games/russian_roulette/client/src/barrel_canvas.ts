import { soundEngine } from "./audio";
import type { CoopTheme, RouletteState } from "./types";

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

export class BarrelCanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private width = 760;
  private height = 560;
  private rafId: number | null = null;
  private state: RouletteState | null = null;
  private theme: CoopTheme;

  private avatarCache = new Map<string, HTMLImageElement | "failed">();
  private currentAngle = 0;
  private spinActive = false;
  private spinStartMs = 0;
  private spinDurationMs = 4100;
  private spinStartAngle = 0;
  private spinEndAngle = 0;
  private lastTickChamber = -1;
  private lastSpinKey = "";

  private shootStartMs = 0;
  private lastShootKey = "";
  private bangPlayedKey = "";
  private smoke: SmokePuff[] = [];

  constructor(private readonly canvas: HTMLCanvasElement, initialTheme: CoopTheme) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D canvas unavailable");
    this.ctx = context;
    this.theme = initialTheme;
    this.handleResize();
    window.addEventListener("resize", this.handleResize);
    this.startLoop();
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.handleResize);
  }

  setTheme(theme: CoopTheme): void {
    this.theme = theme;
  }

  updateState(next: RouletteState): void {
    this.state = next;

    // Preload any image avatars
    for (const ch of next.chambers) {
      const av = ch.avatar;
      if (
        av &&
        (av.startsWith("http://") || av.startsWith("https://") || av.startsWith("data:image/")) &&
        !this.avatarCache.has(av)
      ) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => this.avatarCache.set(av, img);
        img.onerror = () => this.avatarCache.set(av, "failed");
        img.src = av;
      }
    }

    const spinKey = `${next.round_number}:${next.spin_seed}`;
    if (next.phase === "spinning" && spinKey !== this.lastSpinKey) {
      this.lastSpinKey = spinKey;
      const n = Math.max(6, next.chambers.length);
      const step = (Math.PI * 2) / n;
      // Chamber i sits at base angle: -PI/2 + i*step + currentAngle.
      // To align target_chamber_index at 12 o'clock (-PI/2), finalAngle mod 2PI must equal -(target_chamber_index * step)
      const desiredOffset = (-next.target_chamber_index * step) % (Math.PI * 2);
      const normalizedCur = this.currentAngle % (Math.PI * 2);
      let delta = desiredOffset - normalizedCur;
      if (delta <= 0) delta += Math.PI * 2;
      const extraTurns = (7 + (next.spin_seed % 4)) * Math.PI * 2;

      this.spinStartAngle = this.currentAngle;
      this.spinEndAngle = this.currentAngle + extraTurns + delta;
      this.spinStartMs = performance.now();
      this.spinActive = true;
      this.lastTickChamber = -1;
    }

    const shootKey = `${next.round_number}:shoot`;
    if (next.phase === "shooting" && shootKey !== this.lastShootKey) {
      this.lastShootKey = shootKey;
      this.spinActive = false;
      this.currentAngle = this.spinEndAngle;
      this.shootStartMs = performance.now();
      soundEngine.playCock();
      this.smoke = [];
    }
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const rect = parent?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width || 760));
    const h = Math.max(320, Math.floor(rect?.height || 560));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private startLoop(): void {
    const tick = (now: number): void => {
      this.render(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private render(now: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const isLight = this.theme.mode === "light";

    ctx.clearRect(0, 0, w, h);

    // Subtle dark barrel vignette backdrop
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.72);
    if (isLight) {
      bgGrad.addColorStop(0, "#e2e8f0");
      bgGrad.addColorStop(1, "#cbd5e1");
    } else {
      bgGrad.addColorStop(0, "#1f2430");
      bgGrad.addColorStop(1, "#0b0d12");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const state = this.state;
    const chambers = state?.chambers ?? [];
    const n = Math.max(6, chambers.length);

    if (this.spinActive) {
      const elapsed = now - this.spinStartMs;
      const t = Math.min(1, elapsed / this.spinDurationMs);
      const eased = easeOutQuint(t);
      this.currentAngle = this.spinStartAngle + (this.spinEndAngle - this.spinStartAngle) * eased;

      const step = (Math.PI * 2) / n;
      const tickIdx = Math.floor(this.currentAngle / step);
      if (tickIdx !== this.lastTickChamber) {
        this.lastTickChamber = tickIdx;
        soundEngine.playTick();
      }
      if (t >= 1) {
        this.spinActive = false;
        this.currentAngle = this.spinEndAngle;
      }
    }

    // Barrel-perspective recoil shake during shooting
    let shakeX = 0;
    let shakeY = 0;
    let muzzleFlash = 0;
    let cockProgress = 0;
    if (state && (state.phase === "shooting" || state.phase === "result")) {
      const shootElapsed = now - this.shootStartMs;
      cockProgress = Math.min(1, shootElapsed / 420);
      if (shootElapsed >= 420) {
        const bangKey = `${state.round_number}:bang`;
        if (this.bangPlayedKey !== bangKey) {
          this.bangPlayedKey = bangKey;
          soundEngine.playBang();
          for (let i = 0; i < 24; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 90 + Math.random() * 240;
            this.smoke.push({
              x: w / 2,
              y: h / 2,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: 14 + Math.random() * 22,
              life: 0.9,
              maxLife: 0.9,
            });
          }
        }
        const postBang = shootElapsed - 420;
        if (postBang < 380) {
          muzzleFlash = 1 - postBang / 380;
          const mag = muzzleFlash * 14;
          shakeX = (Math.random() - 0.5) * mag;
          shakeY = (Math.random() - 0.5) * mag;
        }
      }
    }

    const cx = w / 2 + shakeX;
    const cy = h / 2 + shakeY;
    const outerR = Math.min(w, h) * 0.41;
    const ringR = outerR * 0.62;
    const chamberR = Math.min(outerR * 0.23, (Math.PI * ringR) / Math.max(6, n) * 0.8);

    // Outer barrel frame & top sight notch (12 o'clock)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR + 18, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fill();

    // Brushed gunmetal cylinder body
    const cylGrad = ctx.createRadialGradient(cx - outerR * 0.2, cy - outerR * 0.2, 20, cx, cy, outerR);
    cylGrad.addColorStop(0, "#64748b");
    cylGrad.addColorStop(0.65, "#334155");
    cylGrad.addColorStop(1, "#1e293b");
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = cylGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#94a3b8";
    ctx.stroke();

    // Fluted outer cylinder scallops rotating with currentAngle
    for (let i = 0; i < n; i++) {
      const notchAngle = -Math.PI / 2 + (i + 0.5) * ((Math.PI * 2) / n) + this.currentAngle;
      const nx = cx + Math.cos(notchAngle) * (outerR + 2);
      const ny = cy + Math.sin(notchAngle) * (outerR + 2);
      ctx.beginPath();
      ctx.arc(nx, ny, outerR * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? "#cbd5e1" : "#0b0d12";
      ctx.fill();
    }

    // Bullet holes / chambers
    for (let i = 0; i < n; i++) {
      const ch = chambers[i];
      const ang = -Math.PI / 2 + i * ((Math.PI * 2) / n) + this.currentAngle;
      const hx = cx + Math.cos(ang) * ringR;
      const hy = cy + Math.sin(ang) * ringR;

      const isChosen =
        Boolean(state) &&
        (state!.phase === "shooting" || state!.phase === "result") &&
        ch?.player_id === state!.chosen_player_id;

      // Deep chamber bore
      ctx.beginPath();
      ctx.arc(hx, hy, chamberR + 3, 0, Math.PI * 2);
      ctx.fillStyle = isChosen ? "#ef4444" : "#94a3b8";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(hx, hy, chamberR, 0, Math.PI * 2);
      ctx.fillStyle = "#090b10";
      ctx.fill();

      if (ch && ch.occupied) {
        this.drawChamberAvatar(ctx, hx, hy, chamberR - 3, ch.avatar, ch.name, isChosen, state!.show_avatars || isChosen);
      }
    }

    // Center extractor rod & star
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = "#94a3b8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = "#1e293b";
    ctx.fill();

    // 12 o'clock firing chamber reticle (barrel perspective alignment)
    const topY = cy - ringR;
    ctx.beginPath();
    ctx.arc(cx, topY, chamberR + 7, 0, Math.PI * 2);
    ctx.strokeStyle = state?.phase === "shooting" ? "#ef4444" : "#facc15";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Top hammer / front sight
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - outerR - 22);
    ctx.lineTo(cx + 14, cy - outerR - 22);
    ctx.lineTo(cx, cy - outerR - 2);
    ctx.closePath();
    ctx.fillStyle = cockProgress > 0 && state?.phase === "shooting" ? "#facc15" : "#ef4444";
    ctx.fill();

    // Muzzle flash directly from 12 o'clock barrel mouth toward viewer
    if (muzzleFlash > 0) {
      const flashR = outerR * (0.65 + (1 - muzzleFlash) * 0.9);
      const fGrad = ctx.createRadialGradient(cx, topY, 4, cx, topY, flashR);
      fGrad.addColorStop(0, `rgba(255, 255, 255, ${muzzleFlash})`);
      fGrad.addColorStop(0.35, `rgba(253, 224, 71, ${muzzleFlash * 0.9})`);
      fGrad.addColorStop(0.7, `rgba(239, 68, 68, ${muzzleFlash * 0.65})`);
      fGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(cx, topY, flashR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smoke puffs expanding toward viewer
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const p = this.smoke[i]!;
      p.life -= 0.016;
      if (p.life <= 0) {
        this.smoke.splice(i, 1);
      } else {
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
        p.r += 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 232, 240, ${(p.life / p.maxLife) * 0.35})`;
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawChamberAvatar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    avatar: string,
    name: string,
    isChosen: boolean,
    visible: boolean
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();

    if (!visible) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = "#94a3b8";
      ctx.font = `800 ${Math.max(12, Math.floor(r * 0.85))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", x, y);
      ctx.restore();
      return;
    }

    const cached = avatar ? this.avatarCache.get(avatar) : undefined;
    if (cached && cached !== "failed") {
      ctx.drawImage(cached, x - r, y - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = avatar && avatar.startsWith("#") ? avatar : "#0088ff";
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.max(12, Math.floor(r * 0.8))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((name[0] || "P").toUpperCase(), x, y);
    }

    if (isChosen) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.32)";
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    ctx.restore();

    // Name label tag under chamber
    if (visible && name) {
      ctx.fillStyle = isChosen ? "#fecaca" : "#f8fafc";
      ctx.font = "700 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name.slice(0, 10), x, y + r + 11);
    }
  }
}
