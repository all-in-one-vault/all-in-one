---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, backend, search, analytics, telemetry, postgres, clickhouse, duckdb, meilisearch]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "When Postgres is enough and when to add a search engine or analytics store: Postgres full-text + pg_trgm with EF Core 10, Meilisearch (MIT Community Edition) vs Typesense (GPL-3) synced through an outbox, and a privacy-safe telemetry pipeline from app → ingest API → Postgres or ClickHouse → Parquet on R2 queried with DuckDB, with thresholds, code and costs."
use-when: ["adding search to a web app, store, docs site or admin console", "deciding between Postgres full-text search, Meilisearch and Typesense", "building opt-in telemetry or crash analytics for a desktop app or game", "Postgres analytics queries getting slow", "choosing between ClickHouse and DuckDB", "keeping a search index in step with the database"]
stack: [csharp, dotnet, aspnet-core, efcore, postgres, meilisearch, typesense, clickhouse, duckdb, parquet, cloudflare-r2, typescript]
level: intermediate
---

# Search and Analytics at Scale

> [!summary] TL;DR
> - **Search:** start with **Postgres full-text search** (`tsvector` generated column + GIN, `websearch_to_tsquery`) plus **`pg_trgm`** for typo-tolerant name lookups. Move to **Meilisearch** (Community Edition, MIT) or **Typesense** (GPL-3.0) when you need instant search-as-you-type with typo tolerance, facets and ranking rules across 100k+ documents, or search is a selling point.
> - **Meilisearch licence split:** Community Edition is MIT; the **Enterprise Edition (BUSL-1.1)** adds sharding/replication (v1.37+) and needs a commercial licence in production. One node is plenty for an indie app.
> - **Analytics:** keep events in **Postgres** (monthly partitions, BRIN on time, nightly rollups) until queries over raw events take seconds. Then either **DuckDB over Parquet files in R2** (no server, pennies) or **ClickHouse** (a server; best for live dashboards over billions of rows).
> - **Telemetry pipeline:** app batches events → `POST /v1/telemetry` (validate, drop PII, cap rates) → buffer → staging table → hourly export to Parquet → DuckDB/ClickHouse. Opt-in, pseudonymous install IDs, 13-month retention.
> - Index sync is always **outbox → worker → engine**, never "write to DB, then write to search" in the request.

## Use this note when
- You need a search box and wonder if Postgres can do it.
- You are building telemetry, crash or usage analytics and want to know where events should live.
- An analytics query on Postgres is slow and you're tempted by a new database.
- Wrong note? Which metrics to track and how to read them: [[Analytics and Metrics for a Paid Desktop App]], [[Product Metrics for Solo Builders]]. Hosted product analytics (PostHog etc.) and crash reporting: [[Analytics Crash Reporting and Experiments]]. Logs/traces/metrics of the backend itself: [[Observability Logs Metrics Traces and Uptime]]. Consent and lawful basis for telemetry: [[GDPR and Data Protection for Small Apps]], [[Web Analytics, Privacy and Cookie Consent]]. Vector/semantic search: [[RAG - Embeddings, Chunking and Vector Stores]].

## Part 1: Search

### Options

| Engine | Licence | Runs as | Typo tolerance | Facets | Best for | Cost |
|---|---|---|---|---|---|---|
| **Postgres FTS** (`tsvector`, GIN) | PostgreSQL | Your DB | No (stemming only) | DIY with `group by` | Docs, notes, tickets, admin search | Free |
| **`pg_trgm`** | PostgreSQL | Extension | Yes (similarity) | — | Names, emails, game titles, fuzzy "did you mean" | Free |
| **ParadeDB `pg_search`** | AGPL-3.0 (**unverified**) | Postgres extension (BM25) | Some | Yes | BM25 ranking without a second service | Free self-host; not on most managed Postgres |
| **Meilisearch CE** | MIT | Single Rust binary, ~100–500 MB RAM for small indexes | Yes | Yes | Search-as-you-type, storefronts, docs, game wikis | Free self-host; Cloud from ~$30/month (**re-check**) |
| **Typesense** | GPL-3.0 | Single C++ binary, index held in RAM | Yes | Yes | Same as Meili; strong geo + vector; v30 in 2026 | Free self-host; Typesense Cloud by RAM size (**re-check**) |
| **OpenSearch / Elasticsearch** | Apache-2.0 / AGPL+SSPL+ELv2 | JVM cluster | Yes | Yes | Logs at scale, complex relevance | Heavy for a solo dev |
| **Algolia** | Proprietary | Hosted | Yes | Yes | Zero ops, great UI kits | Per search request; gets pricey (**re-check**) |

GPL-3.0 on Typesense matters only if you modify and distribute the server; calling it over HTTP from a closed-source app is the normal case (not legal advice).

### When each is worth it

| Situation | Pick |
|---|---|
| < 1M rows, search inside one user's or org's data (notes, recipes, tickets) | Postgres FTS + `pg_trgm` |
| Admin console: find customer by partial email/name/key hint | `pg_trgm` index on `email`, `name` |
| Public catalogue/docs/wiki, search-as-you-type, typos, facets | Meilisearch or Typesense |
| Multi-tenant SaaS search with per-tenant filtering | Meilisearch tenant tokens / Typesense scoped API keys, or Postgres with `org_id` filter |
| E2E-encrypted data (private notes, password manager) | **Server can't search.** Search locally on the client (SQLite FTS5 in the app) |
| Semantic "find similar" | pgvector ([[RAG - Embeddings, Chunking and Vector Stores]]); Meili/Typesense hybrid search if already running |

### Postgres full-text search with EF Core 10 (Npgsql)

