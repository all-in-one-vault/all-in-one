---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, streamer-tools]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build streamer tools: a Twitch chat bot over EventSub WebSocket with the Send Chat Message API (scopes, bot badge rules, reconnects), a local overlay server for OBS Browser Sources, and YouTube live chat via streamList and its quota."
use-when: ["building a Twitch chat bot or alerts app", "making OBS browser-source overlays fed by a desktop app", "getting the Twitch Chat Bot badge", "adding YouTube live chat support", "planning a paid streamer utility"]
stack: [nodejs, typescript, csharp, twitch-eventsub, twitch-helix, youtube-data-api, obs]
level: intermediate
---

# Streamer Tools Build Guide - Twitch and YouTube

> [!summary] TL;DR
> - Shape: **event listener** (Twitch EventSub WebSocket for desktop apps; webhooks or Conduits for servers; YouTube live chat) → **logic** (commands, counters, queues, moderation) → **output** (chat message via API, or an overlay page in an OBS **Browser Source**).
> - Read chat: EventSub `channel.chat.message` over `wss://eventsub.wss.twitch.tv/ws` (receive-only; subscribe after `session_welcome`). Send chat: `POST https://api.twitch.tv/helix/chat/messages` with `user:write:chat`.
> - **Chat Bot badge** needs the Send Chat Message API **with an App Access Token**, the bot user granting `user:bot`, and the broadcaster granting `channel:bot` (or the bot being a moderator). The bot can't be the broadcaster.
> - **YouTube**: `liveChatMessages.streamList` (server-streaming, **5 quota units** per call) against a default **10,000 units/day**. Plan quota before promising YouTube support.
> - Desktop app holds the user's token, opens the socket, and serves overlays on `http://127.0.0.1:<port>`. Never ship your client secret.

## Use this note when
- You're building alerts, chat commands, counters, viewer queues or on-stream widgets.
- Wrong note? Stream Deck keys and OBS scripts/obs-websocket are in [[Stream Deck and OBS Plugins Build Guide]]. Discord bots are [[Discord Bots Build Guide]]. Other chat platforms are in [[Telegram and Slack Bots Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Architecture

```mermaid
flowchart LR
    Twitch[Twitch EventSub WS] --> App[Desktop app<br/>logic + token store]
    YT[YouTube streamList] --> App
    App --> Helix[Helix: send chat, polls, clips]
    App --> Local[Local server 127.0.0.1:7777]
    Local --> OBS[OBS Browser Source<br/>/alerts overlay]
    Deck[Stream Deck key] --> App
```

## Decision guide
| If... | Use |
|---|---|
| One streamer, runs on their PC | Desktop app + EventSub **WebSocket** (no server cost, tokens stay local) |
| Many channels from one service | EventSub **Conduits** or **webhooks** on a server |
| Only on-screen visuals | Overlay pages fed by your app |
| Interactive panels for viewers on Twitch | A Twitch **Extension** (separate review process, not covered here) |
| YouTube too | Phase two: streamList + quota budget |

Stack: C# (WPF/WinUI + `HttpListener`/Kestrel) or Node/Electron/Tauri. Overlays are plain HTML/CSS/JS with a transparent background, fed by a local WebSocket or SSE.

---

## Twitch: auth and scopes

1. Register an app in the **Twitch developer console** to get a **Client ID**. Mark it a public client if the desktop app can't keep a secret (from memory).
2. Get a **user token** for the bot account with the **device code flow** (good for desktop) or the authorisation code flow on a localhost redirect.
3. Validate tokens: Twitch requires apps to call `GET https://id.twitch.tv/oauth2/validate` at start-up and hourly (from memory, **unverified** wording), and to refresh with the refresh token on expiry.

| Scope | Granted by | Needed for |
|---|---|---|
| `user:read:chat` | Bot user | `channel.chat.message` subscription |
| `user:write:chat` | Bot user | Send Chat Message API |
| `user:bot` | Bot user | Chatting as a bot with an App Access Token (badge) |
| `channel:bot` | Broadcaster | Lets the bot app chat in that channel with the badge (unless the bot is a mod) |
| `moderator:read:followers` | Broadcaster/mod | `channel.follow` v2 |
| `channel:read:redemptions` | Broadcaster | Channel-point redemptions |
| `channel:read:subscriptions` | Broadcaster | Sub events |
| `channel:manage:polls`, `clips:edit` | Broadcaster | Polls, clip creation |

**Chat Bot badge rules (Twitch docs):** send with the Send Chat Message API **using an App Access Token**; the bot has `user:bot`; the broadcaster granted `channel:bot` or the bot is a moderator; the bot is not the broadcaster. App access tokens carry no scopes themselves; the permissions come from the user grants above. A common mistake is thinking EventSub settings affect the badge; EventSub is listen-only.

---

## Twitch chat bot over EventSub (IRC no longer needed)

Key facts:
- Read chat with **`channel.chat.message`** (needs `user:read:chat` from the bot user).
- Send with **Send Chat Message** (`POST /helix/chat/messages`, `user:write:chat`). `broadcaster_id` = channel, `sender_id` = bot. It has its own rate-limit bucket. Announcements use the separate Send Chat Announcement API. A newer optional `pin` parameter sends and pins in one call.
- WebSocket `wss://eventsub.wss.twitch.tv/ws` is **receive-only**: send anything except Pong and the server closes it. First message: `session_welcome` with the session ID for subscriptions.
- One account can join at most **100 chat rooms** via `channel.chat.message` (limit as of 2024-05).
- `session_keepalive` arrives when idle; if nothing arrives within the keepalive window, reconnect.
- `session_reconnect` gives a `reconnect_url`: connect to it, wait for its welcome, then close the old socket. **Subscriptions move over automatically** on this path. On a fresh connection after a drop, you must **recreate** subscriptions.

### Minimal working example (Node 22+, built-in WebSocket and fetch)
Not run — check before use.
```js
// Env: TWITCH_CLIENT_ID, TWITCH_TOKEN (bot user token with user:read:chat user:write:chat),
//      BROADCASTER_ID, BOT_ID
const { TWITCH_CLIENT_ID, TWITCH_TOKEN, BROADCASTER_ID, BOT_ID } = process.env;
const EVENTSUB_URL = "wss://eventsub.wss.twitch.tv/ws";

async function helix(path, body) {
  const res = await fetch(`https://api.twitch.tv/helix/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TWITCH_TOKEN}`,
      "Client-Id": TWITCH_CLIENT_ID,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) console.error(path, res.status, await res.text());
  return res;
}

