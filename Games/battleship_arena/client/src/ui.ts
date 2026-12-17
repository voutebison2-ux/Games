import { soundEngine } from "./audio";
import { COOP } from "./coop";
import { t, translatePhase, translateShip } from "./i18n";
import { renderShipSvg } from "./ships";
import type {
  BotSettings,
  ChatMessage,
  CoopLobbyInfo,
  CoopPlayerStats,
  CoopTheme,
  Difficulty,
  HealthResponse,
  Language,
  MatchState,
  Orientation,
  PlayerBoardView,
  ShipId,
} from "./types";

const BOARD_SIZE = 10;
const SHIP_ORDER: readonly ShipId[] = ["carrier", "battleship", "cruiser", "submarine", "destroyer"];
const SHIP_LENGTHS: Record<ShipId, number> = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2,
};

export interface UICallbacks {
  onPlaceShip: (shipId: ShipId, row: number, col: number, orientation: Orientation) => void;
  onRandomizeFleet: () => void;
  onClearFleet: () => void;
  onDeployFleet: () => void;
  onFireShot: (row: number, col: number) => void;
  onRematch: () => void;
  onSendChat: (text: string) => void;
  onUpdateSettings: (patch: Partial<BotSettings>) => void;
  onListLobbies: () => void;
  onCreateLobby: (name: string) => void;
  onJoinLobby: (lobbyId: string) => void;
  onRenameLobby: (lobbyId: string, name: string) => void;
  onLeaveLobby: (lobbyId: string) => void;
  onLeave: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export class BattleshipUI {
  private lang: Language;
  private selectedShip: ShipId = "carrier";
  private orientation: Orientation = "H";
  private hoverCell: [number, number] | null = null;
  private sidebarTab: "chat" | "log" = "chat";
  private health: HealthResponse | null = null;
  private isOffline = true;
  private coopAiActive = false;
  private roomName = "COOP-MAIN";
  private viewerId = "";
  private state: MatchState | null = null;
  private chatMessages: ChatMessage[] = [];
  private typingBot: string | null = null;
  private settings: BotSettings = { bots_enabled: true, bot_difficulty: "medium" };
  private stats: CoopPlayerStats = {
    matches_played: 0,
    matches_won: 0,
    ships_sunk: 0,
    total_shots: 0,
    total_hits: 0,
    best_score: 0,
  };
  private statsTampered = false;
  private lobbies: CoopLobbyInfo[] = [];
  private lobbiesSupported = false;
  private settingsOpen = false;
  private lobbiesOpen = false;
  private lastPlayedShotKey = "";
  private lastFinishedKey = "";

  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: UICallbacks,
    initialLang: Language,
    initialTheme: CoopTheme
  ) {
    this.lang = initialLang;
    this.applyTheme(initialTheme);
    this.bindGlobalKeys();
    this.buildShell();
  }

