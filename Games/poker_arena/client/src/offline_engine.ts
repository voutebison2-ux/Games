import { COOP } from "./coop";
import type {
  ActionType,
  BotSettings,
  ChatMessage,
  Difficulty,
  GamePhase,
  Language,
  LegalActions,
  SeatView,
  SidePotView,
  TableState,
  WinnerView,
} from "./types";

type Suit = "s" | "h" | "d" | "c";
const SUITS: readonly Suit[] = ["s", "h", "d", "c"];
const RANK_CHAR: Record<number, string> = {
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "T",
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};
const RANK_NAME: Record<number, string> = {
  2: "Two",
  3: "Three",
  4: "Four",
  5: "Five",
  6: "Six",
  7: "Seven",
  8: "Eight",
  9: "Nine",
  10: "Ten",
  11: "Jack",
  12: "Queen",
  13: "King",
  14: "Ace",
};
const RANK_PLURAL: Record<number, string> = {
  2: "Twos",
  3: "Threes",
  4: "Fours",
  5: "Fives",
  6: "Sixes",
  7: "Sevens",
  8: "Eights",
  9: "Nines",
  10: "Tens",
  11: "Jacks",
  12: "Queens",
  13: "Kings",
  14: "Aces",
};

interface Card {
  rank: number;
  suit: Suit;
}

interface EvalResult {
  tuple: number[];
  category: number;
  name: string;
  bestFive: Card[];
}

interface OfflinePersona {
  name: string;
  avatar: string;
  style: string;
  aggression: number;
  tightness: number;
  bluffFreq: number;
  trapFreq: number;
  quips: Record<Language, string[]>;
  raiseQuips: Record<Language, string[]>;
}

const OFFLINE_PERSONAS: OfflinePersona[] = [
  {
    name: "Viper",
    avatar: "#ef4444",
    style: "loose-aggressive shark",
    aggression: 0.82,
    tightness: 0.35,
    bluffFreq: 0.28,
    trapFreq: 0.08,
    quips: {
      en: ["Hope you brought extra chips.", "Too cheap to fold?", "Pressure makes diamonds."],
      fr: ["J'espère que tu as des jetons en réserve.", "Trop radin pour coucher ?", "La pression crée des diamants."],
      de: ["Hoffentlich hast du genug Chips dabei.", "Zu geizig zum Passen?", "Druck macht Diamanten."],
    },
    raiseQuips: {
      en: ["Time to turn up the heat!", "Pay to see the next card."],
      fr: ["On augmente la température !", "Paye pour voir la suite."],
      de: ["Zeit, den Druck zu erhöhen!", "Zahl, wenn du sehen willst."],
    },
  },
  {
    name: "Professor",
    avatar: "#3b82f6",
    style: "tight-analytical math shark",
    aggression: 0.55,
    tightness: 0.72,
    bluffFreq: 0.1,
    trapFreq: 0.12,
    quips: {
      en: ["Pot odds govern this call.", "Interesting sizing.", "Patience beats impulse."],
      fr: ["Les cotes du pot dictent ce choix.", "Mise intéressante.", "La patience bat l'impulsion."],
      de: ["Die Pot Odds entscheiden hier.", "Interessante Einsatzgröße.", "Geduld schlägt Impuls."],
    },
    raiseQuips: {
      en: ["Expected value demands a raise.", "Mathematically, this is optimal."],
      fr: ["L'espérance mathématique exige une relance.", "C'est optimal."],
      de: ["Der Erwartungswert verlangt eine Erhöhung.", "Mathematisch optimal."],
    },
  },
  {
    name: "Lucky",
    avatar: "#10b981",
    style: "cheerful draw-chaser",
    aggression: 0.45,
    tightness: 0.28,
    bluffFreq: 0.15,
    trapFreq: 0.05,
    quips: {
      en: ["Good feeling about this river!", "Nice hand!", "Always fun at this table."],
      fr: ["Je sens bien cette rivière !", "Jolie main !", "Super ambiance ici."],
      de: ["Habe ein gutes Gefühl beim River!", "Schöne Hand!", "Immer lustig hier."],
    },
    raiseQuips: {
      en: ["Feeling lucky—let's go!", "One time, dealer!"],
      fr: ["Je me sens chanceux, allons-y !", "Allez croupier !"],
      de: ["Ich fühl das Glück—los!", "Einmal bitte, Dealer!"],
    },
  },
  {
    name: "Shadow",
    avatar: "#8b5cf6",
    style: "mysterious slow-player",
    aggression: 0.68,
    tightness: 0.58,
    bluffFreq: 0.24,
    trapFreq: 0.35,
    quips: {
      en: ["Quiet tables hide sharp teeth.", "Sure you want to call?", "Read the silence."],
      fr: ["Les eaux calmes cachent les requins.", "Sûr de vouloir suivre ?", "Lis le silence."],
      de: ["Stille Wasser sind tief.", "Sicher, dass du mitgehen willst?", "Lies das Schweigen."],
    },
    raiseQuips: {
      en: ["Springing the trap.", "Shadows strike when you blink."],
      fr: ["Le piège se referme.", "L'ombre frappe sans prévenir."],
      de: ["Die Falle schnappt zu.", "Aus dem Schatten."],
    },
  },
  {
    name: "Tank",
    avatar: "#f59e0b",
    style: "patient rock",
    aggression: 0.5,
    tightness: 0.8,
    bluffFreq: 0.06,
    trapFreq: 0.15,
    quips: {
      en: ["Waiting for a real hand.", "No rush.", "Solid spot."],
      fr: ["J'attends une vraie main.", "Pas de précipitation.", "Coup solide."],
      de: ["Warte auf eine echte Hand.", "Keine Eile.", "Solider Spot."],
    },
    raiseQuips: {
      en: ["Heavy artillery coming through.", "I only bet when I have it."],
      fr: ["L'artillerie lourde arrive.", "Je ne mise qu'avec du lourd."],
      de: ["Schwere Artillerie.", "Ich setze nur mit starken Karten."],
    },
  },
  {
    name: "Nova",
    avatar: "#ec4899",
    style: "fearless high-roller",
    aggression: 0.88,
    tightness: 0.42,
    bluffFreq: 0.3,
    trapFreq: 0.06,
    quips: {
      en: ["Play for real stacks!", "All gas, no brakes.", "Bold move."],
      fr: ["Jouons pour de vrais tapis !", "Pied au plancher.", "Audacieux."],
      de: ["Spielen wir um echte Stacks!", "Vollgas ohne Bremsen.", "Mutiger Zug."],
    },
    raiseQuips: {
      en: ["Small bets bore me—raise!", "To the moon with this pot!"],
      fr: ["Les petites mises m'ennuient, relance !", "On fait exploser le pot !"],
      de: ["Kleine Einsätze langweilen mich!", "Ab in die Stratosphäre!"],
    },
  },
  {
    name: "Ace",
    avatar: "#06b6d4",
    style: "composed balanced pro",
    aggression: 0.65,
    tightness: 0.6,
    bluffFreq: 0.18,
    trapFreq: 0.14,
    quips: {
      en: ["Clean line.", "Keep me honest.", "Good game so far."],
      fr: ["Ligne propre.", "Reste honnête.", "Belle partie jusqu'ici."],
      de: ["Saubere Linie.", "Bleib ehrlich.", "Starkes Spiel bisher."],
    },
    raiseQuips: {
      en: ["Respectable pot—let's build it.", "Putting you to the test."],
      fr: ["Joli pot, faisons-le grandir.", "Je te mets à l'épreuve."],
      de: ["Ordentlicher Pot—bauen wir ihn aus.", "Ich stelle dich auf die Probe."],
    },
  },
];

