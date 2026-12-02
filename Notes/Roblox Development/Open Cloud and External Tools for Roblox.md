---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, luau, open-cloud, api, discord, automation]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Using Roblox Open Cloud from outside the game: API keys (scopes, experience and IP restrictions, 60-day auto-expiry, group keys), the data store, ordered data store, messaging and assets APIs, rate-limit headers and 429 handling, the shared DataStore budget, a live-config pattern, and a read-only Discord bot that shows game stats safely."
use-when: ["building a Discord bot or website that shows Roblox game stats or leaderboards", "editing DataStore data or promo codes from outside Roblox", "sending a message to all live servers from a script or dashboard", "uploading assets from a pipeline", "creating and securing an Open Cloud API key"]
stack: [roblox, luau, typescript]
level: intermediate
---

# Open Cloud and External Tools for Roblox

> [!summary] TL;DR
> - **Open Cloud** is Roblox's official web API (`https://apis.roblox.com/...`). Authenticate with an **API key** in the `x-api-key` header (or OAuth 2.0 when acting for other users).
> - Make **one key per tool**, with only the scopes it needs, restricted to specific experiences, IP-restricted where you have a fixed server IP (not in Roblox places), stored in a secrets manager. Keys auto-expire after **60 days unused**.
> - Useful APIs: **data stores** (standard + ordered, read/write/list), **messaging** (`POST /cloud/v2/universes/{universe}:publishMessage`, scope `universe-messaging-service:publish`), **assets** (upload), plus memory stores, places, user restrictions and Luau execution (some in beta).
> - **Game servers and Open Cloud share the DataStore budget.** A bot polling every second can throttle your game. Cache, poll slowly, and handle **HTTP 429** using `retry-after` or exponential backoff.
> - Safe Discord bot pattern: **read-only key** → server-side cache (60 s+) → slash command reads the cache. Writes (codes, config, bans) go through a separate key used only by trusted admins.

## Use this note when
- You want game data outside Roblox (Discord, website, dashboard, spreadsheet).
- You want to change live game state without publishing (codes, events, config).
- Read instead: [[Global Leaderboards with OrderedDataStore]] for the in-game side of boards; [[MemoryStore and MessagingService]] for in-game messaging limits; [[Admin, Moderation and Reporting Tools]] for bans; [[Template - Discord Bot]] for a full bot project; [[Places, Teleports and Server Management]] for updates.

## API keys

From the Creator Docs API keys page (checked 2026-11-28):

| Setting | What to do |
|---|---|
| Create | Creator Dashboard → *API Keys* → *Create API Key* → name → add APIs → pick operations |
| Scopes | Each operation needs a scope (e.g. `universe.memory-store:flush`). Add only those you use |
| Restrict by experience | Keep **on** and pick the experiences. Off = all your games and group games you can access, **including future ones** |
| IP restrictions | CIDR list (`203.0.113.10/32`). Use when your tool runs on a fixed IP. **Don't** IP-restrict keys used from Roblox places |
| Expiration | Optional; good for short-term keys. Long-lived automation needs a rotation process |
| Auto-expiry | A key **not used or updated for 60 days expires**. Reactivate by toggling *Enable Key* or editing a property |
| Statuses | Active, Disabled, Expired, Auto-Expired, Revoked, Moderated, User Moderated |
| Group resources | Personal keys reach everything your account can. For group automation, use a **dedicated alt account** that is only in that group with the minimum role, and create the key while logged into it. Group keys become Revoked if that account loses access → *Regenerate Key* |

Rules:
- One key per tool/use case, so you can revoke one without breaking others.
- Never hard-code keys. Use environment variables or a secrets manager outside Roblox, and the experience **Secrets Store** inside Roblox (`HttpService:GetSecret`).
- Treat a key like a password. If it shows up in a screenshot, chat log, Git history or AI prompt, rotate it.
- Write scopes are dangerous: a leaked data-store write key can wipe player data. Keep read and write keys separate.

