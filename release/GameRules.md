# CO-OP Game Developer Specification (`GameRules.md`)

> **Audience**: AI coding agents and game developers building games for the **CO-OP** platform (`https://github.com/voutebison2-ux/Games/tree/main/Games/`).
> Every rule in this document is mandatory unless explicitly marked **Optional**. Follow it verbatim so CO-OP can discover, download, sandbox, launch, localize, theme-sync, identify players, persist anti-cheat encrypted data, manage lobbies, serve local AI, and exit your game cleanly.

---

## 1. Repository & Folder Structure

CO-OP scans `https://api.github.com/repos/<owner>/<repo>/contents/Games` and treats every subdirectory under `Games/` as a standalone game package.

Your game folder **must** follow this exact layout:

```text
Games/
└── <game_folder>/              # URL-safe folder name (e.g. snake_io_release, poker_arena)
    ├── config.json             # REQUIRED: Game metadata, creator, tags, & supported settings
    ├── icon.png                # REQUIRED: Square game icon (256x256 or 512x512 PNG)
    ├── banner.png              # REQUIRED: Wide card banner (16:9 PNG, e.g. 800x450)
    ├── run.bat                 # REQUIRED: Fallback Windows launcher for native/non-HTML games
    └── game/                   # RECOMMENDED (required for in-app iframe play)
        ├── index.html          # Main HTML5 game entry point
        └── assets/             # JS, CSS, sprites, audio (ALL paths MUST be relative: ./assets/...)
```

### Entry Point Resolution Order (HTML5 / WebAssembly Only)
When CO-OP launches a game (`POST /api/launch`), it checks in this exact order:
1. `downloads/<folder>/game/index.html` → Loads inside CO-OP's isolated cross-origin sandbox (`http://127.0.0.1:54550`). **(Preferred)**
2. `downloads/<folder>/index.html` → Loads inside CO-OP's isolated cross-origin sandbox (`http://127.0.0.1:54550`).

> **Security Policy**: For user protection against malware, CO-OP **never** executes `.bat`, `.cmd`, `.exe`, `.dll`, `.ps1`, `.vbs`, `.py`, `.msi`, `.sh`, or any native binary/script. Non-allowlisted files are automatically stripped during ZIP extraction.

---

## 2. Complete `config.json` Schema

| Key | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | **Required** | Unique lowercase slug (e.g. `"snake_io"`). Used for encrypted saves, highscores, player counts, and game settings. |
| `title` | `string` | **Required** | Display name shown on the Discover card, download screen, and detail view. |
| `description` | `string` | **Required** | Full game description shown on the Details view. |
| `version` | `string` | **Required** | Semantic version string (e.g. `"1.0.0"`). |
| `entry` | `string` | **Required** | Entry file (`"game/index.html"` or `"run.bat"`). |
| `max_players_per_server` | `number` | **Required** | Integer maximum players per lobby/server (e.g. `8`, `10`). |
| `creator` | `string` | **Required** | Creator or studio name displayed on the card subtitle. |
| `tags` | `string[]` | **Required** | Array of lowercase tags used for discovery/filtering (e.g. `["arcade", "bots", "lan"]`). |
| `settings` | `string[]` | **Optional** | Array of CO-OP `Esc`-menu setting keys supported by this game (`"bots_enabled"`, `"bot_count"`, `"bot_difficulty"`). |
| `certified` | `boolean` | **Optional** | Set by platform maintainers (`true`/`false`). Uncertified games show a disclaimer in ToS. |

```json
{
  "id": "my_arcade_game",
  "title": "My Arcade Game",
  "description": "Fast-paced LAN arena minigame with optional AI bots and live leaderboards.",
  "version": "1.0.0",
  "entry": "game/index.html",
  "max_players_per_server": 8,
  "creator": "YourName",
  "tags": ["arcade", "multiplayer", "bots"],
  "settings": ["bots_enabled", "bot_count", "bot_difficulty"]
}
```

---

## 3. Asset & Path Requirements

