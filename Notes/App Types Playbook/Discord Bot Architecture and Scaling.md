---
created: 2026-11-30
updated: 2026-12-01
tags: [software, app-types, discord, architecture, scaling, backend]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "How to engineer a Discord bot that survives growth: gateway vs HTTP interactions, project layout and command registry, caching and memory, sharding and clustering, rate limits, queues, Postgres schema with indexes, Redis, hosting costs, observability, graceful restarts and zero-downtime command deploys (checked 2026-11-30)."
use-when: ["choosing between a gateway bot and an HTTP-interactions bot", "structuring a bot codebase that will grow past a few commands", "planning sharding, clustering or multiple processes", "designing the database schema for settings, levels and economy", "picking hosting and estimating cost", "deploying bot updates and new commands without downtime"]
stack: [discordjs, typescript, nodejs, postgres, redis, docker, discord-py, jda, serenity, discord-net]
level: advanced
verified: 2026-11-30
---

# Discord Bot Architecture and Scaling

> [!summary] TL;DR
> - **Two ways to receive interactions, mutually exclusive:** the **gateway** (WebSocket, default) or **HTTP** (Discord POSTs to your Interactions Endpoint URL, signed with Ed25519). Slash-only bots can be HTTP-only and serverless; anything that reacts to *events* (joins, messages, audit log, voice) needs the gateway. Many large bots run **both**: gateway for events, HTTP for interactions.
> - **Hard numbers (docs, 2026-11-30):** 3 s to send the first response, interaction token valid 15 min; **50 requests/s global** REST limit (interaction endpoints exempt); **10,000 invalid requests (401/403/429) per 10 min per IP** = temporary Cloudflare ban; **2,500 guilds per shard** max, sharding required at 2,500+; **1,000 IDENTIFYs per 24 h** (exceeding it resets your token); **120 gateway sends per 60 s** per connection.
> - **Structure:** commands/components/events as one file each, registered through a typed registry and one central router with error handling, cooldowns and timing. Register commands with a bulk `PUT` from CI, never on every boot.
> - **Memory is mostly cache.** Turn off what you don't read (messages, presences, reactions), cap member caches, and use intents you actually need. A slash-only bot with `Guilds` only runs in ~100–200 MB for thousands of servers (estimate, **unverified**).
> - **Data:** Postgres from day one if you'll ever run more than one process; composite primary keys `(guild_id, user_id)`, indexes for every leaderboard, atomic `UPDATE ... WHERE balance >= x` for money. Redis only when you have several processes that must share cooldowns, rate counters or caches.
> - **Scale ladder:** 1 process → internal sharding (one process, many shards, ~2,500–25,000 guilds) → clustering (several processes, each with a shard range) → separate gateway/worker services with a queue (large bots).

## Use this note when
- You're past "it works on my PC" and want a bot that keeps running, deploys cleanly and doesn't fall over at 2,500 servers.
- You're choosing gateway vs HTTP, library, database, hosting.
- You're designing tables for guild settings, levels or an economy.

Read instead:
- First bot, intents basics, verification rules → [[Discord Bots Build Guide]].
- Copy-paste starter → [[Template - Discord Bot]].
- Full feature-rich build (moderation, levels, economy, tickets, dashboard) → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
- Tokens, permissions, abuse, privacy law → [[Discord Bot Security, Permissions and Abuse Prevention]].
- Embedded web apps in Discord and user-installed apps → [[Discord Activities, User Apps and the Embedded App SDK]].

Part of [[App Types Playbook MOC]].

---

## 1. The platform in 2026: what changed that affects architecture

Checked against the Discord developer changelog on 2026-11-30. Items marked with a date are the changelog date.

| Change | Date | Architectural impact |
|---|---|---|
| **Components V2** (Container, Section, Text Display, Media Gallery, Separator, File, Thumbnail) via message flag `IS_COMPONENTS_V2` (`1 << 15`) | 2025-04-22; limit raised to 40 components 2025-04-29 | Rich cards without embeds. Once set, a message can't drop the flag; `content`, `embeds`, `poll`, `stickers` stop working on it |
| **Modal components**: Label, string/user/role/channel selects, Text Display, File Upload in modals; Radio Group, Checkbox Group, Checkbox | 2025-08-25, 2025-09-10, 2025-10-15, 2026-02-12 | Real forms inside Discord. Action Rows holding Text Inputs in modals are deprecated: wrap inputs in a **Label** |
| **Rate limit on Request Guild Members** (all-members request: 1 per guild per bot per 30 s) | rollout from 2025-10-01 | Don't "chunk" big guilds on every start; fetch members lazily |
| **Apps can no longer create guilds** (`POST /guilds`) | announced 2025-04-15, removed 2025-07-28 | Test servers must be made by hand |
| **Non-E2EE voice removed**: only DAVE (end-to-end encrypted) calls from 2026-03-01 | announced 2025-09-02 | Music/voice bots need a library with DAVE support or they can't join |
| **Permission splits**: `PIN_MESSAGES`, `BYPASS_SLOWMODE`, `CREATE_GUILD_EXPRESSIONS`, `CREATE_EVENTS` required | effective 2026-02-23 | Bots that pin, create emoji/stickers or events must request the new bits |
| **Context menu commands**: limit raised from 5 to 15 per type | 2026-03-03 | More room for "Apps → Report message" style actions |
| **Search Guild Messages** endpoint | 2026-03-19 | Needs `READ_MESSAGE_HISTORY` + the privileged `MESSAGE_CONTENT` intent |
| **Privileged intent review**: 10,000 unique users trigger, annual re-review, separate from App Verification | 2026-06-10 | See [[Discord Bots Build Guide]] and the security note |
| **Upload limit 10 → 20 MiB** for users, bots, webhooks, interaction responses | 2026-09-03 | Bigger exports/attachments allowed |
| **`shard` param required** on Get Current User Guilds for large-bot-sharding apps | 2026-09-15 | Large bots must pass `shard` or get 400 |
| **Slash command improvements**: multiline string options, fuzzy autocomplete | 2026-09-11 | Fewer modals needed for long text |
| **Member/role permission endpoints** (guild and channel, with implicit masking) | 2026-10-30 | The dashboard can ask Discord "can this user manage this channel?" instead of computing it |
| **Channel obfuscation live for all bots** | 2026-11-16 | Channels the bot can't `VIEW_CHANNEL` arrive with name `___hidden___` and flag `CHANNEL_OBFUSCATED` (`1 << 17`) over the gateway, and are **omitted** from `GET /guilds/{id}/channels`. Don't build features that list or audit channels the bot can't see |

