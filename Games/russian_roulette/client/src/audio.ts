class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;
  private chosenAudio: HTMLAudioElement;
  private lastPlayedRoundKey = "";

  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private heartbeatTimer: number | null = null;

  constructor() {
    this.chosenAudio = new Audio("./assets/chosen.mp3");
    this.chosenAudio.preload = "auto";
    this.chosenAudio.loop = false;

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
    };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true, passive: true });
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    if (next) this.stopSuspenseAudio();
  }

  setChosenSoundUrl(url: string | null): void {
    const target = url && url.trim() ? url : "./assets/chosen.mp3";
    if (this.chosenAudio.src !== target && !this.chosenAudio.src.endsWith(target.replace("./", "/"))) {
      this.chosenAudio.pause();
      this.chosenAudio.src = target;
      this.chosenAudio.load();
    }
  }

  playCylinderSnap(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(this.ctx, 420, 0.08, 0.05, "triangle", now, 180);
    this.tone(this.ctx, 1350, 0.05, 0.035, "square", now + 0.02, 720);
  }

  playTick(pitchScale = 1): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const baseFreq = Math.max(480, Math.min(1450, 920 * pitchScale));
    this.tone(this.ctx, baseFreq, 0.048, 0.026, "triangle", now, baseFreq * 0.42);
  }

  startSuspenseAudio(durationMs: number): void {
    this.stopSuspenseAudio();
    if (this.muted || !this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const durSec = Math.max(1.5, durationMs / 1000);

    // Rising low-pass sub-bass tension drone
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(52, now);
    osc.frequency.exponentialRampToValueAtTime(96, now + durSec);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(140, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + durSec);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + durSec * 0.78);
    gain.gain.linearRampToValueAtTime(0.0001, now + durSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.05);
    this.droneOsc = osc;
    this.droneGain = gain;

    // Escalating lub-dub heartbeat: ~820ms -> ~390ms
    const startMs = performance.now();
    const scheduleBeat = (): void => {
      const elapsed = performance.now() - startMs;
      if (elapsed >= durationMs - 250 || this.muted || !this.ctx) {
        this.heartbeatTimer = null;
        return;
      }
      const progress = Math.min(1, elapsed / durationMs);
      const tNow = this.ctx.currentTime;
      const vol = 0.09 + progress * 0.11;
      // Lub
      this.tone(this.ctx, 58, vol, 0.09, "sine", tNow, 38);
      // Dub
      this.tone(this.ctx, 46, vol * 0.8, 0.11, "sine", tNow + 0.13, 32);

      const nextInterval = Math.round(820 - progress * 430);
      this.heartbeatTimer = window.setTimeout(scheduleBeat, nextInterval);
    };
    scheduleBeat();
  }

  stopSuspenseAudio(): void {
    if (this.heartbeatTimer !== null) {
      window.clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.droneGain && this.ctx) {
      try {
        this.droneGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      } catch {
        // Ignore
      }
    }
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
      } catch {
        // Ignore
      }
      this.droneOsc = null;
      this.droneGain = null;
    }
  }

  playHeavyLock(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(this.ctx, 210, 0.11, 0.08, "triangle", now, 75);
    this.tone(this.ctx, 56, 0.16, 0.14, "sine", now + 0.14, 34);
  }

  playSlowHammerCock(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(this.ctx, 720, 0.055, 0.03, "square", now, 980);
    this.tone(this.ctx, 880, 0.065, 0.03, "square", now + 0.24, 1240);
    this.tone(this.ctx, 1320, 0.085, 0.045, "square", now + 0.52, 640);
  }

  playBang(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.34);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.075));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.tone(ctx, 130, 0.24, 0.18, "sawtooth", now, 36);
  }

  /**
   * For the chosen player: unmute, set volume to maximum (1.0),
   * and play the bundled/imported sound strictly ONCE for this round.
   */
  playChosenMaxOnce(roundKey: string): void {
    if (this.lastPlayedRoundKey === roundKey) return;
    this.lastPlayedRoundKey = roundKey;

    try {
      this.chosenAudio.pause();
      this.chosenAudio.currentTime = 0;
      this.chosenAudio.muted = false;
      this.chosenAudio.volume = 1.0;
      this.chosenAudio.loop = false;
      void this.chosenAudio.play().catch(() => {});
    } catch {
      // Ignore autoplay blocks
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
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(gainLevel, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const soundEngine = new SoundEngine();
