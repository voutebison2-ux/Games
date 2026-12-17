import { soundEngine } from "./audio";
import { COOP } from "./coop";
import { SNAKE_SKINS, SnakeArenaEngine } from "./engine";
import { t, translateZonePhase } from "./i18n";
import "./styles.css";
import type { BotSettings, CoopLobbyInfo, CoopTheme, Difficulty, HudSnapshot, Language, SnakeStats } from "./types";

function escapeHtml(raw: string): string {
  return raw.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function parseStats(raw: unknown): SnakeStats {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    games_played: typeof r.games_played === "number" ? Math.max(0, Math.floor(r.games_played)) : 0,
    best_length: typeof r.best_length === "number" ? Math.max(0, Math.floor(r.best_length)) : 0,
    total_kills: typeof r.total_kills === "number" ? Math.max(0, Math.floor(r.total_kills)) : 0,
    best_kills: typeof r.best_kills === "number" ? Math.max(0, Math.floor(r.best_kills)) : 0,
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
  let skinIndex = 0;
  let stats: SnakeStats = { games_played: 0, best_length: 0, total_kills: 0, best_kills: 0 };
  let statsTampered = false;
  let lobbies: CoopLobbyInfo[] = [];
  let settingsOpen = false;
  let lobbiesOpen = false;
  let lastDeathMessage = "";
  let aiQuip = "";

  root.innerHTML = `
    <canvas id="snake-canvas"></canvas>
    <div class="hud-top-left" id="hud-left"></div>
    <div class="leaderboard-card hidden" id="hud-lb"></div>
    <div class="overlay" id="menu-overlay"></div>
    <div class="modal-backdrop hidden" id="settings-modal"></div>
    <div class="modal-backdrop hidden" id="lobbies-modal"></div>
  `;

  const canvas = root.querySelector<HTMLCanvasElement>("#snake-canvas")!;
  const hudLeft = root.querySelector<HTMLElement>("#hud-left")!;
  const hudLb = root.querySelector<HTMLElement>("#hud-lb")!;
  const menuOverlay = root.querySelector<HTMLElement>("#menu-overlay")!;
  const settingsModal = root.querySelector<HTMLElement>("#settings-modal")!;
  const lobbiesModal = root.querySelector<HTMLElement>("#lobbies-modal")!;

  const renderHud = (hud: HudSnapshot): void => {
    if (!hud.alive) {
      hudLeft.innerHTML = "";
      hudLb.classList.add("hidden");
      return;
    }
    hudLb.classList.remove("hidden");
    const zoneCls =
      hud.zone.phase === "shrinking"
        ? "zone-shrinking"
        : hud.zone.phase === "expanding"
        ? "zone-expanding"
        : "";
    hudLeft.innerHTML = `
      <div class="hud-row">
        <span class="pill">${escapeHtml(t(lang, "lengthLabel"))}: ${hud.length}</span>
        <span class="pill">${escapeHtml(t(lang, "killsLabel"))}: ${hud.kills}</span>
        <span class="pill">${escapeHtml(t(lang, "rankLabel"))}: #${hud.rank}/${hud.totalSnakes}</span>
        <span class="pill ${zoneCls}">${escapeHtml(translateZonePhase(lang, hud.zone.phase, hud.zone.timer))}</span>
      </div>
      ${hud.outsideZone ? `<div class="zone-alert">${escapeHtml(t(lang, "zoneWarning"))}</div>` : ""}
    `;
    hudLb.innerHTML = `
      <div class="lb-title">${escapeHtml(t(lang, "leaderboardTitle"))}</div>
      ${hud.leaderboard
        .map(
          (row, idx) =>
            `<div class="lb-row ${row.isPlayer ? "me" : ""}"><span>${idx + 1}. ${escapeHtml(row.name)}</span><span>${row.length}</span></div>`
        )
        .join("")}
    `;
  };

  const renderMenu = (): void => {
    const skin = SNAKE_SKINS[skinIndex]!;
    const dots = skin.colors
      .map((c) => `<span class="swatch-dot" style="background:${c}"></span>`)
      .join("");
    menuOverlay.classList.remove("hidden");
    menuOverlay.innerHTML = `
      <div class="menu-card">
        <div class="menu-title">${escapeHtml(t(lang, "title"))}</div>
        ${lastDeathMessage ? `<div class="zone-alert" style="text-align:center;">${escapeHtml(lastDeathMessage)}</div>` : ""}
        <div class="locked-pseudo">${escapeHtml(COOP.getPlayerName())} • ${escapeHtml(COOP.getLobby())}</div>
        <div class="ai-banner">${escapeHtml(t(lang, "bestLength", { val: stats.best_length }))}</div>
        <div class="skin-row">
          <button type="button" class="btn" id="btn-prev-skin">◀</button>
          <div class="skin-swatch">${dots}<span>${escapeHtml(skin.name)}</span></div>
          <button type="button" class="btn" id="btn-next-skin">▶</button>
        </div>
        <button type="button" class="btn primary" id="btn-play">${escapeHtml(lastDeathMessage ? t(lang, "playAgainBtn") : t(lang, "playBtn"))}</button>
        <div class="btn-row">
          <button type="button" class="btn" id="btn-lobbies">${escapeHtml(t(lang, "lobbiesBtn"))}</button>
          <button type="button" class="btn" id="btn-settings">${escapeHtml(t(lang, "settingsBtn"))}</button>
          <button type="button" class="btn" id="btn-sfx">${escapeHtml(soundEngine.isMuted() ? t(lang, "sfxOff") : t(lang, "sfxOn"))}</button>
          <button type="button" class="btn danger" id="btn-leave">${escapeHtml(t(lang, "leaveBtn"))}</button>
        </div>
        <div class="ai-banner">${escapeHtml(aiQuip || t(lang, "controlsHint"))}</div>
      </div>
    `;

    menuOverlay.querySelector("#btn-prev-skin")?.addEventListener("click", () => {
      skinIndex = (skinIndex - 1 + SNAKE_SKINS.length) % SNAKE_SKINS.length;
      engine.setSkinIndex(skinIndex);
      renderMenu();
    });
    menuOverlay.querySelector("#btn-next-skin")?.addEventListener("click", () => {
      skinIndex = (skinIndex + 1) % SNAKE_SKINS.length;
      engine.setSkinIndex(skinIndex);
      renderMenu();
    });
    menuOverlay.querySelector("#btn-play")?.addEventListener("click", () => {
      lastDeathMessage = "";
      menuOverlay.classList.add("hidden");
      engine.setPlayerName(COOP.getPlayerName());
      engine.setSettings(settings);
      engine.startMatch();
    });
    menuOverlay.querySelector("#btn-lobbies")?.addEventListener("click", () => {
      lobbiesOpen = true;
      void refreshLobbies();
      renderLobbies();
    });
    menuOverlay.querySelector("#btn-settings")?.addEventListener("click", () => {
      settingsOpen = true;
      renderSettings();
    });
    menuOverlay.querySelector("#btn-sfx")?.addEventListener("click", () => {
      soundEngine.setMuted(!soundEngine.isMuted());
      renderMenu();
    });
    menuOverlay.querySelector("#btn-leave")?.addEventListener("click", () => {
      engine.destroy();
      COOP.leave();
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
          <input type="number" id="opt-count" min="0" max="15" value="${settings.bot_count}" />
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
          <div class="stat-box"><div class="stat-val">${stats.games_played}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsGames"))}</div></div>
          <div class="stat-box"><div class="stat-val">${stats.best_length}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsBestLen"))}</div></div>
          <div class="stat-box"><div class="stat-val">${stats.total_kills}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsKills"))}</div></div>
        </div>
      </div>
    `;
    settingsModal.querySelector("#close-settings")?.addEventListener("click", () => {
      settingsOpen = false;
      renderSettings();
    });
    settingsModal.querySelector<HTMLInputElement>("#opt-bots")?.addEventListener("change", (e) => {
      settings.bots_enabled = (e.currentTarget as HTMLInputElement).checked;
      engine.setSettings(settings);
    });
    settingsModal.querySelector<HTMLInputElement>("#opt-count")?.addEventListener("change", (e) => {
      settings.bot_count = Math.max(0, Math.min(15, Number((e.currentTarget as HTMLInputElement).value) || 0));
      engine.setSettings(settings);
    });
    settingsModal.querySelector<HTMLSelectElement>("#opt-diff")?.addEventListener("change", (e) => {
      settings.bot_difficulty = (e.currentTarget as HTMLSelectElement).value as Difficulty;
      engine.setSettings(settings);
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
      ? `<div class="ai-banner">${escapeHtml(t(lang, "lobbyUnavailable"))}</div>`
      : lobbies.length === 0
      ? `<div class="ai-banner">${escapeHtml(t(lang, "noLobbies"))}</div>`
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
        void COOP.lobby.create(val, 10).then((res) => {
          if (res.ok && res.lobby) COOP.setActiveLobby(res.lobby.id);
          if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
          renderLobbies();
          renderMenu();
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
            renderLobbies();
            renderMenu();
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

  const engine = new SnakeArenaEngine(canvas, settings, COOP.getTheme(), {
    onHud: renderHud,
    onKill: () => {},
    onGameOver: (finalLength, kills, cause, killerName) => {
      if (cause === "zone") lastDeathMessage = t(lang, "deathZone");
      else if (cause === "wall") lastDeathMessage = t(lang, "deathWall");
      else lastDeathMessage = t(lang, "deathSnake", { name: killerName || "Snake" });

      stats = {
        games_played: stats.games_played + 1,
        best_length: Math.max(stats.best_length, finalLength),
        total_kills: stats.total_kills + kills,
        best_kills: Math.max(stats.best_kills, kills),
      };
      void COOP.data.set("stats", stats);
      COOP.reportScore(finalLength);

      if (COOP.isInIframe()) {
        void COOP.ai
          .chat({
            model: "0.6B",
            system_prompt: "You are an energetic arcade Snake.io announcer. One witty sentence under 16 words.",
            prompt: `Player ${COOP.getPlayerName()} finished with length ${finalLength}, kills ${kills}, cause ${cause}.`,
            restrictions: { language: lang, max_tokens: 48, max_chars: 140 },
          })
          .then((res) => {
            if (res.ok && res.reply) {
              aiQuip = res.reply;
              if (!menuOverlay.classList.contains("hidden")) renderMenu();
            }
          })
          .catch(() => {});
      }

      renderMenu();
    },
  });

  COOP.onLanguageChange((next) => {
    lang = next;
    if (!menuOverlay.classList.contains("hidden")) renderMenu();
    if (settingsOpen) renderSettings();
    if (lobbiesOpen) renderLobbies();
  });

  COOP.onThemeChange((theme) => {
    applyThemeCss(theme);
    engine.setTheme(theme);
  });

  COOP.onSettingsChange((next) => {
    settings = next;
    engine.setSettings(next);
    if (settingsOpen) renderSettings();
  });

  COOP.onReady(async (state) => {
    lang = state.language;
    settings = state.settings;
    applyThemeCss(state.theme);
    engine.setTheme(state.theme);
    engine.setPlayerName(state.player.name || "Player");
    engine.setSettings(settings);

    if (COOP.isInIframe()) {
      const res = await COOP.data.get("stats");
      if (res.ok) {
        stats = parseStats(res.data);
        statsTampered = Boolean(res.tampered);
      }
    }
    renderMenu();
  });
}

main();
