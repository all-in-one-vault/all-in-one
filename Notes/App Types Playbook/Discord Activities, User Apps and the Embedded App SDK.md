---
created: 2026-11-30
updated: 2026-11-30
tags: [software, app-types, discord, activities, embedded-app-sdk, user-apps, oauth, games]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "What Discord Activities and user-installable apps are and how to build them: the Embedded App SDK 2.5 lifecycle (ready, authorize, server token exchange, authenticate), the discordsays.com proxy and URL Mappings, CSP and cookies, multiplayer by instanceId with server-side instance validation, Entry Point commands and LAUNCH_ACTIVITY, user-install contexts and their limits, with type-checked client and server code (checked 2026-11-30)."
use-when: ["building a game or tool that runs inside Discord as an Activity", "making a bot's commands usable in any server or DM without being added (user install)", "debugging blocked:csp or proxy errors in an Activity", "syncing multiplayer state between people in the same Activity", "choosing between an Activity, a bot, a user app and the Social SDK"]
stack: [discord, embedded-app-sdk, typescript, vite, hono, websocket, discordjs]
level: intermediate
verified: 2026-11-30
---

# Discord Activities, User Apps and the Embedded App SDK

> [!summary] TL;DR
> - **Activity** = your web app in an **iframe inside Discord** (desktop, mobile, web), launched from the **App Launcher**, an **Entry Point command**, or an interaction response of type **`LAUNCH_ACTIVITY` (12)**. It talks to the Discord client through **`@discord/embedded-app-sdk`** (2.5.0 stable on npm; 3.0.0-beta.4 published 2026-11-16).
> - **All network traffic goes through Discord's proxy** at `https://<client_id>.discordsays.com`. Anything else is blocked by CSP (`blocked:csp`) unless you add a **URL Mapping** (prefix → target) in the portal; `patchUrlMappings()` rewrites `fetch`/`WebSocket`/XHR for third-party SDKs. Since 2025-07-30 the `/.proxy/` prefix is no longer needed. **WebSockets work; WebRTC and WebTransport don't.**
> - **Auth flow:** `await sdk.ready()` → `sdk.commands.authorize({ response_type: "code", ... })` → POST the code to **your server**, which exchanges it with the client secret → `sdk.commands.authenticate({ access_token })`. Never trust user data from the client; verify on your server.
> - **Multiplayer:** everyone in the same channel session shares `sdk.instanceId`. Key your room state by it, and validate users server-side with `GET /applications/{app_id}/activity-instances/{instance_id}` (bot token) before letting them play.
> - **User-installable apps** (`integration_types: [1]`) let a user carry commands into any server, group DM or DM (`contexts: [0,1,2]`). No gateway events from those places, at most **5 follow-ups** per interaction when only user-installed, and replies go **ephemeral** where the server turns off `USE_EXTERNAL_APPS`.

## Use this note when
- You want a party game, watch-together, whiteboard, quiz or tool that lives *in* Discord.
- You want a bot's commands available everywhere a user goes (user install).
- You're stuck on proxy/CSP/auth issues inside an Activity.

Read instead:
- Classic server bots → [[Discord Bots Build Guide]], [[Discord Bot Architecture and Scaling]].
- Security of the bot side → [[Discord Bot Security, Permissions and Abuse Prevention]].
- Full server bot code → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
- Web game engines and building the game itself → [[Game Engines & Gamedev MOC]] (via [[App Building Hub]]); web build basics → [[Build a Website Start to Finish]].

Part of [[App Types Playbook MOC]].

---

## 1. Which Discord surface fits your idea?

| Surface | What users see | Runs where | Build with | Good for |
|---|---|---|---|---|
| **Server bot** | Commands, messages, buttons in a server | Your server (gateway or HTTP) | discord.js etc. | Moderation, utilities, community features |
| **User-installable app** | The same commands, but in **any** server/DM the user is in | Your server (HTTP is natural) | Same libraries, `integration_types` | Personal tools: lookups, AI, dice, link previews, "share my stats" |
| **Activity** | A full web app in an iframe, alone or with friends in a call/chat | Discord client (iframe) + your backend | Embedded App SDK + any web stack (Vite, React, Phaser, Three.js, Unity WebGL, Godot web) | Party games, watch-together, collaborative tools |
| **Social SDK** | Discord friends, presence, lobbies, voice and DMs **inside your own game** (outside Discord) | Your game client (C++, Unity, Unreal) | Discord Social SDK | Cross-platform friends/party/voice for PC/console/mobile games |
| **Webhook** | Messages posted by a URL | Anywhere | HTTP POST | Notifications only |