1. **`icon.png`**: Displayed on the full-screen download splash (`120x120` rounded icon) and detail screens.
2. **`banner.png`**: Displayed as the Discover card background with a dark bottom gradient overlay. Keep key artwork centered/top-weighted so white text at the bottom-left stays legible.
3. **Relative Paths Only**: Serve from `./assets/...` (for Vite, set `base: './'`). Never use root-absolute `/assets/...` paths.
4. **Offline-Ready**: Bundle all fonts, images, sounds, and scripts inside `game/assets/`. Do not depend on external CDNs.

---

## 4. Language Synchronization (`en`, `fr`, `de` ONLY)

CO-OP supports exactly **3 languages**:
- `"en"` — English
- `"fr"` — French (`Français`)
- `"de"` — German (`Deutsch`)

### Rules
- Every game **must** read the launcher's active language and translate its UI/menus/HUD accordingly (`en`, `fr`, `de`).
- Never hardcode a separate language selector that overrides the launcher, or expose unsupported languages.
- Delivery channels:
  1. URL query param: `?lang=en|fr|de`
  2. `coop_init` and `coop_context_res` `postMessage`: `msg.language` (`"en" | "fr" | "de"`)
  3. Live update event: `window.addEventListener("message", ...)` receives `{ type: "coop_lang_change", language: "fr" }` whenever the user switches language in CO-OP.
  4. Native `run.bat` env var: `COOP_LANG=en|fr|de`.

---

## 5. Theme & Color Synchronization

Games must adapt their UI chrome, menus, cards, and backgrounds (where appropriate) to match the launcher's Light or Dark mode palette.

### Delivery Channels
1. URL query param: `?theme=light|dark`
2. `coop_init` and `coop_context_res`: `msg.theme` palette object:
   ```json
   {
     "mode": "dark",
     "bg": "#121215",
     "surface": "#2b2b33",
     "card": "#25252b",
     "border": "#34343c",
     "text": "#f4f4f6",
     "muted": "#9898a2",
     "accent": "#0088ff"
   }
   ```
   *(Light mode: `bg: "#ffffff"`, `surface: "#ffffff"`, `card: "#efefef"`, `border: "#dcdce0"`, `text: "#111111"`, `muted: "#77777e"`, `accent: "#0088ff"`.)*
3. Live update event: `{ type: "coop_theme_change", theme: { ...palette... } }` pushed via `postMessage` when toggled in Settings.
4. Native `run.bat` env var: `COOP_THEME=light|dark`.

---

## 6. Immutable Profile Pseudos (Mandatory)

Every CO-OP user has a unique, verified profile pseudo (`player.name`).
- **Pseudos CANNOT be changed inside games.**
- **NEVER** show a separate login/signup screen or editable nickname box that lets players spoof or change their name.
- Always display and use `COOP.getPlayerName()` (if a legacy menu input exists, lock it with `readOnly = true` and `disabled` styling).
- Delivery channels:
  1. URL query param: `?player=<encoded_pseudo>`
  2. `coop_init` / `coop_context_res`: `msg.player` (`{ name, description, image }`)
  3. Native `run.bat` env vars: `COOP_PLAYER_NAME`, `COOP_PLAYER_AVATAR`.

---

## 7. Encrypted Launcher Data Management (Anti-Cheat Storage)

**ALL** game data (saves, progression, inventory, stats, unlocked items, match records) **must** be stored through the CO-OP Launcher Data Management System.
- **NEVER** store authoritative saves, scores, currencies, or progress in `localStorage`, `sessionStorage`, cookies, or unencrypted JSON files where a player could edit values to cheat.
- CO-OP stores per-game data in `coop_party/data/games/<game_id>.dat`, **XOR-encrypted and HMAC-SHA256 signed**. Any manual modification to the `.dat` file invalidates the HMAC signature, returning `tampered: true` and `{}`.

### Bridge API (`postMessage`)
- **Get**: `{ type: "coop_data_get", reqId, key }` → `coop_data_res` `{ ok: true, data: <value>, tampered: false }` (omit `key` or pass `""` to fetch the entire game store).
- **Set**: `{ type: "coop_data_set", reqId, key, value }` → `coop_data_res` `{ ok: true }`.
- **Delete**: `{ type: "coop_data_delete", reqId, key }` → `coop_data_res` `{ ok: true }`.

