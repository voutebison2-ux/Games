import { soundEngine } from "./audio";
import { COOP } from "./coop";
import { t, translateColor, translatePhase } from "./i18n";
import type {
  ActionType,
  ActiveColor,
  BotSettings,
  ChatMessage,
  CoopLobbyInfo,
  CoopLobbyResponse,
  CoopTheme,
  Difficulty,
  HealthResponse,
  Language,
  SeatView,
  TableState,
  UnoCardView,
  UnoPlayerStats,
} from "./types";

export interface UIHandlers {
  onAction: (
    action: ActionType,
    opts?: { cardId?: string; chosenColor?: ActiveColor; targetId?: string }
  ) => void;
  onNextRound: () => void;
  onSendChat: (text: string) => void;
  onUpdateSettings: (patch: Partial<BotSettings>) => void;
  onLobbyRefresh: () => Promise<CoopLobbyResponse>;
  onLobbyCreate: (name: string) => Promise<CoopLobbyResponse>;
  onLobbyJoin: (lobbyId: string) => Promise<CoopLobbyResponse>;
  onLobbyRename: (lobbyId: string, name: string) => Promise<CoopLobbyResponse>;
  onLobbyLeave: (lobbyId: string) => Promise<CoopLobbyResponse>;
  onLeave: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cardGlyph(card: UnoCardView): string {
  if (card.value === "skip") return "⊘";
  if (card.value === "reverse") return "⇄";
  if (card.value === "draw2") return "+2";
  if (card.value === "wild") return "W";
  if (card.value === "wild4") return "+4";
  return card.value;
}

function renderUnoCardHtml(
  card: UnoCardView,
  opts: {
    large?: boolean;
    playable?: boolean;
    disabled?: boolean;
    hotkey?: number;
    hiddenInflight?: boolean;
    dealIdx?: number;
  } = {}
): string {
  const glyph = cardGlyph(card);
  const colorCls = card.color;
  const sizeCls = opts.large ? " lg" : "";
  const playCls = opts.playable ? " playable" : opts.disabled ? " unplayable" : "";
  const hiddenCls = opts.hiddenInflight ? " card-hidden-inflight" : "";
  const dealCls = opts.dealIdx !== undefined ? " card-deal-in" : "";
  const dealStyle = opts.dealIdx !== undefined ? ` style="--deal-idx:${opts.dealIdx}"` : "";
  const wildCenter =
    card.color === "wild"
      ? `<div class="uno-wild-oval">${card.value === "wild4" ? '<span class="wild4-text">+4</span>' : ""}</div>`
      : `<div class="uno-card-oval"><span class="uno-center-glyph">${escapeHtml(glyph)}</span></div>`;
  const cornerLabel = card.value === "wild" ? "★" : glyph;
  const hotkeyBadge =
    opts.hotkey !== undefined && opts.hotkey >= 1 && opts.hotkey <= 9
      ? `<span class="uno-hotkey">${opts.hotkey}</span>`
      : "";

  return `
    <button
      type="button"
      class="uno-card ${colorCls}${sizeCls}${playCls}${hiddenCls}${dealCls}"
      data-card-id="${escapeHtml(card.id)}"
      data-card-color="${escapeHtml(card.color)}"
      data-card-value="${escapeHtml(card.value)}"
      ${dealStyle}
      ${opts.disabled ? "disabled" : ""}
    >
      ${hotkeyBadge}
      <span class="uno-corner tl">${escapeHtml(cornerLabel)}</span>
      ${wildCenter}
      <span class="uno-corner br">${escapeHtml(cornerLabel)}</span>
    </button>
  `;
}

interface LayoutRects {
  drawPile: DOMRect | null;
  discardSlot: DOMRect | null;
  handRow: DOMRect | null;
  tableCenter: DOMRect | null;
  seats: Map<string, DOMRect>;
  handCards: Map<string, DOMRect>;
}

function renderAvatarHtml(name: string, avatar: string): string {
  const trimmed = avatar.trim();
  if (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return `<div class="avatar-circle"><img src="${escapeHtml(trimmed)}" alt="" /></div>`;
  }
  const bg = trimmed.startsWith("#") ? trimmed : "#3b82f6";
  const initial = escapeHtml((name.trim()[0] ?? "P").toUpperCase());
  return `<div class="avatar-circle" style="background:${escapeHtml(bg)}">${initial}</div>`;
}

export class UnoUI {
  private readonly root: HTMLElement;
  private readonly handlers: UIHandlers;
  private readonly sound = soundEngine;

  private lang: Language = "en";
  private activeTab: "chat" | "log" = "chat";
  private settingsOpen = false;
  private lobbiesOpen = false;
  private pendingWildCardId: string | null = null;
  private playerName = "Player";
  private activeLobby = "COOP-MAIN";
  private lastRoundKey = "";
  private lastTurnSeq = -1;
  private lastPhase = "";
  private lastChatCount = 0;

  private stats: UnoPlayerStats = {
    rounds_played: 0,
    rounds_won: 0,
    best_score: 0,
    total_score: 0,
    uno_calls: 0,
  };
  private statsTampered = false;
  private lobbiesList: CoopLobbyInfo[] = [];

  private tableArenaEl!: HTMLElement;
  private dockEl!: HTMLElement;
  private feedEl!: HTMLElement;
  private typingBarEl!: HTMLElement;
  private llmPillEl!: HTMLElement;
  private roundMetaEl!: HTMLElement;
  private playerPillEl!: HTMLElement;
  private lobbyPillEl!: HTMLElement;
  private settingsPopoverEl!: HTMLElement;
  private lobbyPopoverEl!: HTMLElement;
  private lanBannerEl!: HTMLElement;
  private soundBtnEl!: HTMLButtonElement;
  private tabChatBtnEl!: HTMLButtonElement;
  private tabLogBtnEl!: HTMLButtonElement;
  private chatInputEl!: HTMLInputElement;
  private chatSendBtnEl!: HTMLButtonElement;
  private fxLayerEl!: HTMLElement;

  private flyingDiscardCardId: string | null = null;
  private prevTopDiscard: UnoCardView | null = null;
  private flyingHandCardIds = new Set<string>();
  private dealingHandRoundKey = "";

  private latestState: TableState | null = null;
  private latestChat: ChatMessage[] = [];
  private latestViewerId = "human_local";
  private latestHealth: HealthResponse | null = null;
  private latestOffline = true;
  private latestCoopAiStatus: "coop_ai" | "fallback" | null = null;
  private latestTypingBot: string | null = null;

  constructor(root: HTMLElement, handlers: UIHandlers) {
    this.root = root;
    this.handlers = handlers;
    this.mountShell();
    this.bindGlobalKeys();
  }

