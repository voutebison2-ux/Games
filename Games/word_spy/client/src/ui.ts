import { coop } from "./coop";
import { t } from "./i18n";
import type { WordSpyEngine, WordSpyMatchResult } from "./engine";
import type {
  CoopChatMessage,
  CoopLobbyInfo,
  Lang,
  PlayerRole,
  TeamColor,
  ThemePalette,
  WordSpyStats
} from "./types";

export class WordSpyUI {
  private root: HTMLElement;
  private lang: Lang = "en";
  private selectedTeam: TeamColor = "blue";
  private selectedRole: PlayerRole = "operative";
  private stats: WordSpyStats = { wins: 0, matches: 0, bestScore: 0, correctGuesses: 0, assassinHits: 0 };

  private boardGridEl: HTMLElement;
  private clueDisplayEl: HTMLElement;
  private spymasterBarEl: HTMLElement;
  private clueInputEl: HTMLInputElement;
  private clueCountEl: HTMLSelectElement;
  private clueErrorEl: HTMLElement;
  private endTurnBtn: HTMLButtonElement;
  private rosterEl: HTMLElement;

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

  public onStartMatch: ((team: TeamColor, role: PlayerRole) => void) | null = null;
  public onCardClick: ((index: number) => void) | null = null;
  public onGiveClue: ((word: string, count: number) => boolean) | null = null;
  public onEndTurn: (() => void) | null = null;
  public onToggleMute: (() => boolean) | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="shell">
        <header class="topbar">
          <div class="topbar-left">
            <div class="hud-pill blue"><span class="hud-label" data-i18n="blueLeft">BLUE LEFT</span><span class="hud-val" id="hud-blue">9</span></div>
            <div class="hud-pill red"><span class="hud-label" data-i18n="redLeft">RED LEFT</span><span class="hud-val" id="hud-red">8</span></div>
            <div class="hud-pill"><span class="hud-label" data-i18n="turnLabel">TURN</span><span class="hud-val" id="hud-turn">BLUE</span></div>
            <div class="hud-pill"><span class="hud-label" data-i18n="scoreLabel">SCORE</span><span class="hud-val" id="hud-score">0</span></div>
          </div>
          <div class="topbar-right">
            <span class="player-badge" id="player-badge">Agent</span>
            <button class="btn-chip" id="btn-ai-hint" data-i18n="aiAdvisorBtn">AI Hint</button>
            <button class="btn-chip" id="btn-lobby" data-i18n="lobbyBtn">Lobby</button>
            <button class="btn-chip" id="btn-chat" data-i18n="chatBtn">Chat & AI</button>
            <button class="btn-chip" id="btn-mute" data-i18n="muteBtn">Sound</button>
            <button class="btn-chip danger" id="btn-leave" data-i18n="leaveBtn">Leave</button>
          </div>
        </header>

        <main class="arena-main">
          <section class="board-wrap">
            <div class="clue-banner">
              <span class="clue-tag" data-i18n="clueLabel">ACTIVE CLUE</span>
              <strong id="clue-display">...</strong>
              <button class="btn-chip primary hidden" id="btn-end-turn" data-i18n="endTurnBtn">End Turn</button>
            </div>
            <div class="spymaster-bar hidden" id="spymaster-bar">
              <input id="clue-word-input" type="text" maxlength="24" />
              <select id="clue-count-select">
                <option value="1">1</option>
                <option value="2" selected>2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
              <button class="btn-chip primary" id="btn-give-clue" data-i18n="giveClueBtn">Give Clue</button>
              <span class="clue-err hidden" id="clue-error" data-i18n="invalidClue"></span>
            </div>
            <div class="board-grid" id="board-grid"></div>
          </section>
          <aside class="roster-panel">
            <h3 data-i18n="rosterTitle">Team Roster</h3>
            <div class="roster-list" id="roster-list"></div>
          </aside>
        </main>

        <footer class="bottom-hint" data-i18n="controlsHint"></footer>
      </div>