### Local HTTP API (`http://127.0.0.1:54549`)
- `POST /api/coop/data/get` with `{"game": "<game_id>", "key": "<key>"}`
- `POST /api/coop/data/set` with `{"game": "<game_id>", "key": "<key>", "value": <any_json>}`
- `POST /api/coop/data/delete` with `{"game": "<game_id>", "key": "<key>"}`
- `POST /api/highscore` with `{"game": "<game_id>", "score": <int>}` (or `coop_score` `postMessage`).

---

## 8. Centralized Lobby & Server Management

**ALL** lobby and server management (creating, browsing, joining, renaming, leaving lobbies) **must** go through the CO-OP Launcher.
- **NEVER** implement an independent server list, custom matchmaking server, or separate lobby system outside CO-OP.
- On launch, CO-OP passes the active lobby ID via `?lobby=<id>`, `coop_init.lobby`, and `COOP_LOBBY_ID`.

### Bridge API (`postMessage`)
- `coop_lobby_list` → `coop_lobby_res` `{ ok, lobbies: [{ id, game, name, host, members, players, max }] }`
- `coop_lobby_create` (`{ name, max }`) → `coop_lobby_res` `{ ok, lobby, lobbies }`
- `coop_lobby_join` (`{ lobby_id }`) → `coop_lobby_res` `{ ok, lobby, lobbies }`
- `coop_lobby_rename` (`{ lobby_id, name }`) → `coop_lobby_res` `{ ok, lobby, lobbies }`
- `coop_lobby_leave` (`{ lobby_id }`) → `coop_lobby_res` `{ ok, lobbies }`

### Local HTTP API (`http://127.0.0.1:54549`)
- `GET /api/coop/lobbies?game=<game_id>`
- `POST /api/coop/lobby/create` (`{"game", "name", "max"}`)
- `POST /api/coop/lobby/join` (`{"lobby_id"}`)
- `POST /api/coop/lobby/rename` (`{"lobby_id", "name"}`)
- `POST /api/coop/lobby/leave` (`{"lobby_id"}`)
- `POST /api/coop/send` / `GET /api/coop/messages` (or `coop_send` `postMessage`) for relaying live gameplay packets within a lobby.

---

## 9. Launcher AI Chatbot Service (`0.5B` & `0.6B` Models)

CO-OP provides a built-in local AI chatbot service so games can add smart NPCs, hints, commentary, or dynamic dialogue without API keys or external servers.

### Available Models
- `"0.5B"` (`Qwen/Qwen2.5-0.5B-Instruct` / `qwen2.5:0.5b`) — Ultra-fast lightweight chat & NPC replies.
- `"0.6B"` (`Qwen/Qwen3-0.6B` / `qwen3:0.6b`) — Slightly higher quality reasoning & dialogue.

### Request Parameters (`POST /api/coop/ai/chat` or `coop_ai_chat` `postMessage`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `model` | `"0.5B"` \| `"0.6B"` | Which local model size to run (defaults to `"0.6B"`). |
| `system_prompt` | `string` | Persona/role instructions for the AI (e.g. `"You are a sarcastic poker dealer."`). |
| `prompt_prefix` | `string` | Text automatically prepended before every user/game prompt (e.g. `"[Game State: Round 3] "`). |
| `prompt` | `string` | The actual player or game prompt. |
| `history` | `Array<{role, content}>` | Optional prior turns (`role`: `"user"` \| `"assistant"`, last 12 kept). |
| `restrictions` | `object` | Guardrails enforced by the launcher: |
| ↳ `language` | `"en"` \| `"fr"` \| `"de"` | Defaults to the launcher's active language. |
| ↳ `max_tokens` | `number` | Max generated tokens (`16`–`512`, default `128`). |
| ↳ `max_chars` | `number` | Hard character cap (`32`–`2000`, default `400`). |
| ↳ `temperature` | `number` | Sampling temperature (`0.0`–`1.5`, default `0.7`). |
| ↳ `json_only` | `boolean` | Forces valid JSON output. |
| ↳ `forbidden_words` | `string[]` | Blocked words (instructed in system prompt + post-filtered with `"[blocked]"`). |

