import "./styles.css";
import { sound } from "./audio";
import { coop } from "./coop";
import { TankEngine } from "./engine";
import { TankRenderer } from "./renderer";
import type { TankStats } from "./types";
import { TankUI } from "./ui";

const DEFAULT_STATS: TankStats = {
  wins: 0,
  matches: 0,
  bestScore: 0,
  kills: 0,
  ricochetKills: 0
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  const ui = new TankUI(root);
  const engine = new TankEngine();
  const renderer = new TankRenderer(ui.canvas);

  let stats: TankStats = { ...DEFAULT_STATS };
  const keys = new Set<string>();
  let mouseAimAngle: number | null = null;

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
      const d = res.data as Partial<TankStats>;
      stats = {
        wins: typeof d.wins === "number" ? d.wins : 0,
        matches: typeof d.matches === "number" ? d.matches : 0,
        bestScore: typeof d.bestScore === "number" ? d.bestScore : 0,
        kills: typeof d.kills === "number" ? d.kills : 0,
        ricochetKills: typeof d.ricochetKills === "number" ? d.ricochetKills : 0
      };
    }
    ui.setStats(stats);
  });

  ui.onToggleMute = () => {
    sound.muted = !sound.muted;
    return sound.muted;
  };

  ui.onStartMatch = (arena, mode) => {
    const gs = coop.getSettings();
    engine.startMatch(coop.getPlayerName(), arena, mode, gs.bots_enabled, gs.bot_count, gs.bot_difficulty);
  };

  engine.onMatchEnd = (res) => {
    stats.matches += 1;
    if (res.won) stats.wins += 1;
    stats.kills += res.kills;
    stats.ricochetKills += res.ricochetKills;
    if (res.score > stats.bestScore) stats.bestScore = res.score;
    ui.setStats(stats);
    ui.showMatchResult(res, stats.bestScore);
    coop.reportScore(res.score);
    void coop.data.set("stats", stats);
    coop.send({ event: "match_end", winner: res.winnerName, score: res.score });
  };

  ui.canvas.addEventListener("mousemove", (e) => {
    const human = engine.tanks[0];
    if (!human) return;
    const pt = renderer.screenToArena(e.clientX, e.clientY);
    mouseAimAngle = Math.atan2(pt.y - human.y, pt.x - human.x);
  });

  ui.canvas.addEventListener("mousedown", (e) => {
    if (engine.phase !== "playing") return;
    if (e.button === 0) {
      engine.fireTank("human");
    } else if (e.button === 2) {
      engine.triggerDash("human");
    }
  });

  ui.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    if (isTypingTarget(e.target)) return;
    if (e.code === "Space") {
      e.preventDefault();
      engine.fireTank("human");
      return;
    }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      engine.triggerDash("human");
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
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    let mx = 0;
    let my = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) my -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) my += 1;

    const human = engine.tanks[0];
    if (human) {
      if (keys.has("KeyQ")) {
        human.turretAngle -= 2.8 * dt;
        mouseAimAngle = human.turretAngle;
      }
      if (keys.has("KeyE")) {
        human.turretAngle += 2.8 * dt;
        mouseAimAngle = human.turretAngle;
      }
    }

    engine.update(dt, mx, my, mouseAimAngle);
    ui.updateHud(engine.tanks, engine.mode, engine.timeLeft);
    renderer.render(engine, coop.getTheme());
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
