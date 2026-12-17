import { soundEngine } from "./audio";
import { COOP } from "./coop";
import { DriftArenaGame } from "./game";
import { t, translateTrack } from "./i18n";
import "./styles.css";
import type {
  BotSettings,
  CoopLobbyInfo,
  CoopTheme,
  Difficulty,
  DriftStats,
  Language,
  RaceHud,
  TrackId,
} from "./types";

function escapeHtml(raw: string): string {
  return raw.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function parseStats(raw: unknown): DriftStats {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    races_played: typeof r.races_played === "number" ? Math.max(0, Math.floor(r.races_played)) : 0,
    races_won: typeof r.races_won === "number" ? Math.max(0, Math.floor(r.races_won)) : 0,
    best_score: typeof r.best_score === "number" ? Math.max(0, Math.floor(r.best_score)) : 0,
    best_drift_combo:
      typeof r.best_drift_combo === "number" ? Math.max(0, Math.floor(r.best_drift_combo)) : 0,
    total_drift_points:
      typeof r.total_drift_points === "number"
        ? Math.max(0, Math.floor(r.total_drift_points))
        : 0,
  };
}

function applyThemeCss(theme: CoopTheme): void {
  const s = document.documentElement.style;
  document.documentElement.dataset.theme = theme.mode;
  s.setProperty("--coop-bg", theme.bg);
  s.setProperty("--coop-surface", theme.surface);
  s.setProperty("--coop-card", theme.card);
  s.setProperty("--coop-border", theme.border);
  s.setProperty("--coop-text", theme.text);
  s.setProperty("--coop-muted", theme.muted);
  s.setProperty("--coop-accent", theme.accent);
}

