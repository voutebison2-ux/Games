import { normalizeLanguage } from "./i18n";
import type {
  BotSettings,
  CoopAiChatRequest,
  CoopAiChatResponse,
  CoopDataResponse,
  CoopLobbyResponse,
  CoopTheme,
  Difficulty,
  Language,
} from "./types";

export interface CoopPlayer {
  name: string;
  description: string;
  image: string;
}

export interface CoopState {
  player: CoopPlayer;
  language: Language;
  theme: CoopTheme;
  lobby: string;
  settings: BotSettings;
  ready: boolean;
}

export const DARK_THEME: CoopTheme = {
  mode: "dark",
  bg: "#121215",
  surface: "#2b2b33",
  card: "#25252b",
  border: "#34343c",
  text: "#f4f4f6",
  muted: "#9898a2",
  accent: "#0088ff",
};

export const LIGHT_THEME: CoopTheme = {
  mode: "light",
  bg: "#ffffff",
  surface: "#ffffff",
  card: "#efefef",
  border: "#dcdce0",
  text: "#111111",
  muted: "#77777e",
  accent: "#0088ff",
};

type ReadyCallback = (state: CoopState) => void;
type SettingsCallback = (settings: BotSettings) => void;
type LanguageCallback = (language: Language) => void;
type ThemeCallback = (theme: CoopTheme) => void;

interface PendingRequest {
  expectedResType: string;
  resolve: (value: unknown) => void;
  timer: number;
}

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

function normalizeTheme(raw: unknown, fallbackMode: "light" | "dark" = "dark"): CoopTheme {
  if (typeof raw === "string") {
    return raw === "light" ? { ...LIGHT_THEME } : { ...DARK_THEME };
  }
  if (!raw || typeof raw !== "object") {
    return fallbackMode === "light" ? { ...LIGHT_THEME } : { ...DARK_THEME };
  }
  const r = raw as Record<string, unknown>;
  const mode = r.mode === "light" ? "light" : "dark";
  const base = mode === "light" ? LIGHT_THEME : DARK_THEME;
  return {
    mode,
    bg: typeof r.bg === "string" && r.bg ? r.bg : base.bg,
    surface: typeof r.surface === "string" && r.surface ? r.surface : base.surface,
    card: typeof r.card === "string" && r.card ? r.card : base.card,
    border: typeof r.border === "string" && r.border ? r.border : base.border,
    text: typeof r.text === "string" && r.text ? r.text : base.text,
    muted: typeof r.muted === "string" && r.muted ? r.muted : base.muted,
    accent: typeof r.accent === "string" && r.accent ? r.accent : base.accent,
  };
}

class CoopBridge {
  private state: CoopState;
  private readyCallbacks: ReadyCallback[] = [];
  private settingsCallbacks: SettingsCallback[] = [];
  private langCallbacks: LanguageCallback[] = [];
  private themeCallbacks: ThemeCallback[] = [];
  private pending = new Map<number, PendingRequest>();
  private reqSeq = 0;