async function subscribe(sessionId) {
  await helix("eventsub/subscriptions", {
    type: "channel.chat.message",
    version: "1",
    condition: { broadcaster_user_id: BROADCASTER_ID, user_id: BOT_ID },
    transport: { method: "websocket", session_id: sessionId },
  });
  console.log("Listening to chat");
}

async function onChat(ev) {
  const text = ev.message.text.trim().toLowerCase();
  if (text === "!hello") {
    await helix("chat/messages", {
      broadcaster_id: BROADCASTER_ID,
      sender_id: BOT_ID,
      message: `Hi ${ev.chatter_user_name}!`,
    });
  }
}

let current = null;

function connect(url, { isReconnect = false } = {}) {
  const ws = new WebSocket(url);
  ws.onmessage = async ({ data }) => {
    const msg = JSON.parse(data);
    const type = msg.metadata.message_type;

    if (type === "session_welcome") {
      const old = current;
      current = ws;
      if (isReconnect) old?.close();               // subscriptions carried over
      else await subscribe(msg.payload.session.id);  // fresh session: subscribe again
    } else if (type === "session_reconnect") {
      connect(msg.payload.session.reconnect_url, { isReconnect: true });
    } else if (type === "notification" && msg.metadata.subscription_type === "channel.chat.message") {
      await onChat(msg.payload.event);
    }
    // "session_keepalive": nothing to do; "revocation": token or permission lost, show "reconnect Twitch"
  };
  ws.onclose = () => {
    if (ws === current) setTimeout(() => connect(EVENTSUB_URL), 5000); // dropped: start fresh
  };
}

connect(EVENTSUB_URL);
```
For the badge, send `chat/messages` with an **app access token** (client-credentials) instead of the user token, after the grants above. Never ship your client secret in a desktop app; app tokens need a secret, so badge-sending is usually done from a small backend you run (**unverified** whether public-client app tokens exist for this).

### Useful EventSub subscription types
| Type | Event |
|---|---|
| `channel.chat.message` | Chat messages |
| `channel.follow` (v2) | New follower |
| `channel.subscribe`, `channel.subscription.gift`, `channel.subscription.message` | Subs |
| `channel.cheer` | Bits |
| `channel.raid` | Incoming raid |
| `channel.channel_points_custom_reward_redemption.add` | Channel points |
| `stream.online`, `stream.offline` | Stream start/stop |
| `channel.poll.begin/progress/end` | Polls |

---

## Overlay via OBS Browser Source

### Local server in your app (Node example)
Not run — check before use.
```js
// npm i ws
import http from "node:http";
import { readFile } from "node:fs/promises";
import { WebSocketServer } from "ws";

const server = http.createServer(async (req, res) => {
  if (req.url === "/alerts") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(await readFile(new URL("./alerts.html", import.meta.url)));
    return;
  }
  res.writeHead(404).end();
});

const wss = new WebSocketServer({ server, path: "/events" });

export function pushAlert(text) {
  const msg = JSON.stringify({ text });
  for (const client of wss.clients) if (client.readyState === 1) client.send(msg);
}

server.listen(7777, "127.0.0.1"); // loopback only: never 0.0.0.0 without a token
```

### The overlay page (`alerts.html`)
The user adds a **Browser Source** in OBS with `http://127.0.0.1:7777/alerts` at 1920x1080.