### Response
```json
{
  "ok": true,
  "label": "AI",
  "reply": "Clean answer text only.",
  "model": "0.6B",
  "backend": "ollama",
  "truncated": false
}
```
*(Note: If no local Ollama / `llama_cpp` / `transformers` runtime is installed on the host PC, CO-OP's built-in fallback responder still returns a valid language-aware, restriction-filtered response so games never crash.)*

### Chat & AI Display Rules (Mandatory)
1. **All Chats MUST Go Through the Launcher Chat System**: Games **must never** build standalone chat backends, custom WebSocket chat servers, or share a global chat bus across different sessions. Every player chat and AI chat message **must** go through CO-OP's session-isolated chat endpoints (`COOP.chat.send`, `COOP.chat.history`, `COOP.chat.askAI`, `COOP.chat.clear`).
2. **Strict Session Isolation**: CO-OP scopes every chat channel strictly by `(game_id, session_id, channel)` and enforces `game_id` and `session_id` on the launcher side. Multiple running sessions or different games can **never** see each other's chat messages.
3. **Immutable Sender Names**: Player messages are stamped server-side with the player's CO-OP profile pseudo (`COOP.getPlayerName()`); AI responses are stamped with `"AI"`.
4. **Label AI strictly as `AI` (Answer Text Only)**: Whenever an AI response is rendered in an in-game chat or dialogue UI, its sender label **must** be simply **`AI`** (never display model names/sizes like `[0.6B]` or `[0.5B]`, backend names like `ollama`/`fallback`, debug metadata, timestamps, or raw JSON wrappers) and display **only** `res.reply`.
5. **Working Chat Guarantee**: Whenever a game includes a chat panel or chat input, it **must** be 100% functional end-to-end:
   - Submitting via both **Enter** key and **Send** button must work.
   - Poll `COOP.chat.history(sinceId)` or update immediately from `COOP.chat.send(text)` / `COOP.chat.askAI(...)` so messages appear cleanly in real time (never leave a decorative or non-functional chat box).

### Launcher Chat API Reference
- **`COOP.chat.send(text, channel = "default")`** (`coop_chat_send` → `POST /api/coop/chat/send`): Sends a chat message into the current `(game, session_id, channel)`. Returns `{ ok, message: { id, sender, is_ai, text, timestamp }, session_id }`.
- **`COOP.chat.history(sinceId = 0, channel = "default")`** (`coop_chat_history` → `POST /api/coop/chat/history`): Fetches messages with `id > sinceId` strictly for the current `(game, session_id, channel)`. Returns `{ ok, messages: [...], session_id }`.
- **`COOP.chat.askAI({ prompt, model = "0.6B", system_prompt = "", prompt_prefix = "", restrictions = {}, channel = "default", record_user = true })`** (`coop_chat_ai` → `POST /api/coop/chat/ai`): Uses this session's prior chat history, records the player prompt + clean `"AI"` reply into the session chat, and returns `{ ok, label: "AI", reply, message, session_id }`.
- **`COOP.chat.clear(channel = "default")`** (`coop_chat_clear` → `POST /api/coop/chat/clear`): Clears this session's chat channel.

---

## 10. Security, Sandbox & Controls

1. **HTML5 / WebAssembly Only (No Executables)**: CO-OP strips and blocks all executables and OS scripts (`.bat`, `.cmd`, `.exe`, `.dll`, `.ps1`, `.vbs`, `.py`, `.msi`, `.scr`, `.sh`, `.lnk`, `.hta`, `.jar`, `.reg`). Only static web/media extensions (`.html`, `.htm`, `.js`, `.mjs`, `.css`, `.json`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.svg`, `.ico`, `.wav`, `.mp3`, `.ogg`, `.woff`, `.woff2`, `.ttf`, `.wasm`) are extracted and served.
2. **ZIP Archive Limits & Path Traversal Protection**: Game archives are capped at **500 files**, **15 MB per file**, and **50 MB total**. Any `..`, absolute path, or directory-escape attempt is rejected.
3. **Isolated Cross-Origin Sandbox (`http://127.0.0.1:54550`)**: Games are served from a dedicated read-only origin separate from the launcher (`http://127.0.0.1:54549`) inside `<iframe sandbox="allow-scripts allow-same-origin allow-forms" referrerpolicy="no-referrer" allow="">`, with strict HTTP security headers:
   - `Content-Security-Policy`: `default-src 'self' 'unsafe-inline' blob: data:; connect-src 'none'; frame-ancestors http://127.0.0.1:54549; object-src 'none'; base-uri 'self'; form-action 'none';`
   - `Permissions-Policy`: Blocks `camera`, `microphone`, `geolocation`, `clipboard-read`, `clipboard-write`, `usb`, `serial`, `hid`, `bluetooth`, and `payment`.
   - `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`.
4. **`postMessage`-Only Capability Bridge**: Because `connect-src 'none'` blocks direct network `fetch()`/`WebSocket` from inside games, all communication (data storage, lobbies, AI chat, scores, and leave) **must** go through `window.parent.postMessage(..., "http://127.0.0.1:54549")`, which is origin-verified, rate-limited (30 msg/s; 1 AI call/s), and capped at `16 KB` per message.
5. **Full-Screen Viewport**: `html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }`.
6. **Reserved Keys**:
   - **`Escape` (`Esc`)**: Reserved for CO-OP's **Game Menu** (Resume, Bot/Game Settings, Leave Game). Never call `e.stopPropagation()` on `Escape`.
   - **`Tab`**: Reserved for CO-OP's **Leaderboard** overlay. Never call `e.stopPropagation()` on `Tab`.
7. **Exit**: Calling `COOP.leave()` (`coop_leave`) decrements the active player count (`POST /api/leave`) and returns to the Discover screen.

---

## 11. Complete `coop-sdk.js` Boilerplate (HTML5)

```javascript
window.COOP = (() => {
  const params = new URLSearchParams(window.location.search);
  const state = {
    player: { name: params.get("player") || "Player", description: "", image: "" },
    language: ["en", "fr", "de"].includes(params.get("lang")) ? params.get("lang") : "en",
    theme: { mode: params.get("theme") === "dark" ? "dark" : "light" },
    lobby: params.get("lobby") || "",
    session_id: params.get("session") || "",
    settings: { bots_enabled: true, bot_count: 2, bot_difficulty: "medium" },
    onReadyCbs: [],
    onLangCbs: [],
    onThemeCbs: [],
    pending: new Map(),
    reqSeq: 0,
    ready: false
  };

  function request(type, payload, expectedResType) {
    return new Promise((resolve) => {
      const reqId = ++state.reqSeq;
      state.pending.set(reqId, { expectedResType, resolve });
      try {
        window.parent.postMessage({ type, reqId, ...payload }, "*");
      } catch {
        state.pending.delete(reqId);
        resolve({ ok: false });
      }
    });
  }

  window.addEventListener("message", (e) => {
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.reqId && state.pending.has(msg.reqId)) {
      const entry = state.pending.get(msg.reqId);
      if (!entry.expectedResType || msg.type === entry.expectedResType) {
        state.pending.delete(msg.reqId);
        entry.resolve(msg);
        return;
      }
    }
    if (msg.type === "coop_init" || msg.type === "coop_context_res") {
      if (msg.player && msg.player.name) state.player = msg.player;
      else if (msg.account && msg.account.name) state.player = msg.account;
      if (msg.language) state.language = msg.language;
      if (msg.theme) state.theme = msg.theme;
      if (typeof msg.lobby === "string") state.lobby = msg.lobby;
      if (typeof msg.session_id === "string") state.session_id = msg.session_id;
      if (msg.game_settings) state.settings = { ...state.settings, ...msg.game_settings };
      if (!state.ready) {
        state.ready = true;
        state.onReadyCbs.forEach((fn) => fn(state));
      }
    } else if (msg.type === "coop_lang_change" && msg.language) {
      state.language = msg.language;
      state.onLangCbs.forEach((fn) => fn(state.language));
    } else if (msg.type === "coop_theme_change" && msg.theme) {
      state.theme = msg.theme;
      state.onThemeCbs.forEach((fn) => fn(state.theme));
    }
  });

  try { window.parent.postMessage({ type: "coop_context" }, "*"); } catch {}
  setTimeout(() => {
    if (!state.ready) {
      state.ready = true;
      state.onReadyCbs.forEach((fn) => fn(state));
    }
  }, 150);

  return {
    getPlayerName: () => state.player.name || "Player",
    getPlayer: () => state.player,
    getLanguage: () => state.language,
    getTheme: () => state.theme,
    getLobby: () => state.lobby,
    getSessionId: () => state.session_id,
    getSettings: () => state.settings,
    onReady: (fn) => (state.ready ? fn(state) : state.onReadyCbs.push(fn)),
    onLanguageChange: (fn) => state.onLangCbs.push(fn),
    onThemeChange: (fn) => state.onThemeCbs.push(fn),
    reportScore: (score) => {
      try { window.parent.postMessage({ type: "coop_score", score: Math.floor(Number(score) || 0) }, "*"); } catch {}
    },
    leave: () => {
      try { window.parent.postMessage({ type: "coop_leave" }, "*"); } catch {}
    },
    send: (payload) => {
      try {
        window.parent.postMessage({
          type: "coop_send",
          payload: { lobby: state.lobby, sender: state.player.name, ...payload }
        }, "*");
      } catch {}
    },
    async pollMessages() {
      try {
        const res = await fetch("/api/coop/messages");
        const data = await res.json();
        return Array.isArray(data.messages) ? data.messages : [];
      } catch { return []; }
    },
    data: {
      get: (key = "") => request("coop_data_get", { key }, "coop_data_res"),
      set: (key, value) => request("coop_data_set", { key, value }, "coop_data_res"),
      delete: (key) => request("coop_data_delete", { key }, "coop_data_res")
    },
    lobby: {
      list: () => request("coop_lobby_list", {}, "coop_lobby_res"),
      create: (name, max = 8) => request("coop_lobby_create", { name, max }, "coop_lobby_res"),
      join: (lobby_id) => request("coop_lobby_join", { lobby_id }, "coop_lobby_res"),
      rename: (lobby_id, name) => request("coop_lobby_rename", { lobby_id, name }, "coop_lobby_res"),
      leave: (lobby_id) => request("coop_lobby_leave", { lobby_id }, "coop_lobby_res")
    },
    ai: {
      models: () => request("coop_ai_models", {}, "coop_ai_res"),
      chat: ({ model = "0.6B", prompt, system_prompt = "", prompt_prefix = "", history = [], restrictions = {} }) =>
        request("coop_ai_chat", { model, prompt, system_prompt, prompt_prefix, history, restrictions }, "coop_ai_res")
    },
    chat: {
      send: (text, channel = "default") => request("coop_chat_send", { text, channel }, "coop_chat_res"),
      history: (since_id = 0, channel = "default") => request("coop_chat_history", { since_id, channel }, "coop_chat_res"),
      askAI: ({ prompt, model = "0.6B", system_prompt = "", prompt_prefix = "", restrictions = {}, channel = "default", record_user = true }) =>
        request("coop_chat_ai", { prompt, model, system_prompt, prompt_prefix, restrictions, channel, record_user }, "coop_chat_res"),
      clear: (channel = "default") => request("coop_chat_clear", { channel }, "coop_chat_res")
    }
  };
})();
```

---

## 12. Pre-Publish Checklist

- [ ] `config.json`, `icon.png`, `banner.png`, `run.bat`, and `game/index.html` exist with relative `./` asset paths.
- [ ] Game localizes into **`en`**, **`fr`**, and **`de`** matching CO-OP's language (`?lang=`, `coop_init.language`, `coop_lang_change`).
- [ ] Game adapts colors/theme to CO-OP's theme (`?theme=`, `coop_init.theme`, `coop_theme_change`).
- [ ] Player pseudo is locked to `COOP.getPlayerName()` — no separate login or nickname editing.
- [ ] All saves/progress/stats use `COOP.data.get/set/delete` (never `localStorage` or plaintext files).
- [ ] All lobby/server operations use `COOP.lobby.*` (no standalone server browser).
- [ ] AI features (if used) call `COOP.ai.chat(...)` with `"0.5B"` or `"0.6B"`, label every AI message strictly as **`AI`**, and render **only** the clean answer text (`res.reply`) with zero model/backend/debug extras.
- [ ] If the game includes a chat UI, all chat messages go through `COOP.chat.*` (`send`, `history`, `askAI`, `clear`) scoped to the current session, with Enter + Send working end-to-end.
- [ ] `Esc` and `Tab` events propagate freely to CO-OP (`stopPropagation` is never called).