**OAuth 2.0** is for apps acting on behalf of *other* Roblox users (e.g. a tool that lists the user's own experiences). Rate limits apply per access token. Most game-stat bots don't need it.

## The APIs you'll use most

Paths below are from the Creator Docs as checked 2026-11-28; several are marked **Beta** there. Always copy paths from the current reference rather than from tutorials.

| API | Endpoint (base `https://apis.roblox.com`) | Scope pattern | Use |
|---|---|---|---|
| Ordered data stores — list entries | `GET /cloud/v2/universes/{universe_id}/ordered-data-stores/{ordered_data_store_id}/scopes/{scope_id}/entries` (`maxPageSize`, `pageToken`, `orderBy`, `filter`) | `universe.ordered-data-store.scope.entry:read` | Leaderboards outside the game |
| Ordered data stores — create/get/update/increment/delete entry | Same base + `/entries/{entry_id}` (several Beta) | `...entry:write` etc. | Fixing a board, removing a banned player |
| Standard data stores | v2 data-store entry endpoints under `/cloud/v2/universes/{universe_id}/data-stores/...` — **check exact path** in the reference | `universe-datastores...` scopes as listed per operation | Support tools: read a player's profile, live config |
| Messaging | `POST /cloud/v2/universes/{universe}:publishMessage` body `{ "topic": "...", "message": "..." }` | `universe-messaging-service:publish` | Announcements, "reload config", kick a player everywhere |
| Assets | Assets API (upload, then poll the returned operation) — **check exact path** | asset read/write scopes | Upload images/models from a pipeline |
| Memory stores | Sorted maps, queues, flush (Beta) | `universe.memory-store...` | Live boards, queues |
| User restrictions | `PATCH /cloud/v2/universes/{universe_id}/user-restrictions/{user_id}?updateMask=gameJoinRestriction` (details below) | `universe.user-restriction:write` / `:read` | Moderation dashboards |
| Luau execution | `POST /cloud/v2/universes/{universe_id}/places/{place_id}[/versions/{version_id}]/luau-execution-session-tasks` (Stable, details below) | API key with the Luau execution permission | Tests, one-off migrations |

Messaging limits: topic **80 characters**, message **1,024 characters (1 KiB)** — same as in-game MessagingService ([[MemoryStore and MessagingService]]).

**Public, no-key endpoints** exist for some public info (e.g. a game's current player count via the games web API). They're not Open Cloud, have their own rate limits, and can change without notice — **unverified** stability; prefer them only for public numbers like CCU and visits.

## Rate limits

From the Open Cloud rate limits page (checked 2026-11-28):
- Each endpoint's reference page lists its **Limits**. Undocumented limits may also apply.
- Response headers: `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset` (seconds to reset).
- At 0 remaining you get **HTTP 429**. Use the `retry-after` header if present; otherwise exponential backoff.
- Limits are **shared across all API keys owned by the same user or group**, whatever their origin. Two bots with two keys from the same owner share one quota.
- OAuth limits are per access token.
- Calls from inside a game server via `HttpService` also count toward that server's **500 HTTP requests per minute** limit.

And from the DataStore limits page: **game servers and Open Cloud share the experience's DataStore budget.** Open Cloud needs its own limiter — e.g. a fixed delay of `60 / desiredRequestsPerMinute` seconds between calls, or a leaky bucket.

## Pattern: live config without publishing

An external tool writes one DataStore key; servers read it every minute. Use it for promo codes, event start/end times, feature flags, shop rotations.

In game (Luau):

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Ops/LiveConfig.luau
local DataStoreService = game:GetService("DataStoreService")
local MessagingService = game:GetService("MessagingService")

export type Config = {
	Version: number,
	EventActive: boolean,
	Codes: { [string]: { Expires: number, Gems: number } },
}

local DEFAULT: Config = { Version = 0, EventActive = false, Codes = {} }
local store = DataStoreService:GetDataStore("LiveConfig_v1")
local current: Config = DEFAULT
local listeners: { (Config) -> () } = {}

local LiveConfig = {}

local function validate(raw: unknown): Config?
	if typeof(raw) ~= "table" then return nil end
	local t = raw :: any
	if typeof(t.Version) ~= "number" or typeof(t.EventActive) ~= "boolean" or typeof(t.Codes) ~= "table" then
		return nil
	end
	local codes: { [string]: { Expires: number, Gems: number } } = {}
	for k, v in t.Codes do
		if typeof(k) == "string" and #k <= 32 and typeof(v) == "table"
			and typeof(v.Expires) == "number" and typeof(v.Gems) == "number"
			and v.Gems >= 0 and v.Gems <= 1000 then -- cap: a typo can't hand out a million gems
			codes[string.upper(k)] = { Expires = v.Expires, Gems = math.floor(v.Gems) }
		end
	end
	return { Version = t.Version, EventActive = t.EventActive, Codes = codes }
end

local function refresh()
	for attempt = 1, 3 do
		local ok, raw = pcall(function()
			return store:GetAsync("current")
		end)
		if ok then
			local cfg = validate(raw)
			if cfg and cfg.Version > current.Version then
				current = cfg
				for _, fn in listeners do task.spawn(fn, cfg) end
			end
			return
		end
		task.wait(2 ^ attempt + math.random())
	end
end

function LiveConfig.get(): Config
	return current
end

function LiveConfig.onChanged(fn: (Config) -> ())
	table.insert(listeners, fn)
end

-- Poll every 60 s, plus an instant refresh when an admin publishes "ConfigChanged".
task.spawn(function()
	while true do
		refresh()
		task.wait(60 + math.random() * 10)
	end
end)

task.spawn(function()
	local ok, err = pcall(function()
		MessagingService:SubscribeAsync("ConfigChanged", function()
			task.wait(math.random() * 5) -- spread the burst of reads across servers
			refresh()
		end)
	end)
	if not ok then warn("[LiveConfig] subscribe failed: " .. tostring(err)) end
end)

return LiveConfig
```

Budget: one `GetAsync` per server per minute is tiny compared with the read budget (`60 + 10 × players` per server for standard stores, per [[DataStores, Session Locking and ProfileStore]]). The admin tool writes the key with Open Cloud, then calls `publishMessage` with topic `ConfigChanged`.

## Discord bot that reads game stats safely

Goal: `/top` shows the top 10 of the all-time coins board; `/players` shows current players. Read-only, cached, no player data exposed beyond what's public in-game.

Key setup:
- Key name `discord-bot-readonly`, scope `universe.ordered-data-store.scope.entry:read` only, restricted to the one experience, IP-restricted to the bot host if it has a fixed IP.
- Stored as `ROBLOX_API_KEY` in the host's secrets; Discord token as `DISCORD_TOKEN`.

Not run — check before use. (TypeScript, Node 20+, discord.js v14 — versions **unverified** for late 2026; see [[Template - Discord Bot]].)

```ts
// src/robloxStats.ts — cached, rate-limited Open Cloud reads
const API = "https://apis.roblox.com";
const UNIVERSE_ID = process.env.ROBLOX_UNIVERSE_ID!;
const KEY = process.env.ROBLOX_API_KEY!;
const CACHE_MS = 90_000;            // never hit Roblox more than once per 90 s per board
const SCALE = 1e13;                 // must match the in-game log encoding

type Row = { rank: number; userId: number; score: number };
let cache: { at: number; rows: Row[] } | null = null;
let inFlight: Promise<Row[]> | null = null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getWithRetry(url: string, attempts = 4): Promise<any> {
  let delay = 1000;
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(url, { headers: { "x-api-key": KEY } });
    if (res.ok) return res.json();
    if (res.status === 429 || res.status >= 500) {
      const retryAfter = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : delay + Math.random() * 500);
      delay *= 2;
      continue;
    }
    throw new Error(`Open Cloud ${res.status}`); // 401/403: bad key or scope — don't retry
  }
  throw new Error("Open Cloud: retries exhausted");
}

