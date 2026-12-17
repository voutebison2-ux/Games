import { t } from "./i18n";
import { getMaterialPatterns } from "./textures";
import { sampleTerrainHeight } from "./tracks";
import type {
  BuildingDef,
  CarState,
  DriftEvent,
  GroundMaterial,
  Lang,
  MiniTurboTier,
  RaceTrack,
  RemotePeerState,
  StreetProp,
  ThemePalette,
  TimeOfDay,
  WeatherKind
} from "./types";

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxLife: number;
  life: number;
  color: string;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface PuddleSplash {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
}

interface FogPuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  alpha: number;
}

interface WheelPair {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
}

interface Vec2 {
  x: number;
  y: number;
}

const TIER_COLORS: Record<MiniTurboTier, string> = {
  0: "#94a3b8",
  1: "#38bdf8",
  2: "#f59e0b",
  3: "#d946ef"
};

const BIOME_BG_COLOR: Record<GroundMaterial, string> = {
  concrete: "#474d59",
  grass: "#2b3d26",
  water: "#10283d",
  urban_dark: "#161924",
  sand: "#6c5840",
  tarmac: "#363c46"
};

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function getFootprintCorners(x: number, y: number, w: number, h: number, rot: number): Vec2[] {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const ca = Math.cos(rot);
  const sa = Math.sin(rot);
  return [
    { x: x + (-hw * ca - -hh * sa), y: y + (-hw * sa + -hh * ca) },
    { x: x + (hw * ca - -hh * sa), y: y + (hw * sa + -hh * ca) },
    { x: x + (hw * ca - hh * sa), y: y + (hw * sa + hh * ca) },
    { x: x + (-hw * ca - hh * sa), y: y + (-hw * sa + hh * ca) }
  ];
}