Older but still shaping designs: user-installable apps GA (2024-06-27), application emojis (up to 2,000 per app, 2024-07-18), Activities GA (2024-09-26), Soundboard API (2024-09-20), `LAUNCH_ACTIVITY` callback and Entry Point commands (2024-08-26), the entitlement migration (completed 2024-11), Social SDK (launched 2025-03-17, communication features GA 2025-08-13).

---

## 2. Gateway vs HTTP interactions

### How each works
- **Gateway:** your process holds a WebSocket per shard. Discord pushes `INTERACTION_CREATE` plus every event your intents subscribe to. You reply over REST (`POST /interactions/{id}/{token}/callback`).
- **HTTP (outgoing webhook):** you set an **Interactions Endpoint URL** in the portal. Discord POSTs each interaction to it with `X-Signature-Ed25519` and `X-Signature-Timestamp`. You verify the signature over `timestamp + raw body` with the app's public key, reply `401` if invalid, and return the response **in the HTTP response body** (or `202`/defer and follow up later). Discord sends `type: 1` PINGs that you answer with `{ "type": 1 }`, and it **deliberately sends bad signatures** as a routine check: if you accept them, Discord removes your endpoint URL and emails you.
- The docs call the two "mutually-exclusive ways" to receive interactions. With an endpoint URL set, interactions stop arriving over the gateway, but **all other gateway events still arrive** if you also connect.

### Decision guide

| Your bot... | Choose |
|---|---|
| Only has slash/context commands, buttons, modals (dice, lookups, AI answers, utilities) | **HTTP only.** Serverless (Cloudflare Workers, Vercel, Lambda) or one small container. No 24/7 socket, scales to zero, no sharding ever |
| Reacts to joins/leaves, messages (XP, automod), reactions, voice state, audit log | **Gateway** (you need the events) |
| Large bot with heavy command traffic and event features | **Hybrid:** gateway processes consume events; interactions go to a stateless HTTP service behind a load balancer, deployable without dropping connections |
| Plays audio in voice | **Gateway** + voice connection with DAVE support |
| User-installed app (works in any server/DM without being added) | Either; HTTP is natural since there are no server events to listen to |

### Trade-offs

| | Gateway | HTTP |
|---|---|---|
| Hosting | Always-on process | Any HTTPS endpoint; serverless OK |
| Deploy | Restart drops the socket for seconds; resume works only for the same session | Rolling deploys behind a load balancer, zero downtime |
| Cache | Library keeps guilds/channels/roles in memory | No cache: everything you need is in the interaction payload (`member`, `app_permissions`, resolved users/roles/channels) or a REST call |
| Events | All subscribed events | Interactions only (plus optional **webhook events** such as `APPLICATION_AUTHORIZED`, `ENTITLEMENT_CREATE` on a separate URL) |
| 3-second rule | Same | Same, plus cold-start risk on serverless: return a deferred response (type 5) first, then finish |
| Global rate limit | Interaction callbacks are exempt from the 50/s global limit | Same |

> [!tip] Serverless cold starts
> On a cold start, verify the signature and return `{"type":5}` (deferred) **inside the HTTP response** straight away. Then do the slow work (in a Worker use `ctx.waitUntil()`; elsewhere hand it to a queue) and `PATCH /webhooks/{app_id}/{token}/messages/@original`. You have 15 minutes.

### Minimal HTTP interaction verifier (Node, no library)

Ran locally on Node 26.13.1 (2026-11-30) against a generated Ed25519 key pair: a valid signature passes, a tampered body and a 1,000-second-old timestamp fail. Not run against Discord itself.
```ts
import { createPublicKey, verify } from "node:crypto";

// Discord gives a 32-byte hex public key. Node needs it wrapped in an SPKI DER header for Ed25519.
const DER_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const publicKey = createPublicKey({
  key: Buffer.concat([DER_PREFIX, Buffer.from(process.env.DISCORD_PUBLIC_KEY!, "hex")]),
  format: "der",
  type: "spki",
});

export function isValidDiscordRequest(rawBody: Buffer, signatureHex: string, timestamp: string): boolean {
  if (!/^[0-9a-f]{128}$/i.test(signatureHex)) return false;
  // Optional freshness check: reject timestamps older than ~5 minutes to blunt replays.
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  return verify(null, Buffer.concat([Buffer.from(timestamp), rawBody]), publicKey, Buffer.from(signatureHex, "hex"));
}
```
Verify against the **raw bytes**, before any JSON parsing or body middleware touches them. Library equivalents: `discord-interactions` 4.4.0 (`verifyKey`, async), PyNaCl in Python, Tink in Java. More in [[Discord Bot Security, Permissions and Abuse Prevention]].

---

## 3. Library choice (versions checked on registries 2026-11-30)