Not run — check before use.
```html
<!doctype html>
<html>
<head>
<style>
  html, body { margin: 0; background: transparent; overflow: hidden; font-family: system-ui; }
  #alert { position: absolute; top: 40px; left: 50%; transform: translate(-50%, -150%);
           padding: 16px 28px; border-radius: 14px; background: #7c3aedee; color: #fff;
           font-size: 36px; font-weight: 700; transition: transform .4s ease; }
  #alert.show { transform: translate(-50%, 0); }
</style>
</head>
<body>
  <div id="alert"></div>
  <script>
    const el = document.getElementById("alert");
    const ws = new WebSocket("ws://127.0.0.1:7777/events");   // your app pushes events here
    ws.onmessage = (e) => {
      const ev = JSON.parse(e.data);                           // e.g. { text: "NewFollower just followed!" }
      el.textContent = ev.text;                                // textContent, never innerHTML (chat is hostile)
      el.classList.add("show");
      setTimeout(() => el.classList.remove("show"), 4000);
    };
    ws.onclose = () => setTimeout(() => location.reload(), 2000); // reconnect if the app restarts
  </script>
</body>
</html>
```
OBS's browser source is Chromium-based (CEF), so modern CSS/JS work. Keep the page light: it renders every frame. Queue alerts so two at once don't overlap.

---

## YouTube live chat
- Find the chat: `liveBroadcasts.list` (mine, active) → `snippet.liveChatId`.
- Read: **`liveChatMessages.streamList`** opens a **server-streaming** connection for low-latency chat (5 units per call). If it disconnects, reconnect with the last `nextPageToken` as `pageToken`. The older `liveChatMessages.list` polls with a server-suggested interval (also 5 units).
- Quota: default **10,000 units/day** per project for most endpoints. `RESOURCE_EXHAUSTED` can mean quota used up or requests too fast.
- Write: `liveChatMessages.insert` (cost from memory about 50 units, **unverified**).
- Auth: OAuth 2.0 for installed apps with the `youtube.force-ssl` or `youtube.readonly` scope (from memory).
- Budget per stream: count calls per hour × 5 × hours streamed × users. Many tools stay Twitch-only for this reason; apply for higher quota with Google's audit form when you have users.

---

## Package and publish
- Desktop app ([[Packaging and Installers]]) with a tray icon ([[Tray Utilities and Background Helpers Build Guide]]).
- One **Client ID** for your app; each user signs in with their own Twitch account.
- A **"Copy overlay URL"** button and OBS set-up steps with screenshots.
- Review Twitch's Developer Agreement and the YouTube API Services Terms before launch (not re-read this session).

## Updates
- App: Velopack/MSIX auto-update ([[Auto-Update Options]]). Never restart mid-stream; apply updates when the stream goes offline (`stream.offline`).
- Overlays are served by the app, so they update with it. Version the overlay URL query (`?v=3`) to bust OBS's cache.

---

## Monetise
- **One-time Pro licence:** more alert styles, custom commands, multi-platform, Stream Deck integration.
- **Overlay theme packs** sold separately. Streamers buy looks.
- **Hosted plan** if you run the bot server-side for them (real server costs, [[Backend Services and Auth]]).
- Partner with streamers ([[Affiliate and Creator Partnerships]]).

---

## Feature ideas for this type
1. **Game-aware commands**: `!sens`, `!crosshair`, `!settings` reply with the streamer's current per-game profile ([[Per-Game Profile Data Model and UI]]).
2. **Death or win counter**: hotkey or Stream Deck key increments it, overlay widget plus `!deaths`.
3. **Viewer queue**: `!join` / `!leave` with the next players on the overlay.
4. **Clip-to-Discord**: a channel-point redemption creates a clip and the bot posts it in Discord ([[Discord Bots Build Guide]]).
5. **Stream health HUD**: dropped frames and bitrate from obs-websocket on a streamer-only overlay ([[Stream Deck and OBS Plugins Build Guide]]).
6. **Unified chat**: Twitch + YouTube in one dock page with platform badges.
7. **Safe TTS**: channel-point TTS with blocklist, length cap and a mod "skip" key.
8. **Goal bars**: sub/follow goals with smooth animation.
9. **Raid welcome**: on `channel.raid`, shout out and show the raider's last game.
10. **Post-stream report**: chatters, peak events, clips, saved as a Markdown note.

## Good existing examples to study
- **Streamer.bot** and **Firebot**: desktop-first bot architecture with local overlays.
- **StreamElements / Streamlabs**: hosted overlays and alert UX.
- **Twitch CLI** (`twitch event trigger`) for testing EventSub locally (from memory).
- **Nightbot**: command design and moderation defaults.

## Worked example
**Build a small real one end to end: a death counter.** A global hotkey (or Stream Deck key) adds a death, `!deaths` in chat replies with the count for the current game, and an OBS Browser Source shows it live. It signs in with Twitch's **device code flow**, so there is no client secret anywhere and nothing to host.

