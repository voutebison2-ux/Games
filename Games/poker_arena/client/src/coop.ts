import type { BotSettings, Difficulty } from "./types";

export interface CoopPlayer {
  name: string;
  description: string;
  image: string;
}

export interface CoopState {
  player: CoopPlayer;
  lobby: string;
  settings: BotSettings;
  ready: boolean;
}

type ReadyCallback = (state: CoopState) => void;
type SettingsCallback = (settings: BotSettings) => void;

function normalizeDifficulty(val: unknown): Difficulty {
  if (val === "easy" || val === "medium" || val === "hard") {
    return val;
  }
  return "medium";
}

function normalizeSettings(raw: Record<string, unknown>, prev: BotSettings): BotSettings {
  const bots_enabled =
    typeof raw.bots_enabled === "boolean" ? raw.bots_enabled : prev.bots_enabled;
  const rawCount =
    typeof raw.bot_count === "number" ? Math.round(raw.bot_count) : prev.bot_count;
  const bot_count = Math.max(0, Math.min(7, rawCount));
  const bot_difficulty =
    raw.bot_difficulty !== undefined
      ? normalizeDifficulty(raw.bot_difficulty)
      : prev.bot_difficulty;
  return { bots_enabled, bot_count, bot_difficulty };
}

class CoopBridge {
  private state: CoopState;
  private readyCallbacks: ReadyCallback[] = [];
  private settingsCallbacks: SettingsCallback[] = [];

  constructor() {
    const params = new URLSearchParams(window.location.search);
    const rawLobby = params.get("lobby") || "";
    const lobbyClean = rawLobby.split(" ")[0] || "COOP-MAIN";
    this.state = {
      player: {
        name: params.get("player") || "Player",
        description: "",
        image: "",
      },
      lobby: lobbyClean,
      settings: {
        bots_enabled: true,
        bot_count: 3,
        bot_difficulty: "medium",
      },
      ready: false,
    };

    window.addEventListener("message", (event: MessageEvent<unknown>) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;
      const record = msg as Record<string, unknown>;
      if (record.type !== "coop_init" && record.type !== "coop_context_res") {
        return;
      }

      const playerObj =
        (record.player as Record<string, unknown> | undefined) ||
        (record.account as Record<string, unknown> | undefined);
      if (playerObj && typeof playerObj.name === "string" && playerObj.name.trim()) {
        this.state.player = {
          name: playerObj.name.trim(),
          description: typeof playerObj.description === "string" ? playerObj.description : "",
          image: typeof playerObj.image === "string" ? playerObj.image : "",
        };
      }

      if (typeof record.lobby === "string" && record.lobby.trim()) {
        this.state.lobby = record.lobby.trim().split(" ")[0] || "COOP-MAIN";
      }

      const hadReady = this.state.ready;
      if (record.game_settings && typeof record.game_settings === "object") {
        const nextSettings = normalizeSettings(
          record.game_settings as Record<string, unknown>,
          this.state.settings
        );
        this.state.settings = nextSettings;
        if (hadReady) {
          this.settingsCallbacks.forEach((cb) => cb(nextSettings));
        }
      }

      if (!this.state.ready) {
        this.state.ready = true;
        this.readyCallbacks.forEach((cb) => cb(this.state));
      }
    });

    try {
      window.parent.postMessage({ type: "coop_context" }, "*");
    } catch {
      // Standalone mode outside iframe
    }

    window.setTimeout(() => {
      if (!this.state.ready) {
        this.state.ready = true;
        this.readyCallbacks.forEach((cb) => cb(this.state));
      }
    }, 150);
  }

  getPlayer(): CoopPlayer {
    return this.state.player;
  }

  getPlayerName(): string {
    return this.state.player.name || "Player";
  }

  getLobby(): string {
    return this.state.lobby || "COOP-MAIN";
  }

  getSettings(): BotSettings {
    return { ...this.state.settings };
  }

  onReady(cb: ReadyCallback): void {
    if (this.state.ready) {
      cb(this.state);
    } else {
      this.readyCallbacks.push(cb);
    }
  }

  onSettingsChange(cb: SettingsCallback): void {
    this.settingsCallbacks.push(cb);
  }

  send(payload: Record<string, unknown>): void {
    try {
      window.parent.postMessage(
        {
          type: "coop_send",
          payload: {
            game: "poker_arena",
            lobby: this.state.lobby,
            sender: this.state.player.name,
            ...payload,
          },
        },
        "*"
      );
    } catch {
      // Ignore outside iframe
    }
  }

  async pollMessages(): Promise<Record<string, unknown>[]> {
    try {
      const res = await fetch("/api/coop/messages");
      if (!res.ok) return [];
      const data = (await res.json()) as { messages?: unknown };
      return Array.isArray(data.messages)
        ? (data.messages as Record<string, unknown>[])
        : [];
    } catch {
      return [];
    }
  }

  reportScore(score: number): void {
    try {
      window.parent.postMessage(
        {
          type: "coop_score",
          score: Math.max(0, Math.floor(Number(score) || 0)),
        },
        "*"
      );
    } catch {
      // Ignore outside iframe
    }
  }

  leave(): void {
    try {
      window.parent.postMessage({ type: "coop_leave" }, "*");
    } catch {
      // Ignore outside iframe
    }
  }
}

export const COOP = new CoopBridge();
