export type SoundEffect = "place" | "fire" | "hit" | "miss" | "sunk" | "win" | "lose" | "chat";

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

    if (kind === "place") {
      this.tone(ctx, 260, 0.04, 0.06, "triangle", now, 340);
    } else if (kind === "fire") {
      this.tone(ctx, 320, 0.05, 0.09, "sawtooth", now, 110);
    } else if (kind === "hit") {
      this.tone(ctx, 180, 0.07, 0.12, "sawtooth", now, 75);
      this.tone(ctx, 440, 0.05, 0.08, "triangle", now + 0.03, 220);
    } else if (kind === "miss") {
      this.tone(ctx, 360, 0.035, 0.09, "sine", now, 190);
    } else if (kind === "sunk") {
      this.tone(ctx, 150, 0.08, 0.18, "sawtooth", now, 55);
      this.tone(ctx, 520, 0.06, 0.14, "triangle", now + 0.08, 260);
      this.tone(ctx, 120, 0.06, 0.22, "sine", now + 0.16, 48);
    } else if (kind === "win") {
      this.tone(ctx, 523.25, 0.06, 0.13, "triangle", now);
      this.tone(ctx, 659.25, 0.06, 0.13, "triangle", now + 0.09);
      this.tone(ctx, 783.99, 0.07, 0.22, "triangle", now + 0.18);
    } else if (kind === "lose") {
      this.tone(ctx, 329.63, 0.05, 0.14, "sine", now);
      this.tone(ctx, 261.63, 0.05, 0.18, "sine", now + 0.12);
      this.tone(ctx, 196.0, 0.05, 0.24, "sine", now + 0.24);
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
