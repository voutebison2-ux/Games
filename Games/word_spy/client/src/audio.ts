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

  playFlip(good: boolean): void {
    this.tone(good ? 580 : 240, 0.1, good ? "sine" : "triangle", 0.1);
  }

  playClue(): void {
    this.tone(480, 0.08, "sine", 0.09);
  }

  playAssassin(): void {
    this.tone(110, 0.35, "sawtooth", 0.16);
  }

  playWin(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.14, "sine", 0.1), i * 75);
    });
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
