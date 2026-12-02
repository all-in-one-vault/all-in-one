---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, sharding, operations, sre, runbook, scaling, monitoring]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Operations runbook for Discord bots in thousands to a million servers: when sharding is required (2,500 guilds per shard), the shard formula and large-bot sharding rules (150,000+ guilds, multiples of the assigned shard number, the shard parameter on Get Current User Guilds), the 1,000-a-day IDENTIFY budget and max_concurrency buckets, clustering with discord-hybrid-sharding, rolling restarts, cache and memory tuning, REST rate-limit and invalid-request monitoring with Prometheus, gateway resume and close codes, incident playbooks, and cost estimates at 10k, 100k and 1M servers."
use-when: ["a Discord bot is approaching 2,500 servers and must shard", "planning clusters, restarts and deploys for a bot in tens of thousands of servers", "a bot's token was reset after too many IDENTIFYs, or it is hitting 429s or a Cloudflare ban", "setting up monitoring and alerts for shards, gateway and REST rate limits", "estimating hosting cost for 10k, 100k or 1M servers"]
stack: [discordjs, discord-hybrid-sharding, discordjs-ws, typescript, nodejs, prometheus, redis, postgres, docker]
level: advanced
verified: 2026-12-01
---

# Running a Large Sharded Discord Bot - Operations Runbook

