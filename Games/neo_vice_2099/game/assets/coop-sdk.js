window.COOP = (() => {
  const params = new URLSearchParams(window.location.search);
  const parentOrigin =
    document.referrer && document.referrer.startsWith("http://127.0.0.1:54549")
      ? "http://127.0.0.1:54549"
      : "*";

  const DARK_THEME = {
    mode: "dark",
    bg: "#121215",
    surface: "#2b2b33",
    card: "#25252b",
    border: "#34343c",
    text: "#f4f4f6",
    muted: "#9898a2",
    accent: "#0088ff",
  };
  const LIGHT_THEME = {
    mode: "light",
    bg: "#ffffff",
    surface: "#ffffff",
    card: "#efefef",
    border: "#dcdce0",
    text: "#111111",
    muted: "#77777e",
    accent: "#0088ff",
  };

  const initialLang = ["en", "fr", "de"].includes(params.get("lang"))
    ? params.get("lang")
    : "en";
  const initialTheme =
    params.get("theme") === "light" ? { ...LIGHT_THEME } : { ...DARK_THEME };

  const state = {
    player: { name: params.get("player") || "Player", description: "", image: "" },
    language: initialLang,
    theme: initialTheme,
    lobby: params.get("lobby") || "",
    session_id: params.get("session") || "",
    settings: { bots_enabled: true, bot_count: 2, bot_difficulty: "medium" },
    onReadyCbs: [],
    onLangCbs: [],
    onThemeCbs: [],
    onSettingsCbs: [],
    onMessageCbs: [],
    pending: new Map(),
    reqSeq: 0,
    ready: false,
    inParent: window.parent && window.parent !== window,
  };

  function post(msg) {
    try {
      if (state.inParent) {
        window.parent.postMessage(msg, parentOrigin);
        return true;
      }
    } catch {}
    return false;
  }

  function request(type, payload, expectedResType, timeoutMs = 6000) {
    return new Promise((resolve) => {
      if (!state.inParent) {
        resolve({ ok: false, offline: true });
        return;
      }
      const reqId = ++state.reqSeq;
      const timer = setTimeout(() => {
        if (state.pending.has(reqId)) {
          state.pending.delete(reqId);
          resolve({ ok: false, timeout: true });
        }
      }, timeoutMs);
      state.pending.set(reqId, { expectedResType, resolve, timer });
      if (!post({ type, reqId, ...payload })) {
        clearTimeout(timer);
        state.pending.delete(reqId);
        resolve({ ok: false });
      }
    });
  }

  function normalizeTheme(t) {
    if (!t || typeof t !== "object") return { ...DARK_THEME };
    const base = t.mode === "light" ? LIGHT_THEME : DARK_THEME;
    return { ...base, ...t };
  }

  window.addEventListener("message", (e) => {
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;

    if (msg.reqId && state.pending.has(msg.reqId)) {
      const entry = state.pending.get(msg.reqId);
      if (!entry.expectedResType || msg.type === entry.expectedResType) {
        clearTimeout(entry.timer);
        state.pending.delete(msg.reqId);
        entry.resolve(msg);
        return;
      }
    }

    if (msg.type === "coop_init" || msg.type === "coop_context_res") {
      if (msg.player && msg.player.name) state.player = msg.player;
      else if (msg.account && msg.account.name) state.player = msg.account;
      if (msg.language && ["en", "fr", "de"].includes(msg.language)) {
        const changed = state.language !== msg.language;
        state.language = msg.language;
        if (state.ready && changed) state.onLangCbs.forEach((fn) => fn(state.language));
      }
      if (msg.theme) {
        state.theme = normalizeTheme(msg.theme);
        if (state.ready) state.onThemeCbs.forEach((fn) => fn(state.theme));
      }
      if (typeof msg.lobby === "string") state.lobby = msg.lobby;
      if (typeof msg.session_id === "string") state.session_id = msg.session_id;
      if (msg.game_settings && typeof msg.game_settings === "object") {
        state.settings = { ...state.settings, ...msg.game_settings };
        if (state.ready) state.onSettingsCbs.forEach((fn) => fn(state.settings));
      }
      if (!state.ready) {
        state.ready = true;
        state.onReadyCbs.forEach((fn) => fn(state));
      }
    } else if (msg.type === "coop_lang_change" && msg.language && ["en", "fr", "de"].includes(msg.language)) {
      state.language = msg.language;
      state.onLangCbs.forEach((fn) => fn(state.language));
    } else if (msg.type === "coop_theme_change" && msg.theme) {
      state.theme = normalizeTheme(msg.theme);
      state.onThemeCbs.forEach((fn) => fn(state.theme));
    } else if (msg.type === "coop_settings_change" && msg.game_settings) {
      state.settings = { ...state.settings, ...msg.game_settings };
      state.onSettingsCbs.forEach((fn) => fn(state.settings));
    } else if (msg.type === "coop_message" || msg.type === "coop_relay") {
      state.onMessageCbs.forEach((fn) => fn(msg));
    }
  });

  post({ type: "coop_context" });
  setTimeout(() => {
    if (!state.ready) {
      state.ready = true;
      state.onReadyCbs.forEach((fn) => fn(state));
    }
  }, 180);

  return {
    getPlayerName: () => state.player.name || "Player",
    getPlayer: () => state.player,
    getLanguage: () => state.language,
    getTheme: () => state.theme,
    getLobby: () => state.lobby,
    setLobbyLocal: (id) => { state.lobby = String(id || ""); },
    getSessionId: () => state.session_id,
    getSettings: () => state.settings,
    isInLauncher: () => state.inParent,
    onReady: (fn) => (state.ready ? fn(state) : state.onReadyCbs.push(fn)),
    onLanguageChange: (fn) => state.onLangCbs.push(fn),
    onThemeChange: (fn) => state.onThemeCbs.push(fn),
    onSettingsChange: (fn) => state.onSettingsCbs.push(fn),
    onMessage: (fn) => state.onMessageCbs.push(fn),
    reportScore: (score) => {
      post({ type: "coop_score", score: Math.floor(Number(score) || 0) });
    },
    leave: () => {
      post({ type: "coop_leave" });
    },
    send: (payload) => {
      post({
        type: "coop_send",
        payload: { lobby: state.lobby, sender: state.player.name, ...payload },
      });
    },
    data: {
      get: (key = "") => request("coop_data_get", { key }, "coop_data_res"),
      set: (key, value) => request("coop_data_set", { key, value }, "coop_data_res"),
      delete: (key) => request("coop_data_delete", { key }, "coop_data_res"),
    },
    lobby: {
      list: () => request("coop_lobby_list", {}, "coop_lobby_res"),
      create: (name, max = 8) => request("coop_lobby_create", { name, max }, "coop_lobby_res"),
      join: (lobby_id) => request("coop_lobby_join", { lobby_id }, "coop_lobby_res"),
      rename: (lobby_id, name) => request("coop_lobby_rename", { lobby_id, name }, "coop_lobby_res"),
      leave: (lobby_id) => request("coop_lobby_leave", { lobby_id }, "coop_lobby_res"),
    },
    ai: {
      models: () => request("coop_ai_models", {}, "coop_ai_res"),
      chat: ({ model = "0.6B", prompt, system_prompt = "", prompt_prefix = "", history = [], restrictions = {} }) =>
        request("coop_ai_chat", { model, prompt, system_prompt, prompt_prefix, history, restrictions }, "coop_ai_res", 15000),
    },
    chat: {
      send: (text, channel = "default") => request("coop_chat_send", { text, channel }, "coop_chat_res"),
      history: (since_id = 0, channel = "default") => request("coop_chat_history", { since_id, channel }, "coop_chat_res"),
      askAI: ({ prompt, model = "0.6B", system_prompt = "", prompt_prefix = "", restrictions = {}, channel = "default", record_user = true }) =>
        request("coop_chat_ai", { prompt, model, system_prompt, prompt_prefix, restrictions, channel, record_user }, "coop_chat_res", 15000),
      clear: (channel = "default") => request("coop_chat_clear", { channel }, "coop_chat_res"),
    },
  };
})();