async function fetchTop(): Promise<Row[]> {
  const url =
    `${API}/cloud/v2/universes/${UNIVERSE_ID}/ordered-data-stores/Coins_AllTime_v1/scopes/global/entries` +
    `?maxPageSize=10&orderBy=${encodeURIComponent("value desc")}`;
  const body = await getWithRetry(url);
  const entries: Array<{ id: string; value: number }> = body.orderedDataStoreEntries ?? [];
  return entries.map((e, i) => ({
    rank: i + 1,
    userId: Number(e.id),
    score: Math.pow(10, e.value / SCALE) - 1,
  }));
}

export async function topTen(): Promise<Row[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.rows;
  if (!inFlight) {
    inFlight = fetchTop()
      .then((rows) => { cache = { at: Date.now(), rows }; return rows; })
      .finally(() => { inFlight = null; });
  }
  try {
    return await inFlight;
  } catch {
    return cache?.rows ?? []; // serve stale data rather than failing the command
  }
}
```

```ts
// src/bot.ts — slash command handler (registration code omitted; see the Discord Bot template)
import { Client, GatewayIntentBits } from "discord.js";
import { topTen } from "./robloxStats";

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const fmt = (n: number) =>
  n >= 1e15 ? n.toExponential(2) : Math.round(n).toLocaleString("en-US");

