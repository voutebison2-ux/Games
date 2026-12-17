import { findClosestTrackPoint, sampleTerrainHeight } from "./tracks";
import type {
  BotDifficulty,
  CarControlInput,
  CarSpec,
  CarSpecId,
  CarState,
  DriftEvent,
  MiniTurboTier,
  RaceTrack,
  WeatherKind
} from "./types";

export const CAR_SPECS: Record<CarSpecId, CarSpec> = {
  s15: {
    id: "s15",
    name: "Silvia S15 Spec-R",
    color: "#0ea5e9",
    accent: "#ffffff",
    accel: 680,
    maxSpeed: 590,
    driftGrip: 2.35,
    yawPower: 1.0,
    counterAssist: 1.0,
    statSpeed: 84,
    statDrift: 92,
    statControl: 88
  },
  ae86: {
    id: "ae86",
    name: "Sprinter Trueno 86",
    color: "#f8fafc",
    accent: "#111827",
    accel: 650,
    maxSpeed: 565,
    driftGrip: 2.65,
    yawPower: 1.12,
    counterAssist: 1.18,
    statSpeed: 76,
    statDrift: 88,
    statControl: 98
  },
  rx7: {
    id: "rx7",
    name: "Apex FD3S Rotary",
    color: "#ef4444",
    accent: "#facc15",
    accel: 735,
    maxSpeed: 620,
    driftGrip: 2.1,
    yawPower: 1.08,
    counterAssist: 0.9,
    statSpeed: 96,
    statDrift: 96,
    statControl: 80
  }
};

