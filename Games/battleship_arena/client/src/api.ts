import type {
  BotSettings,
  ChatMessage,
  HealthResponse,
  Language,
  MatchState,
  Orientation,
  ShipId,
} from "./types";

export interface JoinResponse {
  ok: boolean;
  room_id: string;
  player_id: string;
  state: MatchState;
  chat: ChatMessage[];
  settings: BotSettings;
  error?: string;
}

export interface StreamCallbacks {
  onSnapshot: (payload: {
    state: MatchState;
    chat: ChatMessage[];
    settings: BotSettings;
    typing_bot: string | null;
  }) => void;
  onState: (payload: { state: MatchState; settings: BotSettings }) => void;
  onChat: (msg: ChatMessage) => void;
  onTyping: (typingBot: string | null) => void;
  onDisconnect: () => void;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 2000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const data = (await res.json()) as T & { ok?: boolean; error?: string };
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function detectHostBaseUrl(): Promise<{
  baseUrl: string | null;
  health: HealthResponse | null;
}> {
  let inIframe = false;
  try {
    inIframe = window.parent !== window;
  } catch {
    inIframe = true;
  }
  const candidates = inIframe ? [""] : ["", "http://127.0.0.1:54556"];
  for (const base of candidates) {
    try {
      const health = await fetchJsonWithTimeout<HealthResponse>(
        `${base}/api/health`,
        { method: "GET" },
        900
      );
      if (
        health &&
        health.ok &&
        typeof health.llm_status === "string" &&
        typeof health.lan_url === "string"
      ) {
        return { baseUrl: base, health };
      }
    } catch {
      // Try next candidate
    }
  }
  return { baseUrl: null, health: null };
}

export class BattleshipHostClient {
  constructor(public readonly baseUrl: string) {}

  async getHealth(): Promise<HealthResponse> {
    return fetchJsonWithTimeout<HealthResponse>(`${this.baseUrl}/api/health`, { method: "GET" }, 1500);
  }

  async joinRoom(
    roomId: string,
    payload: { name: string; avatar: string; player_id?: string; settings?: BotSettings }
  ): Promise<JoinResponse> {
    return fetchJsonWithTimeout<JoinResponse>(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/join`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      4000
    );
  }

  async leaveRoom(roomId: string, playerId: string): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/leave`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId }),
      },
      1500
    );
  }

  async placeShip(
    roomId: string,
    playerId: string,
    payload: {
      mode: "place" | "randomize" | "clear";
      ship_id?: ShipId;
      row?: number;
      col?: number;
      orientation?: Orientation;
    }
  ): Promise<{ ok: boolean; error?: string; state?: MatchState }> {
    return fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/place`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId, ...payload }),
      },
      4000
    );
  }

  async setReady(roomId: string, playerId: string): Promise<{ ok: boolean; state?: MatchState }> {
    return fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/ready`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId }),
      },
      4000
    );
  }

  async fireShot(
    roomId: string,
    playerId: string,
    row: number,
    col: number
  ): Promise<{ ok: boolean; result?: string; sunk_ship?: ShipId | null; state?: MatchState }> {
    return fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/fire`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId, row, col }),
      },
      4000
    );
  }

  async rematch(roomId: string): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/rematch`,
      { method: "POST" },
      4000
    );
  }

  async postChat(roomId: string, playerId: string, text: string): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId, text }),
      },
      4000
    );
  }

  async updateSettings(
    roomId: string,
    settings: Partial<BotSettings> & { language?: Language }
  ): Promise<BotSettings> {
    const res = await fetchJsonWithTimeout<{ ok: boolean; settings: BotSettings }>(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/settings`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      },
      4000
    );
    return res.settings;
  }

  subscribe(roomId: string, playerId: string, cbs: StreamCallbacks): () => void {
    const url = `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/stream?player_id=${encodeURIComponent(playerId)}`;
    const es = new EventSource(url);

    es.addEventListener("snapshot", (ev: Event) => {
      const msg = ev as MessageEvent<string>;
      cbs.onSnapshot(JSON.parse(msg.data));
    });
    es.addEventListener("state", (ev: Event) => {
      const msg = ev as MessageEvent<string>;
      cbs.onState(JSON.parse(msg.data));
    });
    es.addEventListener("chat", (ev: Event) => {
      const msg = ev as MessageEvent<string>;
      cbs.onChat(JSON.parse(msg.data) as ChatMessage);
    });
    es.addEventListener("typing", (ev: Event) => {
      const msg = ev as MessageEvent<string>;
      const data = JSON.parse(msg.data) as { typing_bot: string | null };
      cbs.onTyping(data.typing_bot ?? null);
    });
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) {
        cbs.onDisconnect();
      }
    };

    return () => {
      es.close();
    };
  }
}