Not run — check before use.
```csharp
// Data/Article.cs — generated tsvector column + GIN index, maintained by Postgres
public sealed class Article
{
    public Guid Id { get; set; }
    public Guid OrgId { get; set; }
    public required string Title { get; set; }
    public required string Body { get; set; }
    public NpgsqlTypes.NpgsqlTsVector SearchVector { get; set; } = null!;
}

// OnModelCreating
b.Entity<Article>()
 .HasGeneratedTsVectorColumn(a => a.SearchVector, "english", a => new { a.Title, a.Body })
 .HasIndex(a => a.SearchVector).HasMethod("GIN");

// Query: Google-like syntax ("pasta -mushroom \"quick dinner\""), ranked, tenant-scoped, paged
app.MapGet("/v1/orgs/{orgId:guid}/articles/search", async (Guid orgId, string q, AppDb db, CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(q) || q.Length > 200) return Results.BadRequest();
    var query = EF.Functions.WebSearchToTsQuery("english", q);
    var hits = await db.Articles
        .Where(a => a.OrgId == orgId && a.SearchVector.Matches(query))
        .OrderByDescending(a => a.SearchVector.RankCoverDensity(query))
        .Select(a => new { a.Id, a.Title, Snippet = a.Body.Substring(0, 160) })   // SQL substring; use ts_headline for highlights
        .Take(20).ToListAsync(ct);
    return Results.Ok(hits);
});
```

Not run — check before use.
```sql
-- Fuzzy lookups for names/emails (admin search, game titles)
create extension if not exists pg_trgm;
create extension if not exists unaccent;
create index users_email_trgm on users using gin (email gin_trgm_ops);
create index games_title_trgm on games using gin (lower(title) gin_trgm_ops);

-- "valornt" still finds "Valorant"; % uses pg_trgm.similarity_threshold (default 0.3)
select id, title, similarity(lower(title), 'valornt') as score
from games
where lower(title) % 'valornt'
order by score desc
limit 10;

-- Highlighted snippet for FTS results (do this only for the 20 rows you return; it's slow on many rows)
select id, ts_headline('english', body, websearch_to_tsquery('english', 'quick dinner'),
                       'MaxFragments=2, MaxWords=20, MinWords=5') as snippet
from articles where id = any(:ids);
```

Notes: pick the text-search config per language (`'english'`, `'simple'` for names/codes); use `'simple'` for mixed-language content. An `ILIKE '%x%'` query can use a trigram GIN index too.

### Meilisearch: indexing through the outbox

Write the DB change and an outbox job in one transaction; a worker pushes to the engine. A nightly job reindexes everything (to a new index, then swaps) so drift heals itself.

Not run — check before use.
```csharp
// Search/MeiliClient.cs — plain HttpClient against the Meilisearch REST API (an official .NET client also exists: check it)
public sealed class MeiliClient(HttpClient http)  // BaseAddress = MEILI_URL; Authorization: Bearer MEILI_ADMIN_KEY (env)
{
    public async Task UpsertAsync<T>(string index, IReadOnlyList<T> docs, CancellationToken ct)
    {
        using var res = await http.PostAsJsonAsync($"indexes/{index}/documents?primaryKey=id", docs, ct);
        res.EnsureSuccessStatusCode();                      // returns a task uid; indexing is async on the server
    }
    public async Task DeleteAsync(string index, IReadOnlyList<string> ids, CancellationToken ct)
    {
        using var res = await http.PostAsJsonAsync($"indexes/{index}/documents/delete-batch", ids, ct);
        res.EnsureSuccessStatusCode();
    }
    public async Task ConfigureAsync(string index, CancellationToken ct)
    {
        using var res = await http.PatchAsJsonAsync($"indexes/{index}/settings", new
        {
            searchableAttributes = new[] { "title", "tags", "body" },          // order = importance
            filterableAttributes = new[] { "org_id", "tags", "published" },
            sortableAttributes = new[] { "updated_at" },
            displayedAttributes = new[] { "id", "title", "tags", "updated_at" }
        }, ct);
        res.EnsureSuccessStatusCode();
    }
}

// Jobs/SearchIndexJob.cs — handles "search_upsert"/"search_delete" jobs written by the outbox (see Background Jobs note)
public sealed class SearchIndexJob(AppDb db, MeiliClient meili) : IJobHandler
{
    public string Kind => "search_sync";
    public async Task HandleAsync(JsonDocument payload, CancellationToken ct)
    {
        var ids = payload.RootElement.GetProperty("articleIds").EnumerateArray().Select(x => x.GetGuid()).ToList();
        var rows = await db.Articles.IgnoreQueryFilters().Where(a => ids.Contains(a.Id))
            .Select(a => new { id = a.Id.ToString(), org_id = a.OrgId.ToString(), title = a.Title,
                               body = a.Body.Length > 20_000 ? a.Body.Substring(0, 20_000) : a.Body,
                               updated_at = DateTimeOffset.UtcNow.ToUnixTimeSeconds() })
            .ToListAsync(ct);
        var missing = ids.Except(rows.Select(r => Guid.Parse(r.id))).Select(g => g.ToString()).ToList();
        if (rows.Count > 0) await meili.UpsertAsync("articles", rows, ct);
        if (missing.Count > 0) await meili.DeleteAsync("articles", missing, ct);   // deleted in DB → delete in index
    }
}
```

Multi-tenant search: never let the browser hold the admin key. Either proxy searches through your API (adds `filter: org_id = X`), or mint a **Meilisearch tenant token** (a JWT signed with a search API key, embedding a forced filter) per user session. Typesense's equivalent is a **scoped search API key** with embedded `filter_by`.

## Part 2: Analytics and telemetry

### Where events should live