  constructor() {
    const params = new URLSearchParams(window.location.search);
    const rawLobby = params.get("lobby") || "";
    const lobbyClean = rawLobby.trim().split(" ")[0] || "COOP-MAIN";
    const initialLang = normalizeLanguage(params.get("lang"));
    const initialThemeMode = params.get("theme") === "light" ? "light" : "dark";

    this.state = {
      player: {
        name: params.get("player") || "Player",
        description: "",
        image: "",
      },
      language: initialLang,
      theme: normalizeTheme(initialThemeMode, initialThemeMode),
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

      if (typeof record.reqId === "number" && this.pending.has(record.reqId)) {
        const entry = this.pending.get(record.reqId);
        if (entry && (!entry.expectedResType || record.type === entry.expectedResType)) {
          this.pending.delete(record.reqId);
          window.clearTimeout(entry.timer);
          entry.resolve(record);
          return;
        }
      }

      if (record.type === "coop_lang_change" && record.language) {
        const nextLang = normalizeLanguage(record.language);
        if (nextLang !== this.state.language) {
          this.state.language = nextLang;
          this.langCallbacks.forEach((cb) => cb(nextLang));
        }
        return;
      }

      if (record.type === "coop_theme_change" && record.theme) {
        const nextTheme = normalizeTheme(record.theme, this.state.theme.mode);
        this.state.theme = nextTheme;
        this.themeCallbacks.forEach((cb) => cb(nextTheme));
        return;
      }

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

      const hadReady = this.state.ready;

      if (record.language) {
        const nextLang = normalizeLanguage(record.language);
        const changed = nextLang !== this.state.language;
        this.state.language = nextLang;
        if (hadReady && changed) {
          this.langCallbacks.forEach((cb) => cb(nextLang));
        }
      }

      if (record.theme) {
        const nextTheme = normalizeTheme(record.theme, this.state.theme.mode);
        this.state.theme = nextTheme;
        if (hadReady) {
          this.themeCallbacks.forEach((cb) => cb(nextTheme));
        }
      }

      if (typeof record.lobby === "string" && record.lobby.trim()) {
        this.state.lobby = record.lobby.trim().split(" ")[0] || "COOP-MAIN";
      }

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

  private request<T>(
    type: string,
    payload: Record<string, unknown>,
    expectedResType: string,
    timeoutMs = 8000
  ): Promise<T> {
    if (!this.isInIframe()) {
      return Promise.resolve({ ok: false } as T);
    }
    return new Promise<T>((resolve) => {
      const reqId = ++this.reqSeq;
      const timer = window.setTimeout(() => {
        if (this.pending.delete(reqId)) {
          resolve({ ok: false, error: "timeout" } as T);
        }
      }, timeoutMs);
      this.pending.set(reqId, {
        expectedResType,
        resolve: (val) => resolve(val as T),
        timer,
      });
      try {
        window.parent.postMessage({ type, reqId, ...payload }, "*");
      } catch {
        this.pending.delete(reqId);
        window.clearTimeout(timer);
        resolve({ ok: false } as T);
      }
    });
  }

  isInIframe(): boolean {
    try {
      return window.parent !== window;
    } catch {
      return true;
    }
  }

  getPlayer(): CoopPlayer {
    return this.state.player;
  }

  getPlayerName(): string {
    return this.state.player.name || "Player";
  }

  getLanguage(): Language {
    return this.state.language;
  }

  getTheme(): CoopTheme {
    return this.state.theme;
  }

  getLobby(): string {
    return this.state.lobby || "COOP-MAIN";
  }

  setActiveLobby(lobbyId: string): void {
    const clean = lobbyId.trim().split(" ")[0];
    if (clean) this.state.lobby = clean;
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

  onLanguageChange(cb: LanguageCallback): void {
    this.langCallbacks.push(cb);
  }

  onThemeChange(cb: ThemeCallback): void {
    this.themeCallbacks.push(cb);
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

  readonly data = {
    get: (key = ""): Promise<CoopDataResponse> =>
      this.request<CoopDataResponse>("coop_data_get", { key }, "coop_data_res"),
    set: (key: string, value: unknown): Promise<CoopDataResponse> =>
      this.request<CoopDataResponse>("coop_data_set", { key, value }, "coop_data_res"),
    delete: (key: string): Promise<CoopDataResponse> =>
      this.request<CoopDataResponse>("coop_data_delete", { key }, "coop_data_res"),
  };

  readonly lobby = {
    list: (): Promise<CoopLobbyResponse> =>
      this.request<CoopLobbyResponse>("coop_lobby_list", {}, "coop_lobby_res"),
    create: (name: string, max = 8): Promise<CoopLobbyResponse> =>
      this.request<CoopLobbyResponse>("coop_lobby_create", { name, max }, "coop_lobby_res"),
    join: (lobby_id: string): Promise<CoopLobbyResponse> =>
      this.request<CoopLobbyResponse>("coop_lobby_join", { lobby_id }, "coop_lobby_res"),
    rename: (lobby_id: string, name: string): Promise<CoopLobbyResponse> =>
      this.request<CoopLobbyResponse>("coop_lobby_rename", { lobby_id, name }, "coop_lobby_res"),
    leave: (lobby_id: string): Promise<CoopLobbyResponse> =>
      this.request<CoopLobbyResponse>("coop_lobby_leave", { lobby_id }, "coop_lobby_res"),
  };

  readonly ai = {
    models: (): Promise<Record<string, unknown>> =>
      this.request<Record<string, unknown>>("coop_ai_models", {}, "coop_ai_res"),
    chat: (req: CoopAiChatRequest): Promise<CoopAiChatResponse> =>
      this.request<CoopAiChatResponse>(
        "coop_ai_chat",
        {
          model: req.model ?? "0.6B",
          prompt: req.prompt,
          system_prompt: req.system_prompt ?? "",
          prompt_prefix: req.prompt_prefix ?? "",
          history: req.history ?? [],
          restrictions: req.restrictions ?? {},
        },
        "coop_ai_res",
        12000
      ),
  };
}

export const COOP = new CoopBridge();

declare global {
  interface Window {
    COOP?: CoopBridge;
  }
}
window.COOP = COOP;