client.on("interactionCreate", async (i) => {
  if (!i.isChatInputCommand() || i.commandName !== "top") return;
  await i.deferReply();
  const rows = await topTen();
  if (rows.length === 0) return i.editReply("Leaderboard is unavailable right now.");
  const lines = rows.map((r) => `${r.rank}. <user ${r.userId}> — ${fmt(r.score)} coins`);
  await i.editReply(lines.join("\n"));
});

client.login(process.env.DISCORD_TOKEN);
```

Notes:
- The response field name `orderedDataStoreEntries`, the `id`/`value` fields, the `orderBy` syntax and the scope id `global` are written from the v2 reference's shape — **verify against the live reference** before use.
- Usernames: resolve user ids through Roblox's public users API with caching, or store display names yourself — don't call it for every command.
- One cache shared by everyone: 1,000 `/top` commands still make one Open Cloud call per 90 s.
- Never add a write scope "for later". A separate admin tool with a separate key does writes, and only for people you trust.

### Posting from the game to Discord
Games sometimes post to Discord webhooks (purchases, reports, exploit flags). Discord has blocked or rate-limited requests coming from Roblox servers at times (**unverified** current state), and a webhook URL in a script is a secret anyone with Edit access can read. Better:
- Post to **your own small endpoint** (with a shared secret from the Secrets Store), which forwards to Discord with batching.
- Batch events (one message per minute with counts), never one per event.
- Never include other players' personal info; UserIds and usernames only, for moderation use.

## Roblox webhooks (Roblox → you)
Roblox can send webhook notifications to a URL you configure in the Creator Hub (for example right-to-erasure requests and some commerce/subscription events). Verify the signature header with your webhook secret before acting, respond fast, and process asynchronously. Exact event types, header name and signing details are **unverified** here — follow the Creator Docs webhooks page.

Handle **right-to-erasure** requests by deleting that user's keys from your DataStores (profile, board entries, logs) — Open Cloud data store delete endpoints make this scriptable.

## Worked example

Weekly event, run from a Discord admin command, no publish needed:

1. **Admin bot** (separate from the public bot), key `admin-config-writer` with data store write scope for the `LiveConfig_v1` store and `universe-messaging-service:publish`, restricted to the experience, IP-restricted to the bot host.
2. `/event start` → bot reads `current` config, increments `Version`, sets `EventActive = true`, adds code `WEEKEND50` with `Expires` = Sunday 23:59 UTC, writes it back.
3. Bot calls `publishMessage` with `{"topic":"ConfigChanged","message":"v42"}`.
4. Every server receives it, waits 0–5 s, re-reads the config, validates it (caps gems), and fires `onChanged` → event map unlocks, codes active. Servers that missed the message pick it up within ~70 s from polling.
5. **Audit:** the bot logs who ran the command and the diff to a private channel.
6. **Leaderboard post:** on Monday the public bot posts last week's top 10 from `Coins_W<week>` (ordered store read, cached).
7. **Budget check:** 50 servers × 1 read/min = 50 reads/min plus 50 burst reads on change — trivial against the shared budget.

## What great looks like

| Area | Quality bar |
|---|---|
| Keys | One key per tool, named after it; minimal scopes; experience-restricted; IP-restricted where possible; listed in a key register with owner, scopes and rotation date |
| Client code | One shared HTTP helper with a per-endpoint limiter, `retry-after` handling, backoff with jitter, no retry on 400/401/403/404, and structured logs (endpoint, status, duration — never the key) |
| Data safety | External writes to profiles only when the player is offline (or routed through the live server); every write validated in game; destructive scripts have a dry-run flag |
| Budget | External DataStore traffic under ~10% of the experience budget; caches in front of every public read |
| Audit | Every admin action (config change, ban, data edit) logged with who, when, before and after |
| Automation | CI publishes from a tagged commit, then runs Luau tests on that exact place version before restarting servers |

## Luau execution (run code on a place from CI)

The Luau execution API is listed as **Stable** in the Creator Docs (checked 2026-12-01). It runs a Luau script in a headless server session of a place version and returns output — useful for tests, migrations and checks after a publish.

| Step | Endpoint (base `https://apis.roblox.com`) |
|---|---|
| Create task on the current place | `POST /cloud/v2/universes/{universe_id}/places/{place_id}/luau-execution-session-tasks` |
| Create task on a specific version | `POST /cloud/v2/universes/{universe_id}/places/{place_id}/versions/{version_id}/luau-execution-session-tasks` |
| Poll | `GET /cloud/v2/universes/{universe_id}/places/{place_id}/versions/{version_id}/luau-execution-sessions/{session_id}/tasks/{task_id}` |
| Logs | `GET .../tasks/{task_id}/logs` |
| Large script input | `POST /cloud/v2/universes/{universe_id}/luau-execution-session-task-binary-inputs` |