  private mountShell(): void {
    this.root.innerHTML = `
      <header class="topbar">
        <div class="brand-group">
          <span class="brand-title" id="brand-title">UNO ARENA</span>
          <span id="llm-pill" class="pill offline">
            <span class="pill-dot"></span>
            <span id="llm-pill-text">Connecting...</span>
          </span>
          <span id="round-meta" class="pill">Round #0 • Target 500 pts</span>
        </div>
        <div class="topbar-controls">
          <span id="player-pill" class="pill pill-accent" title="Locked CO-OP Profile">Player</span>
          <span id="lobby-pill" class="pill">COOP-MAIN</span>
          <button id="btn-lobbies" type="button" class="btn-top">Lobbies</button>
          <button id="btn-sound" type="button" class="btn-top">SFX: On</button>
          <button id="btn-settings" type="button" class="btn-top gold">Table & Bots</button>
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
            <div id="quick-chat-row" class="quick-chat-row"></div>
            <form id="chat-form" class="chat-input-row">
              <input id="chat-input" class="chat-input" type="text" maxlength="220" placeholder="Chat..." />
              <button id="btn-chat-send" type="submit" class="btn-top gold">Send</button>
            </form>
          </div>
        </aside>
      </main>

      <div id="settings-popover" class="settings-popover hidden">
        <div id="settings-title" class="popover-title">Table & 0.6B Bot Settings</div>
        <label class="setting-row">
          <span id="lbl-bots-enabled">Enable AI Bots</span>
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
        <div class="popover-divider"></div>
        <div id="stats-title" class="popover-subtitle">Encrypted CO-OP Stats</div>
        <div id="stats-grid" class="stats-grid"></div>
        <div id="stats-tamper-warn" class="tamper-warn hidden"></div>
        <div id="lan-banner" class="lan-banner"></div>
        <div class="popover-actions">
          <button id="btn-copy-lan" type="button" class="btn-top gold">Copy Invite</button>
          <button id="btn-close-settings" type="button" class="btn-top">Close</button>
        </div>
      </div>

      <div id="lobby-popover" class="lobby-popover hidden">
        <div class="popover-head">
          <span id="lobbies-title" class="popover-title">CO-OP Lobbies</span>
          <button id="btn-lobby-refresh" type="button" class="btn-top">Refresh</button>
        </div>
        <div id="lobby-notice" class="tamper-warn hidden"></div>
        <div id="lobby-list" class="lobby-list"></div>
        <form id="lobby-create-form" class="chat-input-row">
          <input id="lobby-create-input" class="lobby-input" type="text" maxlength="32" placeholder="New lobby name..." />
          <button id="btn-lobby-create" type="submit" class="btn-top gold">Create</button>
        </form>
        <form id="lobby-rename-form" class="chat-input-row">
          <input id="lobby-rename-input" class="lobby-input" type="text" maxlength="32" placeholder="Rename active lobby..." />
          <button id="btn-lobby-rename" type="submit" class="btn-top">Rename</button>
        </form>
        <div class="popover-actions">
          <button id="btn-lobby-leave" type="button" class="btn-top danger">Leave Lobby</button>
          <button id="btn-close-lobbies" type="button" class="btn-top">Close</button>
        </div>
      </div>

      <div id="fx-layer" class="fx-layer" aria-hidden="true"></div>
    `;

    this.tableArenaEl = this.root.querySelector("#table-arena") as HTMLElement;
    this.fxLayerEl = this.root.querySelector("#fx-layer") as HTMLElement;
    this.dockEl = this.root.querySelector("#action-dock") as HTMLElement;
    this.feedEl = this.root.querySelector("#chat-feed") as HTMLElement;
    this.typingBarEl = this.root.querySelector("#typing-bar") as HTMLElement;
    this.llmPillEl = this.root.querySelector("#llm-pill") as HTMLElement;
    this.roundMetaEl = this.root.querySelector("#round-meta") as HTMLElement;
    this.playerPillEl = this.root.querySelector("#player-pill") as HTMLElement;
    this.lobbyPillEl = this.root.querySelector("#lobby-pill") as HTMLElement;
    this.settingsPopoverEl = this.root.querySelector("#settings-popover") as HTMLElement;
    this.lobbyPopoverEl = this.root.querySelector("#lobby-popover") as HTMLElement;
    this.lanBannerEl = this.root.querySelector("#lan-banner") as HTMLElement;
    this.soundBtnEl = this.root.querySelector("#btn-sound") as HTMLButtonElement;
    this.tabChatBtnEl = this.root.querySelector("#tab-chat") as HTMLButtonElement;
    this.tabLogBtnEl = this.root.querySelector("#tab-log") as HTMLButtonElement;
    this.chatInputEl = this.root.querySelector("#chat-input") as HTMLInputElement;
    this.chatSendBtnEl = this.root.querySelector("#btn-chat-send") as HTMLButtonElement;

    this.soundBtnEl.addEventListener("click", () => {
      const next = !this.sound.isMuted();
      this.sound.setMuted(next);
      this.applyStaticTranslations();
    });

    (this.root.querySelector("#btn-settings") as HTMLButtonElement).addEventListener("click", () => {
      this.settingsOpen = !this.settingsOpen;
      if (this.settingsOpen) this.lobbiesOpen = false;
      this.settingsPopoverEl.classList.toggle("hidden", !this.settingsOpen);
      this.lobbyPopoverEl.classList.toggle("hidden", !this.lobbiesOpen);
    });

    (this.root.querySelector("#btn-close-settings") as HTMLButtonElement).addEventListener("click", () => {
      this.settingsOpen = false;
      this.settingsPopoverEl.classList.add("hidden");
    });

    (this.root.querySelector("#btn-lobbies") as HTMLButtonElement).addEventListener("click", () => {
      this.lobbiesOpen = !this.lobbiesOpen;
      if (this.lobbiesOpen) {
        this.settingsOpen = false;
        void this.refreshLobbies();
      }
      this.lobbyPopoverEl.classList.toggle("hidden", !this.lobbiesOpen);
      this.settingsPopoverEl.classList.toggle("hidden", !this.settingsOpen);
    });

    (this.root.querySelector("#btn-close-lobbies") as HTMLButtonElement).addEventListener("click", () => {
      this.lobbiesOpen = false;
      this.lobbyPopoverEl.classList.add("hidden");
    });

    (this.root.querySelector("#btn-lobby-refresh") as HTMLButtonElement).addEventListener("click", () => {
      void this.refreshLobbies();
    });

    (this.root.querySelector("#lobby-create-form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const input = this.root.querySelector("#lobby-create-input") as HTMLInputElement;
      const name = input.value.trim();
      if (!name) return;
      input.value = "";
      void this.handlers.onLobbyCreate(name).then(() => this.refreshLobbies());
    });

    (this.root.querySelector("#lobby-rename-form") as HTMLFormElement).addEventListener("submit", (e) => {
      e.preventDefault();
      const input = this.root.querySelector("#lobby-rename-input") as HTMLInputElement;
      const name = input.value.trim();
      if (!name) return;
      input.value = "";
      void this.handlers.onLobbyRename(this.activeLobby, name).then(() => this.refreshLobbies());
    });

    (this.root.querySelector("#btn-lobby-leave") as HTMLButtonElement).addEventListener("click", () => {
      void this.handlers.onLobbyLeave(this.activeLobby).then(() => this.refreshLobbies());
    });

    (this.root.querySelector("#btn-leave") as HTMLButtonElement).addEventListener("click", () => {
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

    (this.root.querySelector("#btn-copy-lan") as HTMLButtonElement).addEventListener("click", () => {
      const url = this.latestHealth?.lan_url
        ? `${this.latestHealth.lan_url}/?lobby=${encodeURIComponent(this.activeLobby)}`
        : window.location.href;
      void navigator.clipboard?.writeText(url);
      this.lanBannerEl.textContent = t(this.lang, "copiedPrefix", { url });
    });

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

    const chatForm = this.root.querySelector("#chat-form") as HTMLFormElement;
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = this.chatInputEl.value.trim();
      if (!text) return;
      this.chatInputEl.value = "";
      this.handlers.onSendChat(text);
    });

    this.applyStaticTranslations();
    this.renderStats();
  }

