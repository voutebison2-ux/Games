import type {
  BoostPad,
  BuildingDef,
  BuildingStyle,
  ClippingZone,
  GroundMaterial,
  RaceTrack,
  RoadStyle,
  StreetProp,
  TrackId,
  TrackPalette,
  TrackPoint
} from "./types";

interface Vec2 {
  x: number;
  y: number;
}

export const ALL_TRACK_IDS: readonly TrackId[] = [
  "downtown",
  "chinatown",
  "harbor",
  "airport",
  "canyon",
  "strip",
  "expressway"
];

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
  };
}

function buildTrackPoints(controlPts: Vec2[], targetSamples: number): { points: TrackPoint[]; totalLength: number } {
  const n = controlPts.length;
  const raw: Vec2[] = [];
  const rawSteps = n * 24;

  for (let i = 0; i < rawSteps; i++) {
    const segFloat = (i / rawSteps) * n;
    const seg = Math.floor(segFloat) % n;
    const frac = segFloat - Math.floor(segFloat);
    const p0 = controlPts[(seg - 1 + n) % n]!;
    const p1 = controlPts[seg]!;
    const p2 = controlPts[(seg + 1) % n]!;
    const p3 = controlPts[(seg + 2) % n]!;
    raw.push(catmullRom(p0, p1, p2, p3, frac));
  }

  const arc: number[] = [0];
  let total = 0;
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1]!;
    const b = raw[i % raw.length]!;
    total += Math.hypot(b.x - a.x, b.y - a.y);
    arc.push(total);
  }

  const uniform: Vec2[] = [];
  let cursor = 0;
  for (let s = 0; s < targetSamples; s++) {
    const targetDist = (s / targetSamples) * total;
    while (cursor < raw.length - 1 && (arc[cursor + 1] ?? 0) < targetDist) {
      cursor++;
    }
    const d0 = arc[cursor] ?? 0;
    const d1 = arc[cursor + 1] ?? total;
    const ratio = d1 > d0 ? (targetDist - d0) / (d1 - d0) : 0;
    const a = raw[cursor]!;
    const b = raw[(cursor + 1) % raw.length]!;
    uniform.push({
      x: a.x + (b.x - a.x) * ratio,
      y: a.y + (b.y - a.y) * ratio
    });
  }

  const points: TrackPoint[] = [];
  let dist = 0;
  const count = uniform.length;
  for (let i = 0; i < count; i++) {
    const prev = uniform[(i - 1 + count) % count]!;
    const curr = uniform[i]!;
    const next = uniform[(i + 1) % count]!;
    if (i > 0) {
      dist += Math.hypot(curr.x - prev.x, curr.y - prev.y);
    }
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const a1 = Math.atan2(v1y, v1x);
    const a2 = Math.atan2(v2y, v2x);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const segLen = (Math.hypot(v1x, v1y) + Math.hypot(v2x, v2y)) * 0.5 || 1;
    const curvature = da / segLen;

    points.push({
      x: curr.x,
      y: curr.y,
      tx,
      ty,
      nx,
      ny,
      curvature,
      distFromStart: dist
    });
  }

  return { points, totalLength: total };
}

function generateClippingZones(points: TrackPoint[], roadWidth: number): ClippingZone[] {
  const zones: ClippingZone[] = [];
  const n = points.length;
  const minPeak = 0.00125;
  let lastAdded = -22;

  for (let i = 8; i < n - 8; i++) {
    const p = points[i]!;
    const absK = Math.abs(p.curvature);
    if (absK < minPeak) continue;

    let isPeak = true;
    for (let k = -5; k <= 5; k++) {
      if (k === 0) continue;
      const nb = points[(i + k + n) % n]!;
      if (Math.abs(nb.curvature) > absK) {
        isPeak = false;
        break;
      }
    }
    if (!isPeak || i - lastAdded < 18) continue;

    const turnSign: -1 | 1 = p.curvature >= 0 ? 1 : -1;
    const isWallKiss = zones.length % 3 === 1;
    const startIdx = (i - 5 + n) % n;
    const endIdx = (i + 5 + n) % n;
    const side: -1 | 1 = isWallKiss ? (turnSign === 1 ? -1 : 1) : turnSign;

    zones.push({
      id: `cz_${zones.length}`,
      kind: isWallKiss ? "wall" : "apex",
      startIdx,
      endIdx,
      midIdx: i,
      side,
      radius: roadWidth * 0.5
    });
    lastAdded = i;
  }

  return zones;
}

