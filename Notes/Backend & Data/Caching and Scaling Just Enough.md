---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, caching]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Caching from the HTTP edge down to HybridCache and Redis/Valkey for an ASP.NET Core 10 API, cache patterns and failure modes, shared rate limits and locks, load testing, and the real signals that a one-person product needs to scale."
use-when: ["an endpoint every app launch calls is getting expensive", "deciding whether you need Redis or Valkey", "adding output caching or HybridCache", "preparing to run a second API instance", "load testing before a launch"]
stack: [csharp, dotnet, aspnet-core, redis, valkey, cloudflare]
level: intermediate
verified: 2026-11-27
---

# Caching and Scaling Just Enough

> [!summary] TL;DR
> - Start with **HTTP caching + a CDN** (ETags, `Cache-Control`, versioned file names), then **HybridCache in memory**. Add Redis/Valkey only when you run several instances or need shared counters/locks.
> - **Valkey** (BSD-3) is the low-friction self-hosted cache; **Redis 8** is tri-licensed including AGPLv3. Both work with StackExchange.Redis.
> - Invalidate by **removing** keys and tags, add TTL jitter, and **never cache** what must take effect immediately (revocations, permissions).
> - Scale **vertically and by fixing queries first** (`pg_stat_statements`, indexes, N+1). Keep the API stateless so a second instance is a config change.
> - Before scaling out: persist **Data Protection keys**, make jobs cluster-safe, move rate limits/SignalR/SSE fan-out to shared stores, and run migrations once.

## Use this note when
- Every app start hits `/v1/config` or `/v1/products` and you want it cheap.
- You're asked "do we need Redis?"
- You're about to add a second instance or a rolling deploy.
- Wrong note? Hosting and instance sizes: [[Deploying Backends Docker PaaS and VPS]]. Database tuning: [[Databases SQL Engines and NoSQL]]. Download/CDN headers for installers: [[File Storage and CDNs]]. Desktop app performance: [[Performance and App Size]].

## Cache layers, outermost first

| Layer | What it caches | Tooling | Invalidate by |
|---|---|---|---|
| **Client** | Responses the app already has | `ETag` / `If-None-Match`, `Cache-Control: max-age` | Version in URL, ETag change |
| **CDN/edge** | Public, identical-for-everyone responses: installers, update feeds, docs, a product's public price list | Cloudflare in front of R2/API, cache rules | Versioned file names, purge API |
| **Output cache** (in the API) | Whole HTTP responses | ASP.NET Core `AddOutputCache` (memory, or Redis store) | Tags (`EvictByTagAsync`) |
| **App data cache** | Objects/query results | `IMemoryCache`, **`HybridCache`**, Redis/Valkey | Key, tag, TTL |
| **Database** | Pages in RAM | Postgres shared buffers / OS cache | Automatic |

Rule: **cache the read paths that are hot and shared**. The usual candidates are product catalogues, public licence-revocation lists, feature flags and config fetched by every app launch. Per-user data, which changes after every sync, rarely benefits.

## HTTP caching (free performance)

Not run — check before use.
```csharp
// A public, rarely-changing endpoint every app instance calls at start-up
app.MapGet("/v1/config/{product}", async (string product, ConfigService svc, HttpContext http) =>
{
    var cfg = await svc.GetAsync(product);
    var etag = $"\"{cfg.Version}\"";
    if (http.Request.Headers.IfNoneMatch == etag) return Results.StatusCode(304);
    http.Response.Headers.ETag = etag;
    http.Response.Headers.CacheControl = "public, max-age=300, stale-while-revalidate=600";   // CDN and clients may reuse
    return Results.Ok(cfg);
}).AllowAnonymous();
```

- Static downloads: put the version in the file name (`MyApp-2.3.1-full.nupkg`) and serve with `Cache-Control: public, max-age=31536000, immutable`. Update feeds/manifests get a short `max-age`. This matters for Velopack feeds (see [[Auto-Update Options]] and [[File Storage and CDNs]]).
- Never mark responses that include user data as `public`. Use `private, no-store` for anything authenticated.
- `stale-while-revalidate` lets the CDN serve the old copy while fetching a new one: launch-time config stays fast during origin blips.
- Cloudflare doesn't cache JSON API responses by default; add a **cache rule** for the exact public paths (`/v1/config/*`) and respect origin headers (*check current Cloudflare cache rule options*).

Client side (desktop): keep the last ETag and body on disk, send `If-None-Match`, and use the cached copy when offline. That's both a cache and a resilience feature.

## In-process: `IMemoryCache`, `HybridCache`, output cache

