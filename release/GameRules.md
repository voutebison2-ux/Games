# CO-OP Game Developer Specification (`GameRules.md`)

> **Audience**: AI coding agents and game developers building games for the **CO-OP** platform (`https://github.com/voutebison2-ux/Games/tree/main/Games/`).
> Every rule in this document is mandatory unless explicitly marked **Optional**. Follow it verbatim so CO-OP can discover, download, sandbox, launch, identify players, sync state, and exit your game cleanly.

---

## 1. Repository & Folder Structure

CO-OP scans `https://api.github.com/repos/<owner>/<repo>/contents/Games` and treats every subdirectory under `Games/` as a standalone game package.

Your game folder **must** follow this exact layout:

```text
Games/
└── <game_folder>/              # URL-safe folder name (e.g. snake_io_release, poker_arena)
    ├── config.json             # REQUIRED: Game metadata, creator, tags, & supported settings
    ├── icon.png                # REQUIRED: Square game icon (recommended 256x256 or 512x512 PNG)
    ├── banner.png              # REQUIRED: Wide card banner (recommended 16:9 PNG, e.g. 800x450)
    ├── run.bat                 # REQUIRED: Fallback Windows launcher for native/non-HTML games
    └── game/                   # RECOMMENDED (required for in-app iframe play)
        ├── index.html          # Main HTML5 game entry point
        └── assets/             # JS, CSS, sprites, audio (ALL paths MUST be relative: ./assets/...)
```

### Entry Point Resolution Order
When CO-OP launches a game (`POST /api/launch`), it checks in this exact order:
1. `downloads/<folder>/game/index.html` → Loads inside CO-OP's full-screen sandboxed `<iframe>`. **(Preferred)**
2. `downloads/<folder>/index.html` → Loads inside CO-OP's full-screen sandboxed `<iframe>`.
3. `downloads/<folder>/run.bat` → Spawns `cmd.exe /c run.bat` externally in `cwd = downloads/<folder>` with CO-OP environment variables injected.

If you build an HTML5/Canvas/WebGL/React/Vite game, place the compiled production output inside `game/` so `game/index.html` works seamlessly inside CO-OP's full-screen frame.

---

## 2. Complete `config.json` Schema

CO-OP fetches `config.json` during repository scanning to display your game card and detail page, and during gameplay to render game-specific settings in the `Esc` menu.

### Fields

| Key | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | **Required** | Unique lowercase slug (e.g. `"snake_io"`). Used for highscores, downloads tracking, player counts, and game settings storage. |
| `title` | `string` | **Required** | Display name shown on the Discover card, download screen, and detail view. |
| `description` | `string` | **Required** | Full game description shown on the Details view. |
| `version` | `string` | **Required** | Semantic version string (e.g. `"1.0.0"`). |
| `entry` | `string` | **Required** | Entry file (`"game/index.html"` or `"run.bat"`). |
| `max_players_per_server` | `number` | **Required** | Integer maximum players per lobby/server (e.g. `8`, `10`). |
| `creator` | `string` | **Required** | Creator or studio name displayed on the card subtitle. |
| `tags` | `string[]` | **Required** | Array of lowercase tags used for discovery/filtering (e.g. `["arcade", "bots", "lan"]`). |
| `settings` | `string[]` | **Optional** | Array of CO-OP `Esc`-menu setting keys supported by this game. Omit or pass `[]` if the game has no bot/lobby settings. |
| `certified` | `boolean` | **Optional** | Set by platform maintainers (`true`/`false`). Uncertified games show a disclaimer in ToS. |

### Supported `settings` Keys
Only declare keys your game actually implements:
- `"bots_enabled"` — Boolean toggle (`true` / `false`)
- `"bot_count"` — Integer `0` to `7`
- `"bot_difficulty"` — `"easy"` | `"medium"` | `"hard"`

### Example `config.json`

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

1. **`icon.png`**:
   - Must exist at `Games/<game_folder>/icon.png`.
   - Displayed on the full-screen download splash (`120x120` rounded icon) and detail screens.
2. **`banner.png`**:
   - Must exist at `Games/<game_folder>/banner.png`.
   - Displayed as the Discover card background with a dark bottom gradient overlay (`linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0.15))`), so keep key artwork centered/top-weighted and readable with white text at the bottom-left.
