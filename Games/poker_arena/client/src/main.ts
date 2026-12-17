import { detectHostBaseUrl, PokerHostClient } from "./api";
import { COOP } from "./coop";
import { OfflinePokerEngine } from "./offline_engine";
import "./styles.css";
import type {
  ActionType,
  BotSettings,
  ChatMessage,
  CoopLobbyInfo,
  CoopPlayerStats,
  Language,
  TableState,
} from "./types";
import { PokerUI } from "./ui";

function normalizeRoomId(rawLobby: string): string {
  const token = rawLobby.trim().split(/\s+/)[0] ?? "";
  const cleaned = token.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28);
  return cleaned || "COOP-MAIN";
}

function makeInMemoryPlayerId(playerName: string): string {
  const slug = playerName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "player";
  return `p_${slug}_${Math.random().toString(36).slice(2, 8)}`;
}

function parseStats(raw: unknown): CoopPlayerStats {
  const rec = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    hands_played: typeof rec.hands_played === "number" ? Math.max(0, Math.floor(rec.hands_played)) : 0,
    hands_won: typeof rec.hands_won === "number" ? Math.max(0, Math.floor(rec.hands_won)) : 0,
    best_chips: typeof rec.best_chips === "number" ? Math.max(0, Math.floor(rec.best_chips)) : 1000,
    total_winnings: typeof rec.total_winnings === "number" ? Math.max(0, Math.floor(rec.total_winnings)) : 0,
  };
}

