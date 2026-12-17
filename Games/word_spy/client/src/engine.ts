import { sound } from "./audio";
import { coop } from "./coop";
import type {
  BoardCard,
  CardRole,
  ClueState,
  Difficulty,
  Lang,
  MatchPhase,
  PlayerRole,
  TeamColor,
  TeamRosterEntry
} from "./types";
import { CONCEPT_CLUES, WORD_BANK } from "./wordlist";

export interface WordSpyMatchResult {
  won: boolean;
  winnerTeam: TeamColor;
  reason: "cards" | "assassin";
  score: number;
  correctGuesses: number;
  assassinHit: boolean;
}

export class WordSpyEngine {
  public cards: BoardCard[] = [];
  public humanTeam: TeamColor = "blue";
  public humanRole: PlayerRole = "operative";
  public currentTurn: TeamColor = "blue";
  public activeClue: ClueState | null = null;
  public phase: MatchPhase = "menu";
  public roster: TeamRosterEntry[] = [];
  public score = 0;
  public correctGuesses = 0;
  public streak = 0;
  public lang: Lang = "en";
  public difficulty: Difficulty = "medium";
  public aiBusy = false;

  public onStateChange: (() => void) | null = null;
  public onMatchEnd: ((res: WordSpyMatchResult) => void) | null = null;

  private aiTimer: number | null = null;

  public startMatch(
    playerName: string,
    team: TeamColor,
    role: PlayerRole,
    lang: Lang,
    botsEnabled: boolean,
    botCount: number,
    difficulty: Difficulty
  ): void {
    this.clearTimers();
    this.humanTeam = team;
    this.humanRole = role;
    this.lang = lang;
    this.difficulty = difficulty;
    this.score = 0;
    this.correctGuesses = 0;
    this.streak = 0;
    this.activeClue = null;
    this.aiBusy = false;

    const firstTeam: TeamColor = Math.random() < 0.5 ? "blue" : "red";
    this.currentTurn = firstTeam;

    const roles: CardRole[] = [];
    const secondTeam: TeamColor = firstTeam === "blue" ? "red" : "blue";
    for (let i = 0; i < 9; i++) roles.push(firstTeam);
    for (let i = 0; i < 8; i++) roles.push(secondTeam);
    for (let i = 0; i < 7; i++) roles.push("neutral");
    roles.push("assassin");
    this.shuffle(roles);

    const pool = [...WORD_BANK];
    this.shuffle(pool);
    const chosen = pool.slice(0, 25);

    this.cards = chosen.map((entry, idx) => ({
      index: idx,
      word: entry[lang],
      tags: entry.tags,
      role: roles[idx] ?? "neutral",
      revealed: false
    }));

    this.roster = [{ name: playerName, team, isBot: false }];
    const totalBots = botsEnabled ? Math.max(1, Math.min(7, botCount)) : 3;
    for (let i = 1; i <= totalBots; i++) {
      const botTeam: TeamColor = i % 2 === 1 ? (team === "blue" ? "red" : "blue") : team;
      this.roster.push({ name: `Bot ${i}`, team: botTeam, isBot: true });
    }

    this.phase = "playing";
    this.onStateChange?.();
    this.scheduleTurnAction();
  }

  public clearTimers(): void {
    if (this.aiTimer !== null) {
      window.clearTimeout(this.aiTimer);
      this.aiTimer = null;
    }
  }

  public remainingCount(team: TeamColor): number {
    return this.cards.filter((c) => !c.revealed && c.role === team).length;
  }

  public isHumanSpymasterTurn(): boolean {
    return (
      this.phase === "playing" &&
      this.humanRole === "spymaster" &&
      this.currentTurn === this.humanTeam &&
      this.activeClue === null
    );
  }

  public isHumanOperativeTurn(): boolean {
    return (
      this.phase === "playing" &&
      this.humanRole === "operative" &&
      this.currentTurn === this.humanTeam &&
      this.activeClue !== null
    );
  }

  public submitHumanClue(rawWord: string, count: number): boolean {
    if (!this.isHumanSpymasterTurn()) return false;
    const clean = rawWord.trim().toUpperCase();
    if (!clean || /\s/.test(clean)) return false;
    const onBoard = this.cards.some((c) => !c.revealed && c.word.toUpperCase() === clean);
    if (onBoard) return false;

    const clampedCount = Math.max(1, Math.min(9, Math.floor(count)));
    this.activeClue = {
      word: clean,
      count: clampedCount,
      guessesLeft: clampedCount + 1,
      team: this.currentTurn
    };
    sound.playClue();
    this.onStateChange?.();
    this.scheduleTurnAction();
    return true;
  }