Not run — check before use.
```csharp
// dotnet add package Microsoft.Extensions.Caching.Hybrid
builder.Services.AddHybridCache(o =>
{
    o.MaximumPayloadBytes = 1 << 20;                 // 1 MB per entry
    o.DefaultEntryOptions = new() { Expiration = TimeSpan.FromMinutes(10), LocalCacheExpiration = TimeSpan.FromMinutes(2) };
});
builder.Services.AddOutputCache(o =>
{
    o.AddPolicy("catalog", p => p.Expire(TimeSpan.FromMinutes(5)).Tag("catalog"));
    o.AddPolicy("config", p => p.Expire(TimeSpan.FromMinutes(1)).SetVaryByRouteValue("product").Tag("config"));
});

app.UseOutputCache();          // after UseAuthentication/UseAuthorization; output cache skips authenticated requests by default

app.MapGet("/v1/products", (CatalogService c, CancellationToken ct) => c.ListAsync(ct)).CacheOutput("catalog").AllowAnonymous();

public sealed class CatalogService(HybridCache cache, AppDb db)
{
    public ValueTask<ProductDto[]> GetProductAsync(string id, CancellationToken ct) =>
        cache.GetOrCreateAsync($"product:{id}",
            async token => await db.Products.Where(p => p.Id == id).Select(p => new ProductDto(p.Id, p.Name, p.PriceCents)).ToArrayAsync(token),
            tags: ["catalog"], cancellationToken: ct);

    public ValueTask<ProductDto[]> ListAsync(CancellationToken ct) =>
        cache.GetOrCreateAsync("products:all",
            async token => await db.Products.Select(p => new ProductDto(p.Id, p.Name, p.PriceCents)).ToArrayAsync(token),
            tags: ["catalog"], cancellationToken: ct);

    public Task InvalidateAsync(CancellationToken ct) => cache.RemoveByTagAsync("catalog", ct).AsTask();
}

// Admin endpoint that changes prices: invalidate both layers
// await catalog.InvalidateAsync(ct); await outputCacheStore.EvictByTagAsync("catalog", ct);
```

**Why HybridCache** (`Microsoft.Extensions.Caching.Hybrid`, GA since .NET 9):
- It combines an in-memory level with an optional distributed level (Redis/Valkey, if you register `IDistributedCache`).
- It provides **stampede protection**: concurrent misses for the same key run the factory once.
- It supports tag-based invalidation (`RemoveByTagAsync`).
- With one instance, the memory level alone is enough. Add Redis/Valkey later without changing call sites.
- Cache **DTOs**, not EF entities (tracking, lazy loading and cycles break serialisation).

**Output cache notes**
- By default it caches only `GET`/`HEAD` 200 responses for **unauthenticated** requests and doesn't cache responses that set cookies. That's the safe default; keep it.
- With several instances, `AddStackExchangeRedisOutputCache` (package `Microsoft.AspNetCore.OutputCaching.StackExchangeRedis`) shares the store (*check package name for .NET 10*).
- Response caching middleware (`UseResponseCaching`) is the older, header-driven option; prefer output cache.

## Redis vs Valkey (2026)

| | Redis 8 | Valkey 9 |
|---|---|---|
| Licence | Tri-licence that **includes AGPLv3** (Redis returned to an OSI licence in 2025) | **BSD 3-Clause**, Linux Foundation project |
| Managed | Redis Cloud, plus many hosts | AWS ElastiCache/MemoryDB, Google Memorystore for Valkey (9.0 GA reported Mar 2026), others |
| Client compatibility | — | Wire-compatible with Redis clients for common commands. StackExchange.Redis and ioredis work |
| Pick when | You need Redis-only modules/features and accept the AGPL or a commercial licence | Default for self-hosting a cache. Permissive licence |

The AGPL's network clause matters only if you **modify** Redis and offer it over a network, but some companies forbid AGPL by policy. Performance claims on both sides are mostly vendor-published, so benchmark your own workload if it matters. Other drop-ins exist (Dragonfly, KeyDB, Garnet from Microsoft Research, which speaks the Redis protocol and is written in C#); check maturity and licences before choosing (*not evaluated here*).

Not run — check before use.
```csharp
// Register a distributed level for HybridCache (works against Redis or Valkey)
// dotnet add package Microsoft.Extensions.Caching.StackExchangeRedis
builder.Services.AddStackExchangeRedisCache(o =>
{
    o.Configuration = builder.Configuration.GetConnectionString("Cache");   // "cache:6379,password=YOUR_CACHE_PASSWORD,abortConnect=false"
    o.InstanceName = "myapp:";
});
```

