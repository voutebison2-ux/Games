import { COOP } from "./coop";
import type {
  BotSettings,
  CellShotState,
  ChatMessage,
  Difficulty,
  GamePhase,
  Language,
  LastShotView,
  MatchState,
  Orientation,
  PlayerBoardView,
  ShipId,
  ShipSpecItem,
  ShipView,
} from "./types";

const BOARD_SIZE = 10;

const FLEET_SPEC: readonly ShipSpecItem[] = [
  { ship_id: "carrier", length: 5 },
  { ship_id: "battleship", length: 4 },
  { ship_id: "cruiser", length: 3 },
  { ship_id: "submarine", length: 3 },
  { ship_id: "destroyer", length: 2 },
];

const FLEET_LENGTHS: Record<ShipId, number> = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2,
};

interface OfflineShip {
  ship_id: ShipId;
  length: number;
  row: number;
  col: number;
  orientation: Orientation;
  hits: Set<string>;
}

interface OfflinePersona {
  name: string;
  avatar: string;
  style: string;
  quips: Record<Language, string[]>;
}

const ADMIRAL_PERSONAS: OfflinePersona[] = [
  {
    name: "Admiral Vance",
    avatar: "#38bdf8",
    style: "disciplined naval fleet strategist",
    quips: {
      en: [
        "All batteries armed. Show me your formation.",
        "Steady radar sweep — your cruisers cannot hide forever.",
        "Clean salvo. Let us see how your hull holds up.",
      ],
      fr: [
        "Toutes les batteries sont prêtes. Montrez votre formation.",
        "Balayage radar en cours — vos croiseurs ne tiendront pas.",
        "Jolie salve. Voyons si votre coque résiste.",
      ],
      de: [
        "Alle Batterien gefechtsbereit. Zeigen Sie Ihre Formation.",
        "Radar läuft — Ihre Kreuzer bleiben nicht ewig verborgen.",
        "Saubere Salve. Mal sehen, wie Ihr Rumpf hält.",
      ],
    },
  },
  {
    name: "Captain Moreau",
    avatar: "#a78bfa",
    style: "cunning tactical submarine commander",
    quips: {
      en: [
        "My submarines are already beneath your keel.",
        "Careful around the outer sectors, Commander.",
        "Close shot — almost heard the sonar ping!",
      ],
      fr: [
        "Mes sous-marins sont déjà sous votre quille.",
        "Méfiez-vous des secteurs extérieurs, Commandant.",
        "Tir serré — j'ai presque entendu le sonar !",
      ],
      de: [
        "Meine U-Boote sind bereits unter Ihrem Kiel.",
        "Vorsicht in den äußeren Sektoren, Kommandant.",
        "Knapper Treffer — das Sonar hat fast angeschlagen!",
      ],
    },
  },
];

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

function coordLabel(r: number, c: number): string {
  return `${String.fromCharCode(65 + c)}${r + 1}`;
}

function shipCells(ship: OfflineShip): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < ship.length; i++) {
    out.push(ship.orientation === "H" ? [ship.row, ship.col + i] : [ship.row + i, ship.col]);
  }
  return out;
}

function isShipSunk(ship: OfflineShip): boolean {
  return ship.hits.size >= ship.length;
}

function canPlaceShip(
  ships: Map<ShipId, OfflineShip>,
  shipId: ShipId,
  row: number,
  col: number,
  orientation: Orientation
): boolean {
  const length = FLEET_LENGTHS[shipId];
  const candidate: OfflineShip = {
    ship_id: shipId,
    length,
    row,
    col,
    orientation,
    hits: new Set(),
  };
  const cells = shipCells(candidate);
  for (const [r, c] of cells) {
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return false;
  }
  const occupied = new Set<string>();
  for (const [sid, existing] of ships.entries()) {
    if (sid === shipId) continue;
    for (const [r, c] of shipCells(existing)) {
      occupied.add(keyOf(r, c));
    }
  }
  return cells.every(([r, c]) => !occupied.has(keyOf(r, c)));
}