3. **Relative Paths Only (Critical for Vite / Bundlers)**:
   - Because CO-OP serves your game from `/downloads/<folder>/game/index.html`, **never** use root-absolute paths like `/assets/main.js` or `/sprites/hero.png`.
   - Always use relative paths (`./assets/main.js`). For Vite, set `base: './'` in `vite.config.js` / `vite.config.ts`.
4. **Offline-Ready Assets**:
   - Bundle all fonts, images, sounds, and scripts inside `game/assets/`. Do **not** depend on Google Fonts, external CDNs, or remote image URLs.

---

## 4. Player Identity / Pseudo Delivery (Mandatory)

Every user in CO-OP already has a **unique, persistent account pseudo** (name, optional bio/description, and circular avatar).

### Rules
- **NEVER** block gameplay behind your own mandatory account/login/signup screen.
- **ALWAYS** use the CO-OP player's pseudo (`player.name`) as their in-game display name, leaderboard name, and network identifier.
- If your game has a title/lobby screen with a nickname `<input>`, pre-fill it with the CO-OP pseudo (and preferably auto-start or display `"Playing as <pseudo>"`). Note: CO-OP also attempts to auto-fill `<input>` fields whose `placeholder` contains `"name"`, `"nick"`, or `"pseudo"`, **but your game must read the pseudo explicitly** using the mechanisms below.

### How CO-OP Delivers the Player Pseudo

#### A. HTML5 / `<iframe>` Games (3 ways, use all or any)
1. **URL Query Parameters** (available synchronously at startup):
   - `?player=<encoded_pseudo>&lobby=<encoded_lobby_id>`
   - Read with:
     ```js
     const params = new URLSearchParams(window.location.search);
     const playerName = params.get("player") || "Player";
     const lobbyId = params.get("lobby") || "";
     ```
2. **`coop_init` `postMessage`** (pushed automatically by CO-OP when the iframe finishes loading):
   ```js
   {
     type: "coop_init",
     player: {
       name: "Alice",
       description: "Hello!",
       image: "#0088ff" // hex color or data:image/... URL
     },
     lobby: "COOP-1234 (Created new server)",
     game_settings: {
       bots_enabled: true,
       bot_count: 2,
       bot_difficulty: "medium"
     }
   }
   ```
3. **`coop_context` Request/Response** (pull on demand):
   - Send `window.parent.postMessage({ type: "coop_context" }, "*")`
   - Receive:
     ```js
     {
       type: "coop_context_res",
       account: { name: "Alice", description: "...", image: "..." },
       player:  { name: "Alice", description: "...", image: "..." },
       lobby:   "COOP-1234 (...)",
       game_settings: { bots_enabled: true, bot_count: 2, bot_difficulty: "medium" }
     }
     ```

#### B. Native / `run.bat` Games
When CO-OP executes `run.bat`, it injects these environment variables into the process:
- `COOP_PLAYER_NAME` — Player's unique CO-OP pseudo
- `COOP_PLAYER_AVATAR` — Avatar color hex or base64 data URL
- `COOP_LOBBY_ID` — Assigned lobby ID (e.g. `COOP-4821`)
- `COOP_API_URL` — `http://127.0.0.1:54549`

---

## 5. CO-OP Communication & Sandbox Bridge API

Games do **not** implement their own internet servers or external matchmaking. All communication goes through the CO-OP host.

### A. `postMessage` Bridge (for HTML5 `<iframe>` Games)

| Direction | `msg.type` | Payload & Purpose |
| :--- | :--- | :--- |
| Host → Game | `coop_init` | Sent on `iframe.onload`. Contains `{ player, lobby, game_settings }`. |
| Game → Host | `coop_context` | Requests current context `{}` from the CO-OP host. |
| Host → Game | `coop_context_res` | Response with `{ account, player, lobby, game_settings }`. |
| Game → Host | `coop_send` | Relays a game/LAN message: `{ type: "coop_send", payload: { ... } }` → stored/broadcast on CO-OP's message bus (`POST /api/coop/send`). |
| Game → Host | `coop_score` | Reports a player score to CO-OP's persistent highscore store: `{ type: "coop_score", score: 1250 }`. CO-OP automatically stores `max(old, new)` per game ID. |
| Game → Host | `coop_leave` | Exits the game cleanly, decrements the active player count (`POST /api/leave`), and returns the user to CO-OP's Discover screen. |

