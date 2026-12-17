import "./styles.css";
import { sound } from "./audio";
import { BlockClashMatch } from "./board";
import { coop } from "./coop";
import { BlockClashRenderer } from "./renderer";
import type { BlockStats } from "./types";
import { BlockClashUI } from "./ui";

const DEFAULT_STATS: BlockStats = {
  wins: 0,
  matches: 0,
  bestScore: 0,
  totalLines: 0,
  tSpins: 0
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  const ui = new BlockClashUI(root);
  const match = new BlockClashMatch();
  const renderer = new BlockClashRenderer(ui.canvas);

  let stats: BlockStats = { ...DEFAULT_STATS };
  const heldKeys = new Set<string>();
  let dasDir: -1 | 0 | 1 = 0;
  let dasTimer = 0;
  let softDropTimer = 0;

  ui.applyTheme(coop.getTheme());
  ui.applyLanguage(coop.getLanguage());
  ui.setPlayerName(coop.getPlayerName());

  coop.onLanguageChange((lang) => ui.applyLanguage(lang));
  coop.onThemeChange((theme) => ui.applyTheme(theme));
  coop.onReady(async (snap) => {
    ui.applyTheme(snap.theme);
    ui.applyLanguage(snap.language);
    ui.setPlayerName(coop.getPlayerName());
    const res = await coop.data.get("stats");
    if (res.ok && !res.tampered && res.data && typeof res.data === "object") {
      const d = res.data as Partial<BlockStats>;
      stats = {
        wins: typeof d.wins === "number" ? d.wins : 0,
        matches: typeof d.matches === "number" ? d.matches : 0,
        bestScore: typeof d.bestScore === "number" ? d.bestScore : 0,
        totalLines: typeof d.totalLines === "number" ? d.totalLines : 0,
        tSpins: typeof d.tSpins === "number" ? d.tSpins : 0
      };
    }
    ui.setStats(stats);
  });

  ui.onToggleMute = () => {
    sound.muted = !sound.muted;
    return sound.muted;
  };

  ui.onTargetChange = (target) => {
    match.targetMode = target;
  };

  ui.onStartMatch = (mode) => {
    const gs = coop.getSettings();
    match.start(coop.getPlayerName(), mode, gs.bots_enabled, gs.bot_count, gs.bot_difficulty);
  };

  match.onMatchEnd = (won, winnerName, human) => {
    stats.matches += 1;
    if (won) stats.wins += 1;
    stats.totalLines += human.lines;
    stats.tSpins += human.tSpins;
    if (human.score > stats.bestScore) stats.bestScore = human.score;
    ui.setStats(stats);
    ui.showMatchResult(won, winnerName, human, stats.bestScore);
    coop.reportScore(human.score);
    void coop.data.set("stats", stats);
    coop.send({ event: "match_end", winner: winnerName, score: human.score });
  };

  window.addEventListener("keydown", (e) => {
    if (isTypingTarget(e.target)) return;
    const human = match.getHuman();
    if (match.phase !== "playing" || !human || !human.alive) return;

    if (e.code === "ArrowLeft" || e.code === "KeyA" && false) {
      e.preventDefault();
    }
    if (e.code === "ArrowLeft") {
      e.preventDefault();
      if (!heldKeys.has(e.code)) {
        human.moveHorizontal(-1);
        dasDir = -1;
        dasTimer = 0.14;
      }
      heldKeys.add(e.code);
      return;
    }
    if (e.code === "ArrowRight") {
      e.preventDefault();
      if (!heldKeys.has(e.code)) {
        human.moveHorizontal(1);
        dasDir = 1;
        dasTimer = 0.14;
      }
      heldKeys.add(e.code);
      return;
    }
    if (e.code === "ArrowDown") {
      e.preventDefault();
      heldKeys.add(e.code);
      return;
    }
    if (e.code === "ArrowUp" || e.code === "KeyX") {
      e.preventDefault();
      if (!e.repeat) human.rotate(1);
      return;
    }
    if (e.code === "KeyZ") {
      e.preventDefault();
      if (!e.repeat) human.rotate(-1);
      return;
    }
    if (e.code === "KeyA") {
      e.preventDefault();
      if (!e.repeat) human.rotate(2);
      return;
    }
    if (e.code === "KeyC" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      e.preventDefault();
      if (!e.repeat) human.holdPiece();
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) {
        const ev = human.hardDrop();
        if (ev && ev.attack > 0 && match.mode === "versus") {
          match.dispatchAttack(human, ev.attack);
        }
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
    if (e.code === "ArrowLeft" && dasDir === -1) dasDir = heldKeys.has("ArrowRight") ? 1 : 0;
    if (e.code === "ArrowRight" && dasDir === 1) dasDir = heldKeys.has("ArrowLeft") ? -1 : 0;
  });

  const handleResize = (): void => renderer.resize();
  window.addEventListener("resize", handleResize);
  handleResize();

  let last = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const human = match.getHuman();
    if (match.phase === "playing" && human && human.alive) {
      if (dasDir !== 0) {
        dasTimer -= dt;
        while (dasTimer <= 0) {
          human.moveHorizontal(dasDir);
          dasTimer += 0.035;
        }
      }
      if (heldKeys.has("ArrowDown")) {
        softDropTimer -= dt;
        while (softDropTimer <= 0) {
          human.softDrop();
          softDropTimer += 0.04;
        }
      } else {
        softDropTimer = 0;
      }
    }

    match.step(dt);
    ui.updateHud(human);
    renderer.render(match, coop.getTheme(), coop.getLanguage());
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