Not run — check before use.
```yaml
# docker-compose fragment
  cache:
    image: valkey/valkey:9
    command: ["valkey-server", "--requirepass", "${CACHE_PASSWORD}", "--maxmemory", "128mb", "--maxmemory-policy", "allkeys-lru"]
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "valkey-cli -a \"$CACHE_PASSWORD\" ping | grep PONG"]
      interval: 10s
```

- Never expose 6379 publicly. Keep it on the Compose network only.
- `abortConnect=false` lets the app start while the cache is down; HybridCache falls back to memory and the DB.
- A pure cache needs no persistence. If you store anything you'd miss (counters, locks), turn on AOF and accept it's still not a database.

## Patterns and failure modes

| Pattern/problem | What to do |
|---|---|
| **Cache-aside** (default) | Read the cache. On a miss, load from the DB and set the cache. On write, update the DB and then **remove** the key (not update) |
| **TTL + jitter** | `ttl = base + random(0..10%)` so keys don't all expire together |
| **Stampede** (hot key expires, 500 requests hit the DB) | HybridCache's single-flight, or lock per key |
| **Negative caching** | Cache "not found" briefly (30 s) to blunt enumeration and brute-force lookups |
| **Stale data after deploy** | Version keys: `v3:product:{id}` |
| **Caching auth decisions** | Avoid, or keep TTLs tiny. A revoked licence/admin must take effect fast |
| **Treating the cache as a database** | Caches evict. Anything you can't recompute belongs in Postgres |
| **Cache down** | App must still work (slower). Test it by stopping the cache container |
| **Big values** | Keep entries small (< 100 KB); compress or don't cache huge blobs |
| **Per-user keys exploding memory** | Short TTLs and `maxmemory` + LRU eviction |

## Shared state when you have more than one instance

Not run — check before use.
```csharp
// 1. Data Protection keys (cookies, antiforgery, Identity tokens) shared across instances and restarts
// dotnet add package Microsoft.AspNetCore.DataProtection.EntityFrameworkCore
builder.Services.AddDataProtection()
    .SetApplicationName("myapp")
    .PersistKeysToDbContext<AppDb>();          // AppDb implements IDataProtectionKeyContext with DbSet<DataProtectionKey>

// 2. A simple distributed lock with Redis/Valkey (one runner for a singleton task)
var db = redis.GetDatabase();
var token = Guid.NewGuid().ToString();
if (await db.LockTakeAsync("lock:telemetry-rollup", token, TimeSpan.FromMinutes(5)))
{
    try { await RunRollupAsync(ct); }
    finally { await db.LockReleaseAsync("lock:telemetry-rollup", token); }
}
// Or a Postgres advisory lock: select pg_try_advisory_lock(42); ... select pg_advisory_unlock(42);

// 3. Shared fixed-window rate limit counter (when per-instance limits aren't acceptable)
var key = $"rl:activate:{ip}:{DateTime.UtcNow:yyyyMMddHHmm}";
var count = await db.StringIncrementAsync(key);
if (count == 1) await db.KeyExpireAsync(key, TimeSpan.FromMinutes(2));
if (count > 10) return Results.StatusCode(429);
```

For most solo products, the better answer to shared rate limits is **Cloudflare rate limiting rules at the edge** plus per-instance limits in the app.

## Scaling just enough

### What one small box can do
A single API process on a few vCPUs, with Postgres on the same or a neighbouring machine, comfortably serves the traffic of a small paid desktop product. Licence checks happen at launch and every few days, sync bursts are small, and telemetry is batched. This is a judgement, not a benchmark. **Measure your own p95 latency and CPU** before assuming you need more.

### Back-of-envelope capacity

| Input | Example |
|---|---|
| Daily active installs | 5,000 |
| Requests per install per day | 20 (launch config, licence refresh, sync pulls, telemetry batch) |
| Total per day | 100,000 ≈ 1.2 requests/second average |
| Peak factor (everyone opens the app at 6 pm) | ×10 → ~12 req/s |
| Verdict | Trivial for one instance. Watch the DB and the expensive endpoints, not raw RPS |

The things that actually hurt at small scale: one N+1 query on a hot path, an unbounded export, telemetry inserts row by row, a retry storm after an outage.

### Load test before launch

