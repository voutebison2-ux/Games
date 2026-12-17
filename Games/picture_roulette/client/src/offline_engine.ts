import { clampDurationSec } from "./flash_overlay";
import type {
  BotSettings,
  ChamberView,
  GamePhase,
  ReadyThreshold,
  RoulettePlayerView,
  RouletteState,
} from "./types";

const BOT_NAMES = [
  "Viper",
  "Ghost",
  "Ace",
  "Raven",
  "Shadow",
  "Nova",
  "Blade",
  "Rook",
  "Maverick",
  "Sable",
  "Kestrel",
  "Lynx",
  "Cipher",
  "Knox",
  "Riot",
  "Dagger",
  "Jinx",
  "Cobalt",
  "Fang",
  "Hex",
  "Mantis",
  "Pyro",
  "Onyx",
  "Zephyr",
];

function pickColor(name: string): string {
  const palette = ["#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fbbf24", "#f472b6", "#22d3ee"];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return palette[sum % palette.length]!;
}

export class OfflineRouletteEngine {
  private phase: GamePhase = "lobby";
  private roundNumber = 0;
  private turnSeq = 0;
  private lobbyLimit = 0;
  private readyThreshold: ReadyThreshold = 50;
  private showAvatars = true;
  private flashDurationSec = 5;

  private players: RoulettePlayerView[] = [];
  private chambers: (string | null)[] = [];
  private chosenPlayerId: string | null = null;
  private chosenChamberIndex = 0;
  private spinSeed = 0;
  private hostImageDataUrl: string | null = null;
  private hostImageName = "";
  private hostImageVersion = 0;
  private eventLog: string[] = [];
  private timers: number[] = [];
  private destroyed = false;

  constructor(
    private readonly roomId: string,
    private readonly humanId: string,
    humanName: string,
    humanAvatar: string,
    private settings: BotSettings,
    private readonly onState: (state: RouletteState) => void,
    private readonly onRoundResult: (survived: boolean) => void
  ) {
    this.players.push({
      player_id: humanId,
      name: humanName,
      avatar: humanAvatar || pickColor(humanName),
      is_bot: false,
      is_host: true,
      ready: false,
      survived_count: 0,
      chosen_count: 0,
      connected: true,
    });
    this.syncBots();
    this.eventLog.push(`${humanName} opened the cylinder.`);
    this.emitState();
  }

  destroy(): void {
    this.destroyed = true;
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
  }

  updateSettings(next: BotSettings): void {
    this.settings = { ...next };
    if (this.phase === "lobby") {
      this.syncBots();
    }
    this.emitState();
  }

  configureHost(patch: {
    ready_threshold?: ReadyThreshold;
    lobby_limit?: number;
    show_avatars?: boolean;
    flash_duration_sec?: number;
  }): void {
    if (patch.ready_threshold !== undefined) {
      this.readyThreshold = patch.ready_threshold;
    }
    if (patch.lobby_limit !== undefined) {
      this.lobbyLimit = patch.lobby_limit <= 0 ? 0 : Math.max(2, Math.floor(patch.lobby_limit));
    }
    if (patch.show_avatars !== undefined) {
      this.showAvatars = patch.show_avatars;
    }
    if (patch.flash_duration_sec !== undefined) {
      this.flashDurationSec = clampDurationSec(patch.flash_duration_sec);
    }
    if (this.phase === "lobby") {
      this.syncBots();
      this.checkTrigger();
    }
    this.turnSeq++;
    this.emitState();
  }

  setHostImage(dataUrl: string | null, filename: string): void {
    if (!dataUrl) {
      this.hostImageDataUrl = null;
      this.hostImageName = "";
    } else {
      this.hostImageDataUrl = dataUrl;
      this.hostImageName = (filename || "punishment_image").trim().slice(0, 48);
    }
    this.hostImageVersion++;
    this.turnSeq++;
    this.emitState();
  }

  setReady(ready: boolean): void {
    if (this.phase !== "lobby") return;
    const me = this.players.find((p) => p.player_id === this.humanId);
    if (!me) return;
    me.ready = ready;
    this.turnSeq++;

    if (ready) {
      const bots = this.players.filter((p) => p.is_bot && !p.ready);
      for (const b of bots) {
        b.ready = true;
        if (this.checkTrigger()) {
          this.emitState();
          return;
        }
      }
    }
    this.checkTrigger();
    this.emitState();
  }

  nextRound(): void {
    for (const p of this.players) p.ready = false;
    this.phase = "lobby";
    this.chosenPlayerId = null;
    this.chambers = [];
    this.syncBots();
    this.turnSeq++;
    this.emitState();
  }