function generateRandomFleet(): Map<ShipId, OfflineShip> {
  for (let attempt = 0; attempt < 200; attempt++) {
    const ships = new Map<ShipId, OfflineShip>();
    let okAll = true;
    for (const spec of FLEET_SPEC) {
      let placed = false;
      for (let i = 0; i < 120; i++) {
        const orient: Orientation = Math.random() < 0.5 ? "H" : "V";
        const maxR = BOARD_SIZE - (orient === "V" ? spec.length : 1);
        const maxC = BOARD_SIZE - (orient === "H" ? spec.length : 1);
        const row = Math.floor(Math.random() * (maxR + 1));
        const col = Math.floor(Math.random() * (maxC + 1));
        if (canPlaceShip(ships, spec.ship_id, row, col, orient)) {
          ships.set(spec.ship_id, {
            ship_id: spec.ship_id,
            length: spec.length,
            row,
            col,
            orientation: orient,
            hits: new Set(),
          });
          placed = true;
          break;
        }
      }
      if (!placed) {
        okAll = false;
        break;
      }
    }
    if (okAll && ships.size === FLEET_SPEC.length) return ships;
  }
  return new Map();
}

function chooseAiTarget(
  shots: Map<string, CellShotState>,
  remainingLengths: number[],
  difficulty: Difficulty
): [number, number] {
  const untargeted: [number, number][] = [];
  const activeHits: [number, number][] = [];
  const hitSet = new Set<string>();

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const st = shots.get(keyOf(r, c)) ?? "unknown";
      if (st === "unknown") untargeted.push([r, c]);
      if (st === "hit") {
        activeHits.push([r, c]);
        hitSet.add(keyOf(r, c));
      }
    }
  }
  if (untargeted.length === 0) return [0, 0];

  if (difficulty === "easy") {
    return untargeted[Math.floor(Math.random() * untargeted.length)]!;
  }

  if (activeHits.length > 0) {
    const lineCandidates: [number, number][] = [];
    for (const [r, c] of activeHits) {
      if (hitSet.has(keyOf(r - 1, c)) || hitSet.has(keyOf(r + 1, c))) {
        for (const nr of [r - 1, r + 1]) {
          if (nr >= 0 && nr < BOARD_SIZE && (shots.get(keyOf(nr, c)) ?? "unknown") === "unknown") {
            lineCandidates.push([nr, c]);
          }
        }
      }
      if (hitSet.has(keyOf(r, c - 1)) || hitSet.has(keyOf(r, c + 1))) {
        for (const nc of [c - 1, c + 1]) {
          if (nc >= 0 && nc < BOARD_SIZE && (shots.get(keyOf(r, nc)) ?? "unknown") === "unknown") {
            lineCandidates.push([r, nc]);
          }
        }
      }
    }
    if (lineCandidates.length > 0) {
      return lineCandidates[Math.floor(Math.random() * lineCandidates.length)]!;
    }

    const adj: [number, number][] = [];
    for (const [r, c] of activeHits) {
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const) {
        const nr = r + dr;
        const nc = c + dc;
        if (
          nr >= 0 &&
          nr < BOARD_SIZE &&
          nc >= 0 &&
          nc < BOARD_SIZE &&
          (shots.get(keyOf(nr, nc)) ?? "unknown") === "unknown"
        ) {
          adj.push([nr, nc]);
        }
      }
    }
    if (adj.length > 0 && difficulty === "medium") {
      return adj[Math.floor(Math.random() * adj.length)]!;
    }
  }

  if (difficulty === "medium") {
    const parity = untargeted.filter(([r, c]) => (r + c) % 2 === 0);
    const pool = parity.length > 0 ? parity : untargeted;
    return pool[Math.floor(Math.random() * pool.length)]!;
  }

  // Hard: probability density heat-map
  const scores = new Map<string, number>();
  for (const [r, c] of untargeted) scores.set(keyOf(r, c), 0);
  const lengths = remainingLengths.length > 0 ? remainingLengths : [2];

  for (const len of lengths) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        for (const [dr, dc] of [
          [0, 1],
          [1, 0],
        ] as const) {
          const er = r + dr * (len - 1);
          const ec = c + dc * (len - 1);
          if (er >= BOARD_SIZE || ec >= BOARD_SIZE) continue;
          const seg: [number, number][] = [];
          let blocked = false;
          let overlapHits = 0;
          for (let i = 0; i < len; i++) {
            const sr = r + dr * i;
            const sc = c + dc * i;
            const st = shots.get(keyOf(sr, sc)) ?? "unknown";
            if (st === "miss" || st === "sunk") {
              blocked = true;
              break;
            }
            if (st === "hit") overlapHits++;
            seg.push([sr, sc]);
          }
          if (blocked) continue;
          const weight = 1 + overlapHits * 25;
          for (const [sr, sc] of seg) {
            const k = keyOf(sr, sc);
            const cur = scores.get(k);
            if (cur !== undefined) scores.set(k, cur + weight);
          }
        }
      }
    }
  }

  let bestScore = -1;
  let bestCells: [number, number][] = [];
  for (const [r, c] of untargeted) {
    const sc = scores.get(keyOf(r, c)) ?? 0;
    if (sc > bestScore) {
      bestScore = sc;
      bestCells = [[r, c]];
    } else if (sc === bestScore) {
      bestCells.push([r, c]);
    }
  }
  return bestCells[Math.floor(Math.random() * bestCells.length)]!;
}

