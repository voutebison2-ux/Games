import { audioEngine } from "./audio";
import { coop } from "./coop";
import { t, type TranslationKey } from "./i18n";
import {
  AI_LIVERIES,
  CAR_SPECS,
  computeAiInput,
  createCarState,
  resolveCarCollisions,
  stepCarPhysics
} from "./physics";
import { DriftRenderer, renderTrackPreviewCanvas } from "./renderer";
import { ALL_TRACK_IDS, getTrack } from "./tracks";
import type {
  CarControlInput,
  CarSpecId,
  CarState,
  DriftEvent,
  GameMode,
  Lang,
  MapVoteOption,
  PersistedStats,
  RaceTrack,
  RemotePeerState,
  ThemePalette,
  TimeOfDay,
  TrackId,
  WeatherKind
} from "./types";

type ScreenPhase = "warmup" | "countdown" | "racing" | "finished";
type SubModal = "none" | "garage" | "coach" | "stats";

const FIXED_DT = 1 / 120;
const DRIFT_ATTACK_DURATION_MS = 90_000;
const WARMUP_VOTE_SECONDS = 18;
const POST_RACE_VOTE_SECONDS = 12;

const ALL_WEATHERS: WeatherKind[] = ["clear", "rain", "storm", "fog"];
const ALL_TIMES: TimeOfDay[] = ["day", "sunset", "night"];

const DEFAULT_STATS: PersistedStats = {
  bestDriftScore: 0,
  bestCombo: 1,
  bestLapMs: 0,
  totalDriftPoints: 0,
  racesCompleted: 0,
  racesWon: 0,
  selectedCar: "s15",
  selectedTrack: "downtown",
  selectedMode: "race"
};

function formatTimeMs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const tenths = Math.floor((safe % 1000) / 100);
  return `${mins}:${secs.toString().padStart(2, "0")}.${tenths}`;
}

function trackNameKey(id: TrackId): TranslationKey {
  if (id === "downtown") return "trackDowntown";
  if (id === "chinatown") return "trackChinatown";
  if (id === "harbor") return "trackHarbor";
  if (id === "airport") return "trackAirport";
  if (id === "canyon") return "trackCanyon";
  if (id === "strip") return "trackStrip";
  return "trackExpressway";
}

function weatherKey(w: WeatherKind): TranslationKey {
  if (w === "rain") return "weatherRain";
  if (w === "storm") return "weatherStorm";
  if (w === "fog") return "weatherFog";
  return "weatherClear";
}

function timeKey(tod: TimeOfDay): TranslationKey {
  if (tod === "sunset") return "timeSunset";
  if (tod === "night") return "timeNight";
  return "timeDay";
}

export class ApexDriftApp {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private lang: Lang = coop.getLanguage();
  private theme: ThemePalette = coop.getTheme();
  private stats: PersistedStats = { ...DEFAULT_STATS };
  private mode: GameMode = "race";
  private trackId: TrackId = "downtown";
  private weather: WeatherKind = "clear";
  private timeOfDay: TimeOfDay = "sunset";
  private carId: CarSpecId = "s15";
  private track: RaceTrack = getTrack("downtown");

  private phase: ScreenPhase = "warmup";
  private modal: SubModal = "none";
  private cars: CarState[] = [];
  private player!: CarState;
  private renderer: DriftRenderer;

  private keys = new Set<string>();
  private lastShiftTapMs = 0;
  private pendingNitroBurst = false;

  private lastRafMs = 0;
  private accumulator = 0;
  private countdownTimer = 0;
  private lastCountdownInt = 4;
  private raceElapsedMs = 0;

  // Map voting state (3 randomly chosen out of 7 GTA 3D circuits)
  private voteRoundId = 1;
  private voteOptions: MapVoteOption[] = [];
  private votesByVoter = new Map<string, number>();
  private voteTimer = WARMUP_VOTE_SECONDS;
  private aiVoteSchedule: Array<{ voter: string; atRemaining: number; choice: number; cast: boolean }> = [];
  private lastVoteUiTick = -1;

  private remotePeers = new Map<string, RemotePeerState>();
  private lastNetSendMs = 0;
  private lastNetPollMs = 0;

  private coachText = "";
  private coachLoading = false;
  private finishNewRecord = false;
  private finishPlacement = 1;

  private hudEl!: HTMLElement;
  private finishEl!: HTMLElement;
  private modalEl!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.canvas = document.createElement("canvas");
    this.canvas.id = "game-canvas";
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.root.appendChild(this.canvas);

    this.renderer = new DriftRenderer(this.track);
    this.buildOverlayContainers();
    this.applyTheme(this.theme);
    this.setupGrid(true);
    this.startVoteRound(WARMUP_VOTE_SECONDS);

    this.bindInputs();
    this.handleResize();
    window.addEventListener("resize", () => this.handleResize());

    coop.onReady(() => {
      this.lang = coop.getLanguage();
      this.theme = coop.getTheme();
      this.applyTheme(this.theme);
      void this.loadPersistedStats();
      this.renderOverlays();
    });

    coop.onLanguageChange((nextLang) => {
      this.lang = nextLang;
      this.renderOverlays();
    });

    coop.onThemeChange((nextTheme) => {
      this.theme = nextTheme;
      this.applyTheme(nextTheme);
    });

