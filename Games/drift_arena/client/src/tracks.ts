import type { TrackId } from "./types";

export interface TrackPoint {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  cumDist: number;
}

export interface RaceTrack {
  id: TrackId;
  roadWidth: number;
  samples: TrackPoint[];
  totalLength: number;
}

const RAW_TRACKS: Record<TrackId, { roadWidth: number; waypoints: [number, number][] }> = {
  harbor: {
    roadWidth: 210,
    waypoints: [
      [0, -680],
      [620, -680],
      [1050, -430],
      [1120, 40],
      [820, 480],
      [340, 320],
      [40, 620],
      [-580, 740],
      [-1040, 460],
      [-1080, -140],
      [-720, -560],
    ],
  },
  neon: {
    roadWidth: 195,
    waypoints: [
      [-100, -760],
      [640, -760],
      [1120, -520],
      [960, -90],
      [420, -120],
      [340, 260],
      [960, 360],
      [1060, 740],
      [260, 820],
      [-320, 460],
      [-920, 700],
      [-1180, 240],
      [-760, -240],
      [-1060, -620],
    ],
  },
  alpine: {
    roadWidth: 190,
    waypoints: [
      [0, -820],
      [780, -780],
      [1220, -340],
      [760, 40],
      [1160, 440],
      [720, 860],
      [0, 640],
      [-680, 880],
      [-1180, 460],
      [-740, 60],
      [-1200, -380],
      [-720, -800],
    ],
  },
};

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export function buildTrack(trackId: TrackId): RaceTrack {
  const spec = RAW_TRACKS[trackId];
  const pts = spec.waypoints;
  const n = pts.length;
  const subdivisions = 22;
  const rawSamples: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    const p3 = pts[(i + 2) % n]!;
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      rawSamples.push({
        x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      });
    }
  }

  const m = rawSamples.length;
  const samples: TrackPoint[] = [];
  let cumDist = 0;

  for (let i = 0; i < m; i++) {
    const prev = rawSamples[(i - 1 + m) % m]!;
    const cur = rawSamples[i]!;
    const next = rawSamples[(i + 1) % m]!;
    if (i > 0) {
      cumDist += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    }
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    samples.push({
      x: cur.x,
      y: cur.y,
      tx,
      ty,
      nx: -ty,
      ny: tx,
      cumDist,
    });
  }

  const last = rawSamples[m - 1]!;
  const first = rawSamples[0]!;
  const totalLength = cumDist + Math.hypot(first.x - last.x, first.y - last.y);

  return {
    id: trackId,
    roadWidth: spec.roadWidth,
    samples,
    totalLength,
  };
}

export function findClosestTrackPoint(
  track: RaceTrack,
  x: number,
  y: number
): { index: number; dist: number; point: TrackPoint } {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  const samples = track.samples;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i]!;
    const dx = x - p.x;
    const dy = y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }
  return {
    index: bestIdx,
    dist: Math.sqrt(bestDistSq),
    point: samples[bestIdx]!,
  };
}