1. Twitch developer console: register an app, **Client Type: Public**, any redirect (device flow ignores it). Copy the Client ID into `TWITCH_CLIENT_ID`.
2. `auth.js`: device code sign-in for the streamer's (or bot's) account with `user:read:chat user:write:chat`, refresh on expiry, validate on start.
3. Reuse the EventSub `connect()` from the minimal example, with `onChat` handling `!deaths`.
4. Reuse the overlay server; add a `/counter` page and push `{ deaths, game }` on every change.
5. Increment from a localhost endpoint (`POST /api/death`) that a Stream Deck "Website" action or an AutoHotkey hotkey can call.
6. Test with a second Twitch account in chat; kill Wi-Fi for a minute to prove reconnect + resubscribe works.

Not run — check before use.
```js
// auth.js - Twitch device code flow (public client, no secret)
import { readFile, writeFile } from "node:fs/promises";
const CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const SCOPES = "user:read:chat user:write:chat";
const FILE = new URL("./token.json", import.meta.url);   // in a real app: encrypt (DPAPI via your C# shell, or keytar)

async function post(url, params) {
  const r = await fetch(url, { method: "POST", body: new URLSearchParams(params) });
  return { status: r.status, body: await r.json() };
}

export async function signIn() {
  const { body: d } = await post("https://id.twitch.tv/oauth2/device", { client_id: CLIENT_ID, scopes: SCOPES });
  console.log(`Open ${d.verification_uri} and enter ${d.user_code}`);     // show in your UI with a Copy button
  const deadline = Date.now() + d.expires_in * 1000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, (d.interval ?? 5) * 1000));
    const { status, body } = await post("https://id.twitch.tv/oauth2/token", {
      client_id: CLIENT_ID, scopes: SCOPES, device_code: d.device_code,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    });
    if (status === 200) { await writeFile(FILE, JSON.stringify(body)); return body; }
    if (body.message !== "authorization_pending") throw new Error(body.message);
  }
  throw new Error("Sign-in timed out");
}

export async function getToken() {
  let t;
  try { t = JSON.parse(await readFile(FILE, "utf8")); } catch { return (await signIn()).access_token; }
  const v = await fetch("https://id.twitch.tv/oauth2/validate", { headers: { Authorization: `OAuth ${t.access_token}` } });
  if (v.ok) return t.access_token;
  const { status, body } = await post("https://id.twitch.tv/oauth2/token", {
    client_id: CLIENT_ID, grant_type: "refresh_token", refresh_token: t.refresh_token,
  });
  if (status !== 200) return (await signIn()).access_token;               // refresh token revoked
  await writeFile(FILE, JSON.stringify(body));                            // refresh tokens rotate: save the new one
  return body.access_token;
}
```
Call `getToken()` at start and every hour (Twitch asks apps to validate hourly), and pass the token into the `helix()` helper instead of a fixed env var.

Not run — check before use.
```js
// counter.js - state, chat command, overlay push, localhost increment
import { pushAlert } from "./overlay-server.js";      // the overlay server above, extended with /counter
const state = { game: "Unknown", deaths: {} };          // persist to a JSON file on change in a real app
const count = () => state.deaths[state.game] ?? 0;
const publish = () => pushAlert(JSON.stringify({ type: "counter", game: state.game, deaths: count() }));

export function addDeath(n = 1) { state.deaths[state.game] = Math.max(0, count() + n); publish(); }
export function setGame(name) { state.game = name; publish(); }

let lastReply = 0;
export async function onChat(ev, helix, ids) {
  if (ev.message.text.trim().toLowerCase() !== "!deaths") return;
  if (Date.now() - lastReply < 10_000) return;           // per-command cooldown: chat will spam it
  lastReply = Date.now();
  await helix("chat/messages", { broadcaster_id: ids.broadcaster, sender_id: ids.bot,
    message: `${state.game}: ${count()} deaths so far` });
}

// in overlay-server.js request handler:
//   if (req.method === "POST" && req.url === "/api/death") { addDeath(1); res.writeHead(204).end(); return; }
//   if (req.method === "POST" && req.url === "/api/undo")  { addDeath(-1); res.writeHead(204).end(); return; }
```
The server listens on `127.0.0.1` only, so the increment endpoint is unreachable from the LAN. An AutoHotkey v2 hotkey can call it with `ComObject("WinHttp.WinHttpRequest.5.1")` `.Open("POST", "http://127.0.0.1:7777/api/death")`. The current game can come from the `channel.update` EventSub event (category name) or from your game-detection code ([[Game Detection and Per-Game Profiles]]).