### B. Local HTTP API (for `run.bat` / Native Games or Same-Origin Poll)
Base URL: `http://127.0.0.1:54549`

| Method & Path | Request Body | Response |
| :--- | :--- | :--- |
| `GET /api/coop/context` | — | `{"ok": true, "account": {...}, "game_settings": {...}, "api_version": "1.0.01"}` |
| `POST /api/coop/send` | Any JSON object (e.g. `{"game": "my_game", "from": "Alice", "lobby": "COOP-1234", "event": "move", "x": 10, "y": 20}`) | `{"ok": true}` |
| `GET /api/coop/messages` | — | `{"ok": true, "messages": [ ...last 50 messages... ]}` |
| `POST /api/highscore` | `{"game": "<game_id>", "score": 1250}` | `{"ok": true, "highscores": {...}}` |
| `POST /api/leave` | `{"game": "<game_id>"}` | `{"ok": true, "game_counts": {...}}` |

**Recommended `coop_send` Envelope** so messages from different games never collide:
```json
{
  "game": "my_arcade_game",
  "lobby": "COOP-1234",
  "sender": "Alice",
  "seq": 42,
  "type": "state",
  "data": {}
}
```

---

## 6. Security & Sandbox Constraints

CO-OP runs HTML5 games inside:
```html
<iframe id="gameFrame" src="..." sandbox="allow-scripts allow-same-origin"></iframe>
```
Because of this sandbox and CO-OP's security model:
1. **No Popups or Top Navigation**: `allow-popups` and `allow-top-navigation` are disabled. Never call `window.open(...)` or modify `window.top.location`.
2. **No External Internet Calls**: Do not `fetch()` external APIs, analytics, ads, or remote WebSockets. All networking must stay local/LAN via CO-OP's communication API.
3. **No Mandatory `localStorage` / Cookies**: Games should work cleanly even if storage is cleared or restricted; persist high scores via `coop_score` (`POST /api/highscore`) and settings via CO-OP.
4. **No Filesystem / OS Assumptions (HTML5)**: Browser JS cannot read local files outside its own relative bundle.
5. **Graceful Offline / Solo Fallback**: If `COOP_BUS_MESSAGES` has no other peers in the lobby, the game **must** still be playable solo (or with bots if configured).

---

## 7. Controls, Viewport & UX Rules

1. **Full-Screen Fluid Viewport**:
   - The `<iframe>` fills `100vw` × `100vh` with zero margin/padding.
   - Set `html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }` and resize canvases dynamically on `window.addEventListener("resize", ...)`.
