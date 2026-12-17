import type { CarState, DriftEvent, MiniTurboTier, WeatherKind } from "./types";

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  private screechFilterA: BiquadFilterNode | null = null;
  private screechFilterB: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;

  private rumbleFilter: BiquadFilterNode | null = null;
  private rumbleGain: GainNode | null = null;

  private weatherFilter: BiquadFilterNode | null = null;
  private weatherGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private flutterNoiseGain: GainNode | null = null;
  private prevThrottleHigh = false;

  private muted = false;
  private unlocked = false;
  private initializedNodes = false;

  constructor() {
    const unlock = (): void => {
      this.unlocked = true;
      if (!this.ctx && typeof window.AudioContext !== "undefined") {
        try {
          this.ctx = new window.AudioContext();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      if (this.ctx && !this.initializedNodes) {
        this.setupContinuousLayers(this.ctx);
      }
    };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true, passive: true });
  }

  private setupContinuousLayers(ctx: AudioContext): void {
    this.initializedNodes = true;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.72;
    master.connect(ctx.destination);
    this.masterGain = master;

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;

    // 1. Engine Synth
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscB.type = "triangle";
    oscA.frequency.value = 55;
    oscB.frequency.value = 27.5;

    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = ((3 + 12) * x * 20 * (Math.PI / 180)) / (Math.PI + 12 * Math.abs(x));
    }
    shaper.curve = curve;
    shaper.oversample = "2x";

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = "lowpass";
    engFilter.frequency.value = 340;
    engFilter.Q.value = 1.6;

    const engGain = ctx.createGain();
    engGain.gain.value = 0;

    oscA.connect(shaper);
    oscB.connect(shaper);
    shaper.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);
    oscA.start();
    oscB.start();

    this.engineOscA = oscA;
    this.engineOscB = oscB;
    this.engineFilter = engFilter;
    this.engineGain = engGain;

    // 2. Turbo Spool + Flutter
    const tOsc = ctx.createOscillator();
    tOsc.type = "sine";
    tOsc.frequency.value = 600;
    const tGain = ctx.createGain();
    tGain.gain.value = 0;
    tOsc.connect(tGain);
    tGain.connect(master);
    tOsc.start();
    this.turboOsc = tOsc;
    this.turboGain = tGain;

    const flutterSrc = ctx.createBufferSource();
    flutterSrc.buffer = buf;
    flutterSrc.loop = true;
    const flutterFilter = ctx.createBiquadFilter();
    flutterFilter.type = "bandpass";
    flutterFilter.frequency.value = 2200;
    flutterFilter.Q.value = 4.2;
    const flutterGain = ctx.createGain();
    flutterGain.gain.value = 0;
    flutterSrc.connect(flutterFilter);
    flutterFilter.connect(flutterGain);
    flutterGain.connect(master);
    flutterSrc.start();
    this.flutterNoiseGain = flutterGain;

    // 3. Tire Screech
    const scSrc = ctx.createBufferSource();
    scSrc.buffer = buf;
    scSrc.loop = true;
    const scFiltA = ctx.createBiquadFilter();
    scFiltA.type = "bandpass";
    scFiltA.frequency.value = 1650;
    scFiltA.Q.value = 5.5;
    const scFiltB = ctx.createBiquadFilter();
    scFiltB.type = "bandpass";
    scFiltB.frequency.value = 3100;
    scFiltB.Q.value = 7.0;
    const scGain = ctx.createGain();
    scGain.gain.value = 0;

    scSrc.connect(scFiltA);
    scSrc.connect(scFiltB);
    scFiltA.connect(scGain);
    scFiltB.connect(scGain);
    scGain.connect(master);
    scSrc.start();

    this.screechFilterA = scFiltA;
    this.screechFilterB = scFiltB;
    this.screechGain = scGain;

    // 4. Curb / Gravel Rumble
    const rSrc = ctx.createBufferSource();
    rSrc.buffer = buf;
    rSrc.loop = true;
    const rFilter = ctx.createBiquadFilter();
    rFilter.type = "lowpass";
    rFilter.frequency.value = 180;
    const rGain = ctx.createGain();
    rGain.gain.value = 0;
    rSrc.connect(rFilter);
    rFilter.connect(rGain);
    rGain.connect(master);
    rSrc.start();
    this.rumbleFilter = rFilter;
    this.rumbleGain = rGain;

    // 5. Weather Ambient (Rain/Storm/Wind)
    const wSrc = ctx.createBufferSource();
    wSrc.buffer = buf;
    wSrc.loop = true;
    const wFilter = ctx.createBiquadFilter();
    wFilter.type = "bandpass";
    wFilter.frequency.value = 2200;
    wFilter.Q.value = 0.7;
    const wGain = ctx.createGain();
    wGain.gain.value = 0;
    wSrc.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(master);
    wSrc.start();
    this.weatherFilter = wFilter;
    this.weatherGain = wGain;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  silenceContinuous(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
    this.turboGain?.gain.setTargetAtTime(0, now, 0.06);
    this.screechGain?.gain.setTargetAtTime(0, now, 0.05);
    this.rumbleGain?.gain.setTargetAtTime(0, now, 0.05);
    this.weatherGain?.gain.setTargetAtTime(0, now, 0.08);
  }

  updateWeather(weather: WeatherKind, active: boolean): void {
    if (this.muted || !this.unlocked || !this.ctx || !this.initializedNodes) return;
    const now = this.ctx.currentTime;
    if (!active || weather === "clear") {
      this.weatherGain?.gain.setTargetAtTime(0, now, 0.12);
      return;
    }
    if (weather === "rain") {
      this.weatherFilter?.frequency.setTargetAtTime(2400, now, 0.1);
      this.weatherGain?.gain.setTargetAtTime(0.028, now, 0.15);
    } else if (weather === "storm") {
      this.weatherFilter?.frequency.setTargetAtTime(1400, now, 0.1);
      this.weatherGain?.gain.setTargetAtTime(0.05, now, 0.15);
    } else {
      this.weatherFilter?.frequency.setTargetAtTime(380, now, 0.1);
      this.weatherGain?.gain.setTargetAtTime(0.02, now, 0.15);
    }
  }

  playThunder(): void {
    if (this.muted || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.tone(this.ctx, 76, 0.16, 1.15, "sawtooth", now, 28);
    this.playNoiseBurst(this.ctx, 0.18, 1.25, 220, now);
  }

  updateFromCar(car: CarState, throttleActive: boolean): void {
    if (this.muted || !this.unlocked || !this.ctx || !this.initializedNodes) return;
    const now = this.ctx.currentTime;
    const speed = Math.hypot(car.vx, car.vy);

    const baseFreq = 36 + (car.rpm / 8000) * 145 + (car.overboosting ? 18 : 0);
    this.engineOscA?.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.engineOscB?.frequency.setTargetAtTime(baseFreq * 0.502, now, 0.03);
    this.engineFilter?.frequency.setTargetAtTime(
      260 +
        (throttleActive ? 1450 : 450) * (car.rpm / 8000) +
        (car.boosting ? 750 : 0) +
        (car.overboosting ? 450 : 0),
      now,
      0.04
    );
    this.engineGain?.gain.setTargetAtTime(throttleActive ? 0.095 : 0.055, now, 0.05);

    this.turboOsc?.frequency.setTargetAtTime(
      650 + car.boostPressure * 3100 + (car.overboosting ? 550 : 0),
      now,
      0.08
    );
    this.turboGain?.gain.setTargetAtTime(car.boostPressure * 0.028, now, 0.08);
    if (this.prevThrottleHigh && !throttleActive && car.boostPressure > 0.36) {
      this.triggerTurboFlutter();
    }
    this.prevThrottleHigh = throttleActive;

    const slip = car.driftIntensity;
    const screechTarget = slip > 0.16 && speed > 130 ? Math.min(0.11, (slip - 0.16) * 0.13) : 0;
    this.screechGain?.gain.setTargetAtTime(screechTarget, now, 0.03);
    this.screechFilterA?.frequency.setTargetAtTime(1400 + slip * 850, now, 0.04);
    this.screechFilterB?.frequency.setTargetAtTime(2800 + slip * 1200, now, 0.04);

    const rumbleLevel =
      car.offRoad && speed > 60 ? 0.085 : car.onCurb && speed > 110 ? 0.05 : 0;
    this.rumbleGain?.gain.setTargetAtTime(rumbleLevel, now, 0.03);
    this.rumbleFilter?.frequency.setTargetAtTime(car.onCurb ? 240 : 150, now, 0.04);
  }

  private triggerTurboFlutter(): void {
    if (!this.ctx || !this.flutterNoiseGain || this.muted) return;
    const now = this.ctx.currentTime;
    const g = this.flutterNoiseGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(0.08, now);
    for (let i = 1; i <= 5; i++) {
      const t = now + i * 0.042;
      g.setTargetAtTime(0.004, t - 0.015, 0.008);
      g.setTargetAtTime(0.075 * (1 - i * 0.14), t, 0.008);
    }
    g.setTargetAtTime(0, now + 0.27, 0.03);
  }

  handleDriftEvent(ev: DriftEvent): void {
    if (!ev.isPlayer || this.muted || !this.unlocked || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (ev.kind === "drift_start") {
      this.tone(ctx, 210, 0.055, 0.07, "triangle", now, 110);
    } else if (ev.kind === "tier_up") {
      this.playTierChime(ctx, ev.tier, now);
    } else if (ev.kind === "mini_turbo") {
      const base = ev.tier === 3 ? 220 : ev.tier === 2 ? 185 : 155;
      this.tone(ctx, base, 0.12, 0.22, "sawtooth", now, base * 2.4);
      this.tone(ctx, 90, 0.14, 0.18, "sine", now, 45);
      this.playNoiseBurst(ctx, 0.11, 0.24, 1800, now);
    } else if (ev.kind === "nitro_burst") {
      this.tone(ctx, 145, 0.17, 0.26, "sine", now, 36);
      this.tone(ctx, 320, 0.12, 0.28, "sawtooth", now, 1380);
      this.playNoiseBurst(ctx, 0.14, 0.28, 2200, now);
    } else if (ev.kind === "nitro_overheat") {
      this.playNoiseBurst(ctx, 0.13, 0.45, 2900, now);
      this.tone(ctx, 260, 0.08, 0.22, "sawtooth", now, 95);
    } else if (ev.kind === "nitro_vent") {
      this.triggerTurboFlutter();
      this.tone(ctx, 880, 0.08, 0.14, "sine", now, 1174.66);
    } else if (ev.kind === "nitro_pad") {
      this.tone(ctx, 523.25, 0.07, 0.08, "triangle", now);
      this.tone(ctx, 659.25, 0.07, 0.09, "triangle", now + 0.05);
      this.tone(ctx, 1046.5, 0.08, 0.14, "sine", now + 0.1);
    } else if (ev.kind === "slipstream") {
      this.playNoiseBurst(ctx, 0.055, 0.18, 1200, now);
    } else if (ev.kind === "combo_link") {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
      const freq = scale[Math.min(scale.length - 1, Math.max(0, ev.combo - 2))] ?? 659.25;
      this.tone(ctx, freq, 0.08, 0.14, "triangle", now, freq * 1.06);
    } else if (ev.kind === "apex_clip" || ev.kind === "wall_kiss") {
      const f1 = ev.kind === "wall_kiss" ? 987.77 : 783.99;
      this.tone(ctx, f1, 0.08, 0.11, "sine", now);
      this.tone(ctx, f1 * 1.5, 0.07, 0.15, "triangle", now + 0.04);
    } else if (ev.kind === "backfire") {
      this.tone(ctx, 135, 0.1, 0.09, "triangle", now, 42);
      this.playNoiseBurst(ctx, 0.08, 0.07, 500, now);
    } else if (ev.kind === "wall_crash") {
      this.tone(ctx, 95, 0.15, 0.16, "sawtooth", now, 38);
      this.playNoiseBurst(ctx, 0.1, 0.14, 340, now);
    } else if (ev.kind === "lap") {
      this.tone(ctx, 587.33, 0.08, 0.11, "triangle", now);
      this.tone(ctx, 880, 0.09, 0.16, "triangle", now + 0.08);
    } else if (ev.kind === "finish") {
      this.tone(ctx, 523.25, 0.09, 0.12, "triangle", now);
      this.tone(ctx, 659.25, 0.09, 0.12, "triangle", now + 0.09);
      this.tone(ctx, 783.99, 0.1, 0.25, "triangle", now + 0.18);
      this.tone(ctx, 1046.5, 0.1, 0.34, "sine", now + 0.28);
    }
  }

  playCountdown(go: boolean): void {
    if (this.muted || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (go) {
      this.tone(this.ctx, 880, 0.1, 0.24, "triangle", now, 1046.5);
    } else {
      this.tone(this.ctx, 440, 0.07, 0.11, "sine", now);
    }
  }

  private playTierChime(ctx: AudioContext, tier: MiniTurboTier, now: number): void {
    if (tier === 1) {
      this.tone(ctx, 523.25, 0.075, 0.12, "triangle", now);
    } else if (tier === 2) {
      this.tone(ctx, 659.25, 0.085, 0.13, "triangle", now);
      this.tone(ctx, 783.99, 0.06, 0.14, "sine", now + 0.04);
    } else if (tier === 3) {
      this.tone(ctx, 783.99, 0.09, 0.14, "triangle", now);
      this.tone(ctx, 1046.5, 0.09, 0.2, "sine", now + 0.04);
      this.tone(ctx, 1318.5, 0.065, 0.22, "sine", now + 0.08);
    }
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    gainLevel: number,
    duration: number,
    type: OscillatorType,
    startTime: number,
    endFreq?: number
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(gainLevel, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    gainLevel: number,
    duration: number,
    freq: number,
    startTime: number
  ): void {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }
}

export const audioEngine = new ProceduralAudioEngine();
