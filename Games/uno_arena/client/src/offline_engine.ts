import { COOP } from "./coop";
import type {
  ActionType,
  ActiveColor,
  BotSettings,
  CardValue,
  ChatMessage,
  Difficulty,
  GamePhase,
  Language,
  LegalActions,
  RoundWinnerView,
  SeatView,
  TableState,
  UnoCardView,
} from "./types";

const ACTIVE_COLORS: readonly ActiveColor[] = ["red", "yellow", "green", "blue"];
const NUMBER_VALUES: readonly CardValue[] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

interface OfflinePersona {
  name: string;
  avatar: string;
  style: string;
  aggression: number;
  unoAwareness: number;
  quips: string[];
}

const OFFLINE_PERSONAS: OfflinePersona[] = [
  {
    name: "Viper",
    avatar: "#ef4444",
    style: "competitive shark who loves Draw Twos",
    aggression: 0.85,
    unoAwareness: 0.88,
    quips: ["Hope you enjoy drawing cards!", "Switching colors—good luck!", "Watch that hand size!"],
  },
  {
    name: "Professor",
    avatar: "#3b82f6",
    style: "analytical strategist who tracks colors",
    aggression: 0.6,
    unoAwareness: 0.95,
    quips: ["Probability favors a color change here.", "Keep an eye on the discard pile.", "Optimal tempo."],
  },
  {
    name: "Lucky",
    avatar: "#10b981",
    style: "cheerful optimist who keeps the UNO table lively",
    aggression: 0.45,
    unoAwareness: 0.72,
    quips: ["What a wild turn!", "Nice play!", "My lucky color is coming up."],
  },
  {
    name: "Shadow",
    avatar: "#8b5cf6",
    style: "quiet tactician who saves Wild +4",
    aggression: 0.7,
    unoAwareness: 0.9,
    quips: ["Didn't see that Skip coming.", "Wait for my last card.", "Careful with that color."],
  },
  {
    name: "Tank",
    avatar: "#f59e0b",
    style: "steady player who clears action cards early",
    aggression: 0.55,
    unoAwareness: 0.8,
    quips: ["Clearing points off my hand.", "Solid table tonight.", "One card at a time."],
  },
  {
    name: "Nova",
    avatar: "#ec4899",
    style: "energetic wildcard who loves Reverse chains",
    aggression: 0.88,
    unoAwareness: 0.78,
    quips: ["Reverse! Back to you!", "All gas, no brakes!", "Too slow on that UNO call!"],
  },
  {
    name: "Ace",
    avatar: "#06b6d4",
    style: "composed balanced pro",
    aggression: 0.68,
    unoAwareness: 0.92,
    quips: ["Clean play.", "Let's see what color sticks.", "Good game so far."],
  },
];

function cardPoints(c: UnoCardView): number {
  if (c.value === "wild" || c.value === "wild4") return 50;
  if (c.value === "skip" || c.value === "reverse" || c.value === "draw2") return 20;
  return Number(c.value) || 0;
}