An Activity usually also has a bot side (same application): an Entry Point command, buttons that launch it, and messages that announce results.

---

## 2. How Activities work

### Lifecycle (docs, 2026-11-30)
1. **Launch:** the user opens the App Launcher (rocket icon) or runs the app's **Entry Point command** (type `PRIMARY_ENTRY_POINT` = 4, one per app, global only). Enabling Activities in the portal creates a default Entry Point command called **"Launch"**. Your bot can also answer any command/button/modal with callback type `LAUNCH_ACTIVITY` (12).
2. **Load:** Discord loads your mapped root URL in an iframe at `https://<client_id>.discordsays.com`, with query parameters the SDK reads (e.g. `frame_id`, instance/channel/guild info; names not all documented).
3. **Handshake:** `new DiscordSDK(clientId)` starts a `postMessage` handshake; `await sdk.ready()` resolves when connected.
4. **Authorize + authenticate:** request scopes, exchange the code on your server, authenticate. Adding scopes later shows the user a re-consent modal.
5. **Run:** call commands (within granted scopes) and subscribe to events.
6. **Close:** the SDK sends/receives `CLOSE` with a code; non-normal codes show the message to the user.

Where they launch: channels (voice and text), DMs and group DMs, and from the App Launcher. Text-channel launches post a message so others can join. Some SDK user-action commands return errors in DM contexts (**check per command**).

### Instances
- `sdk.instanceId` is available **as soon as the SDK is constructed** (no need to wait for `ready`).
- Everyone who joins your app's Activity in the same channel session gets the **same instanceId**. When all users leave, the instance ends; the next launch gets a new ID.
- So instance = one game room. Persist anything long-lived (scores, saves) by user/guild, not by instance.

### The proxy, CSP and URL Mappings

