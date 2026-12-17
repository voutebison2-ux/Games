class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;
  private chosenAudio: HTMLAudioElement;
  private lastPlayedRoundKey = "";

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
  }

  setChosenSoundUrl(url: string | null): void {
    const target = url && url.trim() ? url : "./assets/chosen.mp3";
    if (this.chosenAudio.src !== target && !this.chosenAudio.src.endsWith(target.replace("./", "/"))) {
      this.chosenAudio.pause();
      this.chosenAudio.src = target;
      this.chosenAudio.load();
    }
  }

  playTick(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(this.ctx, 980, 0.045, 0.025, "triangle", now, 420);
  }

  playCock(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.tone(this.ctx, 520, 0.06, 0.06, "square", now, 760);
  }

  playBang(): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Short punchy gunshot burst
    const bufSize = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.055));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  /**
   * For the chosen player: unmute, set volume to maximum (1.0),
   * and play the bundled sound strictly ONCE for this round.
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