export function renderTrackPreviewCanvas(
  canvas: HTMLCanvasElement,
  track: RaceTrack,
  weather: WeatherKind,
  timeOfDay: TimeOfDay
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of track.points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const pad = track.roadWidth + 260;
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += pad;

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min(w / spanX, h / spanY);
  const worldCenterX = (minX + maxX) * 0.5;
  const worldCenterY = (minY + maxY) * 0.5;

  const toScreen = (wx: number, wy: number): Vec2 => ({
    x: w * 0.5 + (wx - worldCenterX) * scale,
    y: h * 0.5 + (wy - worldCenterY) * scale
  });

  // Base biome fill
  ctx.fillStyle = BIOME_BG_COLOR[track.groundMaterial];
  ctx.fillRect(0, 0, w, h);

  // Elevation contour hint for canyon/touge
  if (track.heightAmplitude >= 25) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    for (let gx = 0; gx < w; gx += 28) {
      for (let gy = 0; gy < h; gy += 28) {
        const wx = worldCenterX + (gx - w * 0.5) / scale;
        const wy = worldCenterY + (gy - h * 0.5) / scale;
        const elev = sampleTerrainHeight(track, wx, wy);
        if (elev > 14) {
          ctx.beginPath();
          ctx.arc(gx, gy, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Track road ribbon
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < track.points.length; i++) {
    const sp = toScreen(track.points[i]!.x, track.points[i]!.y);
    if (i === 0) ctx.moveTo(sp.x, sp.y);
    else ctx.lineTo(sp.x, sp.y);
  }
  ctx.closePath();

  ctx.strokeStyle = track.palette.curbA;
  ctx.lineWidth = Math.max(5, track.roadWidth * scale + 3);
  ctx.stroke();

  ctx.strokeStyle = weather === "rain" || weather === "storm" ? "#151a24" : track.palette.asphalt;
  ctx.lineWidth = Math.max(3.5, track.roadWidth * scale);
  ctx.stroke();

  ctx.strokeStyle = track.palette.line;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Miniature 2.5D extruded GTA buildings (sorted farthest from preview center first)
  const sorted = [...track.buildings].sort((a, b) => {
    const da = (a.x - worldCenterX) * (a.x - worldCenterX) + (a.y - worldCenterY) * (a.y - worldCenterY);
    const db = (b.x - worldCenterX) * (b.x - worldCenterX) + (b.y - worldCenterY) * (b.y - worldCenterY);
    return db - da;
  });

  const cx = w * 0.5;
  const cy = h * 0.5;
  const ambient = timeOfDay === "day" ? 1.1 : timeOfDay === "sunset" ? 0.94 : 0.78;

  for (const b of sorted) {
    const baseWorld = getFootprintCorners(b.x, b.y, b.w, b.h, b.rot);
    const base = baseWorld.map((p) => toScreen(p.x, p.y));
    const ext = 1 + b.height * 0.00085;
    const roof = base.map((p) => ({
      x: cx + (p.x - cx) * ext,
      y: cy + (p.y - cy) * ext
    }));

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.beginPath();
    ctx.moveTo(base[0]!.x + 2, base[0]!.y + 2);
    ctx.lineTo(base[1]!.x + 2, base[1]!.y + 2);
    ctx.lineTo(base[2]!.x + 2, base[2]!.y + 2);
    ctx.lineTo(base[3]!.x + 2, base[3]!.y + 2);
    ctx.closePath();
    ctx.fill();

    // Camera-facing walls
    for (let i = 0; i < 4; i++) {
      const p0 = base[i]!;
      const p1 = base[(i + 1) % 4]!;
      const nx = p1.y - p0.y;
      const ny = -(p1.x - p0.x);
      const toCx = cx - (p0.x + p1.x) * 0.5;
      const toCy = cy - (p0.y + p1.y) * 0.5;
      if (nx * toCx + ny * toCy <= 0) continue;

      const r0 = roof[i]!;
      const r1 = roof[(i + 1) % 4]!;
      ctx.fillStyle = shadeHex(b.baseColor, 0.8 * ambient);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.lineTo(r0.x, r0.y);
      ctx.closePath();
      ctx.fill();
    }

    // Roof
    ctx.fillStyle = shadeHex(b.roofColor, ambient);
    ctx.beginPath();
    ctx.moveTo(roof[0]!.x, roof[0]!.y);
    ctx.lineTo(roof[1]!.x, roof[1]!.y);
    ctx.lineTo(roof[2]!.x, roof[2]!.y);
    ctx.lineTo(roof[3]!.x, roof[3]!.y);
    ctx.closePath();
    ctx.fill();

    if (timeOfDay === "night" || b.style === "neon_tower" || b.style === "casino") {
      ctx.strokeStyle = b.accentColor;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  // Time-of-day & Weather atmospheric wash on preview
  if (timeOfDay === "sunset") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "rgba(249, 115, 22, 0.2)");
    grad.addColorStop(1, "rgba(88, 28, 135, 0.24)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (timeOfDay === "night") {
    ctx.fillStyle = "rgba(8, 12, 30, 0.34)";
    ctx.fillRect(0, 0, w, h);
  }

  if (weather === "rain" || weather === "storm") {
    ctx.strokeStyle = "rgba(186, 230, 253, 0.38)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const rx = ((i * 47) % w);
      const ry = ((i * 29) % h);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 11);
    }
    ctx.stroke();
  } else if (weather === "fog") {
    ctx.fillStyle = "rgba(215, 225, 238, 0.22)";
    ctx.fillRect(0, 0, w, h);
  }
}

export class DriftRenderer {
  private skidCanvas: HTMLCanvasElement;
  private skidCtx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  private skidMinX = 0;
  private skidMinY = 0;
  private skidScale = 1;
  private prevWheels = new Map<string, WheelPair>();

  private smoke: SmokeParticle[] = [];
  private sparks: SparkParticle[] = [];
  private callouts: FloatingCallout[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private splashes: PuddleSplash[] = [];
  private rainDrops: RainDrop[] = [];
  private fogPuffs: FogPuff[] = [];
  private clipFlashUntil = new Map<string, number>();

  private camX = 0;
  private camY = 0;
  private camZoom = 0.96;
  private shakeTime = 0;
  private shakeImpulse = 0;
  private turboPunch = 0;
  private lightningAlpha = 0;
  private nextLightningTimer = 5.5;

  constructor(track: RaceTrack) {
    this.skidCanvas = document.createElement("canvas");
    const ctx = this.skidCanvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable");
    this.skidCtx = ctx;

    this.lightCanvas = document.createElement("canvas");
    const lCtx = this.lightCanvas.getContext("2d");
    if (!lCtx) throw new Error("Light 2D context unavailable");
    this.lightCtx = lCtx;

    this.initWeatherPools();
    this.resetTrackSurface(track);
  }

  private initWeatherPools(): void {
    this.rainDrops = [];
    for (let i = 0; i < 110; i++) {
      this.rainDrops.push({
        x: Math.random(),
        y: Math.random(),
        len: 16 + Math.random() * 20,
        speed: 1.4 + Math.random() * 0.9
      });
    }
    this.fogPuffs = [];
    for (let i = 0; i < 18; i++) {
      this.fogPuffs.push({
        x: Math.random(),
        y: Math.random(),
        r: 140 + Math.random() * 190,
        vx: (Math.random() - 0.5) * 0.03,
        alpha: 0.08 + Math.random() * 0.09
      });
    }
  }

  resetTrackSurface(track: RaceTrack): void {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of track.points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = track.roadWidth + 260;
    this.skidMinX = minX - pad;
    this.skidMinY = minY - pad;
    const spanW = maxX - minX + pad * 2;
    const spanH = maxY - minY + pad * 2;
    const maxDim = 2048;
    this.skidScale = Math.min(1, maxDim / Math.max(spanW, spanH));
    this.skidCanvas.width = Math.max(256, Math.ceil(spanW * this.skidScale));
    this.skidCanvas.height = Math.max(256, Math.ceil(spanH * this.skidScale));
    this.skidCtx.clearRect(0, 0, this.skidCanvas.width, this.skidCanvas.height);

    this.prevWheels.clear();
    this.smoke = [];
    this.sparks = [];
    this.callouts = [];
    this.shockwaves = [];
    this.splashes = [];
    this.clipFlashUntil.clear();
    this.shakeImpulse = 0;
    this.turboPunch = 0;
    this.lightningAlpha = 0;

    const p0 = track.points[0]!;
    this.camX = p0.x;
    this.camY = p0.y;
    this.camZoom = 0.96;
  }

  snapCameraTo(car: CarState): void {
    this.camX = car.x;
    this.camY = car.y;
  }

  onDriftEvent(ev: DriftEvent, lang: Lang, nowMs: number): void {
    if (ev.kind === "mini_turbo" && ev.isPlayer) {
      this.turboPunch = Math.min(0.14, 0.06 + ev.tier * 0.025);
      this.shakeImpulse = Math.max(this.shakeImpulse, 6 + ev.tier * 3);
      const labelKey =
        ev.tier === 3 ? "calloutTurbo3" : ev.tier === 2 ? "calloutTurbo2" : "calloutTurbo1";
      this.addCallout(ev.x, ev.y - 26, t(lang, labelKey), TIER_COLORS[ev.tier], 1.25);
      this.spawnSparkBurst(ev.x, ev.y, 16 + ev.tier * 8, TIER_COLORS[ev.tier]);
    } else if (ev.kind === "nitro_burst" && ev.isPlayer) {
      this.turboPunch = 0.16;
      this.shakeImpulse = Math.max(this.shakeImpulse, 11);
      this.addCallout(ev.x, ev.y - 30, t(lang, "calloutShockwave"), "#22d3ee", 1.35);
      this.spawnSparkBurst(ev.x, ev.y, 26, "#38bdf8");
      this.shockwaves.push({
        x: ev.x,
        y: ev.y,
        radius: 18,
        maxRadius: 190,
        life: 0.42,
        maxLife: 0.42,
        color: "#38bdf8"
      });
    } else if (ev.kind === "nitro_vent" && ev.isPlayer) {
      this.addCallout(ev.x, ev.y - 28, `${t(lang, "calloutPerfectVent")} +${ev.value}`, "#facc15", 1.2);
      this.spawnSparkBurst(ev.x, ev.y, 14, "#facc15");
    } else if (ev.kind === "nitro_overheat" && ev.isPlayer) {
      this.shakeImpulse = Math.max(this.shakeImpulse, 7);
      this.addCallout(ev.x, ev.y - 26, t(lang, "calloutOverheat"), "#ef4444", 1.2);
    } else if (ev.kind === "nitro_pad" && ev.isPlayer) {
      this.turboPunch = 0.08;
      this.addCallout(ev.x, ev.y - 26, t(lang, "calloutNitroPad"), "#38bdf8", 1.18);
      this.shockwaves.push({
        x: ev.x,
        y: ev.y,
        radius: 14,
        maxRadius: 115,
        life: 0.34,
        maxLife: 0.34,
        color: "#22d3ee"
      });
    } else if (ev.kind === "slipstream" && ev.isPlayer) {
      this.addCallout(ev.x, ev.y - 24, t(lang, "calloutSlipstream"), "#bae6fd", 1.05);
    } else if (ev.kind === "tier_up" && ev.isPlayer) {
      this.spawnSparkBurst(ev.x, ev.y, 10, TIER_COLORS[ev.tier]);
    } else if (ev.kind === "apex_clip" && ev.isPlayer) {
      this.addCallout(ev.x, ev.y - 24, `${t(lang, "calloutApex")} +${ev.value}`, "#f59e0b", 1.15);
      this.spawnSparkBurst(ev.x, ev.y, 14, "#f59e0b");
    } else if (ev.kind === "wall_kiss" && ev.isPlayer) {
      this.addCallout(ev.x, ev.y - 24, `${t(lang, "calloutWallKiss")} +${ev.value}`, "#d946ef", 1.25);
      this.spawnSparkBurst(ev.x, ev.y, 20, "#d946ef");
      this.shakeImpulse = Math.max(this.shakeImpulse, 4.5);
    } else if (ev.kind === "combo_link" && ev.isPlayer) {
      this.addCallout(ev.x, ev.y - 34, `${t(lang, "calloutLink")} x${ev.combo}`, "#38bdf8", 1.2);
    } else if (ev.kind === "wall_crash" && ev.isPlayer) {
      this.shakeImpulse = Math.max(this.shakeImpulse, 14);
      this.addCallout(ev.x, ev.y - 24, t(lang, "calloutLost"), "#ef4444", 1.2);
      this.spawnSparkBurst(ev.x, ev.y, 22, "#fb923c");
    } else if (ev.kind === "backfire") {
      this.spawnSparkBurst(ev.x, ev.y, 7, "#fb923c");
    } else if (ev.kind === "lap" && ev.isPlayer) {
      this.addCallout(ev.x, ev.y - 30, `${t(lang, "calloutLap")} ${ev.value}`, "#22c55e", 1.3);
    }
    void nowMs;
  }

  markClipZoneFlash(zoneId: string, nowMs: number): void {
    this.clipFlashUntil.set(zoneId, nowMs + 700);
  }

  private addCallout(x: number, y: number, text: string, color: string, scale = 1): void {
    this.callouts.push({
      x,
      y,
      vy: -36,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale
    });
  }

  private spawnSparkBurst(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 230;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        color
      });
    }
  }

  updateEffects(cars: CarState[], dt: number, weather: WeatherKind = "clear"): boolean {
    this.shakeTime += dt;
    this.shakeImpulse *= Math.exp(-8 * dt);
    this.turboPunch *= Math.exp(-6.5 * dt);
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.2);

    let lightningTriggered = false;
    if (weather === "storm") {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.nextLightningTimer = 4.5 + Math.random() * 7;
        this.lightningAlpha = 0.72;
        lightningTriggered = true;
      }
    }

    const wet = weather === "rain" || weather === "storm";
    if (wet && Math.random() < (weather === "storm" ? 0.75 : 0.45)) {
      this.splashes.push({
        x: this.camX + (Math.random() - 0.5) * 1100,
        y: this.camY + (Math.random() - 0.5) * 750,
        r: 2,
        life: 0.35,
        maxLife: 0.35
      });
    }

    for (const r of this.rainDrops) {
      r.x -= r.speed * dt * 0.32;
      r.y += r.speed * dt;
      if (r.y > 1.05) {
        r.y = -0.05;
        r.x = Math.random();
      }
      if (r.x < -0.05) r.x += 1.1;
    }

    for (const f of this.fogPuffs) {
      f.x += f.vx * dt;
      if (f.x < -0.2) f.x = 1.2;
      if (f.x > 1.2) f.x = -0.2;
    }

    for (const car of cars) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const rearX = car.x - cos * 16;
      const rearY = car.y - sin * 16;
      const lx = rearX - sin * 10;
      const ly = rearY + cos * 10;
      const rx = rearX + sin * 10;
      const ry = rearY - cos * 10;

      const prev = this.prevWheels.get(car.id);
      if (prev && (car.driftIntensity > 0.18 || car.offRoad) && Math.hypot(car.vx, car.vy) > 95) {
        const s = this.skidScale;
        const ox = this.skidMinX;
        const oy = this.skidMinY;
        const alpha = car.offRoad
          ? 0.22
          : Math.min(0.58, (wet ? 0.08 : 0.14) + car.driftIntensity * (wet ? 0.28 : 0.44));

        this.skidCtx.save();
        this.skidCtx.lineCap = "round";
        this.skidCtx.lineWidth = Math.max(2, 5.2 * s);
        this.skidCtx.strokeStyle = car.offRoad
          ? `rgba(105, 86, 62, ${alpha})`
          : `rgba(8, 10, 14, ${alpha})`;
        this.skidCtx.beginPath();
        this.skidCtx.moveTo((prev.lx - ox) * s, (prev.ly - oy) * s);
        this.skidCtx.lineTo((lx - ox) * s, (ly - oy) * s);
        this.skidCtx.moveTo((prev.rx - ox) * s, (prev.ry - oy) * s);
        this.skidCtx.lineTo((rx - ox) * s, (ry - oy) * s);
        this.skidCtx.stroke();

        if (car.miniTurboTier >= 2) {
          this.skidCtx.lineWidth = Math.max(1.2, 2.2 * s);
          this.skidCtx.strokeStyle =
            car.miniTurboTier === 3 ? "rgba(217, 70, 239, 0.48)" : "rgba(245, 158, 11, 0.42)";
          this.skidCtx.stroke();
        }
        this.skidCtx.restore();
      }
      this.prevWheels.set(car.id, { lx, ly, rx, ry });

      if (
        (car.driftIntensity > 0.2 ||
          (car.offRoad && Math.hypot(car.vx, car.vy) > 120) ||
          (wet && Math.hypot(car.vx, car.vy) > 260)) &&
        Math.random() < 0.85
      ) {
        const count = car.driftIntensity > 0.68 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const wx = k === 0 ? lx : rx;
          const wy = k === 0 ? ly : ry;
          const smokeCol = car.offRoad
            ? "rgba(194, 168, 128, 0.42)"
            : wet
              ? "rgba(186, 230, 253, 0.36)"
              : car.miniTurboTier === 3
                ? "rgba(226, 214, 248, 0.5)"
                : "rgba(235, 242, 252, 0.46)";
          this.smoke.push({
            x: wx + (Math.random() - 0.5) * 6,
            y: wy + (Math.random() - 0.5) * 6,
            vx: car.vx * 0.1 + (Math.random() - 0.5) * 32,
            vy: car.vy * 0.1 + (Math.random() - 0.5) * 32,
            radius: wet && car.driftIntensity < 0.2 ? 3.5 : 5 + car.driftIntensity * 5,
            life: 0.42 + Math.random() * 0.25,
            maxLife: 0.68,
            color: smokeCol
          });
        }
      }

      if (car.nitroOverheated && Math.random() < 0.75) {
        this.smoke.push({
          x: rearX,
          y: rearY,
          vx: -cos * 80 + (Math.random() - 0.5) * 40,
          vy: -sin * 80 + (Math.random() - 0.5) * 40,
          radius: 7,
          life: 0.38,
          maxLife: 0.38,
          color: "rgba(255, 255, 255, 0.6)"
        });
      }

      if (car.miniTurboTier >= 1 && car.drifting && Math.random() < 0.65) {
        const col = TIER_COLORS[car.miniTurboTier];
        const sidePick = Math.random() < 0.5;
        const sx = sidePick ? lx : rx;
        const sy = sidePick ? ly : ry;
        this.sparks.push({
          x: sx,
          y: sy,
          vx: -cos * (110 + Math.random() * 90) + (Math.random() - 0.5) * 80,
          vy: -sin * (110 + Math.random() * 90) + (Math.random() - 0.5) * 80,
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36,
          color: col
        });
      }

      if (car.wallGrindTimer > 0 && Math.random() < 0.9) {
        this.sparks.push({
          x: rearX,
          y: rearY,
          vx: (Math.random() - 0.5) * 180,
          vy: (Math.random() - 0.5) * 180,
          life: 0.24,
          maxLife: 0.24,
          color: "#fbbf24"
        });
      }
    }

    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i]!;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.radius += 18 * dt;
      s.life -= dt;
      if (s.life <= 0) this.smoke.splice(i, 1);
    }
    if (this.smoke.length > 320) this.smoke.splice(0, this.smoke.length - 320);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i]!;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.exp(-4 * dt);
      sp.vy *= Math.exp(-4 * dt);
      sp.life -= dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
    if (this.sparks.length > 260) this.sparks.splice(0, this.sparks.length - 260);

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i]!;
      sw.life -= dt;
      const p = 1 - sw.life / sw.maxLife;
      sw.radius = 16 + (sw.maxRadius - 16) * p;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i]!;
      sp.life -= dt;
      sp.r += 26 * dt;
      if (sp.life <= 0) this.splashes.splice(i, 1);
    }
    if (this.splashes.length > 70) this.splashes.splice(0, this.splashes.length - 70);

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i]!;
      c.y += c.vy * dt;
      c.vy *= Math.exp(-3 * dt);
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }

    return lightningTriggered;
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    track: RaceTrack,
    cars: CarState[],
    player: CarState,
    remotePeers: RemotePeerState[],
    theme: ThemePalette,
    dt: number,
    nowMs: number,
    weather: WeatherKind,
    timeOfDay: TimeOfDay
  ): void {
    const speed = Math.hypot(player.vx, player.vy);
    const targetCamX = player.x + player.vx * 0.24;
    const targetCamY = player.y + player.vy * 0.24;
    const followRate = 1 - Math.exp(-7.5 * dt);
    this.camX += (targetCamX - this.camX) * followRate;
    this.camY += (targetCamY - this.camY) * followRate;

    const speedNorm = Math.min(1, speed / 760);
    const targetZoom =
      1.0 - speedNorm * 0.22 - player.driftIntensity * 0.05 - (player.boosting ? 0.05 : 0) + this.turboPunch;
    this.camZoom += (targetZoom - this.camZoom) * (1 - Math.exp(-5.5 * dt));

    const driftShake = player.driftIntensity > 0.45 ? (player.driftIntensity - 0.45) * 3.2 : 0;
    const totalShake = this.shakeImpulse + driftShake;
    const shakeX =
      totalShake > 0.05
        ? (Math.sin(this.shakeTime * 53) * 0.6 + Math.cos(this.shakeTime * 89) * 0.4) * totalShake
        : 0;
    const shakeY =
      totalShake > 0.05
        ? (Math.cos(this.shakeTime * 61) * 0.6 + Math.sin(this.shakeTime * 97) * 0.4) * totalShake
        : 0;

    const patterns = getMaterialPatterns(ctx);

    ctx.fillStyle = theme.mode === "dark" ? "#0f1117" : "#dbe4ee";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // 1. Textured ground material + terrain height contours
    const halfW = (width / this.camZoom) * 0.65;
    const halfH = (height / this.camZoom) * 0.65;
    const groundPat =
      track.groundMaterial === "concrete"
        ? patterns.concrete
        : track.groundMaterial === "grass"
          ? patterns.grass
          : track.groundMaterial === "water"
            ? patterns.water
            : track.groundMaterial === "sand"
              ? patterns.sand
              : track.groundMaterial === "tarmac"
                ? patterns.tarmac
                : patterns.urbanDark;
    ctx.fillStyle = groundPat;
    ctx.fillRect(this.camX - halfW, this.camY - halfH, halfW * 2, halfH * 2);

    if (track.heightAmplitude >= 20) {
      this.drawTerrainHeightContours(ctx, track, halfW, halfH);
    }

    // 2. GTA Track surface
    this.drawTrack(ctx, track, nowMs, weather, patterns);

    // 3. Persistent skid marks
    ctx.drawImage(
      this.skidCanvas,
      this.skidMinX,
      this.skidMinY,
      this.skidCanvas.width / this.skidScale,
      this.skidCanvas.height / this.skidScale
    );

    // 4. Directional building shadows
    this.drawBuildingShadows(ctx, track, halfW, halfH, timeOfDay);

    // 5. Rain puddle splashes
    for (const sp of this.splashes) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${(sp.life / sp.maxLife) * 0.42})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Smoke & shockwaves
    for (const s of this.smoke) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const sw of this.shockwaves) {
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 7. Remote peers & Cars
    for (const peer of remotePeers) {
      this.drawRemotePeer(ctx, peer);
    }
    for (const car of cars) {
      if (!car.isPlayer) this.drawCar(ctx, car);
    }
    this.drawCar(ctx, player);
    this.drawPlayerDiegeticArc(ctx, player);

    // Sparks
    for (const sp of this.sparks) {
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - sp.vx * 0.032, sp.y - sp.vy * 0.032);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 8. Roadside 3D street props + GTA 2.5D Extruded Buildings (painter's sort)
    this.drawStreetProps3D(ctx, track, halfW, halfH, timeOfDay);
    this.drawBuildings3D(ctx, track, halfW, halfH, timeOfDay);

    // 9. World callouts above roofs
    for (const c of this.callouts) {
      const prog = 1 - c.life / c.maxLife;
      const pop = prog < 0.16 ? 0.65 + (prog / 0.16) * 0.55 : 1.2 - prog * 0.2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life * 2.2);
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale * pop, c.scale * pop);
      ctx.font = "900 18px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(10,12,18,0.88)";
      ctx.strokeText(c.text, 0, 0);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // 10. Day / Sunset / Night Lighting Overlay
    this.drawDayNightLighting(ctx, width, height, track, cars, timeOfDay, shakeX, shakeY);

    // 11. Weather Overlay
    this.drawWeatherOverlay(ctx, width, height, weather);

    // 12. Boost speedlines
    if (player.boosting || speed > 580) {
      const lineCol =
        player.nitroBurstTimer > 0
          ? "#22d3ee"
          : player.overboosting
            ? "#facc15"
            : player.miniTurboTimer > 0
              ? "#d946ef"
              : theme.accent;
      this.drawSpeedlines(ctx, width, height, lineCol);
    }

    // 13. Minimap bottom-right
    this.drawMinimap(ctx, width, height, track, cars, theme);
  }

  private drawTerrainHeightContours(
    ctx: CanvasRenderingContext2D,
    track: RaceTrack,
    halfW: number,
    halfH: number
  ): void {
    const step = 160;
    const sx = Math.floor((this.camX - halfW) / step) * step;
    const ex = this.camX + halfW;
    const sy = Math.floor((this.camY - halfH) / step) * step;
    const ey = this.camY + halfH;

    for (let x = sx; x <= ex; x += step) {
      for (let y = sy; y <= ey; y += step) {
        const h = sampleTerrainHeight(track, x, y);
        if (Math.abs(h) < 12) continue;
        ctx.fillStyle =
          h > 0
            ? `rgba(255, 255, 255, ${Math.min(0.08, (h / track.heightAmplitude) * 0.07)})`
            : `rgba(0, 0, 0, ${Math.min(0.14, (-h / track.heightAmplitude) * 0.12)})`;
        ctx.beginPath();
        ctx.arc(x, y, step * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawTrack(
    ctx: CanvasRenderingContext2D,
    track: RaceTrack,
    nowMs: number,
    weather: WeatherKind,
    patterns: ReturnType<typeof getMaterialPatterns>
  ): void {
    const pts = track.points;
    const n = pts.length;
    const half = track.roadWidth * 0.5;
    const wet = weather === "rain" || weather === "storm";

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = pts[i]!;
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();

    // Raised GTA city sidewalks vs gravel shoulders
    if (track.roadStyle === "city") {
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = track.roadWidth + 114;
      ctx.stroke();

      ctx.strokeStyle = patterns.concrete;
      ctx.lineWidth = track.roadWidth + 96;
      ctx.stroke();
    } else if (track.roadStyle === "highway") {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = track.roadWidth + 110;
      ctx.stroke();

      ctx.strokeStyle = patterns.urbanDark;
      ctx.lineWidth = track.roadWidth + 94;
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = track.roadWidth + 114;
      ctx.stroke();

      ctx.strokeStyle = patterns.gravel;
      ctx.lineWidth = track.roadWidth + 96;
      ctx.stroke();
    }

    ctx.strokeStyle = wet ? patterns.asphaltWet : patterns.asphaltDry;
    ctx.lineWidth = track.roadWidth;
    ctx.stroke();

    if (wet) {
      ctx.save();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.08)";
      ctx.lineWidth = track.roadWidth * 0.45;
      ctx.stroke();
      ctx.restore();
    }

    // Center dashed line (or runway centerline)
    ctx.save();
    ctx.setLineDash(track.roadStyle === "runway" ? [46, 26] : [28, 30]);
    ctx.strokeStyle = track.palette.line;
    ctx.lineWidth = track.roadStyle === "runway" ? 6 : 3;
    ctx.stroke();
    ctx.restore();

    // Crosswalks on city roads near start and halfway
    if (track.roadStyle === "city") {
      for (const idx of [6, Math.floor(n * 0.5)]) {
        const pt = pts[idx % n]!;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(Math.atan2(pt.ty, pt.tx));
        ctx.fillStyle = "rgba(248, 250, 252, 0.48)";
        for (let y = -half + 14; y < half - 14; y += 22) {
          ctx.fillRect(-10, y, 20, 11);
        }
        ctx.restore();
      }
    }

    // Striped apex curbs
    for (let i = 0; i < n; i += 2) {
      const p = pts[i]!;
      if (Math.abs(p.curvature) < 0.00125) continue;
      const pNext = pts[(i + 2) % n]!;
      const side = p.curvature >= 0 ? 1 : -1;
      const ax = p.x + p.nx * side * (half + 4);
      const ay = p.y + p.ny * side * (half + 4);
      const bx = pNext.x + pNext.nx * side * (half + 4);
      const by = pNext.y + pNext.ny * side * (half + 4);
      ctx.strokeStyle = (i / 2) % 2 === 0 ? track.palette.curbA : track.palette.curbB;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // Clipping Zones
    for (const cz of track.clippingZones) {
      const isFlashing = (this.clipFlashUntil.get(cz.id) ?? 0) > nowMs;
      const offset = cz.side * (half - (cz.kind === "apex" ? 16 : -26));
      const baseColor = cz.kind === "apex" ? track.palette.apexGlow : track.palette.wallGlow;

      ctx.save();
      ctx.strokeStyle = isFlashing ? "#ffffff" : baseColor;
      ctx.lineWidth = isFlashing ? 11 : 7;
      ctx.globalAlpha = isFlashing ? 0.95 : 0.72;
      ctx.beginPath();
      let started = false;
      let idx = cz.startIdx;
      for (let step = 0; step < 30; step++) {
        const pt = pts[idx]!;
        const zx = pt.x + pt.nx * offset;
        const zy = pt.y + pt.ny * offset;
        if (!started) {
          ctx.moveTo(zx, zy);
          started = true;
        } else {
          ctx.lineTo(zx, zy);
        }
        if (idx === cz.endIdx) break;
        idx = (idx + 1) % n;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Nitro Boost Pads
    const pulse = 0.65 + 0.35 * Math.sin(nowMs * 0.008);
    for (const pad of track.boostPads) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle);
      ctx.fillStyle = `rgba(14, 165, 233, ${0.22 * pulse})`;
      ctx.beginPath();
      ctx.roundRect(-24, -18, 48, 36, 8);
      ctx.fill();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      for (const cx of [-9, 4]) {
        ctx.beginPath();
        ctx.moveTo(cx - 5, -9);
        ctx.lineTo(cx + 6, 0);
        ctx.lineTo(cx - 5, 9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Checkered Start/Finish line
    const p0 = pts[0]!;
    const squares = 10;
    const sqSize = track.roadWidth / squares;
    ctx.save();
    ctx.translate(p0.x, p0.y);
    ctx.rotate(Math.atan2(p0.ty, p0.tx));
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < squares; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#f8fafc" : "#0f172a";
        ctx.fillRect((r - 1) * sqSize, -half + c * sqSize, sqSize, sqSize);
      }
    }
    ctx.restore();
  }

  private drawStreetProps3D(
    ctx: CanvasRenderingContext2D,
    track: RaceTrack,
    halfW: number,
    halfH: number,
    timeOfDay: TimeOfDay
  ): void {
    const visible: StreetProp[] = [];
    for (const p of track.streetProps) {
      if (Math.abs(p.x - this.camX) <= halfW + 140 && Math.abs(p.y - this.camY) <= halfH + 140) {
        visible.push(p);
      }
    }
    for (const p of visible) {
      const ext = 1 + p.height * 0.0017;
      const topX = this.camX + (p.x - this.camX) * ext;
      const topY = this.camY + (p.y - this.camY) * ext;

      if (p.kind === "tree" || p.kind === "palm") {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.arc(p.x + 8, p.y + 8, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#5c4033";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(topX, topY);
        ctx.stroke();

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(topX, topY, p.kind === "palm" ? 15 : 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.beginPath();
        ctx.arc(topX - 4, topY - 4, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(topX, topY);
        ctx.stroke();

        ctx.fillStyle = timeOfDay === "day" ? "#e2e8f0" : p.color;
        ctx.beginPath();
        ctx.arc(topX, topY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawBuildingShadows(
    ctx: CanvasRenderingContext2D,
    track: RaceTrack,
    halfW: number,
    halfH: number,
    timeOfDay: TimeOfDay
  ): void {
    const sunDx = timeOfDay === "sunset" ? 0.62 : timeOfDay === "day" ? 0.34 : 0.22;
    const sunDy = timeOfDay === "sunset" ? 0.42 : timeOfDay === "day" ? 0.36 : 0.25;
    const shadowAlpha = timeOfDay === "night" ? 0.24 : timeOfDay === "sunset" ? 0.32 : 0.26;
    ctx.fillStyle = `rgba(6, 8, 14, ${shadowAlpha})`;

    for (const b of track.buildings) {
      if (Math.abs(b.x - this.camX) > halfW + 440 || Math.abs(b.y - this.camY) > halfH + 440) continue;
      const base = getFootprintCorners(b.x, b.y, b.w, b.h, b.rot);
      const sx = sunDx * b.height;
      const sy = sunDy * b.height;
      const proj = base.map((p) => ({ x: p.x + sx, y: p.y + sy }));

      for (let i = 0; i < 4; i++) {
        const a = base[i]!;
        const bPt = base[(i + 1) % 4]!;
        const pa = proj[i]!;
        const pb = proj[(i + 1) % 4]!;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(bPt.x, bPt.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineTo(pa.x, pa.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawBuildings3D(
    ctx: CanvasRenderingContext2D,
    track: RaceTrack,
    halfW: number,
    halfH: number,
    timeOfDay: TimeOfDay
  ): void {
    const visible: BuildingDef[] = [];
    for (const b of track.buildings) {
      if (Math.abs(b.x - this.camX) <= halfW + 380 && Math.abs(b.y - this.camY) <= halfH + 380) {
        visible.push(b);
      }
    }

    visible.sort((a, b) => {
      const da = (a.x - this.camX) * (a.x - this.camX) + (a.y - this.camY) * (a.y - this.camY);
      const db = (b.x - this.camX) * (b.x - this.camX) + (b.y - this.camY) * (b.y - this.camY);
      return db - da;
    });

    for (const b of visible) {
      const base = getFootprintCorners(b.x, b.y, b.w, b.h, b.rot);
      const tier1Roof = this.drawPrismTier(ctx, b, base, b.height, 0, timeOfDay, true, false);
      if (b.tierHeight && b.tierHeight > 10) {
        const rcx = tier1Roof.reduce((s, p) => s + p.x, 0) / 4;
        const rcy = tier1Roof.reduce((s, p) => s + p.y, 0) / 4;
        const shrunk1 = tier1Roof.map((p) => ({
          x: rcx + (p.x - rcx) * 0.66,
          y: rcy + (p.y - rcy) * 0.66
        }));
        const tier2Roof = this.drawPrismTier(ctx, b, shrunk1, b.tierHeight, b.height, timeOfDay, true, true);
        if (b.tier2Height && b.tier2Height > 10) {
          const r2x = tier2Roof.reduce((s, p) => s + p.x, 0) / 4;
          const r2y = tier2Roof.reduce((s, p) => s + p.y, 0) / 4;
          const shrunk2 = tier2Roof.map((p) => ({
            x: r2x + (p.x - r2x) * 0.56,
            y: r2y + (p.y - r2y) * 0.56
          }));
          this.drawPrismTier(ctx, b, shrunk2, b.tier2Height, b.height + b.tierHeight, timeOfDay, false, true);
        }
      }
    }
  }

  private drawPrismTier(
    ctx: CanvasRenderingContext2D,
    b: BuildingDef,
    base: Vec2[],
    height: number,
    baseElevation: number,
    timeOfDay: TimeOfDay,
    drawWindows: boolean,
    isUpperTier: boolean
  ): Vec2[] {
    const ext = 1 + height * 0.0017;
    const roof = base.map((p) => ({
      x: this.camX + (p.x - this.camX) * ext,
      y: this.camY + (p.y - this.camY) * ext
    }));

    const ambientBoost = timeOfDay === "day" ? 1.15 : timeOfDay === "sunset" ? 0.92 : 0.72;

    for (let i = 0; i < 4; i++) {
      const p0 = base[i]!;
      const p1 = base[(i + 1) % 4]!;
      const ex = p1.x - p0.x;
      const ey = p1.y - p0.y;
      const nx = ey;
      const ny = -ex;
      const toCamX = this.camX - (p0.x + p1.x) * 0.5;
      const toCamY = this.camY - (p0.y + p1.y) * 0.5;
      if (nx * toCamX + ny * toCamY <= 0) continue;

      const r0 = roof[i]!;
      const r1 = roof[(i + 1) % 4]!;
      const nLen = Math.hypot(nx, ny) || 1;
      const sunDot = (nx / nLen) * -0.55 + (ny / nLen) * -0.75;
      const shade = Math.max(0.42, Math.min(1.18, (0.76 + sunDot * 0.25) * ambientBoost));

      ctx.fillStyle = shadeHex(b.baseColor, shade);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.lineTo(r0.x, r0.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(10, 12, 18, 0.38)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Ground-floor storefront awning / lobby glass band
      if (b.hasStorefront && baseElevation === 0) {
        const sf = 0.14;
        ctx.fillStyle = timeOfDay === "day" ? "rgba(148, 163, 184, 0.35)" : "rgba(253, 224, 71, 0.36)";
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p1.x + (r1.x - p1.x) * sf, p1.y + (r1.y - p1.y) * sf);
        ctx.lineTo(p0.x + (r0.x - p0.x) * sf, p0.y + (r0.y - p0.y) * sf);
        ctx.closePath();
        ctx.fill();
      }

      // Style-specific windows / facade bands
      if (
        drawWindows &&
        (b.style === "skyscraper" ||
          b.style === "neon_tower" ||
          b.style === "pagoda_block" ||
          b.style === "casino" ||
          b.style === "terminal" ||
          b.style === "atc_tower")
      ) {
        const floors = Math.max(2, Math.min(7, Math.floor(height / 40)));
        const cols = Math.max(2, Math.min(7, Math.floor(Math.hypot(ex, ey) / 28)));
        const winLitColor =
          timeOfDay === "day"
            ? "rgba(125, 211, 252, 0.42)"
            : timeOfDay === "sunset"
              ? "rgba(253, 224, 71, 0.62)"
              : b.style === "neon_tower" || b.style === "casino" || b.style === "pagoda_block"
                ? b.accentColor
                : "rgba(254, 240, 138, 0.76)";

        ctx.fillStyle = winLitColor;
        for (let f = 1; f <= floors; f++) {
          const vf = f / (floors + 1);
          for (let c = 1; c <= cols; c++) {
            if (((b.seed + f * 17 + c * 31 + i * 7) % 11) < 3) continue;
            const uf = c / (cols + 1);
            const bx = p0.x + (p1.x - p0.x) * uf;
            const by = p0.y + (p1.y - p0.y) * uf;
            const rx = r0.x + (r1.x - r0.x) * uf;
            const ry = r0.y + (r1.y - r0.y) * uf;
            const wx = bx + (rx - bx) * vf;
            const wy = by + (ry - by) * vf;
            ctx.fillRect(wx - 2.3, wy - 2.3, 4.6, 4.6);
          }
        }
      }
    }

    // Roof polygon
    const roofShade = timeOfDay === "day" ? 1.12 : timeOfDay === "sunset" ? 0.95 : 0.78;
    ctx.fillStyle = shadeHex(b.roofColor, roofShade);
    ctx.beginPath();
    ctx.moveTo(roof[0]!.x, roof[0]!.y);
    ctx.lineTo(roof[1]!.x, roof[1]!.y);
    ctx.lineTo(roof[2]!.x, roof[2]!.y);
    ctx.lineTo(roof[3]!.x, roof[3]!.y);
    ctx.closePath();
    ctx.fill();

    const neonTrim =
      b.style === "neon_tower" ||
      b.style === "casino" ||
      b.style === "pagoda_block" ||
      (b.style === "skyscraper" && timeOfDay !== "day");
    ctx.strokeStyle = neonTrim ? b.accentColor : "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = neonTrim ? 2.1 : 1.2;
    ctx.stroke();

    // Rooftop details (Helipad, HVAC, Radar, Container ridges)
    const rcx = (roof[0]!.x + roof[1]!.x + roof[2]!.x + roof[3]!.x) * 0.25;
    const rcy = (roof[0]!.y + roof[1]!.y + roof[2]!.y + roof[3]!.y) * 0.25;
    if ((b.hasHelipad || b.style === "atc_tower") && (!b.tierHeight || isUpperTier)) {
      ctx.strokeStyle = b.style === "atc_tower" ? "#38bdf8" : "rgba(248, 250, 252, 0.48)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rcx, rcy, Math.min(b.w, b.h) * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(248, 250, 252, 0.52)";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.style === "atc_tower" ? "+" : "H", rcx, rcy);
    } else if (b.style === "container") {
      ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
      ctx.lineWidth = 2;
      for (let k = 1; k <= 4; k++) {
        const f = k / 5;
        ctx.beginPath();
        ctx.moveTo(roof[0]!.x + (roof[1]!.x - roof[0]!.x) * f, roof[0]!.y + (roof[1]!.y - roof[0]!.y) * f);
        ctx.lineTo(roof[3]!.x + (roof[2]!.x - roof[3]!.x) * f, roof[3]!.y + (roof[2]!.y - roof[3]!.y) * f);
        ctx.stroke();
      }
    }

    return roof;
  }

  private drawCar(ctx: CanvasRenderingContext2D, car: CarState): void {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    const scaleX = 1 - car.squash * 0.11 + car.bodyPitch * 0.04;
    const scaleY = 1 + car.squash * 0.11 - Math.abs(car.bodyRoll) * 0.04;
    ctx.scale(scaleX, scaleY);

    ctx.save();
    ctx.translate(-car.bodyPitch * 4 + 3, car.bodyRoll * 5 + 4);
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.roundRect(-22, -12, 44, 24, 6);
    ctx.fill();
    ctx.restore();

    const drawWheel = (wx: number, wy: number, steer: number): void => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(steer);
      ctx.fillStyle = "#0b0d12";
      ctx.fillRect(-5, -2.6, 10, 5.2);
      ctx.restore();
    };
    drawWheel(13, -11.5, car.steerAngle);
    drawWheel(13, 11.5, car.steerAngle);
    drawWheel(-13, -11.5, 0);
    drawWheel(-13, 11.5, 0);

    ctx.translate(car.bodyPitch * 1.8, car.bodyRoll * 2.4);

    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.moveTo(-21, -11);
    ctx.lineTo(14, -11);
    ctx.lineTo(22, -7);
    ctx.lineTo(23, 0);
    ctx.lineTo(22, 7);
    ctx.lineTo(14, 11);
    ctx.lineTo(-21, 11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = car.accent;
    ctx.fillRect(-20, -2.4, 41, 4.8);

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(7, -7.5);
    ctx.lineTo(11, 0);
    ctx.lineTo(7, 7.5);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = car.miniTurboTier > 0 ? TIER_COLORS[car.miniTurboTier] : "#111827";
    ctx.fillRect(-23, -11.5, 4.5, 23);

    ctx.fillStyle = "rgba(254, 249, 195, 0.9)";
    ctx.fillRect(20, -8.5, 2.5, 4);
    ctx.fillRect(20, 4.5, 2.5, 4);

    if (car.drifting || car.wallGrindTimer > 0) {
      ctx.fillStyle = "#ef4444";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 10;
      ctx.fillRect(-22, -9.5, 2.5, 5);
      ctx.fillRect(-22, 4.5, 2.5, 5);
      ctx.shadowBlur = 0;
    }

    if (car.boosting) {
      const flameLen = (car.nitroBurstTimer > 0 ? 24 : 13) + Math.random() * 14;
      const flameCol =
        car.nitroBurstTimer > 0
          ? "#22d3ee"
          : car.overboosting
            ? "#facc15"
            : car.miniTurboTimer > 0
              ? "#d946ef"
              : "#38bdf8";
      ctx.fillStyle = flameCol;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-22 - flameLen, -4);
      ctx.lineTo(-22, -2);
      ctx.moveTo(-22, 2);
      ctx.lineTo(-22 - flameLen, 4);
      ctx.lineTo(-22, 6);
      ctx.fill();
    }

    if (car.drafting) {
      ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(28, -14);
      ctx.lineTo(-10, -14);
      ctx.moveTo(28, 14);
      ctx.lineTo(-10, 14);
      ctx.stroke();
    }

    ctx.restore();

    if (!car.isPlayer) {
      ctx.save();
      ctx.font = "700 11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15,23,42,0.75)";
      ctx.fillRect(car.x - 32, car.y - 30, 64, 15);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(car.name.slice(0, 11), car.x, car.y - 19);
      ctx.restore();
    }
  }

  private drawPlayerDiegeticArc(ctx: CanvasRenderingContext2D, player: CarState): void {
    if (player.driftCharge <= 0.05 && player.comboGraceTimer <= 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.driftCharge > 0.05) {
      const chargeFrac = Math.min(1, player.driftCharge / 2.95);
      const col = TIER_COLORS[player.miniTurboTier];
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
      ctx.beginPath();
      ctx.arc(0, 0, 32, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 32, Math.PI * 0.65, Math.PI * (0.65 + 0.7 * chargeFrac));
      ctx.stroke();
    }

    if (player.comboGraceTimer > 0 && player.activeDrift > 0) {
      const graceFrac = Math.min(1, player.comboGraceTimer / 2.25);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, 32, -Math.PI * 0.35, -Math.PI * 0.35 + Math.PI * 0.7 * graceFrac);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawRemotePeer(ctx: CanvasRenderingContext2D, peer: RemotePeerState): void {
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.translate(peer.x, peer.y);
    ctx.rotate(peer.angle);
    ctx.fillStyle = peer.color;
    ctx.beginPath();
    ctx.roundRect(-21, -11, 43, 22, 5);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-7, -7, 15, 14);
    ctx.restore();

    ctx.save();
    ctx.font = "700 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(peer.sender.slice(0, 12), peer.x, peer.y - 21);
    ctx.restore();
  }

  private drawDayNightLighting(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    track: RaceTrack,
    cars: CarState[],
    timeOfDay: TimeOfDay,
    shakeX: number,
    shakeY: number
  ): void {
    if (timeOfDay === "day") return;

    if (timeOfDay === "sunset") {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "rgba(249, 115, 22, 0.16)");
      grad.addColorStop(0.55, "rgba(217, 70, 239, 0.08)");
      grad.addColorStop(1, "rgba(30, 27, 75, 0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      return;
    }

    if (this.lightCanvas.width !== Math.floor(width) || this.lightCanvas.height !== Math.floor(height)) {
      this.lightCanvas.width = Math.max(1, Math.floor(width));
      this.lightCanvas.height = Math.max(1, Math.floor(height));
    }
    const lc = this.lightCtx;
    lc.clearRect(0, 0, this.lightCanvas.width, this.lightCanvas.height);
    lc.globalCompositeOperation = "source-over";
    lc.fillStyle = "rgba(6, 10, 24, 0.56)";
    lc.fillRect(0, 0, this.lightCanvas.width, this.lightCanvas.height);

    lc.save();
    lc.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
    lc.scale(this.camZoom, this.camZoom);
    lc.translate(-this.camX, -this.camY);
    lc.globalCompositeOperation = "destination-out";

    for (const car of cars) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      const fx = car.x + cos * 165;
      const fy = car.y + sin * 165;
      const g = lc.createRadialGradient(car.x + cos * 22, car.y + sin * 22, 16, fx, fy, 260);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      lc.fillStyle = g;
      lc.beginPath();
      lc.moveTo(car.x + cos * 16, car.y + sin * 16);
      lc.arc(car.x + cos * 16, car.y + sin * 16, 285, car.angle - 0.48, car.angle + 0.48);
      lc.closePath();
      lc.fill();

      const halo = lc.createRadialGradient(car.x, car.y, 12, car.x, car.y, 85);
      halo.addColorStop(0, "rgba(255,255,255,0.8)");
      halo.addColorStop(1, "rgba(255,255,255,0)");
      lc.fillStyle = halo;
      lc.beginPath();
      lc.arc(car.x, car.y, 85, 0, Math.PI * 2);
      lc.fill();
    }

    for (const pad of track.boostPads) {
      const pg = lc.createRadialGradient(pad.x, pad.y, 10, pad.x, pad.y, 95);
      pg.addColorStop(0, "rgba(255,255,255,0.85)");
      pg.addColorStop(1, "rgba(255,255,255,0)");
      lc.fillStyle = pg;
      lc.beginPath();
      lc.arc(pad.x, pad.y, 95, 0, Math.PI * 2);
      lc.fill();
    }
    lc.restore();

    ctx.drawImage(this.lightCanvas, 0, 0);

    ctx.save();
    ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);
    ctx.globalCompositeOperation = "lighter";
    for (const car of cars) {
      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);
      ctx.fillStyle = "rgba(254, 243, 199, 0.09)";
      ctx.beginPath();
      ctx.moveTo(car.x + cos * 18, car.y + sin * 18);
      ctx.arc(car.x + cos * 18, car.y + sin * 18, 230, car.angle - 0.36, car.angle + 0.36);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    weather: WeatherKind
  ): void {
    if (weather === "fog") {
      ctx.save();
      for (const f of this.fogPuffs) {
        const fx = f.x * width;
        const fy = f.y * height;
        const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, f.r);
        g.addColorStop(0, `rgba(215, 225, 238, ${f.alpha})`);
        g.addColorStop(1, "rgba(215, 225, 238, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (weather === "rain" || weather === "storm") {
      const count = weather === "storm" ? this.rainDrops.length : Math.floor(this.rainDrops.length * 0.65);
      ctx.save();
      ctx.strokeStyle = weather === "storm" ? "rgba(186, 230, 253, 0.34)" : "rgba(186, 230, 253, 0.24)";
      ctx.lineWidth = weather === "storm" ? 1.6 : 1.2;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const r = this.rainDrops[i]!;
        const x = r.x * width;
        const y = r.y * height;
        ctx.moveTo(x, y);
        ctx.lineTo(x - r.len * 0.32, y + r.len);
      }
      ctx.stroke();

      if (this.lightningAlpha > 0.01) {
        ctx.fillStyle = `rgba(224, 242, 254, ${this.lightningAlpha * 0.55})`;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }
  }

  private drawSpeedlines(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    color: string
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rMin = Math.min(width, height) * 0.36;
    const rMax = Math.hypot(cx, cy);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const r0 = rMin + Math.random() * 80;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * rMax, cy + Math.sin(a) * rMax);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    track: RaceTrack,
    cars: CarState[],
    theme: ThemePalette
  ): void {
    const mapSize = 136;
    const pad = 16;
    const mx = width - mapSize - pad;
    const my = height - mapSize - pad;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of track.points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    const scale = (mapSize - 24) / span;
    const offX = mx + 12 + (mapSize - 24 - (maxX - minX) * scale) * 0.5;
    const offY = my + 12 + (mapSize - 24 - (maxY - minY) * scale) * 0.5;

    ctx.save();
    ctx.fillStyle = theme.mode === "dark" ? "rgba(18, 18, 24, 0.78)" : "rgba(255, 255, 255, 0.82)";
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx, my, mapSize, mapSize, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = theme.muted;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < track.points.length; i++) {
      const p = track.points[i]!;
      const px = offX + (p.x - minX) * scale;
      const py = offY + (p.y - minY) * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    for (const c of cars) {
      const cx = offX + (c.x - minX) * scale;
      const cy = offY + (c.y - minY) * scale;
      ctx.fillStyle = c.isPlayer ? theme.accent : c.color;
      ctx.beginPath();
      ctx.arc(cx, cy, c.isPlayer ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