  public pickCard(index: number, byHuman: boolean): void {
    if (this.phase !== "playing") return;
    if (byHuman && !this.isHumanOperativeTurn()) return;
    const card = this.cards[index];
    if (!card || card.revealed || !this.activeClue) return;

    card.revealed = true;
    const turnTeam = this.currentTurn;

    if (card.role === "assassin") {
      sound.playAssassin();
      const winner: TeamColor = turnTeam === "blue" ? "red" : "blue";
      this.finishMatch(winner, "assassin", byHuman);
      return;
    }

    if (card.role === turnTeam) {
      sound.playFlip(true);
      if (byHuman) {
        this.correctGuesses++;
        this.streak++;
        this.score += 120 + this.streak * 40;
      }
      if (this.remainingCount(turnTeam) === 0) {
        this.finishMatch(turnTeam, "cards", false);
        return;
      }
      this.activeClue.guessesLeft--;
      if (this.activeClue.guessesLeft <= 0) {
        this.advanceTurn();
      } else {
        this.onStateChange?.();
        if (!byHuman) this.scheduleTurnAction();
      }
    } else {
      sound.playFlip(false);
      this.streak = 0;
      if (card.role !== "neutral" && this.remainingCount(card.role) === 0) {
        this.finishMatch(card.role, "cards", false);
        return;
      }
      this.advanceTurn();
    }
  }

  public endTurn(): void {
    if (this.phase !== "playing") return;
    this.streak = 0;
    this.advanceTurn();
  }

  private advanceTurn(): void {
    this.activeClue = null;
    this.currentTurn = this.currentTurn === "blue" ? "red" : "blue";
    this.onStateChange?.();
    this.scheduleTurnAction();
  }

  private finishMatch(winnerTeam: TeamColor, reason: "cards" | "assassin", assassinByHuman: boolean): void {
    this.clearTimers();
    this.phase = "roundEnd";
    for (const c of this.cards) c.revealed = true;
    const won = winnerTeam === this.humanTeam;
    if (won) {
      this.score += 300;
      sound.playWin();
    }
    this.onStateChange?.();
    this.onMatchEnd?.({
      won,
      winnerTeam,
      reason,
      score: this.score,
      correctGuesses: this.correctGuesses,
      assassinHit: assassinByHuman
    });
  }

  private scheduleTurnAction(): void {
    this.clearTimers();
    if (this.phase !== "playing") return;

    const isHumanTurn = this.currentTurn === this.humanTeam;
    if (isHumanTurn) {
      if (this.humanRole === "operative" && this.activeClue === null) {
        // AI Spymaster generates a clue for the human Operative
        this.aiTimer = window.setTimeout(() => void this.runAiSpymaster(this.currentTurn), 650);
      } else if (this.humanRole === "spymaster" && this.activeClue !== null) {
        // AI Operative guesses based on human Spymaster's clue
        this.aiTimer = window.setTimeout(() => this.runAiOperativeGuess(this.currentTurn), 950);
      }
      return;
    }

    // Rival AI team turn
    if (this.activeClue === null) {
      this.aiTimer = window.setTimeout(() => void this.runAiSpymaster(this.currentTurn), 750);
    } else {
      this.aiTimer = window.setTimeout(() => this.runAiOperativeGuess(this.currentTurn), 950);
    }
  }

  private async runAiSpymaster(team: TeamColor): Promise<void> {
    if (this.phase !== "playing" || this.currentTurn !== team || this.activeClue !== null) return;
    this.aiBusy = true;
    this.onStateChange?.();

    const conceptPlan = this.pickBestConceptClue(team);
    let clueWord = conceptPlan.clueWord;
    let clueCount = conceptPlan.count;

    if (coop.isInIframe()) {
      const targetWords = conceptPlan.matchedWords.slice(0, 3).join(", ");
      const forbiddenWords = this.cards
        .filter((c) => !c.revealed)
        .map((c) => c.word);
      const res = await coop.ai.chat({
        model: "0.6B",
        prompt: `Give ONE single-word clue for: ${targetWords}. Avoid board words.`,
        system_prompt: "Output exactly one uppercase clue word and nothing else.",
        restrictions: {
          language: this.lang,
          max_tokens: 16,
          max_chars: 28,
          temperature: 0.4,
          forbidden_words: forbiddenWords
        }
      });
      if (this.phase !== "playing" || this.currentTurn !== team) {
        this.aiBusy = false;
        return;
      }
      if (res.ok && res.reply) {
        const token = res.reply.trim().split(/[\s,.;:!?]+/)[0]?.toUpperCase() ?? "";
        const valid =
          token.length >= 3 &&
          /^[A-ZÀ-ÖØ-Þ]+$/i.test(token) &&
          !this.cards.some((c) => !c.revealed && c.word.toUpperCase() === token);
        if (valid) clueWord = token;
      }
    }

    this.aiBusy = false;
    if (this.phase !== "playing" || this.currentTurn !== team) return;
    this.activeClue = {
      word: clueWord,
      count: clueCount,
      guessesLeft: clueCount + 1,
      team
    };
    sound.playClue();
    this.onStateChange?.();
    this.scheduleTurnAction();
  }