| Rule | Detail |
|---|---|
| Origin | `https://<client_id>.discordsays.com` |
| Root mapping | Portal → Activities → URL Mappings: prefix `/` → your host (e.g. `my-activity.example.com`, or a cloudflared tunnel while developing) |
| Extra hosts | Add mappings like `/api` → `api.example.com`, `/cdn` → `cdn.example.com`; request `/cdn/img.png` from the client |
| CSP | Requests to unmapped hosts fail with `blocked:csp` |
| `patchUrlMappings([{prefix, target}])` | Rewrites global `fetch`, `WebSocket` and `XMLHttpRequest.prototype.open` so third-party SDKs that call absolute URLs go through the proxy. Use only when needed; the docs suggest calling it in production so dev can still reach hosts directly |
| `/.proxy/` prefix | Not required since 2025-07-30 (old URLs still work); SDK 2.2 changed `patchUrlMappings` to generate URLs without it (2025-08-11) |
| Transports | **WebSockets supported**; WebTransport not yet; **WebRTC not supported** |
| Cookies | Domain must match `<client_id>.discordsays.com`, set `SameSite=None; Partitioned` (and `Secure`) |
| Client data | Treat everything from the client (user, channel, guild) as unverified; confirm via your server with the OAuth token or bot token |
| IPs | The proxy hides users' IP addresses from you |
| Proxy auth (optional) | Requests through the proxy can carry `X-Signature-Ed25519`, `X-Signature-Timestamp` and `X-Discord-Proxy-Payload`; verify them like interactions (timestamp matches the payload's `created_at`, not expired, signature valid) and 401 otherwise |

### SDK commands (Embedded App SDK reference, 2026-11-30)

| Command | Scope needed | Notes |
|---|---|---|
| `authorize`, `authenticate` | — | Start of every session |
| `getActivityInstanceConnectedParticipants` | — | Renamed from `getInstanceConnectedParticipants` (changelog 2026-10-06) |
| `getChannel` | `guilds` (+ `dm_channels.read` for group DMs, needs Discord approval) | |
| `getChannelPermissions` | `guilds.members.read` | |
| `setActivity` | `rpc.activities.write` | Rich presence on the user's profile |
| `openInviteDialog`, `shareLink`, `openExternalLink` | — | Growth loops; external links show a confirmation |
| `getSkus`, `getEntitlements`, `startPurchase` (web only) | — | In-app purchases |
| `initiateImageUpload`, `openShareMomentDialog` (web only) | — | User-generated content sharing |
| `setOrientationLockState` (iOS/Android) | — | Lock portrait/landscape |
| `encourageHardwareAcceleration`, `setConfig` (web only) | — | Performance hints |
| `userSettingsGetLocale` | `identify` | Localise |
| `getRelationships` | `relationships.read` | Social SDK terms (opened to Activities 2026-01-21) |
| `getPlatformBehaviors`, `captureLog` | — | Platform quirks, send logs to the client console |

Events: `READY`, `ERROR`, `VOICE_STATE_UPDATE` / `SPEAKING_START` / `SPEAKING_STOP` (`rpc.voice.read`), `ACTIVITY_LAYOUT_MODE_UPDATE`, `ORIENTATION_UPDATE`, `CURRENT_USER_UPDATE` (`identify`), `CURRENT_GUILD_MEMBER_UPDATE` (`identify`, `guilds.members.read`), `THERMAL_STATE_UPDATE`, `ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE`, `RELATIONSHIP_UPDATE` (`relationships.read`); `ENTITLEMENT_CREATE` listed as coming soon.

---

## 3. Build one: "TapTogether" (shared click counter)

A minimal but complete multiplayer Activity: everyone in a call sees the same counter, the server validates that each player is really in the instance, and presence shows "Clicking together".

### Portal steps
1. New application (owned by a **team**; non-distributed Activities are limited to you and team members).
2. **Installation** → Installation Contexts: tick **Guild Install** and **User Install**.
3. **OAuth2** → add redirect `https://127.0.0.1` (placeholder; the SDK flow doesn't redirect) → copy Client ID and Client Secret.
4. **Activities → Settings** → **Enable Activities** (creates the "Launch" Entry Point command). Choose supported platforms/orientation if offered.
5. **Activities → URL Mappings** → `/` → your tunnel host while developing (e.g. `xxxx.trycloudflare.com`), later your production host.
6. **Bot** tab → token (only needed for the instance-validation endpoint and any bot features).

### Project layout
```text
taptogether/
  index.html
  vite.config.ts
  src/main.ts       # client (runs in the iframe)
  src/server.ts     # Node backend: /api/token, /api/ws
  .env              # VITE_DISCORD_CLIENT_ID, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DISCORD_TOKEN
```
Packages (npm, 2026-11-30): `@discord/embedded-app-sdk@2.5.0`, `vite@8.4.0`, `hono@4.13.23`, `@hono/node-server@2.1.11`, `ws`, `typescript@6.0.3`.

### index.html
Built with Vite 8.4.0 on 2026-11-30 (bundle built; not loaded in Discord).
```html
<!doctype html>
<html>
  <body>
    <h1 id="who">Loading…</h1>
    <p id="count"></p>
    <p id="state"></p>
    <button id="click">Click</button>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

### vite.config.ts
Type-checked with TypeScript 6.0.3 and used for `vite build` on 2026-11-30. `allowedHosts` and `hmr.clientPort` matter only for `vite dev` through a tunnel (**not run** through a tunnel here).
```ts
import { defineConfig } from "vite";

export default defineConfig({
  envDir: ".",
  server: {
    port: 5173,
    // Local testing goes through a cloudflared quick tunnel; Vite refuses unknown Host headers otherwise.
    allowedHosts: [".trycloudflare.com"],
    // HMR websocket must come back through the tunnel on 443.
    hmr: { clientPort: 443 },
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true, ws: true },
    },
  },
});
```

### src/main.ts (client)
Type-checked against `@discord/embedded-app-sdk` 2.5.0 typings and bundled by Vite 8.4.0 on 2026-11-30 (157 kB, 47 kB gzip). Not run inside Discord.
```ts
import { DiscordSDK, DiscordSDKMock, Events, patchUrlMappings } from "@discord/embedded-app-sdk";

