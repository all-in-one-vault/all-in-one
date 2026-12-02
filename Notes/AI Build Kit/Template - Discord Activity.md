---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, discord, activity, embedded-app-sdk, vite, hono, websocket, typescript, multiplayer]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete, build-checked skeleton for a multiplayer Discord Activity (a web app inside Discord's iframe): Vite 8 client with @discord/embedded-app-sdk 2.5.0 and a local mock, Hono 4 + @hono/node-server 2 backend with the OAuth code exchange and a WebSocket room per instanceId, server-side instance and user verification, zod message validation, rate limiting, 12 Vitest tests, single-origin production build, Dockerfile, CI and CLAUDE.md."
use-when: ["starting a new Discord Activity or embedded game", "an AI needs a fixed, working layout for a Discord Activity before adding game logic", "adding multiplayer rooms keyed by instanceId with server-side checks", "moving an Activity prototype from a tutorial to something deployable", "testing Activity server logic without running Discord"]
stack: [typescript, discord, embedded-app-sdk, vite, hono, node, websocket, zod, vitest, docker, github-actions]
level: intermediate
---

# Template - Discord Activity

> [!summary] TL;DR
> - **Versions (npm, 2026-12-01):** `@discord/embedded-app-sdk` `2.5.0` (3.0.0-beta.4 exists — stay on 2.x until it's stable), `vite` `8.4.0`, `hono` `4.13.23`, `@hono/node-server` `2.1.11` (built-in `upgradeWebSocket` with `ws` `8.23.1`), `zod` `4.6.7`, `typescript` `7.0.2`, `vitest` `5.1.2`, `tsx` `4.23.15`, Node ≥ 24.
> - **Build check (2026-12-01, Windows 11, Node 26.13.1):** both `tsc --noEmit` projects clean, `vitest run` **12 passed** (3 files), `vite build` → 154.87 kB JS (46.80 kB gzip), server compiled and started; `GET /api/health` returned `{"ok":true,"rooms":0}`, the built client was served on `/`, and a real WebSocket client got `bad_message` for garbage and `auth_failed` for a tap before hello. **Not run inside Discord** (needs an app, a tunnel and URL Mappings); Dockerfile and CI **not run**.
> - **Fixed rules:** the client secret and bot token live only on the server; every WebSocket message is zod-validated; the first message must be `hello` with an access token **and** the server confirms the user is in that `instanceId` through Discord's API before joining a room; room state is pure and keyed by `instanceId`.
> - **Gotcha found while building:** `@hono/node-server` 2.x's `websocket: { server: wss }` option doesn't type-check under `exactOptionalPropertyTypes` with `ws` typings — the server tsconfig leaves that flag off.
> - Background and the platform rules (proxy, CSP, URL Mappings, Entry Point commands): [[Discord Activities, User Apps and the Embedded App SDK]]. Bot side: [[Template - Discord Bot]].

## Use this note when
- You are starting an Activity (mini-game, watch-together tool, shared whiteboard, quiz) and want a working base, not a tutorial.
- An AI agent is about to write Activity code: give it this tree, the CLAUDE.md and the rules so it doesn't put the client secret in Vite env vars or trust `sdk` user data.
- Read instead: a slash-command bot → [[Template - Discord Bot]] or [[Template - discord.py Bot]]; concepts and the full auth flow → [[Discord Activities, User Apps and the Embedded App SDK]]; plain web game → [[Browser Games with Phaser 4 and HTML5 Canvas]].

## Decision guide

| If… | Then |
|---|---|
| Real-time multiplayer (game, voting, cursor sharing) | This template: WebSocket rooms keyed by `instanceId` |
| Turn-based or async (daily puzzle) | Keep the token exchange; replace WebSockets with plain HTTP routes |
| Canvas game | Put Phaser/PixiJS in `client/src/game/`; keep `discord.ts` and `net.ts` as-is |
| React UI | `npm create vite` React template, then copy `client/src/discord.ts` + `net.ts`; keep the server |
| Need durable state (leaderboards, saves) | Add SQLite/Postgres behind the server; never let the client write scores directly |
| Serverless hosting | Cloudflare Workers + Durable Objects (one object per `instanceId`) — see [[Template - Cloudflare Workers API with Hono]] for the Workers basics |
| Also need slash commands / an Entry Point command | Run a bot alongside (separate process) from [[Template - Discord Bot]] |
| Monetisation (SKUs, premium) | Add Discord's IAP flow later; validate entitlements on the server |

## File tree

Build-checked on 2026-12-01.

```text
tap-race-activity/
├── package.json
├── tsconfig.json            # client + shared (DOM, Bundler resolution)
├── tsconfig.server.json     # server + shared (NodeNext), emits dist-server/
├── vite.config.ts           # root ./client, dev proxy /api -> :3001
├── vitest.config.ts         # tests run from repo root
├── .env.example
├── Dockerfile
├── CLAUDE.md
├── client/
│   ├── index.html
│   └── src/
│       ├── main.ts          # UI + render
│       ├── discord.ts       # SDK ready/authorize/exchange/authenticate (+ mock outside Discord)
│       ├── net.ts           # WebSocket with backoff + re-hello
│       └── style.css
├── shared/
│   └── protocol.ts          # zod schemas + message types (client and server)
├── server/
│   └── src/
│       ├── index.ts         # serve() + static files + WebSocketServer
│       ├── app.ts           # Hono routes: /api/health, /api/token, /api/ws
│       ├── session.ts       # per-connection message handling (transport-agnostic)
│       ├── rooms.ts         # pure room state keyed by instanceId
│       └── discord-api.ts   # token exchange, /users/@me, activity-instance lookup
├── tests/
│   ├── rooms.test.ts
│   ├── session.test.ts
│   └── app.test.ts
└── .github/workflows/ci.yml
```

## Create, run, test, build

```bash
npm install
cp .env.example .env            # fill in from the Developer Portal; never commit .env
npm run typecheck
npm test                        # 12 tests, no Discord needed
# Two terminals for local dev:
npm run dev:server              # tsx watch on :3001
npm run dev:client              # Vite on :5173, proxies /api (incl. WebSocket) to :3001
# Inside Discord: run a tunnel (cloudflared or ngrok) to :5173 and set the Activity's
# root URL Mapping "/" -> <tunnel host> in the Developer Portal, then launch from the App Launcher.
npm run build                   # typecheck + vite build + compile server
npm start                       # one process serves dist-client and /api on $PORT
```

Opening `http://localhost:5173` in a normal browser uses `DiscordSDKMock` so you can work on the UI; the server will reject the mock token (by design), so multiplayer only works inside Discord or with a fake `DiscordApi` in tests.

### Developer Portal checklist
1. Create an application → **Activities** → enable Activities.
2. **OAuth2**: add a redirect (any placeholder like `https://127.0.0.1` is enough for the embedded flow); copy client ID and secret.
3. **URL Mappings**: `/` → your tunnel or production host (no scheme). Add mappings for any third-party hosts.
4. **Bot** → token (needed for the activity-instance lookup).
5. **Installation**: enable the contexts you want (guild install, user install).
6. Launch from a voice channel or text channel's App Launcher.

## Files

### package.json

```json
{
  "name": "tap-race-activity",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": {
    "dev:client": "vite",
    "dev:server": "tsx watch server/src/index.ts",
    "typecheck": "tsc -p tsconfig.json --noEmit && tsc -p tsconfig.server.json --noEmit",
    "build": "npm run typecheck && vite build && tsc -p tsconfig.server.json",
    "start": "node dist-server/server/src/index.js",
    "test": "vitest run"
  },
  "dependencies": {
    "@discord/embedded-app-sdk": "2.5.0",
    "@hono/node-server": "2.1.11",
    "hono": "4.13.23",
    "ws": "8.23.1",
    "zod": "4.6.7"
  },
  "devDependencies": {
    "@types/node": "26.6.11",
    "@types/ws": "8.18.2",
    "tsx": "4.23.15",
    "typescript": "7.0.2",
    "vite": "8.4.0",
    "vitest": "5.1.2"
  }
}
```

Exact pins on purpose: an Activity breaks in ways tests don't see (inside Discord), so upgrade deliberately. Note `npm start` loads env vars from the environment, not `.env`; use `node --env-file=.env dist-server/server/src/index.js` locally if you want the file.

### tsconfig.json (client + shared)

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "types": ["vite/client"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["client/src", "shared"]
}
```

### tsconfig.server.json

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2023"],
    "types": ["node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true,
    "rootDir": ".",
    "outDir": "dist-server"
  },
  "include": ["server/src", "shared"]
}
```

Server imports use `.js` extensions (`./rooms.js`) because of NodeNext; client imports don't (Bundler).

### vite.config.ts

```ts
import { defineConfig } from "vite";

// The client is served from Discord's proxy (https://<client_id>.discordsays.com).
// In dev, a tunnel (cloudflared, ngrok) points the portal's root URL Mapping at this Vite server.
export default defineConfig({
  root: "client",
  envDir: "..",
  build: { outDir: "../dist-client", emptyOutDir: true },
  server: {
    port: 5173,
    allowedHosts: true, // the tunnel host changes; tighten for shared machines
    hmr: { clientPort: 443 }, // HMR websocket comes back through the HTTPS tunnel
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true, ws: true },
    },
  },
});
```

### vitest.config.ts

```ts
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, whose root is ./client.
export default defineConfig({
  test: { root: ".", include: ["tests/**/*.test.ts"], environment: "node" },
});
```

Without this file Vitest inherits `root: "client"` from `vite.config.ts` and reports "No test files found" — hit during the build check.

### .env.example

```bash
# Client (exposed to the browser bundle - public values only)
VITE_DISCORD_CLIENT_ID=YOUR_APPLICATION_ID
# Server only - never prefix these with VITE_
DISCORD_CLIENT_ID=YOUR_APPLICATION_ID
DISCORD_CLIENT_SECRET=YOUR_CLIENT_SECRET
DISCORD_BOT_TOKEN=YOUR_BOT_TOKEN
PORT=3001
```

### shared/protocol.ts

```ts
import { z } from "zod";

/** Messages the browser sends. Every one is validated on the server; never trust the iframe. */
export const ClientMessage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hello"),
    accessToken: z.string().min(10).max(200),
    instanceId: z.string().min(1).max(100),
  }),
  z.object({ type: z.literal("tap") }),
  z.object({ type: z.literal("reset") }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

export type PlayerView = { id: string; name: string; taps: number };

/** Messages the server sends. */
export type ServerMessage =
  | { type: "welcome"; you: string; state: RoomView }
  | { type: "state"; state: RoomView }
  | { type: "error"; code: "bad_message" | "not_in_instance" | "rate_limited" | "auth_failed"; message: string };

export type RoomView = {
  round: number;
  target: number;
  winner: string | null;
  players: PlayerView[];
};

export const MAX_MESSAGE_BYTES = 1024;

export function parseClientMessage(raw: string): ClientMessage | null {
  if (raw.length > MAX_MESSAGE_BYTES) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = ClientMessage.safeParse(data);
  return result.success ? result.data : null;
}
```

### server/src/rooms.ts

```ts
import type { PlayerView, RoomView } from "../../shared/protocol.js";

/** Pure, synchronous room state keyed by Discord instanceId. No I/O, so it is easy to test. */
export type Room = {
  instanceId: string;
  round: number;
  target: number;
  winner: string | null;
  players: Map<string, PlayerView>;
  lastTapAt: Map<string, number>;
};

export const TAP_TARGET = 50;
export const MIN_TAP_INTERVAL_MS = 60; // ~16 taps/s per user; faster is a script

export class RoomStore {
  private readonly rooms = new Map<string, Room>();

  get(instanceId: string): Room {
    let room = this.rooms.get(instanceId);
    if (!room) {
      room = { instanceId, round: 1, target: TAP_TARGET, winner: null, players: new Map(), lastTapAt: new Map() };
      this.rooms.set(instanceId, room);
    }
    return room;
  }

  join(instanceId: string, user: { id: string; name: string }): Room {
    const room = this.get(instanceId);
    if (!room.players.has(user.id)) room.players.set(user.id, { id: user.id, name: user.name, taps: 0 });
    return room;
  }

  leave(instanceId: string, userId: string): void {
    const room = this.rooms.get(instanceId);
    if (!room) return;
    room.players.delete(userId);
    room.lastTapAt.delete(userId);
    if (room.players.size === 0) this.rooms.delete(instanceId); // free memory when the activity ends
  }

  /** Returns "ok", "ignored" (round over / unknown player) or "rate_limited". */
  tap(instanceId: string, userId: string, now: number): "ok" | "ignored" | "rate_limited" {
    const room = this.rooms.get(instanceId);
    const player = room?.players.get(userId);
    if (!room || !player || room.winner) return "ignored";
    const last = room.lastTapAt.get(userId) ?? 0;
    if (now - last < MIN_TAP_INTERVAL_MS) return "rate_limited";
    room.lastTapAt.set(userId, now);
    player.taps += 1;
    if (player.taps >= room.target) room.winner = userId;
    return "ok";
  }

  reset(instanceId: string): void {
    const room = this.rooms.get(instanceId);
    if (!room) return;
    room.round += 1;
    room.winner = null;
    room.lastTapAt.clear();
    for (const p of room.players.values()) p.taps = 0;
  }

  view(instanceId: string): RoomView {
    const room = this.get(instanceId);
    const players = [...room.players.values()].sort((a, b) => b.taps - a.taps || a.name.localeCompare(b.name));
    return { round: room.round, target: room.target, winner: room.winner, players };
  }

  get size(): number {
    return this.rooms.size;
  }
}
```

### server/src/discord-api.ts

```ts
const API = "https://discord.com/api/v10";

export type DiscordUser = { id: string; username: string; global_name?: string | null };

/** The pieces of the Discord REST API the server needs. An interface so tests can fake it. */
export interface DiscordApi {
  exchangeCode(code: string): Promise<string | null>;
  getUser(accessToken: string): Promise<DiscordUser | null>;
  instanceHasUser(instanceId: string, userId: string): Promise<boolean>;
}

export function createDiscordApi(cfg: { clientId: string; clientSecret: string; botToken: string }): DiscordApi {
  return {
    async exchangeCode(code) {
      const res = await fetch(`${API}/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          grant_type: "authorization_code",
          code,
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { access_token?: unknown };
      return typeof body.access_token === "string" ? body.access_token : null;
    },

    async getUser(accessToken) {
      const res = await fetch(`${API}/users/@me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(5_000),
      });
      if (!res.ok) return null;
      return (await res.json()) as DiscordUser;
    },

    // Get Application Activity Instance: confirms the instance exists and lists its users.
    async instanceHasUser(instanceId, userId) {
      const res = await fetch(`${API}/applications/${cfg.clientId}/activity-instances/${encodeURIComponent(instanceId)}`, {
        headers: { Authorization: `Bot ${cfg.botToken}` },
        signal: AbortSignal.timeout(5_000),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as { users?: unknown };
      return Array.isArray(body.users) && body.users.includes(userId);
    },
  };
}
```

The activity-instance response shape (`users` as an array of user ID strings) follows the playbook note's reading of Discord's docs; confirm against a real response before launch (**unverified** in this build).

### server/src/session.ts

```ts
import { parseClientMessage, type ServerMessage } from "../../shared/protocol.js";
import type { DiscordApi } from "./discord-api.js";
import type { RoomStore } from "./rooms.js";

/** One WebSocket connection. Transport-agnostic: `send` and `broadcast` are injected. */
export type Conn = {
  userId: string | null;
  instanceId: string | null;
  send: (msg: ServerMessage) => void;
  close: () => void;
};

export type Hub = {
  rooms: RoomStore;
  api: DiscordApi;
  broadcast: (instanceId: string, msg: ServerMessage) => void;
  now: () => number;
};

export async function handleMessage(hub: Hub, conn: Conn, raw: string): Promise<void> {
  const msg = parseClientMessage(raw);
  if (!msg) {
    conn.send({ type: "error", code: "bad_message", message: "Unrecognised message" });
    return;
  }

  // The first message must be hello; everything else needs an authenticated connection.
  if (msg.type === "hello") {
    if (conn.userId) return; // ignore repeats
    const user = await hub.api.getUser(msg.accessToken);
    if (!user) {
      conn.send({ type: "error", code: "auth_failed", message: "Could not verify your Discord account" });
      conn.close();
      return;
    }
    if (!(await hub.api.instanceHasUser(msg.instanceId, user.id))) {
      conn.send({ type: "error", code: "not_in_instance", message: "You are not in this activity" });
      conn.close();
      return;
    }
    conn.userId = user.id;
    conn.instanceId = msg.instanceId;
    hub.rooms.join(msg.instanceId, { id: user.id, name: (user.global_name ?? user.username).slice(0, 32) });
    conn.send({ type: "welcome", you: user.id, state: hub.rooms.view(msg.instanceId) });
    hub.broadcast(msg.instanceId, { type: "state", state: hub.rooms.view(msg.instanceId) });
    return;
  }

  if (!conn.userId || !conn.instanceId) {
    conn.send({ type: "error", code: "auth_failed", message: "Say hello first" });
    return;
  }

  if (msg.type === "tap") {
    const result = hub.rooms.tap(conn.instanceId, conn.userId, hub.now());
    if (result === "rate_limited") {
      conn.send({ type: "error", code: "rate_limited", message: "Slow down" });
      return;
    }
    if (result === "ok") hub.broadcast(conn.instanceId, { type: "state", state: hub.rooms.view(conn.instanceId) });
    return;
  }

  // reset: only allowed once a round has a winner, so one player can't wipe a live round.
  const view = hub.rooms.view(conn.instanceId);
  if (view.winner) {
    hub.rooms.reset(conn.instanceId);
    hub.broadcast(conn.instanceId, { type: "state", state: hub.rooms.view(conn.instanceId) });
  }
}

export function handleClose(hub: Hub, conn: Conn): void {
  if (!conn.userId || !conn.instanceId) return;
  hub.rooms.leave(conn.instanceId, conn.userId);
  hub.broadcast(conn.instanceId, { type: "state", state: hub.rooms.view(conn.instanceId) });
}
```

### server/src/app.ts

```ts
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { upgradeWebSocket } from "@hono/node-server";
import type { ServerMessage } from "../../shared/protocol.js";
import type { DiscordApi } from "./discord-api.js";
import { RoomStore } from "./rooms.js";
import { handleClose, handleMessage, type Conn, type Hub } from "./session.js";

export function createApp(api: DiscordApi, now: () => number = Date.now) {
  const rooms = new RoomStore();
  const sockets = new Map<string, Set<Conn>>(); // instanceId -> connections

  const hub: Hub = {
    rooms,
    api,
    now,
    broadcast(instanceId, msg: ServerMessage) {
      for (const c of sockets.get(instanceId) ?? []) c.send(msg);
    },
  };

  const app = new Hono();
  app.use("*", secureHeaders());

  app.get("/api/health", (c) => c.json({ ok: true, rooms: rooms.size }));

  // OAuth code -> access token. The client secret stays here.
  app.post("/api/token", bodyLimit({ maxSize: 2 * 1024 }), async (c) => {
    const body = (await c.req.json().catch(() => null)) as { code?: unknown } | null;
    if (!body || typeof body.code !== "string" || body.code.length > 200) return c.json({ error: "bad_request" }, 400);
    const accessToken = await api.exchangeCode(body.code);
    if (!accessToken) return c.json({ error: "exchange_failed" }, 502);
    return c.json({ access_token: accessToken });
  });

  app.get(
    "/api/ws",
    upgradeWebSocket(() => {
      const conn: Conn = { userId: null, instanceId: null, send: () => {}, close: () => {} };
      let queue = Promise.resolve(); // process one connection's messages in order
      return {
        onOpen(_evt, ws) {
          conn.send = (msg) => ws.send(JSON.stringify(msg));
          conn.close = () => ws.close(1008, "policy");
        },
        onMessage(evt, _ws) {
          const raw = typeof evt.data === "string" ? evt.data : "";
          queue = queue
            .then(async () => {
              const wasAnon = conn.instanceId === null;
              await handleMessage(hub, conn, raw);
              if (wasAnon && conn.instanceId) {
                let set = sockets.get(conn.instanceId);
                if (!set) sockets.set(conn.instanceId, (set = new Set()));
                set.add(conn);
                // welcome was sent before registration; push state again so this socket is in sync
                conn.send({ type: "state", state: rooms.view(conn.instanceId) });
              }
            })
            .catch((err: unknown) => console.error("ws message failed", err));
        },
        onClose() {
          if (conn.instanceId) sockets.get(conn.instanceId)?.delete(conn);
          handleClose(hub, conn);
        },
      };
    }),
  );

  return { app, rooms };
}
```

### server/src/index.ts

```ts
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { WebSocketServer } from "ws";
import { createApp } from "./app.js";
import { createDiscordApi } from "./discord-api.js";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name} (see .env.example)`);
  return v;
}

const { app } = createApp(
  createDiscordApi({
    clientId: required("DISCORD_CLIENT_ID"),
    clientSecret: required("DISCORD_CLIENT_SECRET"),
    botToken: required("DISCORD_BOT_TOKEN"),
  }),
);

// In production one process serves the built client and the API on the same origin.
app.use("/*", serveStatic({ root: "./dist-client" }));

const port = Number(process.env.PORT ?? 3001);
const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 });
const server = serve({ fetch: app.fetch, port, websocket: { server: wss } }, (info) => {
  console.log(`listening on http://localhost:${info.port}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
```

### client/index.html

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Tap Race</title>
    <link rel="stylesheet" href="/src/style.css" />
  </head>
  <body>
    <main id="app" aria-live="polite">
      <p class="status">Connecting to Discord…</p>
    </main>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

### client/src/discord.ts

```ts
import { DiscordSDK, DiscordSDKMock, patchUrlMappings } from "@discord/embedded-app-sdk";

const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID as string;

/** True when the page is running inside the Discord iframe (frame_id is added by Discord). */
export const inDiscord = new URLSearchParams(location.search).has("frame_id");

export type Session = {
  accessToken: string;
  instanceId: string;
  user: { id: string; name: string };
};

export async function startDiscord(): Promise<Session> {
  if (!inDiscord) {
    // Local browser preview: the mock answers SDK calls so the UI can be developed outside Discord.
    const mock = new DiscordSDKMock(CLIENT_ID, "mock-guild", "mock-channel", null);
    await mock.ready();
    return { accessToken: "mock-token-for-local-dev", instanceId: mock.instanceId, user: { id: "mock-user", name: "Local tester" } };
  }

  // Map third-party hosts here (also add them as URL Mappings in the Developer Portal).
  // patchUrlMappings([{ prefix: "/cdn", target: "cdn.example.com" }]);
  void patchUrlMappings;

  const sdk = new DiscordSDK(CLIENT_ID);
  await sdk.ready();

  const { code } = await sdk.commands.authorize({
    client_id: CLIENT_ID,
    response_type: "code",
    state: "",
    prompt: "none",
    scope: ["identify", "rpc.activities.write"],
  });

  // Relative URL: goes to the root URL Mapping, i.e. our own server.
  const res = await fetch("/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) throw new Error(`Token exchange failed (${res.status})`);
  const { access_token } = (await res.json()) as { access_token: string };

  const auth = await sdk.commands.authenticate({ access_token });
  if (!auth) throw new Error("Discord authenticate returned nothing");

  return {
    accessToken: access_token,
    instanceId: sdk.instanceId,
    user: { id: auth.user.id, name: auth.user.global_name ?? auth.user.username },
  };
}
```

### client/src/net.ts

```ts
import type { ClientMessage, ServerMessage } from "../../shared/protocol";

export type Net = { send: (msg: ClientMessage) => void; close: () => void };

/** WebSocket with capped exponential backoff. The hello message is re-sent on every reconnect. */
export function connect(hello: ClientMessage, onMessage: (msg: ServerMessage) => void, onStatus: (s: string) => void): Net {
  let ws: WebSocket | null = null;
  let attempt = 0;
  let closed = false;

  const open = () => {
    const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws`;
    ws = new WebSocket(url);
    ws.addEventListener("open", () => {
      attempt = 0;
      onStatus("connected");
      ws?.send(JSON.stringify(hello));
    });
    ws.addEventListener("message", (e) => {
      try {
        onMessage(JSON.parse(String(e.data)) as ServerMessage);
      } catch {
        /* ignore malformed frames */
      }
    });
    ws.addEventListener("close", () => {
      if (closed) return;
      const delay = Math.min(10_000, 500 * 2 ** attempt++) + Math.random() * 250;
      onStatus(`reconnecting in ${Math.round(delay / 1000)}s…`);
      setTimeout(open, delay);
    });
  };
  open();

  return {
    send: (msg) => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    close: () => {
      closed = true;
      ws?.close();
    },
  };
}
```

### client/src/main.ts

```ts
import type { RoomView, ServerMessage } from "../../shared/protocol";
import { startDiscord } from "./discord";
import { connect } from "./net";

const root = document.querySelector<HTMLElement>("#app")!;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

function render(state: RoomView, me: string, status: string): void {
  const winner = state.players.find((p) => p.id === state.winner);
  const mine = state.players.find((p) => p.id === me)?.taps ?? 0;
  root.innerHTML = `
    <h1>Tap Race · round ${state.round}</h1>
    <p class="status">${esc(status)}</p>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${state.target}" aria-valuenow="${mine}">
      <span style="width:${Math.min(100, (mine / state.target) * 100)}%"></span>
    </div>
    <p>${winner ? `🏆 ${esc(winner.name)} wins!` : `First to ${state.target} taps wins.`}</p>
    <button class="tap" id="tap" ${state.winner ? "disabled" : ""}>TAP</button>
    ${state.winner ? `<button id="again">Play again</button>` : ""}
    <ol>${state.players.map((p) => `<li class="${p.id === me ? "me" : ""}">${esc(p.name)} — ${p.taps}</li>`).join("")}</ol>`;
}

async function main(): Promise<void> {
  const session = await startDiscord();
  let state: RoomView = { round: 1, target: 50, winner: null, players: [] };
  let status = "connecting…";

  const net = connect(
    { type: "hello", accessToken: session.accessToken, instanceId: session.instanceId },
    (msg: ServerMessage) => {
      if (msg.type === "welcome" || msg.type === "state") state = msg.state;
      if (msg.type === "error") status = msg.message;
      render(state, session.user.id, status);
    },
    (s) => {
      status = s;
      render(state, session.user.id, status);
    },
  );

  // One delegated listener survives re-renders.
  root.addEventListener("click", (e) => {
    const id = (e.target as HTMLElement).id;
    if (id === "tap") net.send({ type: "tap" });
    if (id === "again") net.send({ type: "reset" });
  });
}

main().catch((err: unknown) => {
  root.innerHTML = `<p class="status">Could not start: ${esc(err instanceof Error ? err.message : String(err))}</p>`;
});
```

Every user-supplied string (display names) goes through `esc()` before `innerHTML`. For anything bigger than this demo, use a framework or `textContent`.

### client/src/style.css

```css
:root { color-scheme: dark; font-family: system-ui, sans-serif; --bg: #1e1f22; --fg: #f2f3f5; --accent: #5865f2; --muted: #b5bac1; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; background: var(--bg); color: var(--fg); display: grid; place-items: center; }
main { width: min(480px, 100% - 32px); padding: 16px 0; }
.status { color: var(--muted); text-align: center; }
.tap { width: 100%; min-height: 96px; font-size: 1.5rem; font-weight: 700; border: 0; border-radius: 16px; background: var(--accent); color: #fff; touch-action: manipulation; cursor: pointer; }
.tap:active { transform: scale(0.98); }
.tap:disabled { opacity: 0.5; cursor: default; }
ol { padding-left: 1.25rem; }
li.me { font-weight: 700; }
.bar { height: 6px; background: #313338; border-radius: 3px; overflow: hidden; }
.bar > span { display: block; height: 100%; background: var(--accent); }
@media (prefers-reduced-motion: reduce) { .tap:active { transform: none; } }
```

`touch-action: manipulation` removes the double-tap zoom delay on mobile Discord; large tap targets matter because many Activity users are on phones.

### tests/rooms.test.ts

```ts
import { describe, expect, it } from "vitest";
import { MIN_TAP_INTERVAL_MS, RoomStore, TAP_TARGET } from "../server/src/rooms";

describe("RoomStore", () => {
  it("keeps instances separate", () => {
    const s = new RoomStore();
    s.join("i1", { id: "a", name: "A" });
    s.join("i2", { id: "b", name: "B" });
    expect(s.view("i1").players.map((p) => p.id)).toEqual(["a"]);
    expect(s.view("i2").players.map((p) => p.id)).toEqual(["b"]);
  });

  it("rate-limits taps faster than the minimum interval", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    expect(s.tap("i", "a", 1000)).toBe("ok");
    expect(s.tap("i", "a", 1000 + MIN_TAP_INTERVAL_MS - 1)).toBe("rate_limited");
    expect(s.tap("i", "a", 1000 + MIN_TAP_INTERVAL_MS)).toBe("ok");
  });

  it("declares a winner at the target and ignores later taps", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    let t = 0;
    for (let n = 0; n < TAP_TARGET; n++) s.tap("i", "a", (t += 100));
    expect(s.view("i").winner).toBe("a");
    expect(s.tap("i", "a", (t += 100))).toBe("ignored");
  });

  it("ignores taps from users who never joined", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    expect(s.tap("i", "intruder", 5000)).toBe("ignored");
  });

  it("deletes a room when the last player leaves", () => {
    const s = new RoomStore();
    s.join("i", { id: "a", name: "A" });
    s.leave("i", "a");
    expect(s.size).toBe(0);
  });
});
```

### tests/session.test.ts

```ts
import { describe, expect, it } from "vitest";
import type { ServerMessage } from "../shared/protocol";
import type { DiscordApi } from "../server/src/discord-api";
import { RoomStore } from "../server/src/rooms";
import { handleMessage, type Conn, type Hub } from "../server/src/session";

const fakeApi: DiscordApi = {
  exchangeCode: async () => "token",
  getUser: async (t) => (t === "good-token-123" ? { id: "u1", username: "alice", global_name: "Alice" } : null),
  instanceHasUser: async (instanceId, userId) => instanceId === "inst-1" && userId === "u1",
};

function setup() {
  const sent: ServerMessage[] = [];
  let closed = false;
  const hub: Hub = { rooms: new RoomStore(), api: fakeApi, broadcast: () => {}, now: () => 10_000 };
  const conn: Conn = { userId: null, instanceId: null, send: (m) => sent.push(m), close: () => (closed = true) };
  return { hub, conn, sent, isClosed: () => closed };
}

describe("handleMessage", () => {
  it("rejects malformed JSON", async () => {
    const { hub, conn, sent } = setup();
    await handleMessage(hub, conn, "{not json");
    expect(sent[0]).toMatchObject({ type: "error", code: "bad_message" });
  });

  it("refuses taps before hello", async () => {
    const { hub, conn, sent } = setup();
    await handleMessage(hub, conn, JSON.stringify({ type: "tap" }));
    expect(sent[0]).toMatchObject({ type: "error", code: "auth_failed" });
  });

  it("closes a connection whose user is not in the instance", async () => {
    const { hub, conn, sent, isClosed } = setup();
    await handleMessage(hub, conn, JSON.stringify({ type: "hello", accessToken: "good-token-123", instanceId: "other" }));
    expect(sent[0]).toMatchObject({ code: "not_in_instance" });
    expect(isClosed()).toBe(true);
  });

  it("welcomes a verified user and counts taps", async () => {
    const { hub, conn, sent } = setup();
    await handleMessage(hub, conn, JSON.stringify({ type: "hello", accessToken: "good-token-123", instanceId: "inst-1" }));
    expect(sent[0]).toMatchObject({ type: "welcome", you: "u1" });
    await handleMessage(hub, conn, JSON.stringify({ type: "tap" }));
    expect(hub.rooms.view("inst-1").players[0]).toMatchObject({ name: "Alice", taps: 1 });
  });
});
```

### tests/app.test.ts

```ts
import { describe, expect, it } from "vitest";
import { createApp } from "../server/src/app";

const api = {
  exchangeCode: async (code: string) => (code === "good" ? "tok" : null),
  getUser: async () => null,
  instanceHasUser: async () => false,
};

describe("HTTP routes", () => {
  it("exchanges a code", async () => {
    const { app } = createApp(api);
    const res = await app.request("/api/token", { method: "POST", body: JSON.stringify({ code: "good" }), headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ access_token: "tok" });
  });

  it("rejects a missing code", async () => {
    const { app } = createApp(api);
    const res = await app.request("/api/token", { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(400);
  });

  it("returns 502 when Discord refuses the code", async () => {
    const { app } = createApp(api);
    const res = await app.request("/api/token", { method: "POST", body: JSON.stringify({ code: "bad" }), headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(502);
  });
});
```

### Dockerfile (not run)

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# VITE_ vars are baked into the client at build time; pass the public client ID as a build arg.
ARG VITE_DISCORD_CLIENT_ID
ENV VITE_DISCORD_CLIENT_ID=$VITE_DISCORD_CLIENT_ID
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3001
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist-client ./dist-client
COPY --from=build /app/dist-server ./dist-server
COPY package.json ./
USER node
EXPOSE 3001
HEALTHCHECK CMD wget -qO- http://localhost:3001/api/health || exit 1
CMD ["node", "dist-server/server/src/index.js"]
```

Run with the secrets as runtime environment variables (`DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`), never build args. One container instance holds rooms in memory — for more than one instance, route each `instanceId` to the same instance (sticky by instanceId) or move rooms to Redis/Durable Objects.

### .github/workflows/ci.yml (not run)

```yaml
name: ci
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run build
        env: { VITE_DISCORD_CLIENT_ID: "000000000000000000" }
      - run: npm test
```

### CLAUDE.md

```markdown
# Tap Race — Discord Activity

## Commands
- `npm test` (Vitest, no Discord needed) · `npm run typecheck` · `npm run build`
- Dev: `npm run dev:server` + `npm run dev:client`, tunnel to :5173, URL Mapping "/" -> tunnel host

## Rules
- Secrets (`DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`) are server-only. Never add a `VITE_` prefix to them.
- Never trust data from the Discord SDK or the iframe. The server verifies the user (`/users/@me`) and
  instance membership (activity-instances endpoint) before joining a room.
- All client->server messages are defined in `shared/protocol.ts` with zod. Add new messages there first.
- Room/game rules go in `server/src/rooms.ts` as pure functions with tests. No I/O there.
- Client network calls use relative URLs (`/api/...`); third-party hosts need a URL Mapping (+ `patchUrlMappings`).
- Render user-supplied text with `esc()` or `textContent`, never raw `innerHTML`.
- Server imports use `.js` extensions (NodeNext). Keep exact version pins; upgrade deliberately.
- Don't add WebRTC or WebTransport (blocked in Activities). WebSockets only.
```

## How to grow it

| Next step | Where |
|---|---|
| Game loop with server ticks | `rooms.ts` gains `tick(now)`; `app.ts` runs `setInterval` per active room and broadcasts diffs |
| Persistence | `server/src/store.ts` with SQLite (better-sqlite3) or Postgres; write on round end, not per tap |
| Spectators | Join with a `role` field; server ignores spectator inputs |
| Voice-channel awareness | `sdk.subscribe(Events.ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE, …)` on the client for UI only; the server still checks the instance |
| Rich presence | `sdk.commands.setActivity(...)` with `rpc.activities.write` (already in scopes) |
| Mobile layout | Test portrait on phone Discord; handle `Orientation` events |
| Horizontal scale | Sticky routing by `instanceId` or Durable Objects; sessions are per instance anyway |

## Worked example 1: a party quiz for community servers
Start from this template, replace taps with `answer(questionId, choice)`. The server owns the question list and timer, accepts one answer per player per question, scores by speed, and broadcasts only aggregate counts until the timer ends (so the answer can't be sniffed from the WebSocket). Host controls (`next`, `skip`) are allowed only for the user who launched the Activity — read from the activity-instance response on the server, not from the client. Add a moderator-friendly content list and a "family-friendly" toggle per guild.

## Worked example 2: a shared Pomodoro timer for study servers
No game at all: one timer per `instanceId`, start/pause/skip messages, and a participant list. The server holds the authoritative `endsAt` timestamp and clients render the countdown locally (no per-second broadcasts). Persist completed sessions per user in SQLite for a weekly "focus minutes" leaderboard ([[Discord Levelling, XP and Leaderboards Build]]). Rate-limit control messages so one user can't spam pause/resume.

## What great looks like
- [ ] `npm test` passes without Discord; room rules have tests for cheating paths (fast taps, unknown users, resets).
- [ ] The server rejects every message before a verified hello, and verifies instance membership through Discord.
- [ ] No secret in the client bundle (`grep -r CLIENT_SECRET dist-client` finds nothing).
- [ ] Works on desktop, web and mobile Discord, portrait and landscape; tap targets ≥ 44 px.
- [ ] Reconnects after network blips and resyncs state.
- [ ] Rooms are freed when the last player leaves; memory stays flat in a soak test.
- [ ] Health endpoint, structured logs without tokens, and a crash restarts the process.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `VITE_DISCORD_CLIENT_SECRET` in `.env` | Server-only env var without `VITE_` |
| Calling `https://discord.com/api/oauth2/token` from the browser | Exchange on your server |
| Trusting `auth.user.id` sent by the client | Server calls `/users/@me` with the token |
| Rooms keyed by guild or channel | Key by `sdk.instanceId` |
| Absolute URLs to your API (`https://api.example.com`) | Relative `/api/...` through the root mapping, or a URL Mapping |
| Adding `/.proxy/` prefixes | Not needed since 2025-07-30 |
| `vitest` finds no tests | Add `vitest.config.ts` with `root: "."` |
| `exactOptionalPropertyTypes` breaks `serve({ websocket })` | Leave that flag off in the server tsconfig |
| Broadcasting every tick to everyone | Send diffs or aggregates; clients interpolate |

## Pitfalls
- **Tunnels:** HMR needs `hmr.clientPort: 443`; some tunnels buffer WebSockets — test `/api/ws` through the tunnel early.
- **CSP:** any `fetch` to a non-mapped host is blocked (`blocked:csp`) inside Discord but works in your browser — test inside Discord.
- **Mock vs real:** `DiscordSDKMock` resolves everything; real `authorize` can be cancelled by the user — handle the rejection.
- **Token lifetime:** access tokens expire; re-run authorize/authenticate on `auth_failed`.
- **Mobile backgrounding:** the iframe may be suspended; WebSocket closes; the backoff + re-hello path covers it.
- **Iframe cookies:** if you need cookies, they must be `SameSite=None; Secure; Partitioned` — prefer tokens in memory.

## FAQ
**Why Hono and not Express?** Same code runs on Node and edge runtimes, and `@hono/node-server` 2.x has WebSockets built in. Express 5 works too.
**Can I deploy on Cloudflare?** Yes, but rooms then belong in a Durable Object per `instanceId`; the Node `ws` server doesn't apply.
**Do I need a bot token?** Only for the activity-instance check (strongly recommended) and bot features.
**Where's the Entry Point command?** Created automatically when Activities are enabled; customise it via the commands API (see the playbook note).

## Unverified / changes fast
- Activity-instance endpoint response shape and required token type; URL Mapping and CSP behaviour; SDK 3.0 changes (beta).
- Not run inside Discord; the full auth flow is type-checked only.
- Dockerfile and CI not executed.

## Real-world references
- discord/embedded-app-sdk repo (SDK Playground, examples) and Discord's "Building an Activity" guide — [[Official Documentation Directory]].
- Popular Activities (Watch Together, Gartic Phone, Poker Night) for UX expectations — [[Gaming and Social App Teardowns]].

## Sources
- npm registry `npm view` on 2026-12-01 for every pinned version; `@hono/node-server` README (WebSocket section) and typings read from the installed package.
- Local build check 2026-12-01 (commands and results in the TL;DR).
- Platform facts from [[Discord Activities, User Apps and the Embedded App SDK]] (checked 2026-11-30).

## Related
- [[Discord Activities, User Apps and the Embedded App SDK]] · [[Template - Discord Bot]] · [[Template - discord.py Bot]] · [[Testing Discord Bots]]
- [[Template - Vite React SPA]] · [[Template - Cloudflare Workers API with Hono]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[AI Build Kit MOC]]
