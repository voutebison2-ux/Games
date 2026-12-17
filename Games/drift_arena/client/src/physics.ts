import { findClosestTrackPoint, type RaceTrack } from "./tracks";

export interface CarState {
  id: string;
  name: string;
  isPlayer: boolean;
  color: string;
  accent: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  steerAngle: number;
  nitro: number;
  boosting: boolean;
  drifting: boolean;
  slipAngle: number;
  driftScore: number;
  activeDrift: number;
  driftMultiplier: number;
  driftHoldTimer: number;
  lap: number;
  trackIdx: number;
  furthestCheckpoint: number;
  totalProgress: number;
  finished: boolean;
  finishTime: number;
  aiSpeedScale: number;
  aiLaneOffset: number;
}

export interface CarControlInput {
  throttle: number; // -1..1
  steer: number; // -1..1
  handbrake: boolean;
  boost: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function stepCarPhysics(
  car: CarState,
  input: CarControlInput,
  track: RaceTrack,
  dt: number
): void {
  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);

  // Decompose velocity into forward & lateral components
  let forwardSpeed = car.vx * cos + car.vy * sin;
  let lateralSpeed = -car.vx * sin + car.vy * cos;

  // Steering scales smoothly with speed (and reverses when backing up)
  const speedMag = Math.hypot(car.vx, car.vy);
  const steerFactor = clamp(speedMag / 140, 0, 1);
  const reverseSign = forwardSpeed < -25 ? -1 : 1;
  const turnRate = input.handbrake ? 3.9 : 3.05;
  car.steerAngle = input.steer * 0.48;
  car.angle += input.steer * turnRate * steerFactor * reverseSign * dt;

  // Nitro boost
  const canBoost = input.boost && car.nitro > 4;
  car.boosting = canBoost;
  if (canBoost) {
    car.nitro = Math.max(0, car.nitro - dt * 28);
  } else {
    car.nitro = Math.min(100, car.nitro + dt * 4.5);
  }

  // Forward acceleration / braking
  const accelForce = canBoost ? 920 : 620;
  const brakeForce = 680;
  if (input.throttle > 0) {
    forwardSpeed += input.throttle * accelForce * dt;
  } else if (input.throttle < 0) {
    if (forwardSpeed > 25) {
      forwardSpeed -= brakeForce * dt;
    } else {
      forwardSpeed += input.throttle * 340 * dt;
    }
  }

  // Recompute basis after angle change
  const nCos = Math.cos(car.angle);
  const nSin = Math.sin(car.angle);

  // Lateral grip vs drift grip
  const isDrifting =
    (input.handbrake && speedMag > 150) ||
    (Math.abs(lateralSpeed) > 85 && speedMag > 180);
  car.drifting = isDrifting;

  const lateralGrip = input.handbrake ? 2.1 : isDrifting ? 3.4 : 7.8;
  lateralSpeed *= Math.exp(-lateralGrip * dt);

  // Track surface & barrier check
  const closest = findClosestTrackPoint(track, car.x, car.y);
  const halfRoad = track.roadWidth * 0.5;
  const maxBarrier = halfRoad + 64;
  const offRoad = closest.dist > halfRoad;

  const drag = offRoad ? 1.85 : 0.42;
  forwardSpeed *= Math.exp(-drag * dt);
  const maxForward = (canBoost ? 780 : 560) * car.aiSpeedScale;
  forwardSpeed = clamp(forwardSpeed, -210, maxForward);

  // Recombine world velocity
  car.vx = nCos * forwardSpeed - nSin * lateralSpeed;
  car.vy = nSin * forwardSpeed + nCos * lateralSpeed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Soft outer barrier pushback
  const postClosest = findClosestTrackPoint(track, car.x, car.y);
  if (postClosest.dist > maxBarrier) {
    const dx = car.x - postClosest.point.x;
    const dy = car.y - postClosest.point.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    car.x = postClosest.point.x + nx * maxBarrier;
    car.y = postClosest.point.y + ny * maxBarrier;
    const outward = car.vx * nx + car.vy * ny;
    if (outward > 0) {
      car.vx -= nx * outward * 1.35;
      car.vy -= ny * outward * 1.35;
      car.vx *= 0.84;
      car.vy *= 0.84;
    }
  }

  // Slip angle & Drift scoring
  const velAngle = Math.atan2(car.vy, car.vx);
  let slip = velAngle - car.angle;
  while (slip > Math.PI) slip -= Math.PI * 2;
  while (slip < -Math.PI) slip += Math.PI * 2;
  car.slipAngle = speedMag > 60 ? slip : 0;

  if (speedMag > 165 && Math.abs(car.slipAngle) > 0.22 && !offRoad) {
    car.driftHoldTimer += dt;
    const mult = 1 + Math.min(4, Math.floor(car.driftHoldTimer / 1.4));
    car.driftMultiplier = mult;
    const gained = Math.abs(car.slipAngle) * (speedMag / 150) * 140 * dt;
    car.activeDrift += gained;
    car.nitro = Math.min(100, car.nitro + dt * 16);
    car.drifting = true;
  } else {
    if (car.activeDrift > 0) {
      car.driftScore += Math.round(car.activeDrift * car.driftMultiplier);
      car.activeDrift = 0;
      car.driftMultiplier = 1;
      car.driftHoldTimer = 0;
    }
  }

  // Lap & Checkpoint tracking
  const nSamples = track.samples.length;
  const idx = postClosest.index;
  const prevIdx = car.trackIdx;
  car.trackIdx = idx;

  const quarter = Math.floor(nSamples * 0.25);
  const half = Math.floor(nSamples * 0.5);
  const threeQuarter = Math.floor(nSamples * 0.75);

  if (car.furthestCheckpoint === 0 && idx >= quarter && idx < half) {
    car.furthestCheckpoint = 1;
  } else if (car.furthestCheckpoint === 1 && idx >= half && idx < threeQuarter) {
    car.furthestCheckpoint = 2;
  } else if (car.furthestCheckpoint === 2 && idx >= threeQuarter) {
    car.furthestCheckpoint = 3;
  } else if (car.furthestCheckpoint === 3 && prevIdx > threeQuarter && idx < quarter) {
    car.lap += 1;
    car.furthestCheckpoint = 0;
  }

  car.totalProgress = car.lap * nSamples + idx;
}