2. **Reserved System Keys (CRITICAL)**:
   - **`Escape` (`Esc`)**: Reserved by CO-OP for the **Game Menu** (Resume, Game-Specific Settings, Leave Game). Do **not** call `e.stopPropagation()` on `Escape` or hijack `Esc` for an un-closable modal.
   - **`Tab`**: Reserved by CO-OP for the **Leaderboard** overlay (`keydown` shows it, `keyup` hides it). Do **not** rely on `Tab` for gameplay actions or call `e.stopPropagation()` on `Tab`.
   - Always call `e.preventDefault()` only for gameplay keys (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Space`, `W/A/S/D`, etc.).
3. **Game Audio**:
   - Start Web Audio / `<audio>` only after the first user click/keypress to comply with browser autoplay policies, and include an in-game mute toggle if playing background music.
4. **Exit Support**:
   - Users can always exit via `Esc → Leave Game`. If your game also has a "Back to Hub" / "Quit" button, have it send `window.parent.postMessage({ type: "coop_leave" }, "*")`.

---

## 8. Game Settings & Bots Integration

If your `config.json` declares `"settings": ["bots_enabled", "bot_count", "bot_difficulty"]`:
- Read `game_settings` from `coop_init` or `coop_context_res`:
  ```js
  const cfg = msg.game_settings || { bots_enabled: true, bot_count: 2, bot_difficulty: "medium" };
  ```
- **Respect every field**:
  - `bots_enabled === false` → Spawn `0` AI bots.
  - `bots_enabled === true` → Spawn `cfg.bot_count` bots (`0`–`7`).
  - `bot_difficulty`:
    - `"easy"`: slower reactions, occasional suboptimal turns/choices.
    - `"medium"`: balanced reactions and objective seeking.
    - `"hard"`: fast reactions, predictive avoidance/aiming.
- **Note**: Users can change these settings while paused in `Esc`. If `coop_init` or `coop_context_res` delivers updated `game_settings`, apply them cleanly (either live or on next round start).

---

## 9. Copy-Pasteable `coop-sdk.js` Boilerplate (HTML5)

Include this tiny helper in `game/index.html` (or import it) so any HTML5 game integrates with CO-OP in seconds:

```javascript
window.COOP = (() => {
  const params = new URLSearchParams(window.location.search);
  const state = {
    player: { name: params.get("player") || "Player", description: "", image: "" },
    lobby: params.get("lobby") || "",
    settings: { bots_enabled: true, bot_count: 2, bot_difficulty: "medium" },
    onReadyCallbacks: [],
    onMessageCallbacks: [],
    ready: false
  };

  window.addEventListener("message", (e) => {
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "coop_init" || msg.type === "coop_context_res") {
      if (msg.player && msg.player.name) state.player = msg.player;
      else if (msg.account && msg.account.name) state.player = msg.account;
      if (typeof msg.lobby === "string") state.lobby = msg.lobby;
      if (msg.game_settings) state.settings = { ...state.settings, ...msg.game_settings };
      if (!state.ready) {
        state.ready = true;
        state.onReadyCallbacks.forEach((fn) => fn(state));
      }
    }
  });

  // Request context immediately in case coop_init already fired
  try { window.parent.postMessage({ type: "coop_context" }, "*"); } catch {}

  // Fallback ready trigger if opened standalone outside CO-OP
  setTimeout(() => {
    if (!state.ready) {
      state.ready = true;
      state.onReadyCallbacks.forEach((fn) => fn(state));
    }
  }, 150);

  return {
    getPlayerName: () => state.player.name || "Player",
    getPlayer: () => state.player,
    getLobby: () => state.lobby,
    getSettings: () => state.settings,
    onReady: (fn) => (state.ready ? fn(state) : state.onReadyCallbacks.push(fn)),
    send: (payload) => {
      try {
        window.parent.postMessage({
          type: "coop_send",
          payload: { lobby: state.lobby, sender: state.player.name, ...payload }
        }, "*");
      } catch {}
    },
    reportScore: (score) => {
      try {
        window.parent.postMessage({ type: "coop_score", score: Math.floor(Number(score) || 0) }, "*");
      } catch {}
    },
    leave: () => {
      try { window.parent.postMessage({ type: "coop_leave" }, "*"); } catch {}
    },
    async pollMessages() {
      try {
        const res = await fetch("/api/coop/messages");
        const data = await res.json();
        return Array.isArray(data.messages) ? data.messages : [];
      } catch {
        return [];
      }
    }
  };
})();
```

---

## 10. Pre-Publish Checklist

Before pushing a new game folder to `https://github.com/voutebison2-ux/Games/tree/main/Games/<game_folder>/`:

- [ ] Folder contains `config.json`, `icon.png`, `banner.png`, `run.bat`, and `game/index.html`.
- [ ] `config.json` is valid JSON with `id`, `title`, `description`, `version`, `entry`, `max_players_per_server`, `creator`, `tags`, and `settings`.
- [ ] All asset references in `game/index.html` use relative `./` paths (no `/assets/...` root paths, no external CDN URLs).
- [ ] Game reads the CO-OP player pseudo (`?player=...` / `coop_init` / `coop_context`) and does **not** force a separate login screen.
- [ ] Game fits `100vw x 100vh` without scrollbars and resizes smoothly.
- [ ] `Esc` and `Tab` events are **not** blocked (`stopPropagation` is never called on them).
- [ ] High scores are reported via `COOP.reportScore(score)` (`coop_score`).
- [ ] If bots are declared in `config.json` `settings`, `bots_enabled`, `bot_count`, and `bot_difficulty` are respected.
- [ ] Game is tested inside CO-OP from download → launch → gameplay → `Esc` → **Leave Game** (confirming player count returns to `0`).