Overlay `/counter` page: same pattern as `alerts.html`, but it keeps the last value on screen (`Deaths: 12`) and ignores `type !== "counter"` messages. Use `textContent` for the game name; category names are safe, but the habit protects you when you add chat-fed widgets.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Setup | Sign-in to "first alert on screen" in under 3 minutes; "Copy overlay URL" button plus a "Send test alert" button for every alert type |
| Reliability | Survives Wi-Fi drop, Twitch `session_reconnect`, token refresh and PC sleep without the streamer noticing; status light in the app (green/amber/red) |
| Overlays | 1920×1080 and 2560×1440 tested; transparent background; 60 fps animations using `transform`/`opacity` only; under 5% CPU in OBS while idle |
| Alert queue | Alerts never overlap; gift-sub bombs collapse into one alert ("Name gifted 50 subs"); a mod "skip" and "pause alerts" control |
| Safety | Every chat-fed text goes through `textContent`, a length cap and a blocklist; TTS and sound alerts have cooldowns and a mod skip; no raw URLs shown on stream |
| Performance | The app adds no visible load in-game (under 1% CPU idle, under 150 MB RAM); never restarts or updates mid-stream |
| Moderation | Commands have per-user and global cooldowns; role checks (broadcaster, mod, VIP, sub) on privileged commands |
| Transparency | Settings export/import; logs of every event; a "test mode" that fakes events offline (Twitch CLI or built-in simulator) |
| Accessibility | Overlay text 32 px+ at 1080p, contrast against busy game backgrounds (shadow or plate), alert sounds have a volume slider |

## What the best streamer tools do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Visual action builder (trigger → sub-actions) | Streamer.bot, Firebot | Power users build their own features; you build the engine |
| Hosted overlay editor with themes | StreamElements, Streamlabs | Streamers buy looks; themes are the store |
| Alert variations by amount (100 bits vs 10,000 bits) | Streamlabs, StreamElements | Bigger support deserves a bigger moment |
| Chat-controlled game effects | Crowd Control | Interactivity is the strongest engagement loop |
| Sound alerts bought with Bits | Sound Alerts (Twitch Extension) | Extensions can monetise via Bits with Twitch handling payments |
| Unified multi-platform chat | Restream, Social Stream Ninja | Multistreamers need one chat view |
| Smart moderation (link filters, caps, repetition, AutoMod passthrough) | Fossabot, Nightbot | Moderators choose bots that save them work |
| Song requests with limits | Nightbot, Streamer.bot | Popular, but needs strict filters and licensing awareness |
| Stream Deck integration | Streamer.bot, Firebot, Streamlabs | Physical buttons for live control |
| Post-stream recap | StreamElements stream summary | Gives a reason to open the app after streaming |

## Rate limits to design around (from memory, **unverified**, check Twitch docs)
| Limit | Value |
|---|---|
| Helix API (user token) | ~800 points per minute per token-client pair; most calls cost 1 point; headers `Ratelimit-Remaining` / `Ratelimit-Reset` |
| Chat messages (non-mod bot) | ~20 messages per 30 seconds per channel |
| Chat messages (bot is mod or broadcaster) | ~100 messages per 30 seconds |
| Same message twice | Twitch drops duplicate messages within 30 s; vary text or wait |
| EventSub WebSocket | 3 connections per user token, 300 subscriptions total cost per connection (from memory) |

Implement a send queue with per-channel pacing (one message every 1.5 s for a non-mod bot is safe) and respect `429` with `Ratelimit-Reset`.

## Alert queue with gift-bomb collapsing
Not run — check before use.
```js
// alert-queue.js
export function createAlertQueue(show /* async (alert) => void, resolves when animation ends */) {
  const q = [];
  let running = false, paused = false;
  const gifts = new Map(); // gifter -> { count, timer }

  function push(alert) {
    if (alert.type === "gift") {                          // channel.subscription.gift arrives once per bomb with total,
      const g = gifts.get(alert.user) ?? { count: 0 };    // but individual channel.subscribe events also fire: suppress those
      g.count += alert.count;
      clearTimeout(g.timer);
      g.timer = setTimeout(() => { gifts.delete(alert.user); enqueue({ type: "gift", user: alert.user, count: g.count }); }, 1500);
      gifts.set(alert.user, g);
      return;
    }
    if (alert.type === "sub" && alert.isGift) return;     // covered by the gift alert
    enqueue(alert);
  }
  function enqueue(a) { if (q.length < 200) q.push(a); drain(); }   // cap: never grow forever
  async function drain() {
    if (running || paused) return;
    running = true;
    while (q.length && !paused) {
      const a = q.shift();
      try { await show(a); } catch (e) { console.error("alert failed", e); }
      await new Promise((r) => setTimeout(r, 400));       // breathing room between alerts
    }
    running = false;
  }
  return { push, pause: () => (paused = true), resume: () => { paused = false; drain(); }, skip: () => q.shift(), size: () => q.length };
}
```