The docs page didn't list timeouts, script-size limits or whether DataStore calls hit live data — assume they **do** touch the experience's real stores and run tests against a **test universe** (**unverified** limits).

## User restrictions (bans) from outside the game

From the Open Cloud `UserRestriction` reference (search summary, checked 2026-12-01):
- `PATCH /cloud/v2/universes/{universe_id}/user-restrictions/{user_id}?updateMask=gameJoinRestriction` (a place-level variant exists too). Scope `universe.user-restriction:write`; reads need `universe.user-restriction:read`.
- Body: `{ "gameJoinRestriction": { "active": true, "duration": "86400s", "privateReason": "...", "displayReason": "...", "excludeAltAccounts": false } }`. Omit `duration` for a permanent ban; `active: false` unbans.
- Rate limit listed as **10 requests per second per universe** for updates.
- `displayReason` is shown to the player; keep it short and factual. `privateReason` is for your team.
- The same restrictions are visible to the in-game Ban API (`Players:BanAsync`), so one system covers both ([[Admin, Moderation and Reporting Tools]]).

The body layout differed between language versions of the reference; test the request on a test universe first.

## Code: shared Open Cloud client (TypeScript)

One helper for every tool: limiter, retries, typed errors, no secrets in logs.

Not run — check before use. Node 20+ (built-in `fetch`).

