import type {
  CoopChatMessage,
  CoopLobbyInfo,
  CoopPlayer,
  CoopSettings,
  Difficulty,
  Lang,
  ThemePalette
} from "./types";

const DARK_THEME: ThemePalette = {
  mode: "dark",
  bg: "#121215",
  surface: "#2b2b33",
  card: "#25252b",
  border: "#34343c",
  text: "#f4f4f6",
  muted: "#9898a2",
  accent: "#0088ff"
};

const LIGHT_THEME: ThemePalette = {
  mode: "light",
  bg: "#ffffff",
  surface: "#ffffff",
  card: "#efefef",
  border: "#dcdce0",
  text: "#111111",
  muted: "#77777e",
  accent: "#0088ff"
};

export interface CoopStateSnapshot {
  player: CoopPlayer;
  language: Lang;
  theme: ThemePalette;
  lobby: string;
  session_id: string;
  settings: CoopSettings;
}

interface PendingEntry {
  expectedResType: string;
  resolve: (value: CoopBridgeResponse) => void;
  timer: number;
}

export interface CoopBridgeResponse {
  ok?: boolean;
  type?: string;
  reqId?: number;
  data?: unknown;
  tampered?: boolean;
  lobby?: CoopLobbyInfo;
  lobbies?: CoopLobbyInfo[];
  label?: string;
  reply?: string;
  message?: CoopChatMessage;
  messages?: CoopChatMessage[];
  session_id?: string;
  truncated?: boolean;
}

export interface CoopAiChatParams {
  model?: "0.5B" | "0.6B";
  prompt: string;
  system_prompt?: string;
  prompt_prefix?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  restrictions?: {
    language?: Lang;
    max_tokens?: number;
    max_chars?: number;
    temperature?: number;
    json_only?: boolean;
    forbidden_words?: string[];
  };
}

export interface CoopChatAiParams extends CoopAiChatParams {
  channel?: string;
  record_user?: boolean;
}

export interface CoopSdk {
  isInIframe: () => boolean;
  getPlayerName: () => string;
  getPlayer: () => CoopPlayer;
  getLanguage: () => Lang;
  getTheme: () => ThemePalette;
  getLobby: () => string;
  getSessionId: () => string;
  getSettings: () => CoopSettings;
  onReady: (fn: (snap: CoopStateSnapshot) => void) => void;
  onLanguageChange: (fn: (lang: Lang) => void) => void;
  onThemeChange: (fn: (theme: ThemePalette) => void) => void;
  onSettingsChange: (fn: (settings: CoopSettings) => void) => void;
  reportScore: (score: number) => void;
  leave: () => void;
  send: (payload: Record<string, unknown>) => void;
  pollMessages: () => Promise<Array<Record<string, unknown>>>;
  data: {
    get: (key?: string) => Promise<CoopBridgeResponse>;
    set: (key: string, value: unknown) => Promise<CoopBridgeResponse>;
    delete: (key: string) => Promise<CoopBridgeResponse>;
  };
  lobby: {
    list: () => Promise<CoopBridgeResponse>;
    create: (name: string, max?: number) => Promise<CoopBridgeResponse>;
    join: (lobbyId: string) => Promise<CoopBridgeResponse>;
    rename: (lobbyId: string, name: string) => Promise<CoopBridgeResponse>;
    leave: (lobbyId: string) => Promise<CoopBridgeResponse>;
  };
  ai: {
    models: () => Promise<CoopBridgeResponse>;
    chat: (params: CoopAiChatParams) => Promise<CoopBridgeResponse>;
  };
  chat: {
    send: (text: string, channel?: string) => Promise<CoopBridgeResponse>;
    history: (sinceId?: number, channel?: string) => Promise<CoopBridgeResponse>;
    askAI: (params: CoopChatAiParams) => Promise<CoopBridgeResponse>;
    clear: (channel?: string) => Promise<CoopBridgeResponse>;
  };
}

declare global {
  interface Window {
    COOP?: CoopSdk;
  }
}