## Safe text for overlays and TTS
Not run — check before use.
```js
// sanitize.js
const BLOCK = [/\bhttps?:\/\/\S+/gi, /\bwww\.\S+/gi];               // no links on stream
const BAD_WORDS = new Set(["exampleslur1", "exampleslur2"]);         // load a maintained list per language
export function safeForStream(text, { max = 140 } = {}) {
  let t = String(text).normalize("NFKC");                            // fold look-alike characters
  t = t.replace(/[​-‍﻿‪-‮⁦-⁩]/g, ""); // zero-width and bidi controls
  for (const re of BLOCK) t = t.replace(re, "[link]");
  t = t.replace(/(.)\1{5,}/g, "$1$1$1");                              // "aaaaaaaa" -> "aaa"
  const words = t.split(/\s+/).map((w) => (BAD_WORDS.has(w.toLowerCase()) ? "***" : w));
  t = words.join(" ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}
// TTS: also skip messages Twitch AutoMod held, cap at 1 per 20 s per user, and add a mod "stop TTS" hotkey.
```

## Many channels from one server: EventSub Conduits
For a hosted bot serving thousands of channels, use a **conduit**: one conduit with N shards (each shard a WebSocket session or webhook). Subscriptions target the conduit, and Twitch spreads events across shards, so a reconnecting shard does not lose subscriptions.

Not run — check before use.
```js
// Needs an APP access token (client credentials) — server only.
const H = { Authorization: `Bearer ${APP_TOKEN}`, "Client-Id": CLIENT_ID, "Content-Type": "application/json" };

const conduit = (await (await fetch("https://api.twitch.tv/helix/eventsub/conduits", {
  method: "POST", headers: H, body: JSON.stringify({ shard_count: 4 }),
})).json()).data[0];

// After each WebSocket shard receives session_welcome, attach it:
async function attachShard(shardId, sessionId) {
  await fetch("https://api.twitch.tv/helix/eventsub/conduits/shards", {
    method: "PATCH", headers: H,
    body: JSON.stringify({ conduit_id: conduit.id, shards: [{ id: String(shardId), transport: { method: "websocket", session_id: sessionId } }] }),
  });
}

// Subscribe a channel once; it survives shard reconnects:
await fetch("https://api.twitch.tv/helix/eventsub/subscriptions", {
  method: "POST", headers: H,
  body: JSON.stringify({ type: "channel.chat.message", version: "1",
    condition: { broadcaster_user_id: CHANNEL_ID, user_id: BOT_ID },
    transport: { method: "conduit", conduit_id: conduit.id } }),
});
```
Endpoint shapes from the conduit docs as remembered (**unverified**). Conduits are the scalable path for a SaaS bot; the desktop single-streamer model above stays simpler.

## Second worked example: a Twitch Extension "Boss Vote" panel (web, viewer-facing)
A different kind of project: a Twitch **Extension** (a sandboxed web page inside the Twitch player or channel panel) where viewers vote on the next boss, with an **Extension Backend Service (EBS)** that verifies Twitch-signed JWTs. Extensions go through Twitch review before release.

How it fits:
1. Twitch loads your HTML/JS from Twitch's CDN (uploaded zip) in an iframe; `window.Twitch.ext.onAuthorized(auth => ...)` gives a JWT (`auth.token`) and the channel ID.
2. The front end calls your EBS with `Authorization: Bearer <token>`. The EBS verifies the JWT with the **extension secret** (base64-decoded, HS256).
3. The EBS broadcasts results to all viewers with the **Extension PubSub** send endpoint (signed JWT from the EBS), so viewers do not poll you.
4. Viewer identity: opaque IDs by default; real user IDs only if the viewer shares identity (`Twitch.ext.actions.requestIdShare()`).

Not run — check before use.
```ts
// ebs.ts — Node 22, npm i hono @hono/node-server jose
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { jwtVerify, SignJWT } from "jose";

const SECRET = Buffer.from(process.env.EXT_SECRET_B64!, "base64");   // from the extension's settings (never in the front end)
const CLIENT_ID = process.env.EXT_CLIENT_ID!;
const OWNER_ID = process.env.EXT_OWNER_ID!;                           // your Twitch user ID (extension owner)
const votes = new Map<string, Map<string, string>>();                 // channel -> (opaqueUser -> choice)

const app = new Hono();
app.use("/api/*", async (c, next) => {
  const token = c.req.header("authorization")?.replace(/^Bearer /, "");
  if (!token) return c.json({ error: "no token" }, 401);
  try {
    const { payload } = await jwtVerify(token, SECRET, { algorithms: ["HS256"] });
    c.set("jwt" as never, payload as never);
  } catch { return c.json({ error: "bad token" }, 401); }
  await next();
});

app.post("/api/vote", async (c) => {
  const jwt = c.get("jwt" as never) as { channel_id: string; opaque_user_id: string; role: string };
  const { choice } = await c.req.json<{ choice: string }>();
  if (!["dragon", "golem", "lich"].includes(choice)) return c.json({ error: "bad choice" }, 400);
  if (jwt.opaque_user_id.startsWith("A")) return c.json({ error: "log in to vote" }, 403);  // "A" prefix = logged-out viewer (from memory)
  const ch = votes.get(jwt.channel_id) ?? new Map();
  ch.set(jwt.opaque_user_id, choice);
  votes.set(jwt.channel_id, ch);
  await broadcast(jwt.channel_id, tally(ch));        // throttle this to once per second per channel in production
  return c.json({ ok: true });
});

function tally(ch: Map<string, string>) {
  const t: Record<string, number> = { dragon: 0, golem: 0, lich: 0 };
  for (const v of ch.values()) t[v]++;
  return t;
}

async function broadcast(channelId: string, data: unknown) {
  const jwt = await new SignJWT({ user_id: OWNER_ID, role: "external", channel_id: channelId, pubsub_perms: { send: ["broadcast"] } })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime("1m").sign(SECRET);
  await fetch("https://api.twitch.tv/helix/extensions/pubsub", {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}`, "Client-Id": CLIENT_ID, "Content-Type": "application/json" },
    body: JSON.stringify({ target: ["broadcast"], broadcaster_id: channelId, message: JSON.stringify(data) }),
  });
}