```ts
// src/openCloud.ts
const API = "https://apis.roblox.com";

export class OpenCloudError extends Error {
  constructor(public status: number, public endpoint: string, body: string) {
    super(`Open Cloud ${status} on ${endpoint}: ${body.slice(0, 200)}`);
  }
}

// Simple token bucket per endpoint family.
class Bucket {
  private tokens: number;
  private last = Date.now();
  constructor(private ratePerSec: number, private burst: number) { this.tokens = burst; }
  async take(): Promise<void> {
    for (;;) {
      const now = Date.now();
      this.tokens = Math.min(this.burst, this.tokens + ((now - this.last) / 1000) * this.ratePerSec);
      this.last = now;
      if (this.tokens >= 1) { this.tokens -= 1; return; }
      await new Promise((r) => setTimeout(r, 1000 / this.ratePerSec));
    }
  }
}

const buckets: Record<string, Bucket> = {
  datastore: new Bucket(2, 5),     // keep well under the shared DataStore budget
  messaging: new Bucket(1, 3),
  restrictions: new Bucket(5, 5),  // documented 10/s; stay at half
  default: new Bucket(2, 5),
};

export async function oc<T>(
  family: keyof typeof buckets,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  apiKey = process.env.ROBLOX_API_KEY,
): Promise<T> {
  if (!apiKey) throw new Error("ROBLOX_API_KEY missing");
  let delay = 1000;
  for (let attempt = 1; attempt <= 5; attempt++) {
    await buckets[family].take();
    const started = Date.now();
    const res = await fetch(API + path, {
      method,
      headers: { "x-api-key": apiKey, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    console.log(JSON.stringify({ path: path.split("?")[0], method, status: res.status, ms: Date.now() - started }));
    if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;
    const text = await res.text();
    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get("retry-after"));
      await new Promise((r) => setTimeout(r, ra > 0 ? ra * 1000 : delay + Math.random() * 500));
      delay *= 2;
      continue;
    }
    throw new OpenCloudError(res.status, path, text); // 4xx other than 429: fix the request, don't retry
  }
  throw new Error(`Open Cloud retries exhausted: ${path}`);
}

// Example: ban for 1 day (check the body shape against the current reference)
export function banUser(universeId: string, userId: number, reason: string) {
  return oc("restrictions", "PATCH",
    `/cloud/v2/universes/${universeId}/user-restrictions/${userId}?updateMask=gameJoinRestriction`,
    { gameJoinRestriction: { active: true, duration: "86400s", privateReason: reason, displayReason: "Rule violation", excludeAltAccounts: false } });
}
```

## Second worked example: CI publish and smoke test (CLI)

A team wants "merge to `main` → build → publish to the **test** universe → run smoke tests in a real server → report". No Studio needed.

1. **Build:** `rojo build default.project.json -o build/place.rbxl`.
2. **Publish:** the long-standing place publishing endpoint `POST https://apis.roblox.com/universes/v1/{universeId}/places/{placeId}/versions?versionType=Published` with the `.rbxl` as the body (`content-type: application/octet-stream`) and a key with the place-publish scope. The response includes the new `versionNumber`. **Check** the current path and scope in the Places reference before use (v1 may have a v2 equivalent by now).
3. **Test:** create a Luau execution task on that version with a script that `require`s `ServerScriptService.Tests.RunAll` and returns a JSON summary; poll until done; fetch logs.
4. **Gate:** fail the CI job if any test failed or any `warn`/error appears in the logs.
5. **Promote:** a manual approval step repeats the publish to the **live** universe and then uses Server management in Creator Hub (restart outdated, delayed) — restarts stay a human step.