> [!summary] TL;DR
> - **Hard rules (Discord docs, checked 2026-12-01):** sharding is **required at 2,500 guilds**, each shard handles **at most 2,500**; `shard_id = (guild_id >> 22) % num_shards`; **1,000 IDENTIFYs per 24 h** across all shards (RESUME doesn't count), and going over **terminates all sessions and resets the bot token**; IDENTIFY rate is `max_concurrency` per **5 s**, bucketed by `shard_id % max_concurrency`; **120 gateway sends per connection per 60 s**.
> - **Large bot sharding (150,000+ guilds):** Discord migrates you; shard count must be a **multiple of the number Discord gives** (otherwise close code **4010**); the daily session limit rises to `max(2000, guild_count / 1000 * 5)`; **Get Current User Guilds needs the `shard` parameter**.
> - **Topology ladder:** one process with internal shards (to ~10–25k guilds) → **clusters** (processes each owning a shard range, e.g. discord-hybrid-sharding) → separate gateway service + workers over a queue (hundreds of thousands of guilds and up).
> - **Protect the IDENTIFY budget:** never crash-loop a whole cluster; restart clusters one at a time; check `session_start_limit.remaining` before mass restarts; prefer RESUME (it's free).
> - **Watch four numbers:** shards not READY, REST 429s per minute (and global 429s), invalid requests per 10 minutes (limit **10,000** before a temporary Cloudflare ban), and heap/RSS per cluster.

## Use this note when
- Your bot is heading past 2,500 servers, or already runs many shards and you need procedures, not theory.
- Something went wrong at scale: token reset, 4010/4011, a 429 storm, memory climbing, shards stuck.

Read instead:
- Architecture decisions (gateway vs HTTP, schema, Redis, queue design) → [[Discord Bot Architecture and Scaling]]. This note is the operational follow-up.
- Getting verified, privileged intents at scale (the 10,000-user review from 2026-06-10) → [[Discord Bots Build Guide]] and [[Discord Bot Monetisation and Growth]].
- Generic incident process (severity, comms, postmortems) → [[Observability Logs Metrics Traces and Uptime]] and [[Backups and Disaster Recovery]].
- Dashboard implications (the `shard` parameter, `bot_guilds` table) → [[Discord Bot Web Dashboard with OAuth2 Build]].

Part of [[App Types Playbook MOC]].

---

## 1. When and how much to shard

| Guilds | Shards (typical) | Topology | Notes |
|---|---|---|---|
| < 2,500 | 1 (sharding optional) | One process | `shards: "auto"` costs nothing and makes the jump painless |
| 2,500–10,000 | Discord's recommendation from `GET /gateway/bot` (`shards`), usually ~1 per 1,000 guilds | One process, internal sharding | Sharding mandatory; close code **4011** if you don't |
| 10,000–50,000 | 10–50 | 2–8 clusters on one or two hosts | Startup time and blast radius drive the split, not CPU |
| 50,000–150,000 | 50–150 | Clusters across several hosts, Redis for shared state, REST proxy | Verification and intent approval long done |
| 150,000+ | Multiple of Discord's assigned number (large bot sharding) | Gateway service separate from workers, queue between | `max_concurrency` > 1 lets you identify many shards in parallel |
| ~1,000,000 | 1,000+ | Dedicated gateway fleet, stateless workers, external caches | Few bots ever reach this; plan with Discord's partner contacts |

Shard count choice:
- Use **Discord's recommended** count (`GET /gateway/bot`), round **up** to a convenient number (multiple of your shards-per-cluster, and of the large-bot multiple if you have one).
- Leave headroom: changing shard count means reconnecting every shard (a full IDENTIFY wave). Re-shard rarely, planned, with a budget check.
- Shards per cluster: 8–16 is common with discord.js; fewer means smaller blast radius and faster restarts, more means less memory overhead per guild.

---

## 2. Gateway numbers you plan around

All from the Discord gateway docs (docs.discord.com, fetched 2026-12-01), except where marked.

| Item | Value | Operational meaning |
|---|---|---|
| Guilds per shard | ≤ 2,500 | Above that Discord closes with 4011 |
| Shard formula | `(guild_id >> 22) % num_shards` | Lets any process compute which shard/cluster owns a guild (routing DMs, dashboard actions) |
| Daily IDENTIFY budget | 1,000 per 24 h (large bots: `max(2000, guilds/1000*5)`) | A 200-shard bot crash-looping five times burns it. Over budget: **all sessions terminated, token reset**, owner emailed |
| `session_start_limit` | `total`, `remaining`, `reset_after` (ms), `max_concurrency` | Read before deploys and in monitoring |
| IDENTIFY rate | `max_concurrency` per 5 s; bucket `shard_id % max_concurrency` | 100 shards at concurrency 1 = ~500 s minimum to start all; at 16, ~35 s |
| Sends | 120 per connection per 60 s | Presence updates, voice state updates and member requests count; over → disconnect, repeat offenders lose access |
| Request Guild Members (all) | 1 per guild per bot per 30 s (from 2025-10-01, per [[Discord Bot Architecture and Scaling]]) | Don't chunk all members on start |
| REST global | 50 requests/s per bot (interaction endpoints exempt) | Shared by **all** clusters; coordinate with a proxy |
| Invalid requests | 10,000 per 10 min per IP (401/403/429) | Temporary Cloudflare ban of the IP: every cluster behind it goes dark |
| Resume window | Sessions stay alive "a few minutes" after a non-1000/1001 close | A fast process restart can RESUME if the session info survives |
| Close 1000/1001 | Invalidate the session | Never close with these if you want to resume |

### Close codes (from the Opcodes and Status Codes page, memory; verify)

| Code | Meaning | Reconnect? | Action |
|---|---|---|---|
| 4000 | Unknown error | Yes | Resume |
| 4001 / 4002 | Unknown opcode / decode error (payload > 4096 bytes) | Yes | Bug in a custom gateway client; check payload sizes |
| 4003 / 4005 | Not authenticated / already authenticated | Yes | Client state bug |
| 4004 | Authentication failed | **No** | Token reset or wrong token: page someone |
| 4007 | Invalid seq | Yes | Re-IDENTIFY |
| 4008 | Rate limited (gateway sends) | Yes | Find who is spamming presence/voice/member requests |
| 4009 | Session timed out | Yes | Re-IDENTIFY; check event-loop stalls |
| 4010 | Invalid shard | **No** | Shard id ≥ count, or not a multiple under large bot sharding |
| 4011 | Sharding required | **No** | You passed 2,500 guilds on a shard: raise the count |
| 4012 | Invalid API version | **No** | Upgrade library |
| 4013 | Invalid intents | **No** | Bad bitfield |
| 4014 | Disallowed intents | **No** | Privileged intent not enabled/approved (common after crossing review thresholds) |

---

## 3. Planning tool: read the budget before you act

### scripts/gateway-plan.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict, Node 26 types); not run against Discord.
```ts
// Usage: DISCORD_TOKEN=... node scripts/gateway-plan.js [plannedShards] [shardsPerCluster]
interface GatewayBot {
  url: string;
  shards: number;
  session_start_limit: { total: number; remaining: number; reset_after: number; max_concurrency: number };
}

const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error("DISCORD_TOKEN missing");
const res = await fetch("https://discord.com/api/v10/gateway/bot", { headers: { Authorization: `Bot ${token}` } });
if (!res.ok) throw new Error(`GET /gateway/bot ${res.status}`);
const g = (await res.json()) as GatewayBot;
const planned = Number(process.argv[2] ?? g.shards);
const perCluster = Number(process.argv[3] ?? 16);
const { remaining, total, reset_after, max_concurrency } = g.session_start_limit;

const waves = Math.ceil(planned / max_concurrency);
const fullStartSeconds = waves * 5;
const clusters = Math.ceil(planned / perCluster);

console.table({
  recommendedShards: g.shards,
  plannedShards: planned,
  clusters,
  maxConcurrency: max_concurrency,
  identifyRemaining: `${remaining}/${total}`,
  budgetResetsIn: `${Math.round(reset_after / 60000)} min`,
  fullStartMinSeconds: fullStartSeconds,
  fullRestartsAffordable: Math.floor(remaining / planned),
});
if (planned < g.shards) console.warn("Planned shards below Discord's recommendation: expect 4011 as guilds grow.");
if (remaining < planned * 2) console.warn("Fewer than two full restarts of IDENTIFY budget left: do rolling restarts only, or wait for the reset.");
```

Run it before every deploy that restarts many clusters and before re-sharding. Export the same numbers as metrics (section 7).

---

## 4. Clustering with discord-hybrid-sharding

discord-hybrid-sharding runs N processes (clusters), each a discord.js `Client` that owns a slice of shards. It spawns clusters in a queue (respecting IDENTIFY pacing), respawns crashed ones with limits, and offers a rolling re-cluster for zero-downtime restarts.

### src/cluster.ts
Type-checked 2026-12-01 against discord-hybrid-sharding 3.0.1; not run against Discord.
```ts
import { ClusterManager, HeartbeatManager, ReClusterManager } from "discord-hybrid-sharding";

const manager = new ClusterManager(new URL("./bot.js", import.meta.url).pathname, {
  token: process.env.DISCORD_TOKEN,
  totalShards: Number(process.env.TOTAL_SHARDS) || "auto", // pin it in production; "auto" re-reads the recommendation
  shardsPerClusters: Number(process.env.SHARDS_PER_CLUSTER ?? 12),
  mode: "process",
  respawn: true,
  restarts: { max: 5, interval: 60 * 60 * 1000 }, // at most 5 respawns per hour per cluster: protects the IDENTIFY budget
});

manager.extend(
  new HeartbeatManager({ interval: 2_000, maxMissedHeartbeats: 5 }), // restart clusters whose event loop is frozen
  new ReClusterManager(),
);

manager.on("clusterCreate", (cluster) => {
  console.log(`[manager] cluster ${cluster.id} spawned`);
  cluster.on("death", () => console.error(`[manager] cluster ${cluster.id} died`));
});

await manager.spawn({ timeout: -1 });

/** Zero-downtime-ish restart: new cluster processes come up one by one before the old ones are killed. */
export async function rollingRestart(): Promise<void> {
  await manager.recluster?.start({ restartMode: "rolling" });
}

process.on("SIGUSR2", () => void rollingRestart()); // e.g. `kill -USR2 <pid>` from your deploy script
```

### src/bot.ts (one cluster)
Type-checked 2026-12-01 against discord.js 14.28.1, discord-hybrid-sharding 3.0.1 and prom-client 15.1.3; not run against Discord.
```ts
import { createServer } from "node:http";
import { ClusterClient, getInfo } from "discord-hybrid-sharding";
import { Client, Events, GatewayIntentBits, Options, RESTEvents } from "discord.js";
import { collectDefaultMetrics, Counter, Gauge, Registry } from "prom-client";

const info = getInfo();
const client = new Client({
  shards: info.SHARD_LIST,
  shardCount: info.TOTAL_SHARDS,
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages], // only what features need
  // Cache only what you read. Each entry here is memory multiplied by every guild in the cluster.
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 0,
    PresenceManager: 0,
    ReactionManager: 0,
    ReactionUserManager: 0,
    GuildEmojiManager: 0,
    GuildStickerManager: 0,
    GuildScheduledEventManager: 0,
    StageInstanceManager: 0,
    ThreadMemberManager: 0,
    GuildMemberManager: { maxSize: 200, keepOverLimit: (m) => m.id === m.client.user.id },
    UserManager: { maxSize: 5_000, keepOverLimit: (u) => u.id === u.client.user.id },
  }),
  sweepers: {
    ...Options.DefaultSweeperSettings,
    threads: { interval: 3_600, lifetime: 14_400 },
  },
});
const cluster = new ClusterClient(client);

// ---------- metrics ----------
const reg = new Registry();
reg.setDefaultLabels({ cluster: String(info.CLUSTER) });
collectDefaultMetrics({ register: reg }); // heap, RSS, event-loop lag, GC

const shardStatus = new Gauge({ name: "discord_shard_ready", help: "1 if the shard is READY", labelNames: ["shard"], registers: [reg] });
const shardPing = new Gauge({ name: "discord_shard_ping_ms", help: "Gateway heartbeat latency", labelNames: ["shard"], registers: [reg] });
const shardEvents = new Counter({ name: "discord_shard_events_total", help: "Shard lifecycle events", labelNames: ["event"], registers: [reg] });
const guilds = new Gauge({ name: "discord_guilds", help: "Guilds in this cluster", registers: [reg] });
const rateLimited = new Counter({ name: "discord_rest_rate_limited_total", help: "429s seen by discord.js REST", labelNames: ["route", "global"], registers: [reg] });
const invalidReqs = new Gauge({ name: "discord_invalid_requests_window", help: "Invalid requests in the current 10-minute window", registers: [reg] });

client.on(Events.ShardReady, (id) => { shardStatus.set({ shard: String(id) }, 1); shardEvents.inc({ event: "ready" }); });
client.on(Events.ShardResume, (id) => { shardStatus.set({ shard: String(id) }, 1); shardEvents.inc({ event: "resume" }); });
client.on(Events.ShardDisconnect, (_ev, id) => { shardStatus.set({ shard: String(id) }, 0); shardEvents.inc({ event: "disconnect" }); });
client.on(Events.ShardReconnecting, (id) => { shardStatus.set({ shard: String(id) }, 0); shardEvents.inc({ event: "reconnecting" }); });
client.on(Events.ShardError, (err, id) => { shardEvents.inc({ event: "error" }); console.error(`[shard ${id}]`, err.message); });

client.rest.on(RESTEvents.RateLimited, (rl) => rateLimited.inc({ route: rl.route, global: String(rl.global) }));
client.rest.on(RESTEvents.InvalidRequestWarning, (w) => invalidReqs.set(w.count)); // emitted at the configured threshold

setInterval(() => {
  guilds.set(client.guilds.cache.size);
  for (const [id, shard] of client.ws.shards) shardPing.set({ shard: String(id) }, shard.ping);
}, 15_000).unref();

const port = 9100 + info.CLUSTER; // one scrape target per cluster
createServer(async (req, res) => {
  if (req.url === "/metrics") {
    res.setHeader("Content-Type", reg.contentType);
    res.end(await reg.metrics());
  } else if (req.url === "/healthz") {
    const notReady = info.SHARD_LIST.filter((id) => client.ws.shards.get(id)?.status !== 0).length; // 0 = Ready
    res.statusCode = notReady === 0 ? 200 : 503;
    res.end(JSON.stringify({ cluster: info.CLUSTER, notReady }));
  } else {
    res.statusCode = 404;
    res.end();
  }
}).listen(port);

// ---------- graceful shutdown ----------
async function shutdown(signal: string): Promise<void> {
  console.log(`[cluster ${info.CLUSTER}] ${signal}: closing`);
  await client.destroy(); // closes with a resumable code in recent discord.js; sessions still need re-IDENTIFY in a new process
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));

client.once(Events.ClientReady, () => console.log(`[cluster ${info.CLUSTER}] ready: shards ${info.SHARD_LIST.join(",")}`));
void cluster; // keeps IPC alive; use cluster.broadcastEval for cross-cluster queries
await client.login(process.env.DISCORD_TOKEN);
```

Notes:
- `client.ws.shards.get(id)?.status` compares against discord.js's `Status.Ready` (0). Import `Status` from discord.js for readability.
- Set `rest: { invalidRequestWarningInterval: 500 }` in the client options so the warning fires every 500 invalid requests (the option exists in @discordjs/rest 2.6.3 with a default of 0, i.e. off; confirmed in its typings on 2026-12-01).
- `broadcastEval` (cross-cluster code execution) is convenient but slow and fragile at scale; prefer reading shared state from Redis/Postgres.

### Separate gateway service (very large bots)

At hundreds of thousands of guilds, many teams split the gateway from the logic:

```
Gateway service (@discordjs/ws WebSocketManager, or twilight-gateway in Rust)
   │  publishes dispatch events to a queue/stream (Redis Streams, NATS, RabbitMQ)
   ▼
Stateless workers (scale by CPU) ── REST proxy (one place to respect the 50/s global and per-route limits)
   │
   └─ shared cache (Redis) for guild/channel/role data the workers need
```

Benefits: deploying workers never touches gateway sessions (no IDENTIFY cost), workers scale horizontally, and @discordjs/ws exposes `retrieveSessionInfo` / `updateSessionInfo`, so a restarted gateway process can **RESUME** sessions it stored in Redis within the few-minute window. discord.js's `Client` doesn't expose those hooks, which is why this pattern uses `@discordjs/ws` directly. Costs: more moving parts, a cache you must keep consistent, and serialisation overhead. Don't do this below ~100k guilds unless deploys are already painful.

---

## 5. Restarts and deploys without burning IDENTIFYs

| Situation | Procedure |
|---|---|
| Code deploy (logic only) | **Rolling restart**: one cluster at a time, wait for all its shards READY (health check) before the next. Each cluster re-IDENTIFYs only its shards |
| Code deploy with split gateway | Restart workers only; gateway sessions untouched |
| Command definitions changed | Deploy code first (handles old and new), then bulk-PUT commands from CI, as in [[Discord Bot Architecture and Scaling]] section 5 |
| Re-shard (new total) | Run the budget script; `recluster.start({ restartMode: "rolling", totalShards })` during low traffic; pin the new number |
| Library upgrade | Canary: one cluster first for an hour, compare error rate, memory and 429s |
| Host reboot | Drain: rolling restart of clusters onto another host first, or accept a full IDENTIFY wave (check budget) |
| Crash loop | Respawn limits (`restarts.max`) stop it; alert at the first respawn, page at the limit |

Budget maths example: 120 shards, 1,000 IDENTIFYs/day. A full restart costs 120; a crash-looping cluster of 12 shards that restarts every minute burns ~720 in an hour. That's why respawn limits and heartbeat-based restarts (instead of blind restarts) matter.

---

## 6. Cache and memory tuning

| Lever | Typical saving | Risk |
|---|---|---|
| Drop intents you don't use (presences, typing, reactions, messages) | Largest: fewer events in, less cache | Features that needed them break; audit first |
| `MessageManager: 0` | Big for chatty servers | Message-based features must fetch |
| `PresenceManager: 0` + no `GuildPresences` intent | Big (presences are the heaviest event stream) | Status-based features gone |
| Member cache cap (200) | Big in large guilds | `guild.members.cache` incomplete: fetch members when needed, never rely on cache for checks |
| User cache cap | Medium | Same |
| Sweepers for threads, old messages | Steady-state memory | Sweep intervals too short cost CPU |
| No full member chunking on start | Faster startup, less memory, avoids the 30 s per-guild limit | Use `fetch` for specific members |
| Node heap flags (`--max-old-space-size`) per cluster | Avoids one cluster eating the host | Too low = OOM loops |

Memory per guild depends almost entirely on intents and cache settings. Rough planning numbers (**estimates, unverified**; measure your own with the default metrics): slash-only bot with `Guilds` intent and caps as above, **10–30 KB per guild**; with members and message caches, **100 KB–1 MB per guild** in active communities.

Leak hunting: watch `nodejs_heap_size_used_bytes` per cluster over days; take heap snapshots (`node --heapsnapshot-signal=SIGUSR1`) on one cluster; common culprits are collectors that never end, Maps keyed by message id, and listeners added per interaction.

---

## 7. Monitoring and alerts

| Metric | Source | Alert |
|---|---|---|
| Shards not READY | `discord_shard_ready == 0` | Warn > 5 min for any shard; page if > 10% of shards for 5 min |
| Shard reconnect rate | `discord_shard_events_total{event="reconnecting"}` | Spike across all clusters = Discord-side incident (check status page) vs one cluster = your host |
| Gateway ping | `discord_shard_ping_ms` | p95 > 500 ms for 10 min: event loop or network |
| Event-loop lag | `nodejs_eventloop_lag_seconds` (default metrics) | > 200 ms sustained: heartbeat misses and 4009s follow |
| REST 429s | `discord_rest_rate_limited_total` | Any `global="true"`: investigate now; per-route spikes: find the feature |
| Invalid requests | `discord_invalid_requests_window` + your own 401/403 counters | Warn at 2,000 per 10 min, page at 5,000 (the ban is at 10,000) |
| IDENTIFY budget | `session_start_limit.remaining` scraped every 10 min | Warn < 3× shard count; page < 1× shard count |
| Heap / RSS | default metrics | Warn at 80% of the cluster's limit |
| Interaction latency | Your router timing (first response) | p95 > 2 s: defers missing or DB slow (3 s hard limit) |
| Guild count | `discord_guilds` | Projection to the next shard boundary (2,500 per shard) |

Common sources of invalid requests: deleting already-deleted messages, editing messages in channels the bot lost access to, DMing users with closed DMs, retrying 403s. Fix the code path; don't just slow it down.

---

## 8. Incident playbooks

### A. "Bot offline everywhere"
1. Check Discord's status page and your `shard_ready` across clusters. All clusters reconnecting at once with no deploy → Discord-side; let libraries reconnect, **don't** restart everything (that burns IDENTIFYs for no gain).
2. If only your hosts: check `4004` in logs (token reset → see C), DNS/network, out-of-memory kills.
3. Post a status message in your support server; pin it.

### B. Cloudflare ban / everything returns 429 with HTML
1. Symptom: REST calls fail with 429 and `cf-` headers, or a Cloudflare HTML page; often after a burst of 401/403/429.
2. Stop the source: feature-flag off the code path that produced the invalid requests (check the invalid-request metric by route).
3. Bans are temporary (about an hour, community-reported, **unverified**). Moving IPs to escape is evasion; fix and wait.
4. Afterwards: add the alert at 2,000/10 min and make retries respect 403 (never retry a 403).

### C. Token reset after IDENTIFY overuse (or a leak)
1. Symptom: close code 4004 on every shard; email from Discord to the owner.
2. Reset is already done by Discord; generate/retrieve the new token in the portal, update the secret store, roll out.
3. Before starting: **why** did IDENTIFYs spike? Crash loop, a deploy without rolling restarts, a respawn without limits. Fix that first or it happens again tomorrow.
4. Start clusters one at a time with the budget script.

### D. 4011 Sharding required / 4010 Invalid shard
1. 4011: a shard passed 2,500 guilds. Raise total shards (budget check, rolling re-cluster).
2. 4010 under large bot sharding: total isn't a multiple of Discord's number; fix the total.

### E. 4014 Disallowed intents after growth
1. You crossed a privileged-intent threshold (100 servers for unverified bots; the 10,000-user review since 2026-06-10) or an approval lapsed (annual re-review).
2. Remove the intent from the identify payload immediately to get the bot online, disabling dependent features; then apply/renew in the portal. See [[Discord Bots Build Guide]].

### F. Memory climbing until OOM
1. Identify which cluster(s); compare guild counts (a hot cluster may own a few huge guilds).
2. Heap snapshot on one cluster; look for collectors, Maps, caches without caps.
3. Short-term: lower caps, restart that cluster (rolling); long-term: fix the leak, set `--max-old-space-size` so the OS doesn't kill neighbours.

### G. Bad deploy
1. Roll back the image tag with the same rolling procedure (don't stop-start everything).
2. If commands changed, re-PUT the previous command set from CI.
3. If a DB migration ran, follow its down-migration plan ([[Schema Design Indexes and Migrations]]).

### H. Discord API degradation (slow REST, delayed events)
1. Interactions may time out at 3 s: make sure handlers `deferReply` early.
2. Pause non-essential jobs (stats, feeds, mass role syncs) to cut REST load.
3. Don't retry aggressively; respect `retry-after`.

Write a short postmortem for A–H when users were affected (timeline, cause, fix, follow-ups), and update this runbook.

---

## 9. Costs at 10k, 100k and 1M servers

Estimates for a **slash-command-first bot with moderate features** (no music, no message-content features), 2026 VPS/cloud prices. All numbers are **estimates, unverified**; memory per guild dominates, and that depends on your intents and caches.

| Scale | Shards | Clusters / processes | RAM (bot) | Supporting services | Rough monthly cost |
|---|---|---|---|---|---|
| **10,000 servers** | ~10 | 1 process (internal sharding) | 0.5–2 GB | Postgres (small managed or same VPS), backups | **$10–60** (one 4–8 GB VPS, or VPS + small managed DB) |
| **100,000 servers** | ~100 | 8–12 clusters on 2–3 hosts | 8–30 GB total | Managed Postgres, Redis, metrics (Prometheus/Grafana), REST proxy | **$150–600** |
| **1,000,000 servers** | ~1,000 (large bot sharding) | Gateway fleet + 20–100 worker processes | 100–500 GB total | Postgres with replicas, Redis cluster, queue, observability stack, on-call | **$3,000–15,000+**, plus people time |

What changes cost the most:
- **Privileged intents** (members, presences, message content) multiply events and cache. A presence-heavy bot can need 5–10× the RAM above.
- **Music/voice** adds CPU and bandwidth per active player (see [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]]).
- **AI features** move cost to model APIs; budget per server ([[Discord AI Bots - LLM Chat, Memory, Moderation and Cost Control]]).
- **Image rendering** (rank cards) is CPU-bound; cache aggressively ([[Discord Levelling, XP and Leaderboards Build]]).

Revenue context: most large bots fund this with Premium Apps subscriptions, Patreon or votes-driven ads; see [[Discord Bot Monetisation and Growth]].

---

## What great looks like
- [ ] Shard count pinned, documented, above Discord's recommendation with headroom; re-sharding is a planned event.
- [ ] Respawn limits and heartbeat-based restarts; no unbounded crash loops.
- [ ] Rolling restarts are the only deploy path; a script checks the IDENTIFY budget first.
- [ ] Only needed intents; caches capped; memory per cluster flat over a week.
- [ ] Metrics for shards, ping, 429s, invalid requests, budget, heap, interaction latency; alerts wired to on-call.
- [ ] Runbooks A–H exist where on-call can find them; postmortems update them.
- [ ] One REST path (or proxy) so the 50/s global limit is respected across clusters.
- [ ] Dashboard and jobs use the `shard` parameter rule and the shard formula, never "list all guilds with the bot token".

---

## Worked example: growing a moderation bot from 2,000 to 40,000 servers

1. **2,000 servers:** one process, `shards: "auto"`. Add the metrics endpoint and budget script now, while it's calm.
2. **2,500 crossed:** Discord recommends 3 shards; pin 4. Restart once during low traffic (4 IDENTIFYs).
3. **10,000:** 12 shards pinned, still one process at ~1.2 GB. Startup takes ~60 s (12 waves of 5 s). Deploys are full restarts: 12 IDENTIFYs each, fine.
4. **20,000:** memory 2.5 GB, deploys cause 60 s outages users notice. Move to discord-hybrid-sharding: 24 shards, 2 clusters of 12, rolling restarts. Redis added for cooldowns and the raid detector shared across clusters.
5. **40,000:** 48 shards, 4 clusters on 2 hosts. Alerts: shard not ready > 5 min, global 429, invalid requests > 2,000/10 min. Monthly: two 8 GB VPSs + managed Postgres + small Redis.
6. **Incident:** a feature retried 403s when deleting messages in channels the bot lost access to; invalid requests hit 6,000 in 10 minutes and paged. Feature flag off, fix "never retry 403", postmortem written.

## Second worked example: a utility bot built HTTP-first (interactions only)

A different architecture changes the runbook:
- A slash-only bot can use the **HTTP interactions endpoint** with no gateway at all: no shards, no IDENTIFY budget, no session resumes ([[Discord Bot Architecture and Scaling]] section 2).
- Scale = web scale: stateless handlers behind a load balancer or serverless functions; Ed25519 verification on every request.
- Monitoring focuses on interaction latency (3 s rule), REST 429s and cold starts.
- The moment you need events (joins, messages, audit log), add a **small gateway service** with only those intents that writes to a queue: the gateway part of this runbook then applies only to that service.

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `process.on('exit', restart)` loops or PM2 `autorestart` without limits | Crash loops burn the IDENTIFY budget and get the token reset | Respawn limits, backoff, alerts |
| Restarting every cluster at once on each deploy | Full IDENTIFY wave every deploy; long outages | Rolling restarts |
| Using `ShardingManager` per shard (one process per shard) for big bots | Huge memory overhead | Clusters with several shards each |
| `fetchAllMembers` / chunking every guild on start | Slow startup, memory, and the 30 s per-guild member-request limit | Fetch members on demand |
| `client.guilds.cache.size` as total guild count in a sharded bot | Only that cluster's guilds | Sum via `broadcastEval` or metrics |
| Listing all bot guilds via `GET /users/@me/guilds` | Pagination and the `shard` parameter requirement for large bots | Maintain a `bot_guilds` table from events |
| Retrying 401/403 | Feeds the invalid-request counter toward a Cloudflare ban | Never retry them; fix permissions/code |
| Closing the gateway with code 1000 on deploy | Session invalidated, no resume | Let the library close with a resumable code |
| Ignoring `retry-after` on 429 | Escalates to global limits | Respect it; let the library queue |

---

## FAQ

**How many shards per cluster?** 8–16 is a common discord.js range. Fewer shards per cluster = smaller blast radius and faster restarts; more = less overhead. Measure memory per shard and restart time.

**Can I resume sessions across a deploy?** With a split gateway on @discordjs/ws, yes (persist session info, restart within minutes). With discord.js `Client` clusters, a new process re-IDENTIFYs.

**Does max_concurrency increase on its own?** It's set by Discord; large bots get higher values with large bot sharding. Read it from `GET /gateway/bot`.

**When do I need a REST proxy?** When several processes share the 50/s global limit and you see global 429s, or when you want one place to log and throttle. Open-source proxies exist (for example Nirn Proxy); check maintenance status before adopting (**unverified** current state).

**Python?** discord.py's `AutoShardedBot` covers internal sharding; for clusters, run several processes with `shard_ids=[...]` and `shard_count=N` and coordinate via Redis. The rules in sections 2, 5 and 7 are library-independent.

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| Shard count "auto" changes after growth, causing an unplanned full re-IDENTIFY | Pin `TOTAL_SHARDS`; change it deliberately |
| Two deploy systems start the same clusters (blue/green overlap) | Same shard ids connected twice → constant session invalidation; ensure old processes stop first or use rolling recluster |
| Metrics port collision | Port per cluster (`9100 + cluster id`) |
| Health check marks a cluster dead while it's still identifying | Allow startup grace = waves × 5 s + margin |
| Time drift on hosts | Rate-limit maths and logs go wrong; run NTP |
| A few huge guilds on one cluster | Expected (shard by guild id); watch per-cluster memory, cap member caches |

## Unverified / changes fast
- Close-code table and Cloudflare ban duration: from memory/community knowledge; **verify**.
- Memory-per-guild and cost figures are estimates.
- discord-hybrid-sharding 3.0.1, prom-client 15.1.3, @discordjs/ws 1.2.3 were npm `latest` on 2026-12-01; option names can change in majors.
- Large bot sharding thresholds and formulas are as on the gateway docs page fetched 2026-12-01.

## Real-world references
- **Dank Memer, MEE6, Carl-bot, Mudae:** bots in the hundreds of thousands to millions of servers have publicly discussed clustered gateways, Redis-backed state and separate gateway services (talks and blog posts; details vary).
- **discord-hybrid-sharding** (npm): the common discord.js clustering library.
- **twilight** (Rust) and **@discordjs/ws**: libraries designed for standalone gateway services.
- Discord's own docs on sharding and large bot sharding.

## Sources
- Discord Gateway docs (docs.discord.com/developers/events/gateway, fetched 2026-12-01): shard formula, 2,500 guilds rule, large bot sharding (150,000+ guilds, multiples, 4010, session limit `max(2000, guilds/1000*5)`, `shard` parameter), session_start_limit fields, 1,000 IDENTIFY/24 h and token reset, `max_concurrency` buckets per 5 s, 120 sends per 60 s, resume rules, 1000/1001 invalidating sessions.
- [[Discord Bot Architecture and Scaling]] (checked 2026-11-30): REST 50/s global, 10,000 invalid requests per 10 min, Request Guild Members rate limit, the 2026-09-15 `shard` parameter changelog.
- npm registry 2026-12-01: discord.js 14.28.1, discord-hybrid-sharding 3.0.1, prom-client 15.1.3, @discordjs/ws 1.2.3 (typings confirm `retrieveSessionInfo` / `updateSessionInfo`), @discordjs/rest 2.6.3 (`RESTEvents.RateLimited`, `InvalidRequestWarning`).

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bots Build Guide]] · [[Discord Bot Web Dashboard with OAuth2 Build]]
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Monetisation and Growth]] · [[Testing Discord Bots]]
- [[Observability Logs Metrics Traces and Uptime]] · [[Backups and Disaster Recovery]] · [[Deploying Backends Docker PaaS and VPS]] · [[Caching and Scaling Just Enough]]
- [[App Types Playbook MOC]]