function cardCode(c: Card): string {
  return `${RANK_CHAR[c.rank] ?? "?"}${c.suit}`;
}

function compareTuples(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

function straightHigh(ranksDesc: number[]): number | null {
  const uniq = Array.from(new Set(ranksDesc)).sort((a, b) => b - a);
  if (uniq.length !== 5) return null;
  const first = uniq[0]!;
  const last = uniq[4]!;
  if (first - last === 4) return first;
  if (first === 14 && uniq[1] === 5 && uniq[2] === 4 && uniq[3] === 3 && last === 2) return 5;
  return null;
}

function evaluateFive(cards: Card[]): EvalResult {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0]!.suit);
  const st = straightHigh(ranks);

  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) =>
    b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0]
  );

  if (isFlush && st !== null) {
    return st === 14
      ? { tuple: [9, 14], category: 9, name: "Royal Flush", bestFive: cards }
      : {
          tuple: [8, st],
          category: 8,
          name: `Straight Flush (${RANK_NAME[st]} High)`,
          bestFive: cards,
        };
  }
  const g0 = groups[0]!;
  const g1 = groups[1];
  if (g0[1] === 4) {
    return {
      tuple: [7, g0[0], g1![0]],
      category: 7,
      name: `Four of a Kind (${RANK_PLURAL[g0[0]]})`,
      bestFive: cards,
    };
  }
  if (g0[1] === 3 && g1 && g1[1] === 2) {
    return {
      tuple: [6, g0[0], g1[0]],
      category: 6,
      name: `Full House (${RANK_PLURAL[g0[0]]} full of ${RANK_PLURAL[g1[0]]})`,
      bestFive: cards,
    };
  }
  if (isFlush) {
    return {
      tuple: [5, ...ranks],
      category: 5,
      name: `Flush (${RANK_NAME[ranks[0]!]} High)`,
      bestFive: cards,
    };
  }
  if (st !== null) {
    return {
      tuple: [4, st],
      category: 4,
      name: `Straight (${RANK_NAME[st]} High)`,
      bestFive: cards,
    };
  }
  if (g0[1] === 3) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      tuple: [3, g0[0], ...kickers],
      category: 3,
      name: `Three of a Kind (${RANK_PLURAL[g0[0]]})`,
      bestFive: cards,
    };
  }
  if (g0[1] === 2 && g1 && g1[1] === 2) {
    const kicker = groups[2]![0];
    return {
      tuple: [2, g0[0], g1[0], kicker],
      category: 2,
      name: `Two Pair (${RANK_PLURAL[g0[0]]} & ${RANK_PLURAL[g1[0]]})`,
      bestFive: cards,
    };
  }
  if (g0[1] === 2) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      tuple: [1, g0[0], ...kickers],
      category: 1,
      name: `Pair of ${RANK_PLURAL[g0[0]]}`,
      bestFive: cards,
    };
  }
  return {
    tuple: [0, ...ranks],
    category: 0,
    name: `High Card (${RANK_NAME[ranks[0]!]} )`.trim(),
    bestFive: cards,
  };
}

function evaluateBest(cards: Card[]): EvalResult {
  let best: EvalResult | null = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluateFive([cards[a]!, cards[b]!, cards[c]!, cards[d]!, cards[e]!]);
            if (!best || compareTuples(ev.tuple, best.tuple) > 0) best = ev;
          }
        }
      }
    }
  }
  return best!;
}

function estimateStrength(hole: Card[], board: Card[]): { strength: number; label: string } {
  if (hole.length < 2) return { strength: 0, label: "" };
  const all = [...hole, ...board];
  if (all.length >= 5) {
    const ev = evaluateBest(all);
    const bases = [0.2, 0.44, 0.66, 0.78, 0.83, 0.88, 0.93, 0.97, 0.99, 1.0];
    let score = bases[ev.category] ?? 0.3;
    if (ev.category === 1 && board.length >= 3) {
      const pairRank = ev.tuple[1] ?? 2;
      const topBoard = Math.max(...board.map((c) => c.rank));
      if (pairRank >= topBoard) score += 0.1;
      else if (pairRank <= Math.min(...board.map((c) => c.rank))) score -= 0.06;
    }
    if (board.length < 5 && ev.category < 4) {
      const suitMap = new Map<Suit, number>();
      for (const c of all) suitMap.set(c.suit, (suitMap.get(c.suit) ?? 0) + 1);
      if (Array.from(suitMap.values()).some((cnt) => cnt === 4)) {
        score = Math.min(0.79, score + 0.15);
      }
      const uniqRanks = Array.from(new Set(all.map((c) => c.rank))).sort((a, b) => a - b);
      for (let i = 0; i <= uniqRanks.length - 4; i++) {
        const w0 = uniqRanks[i]!;
        const w3 = uniqRanks[i + 3]!;
        if (w3 - w0 === 3 && w0 > 2 && w3 < 14) {
          score = Math.min(0.78, score + 0.13);
          break;
        }
      }
    }
    return { strength: Math.min(1.0, Math.max(0.08, score)), label: ev.name };
  }
  const [c1, c2] = [...hole].sort((a, b) => b.rank - a.rank) as [Card, Card];
  if (c1.rank === c2.rank) {
    return {
      strength: Math.min(0.97, 0.54 + (c1.rank / 14) * 0.42),
      label: `Pocket ${RANK_PLURAL[c1.rank]}`,
    };
  }
  const suited = c1.suit === c2.suit;
  const gap = c1.rank - c2.rank;
  const score = Math.min(
    0.85,
    Math.max(
      0.16,
      ((c1.rank + c2.rank) / 28) * 0.62 +
        (suited ? 0.07 : 0) +
        (gap <= 1 ? 0.06 : 0) +
        (c1.rank >= 11 && c2.rank >= 10 ? 0.1 : 0)
    )
  );
  return {
    strength: score,
    label: `${RANK_NAME[c1.rank]}-${RANK_NAME[c2.rank]}${suited ? " Suited" : ""}`,
  };
}