const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID as string;

// Inside Discord the page is served from https://<CLIENT_ID>.discordsays.com and gets a `frame_id` query param.
// Outside Discord (plain browser during UI work) use the mock so the page still renders.
const insideDiscord = new URLSearchParams(location.search).has("frame_id");
const sdk = insideDiscord
  ? new DiscordSDK(CLIENT_ID)
  : new DiscordSDKMock(CLIENT_ID, "mock-guild", "mock-channel", null);

// Third-party hosts must be reached through URL Mappings (portal: Activities > URL Mappings).
// patchUrlMappings rewrites fetch/WebSocket/XHR to go through the proxy. Only patch inside Discord.
if (insideDiscord) {
  patchUrlMappings([{ prefix: "/cdn", target: "cdn.example.com" }]);
}

type Auth = { access_token: string; user: { id: string; username: string; global_name?: string | null } };

async function login(): Promise<Auth> {
  await sdk.ready();
  // 1. Ask the user to authorise (prompt: "none" skips the dialog if already authorised).
  const { code } = await sdk.commands.authorize({
    client_id: CLIENT_ID,
    response_type: "code",
    state: "",
    prompt: "none",
    scope: ["identify", "guilds", "applications.commands", "rpc.activities.write"],
  });
  // 2. Exchange the code on OUR server (it holds the client secret). "/api" is mapped to our backend.
  const res = await fetch("/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, instanceId: sdk.instanceId }),
  });
  if (!res.ok) throw new Error(`token exchange failed ${res.status}`);
  const { access_token } = (await res.json()) as { access_token: string };
  // 3. Tell the Discord client who we are; returns the user.
  const auth = await sdk.commands.authenticate({ access_token });
  if (!auth) throw new Error("authenticate failed");
  return { access_token, user: auth.user };
}

function connectRoom(auth: Auth) {
  // One shared room per Activity instance: everyone in the same channel session gets the same instanceId.
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${proto}://${location.host}/api/ws?instance=${encodeURIComponent(sdk.instanceId)}`);
  ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "hello", token: auth.access_token })));
  ws.addEventListener("message", (e) => render(JSON.parse(String(e.data)) as { clicks: number; players: string[] }));
  document.querySelector("#click")?.addEventListener("click", () => ws.send(JSON.stringify({ type: "click" })));
}

function render(state: { clicks: number; players: string[] }) {
  const el = document.querySelector("#state");
  if (el) el.textContent = `${state.clicks} clicks by ${state.players.length} player(s)`;
}

async function main() {
  const auth = await login();
  const name = auth.user.global_name ?? auth.user.username;
  document.querySelector("#who")!.textContent = `Hi ${name}`;

  // Who's here (Discord's view), kept live.
  const update = (p: { participants: { id: string }[] }) => {
    document.querySelector("#count")!.textContent = `${p.participants.length} in this Activity`;
  };
  update(await sdk.commands.getActivityInstanceConnectedParticipants());
  await sdk.subscribe(Events.ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE, update);

  // Rich presence shown on the user's profile.
  await sdk.commands.setActivity({
    activity: { type: 0, details: "Clicking together", state: "In a room" },
  });

  connectRoom(auth);
}

main().catch((e) => {
  console.error(e);
  document.querySelector("#who")!.textContent = "Couldn't start. Close and relaunch the Activity.";
});
```

Notes:
- `DiscordSDKMock` lets the page render in a normal browser tab for UI work; the real flow only works inside Discord.
- In the iframe, relative URLs (`/api/token`, `/api/ws`) go to your root mapping. If the backend lives on another host, map `/api` to it instead.
- `setActivity` needs the `rpc.activities.write` scope, so it's in the `authorize` scope list. Every extra scope adds to the consent screen: request only what you use.

### src/server.ts (backend)
Type-checked on 2026-11-30 (TypeScript 6.0.3, Node types 24). Not run against Discord.
```ts
// Activity backend: OAuth code exchange, instance validation, and a WebSocket room per instance.
import { createServer } from "node:http";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { WebSocket, WebSocketServer } from "ws";