| Language | Library | Latest stable | Components V2 | Notes |
|---|---|---|---|---|
| TypeScript/JS | **discord.js** | 14.28.1 (npm `latest`; v15 only as `dev` tags) | Yes (builders `ContainerBuilder`, `SectionBuilder`, `TextDisplayBuilder`... in `@discordjs/builders` 1.15.0; `MessageFlags.IsComponentsV2`) | Biggest ecosystem. `@discordjs/core` 2.7.0 + `@discordjs/ws` 2.0.4 + `@discordjs/rest` 2.6.3 for cache-less/microservice designs |
| TypeScript | **Sapphire** framework | 5.5.1 | Via discord.js | Opinionated command/listener/precondition framework on discord.js |
| TypeScript (NestJS) | **Necord** | 7.1.1 | Via discord.js | Decorators + DI for Nest apps |
| TypeScript/Deno/Bun | **Discordeno** | 21.0.0 (published 2026-11-30) | **unverified** | Built for scale: stateless, pluggable cache, separate REST/gateway processes |
| Python | **discord.py** | 2.7.1 (2026-03-03) | Yes since 2.6 (`ui.LayoutView`, `ui.Container`) | Forks: py-cord 2.8.1, nextcord 3.2.0, disnake 2.12.2; hikari 2.7.0 is a separate design |
| Java/Kotlin | **JDA** | 6.7.0 (Maven Central metadata, updated 2026-09-20) | Yes since 6.x (`useComponentsV2()`) | jda-ktx for Kotlin |
| Rust | **Serenity** | 0.12.5 (2025-12-20) | **unverified** in 0.12 | **poise** 0.7.1 for commands; **twilight** 0.18.0 (2026-11-01) is the modular, scale-oriented option |
| C# | **Discord.Net** | 3.20.2 (2026-10-08) | Yes (`ComponentBuilderV2`) | `InteractionService` for attribute modules |
| C# | **DSharpPlus** | 5.0.0 on NuGet | **unverified** | v5 is a large rewrite of v4 |
| C# | **NetCord** | 1.0.0-beta.30 | **unverified** | Still pre-1.0 |

Pick by language first. For "scale-native" designs (separate gateway and REST workers, shared cache in Redis) look at Discordeno, twilight or `@discordjs/core` + `@discordjs/ws`.

---

## 4. Project structure

One file per command, component handler and event; a registry that loads them; one router that wraps everything.

```text
bot/
  src/
    index.ts              # client, intents, cache limits, shutdown
    env.ts                # zod-validated env (fail fast)
    logger.ts             # JSON logs
    core/
      types.ts            # Command, ComponentHandler interfaces
      router.ts           # interaction routing + try/catch + cooldown + timing
      custom-id.ts        # "prefix:arg1:arg2" encode/decode (max 100 chars)
      cooldown.ts         # in-memory now, Redis later
    commands/             # one file per slash command, index.ts lists them
    components/           # buttons/selects/modals by customId prefix
    events/               # gateway event listeners
    services/             # business logic (economy, levels, settings) — no discord.js types here ideally
    lib/                  # pure functions (formulas, validation) — unit-tested
    db/schema.ts          # Drizzle or Prisma schema
    deploy-commands.ts    # bulk PUT of command JSON (CI step)
  drizzle/                # generated SQL migrations
  test/ or *.test.ts
```

Rules that keep it maintainable:
1. **Commands don't talk to the database directly** — they call services. Services take plain IDs, so the same logic can serve a dashboard or HTTP worker.
2. **Pure logic in `lib/`** (XP curve, validation, hierarchy checks) so it's unit-testable without Discord.
3. **customId carries routing, not trust.** `br:<roleId>` routes the click; the handler still checks the DB allow-list.
4. **One router** catches every error, replies ephemerally, logs with context, measures latency, and applies cooldowns. No command has its own try/catch boilerplate.
5. **Static registry beats filesystem scanning** in TypeScript ESM: `commands/index.ts` imports and lists each command. Type-safe, bundler-friendly, no dynamic `import()` surprises.

### Registry and router shape

Not run — check before use (the full, type-checked version is in [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]).
```ts
// core/types.ts
export interface Command {
  data: { name: string; toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody };
  cooldownSeconds?: number;
  execute(i: ChatInputCommandInteraction<"cached">): Promise<void>;
  autocomplete?(i: AutocompleteInteraction<"cached">): Promise<void>;
}

// commands/index.ts
export const commands: Command[] = [config, mod, rank, leaderboard, daily, pay];
export const commandMap = new Map(commands.map((c) => [c.data.name, c]));

// events: one listener, never `await` in the emitter
client.on(Events.InteractionCreate, (i) => void routeInteraction(i));
```

### Event handling rules
- **Never block the event loop.** No sync file I/O, no CPU-heavy image rendering inline: move rank-card rendering to a worker thread or a queue.
- **Fire-and-forget with a catch.** `client.on(Event, (x) => void handler(x).catch(log))`. An unhandled rejection in one guild must not crash the process.
- **Idempotency.** Gateway events can be replayed after a resume; interactions can be retried by users. Key writes on `interaction.id` or a natural key with a unique index (see the economy ledger below).
- **`GuildDelete` also fires on outages** with `guild.available === false`. Only delete data on a real removal.

---

## 5. Commands: registration and zero-downtime deploys

- **Bulk overwrite** (`PUT /applications/{id}/commands` or the guild variant) replaces the whole set. Commands that already exist don't count against the **200 creates per day per guild** limit; brand-new ones do.
- **Guild commands update instantly.** For global ones Discord gives no propagation time in the docs; if a user runs a stale version, Discord rejects it and reloads the client's command list.
- Limits (docs 2026-11-30): **100** global `CHAT_INPUT`, **15** `USER`, **15** `MESSAGE`, **1** `PRIMARY_ENTRY_POINT` per app; 25 options per command; 25 choices per option; names 1–32 chars; description 1–100; **8,000 characters** total across a command's names, descriptions and values; subcommand groups nest only one level.

### Zero-downtime command deploy order
1. **Additive first.** Deploy bot code that understands both the old and new command shapes (e.g. accept the old option name *and* the new one).
2. Run `deploy-commands` (bulk PUT) from CI after the new code is live.
3. Remove old-shape handling in a later release.
4. **Removing a command:** deploy code that answers it with "This command was removed" first, then PUT without it. Users with stale clients get a polite reply instead of "The application did not respond".
5. Hash the command JSON in CI and **skip the PUT if unchanged**; never PUT on every process start (100 shards × restart = rate-limit pain).

### Zero-downtime code deploys
- **HTTP bots:** normal rolling deploy (two replicas, health checks, drain). Nothing special.
- **Gateway bots, small:** a restart costs ~5–30 s offline. Interactions during that window fail. Acceptable for most bots; announce maintenance for big changes.
- **Gateway bots, larger:** split so code changes rarely restart the socket:
  - **Hybrid:** move interactions to HTTP (stateless, rolling deploys). Gateway processes only handle events and change rarely.
  - **Gateway proxy pattern:** a thin, rarely-deployed gateway service pushes events into a queue (Redis Streams, NATS, RabbitMQ); stateless workers consume and can be redeployed freely. This is how Discordeno-style and twilight-style deployments typically run (**design pattern, not a Discord requirement**).
  - **Session resume across restarts:** some libraries let you persist `session_id`, `resume_gateway_url` and `seq` and RESUME after a fast restart (Discordeno, twilight; discord.js via custom `@discordjs/ws` options — **unverified** per version). Resume only works if you reconnect before Discord invalidates the session.
