import { soundEngine } from "./audio";
import type {
  ActionType,
  BotSettings,
  ChatMessage,
  Difficulty,
  HealthResponse,
  SeatView,
  TableState,
} from "./types";

export interface UIHandlers {
  onAction: (action: ActionType, amount?: number) => void;
  onDealNext: () => void;
  onRebuy: () => void;
  onSendChat: (text: string) => void;
  onSwitchRoom: (roomId: string) => void;
  onUpdateSettings: (patch: Partial<BotSettings>) => void;
  onReconnectHost: () => void;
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

function renderCardHtml(code: string, small = false, winning = false): string {
  const smCls = small ? " sm" : "";
  if (code === "??") {
    return `<div class="card back${smCls}" aria-label="Face down card"></div>`;
  }
  const rankRaw = code.slice(0, -1);
  const rank = rankRaw === "T" ? "10" : rankRaw;
  const suitChar = code.slice(-1);
  const suitSymbol = SUIT_SYMBOLS[suitChar] ?? suitChar;
  const colorCls = suitChar === "h" || suitChar === "d" ? "red" : "black";
  const winCls = winning ? " winning" : "";
  return `
    <div class="card ${colorCls}${smCls}${winCls}">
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

  private activeTab: "chat" | "log" = "chat";
  private settingsOpen = false;
  private raiseValue = 40;
  private lastHandKey = "";
  private lastPhase = "";
  private lastChatCount = 0;

  // Cached interactive elements preserved across state updates
  private tableArenaEl!: HTMLElement;
  private dockEl!: HTMLElement;
  private feedEl!: HTMLElement;
  private typingBarEl!: HTMLElement;
  private llmPillEl!: HTMLElement;
  private roomMetaEl!: HTMLElement;
  private roomInputEl!: HTMLInputElement;
  private settingsPopoverEl!: HTMLElement;
  private lanBannerEl!: HTMLElement;
  private soundBtnEl!: HTMLButtonElement;
  private tabChatBtnEl!: HTMLButtonElement;
  private tabLogBtnEl!: HTMLButtonElement;
  private chatInputEl!: HTMLInputElement;

  private latestState: TableState | null = null;
  private latestChat: ChatMessage[] = [];
  private latestHealth: HealthResponse | null = null;
  private latestOffline = true;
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
          <span class="brand-title">♠ POKER ARENA</span>
          <span id="llm-pill" class="pill offline">
            <span class="pill-dot"></span>
            <span id="llm-pill-text">Connecting...</span>
          </span>
          <span id="room-meta" class="pill">Hand #0 • $10/$20</span>
        </div>
        <div class="topbar-controls">
          <form id="room-form" class="room-form">
            <input id="room-input" class="input-sm" type="text" maxlength="28" value="COOP-MAIN" placeholder="Room ID" />
            <button type="submit" class="btn-top">Join Room</button>
          </form>
          <button id="btn-reconnect" type="button" class="btn-top">Sync Host</button>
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
            <div class="quick-chat-row">
              <button type="button" class="btn-quick quick-msg" data-msg="Good game!">GG</button>
              <button type="button" class="btn-quick quick-msg" data-msg="Nice hand!">Nice hand</button>
              <button type="button" class="btn-quick quick-msg" data-msg="Are you bluffing?">Bluff?</button>
              <button type="button" class="btn-quick quick-msg" data-msg="Watch out, bots!">Hey bots</button>
            </div>
            <form id="chat-form" class="chat-input-row">
              <input id="chat-input" class="chat-input" type="text" maxlength="220" placeholder="Chat with players & 0.6B bots..." />
              <button type="submit" class="btn-top gold">Send</button>
            </form>
          </div>
        </aside>
      </main>

      <div id="settings-popover" class="settings-popover hidden">
        <div style="font-weight:700;color:var(--gold-soft);font-size:13px;">Table & 0.6B Bot Settings</div>
        <label class="setting-row">
          <span>Enable AI Bots</span>
          <input id="set-bots-enabled" type="checkbox" checked />
        </label>
        <label class="setting-row">
          <span>Bot Count (0–7)</span>
          <input id="set-bot-count" type="number" min="0" max="7" value="3" />
        </label>
        <label class="setting-row">
          <span>Bot Difficulty</span>
          <select id="set-bot-diff">
            <option value="easy">Easy</option>
            <option value="medium" selected>Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <div id="lan-banner" class="lan-banner">LAN Invite: start host server via run.bat</div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button id="btn-copy-lan" type="button" class="btn-top gold">Copy LAN URL</button>
          <button id="btn-close-settings" type="button" class="btn-top">Close</button>
        </div>
      </div>
    `;

    this.tableArenaEl = this.root.querySelector("#table-arena") as HTMLElement;
    this.dockEl = this.root.querySelector("#action-dock") as HTMLElement;
    this.feedEl = this.root.querySelector("#chat-feed") as HTMLElement;
    this.typingBarEl = this.root.querySelector("#typing-bar") as HTMLElement;
    this.llmPillEl = this.root.querySelector("#llm-pill") as HTMLElement;
    this.roomMetaEl = this.root.querySelector("#room-meta") as HTMLElement;
    this.roomInputEl = this.root.querySelector("#room-input") as HTMLInputElement;
    this.settingsPopoverEl = this.root.querySelector("#settings-popover") as HTMLElement;
    this.lanBannerEl = this.root.querySelector("#lan-banner") as HTMLElement;
    this.soundBtnEl = this.root.querySelector("#btn-sound") as HTMLButtonElement;
    this.tabChatBtnEl = this.root.querySelector("#tab-chat") as HTMLButtonElement;
    this.tabLogBtnEl = this.root.querySelector("#tab-log") as HTMLButtonElement;
    this.chatInputEl = this.root.querySelector("#chat-input") as HTMLInputElement;

    const roomForm = this.root.querySelector("#room-form") as HTMLFormElement;
    roomForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const room = this.roomInputEl.value.trim();
      if (room) this.handlers.onSwitchRoom(room);
    });

    (this.root.querySelector("#btn-reconnect") as HTMLButtonElement).addEventListener("click", () => {
      this.handlers.onReconnectHost();
    });

    this.soundBtnEl.addEventListener("click", () => {
      const next = !this.sound.isMuted();
      this.sound.setMuted(next);
      this.soundBtnEl.textContent = next ? "SFX: Off" : "SFX: On";
    });

    (this.root.querySelector("#btn-settings") as HTMLButtonElement).addEventListener("click", () => {
      this.settingsOpen = !this.settingsOpen;
      this.settingsPopoverEl.classList.toggle("hidden", !this.settingsOpen);
    });

    (this.root.querySelector("#btn-close-settings") as HTMLButtonElement).addEventListener("click", () => {
      this.settingsOpen = false;
      this.settingsPopoverEl.classList.add("hidden");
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
        ? `${this.latestHealth.lan_url}/?lobby=${encodeURIComponent(this.roomInputEl.value.trim() || "COOP-MAIN")}`
        : window.location.href;
      void navigator.clipboard?.writeText(url);
      this.lanBannerEl.textContent = `Copied: ${url}`;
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

    this.root.querySelectorAll(".quick-msg").forEach((btn) => {
      btn.addEventListener("click", () => {
        const msg = (btn as HTMLElement).dataset.msg ?? "";
        if (msg) this.handlers.onSendChat(msg);
      });
    });
  }

  private bindGlobalKeys(): void {
    window.addEventListener("keydown", (e) => {
      // Never block Escape or Tab (CO-OP reserved keys)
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

  setRoomName(roomId: string): void {
    this.roomInputEl.value = roomId;
  }

  setTypingBot(botName: string | null): void {
    this.latestTypingBot = botName;
    this.typingBarEl.textContent = botName ? `${botName} (0.6B LLM) is typing...` : "";
  }

  updateHealth(health: HealthResponse | null, offline: boolean): void {
    this.latestHealth = health;
    this.latestOffline = offline;

    const textEl = this.llmPillEl.querySelector("#llm-pill-text") as HTMLElement;
    this.llmPillEl.classList.remove("ready", "loading", "offline", "fallback");

    if (offline || !health) {
      this.llmPillEl.classList.add("offline");
      textEl.textContent = "Offline Fallback Bots";
      this.lanBannerEl.textContent = "Host server not running. Launch run.bat for 0.6B LLM & LAN play.";
      return;
    }

    if (health.llm_status === "ready") {
      this.llmPillEl.classList.add("ready");
      const lat = health.llm_avg_latency_ms > 0 ? ` • ${health.llm_avg_latency_ms}ms` : "";
      textEl.textContent = `0.6B LLM Ready${lat}`;
    } else if (health.llm_status === "loading" || health.llm_status === "downloading") {
      this.llmPillEl.classList.add("loading");
      textEl.textContent = `0.6B LLM ${health.llm_status}...`;
    } else {
      this.llmPillEl.classList.add("fallback");
      textEl.textContent = "Heuristic Bots (LLM Fallback)";
    }

    this.lanBannerEl.textContent = `LAN Invite: ${health.lan_url}/?lobby=${encodeURIComponent(
      this.roomInputEl.value.trim() || "COOP-MAIN"
    )}`;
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
    // Sound cues on transitions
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
    this.latestTypingBot = typingBot;

    this.roomMetaEl.textContent = `Hand #${state.hand_number} • $${state.small_blind}/$${state.big_blind}`;
    if (state.settings) {
      this.syncSettingsControls(state.settings);
    }
    this.typingBarEl.textContent = typingBot ? `${typingBot} (0.6B LLM) is typing...` : "";

    this.renderTable(state, viewerId);
    this.renderDock(state, viewerId);
    this.renderFeed();
  }

  private renderTable(state: TableState, viewerId: string): void {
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
        communityHtml.push(renderCardHtml(card, false, winningCards.has(card)));
      } else {
        communityHtml.push('<div class="card-slot-empty"></div>');
      }
    }

    const sidePotPills =
      state.side_pots.length > 1
        ? state.side_pots
            .map(
              (p, idx) =>
                `<span class="sidepot-pill">${idx === 0 ? "Main" : `Side ${idx}`}: $${p.amount}</span>`
            )
            .join("")
        : "";

    const winnerToast =
      state.phase === "showdown" && state.winners.length > 0
        ? `<div class="winner-toast">${state.winners
            .map((w) => `${escapeHtml(w.name)} +$${w.amount} (${escapeHtml(w.hand_name)})`)
            .join(" • ")}</div>`
        : "";

    // Rotate seats so viewer appears at bottom-center (pos-0)
    const viewerSeat = state.seats.find((s) => s.player_id === viewerId);
    const baseSeatIdx = viewerSeat ? viewerSeat.seat_index : 0;

    const seatsHtml = state.seats
      .map((seat: SeatView) => {
        const relPos = (seat.seat_index - baseSeatIdx + state.max_seats) % state.max_seats;
        const classes = ["seat", `pos-${relPos}`];
        if (seat.folded) classes.push("folded");
        if (seat.is_turn) classes.push("is-turn");
        if (state.phase === "showdown" && winnerIds.has(seat.player_id)) classes.push("is-winner");

        const cardsHtml = seat.hole_cards
          .map((c) => renderCardHtml(c, true, state.phase === "showdown" && winningCards.has(c)))
          .join("");

        const pucks: string[] = [];
        if (seat.is_dealer) pucks.push('<span class="puck dealer">D</span>');
        if (seat.is_sb) pucks.push('<span class="puck sb">SB</span>');
        if (seat.is_bb) pucks.push('<span class="puck bb">BB</span>');

        const statusBadge = seat.is_thinking
          ? '<span class="thinking-tag">0.6B thinking...</span>'
          : seat.showdown_hand_name
          ? `<span class="seat-action-pill">${escapeHtml(seat.showdown_hand_name)}</span>`
          : seat.last_action
          ? `<span class="seat-action-pill">${escapeHtml(seat.last_action)}</span>`
          : "";

        const betChip = seat.street_bet > 0 ? `<span class="seat-bet-chip">$${seat.street_bet}</span>` : "";

        const botBadge = seat.is_bot
          ? `<span class="bot-badge">${this.latestOffline ? "BOT" : "0.6B"}</span>`
          : "";

        return `
          <div class="${classes.join(" ")}">
            <div class="seat-head">
              ${renderAvatarHtml(seat.name, seat.avatar)}
              <div class="seat-meta">
                <div class="seat-name">${escapeHtml(seat.name)} ${botBadge}</div>
                <div class="seat-chips">$${seat.chips}</div>
              </div>
            </div>
            <div class="seat-cards">${cardsHtml}</div>
            <div class="seat-foot">
              <div class="puck-row">${pucks.join("")}${betChip}</div>
              ${statusBadge}
            </div>
          </div>
        `;
      })
      .join("");

    this.tableArenaEl.innerHTML = `
      <div class="felt-rail">
        <div class="felt-surface">
          <div class="phase-label">${escapeHtml(state.phase)}</div>
          <div class="pot-banner">
            <span class="pot-chip-pill">Pot: $${state.pot}</span>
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
    const me = state.seats.find((s) => s.player_id === viewerId);
    const legal = state.legal_actions;

    const handTitle = state.viewer_hand_label || (me ? `Stack: $${me.chips}` : "Spectating");
    let subText = "Waiting for next hand";
    if (legal) {
      const timer = state.turn_seconds_left !== null ? ` (${state.turn_seconds_left}s)` : "";
      subText = `Your turn!${timer} Shortcuts: F / C / R / A`;
    } else if (state.current_turn_player_id) {
      const actor = state.seats.find((s) => s.player_id === state.current_turn_player_id);
      subText = actor ? `Waiting for ${actor.name}...` : "Hand in progress";
    }

    const canRebuy = Boolean(me && me.chips === 0 && (state.phase === "waiting" || state.phase === "showdown" || me.folded));
    const showDealBtn = (state.phase === "waiting" || state.phase === "showdown") && state.can_start_hand;

    if (!legal) {
      this.dockEl.innerHTML = `
        <div class="hand-status-box">
          <div class="hand-rank-label">${escapeHtml(handTitle)}</div>
          <div class="hand-sub-label">${escapeHtml(subText)}</div>
        </div>
        <div class="controls-row">
          ${canRebuy ? '<button id="btn-rebuy" type="button" class="btn-act btn-deal">Rebuy $1000</button>' : ""}
          ${showDealBtn ? '<button id="btn-deal" type="button" class="btn-act btn-deal">Deal Next Hand</button>' : ""}
        </div>
      `;
      this.dockEl.querySelector("#btn-rebuy")?.addEventListener("click", () => this.handlers.onRebuy());
      this.dockEl.querySelector("#btn-deal")?.addEventListener("click", () => this.handlers.onDealNext());
      return;
    }

    this.raiseValue = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, this.raiseValue || legal.min_raise_to));
    const halfPot = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, legal.current_bet + Math.floor(legal.pot_size * 0.5)));
    const fullPot = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, legal.current_bet + legal.pot_size));

    this.dockEl.innerHTML = `
      <div class="hand-status-box">
        <div class="hand-rank-label">${escapeHtml(handTitle)}</div>
        <div class="hand-sub-label">${escapeHtml(subText)}</div>
      </div>
      <div class="controls-row">
        <button id="btn-fold" type="button" class="btn-act btn-fold" ${legal.can_fold ? "" : "disabled"}>Fold</button>
        ${
          legal.can_check
            ? '<button id="btn-check" type="button" class="btn-act btn-check">Check</button>'
            : `<button id="btn-call" type="button" class="btn-act btn-check">Call $${legal.call_amount}</button>`
        }
        ${
          legal.can_raise
            ? `
          <div class="raise-box">
            <button id="q-min" type="button" class="btn-quick">Min</button>
            <button id="q-half" type="button" class="btn-quick">½ Pot</button>
            <button id="q-pot" type="button" class="btn-quick">Pot</button>
            <button id="q-all" type="button" class="btn-quick">All-In</button>
            <input id="raise-slider" class="raise-slider" type="range" min="${legal.min_raise_to}" max="${legal.max_raise_to}" step="5" value="${this.raiseValue}" />
            <input id="raise-num" class="raise-num" type="number" min="${legal.min_raise_to}" max="${legal.max_raise_to}" value="${this.raiseValue}" />
            <button id="btn-raise" type="button" class="btn-act btn-raise">Raise to $${this.raiseValue}</button>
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
        raiseBtn.textContent = clamped >= legal.max_raise_to ? `All-In $${clamped}` : `Raise to $${clamped}`;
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
        const badge = msg.is_bot ? `<span class="bot-badge">${this.latestOffline ? "BOT" : "0.6B"}</span>` : "";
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