function normalizeLang(raw: unknown): Lang {
  if (raw === "fr" || raw === "de" || raw === "en") return raw;
  return "en";
}

function normalizeDifficulty(raw: unknown): Difficulty {
  if (raw === "easy" || raw === "medium" || raw === "hard") return raw;
  return "medium";
}

function normalizeTheme(raw: unknown): ThemePalette {
  if (raw && typeof raw === "object") {
    const obj = raw as Partial<ThemePalette>;
    const base = obj.mode === "light" ? LIGHT_THEME : DARK_THEME;
    return {
      mode: obj.mode === "light" ? "light" : "dark",
      bg: typeof obj.bg === "string" && obj.bg ? obj.bg : base.bg,
      surface: typeof obj.surface === "string" && obj.surface ? obj.surface : base.surface,
      card: typeof obj.card === "string" && obj.card ? obj.card : base.card,
      border: typeof obj.border === "string" && obj.border ? obj.border : base.border,
      text: typeof obj.text === "string" && obj.text ? obj.text : base.text,
      muted: typeof obj.muted === "string" && obj.muted ? obj.muted : base.muted,
      accent: typeof obj.accent === "string" && obj.accent ? obj.accent : base.accent
    };
  }
  return raw === "light" ? { ...LIGHT_THEME } : { ...DARK_THEME };
}

function getTargetOrigin(): string {
  try {
    if (document.referrer && document.referrer.startsWith("http://127.0.0.1:54549")) {
      return "http://127.0.0.1:54549";
    }
  } catch {
    // Ignore
  }
  return "*";
}

