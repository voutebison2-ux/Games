import "./styles.css";
import { sound } from "./audio";
import { coop } from "./coop";
import { WordSpyEngine } from "./engine";
import type { WordSpyStats } from "./types";
import { WordSpyUI } from "./ui";

const DEFAULT_STATS: WordSpyStats = {
  wins: 0,
  matches: 0,
  bestScore: 0,
  correctGuesses: 0,
  assassinHits: 0
};

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  const ui = new WordSpyUI(root);
  const engine = new WordSpyEngine();
  let stats: WordSpyStats = { ...DEFAULT_STATS };

  ui.applyTheme(coop.getTheme());
  ui.applyLanguage(coop.getLanguage());
  ui.setPlayerName(coop.getPlayerName());

  coop.onLanguageChange((lang) => {
    ui.applyLanguage(lang);
    engine.lang = lang;
    ui.renderBoard(engine);
  });
  coop.onThemeChange((theme) => ui.applyTheme(theme));
  coop.onReady(async (snap) => {
    ui.applyTheme(snap.theme);
    ui.applyLanguage(snap.language);
    ui.setPlayerName(coop.getPlayerName());
    const res = await coop.data.get("stats");
    if (res.ok && !res.tampered && res.data && typeof res.data === "object") {
      const d = res.data as Partial<WordSpyStats>;
      stats = {
        wins: typeof d.wins === "number" ? d.wins : 0,
        matches: typeof d.matches === "number" ? d.matches : 0,
        bestScore: typeof d.bestScore === "number" ? d.bestScore : 0,
        correctGuesses: typeof d.correctGuesses === "number" ? d.correctGuesses : 0,
        assassinHits: typeof d.assassinHits === "number" ? d.assassinHits : 0
      };
    }
    ui.setStats(stats);
  });

  ui.onToggleMute = () => {
    sound.muted = !sound.muted;
    return sound.muted;
  };

  engine.onStateChange = () => ui.renderBoard(engine);

  ui.onStartMatch = (team, role) => {
    const gs = coop.getSettings();
    engine.startMatch(
      coop.getPlayerName(),
      team,
      role,
      coop.getLanguage(),
      gs.bots_enabled,
      gs.bot_count,
      gs.bot_difficulty
    );
  };

  ui.onCardClick = (index) => engine.pickCard(index, true);
  ui.onGiveClue = (word, count) => engine.submitHumanClue(word, count);
  ui.onEndTurn = () => engine.endTurn();

  engine.onMatchEnd = (res) => {
    stats.matches += 1;
    if (res.won) stats.wins += 1;
    stats.correctGuesses += res.correctGuesses;
    if (res.assassinHit) stats.assassinHits += 1;
    if (res.score > stats.bestScore) stats.bestScore = res.score;
    ui.setStats(stats);
    ui.showMatchResult(res, stats.bestScore);
    coop.reportScore(res.score);
    void coop.data.set("stats", stats);
    coop.send({ event: "match_end", winnerTeam: res.winnerTeam, score: res.score });
  };

  ui.renderBoard(engine);
}

void boot();