- **Rolling cluster restarts:** restart one cluster at a time and wait for its shards to be `READY` before the next, respecting `max_concurrency`.

---

## 6. The gateway in numbers

From the gateway docs (2026-11-30):

| Thing | Value |
|---|---|
| Guilds per shard | **max 2,500**; sharding required at 2,500+ guilds |
| Shard for a guild | `shard_id = (guild_id >> 22) % num_shards` |
| DMs, entitlements, subscriptions | Only to **shard 0** |
| IDENTIFY budget | **1,000 per 24 h**, global across shards. RESUME doesn't count. Exceeding it **terminates all sessions and resets the bot token** |
| `max_concurrency` | IDENTIFYs allowed per 5 s; bucket = `shard_id % max_concurrency`. Get it from `GET /gateway/bot` |
| Large bots (150,000+ guilds) | Shard count must be a multiple of the number Discord gives; session limit `max(2000, guild_count / 1000 * 5)` per day |
| Gateway send limit | **120 events per connection per 60 s**; over = immediate disconnect |
| Max payload you send | 4,096 bytes (close 4002 if over) |
| Close codes | 4013 invalid intents; **4014 disallowed (privileged, not enabled/approved)**; 4010 invalid shard |
| Compression | `zlib-stream` or `zstd-stream` transport compression; or per-payload zlib (JSON only) |

### Intents and their cost

| Intent | Privileged | Volume | Typical use |
|---|---|---|---|
| `Guilds` (1) | no | low | Required for nearly everything; channel/role cache |
| `GuildMembers` (2) | **yes** | medium–high | Welcome, member logs, role-on-join |
| `GuildModeration` (4) | no | low | Bans, **audit log entries** (logging, anti-nuke) |
| `GuildExpressions` (8) | no | low | Emoji/sticker/soundboard updates |
| `GuildVoiceStates` (128) | no | medium | Music, voice XP, temp channels |
| `GuildPresences` (256) | **yes** | **very high** | "Now playing" roles. Avoid: biggest CPU/memory/bandwidth cost |
| `GuildMessages` (512) | no | high | XP per message, counting messages (content empty without the next one) |
| `MessageContent` (32768) | **yes** | (flag) | Reading text: prefix commands, keyword filters, transcripts, message search |
| `AutoModerationExecution` (2097152) | no | low | React to native AutoMod hits |
| `GuildMessagePolls` (16777216) | no | low | Poll vote add/remove events |

Request only what a feature needs, and note the reason next to each intent in `index.ts` (reviewers ask, and future you forgets).

---

## 7. Sharding: internal vs clustering vs separate processes

```mermaid
flowchart LR
  A[1 process<br/>1 shard<br/>&lt;2,500 guilds] --> B[1 process<br/>N shards internal<br/>to ~10-25k guilds]
  B --> C[Clusters<br/>K processes x N shards<br/>discord-hybrid-sharding]
  C --> D[Gateway service + queue<br/>stateless workers<br/>shared Redis cache]
```

| Model | How | When | Pain points |
|---|---|---|---|
| **No sharding** | One WebSocket | Under 2,500 guilds | None |
| **Internal sharding** | One process runs many shards (`shards: "auto"` in discord.js via `@discordjs/ws`) | 2,500 to roughly 10,000–25,000 guilds, depending on intents and RAM (**rule of thumb**) | One process = one event loop; one crash = all shards down; heap limits |
| **Process sharding** | discord.js `ShardingManager` spawns one process (or worker) per shard | Rarely the best choice now: too many processes, high overhead | IPC with `broadcastEval` for cross-shard stats |
| **Clustering** | `discord-hybrid-sharding` 3.0.1 (npm): K clusters, each running a range of shards internally | Tens of thousands of guilds | Cross-cluster data must live in the DB/Redis, not memory |
| **Gateway + workers** | Dedicated gateway process(es) publish events to a queue; stateless workers process them; REST through a shared proxy | Very large bots | Most infrastructure; needs a shared REST rate-limit proxy (e.g. `@discordjs/proxy`) |

Design for sharding before you need it:
- **No cross-guild state in memory.** Global leaderboards, "total servers" counts, cooldowns that must hold across guilds → DB or Redis.
- **DM handling lives on shard 0** only.
- **Cron jobs run once,** not once per shard: elect a leader (shard 0, or a separate scheduler process, or a DB advisory lock).
- **Startup storms:** 50 shards × IDENTIFY respects `max_concurrency` buckets, so a full restart of a big bot takes minutes. Don't restart everything for a typo.

Not run — check before use.
```ts
// Clustering with discord-hybrid-sharding (cluster.ts spawns bot.ts)
import { ClusterManager } from "discord-hybrid-sharding";

const manager = new ClusterManager("./dist/bot.js", {
  totalShards: "auto",      // asks Discord's /gateway/bot for the recommended count
  shardsPerClusters: 8,     // 8 shards per process
  mode: "process",
  token: process.env.DISCORD_TOKEN,
});
manager.on("clusterCreate", (c) => console.log(`cluster ${c.id} launched`));
await manager.spawn({ timeout: -1 });
// bot.ts: new Client({ shards: getInfo().SHARD_LIST, shardCount: getInfo().TOTAL_SHARDS, ... })
```
Option names from the package README as remembered (**unverified** for 3.0.1); check before use.

---

## 8. Caching strategy and memory

discord.js caches guilds, channels, roles, members, users, messages, presences and more. Most memory issues are caches you never read.