function main(): void {
  const root = document.getElementById("app");
  if (!root) return;

  let lang: Language = COOP.getLanguage();
  let settings: BotSettings = COOP.getSettings();
  let trackId: TrackId = "harbor";
  let stats: DriftStats = {
    races_played: 0,
    races_won: 0,
    best_score: 0,
    best_drift_combo: 0,
    total_drift_points: 0,
  };
  let statsTampered = false;
  let lobbies: CoopLobbyInfo[] = [];
  let settingsOpen = false;
  let lobbiesOpen = false;
  let latestHud: RaceHud | null = null;
  let lastScore = 0;

  root.innerHTML = `
    <header class="topbar" id="topbar"></header>
    <div class="stage-wrap">
      <canvas id="drift-canvas"></canvas>
      <div class="hud-bar" id="hud-bar"></div>
      <div class="hud-bottom-left" id="hud-bottom"></div>
      <div class="countdown-center hidden" id="countdown-el"></div>
      <div class="overlay" id="menu-overlay"></div>
    </div>
    <div class="modal-backdrop hidden" id="settings-modal"></div>
    <div class="modal-backdrop hidden" id="lobbies-modal"></div>
  `;

  const topbar = root.querySelector<HTMLElement>("#topbar")!;
  const canvas = root.querySelector<HTMLCanvasElement>("#drift-canvas")!;
  const hudBar = root.querySelector<HTMLElement>("#hud-bar")!;
  const hudBottom = root.querySelector<HTMLElement>("#hud-bottom")!;
  const countdownEl = root.querySelector<HTMLElement>("#countdown-el")!;
  const menuOverlay = root.querySelector<HTMLElement>("#menu-overlay")!;
  const settingsModal = root.querySelector<HTMLElement>("#settings-modal")!;
  const lobbiesModal = root.querySelector<HTMLElement>("#lobbies-modal")!;

  const renderTopbar = (): void => {
    topbar.innerHTML = `
      <div class="brand-group">
        <span class="brand-title">${escapeHtml(t(lang, "title"))}</span>
        <span class="pill">${escapeHtml(COOP.getPlayerName())}</span>
        <span class="pill">${escapeHtml(COOP.getLobby())}</span>
        <span class="pill">${escapeHtml(translateTrack(lang, trackId))}</span>
      </div>
      <div class="topbar-controls">
        <button type="button" class="btn" id="btn-lobbies">${escapeHtml(t(lang, "lobbiesBtn"))}</button>
        <button type="button" class="btn" id="btn-settings">${escapeHtml(t(lang, "settingsBtn"))}</button>
        <button type="button" class="btn" id="btn-sfx">${escapeHtml(soundEngine.isMuted() ? t(lang, "sfxOff") : t(lang, "sfxOn"))}</button>
        <button type="button" class="btn danger" id="btn-leave">${escapeHtml(t(lang, "leaveBtn"))}</button>
      </div>
    `;
    topbar.querySelector("#btn-lobbies")?.addEventListener("click", () => {
      lobbiesOpen = true;
      void refreshLobbies();
      renderLobbies();
    });
    topbar.querySelector("#btn-settings")?.addEventListener("click", () => {
      settingsOpen = true;
      renderSettings();
    });
    topbar.querySelector("#btn-sfx")?.addEventListener("click", () => {
      soundEngine.setMuted(!soundEngine.isMuted());
      renderTopbar();
    });
    topbar.querySelector("#btn-leave")?.addEventListener("click", () => {
      game.destroy();
      COOP.leave();
    });
  };

  const renderHud = (hud: RaceHud): void => {
    latestHud = hud;
    if (hud.phase === "menu") {
      hudBar.innerHTML = "";
      hudBottom.innerHTML = "";
      countdownEl.classList.add("hidden");
      return;
    }

    if (hud.phase === "countdown") {
      countdownEl.classList.remove("hidden");
      countdownEl.textContent = hud.countdown > 0 ? String(hud.countdown) : t(lang, "goLabel");
    } else {
      countdownEl.classList.add("hidden");
    }

    hudBar.innerHTML = `
      <span class="hud-pill">${escapeHtml(t(lang, "posLabel"))}: ${hud.position}/${hud.totalCars}</span>
      <span class="hud-pill">${escapeHtml(t(lang, "lapLabel"))}: ${hud.lap}/${hud.totalLaps}</span>
      <span class="hud-pill">${hud.speedKmh} ${escapeHtml(t(lang, "speedUnit"))}</span>
      <span class="hud-pill">${escapeHtml(t(lang, "driftLabel"))}: ${hud.driftScore}</span>
      ${
        hud.activeDrift > 0
          ? `<span class="hud-pill drift-live">${escapeHtml(t(lang, "comboLabel"))} +${Math.round(hud.activeDrift)} ×${hud.driftMultiplier}</span>`
          : ""
      }
    `;

    hudBottom.innerHTML = `
      ${hud.engineerMsg ? `<div class="engineer-pill">${escapeHtml(hud.engineerMsg)}</div>` : ""}
      <div class="nitro-track"><div class="nitro-fill" style="width:${hud.nitro}%"></div></div>
    `;
  };

  const renderMenu = (): void => {
    const finished = latestHud?.phase === "finished";
    menuOverlay.classList.remove("hidden");

    const podiumHtml =
      finished && latestHud
        ? `
        <div style="font-weight:800;text-align:center;color:var(--coop-accent);">${escapeHtml(t(lang, "finishTitle"))}</div>
        <div style="text-align:center;font-size:13px;">${escapeHtml(t(lang, "scoreLabel", { score: lastScore }))}</div>
        ${latestHud.podium
          .map(
            (r, idx) =>
              `<div class="podium-row ${r.isPlayer ? "me" : ""}"><span>#${idx + 1} ${escapeHtml(r.name)}</span><span>${r.driftScore} pts</span></div>`
          )
          .join("")}
      `
        : "";

    menuOverlay.innerHTML = `
      <div class="menu-card">
        <div style="font-size:22px;font-weight:900;text-align:center;color:var(--coop-accent);">${escapeHtml(t(lang, "title"))}</div>
        ${podiumHtml}
        <div class="track-grid">
          ${(["harbor", "neon", "alpine"] as const)
            .map(
              (tid) =>
                `<button type="button" class="track-btn ${trackId === tid ? "active" : ""}" data-track="${tid}">${escapeHtml(translateTrack(lang, tid))}</button>`
            )
            .join("")}
        </div>
        <button type="button" class="btn primary" id="btn-start-race">${escapeHtml(finished ? t(lang, "raceAgainBtn") : t(lang, "startRaceBtn"))}</button>
        <div style="font-size:12px;text-align:center;color:var(--coop-muted);">${escapeHtml(t(lang, "controlsHint"))}</div>
      </div>
    `;

    menuOverlay.querySelectorAll<HTMLButtonElement>("[data-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        trackId = btn.dataset.track as TrackId;
        game.setTrack(trackId);
        renderTopbar();
        renderMenu();
      });
    });

    menuOverlay.querySelector("#btn-start-race")?.addEventListener("click", () => {
      menuOverlay.classList.add("hidden");
      game.setPlayerName(COOP.getPlayerName());
      game.setSettings(settings);
      game.startRace();
    });
  };

  const renderSettings = (): void => {
    settingsModal.classList.toggle("hidden", !settingsOpen);
    if (!settingsOpen) return;
    settingsModal.innerHTML = `
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${escapeHtml(t(lang, "settingsTitle"))}</strong>
          <button type="button" class="btn" id="close-settings">${escapeHtml(t(lang, "closeBtn"))}</button>
        </div>
        <label class="setting-row">
          <span>${escapeHtml(t(lang, "enableBots"))}</span>
          <input type="checkbox" id="opt-bots" ${settings.bots_enabled ? "checked" : ""} />
        </label>
        <label class="setting-row">
          <span>${escapeHtml(t(lang, "botCount"))}</span>
          <input type="number" id="opt-count" min="0" max="5" value="${settings.bot_count}" />
        </label>
        <label class="setting-row">
          <span>${escapeHtml(t(lang, "botDifficulty"))}</span>
          <select id="opt-diff">
            <option value="easy" ${settings.bot_difficulty === "easy" ? "selected" : ""}>${escapeHtml(t(lang, "diffEasy"))}</option>
            <option value="medium" ${settings.bot_difficulty === "medium" ? "selected" : ""}>${escapeHtml(t(lang, "diffMedium"))}</option>
            <option value="hard" ${settings.bot_difficulty === "hard" ? "selected" : ""}>${escapeHtml(t(lang, "diffHard"))}</option>
          </select>
        </label>
        <strong>${escapeHtml(t(lang, "statsTitle"))}</strong>
        ${statsTampered ? `<div style="color:#ef4444;font-size:12px;">${escapeHtml(t(lang, "statsTampered"))}</div>` : ""}
        <div class="stats-grid">
          <div class="stat-box"><div class="stat-val">${stats.races_played}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsRaces"))}</div></div>
          <div class="stat-box"><div class="stat-val">${stats.races_won}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsWins"))}</div></div>
          <div class="stat-box"><div class="stat-val">${stats.best_score}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsBestScore"))}</div></div>
        </div>
      </div>
    `;
    settingsModal.querySelector("#close-settings")?.addEventListener("click", () => {
      settingsOpen = false;
      renderSettings();
    });
    settingsModal.querySelector<HTMLInputElement>("#opt-bots")?.addEventListener("change", (e) => {
      settings.bots_enabled = (e.currentTarget as HTMLInputElement).checked;
      game.setSettings(settings);
    });
    settingsModal.querySelector<HTMLInputElement>("#opt-count")?.addEventListener("change", (e) => {
      settings.bot_count = Math.max(0, Math.min(5, Number((e.currentTarget as HTMLInputElement).value) || 0));
      game.setSettings(settings);
    });
    settingsModal.querySelector<HTMLSelectElement>("#opt-diff")?.addEventListener("change", (e) => {
      settings.bot_difficulty = (e.currentTarget as HTMLSelectElement).value as Difficulty;
      game.setSettings(settings);
    });
  };

  const refreshLobbies = async (): Promise<void> => {
    if (!COOP.isInIframe()) {
      lobbies = [];
      renderLobbies();
      return;
    }
    const res = await COOP.lobby.list();
    lobbies = res.ok && Array.isArray(res.lobbies) ? res.lobbies : [];
    renderLobbies();
  };

  const renderLobbies = (): void => {
    lobbiesModal.classList.toggle("hidden", !lobbiesOpen);
    if (!lobbiesOpen) return;
    const supported = COOP.isInIframe();
    const active = COOP.getLobby();
    const listHtml = !supported
      ? `<div style="font-size:12px;color:var(--coop-muted);">${escapeHtml(t(lang, "lobbyUnavailable"))}</div>`
      : lobbies.length === 0
      ? `<div style="font-size:12px;color:var(--coop-muted);">${escapeHtml(t(lang, "noLobbies"))}</div>`
      : lobbies
          .map(
            (l) => `
          <div class="lobby-row">
            <div>
              <div><strong>${escapeHtml(l.name)}</strong> ${l.id === active ? `(${escapeHtml(t(lang, "activeBadge"))})` : ""}</div>
              <div style="opacity:0.75;">${escapeHtml(t(lang, "lobbyMembersCount", { players: l.players, max: l.max, host: l.host }))}</div>
            </div>
            ${
              l.id === active
                ? `<button type="button" class="btn danger" data-leave="${escapeHtml(l.id)}">${escapeHtml(t(lang, "leaveLobbyBtn"))}</button>`
                : `<button type="button" class="btn" data-join="${escapeHtml(l.id)}">${escapeHtml(t(lang, "joinBtn"))}</button>`
            }
          </div>
        `
          )
          .join("");

    lobbiesModal.innerHTML = `
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${escapeHtml(t(lang, "lobbiesTitle"))}</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn" id="refresh-lobbies">${escapeHtml(t(lang, "refreshBtn"))}</button>
            <button type="button" class="btn" id="close-lobbies">${escapeHtml(t(lang, "closeBtn"))}</button>
          </div>
        </div>
        ${
          supported
            ? `
          <form class="chat-form" id="create-lobby-form">
            <input class="chat-input" id="new-lobby-name" placeholder="${escapeHtml(t(lang, "lobbyNamePlaceholder"))}" />
            <button type="submit" class="btn">${escapeHtml(t(lang, "createLobbyBtn"))}</button>
          </form>
          <form class="chat-form" id="rename-lobby-form">
            <input class="chat-input" id="rename-lobby-name" placeholder="${escapeHtml(t(lang, "renamePlaceholder"))}" />
            <button type="submit" class="btn">${escapeHtml(t(lang, "renameBtn"))}</button>
          </form>
        `
            : ""
        }
        ${listHtml}
      </div>
    `;
    lobbiesModal.querySelector("#close-lobbies")?.addEventListener("click", () => {
      lobbiesOpen = false;
      renderLobbies();
    });
    lobbiesModal.querySelector("#refresh-lobbies")?.addEventListener("click", () => {
      void refreshLobbies();
    });
    lobbiesModal.querySelector("#create-lobby-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = lobbiesModal.querySelector<HTMLInputElement>("#new-lobby-name");
      const val = inp?.value.trim();
      if (val) {
        void COOP.lobby.create(val, 6).then((res) => {
          if (res.ok && res.lobby) COOP.setActiveLobby(res.lobby.id);
          if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
          renderTopbar();
          renderLobbies();
        });
      }
    });
    lobbiesModal.querySelector("#rename-lobby-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = lobbiesModal.querySelector<HTMLInputElement>("#rename-lobby-name");
      const val = inp?.value.trim();
      if (val) {
        void COOP.lobby.rename(COOP.getLobby(), val).then((res) => {
          if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
          renderLobbies();
        });
      }
    });
    lobbiesModal.querySelectorAll<HTMLButtonElement>("[data-join]").forEach((b) => {
      b.addEventListener("click", () => {
        const lid = b.dataset.join;
        if (lid) {
          void COOP.lobby.join(lid).then((res) => {
            if (res.ok) COOP.setActiveLobby(res.lobby?.id || lid);
            if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
            renderTopbar();
            renderLobbies();
          });
        }
      });
    });
    lobbiesModal.querySelectorAll<HTMLButtonElement>("[data-leave]").forEach((b) => {
      b.addEventListener("click", () => {
        const lid = b.dataset.leave;
        if (lid) {
          void COOP.lobby.leave(lid).then((res) => {
            if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
            renderLobbies();
          });
        }
      });
    });
  };

  const askEngineer = (promptText: string): void => {
    if (!COOP.isInIframe()) return;
    void COOP.ai
      .chat({
        model: "0.6B",
        system_prompt: "You are a crisp 2D drift racing engineer. Reply in one short radio sentence under 14 words.",
        prompt: promptText,
        restrictions: { language: lang, max_tokens: 42, max_chars: 120 },
      })
      .then((res) => {
        if (res.ok && res.reply) game.setEngineerMsg(res.reply);
      })
      .catch(() => {});
  };

  const game = new DriftArenaGame(canvas, trackId, settings, COOP.getTheme(), {
    onHud: renderHud,
    onLapCompleted: (lap, totalLaps) => {
      askEngineer(`Driver ${COOP.getPlayerName()} started lap ${lap} of ${totalLaps} on ${trackId}.`);
    },
    onRaceFinished: (pos, score, driftScore, bestCombo) => {
      lastScore = score;
      stats = {
        races_played: stats.races_played + 1,
        races_won: stats.races_won + (pos === 1 ? 1 : 0),
        best_score: Math.max(stats.best_score, score),
        best_drift_combo: Math.max(stats.best_drift_combo, bestCombo),
        total_drift_points: stats.total_drift_points + driftScore,
      };
      void COOP.data.set("stats", stats);
      COOP.reportScore(score);
      askEngineer(`Driver ${COOP.getPlayerName()} finished P${pos} with ${driftScore} drift points!`);
      renderMenu();
    },
  });

  COOP.onLanguageChange((next) => {
    lang = next;
    renderTopbar();
    if (!menuOverlay.classList.contains("hidden")) renderMenu();
    if (settingsOpen) renderSettings();
    if (lobbiesOpen) renderLobbies();
  });

  COOP.onThemeChange((theme) => {
    applyThemeCss(theme);
    game.setTheme(theme);
  });

  COOP.onSettingsChange((next) => {
    settings = next;
    game.setSettings(next);
    if (settingsOpen) renderSettings();
  });

  COOP.onReady(async (state) => {
    lang = state.language;
    settings = state.settings;
    applyThemeCss(state.theme);
    game.setTheme(state.theme);
    game.setPlayerName(state.player.name || "Player");
    game.setSettings(settings);

    if (COOP.isInIframe()) {
      const res = await COOP.data.get("stats");
      if (res.ok) {
        stats = parseStats(res.data);
        statsTampered = Boolean(res.tampered);
      }
    }
    renderTopbar();
    renderMenu();
  });
}

main();
