import { coop } from "./coop";
import { t } from "./i18n";
import type { ArenaId, CoopChatMessage, CoopLobbyInfo, Lang, MatchMode, TankEntity, TankStats, ThemePalette } from "./types";
import type { TankMatchResult } from "./engine";

export class TankUI {
  private root: HTMLElement;
  public canvas: HTMLCanvasElement;
  private lang: Lang = "en";
  private selectedArena: ArenaId = "courtyard";
  private selectedMode: MatchMode = "elimination";
  private stats: TankStats = { wins: 0, matches: 0, bestScore: 0, kills: 0, ricochetKills: 0 };

  private menuModal: HTMLElement;
  private resultModal: HTMLElement;
  private lobbyModal: HTMLElement;
  private chatDrawer: HTMLElement;
  private chatMessagesEl: HTMLElement;
  private chatInputEl: HTMLInputElement;
  private lobbyInputEl: HTMLInputElement;
  private lobbyListEl: HTMLElement;

  private chatMessages: CoopChatMessage[] = [];
  private lastChatId = 0;
  private chatPollTimer: number | null = null;
  private muted = false;

  public onStartMatch: ((arena: ArenaId, mode: MatchMode) => void) | null = null;
  public onToggleMute: (() => boolean) | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <canvas id="game-canvas"></canvas>
      <div class="hud-layer">
        <div class="hud-top-left">
          <div class="hud-pill"><span class="hud-label" data-i18n="hpLabel">HP</span><span class="hud-val" id="hud-hp">3/3</span></div>
          <div class="hud-pill"><span class="hud-label" data-i18n="dashLabel">DASH</span><span class="hud-val" id="hud-dash">READY</span></div>
          <div class="hud-pill"><span class="hud-label" data-i18n="aliveLabel">ALIVE</span><span class="hud-val" id="hud-alive">6</span></div>
          <div class="hud-pill"><span class="hud-label" data-i18n="scoreLabel">SCORE</span><span class="hud-val" id="hud-score">0</span></div>
          <div class="hud-pill hidden" id="timer-pill"><span class="hud-label" data-i18n="timeLabel">TIME</span><span class="hud-val" id="hud-time">90</span></div>
        </div>
        <div class="hud-top-right">
          <span class="player-badge" id="player-badge">Commander</span>
          <button class="btn-chip" id="btn-ai-orders" data-i18n="aiCoachBtn">AI Orders</button>
          <button class="btn-chip" id="btn-lobby" data-i18n="lobbyBtn">Lobby</button>
          <button class="btn-chip" id="btn-chat" data-i18n="chatBtn">Chat & AI</button>
          <button class="btn-chip" id="btn-mute" data-i18n="muteBtn">Sound</button>
          <button class="btn-chip danger" id="btn-leave" data-i18n="leaveBtn">Leave</button>
        </div>
        <div class="hud-bottom-center" data-i18n="controlsHint"></div>
      </div>