function main(): void {
  const root = document.getElementById("app");
  if (!root) return;

  let hostClient: PokerHostClient | null = null;
  let roomId = normalizeRoomId(COOP.getLobby());
  let playerId = makeInMemoryPlayerId(COOP.getPlayerName());
  let playerName = COOP.getPlayerName();
  let playerAvatar = "#0088ff";
  let currentLanguage: Language = COOP.getLanguage();
  let currentSettings: BotSettings = COOP.getSettings();
  let closeStream: (() => void) | null = null;
  let offlineEngine: OfflinePokerEngine | null = null;
  let chatMessages: ChatMessage[] = [];
  let currentState: TableState | null = null;
  let typingBot: string | null = null;
  let bestScoreReported = 0;
  let lastRecordedHand = 0;
  let stats: CoopPlayerStats = {
    hands_played: 0,
    hands_won: 0,
    best_chips: 1000,
    total_winnings: 0,
  };

  const persistHandOutcome = (didWin: boolean, chipsAfter: number, wonAmount: number): void => {
    stats = {
      hands_played: stats.hands_played + 1,
      hands_won: stats.hands_won + (didWin ? 1 : 0),
      best_chips: Math.max(stats.best_chips, chipsAfter),
      total_winnings: stats.total_winnings + Math.max(0, wonAmount),
    };
    ui.setStats(stats, false);
    void COOP.data.set("stats", stats);
    if (chipsAfter > bestScoreReported) {
      bestScoreReported = chipsAfter;
      COOP.reportScore(chipsAfter);
    }
  };

  const checkHostShowdownStats = (state: TableState): void => {
    const me = state.seats.find((s) => s.player_id === playerId);
    if (!me) return;
    if (me.chips > bestScoreReported) {
      bestScoreReported = me.chips;
      COOP.reportScore(me.chips);
    }
    if (state.phase === "showdown" && state.hand_number > lastRecordedHand) {
      lastRecordedHand = state.hand_number;
      const wonAmount = state.winners
        .filter((w) => w.player_id === playerId)
        .reduce((acc, w) => acc + w.amount, 0);
      persistHandOutcome(wonAmount > 0, me.chips, wonAmount);
    }
  };

  const refreshLobbies = async (): Promise<void> => {
    if (!COOP.isInIframe()) {
      ui.setLobbyList([], roomId, false);
      return;
    }
    const res = await COOP.lobby.list();
    if (res.ok && Array.isArray(res.lobbies)) {
      ui.setLobbyList(res.lobbies, roomId, true);
    } else {
      ui.setLobbyList([], roomId, true);
    }
  };

  const ui = new PokerUI(
    root,
    {
      onAction: (action: ActionType, amount?: number) => {
        if (hostClient) {
          void hostClient.postAction(roomId, playerId, action, amount).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.applyHumanAction(action, amount);
        }
      },
      onDealNext: () => {
        if (hostClient) {
          void hostClient.startNextHand(roomId).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.startNextHand();
        }
      },
      onRebuy: () => {
        if (hostClient) {
          void hostClient.rebuy(roomId, playerId).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.rebuy();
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
          void hostClient
            .updateSettings(roomId, { ...currentSettings, language: currentLanguage })
            .catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.updateSettings(currentSettings);
        }
      },
      onListLobbies: () => {
        void refreshLobbies();
      },
      onCreateLobby: (name: string) => {
        void COOP.lobby.create(name, 8).then((res) => {
          if (res.ok && res.lobby) {
            const nextId = normalizeRoomId(res.lobby.id);
            COOP.setActiveLobby(nextId);
            void switchRoom(nextId);
          }
          if (Array.isArray(res.lobbies)) {
            ui.setLobbyList(res.lobbies as CoopLobbyInfo[], roomId, true);
          }
        });
      },
      onJoinLobby: (lobbyId: string) => {
        void COOP.lobby.join(lobbyId).then((res) => {
          if (res.ok) {
            const nextId = normalizeRoomId(res.lobby?.id || lobbyId);
            COOP.setActiveLobby(nextId);
            void switchRoom(nextId);
          }
          if (Array.isArray(res.lobbies)) {
            ui.setLobbyList(res.lobbies as CoopLobbyInfo[], roomId, true);
          }
        });
      },
      onRenameLobby: (lobbyId: string, name: string) => {
        void COOP.lobby.rename(lobbyId, name).then((res) => {
          if (Array.isArray(res.lobbies)) {
            ui.setLobbyList(res.lobbies as CoopLobbyInfo[], roomId, true);
          }
        });
      },
      onLeaveLobby: (lobbyId: string) => {
        void COOP.lobby.leave(lobbyId).then((res) => {
          if (Array.isArray(res.lobbies)) {
            ui.setLobbyList(res.lobbies as CoopLobbyInfo[], roomId, true);
          }
        });
      },
      onLeave: () => {
        if (hostClient) {
          void hostClient.leaveRoom(roomId, playerId).catch(() => {});
        }
        closeStream?.();
        offlineEngine?.destroy();
        COOP.leave();
      },
    },
    currentLanguage,
    COOP.getTheme()
  );

  const subscribeHost = (client: PokerHostClient, targetRoom: string): void => {
    closeStream?.();
    closeStream = client.subscribe(targetRoom, playerId, {
      onSnapshot: (snap) => {
        currentState = snap.state;
        chatMessages = snap.chat;
        currentSettings = snap.settings;
        typingBot = snap.typing_bot;
        checkHostShowdownStats(snap.state);
        ui.render(snap.state, chatMessages, playerId, typingBot);
      },
      onState: (payload) => {
        currentState = payload.state;
        currentSettings = payload.settings;
        checkHostShowdownStats(payload.state);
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

  const switchRoom = async (nextRoom: string): Promise<void> => {
    const prevRoom = roomId;
    roomId = nextRoom;
    ui.setRoomName(roomId);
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
      startCoopOrFallbackEngine();
    }
  };

  const startCoopOrFallbackEngine = (): void => {
    closeStream?.();
    hostClient = null;
    ui.updateHealth(null, true);
    offlineEngine?.destroy();
    offlineEngine = new OfflinePokerEngine(
      roomId,
      playerName,
      playerAvatar,
      currentSettings,
      currentLanguage,
      {
        onState: (state) => {
          currentState = state;
          const me = state.seats.find((s) => s.player_id === playerId);
          if (me && me.chips > bestScoreReported) {
            bestScoreReported = me.chips;
            COOP.reportScore(me.chips);
          }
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
        onAiStatus: (aiStatus) => {
          ui.setCoopAiActive(aiStatus === "coop_ai");
        },
        onHandFinished: (didWin, chipsAfter, wonAmount) => {
          persistHandOutcome(didWin, chipsAfter, wonAmount);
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
      startCoopOrFallbackEngine();
      return;
    }
    try {
      const client = new PokerHostClient(baseUrl);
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
      startCoopOrFallbackEngine();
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
    playerId = makeInMemoryPlayerId(playerName);
    roomId = normalizeRoomId(ctx.lobby);
    currentLanguage = ctx.language;
    currentSettings = ctx.settings;

    ui.setPlayerName(playerName);
    ui.setRoomName(roomId);
    ui.setLanguage(currentLanguage);
    ui.applyTheme(ctx.theme);

    void COOP.data.get("stats").then((res) => {
      if (res.tampered) {
        stats = { hands_played: 0, hands_won: 0, best_chips: 1000, total_winnings: 0 };
        ui.setStats(stats, true);
      } else if (res.ok && res.data) {
        stats = parseStats(res.data);
        bestScoreReported = Math.max(bestScoreReported, stats.best_chips);
        ui.setStats(stats, false);
      } else {
        ui.setStats(stats, false);
      }
    });

    if (COOP.isInIframe()) {
      void COOP.ai.models().then((m) => {
        if (m && m.ok) ui.setCoopAiActive(true);
      });
    }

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