export interface OfflineCallbacks {
  onState: (state: MatchState) => void;
  onChat: (msg: ChatMessage) => void;
  onTyping: (botName: string | null) => void;
  onAiStatus: (status: "coop_ai" | "offline") => void;
  onMatchFinished: (didWin: boolean, score: number, shipsSunk: number, shots: number, hits: number) => void;
}

export class OfflineBattleshipEngine {
  private phase: GamePhase = "placement";
  private matchNumber = 0;
  private turnSeq = 0;
  private humanId: string;
  private humanName: string;
  private humanAvatar: string;
  private botId = "bot_admiral";
  private persona: OfflinePersona;
  private settings: BotSettings;
  private language: Language;
  private callbacks: OfflineCallbacks;

  private humanShips = new Map<ShipId, OfflineShip>();
  private botShips = new Map<ShipId, OfflineShip>();
  private humanReady = false;
  private botReady = false;
  private humanShots = new Map<string, "hit" | "miss">();
  private botShots = new Map<string, "hit" | "miss">();
  private humanShotsTaken = 0;
  private humanHitsLanded = 0;
  private botShotsTaken = 0;
  private botHitsLanded = 0;

  private currentTurnId: string | null = null;
  private winnerId: string | null = null;
  private lastShot: LastShotView | null = null;
  private battleLog: string[] = [];
  private chatHistory: Array<{ role: "user" | "assistant"; content: string }> = [];
  private timers: number[] = [];
  private destroyed = false;
  private thinkingBot = false;

  constructor(
    private readonly roomId: string,
    playerId: string,
    playerName: string,
    playerAvatar: string,
    settings: BotSettings,
    language: Language,
    callbacks: OfflineCallbacks
  ) {
    this.humanId = playerId;
    this.humanName = playerName;
    this.humanAvatar = playerAvatar;
    this.settings = { ...settings };
    this.language = language;
    this.callbacks = callbacks;
    this.persona = ADMIRAL_PERSONAS[Math.floor(Math.random() * ADMIRAL_PERSONAS.length)]!;

    this.setupBotForPlacement();
    this.emitSystem(`${this.humanName} entered ${this.roomId}. Deploy your fleet!`);
    this.emitState();
  }

  destroy(): void {
    this.destroyed = true;
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }

  updateLanguage(lang: Language): void {
    this.language = lang;
  }

  updateSettings(settings: BotSettings): void {
    this.settings = { ...settings };
    this.emitState();
  }

  private setupBotForPlacement(): void {
    this.botShips = generateRandomFleet();
    this.botReady = true;
  }

  placeShip(shipId: ShipId, row: number, col: number, orientation: Orientation): void {
    if (this.phase !== "placement" || this.humanReady) return;
    if (!canPlaceShip(this.humanShips, shipId, row, col, orientation)) return;
    this.humanShips.set(shipId, {
      ship_id: shipId,
      length: FLEET_LENGTHS[shipId],
      row,
      col,
      orientation,
      hits: new Set(),
    });
    this.turnSeq++;
    this.emitState();
  }

  randomizeFleet(): void {
    if (this.phase !== "placement" || this.humanReady) return;
    this.humanShips = generateRandomFleet();
    this.turnSeq++;
    this.emitState();
  }

  clearFleet(): void {
    if (this.phase !== "placement" || this.humanReady) return;
    this.humanShips.clear();
    this.turnSeq++;
    this.emitState();
  }

