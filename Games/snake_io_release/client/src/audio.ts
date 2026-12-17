export type SoundEffect = "eat" | "kill" | "die" | "zone";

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
    if (kind === "eat") {
      this.tone(ctx, 560, 0.025, 0.045, "sine", now, 780);
    } else if (kind === "kill") {
      this.tone(ctx, 440, 0.05, 0.09, "triangle", now, 880);
      this.tone(ctx, 660, 0.05, 0.12, "triangle", now + 0.06, 990);
    } else if (kind === "die") {
      this.tone(ctx, 280, 0.06, 0.22, "sawtooth", now, 80);
    } else if (kind === "zone") {
      this.tone(ctx, 320, 0.035, 0.12, "triangle", now, 220);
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