serve({ fetch: app.fetch, port: 8080 });
```
Front end: `Twitch.ext.listen("broadcast", (_t, _ct, msg) => render(JSON.parse(msg)))`. Extension review checks things like no external scripts outside the allowlist, content security, and that the panel works for logged-out viewers (from memory, **unverified**). Monetise with **Bits in Extensions** (Twitch handles payment; revenue split per the Twitch Developer Agreement, **unverified** figures).

## Common AI mistakes on streamer tools
1. **Using `tmi.js`/IRC for a new bot** as if it were current best practice; the bot badge needs the Send Chat Message API.
2. **Sending anything on the EventSub WebSocket** (it is receive-only; the server closes the socket).
3. **Putting the client secret in a desktop app** to get an app access token.
4. **Subscribing before `session_welcome`** or reusing an old session ID after a fresh connect.
5. **`innerHTML` with chat or usernames** in overlays.
6. **No alert queue**, so a raid plus a gift bomb renders 60 overlapping popups.
7. **Polling Helix every second** for followers instead of using EventSub.
8. **Updating or restarting the app during a stream.**
9. **Binding the overlay server to `0.0.0.0`**, exposing control endpoints to the LAN.
10. **Promising YouTube parity** without a quota budget.

---

## Pitfalls
- **Missing `session_reconnect`** silences the bot during Twitch maintenance.
- **Fresh connection without resubscribing** = no events.
- **Token expiry:** refresh properly and show a clear "reconnect Twitch" state.
- **Using `innerHTML` with chat text** in overlays = XSS on stream. Use `textContent`.
- **Don't build view-botting, follow-botting or chat spam tools.** They violate Twitch's terms and get users banned.
- **LAN exposure:** bind to `127.0.0.1`. Don't expose the event socket on `0.0.0.0` without a token.
- **TTS and sound alerts need moderation filters.** Chat will abuse them.
- **YouTube quota burn** from polling too fast.
- **Gift-sub bombs** trigger one gift event plus many sub events; suppress duplicates or the queue floods.
- **Duplicate-message drop**: Twitch silently ignores the same bot message twice within 30 s; add variation.
- **Extension JWT secret** in the front-end bundle; it belongs only on the EBS.
- **Zero-width and bidi characters** in chat can break overlays and bypass filters; strip them.

## Checklist
- [ ] Device-code or localhost OAuth; no client secret in the app
- [ ] Token validated on start and hourly; refresh handled
- [ ] Reconnect and resubscribe logic tested (kill the network mid-stream)
- [ ] Overlay server bound to loopback; overlay uses `textContent`
- [ ] Alert queue, TTS filter, rate limits on commands
- [ ] YouTube quota budget written down before shipping it
- [ ] Alert queue with cap, gift-bomb collapsing, pause and skip
- [ ] Chat send queue respects per-channel pacing and 429 reset headers
- [ ] "Send test alert" for every event type; offline simulator or Twitch CLI tested
- [ ] Overlay idle CPU in OBS measured
- [ ] Extensions: JWT verified server-side; works for logged-out viewers

## Quick reference
| Thing | Value |
|---|---|
| EventSub WebSocket | `wss://eventsub.wss.twitch.tv/ws` |
| Create subscription | `POST https://api.twitch.tv/helix/eventsub/subscriptions` |
| Send chat | `POST https://api.twitch.tv/helix/chat/messages` |
| Validate token | `GET https://id.twitch.tv/oauth2/validate` |
| YouTube chat stream | `liveChatMessages.streamList` (5 units) |
| YouTube default quota | 10,000 units/day |

## FAQ
**Do I need a server for a Twitch bot?**
No for one streamer: a desktop app with EventSub WebSocket and a device-code token works. A server is needed for many channels (Conduits/webhooks) or to send with an app access token for the Chat Bot badge, since that needs the client secret.

**What does the Twitch API cost?**
Nothing; it is rate-limited, not billed. Read the Developer Agreement for rules on data use and branding.

**Why did my bot stop hearing chat?**
Usually a dropped socket without resubscribing, a missed `session_reconnect`, or an expired token. Log every close code and revocation message.

**Can I use IRC instead?**
IRC still works for reading and sending, but Twitch recommends EventSub + the Send Chat Message API, and the bot badge needs the API route.