  deployFleet(): void {
    if (this.phase !== "placement") return;
    if (this.humanShips.size !== FLEET_SPEC.length) return;
    this.humanReady = true;
    if (!this.botReady) this.setupBotForPlacement();
    this.phase = "battle";
    this.matchNumber++;
    this.currentTurnId = this.humanId;
    this.winnerId = null;
    this.lastShot = null;
    this.turnSeq++;
    this.battleLog.push(`Battle #${this.matchNumber} commenced!`);
    this.emitState();
  }

  fireShot(row: number, col: number): void {
    if (this.phase !== "battle" || this.currentTurnId !== this.humanId) return;
    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return;
    const k = keyOf(row, col);
    if (this.humanShots.has(k)) return;

    this.applyShot(this.humanId, this.humanName, this.humanShots, this.botShips, row, col, true);

    if (this.phase === "battle" && this.currentTurnId === this.botId) {
      this.scheduleBotTurn();
    }
  }

  rematch(): void {
    this.humanShips.clear();
    this.humanReady = false;
    this.humanShots.clear();
    this.humanShotsTaken = 0;
    this.humanHitsLanded = 0;
    this.botShots.clear();
    this.botShotsTaken = 0;
    this.botHitsLanded = 0;
    this.setupBotForPlacement();
    this.phase = "placement";
    this.currentTurnId = null;
    this.winnerId = null;
    this.lastShot = null;
    this.turnSeq++;
    this.battleLog.push("Fleets reset for a new engagement.");
    this.emitState();
  }

