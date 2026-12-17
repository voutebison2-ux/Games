import { detectHostBaseUrl, PokerHostClient } from "./api";
import { COOP } from "./coop";
import { OfflinePokerEngine } from "./offline_engine";
import "./styles.css";
import type { ActionType, BotSettings, ChatMessage, TableState } from "./types";
import { PokerUI } from "./ui";

function normalizeRoomId(rawLobby: string): string {
  const token = rawLobby.trim().split(/\s+/)[0] ?? "";
  const cleaned = token.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28);
  return cleaned || "COOP-MAIN";
}

function getOrCreateTabPlayerId(playerName: string): string {
  const key = `poker_arena_pid_${playerName}`;
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created = `p_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function main(): void {
  const root = document.getElementById("app");
  if (!root) return;

  let hostClient: PokerHostClient | null = null;
  let roomId = "COOP-MAIN";
  let playerId = "player";
  let playerName = "Player";
  let playerAvatar = "#0088ff";
  let currentSettings: BotSettings = COOP.getSettings();
  let closeStream: (() => void) | null = null;
  let offlineEngine: OfflinePokerEngine | null = null;
  let chatMessages: ChatMessage[] = [];
  let currentState: TableState | null = null;
  let typingBot: string | null = null;
  let bestScoreReported = 0;

  const reportChipsIfHigher = (state: TableState): void => {
    const me = state.seats.find((s) => s.player_id === playerId);
    if (me && me.chips > bestScoreReported) {
      bestScoreReported = me.chips;
      COOP.reportScore(me.chips);
    }
  };

  const ui = new PokerUI(root, {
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
    onSwitchRoom: (nextRoom: string) => {
      const clean = normalizeRoomId(nextRoom);
      if (clean === roomId) return;
      void switchRoom(clean);
    },
    onUpdateSettings: (patch: Partial<BotSettings>) => {
      currentSettings = { ...currentSettings, ...patch };
      if (hostClient) {
        void hostClient.updateSettings(roomId, currentSettings).catch(() => {});
      } else if (offlineEngine) {
        offlineEngine.updateSettings(currentSettings);
      }
    },
    onReconnectHost: () => {
      void connectHostOrFallback();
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

  const subscribeHost = (client: PokerHostClient, targetRoom: string): void => {
    closeStream?.();
    closeStream = client.subscribe(targetRoom, playerId, {
      onSnapshot: (snap) => {
        currentState = snap.state;
        chatMessages = snap.chat;
        currentSettings = snap.settings;
        typingBot = snap.typing_bot;
        reportChipsIfHigher(snap.state);
        ui.render(snap.state, chatMessages, playerId, typingBot);
      },
      onState: (payload) => {
        currentState = payload.state;
        currentSettings = payload.settings;
        reportChipsIfHigher(payload.state);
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
      startOfflineMode();
    }
  };

  const startOfflineMode = (): void => {
    closeStream?.();
    hostClient = null;
    ui.updateHealth(null, true);
    offlineEngine?.destroy();
    offlineEngine = new OfflinePokerEngine(
      roomId,
      playerName,
      playerAvatar,
      currentSettings,
      {
        onState: (state) => {
          currentState = state;
          reportChipsIfHigher(state);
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
      }
    );
    playerId = offlineEngine.getPlayerId();
    chatMessages = offlineEngine.getChatHistory();
    currentState = offlineEngine.getState();
    reportChipsIfHigher(currentState);
    ui.render(currentState, chatMessages, playerId, null);
  };

  const connectHostOrFallback = async (): Promise<void> => {
    const { baseUrl, health } = await detectHostBaseUrl();
    if (baseUrl === null || !health) {
      startOfflineMode();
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
      reportChipsIfHigher(joined.state);
      ui.render(joined.state, joined.chat, playerId, null);
      subscribeHost(client, roomId);
    } catch {
      startOfflineMode();
    }
  };

  window.setInterval(() => {
    if (!hostClient) return;
    void hostClient
      .getHealth()
      .then((health) => ui.updateHealth(health, false))
      .catch(() => ui.updateHealth(null, true));
  }, 6000);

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
    playerId = getOrCreateTabPlayerId(playerName);
    roomId = normalizeRoomId(ctx.lobby);
    currentSettings = ctx.settings;
    ui.setRoomName(roomId);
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
