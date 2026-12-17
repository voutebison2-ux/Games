export type SoundEffect = "beep" | "go" | "lap" | "nitro" | "finish" | "bump";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;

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
    };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true, passive: true });
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
  }

  play(kind: SoundEffect): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (kind === "beep") {
      this.tone(ctx, 440, 0.04, 0.09, "sine", now);
    } else if (kind === "go") {
      this.tone(ctx, 880, 0.06, 0.18, "triangle", now);
    } else if (kind === "lap") {
      this.tone(ctx, 587.33, 0.05, 0.1, "triangle", now);
      this.tone(ctx, 880, 0.05, 0.14, "triangle", now + 0.09);
    } else if (kind === "nitro") {
      this.tone(ctx, 180, 0.04, 0.16, "sawtooth", now, 520);
    } else if (kind === "bump") {
      this.tone(ctx, 110, 0.04, 0.07, "sawtooth", now, 65);
    } else if (kind === "finish") {
      this.tone(ctx, 523.25, 0.06, 0.12, "triangle", now);
      this.tone(ctx, 659.25, 0.06, 0.12, "triangle", now + 0.09);
      this.tone(ctx, 783.99, 0.07, 0.24, "triangle", now + 0.18);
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
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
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