  private pickBestConceptClue(team: TeamColor): { clueWord: string; count: number; matchedWords: string[] } {
    const unrevealed = this.cards.filter((c) => !c.revealed);
    const own = unrevealed.filter((c) => c.role === team);
    const assassin = unrevealed.find((c) => c.role === "assassin");
    const other = unrevealed.filter((c) => c.role !== team);

    let bestTag = "nature";
    let bestScore = -999;
    let bestMatches: string[] = [];

    for (const tag of Object.keys(CONCEPT_CLUES)) {
      const ownMatches = own.filter((c) => c.tags.includes(tag));
      if (ownMatches.length === 0) continue;
      const assassinPenalty = assassin && assassin.tags.includes(tag) ? 10 : 0;
      const oppPenalty = other.filter((c) => c.tags.includes(tag)).length * 1.4;
      const sc = ownMatches.length * 2.2 - oppPenalty - assassinPenalty;
      if (sc > bestScore) {
        bestScore = sc;
        bestTag = tag;
        bestMatches = ownMatches.map((c) => c.word);
      }
    }

    const clueEntry = CONCEPT_CLUES[bestTag] ?? CONCEPT_CLUES["nature"]!;
    let clueWord = clueEntry[this.lang];
    if (unrevealed.some((c) => c.word.toUpperCase() === clueWord.toUpperCase())) {
      clueWord = this.lang === "fr" ? "INDICE" : this.lang === "de" ? "CODE" : "SIGNAL";
    }
    const count = Math.max(1, Math.min(3, bestMatches.length));
    return { clueWord, count, matchedWords: bestMatches };
  }

  private runAiOperativeGuess(team: TeamColor): void {
    if (this.phase !== "playing" || this.currentTurn !== team || !this.activeClue) return;
    const unrevealed = this.cards.filter((c) => !c.revealed);
    if (unrevealed.length === 0) return;

    const clueWord = this.activeClue.word.toUpperCase();
    const matchingTag = Object.entries(CONCEPT_CLUES).find(
      ([, langs]) => langs[this.lang].toUpperCase() === clueWord
    )?.[0];

    // Score candidate cards according to clue tag & bot difficulty
    const accChance = this.difficulty === "hard" ? 0.9 : this.difficulty === "medium" ? 0.72 : 0.5;
    let chosen: BoardCard | undefined;

    if (matchingTag) {
      const taggedOwn = unrevealed.filter((c) => c.role === team && c.tags.includes(matchingTag));
      if (taggedOwn.length > 0 && Math.random() < accChance) {
        chosen = taggedOwn[Math.floor(Math.random() * taggedOwn.length)];
      }
    }

    if (!chosen) {
      const ownCards = unrevealed.filter((c) => c.role === team);
      const safePool = unrevealed.filter((c) => c.role !== "assassin");
      if (ownCards.length > 0 && Math.random() < accChance) {
        chosen = ownCards[Math.floor(Math.random() * ownCards.length)];
      } else if (safePool.length > 0) {
        chosen = safePool[Math.floor(Math.random() * safePool.length)];
      } else {
        chosen = unrevealed[0];
      }
    }

    if (!chosen) {
      this.endTurn();
      return;
    }

    // Stop after fulfilling the clue count most of the time
    if (this.activeClue.guessesLeft <= 1 && Math.random() < 0.75) {
      this.endTurn();
      return;
    }

    this.pickCard(chosen.index, false);
  }

  private shuffle<T>(arr: T[]): void {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i]!;
      arr[i] = arr[j]!;
      arr[j] = tmp;
    }
  }
}