function generateBoostPads(points: TrackPoint[], count = 4): BoostPad[] {
  const pads: BoostPad[] = [];
  const n = points.length;
  const stride = Math.floor(n / count);
  for (let k = 0; k < count; k++) {
    const target = (Math.floor(stride * (k + 0.45)) + 16) % n;
    let bestIdx = target;
    let bestK = Infinity;
    for (let off = -12; off <= 12; off++) {
      const idx = (target + off + n) % n;
      const curv = Math.abs(points[idx]!.curvature);
      if (curv < bestK) {
        bestK = curv;
        bestIdx = idx;
      }
    }
    const pt = points[bestIdx]!;
    const sideShift = (k % 2 === 0 ? 1 : -1) * 26;
    pads.push({
      id: `pad_${k}`,
      trackIdx: bestIdx,
      x: pt.x + pt.nx * sideShift,
      y: pt.y + pt.ny * sideShift,
      angle: Math.atan2(pt.ty, pt.tx),
      radius: 34
    });
  }
  return pads;
}

function minDistToTrack(points: TrackPoint[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    const d2 = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
    if (d2 < best) best = d2;
  }
  return Math.sqrt(best);
}

function buildingClearsTrackAndPeers(
  points: TrackPoint[],
  existing: BuildingDef[],
  cx: number,
  cy: number,
  w: number,
  h: number,
  rot: number,
  minClearance: number
): boolean {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const ca = Math.cos(rot);
  const sa = Math.sin(rot);
  const checkPts: Vec2[] = [
    { x: cx, y: cy },
    { x: cx + hw * ca - hh * sa, y: cy + hw * sa + hh * ca },
    { x: cx - hw * ca - hh * sa, y: cy - hw * sa + hh * ca },
    { x: cx + hw * ca + hh * sa, y: cy + hw * sa - hh * ca },
    { x: cx - hw * ca + hh * sa, y: cy - hw * sa - hh * ca }
  ];
  for (const cp of checkPts) {
    if (minDistToTrack(points, cp.x, cp.y) < minClearance) return false;
  }

  const radA = Math.hypot(hw, hh) + 16;
  for (const b of existing) {
    const radB = Math.hypot(b.w * 0.5, b.h * 0.5);
    if (Math.hypot(cx - b.x, cy - b.y) < radA + radB) return false;
  }
  return true;
}