  private syncBots(): void {
    this.players = this.players.filter((p) => !p.is_bot);
    if (!this.settings.bots_enabled) return;

    let desired = Math.max(0, Math.min(24, this.settings.bot_count));
    if (this.lobbyLimit > 0) {
      desired = Math.min(desired, Math.max(0, this.lobbyLimit - 1));
    }
    for (let i = 0; i < desired; i++) {
      const name = BOT_NAMES[i % BOT_NAMES.length]!;
      this.players.push({
        player_id: `bot_${i}`,
        name,
        avatar: pickColor(name),
        is_bot: true,
        is_host: false,
        ready: false,
        survived_count: 0,
        chosen_count: 0,
        connected: true,
      });
    }
  }

  private checkTrigger(): boolean {
    if (this.phase !== "lobby" || this.players.length < 2) return false;
    const readyCount = this.players.filter((p) => p.ready).length;
    const req = Math.max(1, Math.ceil((this.readyThreshold / 100) * this.players.length));
    if (readyCount >= req) {
      this.startSpin();
      return true;
    }
    return false;
  }

  private startSpin(): void {
    this.roundNumber++;
    this.phase = "spinning";
    this.spinSeed = Math.floor(Math.random() * 900000) + 1000;

    const chamberCount = Math.max(6, this.players.length);
    const list: (string | null)[] = this.players.map((p) => p.player_id);
    while (list.length < chamberCount) list.push(null);
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    this.chambers = list;

    const occupied = list
      .map((pid, idx) => (pid !== null ? idx : -1))
      .filter((idx) => idx >= 0);
    const chosenIdx = occupied[Math.floor(Math.random() * occupied.length)]!;
    this.chosenChamberIndex = chosenIdx;
    this.chosenPlayerId = list[chosenIdx] ?? null;
    this.turnSeq++;
    this.eventLog.push(`Round #${this.roundNumber}: Cylinder spinning!`);

    const t1 = window.setTimeout(() => {
      if (this.destroyed || this.phase !== "spinning") return;
      this.phase = "shooting";
      this.turnSeq++;
      this.emitState();

      const shootWaitMs = Math.max(2200, (this.flashDurationSec + 1) * 1000);
      const t2 = window.setTimeout(() => {
        if (this.destroyed || this.phase !== "shooting") return;
        for (const p of this.players) {
          if (p.player_id === this.chosenPlayerId) {
            p.chosen_count++;
            this.eventLog.push(`FLASH! ${p.name} locked for ${this.flashDurationSec}s!`);
          } else {
            p.survived_count++;
          }
        }
        this.phase = "result";
        this.turnSeq++;
        this.emitState();
        this.onRoundResult(this.chosenPlayerId !== this.humanId);
      }, shootWaitMs);
      this.timers.push(t2);
    }, 6200);
    this.timers.push(t1);
  }

  private emitState(): void {
    const total = this.players.length;
    const readyCount = this.players.filter((p) => p.ready).length;
    const readyPct = total > 0 ? Math.round((readyCount / total) * 100) : 0;
    const req = Math.max(1, Math.ceil((this.readyThreshold / 100) * Math.max(1, total)));
    const revealChosen = this.phase === "shooting" || this.phase === "result";

    const byId = new Map(this.players.map((p) => [p.player_id, p]));
    const displayChambers =
      this.chambers.length > 0
        ? this.chambers
        : [
            ...this.players.map((p) => p.player_id),
            ...Array<null>(Math.max(0, 6 - this.players.length)).fill(null),
          ];

    const chambersView: ChamberView[] = displayChambers.map((pid, index) => {
      const p = pid ? byId.get(pid) : undefined;
      if (!p) {
        return { index, player_id: null, name: "", avatar: "", occupied: false };
      }
      const hide = !this.showAvatars && !(revealChosen && pid === this.chosenPlayerId);
      return {
        index,
        player_id: pid,
        name: hide ? "???" : p.name,
        avatar: hide ? "" : p.avatar,
        occupied: true,
      };
    });

    this.onState({
      match_id: this.roomId,
      phase: this.phase,
      round_number: this.roundNumber,
      turn_seq: this.turnSeq,
      host_id: this.humanId,
      is_host: true,
      lobby_limit: this.lobbyLimit,
      ready_threshold: this.readyThreshold,
      show_avatars: this.showAvatars,
      flash_duration_sec: this.flashDurationSec,
      ready_count: readyCount,
      ready_percent: readyPct,
      required_ready_count: req,
      target_chamber_index: this.phase !== "lobby" ? this.chosenChamberIndex : 0,
      chosen_player_id: revealChosen ? this.chosenPlayerId : null,
      spin_seed: this.spinSeed,
      has_host_image: this.hostImageDataUrl !== null,
      host_image_name: this.hostImageName,
      host_image_version: this.hostImageVersion,
      host_image_data_url: this.hostImageDataUrl,
      chambers: chambersView,
      players: this.players.map((p) => ({ ...p })),
      event_log: this.eventLog.slice(-30),
    });
  }
}
