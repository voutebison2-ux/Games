import type { BotSettings, HealthResponse, Language, RouletteState } from "./types";

export interface JoinResponse {
  ok: boolean;
  room_id: string;
  player_id: string;
  state: RouletteState;
  settings: BotSettings;
  error?: string;
}

export interface StreamCallbacks {
  onSnapshot: (payload: { state: RouletteState; settings: BotSettings }) => void;
  onState: (payload: { state: RouletteState; settings: BotSettings }) => void;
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
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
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
  const candidates = inIframe ? [""] : ["", "http://127.0.0.1:54560"];
  for (const base of candidates) {
    try {
      const health = await fetchJsonWithTimeout<HealthResponse>(
        `${base}/api/health`,
        { method: "GET" },
        900
      );
      if (health && health.ok && health.game === "picture_roulette") {
        return { baseUrl: base, health };
      }
    } catch {
      // Try next
    }
  }
  return { baseUrl: null, health: null };
}

export class PictureRouletteHostClient {
  constructor(public readonly baseUrl: string) {}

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

  async setReady(roomId: string, playerId: string, ready: boolean): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/ready`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId, ready }),
      },
      4000
    );
  }

  async configureHost(
    roomId: string,
    playerId: string,
    patch: {
      ready_threshold?: number;
      lobby_limit?: number;
      show_avatars?: boolean;
      flash_duration_sec?: number;
    }
  ): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/host-config`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId, ...patch }),
      },
      4000
    );
  }

  async uploadHostImage(
    roomId: string,
    playerId: string,
    dataUrl: string | null,
    filename: string
  ): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/host-image`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: playerId, data_url: dataUrl, filename }),
      },
      10000
    );
  }

  async triggerLocalLock(
    roomId: string,
    playerId: string,
    roundNumber: number
  ): Promise<{ ok: boolean; duration_sec?: number }> {
    return fetchJsonWithTimeout<{ ok: boolean; duration_sec?: number }>(
      `${this.baseUrl}/api/local/trigger-lock`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_id: roomId,
          player_id: playerId,
          round_number: roundNumber,
        }),
      },
      3000
    );
  }

  async nextRound(roomId: string): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/next-round`,
      { method: "POST" },
      4000
    );
  }

  async updateSettings(
    roomId: string,
    settings: Partial<BotSettings> & { language?: Language }
  ): Promise<void> {
    await fetchJsonWithTimeout(
      `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/settings`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      },
      4000
    );
  }

  subscribe(roomId: string, playerId: string, callbacks: StreamCallbacks): () => void {
    const url = `${this.baseUrl}/api/rooms/${encodeURIComponent(roomId)}/stream?player_id=${encodeURIComponent(playerId)}`;
    const es = new EventSource(url);

    es.addEventListener("snapshot", (ev: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(ev.data) as { state: RouletteState; settings: BotSettings };
        callbacks.onSnapshot(parsed);
      } catch {
        // Ignore parse error
      }
    });

    es.addEventListener("state", (ev: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(ev.data) as { state: RouletteState; settings: BotSettings };
        callbacks.onState(parsed);
      } catch {
        // Ignore parse error
      }
    });

    es.onerror = () => {
      callbacks.onDisconnect();
    };

    return () => {
      es.close();
    };
  }
}