      <div class="modal-backdrop" id="menu-modal">
        <div class="modal-card">
          <h1 class="title" data-i18n="gameTitle">WORD SPY</h1>
          <p class="subtitle" data-i18n="subtitle"></p>
          <div class="section-label" data-i18n="teamLabel">YOUR TEAM</div>
          <div class="two-grid" id="team-grid">
            <button class="opt-btn active" data-team="blue" data-i18n="teamBlue">Blue Team</button>
            <button class="opt-btn" data-team="red" data-i18n="teamRed">Red Team</button>
          </div>
          <div class="section-label" data-i18n="roleLabel">YOUR ROLE</div>
          <div class="two-grid" id="role-grid">
            <button class="opt-btn active" data-role="operative" data-i18n="roleOperative">Field Operative</button>
            <button class="opt-btn" data-role="spymaster" data-i18n="roleSpymaster">Spymaster</button>
          </div>
          <div class="stats-grid">
            <div class="stat-box"><span data-i18n="wins">WINS</span><strong id="st-wins">0</strong></div>
            <div class="stat-box"><span data-i18n="matches">MATCHES</span><strong id="st-matches">0</strong></div>
            <div class="stat-box"><span data-i18n="bestScore">BEST</span><strong id="st-best">0</strong></div>
            <div class="stat-box"><span data-i18n="correctGuesses">HITS</span><strong id="st-hits">0</strong></div>
          </div>
          <button class="btn-primary" id="btn-start" data-i18n="startMatch">START OPERATION</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="result-modal">
        <div class="modal-card">
          <h2 class="title" id="result-title">MISSION ACCOMPLISHED!</h2>
          <p class="subtitle" id="result-sub"></p>
          <div class="stats-grid">
            <div class="stat-box"><span data-i18n="scoreLabel">SCORE</span><strong id="res-score">0</strong></div>
            <div class="stat-box"><span data-i18n="correctGuesses">HITS</span><strong id="res-hits">0</strong></div>
            <div class="stat-box"><span data-i18n="wins">WINS</span><strong id="res-wins">0</strong></div>
            <div class="stat-box"><span data-i18n="bestScore">BEST</span><strong id="res-best">0</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" id="btn-again" data-i18n="playAgain">NEW BOARD</button>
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
          <strong data-i18n="chatTitle">Spy Chat & AI</strong>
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