| Stage | Volume (rule of thumb, **judgement**) | Store | Query with |
|---|---|---|---|
| Launch | < 10M events total | Postgres table, monthly partitions | SQL, Grafana, Metabase |
| Growing | 10M–500M, dashboards still fine on rollups | Postgres raw (90 days) + daily rollup tables; raw archived to Parquet on R2 | SQL on rollups; DuckDB on Parquet for deep dives |
| Big | 500M+ or many ad-hoc queries over raw events | ClickHouse (self-hosted on a 4–8 GB VPS, or ClickHouse Cloud) | SQL, Grafana ClickHouse plugin |
| Any stage, zero ops | Any | Hosted product analytics (PostHog etc.) | Their UI ([[Analytics Crash Reporting and Experiments]]) |

| | DuckDB | ClickHouse |
|---|---|---|
| What | In-process analytical DB (like SQLite for analytics) | Columnar database server |
| Ops | None: a library/CLI; data in Parquet files | A service to run, back up, upgrade |
| Concurrency | One process; not a multi-user server | Many users, live dashboards |
| Ingest | Batch files | Streaming inserts (batch them), async inserts |
| Sweet spot | Weekly analysis, notebooks, cron reports, one admin | Real-time dashboards, high ingest, billions of rows |
| 2026 status | 1.4.x LTS line (to 2026-09) and 1.5.x stable; 2.0 on the release calendar for 2026-09 (**check** if shipped) | Monthly releases + LTS (**check** current) |