Not run — check before use.
```js
// k6 script: k6 run load.js  (against staging, never production)
import http from "k6/http";
import { check, sleep } from "k6";
export const options = { stages: [{ duration: "1m", target: 50 }, { duration: "3m", target: 50 }, { duration: "1m", target: 0 }],
                         thresholds: { http_req_duration: ["p(95)<300"], http_req_failed: ["rate<0.01"] } };
export default function () {
  const r = http.get(`${__ENV.BASE}/v1/config/clipstack-pro`);
  check(r, { "200 or 304": (x) => x.status === 200 || x.status === 304 });
  sleep(1);
}
```

C# alternatives: NBomber. Watch the API's CPU, Postgres CPU and `pg_stat_activity` while it runs.

### Signals that you actually need to scale

| Signal (sustained, not a spike) | First response | Only then |
|---|---|---|
| p95 latency up, DB CPU high | Find slow queries (`pg_stat_statements`), add indexes, fix N+1 | Bigger DB instance → read replica for reports |
| API CPU > ~70% | Profile (dotnet-counters/dotnet-trace), cache hot reads, move heavy work to jobs | Bigger instance → second instance |
| Memory growth | Look for leaks, unbounded caches, huge result sets | More RAM |
| Bursty telemetry ingest slows everything | Batch inserts (`COPY` / `AddRange`), a queue table, a separate worker | Separate ingest service/DB |
| Downtime during deploys | Health-checked rolling deploys (PaaS) or blue/green on a VPS | Two instances behind a load balancer |
| One region is slow for distant users | CDN for static and cacheable data | Edge functions for licence checks |
| Connection count near `max_connections` | Smaller pools, PgBouncer | Bigger DB |

### Make the second instance possible from day one
These cost nothing now:
- **Stateless API.** No local files: use R2. No in-memory sessions: use tokens or a shared store.
- **Data Protection keys persisted** to a shared place (above), so cookies and tokens survive restarts and work across instances.
- **Background jobs safe to run on N instances.** Use the Hangfire/Quartz clustered stores or `skip locked` queues (see [[Background Jobs and Queues]]).
- **Rate limits:** the built-in limiter is per instance. Accept N×, or move limits to the edge (Cloudflare) or a shared store.
- **SignalR/SSE** need a backplane or fan-out once you run more than one instance (see [[API Styles and Realtime]]).
- **Migrations run once**, as a deploy step, not at start-up.
- **Caches** either per-instance with short TTLs, or HybridCache with a shared L2.

### Things you almost certainly don't need
- Kubernetes, microservices, event sourcing everywhere, multi-region active-active, sharding.
- Each adds failure modes, cost and on-call load that a solo developer pays for personally. See [[Architecture Anti-Patterns Checklist]].

## Decision guide

| If… | Then… |
|---|---|
| Public, same-for-everyone response | HTTP caching + CDN rule |
| Hot DB read, one instance | HybridCache (memory only) |
| Hot DB read, several instances | HybridCache + Valkey L2 |
| Whole public response | Output cache with tags |
| Per-user data | Usually don't cache; optimise the query |
| Shared counters/locks | Valkey, or Postgres advisory locks |
| Self-hosting a cache | Valkey 9 |
| You need Redis Stack modules | Redis 8 (mind AGPL) or Redis Cloud |
| Latency complaints | Measure first: traces + `pg_stat_statements` |

## Worked example

**Goal:** a game leaderboard (top 100 per season, plus "my rank") that survives a launch-day spike of 200 req/s on one Hetzner box, without Redis. Scores arrive from game servers; the board is read by every player opening the menu.

**Step 1 — shape the data so the expensive read is cheap.** One row per player per season, and an index that matches the sort.

Not run — check before use.
```sql
create table leaderboard_scores (
  season int not null,
  player_id uuid not null,
  score bigint not null,
  updated_at timestamptz not null default now(),
  primary key (season, player_id)
);
create index leaderboard_top_idx on leaderboard_scores (season, score desc, updated_at);
```

**Step 2 — writes keep the best score only (idempotent, race-safe).**

Not run — check before use.
```csharp
await db.Database.ExecuteSqlAsync($"""
    insert into leaderboard_scores (season, player_id, score) values ({season}, {playerId}, {score})
    on conflict (season, player_id) do update
      set score = excluded.score, updated_at = now()
      where excluded.score > leaderboard_scores.score
    """, ct);
```

**Step 3 — cache the top 100 for 10 seconds with HybridCache.** Ten seconds of staleness is invisible to players, and it turns 200 req/s into one query every 10 s. Stampede protection means a cold key runs the query once.

