import { detectHostBaseUrl, UnoHostClient } from "./api";
import { COOP } from "./coop";
import { OfflineUnoEngine } from "./offline_engine";
import "./styles.css";
import type {
  ActionType,
  ActiveColor,
  BotSettings,
  ChatMessage,
  Language,
  TableState,
  UnoPlayerStats,
} from "./types";
import { UnoUI } from "./ui";

const DEFAULT_STATS: UnoPlayerStats = {
  rounds_played: 0,
  rounds_won: 0,
  best_score: 0,
  total_score: 0,
  uno_calls: 0,
};

function normalizeRoomId(rawLobby: string): string {
  const token = rawLobby.trim().split(/\s+/)[0] ?? "";
  const cleaned = token.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28);
  return cleaned || "COOP-MAIN";
}

function createEphemeralPlayerId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `u_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `u_${Math.random().toString(36).slice(2, 12)}`;
}

function sanitizeStats(raw: unknown): UnoPlayerStats {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_STATS };
  const r = raw as Record<string, unknown>;
  return {
    rounds_played: typeof r.rounds_played === "number" ? Math.max(0, Math.floor(r.rounds_played)) : 0,
    rounds_won: typeof r.rounds_won === "number" ? Math.max(0, Math.floor(r.rounds_won)) : 0,
    best_score: typeof r.best_score === "number" ? Math.max(0, Math.floor(r.best_score)) : 0,
    total_score: typeof r.total_score === "number" ? Math.max(0, Math.floor(r.total_score)) : 0,
    uno_calls: typeof r.uno_calls === "number" ? Math.max(0, Math.floor(r.uno_calls)) : 0,
  };
}

function main(): void {
  const root = document.getElementById("app");
  if (!root) return;

  let hostClient: UnoHostClient | null = null;
  let roomId = "COOP-MAIN";
  let playerId = createEphemeralPlayerId();
  let playerName = "Player";
  let playerAvatar = "#0088ff";
  let currentLanguage: Language = COOP.getLanguage();
  let currentSettings: BotSettings = COOP.getSettings();
  let closeStream: (() => void) | null = null;
  let offlineEngine: OfflineUnoEngine | null = null;
  let chatMessages: ChatMessage[] = [];
  let currentState: TableState | null = null;
  let typingBot: string | null = null;
  let playerStats: UnoPlayerStats = { ...DEFAULT_STATS };
  let lastRecordedRoundKey = "";
  let bestScoreReported = 0;

  const recordRoundOutcome = (
    didWin: boolean,
    pointsGained: number,
    totalScore: number,
    calledUno: boolean
  ): void => {
    playerStats = {
      rounds_played: playerStats.rounds_played + 1,
      rounds_won: playerStats.rounds_won + (didWin ? 1 : 0),
      best_score: Math.max(playerStats.best_score, totalScore),
      total_score: playerStats.total_score + pointsGained,
      uno_calls: playerStats.uno_calls + (calledUno ? 1 : 0),
    };
    ui.setStats(playerStats, false);
    void COOP.data.set("stats", playerStats);
    if (totalScore > bestScoreReported) {
      bestScoreReported = totalScore;
      COOP.reportScore(totalScore);
    }
  };

  const trackHostRoundCompletion = (state: TableState): void => {
    if (state.phase !== "round_over" || !state.round_winner) return;
    const key = `${state.table_id}:${state.round_number}`;
    if (key === lastRecordedRoundKey) return;
    lastRecordedRoundKey = key;
    const me = state.seats.find((s) => s.player_id === playerId);
    if (!me) return;
    const won = state.round_winner.player_id === playerId;
    recordRoundOutcome(won, won ? state.round_winner.points_gained : 0, me.score, me.uno_called);
  };

  const ui = new UnoUI(root, {
    onAction: (
      action: ActionType,
      opts?: { cardId?: string; chosenColor?: ActiveColor; targetId?: string }
    ) => {
      if (hostClient) {
        void hostClient.postAction(roomId, playerId, action, opts).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.applyHumanAction(action, opts);
      }
    },
    onNextRound: () => {
      if (hostClient) {
        void hostClient.startNextRound(roomId).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.startNextRound();
      }
    },
    onSendChat: (text: string) => {
      if (hostClient) {
        void hostClient.postChat(roomId, playerId, text).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.sendChat(text);
      }
    },
    onUpdateSettings: (patch: Partial<BotSettings>) => {
      currentSettings = { ...currentSettings, ...patch };
      if (hostClient) {
        void hostClient.updateSettings(roomId, { ...currentSettings, language: currentLanguage }).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.updateSettings(currentSettings);
      }
    },
    onLobbyRefresh: async () => {
      return COOP.lobby.list();
    },
    onLobbyCreate: async (name: string) => {
      const res = await COOP.lobby.create(name, 8);
      if (res.ok && res.lobby) {
        await switchLobby(res.lobby.id);
      }
      return res;
    },
    onLobbyJoin: async (lobbyId: string) => {
      const res = await COOP.lobby.join(lobbyId);
      if (res.ok) {
        await switchLobby(lobbyId);
      }
      return res;
    },
    onLobbyRename: async (lobbyId: string, name: string) => {
      return COOP.lobby.rename(lobbyId, name);
    },
    onLobbyLeave: async (lobbyId: string) => {
      return COOP.lobby.leave(lobbyId);
    },
    onLeave: () => {
      if (hostClient) {
        void hostClient.leaveRoom(roomId, playerId).catch(() => {});
      }
      closeStream?.();
      offlineEngine?.destroy();
      COOP.leave();
    },
  });

  const subscribeHost = (client: UnoHostClient, targetRoom: string): void => {
    closeStream?.();
    closeStream = client.subscribe(targetRoom, playerId, {
      onSnapshot: (snap) => {
        currentState = snap.state;
        chatMessages = snap.chat;
        currentSettings = snap.settings;
        typingBot = snap.typing_bot;
        trackHostRoundCompletion(snap.state);
        ui.render(snap.state, chatMessages, playerId, typingBot);
      },
      onState: (payload) => {
        currentState = payload.state;
        currentSettings = payload.settings;
        trackHostRoundCompletion(payload.state);
        ui.render(payload.state, chatMessages, playerId, typingBot);
      },
      onChat: (msg) => {
        if (!chatMessages.some((m) => m.id === msg.id)) {
          chatMessages = [...chatMessages, msg].slice(-120);
        }
        typingBot = null;
        ui.setTypingBot(null);
        if (currentState) {
          ui.render(currentState, chatMessages, playerId, null);
        }
      },
      onTyping: (botName) => {
        typingBot = botName;
        ui.setTypingBot(botName);
      },
      onDisconnect: () => {
        ui.updateHealth(null, true);
      },
    });
  };

  const switchLobby = async (nextLobby: string): Promise<void> => {
    const clean = normalizeRoomId(nextLobby);
    if (clean === roomId) return;
    const prevRoom = roomId;
    roomId = clean;
    COOP.setActiveLobby(clean);
    ui.setLobbyName(clean);
    if (hostClient) {
      closeStream?.();
      await hostClient.leaveRoom(prevRoom, playerId).catch(() => {});
      const joined = await hostClient.joinRoom(roomId, {
        player_id: playerId,
        name: playerName,
        avatar: playerAvatar,
        settings: currentSettings,
      });
      playerId = joined.player_id;
      currentState = joined.state;
      chatMessages = joined.chat;
      currentSettings = joined.settings;
      ui.render(joined.state, joined.chat, playerId, null);
      subscribeHost(hostClient, roomId);
    } else {
      startOfflineMode();
    }
  };

  const startOfflineMode = (): void => {
    closeStream?.();
    hostClient = null;
    ui.updateHealth(null, true);
    offlineEngine?.destroy();
    offlineEngine = new OfflineUnoEngine(
      roomId,
      playerName,
      playerAvatar,
      currentSettings,
      currentLanguage,
      {
        onState: (state) => {
          currentState = state;
          ui.render(state, chatMessages, playerId, typingBot);
        },
        onChat: (msg) => {
          chatMessages = [...chatMessages, msg].slice(-120);
          if (currentState) {
            ui.render(currentState, chatMessages, playerId, typingBot);
          }
        },
        onTyping: (botName) => {
          typingBot = botName;
          ui.setTypingBot(botName);
        },
        onAiStatus: (status) => {
          ui.setCoopAiStatus(status);
        },
        onRoundFinished: (didWin, pts, total, calledUno) => {
          recordRoundOutcome(didWin, pts, total, calledUno);
        },
      }
    );
    playerId = offlineEngine.getPlayerId();
    chatMessages = offlineEngine.getChatHistory();
    currentState = offlineEngine.getState();
    ui.render(currentState, chatMessages, playerId, null);
  };

  const connectHostOrFallback = async (): Promise<void> => {
    const { baseUrl, health } = await detectHostBaseUrl();
    if (baseUrl === null || !health) {
      startOfflineMode();
      return;
    }
    try {
      const client = new UnoHostClient(baseUrl);
      hostClient = client;
      offlineEngine?.destroy();
      offlineEngine = null;

      ui.updateHealth(health, false);
      const joined = await client.joinRoom(roomId, {
        player_id: playerId,
        name: playerName,
        avatar: playerAvatar,
        settings: currentSettings,
      });
      playerId = joined.player_id;
      currentState = joined.state;
      chatMessages = joined.chat;
      currentSettings = joined.settings;
      await client.updateSettings(roomId, { language: currentLanguage }).catch(() => {});
      ui.render(joined.state, joined.chat, playerId, null);
      subscribeHost(client, roomId);
    } catch {
      startOfflineMode();
    }
  };

  const loadEncryptedStats = async (): Promise<void> => {
    const res = await COOP.data.get("stats");
    if (res.ok) {
      if (res.tampered) {
        playerStats = { ...DEFAULT_STATS };
        ui.setStats(playerStats, true);
      } else {
        playerStats = sanitizeStats(res.data);
        bestScoreReported = playerStats.best_score;
        ui.setStats(playerStats, false);
      }
    } else {
      ui.setStats(playerStats, false);
    }
  };

  window.setInterval(() => {
    if (!hostClient) return;
    void hostClient
      .getHealth()
      .then((health) => ui.updateHealth(health, false))
      .catch(() => ui.updateHealth(null, true));
  }, 6000);

  COOP.onLanguageChange((lang) => {
    currentLanguage = lang;
    ui.setLanguage(lang);
    offlineEngine?.setLanguage(lang);
    if (hostClient) {
      void hostClient.updateSettings(roomId, { language: lang }).catch(() => {});
    }
  });

  COOP.onThemeChange((theme) => {
    ui.applyTheme(theme);
  });

  COOP.onSettingsChange((updated) => {
    currentSettings = updated;
    if (hostClient) {
      void hostClient.updateSettings(roomId, updated).catch(() => {});
    } else if (offlineEngine) {
      offlineEngine.updateSettings(updated);
    }
  });

  COOP.onReady((ctx) => {
    playerName = ctx.player.name || "Player";
    playerAvatar = ctx.player.image || "#0088ff";
    currentLanguage = ctx.language;
    currentSettings = ctx.settings;
    roomId = normalizeRoomId(ctx.lobby);

    ui.applyTheme(ctx.theme);
    ui.setLanguage(ctx.language);
    ui.setPlayerName(playerName);
    ui.setLobbyName(roomId);

    void loadEncryptedStats();
    void connectHostOrFallback();
  });

  window.addEventListener("beforeunload", () => {
    closeStream?.();
    if (hostClient) {
      try {
        navigator.sendBeacon(
          `${hostClient.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/leave`,
          JSON.stringify({ player_id: playerId })
        );
      } catch {
        // ignore
      }
    }
  });
}

main();