  private bindGlobalKeys(): void {
    window.addEventListener("keydown", (e) => {
      // Never intercept Escape or Tab (CO-OP reserved keys)
      if (e.key === "Escape" || e.key === "Tab") return;

      const activeTag = document.activeElement?.tagName ?? "";
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
        return;
      }

      const state = this.latestState;
      const legal = state?.legal_actions;
      if (!state || !legal) return;

      const key = e.key.toLowerCase();
      if (key === "d" && legal.can_draw) {
        e.preventDefault();
        this.sound.play("draw");
        this.handlers.onAction("draw");
      } else if (key === "p" && legal.can_pass) {
        e.preventDefault();
        this.handlers.onAction("pass");
      } else if (key === "u" && legal.can_call_uno) {
        e.preventDefault();
        this.sound.play("uno");
        this.handlers.onAction("call_uno");
      } else if (key === "c" && legal.catchable_player_ids.length > 0) {
        e.preventDefault();
        this.sound.play("catch");
        this.handlers.onAction("catch_uno", { targetId: legal.catchable_player_ids[0] });
      } else if (key >= "1" && key <= "9") {
        const idx = Number(key) - 1;
        const me = state.seats.find((s) => s.player_id === this.latestViewerId);
        if (!me) return;
        const playableCards = me.hand.filter((c) => legal.playable_card_ids.includes(c.id));
        const chosen = playableCards[idx];
        if (!chosen) return;
        e.preventDefault();
        this.triggerCardPlay(chosen);
      }
    });
  }

  private triggerCardPlay(card: UnoCardView): void {
    if (card.color === "wild") {
      this.pendingWildCardId = card.id;
      if (this.latestState) {
        this.renderDock(this.latestState, this.latestViewerId);
      }
      return;
    }
    this.pendingWildCardId = null;
    if (card.value === "skip" || card.value === "reverse" || card.value === "draw2") {
      this.sound.play("action");
    } else {
      this.sound.play("card");
    }
    this.handlers.onAction("play", { cardId: card.id });
  }

  applyTheme(theme: CoopTheme): void {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--coop-bg", theme.bg);
    rootStyle.setProperty("--coop-surface", theme.surface);
    rootStyle.setProperty("--coop-card", theme.card);
    rootStyle.setProperty("--coop-border", theme.border);
    rootStyle.setProperty("--coop-text", theme.text);
    rootStyle.setProperty("--coop-muted", theme.muted);
    rootStyle.setProperty("--coop-accent", theme.accent);
    document.documentElement.dataset.theme = theme.mode;
  }

  setLanguage(lang: Language): void {
    this.lang = lang;
    this.applyStaticTranslations();
    this.updateHealth(this.latestHealth, this.latestOffline);
    this.renderStats();
    this.renderLobbies();
    if (this.latestState) {
      this.render(this.latestState, this.latestChat, this.latestViewerId, this.latestTypingBot);
    }
  }

  setPlayerName(name: string): void {
    this.playerName = name;
    this.playerPillEl.textContent = name;
  }

  setLobbyName(lobbyId: string): void {
    this.activeLobby = lobbyId;
    this.lobbyPillEl.textContent = lobbyId;
  }

  setCoopAiStatus(status: "coop_ai" | "fallback"): void {
    this.latestCoopAiStatus = status;
    this.updateHealth(this.latestHealth, this.latestOffline);
  }

  setStats(stats: UnoPlayerStats, tampered: boolean): void {
    this.stats = stats;
    this.statsTampered = tampered;
    this.renderStats();
  }

  setTypingBot(botName: string | null): void {
    this.latestTypingBot = botName;
    this.typingBarEl.textContent = botName ? t(this.lang, "typingBot", { name: botName }) : "";
  }

  private applyStaticTranslations(): void {
    const setText = (sel: string, val: string): void => {
      const el = this.root.querySelector(sel);
      if (el) el.textContent = val;
    };
    setText("#brand-title", t(this.lang, "title"));
    setText("#btn-lobbies", t(this.lang, "lobbiesBtn"));
    setText("#btn-settings", t(this.lang, "settingsBtn"));
    setText("#btn-leave", t(this.lang, "leaveBtn"));
    this.soundBtnEl.textContent = this.sound.isMuted()
      ? t(this.lang, "sfxOff")
      : t(this.lang, "sfxOn");
    this.tabChatBtnEl.textContent = t(this.lang, "tabChat");
    this.tabLogBtnEl.textContent = t(this.lang, "tabLog");
    this.chatInputEl.placeholder = t(this.lang, "chatPlaceholder");
    this.chatSendBtnEl.textContent = t(this.lang, "sendBtn");

    setText("#settings-title", t(this.lang, "settingsTitle"));
    setText("#lbl-bots-enabled", t(this.lang, "enableBots"));
    setText("#lbl-bot-count", t(this.lang, "botCount"));
    setText("#lbl-bot-diff", t(this.lang, "botDifficulty"));
    const diffSelect = this.root.querySelector("#set-bot-diff") as HTMLSelectElement | null;
    if (diffSelect && diffSelect.options.length === 3) {
      diffSelect.options[0]!.textContent = t(this.lang, "diffEasy");
      diffSelect.options[1]!.textContent = t(this.lang, "diffMedium");
      diffSelect.options[2]!.textContent = t(this.lang, "diffHard");
    }
    setText("#stats-title", t(this.lang, "statsTitle"));
    setText("#btn-copy-lan", t(this.lang, "copyLanBtn"));
    setText("#btn-close-settings", t(this.lang, "closeBtn"));

    setText("#lobbies-title", t(this.lang, "lobbiesTitle"));
    setText("#btn-lobby-refresh", t(this.lang, "refreshBtn"));
    setText("#btn-lobby-create", t(this.lang, "createLobbyBtn"));
    setText("#btn-lobby-rename", t(this.lang, "renameBtn"));
    setText("#btn-lobby-leave", t(this.lang, "leaveLobbyBtn"));
    setText("#btn-close-lobbies", t(this.lang, "closeBtn"));

    const createInp = this.root.querySelector("#lobby-create-input") as HTMLInputElement | null;
    if (createInp) createInp.placeholder = t(this.lang, "lobbyNamePlaceholder");
    const renameInp = this.root.querySelector("#lobby-rename-input") as HTMLInputElement | null;
    if (renameInp) renameInp.placeholder = t(this.lang, "renamePlaceholder");

    const quickRow = this.root.querySelector("#quick-chat-row");
    if (quickRow) {
      const quickItems: Array<{ label: string; msg: string }> = [
        { label: t(this.lang, "quickGgLabel"), msg: t(this.lang, "quickGgMsg") },
        { label: t(this.lang, "quickUnoLabel"), msg: t(this.lang, "quickUnoMsg") },
        { label: t(this.lang, "quickDraw4Label"), msg: t(this.lang, "quickDraw4Msg") },
        { label: t(this.lang, "quickBotsLabel"), msg: t(this.lang, "quickBotsMsg") },
      ];
      quickRow.innerHTML = quickItems
        .map(
          (item) =>
            `<button type="button" class="btn-quick quick-msg" data-msg="${escapeHtml(item.msg)}">${escapeHtml(item.label)}</button>`
        )
        .join("");
      quickRow.querySelectorAll(".quick-msg").forEach((btn) => {
        btn.addEventListener("click", () => {
          const msg = (btn as HTMLElement).dataset.msg ?? "";
          if (msg) this.handlers.onSendChat(msg);
        });
      });
    }
  }