function generateBuildingsAndProps(
  id: TrackId,
  points: TrackPoint[],
  roadWidth: number
): { buildings: BuildingDef[]; streetProps: StreetProp[] } {
  const buildings: BuildingDef[] = [];
  const streetProps: StreetProp[] = [];
  const minClearance = roadWidth * 0.5 + 64;
  const seedMap: Record<TrackId, number> = {
    downtown: 1101,
    chinatown: 2202,
    harbor: 3303,
    airport: 4404,
    canyon: 5505,
    strip: 6606,
    expressway: 7707
  };
  const rng = makeRng(seedMap[id]);
  const n = points.length;

  const downtownPal = [
    { base: "#2b3344", roof: "#3b455b", accent: "#38bdf8" },
    { base: "#252c3b", roof: "#353f54", accent: "#f59e0b" },
    { base: "#313748", roof: "#434c63", accent: "#e879f9" },
    { base: "#1f2735", roof: "#2d3748", accent: "#22d3ee" }
  ];
  const chinatownPal = [
    { base: "#451a22", roof: "#991b1b", accent: "#facc15" },
    { base: "#1d352e", roof: "#047857", accent: "#fde047" },
    { base: "#2f2238", roof: "#6d28d9", accent: "#fb7185" }
  ];
  const harborPal = [
    { base: "#c2410c", roof: "#ea580c", accent: "#fed7aa" },
    { base: "#0369a1", roof: "#0284c7", accent: "#bae6fd" },
    { base: "#15803d", roof: "#16a34a", accent: "#bbf7d0" },
    { base: "#334155", roof: "#475569", accent: "#facc15" }
  ];
  const airportPal = [
    { base: "#334155", roof: "#475569", accent: "#38bdf8" },
    { base: "#1e293b", roof: "#3b475c", accent: "#f59e0b" },
    { base: "#3f4654", roof: "#525c6e", accent: "#e2e8f0" }
  ];
  const canyonPal = [
    { base: "#6e3828", roof: "#8c4a35", accent: "#fb923c" },
    { base: "#573226", roof: "#754434", accent: "#facc15" }
  ];
  const stripPal = [
    { base: "#311b47", roof: "#4c2670", accent: "#f43f5e" },
    { base: "#1e293b", roof: "#334155", accent: "#facc15" },
    { base: "#163b47", roof: "#1d5466", accent: "#2dd4bf" },
    { base: "#3b1c2e", roof: "#5c2544", accent: "#e879f9" }
  ];
  const expressPal = [
    { base: "#1a1829", roof: "#26233b", accent: "#d946ef" },
    { base: "#161d2e", roof: "#212b45", accent: "#38bdf8" },
    { base: "#20172b", roof: "#2e203e", accent: "#fb7185" }
  ];

  // Roadside 3D streetlamps / trees / palms / pylons
  const propStep = 6;
  const propDist = roadWidth * 0.5 + 38;
  for (let i = 0; i < n; i += propStep) {
    const pt = points[i]!;
    for (const side of [-1, 1] as const) {
      if ((i + (side > 0 ? 3 : 0)) % 12 !== 0 && id !== "strip" && id !== "canyon") continue;
      const px = pt.x + pt.nx * side * propDist;
      const py = pt.y + pt.ny * side * propDist;
      if (minDistToTrack(points, px, py) < roadWidth * 0.5 + 26) continue;
      if (id === "canyon") {
        streetProps.push({ x: px, y: py, height: 60 + rng() * 30, kind: "tree", color: "#2d5a27" });
      } else if (id === "strip") {
        streetProps.push({
          x: px,
          y: py,
          height: 68 + rng() * 24,
          kind: i % 12 === 0 ? "lamp" : "palm",
          color: i % 12 === 0 ? "#fde047" : "#22c55e"
        });
      } else if (id === "expressway" || id === "airport") {
        streetProps.push({ x: px, y: py, height: 66, kind: "pylon", color: "#38bdf8" });
      } else {
        streetProps.push({
          x: px,
          y: py,
          height: 64,
          kind: "lamp",
          color: id === "chinatown" ? "#fb7185" : "#fef08a"
        });
      }
    }
  }

  const step = id === "downtown" || id === "chinatown" || id === "strip" || id === "canyon" ? 3 : 4;
  for (let i = 0; i < n; i += step) {
    const pt = points[i]!;
    const rot = Math.atan2(pt.ty, pt.tx);

    for (const side of [-1, 1] as const) {
      const layers = id === "downtown" || id === "strip" || id === "chinatown" || id === "canyon" ? 2 : 1;
      for (let layer = 0; layer < layers; layer++) {
        if (rng() < (id === "airport" ? 0.42 : 0.2)) continue;

        let style: BuildingStyle = "skyscraper";
        let w = 115 + rng() * 110;
        let h = 105 + rng() * 105;
        let height = 140 + rng() * 200;
        let tierHeight: number | undefined;
        let tier2Height: number | undefined;
        let hasHelipad = false;
        let hasStorefront = false;
        let pal = downtownPal[Math.floor(rng() * downtownPal.length)]!;

        if (id === "downtown") {
          style = "skyscraper";
          w = 115 + rng() * 110;
          h = 105 + rng() * 100;
          height = 135 + rng() * 225;
          hasStorefront = true;
          if (height > 200 && rng() > 0.3) tierHeight = 52 + rng() * 68;
          if (height > 275 && rng() > 0.45) tier2Height = 42 + rng() * 48;
          if (!tierHeight && rng() > 0.55) hasHelipad = true;
        } else if (id === "chinatown") {
          style = rng() < 0.7 ? "pagoda_block" : "skyscraper";
          w = 105 + rng() * 95;
          h = 95 + rng() * 90;
          height = 115 + rng() * 155;
          hasStorefront = true;
          if (height > 175) tierHeight = 42 + rng() * 48;
          pal = chinatownPal[Math.floor(rng() * chinatownPal.length)]!;
        } else if (id === "harbor") {
          const roll = rng();
          if (roll < 0.55) {
            style = "container";
            w = 120 + rng() * 55;
            h = 46 + rng() * 18;
            height = 48 + Math.floor(rng() * 3) * 28;
          } else if (roll < 0.84) {
            style = "warehouse";
            w = 175 + rng() * 90;
            h = 115 + rng() * 55;
            height = 76 + rng() * 40;
          } else {
            style = "neon_tower";
            w = 72 + rng() * 28;
            h = 72 + rng() * 28;
            height = 205 + rng() * 85;
            tierHeight = 45;
          }
          pal = harborPal[Math.floor(rng() * harborPal.length)]!;
        } else if (id === "airport") {
          const roll = rng();
          if (roll < 0.28) {
            style = "atc_tower";
            w = 88 + rng() * 32;
            h = 88 + rng() * 32;
            height = 240 + rng() * 110;
            tierHeight = 58;
            tier2Height = 36;
          } else {
            style = "terminal";
            w = 195 + rng() * 105;
            h = 115 + rng() * 60;
            height = 100 + rng() * 75;
            hasStorefront = true;
          }
          pal = airportPal[Math.floor(rng() * airportPal.length)]!;
        } else if (id === "canyon") {
          style = "cliff";
          w = 135 + rng() * 120;
          h = 115 + rng() * 110;
          height = 105 + rng() * 135;
          if (height > 155) tierHeight = 45 + rng() * 45;
          pal = canyonPal[Math.floor(rng() * canyonPal.length)]!;
        } else if (id === "strip") {
          style = "casino";
          w = 130 + rng() * 115;
          h = 110 + rng() * 105;
          height = 155 + rng() * 195;
          hasStorefront = true;
          if (height > 200) tierHeight = 55 + rng() * 65;
          if (height > 280) tier2Height = 45 + rng() * 40;
          if (!tierHeight && rng() > 0.4) hasHelipad = true;
          pal = stripPal[Math.floor(rng() * stripPal.length)]!;
        } else {
          style = "neon_tower";
          w = 110 + rng() * 95;
          h = 100 + rng() * 90;
          height = 155 + rng() * 195;
          if (height > 220) tierHeight = 52 + rng() * 55;
          pal = expressPal[Math.floor(rng() * expressPal.length)]!;
        }

        const extraDist = layer === 0 ? 4 + rng() * 24 : 165 + rng() * 85;
        const offsetDist = minClearance + Math.max(w, h) * 0.52 + extraDist;
        const cx = pt.x + pt.nx * side * offsetDist + (rng() - 0.5) * 18;
        const cy = pt.y + pt.ny * side * offsetDist + (rng() - 0.5) * 18;
        const bRot = id === "canyon" ? rot + (rng() - 0.5) * 0.8 : rot;

        if (!buildingClearsTrackAndPeers(points, buildings, cx, cy, w, h, bRot, roadWidth * 0.5 + 60)) {
          continue;
        }

        buildings.push({
          id: `b_${id}_${buildings.length}`,
          x: cx,
          y: cy,
          w,
          h,
          rot: bRot,
          height,
          tierHeight,
          tier2Height,
          hasHelipad,
          hasStorefront,
          style,
          baseColor: pal.base,
          roofColor: pal.roof,
          accentColor: pal.accent,
          seed: Math.floor(rng() * 100000)
        });
      }
    }
  }

  return { buildings, streetProps };
}