  sendChat(rawText: string): void {
    const text = rawText.trim();
    if (!text) return;
    const msg: ChatMessage = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: this.humanName,
      sender_id: this.humanId,
      is_bot: false,
      avatar: this.humanAvatar,
      text: text.slice(0, 220),
      timestamp: Date.now() / 1000,
      kind: "chat",
    };
    this.chatHistory = [
      ...this.chatHistory,
      { role: "user" as const, content: text },
    ].slice(-12);
    this.callbacks.onChat(msg);
    void this.requestAiChatReply(`Player ${this.humanName} radioed: "${text}"`);
  }

  private scheduleBotTurn(): void {
    this.thinkingBot = true;
    this.emitState();
    const tid = window.setTimeout(() => {
      if (this.destroyed || this.phase !== "battle" || this.currentTurnId !== this.botId) return;
      this.thinkingBot = false;

      const shotView = new Map<string, CellShotState>();
      const sunkCells = new Set<string>();
      for (const ship of this.humanShips.values()) {
        if (isShipSunk(ship)) {
          for (const [sr, sc] of shipCells(ship)) sunkCells.add(keyOf(sr, sc));
        }
      }
      for (const [k, res] of this.botShots.entries()) {
        shotView.set(k, sunkCells.has(k) ? "sunk" : res);
      }
      const remaining = Array.from(this.humanShips.values())
        .filter((s) => !isShipSunk(s))
        .map((s) => s.length);

      const [r, c] = chooseAiTarget(shotView, remaining, this.settings.bot_difficulty);
      this.applyShot(this.botId, this.persona.name, this.botShots, this.humanShips, r, c, false);
    }, 550);
    this.timers.push(tid);
  }

  private applyShot(
    shooterId: string,
    shooterName: string,
    shooterMap: Map<string, "hit" | "miss">,
    defenderShips: Map<ShipId, OfflineShip>,
    row: number,
    col: number,
    isHumanShooter: boolean
  ): void {
    let hitShip: OfflineShip | null = null;
    for (const ship of defenderShips.values()) {
      if (shipCells(ship).some(([sr, sc]) => sr === row && sc === col)) {
        hitShip = ship;
        break;
      }
    }

    if (isHumanShooter) this.humanShotsTaken++;
    else this.botShotsTaken++;

    let result: "hit" | "miss" = "miss";
    let sunkShip: ShipId | null = null;

    if (hitShip) {
      hitShip.hits.add(keyOf(row, col));
      shooterMap.set(keyOf(row, col), "hit");
      result = "hit";
      if (isHumanShooter) this.humanHitsLanded++;
      else this.botHitsLanded++;
      if (isShipSunk(hitShip)) {
        sunkShip = hitShip.ship_id;
        this.battleLog.push(`${shooterName} hit ${coordLabel(row, col)} — SUNK ${sunkShip}!`);
      } else {
        this.battleLog.push(`${shooterName} hit ${coordLabel(row, col)}!`);
      }
    } else {
      shooterMap.set(keyOf(row, col), "miss");
      this.battleLog.push(`${shooterName} fired at ${coordLabel(row, col)} — Miss.`);
    }

    this.lastShot = {
      shooter_id: shooterId,
      shooter_name: shooterName,
      row,
      col,
      coord: coordLabel(row, col),
      result,
      sunk_ship: sunkShip,
    };

    const allDefenderSunk = Array.from(defenderShips.values()).every((s) => isShipSunk(s));
    if (allDefenderSunk) {
      this.phase = "finished";
      this.winnerId = shooterId;
      this.currentTurnId = null;
      this.turnSeq++;
      this.emitState();

      const didWin = isHumanShooter;
      const score = this.computeHumanScore();
      const sunkByHuman = Array.from(this.botShips.values()).filter((s) => isShipSunk(s)).length;
      this.callbacks.onMatchFinished(
        didWin,
        score,
        sunkByHuman,
        this.humanShotsTaken,
        this.humanHitsLanded
      );
      void this.requestAiChatReply(
        didWin
          ? `The player ${this.humanName} won the Battleship match!`
          : `You won the Battleship match against ${this.humanName}!`
      );
      return;
    }

    this.currentTurnId = isHumanShooter ? this.botId : this.humanId;
    this.turnSeq++;
    this.emitState();

    if (sunkShip) {
      void this.requestAiChatReply(
        isHumanShooter
          ? `${this.humanName} just sank your ${sunkShip}!`
          : `You just sank ${this.humanName}'s ${sunkShip}!`
      );
    }
  }

  private computeHumanScore(): number {
    const sunkEnemy = Array.from(this.botShips.values()).filter((s) => isShipSunk(s)).length;
    const acc = this.humanShotsTaken > 0 ? this.humanHitsLanded / this.humanShotsTaken : 0;
    let base = sunkEnemy * 150 + this.humanHitsLanded * 25;
    if (this.winnerId === this.humanId) {
      const surviving = Array.from(this.humanShips.values()).reduce(
        (sum, s) => sum + (s.length - s.hits.size),
        0
      );
      base += 500 + surviving * 30 + Math.round(acc * 200);
    }
    return Math.max(0, base);
  }

  private async requestAiChatReply(prompt: string): Promise<void> {
    if (this.destroyed) return;
    this.callbacks.onTyping(this.persona.name);
    let reply = "";
    try {
      const res = await COOP.ai.chat({
        model: "0.6B",
        system_prompt: `You are ${this.persona.name}, a ${this.persona.style} in Battleship Arena. Reply in one brief tactical radio sentence (under 18 words). Never output coordinates.`,
        prompt_prefix: `[Match #${this.matchNumber}, Phase: ${this.phase}] `,
        prompt,
        history: this.chatHistory,
        restrictions: {
          language: this.language,
          max_tokens: 64,
          max_chars: 180,
          temperature: 0.7,
        },
      });
      if (res.ok && res.reply && res.reply.trim()) {
        this.callbacks.onAiStatus("coop_ai");
        reply = res.reply.trim();
      }
    } catch {
      // Fallback below
    }

    if (this.destroyed) return;
    this.callbacks.onTyping(null);

    if (!reply) {
      this.callbacks.onAiStatus("offline");
      const pool = this.persona.quips[this.language] ?? this.persona.quips.en;
      reply = pool[Math.floor(Math.random() * pool.length)]!;
    }

    this.chatHistory = [
      ...this.chatHistory,
      { role: "assistant" as const, content: reply },
    ].slice(-12);
    this.callbacks.onChat({
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: this.persona.name,
      sender_id: this.botId,
      is_bot: true,
      avatar: this.persona.avatar,
      text: reply,
      timestamp: Date.now() / 1000,
      kind: "chat",
    });
  }

  private emitSystem(text: string): void {
    this.callbacks.onChat({
      id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: "Command",
      sender_id: "system",
      is_bot: false,
      avatar: "#64748b",
      text,
      timestamp: Date.now() / 1000,
      kind: "system",
    });
  }

  private buildGrid(
    targetShips: Map<ShipId, OfflineShip>,
    incomingShots: Map<string, "hit" | "miss">
  ): CellShotState[][] {
    const grid: CellShotState[][] = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => "unknown" as CellShotState)
    );
    const sunkSet = new Set<string>();
    for (const ship of targetShips.values()) {
      if (isShipSunk(ship)) {
        for (const [sr, sc] of shipCells(ship)) sunkSet.add(keyOf(sr, sc));
      }
    }
    for (const [k, res] of incomingShots.entries()) {
      const [rStr, cStr] = k.split(",");
      const r = Number(rStr);
      const c = Number(cStr);
      grid[r]![c] = sunkSet.has(k) ? "sunk" : res;
    }
    for (const k of sunkSet) {
      const [rStr, cStr] = k.split(",");
      grid[Number(rStr)]![Number(cStr)] = "sunk";
    }
    return grid;
  }

  private buildShipsView(ships: Map<ShipId, OfflineShip>, reveal: boolean): ShipView[] {
    return FLEET_SPEC.map((spec) => {
      const s = ships.get(spec.ship_id);
      if (!s) {
        return {
          ship_id: spec.ship_id,
          length: spec.length,
          row: null,
          col: null,
          orientation: null,
          cells: [],
          hits: [],
          sunk: false,
        };
      }
      const sunk = isShipSunk(s);
      const show = reveal || sunk;
      return {
        ship_id: s.ship_id,
        length: s.length,
        row: show ? s.row : null,
        col: show ? s.col : null,
        orientation: show ? s.orientation : null,
        cells: show ? shipCells(s) : [],
        hits: Array.from(s.hits).map((k) => {
          const [r, c] = k.split(",").map(Number);
          return [r!, c!] as [number, number];
        }),
        sunk,
      };
    });
  }

  private emitState(): void {
    const humanAcc =
      this.humanShotsTaken > 0 ? Math.round((this.humanHitsLanded / this.humanShotsTaken) * 100) : 0;
    const botAcc =
      this.botShotsTaken > 0 ? Math.round((this.botHitsLanded / this.botShotsTaken) * 100) : 0;

    const humanBoard: PlayerBoardView = {
      player_id: this.humanId,
      name: this.humanName,
      avatar: this.humanAvatar,
      is_bot: false,
      persona: "",
      ready: this.humanReady,
      all_placed: this.humanShips.size === FLEET_SPEC.length,
      shots_taken: this.humanShotsTaken,
      hits_landed: this.humanHitsLanded,
      accuracy: humanAcc,
      ships_remaining:
        this.humanShips.size === FLEET_SPEC.length
          ? Array.from(this.humanShips.values()).filter((s) => !isShipSunk(s)).length
          : FLEET_SPEC.length,
      is_turn: this.phase === "battle" && this.currentTurnId === this.humanId,
      is_thinking: false,
      connected: true,
      ships: this.buildShipsView(this.humanShips, true),
      incoming_grid: this.buildGrid(this.humanShips, this.botShots),
      score: this.phase === "finished" ? this.computeHumanScore() : 0,
    };

    const botBoard: PlayerBoardView = {
      player_id: this.botId,
      name: this.persona.name,
      avatar: this.persona.avatar,
      is_bot: true,
      persona: this.persona.style,
      ready: this.botReady,
      all_placed: true,
      shots_taken: this.botShotsTaken,
      hits_landed: this.botHitsLanded,
      accuracy: botAcc,
      ships_remaining: Array.from(this.botShips.values()).filter((s) => !isShipSunk(s)).length,
      is_turn: this.phase === "battle" && this.currentTurnId === this.botId,
      is_thinking: this.thinkingBot,
      connected: true,
      ships: this.buildShipsView(this.botShips, this.phase === "finished"),
      incoming_grid: this.buildGrid(this.botShips, this.humanShots),
      score: 0,
    };

    this.callbacks.onState({
      match_id: this.roomId,
      phase: this.phase,
      match_number: this.matchNumber,
      turn_seq: this.turnSeq,
      current_turn_player_id: this.currentTurnId,
      turn_seconds_left: null,
      winner_id: this.winnerId,
      last_shot: this.lastShot,
      players: [humanBoard, botBoard],
      battle_log: this.battleLog.slice(-30),
      fleet_spec: [...FLEET_SPEC],
    });
  }
}