  private renderStats(): void {
    const grid = this.root.querySelector("#stats-grid");
    const warn = this.root.querySelector("#stats-tamper-warn");
    if (grid) {
      grid.innerHTML = `
        <div class="stat-cell"><div class="stat-val">${this.stats.rounds_played}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsRounds"))}</div></div>
        <div class="stat-cell"><div class="stat-val">${this.stats.rounds_won}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsWins"))}</div></div>
        <div class="stat-cell"><div class="stat-val">${this.stats.best_score}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsBest"))}</div></div>
      `;
    }
    if (warn) {
      warn.textContent = this.statsTampered ? t(this.lang, "statsTampered") : "";
      warn.classList.toggle("hidden", !this.statsTampered);
    }
  }

  private async refreshLobbies(): Promise<void> {
    const res = await this.handlers.onLobbyRefresh();
    const noticeEl = this.root.querySelector("#lobby-notice");
    if (!COOP.isInIframe() || !res.ok) {
      if (noticeEl) {
        noticeEl.textContent = res.error || t(this.lang, "lobbyUnavailable");
        noticeEl.classList.remove("hidden");
      }
      this.lobbiesList = [];
    } else {
      noticeEl?.classList.add("hidden");
      this.lobbiesList = res.lobbies ?? [];
    }
    this.renderLobbies();
  }