export const AI_LIVERIES: ReadonlyArray<{ specId: CarSpecId; color: string; accent: string }> = [
  { specId: "rx7", color: "#f97316", accent: "#1e293b" },
  { specId: "s15", color: "#10b981", accent: "#f8fafc" },
  { specId: "ae86", color: "#a855f7", accent: "#fde047" },
  { specId: "rx7", color: "#ec4899", accent: "#ffffff" },
  { specId: "s15", color: "#eab308", accent: "#111827" }
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function createCarState(opts: {
  id: string;
  name: string;
  isPlayer: boolean;
  specId: CarSpecId;
  color?: string;
  accent?: string;
  track: RaceTrack;
  gridSlot: number;
  aiSpeedScale?: number;
  aiLaneOffset?: number;
}): CarState {
  const spec = CAR_SPECS[opts.specId];
  const pts = opts.track.points;
  const n = pts.length;
  const backSteps = Math.floor(opts.gridSlot / 2) * 3 + 2;
  const idx = (n - backSteps) % n;
  const pt = pts[idx]!;
  const lateral = (opts.gridSlot % 2 === 0 ? -1 : 1) * 34;

  return {
    id: opts.id,
    name: opts.name,
    isPlayer: opts.isPlayer,
    specId: opts.specId,
    color: opts.color ?? spec.color,
    accent: opts.accent ?? spec.accent,
    x: pt.x + pt.nx * lateral,
    y: pt.y + pt.ny * lateral,
    vx: 0,
    vy: 0,
    angle: Math.atan2(pt.ty, pt.tx),
    yawRate: 0,
    steerAngle: 0,
    rpm: 1150,
    gear: 1,
    boostPressure: 0,
    bodyRoll: 0,
    bodyPitch: 0,
    squash: 0,
    slipAngle: 0,
    driftIntensity: 0,
    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    miniTurboTier: 0,
    miniTurboTimer: 0,
    nitro: 150,
    nitroHeat: 0,
    nitroOverheated: false,
    nitroOverheatTimer: 0,
    nitroBurstTimer: 0,
    overboosting: false,
    drafting: false,
    padCooldowns: {},
    elevation: sampleTerrainHeight(opts.track, pt.x + pt.nx * lateral, pt.y + pt.ny * lateral),
    boosting: false,
    offRoad: false,
    onCurb: false,
    activeDrift: 0,
    driftScore: 0,
    combo: 1,
    comboGraceTimer: 0,
    bestCombo: 1,
    lastClipZoneId: null,
    clipCooldowns: {},
    wallGrindTimer: 0,
    lap: 1,
    trackIdx: idx,
    furthestCheckpoint: 0,
    totalProgress: -backSteps / n,
    finished: false,
    finishTime: 0,
    lapStartTime: 0,
    bestLapMs: 0,
    aiSpeedScale: opts.aiSpeedScale ?? 1.0,
    aiLaneOffset: opts.aiLaneOffset ?? 0
  };
}

function tierForCharge(charge: number): MiniTurboTier {
  if (charge >= 2.95) return 3;
  if (charge >= 1.7) return 2;
  if (charge >= 0.72) return 1;
  return 0;
}

export function stepCarPhysics(
  car: CarState,
  input: CarControlInput,
  track: RaceTrack,
  dt: number,
  eventsOut: DriftEvent[],
  raceElapsedMs: number,
  weather: WeatherKind = "clear",
  allCars?: CarState[]
): void {
  const spec = CAR_SPECS[car.specId];
  const prevDrifting = car.drifting;
  const prevDriftDir = car.driftDir;
  const prevGear = car.gear;
  const prevHoldingNitro = car.boosting && !car.nitroOverheated && car.nitroHeat > 12;

  for (const key of Object.keys(car.clipCooldowns)) {
    const rem = (car.clipCooldowns[key] ?? 0) - dt;
    if (rem <= 0) delete car.clipCooldowns[key];
    else car.clipCooldowns[key] = rem;
  }
  for (const key of Object.keys(car.padCooldowns)) {
    const rem = (car.padCooldowns[key] ?? 0) - dt;
    if (rem <= 0) delete car.padCooldowns[key];
    else car.padCooldowns[key] = rem;
  }

  const speedMag = Math.hypot(car.vx, car.vy);

  if (car.miniTurboTimer > 0) {
    car.miniTurboTimer = Math.max(0, car.miniTurboTimer - dt);
  }
  if (car.nitroBurstTimer > 0) {
    car.nitroBurstTimer = Math.max(0, car.nitroBurstTimer - dt);
  }

  // Overheat cooldown
  if (car.nitroOverheated) {
    car.nitroOverheatTimer = Math.max(0, car.nitroOverheatTimer - dt);
    car.nitroHeat = clamp((car.nitroOverheatTimer / 1.45) * 100, 0, 100);
    if (car.nitroOverheatTimer <= 0) {
      car.nitroOverheated = false;
      car.nitroHeat = 35;
    }
  }

  // Nitro Shockwave Burst (spends 100 nitro = 1 cell)
  if (input.nitroBurst && !car.nitroOverheated && car.nitro >= 100 && car.nitroBurstTimer <= 0) {
    const bCos = Math.cos(car.angle);
    const bSin = Math.sin(car.angle);
    car.nitro = Math.max(0, car.nitro - 100);
    car.nitroBurstTimer = 0.78;
    car.nitroHeat = clamp(car.nitroHeat + 20, 0, 99);
    car.vx += bCos * 260;
    car.vy += bSin * 260;
    car.squash = -0.55;
    eventsOut.push({
      kind: "nitro_burst",
      carId: car.id,
      isPlayer: car.isPlayer,
      x: car.x,
      y: car.y,
      value: 1,
      tier: car.miniTurboTier,
      combo: car.combo
    });
  }

  // Continuous Nitro Boost + Heat + Overboost + Perfect Vent
  const canNitro = input.boost && !car.nitroOverheated && car.nitro > 4;
  if (canNitro) {
    car.nitro = Math.max(0, car.nitro - dt * 48);
    car.nitroHeat = clamp(car.nitroHeat + dt * 38, 0, 100);
    if (car.nitroHeat >= 100) {
      car.nitroOverheated = true;
      car.nitroOverheatTimer = 1.45;
      car.overboosting = false;
      eventsOut.push({
        kind: "nitro_overheat",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: car.x,
        y: car.y,
        value: 1,
        tier: car.miniTurboTier,
        combo: car.combo
      });
    } else {
      car.overboosting = car.nitroHeat >= 55;
    }
  } else {
    if (!car.nitroOverheated && prevHoldingNitro && !input.boost && car.nitroHeat >= 75 && car.nitroHeat < 99) {
      // Perfect Vent reward!
      car.nitroHeat = Math.max(0, car.nitroHeat - 42);
      const ventBonus = 150 * car.combo;
      car.activeDrift += ventBonus;
      car.comboGraceTimer = Math.max(car.comboGraceTimer, 2.0);
      eventsOut.push({
        kind: "nitro_vent",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: car.x,
        y: car.y,
        value: ventBonus,
        tier: car.miniTurboTier,
        combo: car.combo
      });
    }
    car.overboosting = false;
    if (!car.nitroOverheated) {
      car.nitroHeat = Math.max(0, car.nitroHeat - dt * 34);
    }
    car.nitro = Math.min(300, car.nitro + dt * 7.5);
  }

  // Slipstream / Drafting check
  let isDrafting = false;
  if (allCars && speedMag > 190) {
    const fCos = Math.cos(car.angle);
    const fSin = Math.sin(car.angle);
    for (const other of allCars) {
      if (other.id === car.id) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 46 || dist > 265) continue;
      const dot = (dx * fCos + dy * fSin) / dist;
      if (dot > 0.91 && Math.hypot(other.vx, other.vy) > 190) {
        isDrafting = true;
        break;
      }
    }
  }
  if (isDrafting && !car.drafting) {
    eventsOut.push({
      kind: "slipstream",
      carId: car.id,
      isPlayer: car.isPlayer,
      x: car.x,
      y: car.y,
      value: 1,
      tier: car.miniTurboTier,
      combo: car.combo
    });
  }
  car.drafting = isDrafting;
  if (isDrafting) {
    car.nitro = Math.min(300, car.nitro + dt * 24);
  }

  const hasMiniTurbo = car.miniTurboTimer > 0;
  const hasBurst = car.nitroBurstTimer > 0;
  car.boosting = canNitro || hasMiniTurbo || hasBurst;

  const preForward = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);

  // Steering + Yaw Inertia
  const steerFactor = clamp(speedMag / 120, 0, 1);
  const reverseSign = preForward < -28 ? -1 : 1;
  car.steerAngle = input.steer * 0.48;

  const isCounterSteering =
    car.drifting &&
    car.driftDir !== 0 &&
    input.steer !== 0 &&
    Math.sign(input.steer) !== car.driftDir;

  const baseTurnRate = (input.handbrake ? 4.4 : 3.3) * spec.yawPower;
  let targetYaw = input.steer * baseTurnRate * steerFactor * reverseSign;

  if (isCounterSteering) {
    targetYaw *= 0.65 / spec.counterAssist;
  }

  const yawResponse = input.handbrake ? 14 : isCounterSteering ? 16 : 11;
  car.yawRate += (targetYaw - car.yawRate) * Math.min(1, yawResponse * dt);
  car.angle = normalizeAngle(car.angle + car.yawRate * dt);

  // Project existing world velocity onto NEW rotated car frame
  const nCos = Math.cos(car.angle);
  const nSin = Math.sin(car.angle);
  let forwardSpeed = car.vx * nCos + car.vy * nSin;
  let lateralSpeed = -car.vx * nSin + car.vy * nCos;

  // Weather modifiers
  const weatherGripScale = weather === "storm" ? 0.78 : weather === "rain" ? 0.84 : 1.0;
  const weatherBrakeScale = weather === "storm" ? 0.86 : weather === "rain" ? 0.91 : 1.0;

  // Terrain elevation slope force
  const hNow = sampleTerrainHeight(track, car.x, car.y);
  const hAhead = sampleTerrainHeight(track, car.x + nCos * 28, car.y + nSin * 28);
  car.elevation = hNow;
  forwardSpeed -= (hAhead - hNow) * 2.1 * dt;

  // Forward acceleration & braking
  const boostForce = (hasMiniTurbo ? 340 : 0) + (hasBurst ? 420 : 0) + (car.overboosting ? 130 : 0);
  const accelForce = (canNitro ? spec.accel * 1.46 : spec.accel) + boostForce;
  const brakeForce = 740 * weatherBrakeScale;
  let longAccel = 0;

  if (input.throttle > 0) {
    longAccel = input.throttle * accelForce;
    forwardSpeed += longAccel * dt;
  } else if (input.throttle < 0) {
    if (forwardSpeed > 25) {
      longAccel = -brakeForce;
      forwardSpeed -= brakeForce * dt;
    } else {
      longAccel = input.throttle * 340;
      forwardSpeed += longAccel * dt;
    }
  }

  if ((hasMiniTurbo || hasBurst) && input.throttle >= 0) {
    forwardSpeed += (hasBurst ? 260 : 210) * dt;
  }

  // Slip angle & lateral grip curve
  const moveAngle = speedMag > 35 ? Math.atan2(car.vy, car.vx) : car.angle;
  const rawSlip = speedMag > 35 ? normalizeAngle(car.angle - moveAngle) : 0;
  car.slipAngle = rawSlip;

  const absLat = Math.abs(lateralSpeed);
  const absSlip = Math.abs(rawSlip);
  const rawIntensity = clamp((absSlip - 0.12) / 0.72, 0, 1);
  const latIntensity = clamp((absLat - 45) / 220, 0, 1);
  car.driftIntensity = speedMag > 130 ? Math.max(rawIntensity, latIntensity) : 0;

  const isDrifting =
    (input.handbrake && speedMag > 135 && (Math.abs(input.steer) > 0.1 || absLat > 45)) ||
    (car.driftIntensity > 0.24 && speedMag > 155);

  car.drifting = isDrifting;
  if (isDrifting) {
    const dir = Math.abs(rawSlip) > 0.08 ? (rawSlip > 0 ? 1 : -1) : input.steer >= 0 ? 1 : -1;
    car.driftDir = dir as -1 | 1;
  } else if (car.driftIntensity < 0.12) {
    car.driftDir = 0;
  }

  let lateralGrip = 8.9 * weatherGripScale;
  if (input.handbrake) {
    lateralGrip = spec.driftGrip * 0.78 * weatherGripScale;
  } else if (isDrifting) {
    lateralGrip = (isCounterSteering ? spec.driftGrip * 1.15 : spec.driftGrip) * weatherGripScale;
  }
  lateralSpeed *= Math.exp(-lateralGrip * dt);

  if (isCounterSteering && input.throttle > 0) {
    forwardSpeed += absLat * 0.42 * spec.counterAssist * dt;
  }

  // Nitro-Drift synergy: boosting during a drift sustains exit speed
  if (isDrifting && car.boosting) {
    forwardSpeed += 115 * dt;
  }

  const closest = findClosestTrackPoint(track, car.x, car.y, car.trackIdx);
  const halfRoad = track.roadWidth * 0.5;
  car.onCurb = Math.abs(closest.dist - halfRoad) < 15;
  car.offRoad = closest.dist > halfRoad + 8;

  const drag = car.offRoad ? 1.75 : 0.36;
  forwardSpeed *= Math.exp(-drag * dt);
  const bonusTop =
    (hasBurst ? 245 : hasMiniTurbo ? 145 : canNitro ? 185 : 0) +
    (car.overboosting ? 45 : 0) +
    (car.drafting ? 42 : 0);
  const maxForward = (spec.maxSpeed + bonusTop) * car.aiSpeedScale;
  forwardSpeed = clamp(forwardSpeed, -220, maxForward);

  // Storm crosswind nudge
  const stormWindX = weather === "storm" ? 18 * dt : 0;
  const stormWindY = weather === "storm" ? -10 * dt : 0;

  car.vx = nCos * forwardSpeed - nSin * lateralSpeed + stormWindX;
  car.vy = nSin * forwardSpeed + nCos * lateralSpeed + stormWindY;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Gearbox & Turbo spool
  const wheelSpeed = Math.max(Math.abs(forwardSpeed), isDrifting ? speedMag * 1.12 : 0);
  const speedRatio = clamp(wheelSpeed / spec.maxSpeed, 0, 1.24);
  const targetGear = clamp(Math.floor(speedRatio * 4.5) + 1, 1, 5);
  if (targetGear !== prevGear) {
    car.gear = targetGear;
    eventsOut.push({
      kind: "gear_shift",
      carId: car.id,
      isPlayer: car.isPlayer,
      x: car.x,
      y: car.y,
      value: targetGear,
      tier: car.miniTurboTier,
      combo: car.combo
    });
    if (targetGear > prevGear && car.boostPressure > 0.45) {
      eventsOut.push({
        kind: "backfire",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: car.x - nCos * 24,
        y: car.y - nSin * 24,
        value: 1,
        tier: car.miniTurboTier,
        combo: car.combo
      });
    }
  }
  const gearMin = (car.gear - 1) * 0.2;
  const gearSpan = 0.24;
  const inGearRatio = clamp((speedRatio - gearMin) / gearSpan, 0.12, 1.0);
  const targetRpm = 1200 + inGearRatio * 6800 + (isDrifting ? 650 : 0);
  car.rpm += (targetRpm - car.rpm) * Math.min(1, 12 * dt);

  const targetBoost = input.throttle > 0.1 ? clamp(speedRatio * 0.9 + (car.boosting ? 0.3 : 0), 0, 1) : 0;
  car.boostPressure +=
    (targetBoost - car.boostPressure) * Math.min(1, (targetBoost > car.boostPressure ? 3.5 : 6.0) * dt);

  // Weight transfer visuals
  const targetRoll = clamp(lateralSpeed / 250 + input.steer * 0.3, -1, 1);
  const targetPitch = clamp(longAccel / 850 + (hasMiniTurbo || hasBurst ? 0.38 : 0), -1, 1);
  car.bodyRoll += (targetRoll - car.bodyRoll) * Math.min(1, 10 * dt);
  car.bodyPitch += (targetPitch - car.bodyPitch) * Math.min(1, 10 * dt);
  car.squash *= Math.exp(-9 * dt);

  // Drift Initiation, Combo Link & Mini-Turbo
  if (isDrifting && !prevDrifting) {
    car.squash = 0.35;
    eventsOut.push({
      kind: "drift_start",
      carId: car.id,
      isPlayer: car.isPlayer,
      x: car.x,
      y: car.y,
      value: 1,
      tier: car.miniTurboTier,
      combo: car.combo
    });

    if (car.comboGraceTimer > 0 && prevDriftDir !== 0 && car.driftDir !== 0 && car.driftDir !== prevDriftDir) {
      car.combo = Math.min(10, car.combo + 1);
      car.bestCombo = Math.max(car.bestCombo, car.combo);
      car.comboGraceTimer = 2.4;
      const linkBonus = 150 * car.combo;
      car.activeDrift += linkBonus;
      eventsOut.push({
        kind: "combo_link",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: car.x,
        y: car.y,
        value: linkBonus,
        tier: car.miniTurboTier,
        combo: car.combo
      });
    } else if (car.comboGraceTimer > 0) {
      car.comboGraceTimer = Math.max(car.comboGraceTimer, 1.5);
    }
  }

  if (isDrifting) {
    const slipQuality = 0.55 + car.driftIntensity * 0.9;
    const overboostMult = car.overboosting ? 1.35 : 1.0;
    const rate = (speedMag * 0.34 + 65) * slipQuality * car.combo * overboostMult;
    car.activeDrift += rate * dt;
    car.comboGraceTimer = 2.25;
    car.nitro = Math.min(300, car.nitro + dt * (18 + car.driftIntensity * 16));

    const chargeMult = car.boosting ? 1.45 : 1.0;
    car.driftCharge += dt * (0.72 + car.driftIntensity * 0.58) * chargeMult;
    const nextTier = tierForCharge(car.driftCharge);
    if (nextTier > car.miniTurboTier) {
      car.miniTurboTier = nextTier;
      eventsOut.push({
        kind: "tier_up",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: car.x,
        y: car.y,
        value: nextTier,
        tier: nextTier,
        combo: car.combo
      });
    }
  } else {
    if (car.miniTurboTier > 0 && car.driftIntensity < 0.17) {
      const releasedTier = car.miniTurboTier;
      const speedKick = releasedTier === 3 ? 255 : releasedTier === 2 ? 175 : 115;
      const duration = releasedTier === 3 ? 1.35 : releasedTier === 2 ? 0.9 : 0.55;
      const nitroBonus = releasedTier * 18;
      const scoreBonus = releasedTier * 180 * car.combo;

      car.vx += nCos * speedKick;
      car.vy += nSin * speedKick;
      car.miniTurboTimer = Math.max(car.miniTurboTimer, duration);
      car.nitro = Math.min(300, car.nitro + nitroBonus);
      car.activeDrift += scoreBonus;
      car.squash = -0.45;
      car.driftCharge = 0;
      car.miniTurboTier = 0;

      eventsOut.push({
        kind: "mini_turbo",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: car.x - nCos * 22,
        y: car.y - nSin * 22,
        value: scoreBonus,
        tier: releasedTier,
        combo: car.combo
      });
    } else if (car.driftIntensity < 0.14) {
      car.driftCharge = Math.max(0, car.driftCharge - dt * 1.8);
    }

    if (car.comboGraceTimer > 0) {
      car.comboGraceTimer = Math.max(0, car.comboGraceTimer - dt);
      if (car.comboGraceTimer === 0 && car.activeDrift > 0) {
        car.driftScore += Math.round(car.activeDrift);
        car.activeDrift = 0;
        car.combo = 1;
      }
    }
  }

  const post = findClosestTrackPoint(track, car.x, car.y, closest.index);
  const maxBarrier = halfRoad + 54;

  // On-track Nitro Boost Pads
  for (const pad of track.boostPads) {
    if (car.padCooldowns[pad.id]) continue;
    if (Math.hypot(car.x - pad.x, car.y - pad.y) <= pad.radius + 14) {
      car.padCooldowns[pad.id] = 3.8;
      car.nitro = Math.min(300, car.nitro + 52);
      car.vx += nCos * 125;
      car.vy += nSin * 125;
      car.miniTurboTimer = Math.max(car.miniTurboTimer, 0.36);
      car.squash = -0.35;
      eventsOut.push({
        kind: "nitro_pad",
        carId: car.id,
        isPlayer: car.isPlayer,
        x: pad.x,
        y: pad.y,
        value: 52,
        tier: car.miniTurboTier,
        combo: car.combo
      });
    }
  }

  // Clipping Zones detection
  if (isDrifting) {
    for (const cz of track.clippingZones) {
      if (car.clipCooldowns[cz.id]) continue;
      const inRange =
        cz.startIdx <= cz.endIdx
          ? post.index >= cz.startIdx && post.index <= cz.endIdx
          : post.index >= cz.startIdx || post.index <= cz.endIdx;
      if (!inRange) continue;

      const targetOffset = cz.side * (halfRoad - (cz.kind === "apex" ? 26 : 4));
      const distFromZone = Math.abs(post.signedOffset - targetOffset);
      const tolerance = cz.kind === "apex" ? 42 : 34;

      if (distFromZone <= tolerance) {
        car.clipCooldowns[cz.id] = 3.2;
        car.lastClipZoneId = cz.id;
        const pts = (cz.kind === "wall" ? 400 : 300) * car.combo;
        car.activeDrift += pts;
        car.comboGraceTimer = Math.max(car.comboGraceTimer, 2.4);
        car.driftCharge += cz.kind === "wall" ? 0.55 : 0.42;
        car.nitro = Math.min(300, car.nitro + (cz.kind === "wall" ? 42 : 32));

        const nextTier = tierForCharge(car.driftCharge);
        if (nextTier > car.miniTurboTier) {
          car.miniTurboTier = nextTier;
          eventsOut.push({
            kind: "tier_up",
            carId: car.id,
            isPlayer: car.isPlayer,
            x: car.x,
            y: car.y,
            value: nextTier,
            tier: nextTier,
            combo: car.combo
          });
        }

        eventsOut.push({
          kind: cz.kind === "wall" ? "wall_kiss" : "apex_clip",
          carId: car.id,
          isPlayer: car.isPlayer,
          x: car.x,
          y: car.y,
          value: pts,
          tier: car.miniTurboTier,
          combo: car.combo
        });
      }
    }
  }

  // Outer barrier tangential wall-slide
  if (post.dist > maxBarrier) {
    const dx = car.x - post.point.x;
    const dy = car.y - post.point.y;
    const len = Math.hypot(dx, dy) || 1;
    const nxOut = dx / len;
    const nyOut = dy / len;
    car.x = post.point.x + nxOut * maxBarrier;
    car.y = post.point.y + nyOut * maxBarrier;

    const vn = car.vx * nxOut + car.vy * nyOut;
    if (vn > 0) {
      car.vx -= nxOut * vn * 1.18;
      car.vy -= nyOut * vn * 1.18;
      car.vx *= 0.91;
      car.vy *= 0.91;
      car.wallGrindTimer = 0.14;
      car.squash = 0.3;

      if (vn > 340 && car.activeDrift > 0) {
        car.activeDrift = 0;
        car.combo = 1;
        car.comboGraceTimer = 0;
        car.driftCharge = 0;
        car.miniTurboTier = 0;
        eventsOut.push({
          kind: "wall_crash",
          carId: car.id,
          isPlayer: car.isPlayer,
          x: car.x,
          y: car.y,
          value: Math.round(vn),
          tier: 0,
          combo: 1
        });
      }
    }
  } else {
    car.wallGrindTimer = Math.max(0, car.wallGrindTimer - dt);
  }

  // Lap & Checkpoint tracking
  const nPts = track.points.length;
  const prevIdx = car.trackIdx;
  const nextIdx = post.index;
  car.trackIdx = nextIdx;

  const progressFraction = nextIdx / nPts;
  if (progressFraction > car.furthestCheckpoint && progressFraction - car.furthestCheckpoint < 0.35) {
    car.furthestCheckpoint = progressFraction;
  }

  if (prevIdx > nPts * 0.78 && nextIdx < nPts * 0.22 && car.furthestCheckpoint > 0.65) {
    const lapTime = Math.max(0, raceElapsedMs - car.lapStartTime);
    if (lapTime > 1500 && (car.bestLapMs === 0 || lapTime < car.bestLapMs)) {
      car.bestLapMs = lapTime;
    }
    car.lapStartTime = raceElapsedMs;
    car.lap += 1;
    car.furthestCheckpoint = progressFraction;
    eventsOut.push({
      kind: "lap",
      carId: car.id,
      isPlayer: car.isPlayer,
      x: car.x,
      y: car.y,
      value: car.lap,
      tier: car.miniTurboTier,
      combo: car.combo
    });
  }

  car.totalProgress = car.lap - 1 + nextIdx / nPts;
}