function createCoopSdk(): CoopSdk {
  const params = new URLSearchParams(window.location.search);
  const initialLang = normalizeLang(params.get("lang"));
  const initialTheme = normalizeTheme(params.get("theme") === "light" ? "light" : "dark");

  const state = {
    player: {
      name: params.get("player") || "Bomber",
      description: "",
      image: ""
    } as CoopPlayer,
    language: initialLang,
    theme: initialTheme,
    lobby: params.get("lobby") || "",
    session_id: params.get("session") || "",
    settings: {
      bots_enabled: true,
      bot_count: 3,
      bot_difficulty: "medium"
    } as CoopSettings,
    onReadyCbs: [] as Array<(snap: CoopStateSnapshot) => void>,
    onLangCbs: [] as Array<(lang: Lang) => void>,
    onThemeCbs: [] as Array<(theme: ThemePalette) => void>,
    onSettingsCbs: [] as Array<(settings: CoopSettings) => void>,
    pending: new Map<number, PendingEntry>(),
    reqSeq: 0,
    ready: false
  };

  const memoryStore = new Map<string, unknown>();
  const memoryLobbies: CoopLobbyInfo[] = [
    { id: "MAIN-ARENA", name: "Main Blast Lobby", host: state.player.name, members: [state.player.name], players: 1, max: 4 }
  ];
  const memoryChat: CoopChatMessage[] = [];
  let memoryChatSeq = 0;

  function isInIframe(): boolean {
    try {
      return window.parent !== window;
    } catch {
      return true;
    }
  }

  function snapshot(): CoopStateSnapshot {
    return {
      player: state.player,
      language: state.language,
      theme: state.theme,
      lobby: state.lobby,
      session_id: state.session_id,
      settings: { ...state.settings }
    };
  }

  function postToParent(payload: Record<string, unknown>): void {
    window.parent.postMessage(payload, getTargetOrigin());
  }

  function request(
    type: string,
    payload: Record<string, unknown>,
    expectedResType: string,
    timeoutMs = 6000
  ): Promise<CoopBridgeResponse> {
    return new Promise((resolve) => {
      const reqId = ++state.reqSeq;
      const timer = window.setTimeout(() => {
        if (state.pending.has(reqId)) {
          state.pending.delete(reqId);
          resolve({ ok: false });
        }
      }, timeoutMs);
      state.pending.set(reqId, { expectedResType, resolve, timer });
      try {
        postToParent({ type, reqId, ...payload });
      } catch {
        window.clearTimeout(timer);
        state.pending.delete(reqId);
        resolve({ ok: false });
      }
    });
  }

  window.addEventListener("message", (e: MessageEvent<unknown>) => {
    const raw = e.data;
    if (!raw || typeof raw !== "object") return;
    const msg = raw as Record<string, unknown>;
    const reqId = typeof msg["reqId"] === "number" ? msg["reqId"] : 0;

    if (reqId && state.pending.has(reqId)) {
      const entry = state.pending.get(reqId);
      if (entry && (!entry.expectedResType || msg["type"] === entry.expectedResType)) {
        window.clearTimeout(entry.timer);
        state.pending.delete(reqId);
        entry.resolve(msg as CoopBridgeResponse);
        return;
      }
    }

    const msgType = msg["type"];
    if (msgType === "coop_init" || msgType === "coop_context_res") {
      const hadReady = state.ready;
      const playerObj = msg["player"] as Partial<CoopPlayer> | undefined;
      const accountObj = msg["account"] as Partial<CoopPlayer> | undefined;
      if (playerObj && typeof playerObj.name === "string" && playerObj.name) {
        state.player = {
          name: playerObj.name,
          description: playerObj.description ?? "",
          image: playerObj.image ?? ""
        };
      } else if (accountObj && typeof accountObj.name === "string" && accountObj.name) {
        state.player = {
          name: accountObj.name,
          description: accountObj.description ?? "",
          image: accountObj.image ?? ""
        };
      }
      if (msg["language"]) {
        const nextLang = normalizeLang(msg["language"]);
        if (nextLang !== state.language) {
          state.language = nextLang;
          state.onLangCbs.forEach((fn) => fn(state.language));
        }
      }
      if (msg["theme"]) {
        state.theme = normalizeTheme(msg["theme"]);
        state.onThemeCbs.forEach((fn) => fn(state.theme));
      }
      if (typeof msg["lobby"] === "string") {
        state.lobby = msg["lobby"];
      }
      if (typeof msg["session_id"] === "string") {
        state.session_id = msg["session_id"];
      }
      if (msg["game_settings"] && typeof msg["game_settings"] === "object") {
        const gs = msg["game_settings"] as Partial<CoopSettings>;
        state.settings = {
          bots_enabled: typeof gs.bots_enabled === "boolean" ? gs.bots_enabled : state.settings.bots_enabled,
          bot_count:
            typeof gs.bot_count === "number"
              ? Math.max(0, Math.min(3, Math.floor(gs.bot_count)))
              : state.settings.bot_count,
          bot_difficulty: normalizeDifficulty(gs.bot_difficulty ?? state.settings.bot_difficulty)
        };
        if (hadReady) {
          state.onSettingsCbs.forEach((fn) => fn({ ...state.settings }));
        }
      }
      if (!state.ready) {
        state.ready = true;
        const snap = snapshot();
        state.onReadyCbs.forEach((fn) => fn(snap));
      }
    } else if (msgType === "coop_lang_change" && msg["language"]) {
      state.language = normalizeLang(msg["language"]);
      state.onLangCbs.forEach((fn) => fn(state.language));
    } else if (msgType === "coop_theme_change" && msg["theme"]) {
      state.theme = normalizeTheme(msg["theme"]);
      state.onThemeCbs.forEach((fn) => fn(state.theme));
    }
  });

  try {
    postToParent({ type: "coop_context" });
  } catch {
    // Standalone mode
  }

  window.setTimeout(() => {
    if (!state.ready) {
      state.ready = true;
      const snap = snapshot();
      state.onReadyCbs.forEach((fn) => fn(snap));
    }
  }, 150);

  function standaloneAiReply(prompt: string, lang: Lang): string {
    const clean = prompt.toLowerCase();
    if (lang === "fr") {
      if (clean.includes("chaîn") || clean.includes("chain") || clean.includes("bombe")) {
        return "Posez vos bombes aux croisements et déclenchez des réactions en chaîne pour piéger les adversaires.";
      }
      return "Cassez d'abord les caisses proches pour obtenir +Flamme et Kick, puis gardez toujours une sortie sûre.";
    }
    if (lang === "de") {
      if (clean.includes("kett") || clean.includes("chain") || clean.includes("bomb")) {
        return "Platziere Bomben an Kreuzungen, um Kettenexplosionen auszulösen und Gegner abzuschneiden.";
      }
      return "Spreng zuerst nahe Kisten für +Flamme und Kick und halte dir immer einen Fluchtweg frei.";
    }
    if (clean.includes("chain") || clean.includes("trap")) {
      return "Place bombs on intersections to trigger chain blasts and cut off rival escape routes.";
    }
    return "Clear nearby crates early for +Flame and Kick, and always keep a safe corner exit open.";
  }

  const sdk: CoopSdk = {
    isInIframe,
    getPlayerName: () => state.player.name || "Bomber",
    getPlayer: () => state.player,
    getLanguage: () => state.language,
    getTheme: () => state.theme,
    getLobby: () => state.lobby,
    getSessionId: () => state.session_id,
    getSettings: () => ({ ...state.settings }),
    onReady: (fn) => {
      if (state.ready) fn(snapshot());
      else state.onReadyCbs.push(fn);
    },
    onLanguageChange: (fn) => {
      state.onLangCbs.push(fn);
    },
    onThemeChange: (fn) => {
      state.onThemeCbs.push(fn);
    },
    onSettingsChange: (fn) => {
      state.onSettingsCbs.push(fn);
    },
    reportScore: (score) => {
      try {
        postToParent({ type: "coop_score", score: Math.max(0, Math.floor(Number(score) || 0)) });
      } catch {
        // Standalone
      }
    },
    leave: () => {
      try {
        postToParent({ type: "coop_leave" });
      } catch {
        // Standalone
      }
    },
    send: (payload) => {
      try {
        postToParent({
          type: "coop_send",
          payload: { lobby: state.lobby, sender: state.player.name, ...payload }
        });
      } catch {
        // Standalone
      }
    },
    async pollMessages(): Promise<Array<Record<string, unknown>>> {
      try {
        const res = await fetch("/api/coop/messages");
        if (!res.ok) return [];
        const data = (await res.json()) as { messages?: unknown };
        return Array.isArray(data.messages) ? (data.messages as Array<Record<string, unknown>>) : [];
      } catch {
        return [];
      }
    },
    data: {
      get: async (key = "") => {
        if (!isInIframe()) {
          return { ok: true, data: key ? memoryStore.get(key) : Object.fromEntries(memoryStore), tampered: false };
        }
        return request("coop_data_get", { key }, "coop_data_res");
      },
      set: async (key, value) => {
        if (!isInIframe()) {
          memoryStore.set(key, value);
          return { ok: true };
        }
        return request("coop_data_set", { key, value }, "coop_data_res");
      },
      delete: async (key) => {
        if (!isInIframe()) {
          memoryStore.delete(key);
          return { ok: true };
        }
        return request("coop_data_delete", { key }, "coop_data_res");
      }
    },
    lobby: {
      list: async () => {
        if (!isInIframe()) return { ok: true, lobbies: [...memoryLobbies] };
        return request("coop_lobby_list", {}, "coop_lobby_res");
      },
      create: async (name, max = 4) => {
        if (!isInIframe()) {
          const item: CoopLobbyInfo = {
            id: `LOBBY-${memoryLobbies.length + 1}`,
            name: name.trim() || "Arena Room",
            host: state.player.name,
            members: [state.player.name],
            players: 1,
            max
          };
          memoryLobbies.push(item);
          state.lobby = item.id;
          return { ok: true, lobby: item, lobbies: [...memoryLobbies] };
        }
        const res = await request("coop_lobby_create", { name, max }, "coop_lobby_res");
        if (res.ok && res.lobby?.id) state.lobby = res.lobby.id;
        return res;
      },
      join: async (lobby_id) => {
        if (!isInIframe()) {
          state.lobby = lobby_id;
          const found = memoryLobbies.find((l) => l.id === lobby_id);
          return { ok: Boolean(found), lobby: found, lobbies: [...memoryLobbies] };
        }
        const res = await request("coop_lobby_join", { lobby_id }, "coop_lobby_res");
        if (res.ok) state.lobby = lobby_id;
        return res;
      },
      rename: async (lobby_id, name) => {
        if (!isInIframe()) {
          const found = memoryLobbies.find((l) => l.id === lobby_id);
          if (found) found.name = name;
          return { ok: Boolean(found), lobby: found, lobbies: [...memoryLobbies] };
        }
        return request("coop_lobby_rename", { lobby_id, name }, "coop_lobby_res");
      },
      leave: async (lobby_id) => {
        if (!isInIframe()) {
          if (state.lobby === lobby_id) state.lobby = "";
          return { ok: true, lobbies: [...memoryLobbies] };
        }
        const res = await request("coop_lobby_leave", { lobby_id }, "coop_lobby_res");
        if (res.ok && state.lobby === lobby_id) state.lobby = "";
        return res;
      }
    },
    ai: {
      models: () => request("coop_ai_models", {}, "coop_ai_res"),
      chat: async ({
        model = "0.6B",
        prompt,
        system_prompt = "",
        prompt_prefix = "",
        history = [],
        restrictions = {}
      }) => {
        if (!isInIframe()) {
          const reply = standaloneAiReply(prompt, restrictions.language ?? state.language);
          return { ok: true, label: "AI", reply };
        }
        return request(
          "coop_ai_chat",
          { model, prompt, system_prompt, prompt_prefix, history, restrictions },
          "coop_ai_res",
          10000
        );
      }
    },
    chat: {
      send: async (text, channel = "default") => {
        if (!isInIframe()) {
          const msg: CoopChatMessage = {
            id: ++memoryChatSeq,
            sender: state.player.name || "Bomber",
            is_ai: false,
            text
          };
          memoryChat.push(msg);
          return { ok: true, message: msg, session_id: state.session_id || "local" };
        }
        return request("coop_chat_send", { text, channel }, "coop_chat_res");
      },
      history: async (since_id = 0, channel = "default") => {
        if (!isInIframe()) {
          return {
            ok: true,
            messages: memoryChat.filter((m) => m.id > since_id),
            session_id: state.session_id || "local"
          };
        }
        return request("coop_chat_history", { since_id, channel }, "coop_chat_res");
      },
      askAI: async ({
        prompt,
        model = "0.6B",
        system_prompt = "",
        prompt_prefix = "",
        restrictions = {},
        channel = "default",
        record_user = true
      }) => {
        if (!isInIframe()) {
          if (record_user) {
            memoryChat.push({
              id: ++memoryChatSeq,
              sender: state.player.name || "Bomber",
              is_ai: false,
              text: prompt
            });
          }
          const reply = standaloneAiReply(prompt, restrictions.language ?? state.language);
          const aiMsg: CoopChatMessage = {
            id: ++memoryChatSeq,
            sender: "AI",
            is_ai: true,
            text: reply
          };
          memoryChat.push(aiMsg);
          return { ok: true, label: "AI", reply, message: aiMsg, session_id: state.session_id || "local" };
        }
        return request(
          "coop_chat_ai",
          { prompt, model, system_prompt, prompt_prefix, restrictions, channel, record_user },
          "coop_chat_res",
          12000
        );
      },
      clear: async (channel = "default") => {
        if (!isInIframe()) {
          memoryChat.length = 0;
          return { ok: true, session_id: state.session_id || "local" };
        }
        return request("coop_chat_clear", { channel }, "coop_chat_res");
      }
    }
  };

  window.COOP = sdk;
  return sdk;
}

export const coop = createCoopSdk();
