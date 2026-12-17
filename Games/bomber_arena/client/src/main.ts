import "./styles.css";
import { sound } from "./audio";
import { coop } from "./coop";
import { BomberEngine } from "./engine";
import { BomberRenderer } from "./renderer";
import type { ArenaId, BomberStats } from "./types";
import { BomberUI } from "./ui";

const DEFAULT_STATS: BomberStats = {
  wins: 0,
  matches: 0,
  bestScore: 0,
  eliminations: 0,
  cratesBroken: 0
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  const ui = new BomberUI(root);
  const engine = new BomberEngine();
  const renderer = new BomberRenderer(ui.canvas);

  let stats: BomberStats = { ...DEFAULT_STATS };
  let activeArena: ArenaId = "citadel";
  const keys = new Set<string>();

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
      const d = res.data as Partial<BomberStats>;
      stats = {
        wins: typeof d.wins === "number" ? d.wins : 0,
        matches: typeof d.matches === "number" ? d.matches : 0,
        bestScore: typeof d.bestScore === "number" ? d.bestScore : 0,
        eliminations: typeof d.eliminations === "number" ? d.eliminations : 0,
        cratesBroken: typeof d.cratesBroken === "number" ? d.cratesBroken : 0
      };
    }
    ui.setStats(stats);
  });

  ui.onToggleMute = () => {
    sound.muted = !sound.muted;
    return sound.muted;
  };

  ui.onStartMatch = (arena: ArenaId) => {
    activeArena = arena;
    const gs = coop.getSettings();
    engine.startMatch(coop.getPlayerName(), activeArena, gs.bots_enabled, gs.bot_count, gs.bot_difficulty);
  };

  engine.onMatchEnd = (res) => {
    stats.matches += 1;
    if (res.won) stats.wins += 1;
    stats.eliminations += res.kills;
    stats.cratesBroken += res.cratesBroken;
    if (res.score > stats.bestScore) stats.bestScore = res.score;
    ui.setStats(stats);
    ui.showMatchResult(res, stats.bestScore);
    coop.reportScore(res.score);
    void coop.data.set("stats", stats);
    coop.send({ event: "match_end", winner: res.winnerName, score: res.score });
  };

  window.addEventListener("keydown", (e) => {
    if (isTypingTarget(e.target)) return;
    if (e.code === "Space") {
      e.preventDefault();
      engine.placeBomb("human");
      return;
    }
    if (e.code === "KeyE" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      engine.kickAdjacentBomb("human");
      return;
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  const handleResize = (): void => renderer.resize();
  window.addEventListener("resize", handleResize);
  handleResize();

  let last = performance.now();
  const loop = (now: number): void => {
    const dt = (now - last) / 1000;
    last = now;
    let ix = 0;
    let iy = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;

    engine.update(dt, ix, iy);
    ui.updateHud(engine.elapsed, engine.players, engine.elapsed >= 75);
    renderer.render(engine, coop.getTheme(), coop.getLanguage());
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