const TRACK_CONFIGS: Record<
  TrackId,
  {
    laps: number;
    roadWidth: number;
    roadStyle: RoadStyle;
    samples: number;
    groundMaterial: GroundMaterial;
    heightAmplitude: number;
    heightSeed: number;
    controlPts: Vec2[];
    palette: TrackPalette;
  }
> = {
  downtown: {
    laps: 3,
    roadWidth: 215,
    roadStyle: "city",
    samples: 300,
    groundMaterial: "concrete",
    heightAmplitude: 14,
    heightSeed: 17,
    controlPts: [
      { x: 0, y: 0 },
      { x: 760, y: 0 },
      { x: 1320, y: -120 },
      { x: 1460, y: -620 },
      { x: 1080, y: -1020 },
      { x: 520, y: -960 },
      { x: 260, y: -620 },
      { x: -180, y: -660 },
      { x: -460, y: -1040 },
      { x: -960, y: -880 },
      { x: -980, y: -320 },
      { x: -580, y: -20 }
    ],
    palette: {
      asphalt: "#222630",
      asphaltAlt: "#1c2028",
      curbA: "#f59e0b",
      curbB: "#f8fafc",
      runoff: "#333947",
      line: "rgba(250, 204, 21, 0.42)",
      apexGlow: "#38bdf8",
      wallGlow: "#f59e0b"
    }
  },
  chinatown: {
    laps: 3,
    roadWidth: 196,
    roadStyle: "city",
    samples: 290,
    groundMaterial: "urban_dark",
    heightAmplitude: 18,
    heightSeed: 29,
    controlPts: [
      { x: 0, y: 0 },
      { x: 640, y: 20 },
      { x: 1040, y: -260 },
      { x: 860, y: -720 },
      { x: 1280, y: -980 },
      { x: 960, y: -1340 },
      { x: 340, y: -1240 },
      { x: 40, y: -880 },
      { x: -460, y: -1160 },
      { x: -880, y: -820 },
      { x: -720, y: -320 },
      { x: -480, y: -40 }
    ],
    palette: {
      asphalt: "#1d1f29",
      asphaltAlt: "#171822",
      curbA: "#ef4444",
      curbB: "#facc15",
      runoff: "#2d2a36",
      line: "rgba(250, 204, 21, 0.36)",
      apexGlow: "#facc15",
      wallGlow: "#fb7185"
    }
  },
  harbor: {
    laps: 3,
    roadWidth: 230,
    roadStyle: "dock",
    samples: 300,
    groundMaterial: "water",
    heightAmplitude: 10,
    heightSeed: 73,
    controlPts: [
      { x: 0, y: 0 },
      { x: 720, y: 0 },
      { x: 1320, y: -220 },
      { x: 1460, y: -760 },
      { x: 960, y: -1020 },
      { x: 460, y: -620 },
      { x: -60, y: -980 },
      { x: -680, y: -940 },
      { x: -940, y: -440 },
      { x: -560, y: -20 }
    ],
    palette: {
      asphalt: "#202834",
      asphaltAlt: "#19202b",
      curbA: "#0ea5e9",
      curbB: "#f8fafc",
      runoff: "#293342",
      line: "rgba(186,230,253,0.34)",
      apexGlow: "#38bdf8",
      wallGlow: "#f59e0b"
    }
  },
  airport: {
    laps: 3,
    roadWidth: 242,
    roadStyle: "runway",
    samples: 310,
    groundMaterial: "tarmac",
    heightAmplitude: 8,
    heightSeed: 51,
    controlPts: [
      { x: 0, y: 0 },
      { x: 1120, y: 0 },
      { x: 1740, y: -180 },
      { x: 1840, y: -740 },
      { x: 1180, y: -920 },
      { x: 440, y: -860 },
      { x: -240, y: -1160 },
      { x: -1060, y: -980 },
      { x: -1160, y: -380 },
      { x: -680, y: -10 }
    ],
    palette: {
      asphalt: "#232830",
      asphaltAlt: "#1d2229",
      curbA: "#facc15",
      curbB: "#1e293b",
      runoff: "#333944",
      line: "rgba(248, 250, 252, 0.45)",
      apexGlow: "#38bdf8",
      wallGlow: "#facc15"
    }
  },
  canyon: {
    laps: 3,
    roadWidth: 205,
    roadStyle: "touge",
    samples: 280,
    groundMaterial: "grass",
    heightAmplitude: 72,
    heightSeed: 42,
    controlPts: [
      { x: 0, y: 0 },
      { x: 560, y: -40 },
      { x: 1020, y: -320 },
      { x: 1220, y: -820 },
      { x: 740, y: -1120 },
      { x: 300, y: -840 },
      { x: -160, y: -1150 },
      { x: -660, y: -960 },
      { x: -860, y: -480 },
      { x: -520, y: -120 }
    ],
    palette: {
      asphalt: "#222630",
      asphaltAlt: "#1c2028",
      curbA: "#ef4444",
      curbB: "#f8fafc",
      runoff: "#2f3542",
      line: "rgba(248,250,252,0.3)",
      apexGlow: "#f59e0b",
      wallGlow: "#d946ef"
    }
  },
  strip: {
    laps: 3,
    roadWidth: 225,
    roadStyle: "city",
    samples: 310,
    groundMaterial: "sand",
    heightAmplitude: 16,
    heightSeed: 88,
    controlPts: [
      { x: 0, y: 0 },
      { x: 960, y: 0 },
      { x: 1480, y: -260 },
      { x: 1420, y: -860 },
      { x: 840, y: -1080 },
      { x: 240, y: -740 },
      { x: -340, y: -1060 },
      { x: -960, y: -840 },
      { x: -1020, y: -280 },
      { x: -540, y: -10 }
    ],
    palette: {
      asphalt: "#1f222c",
      asphaltAlt: "#191c25",
      curbA: "#f43f5e",
      curbB: "#facc15",
      runoff: "#332c28",
      line: "rgba(250, 204, 21, 0.42)",
      apexGlow: "#2dd4bf",
      wallGlow: "#f43f5e"
    }
  },
  expressway: {
    laps: 3,
    roadWidth: 220,
    roadStyle: "highway",
    samples: 320,
    groundMaterial: "urban_dark",
    heightAmplitude: 30,
    heightSeed: 99,
    controlPts: [
      { x: 0, y: 0 },
      { x: 860, y: 0 },
      { x: 1520, y: -280 },
      { x: 1620, y: -880 },
      { x: 1020, y: -1240 },
      { x: 320, y: -1160 },
      { x: -340, y: -1240 },
      { x: -980, y: -900 },
      { x: -1040, y: -320 },
      { x: -620, y: -10 }
    ],
    palette: {
      asphalt: "#1e1f2b",
      asphaltAlt: "#171822",
      curbA: "#d946ef",
      curbB: "#38bdf8",
      runoff: "#282a3a",
      line: "rgba(244,114,182,0.34)",
      apexGlow: "#38bdf8",
      wallGlow: "#d946ef"
    }
  }
};