interface InternalSeat {
  playerId: string;
  name: string;
  avatar: string;
  isBot: boolean;
  persona: OfflinePersona | null;
  seatIndex: number;
  chips: number;
  holeCards: Card[];
  streetBet: number;
  handContribution: number;
  folded: boolean;
  allIn: boolean;
  actedThisStreet: boolean;
  lastAction: string;
  sittingOut: boolean;
}

export interface OfflineListeners {
  onState: (state: TableState) => void;
  onChat: (msg: ChatMessage) => void;
  onTyping: (botName: string | null) => void;
  onAiStatus?: (status: "coop_ai" | "fallback", backend?: string) => void;
  onHandFinished?: (didWin: boolean, chipsAfter: number, wonAmount: number) => void;
}

export class OfflinePokerEngine {
  private readonly maxSeats = 8;
  private smallBlind = 10;
  private bigBlind = 20;
  private readonly startingChips = 1000;

  private seats: (InternalSeat | null)[] = Array(8).fill(null);
  private phase: GamePhase = "waiting";
  private handNumber = 0;
  private turnSeq = 0;
  private dealerSeat: number | null = null;
  private sbSeat: number | null = null;
  private bbSeat: number | null = null;
  private currentTurnSeat: number | null = null;
  private deck: Card[] = [];
  private community: Card[] = [];
  private currentBet = 0;
  private lastRaiseDelta = 20;
  private showdownReveal = false;
  private winners: WinnerView[] = [];
  private actionLog: string[] = [];
  private chatHistory: ChatMessage[] = [];
  private settings: BotSettings;
  private humanId = "human_local";
  private thinkingBotId: string | null = null;
  private botTimer: number | null = null;
  private autoDealTimer: number | null = null;
  private coopPollTimer: number | null = null;
  private readonly humanTurnLimitSec = 30;
  private turnDeadline: number | null = null;
  private turnTickTimer: number | null = null;
  private seenBusIds = new Set<string>();
  private stopped = false;
  private language: Language = "en";
  private lastChatBotIdx = 0;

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
      chips: this.startingChips,
      holeCards: [],
      streetBet: 0,
      handContribution: 0,
      folded: false,
      allIn: false,
      actedThisStreet: false,
      lastAction: "",
      sittingOut: false,
    };
    this.syncBots();
    this.pushSystem(
      COOP.isInIframe()
        ? "CO-OP table ready (0.6B AI & encrypted stats active)."
        : "Standalone browser mode active (launch run.bat for host 0.6B LLM & LAN)."
    );
    this.startHand();
    this.startCoopBusPoll();
  }

  setLanguage(lang: Language): void {
    this.language = lang;
  }

  destroy(): void {
    this.stopped = true;
    this.clearTurnTimer();
    if (this.botTimer !== null) window.clearTimeout(this.botTimer);
    if (this.autoDealTimer !== null) window.clearTimeout(this.autoDealTimer);
    if (this.coopPollTimer !== null) window.clearInterval(this.coopPollTimer);
  }

  private clearTurnTimer(): void {
    this.turnDeadline = null;
    if (this.turnTickTimer !== null) {
      window.clearInterval(this.turnTickTimer);
      this.turnTickTimer = null;
    }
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

  updateSettings(partial: Partial<BotSettings> & { small_blind?: number; big_blind?: number }): void {
    if (partial.bots_enabled !== undefined) this.settings.bots_enabled = partial.bots_enabled;
    if (partial.bot_count !== undefined) this.settings.bot_count = Math.max(0, Math.min(7, partial.bot_count));
    if (partial.bot_difficulty !== undefined) this.settings.bot_difficulty = partial.bot_difficulty;
    if (partial.small_blind !== undefined && (this.phase === "waiting" || this.phase === "showdown")) {
      this.smallBlind = Math.max(5, Math.min(500, partial.small_blind));
      this.bigBlind = this.smallBlind * 2;
    }
    this.syncBots();
    if (this.phase === "waiting" && this.canStartHand()) {
      this.startHand();
    } else {
      this.emitState();
    }
  }

  rebuy(): void {
    const me = this.seats[0];
    if (!me || me.chips > 0) return;
    me.chips = this.startingChips;
    me.sittingOut = false;
    this.log(`${me.name} rebought for $${me.chips}`);
    if (this.phase === "waiting" && this.canStartHand()) {
      this.startHand();
    } else {
      this.emitState();
    }
  }

  startNextHand(): void {
    if (this.canStartHand()) this.startHand();
  }

  applyHumanAction(action: ActionType, amount?: number): string | null {
    const res = this.applyAction(this.humanId, action, amount);
    if (res) return res;
    this.clearTurnTimer();
    this.emitState();
    this.scheduleNext();
    return null;
  }

  sendChat(text: string): void {
    const clean = text.trim().slice(0, 240);
    if (!clean) return;
    const me = this.seats[0];
    if (!me) return;
    const msgId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.seenBusIds.add(msgId);
    const msg: ChatMessage = {
      id: msgId,
      sender: me.name,
      sender_id: me.playerId,
      is_bot: false,
      avatar: me.avatar,
      text: clean,
      timestamp: Date.now() / 1000,
      kind: "chat",
    };
    this.pushChat(msg);
    COOP.send({ type: "chat", msg_id: msgId, text: clean });

    const bots = this.seats.filter((s): s is InternalSeat => Boolean(s && s.isBot));
    if (bots.length > 0) {
      const mentioned = bots.filter((b) => clean.toLowerCase().includes(b.name.toLowerCase()));
      if (mentioned.length > 0) {
        mentioned.slice(0, 2).forEach((bot, idx) => {
          window.setTimeout(() => {
            if (!this.stopped) void this.replyBotChat(bot, clean, true);
          }, idx * 700);
        });
      } else {
        const firstIdx = this.lastChatBotIdx % bots.length;
        this.lastChatBotIdx += 1;
        const primary = bots[firstIdx]!;
        void this.replyBotChat(primary, clean, false);

        if (bots.length >= 2 && Math.random() < 0.45) {
          const second = bots[(firstIdx + 1) % bots.length]!;
          window.setTimeout(() => {
            if (!this.stopped) void this.replyBotChat(second, clean, false);
          }, 950);
        }
      }
    }
  }

  private async replyBotChat(
    chosen: InternalSeat,
    triggerText: string,
    addressed: boolean
  ): Promise<void> {
    this.listeners.onTyping(chosen.name);
    const holeCodes = chosen.holeCards.map(cardCode);
    const history = this.chatHistory
      .filter((m) => m.kind === "chat")
      .slice(-4)
      .map((m) => ({
        role: (m.sender_id === chosen.playerId ? "assistant" : "user") as "user" | "assistant",
        content: `${m.sender}: ${m.text}`,
      }));

    const persona = chosen.persona ?? OFFLINE_PERSONAS[0]!;
    let replyText = "";
    if (COOP.isInIframe()) {
      const res = await COOP.ai.chat({
        model: "0.6B",
        system_prompt: `You are ${chosen.name}, a ${persona.style} at a friendly poker table. Reply with ONE short natural sentence (max 18 words) in ${this.language.toUpperCase()}. Keep your own distinct voice. Never reveal your cards.`,
        prompt_prefix: `[Poker Arena | ${this.phase} | Pot $${this.totalPot()} | Board: ${this.community.map(cardCode).join(" ") || "None"}] `,
        prompt: addressed
          ? `Player said to you: "${triggerText}". Reply in character.`
          : `Player said: "${triggerText}". React in your unique style.`,
        history,
        restrictions: {
          language: this.language,
          max_tokens: 48,
          max_chars: 140,
          temperature: 0.78,
          json_only: false,
          forbidden_words: holeCodes,
        },
      });
      if (res.ok && typeof res.reply === "string" && res.reply.trim()) {
        replyText = res.reply.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim();
        this.listeners.onAiStatus?.("coop_ai", res.backend);
      }
    } else {
      await new Promise<void>((r) => window.setTimeout(r, 380));
    }

    if (this.stopped) return;
    this.listeners.onTyping(null);
    if (!replyText) {
      const langQuips = persona.quips[this.language] ?? persona.quips.en;
      replyText = langQuips[Math.floor(Math.random() * langQuips.length)]!;
    }
    this.pushChat({
      id: `botchat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: chosen.name,
      sender_id: chosen.playerId,
      is_bot: true,
      avatar: chosen.avatar,
      text: replyText,
      timestamp: Date.now() / 1000,
      kind: "chat",
    });
  }

  private startCoopBusPoll(): void {
    this.coopPollTimer = window.setInterval(async () => {
      const messages = await COOP.pollMessages();
      for (const raw of messages) {
        if (raw.game !== "poker_arena" || raw.type !== "chat") continue;
        const lobby = typeof raw.lobby === "string" ? raw.lobby.split(" ")[0] : "";
        if (lobby && lobby !== this.roomId) continue;
        const msgId = typeof raw.msg_id === "string" ? raw.msg_id : "";
        if (!msgId || this.seenBusIds.has(msgId)) continue;
        this.seenBusIds.add(msgId);
        const sender = typeof raw.sender === "string" ? raw.sender : "Peer";
        const text = typeof raw.text === "string" ? raw.text : "";
        if (!text) continue;
        this.pushChat({
          id: msgId,
          sender,
          sender_id: `peer_${sender}`,
          is_bot: false,
          avatar: "#34d399",
          text,
          timestamp: Date.now() / 1000,
          kind: "chat",
        });
      }
    }, 3000);
  }

  private syncBots(): void {
    const target = this.settings.bots_enabled ? Math.min(7, this.settings.bot_count) : 0;
    const bots = this.seats.filter((s): s is InternalSeat => Boolean(s && s.isBot));
    if (this.phase === "waiting" || this.phase === "showdown") {
      for (const b of bots) {
        if (b.chips <= 0) {
          b.chips = this.startingChips;
          b.sittingOut = false;
        }
      }
    }
    if (bots.length > target) {
      let extra = bots.length - target;
      for (let i = bots.length - 1; i >= 0 && extra > 0; i--) {
        const b = bots[i]!;
        if (this.phase === "waiting" || this.phase === "showdown" || b.folded) {
          this.seats[b.seatIndex] = null;
          extra--;
        }
      }
    } else if (bots.length < target) {
      let need = target - bots.length;
      const used = new Set(this.seats.filter(Boolean).map((s) => s!.name));
      for (const p of OFFLINE_PERSONAS) {
        if (need <= 0) break;
        if (used.has(p.name)) continue;
        const idx = this.seats.findIndex((s) => s === null);
        if (idx === -1) break;
        this.seats[idx] = {
          playerId: `bot_${p.name.toLowerCase()}`,
          name: p.name,
          avatar: p.avatar,
          isBot: true,
          persona: p,
          seatIndex: idx,
          chips: this.startingChips,
          holeCards: [],
          streetBet: 0,
          handContribution: 0,
          folded: false,
          allIn: false,
          actedThisStreet: false,
          lastAction: "",
          sittingOut: this.phase !== "waiting" && this.phase !== "showdown",
        };
        need--;
      }
    }
  }

  private canStartHand(): boolean {
    const funded = this.seats.filter((s): s is InternalSeat => Boolean(s && s.chips > 0));
    return (this.phase === "waiting" || this.phase === "showdown") && funded.length >= 2;
  }

  private nextSeatMatching(from: number, pred: (s: InternalSeat) => boolean): number | null {
    for (let off = 1; off <= this.maxSeats; off++) {
      const idx = (from + off) % this.maxSeats;
      const s = this.seats[idx];
      if (s && pred(s)) return idx;
    }
    return null;
  }

  private startHand(): void {
    this.clearTurnTimer();
    if (this.autoDealTimer !== null) {
      window.clearTimeout(this.autoDealTimer);
      this.autoDealTimer = null;
    }
    this.syncBots();
    const funded = this.seats.filter((s): s is InternalSeat => Boolean(s && s.chips > 0));
    if (funded.length < 2) {
      this.phase = "waiting";
      this.currentTurnSeat = null;
      this.emitState();
      return;
    }

    this.handNumber++;
    this.turnSeq++;
    this.deck = [];
    for (const suit of SUITS) {
      for (let rank = 2; rank <= 14; rank++) this.deck.push({ rank, suit });
    }
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j]!, this.deck[i]!];
    }

    this.community = [];
    this.winners = [];
    this.showdownReveal = false;
    this.actionLog = [];

    for (const s of this.seats) {
      if (!s) continue;
      s.holeCards = [];
      s.streetBet = 0;
      s.handContribution = 0;
      s.folded = false;
      s.allIn = false;
      s.actedThisStreet = false;
      s.lastAction = "";
      s.sittingOut = s.chips <= 0;
    }

    const active = this.seats.filter((s): s is InternalSeat => Boolean(s && !s.sittingOut));
    this.dealerSeat =
      this.dealerSeat === null
        ? active[0]!.seatIndex
        : (this.nextSeatMatching(this.dealerSeat, (s) => !s.sittingOut) ?? active[0]!.seatIndex);

    if (active.length === 2) {
      this.sbSeat = this.dealerSeat;
      this.bbSeat = this.nextSeatMatching(this.dealerSeat, (s) => !s.sittingOut);
    } else {
      this.sbSeat = this.nextSeatMatching(this.dealerSeat, (s) => !s.sittingOut);
      this.bbSeat = this.nextSeatMatching(this.sbSeat!, (s) => !s.sittingOut);
    }

    for (const s of active) s.holeCards = [this.deck.pop()!, this.deck.pop()!];
    const sb = this.seats[this.sbSeat!]!;
    const bb = this.seats[this.bbSeat!]!;
    const sbPaid = this.postChips(sb, this.smallBlind);
    sb.lastAction = `SB $${sbPaid}`;
    const bbPaid = this.postChips(bb, this.bigBlind);
    bb.lastAction = `BB $${bbPaid}`;
    this.currentBet = Math.max(sb.streetBet, bb.streetBet);
    this.lastRaiseDelta = this.bigBlind;
    this.phase = "preflop";
    this.log(`Hand #${this.handNumber} dealt (${active.length} players)`);

    const canAct = (s: InternalSeat): boolean => !s.sittingOut && !s.folded && !s.allIn && s.chips > 0;
    this.currentTurnSeat =
      active.length === 2
        ? (canAct(sb) ? sb.seatIndex : this.nextSeatMatching(sb.seatIndex, canAct))
        : this.nextSeatMatching(this.bbSeat!, canAct);

    this.emitState();
    this.scheduleNext();
  }

  private postChips(seat: InternalSeat, amt: number): number {
    const paid = Math.min(seat.chips, Math.max(0, amt));
    seat.chips -= paid;
    seat.streetBet += paid;
    seat.handContribution += paid;
    if (seat.chips === 0) seat.allIn = true;
    return paid;
  }

  private canSeatAct(s: InternalSeat): boolean {
    return s.holeCards.length === 2 && !s.folded && !s.allIn && s.chips > 0;
  }

  private getLegalActions(playerId: string): LegalActions | null {
    if (this.phase === "waiting" || this.phase === "showdown" || this.currentTurnSeat === null) {
      return null;
    }
    const seat = this.seats[this.currentTurnSeat];
    if (!seat || seat.playerId !== playerId || !this.canSeatAct(seat)) return null;
    const toCall = Math.max(0, this.currentBet - seat.streetBet);
    const callAmt = Math.min(seat.chips, toCall);
    const canCheck = callAmt === 0;
    const maxRaise = seat.streetBet + seat.chips;
    const canRaise = seat.chips > callAmt;
    const minRaise = canRaise
      ? Math.min(maxRaise, Math.max(this.bigBlind, this.currentBet + this.lastRaiseDelta))
      : maxRaise;

    return {
      can_fold: !canCheck,
      can_check: canCheck,
      call_amount: callAmt,
      can_raise: canRaise,
      min_raise_to: minRaise,
      max_raise_to: maxRaise,
      current_bet: this.currentBet,
      pot_size: this.totalPot(),
    };
  }

  private applyAction(playerId: string, action: ActionType, amount?: number): string | null {
    if (this.currentTurnSeat === null) return "No active turn";
    const seat = this.seats[this.currentTurnSeat];
    const legal = this.getLegalActions(playerId);
    if (!seat || !legal) return "Not your turn";

    if (action === "fold") {
      seat.folded = true;
      seat.actedThisStreet = true;
      seat.lastAction = "Fold";
      this.log(`${seat.name} folded`);
    } else if (action === "check" || (action === "call" && legal.can_check)) {
      if (!legal.can_check) return "Cannot check facing bet";
      seat.actedThisStreet = true;
      seat.lastAction = "Check";
      this.log(`${seat.name} checked`);
    } else if (action === "call") {
      const paid = this.postChips(seat, legal.call_amount);
      seat.actedThisStreet = true;
      seat.lastAction = seat.allIn ? `All-In $${paid}` : `Call $${paid}`;
      this.log(`${seat.name} called $${paid}`);
    } else {
      if (!legal.can_raise) return "Cannot raise";
      let target = action === "all_in" ? legal.max_raise_to : (amount ?? legal.min_raise_to);
      target = Math.min(legal.max_raise_to, target);
      if (target < legal.min_raise_to && target < legal.max_raise_to) target = legal.min_raise_to;
      const need = target - seat.streetBet;
      const prevBet = this.currentBet;
      this.postChips(seat, need);
      const delta = seat.streetBet - prevBet;
      if (seat.streetBet > this.currentBet) this.currentBet = seat.streetBet;
      if (delta >= this.lastRaiseDelta) {
        this.lastRaiseDelta = delta;
        for (const other of this.seats) {
          if (other && other.playerId !== seat.playerId && this.canSeatAct(other)) {
            other.actedThisStreet = false;
          }
        }
      }
      seat.actedThisStreet = true;
      seat.lastAction = seat.allIn
        ? `All-In $${seat.streetBet}`
        : prevBet === 0
          ? `Bet $${seat.streetBet}`
          : `Raise $${seat.streetBet}`;
      this.log(`${seat.name} ${seat.lastAction.toLowerCase()}`);
    }

    this.turnSeq++;
    this.advanceAfterAction(seat.seatIndex);
    return null;
  }

  private advanceAfterAction(lastSeat: number): void {
    const remaining = this.seats.filter((s): s is InternalSeat =>
      Boolean(s && s.holeCards.length === 2 && !s.folded)
    );
    if (remaining.length === 1) {
      const win = remaining[0]!;
      const pot = this.totalPot();
      win.chips += pot;
      this.phase = "showdown";
      this.showdownReveal = false;
      this.currentTurnSeat = null;
      this.winners = [
        {
          player_id: win.playerId,
          name: win.name,
          amount: pot,
          hand_name: "Uncontested Pot",
          best_five: [],
          pot_index: 0,
        },
      ];
      this.log(`${win.name} won $${pot}`);
      this.pushSystem(`Hand #${this.handNumber}: ${win.name} +$${pot} (Uncontested)`);
      this.notifyHandFinished();
      return;
    }

    const actors = this.seats.filter((s): s is InternalSeat => Boolean(s && this.canSeatAct(s)));
    const closed =
      actors.length === 0 ||
      (actors.length === 1
        ? actors[0]!.streetBet >= this.currentBet && (actors[0]!.actedThisStreet || this.currentBet === 0)
        : actors.every((s) => s.actedThisStreet && s.streetBet === this.currentBet));

    if (!closed) {
      this.currentTurnSeat = this.nextSeatMatching(lastSeat, (s) => this.canSeatAct(s));
      return;
    }

    if (actors.length < 2) {
      while (this.community.length < 5) this.community.push(this.deck.pop()!);
      this.resolveShowdown();
      return;
    }

    this.currentBet = 0;
    this.lastRaiseDelta = this.bigBlind;
    for (const s of this.seats) {
      if (!s) continue;
      s.streetBet = 0;
      s.actedThisStreet = false;
      if (!s.folded && !s.allIn && s.holeCards.length === 2) s.lastAction = "";
    }

    if (this.phase === "preflop") {
      this.community.push(this.deck.pop()!, this.deck.pop()!, this.deck.pop()!);
      this.phase = "flop";
    } else if (this.phase === "flop") {
      this.community.push(this.deck.pop()!);
      this.phase = "turn";
    } else if (this.phase === "turn") {
      this.community.push(this.deck.pop()!);
      this.phase = "river";
    } else {
      this.resolveShowdown();
      return;
    }
    this.currentTurnSeat = this.nextSeatMatching(this.dealerSeat!, (s) => this.canSeatAct(s));
    if (this.currentTurnSeat === null) {
      while (this.community.length < 5) this.community.push(this.deck.pop()!);
      this.resolveShowdown();
    }
  }

  private computeSidePots(): SidePotView[] {
    const contrib = this.seats.filter((s): s is InternalSeat => Boolean(s && s.handContribution > 0));
    const levels = Array.from(
      new Set(contrib.filter((s) => !s.folded && s.holeCards.length === 2).map((s) => s.handContribution))
    ).sort((a, b) => a - b);

    const pots: SidePotView[] = [];
    let prev = 0;
    for (const lvl of levels) {
      let amt = 0;
      for (const s of contrib) {
        if (s.handContribution > prev) amt += Math.min(s.handContribution, lvl) - prev;
      }
      const elig = contrib.filter((s) => !s.folded && s.holeCards.length === 2 && s.handContribution >= lvl);
      if (amt > 0 && elig.length > 0) {
        const ids = elig.map((s) => s.playerId);
        const last = pots[pots.length - 1];
        if (last && last.eligible_player_ids.join(",") === ids.join(",")) {
          last.amount += amt;
        } else {
          pots.push({
            amount: amt,
            eligible_player_ids: ids,
            eligible_names: elig.map((s) => s.name),
          });
        }
      }
      prev = lvl;
    }
    return pots;
  }

  private resolveShowdown(): void {
    this.clearTurnTimer();
    this.phase = "showdown";
    this.showdownReveal = true;
    this.currentTurnSeat = null;
    const contenders = this.seats.filter((s): s is InternalSeat =>
      Boolean(s && s.holeCards.length === 2 && !s.folded)
    );
    const evals = new Map<string, EvalResult>();
    for (const s of contenders) evals.set(s.playerId, evaluateBest([...s.holeCards, ...this.community]));

    const pots = this.computeSidePots();
    const out: WinnerView[] = [];
    const dealerPos = this.dealerSeat ?? 0;

    pots.forEach((pot, idx) => {
      const elig = pot.eligible_player_ids
        .map((id) => contenders.find((c) => c.playerId === id))
        .filter((s): s is InternalSeat => Boolean(s));
      if (elig.length === 0) return;

      let bestTuple = evals.get(elig[0]!.playerId)!.tuple;
      for (const s of elig.slice(1)) {
        const t = evals.get(s.playerId)!.tuple;
        if (compareTuples(t, bestTuple) > 0) bestTuple = t;
      }
      const winners = elig
        .filter((s) => compareTuples(evals.get(s.playerId)!.tuple, bestTuple) === 0)
        .sort(
          (a, b) =>
            ((a.seatIndex - dealerPos - 1 + this.maxSeats) % this.maxSeats) -
            ((b.seatIndex - dealerPos - 1 + this.maxSeats) % this.maxSeats)
        );
      const share = Math.floor(pot.amount / winners.length);
      const rem = pot.amount % winners.length;
      winners.forEach((w, wIdx) => {
        const payout = share + (wIdx < rem ? 1 : 0);
        w.chips += payout;
        const ev = evals.get(w.playerId)!;
        out.push({
          player_id: w.playerId,
          name: w.name,
          amount: payout,
          hand_name: ev.name,
          best_five: ev.bestFive.map(cardCode),
          pot_index: idx,
        });
      });
    });

    this.winners = out;
    if (out.length > 0) {
      this.pushSystem(
        `Hand #${this.handNumber}: ` +
          out.map((w) => `${w.name} +$${w.amount} (${w.hand_name})`).join("; ")
      );
    }
    this.notifyHandFinished();
  }

  private notifyHandFinished(): void {
    const me = this.seats[0];
    if (!me) return;
    const wonAmount = this.winners
      .filter((w) => w.player_id === me.playerId)
      .reduce((acc, w) => acc + w.amount, 0);
    this.listeners.onHandFinished?.(wonAmount > 0, me.chips, wonAmount);
  }

  private scheduleNext(): void {
    if (this.stopped) return;
    this.clearTurnTimer();
    if (this.phase === "showdown") {
      if (this.canStartHand() && this.autoDealTimer === null) {
        this.autoDealTimer = window.setTimeout(() => {
          this.autoDealTimer = null;
          if (!this.stopped && this.phase === "showdown" && this.canStartHand()) this.startHand();
        }, 4200);
      }
      return;
    }

    if (this.currentTurnSeat === null) return;
    const seat = this.seats[this.currentTurnSeat];
    if (!seat) return;

    if (!seat.isBot) {
      const expectedSeq = this.turnSeq;
      this.turnDeadline = Date.now() + this.humanTurnLimitSec * 1000;
      this.emitState();
      this.turnTickTimer = window.setInterval(() => {
        if (this.stopped || this.turnSeq !== expectedSeq || this.turnDeadline === null) {
          this.clearTurnTimer();
          return;
        }
        if (Date.now() >= this.turnDeadline) {
          this.clearTurnTimer();
          const legal = this.getLegalActions(seat.playerId);
          if (legal) {
            const autoAct: ActionType = legal.can_check ? "check" : "fold";
            this.applyAction(seat.playerId, autoAct);
            this.pushSystem(`${seat.name} timed out (${autoAct}).`);
            this.emitState();
            this.scheduleNext();
          }
          return;
        }
        this.emitState();
      }, 1000);
      return;
    }

    const seq = this.turnSeq;
    this.thinkingBotId = seat.playerId;
    this.emitState();
    const delayMs = 1400 + Math.floor(Math.random() * 1400);
    this.botTimer = window.setTimeout(() => {
      if (this.stopped || this.turnSeq !== seq) return;
      void this.executeBotTurn(seat, seq);
    }, delayMs);
  }

  private computeSmartBotDecision(
    seat: InternalSeat,
    legal: LegalActions,
    persona: OfflinePersona,
    diff: Difficulty
  ): { act: ActionType; amt?: number; strength: number; label: string } {
    const { strength, label } = estimateStrength(seat.holeCards, this.community);
    const pot = Math.max(1, legal.pot_size);
    const potOdds = legal.call_amount > 0 ? legal.call_amount / (pot + legal.call_amount) : 0;

    let act: ActionType = "check";
    let amt: number | undefined;

    if (diff === "easy") {
      // Easy: loose passive, calls wide, rarely bluffs or sizes optimally
      const eff = Math.max(0.05, Math.min(0.99, strength + (Math.random() * 2 - 1) * 0.2));
      if (legal.can_check) {
        if (eff > 0.8 && legal.can_raise && Math.random() < 0.45) {
          act = "raise";
          amt = legal.min_raise_to;
        } else {
          act = "check";
        }
      } else if (eff > 0.86 && legal.can_raise && Math.random() < 0.35) {
        act = "raise";
        amt = legal.min_raise_to;
      } else if (eff >= 0.24 || legal.call_amount <= this.bigBlind * 2) {
        act = "call";
      } else {
        act = "fold";
      }
      return { act, amt, strength, label };
    }

    if (diff === "hard") {
      // Hard: disciplined pot-odds, position, slow-play traps, proportional value bets & semi-bluffs
      const jitter = (Math.random() * 2 - 1) * 0.04;
      const eff = Math.max(0.05, Math.min(0.99, strength + jitter + (persona.aggression - 0.55) * 0.05));
      const inPosition = this.dealerSeat === seat.seatIndex;
      const posBonus = inPosition ? 0.04 : 0;

      if (legal.can_check) {
        const shouldTrap = eff >= 0.86 && Math.random() < persona.trapFreq;
        const shouldValueBet = eff + posBonus >= 0.66 - persona.aggression * 0.1;
        const shouldBluff = eff < 0.34 && Math.random() < persona.bluffFreq * (inPosition ? 0.85 : 0.45);
        if (!shouldTrap && (shouldValueBet || shouldBluff) && legal.can_raise) {
          act = "raise";
          const factor = eff >= 0.85 ? 0.78 : shouldBluff ? 0.55 : 0.62;
          const desired = legal.current_bet + Math.max(this.bigBlind, Math.round(pot * factor));
          amt = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, desired));
        } else {
          act = "check";
        }
      } else {
        const requiredEq = Math.min(0.84, potOdds + 0.07 + persona.tightness * 0.08);
        if (eff >= 0.82 && legal.can_raise && Math.random() < 0.82) {
          act = "raise";
          const desired = legal.current_bet + Math.max(legal.min_raise_to - legal.current_bet, Math.round(pot * 0.75));
          amt = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, desired));
        } else if (eff + posBonus >= requiredEq) {
          act = "call";
        } else if (legal.can_raise && eff >= 0.44 && eff <= 0.58 && Math.random() < persona.bluffFreq * 0.35 && seat.chips > legal.call_amount * 3) {
          act = "raise";
          amt = legal.min_raise_to;
        } else {
          act = "fold";
        }
      }
      return { act, amt, strength, label };
    }

    // Medium: balanced ABC poker
    const eff = Math.max(0.05, Math.min(0.99, strength + (Math.random() * 2 - 1) * 0.09));
    if (legal.can_check) {
      if ((eff >= 0.69 - persona.aggression * 0.1 || Math.random() < persona.bluffFreq * 0.4) && legal.can_raise) {
        act = "raise";
        const desired = legal.current_bet + Math.max(this.bigBlind, Math.round(pot * 0.55));
        amt = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, desired));
      } else {
        act = "check";
      }
    } else if (eff >= 0.78 && legal.can_raise && Math.random() < 0.6) {
      act = "raise";
      amt = Math.min(legal.max_raise_to, legal.min_raise_to + Math.round(pot * 0.5));
    } else if (eff >= Math.max(0.28, potOdds + 0.12) || legal.call_amount <= this.bigBlind) {
      act = "call";
    } else {
      act = "fold";
    }
    return { act, amt, strength, label };
  }

  private async executeBotTurn(seat: InternalSeat, expectedSeq: number): Promise<void> {
    const legal = this.getLegalActions(seat.playerId);
    if (!legal) {
      this.thinkingBotId = null;
      return;
    }

    const persona = seat.persona ?? OFFLINE_PERSONAS[0]!;
    const diff: Difficulty = this.settings.bot_difficulty;
    const baseline = this.computeSmartBotDecision(seat, legal, persona, diff);
    let { act, amt } = baseline;
    const { strength, label } = baseline;
    const pot = Math.max(1, legal.pot_size);

    let botChat = "";
    if (COOP.isInIframe()) {
      const holeCodes = seat.holeCards.map(cardCode);
      const allowedParts: string[] = [];
      if (legal.can_fold) allowedParts.push("fold");
      if (legal.can_check) allowedParts.push("check");
      if (legal.call_amount > 0) allowedParts.push(`call (${legal.call_amount})`);
      if (legal.can_raise) {
        allowedParts.push(`raise (${legal.min_raise_to}..${legal.max_raise_to})`);
        allowedParts.push(`all_in (${legal.max_raise_to})`);
      }
      const chatHist = this.chatHistory
        .filter((m) => m.kind === "chat")
        .slice(-4)
        .map((m) => ({
          role: (m.sender_id === seat.playerId ? "assistant" : "user") as "user" | "assistant",
          content: `${m.sender}: ${m.text}`,
        }));

      const diffHint =
        diff === "easy"
          ? "Play loosely for fun, call wide, and rarely bluff."
          : diff === "hard"
            ? "Play sharp, disciplined, high-skill No-Limit Hold'em exploiting pot odds and fold equity."
            : "Play balanced solid Texas Hold'em respecting pot odds.";

      const res = await COOP.ai.chat({
        model: "0.6B",
        system_prompt: `You are ${persona.name}, a ${persona.style} playing No-Limit Texas Hold'em. ${diffHint} Reply ONLY with valid JSON: {"action":"fold|check|call|raise|all_in","amount":<int or null>,"chat":"<short witty line in ${this.language.toUpperCase()} or empty>"}.`,
        prompt_prefix: `[Poker Arena | Street: ${this.phase} | Pot: $${pot}] `,
        prompt: `Hole: ${holeCodes.join(" ")} | Board: ${this.community.map(cardCode).join(" ") || "None"} | Hand: ${label} (${Math.round(strength * 100)}/100) | Stack: ${seat.chips} | ToCall: ${legal.call_amount} | Allowed: ${allowedParts.join(", ")} | Suggested: ${act}${amt !== undefined ? ` ${amt}` : ""}`,
        history: chatHist,
        restrictions: {
          language: this.language,
          max_tokens: 96,
          max_chars: 260,
          temperature: diff === "easy" ? 0.65 : diff === "hard" ? 0.22 : 0.38,
          json_only: true,
          forbidden_words: holeCodes,
        },
      });

      if (this.stopped || this.turnSeq !== expectedSeq) return;
      if (res.ok && typeof res.reply === "string") {
        this.listeners.onAiStatus?.("coop_ai", res.backend);
        const cleaned = res.reply.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim();
        const match = cleaned.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]) as { action?: unknown; amount?: unknown; chat?: unknown };
            const rawAct = String(parsed.action ?? "").toLowerCase().trim();
            if (rawAct === "fold" && legal.can_fold) act = "fold";
            else if (rawAct === "check" && legal.can_check) act = "check";
            else if (rawAct === "call" && legal.call_amount > 0) act = "call";
            else if ((rawAct === "raise" || rawAct === "bet") && legal.can_raise) {
              act = "raise";
              const rawAmt = typeof parsed.amount === "number" ? Math.round(parsed.amount) : legal.min_raise_to;
              amt = Math.max(legal.min_raise_to, Math.min(legal.max_raise_to, rawAmt));
            } else if ((rawAct === "all_in" || rawAct === "all-in") && legal.can_raise) {
              act = "all_in";
              amt = legal.max_raise_to;
            }
            if (typeof parsed.chat === "string") {
              botChat = parsed.chat.trim().slice(0, 120);
            }
          } catch {
            // Keep baseline decision if malformed JSON
          }
        }
      }
    }

    // Hard difficulty blunder guard: never fold monsters or call huge bets with air
    if (diff === "hard") {
      if (act === "fold" && strength >= 0.84) {
        act = legal.can_raise ? "raise" : "call";
        amt = legal.can_raise ? legal.min_raise_to : undefined;
      } else if (act === "call" && strength < 0.22 && legal.call_amount > pot * 0.35 && legal.can_fold) {
        act = "fold";
        amt = undefined;
      }
    }

    if (!botChat && (act === "raise" || act === "all_in") && Math.random() < 0.22) {
      const rQuips = persona.raiseQuips[this.language] ?? persona.raiseQuips.en;
      botChat = rQuips[Math.floor(Math.random() * rQuips.length)]!;
    }

    if (this.stopped || this.turnSeq !== expectedSeq) return;
    this.thinkingBotId = null;
    this.applyAction(seat.playerId, act, amt);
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

  private totalPot(): number {
    return this.seats.reduce((acc, s) => acc + (s ? s.handContribution : 0), 0);
  }

  private log(text: string): void {
    this.actionLog.push(text);
    if (this.actionLog.length > 40) this.actionLog.shift();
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
    const me = this.seats[0];
    const handInfo =
      me && me.holeCards.length === 2 && !me.folded
        ? estimateStrength(me.holeCards, this.community)
        : { strength: 0, label: "" };

    const seatsOut: SeatView[] = [];
    for (const s of this.seats) {
      if (!s) continue;
      const show =
        s.playerId === this.humanId ||
        (this.phase === "showdown" && this.showdownReveal && s.holeCards.length === 2 && !s.folded);
      let showdownName = "";
      if (this.phase === "showdown" && this.showdownReveal && s.holeCards.length === 2 && !s.folded && this.community.length === 5) {
        showdownName = evaluateBest([...s.holeCards, ...this.community]).name;
      }
      seatsOut.push({
        player_id: s.playerId,
        name: s.name,
        avatar: s.avatar,
        is_bot: s.isBot,
        persona: s.persona?.style ?? "",
        seat_index: s.seatIndex,
        chips: s.chips,
        hole_cards:
          show && s.holeCards.length === 2
            ? s.holeCards.map(cardCode)
            : s.holeCards.length === 2 && !s.folded
              ? ["??", "??"]
              : [],
        street_bet: s.streetBet,
        hand_contribution: s.handContribution,
        folded: s.folded,
        all_in: s.allIn,
        last_action: s.lastAction,
        connected: true,
        sitting_out: s.sittingOut,
        is_dealer: s.seatIndex === this.dealerSeat,
        is_sb: s.seatIndex === this.sbSeat,
        is_bb: s.seatIndex === this.bbSeat,
        is_turn: s.seatIndex === this.currentTurnSeat,
        is_thinking: s.playerId === this.thinkingBotId,
        showdown_hand_name: showdownName,
      });
    }

    const turnSeat = this.currentTurnSeat !== null ? this.seats[this.currentTurnSeat] : null;
    return {
      table_id: this.roomId,
      max_seats: this.maxSeats,
      phase: this.phase,
      hand_number: this.handNumber,
      turn_seq: this.turnSeq,
      small_blind: this.smallBlind,
      big_blind: this.bigBlind,
      starting_chips: this.startingChips,
      pot: this.totalPot(),
      side_pots: this.computeSidePots(),
      current_bet: this.currentBet,
      community_cards: this.community.map(cardCode),
      current_turn_seat: this.currentTurnSeat,
      current_turn_player_id: turnSeat?.playerId ?? null,
      turn_seconds_left:
        this.turnDeadline !== null && this.currentTurnSeat !== null
          ? Math.max(0, Math.ceil((this.turnDeadline - Date.now()) / 1000))
          : null,
      seats: seatsOut,
      legal_actions: this.getLegalActions(this.humanId),
      viewer_hand_label: handInfo.label,
      viewer_hand_strength: handInfo.strength,
      winners: this.winners,
      showdown_reveal: this.showdownReveal,
      can_start_hand: this.canStartHand(),
      action_log: [...this.actionLog],
      settings: { ...this.settings },
    };
  }
}