export function resolveCarCollisions(cars: CarState[]): void {
  const minDist = 30;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i]!;
      const b = cars[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < minDist) {
        const nx = dx / d;
        const ny = dy / d;
        const push = (minDist - d) * 0.5;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const rel = rvx * nx + rvy * ny;
        if (rel < 0) {
          const imp = -rel * 0.55;
          a.vx -= nx * imp;
          a.vy -= ny * imp;
          b.vx += nx * imp;
          b.vy += ny * imp;
        }
      }
    }
  }
}

export function computeAiInput(
  car: CarState,
  track: RaceTrack,
  difficulty: BotDifficulty,
  playerProgress?: number
): CarControlInput {
  const pts = track.points;
  const n = pts.length;
  const speed = Math.hypot(car.vx, car.vy);
  const lookAheadSteps = Math.round(clamp(speed / 38, 7, 19));
  const targetPt = pts[(car.trackIdx + lookAheadSteps) % n]!;
  const farPt = pts[(car.trackIdx + lookAheadSteps + 9) % n]!;
  const apexPt = pts[(car.trackIdx + 10) % n]!;

  // Apex-cutting racing line: dive toward inner apex on corner entry, swing wide on exit
  const halfRoad = track.roadWidth * 0.5;
  const upcomingCurv = Math.abs(apexPt.curvature) > Math.abs(targetPt.curvature) ? apexPt.curvature : targetPt.curvature;
  const apexOffset =
    Math.abs(upcomingCurv) > 0.0011
      ? Math.sign(upcomingCurv) * halfRoad * 0.44
      : car.aiLaneOffset * 0.45;

  const tx = targetPt.x + targetPt.nx * apexOffset;
  const ty = targetPt.y + targetPt.ny * apexOffset;

  const desiredAngle = Math.atan2(ty - car.y, tx - car.x);
  const angleErr = normalizeAngle(desiredAngle - car.angle);
  const steer = clamp(angleErr * 2.55, -1, 1);

  const cornerSeverity = Math.max(Math.abs(targetPt.curvature), Math.abs(farPt.curvature));
  let diffScale = difficulty === "hard" ? 1.13 : difficulty === "easy" ? 0.94 : 1.05;

  // Gentle competitive catch-up when trailing behind player on medium/hard
  if (difficulty !== "easy" && playerProgress !== undefined && playerProgress - car.totalProgress > 0.12) {
    const gap = Math.min(0.5, playerProgress - car.totalProgress - 0.12);
    diffScale += gap * (difficulty === "hard" ? 0.18 : 0.13);
  }
  car.aiSpeedScale = diffScale;

  // Anti-stuck recovery if speed drops near a wall
  if (speed < 75) {
    const recPt = pts[(car.trackIdx + 4) % n]!;
    const recAng = Math.atan2(recPt.y - car.y, recPt.x - car.x);
    const recErr = normalizeAngle(recAng - car.angle);
    return {
      throttle: 1.0,
      steer: clamp(recErr * 2.6, -1, 1),
      handbrake: false,
      boost: false,
      nitroBurst: false
    };
  }

  const handbrake = cornerSeverity > 0.0017 && speed > 310 && Math.abs(angleErr) > 0.22;
  const throttle = cornerSeverity > 0.0029 && speed > 510 && Math.abs(angleErr) > 0.45 ? 0.72 : 1.0;
  const straightClear = cornerSeverity < 0.00105 && Math.abs(angleErr) < 0.2;
  const boost = straightClear && !car.nitroOverheated && car.nitro > 45 && car.nitroHeat < 84;
  const burstThreshold = difficulty === "hard" ? 105 : difficulty === "medium" ? 145 : 999;
  const nitroBurst =
    straightClear && !car.nitroOverheated && car.nitro >= burstThreshold && car.nitroBurstTimer <= 0;

  return { throttle, steer, handbrake, boost, nitroBurst };
}
