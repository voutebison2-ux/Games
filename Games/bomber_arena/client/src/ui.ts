import { coop } from "./coop";
import { t } from "./i18n";
import type { ArenaId, BomberPlayer, BomberStats, CoopChatMessage, CoopLobbyInfo, Lang, ThemePalette } from "./types";
import type { MatchResult } from "./engine";

export class BomberUI {
  private root: HTMLElement;
  public canvas: HTMLCanvasElement;
  private lang: Lang = "en";
  private selectedArena: ArenaId = "citadel";
  private stats: BomberStats = { wins: 0, matches: 0, bestScore: 0, eliminations: 0, cratesBroken: 0 };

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

  public onStartMatch: ((arena: ArenaId) => void) | null = null;
  public onToggleMute: (() => boolean) | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <canvas id="game-canvas"></canvas>
      <div class="hud-layer">
        <div class="hud-top-left">
          <div class="hud-pill"><span class="hud-label" data-i18n="roundTimer">TIME</span><span class="hud-val" id="hud-time">00:00</span></div>
          <div class="hud-pill"><span class="hud-label" data-i18n="survivors">ALIVE</span><span class="hud-val" id="hud-alive">4</span></div>
          <div class="hud-pill"><span class="hud-label" data-i18n="scoreLabel">SCORE</span><span class="hud-val" id="hud-score">0</span></div>
        </div>
        <div class="hud-top-center">
          <div class="sd-banner hidden" id="sd-banner" data-i18n="suddenDeath">SUDDEN DEATH!</div>
        </div>
        <div class="hud-top-right">
          <span class="player-badge" id="player-badge">Bomber</span>
          <button class="btn-chip" id="btn-ai-tip" data-i18n="aiCoachBtn">AI Tip</button>
          <button class="btn-chip" id="btn-lobby" data-i18n="lobbyBtn">Lobby</button>
          <button class="btn-chip" id="btn-chat" data-i18n="chatBtn">Chat & AI</button>
          <button class="btn-chip" id="btn-mute" data-i18n="muteBtn">Sound</button>
          <button class="btn-chip danger" id="btn-leave" data-i18n="leaveBtn">Leave</button>
        </div>
        <div class="hud-bottom-left" id="hud-stats-bar">
          <div class="stat-chip"><span data-i18n="bombsLabel">BOMBS</span> <strong id="hud-bombs">1</strong></div>
          <div class="stat-chip"><span data-i18n="flameLabel">FLAME</span> <strong id="hud-flame">2</strong></div>
          <div class="stat-chip"><span data-i18n="shieldLabel">SHIELD</span> <strong id="hud-shield">OFF</strong></div>
          <div class="stat-chip"><span data-i18n="kickLabel">KICK</span> <strong id="hud-kick">OFF</strong></div>
        </div>
        <div class="hud-bottom-center" data-i18n="controlsHint"></div>
      </div>

      <div class="modal-backdrop" id="menu-modal">
        <div class="modal-card">
          <h1 class="title" data-i18n="gameTitle">BOMBER ARENA</h1>
          <p class="subtitle" data-i18n="subtitle"></p>
          <div class="section-label" data-i18n="arenaLabel">ARENA</div>
          <div class="arena-grid" id="arena-grid">
            <button class="arena-btn active" data-arena="citadel" data-i18n="arenaCitadel">Iron Citadel</button>
            <button class="arena-btn" data-arena="crossfire" data-i18n="arenaCrossfire">Crossfire</button>
            <button class="arena-btn" data-arena="foundry" data-i18n="arenaFoundry">Neon Foundry</button>
          </div>
          <div class="stats-grid">
            <div class="stat-box"><span data-i18n="wins">WINS</span><strong id="st-wins">0</strong></div>
            <div class="stat-box"><span data-i18n="matches">MATCHES</span><strong id="st-matches">0</strong></div>
            <div class="stat-box"><span data-i18n="bestScore">BEST</span><strong id="st-best">0</strong></div>
            <div class="stat-box"><span data-i18n="eliminations">KOs</span><strong id="st-kos">0</strong></div>
          </div>
          <button class="btn-primary" id="btn-start" data-i18n="startMatch">DEPLOY TO ARENA</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="result-modal">
        <div class="modal-card">
          <h2 class="title" id="result-title">VICTORY!</h2>
          <p class="subtitle" id="result-winner"></p>
          <div class="stats-grid">
            <div class="stat-box"><span data-i18n="scoreLabel">SCORE</span><strong id="res-score">0</strong></div>
            <div class="stat-box"><span data-i18n="eliminations">KOs</span><strong id="res-kos">0</strong></div>
            <div class="stat-box"><span data-i18n="crates">CRATES</span><strong id="res-crates">0</strong></div>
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
          <strong data-i18n="chatTitle">Arena Chat & AI</strong>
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

