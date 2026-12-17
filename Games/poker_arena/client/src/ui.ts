import { soundEngine } from "./audio";
import { t, translatePhase } from "./i18n";
import type {
  ActionType,
  BotSettings,
  ChatMessage,
  CoopLobbyInfo,
  CoopPlayerStats,
  CoopTheme,
  Difficulty,
  HealthResponse,
  Language,
  SeatView,
  TableState,
} from "./types";

export interface UIHandlers {
  onAction: (action: ActionType, amount?: number) => void;
  onDealNext: () => void;
  onRebuy: () => void;
  onSendChat: (text: string) => void;
  onUpdateSettings: (patch: Partial<BotSettings>) => void;
  onListLobbies: () => void;
  onCreateLobby: (name: string) => void;
  onJoinLobby: (lobbyId: string) => void;
  onRenameLobby: (lobbyId: string, name: string) => void;
  onLeaveLobby: (lobbyId: string) => void;
  onLeave: () => void;
}

const SUIT_SYMBOLS: Record<string, string> = {
  s: "♠",
  h: "♥",
  d: "♦",
  c: "♣",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderCardHtml(
  code: string,
  small = false,
  winning = false,
  animClass = "",
  delayMs = 0
): string {
  const smCls = small ? " sm" : "";
  const animCls = animClass ? ` ${animClass}` : "";
  const delayAttr = animClass && delayMs > 0 ? ` style="animation-delay:${delayMs}ms"` : "";
  if (code === "??") {
    return `<div class="card back${smCls}${animCls}"${delayAttr} aria-label="Face down card"></div>`;
  }
  const rankRaw = code.slice(0, -1);
  const rank = rankRaw === "T" ? "10" : rankRaw;
  const suitChar = code.slice(-1);
  const suitSymbol = SUIT_SYMBOLS[suitChar] ?? suitChar;
  const colorCls = suitChar === "h" || suitChar === "d" ? "red" : "black";
  const winCls = winning ? " winning" : "";
  return `
    <div class="card ${colorCls}${smCls}${winCls}${animCls}"${delayAttr}>
      <div class="card-corner">
        <span>${escapeHtml(rank)}</span>
        <span>${suitSymbol}</span>
      </div>
      <div class="card-center-suit">${suitSymbol}</div>
    </div>
  `;
}

function renderAvatarHtml(name: string, avatar: string): string {
  const trimmed = avatar.trim();
  if (trimmed.startsWith("data:image/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return `<div class="avatar-circle"><img src="${escapeHtml(trimmed)}" alt="" /></div>`;
  }
  const bg = trimmed.startsWith("#") ? trimmed : "#3b82f6";
  const initial = escapeHtml((name.trim()[0] ?? "P").toUpperCase());
  return `<div class="avatar-circle" style="background:${escapeHtml(bg)}">${initial}</div>`;
}

export class PokerUI {
  private readonly root: HTMLElement;
  private readonly handlers: UIHandlers;
  private readonly sound = soundEngine;

  private language: Language = "en";
  private playerName = "Player";
  private activeTab: "chat" | "log" = "chat";
  private settingsOpen = false;
  private lobbiesOpen = false;
  private lobbiesList: CoopLobbyInfo[] = [];
  private lobbiesSupported = false;
  private activeLobby = "COOP-MAIN";
  private raiseValue = 40;
  private lastHandKey = "";
  private lastPhase = "";
  private lastChatCount = 0;
  private prevRenderedHandKey = "";
  private prevCommunityCount = 0;
  private prevCardSnapshot = new Map<string, string>();
  private prevSeatActions = new Map<string, string>();
  private prevPot = 0;
  private lastDockKey = "";

  private tableArenaEl!: HTMLElement;
  private dockEl!: HTMLElement;
  private feedEl!: HTMLElement;
  private typingBarEl!: HTMLElement;
  private llmPillEl!: HTMLElement;
  private roomMetaEl!: HTMLElement;
  private playerPillEl!: HTMLElement;
  private lobbyPillEl!: HTMLElement;
  private settingsPopoverEl!: HTMLElement;
  private lobbyPopoverEl!: HTMLElement;
  private lobbiesBtnEl!: HTMLButtonElement;
  private soundBtnEl!: HTMLButtonElement;
  private settingsBtnEl!: HTMLButtonElement;
  private leaveBtnEl!: HTMLButtonElement;
  private tabChatBtnEl!: HTMLButtonElement;
  private tabLogBtnEl!: HTMLButtonElement;
  private chatInputEl!: HTMLInputElement;
  private sendBtnEl!: HTMLButtonElement;

  private latestState: TableState | null = null;
  private latestChat: ChatMessage[] = [];
  private latestViewerId = "";
  private latestHealth: HealthResponse | null = null;
  private latestOffline = true;
  private coopAiActive = false;
  private latestTypingBot: string | null = null;
  private latestStats: CoopPlayerStats = {
    hands_played: 0,
    hands_won: 0,
    best_chips: 1000,
    total_winnings: 0,
  };
  private statsTampered = false;

  constructor(root: HTMLElement, handlers: UIHandlers, initialLang: Language, initialTheme: CoopTheme) {
    this.root = root;
    this.handlers = handlers;
    this.language = initialLang;
    this.mountShell();
    this.applyTheme(initialTheme);
    this.applyTranslations();
    this.bindGlobalKeys();
  }

  private mountShell(): void {
    this.root.innerHTML = `
      <header class="topbar">
        <div class="brand-group">
          <span id="brand-title" class="brand-title">♠ POKER ARENA</span>
          <span id="llm-pill" class="pill offline">
            <span class="pill-dot"></span>
            <span id="llm-pill-text">Connecting...</span>
          </span>
          <span id="room-meta" class="pill">Hand #0 • $10/$20</span>
        </div>
        <div class="topbar-controls">
          <span id="player-pill" class="pill pill-accent" title="CO-OP Profile">👤 Player</span>
          <span id="lobby-pill" class="pill">COOP-MAIN</span>
          <button id="btn-lobbies" type="button" class="btn-top">Lobbies</button>
          <button id="btn-sound" type="button" class="btn-top">SFX: On</button>
          <button id="btn-settings" type="button" class="btn-top gold">Table &amp; Bots</button>
          <button id="btn-leave" type="button" class="btn-top danger">Leave</button>
        </div>
      </header>

      <main class="workspace">
        <section class="table-column">
          <div class="table-stage">
            <div id="table-arena" class="table-arena"></div>
          </div>
          <div id="action-dock" class="action-dock"></div>
        </section>

        <aside class="sidebar">
          <div class="sidebar-tabs">
            <button id="tab-chat" type="button" class="tab-btn active">Table Chat</button>
            <button id="tab-log" type="button" class="tab-btn">Action Log</button>
          </div>
          <div id="chat-feed" class="chat-feed"></div>
          <div id="typing-bar" class="typing-bar"></div>
          <div class="chat-compose">
            <div class="quick-chat-row">
              <button type="button" class="btn-quick quick-msg" data-key="gg">GG</button>
              <button type="button" class="btn-quick quick-msg" data-key="nice">Nice hand</button>
              <button type="button" class="btn-quick quick-msg" data-key="bluff">Bluff?</button>
              <button type="button" class="btn-quick quick-msg" data-key="bots">Hey bots</button>
            </div>
            <div id="chat-form" class="chat-input-row">
              <input id="chat-input" class="chat-input" type="text" maxlength="220" placeholder="" autocomplete="off" />
              <button id="btn-send-chat" type="button" class="btn-top gold">Send</button>
            </div>
          </div>
        </aside>
      </main>

      <div id="settings-popover" class="settings-popover hidden">
        <div id="settings-title" style="font-weight:700;color:var(--gold-soft);font-size:13px;">Table &amp; 0.6B Bot Settings</div>
        <label class="setting-row">
          <span id="lbl-enable-bots">Enable AI Bots</span>
          <input id="set-bots-enabled" type="checkbox" checked />
        </label>
        <label class="setting-row">
          <span id="lbl-bot-count">Bot Count (0–7)</span>
          <input id="set-bot-count" type="number" min="0" max="7" value="3" />
        </label>
        <label class="setting-row">
          <span id="lbl-bot-diff">Bot Difficulty</span>
          <select id="set-bot-diff">
            <option value="easy">Easy</option>
            <option value="medium" selected>Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <div id="stats-title" style="font-weight:700;font-size:12px;margin-top:4px;">Encrypted CO-OP Stats</div>
        <div id="stats-grid" class="stats-grid"></div>
        <div id="stats-tamper" class="tamper-warn" style="display:none;"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button id="btn-close-settings" type="button" class="btn-top">Close</button>
        </div>
      </div>

      <div id="lobby-popover" class="lobby-popover hidden"></div>
    `;

    this.tableArenaEl = this.root.querySelector("#table-arena") as HTMLElement;
    this.dockEl = this.root.querySelector("#action-dock") as HTMLElement;
    this.feedEl = this.root.querySelector("#chat-feed") as HTMLElement;
    this.typingBarEl = this.root.querySelector("#typing-bar") as HTMLElement;
    this.llmPillEl = this.root.querySelector("#llm-pill") as HTMLElement;
    this.roomMetaEl = this.root.querySelector("#room-meta") as HTMLElement;
    this.playerPillEl = this.root.querySelector("#player-pill") as HTMLElement;
    this.lobbyPillEl = this.root.querySelector("#lobby-pill") as HTMLElement;
    this.settingsPopoverEl = this.root.querySelector("#settings-popover") as HTMLElement;
    this.lobbyPopoverEl = this.root.querySelector("#lobby-popover") as HTMLElement;
    this.lobbiesBtnEl = this.root.querySelector("#btn-lobbies") as HTMLButtonElement;
    this.soundBtnEl = this.root.querySelector("#btn-sound") as HTMLButtonElement;
    this.settingsBtnEl = this.root.querySelector("#btn-settings") as HTMLButtonElement;
    this.leaveBtnEl = this.root.querySelector("#btn-leave") as HTMLButtonElement;
    this.tabChatBtnEl = this.root.querySelector("#tab-chat") as HTMLButtonElement;
    this.tabLogBtnEl = this.root.querySelector("#tab-log") as HTMLButtonElement;
    this.chatInputEl = this.root.querySelector("#chat-input") as HTMLInputElement;
    this.sendBtnEl = this.root.querySelector("#btn-send-chat") as HTMLButtonElement;

    this.soundBtnEl.addEventListener("click", () => {
      const next = !this.sound.isMuted();
      this.sound.setMuted(next);
      this.soundBtnEl.textContent = next ? t(this.language, "sfxOff") : t(this.language, "sfxOn");
    });

    this.settingsBtnEl.addEventListener("click", () => {
      this.settingsOpen = !this.settingsOpen;
      if (this.settingsOpen) {
        this.lobbiesOpen = false;
        this.lobbyPopoverEl.classList.add("hidden");
      }
      this.settingsPopoverEl.classList.toggle("hidden", !this.settingsOpen);
    });

    this.lobbiesBtnEl.addEventListener("click", () => {
      this.lobbiesOpen = !this.lobbiesOpen;
      if (this.lobbiesOpen) {
        this.settingsOpen = false;
        this.settingsPopoverEl.classList.add("hidden");
        this.handlers.onListLobbies();
        this.renderLobbies();
      } else {
        this.lobbyPopoverEl.classList.add("hidden");
      }
    });

    (this.root.querySelector("#btn-close-settings") as HTMLButtonElement).addEventListener("click", () => {
      this.settingsOpen = false;
      this.settingsPopoverEl.classList.add("hidden");
    });

    this.leaveBtnEl.addEventListener("click", () => {
      this.handlers.onLeave();
    });

    const botsEnabledEl = this.root.querySelector("#set-bots-enabled") as HTMLInputElement;
    const botCountEl = this.root.querySelector("#set-bot-count") as HTMLInputElement;
    const botDiffEl = this.root.querySelector("#set-bot-diff") as HTMLSelectElement;

    const emitSettings = (): void => {
      this.handlers.onUpdateSettings({
        bots_enabled: botsEnabledEl.checked,
        bot_count: Math.max(0, Math.min(7, Number(botCountEl.value) || 0)),
        bot_difficulty: botDiffEl.value as Difficulty,
      });
    };
    botsEnabledEl.addEventListener("change", emitSettings);
    botCountEl.addEventListener("change", emitSettings);
    botDiffEl.addEventListener("change", emitSettings);

    const activateChatTab = (): void => {
      if (this.activeTab !== "chat") {
        this.activeTab = "chat";
        this.tabChatBtnEl.classList.add("active");
        this.tabLogBtnEl.classList.remove("active");
      }
    };

    this.tabChatBtnEl.addEventListener("click", () => {
      this.activeTab = "chat";
      this.tabChatBtnEl.classList.add("active");
      this.tabLogBtnEl.classList.remove("active");
      this.renderFeed();
    });
    this.tabLogBtnEl.addEventListener("click", () => {
      this.activeTab = "log";
      this.tabLogBtnEl.classList.add("active");
      this.tabChatBtnEl.classList.remove("active");
      this.renderFeed();
    });

    const submitChat = (): void => {
      const text = this.chatInputEl.value.trim();
      if (!text) return;
      this.chatInputEl.value = "";
      activateChatTab();
      this.handlers.onSendChat(text);
    };

    this.sendBtnEl.addEventListener("click", submitChat);
    this.chatInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submitChat();
      }
    });

    this.root.querySelectorAll(".quick-msg").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = (btn as HTMLElement).dataset.key ?? "";
        const msgMap: Record<string, string> = {
          gg: t(this.language, "quickGgMsg"),
          nice: t(this.language, "quickNiceMsg"),
          bluff: t(this.language, "quickBluffMsg"),
          bots: t(this.language, "quickBotsMsg"),
        };
        const msg = msgMap[key];
        if (msg) {
          activateChatTab();
          this.handlers.onSendChat(msg);
        }
      });
    });
  }

  private bindGlobalKeys(): void {
    window.addEventListener("keydown", (e) => {
      // Never stopPropagation on Escape or Tab (CO-OP reserved keys)
      if (e.key === "Escape" || e.key === "Tab") return;

      const activeTag = document.activeElement?.tagName ?? "";
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
        return;
      }

      const legal = this.latestState?.legal_actions;
      if (!legal) return;

      const key = e.key.toLowerCase();
      if (key === "f" && legal.can_fold) {
        e.preventDefault();
        this.handlers.onAction("fold");
      } else if (key === "c") {
        e.preventDefault();
        if (legal.can_check) this.handlers.onAction("check");
        else if (legal.call_amount > 0) this.handlers.onAction("call");
      } else if (key === "r" && legal.can_raise) {
        e.preventDefault();
        this.handlers.onAction("raise", this.raiseValue);
      } else if (key === "a" && legal.can_raise) {
        e.preventDefault();
        this.handlers.onAction("all_in");
      }
    });
  }

  setLanguage(lang: Language): void {
    this.language = lang;
    document.documentElement.lang = lang;
    this.applyTranslations();
    this.updateHealth(this.latestHealth, this.latestOffline);
    this.renderStats();
    if (this.latestState) {
      this.render(this.latestState, this.latestChat, this.latestViewerId, this.latestTypingBot);
    }
  }

  applyTheme(theme: CoopTheme): void {
    const docStyle = document.documentElement.style;
    document.documentElement.dataset.theme = theme.mode;
    docStyle.setProperty("--coop-bg", theme.bg);
    docStyle.setProperty("--coop-surface", theme.surface);
    docStyle.setProperty("--coop-card", theme.card);
    docStyle.setProperty("--coop-border", theme.border);
    docStyle.setProperty("--coop-text", theme.text);
    docStyle.setProperty("--coop-muted", theme.muted);
    docStyle.setProperty("--coop-accent", theme.accent);
  }

  private applyTranslations(): void {
    const L = this.language;
    (this.root.querySelector("#brand-title") as HTMLElement).textContent = `♠ ${t(L, "title")}`;
    this.settingsBtnEl.textContent = t(L, "settingsBtn");
    this.lobbiesBtnEl.textContent = t(L, "lobbiesBtn");
    this.soundBtnEl.textContent = this.sound.isMuted() ? t(L, "sfxOff") : t(L, "sfxOn");
    this.leaveBtnEl.textContent = t(L, "leaveBtn");
    this.tabChatBtnEl.textContent = t(L, "tabChat");
    this.tabLogBtnEl.textContent = t(L, "tabLog");
    this.chatInputEl.placeholder = t(L, "chatPlaceholder");
    this.sendBtnEl.textContent = t(L, "sendBtn");

    this.root.querySelectorAll(".quick-msg").forEach((btn) => {
      const el = btn as HTMLElement;
      const key = el.dataset.key;
      if (key === "gg") el.textContent = t(L, "quickGgLabel");
      else if (key === "nice") el.textContent = t(L, "quickNiceLabel");
      else if (key === "bluff") el.textContent = t(L, "quickBluffLabel");
      else if (key === "bots") el.textContent = t(L, "quickBotsLabel");
    });

    (this.root.querySelector("#settings-title") as HTMLElement).textContent = t(L, "settingsTitle");
    (this.root.querySelector("#lbl-enable-bots") as HTMLElement).textContent = t(L, "enableBots");
    (this.root.querySelector("#lbl-bot-count") as HTMLElement).textContent = t(L, "botCount");
    (this.root.querySelector("#lbl-bot-diff") as HTMLElement).textContent = t(L, "botDifficulty");
    const diffSelect = this.root.querySelector("#set-bot-diff") as HTMLSelectElement;
    if (diffSelect.options[0]) diffSelect.options[0].textContent = t(L, "diffEasy");
    if (diffSelect.options[1]) diffSelect.options[1].textContent = t(L, "diffMedium");
    if (diffSelect.options[2]) diffSelect.options[2].textContent = t(L, "diffHard");
    (this.root.querySelector("#stats-title") as HTMLElement).textContent = t(L, "statsTitle");
    (this.root.querySelector("#btn-close-settings") as HTMLElement).textContent = t(L, "closeBtn");
  }

  setPlayerName(name: string): void {
    this.playerName = name;
    this.playerPillEl.textContent = `👤 ${name}`;
  }

  setRoomName(lobbyId: string): void {
    this.activeLobby = lobbyId;
    this.lobbyPillEl.textContent = lobbyId;
    if (this.lobbiesOpen) this.renderLobbies();
  }

  setLobbyList(lobbies: CoopLobbyInfo[], activeLobby: string, supported: boolean): void {
    this.lobbiesList = lobbies;
    this.activeLobby = activeLobby;
    this.lobbiesSupported = supported;
    if (this.lobbiesOpen) this.renderLobbies();
  }

  private renderLobbies(): void {
    this.lobbyPopoverEl.classList.toggle("hidden", !this.lobbiesOpen);
    if (!this.lobbiesOpen) return;
    const L = this.language;
    const listHtml = !this.lobbiesSupported
      ? `<div class="lobby-meta">${escapeHtml(t(L, "lobbyUnavailable"))}</div>`
      : this.lobbiesList.length === 0
      ? `<div class="lobby-meta">${escapeHtml(t(L, "noLobbies"))}</div>`
      : this.lobbiesList
          .map((l) => {
            const active = l.id === this.activeLobby;
            return `
              <div class="lobby-row">
                <div>
                  <div><strong>${escapeHtml(l.name)}</strong>${active ? `<span class="lobby-badge">${escapeHtml(t(L, "activeBadge"))}</span>` : ""}</div>
                  <div class="lobby-meta">${escapeHtml(t(L, "lobbyMembersCount", { players: l.players, max: l.max, host: l.host }))}</div>
                </div>
                <div>
                  ${active
                    ? `<button type="button" class="btn-top danger" data-leave="${escapeHtml(l.id)}">${escapeHtml(t(L, "leaveLobbyBtn"))}</button>`
                    : `<button type="button" class="btn-top" data-join="${escapeHtml(l.id)}">${escapeHtml(t(L, "joinBtn"))}</button>`}
                </div>
              </div>
            `;
          })
          .join("");

    this.lobbyPopoverEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-weight:700;color:var(--gold-soft);font-size:13px;">${escapeHtml(t(L, "lobbiesTitle"))}</span>
        <div style="display:flex;gap:6px;">
          <button type="button" id="btn-lobby-refresh" class="btn-top">${escapeHtml(t(L, "refreshBtn"))}</button>
          <button type="button" id="btn-close-lobbies" class="btn-top">${escapeHtml(t(L, "closeBtn"))}</button>
        </div>
      </div>
      ${this.lobbiesSupported ? `
        <form id="lobby-create-form" class="chat-input-row">
          <input id="lobby-create-input" class="chat-input" type="text" maxlength="32" placeholder="${escapeHtml(t(L, "lobbyNamePlaceholder"))}" />
          <button type="submit" class="btn-top gold">${escapeHtml(t(L, "createLobbyBtn"))}</button>
        </form>
        <form id="lobby-rename-form" class="chat-input-row">
          <input id="lobby-rename-input" class="chat-input" type="text" maxlength="32" placeholder="${escapeHtml(t(L, "renamePlaceholder"))}" />
          <button type="submit" class="btn-top">${escapeHtml(t(L, "renameBtn"))}</button>
        </form>
      ` : ""}
      <div class="lobby-list">${listHtml}</div>
    `;

    this.lobbyPopoverEl.querySelector("#btn-close-lobbies")?.addEventListener("click", () => {
      this.lobbiesOpen = false;
      this.lobbyPopoverEl.classList.add("hidden");
    });
    this.lobbyPopoverEl.querySelector("#btn-lobby-refresh")?.addEventListener("click", () => {
      this.handlers.onListLobbies();
    });
    this.lobbyPopoverEl.querySelector("#lobby-create-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = this.lobbyPopoverEl.querySelector<HTMLInputElement>("#lobby-create-input");
      const val = inp?.value.trim();
      if (val) {
        this.handlers.onCreateLobby(val);
        if (inp) inp.value = "";
      }
    });
    this.lobbyPopoverEl.querySelector("#lobby-rename-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = this.lobbyPopoverEl.querySelector<HTMLInputElement>("#lobby-rename-input");
      const val = inp?.value.trim();
      if (val) {
        this.handlers.onRenameLobby(this.activeLobby, val);
        if (inp) inp.value = "";
      }
    });
    this.lobbyPopoverEl.querySelectorAll<HTMLButtonElement>("[data-join]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.dataset.join;
        if (lid) this.handlers.onJoinLobby(lid);
      });
    });
    this.lobbyPopoverEl.querySelectorAll<HTMLButtonElement>("[data-leave]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.dataset.leave;
        if (lid) this.handlers.onLeaveLobby(lid);
      });
    });
  }

  setCoopAiActive(active: boolean): void {
    this.coopAiActive = active;
    this.updateHealth(this.latestHealth, this.latestOffline);
  }

  setStats(stats: CoopPlayerStats, tampered = false): void {
    this.latestStats = { ...stats };
    this.statsTampered = tampered;
    this.renderStats();
  }

  private renderStats(): void {
    const grid = this.root.querySelector("#stats-grid") as HTMLElement;
    const warn = this.root.querySelector("#stats-tamper") as HTMLElement;
    if (!grid || !warn) return;
    grid.innerHTML = `
      <div class="stat-cell">
        <div class="stat-val">${this.latestStats.hands_played}</div>
        <div class="stat-lbl">${escapeHtml(t(this.language, "statsHands"))}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-val">${this.latestStats.hands_won}</div>
        <div class="stat-lbl">${escapeHtml(t(this.language, "statsWins"))}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-val">$${this.latestStats.best_chips}</div>
        <div class="stat-lbl">${escapeHtml(t(this.language, "statsBest"))}</div>
      </div>
    `;
    if (this.statsTampered) {
      warn.style.display = "block";
      warn.textContent = t(this.language, "statsTampered");
    } else {
      warn.style.display = "none";
    }
  }

  setTypingBot(botName: string | null): void {
    this.latestTypingBot = botName;
    this.typingBarEl.textContent = botName
      ? t(this.language, "typingBot", { name: botName })
      : "";
  }

  updateHealth(health: HealthResponse | null, offline: boolean): void {
    this.latestHealth = health;
    this.latestOffline = offline;

    const textEl = this.llmPillEl.querySelector("#llm-pill-text") as HTMLElement;
    this.llmPillEl.classList.remove("ready", "loading", "offline", "fallback");

    if (offline || !health) {
      if (this.coopAiActive) {
        this.llmPillEl.classList.add("ready");
        textEl.textContent = t(this.language, "llmCoopReady");
      } else {
        this.llmPillEl.classList.add("offline");
        textEl.textContent = t(this.language, "llmOffline");
      }
      return;
    }

    if (health.llm_status === "ready") {
      this.llmPillEl.classList.add("ready");
      const lat = health.llm_avg_latency_ms > 0 ? ` • ${health.llm_avg_latency_ms}ms` : "";
      textEl.textContent = `${t(this.language, "llmReady")}${lat}`;
    } else if (health.llm_status === "loading" || health.llm_status === "downloading") {
      this.llmPillEl.classList.add("loading");
      textEl.textContent = t(this.language, "llmLoading", { status: health.llm_status });
    } else {
      this.llmPillEl.classList.add("fallback");
      textEl.textContent = t(this.language, "llmFallback");
    }
  }

  syncSettingsControls(settings: BotSettings): void {
    const botsEnabledEl = this.root.querySelector("#set-bots-enabled") as HTMLInputElement;
    const botCountEl = this.root.querySelector("#set-bot-count") as HTMLInputElement;
    const botDiffEl = this.root.querySelector("#set-bot-diff") as HTMLSelectElement;
    if (document.activeElement !== botsEnabledEl) botsEnabledEl.checked = settings.bots_enabled;
    if (document.activeElement !== botCountEl) botCountEl.value = String(settings.bot_count);
    if (document.activeElement !== botDiffEl) botDiffEl.value = settings.bot_difficulty;
  }

  render(
    state: TableState,
    chat: ChatMessage[],
    viewerId: string,
    typingBot: string | null = this.latestTypingBot
  ): void {
    const handKey = `${state.table_id}:${state.hand_number}`;
    if (handKey !== this.lastHandKey && state.hand_number > 0) {
      this.lastHandKey = handKey;
      this.sound.play("card");
    } else if (state.phase !== this.lastPhase) {
      if (state.phase === "showdown" && state.winners.length > 0) {
        this.sound.play("win");
      } else if (state.phase === "flop" || state.phase === "turn" || state.phase === "river") {
        this.sound.play("card");
      }
    }
    this.lastPhase = state.phase;

    this.latestState = state;
    this.latestChat = chat;
    this.latestViewerId = viewerId;
    this.latestTypingBot = typingBot;

    this.roomMetaEl.textContent = t(this.language, "handMeta", {
      hand: state.hand_number,
      sb: state.small_blind,
      bb: state.big_blind,
    });
    if (state.settings) {
      this.syncSettingsControls(state.settings);
    }
    this.typingBarEl.textContent = typingBot
      ? t(this.language, "typingBot", { name: typingBot })
      : "";

    this.renderTable(state, viewerId);
    this.renderDock(state, viewerId);
    this.renderFeed();
  }

  private renderTable(state: TableState, viewerId: string): void {
    const L = this.language;
    const handKey = `${state.table_id}:${state.hand_number}`;
    const isNewHand = handKey !== this.prevRenderedHandKey && state.hand_number > 0;
    const prevCommCount = isNewHand ? 0 : this.prevCommunityCount;
    const potGrew = state.pot > this.prevPot && state.pot > 0;

    const winningCards = new Set<string>();
    const winnerIds = new Set<string>();
    for (const w of state.winners) {
      winnerIds.add(w.player_id);
      for (const c of w.best_five) winningCards.add(c);
    }

    const communityHtml: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      const card = state.community_cards[i];
      if (card) {
        const isFresh = i >= prevCommCount;
        const animCls = isFresh ? "anim-flop" : "";
        const delay = isFresh ? (i - prevCommCount) * 120 : 0;
        communityHtml.push(renderCardHtml(card, false, winningCards.has(card), animCls, delay));
      } else {
        communityHtml.push('<div class="card-slot-empty"></div>');
      }
    }

    const sidePotPills =
      state.side_pots.length > 1
        ? state.side_pots
            .map(
              (p, idx) =>
                `<span class="sidepot-pill">${escapeHtml(
                  idx === 0 ? t(L, "mainPot") : t(L, "sidePot", { idx })
                )}: $${p.amount}</span>`
            )
            .join("")
        : "";

    const winnerToast =
      state.phase === "showdown" && state.winners.length > 0
        ? `<div class="winner-toast">${state.winners
            .map((w) => `${escapeHtml(w.name)} +$${w.amount} (${escapeHtml(w.hand_name)})`)
            .join(" • ")}</div>`
        : "";

    const viewerSeat = state.seats.find((s) => s.player_id === viewerId);
    const baseSeatIdx = viewerSeat ? viewerSeat.seat_index : 0;
    const nextCardSnapshot = new Map<string, string>();
    const nextSeatActions = new Map<string, string>();

    const seatsHtml = state.seats
      .map((seat: SeatView) => {
        const relPos = (seat.seat_index - baseSeatIdx + state.max_seats) % state.max_seats;
        const classes = ["seat", `pos-${relPos}`];
        if (seat.folded) classes.push("folded");
        if (seat.is_turn) classes.push("is-turn");
        if (state.phase === "showdown" && winnerIds.has(seat.player_id)) classes.push("is-winner");

        const displayName = !seat.is_bot && seat.player_id === viewerId ? this.playerName : seat.name;
        const cardsHtml = seat.hole_cards
          .map((c, idx) => {
            const snapKey = `${seat.player_id}:${idx}`;
            const prevCode = isNewHand ? undefined : this.prevCardSnapshot.get(snapKey);
            nextCardSnapshot.set(snapKey, c);
            let animCls = "";
            let delay = 0;
            if (prevCode === undefined) {
              animCls = "anim-deal";
              delay = relPos * 65 + idx * 85;
            } else if (prevCode === "??" && c !== "??") {
              animCls = "anim-flip";
              delay = idx * 90;
            }
            return renderCardHtml(c, true, state.phase === "showdown" && winningCards.has(c), animCls, delay);
          })
          .join("");

        const pucks: string[] = [];
        if (seat.is_dealer) pucks.push('<span class="puck dealer">D</span>');
        if (seat.is_sb) pucks.push('<span class="puck sb">SB</span>');
        if (seat.is_bb) pucks.push('<span class="puck bb">BB</span>');

        const rawAction = seat.showdown_hand_name || seat.last_action || "";
        const prevAction = isNewHand ? "" : (this.prevSeatActions.get(seat.player_id) ?? "");
        nextSeatActions.set(seat.player_id, rawAction);
        const popCls = rawAction && rawAction !== prevAction ? " anim-pop" : "";

        const statusBadge = seat.is_thinking
          ? `<span class="thinking-tag">${escapeHtml(t(L, "thinkingBot"))}</span>`
          : seat.showdown_hand_name
          ? `<span class="seat-action-pill${popCls}">${escapeHtml(seat.showdown_hand_name)}</span>`
          : seat.last_action
          ? `<span class="seat-action-pill${popCls}">${escapeHtml(seat.last_action)}</span>`
          : "";

        const betChip = seat.street_bet > 0 ? `<span class="seat-bet-chip">$${seat.street_bet}</span>` : "";
        const botBadge = seat.is_bot
          ? `<span class="bot-badge">${escapeHtml(
              !this.latestOffline || this.coopAiActive ? t(L, "botTag") : t(L, "botTagOffline")
            )}</span>`
          : "";

        let timerHtml = "";
        if (seat.is_turn && state.turn_seconds_left !== null) {
          const secs = Math.max(0, state.turn_seconds_left);
          const pct = Math.min(100, Math.round((secs / 30) * 100));
          const tone = secs <= 5 ? " urgent" : secs <= 10 ? " warn" : "";
          timerHtml = `<div class="seat-timer-track"><div class="seat-timer-fill${tone}" style="width:${pct}%"></div></div>`;
        }

        return `
          <div class="${classes.join(" ")}">
            <div class="seat-head">
              ${renderAvatarHtml(displayName, seat.avatar)}
              <div class="seat-meta">
                <div class="seat-name">${escapeHtml(displayName)} ${botBadge}</div>
                <div class="seat-chips">$${seat.chips}</div>
              </div>
            </div>
            <div class="seat-cards">${cardsHtml}</div>
            <div class="seat-foot">
              <div class="puck-row">${pucks.join("")}${betChip}</div>
              ${statusBadge}
            </div>
            ${timerHtml}
          </div>
        `;
      })
      .join("");

    this.prevRenderedHandKey = handKey;
    this.prevCommunityCount = state.community_cards.length;
    this.prevCardSnapshot = nextCardSnapshot;
    this.prevSeatActions = nextSeatActions;
    this.prevPot = state.pot;

    this.tableArenaEl.innerHTML = `
      <div class="felt-rail">
        <div class="felt-surface">
          <div class="phase-label">${escapeHtml(translatePhase(L, state.phase))}</div>
          <div class="pot-banner">
            <span class="pot-chip-pill${potGrew ? " anim-pulse" : ""}">${escapeHtml(t(L, "potLabel", { pot: state.pot }))}</span>
            ${sidePotPills}
          </div>
          <div class="community-row">${communityHtml.join("")}</div>
          ${winnerToast}
        </div>
      </div>
      ${seatsHtml}
    `;
  }

  private renderDock(state: TableState, viewerId: string): void {
    const L = this.language;
    const me = state.seats.find((s) => s.player_id === viewerId);
    const legal = state.legal_actions;

    const handTitle =
      state.viewer_hand_label ||
      (me ? t(L, "stackLabel", { chips: me.chips }) : t(L, "spectating"));
    let subText = t(L, "waitingNextHand");
    if (legal) {
      const timer = state.turn_seconds_left !== null ? ` (${state.turn_seconds_left}s)` : "";
      subText = `${t(L, "yourTurn")}${timer} ${t(L, "shortcuts")}`;
    } else if (state.current_turn_player_id) {
      const actor = state.seats.find((s) => s.player_id === state.current_turn_player_id);
      subText = actor ? t(L, "waitingForActor", { name: actor.name }) : t(L, "handInProgress");
    }

    const canRebuy = Boolean(
      me && me.chips === 0 && (state.phase === "waiting" || state.phase === "showdown" || me.folded)
    );
    const showDealBtn =
      (state.phase === "waiting" || state.phase === "showdown") && state.can_start_hand;

    const dockKey = `${state.table_id}:${state.hand_number}:${state.turn_seq}:${this.language}:${Boolean(legal)}:${canRebuy}:${showDealBtn}:${state.current_turn_player_id ?? ""}`;
    if (dockKey === this.lastDockKey && legal && state.turn_seconds_left !== null) {
      const fillEl = this.dockEl.querySelector("#dock-timer-fill") as HTMLElement | null;
      const textEl = this.dockEl.querySelector("#dock-timer-text") as HTMLElement | null;
      if (fillEl && textEl) {
        const secs = Math.max(0, state.turn_seconds_left);
        const pct = Math.min(100, Math.round((secs / 30) * 100));
        const tone = secs <= 5 ? " urgent" : secs <= 10 ? " warn" : "";
        fillEl.style.width = `${pct}%`;
        fillEl.className = `seat-timer-fill${tone}`;
        textEl.textContent = `⏱ ${secs}s`;
        textEl.className = `dock-timer-text${tone}`;
        return;
      }
    }
    this.lastDockKey = dockKey;

    if (!legal) {
      this.dockEl.innerHTML = `
        <div class="hand-status-box">
          <div class="hand-rank-label">${escapeHtml(handTitle)}</div>
          <div class="hand-sub-label">${escapeHtml(subText)}</div>
        </div>
        <div class="controls-row">
          ${canRebuy ? `<button id="btn-rebuy" type="button" class="btn-act btn-deal">${escapeHtml(t(L, "rebuyBtn"))}</button>` : ""}
          ${showDealBtn ? `<button id="btn-deal" type="button" class="btn-act btn-deal">${escapeHtml(t(L, "dealNextBtn"))}</button>` : ""}
        </div>
      `;
      this.dockEl.querySelector("#btn-rebuy")?.addEventListener("click", () => this.handlers.onRebuy());
      this.dockEl.querySelector("#btn-deal")?.addEventListener("click", () => this.handlers.onDealNext());
      return;
    }

    this.raiseValue = Math.max(
      legal.min_raise_to,
      Math.min(legal.max_raise_to, this.raiseValue || legal.min_raise_to)
    );
    const halfPot = Math.max(
      legal.min_raise_to,
      Math.min(legal.max_raise_to, legal.current_bet + Math.floor(legal.pot_size * 0.5))
    );
    const fullPot = Math.max(
      legal.min_raise_to,
      Math.min(legal.max_raise_to, legal.current_bet + legal.pot_size)
    );

    const raiseLabel =
      this.raiseValue >= legal.max_raise_to
        ? t(L, "allInBtn", { amount: this.raiseValue })
        : t(L, "raiseToBtn", { amount: this.raiseValue });

    let dockTimerHtml = "";
    if (legal && state.turn_seconds_left !== null) {
      const secs = Math.max(0, state.turn_seconds_left);
      const pct = Math.min(100, Math.round((secs / 30) * 100));
      const tone = secs <= 5 ? " urgent" : secs <= 10 ? " warn" : "";
      dockTimerHtml = `
        <div class="dock-timer-wrap">
          <div class="dock-timer-bar"><div id="dock-timer-fill" class="seat-timer-fill${tone}" style="width:${pct}%"></div></div>
          <span id="dock-timer-text" class="dock-timer-text${tone}">⏱ ${secs}s</span>
        </div>
      `;
    }

    this.dockEl.innerHTML = `
      <div class="hand-status-box">
        <div class="hand-rank-label">${escapeHtml(handTitle)}</div>
        <div class="hand-sub-label">${escapeHtml(subText)}</div>
        ${dockTimerHtml}
      </div>
      <div class="controls-row">
        <button id="btn-fold" type="button" class="btn-act btn-fold" ${legal.can_fold ? "" : "disabled"}>${escapeHtml(t(L, "foldBtn"))}</button>
        ${
          legal.can_check
            ? `<button id="btn-check" type="button" class="btn-act btn-check">${escapeHtml(t(L, "checkBtn"))}</button>`
            : `<button id="btn-call" type="button" class="btn-act btn-check">${escapeHtml(t(L, "callBtn", { amount: legal.call_amount }))}</button>`
        }
        ${
          legal.can_raise
            ? `
          <div class="raise-box">
            <button id="q-min" type="button" class="btn-quick">${escapeHtml(t(L, "quickMin"))}</button>
            <button id="q-half" type="button" class="btn-quick">${escapeHtml(t(L, "quickHalfPot"))}</button>
            <button id="q-pot" type="button" class="btn-quick">${escapeHtml(t(L, "quickPot"))}</button>
            <button id="q-all" type="button" class="btn-quick">${escapeHtml(t(L, "quickAllIn"))}</button>
            <input id="raise-slider" class="raise-slider" type="range" min="${legal.min_raise_to}" max="${legal.max_raise_to}" step="5" value="${this.raiseValue}" />
            <input id="raise-num" class="raise-num" type="number" min="${legal.min_raise_to}" max="${legal.max_raise_to}" value="${this.raiseValue}" />
            <button id="btn-raise" type="button" class="btn-act btn-raise">${escapeHtml(raiseLabel)}</button>
          </div>
        `
            : ""
        }
      </div>
    `;

    this.dockEl.querySelector("#btn-fold")?.addEventListener("click", () => {
      this.sound.play("fold");
      this.handlers.onAction("fold");
    });
    this.dockEl.querySelector("#btn-check")?.addEventListener("click", () => {
      this.sound.play("check");
      this.handlers.onAction("check");
    });
    this.dockEl.querySelector("#btn-call")?.addEventListener("click", () => {
      this.sound.play("chip");
      this.handlers.onAction("call");
    });

    if (legal.can_raise) {
      const slider = this.dockEl.querySelector("#raise-slider") as HTMLInputElement;
      const num = this.dockEl.querySelector("#raise-num") as HTMLInputElement;
      const raiseBtn = this.dockEl.querySelector("#btn-raise") as HTMLButtonElement;

      const setAmt = (val: number): void => {
        const clamped = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, Math.round(val)));
        this.raiseValue = clamped;
        slider.value = String(clamped);
        num.value = String(clamped);
        raiseBtn.textContent =
          clamped >= legal.max_raise_to
            ? t(L, "allInBtn", { amount: clamped })
            : t(L, "raiseToBtn", { amount: clamped });
      };

      slider.addEventListener("input", () => setAmt(Number(slider.value)));
      num.addEventListener("input", () => setAmt(Number(num.value)));

      this.dockEl.querySelector("#q-min")?.addEventListener("click", () => setAmt(legal.min_raise_to));
      this.dockEl.querySelector("#q-half")?.addEventListener("click", () => setAmt(halfPot));
      this.dockEl.querySelector("#q-pot")?.addEventListener("click", () => setAmt(fullPot));
      this.dockEl.querySelector("#q-all")?.addEventListener("click", () => setAmt(legal.max_raise_to));

      raiseBtn.addEventListener("click", () => {
        this.sound.play("chip");
        if (this.raiseValue >= legal.max_raise_to) {
          this.handlers.onAction("all_in");
        } else {
          this.handlers.onAction("raise", this.raiseValue);
        }
      });
    }
  }

  private renderFeed(): void {
    const L = this.language;
    if (this.activeTab === "log") {
      const logs = this.latestState?.action_log ?? [];
      this.feedEl.innerHTML = logs
        .map((line) => `<div class="chat-item system">${escapeHtml(line)}</div>`)
        .join("");
      this.feedEl.scrollTop = this.feedEl.scrollHeight;
      return;
    }

    const items = this.latestChat;
    const shouldScroll = items.length !== this.lastChatCount;
    this.lastChatCount = items.length;

    this.feedEl.innerHTML = items
      .map((msg) => {
        if (msg.kind === "system") {
          return `<div class="chat-item system">${escapeHtml(msg.text)}</div>`;
        }
        const badge = msg.is_bot
          ? `<span class="bot-badge">${escapeHtml(
              !this.latestOffline || this.coopAiActive ? t(L, "botTag") : t(L, "botTagOffline")
            )}</span>`
          : "";
        return `
          <div class="chat-item">
            ${renderAvatarHtml(msg.sender, msg.avatar)}
            <div class="chat-body">
              <div class="chat-sender">${escapeHtml(msg.sender)} ${badge}</div>
              <div class="chat-text">${escapeHtml(msg.text)}</div>
            </div>
          </div>
        `;
      })
      .join("");

    if (shouldScroll) {
      this.feedEl.scrollTop = this.feedEl.scrollHeight;
    }
  }
}