const BUILT_TRACKS: Partial<Record<TrackId, RaceTrack>> = {};

export function getTrack(id: TrackId): RaceTrack {
  const cached = BUILT_TRACKS[id];
  if (cached) return cached;
  const cfg = TRACK_CONFIGS[id];
  const { points, totalLength } = buildTrackPoints(cfg.controlPts, cfg.samples);
  const clippingZones = generateClippingZones(points, cfg.roadWidth);
  const boostPads = generateBoostPads(points, 4);
  const { buildings, streetProps } = generateBuildingsAndProps(id, points, cfg.roadWidth);
  const track: RaceTrack = {
    id,
    laps: cfg.laps,
    roadWidth: cfg.roadWidth,
    roadStyle: cfg.roadStyle,
    points,
    totalLength,
    clippingZones,
    palette: cfg.palette,
    groundMaterial: cfg.groundMaterial,
    buildings,
    streetProps,
    boostPads,
    heightAmplitude: cfg.heightAmplitude,
    heightSeed: cfg.heightSeed
  };
  BUILT_TRACKS[id] = track;
  return track;
}

export function sampleTerrainHeight(track: RaceTrack, x: number, y: number): number {
  const s = track.heightSeed;
  const amp = track.heightAmplitude;
  if (amp <= 0) return 0;
  const h =
    Math.sin(x * 0.0022 + s) * Math.cos(y * 0.0021 - s * 0.4) * 0.65 +
    Math.sin((x + y) * 0.0041 + s * 1.3) * 0.35;
  return h * amp;
}