  private bindGlobalKeys(): void {
    window.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") {
        return; // Reserved for CO-OP host
      }
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
        return;
      }
      if (e.key === "r" || e.key === "R") {
        if (this.state?.phase === "placement") {
          this.orientation = this.orientation === "H" ? "V" : "H";
          this.renderBoardsAndDock();
        }
      } else if (e.key === "Enter" && this.state?.phase === "placement") {
        const me = this.getMe();
        if (me?.all_placed && !me.ready) {
          this.callbacks.onDeployFleet();
        }
      }
    });
  }

  setLanguage(lang: Language): void {
    this.lang = lang;
    this.buildShell();
    this.refreshAll();
  }

  applyTheme(theme: CoopTheme): void {
    const r = document.documentElement;
    r.setAttribute("data-theme", theme.mode);
    r.style.setProperty("--coop-bg", theme.bg);
    r.style.setProperty("--coop-surface", theme.surface);
    r.style.setProperty("--coop-card", theme.card);
    r.style.setProperty("--coop-border", theme.border);
    r.style.setProperty("--coop-text", theme.text);
    r.style.setProperty("--coop-muted", theme.muted);
    r.style.setProperty("--coop-accent", theme.accent);
  }

  setRoomName(name: string): void {
    this.roomName = name;
    this.renderTopbar();
  }

  setSettings(settings: BotSettings): void {
    this.settings = { ...settings };
    if (this.settingsOpen) this.renderSettingsModal();
  }

  setStats(stats: CoopPlayerStats, tampered: boolean): void {
    this.stats = { ...stats };
    this.statsTampered = tampered;
    if (this.settingsOpen) this.renderSettingsModal();
  }

  setLobbyList(lobbies: CoopLobbyInfo[], activeLobby: string, supported: boolean): void {
    this.lobbies = lobbies;
    this.roomName = activeLobby;
    this.lobbiesSupported = supported;
    if (this.lobbiesOpen) this.renderLobbiesModal();
  }

  updateHealth(health: HealthResponse | null, offline: boolean): void {
    this.health = health;
    this.isOffline = offline;
    this.renderTopbar();
  }

  setCoopAiActive(active: boolean): void {
    this.coopAiActive = active;
    this.renderTopbar();
  }

  setTypingBot(botName: string | null): void {
    this.typingBot = botName;
    const el = this.root.querySelector("#typing-line");
    if (el) {
      el.textContent = botName ? t(this.lang, "typingBot", { name: botName }) : "";
    }
  }

  render(state: MatchState, chat: ChatMessage[], viewerId: string, typingBot: string | null): void {
    this.state = state;
    this.chatMessages = chat;
    this.viewerId = viewerId;
    this.typingBot = typingBot;

    if (state.last_shot) {
      const shotKey = `${state.match_number}:${state.turn_seq}:${state.last_shot.coord}`;
      if (shotKey !== this.lastPlayedShotKey) {
        this.lastPlayedShotKey = shotKey;
        if (state.last_shot.sunk_ship) soundEngine.play("sunk");
        else if (state.last_shot.result === "hit") soundEngine.play("hit");
        else soundEngine.play("miss");
      }
    }

    if (state.phase === "finished") {
      const finKey = `${state.match_number}:${state.winner_id}`;
      if (finKey !== this.lastFinishedKey) {
        this.lastFinishedKey = finKey;
        soundEngine.play(state.winner_id === viewerId ? "win" : "lose");
      }
    }

    // Auto-select next unplaced ship during placement
    if (state.phase === "placement") {
      const me = this.getMe();
      if (me) {
        const curShip = me.ships.find((s) => s.ship_id === this.selectedShip);
        if (curShip && curShip.cells.length > 0) {
          const nextUnplaced = me.ships.find((s) => s.cells.length === 0);
          if (nextUnplaced) this.selectedShip = nextUnplaced.ship_id;
        }
      }
    }

    this.refreshAll();
  }

  private getMe(): PlayerBoardView | undefined {
    return this.state?.players.find((p) => p.player_id === this.viewerId);
  }

  private getOpponent(): PlayerBoardView | undefined {
    return this.state?.players.find((p) => p.player_id !== this.viewerId);
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <header class="topbar">
        <div class="brand-group">
          <span class="brand-title">${escapeHtml(t(this.lang, "title"))}</span>
          <span class="pill" id="player-pill">${escapeHtml(COOP.getPlayerName())}</span>
          <span class="pill" id="room-pill"></span>
          <span class="pill" id="ai-pill"><span class="pill-dot"></span><span id="ai-pill-text"></span></span>
        </div>
        <div class="topbar-controls">
          <button class="btn-top" id="btn-lobbies">${escapeHtml(t(this.lang, "lobbiesBtn"))}</button>
          <button class="btn-top" id="btn-settings">${escapeHtml(t(this.lang, "settingsBtn"))}</button>
          <button class="btn-top" id="btn-sfx"></button>
          <button class="btn-top danger" id="btn-leave">${escapeHtml(t(this.lang, "leaveBtn"))}</button>
        </div>
      </header>
      <main class="workspace">
        <section class="arena-column">
          <div class="status-banner" id="status-banner"></div>
          <div class="boards-stage">
            <div class="board-card" id="own-board-card"></div>
            <div class="board-card" id="enemy-board-card"></div>
          </div>
          <div class="action-dock" id="action-dock"></div>
        </section>
        <aside class="sidebar">
          <div class="sidebar-tabs">
            <button class="sidebar-tab ${this.sidebarTab === "chat" ? "active" : ""}" id="tab-chat">${escapeHtml(t(this.lang, "tabChat"))}</button>
            <button class="sidebar-tab ${this.sidebarTab === "log" ? "active" : ""}" id="tab-log">${escapeHtml(t(this.lang, "tabLog"))}</button>
          </div>
          <div class="chat-feed" id="chat-feed"></div>
          <div class="chat-compose">
            <div class="typing-line" id="typing-line"></div>
            <div class="quick-pills">
              <button class="quick-pill" data-msg="quickSalvoMsg">${escapeHtml(t(this.lang, "quickSalvoLabel"))}</button>
              <button class="quick-pill" data-msg="quickSplashMsg">${escapeHtml(t(this.lang, "quickSplashLabel"))}</button>
              <button class="quick-pill" data-msg="quickSonarMsg">${escapeHtml(t(this.lang, "quickSonarLabel"))}</button>
              <button class="quick-pill" data-msg="quickGgMsg">${escapeHtml(t(this.lang, "quickGgLabel"))}</button>
            </div>
            <form class="chat-form" id="chat-form">
              <input class="chat-input" id="chat-input" type="text" maxlength="220" placeholder="${escapeHtml(t(this.lang, "chatPlaceholder"))}" />
              <button class="btn-top" type="submit">${escapeHtml(t(this.lang, "sendBtn"))}</button>
            </form>
          </div>
        </aside>
      </main>
      <div class="modal-backdrop hidden" id="settings-modal"></div>
      <div class="modal-backdrop hidden" id="lobbies-modal"></div>
    `;

    this.root.querySelector("#btn-lobbies")?.addEventListener("click", () => {
      this.lobbiesOpen = true;
      this.callbacks.onListLobbies();
      this.renderLobbiesModal();
    });
    this.root.querySelector("#btn-settings")?.addEventListener("click", () => {
      this.settingsOpen = true;
      this.renderSettingsModal();
    });
    this.root.querySelector("#btn-sfx")?.addEventListener("click", () => {
      soundEngine.setMuted(!soundEngine.isMuted());
      this.renderTopbar();
    });
    this.root.querySelector("#btn-leave")?.addEventListener("click", () => {
      this.callbacks.onLeave();
    });
    this.root.querySelector("#tab-chat")?.addEventListener("click", () => {
      this.sidebarTab = "chat";
      this.buildShell();
      this.refreshAll();
    });
    this.root.querySelector("#tab-log")?.addEventListener("click", () => {
      this.sidebarTab = "log";
      this.buildShell();
      this.refreshAll();
    });
    this.root.querySelectorAll<HTMLButtonElement>(".quick-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.msg as "quickSalvoMsg" | "quickSplashMsg" | "quickSonarMsg" | "quickGgMsg";
        this.callbacks.onSendChat(t(this.lang, key));
      });
    });
    this.root.querySelector("#chat-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = this.root.querySelector<HTMLInputElement>("#chat-input");
      if (!input) return;
      const val = input.value.trim();
      if (val) {
        this.callbacks.onSendChat(val);
        input.value = "";
      }
    });
  }

  private refreshAll(): void {
    this.renderTopbar();
    this.renderStatusBanner();
    this.renderBoardsAndDock();
    this.renderSidebarFeed();
    this.setTypingBot(this.typingBot);
    if (this.settingsOpen) this.renderSettingsModal();
    if (this.lobbiesOpen) this.renderLobbiesModal();
  }

  private renderTopbar(): void {
    const roomPill = this.root.querySelector("#room-pill");
    if (roomPill) {
      const matchNum = this.state?.match_number ?? 0;
      const phaseTxt = this.state ? translatePhase(this.lang, this.state.phase) : t(this.lang, "connecting");
      roomPill.textContent = `${this.roomName} • ${t(this.lang, "matchMeta", { match: matchNum })} • ${phaseTxt}`;
    }

    const aiPill = this.root.querySelector("#ai-pill");
    const aiText = this.root.querySelector("#ai-pill-text");
    if (aiPill && aiText) {
      aiPill.className = "pill";
      if (!this.isOffline && this.health) {
        if (this.health.llm_status === "ready") {
          aiPill.classList.add("ready");
          aiText.textContent = t(this.lang, "llmReady");
        } else {
          aiPill.classList.add("fallback");
          aiText.textContent = t(this.lang, "llmFallback");
        }
      } else if (this.coopAiActive) {
        aiPill.classList.add("ready");
        aiText.textContent = t(this.lang, "llmCoopReady");
      } else {
        aiPill.classList.add("offline");
        aiText.textContent = t(this.lang, "llmOffline");
      }
    }

    const sfxBtn = this.root.querySelector("#btn-sfx");
    if (sfxBtn) {
      sfxBtn.textContent = soundEngine.isMuted() ? t(this.lang, "sfxOff") : t(this.lang, "sfxOn");
    }
  }

  private renderStatusBanner(): void {
    const banner = this.root.querySelector("#status-banner");
    if (!banner || !this.state) return;
    banner.className = "status-banner";

    const me = this.getMe();
    const opp = this.getOpponent();
    let mainText = t(this.lang, "connecting");
    let shotText = "";

    if (this.state.last_shot) {
      const ls = this.state.last_shot;
      if (ls.sunk_ship) {
        shotText = t(this.lang, "shotSunk", {
          shooter: ls.shooter_name,
          coord: ls.coord,
          ship: translateShip(this.lang, ls.sunk_ship),
        });
      } else if (ls.result === "hit") {
        shotText = t(this.lang, "shotHit", { shooter: ls.shooter_name, coord: ls.coord });
      } else {
        shotText = t(this.lang, "shotMiss", { shooter: ls.shooter_name, coord: ls.coord });
      }
    }

    if (this.state.phase === "waiting") {
      mainText = t(this.lang, "waitingOpponent");
    } else if (this.state.phase === "placement") {
      if (me?.ready && opp) {
        mainText = t(this.lang, "waitingEnemyReady", { name: opp.name });
      } else {
        mainText = t(this.lang, "placePrompt");
      }
    } else if (this.state.phase === "battle") {
      if (me?.is_turn) {
        banner.classList.add("your-turn");
        mainText = t(this.lang, "yourTurnFire");
      } else if (opp) {
        mainText = t(this.lang, "enemyTurnWait", { name: opp.name });
      }
    } else if (this.state.phase === "finished") {
      const won = this.state.winner_id === this.viewerId;
      banner.classList.add(won ? "victory" : "defeat");
      const score = me?.score ?? 0;
      const oppName = opp?.name ?? "Opponent";
      mainText = won
        ? t(this.lang, "victoryBanner", { name: oppName, score })
        : t(this.lang, "defeatBanner", { name: oppName, score });
    }

    banner.innerHTML = `<span>${escapeHtml(mainText)}</span><span class="board-meta">${escapeHtml(shotText)}</span>`;
  }

  private renderBoardsAndDock(): void {
    this.renderOwnBoard();
    this.renderEnemyBoard();
    this.renderActionDock();
  }

  private getPreviewCells(): { cells: Set<string>; valid: boolean } {
    const out = new Set<string>();
    const me = this.getMe();
    if (!me || this.state?.phase !== "placement" || me.ready || !this.hoverCell) {
      return { cells: out, valid: false };
    }
    const [r, c] = this.hoverCell;
    const len = SHIP_LENGTHS[this.selectedShip];
    const occupied = new Set<string>();
    for (const ship of me.ships) {
      if (ship.ship_id === this.selectedShip) continue;
      for (const [sr, sc] of ship.cells) occupied.add(`${sr},${sc}`);
    }
    let valid = true;
    for (let i = 0; i < len; i++) {
      const nr = this.orientation === "V" ? r + i : r;
      const nc = this.orientation === "H" ? c + i : c;
      if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) {
        valid = false;
      } else {
        const k = `${nr},${nc}`;
        if (occupied.has(k)) valid = false;
        out.add(k);
      }
    }
    return { cells: out, valid };
  }

  private renderShipOverlay(player: PlayerBoardView | undefined, ghost?: { row: number; col: number; shipId: ShipId; orientation: Orientation; valid: boolean }): string {
    const slots: string[] = [];
    if (player) {
      for (const ship of player.ships) {
        if (ship.row === null || ship.col === null || ship.orientation === null) continue;
        const w = ship.orientation === "H" ? ship.length : 1;
        const h = ship.orientation === "V" ? ship.length : 1;
        slots.push(
          `<div class="ship-sprite-slot" style="grid-column:${ship.col + 2} / span ${w};grid-row:${ship.row + 2} / span ${h};">${renderShipSvg(ship.ship_id, ship.orientation, { sunk: ship.sunk })}</div>`
        );
      }
    }
    if (ghost) {
      const len = SHIP_LENGTHS[ghost.shipId];
      const maxRow = ghost.orientation === "V" ? BOARD_SIZE - len : BOARD_SIZE - 1;
      const maxCol = ghost.orientation === "H" ? BOARD_SIZE - len : BOARD_SIZE - 1;
      if (ghost.row >= 0 && ghost.col >= 0 && ghost.row <= maxRow && ghost.col <= maxCol) {
        const w = ghost.orientation === "H" ? len : 1;
        const h = ghost.orientation === "V" ? len : 1;
        slots.push(
          `<div class="ship-sprite-slot" style="grid-column:${ghost.col + 2} / span ${w};grid-row:${ghost.row + 2} / span ${h};">${renderShipSvg(ghost.shipId, ghost.orientation, { ghost: ghost.valid ? "ok" : "bad" })}</div>`
        );
      }
    }
    return `<div class="ship-overlay-layer">${slots.join("")}</div>`;
  }

  private renderShotOverlay(player: PlayerBoardView | undefined, lastCoord: string): string {
    if (!player) return `<div class="shot-overlay-layer"></div>`;
    const markers: string[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const st = player.incoming_grid[r]?.[c] ?? "unknown";
        if (st === "unknown") continue;
        const isLast = `${r},${c}` === lastCoord;
        markers.push(
          `<div class="shot-marker ${st}${isLast ? " last" : ""}" style="grid-column:${c + 2};grid-row:${r + 2};"></div>`
        );
      }
    }
    return `<div class="shot-overlay-layer">${markers.join("")}</div>`;
  }

  private renderOwnBoard(): void {
    const container = this.root.querySelector("#own-board-card");
    if (!container) return;
    const me = this.getMe();
    const ownShipCells = new Set<string>();
    if (me) {
      for (const ship of me.ships) {
        for (const [r, c] of ship.cells) ownShipCells.add(`${r},${c}`);
      }
    }
    const preview = this.getPreviewCells();
    const interactive = this.state?.phase === "placement" && Boolean(me && !me.ready);
    const lastShot = this.state?.last_shot;
    const lastOnOwn = lastShot && lastShot.shooter_id !== this.viewerId ? `${lastShot.row},${lastShot.col}` : "";

    let gridHtml = `<div class="axis-label"></div>`;
    for (let c = 0; c < BOARD_SIZE; c++) {
      gridHtml += `<div class="axis-label">${String.fromCharCode(65 + c)}</div>`;
    }
    for (let r = 0; r < BOARD_SIZE; r++) {
      gridHtml += `<div class="axis-label">${r + 1}</div>`;
      for (let c = 0; c < BOARD_SIZE; c++) {
        const k = `${r},${c}`;
        const cellState = me?.incoming_grid[r]?.[c] ?? "unknown";
        const classes = ["grid-cell"];
        if (interactive) classes.push("interactive");
        if (ownShipCells.has(k)) classes.push("ship");
        if (cellState !== "unknown") classes.push(cellState);
        if (preview.cells.has(k)) classes.push(preview.valid ? "preview-ok" : "preview-bad");
        if (k === lastOnOwn) classes.push("last-shot");
        gridHtml += `<button type="button" class="${classes.join(" ")}" data-r="${r}" data-c="${c}" aria-label="Own ${String.fromCharCode(65 + c)}${r + 1}"></button>`;
      }
    }

    const ghostSpec =
      interactive && this.hoverCell
        ? {
            row: this.hoverCell[0],
            col: this.hoverCell[1],
            shipId: this.selectedShip,
            orientation: this.orientation,
            valid: preview.valid,
          }
        : undefined;

    const meta = me
      ? `${me.name} • ${t(this.lang, "shipsLeft", { count: me.ships_remaining })}`
      : t(this.lang, "connecting");

    container.innerHTML = `
      <div class="board-header">
        <div class="board-title">${escapeHtml(t(this.lang, "yourFleetTitle"))}</div>
        <div class="board-meta">${escapeHtml(meta)}</div>
      </div>
      <div class="grid-stage">
        <div class="grid-wrapper" id="own-grid">${gridHtml}</div>
        ${this.renderShipOverlay(me, ghostSpec)}
        ${this.renderShotOverlay(me, lastOnOwn)}
      </div>
      <div class="fleet-strip">${this.renderFleetChips(me)}</div>
    `;

    if (interactive) {
      const gridEl = container.querySelector("#own-grid");
      gridEl?.addEventListener("mouseleave", () => {
        if (this.hoverCell) {
          this.hoverCell = null;
          this.renderOwnBoard();
        }
      });
      gridEl?.querySelectorAll<HTMLButtonElement>(".grid-cell").forEach((cell) => {
        const r = Number(cell.dataset.r);
        const c = Number(cell.dataset.c);
        cell.addEventListener("mouseenter", () => {
          if (!this.hoverCell || this.hoverCell[0] !== r || this.hoverCell[1] !== c) {
            this.hoverCell = [r, c];
            this.renderOwnBoard();
          }
        });
        cell.addEventListener("click", () => {
          soundEngine.play("place");
          this.callbacks.onPlaceShip(this.selectedShip, r, c, this.orientation);
        });
      });
    }
  }

  private renderEnemyBoard(): void {
    const container = this.root.querySelector("#enemy-board-card");
    if (!container) return;
    const me = this.getMe();
    const opp = this.getOpponent();
    const canFire = this.state?.phase === "battle" && Boolean(me?.is_turn);
    const enemyRevealedCells = new Set<string>();
    if (opp && this.state?.phase === "finished") {
      for (const ship of opp.ships) {
        for (const [r, c] of ship.cells) enemyRevealedCells.add(`${r},${c}`);
      }
    }
    const lastShot = this.state?.last_shot;
    const lastOnEnemy = lastShot && lastShot.shooter_id === this.viewerId ? `${lastShot.row},${lastShot.col}` : "";

    let gridHtml = `<div class="axis-label"></div>`;
    for (let c = 0; c < BOARD_SIZE; c++) {
      gridHtml += `<div class="axis-label">${String.fromCharCode(65 + c)}</div>`;
    }
    for (let r = 0; r < BOARD_SIZE; r++) {
      gridHtml += `<div class="axis-label">${r + 1}</div>`;
      for (let c = 0; c < BOARD_SIZE; c++) {
        const k = `${r},${c}`;
        const cellState = opp?.incoming_grid[r]?.[c] ?? "unknown";
        const classes = ["grid-cell"];
        if (canFire && cellState === "unknown") classes.push("interactive");
        if (enemyRevealedCells.has(k) && cellState === "unknown") classes.push("ship");
        if (cellState !== "unknown") classes.push(cellState);
        if (k === lastOnEnemy) classes.push("last-shot");
        gridHtml += `<button type="button" class="${classes.join(" ")}" data-r="${r}" data-c="${c}" aria-label="Radar ${String.fromCharCode(65 + c)}${r + 1}"></button>`;
      }
    }

    const oppName = opp ? `${opp.name}${opp.is_bot ? ` [${t(this.lang, this.isOffline ? "botTagOffline" : "botTag")}]` : ""}` : t(this.lang, "waitingOpponent");
    const meta = opp
      ? `${oppName} • ${t(this.lang, "shipsLeft", { count: opp.ships_remaining })}`
      : oppName;

    container.innerHTML = `
      <div class="board-header">
        <div class="board-title">${escapeHtml(t(this.lang, "enemyRadarTitle"))}</div>
        <div class="board-meta">${escapeHtml(meta)}</div>
      </div>
      <div class="grid-stage">
        <div class="grid-wrapper" id="enemy-grid">${gridHtml}</div>
        ${this.renderShipOverlay(opp)}
        ${this.renderShotOverlay(opp, lastOnEnemy)}
      </div>
      <div class="fleet-strip">${this.renderFleetChips(opp)}</div>
    `;

    if (canFire) {
      container.querySelectorAll<HTMLButtonElement>("#enemy-grid .grid-cell.interactive").forEach((cell) => {
        const r = Number(cell.dataset.r);
        const c = Number(cell.dataset.c);
        cell.addEventListener("click", () => {
          soundEngine.play("fire");
          this.callbacks.onFireShot(r, c);
        });
      });
    }
  }

  private renderFleetChips(player: PlayerBoardView | undefined): string {
    return SHIP_ORDER.map((sid) => {
      const ship = player?.ships.find((s) => s.ship_id === sid);
      const sunk = Boolean(ship?.sunk);
      return `<span class="ship-chip ${sunk ? "sunk" : ""}">${renderShipSvg(sid, "H", { sunk, mini: true })}${escapeHtml(translateShip(this.lang, sid))}</span>`;
    }).join("");
  }

  private renderActionDock(): void {
    const dock = this.root.querySelector("#action-dock");
    if (!dock || !this.state) return;
    const me = this.getMe();

    if (this.state.phase === "placement" && me && !me.ready) {
      const shipButtons = SHIP_ORDER.map((sid) => {
        const placed = Boolean(me.ships.find((s) => s.ship_id === sid && s.cells.length > 0));
        const selected = this.selectedShip === sid;
        return `<button type="button" class="btn-ship ${selected ? "selected" : ""} ${placed ? "placed" : ""}" data-ship="${sid}">${renderShipSvg(sid, "H", { mini: true })}<span>${escapeHtml(translateShip(this.lang, sid))} (${SHIP_LENGTHS[sid]})</span></button>`;
      }).join("");

      dock.innerHTML = `
        <div class="dock-ships">${shipButtons}</div>
        <div class="dock-buttons">
          <button type="button" class="btn-action" id="btn-rotate">${escapeHtml(t(this.lang, "rotateBtn", { orient: this.orientation }))}</button>
          <button type="button" class="btn-action" id="btn-random">${escapeHtml(t(this.lang, "randomizeBtn"))}</button>
          <button type="button" class="btn-action" id="btn-clear">${escapeHtml(t(this.lang, "clearBtn"))}</button>
          <button type="button" class="btn-action primary" id="btn-deploy" ${me.all_placed ? "" : "disabled"}>${escapeHtml(t(this.lang, "deployBtn"))}</button>
        </div>
      `;

      dock.querySelectorAll<HTMLButtonElement>(".btn-ship").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectedShip = btn.dataset.ship as ShipId;
          this.renderActionDock();
        });
      });
      dock.querySelector("#btn-rotate")?.addEventListener("click", () => {
        this.orientation = this.orientation === "H" ? "V" : "H";
        this.renderBoardsAndDock();
      });
      dock.querySelector("#btn-random")?.addEventListener("click", () => {
        soundEngine.play("place");
        this.callbacks.onRandomizeFleet();
      });
      dock.querySelector("#btn-clear")?.addEventListener("click", () => {
        this.callbacks.onClearFleet();
      });
      dock.querySelector("#btn-deploy")?.addEventListener("click", () => {
        this.callbacks.onDeployFleet();
      });
      return;
    }

    if (this.state.phase === "finished") {
      const statsStr = me
        ? t(this.lang, "shotsAccuracy", {
            hits: me.hits_landed,
            shots: me.shots_taken,
            acc: me.accuracy,
          })
        : "";
      dock.innerHTML = `
        <span class="board-meta">${escapeHtml(statsStr)}</span>
        <div class="dock-buttons">
          <button type="button" class="btn-action primary" id="btn-rematch">${escapeHtml(t(this.lang, "playAgainBtn"))}</button>
        </div>
      `;
      dock.querySelector("#btn-rematch")?.addEventListener("click", () => {
        this.callbacks.onRematch();
      });
      return;
    }

    const statsStr = me
      ? t(this.lang, "shotsAccuracy", {
          hits: me.hits_landed,
          shots: me.shots_taken,
          acc: me.accuracy,
        })
      : t(this.lang, "placementHint");
    dock.innerHTML = `
      <span class="board-meta">${escapeHtml(statsStr)}</span>
      <span class="board-meta">${escapeHtml(t(this.lang, "placementHint"))}</span>
    `;
  }

  private renderSidebarFeed(): void {
    const feed = this.root.querySelector("#chat-feed");
    if (!feed) return;
    if (this.sidebarTab === "chat") {
      feed.innerHTML = this.chatMessages
        .map((m) => {
          if (m.kind === "system") {
            return `<div class="chat-item system">${escapeHtml(m.text)}</div>`;
          }
          const badge = m.is_bot
            ? `<span class="bot-badge">${escapeHtml(t(this.lang, this.isOffline ? "botTagOffline" : "botTag"))}</span>`
            : "";
          return `<div class="chat-item"><span class="chat-sender" style="color:${escapeHtml(m.avatar)}">${escapeHtml(m.sender)}</span>${badge}${escapeHtml(m.text)}</div>`;
        })
        .join("");
    } else {
      const log = this.state?.battle_log ?? [];
      feed.innerHTML = log
        .map((entry) => `<div class="chat-item system">${escapeHtml(entry)}</div>`)
        .join("");
    }
    feed.scrollTop = feed.scrollHeight;
  }

  private renderSettingsModal(): void {
    const modal = this.root.querySelector<HTMLElement>("#settings-modal");
    if (!modal) return;
    modal.classList.toggle("hidden", !this.settingsOpen);
    if (!this.settingsOpen) return;

    const acc =
      this.stats.total_shots > 0
        ? Math.round((this.stats.total_hits / this.stats.total_shots) * 100)
        : 0;

    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <span class="modal-title">${escapeHtml(t(this.lang, "settingsTitle"))}</span>
          <button class="btn-top" id="close-settings">${escapeHtml(t(this.lang, "closeBtn"))}</button>
        </div>
        <label class="setting-row">
          <span>${escapeHtml(t(this.lang, "enableBots"))}</span>
          <input type="checkbox" id="opt-bots-enabled" ${this.settings.bots_enabled ? "checked" : ""} />
        </label>
        <label class="setting-row">
          <span>${escapeHtml(t(this.lang, "botDifficulty"))}</span>
          <select id="opt-bot-diff">
            <option value="easy" ${this.settings.bot_difficulty === "easy" ? "selected" : ""}>${escapeHtml(t(this.lang, "diffEasy"))}</option>
            <option value="medium" ${this.settings.bot_difficulty === "medium" ? "selected" : ""}>${escapeHtml(t(this.lang, "diffMedium"))}</option>
            <option value="hard" ${this.settings.bot_difficulty === "hard" ? "selected" : ""}>${escapeHtml(t(this.lang, "diffHard"))}</option>
          </select>
        </label>
        <div class="modal-title">${escapeHtml(t(this.lang, "statsTitle"))}</div>
        ${this.statsTampered ? `<div class="board-meta" style="color:var(--hit-color)">${escapeHtml(t(this.lang, "statsTampered"))}</div>` : ""}
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-val">${this.stats.matches_played}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsMatches"))}</div></div>
          <div class="stat-box"><div class="stat-val">${this.stats.matches_won}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsWins"))}</div></div>
          <div class="stat-box"><div class="stat-val">${this.stats.ships_sunk}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsSunk"))}</div></div>
          <div class="stat-box"><div class="stat-val">${acc}%</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsAccuracy"))}</div></div>
          <div class="stat-box"><div class="stat-val">${this.stats.best_score}</div><div class="stat-lbl">${escapeHtml(t(this.lang, "statsBest"))}</div></div>
        </div>
      </div>
    `;

    modal.querySelector("#close-settings")?.addEventListener("click", () => {
      this.settingsOpen = false;
      this.renderSettingsModal();
    });
    modal.querySelector<HTMLInputElement>("#opt-bots-enabled")?.addEventListener("change", (e) => {
      const checked = (e.currentTarget as HTMLInputElement).checked;
      this.settings.bots_enabled = checked;
      this.callbacks.onUpdateSettings({ bots_enabled: checked });
    });
    modal.querySelector<HTMLSelectElement>("#opt-bot-diff")?.addEventListener("change", (e) => {
      const diff = (e.currentTarget as HTMLSelectElement).value as Difficulty;
      this.settings.bot_difficulty = diff;
      this.callbacks.onUpdateSettings({ bot_difficulty: diff });
    });
  }

  private renderLobbiesModal(): void {
    const modal = this.root.querySelector<HTMLElement>("#lobbies-modal");
    if (!modal) return;
    modal.classList.toggle("hidden", !this.lobbiesOpen);
    if (!this.lobbiesOpen) return;

    const listHtml = !this.lobbiesSupported
      ? `<div class="board-meta">${escapeHtml(t(this.lang, "lobbyUnavailable"))}</div>`
      : this.lobbies.length === 0
      ? `<div class="board-meta">${escapeHtml(t(this.lang, "noLobbies"))}</div>`
      : this.lobbies
          .map((l) => {
            const active = l.id === this.roomName;
            return `
              <div class="lobby-row">
                <div>
                  <div><strong>${escapeHtml(l.name)}</strong> ${active ? `<span class="bot-badge">${escapeHtml(t(this.lang, "activeBadge"))}</span>` : ""}</div>
                  <div class="board-meta">${escapeHtml(t(this.lang, "lobbyMembersCount", { players: l.players, max: l.max, host: l.host }))}</div>
                </div>
                <div>
                  ${active
                    ? `<button class="btn-top danger" data-leave="${escapeHtml(l.id)}">${escapeHtml(t(this.lang, "leaveLobbyBtn"))}</button>`
                    : `<button class="btn-top" data-join="${escapeHtml(l.id)}">${escapeHtml(t(this.lang, "joinBtn"))}</button>`}
                </div>
              </div>
            `;
          })
          .join("");

    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <span class="modal-title">${escapeHtml(t(this.lang, "lobbiesTitle"))}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn-top" id="refresh-lobbies">${escapeHtml(t(this.lang, "refreshBtn"))}</button>
            <button class="btn-top" id="close-lobbies">${escapeHtml(t(this.lang, "closeBtn"))}</button>
          </div>
        </div>
        ${this.lobbiesSupported ? `
          <form class="chat-form" id="create-lobby-form">
            <input class="chat-input" id="new-lobby-name" placeholder="${escapeHtml(t(this.lang, "lobbyNamePlaceholder"))}" />
            <button class="btn-top" type="submit">${escapeHtml(t(this.lang, "createLobbyBtn"))}</button>
          </form>
          <form class="chat-form" id="rename-lobby-form">
            <input class="chat-input" id="rename-lobby-name" placeholder="${escapeHtml(t(this.lang, "renamePlaceholder"))}" />
            <button class="btn-top" type="submit">${escapeHtml(t(this.lang, "renameBtn"))}</button>
          </form>
        ` : ""}
        ${listHtml}
      </div>
    `;

    modal.querySelector("#close-lobbies")?.addEventListener("click", () => {
      this.lobbiesOpen = false;
      this.renderLobbiesModal();
    });
    modal.querySelector("#refresh-lobbies")?.addEventListener("click", () => {
      this.callbacks.onListLobbies();
    });
    modal.querySelector("#create-lobby-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = modal.querySelector<HTMLInputElement>("#new-lobby-name");
      const val = input?.value.trim();
      if (val) {
        this.callbacks.onCreateLobby(val);
        if (input) input.value = "";
      }
    });
    modal.querySelector("#rename-lobby-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = modal.querySelector<HTMLInputElement>("#rename-lobby-name");
      const val = input?.value.trim();
      if (val) {
        this.callbacks.onRenameLobby(this.roomName, val);
        if (input) input.value = "";
      }
    });
    modal.querySelectorAll<HTMLButtonElement>("[data-join]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.dataset.join;
        if (lid) this.callbacks.onJoinLobby(lid);
      });
    });
    modal.querySelectorAll<HTMLButtonElement>("[data-leave]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lid = btn.dataset.leave;
        if (lid) this.callbacks.onLeaveLobby(lid);
      });
    });
  }
}