  private renderLobbies(): void {
    const listEl = this.root.querySelector("#lobby-list");
    if (!listEl) return;
    if (this.lobbiesList.length === 0) {
      listEl.innerHTML = `<div class="lobby-sub">${escapeHtml(t(this.lang, "noLobbies"))}</div>`;
      return;
    }
    listEl.innerHTML = this.lobbiesList
      .map((lob) => {
        const isCurrent = lob.id === this.activeLobby || lob.name === this.activeLobby;
        return `
          <div class="lobby-row">
            <div class="lobby-meta">
              <span class="lobby-name">${escapeHtml(lob.name)}</span>
              <span class="lobby-sub">${escapeHtml(
                t(this.lang, "lobbyMembersCount", {
                  players: lob.players,
                  max: lob.max,
                  host: lob.host,
                })
              )}</span>
            </div>
            ${
              isCurrent
                ? `<span class="pill pill-accent">${escapeHtml(t(this.lang, "activeBadge"))}</span>`
                : `<button type="button" class="btn-top join-lobby-btn" data-lobby-id="${escapeHtml(lob.id)}">${escapeHtml(t(this.lang, "joinBtn"))}</button>`
            }
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll(".join-lobby-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = (btn as HTMLElement).dataset.lobbyId;
        if (lid) void this.handlers.onLobbyJoin(lid).then(() => this.refreshLobbies());
      });
    });
  }

  updateHealth(health: HealthResponse | null, offline: boolean): void {
    this.latestHealth = health;
    this.latestOffline = offline;

    const textEl = this.llmPillEl.querySelector("#llm-pill-text") as HTMLElement;
    this.llmPillEl.classList.remove("ready", "loading", "offline", "fallback");

    if (offline || !health) {
      if (this.latestCoopAiStatus === "coop_ai" || COOP.isInIframe()) {
        this.llmPillEl.classList.add("ready");
        textEl.textContent = t(this.lang, "llmCoopReady");
      } else {
        this.llmPillEl.classList.add("offline");
        textEl.textContent = t(this.lang, "llmOffline");
      }
      this.lanBannerEl.textContent = t(this.lang, "lanBannerCoop");
      return;
    }

    if (health.llm_status === "ready") {
      this.llmPillEl.classList.add("ready");
      const lat = health.llm_avg_latency_ms > 0 ? ` • ${health.llm_avg_latency_ms}ms` : "";
      textEl.textContent = `${t(this.lang, "llmReady")}${lat}`;
    } else if (health.llm_status === "loading" || health.llm_status === "downloading") {
      this.llmPillEl.classList.add("loading");
      textEl.textContent = t(this.lang, "llmLoading", { status: health.llm_status });
    } else {
      this.llmPillEl.classList.add("fallback");
      textEl.textContent = t(this.lang, "llmFallback");
    }

    this.lanBannerEl.textContent = t(this.lang, "lanBannerHost", {
      url: health.lan_url,
      lobby: encodeURIComponent(this.activeLobby),
    });
  }

  private syncSettingsControls(settings: BotSettings): void {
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
    const prevState = this.latestState;
    const preRects = this.captureLayoutRects();
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const roundKey = `${state.table_id}:${state.round_number}`;
    const isNewRound = roundKey !== this.lastRoundKey && state.round_number > 0;
    if (isNewRound) {
      this.lastRoundKey = roundKey;
      this.pendingWildCardId = null;
      this.flyingDiscardCardId = null;
      this.prevTopDiscard = null;
      this.flyingHandCardIds.clear();
      if (!reduceMotion && prevState) {
        this.dealingHandRoundKey = roundKey;
      }
      this.sound.play("card");
    } else if (state.phase !== this.lastPhase && state.phase === "round_over") {
      this.pendingWildCardId = null;
      this.sound.play("win");
    } else if (state.turn_seq !== this.lastTurnSeq && state.phase === "playing") {
      this.pendingWildCardId = null;
    }

    if (
      !reduceMotion &&
      !isNewRound &&
      prevState &&
      prevState.table_id === state.table_id &&
      prevState.round_number === state.round_number
    ) {
      if (state.top_discard && prevState.top_discard?.id !== state.top_discard.id) {
        this.prevTopDiscard = prevState.top_discard;
        this.flyingDiscardCardId = state.top_discard.id;
      }
      const prevViewer = prevState.seats.find((s) => s.player_id === viewerId);
      const nextViewer = state.seats.find((s) => s.player_id === viewerId);
      if (prevViewer && nextViewer && nextViewer.card_count > prevViewer.card_count) {
        const prevIds = new Set(prevViewer.hand.map((c) => c.id));
        const added = nextViewer.hand.filter((c) => !prevIds.has(c.id)).slice(0, 4);
        for (const c of added) {
          this.flyingHandCardIds.add(c.id);
        }
      }
    }

    this.lastPhase = state.phase;
    this.lastTurnSeq = state.turn_seq;
    this.latestState = state;
    this.latestChat = chat;
    this.latestViewerId = viewerId;
    this.latestTypingBot = typingBot;

    this.roundMetaEl.textContent = t(this.lang, "roundMeta", {
      round: state.round_number,
      target: state.target_score,
    });

    if (state.settings) {
      this.syncSettingsControls(state.settings);
    }
    this.setTypingBot(typingBot);

    this.renderTable(state, viewerId);
    this.renderDock(state, viewerId);
    this.dealingHandRoundKey = "";
    this.renderFeed();

    if (!reduceMotion && prevState && prevState.table_id === state.table_id) {
      this.runTransitionAnimations(prevState, state, viewerId, preRects, isNewRound);
    } else {
      this.flyingDiscardCardId = null;
      this.prevTopDiscard = null;
      this.flyingHandCardIds.clear();
    }
  }

  private renderTable(state: TableState, viewerId: string): void {
    const legal = state.legal_actions;
    const catchableSet = new Set(legal?.catchable_player_ids ?? []);

    const viewerSeat = state.seats.find((s) => s.player_id === viewerId);
    const baseSeatIdx = viewerSeat ? viewerSeat.seat_index : 0;

    // Position opponent seats radially around top & sides (pos-1..pos-7)
    const opponents = state.seats.filter((s) => s.player_id !== viewerId);
    const oppPositions = this.computeOpponentPositions(opponents.length);

    const seatsHtml = opponents
      .sort(
        (a, b) =>
          ((a.seat_index - baseSeatIdx + state.max_seats) % state.max_seats) -
          ((b.seat_index - baseSeatIdx + state.max_seats) % state.max_seats)
      )
      .map((seat: SeatView, idx: number) => {
        const posClass = oppPositions[idx] ?? `pos-${(idx % 7) + 1}`;
        const classes = ["seat", posClass];
        if (seat.is_turn) classes.push("is-turn");
        if (state.phase === "round_over" && state.round_winner?.player_id === seat.player_id) {
          classes.push("is-winner");
        }

        const botBadge = seat.is_bot
          ? `<span class="bot-badge">${this.latestOffline ? t(this.lang, "botTagOffline") : t(this.lang, "botTag")}</span>`
          : "";

        const miniBacksCount = Math.min(5, seat.card_count);
        const miniBacks = Array.from({ length: miniBacksCount })
          .map(() => '<span class="mini-card-back"></span>')
          .join("");

        const cardLabel =
          seat.card_count === 1
            ? t(this.lang, "oneCardLeft")
            : t(this.lang, "cardsCount", { count: seat.card_count });

        let unoHtml = "";
        if (catchableSet.has(seat.player_id)) {
          unoHtml = `<button type="button" class="btn-catch" data-catch-id="${escapeHtml(seat.player_id)}">${escapeHtml(t(this.lang, "catchBtn"))}</button>`;
        } else if (seat.uno_called && seat.card_count === 1) {
          unoHtml = `<span class="uno-safe-badge">UNO!</span>`;
        }

        const statusBadge = seat.is_thinking
          ? `<span class="thinking-tag">${escapeHtml(t(this.lang, "thinkingBot"))}</span>`
          : seat.last_action
          ? `<span class="seat-action-pill">${escapeHtml(seat.last_action)}</span>`
          : "";

        return `
          <div class="${classes.join(" ")}" data-seat-id="${escapeHtml(seat.player_id)}">
            <div class="seat-head">
              ${renderAvatarHtml(seat.name, seat.avatar)}
              <div class="seat-meta">
                <div class="seat-name">${escapeHtml(seat.name)} ${botBadge}</div>
                <div class="seat-chips">${escapeHtml(t(this.lang, "scoreLabel", { score: seat.score }))}</div>
              </div>
            </div>
            <div class="seat-uno-row">
              <div class="mini-backs">${miniBacks}</div>
              <span class="seat-card-count">${escapeHtml(cardLabel)}</span>
            </div>
            <div class="seat-foot">
              ${unoHtml || "<span></span>"}
              ${statusBadge}
            </div>
          </div>
        `;
      })
      .join("");

    let topDiscardHtml = '<div class="card-slot-empty"></div>';
    if (state.top_discard) {
      if (
        this.flyingDiscardCardId === state.top_discard.id &&
        this.prevTopDiscard
      ) {
        topDiscardHtml = `
          <div class="discard-underlay">${renderUnoCardHtml(this.prevTopDiscard, { large: true })}</div>
          <div class="discard-top">${renderUnoCardHtml(state.top_discard, { large: true, hiddenInflight: true })}</div>
        `;
      } else {
        topDiscardHtml = `<div class="discard-top">${renderUnoCardHtml(state.top_discard, { large: true })}</div>`;
      }
    }

    const dirSymbol = state.direction === 1 ? "↻" : "↺";
    const dirLabel =
      state.direction === 1 ? t(this.lang, "dirClockwise") : t(this.lang, "dirCounter");
    const colorName = translateColor(this.lang, state.active_color);

    const canDraw = Boolean(legal?.can_draw);
    const drawPileHtml = `
      <button type="button" id="btn-draw-pile" class="draw-pile-btn ${canDraw ? "can-draw" : ""}" ${canDraw ? "" : "disabled"}>
        <div id="draw-pile-card" class="uno-card back lg">
          <div class="uno-back-oval">UNO</div>
        </div>
        <span class="draw-pile-count">${escapeHtml(t(this.lang, "cardsLeft", { count: state.draw_pile_count }))}</span>
      </button>
    `;

    let winnerToast = "";
    if (state.phase === "round_over" && state.round_winner) {
      const rw = state.round_winner;
      const msg = rw.match_won
        ? t(this.lang, "matchWinnerToast", {
            name: rw.name,
            target: state.target_score,
            total: rw.total_score,
          })
        : t(this.lang, "roundWinnerToast", {
            name: rw.name,
            points: rw.points_gained,
            total: rw.total_score,
          });
      winnerToast = `<div class="winner-toast">${escapeHtml(msg)}</div>`;
    }

    this.tableArenaEl.innerHTML = `
      <div class="felt-rail color-ring-${escapeHtml(state.active_color)}">
        <div class="felt-surface">
          <div class="phase-label">${escapeHtml(translatePhase(this.lang, state.phase))}</div>
          <div class="uno-center-piles">
            ${drawPileHtml}
            <div id="discard-pile-slot" class="discard-wrap">${topDiscardHtml}</div>
          </div>
          <div class="uno-status-pills">
            <span class="active-color-pill ${escapeHtml(state.active_color)}">
              <span class="color-dot ${escapeHtml(state.active_color)}"></span>
              ${escapeHtml(t(this.lang, "activeColorLabel", { color: colorName }))}
            </span>
            <span class="direction-pill">${dirSymbol} ${escapeHtml(dirLabel)}</span>
          </div>
          ${winnerToast}
        </div>
      </div>
      ${seatsHtml}
    `;

    this.tableArenaEl.querySelector("#btn-draw-pile")?.addEventListener("click", () => {
      if (!canDraw) return;
      this.sound.play("draw");
      this.handlers.onAction("draw");
    });

    this.tableArenaEl.querySelectorAll("[data-catch-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = (btn as HTMLElement).dataset.catchId;
        if (!targetId) return;
        this.sound.play("catch");
        this.handlers.onAction("catch_uno", { targetId });
      });
    });
  }

  private computeOpponentPositions(count: number): string[] {
    if (count <= 1) return ["pos-4"];
    if (count === 2) return ["pos-3", "pos-5"];
    if (count === 3) return ["pos-2", "pos-4", "pos-6"];
    if (count === 4) return ["pos-2", "pos-3", "pos-5", "pos-6"];
    if (count === 5) return ["pos-1", "pos-2", "pos-4", "pos-6", "pos-7"];
    if (count === 6) return ["pos-1", "pos-2", "pos-3", "pos-5", "pos-6", "pos-7"];
    return ["pos-1", "pos-2", "pos-3", "pos-4", "pos-5", "pos-6", "pos-7"];
  }

  private renderDock(state: TableState, viewerId: string): void {
    const me = state.seats.find((s) => s.player_id === viewerId);
    const legal = state.legal_actions;
    const isMyTurn = state.current_turn_player_id === viewerId;

    const scoreText = me ? t(this.lang, "scoreLabel", { score: me.score }) : "";
    const countText = me
      ? me.card_count === 1
        ? t(this.lang, "oneCardLeft")
        : t(this.lang, "cardsCount", { count: me.card_count })
      : "";
    const statusTitle = me ? `${this.playerName} • ${scoreText} • ${countText}` : this.playerName;

    let subText = t(this.lang, "waitingRound");
    if (state.phase === "playing") {
      if (isMyTurn) {
        const timer = state.turn_seconds_left !== null ? ` (${state.turn_seconds_left}s)` : "";
        subText = legal?.can_pass
          ? `${t(this.lang, "playOrPass")}${timer}`
          : `${t(this.lang, "yourTurn")}${timer} — ${t(this.lang, "shortcuts")}`;
      } else {
        const actor = state.seats.find((s) => s.player_id === state.current_turn_player_id);
        subText = actor
          ? t(this.lang, "waitingForActor", { name: actor.name })
          : t(this.lang, "waitingRound");
      }
    } else if (state.phase === "round_over" && state.round_winner) {
      subText = t(this.lang, "roundWinnerToast", {
        name: state.round_winner.name,
        points: state.round_winner.points_gained,
        total: state.round_winner.total_score,
      });
    }

    const roundKey = `${state.table_id}:${state.round_number}`;
    const isDealingHand = this.dealingHandRoundKey === roundKey;
    const playableSet = new Set(legal?.playable_card_ids ?? []);
    let hotkeyCounter = 0;
    const handHtml = me
      ? me.hand
          .map((card, idx) => {
            const canPlay = isMyTurn && playableSet.has(card.id);
            const hotkey = canPlay ? ++hotkeyCounter : undefined;
            return renderUnoCardHtml(card, {
              playable: canPlay,
              disabled: !canPlay,
              hotkey,
              hiddenInflight: this.flyingHandCardIds.has(card.id),
              dealIdx: isDealingHand ? Math.min(idx, 10) : undefined,
            });
          })
          .join("")
      : "";

    const wildPickerHtml =
      this.pendingWildCardId && isMyTurn
        ? `
          <div class="wild-picker-bar">
            <span class="wild-picker-title">${escapeHtml(t(this.lang, "pickColorTitle"))}</span>
            <button type="button" class="btn-color red" data-pick-color="red">${escapeHtml(t(this.lang, "colorRed"))}</button>
            <button type="button" class="btn-color yellow" data-pick-color="yellow">${escapeHtml(t(this.lang, "colorYellow"))}</button>
            <button type="button" class="btn-color green" data-pick-color="green">${escapeHtml(t(this.lang, "colorGreen"))}</button>
            <button type="button" class="btn-color blue" data-pick-color="blue">${escapeHtml(t(this.lang, "colorBlue"))}</button>
            <button type="button" id="btn-cancel-wild" class="btn-top">${escapeHtml(t(this.lang, "cancelBtn"))}</button>
          </div>
        `
        : "";

    const showNextRound = (state.phase === "waiting" || state.phase === "round_over") && state.can_start_round;

    this.dockEl.innerHTML = `
      <div class="dock-top-row">
        <div class="hand-status-box">
          <div class="hand-rank-label">${escapeHtml(statusTitle)}</div>
          <div class="hand-sub-label">${escapeHtml(subText)}</div>
        </div>
        <div class="controls-row">
          ${
            legal?.can_draw
              ? `<button id="btn-draw" type="button" class="btn-act btn-draw">${escapeHtml(t(this.lang, "drawBtn"))}</button>`
              : ""
          }
          ${
            legal?.can_pass
              ? `<button id="btn-pass" type="button" class="btn-act btn-pass">${escapeHtml(t(this.lang, "passBtn"))}</button>`
              : ""
          }
          ${
            legal?.can_call_uno
              ? `<button id="btn-uno" type="button" class="btn-act btn-uno">${escapeHtml(t(this.lang, "unoBtn"))}</button>`
              : ""
          }
          ${
            me?.uno_called && me.card_count <= 2
              ? `<span class="uno-safe-badge">UNO!</span>`
              : ""
          }
          ${
            showNextRound
              ? `<button id="btn-next-round" type="button" class="btn-act btn-deal">${escapeHtml(t(this.lang, "nextRoundBtn"))}</button>`
              : ""
          }
        </div>
      </div>
      ${wildPickerHtml}
      <div class="player-hand-row">${handHtml}</div>
    `;

    this.dockEl.querySelector("#btn-draw")?.addEventListener("click", () => {
      this.sound.play("draw");
      this.handlers.onAction("draw");
    });

    this.dockEl.querySelector("#btn-pass")?.addEventListener("click", () => {
      this.handlers.onAction("pass");
    });

    this.dockEl.querySelector("#btn-uno")?.addEventListener("click", () => {
      this.sound.play("uno");
      this.handlers.onAction("call_uno");
    });

    this.dockEl.querySelector("#btn-next-round")?.addEventListener("click", () => {
      this.handlers.onNextRound();
    });

    this.dockEl.querySelector("#btn-cancel-wild")?.addEventListener("click", () => {
      this.pendingWildCardId = null;
      this.renderDock(state, viewerId);
    });

    this.dockEl.querySelectorAll("[data-pick-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = (btn as HTMLElement).dataset.pickColor as ActiveColor | undefined;
        const cid = this.pendingWildCardId;
        if (!col || !cid) return;
        this.pendingWildCardId = null;
        this.sound.play("wild");
        this.handlers.onAction("play", { cardId: cid, chosenColor: col });
      });
    });

    this.dockEl.querySelectorAll(".player-hand-row .uno-card.playable").forEach((el) => {
      el.addEventListener("click", () => {
        const cid = (el as HTMLElement).dataset.cardId;
        const card = me?.hand.find((c) => c.id === cid);
        if (card) this.triggerCardPlay(card);
      });
    });
  }

  private captureLayoutRects(): LayoutRects {
    const seats = new Map<string, DOMRect>();
    this.tableArenaEl.querySelectorAll<HTMLElement>("[data-seat-id]").forEach((el) => {
      const id = el.dataset.seatId;
      if (id) seats.set(id, el.getBoundingClientRect());
    });

    const handCards = new Map<string, DOMRect>();
    this.dockEl.querySelectorAll<HTMLElement>(".player-hand-row [data-card-id]").forEach((el) => {
      const id = el.dataset.cardId;
      if (id) handCards.set(id, el.getBoundingClientRect());
    });

    const drawEl = this.tableArenaEl.querySelector<HTMLElement>("#draw-pile-card");
    const discardEl = this.tableArenaEl.querySelector<HTMLElement>("#discard-pile-slot");
    const handRowEl = this.dockEl.querySelector<HTMLElement>(".player-hand-row");
    const feltEl = this.tableArenaEl.querySelector<HTMLElement>(".felt-surface");

    return {
      drawPile: drawEl ? drawEl.getBoundingClientRect() : null,
      discardSlot: discardEl ? discardEl.getBoundingClientRect() : null,
      handRow: handRowEl ? handRowEl.getBoundingClientRect() : null,
      tableCenter: feltEl ? feltEl.getBoundingClientRect() : null,
      seats,
      handCards,
    };
  }

  private rectCenter(rect: DOMRect): { x: number; y: number } {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  private spawnCardFlight(opts: {
    card: UnoCardView | "back";
    from: DOMRect;
    to: DOMRect;
    duration?: number;
    delay?: number;
    startScale?: number;
    endScale?: number;
    startRotate?: number;
    endRotate?: number;
    large?: boolean;
    onArrive?: () => void;
  }): void {
    const wrap = document.createElement("div");
    wrap.className = "fx-card";
    if (opts.card === "back") {
      wrap.innerHTML = `<div class="uno-card back${opts.large ? " lg" : ""}"><div class="uno-back-oval">UNO</div></div>`;
    } else {
      wrap.innerHTML = renderUnoCardHtml(opts.card, { large: opts.large ?? true });
    }
    const cardEl = wrap.firstElementChild as HTMLElement | null;
    if (!cardEl) {
      opts.onArrive?.();
      return;
    }

    this.fxLayerEl.appendChild(wrap);
    const w = cardEl.offsetWidth || (opts.large ? 78 : 62);
    const h = cardEl.offsetHeight || (opts.large ? 114 : 92);

    const startCenter = this.rectCenter(opts.from);
    const endCenter = this.rectCenter(opts.to);
    const sx = startCenter.x - w / 2;
    const sy = startCenter.y - h / 2;
    const ex = endCenter.x - w / 2;
    const ey = endCenter.y - h / 2;
    const mx = (sx + ex) / 2;
    const my = Math.min(sy, ey) - 24;

    wrap.style.left = "0px";
    wrap.style.top = "0px";

    const sScale = opts.startScale ?? 0.85;
    const eScale = opts.endScale ?? 1;
    const sRot = opts.startRotate ?? -10;
    const eRot = opts.endRotate ?? 0;

    const anim = wrap.animate(
      [
        {
          transform: `translate3d(${sx}px, ${sy}px, 0) scale(${sScale}) rotate(${sRot}deg)`,
          opacity: 0.92,
        },
        {
          transform: `translate3d(${mx}px, ${my}px, 0) scale(${Math.max(sScale, eScale) * 1.07}) rotate(${sRot * 0.25}deg)`,
          opacity: 1,
          offset: 0.55,
        },
        {
          transform: `translate3d(${ex}px, ${ey}px, 0) scale(${eScale}) rotate(${eRot}deg)`,
          opacity: 1,
        },
      ],
      {
        duration: opts.duration ?? 360,
        delay: opts.delay ?? 0,
        easing: "cubic-bezier(0.2, 0.85, 0.25, 1)",
        fill: "both",
      }
    );

    const finish = (): void => {
      wrap.remove();
      opts.onArrive?.();
    };
    anim.onfinish = finish;
    anim.oncancel = finish;
  }

  private spawnBurst(
    text: string,
    anchor: DOMRect | null,
    variant: "gold" | "red" | "blue" | "green" | "yellow" | "neutral" = "gold",
    delay = 0
  ): void {
    if (!anchor) return;
    const c = this.rectCenter(anchor);
    const badge = document.createElement("div");
    badge.className = `fx-burst ${variant}`;
    badge.textContent = text;
    badge.style.left = `${c.x}px`;
    badge.style.top = `${c.y}px`;
    if (delay > 0) {
      badge.style.animationDelay = `${delay}ms`;
    }
    this.fxLayerEl.appendChild(badge);
    window.setTimeout(() => badge.remove(), 920 + delay);
  }

  private pulseElement(el: Element | null, cls: string, durationMs = 550): void {
    if (!el) return;
    el.classList.remove(cls);
    void (el as HTMLElement).offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), durationMs);
  }

  private runTransitionAnimations(
    prevState: TableState,
    state: TableState,
    viewerId: string,
    preRects: LayoutRects,
    isNewRound: boolean
  ): void {
    const postRects = this.captureLayoutRects();
    const drawRect = postRects.drawPile ?? preRects.drawPile;
    const discardRect = postRects.discardSlot ?? preRects.discardSlot;

    if (isNewRound) {
      if (drawRect) {
        this.pulseElement(this.tableArenaEl.querySelector("#draw-pile-card"), "pile-bump", 450);
        let idx = 0;
        for (const seat of state.seats) {
          if (seat.player_id === viewerId) continue;
          const seatRect = postRects.seats.get(seat.player_id);
          if (!seatRect) continue;
          for (let n = 0; n < 2; n += 1) {
            this.spawnCardFlight({
              card: "back",
              from: drawRect,
              to: seatRect,
              duration: 320,
              delay: idx * 55,
              startScale: 0.72,
              endScale: 0.45,
              startRotate: -6,
              endRotate: n === 0 ? -8 : 8,
            });
            idx += 1;
          }
        }
      }
      this.pulseElement(this.tableArenaEl.querySelector("#discard-pile-slot"), "discard-flip-in", 480);
      return;
    }

    if (prevState.round_number !== state.round_number) {
      return;
    }

    // 1. Card played onto discard pile
    const playedCard =
      state.top_discard && prevState.top_discard?.id !== state.top_discard.id
        ? state.top_discard
        : null;

    if (playedCard && discardRect) {
      let actorId = prevState.current_turn_player_id;
      if (!actorId) {
        const decreased = state.seats.find((s) => {
          const ps = prevState.seats.find((p) => p.player_id === s.player_id);
          return ps && s.card_count < ps.card_count;
        });
        actorId = decreased?.player_id ?? null;
      }

      const startRect =
        actorId === viewerId
          ? preRects.handCards.get(playedCard.id) ?? preRects.handRow ?? postRects.handRow
          : (actorId ? preRects.seats.get(actorId) ?? postRects.seats.get(actorId) : null) ??
            postRects.tableCenter;

      if (actorId && actorId !== viewerId) {
        if (playedCard.color === "wild") this.sound.play("wild");
        else if (playedCard.value === "skip" || playedCard.value === "reverse" || playedCard.value === "draw2") {
          this.sound.play("action");
        } else {
          this.sound.play("card");
        }
      }

      if (startRect) {
        const landedId = playedCard.id;
        this.spawnCardFlight({
          card: playedCard,
          from: startRect,
          to: discardRect,
          duration: 380,
          startScale: actorId === viewerId ? 0.84 : 0.62,
          endScale: 1,
          startRotate: actorId === viewerId ? -8 : -16,
          endRotate: ((state.turn_seq % 5) - 2) * 2.5,
          large: true,
          onArrive: () => {
            if (this.flyingDiscardCardId === landedId) {
              this.flyingDiscardCardId = null;
              this.prevTopDiscard = null;
            }
            const slot = this.tableArenaEl.querySelector("#discard-pile-slot");
            if (slot && slot.isConnected) {
              slot.querySelector(".discard-underlay")?.remove();
              const topWrap = slot.querySelector(".discard-top");
              const topCardEl = topWrap?.querySelector(".uno-card");
              topCardEl?.classList.remove("card-hidden-inflight");
              this.pulseElement(topWrap, "discard-land", 320);
            }
          },
        });
      } else {
        this.flyingDiscardCardId = null;
        this.prevTopDiscard = null;
      }

      // Action bursts for Skip / Reverse / Draw2 / Wild / Wild4
      if (playedCard.value === "skip") {
        const skipped = state.seats.find((s) => {
          const ps = prevState.seats.find((p) => p.player_id === s.player_id);
          return s.last_action === "Skipped" && ps?.last_action !== "Skipped";
        });
        const targetRect = skipped
          ? postRects.seats.get(skipped.player_id) ?? postRects.handRow
          : postRects.tableCenter;
        this.spawnBurst(`⊘ ${t(this.lang, "valSkip").toUpperCase()}`, targetRect, "gold", 160);
      } else if (playedCard.value === "reverse") {
        this.pulseElement(this.tableArenaEl.querySelector(".direction-pill"), "dir-spin", 520);
        this.spawnBurst(`⇄ ${t(this.lang, "valReverse").toUpperCase()}`, postRects.tableCenter, "blue", 140);
      } else if (playedCard.value === "draw2") {
        const victim = state.seats.find((s) => {
          const ps = prevState.seats.find((p) => p.player_id === s.player_id);
          return ps && s.card_count - ps.card_count >= 2;
        });
        const targetRect = victim
          ? postRects.seats.get(victim.player_id) ?? postRects.handRow
          : postRects.tableCenter;
        this.spawnBurst("+2", targetRect, "red", 180);
      } else if (playedCard.color === "wild") {
        this.pulseElement(this.tableArenaEl.querySelector(".felt-rail"), "color-burst", 650);
        const colorName = translateColor(this.lang, state.active_color).toUpperCase();
        this.spawnBurst(colorName, postRects.tableCenter, state.active_color, 180);
        if (playedCard.value === "wild4") {
          const victim = state.seats.find((s) => {
            const ps = prevState.seats.find((p) => p.player_id === s.player_id);
            return ps && s.card_count - ps.card_count >= 4;
          });
          const vRect = victim
            ? postRects.seats.get(victim.player_id) ?? postRects.handRow
            : postRects.tableCenter;
          this.spawnBurst("+4", vRect, "red", 240);
        }
      }
    }

    // 2. Cards drawn from draw pile (to viewer hand or opponent seats)
    if (drawRect) {
      let anyDrawn = false;
      for (const seat of state.seats) {
        const prevSeat = prevState.seats.find((p) => p.player_id === seat.player_id);
        if (!prevSeat || seat.card_count <= prevSeat.card_count) continue;
        anyDrawn = true;
        const delta = seat.card_count - prevSeat.card_count;

        if (seat.player_id === viewerId) {
          const handRow = this.dockEl.querySelector<HTMLElement>(".player-hand-row");
          if (handRow && handRow.scrollWidth > handRow.clientWidth) {
            handRow.scrollLeft = handRow.scrollWidth;
          }
          const refreshedPost = this.captureLayoutRects();
          const prevIds = new Set(prevSeat.hand.map((c) => c.id));
          const added = seat.hand.filter((c) => !prevIds.has(c.id)).slice(0, 4);

          added.forEach((card, i) => {
            const toRect = refreshedPost.handCards.get(card.id) ?? refreshedPost.handRow;
            if (!toRect) {
              this.flyingHandCardIds.delete(card.id);
              return;
            }
            this.spawnCardFlight({
              card: "back",
              from: drawRect,
              to: toRect,
              duration: 340,
              delay: i * 85,
              startScale: 0.9,
              endScale: 0.85,
              startRotate: -6,
              endRotate: 0,
              large: false,
              onArrive: () => {
                this.flyingHandCardIds.delete(card.id);
                const realEl = this.dockEl.querySelector<HTMLElement>(
                  `.player-hand-row [data-card-id="${card.id}"]`
                );
                if (realEl && realEl.isConnected) {
                  realEl.classList.remove("card-hidden-inflight");
                  this.pulseElement(realEl, "card-pop-in", 280);
                }
              },
            });
          });
        } else {
          const seatRect = postRects.seats.get(seat.player_id);
          if (!seatRect) continue;
          if (!playedCard) {
            this.sound.play("draw");
          }
          const count = Math.min(delta, 4);
          for (let i = 0; i < count; i += 1) {
            this.spawnCardFlight({
              card: "back",
              from: drawRect,
              to: seatRect,
              duration: 330,
              delay: i * 85,
              startScale: 0.82,
              endScale: 0.45,
              startRotate: -5,
              endRotate: (i - 1) * 7,
              large: false,
            });
          }
        }
      }
      if (anyDrawn) {
        this.pulseElement(this.tableArenaEl.querySelector("#draw-pile-card"), "pile-bump", 360);
      }
    }

    // 3. UNO! callouts & Catch +2 bursts
    for (const seat of state.seats) {
      const prevSeat = prevState.seats.find((p) => p.player_id === seat.player_id);
      if (!prevSeat) continue;
      if (seat.uno_called && !prevSeat.uno_called) {
        const targetRect =
          seat.player_id === viewerId
            ? postRects.handRow
            : postRects.seats.get(seat.player_id) ?? postRects.tableCenter;
        this.spawnBurst("UNO!", targetRect, "gold", 40);
      }
      if (seat.last_action === "Caught +2" && prevSeat.last_action !== "Caught +2") {
        const targetRect =
          seat.player_id === viewerId
            ? postRects.handRow
            : postRects.seats.get(seat.player_id) ?? postRects.tableCenter;
        this.spawnBurst(`${t(this.lang, "catchBtn")} +2`, targetRect, "red", 40);
      }
    }
  }

  private renderFeed(): void {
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
          ? `<span class="bot-badge">${this.latestOffline ? t(this.lang, "botTagOffline") : t(this.lang, "botTag")}</span>`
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