Not run — check before use.
```csharp
public sealed record BoardRow(int Rank, Guid PlayerId, string Name, long Score);
public sealed record Board(int Season, DateTimeOffset BuiltAt, BoardRow[] Rows);

public sealed class LeaderboardService(HybridCache cache, AppDb db, TimeProvider clock)
{
    static readonly HybridCacheEntryOptions Short = new() { Expiration = TimeSpan.FromSeconds(10), LocalCacheExpiration = TimeSpan.FromSeconds(10) };

    public ValueTask<Board> TopAsync(int season, CancellationToken ct) =>
        cache.GetOrCreateAsync($"v1:board:{season}", async token =>
        {
            var rows = await db.LeaderboardScores.AsNoTracking()
                .Where(s => s.Season == season)
                .OrderByDescending(s => s.Score).ThenBy(s => s.UpdatedAt)
                .Take(100)
                .Select(s => new { s.PlayerId, s.Player.DisplayName, s.Score })
                .ToListAsync(token);
            return new Board(season, clock.GetUtcNow(),
                rows.Select((r, i) => new BoardRow(i + 1, r.PlayerId, r.DisplayName, r.Score)).ToArray());
        }, Short, tags: [$"board:{season}"], cancellationToken: ct);

    // "My rank" is per user: don't cache it, make it an index-only count
    public Task<int> RankAsync(int season, long myScore, CancellationToken ct) =>
        db.LeaderboardScores.CountAsync(s => s.Season == season && s.Score > myScore, ct).ContinueWith(t => t.Result + 1, ct);
}
```

**Step 4 — let clients and Cloudflare reuse it.** Same board for everyone, so it can be public with a short `max-age`. The ETag comes from `BuiltAt`.

Not run — check before use.
```csharp
app.MapGet("/v1/leaderboard/{season:int}", async (int season, LeaderboardService lb, HttpContext http, CancellationToken ct) =>
{
    var board = await lb.TopAsync(season, ct);
    var etag = $"\"{season}-{board.BuiltAt.ToUnixTimeMilliseconds()}\"";
    http.Response.Headers.CacheControl = "public, max-age=10, stale-while-revalidate=30";
    http.Response.Headers.ETag = etag;
    if (http.Request.Headers.IfNoneMatch == etag) return Results.StatusCode(StatusCodes.Status304NotModified);
    return Results.Ok(board);
}).AllowAnonymous().RequireRateLimiting("public-read");
```

Add a Cloudflare cache rule for `/v1/leaderboard/*` ("Eligible for cache", respect origin TTL). Most reads then never reach the box.

**Step 5 — the update feed for the desktop apps** follows the same idea with longer lifetimes: `releases.win.json` gets `public, max-age=300`, versioned `.nupkg` files get `public, max-age=31536000, immutable` (see [[File Storage and CDNs]]).

**Step 6 — prove it with k6 against staging.**

Not run — check before use.
```js
import http from "k6/http";
import { check } from "k6";
export const options = {
  scenarios: { spike: { executor: "ramping-arrival-rate", startRate: 20, timeUnit: "1s",
    preAllocatedVUs: 200, stages: [{ target: 200, duration: "2m" }, { target: 200, duration: "5m" }, { target: 0, duration: "1m" }] } },
  thresholds: { http_req_duration: ["p(95)<200"], http_req_failed: ["rate<0.005"] },
};
export default function () {
  const r = http.get(`${__ENV.BASE}/v1/leaderboard/3`);
  check(r, { ok: (x) => x.status === 200 || x.status === 304 });
}
```

Watch `pg_stat_statements`: the top-100 query should appear about 6 times a minute, not 12,000. If "my rank" shows up as the hot query, add a covering index or compute rank buckets in a job every minute.

**When to add Valkey here:** only when you run a second API instance and want both to share the 10-second board (otherwise each instance builds its own every 10 s, which is still fine), or when you want sorted sets (`ZADD`/`ZREVRANK`) for real-time rank on a very large board.

## Pitfalls
- **Caching authenticated responses as `public`.** Fix: `private, no-store`.
- **Updating instead of deleting cache entries** on write (races leave stale values). Fix: delete.
- **Caching revocations.** Fix: read from DB, or a TTL of seconds.
- **No cache-down test.** Fix: stop the cache in staging and check the app still works.
- **Data Protection keys in the container filesystem.** Users get logged out every deploy. Fix: persist keys.
- **Scaling out to fix a slow query.** Fix: index it.
- **Load testing production** or a free-tier service. Fix: staging with production-like data.

## Checklist
- [ ] Launch-time endpoints send ETags + `Cache-Control`
- [ ] Versioned file names for downloads; short TTL for feeds
- [ ] HybridCache for hot reads; tags for invalidation
- [ ] Nothing auth-related cached for more than seconds
- [ ] Data Protection keys persisted
- [ ] Cache down = slower, not broken
- [ ] k6/NBomber run against staging before launch