### Telemetry rules (privacy-safe by design)
- **Opt-in** for a paid desktop app in the UK/EU unless strictly necessary for the service (crash reporting is a judgement call — see the GDPR note).
- **Install ID** = random UUID generated on first run, not tied to the account unless the user signs in and agrees. Never send hardware IDs, usernames, file paths, window titles or game process lists with user names in them.
- **Allowlist event names and properties** on the server; drop anything else.
- **No IP storage:** use the IP only for coarse country (then drop it) and for rate limiting.
- **Retention:** raw 13 months, rollups indefinitely (they're aggregate).
- **Sample** high-frequency events (e.g. FPS samples) on the client.

### Ingest endpoint (ASP.NET Core 10) with a buffered writer

Not run — check before use.
```csharp
// Telemetry/Ingest.cs
public sealed record TelemetryBatch(Guid InstallId, string AppVersion, string Os, IReadOnlyList<TelemetryEvent> Events);
public sealed record TelemetryEvent(string Name, DateTimeOffset At, Dictionary<string, JsonElement>? Props);

public static class TelemetrySchema
{
    // Allowlist: event → allowed props. Anything else is dropped.
    public static readonly Dictionary<string, HashSet<string>> Allowed = new()
    {
        ["app_started"]     = ["startup_ms", "launch_source"],
        ["capture_taken"]   = ["capture_mode", "output_format", "display_count"],
        ["feature_used"]    = ["feature"],
        ["error_shown"]     = ["code"],
    };
}

public sealed class TelemetryBuffer
{
    public Channel<TelemetryRow> Channel { get; } = System.Threading.Channels.Channel.CreateBounded<TelemetryRow>(
        new BoundedChannelOptions(50_000) { FullMode = BoundedChannelFullMode.DropWrite });   // shed load, never block requests
}
public sealed record TelemetryRow(DateTimeOffset At, DateTimeOffset ReceivedAt, Guid InstallId, string Event,
                                  string AppVersion, string Os, string Country, string PropsJson);

app.MapPost("/v1/telemetry", (TelemetryBatch batch, HttpContext http, TelemetryBuffer buf, TimeProvider clock) =>
{
    if (batch.Events.Count is 0 or > 200) return Results.BadRequest();
    var now = clock.GetUtcNow();
    var country = http.Request.Headers["CF-IPCountry"].FirstOrDefault() ?? "XX";   // behind Cloudflare; IP itself never stored
    foreach (var e in batch.Events)
    {
        if (!TelemetrySchema.Allowed.TryGetValue(e.Name, out var allowed)) continue;
        if (e.At < now.AddDays(-7) || e.At > now.AddMinutes(5)) continue;           // clock skew / replay guard
        var props = (e.Props ?? []).Where(p => allowed.Contains(p.Key) && p.Value.ValueKind is JsonValueKind.String
                                              or JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False)
                                   .ToDictionary(p => p.Key, p => p.Value);
        buf.Channel.Writer.TryWrite(new TelemetryRow(e.At, now, batch.InstallId, e.Name, batch.AppVersion[..Math.Min(20, batch.AppVersion.Length)],
                                                     batch.Os[..Math.Min(20, batch.Os.Length)], country, JsonSerializer.Serialize(props)));
    }
    return Results.Accepted();
}).AllowAnonymous().RequireRateLimiting("telemetry");   // partition by install id + IP, e.g. 30 batches/min

// Telemetry/TelemetryWriter.cs — flush every 5 s or 5,000 rows to Postgres with binary COPY
public sealed class TelemetryWriter(TelemetryBuffer buf, NpgsqlDataSource ds, ILogger<TelemetryWriter> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var batch = new List<TelemetryRow>(5_000);
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (!ct.IsCancellationRequested)
        {
            while (batch.Count < 5_000 && buf.Channel.Reader.TryRead(out var row)) batch.Add(row);
            if (batch.Count == 0) { await timer.WaitForNextTickAsync(ct); continue; }
            try
            {
                await using var conn = await ds.OpenConnectionAsync(ct);
                await using var w = await conn.BeginBinaryImportAsync(
                    "copy telemetry_events (at, received_at, install_id, event, app_version, os, country, props) from stdin (format binary)", ct);
                foreach (var r in batch)
                {
                    await w.StartRowAsync(ct);
                    await w.WriteAsync(r.At, NpgsqlTypes.NpgsqlDbType.TimestampTz, ct);
                    await w.WriteAsync(r.ReceivedAt, NpgsqlTypes.NpgsqlDbType.TimestampTz, ct);
                    await w.WriteAsync(r.InstallId, NpgsqlTypes.NpgsqlDbType.Uuid, ct);
                    await w.WriteAsync(r.Event, ct); await w.WriteAsync(r.AppVersion, ct); await w.WriteAsync(r.Os, ct);
                    await w.WriteAsync(r.Country, ct);
                    await w.WriteAsync(r.PropsJson, NpgsqlTypes.NpgsqlDbType.Jsonb, ct);
                }
                await w.CompleteAsync(ct);
                batch.Clear();
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                log.LogError(ex, "Telemetry flush failed; {Count} rows retained", batch.Count);
                if (batch.Count > 20_000) batch.Clear();          // don't grow forever; telemetry is lossy by design
                await Task.Delay(TimeSpan.FromSeconds(10), ct);
            }
        }
    }
}
```

Telemetry is allowed to be lossy (bounded channel, drop on overflow). Licence and payment events are not: those go through the outbox ([[Background Jobs and Queues]]).

### Postgres layout for events

Not run — check before use.
```sql
create table telemetry_events (
  at timestamptz not null,
  received_at timestamptz not null,
  install_id uuid not null,
  event text not null,
  app_version text not null,
  os text not null,
  country char(2) not null,
  props jsonb not null default '{}'
) partition by range (at);

create table telemetry_events_2026_11 partition of telemetry_events
  for values from ('2026-11-01') to ('2026-12-01');
create table telemetry_events_2026_12 partition of telemetry_events
  for values from ('2026-12-01') to ('2027-01-01');
create index on telemetry_events using brin (at);          -- tiny index, great for append-only time data
create index on telemetry_events (event, at);

-- Nightly rollup (idempotent per day)
create table telemetry_daily (
  day date not null, event text not null, app_version text not null, country char(2) not null,
  events bigint not null, installs bigint not null,
  primary key (day, event, app_version, country)
);
insert into telemetry_daily
select at::date, event, app_version, country, count(*), count(distinct install_id)
from telemetry_events
where at >= date '2026-11-27' and at < date '2026-11-28'
group by 1, 2, 3, 4
on conflict (day, event, app_version, country) do update set events = excluded.events, installs = excluded.installs;

-- Retention: drop whole partitions (instant, no vacuum) after export to Parquet
-- drop table telemetry_events_2025_10;
```

Create next month's partition in a monthly job (or use `pg_partman`).

### Archive to Parquet on R2 and query with DuckDB

DuckDB can attach Postgres and write Parquet straight to R2, so the "pipeline" is one SQL script run by cron.

Not run — check before use.
```sql
-- export_month.sql — run with: duckdb -c ".read export_month.sql"   (DuckDB 1.4+)
INSTALL postgres; LOAD postgres;
INSTALL httpfs;   LOAD httpfs;

CREATE SECRET r2 (TYPE r2, KEY_ID getenv('R2_KEY_ID'), SECRET getenv('R2_SECRET'), ACCOUNT_ID getenv('R2_ACCOUNT_ID'));
ATTACH getenv('PG_DSN') AS pg (TYPE postgres, READ_ONLY);

COPY (
  SELECT at, install_id, event, app_version, os, country, props::VARCHAR AS props,
         strftime(at, '%Y-%m') AS month
  FROM pg.public.telemetry_events_2026_10
) TO 'r2://telemetry-archive/events' (FORMAT parquet, PARTITION_BY (month), COMPRESSION zstd, OVERWRITE_OR_IGNORE);
```

Not run — check before use.
```sql
-- analysis.sql — ad-hoc questions over a year of events, from a laptop
CREATE SECRET r2 (TYPE r2, KEY_ID getenv('R2_KEY_ID'), SECRET getenv('R2_SECRET'), ACCOUNT_ID getenv('R2_ACCOUNT_ID'));

-- Weekly active installs by app version
SELECT date_trunc('week', at) AS week, app_version, count(DISTINCT install_id) AS wai
FROM read_parquet('r2://telemetry-archive/events/*/*.parquet', hive_partitioning = true)
WHERE month >= '2026-01'
GROUP BY ALL ORDER BY week, app_version;

-- Which capture modes are used most
SELECT json_extract_string(props, '$.capture_mode') AS mode, count(*) AS uses
FROM read_parquet('r2://telemetry-archive/events/*/*.parquet', hive_partitioning = true)
WHERE event = 'capture_taken'
GROUP BY ALL ORDER BY uses DESC;
```

R2 has no egress fees, so querying from home is free apart from class B operations ([[File Storage and CDNs]]). From .NET, `DuckDB.NET.Data` runs the same SQL in-process for scheduled reports.

### ClickHouse, when you get there

Not run — check before use.
```sql
CREATE TABLE telemetry_events
(
    at          DateTime64(3, 'UTC'),
    install_id  UUID,
    event       LowCardinality(String),
    app_version LowCardinality(String),
    os          LowCardinality(String),
    country     LowCardinality(FixedString(2)),
    props       String CODEC(ZSTD(3))          -- JSON text; or the JSON type in recent versions (check)
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(at)
ORDER BY (event, app_version, at)
TTL toDateTime(at) + INTERVAL 13 MONTH DELETE;

-- Live rollup maintained on insert
CREATE TABLE telemetry_daily (day Date, event LowCardinality(String), installs AggregateFunction(uniq, UUID), events SimpleAggregateFunction(sum, UInt64))
ENGINE = AggregatingMergeTree ORDER BY (event, day);
CREATE MATERIALIZED VIEW telemetry_daily_mv TO telemetry_daily AS
SELECT toDate(at) AS day, event, uniqState(install_id) AS installs, count() AS events
FROM telemetry_events GROUP BY day, event;
-- Query: SELECT day, event, uniqMerge(installs), sum(events) FROM telemetry_daily GROUP BY day, event;
```

Not run — check before use.
```csharp
// Telemetry/ClickHouseSink.cs — swap the Postgres COPY for this; HTTP interface, JSONEachRow, async inserts
public sealed class ClickHouseSink(HttpClient http)   // BaseAddress = CLICKHOUSE_URL; basic auth from env
{
    public async Task InsertAsync(IReadOnlyList<TelemetryRow> rows, CancellationToken ct)
    {
        var sb = new StringBuilder(rows.Count * 200);
        foreach (var r in rows)
            sb.Append(JsonSerializer.Serialize(new { at = r.At.UtcDateTime.ToString("yyyy-MM-dd HH:mm:ss.fff"), install_id = r.InstallId,
                                                     @event = r.Event, app_version = r.AppVersion, os = r.Os, country = r.Country,
                                                     props = r.PropsJson })).Append('\n');
        var q = Uri.EscapeDataString("INSERT INTO telemetry_events FORMAT JSONEachRow");
        using var content = new StringContent(sb.ToString(), Encoding.UTF8, "application/x-ndjson");
        using var res = await http.PostAsync($"/?query={q}&async_insert=1&wait_for_async_insert=1", content, ct);
        res.EnsureSuccessStatusCode();
    }
}
```

ClickHouse wants **few, large inserts** (thousands of rows each, at most a few per second); the 5-second buffer above already does that. Self-hosting: one node on a 4–8 GB VPS handles a lot; back it up with `BACKUP … TO S3(…)` to R2 (**check** syntax for your version).

## Decision guide

| If… | Then |
|---|---|
| Search inside a user's own data, < 1M rows | Postgres FTS + `pg_trgm` |
| Public search box with instant results and typos | Meilisearch CE (MIT) on the same VPS, synced by outbox |
| Need geo search or vector + keyword in one engine | Typesense or Meilisearch hybrid search |
| E2E-encrypted content | Client-side search only |
| Telemetry, < 10M events | Postgres partitions + rollups |
| Want year-long ad-hoc analysis cheaply | Monthly Parquet on R2 + DuckDB |
| Live dashboards over 500M+ events, many viewers | ClickHouse |
| Don't want to run anything | PostHog or similar hosted analytics ([[Analytics Crash Reporting and Experiments]]) |
| Tempted by Elasticsearch | Only for log search at scale, and even then Grafana Loki or a hosted log service is cheaper |

## Worked example

**Questions (2026-11-28)** for a small studio with two products, a Windows screenshot tool and a recipe web app: (1) "Since screenshot-tool 2.4.0 shipped on 2026-11-10 (new annotation editor), do more installs take captures, split by capture mode?" (2) "Add search to the public recipe library on the website (3,000 recipes, typo-tolerant)." Budget: nothing extra.

**Step 1 — answer (1) from rollups first.** The nightly `telemetry_daily` table already holds installs per event/version/day.

Not run — check before use.
```sql
-- Share of active installs that took a capture, per version, last 14 days
with active as (
  select day, app_version, installs from telemetry_daily where event = 'app_started' and day >= current_date - 14
), applied as (
  select day, app_version, installs from telemetry_daily where event = 'capture_taken' and day >= current_date - 14
)
select a.app_version,
       round(100.0 * sum(p.installs) / nullif(sum(a.installs), 0), 1) as pct_installs_capturing
from active a left join applied p using (day, app_version)
group by a.app_version order by a.app_version;
-- Caveat: summing daily distinct counts over days overcounts repeat installs; fine for a version comparison, not for absolute WAU
```

**Step 2 — the capture-mode split needs raw props, so use DuckDB on the Parquet archive plus the live partition**, from your Windows PC.

Not run — check before use.
```powershell
$env:R2_KEY_ID = (Get-Secret R2ReadKeyId -AsPlainText); $env:R2_SECRET = (Get-Secret R2ReadSecret -AsPlainText)
$env:R2_ACCOUNT_ID = "YOUR_ACCOUNT_ID"; $env:PG_DSN = (Get-Secret AnalyticsReadDsn -AsPlainText)   # read-only analytics role
duckdb -c ".read mode_split.sql"
```

Not run — check before use.
```sql
-- mode_split.sql
INSTALL postgres; LOAD postgres; INSTALL httpfs; LOAD httpfs;
CREATE SECRET r2 (TYPE r2, KEY_ID getenv('R2_KEY_ID'), SECRET getenv('R2_SECRET'), ACCOUNT_ID getenv('R2_ACCOUNT_ID'));
ATTACH getenv('PG_DSN') AS pg (TYPE postgres, READ_ONLY);

WITH events AS (
  SELECT at, install_id, event, app_version, props::VARCHAR AS props FROM pg.public.telemetry_events_2026_11
)
SELECT CASE WHEN app_version >= '2.4.0' THEN '2.4+' ELSE 'pre-2.4' END AS cohort,
       json_extract_string(props, '$.capture_mode') AS mode,
       count(DISTINCT install_id) FILTER (WHERE event = 'capture_taken') AS capturing,
       count(DISTINCT install_id) FILTER (WHERE event = 'app_started')   AS active,
       round(100.0 * capturing / nullif(active, 0), 1) AS pct
FROM events
WHERE at >= TIMESTAMP '2026-11-10'
GROUP BY ALL ORDER BY cohort, mode;
-- String comparison on versions works only while majors/minors are single digits; use a semver split for real use
```

Result shape: `2.4+ | region | 812 | 1,904 | 42.6`. Write the finding (and the caveats) into the product notes, not just a chart.

**Step 3 — answer (2) with Meilisearch CE on the same VPS** (MIT, ~150 MB RAM for 3,000 documents). Index once from Postgres, then keep it in step via the outbox job above.

Not run — check before use.
```yaml
# compose fragment — not published publicly; the API proxies searches
  meili:
    image: getmeili/meilisearch:v1.37.0     # pin an exact tag you have tested; check the current release
    environment: { MEILI_MASTER_KEY: "${MEILI_MASTER_KEY}", MEILI_ENV: production, MEILI_NO_ANALYTICS: "true" }
    volumes: [meili:/meili_data]
    restart: unless-stopped
```

**Step 4 — the public search endpoint (TypeScript, Hono on the edge Worker or Node)** proxies to Meilisearch with a search-only key and caches popular queries at the CDN.

Not run — check before use.
```ts
app.get("/recipes/search", async (c) => {
  const q = (c.req.query("q") ?? "").slice(0, 80);
  if (q.length < 2) return c.json({ hits: [] });
  const r = await fetch(`${c.env.MEILI_URL}/indexes/recipes/search`, {
    method: "POST",
    headers: { authorization: `Bearer ${c.env.MEILI_SEARCH_KEY}`, "content-type": "application/json" },   // search-only key
    body: JSON.stringify({ q, limit: 10, attributesToRetrieve: ["id", "title", "minutes", "saves"],
                           filter: "published = true" }),
  });
  if (!r.ok) return c.json({ hits: [] }, 503);
  const { hits } = await r.json<{ hits: unknown[] }>();
  return c.json({ hits }, 200, { "cache-control": "public, max-age=300" });   // same answer for everyone
});
```

"spagetti" finds "Spaghetti" through typo tolerance, and "eggplant" finds "aubergine" recipes once you add synonyms (`PUT /indexes/recipes/settings/synonyms`).

**Step 5 — cost check.** Telemetry Parquet for 13 months at ~50,000 events/day compresses to a few GB on R2 (inside or near the 10 GB free tier); DuckDB runs locally; Meilisearch shares the VPS. Extra spend: about zero.

## Pitfalls

| Mistake | Fix |
|---|---|
| `to_tsvector(...)` computed in every query | Generated `tsvector` column + GIN index |
| `plainto_tsquery` on user input with operators | `websearch_to_tsquery` (safe, Google-like) |
| Writing to the search engine in the request | Outbox job; nightly full reindex to a new index + swap |
| Admin key in the browser | Proxy through your API or tenant tokens / scoped keys |
| Forgetting deletes in the index | Worker deletes IDs that no longer exist; reindex heals drift |
| Raw events kept forever | Partition + drop; TTL in ClickHouse; Parquet archive if needed |
| Telemetry with PII in free-form props | Server allowlist per event; strings capped |
| One insert per event into ClickHouse | Batch (5 s / 5k rows) or `async_insert=1` |
| ClickHouse as the app's main DB | Analytics only; transactions stay in Postgres |
| DuckDB used as a shared server | It's in-process; one writer. Use files + many readers, or ClickHouse |
| Meilisearch EE sharding in production without a licence | CE single node, or buy the licence / use Cloud |

## Checklist
- [ ] FTS column + GIN index; `websearch_to_tsquery`; tenant filter in every search query.
- [ ] `pg_trgm` index on admin lookup fields.
- [ ] If Meili/Typesense: outbox sync, delete handling, nightly reindex + swap, keys server-side only, backups of the index are optional (rebuildable).
- [ ] Telemetry opt-in, allowlisted events/props, no IP stored, retention job.
- [ ] Partitions created ahead; old ones exported then dropped.
- [ ] Rollups for dashboards; raw queries only for deep dives.
- [ ] Analytics store isolated from the app's DB connection pool (separate role, statement timeout).

## Quick reference

| Task | Command |
|---|---|
| Run Meilisearch | `docker run -d -p 7700:7700 -e MEILI_MASTER_KEY=$MEILI_MASTER_KEY -e MEILI_ENV=production -v meili:/meili_data getmeili/meilisearch:v1.x` (pin an exact tag) |
| Run Typesense | `docker run -d -p 8108:8108 -v ts:/data typesense/typesense:30.x --data-dir /data --api-key=$TYPESENSE_API_KEY` |
| Run ClickHouse | `docker run -d -p 8123:8123 -e CLICKHOUSE_PASSWORD=$CH_PASSWORD -v ch:/var/lib/clickhouse clickhouse/clickhouse-server:<version>` |
| DuckDB CLI | `winget install DuckDB.cli` (**check** id) or download from duckdb.org |
| Statement timeout for analytics role | `alter role analytics set statement_timeout = '30s';` |

## FAQ

**Is Postgres full-text search good enough?** For search inside one user's or org's data, admin lookups and docs under about a million rows, yes. Add Meilisearch or Typesense when instant, typo-tolerant search-as-you-type is a product feature.

**Meilisearch or Typesense?** Both are single binaries with typo tolerance and facets. Meilisearch CE is MIT (sharding needs the BUSL Enterprise Edition); Typesense is GPL-3.0 and keeps the index in RAM. For one node, pick whichever API you prefer.

**Do I need to back up the search index?** No; it's rebuildable from Postgres. Back up the database and keep a reindex job that builds a new index and swaps it in.

**Will telemetry analytics need ClickHouse?** Not until raw-event queries over Postgres take seconds even with partitions and rollups (rule of thumb: hundreds of millions of events). DuckDB over Parquet on R2 covers deep dives cheaply before that.

**Is telemetry with a random install ID anonymous?** It's pseudonymous, which is still personal data under UK GDPR. Opt-in, allowlisted events, no IPs stored, 13-month raw retention, and a delete-by-install-ID endpoint. See [[GDPR and Data Protection for Small Apps]].

**Can I search end-to-end encrypted items on the server?** No. Search runs on the client over its decrypted local copy (SQLite FTS5). Don't add server-side "blind index" tricks to an end-to-end encrypted app (notes, password manager) unless you've reviewed the leakage carefully.

**What does hosted analytics cost compared with this?** PostHog and similar have generous free tiers for events (**unverified** current limits) and save building dashboards. The pipeline here wins on privacy control and cost at volume. See [[Analytics Crash Reporting and Experiments]].

**How do I keep game-leaderboard search fast?** It's usually a `pg_trgm` index on display names plus the leaderboard's `(season, score desc)` index; no search engine needed.

## What great looks like

| Area | Acceptance check |
|---|---|
| Relevance | A saved list of 20–50 real queries with expected top results ("golden queries"); a test or script reports how many expected results appear in the top 5, run before and after ranking changes |
| Tenant safety | Every search request is filtered by tenant/user on the server (or uses a scoped tenant token); a test searches as user B for user A's unique term and gets nothing |
| Freshness | Index lag (time from DB write to searchable) is a metric; target stated (e.g. < 10 s) |
| Rebuildability | A full reindex into a new index + alias swap runs without downtime and is scheduled or one command away |
| Latency | p95 search latency measured at expected corpus size |
| Analytics privacy | Event schema allow-list in code; no free-text fields without length caps; no IPs/emails stored; retention job running |
| Analytics correctness | Rollups reconcile with raw counts on a sample day; dashboards state their time zone |
| Isolation | Analytics queries can't exhaust the app's connection pool or CPU (separate role/timeouts, replica, or separate store) |

## Node and Python snippets

Not run — check before use.
```ts
// Node + Drizzle: Postgres full-text search with tenant filter and ranking
import { sql } from "drizzle-orm";

export async function searchNotes(orgId: string, q: string, limit = 20) {
  return db.execute(sql`
    select id, title, ts_rank_cd(search_vector, query) as rank
    from notes, websearch_to_tsquery('english', ${q}) as query
    where org_id = ${orgId} and search_vector @@ query
    order by rank desc, updated_at desc
    limit ${Math.min(limit, 50)}`);
}

// Meilisearch: issue a short-lived tenant token so the browser can search directly but only its org's docs
import { MeiliSearch } from "meilisearch";
const meili = new MeiliSearch({ host: process.env.MEILI_URL!, apiKey: process.env.MEILI_SEARCH_PARENT_KEY! });
export async function tenantToken(orgId: string) {
  return meili.generateTenantToken(process.env.MEILI_SEARCH_PARENT_KEY_UID!,
    { notes: { filter: `org_id = "${orgId}"` } },                     // orgId comes from the verified session, never the client
    { expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
}
```

Not run — check before use.
```python
# Python: query Parquet telemetry archives on R2 with DuckDB (no server)
import duckdb, os
con = duckdb.connect()
con.execute("install httpfs; load httpfs;")
con.execute(f"""
  create secret r2 (type r2, key_id '{os.environ["R2_KEY_ID"]}', secret '{os.environ["R2_SECRET"]}',
                    account_id '{os.environ["R2_ACCOUNT_ID"]}')""")
rows = con.execute("""
  select app_version, count(*) as crashes
  from read_parquet('r2://telemetry/events/year=2026/month=11/*.parquet', hive_partitioning = true)
  where event = 'crash'
  group by 1 order by 2 desc limit 10
""").fetchall()
```

The `meilisearch` JS method name `generateTenantToken` and its argument order changed between SDK versions; check the current docs. Read R2 credentials from the environment, never inline them in scripts committed to git.

## Second worked example — Discord bot command analytics

**Situation (example):** a bot team wants to know which commands are used, which fail, and which servers churn, without storing message content. Context: [[Discord Bot Architecture and Scaling]] and [[Discord Bot Monetisation and Growth]].

1. **Event schema (allow-listed):** `command_used {command, subcommand, guild_bucket, shard_id, latency_ms, outcome}`, `guild_joined {member_bucket}`, `guild_left {days_installed}`, `premium_started`, `premium_cancelled`. `guild_bucket` is a coarse size band (`<100`, `100–1k`, `1k–10k`, `10k+`), not the guild ID, for product analytics; guild IDs stay in the operational DB.
2. **Write path:** each shard buffers events in memory and flushes every 5 s (or 500 events) to a Postgres `events` table partitioned by day — a few hundred thousand rows a day fits easily.
3. **Rollups:** an hourly job writes `command_daily(day, command, outcome, count, p95_latency_ms)`; dashboards read only rollups.
4. **Archive:** daily partitions older than 30 days are exported to Parquet on R2 and dropped; DuckDB answers ad-hoc questions ("which commands do servers that churn in week one use?").
5. **Privacy:** no user IDs in product analytics; document the processing in the bot's privacy policy; honour guild removal by deleting operational data after the grace period (analytics rollups are aggregate and contain no IDs).
6. **Search, if needed:** tag/FAQ search inside one guild is Postgres FTS with `guild_id` filter; no search engine required.

## Consent rules for telemetry (UK / EU / US)

| | UK | EU | US |
|---|---|---|---|
| Reading/writing on the user's device (cookies, local IDs, SDK telemetry) | PECR: consent unless strictly necessary; the DUAA (in force 2026) added exemptions for some low-risk purposes such as statistical analytics with an opt-out, under conditions | ePrivacy Directive Art. 5(3): consent unless strictly necessary (Digital Omnibus reform proposed, **not adopted** as of the last check) | No general consent rule; state laws (CCPA/CPRA and ~20 others) require notice and opt-out of "sale/sharing" and targeted advertising; honour Global Privacy Control where required |
| Personal data | UK GDPR lawful basis (often legitimate interests for minimal, pseudonymous product analytics) | GDPR lawful basis; DPAs are stricter on analytics without consent | Notice at collection; sensitive data rules vary by state |
| Safe default for all three | Opt-in for desktop/mobile telemetry beyond crash reports, allow-listed events, pseudonymous IDs, short retention, delete-by-ID endpoint | Same | Same, plus a "Do Not Sell or Share" path if any third-party ad tech is involved |

See [[GDPR and Data Protection for Small Apps]] and [[Web Analytics, Privacy and Cookie Consent]] for details.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding Elasticsearch for a few thousand rows | Postgres FTS + `pg_trgm` |
| `ILIKE '%term%'` on big tables without a trigram index | `pg_trgm` GIN index, or FTS |
| Exposing the search engine's admin/master key to the browser | Server proxy or scoped/tenant tokens |
| Dual writes (DB then search) in the request | Outbox + worker + periodic reindex |
| Dashboards querying raw events on every page load | Rollup tables refreshed by jobs |
| Storing IP addresses and user agents "for analytics" | Coarsen or drop at ingest |
| No time zone decision for daily rollups | UTC, stated on every chart |

## More FAQ

**PostHog/Plausible or build it?** Use a hosted or self-hosted product analytics tool for web/mobile funnels and session insights; build the small pipeline here when you need full control of desktop/game telemetry, very low cost at volume, or strict data residency.

**How do I evaluate whether search got better?** Keep the golden-query list, log anonymised queries with zero results, and review the top zero-result queries monthly; add synonyms or content for them.

## Unverified / changes fast
- UK DUAA analytics-cookie exemption conditions (ICO guidance on storage and access technologies) and EU Digital Omnibus status.
- Meilisearch JS `generateTenantToken` signature; DuckDB R2 secret syntax in your version.
- ParadeDB `pg_search` licence and managed-Postgres availability.
- Meilisearch Cloud and Typesense Cloud prices; Algolia pricing.
- DuckDB 2.0 timing (on the release calendar for 2026-09) and whether the R2 secret syntax changed.
- ClickHouse JSON type maturity and `BACKUP TO S3` syntax for your version.
- Volume thresholds in the tables are rules of thumb, not benchmarks.
- Npgsql method names (`RankCoverDensity`, `HasGeneratedTsVectorColumn`) — check the Npgsql EF provider FTS docs for your version.
- The exact current Meilisearch release tag (`v1.37.0` is used as an example) and PostHog free-tier limits.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Plausible: Postgres for the app, ClickHouse for events; the same split this note recommends at scale.
- [[Reference Repos - Backends and APIs]] — Meilisearch (MIT CE) source and examples.
- [[Algorithms for App Developers - Search, Text and Diff]] — inverted indexes, tokenising, fuzzy matching and trigram similarity.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Cloudflare analytics/control-plane outage (2023-11): keep analytics isolated from the product path.
- PostgreSQL full-text search — https://www.postgresql.org/docs/current/textsearch.html
- DuckDB docs — https://duckdb.org/docs/
- ClickHouse docs — https://clickhouse.com/docs

## Sources
- ICO news (2026-02, 2026-06) and law-firm summaries — DUAA commencement, statistical-cookie exemption, PECR fines (searched 2026-12-01)
- European Parliament legislative train / Council documents — Digital Omnibus cookie reform still in negotiation as of the latest result found (May 2026) (searched 2026-12-01)
- https://www.meilisearch.com/docs/resources/self_hosting/enterprise_edition — CE MIT vs EE BUSL-1.1, sharding EE-only (checked 2026-11).
- https://www.meilisearch.com/docs/resources/self_hosting/sharding/overview — sharding/replication need EE v1.37+ (2026-11).
- https://github.com/typesense/typesense — GPL-3.0 server licence (2026-11).
- https://heise.de/-11159109 — Typesense 30.0 release (2026-01, via search summary).
- https://duckdb.org/2025/09/16/announcing-duckdb-140 — 1.4 LTS features (encryption, MERGE, Iceberg writes) (2026-11).
- https://duckdb.org/2026/06/17/announcing-duckdb-145 — 1.4.5 LTS and 1.5.4 stable (2026-11).
- https://www.duckdb.org/release_calendar — LTS end-of-life 2026-09, 2.0.0 entry (2026-11).
- https://www.npgsql.org/efcore/mapping/full-text-search.html — Npgsql FTS mapping (knowledge, **not re-checked**).
- https://www.postgresql.org/docs/current/pgtrgm.html — pg_trgm operators and indexes (knowledge).

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Monetisation and Growth]] · [[Web Analytics, Privacy and Cookie Consent]]
- [[Databases SQL Engines and NoSQL]] — jsonb, full-text basics, pgvector.
- [[Analytics and Metrics for a Paid Desktop App]] · [[Analytics Crash Reporting and Experiments]] · [[Product Metrics for Solo Builders]]
- [[GDPR and Data Protection for Small Apps]] — telemetry lawful basis and retention.
- [[Background Jobs and Queues]] — outbox and workers.
- [[File Storage and CDNs]] — R2 for Parquet archives.
- [[Game Backends beyond Roblox]] — game telemetry.
- [[Backend & Data MOC]]