**How much YouTube chat can I read?**
With 10,000 default units/day and 5 units per `streamList` call, a long stream for one user is fine; many users on one project need a quota increase through Google's audit form.

**Is TTS safe to offer?**
Only with filters: blocklist, length cap, cooldown, mod skip, and channel-point cost. Chat will test every gap.

**How do I sell a streamer tool?**
One-time Pro licence or theme packs work best for desktop tools; hosted bots justify a subscription. Free tiers win reviews from smaller streamers ([[Affiliate and Creator Partnerships]]).

**Will OBS cache my overlay?**
Yes; version the URL (`?v=3`) or use OBS's "Refresh cache of current page" button after updates.
**Extension or overlay?**
An OBS overlay is part of the video: every viewer sees it, nobody can click it. A Twitch Extension runs in each viewer's browser: interactive, per-viewer, but only on Twitch web/mobile and only after review.

**How do I test without going live?**
Use the Twitch CLI (`twitch event trigger channel.follow --transport=websocket` against its local mock server, from memory) or build a "simulate event" menu that feeds the same handlers.

**How do I support Kick and YouTube too?**
Abstract events into one internal shape (`{platform, type, user, amount, text}`) and keep platform adapters thin. Kick is covered in [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]].

---

## Unverified / changes fast
- Hourly token-validation requirement wording; device code flow details for public clients.
- Whether a desktop-only app can send with the badge without a backend holding the client secret.
- `liveChatMessages.insert` cost; YouTube OAuth scopes; Twitch CLI commands.
- The 100-chat-room limit (as of 2024-05).
- Helix points budget, chat message limits, EventSub WebSocket connection/subscription limits.
- Conduit endpoint shapes; Extension PubSub endpoint and JWT claims; logged-out opaque ID prefix; Bits revenue split; Twitch CLI mock commands.

## Real-world references
- [[Template - ASP.NET Core API]] — if the overlay server or bot backend moves to C#.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Firebot and other open-source streamer tools.
- [[Platform Policies and Guidelines Directory]] — Twitch Developer Agreement and YouTube API Services terms.
- [[Cookbook - TypeScript and Node Everyday Tasks]] — fetch, WebSocket and file patterns.
- Twitch device code flow: https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#device-code-grant-flow
- Twitch EventSub WebSocket guide: https://dev.twitch.tv/docs/eventsub/handling-websocket-events/
- Firebot (open-source desktop bot): https://github.com/crowbartools/Firebot

## Sources
- https://dev.twitch.tv/docs/chat/irc-migration/ — EventSub chat, scopes, `user:bot`/`channel:bot` (checked 2026-11).
- https://dev.twitch.tv/docs/chat/chatbot-guide/ — sample config scopes `user:bot user:read:chat user:write:chat`.
- https://dev.twitch.tv/docs/chat/authenticating/ — chat auth and badge rules (App Access Token).
- https://dev.twitch.tv/docs/authentication/scopes/ — scope list.
- https://dev.twitch.tv/docs/eventsub/handling-websocket-events/ — welcome, keepalive, reconnect.
- https://dev.twitch.tv/docs/eventsub/websocket-reference/ — WebSocket reference.
- https://dev.twitch.tv/docs/eventsub/eventsub-subscription-types/ — subscription types.
- https://dev.twitch.tv/docs/change-log/ — changes (pin parameter).
- https://discuss.dev.twitch.com/t/available-today-twitch-chat-on-eventsub-an-api-for-sending-chat-and-the-conduit-transport-method-for-eventsub/54596 — chat on EventSub launch.
- https://discuss.dev.twitch.com/t/how-to-send-message-with-eventsub/64483 and https://discuss.dev.twitch.com/t/sending-messages-as-a-bot/59637 — badge troubleshooting.
- https://developers.google.com/youtube/v3/live/docs/liveChatMessages/streamList — streamList, resume with `pageToken` (checked 2026-11).
- https://developers.google.com/youtube/v3/determine_quota_cost — 5 units, 10,000/day default.
- https://dev.twitch.tv/docs/eventsub/handling-conduit-events/ — conduits (from memory, not re-fetched 2026-12-01).
- https://dev.twitch.tv/docs/extensions/ — Extensions, EBS JWTs and PubSub (from memory).
- https://dev.twitch.tv/docs/api/guide/#twitch-rate-limits — Helix rate limits (from memory).
- https://github.com/twitchdev/twitch-cli — Twitch CLI for local EventSub testing.

## Related
- [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]] — the Kick version (OAuth, chat API, signed webhooks)
- [[Stream Deck and OBS Plugins Build Guide]] · [[Discord Bots Build Guide]] · [[Telegram and Slack Bots Build Guide]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] — OAuth flows
- [[Gaming Companion and Creator Economy Teardowns]] · [[Affiliate and Creator Partnerships]]
- [[Per-Game Profile Data Model and UI]]
- [[App Types Playbook MOC]]