## Quick reference

| API | Purpose |
|---|---|
| `AddHybridCache`, `GetOrCreateAsync`, `RemoveByTagAsync` | Two-level cache with stampede protection |
| `AddOutputCache`, `.CacheOutput("policy")`, `IOutputCacheStore.EvictByTagAsync` | Response cache |
| `AddStackExchangeRedisCache` | `IDistributedCache` on Redis/Valkey |
| `AddDataProtection().PersistKeysToDbContext<T>()` | Shared keys |
| `LockTakeAsync` / `pg_try_advisory_lock` | Distributed locks |
| `Cache-Control: public, max-age=31536000, immutable` | Versioned static files |

## FAQ

**Do I need Redis for a solo product?** Usually not. One instance with HybridCache in memory plus a CDN covers launch-time config, update feeds and leaderboards. Add Valkey when you run two or more instances or need shared counters and locks.

**What does a managed cache cost?** Self-hosted Valkey in your Compose file costs nothing extra beyond RAM (128–256 MB is plenty). Managed caches (Upstash, Redis Cloud, ElastiCache) range from free tiers to tens of pounds a month; check current pricing (**unverified**).

**Is HybridCache safe for licence checks?** Cache the product catalogue and public revocation list for seconds to minutes, but read a single licence's status from the database on activation. A revocation must take effect on the next check. See [[Licence Server and Activation Backend]].

**Will caching break GDPR deletion?** It can delay it. Keep per-user cache TTLs short, remove keys on account deletion (`RemoveAsync` / `RemoveByTagAsync($"user:{id}")`), and never put personal data in a `public` CDN response. See [[GDPR and Data Protection for Small Apps]].

**How do I scale a per-user sync endpoint (notes, encrypted items)?** Don't cache it; the data is per user and often encrypted. Make the query cheap (index on `(user_id, server_seq)`), return deltas only, and use ETags on the user's sync head so unchanged clients get 304. See [[Sync Engines for Local-First Apps - Server Side]].

**Will Cloudflare's free plan cache my API?** Static file types are cached by default; JSON needs an explicit cache rule. Free-plan rule counts are limited (**unverified** current number).

**What breaks when I add a second instance?** In order of how often it bites: Data Protection keys, in-memory rate limits, scheduled jobs running twice, SignalR without a backplane, migrations at start-up. The "Make the second instance possible from day one" list covers each.

**Is .NET 11 worth moving to for performance?** .NET 11 shipped on 2026-11-10 as an STS release (two years of support). .NET 10 is the LTS until 2028-11. For a product you sell, stay on 10 unless a measured win justifies the shorter support window.

## What great looks like

A caching change is done when each of these is true and demonstrated:

| Check | How to show it |
|---|---|
| Every cached item has a written **owner, key format, TTL and invalidation trigger** | A table in the README or code comments next to the key builder |
| Hit ratio is measured | Metric `cache_hits_total` / `cache_misses_total` per cache name; dashboard shows ratio |
| Cache outage is survivable | Staging test with the cache container stopped: p95 latency rises, error rate does not |
| Stampede protection on hot keys | Load test that expires a hot key mid-run shows one DB query, not hundreds |
| No personal data in shared/public caches | Review of every `public` `Cache-Control`; per-user keys carry the user ID and short TTLs |
| Writes invalidate | Integration test: update → next read returns the new value (within the documented staleness) |
| Capacity known | A load test result saved with date, instance size and p95/p99 at target RPS |
| Second instance works | Two replicas behind the proxy in staging: login survives switching instance, scheduled jobs run once, rate limits hold |

## The same layers in Node and Python

The ASP.NET Core code above has direct equivalents. Use them when the API is Hono/Fastify or FastAPI.

| Need | Node (Hono / Fastify) | Python (FastAPI) |
|---|---|---|
| In-process cache with TTL + size cap | `lru-cache` (`max`, `ttl`) | `cachetools.TTLCache` (sync) or a small dict + lock |
| Single-flight (stampede guard) | A `Map<string, Promise<T>>` of in-flight loads (code below) | `asyncio` dict of `Future`s (code below) |
| Shared cache | `ioredis` or `iovalkey`; Upstash HTTP client on edge runtimes | `redis.asyncio` (works with Valkey) |
| Response caching | `Cache-Control` + ETag headers; Hono `etag()` middleware; Cloudflare Cache API on Workers | `Cache-Control` + ETag headers set in the route; a CDN in front |
| Rate limiting | `@fastify/rate-limit` (Redis store for multi-instance); Cloudflare rules | `slowapi` or a Redis counter; edge rules |