      <div class="modal-backdrop" id="menu-modal">
        <div class="modal-card">
          <h1 class="title" data-i18n="gameTitle">TANK ARENA</h1>
          <p class="subtitle" data-i18n="subtitle"></p>
          <div class="section-label" data-i18n="arenaLabel">ARENA</div>
          <div class="arena-grid" id="arena-grid">
            <button class="arena-btn active" data-arena="courtyard" data-i18n="arenaCourtyard">Steel Courtyard</button>
            <button class="arena-btn" data-arena="labyrinth" data-i18n="arenaLabyrinth">Brick Labyrinth</button>
            <button class="arena-btn" data-arena="fortress" data-i18n="arenaFortress">Iron Fortress</button>
          </div>
          <div class="section-label" data-i18n="modeLabel">MODE</div>
          <div class="mode-grid" id="mode-grid">
            <button class="mode-btn active" data-mode="elimination" data-i18n="modeElimination">Last Tank Standing</button>
            <button class="mode-btn" data-mode="deathmatch" data-i18n="modeDeathmatch">90s Deathmatch</button>
          </div>
          <div class="stats-grid">
            <div class="stat-box"><span data-i18n="wins">WINS</span><strong id="st-wins">0</strong></div>
            <div class="stat-box"><span data-i18n="matches">MATCHES</span><strong id="st-matches">0</strong></div>
            <div class="stat-box"><span data-i18n="bestScore">BEST</span><strong id="st-best">0</strong></div>
            <div class="stat-box"><span data-i18n="ricochetKills">BANK KOs</span><strong id="st-bank">0</strong></div>
          </div>
          <button class="btn-primary" id="btn-start" data-i18n="startMatch">ROLL OUT</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="result-modal">
        <div class="modal-card">
          <h2 class="title" id="result-title">VICTORY!</h2>
          <p class="subtitle" id="result-winner"></p>
          <div class="stats-grid">
            <div class="stat-box"><span data-i18n="scoreLabel">SCORE</span><strong id="res-score">0</strong></div>
            <div class="stat-box"><span data-i18n="killsLabel">KILLS</span><strong id="res-kills">0</strong></div>
            <div class="stat-box"><span data-i18n="ricochetKills">BANK KOs</span><strong id="res-bank">0</strong></div>
            <div class="stat-box"><span data-i18n="bestScore">BEST</span><strong id="res-best">0</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" id="btn-again" data-i18n="playAgain">PLAY AGAIN</button>
            <button class="btn-secondary" id="btn-menu" data-i18n="backToMenu">MENU</button>
          </div>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="lobby-modal">
        <div class="modal-card">
          <div class="modal-header">
            <h2 data-i18n="lobbyTitle">CO-OP Lobbies</h2>
            <button class="btn-chip" id="btn-lobby-close" data-i18n="close">Close</button>
          </div>
          <div class="row-input">
            <input id="lobby-name-input" type="text" maxlength="32" />
            <button class="btn-chip primary" id="btn-lobby-create" data-i18n="lobbyCreate">Create</button>
            <button class="btn-chip" id="btn-lobby-refresh" data-i18n="lobbyRefresh">Refresh</button>
          </div>
          <div class="lobby-list" id="lobby-list"></div>
        </div>
      </div>

