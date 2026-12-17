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

function easeOutSuspense(t: number): number {
  // Long-tail deceleration with subtle mechanical settle-back at the very end
  const base = 1 - Math.pow(1 - t, 4.2);
  if (t > 0.96) {
    const settleT = (t - 0.96) / 0.04;
    return base + Math.sin(settleT * Math.PI * 1.5) * 0.0025 * (1 - settleT);
  }
  return base;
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
  private spinDurationMs = 6050;
  private spinStartAngle = 0;
  private spinEndAngle = 0;
  private lastTickChamber = -1;
  private lastSpinKey = "";

  private shootStartMs = 0;
  private lastShootKey = "";
  private cockPlayedKey = "";
  private bangPlayedKey = "";
  private smoke: SmokePuff[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    initialTheme: CoopTheme,
    private readonly onBang?: (roundNumber: number) => void
  ) {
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
    soundEngine.stopSuspenseAudio();
  }

  setTheme(theme: CoopTheme): void {
    this.theme = theme;
  }

  updateState(next: RouletteState): void {
    this.state = next;

    if (next.phase === "lobby") {
      soundEngine.stopSuspenseAudio();
    }

    // Preload image avatars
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
      const desiredOffset = (-next.target_chamber_index * step) % (Math.PI * 2);
      const normalizedCur = this.currentAngle % (Math.PI * 2);
      let delta = desiredOffset - normalizedCur;
      if (delta <= 0) delta += Math.PI * 2;
      const extraTurns = (8 + (next.spin_seed % 4)) * Math.PI * 2;

      this.spinStartAngle = this.currentAngle;
      this.spinEndAngle = this.currentAngle + extraTurns + delta;
      this.spinStartMs = performance.now();
      this.spinActive = true;
      this.lastTickChamber = -1;

      soundEngine.playCylinderSnap();
      soundEngine.startSuspenseAudio(6000);
    }

    const shootKey = `${next.round_number}:shoot`;
    if (next.phase === "shooting" && shootKey !== this.lastShootKey) {
      this.lastShootKey = shootKey;
      this.spinActive = false;
      this.currentAngle = this.spinEndAngle;
      this.shootStartMs = performance.now();
      this.smoke = [];
      soundEngine.stopSuspenseAudio();
      soundEngine.playHeavyLock();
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

    // Dark claustrophobic vignette backdrop
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, Math.max(w, h) * 0.7);
    if (isLight) {
      bgGrad.addColorStop(0, "#cbd5e1");
      bgGrad.addColorStop(1, "#64748b");
    } else {
      bgGrad.addColorStop(0, "#1c212b");
      bgGrad.addColorStop(1, "#06070a");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const state = this.state;
    const chambers = state?.chambers ?? [];
    const n = Math.max(6, chambers.length);

    let spinProgress = 0;
    if (this.spinActive) {
      const elapsed = now - this.spinStartMs;
      spinProgress = Math.min(1, elapsed / this.spinDurationMs);
      const eased = easeOutSuspense(spinProgress);
      this.currentAngle = this.spinStartAngle + (this.spinEndAngle - this.spinStartAngle) * eased;

      const step = (Math.PI * 2) / n;
      const tickIdx = Math.floor(this.currentAngle / step);
      if (tickIdx !== this.lastTickChamber) {
        this.lastTickChamber = tickIdx;
        // Sharper higher-tension click as cylinder slows down
        soundEngine.playTick(0.88 + spinProgress * 0.45);
      }
      if (spinProgress >= 1) {
        this.spinActive = false;
        this.currentAngle = this.spinEndAngle;
      }
    }

    // Shooting buildup + dead-silence pause + BANG!
    let shakeX = 0;
    let shakeY = 0;
    let muzzleFlash = 0;
    let screenFlash = 0;
    let zoomScale = 1.0;
    let spotlightNarrow = 0;
    let reticleContract = 0;
    let bangFired = false;

    if (state && (state.phase === "shooting" || state.phase === "result")) {
      const shootElapsed = now - this.shootStartMs;

      if (shootElapsed < 1450) {
        // Phase A: Hammer cocking + barrel zoom-in + narrowing spotlight
        const p = shootElapsed / 1450;
        zoomScale = 1.0 + p * 0.15;
        spotlightNarrow = p;
        reticleContract = p;
        const tremor = p * 2.8;
        shakeX = (Math.random() - 0.5) * tremor;
        shakeY = (Math.random() - 0.5) * tremor;

        const cockKey = `${state.round_number}:cock`;
        if (shootElapsed >= 550 && this.cockPlayedKey !== cockKey) {
          this.cockPlayedKey = cockKey;
          soundEngine.playSlowHammerCock();
        }
      } else if (shootElapsed < 1750) {
        // Phase B: 300ms pure dead silence — hammer fully cocked, locked still
        zoomScale = 1.15;
        spotlightNarrow = 1.0;
        reticleContract = 1.0;
      } else {
        // Phase C: BANG!
        bangFired = true;
        zoomScale = 1.15;
        spotlightNarrow = 1.0;
        reticleContract = 1.0;

        const bangKey = `${state.round_number}:bang`;
        if (this.bangPlayedKey !== bangKey) {
          this.bangPlayedKey = bangKey;
          soundEngine.playBang();
          this.onBang?.(state.round_number);
          for (let i = 0; i < 30; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 110 + Math.random() * 280;
            this.smoke.push({
              x: w / 2,
              y: h / 2,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: 16 + Math.random() * 26,
              life: 1.0,
              maxLife: 1.0,
            });
          }
        }

        const postBang = shootElapsed - 1750;
        if (postBang < 460) {
          muzzleFlash = 1 - postBang / 460;
          screenFlash = Math.max(0, 1 - postBang / 280);
          const mag = muzzleFlash * 20;
          shakeX = (Math.random() - 0.5) * mag;
          shakeY = (Math.random() - 0.5) * mag;
        }
      }
    }

    const cx = w / 2 + shakeX;
    const cy = h / 2 + shakeY;
    const outerR = Math.min(w, h) * 0.41 * zoomScale;
    const ringR = outerR * 0.62;
    const chamberR = Math.min(outerR * 0.23, ((Math.PI * ringR) / Math.max(6, n)) * 0.8);

    ctx.save();

    // Outer barrel housing
    ctx.beginPath();
    ctx.arc(cx, cy, outerR + 18, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(8, 10, 16, 0.72)";
    ctx.fill();

    // Brushed gunmetal steel cylinder with rotating specular sheen
    const sheenX = cx + Math.cos(this.currentAngle - 0.8) * outerR * 0.32;
    const sheenY = cy + Math.sin(this.currentAngle - 0.8) * outerR * 0.32;
    const cylGrad = ctx.createRadialGradient(sheenX, sheenY, 16, cx, cy, outerR);
    cylGrad.addColorStop(0, "#7c8ba1");
    cylGrad.addColorStop(0.55, "#334155");
    cylGrad.addColorStop(1, "#111827");
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = cylGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#94a3b8";
    ctx.stroke();

    // Fluted outer cylinder notches rotating with currentAngle
    for (let i = 0; i < n; i++) {
      const notchAngle = -Math.PI / 2 + (i + 0.5) * ((Math.PI * 2) / n) + this.currentAngle;
      const nx = cx + Math.cos(notchAngle) * (outerR + 2);
      const ny = cy + Math.sin(notchAngle) * (outerR + 2);
      ctx.beginPath();
      ctx.arc(nx, ny, outerR * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? "#94a3b8" : "#06070a";
      ctx.fill();
    }

    // Bullet holes / chambers
    for (let i = 0; i < n; i++) {
      const ch = chambers[i];
      const ang = -Math.PI / 2 + i * ((Math.PI * 2) / n) + this.currentAngle;
      const hx = cx + Math.cos(ang) * ringR;
      const hy = cy + Math.sin(ang) * ringR;

      const isChosenReveal =
        Boolean(state) &&
        ((state!.phase === "shooting" && bangFired) || state!.phase === "result") &&
        ch?.player_id === state!.chosen_player_id;

      ctx.beginPath();
      ctx.arc(hx, hy, chamberR + 3, 0, Math.PI * 2);
      ctx.fillStyle = isChosenReveal ? "#ef4444" : "#94a3b8";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(hx, hy, chamberR, 0, Math.PI * 2);
      ctx.fillStyle = "#07090d";
      ctx.fill();

      if (ch && ch.occupied) {
        this.drawChamberAvatar(
          ctx,
          hx,
          hy,
          chamberR - 3,
          ch.avatar,
          ch.name,
          isChosenReveal,
          state!.show_avatars || isChosenReveal
        );
      }
    }

    // Center extractor rod
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = "#94a3b8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = "#111827";
    ctx.fill();

    // Spotlight tunnel narrowing onto 12 o'clock chamber during shooting buildup
    const topY = cy - ringR;
    if (spotlightNarrow > 0 && state?.phase === "shooting" && !bangFired) {
      const spotR = chamberR * (2.6 - spotlightNarrow * 1.1);
      const spotGrad = ctx.createRadialGradient(cx, topY, spotR * 0.45, cx, topY, spotR * 3.1);
      spotGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      spotGrad.addColorStop(1, `rgba(0, 0, 0, ${0.42 + spotlightNarrow * 0.38})`);
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 12 o'clock firing chamber targeting reticle
    const reticleR = chamberR + 10 - reticleContract * 5;
    ctx.beginPath();
    ctx.arc(cx, topY, reticleR, 0, Math.PI * 2);
    ctx.strokeStyle = state?.phase === "shooting" ? "#ef4444" : "#facc15";
    ctx.lineWidth = state?.phase === "shooting" ? 4.2 : 3.2;
    ctx.stroke();

    // Top hammer / front sight
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - outerR - 22);
    ctx.lineTo(cx + 14, cy - outerR - 22);
    ctx.lineTo(cx, cy - outerR - 2);
    ctx.closePath();
    ctx.fillStyle = state?.phase === "shooting" ? "#ef4444" : "#facc15";
    ctx.fill();

    // Radial muzzle flash toward viewer on BANG
    if (muzzleFlash > 0) {
      const flashR = outerR * (0.75 + (1 - muzzleFlash) * 1.1);
      const fGrad = ctx.createRadialGradient(cx, topY, 6, cx, topY, flashR);
      fGrad.addColorStop(0, `rgba(255, 255, 255, ${muzzleFlash})`);
      fGrad.addColorStop(0.35, `rgba(253, 224, 71, ${muzzleFlash * 0.92})`);
      fGrad.addColorStop(0.7, `rgba(239, 68, 68, ${muzzleFlash * 0.7})`);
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
        p.r += 0.65;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 232, 240, ${(p.life / p.maxLife) * 0.36})`;
        ctx.fill();
      }
    }

    // Pulsing crimson heartbeat vignette during spinning & pre-shot tension
    if (state && (state.phase === "spinning" || (state.phase === "shooting" && !bangFired))) {
      const bpmFreq = state.phase === "shooting" ? 13 : 5 + spinProgress * 8;
      const pulse = 0.12 + Math.abs(Math.sin((now / 1000) * bpmFreq)) * (0.18 + spinProgress * 0.22);
      const vig = ctx.createRadialGradient(w / 2, h / 2, outerR * 0.65, w / 2, h / 2, Math.max(w, h) * 0.75);
      vig.addColorStop(0, "rgba(220, 38, 38, 0)");
      vig.addColorStop(1, `rgba(185, 28, 28, ${pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Blinding white-to-crimson gunshot flash overlay
    if (screenFlash > 0) {
      ctx.fillStyle =
        screenFlash > 0.55
          ? `rgba(255, 255, 255, ${screenFlash * 0.75})`
          : `rgba(239, 68, 68, ${screenFlash * 0.55})`;
      ctx.fillRect(0, 0, w, h);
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
      ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    ctx.restore();

    if (visible && name) {
      ctx.fillStyle = isChosen ? "#fecaca" : "#f8fafc";
      ctx.font = "700 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name.slice(0, 10), x, y + r + 11);
    }
  }
}