```bash
# ci/smoke.sh — sketch; Not run — check before use. Needs curl and jq.
set -euo pipefail
BASE=https://apis.roblox.com
VER=$(curl -fsS -X POST "$BASE/universes/v1/$UNIVERSE/places/$PLACE/versions?versionType=Published" \
  -H "x-api-key: $ROBLOX_API_KEY" -H "content-type: application/octet-stream" \
  --data-binary @build/place.rbxl | jq -r .versionNumber)
TASK=$(curl -fsS -X POST "$BASE/cloud/v2/universes/$UNIVERSE/places/$PLACE/versions/$VER/luau-execution-session-tasks" \
  -H "x-api-key: $ROBLOX_API_KEY" -H "content-type: application/json" \
  -d '{"script":"return require(game.ServerScriptService.Tests.RunAll)()"}' | jq -r .path)
for i in $(seq 1 60); do
  STATE=$(curl -fsS "$BASE/cloud/v2/$TASK" -H "x-api-key: $ROBLOX_API_KEY" | jq -r .state)
  [ "$STATE" = "COMPLETE" ] && break
  [ "$STATE" = "FAILED" ] && { echo "Luau task failed"; exit 1; }
  sleep 5
done
curl -fsS "$BASE/cloud/v2/$TASK/logs" -H "x-api-key: $ROBLOX_API_KEY" | jq .
```

The `script` field name, the `path` field and the `state` values are written from the API's general shape — **verify** against the Luau execution reference. CI setup and Rojo details: [[Studio Workflow, Tooling and Testing]].

## Common AI mistakes
- **Putting the API key in a Luau script or in client code.** Keys live in env vars outside Roblox and the Secrets Store inside it.
- **Using one all-scopes key** "for convenience". Separate keys by tool and by read/write.
- **Writing a player's profile from a bot while they're online.** The session-locked server overwrites it on next save; route changes through MessagingService to the live server, or wait until offline.
- **Retrying 401/403/404** in a loop. Those are configuration errors; fail fast.
- **Polling a DataStore-backed endpoint every few seconds** from a website. Cache for 60 s or more; budgets are shared with game servers.
- **Copying v1 paths from old tutorials** when a v2 resource exists. Check the reference page's status (Beta/Stable) and path.
- **Logging full request URLs with secrets** (some endpoints take tokens in query strings). Log the path without the query string.

## Checklist
- [ ] One key per tool; minimal scopes; restricted to the experience; IP-restricted when possible.
- [ ] Keys in a secrets manager / env vars; never in code, Git or prompts; rotation plan.
- [ ] Read and write keys separate; write tools limited to trusted admins and audited.
- [ ] Every external call handles 429 (`retry-after` or backoff) and 5xx; no retry on 401/403.
- [ ] Results cached; poll intervals ≥ 60 s for DataStore-backed data.
- [ ] Config written externally is **validated and capped** in game.
- [ ] No webhook URLs or keys in place scripts; use the Secrets Store and a proxy.
- [ ] Right-to-erasure handling covers every store with user data.

## Pitfalls
- **Restrict by experience turned off** → key works on all your current and future games. Turn it on.
- **Polling Open Cloud every few seconds** → shared budget eaten; in-game DataStore calls throttle. Cache.
- **Several keys to "get more quota"** → limits are shared per owner; it doesn't help.
- **Trusting external config blindly** → a typo grants 10^9 gems. Validate and cap.
- **IP-restricting a key used from a Roblox place** → it stops working. Don't.
- **Personal key for group automation** → a leak exposes everything your account touches. Use a dedicated alt with minimal group role.
- **Forgotten key auto-expires after 60 days** → nightly job breaks silently. Monitor key status or use it regularly.
- **Copying endpoint paths from old tutorials** (v1 vs v2) → 404s or deprecated calls. Use the current reference.

## FAQ

**Q: Can a Discord bot read a player's inventory?**
Technically yes with a data-store read key, but only show what players would see in-game, and think about privacy. Most bots should show public stats only.

**Q: Can I write to DataStores while players are online?**
Yes, but session-locked profiles will be overwritten by the game server on its next save. Edit profiles only when the player is offline, or send a message to the server that holds the session and let it apply the change.

**Q: How do I kick or ban a player from every server?**
`publishMessage` to a topic your servers listen to (`AdminKick` with a UserId); the server that has the player kicks them. For bans, use the Ban API from the game or Open Cloud ([[Admin, Moderation and Reporting Tools]]).

