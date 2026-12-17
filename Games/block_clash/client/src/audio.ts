class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  playMove(): void {
    this.tone(360, 0.035, "sine", 0.05);
  }

  playRotate(): void {
    this.tone(520, 0.05, "triangle", 0.07);
  }

  playHardDrop(): void {
    this.tone(140, 0.09, "triangle", 0.14);
  }

  playClear(lines: number): void {
    const base = 440 + lines * 85;
    this.tone(base, 0.14, "sine", 0.12);
    if (lines >= 4) {
      setTimeout(() => this.tone(base * 1.25, 0.18, "triangle", 0.14), 55);
    }
  }

  playGarbage(): void {
    this.tone(110, 0.16, "sawtooth", 0.09);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }
}

export const sound = new SoundEngine();