      <aside class="chat-drawer hidden" id="chat-drawer">
        <div class="chat-header">
          <strong data-i18n="chatTitle">Commander Chat & AI</strong>
          <div class="chat-header-btns">
            <button class="btn-chip" id="btn-chat-clear" data-i18n="chatClear">Clear</button>
            <button class="btn-chip" id="btn-chat-close" data-i18n="close">Close</button>
          </div>
        </div>
        <div class="chat-messages" id="chat-messages"></div>
        <div class="chat-input-bar">
          <input id="chat-input" type="text" maxlength="240" />
          <button class="btn-chip primary" id="btn-chat-send" data-i18n="chatSend">Send</button>
          <button class="btn-chip accent" id="btn-chat-ai" data-i18n="chatAskAi">Ask AI</button>
        </div>
      </aside>
    `;

    this.canvas = this.mustEl("#game-canvas") as HTMLCanvasElement;
    this.menuModal = this.mustEl("#menu-modal");
    this.resultModal = this.mustEl("#result-modal");
    this.lobbyModal = this.mustEl("#lobby-modal");
    this.chatDrawer = this.mustEl("#chat-drawer");
    this.chatMessagesEl = this.mustEl("#chat-messages");
    this.chatInputEl = this.mustEl("#chat-input") as HTMLInputElement;
    this.lobbyInputEl = this.mustEl("#lobby-name-input") as HTMLInputElement;
    this.lobbyListEl = this.mustEl("#lobby-list");

    this.bindEvents();
  }

  private mustEl(selector: string): HTMLElement {
    const el = this.root.querySelector(selector);
    if (!el) throw new Error(`Missing element ${selector}`);
    return el as HTMLElement;
  }

  private bindEvents(): void {
    this.mustEl("#arena-grid").addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest("[data-arena]") as HTMLElement | null;
      if (!btn) return;
      const arena = btn.dataset["arena"] as ArenaId | undefined;
      if (!arena) return;
      this.selectedArena = arena;
      this.root.querySelectorAll(".arena-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });

    this.mustEl("#mode-grid").addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest("[data-mode]") as HTMLElement | null;
      if (!btn) return;
      const mode = btn.dataset["mode"] as MatchMode | undefined;
      if (!mode) return;
      this.selectedMode = mode;
      this.root.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });

    this.mustEl("#btn-start").addEventListener("click", () => {
      this.menuModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.onStartMatch?.(this.selectedArena, this.selectedMode);
    });

    this.mustEl("#btn-again").addEventListener("click", () => {
      this.resultModal.classList.add("hidden");
      this.onStartMatch?.(this.selectedArena, this.selectedMode);
    });

    this.mustEl("#btn-menu").addEventListener("click", () => {
      this.resultModal.classList.add("hidden");
      this.menuModal.classList.remove("hidden");
    });

    this.mustEl("#btn-leave").addEventListener("click", () => coop.leave());
    this.mustEl("#btn-mute").addEventListener("click", () => {
      this.muted = this.onToggleMute ? this.onToggleMute() : !this.muted;
      this.mustEl("#btn-mute").classList.toggle("active", this.muted);
    });

    this.mustEl("#btn-lobby").addEventListener("click", () => {
      this.lobbyModal.classList.toggle("hidden");
      if (!this.lobbyModal.classList.contains("hidden")) void this.refreshLobbies();
    });
    this.mustEl("#btn-lobby-close").addEventListener("click", () => this.lobbyModal.classList.add("hidden"));
    this.mustEl("#btn-lobby-refresh").addEventListener("click", () => void this.refreshLobbies());
    this.mustEl("#btn-lobby-create").addEventListener("click", () => void this.createLobby());

    this.mustEl("#btn-chat").addEventListener("click", () => this.toggleChat());
    this.mustEl("#btn-chat-close").addEventListener("click", () => this.toggleChat(false));
    this.mustEl("#btn-chat-send").addEventListener("click", () => void this.sendChat(false));
    this.mustEl("#btn-chat-ai").addEventListener("click", () => void this.sendChat(true));
    this.mustEl("#btn-chat-clear").addEventListener("click", () => void this.clearChat());
    this.mustEl("#btn-ai-orders").addEventListener("click", () => void this.requestOrders());

    this.chatInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void this.sendChat(false);
      }
    });
  }

  public applyTheme(theme: ThemePalette): void {
    const s = document.documentElement.style;
    document.documentElement.dataset["theme"] = theme.mode;
    s.setProperty("--bg", theme.bg);
    s.setProperty("--surface", theme.surface);
    s.setProperty("--card", theme.card);
    s.setProperty("--border", theme.border);
    s.setProperty("--text", theme.text);
    s.setProperty("--muted", theme.muted);
    s.setProperty("--accent", theme.accent);
  }

  public applyLanguage(lang: Lang): void {
    this.lang = lang;
    this.root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
      const key = el.dataset["i18n"] as Parameters<typeof t>[1] | undefined;
      if (key) el.textContent = t(lang, key);
    });
    this.lobbyInputEl.placeholder = t(lang, "lobbyPlaceholder");
    this.chatInputEl.placeholder = t(lang, "chatPlaceholder");
    this.renderChatMessages();
  }

  public setPlayerName(name: string): void {
    this.mustEl("#player-badge").textContent = name;
  }

  public setStats(stats: TankStats): void {
    this.stats = stats;
    this.mustEl("#st-wins").textContent = String(stats.wins);
    this.mustEl("#st-matches").textContent = String(stats.matches);
    this.mustEl("#st-best").textContent = String(stats.bestScore);
    this.mustEl("#st-bank").textContent = String(stats.ricochetKills);
  }

  public updateHud(tanks: TankEntity[], mode: MatchMode, timeLeft: number): void {
    const human = tanks[0];
    this.mustEl("#hud-hp").textContent = human ? `${human.hp}/${human.maxHp}` : "0/3";
    this.mustEl("#hud-dash").textContent =
      human && human.dashCooldown > 0 ? `${human.dashCooldown.toFixed(1)}s` : t(this.lang, "dashReady");
    this.mustEl("#hud-alive").textContent = String(tanks.filter((tk) => tk.alive).length);
    this.mustEl("#hud-score").textContent = String(human?.score ?? 0);
    const timerPill = this.mustEl("#timer-pill");
    timerPill.classList.toggle("hidden", mode !== "deathmatch");
    this.mustEl("#hud-time").textContent = String(Math.ceil(timeLeft));
  }

  public showMatchResult(res: TankMatchResult, bestScore: number): void {
    this.mustEl("#result-title").textContent = res.won ? t(this.lang, "victoryTitle") : t(this.lang, "defeatTitle");
    this.mustEl("#result-winner").textContent = `${t(this.lang, "winnerLabel")}: ${res.winnerName}`;
    this.mustEl("#res-score").textContent = String(res.score);
    this.mustEl("#res-kills").textContent = String(res.kills);
    this.mustEl("#res-bank").textContent = String(res.ricochetKills);
    this.mustEl("#res-best").textContent = String(bestScore);
    this.resultModal.classList.remove("hidden");
  }

  private async refreshLobbies(): Promise<void> {
    const res = await coop.lobby.list();
    this.renderLobbies(res.lobbies ?? []);
  }

  private async createLobby(): Promise<void> {
    const name = this.lobbyInputEl.value.trim();
    const res = await coop.lobby.create(name || "Tank Room", 6);
    this.lobbyInputEl.value = "";
    this.renderLobbies(res.lobbies ?? []);
  }

  private renderLobbies(lobbies: CoopLobbyInfo[]): void {
    this.lobbyListEl.innerHTML = "";
    if (lobbies.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-note";
      empty.textContent = t(this.lang, "lobbyEmpty");
      this.lobbyListEl.appendChild(empty);
      return;
    }
    const activeId = coop.getLobby();
    for (const lb of lobbies) {
      const row = document.createElement("div");
      row.className = "lobby-row";
      const info = document.createElement("div");
      info.className = "lobby-info";
      info.innerHTML = `<strong>${this.escapeHtml(lb.name)}</strong><span>${lb.players ?? lb.members?.length ?? 1}/${lb.max ?? 6}</span>`;
      const actions = document.createElement("div");
      actions.className = "lobby-actions";
      if (lb.id === activeId) {
        const badge = document.createElement("span");
        badge.className = "badge-active";
        badge.textContent = t(this.lang, "lobbyActive");
        const leaveBtn = document.createElement("button");
        leaveBtn.className = "btn-chip";
        leaveBtn.textContent = t(this.lang, "lobbyLeave");
        leaveBtn.onclick = async () => {
          const r = await coop.lobby.leave(lb.id);
          this.renderLobbies(r.lobbies ?? []);
        };
        actions.append(badge, leaveBtn);
      } else {
        const joinBtn = document.createElement("button");
        joinBtn.className = "btn-chip primary";
        joinBtn.textContent = t(this.lang, "lobbyJoin");
        joinBtn.onclick = async () => {
          const r = await coop.lobby.join(lb.id);
          this.renderLobbies(r.lobbies ?? []);
        };
        actions.append(joinBtn);
      }
      row.append(info, actions);
      this.lobbyListEl.appendChild(row);
    }
  }

  private toggleChat(force?: boolean): void {
    const open = force !== undefined ? force : this.chatDrawer.classList.contains("hidden");
    this.chatDrawer.classList.toggle("hidden", !open);
    if (open) {
      void this.pollChat();
      if (this.chatPollTimer === null) {
        this.chatPollTimer = window.setInterval(() => void this.pollChat(), 2200);
      }
    } else if (this.chatPollTimer !== null) {
      window.clearInterval(this.chatPollTimer);
      this.chatPollTimer = null;
    }
  }

  private async pollChat(): Promise<void> {
    const res = await coop.chat.history(this.lastChatId, "default");
    if (res.ok && Array.isArray(res.messages) && res.messages.length > 0) {
      for (const m of res.messages) {
        if (!this.chatMessages.some((x) => x.id === m.id)) {
          this.chatMessages.push(m);
          this.lastChatId = Math.max(this.lastChatId, m.id);
        }
      }
      this.renderChatMessages();
    }
  }

  private async sendChat(askAi: boolean): Promise<void> {
    const text = this.chatInputEl.value.trim();
    if (!text) return;
    this.chatInputEl.value = "";
    if (askAi) {
      const res = await coop.chat.askAI({
        prompt: text,
        model: "0.6B",
        system_prompt: t(this.lang, "aiPromptSystem"),
        restrictions: { language: this.lang, max_tokens: 100, max_chars: 260 },
        channel: "default",
        record_user: true
      });
      await this.pollChat();
      if (res.ok && res.reply && this.chatMessages.length === 0) {
        this.chatMessages.push({ id: ++this.lastChatId, sender: t(this.lang, "aiSender"), is_ai: true, text: res.reply });
        this.renderChatMessages();
      }
    } else {
      const res = await coop.chat.send(text, "default");
      if (res.ok && res.message && !this.chatMessages.some((m) => m.id === res.message!.id)) {
        this.chatMessages.push(res.message);
        this.lastChatId = Math.max(this.lastChatId, res.message.id);
        this.renderChatMessages();
      } else {
        await this.pollChat();
      }
    }
  }

  private async requestOrders(): Promise<void> {
    this.toggleChat(true);
    const res = await coop.chat.askAI({
      prompt: `Arena=${this.selectedArena}, Mode=${this.selectedMode}, Wins=${this.stats.wins}, BankKOs=${this.stats.ricochetKills}. Give 1 Tank Arena tip.`,
      model: "0.6B",
      system_prompt: t(this.lang, "aiPromptSystem"),
      restrictions: { language: this.lang, max_tokens: 90, max_chars: 220 },
      channel: "default",
      record_user: false
    });
    await this.pollChat();
    if (res.ok && res.reply && !this.chatMessages.some((m) => m.text === res.reply)) {
      this.chatMessages.push({ id: ++this.lastChatId, sender: t(this.lang, "aiSender"), is_ai: true, text: res.reply });
      this.renderChatMessages();
    }
  }

  private async clearChat(): Promise<void> {
    await coop.chat.clear("default");
    this.chatMessages = [];
    this.lastChatId = 0;
    this.renderChatMessages();
  }

  private renderChatMessages(): void {
    this.chatMessagesEl.innerHTML = "";
    if (this.chatMessages.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-note";
      empty.textContent = t(this.lang, "chatEmpty");
      this.chatMessagesEl.appendChild(empty);
      return;
    }
    for (const msg of this.chatMessages) {
      const item = document.createElement("div");
      item.className = `chat-msg${msg.is_ai ? " ai" : ""}`;
      const sender = document.createElement("span");
      sender.className = "chat-sender";
      sender.textContent = msg.is_ai ? t(this.lang, "aiSender") : msg.sender;
      const body = document.createElement("span");
      body.className = "chat-body";
      body.textContent = msg.text;
      item.append(sender, body);
      this.chatMessagesEl.appendChild(item);
    }
    this.chatMessagesEl.scrollTop = this.chatMessagesEl.scrollHeight;
  }

  private escapeHtml(str: string): string {
    return str.replace(/[&<>"']/g, (ch) =>
      ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === '"' ? "&quot;" : "&#39;"
    );
  }
}
