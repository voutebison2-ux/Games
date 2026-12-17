import { detectHostBaseUrl, PictureRouletteHostClient } from "./api";
import { soundEngine } from "./audio";
import { BarrelCanvasRenderer } from "./barrel_canvas";
import { COOP } from "./coop";
import { clampDurationSec, PunishmentFlashOverlay } from "./flash_overlay";
import { t, translatePhase } from "./i18n";
import { OfflineRouletteEngine } from "./offline_engine";
import "./styles.css";
import type {
  BotSettings,
  CoopLobbyInfo,
  CoopTheme,
  Difficulty,
  Language,
  ReadyThreshold,
  RouletteState,
  RouletteStats,
} from "./types";

const DEFAULT_PUNISHMENT_URL = "./assets/default_punishment.png";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_DATA_PREFIXES = [
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/webp;base64,",
  "data:image/gif;base64,",
];

function escapeHtml(raw: string): string {
  return raw.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function normalizeRoomId(rawLobby: string): string {
  const token = rawLobby.trim().split(/\s+/)[0] ?? "";
  return token.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28) || "COOP-MAIN";
}

function makePlayerId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "player";
  return `p_${slug}_${Math.random().toString(36).slice(2, 8)}`;
}

function parseStats(raw: unknown): RouletteStats {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    rounds_played: typeof r.rounds_played === "number" ? Math.max(0, Math.floor(r.rounds_played)) : 0,
    times_survived: typeof r.times_survived === "number" ? Math.max(0, Math.floor(r.times_survived)) : 0,
    times_chosen: typeof r.times_chosen === "number" ? Math.max(0, Math.floor(r.times_chosen)) : 0,
    best_streak: typeof r.best_streak === "number" ? Math.max(0, Math.floor(r.best_streak)) : 0,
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
  let roomId = normalizeRoomId(COOP.getLobby());
  let playerName = COOP.getPlayerName();
  let playerAvatar = COOP.getPlayer().image || "#0088ff";
  let playerId = makePlayerId(playerName);
  let hostClient: PictureRouletteHostClient | null = null;
  let offlineEngine: OfflineRouletteEngine | null = null;
  let closeStream: (() => void) | null = null;
  let state: RouletteState | null = null;
  let lobbies: CoopLobbyInfo[] = [];
  let settingsOpen = false;
  let lobbiesOpen = false;
  let statsTampered = false;
  let stats: RouletteStats = { rounds_played: 0, times_survived: 0, times_chosen: 0, best_streak: 0 };
  let streak = 0;
  let lastRecordedRound = 0;
  let lastImageVersion = -1;
  let preloadedImageUrl = DEFAULT_PUNISHMENT_URL;
  let imageErrorMsg = "";
  let nativeLockAvailable = false;

  root.innerHTML = `
    <header class="topbar" id="topbar"></header>
    <main class="workspace">
      <section class="stage-col">
        <div class="status-banner" id="status-banner"></div>
        <div class="canvas-wrap"><canvas id="barrel-canvas"></canvas></div>
        <div class="ready-dock" id="ready-dock"></div>
      </section>
      <aside class="sidebar">
        <div class="panel-block" id="host-panel"></div>
        <div class="panel-block" style="padding-bottom:6px;"><div class="panel-title" id="roster-title"></div></div>
        <div class="roster-list" id="roster-list"></div>
      </aside>
    </main>
    <div class="modal-backdrop hidden" id="settings-modal"></div>
    <div class="modal-backdrop hidden" id="lobbies-modal"></div>
  `;

  const topbar = root.querySelector<HTMLElement>("#topbar")!;
  const statusBanner = root.querySelector<HTMLElement>("#status-banner")!;
  const barrelCanvas = root.querySelector<HTMLCanvasElement>("#barrel-canvas")!;
  const readyDock = root.querySelector<HTMLElement>("#ready-dock")!;
  const hostPanel = root.querySelector<HTMLElement>("#host-panel")!;
  const rosterTitle = root.querySelector<HTMLElement>("#roster-title")!;
  const rosterList = root.querySelector<HTMLElement>("#roster-list")!;
  const settingsModal = root.querySelector<HTMLElement>("#settings-modal")!;
  const lobbiesModal = root.querySelector<HTMLElement>("#lobbies-modal")!;

  const flashOverlay = new PunishmentFlashOverlay(document.body);

  const resolveCurrentImageUrl = (): string => {
    if (!state || !state.has_host_image) return DEFAULT_PUNISHMENT_URL;
    if (hostClient) return preloadedImageUrl;
    return state.host_image_data_url || DEFAULT_PUNISHMENT_URL;
  };

  const triggerPunishmentForLoser = (roundNum: number): void => {
    if (!state || state.round_number !== roundNum || state.chosen_player_id !== playerId) return;
    const key = `${state.match_id}:${state.round_number}`;
    const fired = flashOverlay.triggerOnce(
      key,
      resolveCurrentImageUrl(),
      state.flash_duration_sec,
      lang
    );
    if (fired && hostClient && nativeLockAvailable) {
      void hostClient.triggerLocalLock(roomId, playerId, state.round_number).catch(() => {});
    }
  };

  const renderer = new BarrelCanvasRenderer(barrelCanvas, COOP.getTheme(), (roundNum) => {
    triggerPunishmentForLoser(roundNum);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key === "Tab") return;
  });

  const recordOutcome = (survived: boolean): void => {
    streak = survived ? streak + 1 : 0;
    stats = {
      rounds_played: stats.rounds_played + 1,
      times_survived: stats.times_survived + (survived ? 1 : 0),
      times_chosen: stats.times_chosen + (survived ? 0 : 1),
      best_streak: Math.max(stats.best_streak, streak),
    };
    void COOP.data.set("stats", stats);
    COOP.reportScore(stats.times_survived * 100 + stats.best_streak * 50);
  };

  const applyHostConfig = (patch: {
    ready_threshold?: ReadyThreshold;
    lobby_limit?: number;
    show_avatars?: boolean;
    flash_duration_sec?: number;
  }): void => {
    if (hostClient) {
      void hostClient.configureHost(roomId, playerId, patch).catch(() => {});
    } else if (offlineEngine) {
      offlineEngine.configureHost(patch);
    }
  };

  const applyHostImage = (dataUrl: string | null, filename: string): void => {
    imageErrorMsg = "";
    if (hostClient) {
      void hostClient.uploadHostImage(roomId, playerId, dataUrl, filename).catch((err: unknown) => {
        imageErrorMsg = err instanceof Error ? err.message : t(lang, "imageInvalid");
        renderMain();
      });
    } else if (offlineEngine) {
      offlineEngine.setHostImage(dataUrl, filename);
    }
  };

  const handleImageFile = (file: File): void => {
    if (file.size > MAX_IMAGE_BYTES) {
      imageErrorMsg = t(lang, "imageTooLarge");
      renderMain();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const low = result.slice(0, 40).toLowerCase();
      if (!ALLOWED_DATA_PREFIXES.some((p) => low.startsWith(p))) {
        imageErrorMsg = t(lang, "imageInvalid");
        renderMain();
        return;
      }
      applyHostImage(result, file.name);
    };
    reader.readAsDataURL(file);
  };

  const renderTopbar = (): void => {
    const rNum = state?.round_number ?? 0;
    const phaseTxt = state ? translatePhase(lang, state.phase) : "";
    const lockPill = nativeLockAvailable ? t(lang, "nativeLockBadgeOn") : t(lang, "nativeLockBadgeOff");
    topbar.innerHTML = `
      <div class="brand-group">
        <span class="brand-title">${escapeHtml(t(lang, "title"))}</span>
        <span class="pill">${escapeHtml(playerName)}</span>
        <span class="pill">${escapeHtml(roomId)} • ${escapeHtml(t(lang, "roundMeta", { round: rNum }))} • ${escapeHtml(phaseTxt)}</span>
        <span class="pill ${nativeLockAvailable ? "lock-on" : ""}">${escapeHtml(lockPill)}</span>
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
      soundEngine.stopSuspenseAudio();
      flashOverlay.destroy();
      if (hostClient) void hostClient.leaveRoom(roomId, playerId).catch(() => {});
      closeStream?.();
      offlineEngine?.destroy();
      renderer.destroy();
      COOP.leave();
    });
  };

  const renderMain = (): void => {
    if (!state) return;
    root.classList.toggle("suspense-mode", state.phase === "spinning" || state.phase === "shooting");
    if (state.phase === "lobby") {
      soundEngine.stopSuspenseAudio();
    }
    renderTopbar();
    renderer.updateState(state);

    if (state.host_image_version !== lastImageVersion) {
      lastImageVersion = state.host_image_version;
      if (!state.has_host_image) {
        preloadedImageUrl = DEFAULT_PUNISHMENT_URL;
      } else if (hostClient) {
        const url = `${hostClient.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/host-image?v=${state.host_image_version}`;
        preloadedImageUrl = url;
        const preload = new Image();
        preload.src = url;
      } else {
        preloadedImageUrl = state.host_image_data_url || DEFAULT_PUNISHMENT_URL;
      }
    }

    if (state.phase === "result" && state.chosen_player_id === playerId) {
      triggerPunishmentForLoser(state.round_number);
    }

    if (hostClient && state.phase === "result" && state.round_number > lastRecordedRound) {
      lastRecordedRound = state.round_number;
      recordOutcome(state.chosen_player_id !== playerId);
    }

    const chosenPlayer = state.players.find((p) => p.player_id === state!.chosen_player_id);
    statusBanner.className = "status-banner";
    let statusText = t(lang, "readyProgress", {
      ready: state.ready_count,
      total: state.players.length,
      pct: state.ready_percent,
      threshold: state.ready_threshold,
      req: state.required_ready_count,
    });

    if (state.phase === "spinning") {
      statusText = t(lang, "spinningStatus");
    } else if (state.phase === "shooting") {
      statusBanner.classList.add("chosen");
      statusText = t(lang, "cockingStatus");
    } else if (state.phase === "result" && chosenPlayer) {
      statusBanner.classList.add("chosen");
      statusText =
        chosenPlayer.player_id === playerId
          ? t(lang, "chosenYou", { sec: state.flash_duration_sec })
          : t(lang, "chosenOther", { name: chosenPlayer.name, sec: state.flash_duration_sec });
    }
    const limitTxt =
      state.lobby_limit === 0 ? t(lang, "unlimitedLabel") : `${state.players.length}/${state.lobby_limit}`;
    statusBanner.innerHTML = `<span>${escapeHtml(statusText)}</span><span class="pill">${escapeHtml(limitTxt)}</span>`;

    const me = state.players.find((p) => p.player_id === playerId);
    const pctWidth = Math.min(100, Math.round((state.ready_percent / state.ready_threshold) * 100));
    readyDock.innerHTML = `
      <div class="progress-wrap">
        <div style="font-size:12px;font-weight:700;">${escapeHtml(t(lang, "readyProgress", { ready: state.ready_count, total: state.players.length, pct: state.ready_percent, threshold: state.ready_threshold, req: state.required_ready_count }))}</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pctWidth}%"></div></div>
      </div>
      ${
        state.phase === "lobby"
          ? `<button type="button" class="btn primary ${me?.ready ? "ready-on" : ""}" id="btn-ready">${escapeHtml(me?.ready ? t(lang, "unreadyBtn") : t(lang, "readyBtn"))}</button>`
          : state.phase === "result"
          ? `<button type="button" class="btn primary" id="btn-next-round">${escapeHtml(t(lang, "nextRoundBtn"))}</button>`
          : ""
      }
    `;
    readyDock.querySelector("#btn-ready")?.addEventListener("click", () => {
      const nextReady = !me?.ready;
      if (hostClient) {
        void hostClient.setReady(roomId, playerId, nextReady).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.setReady(nextReady);
      }
    });
    readyDock.querySelector("#btn-next-round")?.addEventListener("click", () => {
      if (hostClient) {
        void hostClient.nextRound(roomId).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.nextRound();
      }
    });

    const disabledAttr = state.is_host ? "" : "disabled";
    const previewThumbSrc = state.is_host ? resolveCurrentImageUrl() : "";
    const guestStatusMsg = state.has_host_image
      ? t(lang, "guestPictureSet", { sec: state.flash_duration_sec })
      : t(lang, "guestPictureDefault", { sec: state.flash_duration_sec });

    hostPanel.innerHTML = `
      <div class="panel-title">
        <span>${escapeHtml(t(lang, "hostControlsTitle"))}</span>
        <span class="host-badge">${escapeHtml(state.is_host ? t(lang, "hostBadge") : t(lang, "guestReadOnly"))}</span>
      </div>
      <div style="font-size:11px;color:var(--coop-muted);">${escapeHtml(t(lang, "readyThresholdLabel"))}</div>
      <div class="threshold-row">
        ${([25, 50, 75] as const)
          .map(
            (pct) =>
              `<button type="button" class="btn ${state!.ready_threshold === pct ? "active" : ""}" data-threshold="${pct}" ${disabledAttr}>${pct}%</button>`
          )
          .join("")}
      </div>
      <label class="setting-row">
        <span>${escapeHtml(t(lang, "lobbyLimitLabel"))}</span>
        <input type="number" class="num-input" id="inp-lobby-limit" min="0" value="${state.lobby_limit}" ${disabledAttr} />
      </label>
      <label class="setting-row">
        <span>${escapeHtml(t(lang, "showAvatarsLabel"))}</span>
        <input type="checkbox" id="chk-show-avatars" ${state.show_avatars ? "checked" : ""} ${disabledAttr} />
      </label>
      <div style="font-size:11px;color:var(--coop-muted);">${escapeHtml(t(lang, "flashDurationLabel"))}</div>
      <div class="duration-slider-row">
        <input type="range" class="duration-slider" id="inp-flash-duration" min="1" max="10" step="1" value="${state.flash_duration_sec}" ${disabledAttr} />
        <span class="duration-val">${state.flash_duration_sec}s</span>
      </div>
      <div class="duration-chips">
        ${([3, 5, 8, 10] as const)
          .map(
            (sec) =>
              `<button type="button" class="btn ${state!.flash_duration_sec === sec ? "active" : ""}" data-duration="${sec}" ${disabledAttr}>${sec}s</button>`
          )
          .join("")}
      </div>
      <div style="font-size:11px;color:var(--coop-muted);">${escapeHtml(t(lang, "hostPictureLabel"))}</div>
      ${
        state.is_host
          ? `
        <div class="dropzone" id="pic-dropzone">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <img class="pic-thumb" src="${escapeHtml(previewThumbSrc)}" alt="" />
            <span style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              ${escapeHtml(state.has_host_image ? state.host_image_name : t(lang, "defaultPictureName"))}
            </span>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0;">
            <input type="file" id="inp-host-image" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none;" />
            <button type="button" class="btn" id="btn-upload-image">${escapeHtml(t(lang, "uploadPictureBtn"))}</button>
            ${state.has_host_image ? `<button type="button" class="btn danger" id="btn-reset-image">${escapeHtml(t(lang, "resetPictureBtn"))}</button>` : ""}
          </div>
        </div>
      `
          : `<div class="pill" style="text-align:center;">${escapeHtml(guestStatusMsg)}</div>`
      }
      ${imageErrorMsg ? `<div style="font-size:11px;color:#ef4444;">${escapeHtml(imageErrorMsg)}</div>` : ""}
    `;

    if (state.is_host) {
      hostPanel.querySelectorAll<HTMLButtonElement>("[data-threshold]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = Number(btn.dataset.threshold) as ReadyThreshold;
          applyHostConfig({ ready_threshold: val });
        });
      });
      hostPanel.querySelector<HTMLInputElement>("#inp-lobby-limit")?.addEventListener("change", (e) => {
        const raw = Number((e.currentTarget as HTMLInputElement).value);
        const val = Number.isFinite(raw) ? (raw <= 0 ? 0 : Math.max(2, Math.floor(raw))) : 0;
        applyHostConfig({ lobby_limit: val });
      });
      hostPanel.querySelector<HTMLInputElement>("#chk-show-avatars")?.addEventListener("change", (e) => {
        applyHostConfig({ show_avatars: (e.currentTarget as HTMLInputElement).checked });
      });
      hostPanel.querySelector<HTMLInputElement>("#inp-flash-duration")?.addEventListener("change", (e) => {
        const sec = clampDurationSec(Number((e.currentTarget as HTMLInputElement).value));
        applyHostConfig({ flash_duration_sec: sec });
      });
      hostPanel.querySelectorAll<HTMLButtonElement>("[data-duration]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sec = clampDurationSec(Number(btn.dataset.duration));
          applyHostConfig({ flash_duration_sec: sec });
        });
      });

      const fileInp = hostPanel.querySelector<HTMLInputElement>("#inp-host-image");
      const dropzone = hostPanel.querySelector<HTMLElement>("#pic-dropzone");
      hostPanel.querySelector("#btn-upload-image")?.addEventListener("click", () => {
        fileInp?.click();
      });
      fileInp?.addEventListener("change", () => {
        const file = fileInp.files?.[0];
        if (file) handleImageFile(file);
      });
      dropzone?.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("drag-over");
      });
      dropzone?.addEventListener("dragleave", () => {
        dropzone.classList.remove("drag-over");
      });
      dropzone?.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("drag-over");
        const file = e.dataTransfer?.files?.[0];
        if (file) handleImageFile(file);
      });
      hostPanel.querySelector("#btn-reset-image")?.addEventListener("click", () => {
        applyHostImage(null, "");
      });
    }

    rosterTitle.textContent = t(lang, "playersTitle", { count: state.players.length });
    rosterList.innerHTML = state.players
      .map((p) => {
        const isVictim = state!.phase === "result" && p.player_id === state!.chosen_player_id;
        const avHtml =
          p.avatar.startsWith("http") || p.avatar.startsWith("data:image/")
            ? `<img src="${escapeHtml(p.avatar)}" alt="" />`
            : escapeHtml((p.name[0] || "P").toUpperCase());
        const bgStyle = p.avatar.startsWith("#") ? `background:${escapeHtml(p.avatar)}` : "background:#0088ff";
        return `
          <div class="roster-row ${isVictim ? "chosen-victim" : ""}">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <div class="avatar-dot" style="${bgStyle}">${avHtml}</div>
              <div style="min-width:0;">
                <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name)} ${p.is_host ? "★" : ""}</div>
                <div style="font-size:10px;color:var(--coop-muted);">${escapeHtml(t(lang, "survivedTag"))}: ${p.survived_count} • ${escapeHtml(t(lang, "chosenTag"))}: ${p.chosen_count}</div>
              </div>
            </div>
            <span class="ready-tag ${p.ready ? "ok" : ""}">${escapeHtml(p.ready ? t(lang, "readyBadge") : t(lang, "waitingBadge"))}</span>
          </div>
        `;
      })
      .join("");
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
          <input type="number" class="num-input" id="opt-count" min="0" max="24" value="${settings.bot_count}" />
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
          <div class="stat-box"><div class="stat-val">${stats.rounds_played}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsRounds"))}</div></div>
          <div class="stat-box"><div class="stat-val">${stats.times_survived}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsSurvived"))}</div></div>
          <div class="stat-box"><div class="stat-val">${stats.times_chosen}</div><div class="stat-lbl">${escapeHtml(t(lang, "statsChosen"))}</div></div>
        </div>
      </div>
    `;
    settingsModal.querySelector("#close-settings")?.addEventListener("click", () => {
      settingsOpen = false;
      renderSettings();
    });
    const emitBotSettings = (): void => {
      if (hostClient) {
        void hostClient.updateSettings(roomId, { ...settings, language: lang }).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.updateSettings(settings);
      }
    };
    settingsModal.querySelector<HTMLInputElement>("#opt-bots")?.addEventListener("change", (e) => {
      settings.bots_enabled = (e.currentTarget as HTMLInputElement).checked;
      emitBotSettings();
    });
    settingsModal.querySelector<HTMLInputElement>("#opt-count")?.addEventListener("change", (e) => {
      settings.bot_count = Math.max(0, Math.min(24, Number((e.currentTarget as HTMLInputElement).value) || 0));
      emitBotSettings();
    });
    settingsModal.querySelector<HTMLSelectElement>("#opt-diff")?.addEventListener("change", (e) => {
      settings.bot_difficulty = (e.currentTarget as HTMLSelectElement).value as Difficulty;
      emitBotSettings();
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
    const listHtml = !supported
      ? `<div style="font-size:12px;color:var(--coop-muted);">${escapeHtml(t(lang, "lobbyUnavailable"))}</div>`
      : lobbies.length === 0
      ? `<div style="font-size:12px;color:var(--coop-muted);">${escapeHtml(t(lang, "noLobbies"))}</div>`
      : lobbies
          .map(
            (l) => `
          <div class="lobby-row">
            <div>
              <div><strong>${escapeHtml(l.name)}</strong> ${l.id === roomId ? `(${escapeHtml(t(lang, "activeBadge"))})` : ""}</div>
              <div style="opacity:0.75;">${escapeHtml(t(lang, "lobbyMembersCount", { players: l.players, max: l.max, host: l.host }))}</div>
            </div>
            ${
              l.id === roomId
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
        void COOP.lobby.create(val, 999).then((res) => {
          if (res.ok && res.lobby) {
            const nextId = normalizeRoomId(res.lobby.id);
            COOP.setActiveLobby(nextId);
            void switchRoom(nextId);
          }
          if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
          renderLobbies();
        });
      }
    });
    lobbiesModal.querySelector("#rename-lobby-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = lobbiesModal.querySelector<HTMLInputElement>("#rename-lobby-name");
      const val = inp?.value.trim();
      if (val) {
        void COOP.lobby.rename(roomId, val).then((res) => {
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
            if (res.ok) {
              const nextId = normalizeRoomId(res.lobby?.id || lid);
              COOP.setActiveLobby(nextId);
              void switchRoom(nextId);
            }
            if (Array.isArray(res.lobbies)) lobbies = res.lobbies;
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

  const startOffline = (): void => {
    closeStream?.();
    hostClient = null;
    nativeLockAvailable = false;
    offlineEngine?.destroy();
    offlineEngine = new OfflineRouletteEngine(
      roomId,
      playerId,
      playerName,
      playerAvatar,
      settings,
      (nextState) => {
        state = nextState;
        renderMain();
      },
      (survived) => {
        recordOutcome(survived);
      }
    );
  };

  const switchRoom = async (nextRoom: string): Promise<void> => {
    const prev = roomId;
    roomId = nextRoom;
    lastImageVersion = -1;
    if (hostClient) {
      closeStream?.();
      await hostClient.leaveRoom(prev, playerId).catch(() => {});
      const joined = await hostClient.joinRoom(roomId, {
        player_id: playerId,
        name: playerName,
        avatar: playerAvatar,
        settings,
      });
      playerId = joined.player_id;
      state = joined.state;
      settings = joined.settings;
      renderMain();
      closeStream = hostClient.subscribe(roomId, playerId, {
        onSnapshot: (s) => {
          state = s.state;
          settings = s.settings;
          renderMain();
        },
        onState: (s) => {
          state = s.state;
          settings = s.settings;
          renderMain();
        },
        onDisconnect: () => {},
      });
    } else {
      startOffline();
    }
  };

  COOP.onLanguageChange((next) => {
    lang = next;
    renderMain();
    if (settingsOpen) renderSettings();
    if (lobbiesOpen) renderLobbies();
  });

  COOP.onThemeChange((theme) => {
    applyThemeCss(theme);
    renderer.setTheme(theme);
  });

  COOP.onSettingsChange((next) => {
    settings = next;
    if (hostClient) {
      void hostClient.updateSettings(roomId, next).catch(() => {});
    } else if (offlineEngine) {
      offlineEngine.updateSettings(next);
    }
    if (settingsOpen) renderSettings();
  });

  COOP.onReady(async (coopState) => {
    lang = coopState.language;
    settings = coopState.settings;
    roomId = normalizeRoomId(coopState.lobby);
    playerName = coopState.player.name || "Player";
    playerAvatar = coopState.player.image || "#0088ff";
    playerId = makePlayerId(playerName);
    applyThemeCss(coopState.theme);
    renderer.setTheme(coopState.theme);

    if (COOP.isInIframe()) {
      const res = await COOP.data.get("stats");
      if (res.ok) {
        stats = parseStats(res.data);
        statsTampered = Boolean(res.tampered);
      }
    }

    const detected = await detectHostBaseUrl();
    if (detected.baseUrl !== null && detected.health) {
      try {
        nativeLockAvailable = Boolean(detected.health.native_lock_available);
        const client = new PictureRouletteHostClient(detected.baseUrl);
        const joined = await client.joinRoom(roomId, {
          player_id: playerId,
          name: playerName,
          avatar: playerAvatar,
          settings,
        });
        hostClient = client;
        playerId = joined.player_id;
        state = joined.state;
        settings = joined.settings;
        renderMain();
        closeStream = client.subscribe(roomId, playerId, {
          onSnapshot: (s) => {
            state = s.state;
            settings = s.settings;
            renderMain();
          },
          onState: (s) => {
            state = s.state;
            settings = s.settings;
            renderMain();
          },
          onDisconnect: () => {},
        });
        return;
      } catch {
        hostClient = null;
        nativeLockAvailable = false;
      }
    }

    startOffline();
  });
}

main();
