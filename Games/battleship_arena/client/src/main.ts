import { BattleshipHostClient, detectHostBaseUrl } from "./api";
import { COOP } from "./coop";
import { OfflineBattleshipEngine } from "./offline_engine";
import "./styles.css";
import type {
  BotSettings,
  ChatMessage,
  CoopLobbyInfo,
  CoopPlayerStats,
  Language,
  MatchState,
  Orientation,
  ShipId,
} from "./types";
import { BattleshipUI } from "./ui";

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
    matches_played:
      typeof rec.matches_played === "number" ? Math.max(0, Math.floor(rec.matches_played)) : 0,
    matches_won:
      typeof rec.matches_won === "number" ? Math.max(0, Math.floor(rec.matches_won)) : 0,
    ships_sunk: typeof rec.ships_sunk === "number" ? Math.max(0, Math.floor(rec.ships_sunk)) : 0,
    total_shots:
      typeof rec.total_shots === "number" ? Math.max(0, Math.floor(rec.total_shots)) : 0,
    total_hits: typeof rec.total_hits === "number" ? Math.max(0, Math.floor(rec.total_hits)) : 0,
    best_score: typeof rec.best_score === "number" ? Math.max(0, Math.floor(rec.best_score)) : 0,
  };
}

function main(): void {
  const root = document.getElementById("app");
  if (!root) return;

  let hostClient: BattleshipHostClient | null = null;
  let roomId = normalizeRoomId(COOP.getLobby());
  let playerId = makeInMemoryPlayerId(COOP.getPlayerName());
  let playerName = COOP.getPlayerName();
  const playerAvatar = "#0088ff";
  let currentLanguage: Language = COOP.getLanguage();
  let currentSettings: BotSettings = COOP.getSettings();
  let closeStream: (() => void) | null = null;
  let offlineEngine: OfflineBattleshipEngine | null = null;
  let chatMessages: ChatMessage[] = [];
  let currentState: MatchState | null = null;
  let typingBot: string | null = null;
  let bestScoreReported = 0;
  let lastRecordedMatch = 0;
  let stats: CoopPlayerStats = {
    matches_played: 0,
    matches_won: 0,
    ships_sunk: 0,
    total_shots: 0,
    total_hits: 0,
    best_score: 0,
  };

  const persistMatchOutcome = (
    didWin: boolean,
    score: number,
    shipsSunk: number,
    shots: number,
    hits: number
  ): void => {
    stats = {
      matches_played: stats.matches_played + 1,
      matches_won: stats.matches_won + (didWin ? 1 : 0),
      ships_sunk: stats.ships_sunk + shipsSunk,
      total_shots: stats.total_shots + shots,
      total_hits: stats.total_hits + hits,
      best_score: Math.max(stats.best_score, score),
    };
    ui.setStats(stats, false);
    void COOP.data.set("stats", stats);
    if (score > bestScoreReported) {
      bestScoreReported = score;
      COOP.reportScore(score);
    }
  };

  const checkHostMatchStats = (state: MatchState): void => {
    if (state.phase === "finished" && state.match_number > lastRecordedMatch) {
      lastRecordedMatch = state.match_number;
      const me = state.players.find((p) => p.player_id === playerId);
      const opp = state.players.find((p) => p.player_id !== playerId);
      if (!me) return;
      const shipsSunk = opp ? opp.ships.filter((s) => s.sunk).length : 0;
      persistMatchOutcome(
        state.winner_id === playerId,
        me.score,
        shipsSunk,
        me.shots_taken,
        me.hits_landed
      );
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

  const ui = new BattleshipUI(
    root,
    {
      onPlaceShip: (shipId: ShipId, row: number, col: number, orientation: Orientation) => {
        if (hostClient) {
          void hostClient
            .placeShip(roomId, playerId, { mode: "place", ship_id: shipId, row, col, orientation })
            .catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.placeShip(shipId, row, col, orientation);
        }
      },
      onRandomizeFleet: () => {
        if (hostClient) {
          void hostClient.placeShip(roomId, playerId, { mode: "randomize" }).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.randomizeFleet();
        }
      },
      onClearFleet: () => {
        if (hostClient) {
          void hostClient.placeShip(roomId, playerId, { mode: "clear" }).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.clearFleet();
        }
      },
      onDeployFleet: () => {
        if (hostClient) {
          void hostClient.setReady(roomId, playerId).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.deployFleet();
        }
      },
      onFireShot: (row: number, col: number) => {
        if (hostClient) {
          void hostClient.fireShot(roomId, playerId, row, col).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.fireShot(row, col);
        }
      },
      onRematch: () => {
        if (hostClient) {
          void hostClient.rematch(roomId).catch(() => {});
        } else if (offlineEngine) {
          offlineEngine.rematch();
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
        void COOP.lobby.create(name, 2).then((res) => {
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

  const subscribeHost = (client: BattleshipHostClient, targetRoom: string): void => {
    closeStream?.();
    closeStream = client.subscribe(targetRoom, playerId, {
      onSnapshot: (snap) => {
        currentState = snap.state;
        chatMessages = snap.chat;
        currentSettings = snap.settings;
        typingBot = snap.typing_bot;
        checkHostMatchStats(snap.state);
        ui.render(snap.state, chatMessages, playerId, typingBot);
      },
      onState: (payload) => {
        currentState = payload.state;
        currentSettings = payload.settings;
        checkHostMatchStats(payload.state);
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
    chatMessages = [];
    offlineEngine = new OfflineBattleshipEngine(
      roomId,
      playerId,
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
        onAiStatus: (aiStatus) => {
          ui.setCoopAiActive(aiStatus === "coop_ai");
        },
        onMatchFinished: (didWin, score, shipsSunk, shots, hits) => {
          persistMatchOutcome(didWin, score, shipsSunk, shots, hits);
        },
      }
    );
  };

  COOP.onLanguageChange((lang) => {
    currentLanguage = lang;
    ui.setLanguage(lang);
    offlineEngine?.updateLanguage(lang);
    if (hostClient) {
      void hostClient.updateSettings(roomId, { language: lang }).catch(() => {});
    }
  });

  COOP.onThemeChange((theme) => {
    ui.applyTheme(theme);
  });

  COOP.onSettingsChange((settings) => {
    currentSettings = settings;
    ui.setSettings(settings);
    if (hostClient) {
      void hostClient.updateSettings(roomId, settings).catch(() => {});
    } else if (offlineEngine) {
      offlineEngine.updateSettings(settings);
    }
  });

  COOP.onReady(async (coopState) => {
    playerName = coopState.player.name || "Player";
    playerId = makeInMemoryPlayerId(playerName);
    roomId = normalizeRoomId(coopState.lobby);
    currentLanguage = coopState.language;
    currentSettings = coopState.settings;
    ui.setLanguage(currentLanguage);
    ui.applyTheme(coopState.theme);
    ui.setRoomName(roomId);
    ui.setSettings(currentSettings);

    if (COOP.isInIframe()) {
      const dataRes = await COOP.data.get("stats");
      if (dataRes.ok) {
        stats = parseStats(dataRes.data);
        bestScoreReported = stats.best_score;
        ui.setStats(stats, Boolean(dataRes.tampered));
      }
    }

    const detected = await detectHostBaseUrl();
    if (detected.baseUrl !== null && detected.health) {
      try {
        const client = new BattleshipHostClient(detected.baseUrl);
        const joined = await client.joinRoom(roomId, {
          player_id: playerId,
          name: playerName,
          avatar: playerAvatar,
          settings: currentSettings,
        });
        hostClient = client;
        playerId = joined.player_id;
        currentState = joined.state;
        chatMessages = joined.chat;
        currentSettings = joined.settings;
        ui.updateHealth(detected.health, false);
        ui.setSettings(currentSettings);
        ui.render(joined.state, joined.chat, playerId, null);
        subscribeHost(client, roomId);
        return;
      } catch {
        hostClient = null;
      }
    }

    startCoopOrFallbackEngine();
  });
}

main();