    this.renderOverlays();
    this.lastRafMs = performance.now();
    requestAnimationFrame((ts) => this.frame(ts));
  }

  private async loadPersistedStats(): Promise<void> {
    const res = await coop.data.get("stats");
    if (res.ok && res.data && typeof res.data === "object" && !res.tampered) {
      const raw = res.data as Partial<PersistedStats>;
      this.stats = {
        bestDriftScore: typeof raw.bestDriftScore === "number" ? raw.bestDriftScore : 0,
        bestCombo: typeof raw.bestCombo === "number" ? raw.bestCombo : 1,
        bestLapMs: typeof raw.bestLapMs === "number" ? raw.bestLapMs : 0,
        totalDriftPoints: typeof raw.totalDriftPoints === "number" ? raw.totalDriftPoints : 0,
        racesCompleted: typeof raw.racesCompleted === "number" ? raw.racesCompleted : 0,
        racesWon: typeof raw.racesWon === "number" ? raw.racesWon : 0,
        selectedCar: raw.selectedCar && raw.selectedCar in CAR_SPECS ? raw.selectedCar : "s15",
        selectedTrack:
          raw.selectedTrack && ALL_TRACK_IDS.includes(raw.selectedTrack) ? raw.selectedTrack : "downtown",
        selectedMode: raw.selectedMode === "drift" ? "drift" : "race"
      };
      this.carId = this.stats.selectedCar;
      this.mode = this.stats.selectedMode;
      this.renderOverlays();
    }
  }

  private saveStats(): void {
    this.stats.selectedCar = this.carId;
    this.stats.selectedTrack = this.trackId;
    this.stats.selectedMode = this.mode;
    void coop.data.set("stats", this.stats);
  }

  private applyTheme(theme: ThemePalette): void {
    const st = document.documentElement.style;
    st.setProperty("--bg", theme.bg);
    st.setProperty("--surface", theme.surface);
    st.setProperty("--card", theme.card);
    st.setProperty("--border", theme.border);
    st.setProperty("--text", theme.text);
    st.setProperty("--muted", theme.muted);
    st.setProperty("--accent", theme.accent);
  }

  private handleResize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, this.root.clientWidth);
    const h = Math.max(240, this.root.clientHeight);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private bindInputs(): void {
    window.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;

      const code = e.code;
      const wasDown = this.keys.has(code);
      this.keys.add(code);

      if (code === "KeyE" && !e.repeat) {
        this.pendingNitroBurst = true;
      } else if ((code === "ShiftLeft" || code === "ShiftRight") && !wasDown && !e.repeat) {
        const now = performance.now();
        if (now - this.lastShiftTapMs < 270) {
          this.pendingNitroBurst = true;
        }
        this.lastShiftTapMs = now;
      } else if (code === "KeyM" && !e.repeat) {
        audioEngine.setMuted(!audioEngine.isMuted());
        this.renderHudControls();
      } else if (code === "KeyR" && !e.repeat && (this.phase === "racing" || this.phase === "warmup")) {
        this.resetPlayerToCenterline();
      }
    });

    window.addEventListener("keyup", (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
    });
  }

  private resetPlayerToCenterline(): void {
    const pt = this.track.points[this.player.trackIdx] ?? this.track.points[0]!;
    this.player.x = pt.x;
    this.player.y = pt.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.yawRate = 0;
    this.player.angle = Math.atan2(pt.ty, pt.tx);
    this.player.activeDrift = 0;
    this.player.combo = 1;
    this.player.driftCharge = 0;
    this.player.miniTurboTier = 0;
  }

  private setupGrid(snapCam: boolean): void {
    this.track = getTrack(this.trackId);
    const settings = coop.getSettings();
    const list: CarState[] = [];

    const playerName = coop.getPlayerName();
    const pCar = createCarState({
      id: "player",
      name: playerName,
      isPlayer: true,
      specId: this.carId,
      track: this.track,
      gridSlot: 0
    });
    list.push(pCar);

    if (this.mode === "race" && settings.bots_enabled) {
      const botCount = Math.max(0, Math.min(5, settings.bot_count));
      for (let i = 0; i < botCount; i++) {
        const liv = AI_LIVERIES[i % AI_LIVERIES.length]!;
        const bot = createCarState({
          id: `bot_${i}`,
          name: `AI-${i + 1}`,
          isPlayer: false,
          specId: liv.specId,
          color: liv.color,
          accent: liv.accent,
          track: this.track,
          gridSlot: i + 1,
          aiLaneOffset: ((i % 3) - 1) * 32
        });
        list.push(bot);
      }
    }

    this.cars = list;
    this.player = pCar;
    if (snapCam) {
      this.renderer.resetTrackSurface(this.track);
      this.renderer.snapCameraTo(this.player);
    }
  }

  private startVoteRound(durationSec: number): void {
    this.voteRoundId += 1;
    this.votesByVoter.clear();
    this.voteTimer = durationSec;
    this.lastVoteUiTick = Math.ceil(durationSec);

    // Randomly draw 3 distinct maps out of the 7 GTA 3D circuits
    const pool = ALL_TRACK_IDS.filter((id) => id !== this.trackId);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const pickedTracks: TrackId[] = [shuffled[0]!, shuffled[1]!, shuffled[2]!];

    this.voteOptions = pickedTracks.map((tr, idx) => ({
      index: idx,
      trackId: tr,
      weather: ALL_WEATHERS[Math.floor(Math.random() * ALL_WEATHERS.length)]!,
      timeOfDay: ALL_TIMES[Math.floor(Math.random() * ALL_TIMES.length)]!
    }));

    // Staggered AI bot votes (when bots enabled via launcher)
    this.aiVoteSchedule = [];
    const settings = coop.getSettings();
    const voterBots = settings.bots_enabled ? Math.max(1, Math.min(5, settings.bot_count)) : 0;
    for (let i = 0; i < voterBots; i++) {
      this.aiVoteSchedule.push({
        voter: `AI-${i + 1}`,
        atRemaining: Math.max(1.4, durationSec - (1.4 + i * 1.8 + Math.random())),
        choice: Math.floor(Math.random() * 3),
        cast: false
      });
    }
  }

  private castPlayerVote(optionIdx: number): void {
    const myName = coop.getPlayerName();
    this.votesByVoter.set(myName, optionIdx);
    if (coop.getLobby()) {
      coop.send({ kind: "map_vote", roundId: this.voteRoundId, optionIdx });
    }
    this.updateVoteCountsInPlace();
  }

  private getVoteCounts(): [number, number, number] {
    const counts: [number, number, number] = [0, 0, 0];
    for (const idx of this.votesByVoter.values()) {
      if (idx === 0 || idx === 1 || idx === 2) counts[idx] += 1;
    }
    return counts;
  }

  private launchWinningVotedMap(): void {
    const counts = this.getVoteCounts();
    let bestIdx = 0;
    let bestCount = -1;
    for (let i = 0; i < 3; i++) {
      const c = counts[i] ?? 0;
      if (c > bestCount) {
        bestCount = c;
        bestIdx = i;
      }
    }
    const chosen = this.voteOptions[bestIdx] ?? this.voteOptions[0];
    if (chosen) {
      this.trackId = chosen.trackId;
      this.weather = chosen.weather;
      this.timeOfDay = chosen.timeOfDay;
    }
    this.startSession();
  }

  private startSession(): void {
    this.modal = "none";
    this.setupGrid(true);
    this.raceElapsedMs = 0;
    this.countdownTimer = 2.6;
    this.lastCountdownInt = 4;
    this.phase = "countdown";
    this.finishNewRecord = false;
    this.saveStats();
    this.renderOverlays();
  }

  private returnToWarmup(): void {
    this.phase = "warmup";
    this.setupGrid(true);
    this.startVoteRound(WARMUP_VOTE_SECONDS);
    this.renderOverlays();
  }

  private getPlayerInput(): CarControlInput {
    const up = this.keys.has("KeyW") || this.keys.has("ArrowUp");
    const down = this.keys.has("KeyS") || this.keys.has("ArrowDown");
    const left = this.keys.has("KeyA") || this.keys.has("ArrowLeft");
    const right = this.keys.has("KeyD") || this.keys.has("ArrowRight");
    const handbrake = this.keys.has("Space");
    const boost = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const nitroBurst = this.pendingNitroBurst;
    this.pendingNitroBurst = false;

    return {
      throttle: (up ? 1 : 0) - (down ? 1 : 0),
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      handbrake,
      boost,
      nitroBurst
    };
  }

  private stepVoteTimer(dt: number): void {
    if (this.modal !== "none") return;
    this.voteTimer = Math.max(0, this.voteTimer - dt);

    let changed = false;
    for (const item of this.aiVoteSchedule) {
      if (!item.cast && this.voteTimer <= item.atRemaining) {
        item.cast = true;
        this.votesByVoter.set(item.voter, item.choice);
        changed = true;
      }
    }
    if (changed) this.updateVoteCountsInPlace();

    const ceil = Math.ceil(this.voteTimer);
    if (ceil !== this.lastVoteUiTick) {
      this.lastVoteUiTick = ceil;
      const timerEl = this.root.querySelector<HTMLElement>("[data-vote-timer]");
      if (timerEl) timerEl.textContent = `${t(this.lang, "voteStartsIn")} ${ceil}s`;
    }

    if (this.voteTimer <= 0) {
      this.launchWinningVotedMap();
    }
  }

  private frame(nowMs: number): void {
    const dtRaw = (nowMs - this.lastRafMs) / 1000;
    this.lastRafMs = nowMs;
    const frameDt = Math.min(0.05, Math.max(0.001, dtRaw));

    if (this.phase === "countdown") {
      this.countdownTimer -= frameDt;
      const ceil = Math.ceil(this.countdownTimer);
      if (ceil !== this.lastCountdownInt && ceil >= 1 && ceil <= 3) {
        this.lastCountdownInt = ceil;
        audioEngine.playCountdown(false);
      }
      if (this.countdownTimer <= 0) {
        this.phase = "racing";
        audioEngine.playCountdown(true);
        this.renderOverlays();
      }
      this.updateCountdownBanner();
    }

    if (this.phase === "racing" || this.phase === "warmup") {
      this.accumulator += frameDt;
      const events: DriftEvent[] = [];
      const pInput = this.getPlayerInput();
      const difficulty = coop.getSettings().bot_difficulty;

      while (this.accumulator >= FIXED_DT) {
        if (this.phase === "racing") this.raceElapsedMs += FIXED_DT * 1000;
        for (const car of this.cars) {
          const inp = car.isPlayer ? pInput : computeAiInput(car, this.track, difficulty);
          stepCarPhysics(car, inp, this.track, FIXED_DT, events, this.raceElapsedMs, this.weather, this.cars);
        }
        resolveCarCollisions(this.cars);
        this.accumulator -= FIXED_DT;
      }

      for (const ev of events) {
        audioEngine.handleDriftEvent(ev);
        this.renderer.onDriftEvent(ev, this.lang, nowMs);
        if ((ev.kind === "apex_clip" || ev.kind === "wall_kiss") && this.player.lastClipZoneId) {
          this.renderer.markClipZoneFlash(this.player.lastClipZoneId, nowMs);
        }
      }

      audioEngine.updateFromCar(this.player, pInput.throttle > 0);
      audioEngine.updateWeather(this.weather, true);
      const lightning = this.renderer.updateEffects(this.cars, frameDt, this.weather);
      if (lightning) audioEngine.playThunder();

      if (this.phase === "warmup") {
        this.stepVoteTimer(frameDt);
      } else if (this.phase === "racing") {
        if (this.mode === "race" && this.player.lap > this.track.laps && !this.player.finished) {
          this.finishRun(nowMs);
        } else if (this.mode === "drift" && this.raceElapsedMs >= DRIFT_ATTACK_DURATION_MS) {
          this.finishRun(nowMs);
        }
      }

      this.syncMultiplayer(nowMs);
      this.updateHud();
    } else if (this.phase === "finished") {
      audioEngine.updateWeather(this.weather, false);
      this.renderer.updateEffects(this.cars, frameDt, this.weather);
      this.stepVoteTimer(frameDt);
      this.syncMultiplayer(nowMs);
    }

    const w = Math.max(320, this.root.clientWidth);
    const h = Math.max(240, this.root.clientHeight);
    this.renderer.render(
      this.ctx,
      w,
      h,
      this.track,
      this.cars,
      this.player,
      Array.from(this.remotePeers.values()),
      this.theme,
      frameDt,
      nowMs,
      this.weather,
      this.timeOfDay
    );

    requestAnimationFrame((ts) => this.frame(ts));
  }

  private finishRun(nowMs: number): void {
    this.player.finished = true;
    this.player.finishTime = this.raceElapsedMs;
    if (this.player.activeDrift > 0) {
      this.player.driftScore += Math.round(this.player.activeDrift);
      this.player.activeDrift = 0;
    }

    audioEngine.silenceContinuous();
    audioEngine.handleDriftEvent({
      kind: "finish",
      carId: this.player.id,
      isPlayer: true,
      x: this.player.x,
      y: this.player.y,
      value: this.player.driftScore,
      tier: 0,
      combo: this.player.bestCombo
    });

    const sorted = [...this.cars].sort((a, b) => b.totalProgress - a.totalProgress);
    this.finishPlacement = sorted.findIndex((c) => c.id === this.player.id) + 1;

    const totalRunScore =
      this.player.driftScore + (this.mode === "race" ? Math.max(0, 7 - this.finishPlacement) * 500 : 0);

    this.finishNewRecord = totalRunScore > this.stats.bestDriftScore;
    this.stats.bestDriftScore = Math.max(this.stats.bestDriftScore, totalRunScore);
    this.stats.bestCombo = Math.max(this.stats.bestCombo, this.player.bestCombo);
    if (this.player.bestLapMs > 0 && (this.stats.bestLapMs === 0 || this.player.bestLapMs < this.stats.bestLapMs)) {
      this.stats.bestLapMs = this.player.bestLapMs;
    }
    this.stats.totalDriftPoints += this.player.driftScore;
    this.stats.racesCompleted += 1;
    if (this.mode === "race" && this.finishPlacement === 1) {
      this.stats.racesWon += 1;
    }

    coop.reportScore(totalRunScore);
    this.saveStats();
    this.phase = "finished";
    this.startVoteRound(POST_RACE_VOTE_SECONDS);
    this.renderOverlays();
    void this.askCoach(t(this.lang, "coachAutoFinish"), true);
    void nowMs;
  }

  private syncMultiplayer(nowMs: number): void {
    const lobbyId = coop.getLobby();
    if (!lobbyId) return;

    if (nowMs - this.lastNetSendMs > 70) {
      this.lastNetSendMs = nowMs;
      coop.send({
        kind: "pose",
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        vx: Math.round(this.player.vx),
        vy: Math.round(this.player.vy),
        angle: Number(this.player.angle.toFixed(3)),
        drifting: this.player.drifting,
        driftIntensity: Number(this.player.driftIntensity.toFixed(2)),
        miniTurboTier: this.player.miniTurboTier,
        color: this.player.color,
        accent: this.player.accent,
        lap: this.player.lap,
        driftScore: Math.round(this.player.driftScore + this.player.activeDrift)
      });
    }

    if (nowMs - this.lastNetPollMs > 180) {
      this.lastNetPollMs = nowMs;
      void coop.pollMessages().then((msgs) => {
        const myName = coop.getPlayerName();
        for (const m of msgs) {
          const sender = typeof m["sender"] === "string" ? m["sender"] : "";
          if (!sender || sender === myName) continue;

          if (m["kind"] === "map_vote" && m["roundId"] === this.voteRoundId && typeof m["optionIdx"] === "number") {
            this.votesByVoter.set(sender, m["optionIdx"]);
            this.updateVoteCountsInPlace();
            continue;
          }

          if (m["kind"] !== "pose") continue;
          if (typeof m["x"] !== "number" || typeof m["y"] !== "number") continue;
          this.remotePeers.set(sender, {
            sender,
            x: m["x"],
            y: m["y"],
            vx: typeof m["vx"] === "number" ? m["vx"] : 0,
            vy: typeof m["vy"] === "number" ? m["vy"] : 0,
            angle: typeof m["angle"] === "number" ? m["angle"] : 0,
            drifting: Boolean(m["drifting"]),
            driftIntensity: typeof m["driftIntensity"] === "number" ? m["driftIntensity"] : 0,
            miniTurboTier: (typeof m["miniTurboTier"] === "number" ? m["miniTurboTier"] : 0) as 0 | 1 | 2 | 3,
            color: typeof m["color"] === "string" ? m["color"] : "#38bdf8",
            accent: typeof m["accent"] === "string" ? m["accent"] : "#ffffff",
            lap: typeof m["lap"] === "number" ? m["lap"] : 1,
            driftScore: typeof m["driftScore"] === "number" ? m["driftScore"] : 0,
            updatedAt: nowMs
          });
        }
        for (const [k, v] of this.remotePeers.entries()) {
          if (nowMs - v.updatedAt > 4000) this.remotePeers.delete(k);
        }
      });
    }
  }

  private async askCoach(prompt: string, compact = false): Promise<void> {
    if (!prompt.trim() || this.coachLoading) return;
    this.coachLoading = true;
    this.coachText = t(this.lang, "coachAsking");
    if (this.modal === "coach" || this.phase === "finished") {
      this.renderOverlays();
    }

    const prefix = `[Mode:${this.mode} Track:${this.trackId} Weather:${this.weather} Time:${this.timeOfDay} Car:${this.carId} DriftScore:${Math.round(this.player.driftScore)} BestCombo:x${this.player.bestCombo}] `;
    const res = await coop.ai.chat({
      model: "0.6B",
      system_prompt: t(this.lang, "coachPromptSystem"),
      prompt_prefix: prefix,
      prompt,
      restrictions: {
        language: this.lang,
        max_tokens: compact ? 80 : 140,
        max_chars: compact ? 220 : 380,
        temperature: 0.7
      }
    });

    this.coachLoading = false;
    this.coachText = res.reply?.trim() || "Hold Shift into the Overboost heat zone, then tap E for Shockwave Burst!";
    this.renderOverlays();
  }

  private buildOverlayContainers(): void {
    this.hudEl = document.createElement("div");
    this.hudEl.className = "hud-layer";
    this.finishEl = document.createElement("div");
    this.finishEl.className = "overlay hidden";
    this.modalEl = document.createElement("div");
    this.modalEl.className = "overlay hidden";

    this.root.appendChild(this.hudEl);
    this.root.appendChild(this.finishEl);
    this.root.appendChild(this.modalEl);
  }

  private renderOverlays(): void {
    this.hudEl.classList.toggle("hidden", this.phase === "finished");
    this.finishEl.classList.toggle("hidden", this.phase !== "finished");
    this.modalEl.classList.toggle("hidden", this.modal === "none");

    if (this.phase === "warmup" || this.phase === "racing" || this.phase === "countdown") {
      this.renderHudShell();
    }
    if (this.phase === "finished") {
      this.renderFinish();
    }
    if (this.modal !== "none") {
      this.renderModal();
    }
  }

  private renderVoteCardsHtml(): string {
    const lang = this.lang;
    const myVote = this.votesByVoter.get(coop.getPlayerName());
    const counts = this.getVoteCounts();
    return `
      <div class="vote-grid">
        ${this.voteOptions
          .map((opt) => {
            const selected = myVote === opt.index;
            const c = counts[opt.index] ?? 0;
            const unit = c === 1 ? t(lang, "voteVoteSingular") : t(lang, "voteVotes");
            return `
            <button type="button" class="vote-card ${selected ? "selected" : ""}" data-vote-opt="${opt.index}">
              <canvas class="vote-preview" width="220" height="92" data-preview-opt="${opt.index}"></canvas>
              <strong style="font-size:12px;">${t(lang, trackNameKey(opt.trackId))}</strong>
              <div class="vote-meta">
                <span class="vote-tag">${t(lang, weatherKey(opt.weather))}</span>
                <span class="vote-tag">${t(lang, timeKey(opt.timeOfDay))}</span>
              </div>
              <div class="vote-count-row">
                <span class="vote-count-pill" data-vote-count="${opt.index}">${c} ${unit}</span>
                <span data-vote-status="${opt.index}" style="color:var(--accent);">${selected ? t(lang, "voteLocked") : ""}</span>
              </div>
            </button>`;
          })
          .join("")}
      </div>
    `;
  }

  private mountVoteCards(): void {
    const container = this.root.querySelector<HTMLElement>("[data-vote-cards]");
    if (!container) return;
    container.innerHTML = this.renderVoteCardsHtml();
    container.querySelectorAll<HTMLCanvasElement>("[data-preview-opt]").forEach((cvs) => {
      const idx = Number(cvs.dataset["previewOpt"] ?? 0);
      const opt = this.voteOptions[idx];
      if (opt) {
        renderTrackPreviewCanvas(cvs, getTrack(opt.trackId), opt.weather, opt.timeOfDay);
      }
    });
    container.querySelectorAll<HTMLElement>("[data-vote-opt]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.dataset["voteOpt"] ?? 0);
        this.castPlayerVote(idx);
      };
    });
  }

  private updateVoteCountsInPlace(): void {
    const lang = this.lang;
    const myVote = this.votesByVoter.get(coop.getPlayerName());
    const counts = this.getVoteCounts();
    for (const opt of this.voteOptions) {
      const card = this.root.querySelector<HTMLElement>(`[data-vote-opt="${opt.index}"]`);
      const countEl = this.root.querySelector<HTMLElement>(`[data-vote-count="${opt.index}"]`);
      const statusEl = this.root.querySelector<HTMLElement>(`[data-vote-status="${opt.index}"]`);
      const c = counts[opt.index] ?? 0;
      const unit = c === 1 ? t(lang, "voteVoteSingular") : t(lang, "voteVotes");
      if (card) card.classList.toggle("selected", myVote === opt.index);
      if (countEl) countEl.textContent = `${c} ${unit}`;
      if (statusEl) statusEl.textContent = myVote === opt.index ? t(lang, "voteLocked") : "";
    }
  }

  private renderHudShell(): void {
    const lang = this.lang;
    const isWarmup = this.phase === "warmup";
    this.hudEl.innerHTML = `
      <div class="hud-top-left">
        ${
          isWarmup
            ? `<div class="hud-pill">
                <span class="hud-label">${t(lang, "voteWarmupBadge")}</span>
                <span class="hud-val" style="font-size:14px;">${t(lang, trackNameKey(this.trackId))}</span>
                <span class="hud-label">${t(lang, weatherKey(this.weather))} · ${t(lang, timeKey(this.timeOfDay))}</span>
               </div>`
            : `<div class="hud-pill" id="hud-lap-pill">
                <span class="hud-label">${t(lang, "hudLap")}</span>
                <span class="hud-val" id="hud-lap-val">1 / ${this.track.laps}</span>
               </div>
               <div class="hud-pill" id="hud-pos-pill">
                <span class="hud-label">${t(lang, "hudPos")}</span>
                <span class="hud-val" id="hud-pos-val">1 / ${this.cars.length}</span>
               </div>
               <div class="hud-pill">
                <span class="hud-label">${t(lang, "hudTime")}</span>
                <span class="hud-val" id="hud-time-val">0:00.0</span>
               </div>`
        }
      </div>

      <div class="hud-top-center">
        ${
          isWarmup
            ? `<div class="warmup-vote-dock">
                <div class="vote-header">
                  <strong>${t(lang, "voteTitle")}</strong>
                  <span style="color:var(--muted);" data-vote-timer>${t(lang, "voteStartsIn")} ${Math.ceil(this.voteTimer)}s</span>
                </div>
                <div data-vote-cards></div>
                <div class="action-row">
                  <span style="font-size:11px;color:var(--muted);">${t(lang, "voteSubtitle")}</span>
                  <button type="button" class="primary" id="warmup-launch-btn">${t(lang, "voteNowBtn")}</button>
                </div>
               </div>`
            : `<div class="drift-score-box">
                <div style="display:flex;flex-direction:column;">
                  <span class="hud-label">${t(lang, "hudScore")}</span>
                  <span class="hud-val" id="hud-drift-total">0</span>
                </div>
                <div style="display:flex;flex-direction:column;">
                  <span class="hud-label">${t(lang, "hudCombo")}</span>
                  <span class="hud-val" id="hud-drift-active">+0</span>
                </div>
                <span class="combo-badge" id="hud-combo-badge">x1</span>
               </div>
               <div class="turbo-bar-wrap">
                <span>${t(lang, "hudTurboCharge")}</span>
                <div class="turbo-track"><div class="turbo-fill" id="hud-turbo-fill"></div></div>
                <span id="hud-turbo-tier">${t(lang, "tierNone")}</span>
               </div>`
        }
      </div>

      <div class="hud-top-right">
        ${
          isWarmup
            ? `<button type="button" id="hud-btn-weather">${t(lang, "weatherBtn")}: ${t(lang, weatherKey(this.weather))}</button>
               <button type="button" id="hud-btn-time">${t(lang, "timeBtn")}: ${t(lang, timeKey(this.timeOfDay))}</button>
               <button type="button" id="hud-btn-garage">${t(lang, "garageBtn")}</button>
               <button type="button" id="hud-btn-coach">${t(lang, "coachBtn")}</button>
               <button type="button" id="hud-btn-stats">${t(lang, "statsBtn")}</button>`
            : `<button type="button" id="hud-btn-menu">${t(lang, "menuBtn")}</button>`
        }
        <button type="button" id="hud-btn-mute">${audioEngine.isMuted() ? t(lang, "unmuteBtn") : t(lang, "muteBtn")}</button>
        <button type="button" class="danger" id="hud-btn-leave">${t(lang, "leaveBtn")}</button>
      </div>

      <div class="hud-bottom-left">
        <div class="hud-pill">
          <div class="gauge-row">
            <div>
              <span class="hud-label">${t(lang, "hudSpeed")}</span>
              <div class="hud-val" id="hud-speed-val">0</div>
            </div>
            <div style="text-align:right;">
              <span class="hud-label">${t(lang, "hudGear")}</span>
              <div class="hud-val" id="hud-gear-val">1</div>
            </div>
          </div>
          <div class="heat-row" style="margin-top:4px;">
            <span class="hud-label">${t(lang, "hudNitro")}</span>
            <span class="nitro-status" id="hud-nitro-status">${t(lang, "nitroBurstReady")}</span>
          </div>
          <div class="nitro-cells">
            <div class="nitro-cell"><div class="nitro-cell-fill" id="hud-nitro-c0"></div></div>
            <div class="nitro-cell"><div class="nitro-cell-fill" id="hud-nitro-c1"></div></div>
            <div class="nitro-cell"><div class="nitro-cell-fill" id="hud-nitro-c2"></div></div>
          </div>
          <div class="heat-row">
            <span class="hud-label">${t(lang, "hudHeat")}</span>
            <div class="heat-track"><div class="heat-fill" id="hud-heat-fill"></div></div>
          </div>
        </div>
      </div>

      ${isWarmup ? `<div class="hud-bottom-center">${t(lang, "controlsHint")}</div>` : ""}

      <div class="countdown-banner ${this.phase === "countdown" ? "" : "hidden"}" id="hud-countdown">3</div>
    `;

    if (isWarmup) {
      this.mountVoteCards();
      this.hudEl.querySelector<HTMLElement>("#warmup-launch-btn")?.addEventListener("click", () => {
        this.launchWinningVotedMap();
      });
    }
    this.renderHudControls();
    this.updateHud();
  }

  private renderHudControls(): void {
    const muteBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-mute");
    if (muteBtn) {
      muteBtn.textContent = audioEngine.isMuted() ? t(this.lang, "unmuteBtn") : t(this.lang, "muteBtn");
      muteBtn.onclick = () => {
        audioEngine.setMuted(!audioEngine.isMuted());
        this.renderHudControls();
      };
    }

    const leaveBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-leave");
    if (leaveBtn) leaveBtn.onclick = () => coop.leave();

    const menuBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-menu");
    if (menuBtn) menuBtn.onclick = () => this.returnToWarmup();

    const weatherBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-weather");
    if (weatherBtn) {
      weatherBtn.onclick = () => {
        const nextIdx = (ALL_WEATHERS.indexOf(this.weather) + 1) % ALL_WEATHERS.length;
        this.weather = ALL_WEATHERS[nextIdx]!;
        this.renderHudShell();
      };
    }

    const timeBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-time");
    if (timeBtn) {
      timeBtn.onclick = () => {
        const nextIdx = (ALL_TIMES.indexOf(this.timeOfDay) + 1) % ALL_TIMES.length;
        this.timeOfDay = ALL_TIMES[nextIdx]!;
        this.renderHudShell();
      };
    }

    const garageBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-garage");
    if (garageBtn) {
      garageBtn.onclick = () => {
        this.modal = "garage";
        this.renderOverlays();
      };
    }

    const coachBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-coach");
    if (coachBtn) {
      coachBtn.onclick = () => {
        this.modal = "coach";
        this.renderOverlays();
      };
    }

    const statsBtn = this.hudEl.querySelector<HTMLButtonElement>("#hud-btn-stats");
    if (statsBtn) {
      statsBtn.onclick = () => {
        this.modal = "stats";
        this.renderOverlays();
      };
    }
  }

  private updateCountdownBanner(): void {
    const el = this.hudEl.querySelector<HTMLElement>("#hud-countdown");
    if (!el) return;
    el.classList.toggle("hidden", this.phase !== "countdown");
    const val = Math.ceil(this.countdownTimer);
    el.textContent = val >= 1 ? String(val) : t(this.lang, "countdownGo");
  }

  private updateHud(): void {
    const p = this.player;
    const lapPill = this.hudEl.querySelector<HTMLElement>("#hud-lap-pill");
    const posPill = this.hudEl.querySelector<HTMLElement>("#hud-pos-pill");
    if (lapPill) lapPill.classList.toggle("hidden", this.mode === "drift");
    if (posPill) posPill.classList.toggle("hidden", this.mode === "drift" || this.cars.length <= 1);

    const lapVal = this.hudEl.querySelector("#hud-lap-val");
    if (lapVal) lapVal.textContent = `${Math.min(this.track.laps, p.lap)} / ${this.track.laps}`;

    const posVal = this.hudEl.querySelector("#hud-pos-val");
    if (posVal) {
      const sorted = [...this.cars].sort((a, b) => b.totalProgress - a.totalProgress);
      const pos = sorted.findIndex((c) => c.id === p.id) + 1;
      posVal.textContent = `${pos} / ${this.cars.length}`;
    }

    const timeVal = this.hudEl.querySelector("#hud-time-val");
    if (timeVal) {
      const shown =
        this.mode === "drift"
          ? Math.max(0, DRIFT_ATTACK_DURATION_MS - this.raceElapsedMs)
          : this.raceElapsedMs;
      timeVal.textContent = formatTimeMs(shown);
    }

    const totalEl = this.hudEl.querySelector("#hud-drift-total");
    if (totalEl) totalEl.textContent = Math.round(p.driftScore).toLocaleString();

    const activeEl = this.hudEl.querySelector("#hud-drift-active");
    if (activeEl) activeEl.textContent = `+${Math.round(p.activeDrift).toLocaleString()}`;

    const comboBadge = this.hudEl.querySelector("#hud-combo-badge");
    if (comboBadge) {
      comboBadge.textContent = `x${p.combo}`;
      comboBadge.classList.toggle("active", p.drifting && p.combo > 1);
    }

    const turboFill = this.hudEl.querySelector<HTMLElement>("#hud-turbo-fill");
    const turboTier = this.hudEl.querySelector<HTMLElement>("#hud-turbo-tier");
    if (turboFill && turboTier) {
      const pct = Math.min(100, (p.driftCharge / 2.95) * 100);
      turboFill.style.width = `${pct.toFixed(1)}%`;
      const tierCol =
        p.miniTurboTier === 3
          ? "#d946ef"
          : p.miniTurboTier === 2
            ? "#f59e0b"
            : p.miniTurboTier === 1
              ? "#38bdf8"
              : "#64748b";
      turboFill.style.background = tierCol;
      const tierKey =
        p.miniTurboTier === 3
          ? "tier3"
          : p.miniTurboTier === 2
            ? "tier2"
            : p.miniTurboTier === 1
              ? "tier1"
              : "tierNone";
      turboTier.textContent = t(this.lang, tierKey);
      turboTier.style.color = tierCol;
    }

    const speedEl = this.hudEl.querySelector("#hud-speed-val");
    if (speedEl) speedEl.textContent = String(Math.round(Math.hypot(p.vx, p.vy) * 0.36));

    const gearEl = this.hudEl.querySelector("#hud-gear-val");
    if (gearEl) gearEl.textContent = String(p.gear);

    for (let i = 0; i < 3; i++) {
      const cell = this.hudEl.querySelector<HTMLElement>(`#hud-nitro-c${i}`);
      if (!cell) continue;
      const fill = Math.max(0, Math.min(100, p.nitro - i * 100));
      cell.style.width = `${fill.toFixed(1)}%`;
    }

    const heatEl = this.hudEl.querySelector<HTMLElement>("#hud-heat-fill");
    if (heatEl) {
      heatEl.style.width = `${Math.round(p.nitroHeat)}%`;
      heatEl.style.background = p.nitroOverheated
        ? "#ef4444"
        : p.nitroHeat >= 55
          ? "#facc15"
          : "#38bdf8";
    }

    const statusEl = this.hudEl.querySelector<HTMLElement>("#hud-nitro-status");
    if (statusEl) {
      statusEl.className = "nitro-status";
      if (p.nitroOverheated) {
        statusEl.classList.add("overheat");
        statusEl.textContent = t(this.lang, "nitroOverheat");
      } else if (p.overboosting) {
        statusEl.classList.add("overboost");
        statusEl.textContent = t(this.lang, "nitroOverboost");
      } else if (p.nitro >= 100) {
        statusEl.textContent = t(this.lang, "nitroBurstReady");
      } else {
        statusEl.textContent = `${Math.floor(p.nitro / 100)} / 3`;
      }
    }
  }

  private renderFinish(): void {
    const lang = this.lang;
    const title = t(lang, this.mode === "race" ? "finishTitleRace" : "finishTitleDrift");
    this.finishEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h2 class="brand-title">${title}</h2>
          ${this.finishNewRecord ? `<span class="combo-badge">${t(lang, "finishNewRecord")}</span>` : ""}
        </div>

        <div class="list-box" style="max-height:none;">
          ${
            this.mode === "race"
              ? `<div class="list-item"><span>${t(lang, "finishPlace")}</span><strong>#${this.finishPlacement} / ${this.cars.length}</strong></div>
                 <div class="list-item"><span>${t(lang, "finishTime")}</span><strong>${formatTimeMs(this.player.finishTime)}</strong></div>
                 <div class="list-item"><span>${t(lang, "finishBestLap")}</span><strong>${this.player.bestLapMs ? formatTimeMs(this.player.bestLapMs) : "--"}</strong></div>`
              : ""
          }
          <div class="list-item"><span>${t(lang, "finishDriftScore")}</span><strong>${Math.round(this.player.driftScore).toLocaleString()}</strong></div>
          <div class="list-item"><span>${t(lang, "finishBestCombo")}</span><strong>x${this.player.bestCombo}</strong></div>
        </div>

        ${this.coachText ? `<div class="coach-reply">${this.coachText}</div>` : ""}

        <div class="vote-header">
          <strong>${t(lang, "voteTitle")}</strong>
          <span style="color:var(--muted);" data-vote-timer>${t(lang, "voteStartsIn")} ${Math.ceil(this.voteTimer)}s</span>
        </div>
        <div data-vote-cards></div>

        <div class="action-row">
          <div class="action-group">
            <button type="button" class="primary" data-fin="vote-go">${t(lang, "voteNowBtn")}</button>
            <button type="button" data-fin="retry">${t(lang, "retryBtn")}</button>
            <button type="button" data-fin="warmup">${t(lang, "menuBtn")}</button>
          </div>
          <button type="button" class="danger" data-fin="leave">${t(lang, "leaveBtn")}</button>
        </div>
      </div>
    `;

    this.mountVoteCards();
    this.finishEl.querySelector<HTMLElement>('[data-fin="vote-go"]')!.onclick = () =>
      this.launchWinningVotedMap();
    this.finishEl.querySelector<HTMLElement>('[data-fin="retry"]')!.onclick = () => this.startSession();
    this.finishEl.querySelector<HTMLElement>('[data-fin="warmup"]')!.onclick = () => this.returnToWarmup();
    this.finishEl.querySelector<HTMLElement>('[data-fin="leave"]')!.onclick = () => coop.leave();
  }

  private renderModal(): void {
    const lang = this.lang;
    if (this.modal === "garage") {
      const playerName = coop.getPlayerName();
      const cars = Object.values(CAR_SPECS);
      this.modalEl.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="brand-title">${t(lang, "garageBtn")} · ${t(lang, "title")}</h2>
            </div>
            <div class="player-badge">
              <span>${t(lang, "playerLabel")}:</span>
              <input type="text" readonly disabled value="${playerName.replace(/"/g, "&quot;")}" />
            </div>
          </div>

          <div class="seg-row">
            <button type="button" class="choice-card ${this.mode === "race" ? "selected" : ""}" data-mode="race">
              <strong>${t(lang, "modeRace")}</strong>
            </button>
            <button type="button" class="choice-card ${this.mode === "drift" ? "selected" : ""}" data-mode="drift">
              <strong>${t(lang, "modeDrift")}</strong>
            </button>
          </div>

          <div>
            <div class="section-label">${t(lang, "carLabel")}</div>
            <div class="seg-row">
              ${cars
                .map(
                  (c) => `
                <button type="button" class="choice-card ${this.carId === c.id ? "selected" : ""}" data-car="${c.id}">
                  <div class="car-swatch" style="background: ${c.color};"></div>
                  <strong>${c.name}</strong>
                  <div class="mini-stat"><span>${t(lang, "statSpeed")}</span><div class="mini-bar"><div style="width:${c.statSpeed}%"></div></div></div>
                  <div class="mini-stat"><span>${t(lang, "statDrift")}</span><div class="mini-bar"><div style="width:${c.statDrift}%"></div></div></div>
                  <div class="mini-stat"><span>${t(lang, "statControl")}</span><div class="mini-bar"><div style="width:${c.statControl}%"></div></div></div>
                </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="action-row">
            <button type="button" class="primary" data-close="1">${t(lang, "close")}</button>
          </div>
        </div>
      `;
      this.modalEl.querySelectorAll<HTMLElement>("[data-mode]").forEach((el) => {
        el.onclick = () => {
          this.mode = el.dataset["mode"] as GameMode;
          this.setupGrid(false);
          this.saveStats();
          this.renderModal();
        };
      });
      this.modalEl.querySelectorAll<HTMLElement>("[data-car]").forEach((el) => {
        el.onclick = () => {
          this.carId = el.dataset["car"] as CarSpecId;
          const spec = CAR_SPECS[this.carId];
          this.player.specId = this.carId;
          this.player.color = spec.color;
          this.player.accent = spec.accent;
          this.saveStats();
          this.renderModal();
        };
      });
    } else if (this.modal === "coach") {
      this.modalEl.innerHTML = `
        <div class="modal-panel">
          <div class="panel-header">
            <strong>${t(lang, "coachBtn")}</strong>
            <button type="button" data-close="1">${t(lang, "close")}</button>
          </div>
          <div class="action-group">
            <button type="button" data-q="1">${t(lang, "coachQuick1")}</button>
            <button type="button" data-q="2">${t(lang, "coachQuick2")}</button>
            <button type="button" data-q="3">${t(lang, "coachQuick3")}</button>
          </div>
          <div class="action-group">
            <input class="text-input" id="coach-input" placeholder="${t(lang, "coachPlaceholder")}" />
            <button type="button" class="primary" id="coach-send">${t(lang, "coachSend")}</button>
          </div>
          ${this.coachText ? `<div class="coach-reply">${this.coachText}</div>` : ""}
        </div>
      `;
      this.modalEl.querySelector<HTMLElement>('[data-q="1"]')!.onclick = () =>
        void this.askCoach(t(lang, "coachQuick1"));
      this.modalEl.querySelector<HTMLElement>('[data-q="2"]')!.onclick = () =>
        void this.askCoach(t(lang, "coachQuick2"));
      this.modalEl.querySelector<HTMLElement>('[data-q="3"]')!.onclick = () =>
        void this.askCoach(t(lang, "coachQuick3"));
      this.modalEl.querySelector<HTMLElement>("#coach-send")!.onclick = () => {
        const inp = this.modalEl.querySelector<HTMLInputElement>("#coach-input");
        if (inp?.value.trim()) void this.askCoach(inp.value.trim());
      };
    } else if (this.modal === "stats") {
      this.modalEl.innerHTML = `
        <div class="modal-panel">
          <div class="panel-header">
            <strong>${t(lang, "statsTitle")}</strong>
            <button type="button" data-close="1">${t(lang, "close")}</button>
          </div>
          <div class="list-box" style="max-height:none;">
            <div class="list-item"><span>${t(lang, "statsBestScore")}</span><strong>${this.stats.bestDriftScore.toLocaleString()}</strong></div>
            <div class="list-item"><span>${t(lang, "statsBestCombo")}</span><strong>x${this.stats.bestCombo}</strong></div>
            <div class="list-item"><span>${t(lang, "statsBestLap")}</span><strong>${this.stats.bestLapMs ? formatTimeMs(this.stats.bestLapMs) : "--"}</strong></div>
            <div class="list-item"><span>${t(lang, "statsTotalPts")}</span><strong>${this.stats.totalDriftPoints.toLocaleString()}</strong></div>
            <div class="list-item"><span>${t(lang, "statsRaces")}</span><strong>${this.stats.racesCompleted}</strong></div>
            <div class="list-item"><span>${t(lang, "statsWins")}</span><strong>${this.stats.racesWon}</strong></div>
          </div>
          <div class="action-row">
            <button type="button" class="danger" id="stats-clear-btn">${t(lang, "statsClear")}</button>
          </div>
        </div>
      `;
      this.modalEl.querySelector<HTMLElement>("#stats-clear-btn")!.onclick = async () => {
        this.stats = { ...DEFAULT_STATS };
        await coop.data.delete("stats");
        this.renderModal();
      };
    }

    this.modalEl.querySelector<HTMLElement>("[data-close]")?.addEventListener("click", () => {
      this.modal = "none";
      this.renderOverlays();
    });
  }
}