const CLIENT_ID = process.env.DISCORD_CLIENT_ID!;
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET!;
const BOT_TOKEN = process.env.DISCORD_TOKEN!; // only for the activity-instance lookup
const API = "https://discord.com/api/v10";

const app = new Hono();

app.post("/api/token", async (c) => {
  const { code } = await c.req.json<{ code?: string }>();
  if (typeof code !== "string" || code.length > 200) return c.json({ error: "bad code" }, 400);
  const res = await fetch(`${API}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, grant_type: "authorization_code", code }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return c.json({ error: "exchange failed" }, 502);
  const { access_token } = (await res.json()) as { access_token: string };
  return c.json({ access_token }); // don't log it, don't store it unless you need it
});

async function whoIs(accessToken: string): Promise<{ id: string; username: string } | null> {
  const r = await fetch(`${API}/users/@me`, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(5_000) });
  return r.ok ? ((await r.json()) as { id: string; username: string }) : null;
}

/** Server-side truth: is this instance real, and is this user in it? (Bot token, docs: Get Application Activity Instance) */
async function instanceHasUser(instanceId: string, userId: string): Promise<boolean> {
  const r = await fetch(`${API}/applications/${CLIENT_ID}/activity-instances/${encodeURIComponent(instanceId)}`, {
    headers: { Authorization: `Bot ${BOT_TOKEN}` },
    signal: AbortSignal.timeout(5_000),
  });
  if (!r.ok) return false;
  const inst = (await r.json()) as { users: string[] };
  return inst.users.includes(userId);
}

// --- one room per instanceId -------------------------------------------------
type Room = { clicks: number; sockets: Map<WebSocket, string> };
const rooms = new Map<string, Room>();

function broadcast(room: Room) {
  const msg = JSON.stringify({ clicks: room.clicks, players: [...new Set(room.sockets.values())] });
  for (const ws of room.sockets.keys()) if (ws.readyState === WebSocket.OPEN) ws.send(msg);
}

const server = serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3001), createServer });
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "", "http://x");
  if (url.pathname !== "/api/ws") return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    const instanceId = url.searchParams.get("instance") ?? "";
    let userId: string | null = null;
    ws.on("message", async (raw) => {
      let msg: { type?: string; token?: string };
      try { msg = JSON.parse(String(raw)); } catch { return ws.close(1003); }
      if (!userId) {
        // First message must authenticate: token -> user -> must be in this instance.
        const user = msg.type === "hello" && msg.token ? await whoIs(msg.token) : null;
        if (!user || !(await instanceHasUser(instanceId, user.id))) return ws.close(4001, "not in instance");
        userId = user.id;
        const room = rooms.get(instanceId) ?? { clicks: 0, sockets: new Map() };
        rooms.set(instanceId, room);
        room.sockets.set(ws, user.username);
        return broadcast(room);
      }
      const room = rooms.get(instanceId);
      if (room && msg.type === "click") { room.clicks++; broadcast(room); }
    });
    ws.on("close", () => {
      const room = rooms.get(instanceId);
      if (!room) return;
      room.sockets.delete(ws);
      if (room.sockets.size === 0) rooms.delete(instanceId); // instance over: free memory
      else broadcast(room);
    });
  });
});
```

### Run locally
Not run — check before use.
```bash
npm run dev            # vite on :5173 (proxies /api to :3001)
node --env-file=.env --import tsx src/server.ts   # or compile first
cloudflared tunnel --url http://localhost:5173    # copy the https://xxxx.trycloudflare.com host
# Portal: Activities > URL Mappings: "/" -> xxxx.trycloudflare.com  (host only, no https://)
# In Discord (desktop): join a voice channel in your test server > App Launcher > your app
```
The quick-tunnel host changes every run; update the mapping each time or use a named tunnel. Test on desktop, then mobile (layout, orientation, thermal throttling).

### Deploy
- Static client on any CDN/host (Cloudflare Pages, Netlify, your VPS behind Caddy) and the backend on a small always-on host (WebSockets need a long-lived process; see [[Deploying Backends Docker PaaS and VPS]]).
- Map `/` to the client host and `/api` to the backend host if they're separate.
- For scale, keep room state in Redis (keyed by instanceId) so several backend replicas can serve one instance, or route an instance to one replica with consistent hashing.
- Multiplayer frameworks used in Discord's samples and the community: Colyseus (room server), plain `ws`, PartyKit-style edge rooms (**check each for proxy/WebSocket compatibility**).

---

## 4. Launching from your bot

- **Entry Point command:** created automatically when Activities are enabled. Its `handler` can be `DISCORD_LAUNCH_ACTIVITY` (2: Discord launches it and posts a follow-up message) or `APP_HANDLER` (1: your app receives the interaction and decides, e.g. checks premium first, then responds with `LAUNCH_ACTIVITY`).
- **From any command or button:** respond with callback type `12` (`LAUNCH_ACTIVITY`). Example: `/play quiz` → launch; a "Rematch" button on the results message → launch.

Not run — check before use (raw HTTP interaction response).
```json
{ "type": 12 }
```
In discord.js 14.28.1 the command, component and modal interaction classes have `interaction.launchActivity()` (present in the typings, checked 2026-11-30; not run).

---

## 5. User-installable apps

### What changes
Applications have two **installation contexts** (`integration_types`): `GUILD_INSTALL` (0, the classic bot invite) and `USER_INSTALL` (1, the user authorises the app for themselves). Each command declares:
- `integration_types`: where it's installed from, e.g. `[0, 1]`.
- `contexts`: where it can be used: `GUILD` (0), `BOT_DM` (1), `PRIVATE_CHANNEL` (2, group DMs and DMs between users; meaningful only for user installs).
- Both apply to **global** commands only. `dm_permission` is deprecated in favour of `contexts`.

Not run — check before use (discord.js builders; the setter names exist in @discordjs/builders 1.15.0 typings).
```ts
import { ApplicationIntegrationType, InteractionContextType, SlashCommandBuilder } from "discord.js";

export const lookup = new SlashCommandBuilder()
  .setName("lookup")
  .setDescription("Look up a game's player count")
  .setIntegrationTypes(ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall)
  .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
  .addStringOption((o) => o.setName("game").setDescription("Game name").setRequired(true).setAutocomplete(true));
```

### Telling installs apart in a handler
- `interaction.context`: 0/1/2 — where it happened.
- `interaction.authorizingIntegrationOwners`: `{ "0": guildId }` if the server installed the app, `{ "1": userId }` if the user did; both can be present.
- `interaction.appPermissions`: what the app can do **here** (in DMs between users it includes Attach Files, Embed Links, Mention Everyone).

### Limits and behaviour

| Thing | Rule (docs, 2026-11-30) |
|---|---|
| Follow-ups | Max **5 follow-up messages** per interaction when the interaction came only from a user install (`authorizing_integration_owners` has only `"1"`) |
| Public vs private replies | Servers control `USE_EXTERNAL_APPS` (`1 << 50`, on by default). If off and the app isn't installed in that server, replies are **ephemeral** for the user |
| Gateway events | None from servers/DMs where the app is only user-installed: you can't read messages, members or channels there |
| Bot user presence | The bot isn't a member there; no role, can't post unprompted, can't moderate |
| Message components | Work on your own interaction responses |
| Data | You get the invoking user and any resolved options; nothing else from the server |
| Install count | `approximate_user_install_count` on the Application object |
| Application emojis | Up to 2,000 per app, usable by user-installed apps anywhere (no server emoji needed) |

Good user-app ideas: stat lookups, dice/decision tools, "share my now-playing/score card", translation, AI summarise-this-message context command (respect privacy: message context commands send that message's content to you), timezone converter, personal reminders (deliver via DM from the bot DM context).

### Install links
Portal → Installation → **Discord Provided Link** (uses default install settings, scopes `applications.commands` and `bot` only), **Custom URL**, or **None** (no "Add App" button, not eligible for the App Directory). Per-context default scopes/permissions live in `integration_types_config`.

---

## 6. Limits, review and distribution

| Topic | What to know |
|---|---|
| Who can launch before release | Team members only for non-distributed Activities |
| Discovery | App Directory and App Launcher discovery are opt-in; Activities went GA 2024-09-26 with monetisation, verification and discovery support |
| Verification | Apps past 100 servers need App Verification; privileged intents are a separate review at 10,000 users ([[Discord Bots Build Guide]]) |
| Age | Age-restricted Activities may ask users to confirm their age group (age-assurance guidance 2026-09-22) |
| Purchases | `startPurchase` is web-only; parent-set spending limits may block purchases. Details on SKUs live in other notes |
| Performance | Mobile devices throttle: subscribe to `THERMAL_STATE_UPDATE`, cap frame rate, keep bundles small, call `encourageHardwareAcceleration` on web |
| Layout | Handle `ACTIVITY_LAYOUT_MODE_UPDATE` (picture-in-picture/focused) and `ORIENTATION_UPDATE` |
| Voice | Activities can read voice/speaking state (`rpc.voice.read`) but can't send audio via WebRTC |
| Social SDK release cadence | Releases planned April, July and November with a five-version support window (changelog 2026-05-26) |

---

## Worked example

**Turn a server bot's `/trivia` into a user-installable command that launches a trivia Activity.**
1. Same application as the bot. Enable Activities; URL Mapping `/` → `trivia.example.com`, `/api` → `api.example.com`.
2. Update `/trivia` to `integration_types: [0, 1]`, `contexts: [0, 1, 2]`. Handler: if `interaction.context === 0` and the server installed the bot, post a lobby message with a **"Play"** button; otherwise respond directly with `{ "type": 12 }` to launch.
3. The Play button's handler also responds with type 12, so anyone in the channel can join the same instance.
4. Client: SDK init → authorize (`identify`, `guilds`, `rpc.activities.write`) → server token exchange → authenticate → join room `instanceId`.
5. Server: validates each WebSocket user with the activity-instance endpoint; questions and timers are server-authoritative (clients only send answers), so nobody can cheat by editing JS.
6. Game over: server posts results via the bot (only where the bot is installed in the guild; for user-install-only contexts, show results inside the Activity, since the bot can't post there).
7. Persist per-user stats by Discord user ID; delete on request ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## FAQ
**Do I need a bot to make an Activity?**
You need an application. A bot token is only needed for bot features and the server-side instance check.

**Why does my fetch fail with `blocked:csp`?**
The host isn't mapped. Add a URL Mapping and request it through the mapped prefix, or call `patchUrlMappings` for libraries that use absolute URLs.

**Can I use WebRTC for voice or P2P?**
No. Use WebSockets to your server; Discord's own voice is visible via voice events only.

**Can I use cookies?**
Yes, with the domain set to your `discordsays.com` origin and `SameSite=None; Partitioned; Secure`. Most apps use the OAuth token in memory instead.

**How do I test with friends before release?**
Add them to the developer team, or keep the app non-distributed and test in a private server with team members.

**What does a user-installed command see?**
Only the interaction (user, options, resolved data, context, app permissions). No server events, no member list.

**Activity or Social SDK for my game?**
If the game runs in Discord, Activity. If it's a standalone PC/console/mobile game that wants Discord friends, presence, lobbies or voice, Social SDK.

**Which engines work?**
Anything that builds to the web and talks over HTTP/WebSocket through the proxy: Phaser, Pixi, Three.js, Babylon, Unity WebGL, Godot web exports. Watch bundle size on mobile.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Calling the Discord token endpoint from the browser | Exchange on your server; the client secret never ships |
| Trusting `sdk` user/channel data for scoring or purchases | Verify on the server with the access token and the activity-instance endpoint |
| Forgetting to update the URL Mapping after a new tunnel | Use a named tunnel or a stable dev host |
| Using absolute third-party URLs | Map them, or `patchUrlMappings` |
| Long-lived state keyed by instanceId | Instances end when everyone leaves; persist by user/guild |
| Mobile overheating | Subscribe to `THERMAL_STATE_UPDATE`, reduce work |
| Old method name `getInstanceConnectedParticipants` | Renamed to `getActivityInstanceConnectedParticipants` (2026-10-06) |
| User-app follow-up loop failing after 5 messages | Edit the original response instead of sending more |
| Expecting public replies in servers that disabled external apps | Design for ephemeral fallback |
| `dm_permission` in new code | Use `contexts` |

## Checklist
- [ ] Team-owned application; Activities enabled; Entry Point handler chosen
- [ ] URL Mappings for root and every external host; no direct third-party calls
- [ ] Server-side token exchange; client secret only on the server
- [ ] Server validates instance membership; game logic server-authoritative
- [ ] Tested on desktop, web and mobile (orientation, layout modes, thermal)
- [ ] Commands have `integration_types` and `contexts`; handlers branch on `context`
- [ ] Privacy policy covers Activity data; scopes are the minimum

## Unverified / changes fast
- Embedded App SDK 3.0 (beta on npm 2026-11-16): breaking changes not reviewed; this note targets 2.5.0.
- Exact iframe query parameter names and which SDK commands fail in DMs.
- Platform toggles, orientation settings and discovery requirements in the portal (UI changes often).
- Proxy-auth header verification details (documented on the multiplayer page; not tested here).

## Real-world references
- Discord's starter: https://github.com/discord/getting-started-activity (Vite client + Express server, the base for section 3).
- Embedded App SDK repo and playground: https://github.com/discord/embedded-app-sdk (examples incl. the SDK Playground and a nested-framework sample).
- Discord developer case studies: https://discord.com/build (Activities from studios and indies).
- [[Discord Bot Architecture and Scaling]] — HTTP interactions and hosting for the bot side.
- [[Web Apps and PWAs Build Guide]] — web performance habits that matter in the iframe.

## Sources
- https://docs.discord.com/developers/activities/overview — Activities are iframe web apps using the Embedded App SDK on desktop, mobile, web (checked 2026-11-30).
- https://docs.discord.com/developers/activities/how-activities-work — launch via Entry Point/"Launch" and `LAUNCH_ACTIVITY` (12), postMessage handshake, lifecycle, CLOSE codes (checked 2026-11-30).
- https://docs.discord.com/developers/activities/building-an-activity — portal steps, team-only testing, cloudflared, authorize/token/authenticate code, scopes (checked 2026-11-30).
- https://docs.discord.com/developers/activities/development-guides/networking — discordsays.com proxy, URL Mappings, CSP `blocked:csp`, `patchUrlMappings`, WebSockets only, cookies (checked 2026-11-30).
- https://docs.discord.com/developers/activities/development-guides/multiplayer-experience — instanceId semantics, participants, activity-instance endpoint, proxy auth headers (checked 2026-11-30).
- https://docs.discord.com/developers/developer-tools/embedded-app-sdk — commands, scopes, events (checked 2026-11-30).
- https://docs.discord.com/developers/platform/activities — launch in channels, DMs, App Launcher (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/application-commands and /receiving-and-responding — integration types, contexts, Entry Point handler, 5 follow-ups (checked 2026-11-30).
- https://docs.discord.com/developers/resources/application — integration types, install links, install counts (checked 2026-11-30).
- https://docs.discord.com/developers/change-log — `.proxy` removal 2025-07-30, SDK 2.1/2.2 2025-08-11, rename 2026-10-06, relationships.read 2026-01-21, Activities GA 2024-09-26, user apps GA 2024-06-27, app emojis 2024-07-18 (checked 2026-11-30).
- `npm view @discord/embedded-app-sdk` — 2.5.0 latest, 3.0.0-beta.4 on 2026-11-16 (checked 2026-11-30).

## Related
- [[Discord Bots Build Guide]] · [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]
- [[Template - Discord Bot]] · [[Web Apps and PWAs Build Guide]] · [[API Styles and Realtime]] · [[Game Backends beyond Roblox]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Deploying Backends Docker PaaS and VPS]]
- [[App Types Playbook MOC]]