function cardShortCode(c: UnoCardView): string {
  const prefix: Record<UnoCardView["color"], string> = {
    red: "R",
    yellow: "Y",
    green: "G",
    blue: "B",
    wild: "W",
  };
  const suffixMap: Partial<Record<CardValue, string>> = {
    skip: "skip",
    reverse: "rev",
    draw2: "+2",
    wild: "",
    wild4: "+4",
  };
  return `${prefix[c.color]}${suffixMap[c.value] ?? c.value}`;
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function buildStandardDeck(): UnoCardView[] {
  const cards: UnoCardView[] = [];
  let idx = 0;
  for (const color of ACTIVE_COLORS) {
    cards.push({ id: `c${idx++}`, color, value: "0" });
    const doubles: readonly CardValue[] = [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "skip",
      "reverse",
      "draw2",
    ];
    for (const val of doubles) {
      cards.push({ id: `c${idx++}`, color, value: val });
      cards.push({ id: `c${idx++}`, color, value: val });
    }
  }
  for (let i = 0; i < 4; i += 1) {
    cards.push({ id: `c${idx++}`, color: "wild", value: "wild" });
  }
  for (let i = 0; i < 4; i += 1) {
    cards.push({ id: `c${idx++}`, color: "wild", value: "wild4" });
  }
  return shuffleInPlace(cards);
}

function dominantHandColor(
  hand: UnoCardView[],
  excludeId: string | null,
  fallback: ActiveColor
): ActiveColor {
  const counts: Record<ActiveColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  for (const c of hand) {
    if (c.id === excludeId || c.color === "wild") continue;
    counts[c.color] += 1;
  }
  let best = fallback;
  let bestCount = -1;
  for (const col of ACTIVE_COLORS) {
    if (counts[col] > bestCount) {
      bestCount = counts[col];
      best = col;
    }
  }
  return bestCount > 0 ? best : fallback;
}

interface InternalSeat {
  playerId: string;
  name: string;
  avatar: string;
  isBot: boolean;
  persona: OfflinePersona | null;
  seatIndex: number;
  score: number;
  hand: UnoCardView[];
  unoCalled: boolean;
  unoVulnerable: boolean;
  lastAction: string;
}

export interface OfflineListeners {
  onState: (state: TableState) => void;
  onChat: (msg: ChatMessage) => void;
  onTyping: (botName: string | null) => void;
  onAiStatus?: (status: "coop_ai" | "fallback", backend?: string) => void;
  onRoundFinished?: (
    didWin: boolean,
    pointsGained: number,
    totalScore: number,
    calledUnoThisRound: boolean
  ) => void;
}

export class OfflineUnoEngine {
  private readonly maxSeats = 8;
  private readonly targetScore = 500;
  private seats: (InternalSeat | null)[] = Array(8).fill(null);
  private phase: GamePhase = "waiting";
  private roundNumber = 0;
  private turnSeq = 0;
  private direction: 1 | -1 = 1;
  private activeColor: ActiveColor = "red";
  private discardPile: UnoCardView[] = [];
  private deck: UnoCardView[] = [];
  private starterSeat: number | null = null;
  private currentTurnSeat: number | null = null;
  private drawnCardId: string | null = null;
  private roundWinner: RoundWinnerView | null = null;
  private actionLog: string[] = [];
  private chatHistory: ChatMessage[] = [];
  private settings: BotSettings;
  private humanId = "human_local";
  private humanCalledUnoThisRound = false;
  private thinkingBotId: string | null = null;
  private botTimer: number | null = null;
  private autoDealTimer: number | null = null;
  private coopPollTimer: number | null = null;
  private seenBusIds = new Set<string>();
  private stopped = false;
  private language: Language = "en";

  constructor(
    private readonly roomId: string,
    playerName: string,
    playerAvatar: string,
    initialSettings: BotSettings,
    initialLanguage: Language,
    private readonly listeners: OfflineListeners
  ) {
    this.language = initialLanguage;
    this.settings = { ...initialSettings };
    this.seats[0] = {
      playerId: this.humanId,
      name: playerName,
      avatar: playerAvatar || "#38bdf8",
      isBot: false,
      persona: null,
      seatIndex: 0,
      score: 0,
      hand: [],
      unoCalled: false,
      unoVulnerable: false,
      lastAction: "",
    };
    this.syncBots();
    this.pushSystem(
      COOP.isInIframe()
        ? "CO-OP UNO table ready (0.6B AI & encrypted stats active)."
        : "Standalone browser mode active (launch run.bat for host 0.6B LLM & LAN)."
    );
    this.startRound();
    this.startCoopBusPoll();
  }

  setLanguage(lang: Language): void {
    this.language = lang;
  }

  destroy(): void {
    this.stopped = true;
    if (this.botTimer !== null) window.clearTimeout(this.botTimer);
    if (this.autoDealTimer !== null) window.clearTimeout(this.autoDealTimer);
    if (this.coopPollTimer !== null) window.clearInterval(this.coopPollTimer);
  }

  getPlayerId(): string {
    return this.humanId;
  }

  getChatHistory(): ChatMessage[] {
    return [...this.chatHistory];
  }

  getState(): TableState {
    return this.serialize();
  }

  updateSettings(partial: Partial<BotSettings>): void {
    if (partial.bots_enabled !== undefined) this.settings.bots_enabled = partial.bots_enabled;
    if (partial.bot_count !== undefined) {
      this.settings.bot_count = Math.max(0, Math.min(7, partial.bot_count));
    }
    if (partial.bot_difficulty !== undefined) this.settings.bot_difficulty = partial.bot_difficulty;
    this.syncBots();
    if (this.phase === "waiting" && this.canStartRound()) {
      this.startRound();
    } else {
      this.emitState();
    }
  }

  startNextRound(): void {
    if (this.phase === "playing") return;
    this.startRound();
  }

  applyHumanAction(
    action: ActionType,
    opts?: { cardId?: string; chosenColor?: ActiveColor; targetId?: string }
  ): void {
    if (!this.applyAction(this.humanId, action, opts)) return;
    this.emitState();
    this.scheduleNext();
  }

  sendChat(text: string): void {
    const cleaned = text.trim().slice(0, 220);
    if (!cleaned) return;
    const me = this.seats[0];
    if (!me) return;
    const msgId = `hum_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.seenBusIds.add(msgId);
    this.pushChat({
      id: msgId,
      sender: me.name,
      sender_id: me.playerId,
      is_bot: false,
      avatar: me.avatar,
      text: cleaned,
      timestamp: Date.now() / 1000,
      kind: "chat",
    });
    if (COOP.isInIframe()) {
      COOP.send({ kind: "chat", id: msgId, text: cleaned });
    }
    void this.maybeBotChatReply(cleaned);
  }

  private startCoopBusPoll(): void {
    if (!COOP.isInIframe()) return;
    this.coopPollTimer = window.setInterval(() => {
      if (this.stopped) return;
      void COOP.pollMessages().then((msgs) => {
        for (const raw of msgs) {
          if (raw.game !== "uno_arena" || raw.lobby !== this.roomId) continue;
          const id = typeof raw.id === "string" ? raw.id : "";
          const sender = typeof raw.sender === "string" ? raw.sender : "";
          const text = typeof raw.text === "string" ? raw.text.trim() : "";
          if (!id || !text || this.seenBusIds.has(id)) continue;
          if (sender === this.seats[0]?.name) continue;
          this.seenBusIds.add(id);
          this.pushChat({
            id,
            sender: sender || "Peer",
            sender_id: `coop_${sender}`,
            is_bot: false,
            avatar: "#38bdf8",
            text: text.slice(0, 220),
            timestamp: Date.now() / 1000,
            kind: "chat",
          });
        }
      });
    }, 2200);
  }

  private async maybeBotChatReply(userText: string): Promise<void> {
    const bots = this.seats.filter((s): s is InternalSeat => Boolean(s && s.isBot));
    if (bots.length === 0) return;
    const lowered = userText.toLowerCase();
    const mentioned = bots.find((b) => lowered.includes(b.name.toLowerCase()));
    const target = mentioned ?? bots[Math.floor(Math.random() * bots.length)]!;
    const persona = target.persona ?? OFFLINE_PERSONAS[0]!;

    this.listeners.onTyping(target.name);
    let reply = "";
    if (COOP.isInIframe()) {
      const top = this.discardPile[this.discardPile.length - 1];
      const history = this.chatHistory
        .filter((m) => m.kind === "chat")
        .slice(-5)
        .map((m) => ({
          role: (m.sender_id === target.playerId ? "assistant" : "user") as "user" | "assistant",
          content: `${m.sender}: ${m.text}`,
        }));
      const res = await COOP.ai.chat({
        model: "0.6B",
        system_prompt: `You are ${persona.name}, a ${persona.style} at a friendly UNO table. Reply with ONE short natural sentence in ${this.language.toUpperCase()} (max 18 words).`,
        prompt_prefix: `[UNO Arena | Round #${this.roundNumber} | Top: ${top ? cardShortCode(top) : "None"} | Color: ${this.activeColor}] `,
        prompt: `${this.seats[0]?.name ?? "Player"} said: "${userText}"`,
        history,
        restrictions: {
          language: this.language,
          max_tokens: 48,
          max_chars: 140,
          temperature: 0.72,
          forbidden_words: target.hand.map(cardShortCode),
        },
      });
      if (this.stopped) return;
      if (res.ok && typeof res.reply === "string" && res.reply.trim()) {
        this.listeners.onAiStatus?.("coop_ai", res.backend);
        reply = res.reply.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim().slice(0, 140);
      }
    }
    if (!reply) {
      reply = persona.quips[Math.floor(Math.random() * persona.quips.length)] ?? "Nice play!";
    }
    window.setTimeout(() => {
      if (this.stopped) return;
      this.listeners.onTyping(null);
      this.pushChat({
        id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        sender: target.name,
        sender_id: target.playerId,
        is_bot: true,
        avatar: target.avatar,
        text: reply,
        timestamp: Date.now() / 1000,
        kind: "chat",
      });
    }, 350);
  }

  private syncBots(): void {
    const targetBots = this.settings.bots_enabled ? Math.min(7, this.settings.bot_count) : 0;
    const currentBots = this.seats.filter((s): s is InternalSeat => Boolean(s && s.isBot));

    if (currentBots.length > targetBots) {
      let excess = currentBots.length - targetBots;
      for (let i = currentBots.length - 1; i >= 0 && excess > 0; i -= 1) {
        const b = currentBots[i]!;
        if (this.phase !== "playing" || b.seatIndex !== this.currentTurnSeat) {
          this.seats[b.seatIndex] = null;
          excess -= 1;
        }
      }
    } else if (currentBots.length < targetBots) {
      let needed = targetBots - currentBots.length;
      const used = new Set(this.seats.filter((s): s is InternalSeat => Boolean(s)).map((s) => s.name));
      for (const persona of OFFLINE_PERSONAS) {
        if (needed <= 0) break;
        if (used.has(persona.name)) continue;
        const freeIdx = this.seats.findIndex((s) => s === null);
        if (freeIdx === -1) break;
        this.seats[freeIdx] = {
          playerId: `bot_${persona.name.toLowerCase()}`,
          name: persona.name,
          avatar: persona.avatar,
          isBot: true,
          persona,
          seatIndex: freeIdx,
          score: 0,
          hand: [],
          unoCalled: false,
          unoVulnerable: false,
          lastAction: "",
        };
        used.add(persona.name);
        needed -= 1;
      }
    }
  }

  private orderedSeatIndices(): number[] {
    const indices: number[] = [];
    for (let i = 0; i < this.maxSeats; i += 1) {
      if (this.seats[i] !== null) indices.push(i);
    }
    return indices;
  }

  private stepSeat(fromSeat: number, steps = 1): number | null {
    const occupied = this.orderedSeatIndices();
    if (occupied.length === 0) return null;
    const pos = occupied.indexOf(fromSeat);
    if (pos === -1) return occupied[0]!;
    const len = occupied.length;
    const nxt = (((pos + steps * this.direction) % len) + len) % len;
    return occupied[nxt]!;
  }

  private drawOne(): UnoCardView | null {
    if (this.deck.length === 0) {
      if (this.discardPile.length > 1) {
        const top = this.discardPile.pop()!;
        const recycled = [...this.discardPile];
        this.discardPile = [top];
        this.deck = shuffleInPlace(recycled);
      } else {
        return null;
      }
    }
    return this.deck.pop() ?? null;
  }

  private canStartRound(): boolean {
    return this.orderedSeatIndices().length >= 2;
  }

  private startRound(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.autoDealTimer !== null) {
      window.clearTimeout(this.autoDealTimer);
      this.autoDealTimer = null;
    }
    this.syncBots();
    const occupied = this.orderedSeatIndices();
    if (occupied.length < 2) {
      this.phase = "waiting";
      this.currentTurnSeat = null;
      this.emitState();
      return;
    }

    this.roundNumber += 1;
    this.turnSeq += 1;
    this.direction = 1;
    this.drawnCardId = null;
    this.roundWinner = null;
    this.humanCalledUnoThisRound = false;
    this.discardPile = [];
    this.deck = buildStandardDeck();

    if (this.seats.some((s) => s !== null && s.score >= this.targetScore)) {
      for (const s of this.seats) {
        if (s) s.score = 0;
      }
    }

    for (const s of this.seats) {
      if (!s) continue;
      s.hand = [];
      s.unoCalled = false;
      s.unoVulnerable = false;
      s.lastAction = "";
    }

    for (let r = 0; r < 7; r += 1) {
      for (const idx of occupied) {
        const c = this.drawOne();
        if (c) this.seats[idx]!.hand.push(c);
      }
    }

    const rejected: UnoCardView[] = [];
    let starter: UnoCardView | null = null;
    while (this.deck.length > 0) {
      const cand = this.drawOne();
      if (!cand) break;
      if (cand.color !== "wild" && NUMBER_VALUES.includes(cand.value)) {
        starter = cand;
        break;
      }
      rejected.push(cand);
    }
    if (rejected.length > 0) {
      this.deck.push(...rejected);
      shuffleInPlace(this.deck);
    }
    if (!starter) {
      starter = this.drawOne() ?? { id: "fallback", color: "red", value: "0" };
    }

    this.discardPile = [starter];
    this.activeColor = starter.color !== "wild" ? starter.color : "red";

    if (this.starterSeat === null || !occupied.includes(this.starterSeat)) {
      this.starterSeat = occupied[0]!;
    } else {
      this.starterSeat = this.stepSeat(this.starterSeat, 1);
    }

    this.currentTurnSeat = this.starterSeat;
    this.phase = "playing";
    const firstActor = this.currentTurnSeat !== null ? this.seats[this.currentTurnSeat] : null;
    this.log(
      `--- Round #${this.roundNumber} | Starter: ${cardShortCode(starter)} | ${firstActor?.name ?? ""} goes first ---`
    );
    this.emitState();
    this.scheduleNext();
  }

  private isCardPlayable(seat: InternalSeat, card: UnoCardView): boolean {
    const top = this.discardPile[this.discardPile.length - 1];
    if (!top) return false;
    if (this.drawnCardId !== null && card.id !== this.drawnCardId) return false;
    if (card.color === "wild") {
      if (card.value === "wild4") {
        return !seat.hand.some((c) => c.color === this.activeColor);
      }
      return true;
    }
    return card.color === this.activeColor || card.value === top.value;
  }

  private getLegalActions(playerId: string): LegalActions | null {
    if (this.phase !== "playing") return null;
    const seat = this.seats.find((s) => s?.playerId === playerId);
    if (!seat) return null;

    const isMyTurn = this.currentTurnSeat === seat.seatIndex;
    const playableIds = isMyTurn
      ? seat.hand.filter((c) => this.isCardPlayable(seat, c)).map((c) => c.id)
      : [];

    const catchableIds = this.seats
      .filter(
        (s): s is InternalSeat =>
          Boolean(s && s.playerId !== playerId && s.hand.length === 1 && s.unoVulnerable && !s.unoCalled)
      )
      .map((s) => s.playerId);

    const canCallUno =
      !seat.unoCalled &&
      ((isMyTurn && seat.hand.length === 2 && playableIds.length > 0) ||
        (seat.hand.length === 1 && seat.unoVulnerable));

    if (!isMyTurn && !canCallUno && catchableIds.length === 0) return null;

    return {
      playable_card_ids: playableIds,
      can_draw: isMyTurn && this.drawnCardId === null,
      can_pass: isMyTurn && this.drawnCardId !== null,
      can_call_uno: canCallUno,
      catchable_player_ids: catchableIds,
      drawn_card_id: isMyTurn ? this.drawnCardId : null,
    };
  }

  private clearOtherVulnerability(actorId: string): void {
    for (const s of this.seats) {
      if (s && s.playerId !== actorId) {
        s.unoVulnerable = false;
      }
    }
  }

  private applyAction(
    playerId: string,
    action: ActionType,
    opts?: { cardId?: string; chosenColor?: ActiveColor; targetId?: string }
  ): boolean {
    if (this.phase !== "playing") return false;
    const seat = this.seats.find((s) => s?.playerId === playerId);
    if (!seat) return false;

    if (action === "call_uno") {
      const playableNow =
        this.currentTurnSeat === seat.seatIndex &&
        seat.hand.length === 2 &&
        seat.hand.some((c) => this.isCardPlayable(seat, c));
      const vulnNow = seat.hand.length === 1 && seat.unoVulnerable;
      if (seat.unoCalled || (!playableNow && !vulnNow)) return false;
      seat.unoCalled = true;
      seat.unoVulnerable = false;
      seat.lastAction = "UNO!";
      if (seat.playerId === this.humanId) this.humanCalledUnoThisRound = true;
      this.log(`${seat.name} called UNO!`);
      return true;
    }

    if (action === "catch_uno") {
      const targetId = opts?.targetId;
      if (!targetId || targetId === playerId) return false;
      const target = this.seats.find((s) => s?.playerId === targetId);
      if (!target || target.hand.length !== 1 || !target.unoVulnerable || target.unoCalled) return false;
      for (let i = 0; i < 2; i += 1) {
        const c = this.drawOne();
        if (c) target.hand.push(c);
      }
      target.unoVulnerable = false;
      target.unoCalled = false;
      target.lastAction = "Caught +2";
      this.log(`${seat.name} caught ${target.name}! (+2 cards)`);
      return true;
    }

    if (this.currentTurnSeat !== seat.seatIndex) return false;

    if (action === "draw") {
      if (this.drawnCardId !== null) return false;
      this.clearOtherVulnerability(playerId);
      const card = this.drawOne();
      if (!card) {
        seat.lastAction = "No cards";
        this.currentTurnSeat = this.stepSeat(seat.seatIndex, 1);
        this.turnSeq += 1;
        return true;
      }
      seat.hand.push(card);
      seat.unoCalled = false;
      seat.unoVulnerable = false;
      if (this.isCardPlayable(seat, card)) {
        this.drawnCardId = card.id;
        seat.lastAction = "Drew (Playable)";
        this.log(`${seat.name} drew a playable card.`);
      } else {
        seat.lastAction = "Drew 1";
        this.log(`${seat.name} drew 1 card.`);
        this.currentTurnSeat = this.stepSeat(seat.seatIndex, 1);
      }
      this.turnSeq += 1;
      return true;
    }

    if (action === "pass") {
      if (this.drawnCardId === null) return false;
      this.clearOtherVulnerability(playerId);
      this.drawnCardId = null;
      seat.lastAction = "Pass";
      this.log(`${seat.name} passed.`);
      this.currentTurnSeat = this.stepSeat(seat.seatIndex, 1);
      this.turnSeq += 1;
      return true;
    }

    if (action === "play") {
      const cardIdx = seat.hand.findIndex((c) => c.id === opts?.cardId);
      if (cardIdx === -1) return false;
      const card = seat.hand[cardIdx]!;
      if (!this.isCardPlayable(seat, card)) return false;
      if (card.color === "wild" && (!opts?.chosenColor || !ACTIVE_COLORS.includes(opts.chosenColor))) {
        return false;
      }

      this.clearOtherVulnerability(playerId);
      seat.hand.splice(cardIdx, 1);
      this.discardPile.push(card);
      this.drawnCardId = null;

      if (card.color === "wild") {
        this.activeColor = opts!.chosenColor!;
        seat.lastAction = `${cardShortCode(card)} → ${this.activeColor.toUpperCase()}`;
        this.log(`${seat.name} played ${cardShortCode(card)} (${this.activeColor}).`);
      } else {
        this.activeColor = card.color;
        seat.lastAction = cardShortCode(card);
        this.log(`${seat.name} played ${cardShortCode(card)}.`);
      }

      if (seat.hand.length === 1) {
        if (!seat.unoCalled) seat.unoVulnerable = true;
      } else {
        seat.unoCalled = false;
        seat.unoVulnerable = false;
      }

      if (seat.hand.length === 0) {
        let points = 0;
        for (const other of this.seats) {
          if (other && other.playerId !== seat.playerId) {
            for (const c of other.hand) points += cardPoints(c);
          }
        }
        seat.score += points;
        this.roundWinner = {
          player_id: seat.playerId,
          name: seat.name,
          points_gained: points,
          total_score: seat.score,
          match_won: seat.score >= this.targetScore,
        };
        this.phase = "round_over";
        this.currentTurnSeat = null;
        this.turnSeq += 1;
        this.log(`${seat.name} wins Round #${this.roundNumber} (+${points} pts)!`);
        this.pushSystem(`Round #${this.roundNumber}: ${seat.name} won +${points} pts (Total: ${seat.score} pts).`);
        const me = this.seats[0];
        if (me) {
          this.listeners.onRoundFinished?.(
            seat.playerId === me.playerId,
            seat.playerId === me.playerId ? points : 0,
            me.score,
            this.humanCalledUnoThisRound
          );
        }
        return true;
      }

      const activeCount = this.orderedSeatIndices().length;
      if (card.value === "skip") {
        const skipped = this.stepSeat(seat.seatIndex, 1);
        if (skipped !== null && this.seats[skipped]) this.seats[skipped]!.lastAction = "Skipped";
        this.currentTurnSeat = this.stepSeat(seat.seatIndex, 2);
      } else if (card.value === "reverse") {
        if (activeCount === 2) {
          const other = this.stepSeat(seat.seatIndex, 1);
          if (other !== null && this.seats[other]) this.seats[other]!.lastAction = "Skipped";
          this.currentTurnSeat = seat.seatIndex;
        } else {
          this.direction = this.direction === 1 ? -1 : 1;
          this.currentTurnSeat = this.stepSeat(seat.seatIndex, 1);
        }
      } else if (card.value === "draw2" || card.value === "wild4") {
        const drawCnt = card.value === "wild4" ? 4 : 2;
        const victimIdx = this.stepSeat(seat.seatIndex, 1);
        if (victimIdx !== null && this.seats[victimIdx]) {
          const victim = this.seats[victimIdx]!;
          for (let i = 0; i < drawCnt; i += 1) {
            const c = this.drawOne();
            if (c) victim.hand.push(c);
          }
          victim.unoCalled = false;
          victim.unoVulnerable = false;
          victim.lastAction = `+${drawCnt} Skipped`;
          this.log(`${victim.name} drew ${drawCnt} and was skipped.`);
        }
        this.currentTurnSeat = this.stepSeat(seat.seatIndex, 2);
      } else {
        this.currentTurnSeat = this.stepSeat(seat.seatIndex, 1);
      }

      this.turnSeq += 1;
      return true;
    }

    return false;
  }

  private scheduleNext(): void {
    if (this.stopped) return;
    if (this.phase === "round_over") {
      if (this.canStartRound() && this.autoDealTimer === null) {
        this.autoDealTimer = window.setTimeout(() => {
          this.autoDealTimer = null;
          if (!this.stopped && this.phase === "round_over" && this.canStartRound()) {
            this.startRound();
          }
        }, 4800);
      }
      return;
    }

    if (this.currentTurnSeat === null) return;
    const seat = this.seats[this.currentTurnSeat];
    if (!seat || !seat.isBot) return;

    const seq = this.turnSeq;
    this.thinkingBotId = seat.playerId;
    this.emitState();
    this.botTimer = window.setTimeout(() => {
      if (this.stopped || this.turnSeq !== seq) return;
      void this.executeBotTurn(seat, seq);
    }, 780);
  }

  private async executeBotTurn(seat: InternalSeat, expectedSeq: number): Promise<void> {
    const legal = this.getLegalActions(seat.playerId);
    if (!legal) {
      this.thinkingBotId = null;
      return;
    }

    const persona = seat.persona ?? OFFLINE_PERSONAS[0]!;
    const diff: Difficulty = this.settings.bot_difficulty;
    const playable = seat.hand.filter((c) => legal.playable_card_ids.includes(c.id));

    let chosenAction: "play" | "draw" | "pass" = legal.can_draw ? "draw" : "pass";
    let chosenCard: UnoCardView | null = null;
    let chosenColor: ActiveColor | undefined;

    const nextIdx = this.stepSeat(seat.seatIndex, 1);
    const nextCards = nextIdx !== null && this.seats[nextIdx] ? this.seats[nextIdx]!.hand.length : 7;

    if (playable.length > 0) {
      chosenAction = "play";
      if (diff === "easy" && playable.length > 1) {
        chosenCard = playable[Math.floor(Math.random() * playable.length)]!;
      } else {
        chosenCard = [...playable].sort((a, b) => {
          const scoreCard = (c: UnoCardView): number => {
            const nonWild = c.color !== "wild" ? 100 : 0;
            const atk = nextCards <= 2 && ["draw2", "skip", "reverse", "wild4"].includes(c.value) ? 45 : 0;
            return nonWild + atk + cardPoints(c);
          };
          return scoreCard(b) - scoreCard(a);
        })[0]!;
      }
      if (chosenCard.color === "wild") {
        chosenColor = dominantHandColor(seat.hand, chosenCard.id, this.activeColor);
      }
    }

    const unoProb = diff === "easy" ? 0.55 : diff === "medium" ? 0.85 : 0.98;
    let callUno = seat.hand.length === 2 && chosenAction === "play" && Math.random() < unoProb;
    let botChat = "";

    if (COOP.isInIframe()) {
      const top = this.discardPile[this.discardPile.length - 1];
      const playableDesc = playable.map((c) => `${c.id}:${cardShortCode(c)}`).join(", ") || "None";
      const chatHist = this.chatHistory
        .filter((m) => m.kind === "chat")
        .slice(-4)
        .map((m) => ({
          role: (m.sender_id === seat.playerId ? "assistant" : "user") as "user" | "assistant",
          content: `${m.sender}: ${m.text}`,
        }));

      const res = await COOP.ai.chat({
        model: "0.6B",
        system_prompt: `You are ${persona.name}, a ${persona.style} playing UNO (${diff}). Reply ONLY with valid JSON: {"action":"play|draw|pass","card_id":"<id or null>","color":"red|yellow|green|blue|null","call_uno":true|false,"chat":"<short witty line in ${this.language.toUpperCase()} or empty>"}.`,
        prompt_prefix: `[UNO Arena | Top: ${top ? cardShortCode(top) : "None"} | Color: ${this.activeColor}] `,
        prompt: `Hand(${seat.hand.length}): ${seat.hand.map((c) => `${c.id}:${cardShortCode(c)}`).join(", ")} | Playable: ${playableDesc} | CanDraw: ${legal.can_draw} | CanPass: ${legal.can_pass} | Suggested: ${chosenAction} ${chosenCard?.id ?? ""} ${chosenColor ?? ""}`,
        history: chatHist,
        restrictions: {
          language: this.language,
          max_tokens: 96,
          max_chars: 240,
          temperature: diff === "easy" ? 0.65 : diff === "hard" ? 0.2 : 0.35,
          json_only: true,
          forbidden_words: seat.hand.map(cardShortCode),
        },
      });

      if (this.stopped || this.turnSeq !== expectedSeq) return;
      if (res.ok && typeof res.reply === "string") {
        this.listeners.onAiStatus?.("coop_ai", res.backend);
        const cleaned = res.reply.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim();
        const match = cleaned.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]) as {
              action?: unknown;
              card_id?: unknown;
              color?: unknown;
              call_uno?: unknown;
              chat?: unknown;
            };
            const rawAct = String(parsed.action ?? "").toLowerCase().trim();
            if (rawAct === "draw" && legal.can_draw) {
              chosenAction = "draw";
              chosenCard = null;
              chosenColor = undefined;
            } else if (rawAct === "pass" && legal.can_pass) {
              chosenAction = "pass";
              chosenCard = null;
              chosenColor = undefined;
            } else if (rawAct === "play") {
              const cid = String(parsed.card_id ?? "").trim();
              const found = playable.find((c) => c.id === cid || cardShortCode(c).toLowerCase() === cid.toLowerCase());
              if (found) {
                chosenAction = "play";
                chosenCard = found;
                if (found.color === "wild") {
                  const col = String(parsed.color ?? "").toLowerCase().trim() as ActiveColor;
                  chosenColor = ACTIVE_COLORS.includes(col)
                    ? col
                    : dominantHandColor(seat.hand, found.id, this.activeColor);
                } else {
                  chosenColor = undefined;
                }
                if (seat.hand.length === 2 && typeof parsed.call_uno === "boolean") {
                  callUno = parsed.call_uno;
                }
              }
            }
            if (typeof parsed.chat === "string") {
              botChat = parsed.chat.trim().slice(0, 120);
            }
          } catch {
            // Keep heuristic fallback
          }
        }
      }
    }

    if (this.stopped || this.turnSeq !== expectedSeq) return;
    this.thinkingBotId = null;

    if (chosenAction === "play" && chosenCard) {
      if (callUno) this.applyAction(seat.playerId, "call_uno");
      this.applyAction(seat.playerId, "play", { cardId: chosenCard.id, chosenColor });
    } else {
      this.applyAction(seat.playerId, chosenAction);
    }

    if (botChat) {
      this.pushChat({
        id: `botturn_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        sender: seat.name,
        sender_id: seat.playerId,
        is_bot: true,
        avatar: seat.avatar,
        text: botChat,
        timestamp: Date.now() / 1000,
        kind: "chat",
      });
    }
    this.emitState();
    this.scheduleNext();
  }

  private log(text: string): void {
    this.actionLog.push(text);
    if (this.actionLog.length > 50) this.actionLog.shift();
  }

  private pushChat(msg: ChatMessage): void {
    this.chatHistory.push(msg);
    if (this.chatHistory.length > 100) this.chatHistory.shift();
    this.listeners.onChat(msg);
  }

  private pushSystem(text: string): void {
    this.pushChat({
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: "Dealer",
      sender_id: "system",
      is_bot: false,
      avatar: "#d4af37",
      text,
      timestamp: Date.now() / 1000,
      kind: "system",
    });
  }

  private emitState(): void {
    this.listeners.onState(this.serialize());
  }

  private serialize(): TableState {
    const seatsOut: SeatView[] = [];
    for (const s of this.seats) {
      if (!s) continue;
      const reveal = s.playerId === this.humanId || this.phase === "round_over";
      seatsOut.push({
        player_id: s.playerId,
        name: s.name,
        avatar: s.avatar,
        is_bot: s.isBot,
        persona: s.persona?.style ?? "",
        seat_index: s.seatIndex,
        score: s.score,
        card_count: s.hand.length,
        hand: reveal ? [...s.hand] : [],
        uno_called: s.unoCalled,
        uno_vulnerable: s.unoVulnerable,
        last_action: s.lastAction,
        connected: true,
        is_turn: s.seatIndex === this.currentTurnSeat,
        is_thinking: s.playerId === this.thinkingBotId,
      });
    }

    const turnSeat = this.currentTurnSeat !== null ? this.seats[this.currentTurnSeat] : null;
    const top = this.discardPile[this.discardPile.length - 1] ?? null;

    return {
      table_id: this.roomId,
      max_seats: this.maxSeats,
      target_score: this.targetScore,
      phase: this.phase,
      round_number: this.roundNumber,
      turn_seq: this.turnSeq,
      direction: this.direction,
      active_color: this.activeColor,
      top_discard: top,
      draw_pile_count: this.deck.length,
      current_turn_seat: this.currentTurnSeat,
      current_turn_player_id: turnSeat?.playerId ?? null,
      turn_seconds_left: null,
      seats: seatsOut,
      legal_actions: this.getLegalActions(this.humanId),
      round_winner: this.roundWinner,
      can_start_round: this.canStartRound(),
      action_log: [...this.actionLog],
      settings: { ...this.settings },
    };
  }
}