**Q: Is Open Cloud free?**
It's included for creators; usage is governed by rate limits and the shared budgets, not a price (**unverified** whether any paid tiers exist in late 2026).

**Q: Can I upload decals/models from a script?**
Yes, via the Assets API with the right scope; uploads still go through moderation, and you poll an operation for the result.

**Q: Do I need OAuth for my bot?**
No, unless it acts on behalf of other Roblox users' accounts.

**Q: How do I test without touching live data?**
Use a separate test experience with its own key, or a dedicated scope/store name prefix.

**Q: Where do I find my universe id?**
Creator Hub → your experience → the overview page/URL; in game, `game.GameId`.

## Unverified / changes fast
- Exact standard data store v2 and Assets API paths: **check the reference**; ordered data store v2 list path confirmed, several operations marked Beta (2026-11-28).
- Response field names in the bot example: **unverified**.
- Roblox webhooks event list, signature header and algorithm: **unverified**.
- User restrictions: path, scope, fields and 10 req/s from a search summary of the reference (2026-12-01); body layout differed between translated pages — test first.
- Luau execution: paths confirmed Stable (2026-12-01); timeouts, script-size limits, request/response field names (`script`, `path`, `state`) and DataStore behaviour **unverified**.
- Place publishing endpoint (`/universes/v1/.../versions?versionType=Published`) — from long-standing usage; check for a v2 replacement.
- Discord's treatment of requests from Roblox servers: **unverified**.
- discord.js and Node versions in late 2026: **unverified**.

## Real-world references
- Many games run Discord bots that post leaderboards and live player counts, and admin bots that push codes/events through a DataStore config key plus MessagingService — the pattern above.
- The Creator Docs include an Open Cloud guide for ordered data store leaderboards using the read/write entry scopes.

## Sources
- https://create.roblox.com/docs/cloud/auth/api-keys — key creation, scopes, experience/IP restrictions, 60-day auto-expiry, statuses, group-key advice, Secrets Store recommendation (checked 2026-11-28).
- https://create.roblox.com/docs/cloud/reference/rate-limits — `x-ratelimit-*` headers, 429 + `retry-after`, limits shared across an owner's keys, 500 HTTP requests/min per game server (checked 2026-11-28).
- https://create.roblox.com/docs/cloud/guides/usage-messaging — `POST /cloud/v2/universes/{universe}:publishMessage`, scope `universe-messaging-service:publish`, 80-char topic, 1 KiB message (checked 2026-11-28).
- https://create.roblox.com/docs/cloud/reference/OrderedDataStoreEntry — v2 ordered data store entry endpoints and read scope (seen via search 2026-11-28).
- https://create.roblox.com/docs/cloud/guides/data-stores — Open Cloud data stores guide, ordered leaderboard example scopes (seen via search 2026-11-28).
- https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits — shared game/Open Cloud budget and external limiter advice (checked 2026-11-28).
- https://create.roblox.com/docs/cloud/reference/features/luau-execution — Luau execution endpoints, Stable (checked 2026-12-01).
- https://create.roblox.com/docs/cloud/reference/UserRestriction — user restriction PATCH, scope, `gameJoinRestriction` fields, 10 req/s per universe (search summary, 2026-12-01).
- https://devforum.roblox.com/t/open-cloud-banning-api/4718688 — community example with `updateMask=gameJoinRestriction` (search result, 2026-12-01).

## Related
- [[Global Leaderboards with OrderedDataStore]]
- [[MemoryStore and MessagingService]]
- [[DataStores, Session Locking and ProfileStore]]
- [[Admin, Moderation and Reporting Tools]]
- [[Template - Discord Bot]]
- [[Places, Teleports and Server Management]]
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[Studio Workflow, Tooling and Testing]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- [[Discord Bot Architecture and Scaling]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Roblox Development MOC]]