Not run — check before use.
```ts
// Node: TTL cache + single-flight, no dependencies beyond lru-cache
import { LRUCache } from "lru-cache";

const cache = new LRUCache<string, object>({ max: 5_000, ttl: 60_000 });
const inFlight = new Map<string, Promise<object>>();

export async function getOrLoad<T extends object>(key: string, load: () => Promise<T>, ttlMs = 60_000): Promise<T> {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const pending = inFlight.get(key);
  if (pending) return pending as Promise<T>;                 // 500 callers share one DB query
  const p = load()
    .then((v) => { cache.set(key, v, { ttl: ttlMs + Math.floor(Math.random() * ttlMs * 0.1) }); return v; })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}
// Invalidate on write: cache.delete(`product:${id}`)
```

Not run — check before use.
```python
# Python (FastAPI): async single-flight + TTL, then the same function backed by Valkey/Redis
import asyncio, json, random, time
from redis.asyncio import Redis

_local: dict[str, tuple[float, object]] = {}
_inflight: dict[str, asyncio.Future] = {}
redis = Redis.from_url("redis://cache:6379/0", decode_responses=True)

async def get_or_load(key: str, load, ttl: int = 60):
    now = time.monotonic()
    hit = _local.get(key)
    if hit and hit[0] > now:
        return hit[1]
    if key in _inflight:
        return await _inflight[key]
    fut = asyncio.get_running_loop().create_future()
    _inflight[key] = fut
    try:
        try:
            raw = await redis.get(key)                      # shared layer; a cache outage must not fail the request
        except Exception:
            raw = None
        value = json.loads(raw) if raw else await load()
        if raw is None:
            try:
                await redis.set(key, json.dumps(value), ex=ttl + random.randint(0, ttl // 10))
            except Exception:
                pass
        _local[key] = (now + min(ttl, 10), value)           # short local TTL keeps instances roughly consistent
        fut.set_result(value)
        return value
    except Exception as e:
        fut.set_exception(e)
        raise
    finally:
        _inflight.pop(key, None)
```

## Postgres-only options before adding a cache server

| Need | Postgres feature | Notes |
|---|---|---|
| Expensive aggregate read often (dashboards, leaderboards) | `materialized view` + `refresh materialized view concurrently` from a job | Needs a unique index for `concurrently`; staleness = refresh interval |
| Per-request counters with high write rate | Batch in memory, flush every few seconds with one `insert ... on conflict do update` | Accept small loss on crash, or write to a queue table |
| Throwaway cache table | `unlogged table` | Faster writes, emptied after a crash; not replicated |
| "Has anything changed?" | A `version` or `updated_at` column used as the ETag | Cheapest possible 304s |
| Cross-instance invalidation | `LISTEN/NOTIFY` on `cache_invalidate` | Fine for low volume; messages are lost if no listener is connected |

## Second worked example — Discord bot caches (memory is the bill)

A Discord bot's biggest cost is usually RAM, not CPU, and most of that RAM is the library's gateway cache of members, messages and presences. "Cache less" is the scaling move. Full architecture: [[Discord Bot Architecture and Scaling]].

1. **Ask for fewer intents.** Without `GuildPresences` and `GuildMembers`, the gateway sends far less data. Only request privileged intents the feature truly needs.
2. **Cap the library caches.** discord.js: `makeCache: Options.cacheWithLimits({ MessageManager: 0, PresenceManager: 0, GuildMemberManager: { maxSize: 200, keepOverLimit: m => m.id === m.client.user.id } })` plus `sweepers` to drop old entries (option names from discord.js v14 docs as remembered; check your version). discord.py: `member_cache_flags` and `max_messages=None`.
3. **Cache your own data, not Discord's.** Guild settings (prefix, locale, enabled modules, premium flag) are read on every command: keep them in an in-process TTL cache (60 s) keyed by `guild_id`, invalidated by pub/sub when the dashboard saves.
4. **Shared state across shards** (cooldowns, global rate limits, "one giveaway draw at a time") goes in Valkey/Redis, not process memory: shards are separate processes.
5. **Never cache permissions for long.** Role changes must apply on the next command; fetch member permissions from the interaction payload (Discord includes resolved permissions on interactions) rather than from a stale cache.
6. **Measure:** export `process_resident_memory_bytes` per shard and the cache sizes; alert at 80 % of the container limit.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding Redis to a single-instance app "for performance" | Measure first; in-process cache is faster and has no network hop |
| Caching the result of an authenticated endpoint under a key without the user/tenant ID | Key = `tenant:{t}:user:{u}:...` or don't cache |
| `SET` on write instead of `DEL` | Delete; let the next read repopulate |
| No TTL on keys ("we'll invalidate properly") | Always a TTL as a backstop |
| `KEYS *` / `SCAN` to invalidate in production | Tag sets or versioned key prefixes |
| Treating the cache as the source of truth for counters (credits, stock) | Postgres is the truth; cache is a copy |
| Caching errors and empty responses for minutes | Negative cache only "not found", and for seconds |
| Forgetting that serverless instances each have their own memory | Use a shared cache or accept per-instance warm-up |
| Load testing from the same box as the server | Generate load from a separate machine or a cloud runner |