    this.boardGridEl = this.mustEl("#board-grid");
    this.clueDisplayEl = this.mustEl("#clue-display");
    this.spymasterBarEl = this.mustEl("#spymaster-bar");
    this.clueInputEl = this.mustEl("#clue-word-input") as HTMLInputElement;
    this.clueCountEl = this.mustEl("#clue-count-select") as HTMLSelectElement;
    this.clueErrorEl = this.mustEl("#clue-error");
    this.endTurnBtn = this.mustEl("#btn-end-turn") as HTMLButtonElement;
    this.rosterEl = this.mustEl("#roster-list");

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
    this.mustEl("#team-grid").addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest("[data-team]") as HTMLElement | null;
      if (!btn) return;
      const tm = btn.dataset["team"] as TeamColor | undefined;
      if (!tm) return;
      this.selectedTeam = tm;
      this.mustEl("#team-grid").querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });

    this.mustEl("#role-grid").addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest("[data-role]") as HTMLElement | null;
      if (!btn) return;
      const rl = btn.dataset["role"] as PlayerRole | undefined;
      if (!rl) return;
      this.selectedRole = rl;
      this.mustEl("#role-grid").querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });

    this.mustEl("#btn-start").addEventListener("click", () => {
      this.menuModal.classList.add("hidden");
      this.resultModal.classList.add("hidden");
      this.onStartMatch?.(this.selectedTeam, this.selectedRole);
    });

    this.mustEl("#btn-again").addEventListener("click", () => {
      this.resultModal.classList.add("hidden");
      this.onStartMatch?.(this.selectedTeam, this.selectedRole);
    });

    this.mustEl("#btn-menu").addEventListener("click", () => {
      this.resultModal.classList.add("hidden");
      this.menuModal.classList.remove("hidden");
    });

    this.endTurnBtn.addEventListener("click", () => this.onEndTurn?.());
    this.mustEl("#btn-give-clue").addEventListener("click", () => this.submitClue());
    this.clueInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.submitClue();
      }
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
    this.mustEl("#btn-ai-hint").addEventListener("click", () => void this.requestAdvisorHint());

    this.chatInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void this.sendChat(false);
      }
    });
  }

  private submitClue(): void {
    const word = this.clueInputEl.value.trim();
    const count = Number(this.clueCountEl.value) || 1;
    const ok = this.onGiveClue ? this.onGiveClue(word, count) : false;
    this.clueErrorEl.classList.toggle("hidden", ok);
    if (ok) this.clueInputEl.value = "";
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
    this.clueInputEl.placeholder = t(lang, "clueWordPlaceholder");
    this.renderChatMessages();
  }

  public setPlayerName(name: string): void {
    this.mustEl("#player-badge").textContent = name;
  }

  public setStats(stats: WordSpyStats): void {
    this.stats = stats;
    this.mustEl("#st-wins").textContent = String(stats.wins);
    this.mustEl("#st-matches").textContent = String(stats.matches);
    this.mustEl("#st-best").textContent = String(stats.bestScore);
    this.mustEl("#st-hits").textContent = String(stats.correctGuesses);
  }

  public renderBoard(engine: WordSpyEngine): void {
    this.mustEl("#hud-blue").textContent = String(engine.remainingCount("blue"));
    this.mustEl("#hud-red").textContent = String(engine.remainingCount("red"));
    this.mustEl("#hud-turn").textContent = engine.currentTurn === "blue" ? t(this.lang, "teamBlue") : t(this.lang, "teamRed");
    this.mustEl("#hud-score").textContent = String(engine.score);

    if (engine.activeClue) {
      this.clueDisplayEl.textContent = `${engine.activeClue.word} · ${engine.activeClue.count} (${t(this.lang, "guessesLeft")}: ${engine.activeClue.guessesLeft})`;
    } else {
      this.clueDisplayEl.textContent = t(this.lang, "noClueYet");
    }

    this.spymasterBarEl.classList.toggle("hidden", !engine.isHumanSpymasterTurn());
    this.endTurnBtn.classList.toggle("hidden", !engine.isHumanOperativeTurn());

    const showKeymap = engine.humanRole === "spymaster" || engine.phase === "roundEnd";
    this.boardGridEl.innerHTML = "";
    for (const card of engine.cards) {
      const btn = document.createElement("button");
      btn.className = "word-card";
      if (card.revealed) {
        btn.classList.add("revealed", `role-${card.role}`);
      } else if (showKeymap) {
        btn.classList.add("key-hint", `role-${card.role}`);
      }
      btn.disabled = card.revealed || !engine.isHumanOperativeTurn();
      btn.textContent = card.word;
      btn.addEventListener("click", () => this.onCardClick?.(card.index));
      this.boardGridEl.appendChild(btn);
    }

    this.rosterEl.innerHTML = "";
    for (const member of engine.roster) {
      const row = document.createElement("div");
      row.className = `roster-item team-${member.team}`;
      const dot = document.createElement("span");
      dot.className = "team-dot";
      const name = document.createElement("span");
      name.textContent = member.name;
      row.append(dot, name);
      this.rosterEl.appendChild(row);
    }
  }

  public showMatchResult(res: WordSpyMatchResult, bestScore: number): void {
    this.mustEl("#result-title").textContent = res.won ? t(this.lang, "victoryTitle") : t(this.lang, "defeatTitle");
    const teamText = res.winnerTeam === "blue" ? t(this.lang, "blueWins") : t(this.lang, "redWins");
    this.mustEl("#result-sub").textContent =
      res.reason === "assassin" ? `${t(this.lang, "assassinHit")} ${teamText}` : teamText;
    this.mustEl("#res-score").textContent = String(res.score);
    this.mustEl("#res-hits").textContent = String(res.correctGuesses);
    this.mustEl("#res-wins").textContent = String(this.stats.wins);
    this.mustEl("#res-best").textContent = String(bestScore);
    this.resultModal.classList.remove("hidden");
  }

  private async refreshLobbies(): Promise<void> {
    const res = await coop.lobby.list();
    this.renderLobbies(res.lobbies ?? []);
  }

  private async createLobby(): Promise<void> {
    const name = this.lobbyInputEl.value.trim();
    const res = await coop.lobby.create(name || "Word Spy Room", 8);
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
      info.innerHTML = `<strong>${this.escapeHtml(lb.name)}</strong><span>${lb.players ?? lb.members?.length ?? 1}/${lb.max ?? 8}</span>`;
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

  private async requestAdvisorHint(): Promise<void> {
    this.toggleChat(true);
    const clue = this.clueDisplayEl.textContent ?? "";
    const res = await coop.chat.askAI({
      prompt: `Team=${this.selectedTeam}, Role=${this.selectedRole}, Clue=${clue}. Give 1 tactical Word Spy tip.`,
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