export interface ClosestTrackMatch {
  index: number;
  point: TrackPoint;
  dist: number;
  signedOffset: number;
}

export function findClosestTrackPoint(
  track: RaceTrack,
  x: number,
  y: number,
  hintIdx?: number
): ClosestTrackMatch {
  const pts = track.points;
  const n = pts.length;
  let bestIdx = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;

  if (hintIdx !== undefined && hintIdx >= 0 && hintIdx < n) {
    for (let k = -18; k <= 18; k++) {
      const idx = (hintIdx + k + n) % n;
      const p = pts[idx]!;
      const dx = x - p.x;
      const dy = y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
    if (bestDistSq < track.roadWidth * track.roadWidth * 1.8) {
      const pt = pts[bestIdx]!;
      const signedOffset = (x - pt.x) * pt.nx + (y - pt.y) * pt.ny;
      return { index: bestIdx, point: pt, dist: Math.sqrt(bestDistSq), signedOffset };
    }
  }

  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const dx = x - p.x;
    const dy = y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }

  const pt = pts[bestIdx]!;
  const signedOffset = (x - pt.x) * pt.nx + (y - pt.y) * pt.ny;
  return {
    index: bestIdx,
    point: pt,
    dist: Math.sqrt(bestDistSq),
    signedOffset
  };
}