    this.mustEl("#btn-start").addEventListener("click", () => {
      this.menuModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.onStartMatch?.(this.selectedArena);
    });

    this.mustEl("#btn-again").addEventListener("click", () => {
      this.resultModal.classList.add("hidden");
      this.onStartMatch?.(this.selectedArena);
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
    this.mustEl("#btn-ai-tip").addEventListener("click", () => void this.requestQuickTip());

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

  public setStats(stats: BomberStats): void {
    this.stats = stats;
    this.mustEl("#st-wins").textContent = String(stats.wins);
    this.mustEl("#st-matches").textContent = String(stats.matches);
    this.mustEl("#st-best").textContent = String(stats.bestScore);
    this.mustEl("#st-kos").textContent = String(stats.eliminations);
  }

  public updateHud(elapsed: number, players: BomberPlayer[], suddenDeathActive: boolean): void {
    const mins = Math.floor(elapsed / 60);
    const secs = Math.floor(elapsed % 60);
    this.mustEl("#hud-time").textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    this.mustEl("#hud-alive").textContent = String(players.filter((p) => p.alive).length);
    const human = players[0];
    this.mustEl("#hud-score").textContent = String(human?.score ?? 0);
    this.mustEl("#hud-bombs").textContent = String(human?.maxBombs ?? 1);
    this.mustEl("#hud-flame").textContent = String(human?.flameRange ?? 2);
    this.mustEl("#hud-shield").textContent = human?.hasShield ? t(this.lang, "yes") : t(this.lang, "no");
    this.mustEl("#hud-kick").textContent = human?.hasKick ? t(this.lang, "yes") : t(this.lang, "no");
    this.mustEl("#sd-banner").classList.toggle("hidden", !suddenDeathActive);
  }

  public showMatchResult(res: MatchResult, bestScore: number): void {
    const titleEl = this.mustEl("#result-title");
    titleEl.textContent = res.draw
      ? t(this.lang, "drawTitle")
      : res.won
        ? t(this.lang, "victoryTitle")
        : t(this.lang, "defeatTitle");
    this.mustEl("#result-winner").textContent = `${t(this.lang, "winnerLabel")}: ${res.winnerName}`;
    this.mustEl("#res-score").textContent = String(res.score);
    this.mustEl("#res-kos").textContent = String(res.kills);
    this.mustEl("#res-crates").textContent = String(res.cratesBroken);
    this.mustEl("#res-best").textContent = String(bestScore);
    this.resultModal.classList.remove("hidden");
  }

  private async refreshLobbies(): Promise<void> {
    const res = await coop.lobby.list();
    const list = res.lobbies ?? [];
    this.renderLobbies(list);
  }

  private async createLobby(): Promise<void> {
    const name = this.lobbyInputEl.value.trim();
    const res = await coop.lobby.create(name || "Bomber Room", 4);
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
      info.innerHTML = `<strong>${this.escapeHtml(lb.name)}</strong><span>${lb.players ?? lb.members?.length ?? 1}/${lb.max ?? 4}</span>`;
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

  private async requestQuickTip(): Promise<void> {
    this.toggleChat(true);
    const res = await coop.chat.askAI({
      prompt: `Arena=${this.selectedArena}, Wins=${this.stats.wins}, Best=${this.stats.bestScore}. Give 1 tactical Bomber Arena tip.`,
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