| Cache | Keep? | Setting |
|---|---|---|
| Guilds, channels, roles | Yes (permission checks need them) | default |
| Members | Only recent/active ones | `GuildMemberManager: { maxSize: 200–500, keepOverLimit: m => m.id === m.client.user.id }` |
| Users | Sweep | `sweepers.users` hourly |
| Messages | Usually **0** | `MessageManager: 0` unless you need edit/delete logs of recent messages |
| Presences | **0** | `PresenceManager: 0` (and don't request the intent) |
| Reactions, thread members, voice states | 0 unless used | per manager |

Not run — check before use (a type-checked version is in the walkthrough).
```ts
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 0, PresenceManager: 0, ReactionManager: 0,
    GuildMemberManager: { maxSize: 500, keepOverLimit: (m) => m.id === m.client.user.id },
  }),
  sweepers: { ...Options.DefaultSweeperSettings, users: { interval: 3600, filter: () => (u) => u.id !== u.client.user.id } },
});
```

Your **own** caches (settings, cooldowns):
- **Read-through with TTL** for guild settings (read on every message, written rarely).
- **Invalidate on write** across processes: Postgres `LISTEN/NOTIFY` (no Redis needed), or Redis pub/sub.
- **Bound everything:** every `Map` gets a max size or a sweeper. Unbounded Maps keyed by user ID are the classic slow memory leak.
- **Don't fetch on hot paths.** `guild.members.fetch()` for every message is slow and rate-limited; use the data in the event/interaction payload.
- Measure with `process.memoryUsage()` exported as a metric and Node's `--heapsnapshot-signal=SIGUSR2` on a staging copy.

---

## 9. Rate limits

| Limit | Value (docs 2026-11-30) | Handling |
|---|---|---|
| Global | **50 requests/s** per bot (per IP without auth). Interaction endpoints exempt | Libraries queue; large bots ask support for more via `dis.gd/rate-limit` |
| Per-route | Buckets per top-level resource (channel, guild, webhook). Headers `X-RateLimit-Limit/Remaining/Reset/Reset-After/Bucket` | Library handles; never hard-code limits |
| 429 | `Retry-After`; body `retry_after` (float s), `global`, optional `code`; `X-RateLimit-Scope`: `user`, `global`, `shared` | Wait exactly `retry_after` |
| **Invalid requests** | **10,000 per 10 min per IP** of 401/403/429 (429 with scope `shared` excluded) → temporary IP restriction | Stop calling on 403 (missing permissions), drop webhooks that 404, check permissions before acting |
| Gateway sends | 120 / 60 s per connection | Don't spam presence updates or member requests |
| Request Guild Members (all) | 1 / 30 s per guild per bot | Lazy fetch |
| Emoji routes | Don't follow the header conventions; you may 429 with headers showing quota | Back off on 429 regardless |

Design rules:
1. **Check permissions before calling.** A bot that tries to post in channels it can't and eats 403s will hit the invalid-request ban across all its shards behind one IP.
2. **Batch and coalesce.** One edit per second per message, not one per vote. Debounce leaderboard updates.
3. **Shared REST proxy for multiple processes.** Each process has its own rate-limit view; many processes share one global limit. Route REST through one proxy (`@discordjs/proxy`, twilight's `http-proxy`, or Discordeno's REST process).
4. **Back-pressure for mass actions** (mass role assign, DMs to many users): a queue with a concurrency of 1–5, not `Promise.all` over 5,000 members.

---

## 10. Queues and background jobs

| Job | Pattern |
|---|---|
| Reminders, temp bans, giveaways ending | Store `due_at` in Postgres; a single scheduler polls every 30–60 s with `SELECT ... WHERE due_at <= now() FOR UPDATE SKIP LOCKED LIMIT 100` |
| Mass role changes, bulk DMs | Queue (BullMQ 6.7.10 on Redis, or pg-boss/Graphile Worker on Postgres) with low concurrency and retries |
| Image rendering (rank cards) | Worker threads or a separate worker service; defer the interaction first |
| Feeds (YouTube/Twitch/RSS/Steam) | Scheduled fetchers writing to a table; a sender posts diffs. Use webhooks/EventSub where offered |
| Analytics events | Append to a table or stream; aggregate in batch |

Never rely on `setTimeout` for anything that must survive a restart (a 7-day temp ban must be in the DB). Details: [[Background Jobs and Queues]].

Not run — check before use.
```sql
-- Exactly-once-ish pickup of due jobs, safe with several workers
WITH due AS (
  SELECT id FROM scheduled_actions
  WHERE run_at <= now() AND done_at IS NULL
  ORDER BY run_at
  FOR UPDATE SKIP LOCKED
  LIMIT 100
)
UPDATE scheduled_actions s SET locked_at = now()
FROM due WHERE s.id = due.id
RETURNING s.*;
```

---

## 11. Database choice and schema

### Choosing

| Option | Use when | Avoid when |
|---|---|---|
| **SQLite** (`node:sqlite`, better-sqlite3) | One process, small bot, single VPS with a volume | You'll shard into multiple processes or run a separate dashboard writing concurrently (WAL helps, but one writer) |
| **Postgres** | Default for anything you plan to grow. Transactions, row locks, partial indexes, `LISTEN/NOTIFY`, `SKIP LOCKED` | — |
| **MongoDB** | Team already runs it | Money/economy: you want transactions and constraints; schema drift bites |
| **Redis** | Cooldowns, rate counters, leaderboards (sorted sets), cache, pub/sub across processes | As the only store of record |

ORMs: **Drizzle** (`drizzle-orm` 0.45.4, `drizzle-kit` 0.31.11: SQL-shaped, light, no codegen step) or **Prisma** (`@prisma/client` 7.10.1 stable; npm's `latest` tag pointed at `8.0.0-rc.36` on 2026-11-30, so **pin 7.x** until 8 is final). See [[Schema Design Indexes and Migrations]] and [[Databases SQL Engines and NoSQL]].

### Reference schema (Postgres)

Snowflakes are 64-bit: store as `text` (simple, safe in JS) or `bigint` with string mode. Never as JS `number`.

Not run as written (the Drizzle version in the walkthrough generated equivalent SQL with drizzle-kit and passed integration tests on PGlite).
```sql
CREATE TABLE guild_settings (
  guild_id           text PRIMARY KEY,
  welcome_channel_id text,
  welcome_message    text NOT NULL DEFAULT 'Welcome {user}!',
  log_channel_id     text,
  levelling_enabled  boolean NOT NULL DEFAULT true,
  premium_until      timestamptz,
  updated_at         timestamptz NOT NULL DEFAULT now()
);

-- Levels + economy share one row per (guild, user)
CREATE TABLE members (
  guild_id      text NOT NULL,
  user_id       text NOT NULL,
  xp            integer NOT NULL DEFAULT 0,
  level         integer NOT NULL DEFAULT 0,
  balance       bigint  NOT NULL DEFAULT 0 CHECK (balance >= 0),
  last_xp_at    timestamptz,
  last_daily_at timestamptz,
  PRIMARY KEY (guild_id, user_id)            -- also serves "WHERE guild_id = ?" lookups
);
CREATE INDEX members_guild_xp_idx      ON members (guild_id, xp DESC);       -- /leaderboard, rank count
CREATE INDEX members_guild_balance_idx ON members (guild_id, balance DESC);  -- /richest

-- Append-only ledger: every coin movement, idempotent by ref
CREATE TABLE economy_ledger (
  id         bigserial PRIMARY KEY,
  guild_id   text NOT NULL,
  user_id    text NOT NULL,
  delta      bigint NOT NULL,
  reason     text NOT NULL,
  ref        text NOT NULL UNIQUE,                 -- e.g. interaction id + ':out'
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX economy_ledger_member_idx ON economy_ledger (guild_id, user_id, created_at);

-- Inventory/shop
CREATE TABLE shop_items (
  id serial PRIMARY KEY, guild_id text NOT NULL, name text NOT NULL, price bigint NOT NULL CHECK (price > 0),
  role_id text, stock integer, UNIQUE (guild_id, name)
);
CREATE TABLE inventory (
  guild_id text NOT NULL, user_id text NOT NULL, item_id integer NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  qty integer NOT NULL CHECK (qty >= 0), PRIMARY KEY (guild_id, user_id, item_id)
);

-- Moderation cases with per-guild numbering
CREATE TABLE mod_cases (
  id serial PRIMARY KEY, guild_id text NOT NULL, case_number integer NOT NULL,
  action text NOT NULL, target_id text NOT NULL, moderator_id text NOT NULL, reason text NOT NULL,
  expires_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (guild_id, case_number)
);
CREATE INDEX mod_cases_target_idx ON mod_cases (guild_id, target_id);
CREATE INDEX mod_cases_expiring_idx ON mod_cases (expires_at) WHERE expires_at IS NOT NULL; -- temp-ban scheduler

-- Tickets: one open ticket per user per guild, enforced by a partial unique index
CREATE TABLE tickets (
  id serial PRIMARY KEY, guild_id text NOT NULL, channel_id text NOT NULL UNIQUE, opener_id text NOT NULL,
  status text NOT NULL DEFAULT 'open', created_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz
);
CREATE UNIQUE INDEX tickets_one_open ON tickets (guild_id, opener_id) WHERE status = 'open';
```

### Query patterns that matter

**Atomic XP with cooldown in one statement** (holds across processes and restarts):
```sql
INSERT INTO members (guild_id, user_id, xp, last_xp_at) VALUES ($1, $2, $3, now())
ON CONFLICT (guild_id, user_id) DO UPDATE
  SET xp = members.xp + excluded.xp, last_xp_at = now()
  WHERE members.last_xp_at IS NULL OR members.last_xp_at < now() - interval '60 seconds'
RETURNING xp, level;   -- no row returned = still on cooldown
```

**Debit that can't go negative or double-spend:**
```sql
UPDATE members SET balance = balance - $3
WHERE guild_id = $1 AND user_id = $2 AND balance >= $3
RETURNING balance;     -- no row = insufficient funds; row lock serialises concurrent debits
```

**Rank without scanning everyone's row in JS:**
```sql
SELECT count(*) + 1 AS rank FROM members WHERE guild_id = $1 AND xp > $2;  -- uses (guild_id, xp DESC)
```
Above ~100k members per guild or very frequent `/rank` calls, keep a Redis sorted set per guild (`ZINCRBY`, `ZREVRANK`) and treat Postgres as the record.

**Retention:** delete rows for guilds the bot left (after a grace period), prune the ledger to aggregates after N months, and expire sessions. See the privacy section of [[Discord Bot Security, Permissions and Abuse Prevention]].

---

## 12. Redis: when and for what

Add Redis when you have **more than one process** that needs shared, fast, expiring state:

| Use | Command pattern |
|---|---|
| Cooldowns across shards | `SET cd:{cmd}:{user} 1 NX PX {ms}` → `null` means on cooldown |
| Sliding-window rate limits (anti-spam) | `INCR` + `PEXPIRE`, or a Lua script / sorted set |
| Leaderboards | `ZINCRBY lb:{guild} {xp} {user}`, `ZREVRANGE ... WITHSCORES`, `ZREVRANK` |
| Settings cache invalidation | pub/sub channel `settings:{guild}` |
| Queues | BullMQ (Redis-backed) |
| Shared discord.js-style cache (very large bots) | Discordeno/twilight cache backends |

Client: `ioredis` 6.1.0 or `redis` (node-redis). Managed: Upstash, Redis Cloud, or self-host in compose. Valkey is the Linux Foundation fork used by several clouds. If you only have one process, an in-memory Map with a sweeper is fine and simpler.

---

## 13. Hosting options and costs

Prices are list prices seen 2026-11-30 or from memory and **change often**; check before buying.

| Option | Fits | Rough cost | Notes |
|---|---|---|---|
| **Small VPS** (Hetzner, OVH, Netcup, DigitalOcean, Vultr, Linode) | Gateway bots of any size up to clustering | Hetzner CX23 ~€5.49/month after the 2026-06-15 price adjustment (excl. VAT; reports say cost-optimised CX plans were often **not orderable** Sep–Oct 2026); DigitalOcean/Vultr/Linode basic droplets ~$4–6/month (**unverified**) | Cheapest per GB RAM. You patch the OS. Docker compose + systemd |
| **PaaS with always-on workers** (Railway, Render, Fly.io, Koyeb) | Gateway bots without managing a server | ~$5–10/month for a small always-on worker (**unverified**) | Make sure the plan doesn't sleep idle services: a sleeping gateway bot is offline |
| **Serverless** (Cloudflare Workers, Vercel Functions, AWS Lambda, Deno Deploy) | HTTP-interaction bots only | Free tiers cover small bots (Cloudflare Workers free tier ~100,000 requests/day, **unverified**) | No gateway. Watch CPU time limits; defer then follow up |
| **Home server / Raspberry Pi** | Hobby, single community | Electricity only | Residential IP, power cuts, no SLA |
| **Bot-hosting resellers** ("free bot hosting") | Avoid for anything real | Free–£3 | Shared IPs collect the invalid-request bans of strangers; token exposure risk |
| **Kubernetes** | Large multi-service bots | $$ | Only when you already run k8s |

Managed Postgres: Neon, Supabase, Railway Postgres, DigitalOcean, or self-host in compose with backups ([[Backups and Disaster Recovery]]). For a single VPS, Postgres in the same compose file with a nightly `pg_dump` to object storage is the cheap, solid choice. Deploy details: [[Deploying Backends Docker PaaS and VPS]].

**Sizing rule of thumb (unverified estimates):** a discord.js bot with `Guilds` + `GuildMessages` and trimmed caches: ~150–300 MB RAM for 2,500 guilds; presences or full member caches multiply that several times. Measure your own.

---

## 14. Observability

| Signal | What to record |
|---|---|
| **Logs** (JSON) | interaction name, guild, user, latency, outcome; errors with stack; never tokens, never message content you don't need |
| **Metrics** (Prometheus/OpenTelemetry) | `interactions_total{name,outcome}`, `interaction_latency_ms` histogram (alert at p95 > 2 s: you're near the 3 s cliff), `gateway_ping_ms` per shard, `shard_status`, `rest_429_total{scope}`, `rest_4xx_total` (invalid-request budget!), `guilds_total`, heap used |
| **Traces** | Interaction → DB → REST spans (OpenTelemetry auto-instrumentation for `pg`, `undici`) |
| **Uptime** | External check on the dashboard `/healthz`; for the gateway, a heartbeat that writes `last_seen` per shard and an alert if stale > 2 min |
| **Error tracking** | Sentry or similar, with PII scrubbing |
| **Status page** | Post incidents in your support server; consider a `/status` command |

discord.js events worth wiring: `shardReady`, `shardDisconnect`, `shardReconnecting`, `shardResume`, `shardError`, REST `rateLimited` (on `client.rest`), and `warn`. More in [[Observability Logs Metrics Traces and Uptime]].

---

## 15. Graceful restarts

On `SIGTERM` (Docker stop, deploy):
1. Stop accepting new work: for HTTP, fail the health check and drain; for gateway, `client.destroy()` (closes shards; a 1000/1001 close **invalidates the session**, so the bot appears offline until it re-IDENTIFYs).
2. Let in-flight interactions finish (they have a 15-minute token; a short drain of 5–10 s covers most).
3. Flush buffers (metrics, logs, queued writes).
4. Close DB pools and Redis.
5. Exit 0 before the orchestrator's kill timeout (Docker default 10 s; raise with `stop_grace_period`).

Crash-safety: `restart: unless-stopped` (compose) or `Restart=always` (systemd), plus a crash-loop alert. A crash loop that re-IDENTIFYs every few seconds can burn the **1,000 IDENTIFY/day** budget and get the token reset: add exponential backoff to restarts.

---

## Worked example

**Scale a 1,800-guild levelling bot to 10,000 guilds over a year without rewrites.**

1. **Today (1 process, SQLite):** move to Postgres now while data is small: export SQLite, import, swap the ORM driver. Add the composite PK and leaderboard indexes from section 11.
2. **At ~2,000 guilds:** set `shards: "auto"` (internal sharding). Nothing else changes; the bot runs 1 shard until 2,500, then 2+.
3. **Trim memory:** `MessageManager: 0`, `PresenceManager: 0`, member cache max 200. Drop `GuildPresences` if a feature used it ("now playing" roles) or make it opt-in premium with its own process.
4. **Move cooldowns and XP throttles into SQL** (the atomic upsert) so they don't depend on one process's memory.
5. **At ~5,000 guilds:** split the dashboard into its own container. Settings changes go through `NOTIFY settings_changed` so the bot drops its cache instantly.
6. **At ~8,000 guilds:** cluster with `discord-hybrid-sharding` (e.g. 4 clusters × 1–2 shards). Add Redis for cross-cluster cooldowns and BullMQ for scheduled level-role syncs. Put REST through `@discordjs/proxy` so clusters share one rate-limit view.
7. **Throughout:** CI runs tests, builds the image, hashes command JSON and PUTs only on change; metrics alert on p95 interaction latency and 4xx rate.
8. **Policy gates:** App Verification is needed past 100 servers; privileged intents need review at 10,000 unique users (GuildMembers for welcome). Plan both early ([[Discord Bots Build Guide]]).

## FAQ
**Do I need sharding below 2,500 servers?**
No. Discord requires it at 2,500+. Using `shards: "auto"` from the start costs nothing and switches on by itself.

**Gateway or HTTP for a new bot?**
If every feature starts with a user action (command, button), HTTP. If any feature reacts to something that happens in the server, gateway (or hybrid).

**Is SQLite enough?**
For one process, yes, with WAL mode and a backed-up volume. The moment a second process writes (dashboard, second cluster), use Postgres.

**Do I need Redis?**
Not until you run several processes that must share cooldowns, rate limits or cache. Postgres covers queues (`SKIP LOCKED`) and pub/sub (`LISTEN/NOTIFY`) for small fleets.

**How many shards should I run?**
What `GET /gateway/bot` recommends (`shards: "auto"`). Large bots get a required multiple from Discord.

**How do I update commands without breaking users?**
Ship code that handles old and new shapes, then bulk PUT from CI; remove old handling later. Never register on boot.

**Why did my token reset by itself?**
Common causes: more than 1,000 IDENTIFYs in 24 h (crash loop), or the token was pushed to a public repo and detected. Fix the loop or the leak, then reset.

**What's the cheapest reliable hosting?**
A small Linux VPS with Docker compose (bot + Postgres + nightly backup). Serverless is cheaper still for HTTP-only bots.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Registering commands on every start | Bulk PUT in CI, only when the JSON hash changes |
| `Promise.all` over thousands of members/DMs | Queue with low concurrency; respect 429 |
| Ignoring 403s | Check permissions first; 10,000 invalid requests in 10 min = IP ban |
| Crash loop re-IDENTIFYing | Backoff on restart; alert on restarts; 1,000 IDENTIFY/day cap |
| Presences intent "just in case" | Don't. It's privileged and the biggest load |
| Wiping guild data on `GuildDelete` during an outage | Check `guild.available` |
| In-memory cooldowns with several clusters | Redis or SQL |
| Storing snowflakes as JS numbers | `text` or `bigint` in string mode |
| Rendering images on the main thread | Worker thread/queue, defer first |
| Listing channels and expecting all of them | Since 2026-11-16 hidden channels are obfuscated/omitted; check `CHANNEL_OBFUSCATED` |
| Bot can't join voice after 2026-03-01 | Upgrade to a voice library with DAVE (E2EE) |
| Using `MANAGE_MESSAGES` to pin after 2026-02-23 | Request `PIN_MESSAGES` |

## Checklist
- [ ] Gateway/HTTP choice written down with the reason
- [ ] Each intent has a comment saying which feature needs it
- [ ] Central router with try/catch, ephemeral errors, latency logging
- [ ] Cache limits and sweepers configured; heap metric exported
- [ ] Postgres with composite PKs, leaderboard indexes, atomic money updates, unique idempotency refs
- [ ] Commands deployed by CI with hash check; removal flow in place
- [ ] `shards: "auto"` (or clustering plan) and no cross-guild state in memory
- [ ] Graceful shutdown on SIGTERM; restart backoff; uptime + p95 latency alerts
- [ ] Backups tested by restoring ([[Backups and Disaster Recovery]])

## Quick reference
| Need | Value / call |
|---|---|
| First response | 3 s, token 15 min, user-install-only follow-ups max 5 |
| Global REST | 50/s; interactions exempt |
| Invalid requests | 10,000 / 10 min / IP |
| Shard size | ≤ 2,500 guilds; `(guild_id >> 22) % shards` |
| IDENTIFY | 1,000 / 24 h; `max_concurrency` per 5 s |
| Gateway send | 120 / 60 s |
| Commands | 100 slash, 15 user, 15 message, 1 entry point |
| Components V2 | flag `1 << 15`, ≤ 40 components, ≤ 4,000 chars of Text Display |
| Uploads | 20 MiB default (since 2026-09-03) |

## Unverified / changes fast
- Library versions (registry checks 2026-11-30) and which non-JS libraries fully support Components V2 (Discordeno, Serenity 0.12, DSharpPlus 5, NetCord marked **unverified**).
- `discord-hybrid-sharding` option names; per-library session-resume-across-restart support.
- Hosting prices (Hetzner adjusted 2026-06-15; availability of CX plans), PaaS plans, Cloudflare Workers free-tier numbers.
- Memory estimates per guild count are rules of thumb.
- Global command propagation time (not documented).

## Real-world references
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] — this architecture applied end to end, type-checked.
- [[Reference Repos - Backends and APIs]] — backend structure to compare.
- [[Architecture Case Studies - Web, Backend and SaaS]] — queues, caches and multi-process designs.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — why staged deploys and backups matter.
- discord.js repo (monorepo with `@discordjs/ws`, `rest`, `core`, `proxy`): https://github.com/discordjs/discord.js
- Discordeno: https://github.com/discordeno/discordeno · twilight: https://github.com/twilight-rs/twilight
- Discord's own engineering blog on scaling Elixir and storing messages: https://discord.com/blog/engineering (background, not bot-specific)

## Sources
- https://docs.discord.com/developers/change-log — all dated changes in section 1 (checked 2026-11-30).
- https://docs.discord.com/developers/topics/rate-limits — 50/s global, interaction exemption, headers, 429 body, 10,000 invalid requests per 10 min (checked 2026-11-30).
- https://docs.discord.com/developers/events/gateway — intents and bits, 2,500 guilds/shard, shard formula, 1,000 IDENTIFY/day and token reset, max_concurrency, 120 sends/60 s, close codes, compression (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/receiving-and-responding — 3 s, 15 min, 5 follow-ups for user-install-only, callback types, `with_response` (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/overview — gateway vs HTTP exclusivity, Ed25519 headers, 401, automated bad-signature checks (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/application-commands — command limits, 200 creates/day/guild, 8,000 chars, bulk overwrite (checked 2026-11-30).
- https://docs.discord.com/developers/components/reference — component types, IS_COMPONENTS_V2, 40 components, 4,000 chars (checked 2026-11-30).
- npm (`npm view`), PyPI JSON, crates.io API, NuGet flat container/registration, Maven Central metadata — library versions (checked 2026-11-30).
- https://discordpy.readthedocs.io/en/latest/whats_new.html — Components V2 in discord.py 2.6 (checked 2026-11-30).
- https://github.com/discord-jda/JDA/pull/2809 and https://docs.discordnet.dev/guides/components_v2/intro.html — JDA and Discord.Net Components V2 (checked 2026-11-30).
- https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/ and third-party reports — 2026-06-15 price change (checked 2026-11-30).

## Related
- [[Discord Bots Build Guide]] · [[Template - Discord Bot]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Activities, User Apps and the Embedded App SDK]]
- [[Background Jobs and Queues]] · [[Caching and Scaling Just Enough]] · [[Schema Design Indexes and Migrations]] · [[Databases SQL Engines and NoSQL]]
- [[Deploying Backends Docker PaaS and VPS]] · [[Observability Logs Metrics Traces and Uptime]] · [[Backups and Disaster Recovery]]
- [[Webhooks Receiving and Sending Reliably]] · [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]]
- Operations at scale: [[Running a Large Sharded Discord Bot - Operations Runbook]] · web side: [[Discord Bot Web Dashboard with OAuth2 Build]]
- [[App Types Playbook MOC]]
