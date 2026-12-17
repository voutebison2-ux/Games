export type SoundEffect = "card" | "draw" | "action" | "wild" | "uno" | "catch" | "win" | "chat";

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

    if (kind === "card") {
      this.tone(ctx, 440, 0.04, 0.045, "triangle", now, 620);
    } else if (kind === "draw") {
      this.tone(ctx, 280, 0.035, 0.055, "sine", now, 360);
    } else if (kind === "action") {
      this.tone(ctx, 520, 0.045, 0.07, "triangle", now);
      this.tone(ctx, 740, 0.04, 0.08, "triangle", now + 0.06);
    } else if (kind === "wild") {
      this.tone(ctx, 440, 0.04, 0.07, "sine", now);
      this.tone(ctx, 554.37, 0.04, 0.07, "sine", now + 0.05);
      this.tone(ctx, 659.25, 0.05, 0.11, "sine", now + 0.1);
    } else if (kind === "uno") {
      this.tone(ctx, 660, 0.06, 0.08, "triangle", now);
      this.tone(ctx, 880, 0.07, 0.14, "triangle", now + 0.07);
    } else if (kind === "catch") {
      this.tone(ctx, 260, 0.06, 0.09, "sawtooth", now, 160);
    } else if (kind === "win") {
      this.tone(ctx, 523.25, 0.06, 0.14, "triangle", now);
      this.tone(ctx, 659.25, 0.06, 0.14, "triangle", now + 0.08);
      this.tone(ctx, 783.99, 0.07, 0.22, "triangle", now + 0.16);
    } else if (kind === "chat") {
      this.tone(ctx, 880, 0.025, 0.04, "sine", now);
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