## More FAQ

**Upstash or self-hosted Valkey?** Serverless/edge runtimes (Workers, Vercel functions) can't keep TCP connections well, so an HTTP-based cache (Upstash) fits there. A VPS or container platform: Valkey in Compose. Prices **unverified**.

**How long should a CDN cache an API response?** Public config: `max-age=60–300` plus `stale-while-revalidate`. Never cache personalised JSON at the CDN.

**What about game servers or realtime rooms?** State lives in the room process; caching is irrelevant. Scale by number of rooms per box; see [[Game Backends beyond Roblox]].

**My cache hit ratio is 30 %. Is caching pointless?** Check the key design first (per-user keys on shared data, timestamps in keys). If reads are truly unique, drop the cache and index the query.

## Unverified / changes fast
- discord.js `cacheWithLimits` / `sweepers` option names in the current major version.
- Package name for the Redis output cache store in .NET 10.
- Valkey 9 and Memorystore GA dates (secondary sources).
- Cloudflare cache rule details for JSON APIs.
- Garnet/Dragonfly maturity and licences (not evaluated).
- Managed cache prices (Upstash, Redis Cloud, ElastiCache) not checked this pass.
- Cloudflare free-plan cache-rule limits.

## Real-world references
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — LRU, W-TinyLFU, token bucket, sliding windows, consistent hashing: the algorithms behind these caches and limiters.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Figma scaling Postgres, Discord's message store, Cloudflare Workers at the edge: how far "fix the database first" goes.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Cloudflare 2019 regex and 2025 feature-file incidents (edge config can take everything down) and retry-storm patterns.
- [[Reference Repos - Backends and APIs]] — dotnet/eShop and Aspire samples show HybridCache/Redis wiring in real code.
- HybridCache docs — https://learn.microsoft.com/aspnet/core/performance/caching/hybrid
- Output caching docs — https://learn.microsoft.com/aspnet/core/performance/caching/output
- Valkey 9 coverage — https://www.theregister.com/2025/09/29/valkey_9/

## Sources
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview and release coverage (InfoQ, 2026-11) — .NET 11 GA 2026-11-10, STS; .NET 8 and 9 end of support the same day (checked 2026-12-01)
- https://www.theregister.com/2025/05/01/redis_returns_to_open_source/ — Redis AGPL tri-licence (earlier pass)
- https://sdtimes.com/os/open-source-wins-again-redis-adds-gnu-agpl-license-to-its-offering/ — Redis AGPL (earlier pass)
- https://www.theregister.com/2025/09/29/valkey_9/ — Valkey 9 (earlier pass)
- https://encore.dev/articles/valkey-vs-redis — comparison (earlier pass)
- https://dev.to/synsun/redis-vs-valkey-in-2026-what-the-license-fork-actually-changed-1kni — 2026 comparison (earlier pass)
- https://www.cloudmagazin.com/en/2026/04/10/valkey-9-redis-fork-cloud-cache-landscape/ — managed Valkey landscape (earlier pass)
- https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit — per-instance limits (checked 2026-11)
- https://learn.microsoft.com/aspnet/core/performance/caching/hybrid — HybridCache (from docs; verify current API)
- https://learn.microsoft.com/aspnet/core/performance/caching/output — output caching defaults (from docs; verify)

## Related
- [[Read Replicas, Connection Pooling and Multi-Region Postgres]] (added 2026-12-01)
- [[Backend & Data MOC]] · [[API Styles and Realtime]] · [[Background Jobs and Queues]]
- [[Databases SQL Engines and NoSQL]] · [[Deploying Backends Docker PaaS and VPS]] · [[File Storage and CDNs]]
- [[Observability Logs Metrics Traces and Uptime]] · [[Benchmarks and Performance Tests]] · [[Architecture Anti-Patterns Checklist]]
- [[Discord Bot Architecture and Scaling]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[Game Backends beyond Roblox]]
