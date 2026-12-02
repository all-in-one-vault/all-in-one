---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, databases]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Everyday SQL, transactions and isolation (with EF Core retry code), PostgreSQL vs SQLite vs MySQL vs libSQL/D1 for a solo dev's server, PG 18/19 notes, managed Postgres status in 2026-11, connection pooling, small-VPS tuning, and when NoSQL, jsonb, full-text or pgvector fit."
use-when: ["choosing a server database engine", "writing a race-proof 'max N activations' rule", "deciding between Postgres jsonb and a document DB", "setting up pooling or PgBouncer", "picking managed Postgres (Neon, Supabase, Fly MPG, PlanetScale)"]
stack: [postgres, sqlite, efcore, csharp, sql]
level: intermediate
verified: 2026-11-27
---

# Databases SQL Engines and NoSQL

> [!summary] TL;DR
> - **PostgreSQL is the default** server database (18 is the safe pick; 19 shipped 2026-11-19). SQLite is great inside desktop apps and for single-instance tools. MySQL only when forced.
> - Let the database enforce rules: **unique, foreign key and check constraints** are your last line against races and bugs.
> - For "max N" rules use **unique indexes, `select … for update`, or serializable + retry**. EF Core's `SaveChanges` is already one transaction.
> - Pool connections (Npgsql does by default); put **PgBouncer** or the host's pooler in front when you have many instances or serverless callers.
> - Reach for NoSQL only for a job: cache (Valkey), analytics (ClickHouse/DuckDB), search (Meilisearch). **`jsonb` + partitioned tables** cover most "flexible data" needs; **pgvector** covers embeddings at small scale.

## Use this note when
- You're choosing the engine for a licence/sync/telemetry API.
- You're writing SQL or EF queries that must be correct under concurrency.
- You're wondering whether you need MongoDB, Redis or a vector DB.
- Wrong note? Table design, indexes and migrations: [[Schema Design Indexes and Migrations]]. Client-side storage (SQLite/SQLCipher in the desktop app): [[Local Data Storage and Encryption]]. Where to host Postgres and what it costs: [[Choosing a Backend as a Solo Dev]]. Caches: [[Caching and Scaling Just Enough]]. Embeddings and RAG: [[RAG - Embeddings, Chunking and Vector Stores]].

## SQL in one screen

```sql
-- Read: filter, join, sort, page
select l.id, l.product_id, count(a.id) filter (where a.deactivated_at is null) as active_devices
from licenses l
left join activations a on a.license_id = l.id
where l.user_id = $1
group by l.id
order by l.created_at desc
limit 20;

-- Write
insert into licenses (id, key_hash, product_id, user_id) values ($1, $2, $3, $4);
update activations set last_seen_at = now() where license_id = $1 and machine_id = $2;
delete from sessions where expires_at < now();

-- Upsert (idempotent webhook handling)
insert into webhook_events (id, source) values ($1, 'stripe')
on conflict (id) do nothing
returning id;                -- no row returned = duplicate, skip processing

-- Upsert that updates (settings per user)
insert into user_settings (user_id, json, updated_at) values ($1, $2, now())
on conflict (user_id) do update set json = excluded.json, updated_at = excluded.updated_at;

-- CTE + window: latest activation per licence
with ranked as (
  select a.*, row_number() over (partition by license_id order by last_seen_at desc) as rn
  from activations a
)
select * from ranked where rn = 1;

-- Delete and return what you deleted (for audit)
delete from devices where user_id = $1 and last_seen_at < now() - interval '1 year'
returning id, name;

-- Postgres 15+ MERGE (when upsert logic gets complex)
merge into licenses t
using (select $1::text as key_hash, $2::text as product_id) s on t.key_hash = s.key_hash
when matched then update set product_id = s.product_id
when not matched then insert (id, key_hash, product_id) values (uuidv7(), s.key_hash, s.product_id);
```

| Concept | Remember |
|---|---|
| **JOIN** | `inner` = rows on both sides. `left` = keep all left rows, nulls when there's no match. EF Core 10 has a `LeftJoin` LINQ operator |
| **NULL** | `= null` is never true. Use `is null`. `count(col)` skips nulls. `not in (subquery with a null)` returns nothing; use `not exists` |
| **GROUP BY** | Every selected non-aggregate column must be grouped (or functionally dependent on the primary key, in Postgres) |
| **Parameters** | Always `$1` / `@p` placeholders. Never build SQL by string concatenation (see [[API Security Hardening Checklist]]) |
| **CTE (`with`)** | Names a sub-query. Makes complex queries readable |
| **Window functions** | `row_number() over (partition by user_id order by created_at desc)` for "latest per user" |
| **`returning`** | Get generated IDs or deleted rows back without a second query |
| **`distinct on`** | Postgres shortcut for "first row per group" |
| **`filter (where …)`** | Conditional aggregates in one pass |

## Transactions and isolation

A transaction makes several statements **all-or-nothing** (ACID: atomic, consistent, isolated, durable).

Not run — check before use.
```csharp
await using var tx = await db.Database.BeginTransactionAsync(ct);
db.Licenses.Add(license);
db.Outbox.Add(new OutboxMessage("license.created", license.Id));   // same transaction, see Background Jobs
await db.SaveChangesAsync(ct);
await tx.CommitAsync(ct);
```

(EF Core's `SaveChangesAsync` is already one transaction. You only need an explicit one when you call it more than once or mix in raw SQL.)

If you enabled `EnableRetryOnFailure`, explicit transactions must run inside the execution strategy, so the whole unit retries together:

Not run — check before use.
```csharp
var strategy = db.Database.CreateExecutionStrategy();
await strategy.ExecuteAsync(async () =>
{
    await using var tx = await db.Database.BeginTransactionAsync(ct);
    // ... all reads and writes for this unit ...
    await db.SaveChangesAsync(ct);
    await tx.CommitAsync(ct);
});
```

| Isolation level | Prevents | Postgres default? | Use for |
|---|---|---|---|
| Read committed | Dirty reads | **Yes** | Most CRUD |
| Repeatable read | Non-repeatable reads (Postgres also stops phantoms) | | Reports, consistent exports |
| Serializable | All anomalies, but may fail with a serialization error (SQLSTATE `40001`) you must retry | | Money, counters, "max N activations" races |

**Race-proofing without serializable:**
- Unique constraints (the partial `(license_id, machine_id)` index).
- `select … for update` to lock a row while you check it.
- Optimistic concurrency with a version column (`xmin` in Postgres via Npgsql, or a `RowVersion`).
- Atomic conditional updates: `update … set seats_used = seats_used + 1 where id = $1 and seats_used < max_seats` and check the row count.

Not run — check before use.
```csharp
// "Max N activations" with a row lock on the licence: concurrent activations queue behind each other
var strategy = db.Database.CreateExecutionStrategy();
await strategy.ExecuteAsync(async () =>
{
    await using var tx = await db.Database.BeginTransactionAsync(ct);
    var lic = await db.Licenses
        .FromSql($"select * from licenses where key_hash = {hash} for update")   // parameterised
        .SingleOrDefaultAsync(ct);
    if (lic is null) return;
    var active = await db.Activations.CountAsync(a => a.LicenseId == lic.Id && a.DeactivatedAt == null, ct);
    if (active >= lic.MaxActivations) throw new DomainConflictException("Activation limit reached", "…");
    db.Activations.Add(new Activation { LicenseId = lic.Id, MachineId = machineId, CreatedAt = now, LastSeenAt = now });
    await db.SaveChangesAsync(ct);
    await tx.CommitAsync(ct);
});
```

Not run — check before use.
```csharp
// Optimistic concurrency on Postgres using the system column xmin (Npgsql EF provider)
b.Entity<UserSettings>().Property<uint>("Version").IsRowVersion();   // maps to xmin in recent Npgsql versions; check docs
// SaveChanges throws DbUpdateConcurrencyException if someone else changed the row: reload, merge, retry or return 412
```

Keep transactions **short**. Never call an external API (payment, email) inside a DB transaction: use the outbox instead ([[Background Jobs and Queues]]).

## PostgreSQL vs SQLite vs MySQL (and libSQL/D1) for the server

| | **PostgreSQL** | **SQLite** (server-side) | **MySQL / MariaDB** | **libSQL (Turso) / Cloudflare D1** |
|---|---|---|---|---|
| Model | Client/server | A file inside your process | Client/server | SQLite dialect over HTTP, hosted |
| Concurrency | Many writers (MVCC) | **One writer at a time** (WAL mode allows concurrent readers) | Many writers | Per-database single writer |
| Types | Rich: `jsonb`, arrays, `uuid`, `timestamptz`, ranges, enums | Loose typing (use `STRICT` tables) | Good. JSON type, weaker constraints historically | SQLite types |
| Extensions | Huge ecosystem (pgvector, PostGIS, pg_cron, pg_trgm…) | Few | Few | libSQL adds vectors and replication |
| Managed options | Everywhere (Neon, Supabase, Fly MPG, PlanetScale, Azure, AWS…) | Turso/LiteFS-style services, or just a file plus Litestream | Everywhere | Turso, Cloudflare |
| Ops on a VPS | One container plus backups | **Zero**, but backups and multi-instance need thought | One container plus backups | None (hosted) |
| EF Core provider | Npgsql (excellent) | Microsoft.Data.Sqlite | Pomelo (community) / Oracle's | No mainstream EF provider (*unverified*); use HTTP clients or TS drivers |
| Best for you | **Default for the licence/sync/telemetry API** | Single-instance tools, admin dashboards, prototypes | When a host or existing data forces it | Edge lookups, many tiny per-tenant DBs, TS backends |

**Versions (Nov 2026):**
- **PostgreSQL 18** (Sep 2025) added:
  - an asynchronous I/O subsystem (io_uring on Linux, worker-based elsewhere);
  - a built-in `uuidv7()` function, with `uuidv4()` as an alias for `gen_random_uuid()`;
  - virtual generated columns (the new default for generated columns) and OAuth authentication support (*from release notes; check details*).
- **PostgreSQL 19 was released on 19 Nov 2026**, later than usual. Several big features were reportedly pulled late and moved to PG 20 candidates (*secondary sources*). Headline items include the `pg_plan_advice` extension and logical replication of sequences. It also **drops RADIUS auth**.
- For a new project, either 18 or 19 is fine. Managed hosts usually lag new majors by a few months, so 18 is the portable choice in late 2026.
- Major upgrades: `pg_upgrade` (fast, same machine) or dump/restore (portable). Test on a restored copy first ([[Backups and Disaster Recovery]]).

### Managed Postgres and SQLite hosts, status 2026-11
Short version (full prices in [[Choosing a Backend as a Solo Dev]]):
- **Neon** (Databricks-owned since 2025): serverless Postgres, branching, scale-to-zero; Free 100 CU-hours/project and 1 GB/project; Launch $0.106/CU-hour. Cold starts after idle.
- **Supabase**: Postgres + auth + storage; Free projects pause after a week idle; Pro $25/org/month with $10 compute credit.
- **PlanetScale**: now sells Postgres; single node from $5/month (no replicas), HA from $15, Metal from $50. No free tier.
- **Fly Managed Postgres**: Developer $4/month.
- **Turso** (libSQL): Free 100 DBs / 5 GB; Developer $4.99. Its pricing page says it is "joining Supabase" (2026-11): watch for changes.
- **Cloudflare D1**: free 5 M rows read and 100 k written per day (enforced since 2026-09-01); Workers Paid includes 25 B reads and 50 M writes per month.

### When SQLite on the server is genuinely fine
- One instance, write volume in the low hundreds per second at most, and you're happy with file-level backups via Litestream (see [[Backups and Disaster Recovery]]).
- Turn on `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA synchronous=NORMAL;`.
- Use `STRICT` tables.
- Keep the file on a **local volume**, never a network share (file locking breaks).
- **Not fine** when you plan two API instances, heavy concurrent writes (telemetry bursts), or you want point-in-time restore without extra tooling.

Not run — check before use.
```csharp
// EF Core + SQLite on the server: set pragmas on every connection
builder.Services.AddDbContext<AppDb>(o => o.UseSqlite("Data Source=/data/app.db;Cache=Shared;Pooling=True")
    .AddInterceptors(new SqlitePragmaInterceptor()));

public sealed class SqlitePragmaInterceptor : Microsoft.EntityFrameworkCore.Diagnostics.DbConnectionInterceptor
{
    public override async Task ConnectionOpenedAsync(System.Data.Common.DbConnection c,
        Microsoft.EntityFrameworkCore.Diagnostics.ConnectionEndEventData e, CancellationToken ct = default)
    {
        await using var cmd = c.CreateCommand();
        cmd.CommandText = "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA synchronous=NORMAL;";
        await cmd.ExecuteNonQueryAsync(ct);
    }
}
```

## Connections and pooling

- Npgsql pools connections by default (`Maximum Pool Size=100` per connection string per process). Keep `DbContext` scoped (per request). Don't make it a singleton.
- `AddDbContextPool<AppDb>()` reuses DbContext instances for a small throughput gain; avoid it if your context holds per-request state (like a current-user filter field).
- Postgres has a fixed `max_connections` (default 100), and small managed plans allow few. Serverless platforms and many instances can exhaust it, so put **PgBouncer** (or the host's pooler: Supabase Supavisor, Neon's pooled endpoint) in front.
- Rule of thumb: total `Maximum Pool Size` across all instances < `max_connections` − ~10 for admin and migrations.
- In transaction-pooling mode, avoid session features (prepared statements across transactions, `LISTEN`, advisory session locks, `SET`), or configure Npgsql accordingly (`No Reset On Close=true`, `Max Auto Prepare=0`; *check current Npgsql + PgBouncer guidance, since PgBouncer 1.21+ supports prepared statements in transaction mode*).
- Always pass a `CancellationToken` and set command timeouts, so slow queries don't pile up.

Not run — check before use.
```yaml
# compose fragment: Postgres + PgBouncer (only needed with many instances / serverless callers)
services:
  db:
    image: postgres:18
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: "${DB_PASSWORD}", POSTGRES_DB: app }
    command: ["postgres", "-c", "max_connections=100", "-c", "shared_buffers=256MB", "-c", "shared_preload_libraries=pg_stat_statements"]
    volumes: [pgdata:/var/lib/postgresql]
  pgbouncer:
    image: edoburu/pgbouncer:latest        # community image; pin a tag and check its README for env names
    environment:
      DATABASE_URL: "postgres://app:${DB_PASSWORD}@db:5432/app"
      POOL_MODE: transaction
      MAX_CLIENT_CONN: "500"
      DEFAULT_POOL_SIZE: "20"
      AUTH_TYPE: scram-sha-256
    depends_on: [db]
volumes: { pgdata: {} }
```

### Postgres on a small VPS: settings that matter

| Setting | Starting point (2–4 GB box shared with the API) | Why |
|---|---|---|
| `shared_buffers` | ~25% of RAM given to Postgres (256–512 MB) | Main cache |
| `effective_cache_size` | ~50–75% of RAM | Planner hint only |
| `work_mem` | 4–16 MB | Per sort/hash per query: multiply by concurrency |
| `maintenance_work_mem` | 64–256 MB | Index builds, vacuum |
| `max_connections` | 50–100 | Fewer is faster; pool instead |
| `shared_preload_libraries` | `pg_stat_statements` | Find slow queries |
| `log_min_duration_statement` | `500ms` | Log slow queries |
| `statement_timeout` (per role) | `30s` for the app role | Stop runaway queries |
| `idle_in_transaction_session_timeout` | `60s` | Kill leaked transactions |

Autovacuum is on by default; leave it on. For big append-only tables, partition instead of deleting.

## When NoSQL fits (and when Postgres is enough)

| Store type | Examples | Fits | For your apps |
|---|---|---|---|
| **Key-value / cache** | Redis, Valkey | Sessions, rate-limit counters, caches, short-lived locks | Yes, as a *cache* beside Postgres (see [[Caching and Scaling Just Enough]]) |
| **Document** | MongoDB, Firestore, Cosmos DB | Per-user documents without cross-document joins, flexible shape | Maybe for a mobile companion via Firebase. Postgres `jsonb` usually covers it |
| **Wide-column** | Cassandra, ScyllaDB | Massive write throughput across many nodes | No (not at solo scale) |
| **Columnar analytics** | ClickHouse, DuckDB | Telemetry aggregation over billions of rows | Later, if telemetry outgrows partitioned Postgres tables |
| **Time-series** | TimescaleDB (a Postgres extension), InfluxDB | Metrics with time buckets | Timescale if you want to stay in Postgres |
| **Search** | Meilisearch, Typesense, OpenSearch | Fuzzy/full-text search UX | Postgres full-text or `pg_trgm` first |
| **Vector** | pgvector, Qdrant, libSQL vectors | Embedding similarity | pgvector until millions of vectors (see [[RAG - Embeddings, Chunking and Vector Stores]]) |

**Postgres `jsonb` pattern.** Keep the fields you query or constrain as real columns. Put the rest in `jsonb`:

```sql
create table telemetry_events (
  id bigint generated always as identity,
  occurred_at timestamptz not null,
  install_id uuid not null,        -- pseudonymous, see GDPR note
  app_version text not null,
  name text not null,              -- 'app.start', 'feature.used'
  props jsonb not null default '{}'
) partition by range (occurred_at);

create table telemetry_events_2026_11 partition of telemetry_events
  for values from ('2026-11-01') to ('2026-12-01');

create index on telemetry_events_2026_11 (name, occurred_at);
create index on telemetry_events_2026_11 using gin (props jsonb_path_ops);

-- Query: which OS builds use the scrolling-capture feature?
select props->>'osBuild' as os_build, count(*)
from telemetry_events
where name = 'feature.used' and props @> '{"feature":"scrolling_capture"}'
  and occurred_at >= now() - interval '30 days'
group by 1 order by 2 desc;
```

- Monthly partitions make retention trivial: `drop table telemetry_events_2025_11`. That's instant, with no slow `delete`.
- That fits the GDPR storage-limitation principle (see [[GDPR and Data Protection for Small Apps]]).
- Create next month's partition ahead of time with a job (or `pg_partman`); inserts into a missing range fail.
- EF Core maps `jsonb` columns to POCOs via complex types `.ToJson()` (EF 10) or Npgsql's JSON mapping.

**Full-text search in Postgres** (support articles, a game-profile library):

```sql
alter table articles add column search tsvector
  generated always as (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(body,''))) stored;
create index articles_search_idx on articles using gin (search);
select id, title from articles where search @@ websearch_to_tsquery('english', $1)
order by ts_rank(search, websearch_to_tsquery('english', $1)) desc limit 20;

-- Typo-tolerant name search
create extension if not exists pg_trgm;
create index games_name_trgm on games using gin (name gin_trgm_ops);
select name from games where name % $1 order by similarity(name, $1) desc limit 10;
```

**pgvector** (embeddings for an AI feature):

```sql
create extension if not exists vector;
create table doc_chunks (id bigint generated always as identity primary key, doc_id uuid not null,
                         content text not null, embedding vector(1024) not null);
create index on doc_chunks using hnsw (embedding vector_cosine_ops);
select id, content from doc_chunks order by embedding <=> $1 limit 8;   -- $1 = query embedding
```

**Sync data for an end-to-end encrypted app** (private notes, journals, password managers). Store encrypted items as opaque `bytea` blobs, plus plain metadata columns (`item_id`, `user_id`, `revision`, `updated_at`, `deleted`). The server never needs to read inside them. See [[Password Manager Architecture]] and [[Offline-first and Sync]].

## Decision guide

| If… | Then… |
|---|---|
| Any new server backend | Postgres 18 |
| One instance, tiny tool, zero ops | SQLite + Litestream |
| Cloudflare Workers backend | D1 (or Hyperdrive to Postgres) |
| Many tiny per-user/tenant DBs | Turso/libSQL (watch the Supabase change) |
| You want DB branches per PR | Neon |
| You want auth + storage + DB together | Supabase |
| Telemetry > ~100 M rows and slow | Partitioning first, then ClickHouse/DuckDB |
| Fuzzy search | `pg_trgm`, then Meilisearch |
| Embeddings < a few million | pgvector |

## Worked example

**Goal:** pick the storage for five typical backend jobs of a small paid product, then write the one piece of SQL that most needs to be correct under concurrency: the encrypted-notes sync push, where two devices edit the same note at the same moment.

**Step 1 — engine per job.**

| Job | Store | Why |
|---|---|---|
| Licence server | Postgres 18 (one database, `licensing` schema) | Constraints, row locks, transactions with orders |
| Encrypted notes sync | Same Postgres, `sync` schema | Per-user revision counter, opaque `bytea` blobs |
| Update feed | R2 + CDN, no database | Static files; see [[File Storage and CDNs]] |
| Telemetry | Same Postgres, partitioned table; ClickHouse later if > ~100 M rows | One database to back up until it hurts |
| Game leaderboard | Postgres table (or D1 at the edge) | Upserts + one index; see [[Caching and Scaling Just Enough]] |

One Postgres, several schemas, one backup job. Split only when a workload measurably hurts the others.

**Step 2 — sync tables.** Each user has a monotonically increasing `server_seq`; each item has a `revision` the client must match to overwrite it.

Not run — check before use.
```sql
create schema sync;
create table sync.heads (
  user_id uuid primary key references users(id) on delete cascade,
  server_seq bigint not null default 0
);
create table sync.items (
  user_id uuid not null references users(id) on delete cascade,
  item_id uuid not null,
  revision int not null,
  server_seq bigint not null,             -- the head value when this row last changed
  ciphertext bytea not null,              -- server never decrypts
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index items_pull on sync.items (user_id, server_seq);
```

**Step 3 — the push: lock the user's head row, apply changes whose base revision matches, report conflicts.** Locking one row per user serialises that user's pushes without blocking anyone else.

Not run — check before use.
```csharp
public sealed record ItemChange(Guid ItemId, int BaseRevision, byte[] Ciphertext, bool Deleted);
public sealed record PushResult(long ServerSeq, Guid[] Conflicts);

public async Task<PushResult> PushAsync(Guid userId, IReadOnlyList<ItemChange> changes, CancellationToken ct)
{
    var strategy = db.Database.CreateExecutionStrategy();
    return await strategy.ExecuteAsync(async () =>
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var seq = await db.Database
            .SqlQuery<long>($"select server_seq as \"Value\" from sync.heads where user_id = {userId} for update")
            .SingleAsync(ct);

        var conflicts = new List<Guid>();
        foreach (var c in changes)
        {
            var next = seq + 1;
            // Insert new items, or update only if the client's base revision is current
            var n = await db.Database.ExecuteSqlAsync($"""
                insert into sync.items (user_id, item_id, revision, server_seq, ciphertext, deleted)
                values ({userId}, {c.ItemId}, 1, {next}, {c.Ciphertext}, {c.Deleted})
                on conflict (user_id, item_id) do update
                  set revision = sync.items.revision + 1, server_seq = excluded.server_seq,
                      ciphertext = excluded.ciphertext, deleted = excluded.deleted, updated_at = now()
                  where sync.items.revision = {c.BaseRevision}
                """, ct);
            if (n == 0) conflicts.Add(c.ItemId); else seq = next;
        }
        await db.Database.ExecuteSqlAsync($"update sync.heads set server_seq = {seq} where user_id = {userId}", ct);
        await tx.CommitAsync(ct);
        return new PushResult(seq, conflicts.ToArray());
    });
}
```

A new item pushed with `BaseRevision = 0` inserts; an existing item only updates if `revision = BaseRevision`. Conflicted items come back to the client, which pulls the server copy, decrypts both locally and merges (the server can't, by design). Pull is simply `where user_id = $1 and server_seq > $2 order by server_seq limit 500`.

**Step 4 — test the race.** Two tasks push different ciphertext for the same item with `BaseRevision = 3` at once against Testcontainers Postgres: exactly one succeeds, the other gets a conflict, and `revision` ends at 4.

**Step 5 — TypeScript equivalent** (if a web app pushes directly), using postgres.js:

Not run — check before use.
```ts
import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL!, { max: 10 });

export async function push(userId: string, changes: { itemId: string; baseRevision: number; ciphertext: Uint8Array; deleted: boolean }[]) {
  return sql.begin(async (tx) => {
    let [{ server_seq: seq }] = await tx`select server_seq from sync.heads where user_id = ${userId} for update`;
    const conflicts: string[] = [];
    for (const c of changes) {
      const next = BigInt(seq) + 1n;
      const r = await tx`
        insert into sync.items (user_id, item_id, revision, server_seq, ciphertext, deleted)
        values (${userId}, ${c.itemId}, 1, ${next}, ${c.ciphertext}, ${c.deleted})
        on conflict (user_id, item_id) do update
          set revision = sync.items.revision + 1, server_seq = excluded.server_seq,
              ciphertext = excluded.ciphertext, deleted = excluded.deleted, updated_at = now()
          where sync.items.revision = ${c.baseRevision}`;
      if (r.count === 0) conflicts.push(c.itemId); else seq = next;
    }
    await tx`update sync.heads set server_seq = ${seq} where user_id = ${userId}`;
    return { serverSeq: seq, conflicts };
  });
}
```

More on the sync protocol (cursors, tombstones, epochs after restore) in [[Sync Engines for Local-First Apps - Server Side]].

## Pitfalls
- **`not in` with nulls** returns nothing. Fix: `not exists`.
- **Check-then-insert races** ("count < 3 then insert"). Fix: unique index, row lock, or conditional update.
- **Long transactions** holding locks while calling HTTP APIs. Fix: outbox.
- **Retry-on-failure + manual transactions** throwing at runtime. Fix: execution strategy.
- **`timestamp` without time zone.** Fix: `timestamptz`, UTC, `DateTimeOffset`.
- **Floats for money.** Fix: integer minor units.
- **Pool exhaustion** from many instances or leaked contexts. Fix: pool sizing, PgBouncer, scoped contexts.
- **SQLite on a network share or with two writers.** Fix: local disk, one instance.
- **Unbounded telemetry table** with daily `delete`. Fix: partitions + `drop`.

## Checklist
- [ ] Postgres version pinned (`postgres:18`), same major in dev, CI and prod
- [ ] App role is not superuser; `statement_timeout` set for it
- [ ] `pg_stat_statements` on; slow-query logging on
- [ ] Constraints enforce business rules (unique, FK, check)
- [ ] Pool size × instances < `max_connections`
- [ ] Telemetry partitioned with a retention job
- [ ] Backups and a tested restore ([[Backups and Disaster Recovery]])

## Quick reference

| Task | Command / SQL |
|---|---|
| Slowest queries | `select query, mean_exec_time, calls from pg_stat_statements order by mean_exec_time desc limit 20;` |
| Plan a query | `explain (analyze, buffers) select …;` |
| Who's connected | `select usename, state, count(*) from pg_stat_activity group by 1,2;` |
| Kill a query | `select pg_cancel_backend(pid);` (`pg_terminate_backend` to drop the connection) |
| Table sizes | `select relname, pg_size_pretty(pg_total_relation_size(relid)) from pg_statio_user_tables order by 2 desc;` |
| Locks waiting | `select * from pg_locks where not granted;` |
| SQLite safe copy | `sqlite3 app.db ".backup '/backups/app.db'"` |

## FAQ

**Self-host Postgres or pay for managed?** Self-hosting on the same VPS costs nothing extra but makes backups, upgrades and restores your job. Managed options start around $4–5/month (Fly MPG Developer, PlanetScale single node) or $25/month (Supabase Pro). Pick managed if you won't drill restores.

**Postgres 18 or 19 for a new project?** 18 (Sep 2025) is the portable choice in late 2026 because managed hosts lag new majors; 19 shipped 2026-11-19. Pin the same major in dev, CI and production.

**When will one Postgres stop being enough?** For a solo product, rarely before tens of millions of telemetry rows or thousands of writes per second. Fix queries and indexes first, then partition telemetry, then move analytics to ClickHouse. See [[Search and Analytics at Scale]].

**Is SQLite on the server a mistake?** No, for one instance with modest writes and Litestream backups. It becomes one when you add a second instance or heavy concurrent writes.

**Do I need encryption at rest?** Disk encryption from the host is a baseline; it doesn't protect against a stolen dump. Encrypt backups (age) and keep the most sensitive user content end-to-end encrypted on the client. Column encryption for things like email is rarely worth the query pain.

**Should I use MongoDB for "flexible" settings?** No. A `jsonb` column on a Postgres row gives you flexible shape with transactions, constraints on the fields that matter, and one backup.

**How do I upgrade Postgres majors safely?** Restore last night's dump into the new major in a scratch container, run the app's integration tests against it, then do the real upgrade with `pg_upgrade` or dump/restore during a quiet hour. See [[Backups and Disaster Recovery]].

**Is EF Core fast enough for sync and telemetry?** For CRUD and sync, yes (use `AsNoTracking`, projections, `ExecuteUpdateAsync`). For bulk telemetry ingest, drop to Npgsql `COPY` binary import. See [[Background Jobs and Queues]].

## PostgreSQL 19 extras worth knowing (from release coverage, 2026-11)

Beyond the items above, the PG 19 release materials list: a **`REPACK (CONCURRENTLY)`** command to rebuild bloated tables without blocking writes (previously the job of the `pg_repack` extension); **faster foreign-key checks** (bulk inserts into FK-heavy tables reported nearly 2× faster in testing); **autovacuum processing indexes with parallel workers**; simpler logical replication set-up; **server-side SNI**; and **`lz4` as the default TOAST compression** when the server is built with LZ4. RADIUS authentication was removed. Treat these as "check the final release notes" items; beta and final notes differed in places.

## What great looks like

| Area | Acceptance check |
|---|---|
| Invariants in the database | Every business rule that must never break (one active subscription per org, seat limits, unique usernames per tenant, non-negative balances) has a constraint, unique index or conditional update; a concurrency test proves it |
| Types | `timestamptz` for times, integer minor units or `numeric` for money, `uuid`/`bigint` IDs, `text` with `check` constraints rather than `varchar(n)` guesses |
| Roles | Migration owner ≠ app role; app role has only DML on its tables; `statement_timeout` and `idle_in_transaction_session_timeout` set for it |
| Pooling | `pool size × instances + admin headroom < max_connections`, documented; poolers used for serverless callers |
| Visibility | `pg_stat_statements` enabled; top-10 queries by total time reviewed before each launch |
| Backups | PITR or nightly dumps with a tested restore |
| Upgrades | Major version and extension versions identical across dev, CI and production |

## Drivers and pools in Node and Python

| Language | Driver | Query layer | Pooling notes |
|---|---|---|---|
| Node | `pg` (node-postgres) or `postgres` (postgres.js) | Drizzle, Kysely, Prisma | One pool per process; `max` 10–20; use the platform pooler or Hyperdrive for serverless |
| Node on Workers/edge | Neon serverless driver (HTTP/WebSocket), Hyperdrive, D1 binding | Drizzle | No long-lived TCP pools on edge runtimes |
| Python async | `asyncpg`, `psycopg` 3 (async mode) | SQLAlchemy 2.x async, SQLModel, raw SQL | `asyncpg` prepared statements conflict with PgBouncer transaction mode unless `statement_cache_size=0` (or PgBouncer 1.21+ prepared-statement support) |
| Python sync | `psycopg` 3 | SQLAlchemy 2.x, Django ORM | Django: `CONN_MAX_AGE` or its connection-pool option (Django 5.1+) |

Not run — check before use.
```ts
// Node: race-free "max 3 activations" with a conditional insert (no read-then-write gap)
import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL!, { max: 10 });

export async function activate(licenceId: string, machineHash: string) {
  return sql.begin(async (tx) => {
    const [lic] = await tx`select id, max_seats from licences where id = ${licenceId} and revoked_at is null for update`;
    if (!lic) return { ok: false, reason: "inactive" } as const;
    const [{ count }] = await tx`select count(*)::int as count from activations where licence_id = ${licenceId} and deactivated_at is null`;
    const existing = await tx`select 1 from activations where licence_id = ${licenceId} and machine_hash = ${machineHash} and deactivated_at is null`;
    if (existing.length) return { ok: true } as const;                 // idempotent re-activation
    if (count >= lic.max_seats) return { ok: false, reason: "limit" } as const;
    await tx`insert into activations (licence_id, machine_hash) values (${licenceId}, ${machineHash})`;
    return { ok: true } as const;
  });                                                                   // the row lock serialises concurrent activations
}
```

## Second worked example — Discord bot economy that can't be duplicated

**Situation (example):** a bot has coins, `/daily`, `/pay @user 100` and a shop. Classic exploits: spamming `/pay` concurrently to overdraw, and double-claiming `/daily` with two fast clicks. Context: [[Discord Bot Architecture and Scaling]].

Not run — check before use.
```sql
create table wallets (
  guild_id bigint not null,
  user_id bigint not null,
  balance bigint not null default 0 check (balance >= 0),          -- the database refuses negative balances
  last_daily_at timestamptz,
  primary key (guild_id, user_id)
);
create table ledger (                                                 -- append-only audit trail
  id bigint generated always as identity primary key,
  guild_id bigint not null,
  from_user bigint, to_user bigint,
  amount bigint not null check (amount > 0),
  reason text not null,                                              -- 'pay' | 'daily' | 'shop:<item>'
  interaction_id bigint unique,                                      -- Discord interaction ID: retries can't double-apply
  created_at timestamptz not null default now()
);

-- /daily: conditional update; two concurrent clicks → only one row updated
update wallets set balance = balance + 250, last_daily_at = now()
where guild_id = $1 and user_id = $2
  and (last_daily_at is null or last_daily_at < now() - interval '20 hours')
returning balance;

-- /pay inside one transaction: debit first (check constraint stops overdraft), then credit, then ledger row
update wallets set balance = balance - $3 where guild_id = $1 and user_id = $2;      -- fails with 23514 if it would go negative
insert into wallets (guild_id, user_id, balance) values ($1, $4, $3)
  on conflict (guild_id, user_id) do update set balance = wallets.balance + excluded.balance;
insert into ledger (guild_id, from_user, to_user, amount, reason, interaction_id) values ($1, $2, $4, $3, 'pay', $5);
```

Map error `23514` (check violation) to "not enough coins" and `23505` on `interaction_id` to "already processed". Lock rows in a consistent order (lower `user_id` first) if a transaction touches two wallets with `select ... for update`, to avoid deadlocks.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Recommending MongoDB for "flexible" app data by default | Postgres with `jsonb` for the flexible parts |
| Read-modify-write balance updates in application code | Single `update ... set x = x + $1` with a check constraint |
| `serial` IDs exposed in URLs for user-owned objects | `uuidv7()` (PG 18+) or random IDs; still check ownership |
| `float`/`double` for money | Integer minor units |
| Creating a connection per request (or a pool per request) | One pool per process |
| Huge `offset` pagination | Keyset pagination on `(created_at, id)` |
| Storing times in local time or `timestamp` | `timestamptz`, UTC |
| Using SQLite for a multi-instance web service | Postgres, or SQLite only with a single writer |
| Forgetting indexes on foreign keys used in joins/deletes | Index FK columns that are filtered or cascaded |

## More FAQ

**Is Redis/Valkey a database for my bot's economy?** No; it's a cache. Balances and purchases go in Postgres.

**Which database for a mobile app's offline-first data?** SQLite on the device, Postgres on the server, with a sync protocol. See [[Sync Engines for Local-First Apps - Server Side]].

**Vector search: pgvector or a dedicated vector DB?** pgvector (with HNSW indexes) up to millions of vectors; a dedicated service when you need billions or heavy filtering at very low latency. See [[RAG - Embeddings, Chunking and Vector Stores]].

## Unverified / changes fast
- PG 19 extras listed above (REPACK CONCURRENTLY, FK speed-up, parallel index vacuum, SNI, lz4 default) — from release coverage; confirm in the final release notes.
- asyncpg/PgBouncer prepared-statement settings for current versions.
- PG 19 feature list (secondary sources) and PG 18 extras (virtual generated columns, OAuth auth) — check the release notes.
- Npgsql `xmin` mapping API and PgBouncer prepared-statement guidance for your versions.
- No mainstream EF Core provider for libSQL/D1 (not checked exhaustively).
- Turso's future plans after the Supabase announcement.
- `edoburu/pgbouncer` image environment variable names.
- EF Core `SqlQuery<long>` with a scalar column named `Value` (EF 8+ convention) — check against your EF Core 10 version.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Discord (Cassandra → ScyllaDB for trillions of messages), Notion (sharding Postgres by workspace), Figma (scaling Postgres almost 100×), GitHub (splitting `mysql1`): what "outgrowing one database" really looks like.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — GitLab 2017 accidental deletion; AWS us-east-1 DynamoDB DNS (2025-10).
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — logical clocks, vector clocks and CRDT basics behind sync revisions.
- [[Reference Repos - Backends and APIs]] — Supabase (Postgres-centred BaaS) and eShop (EF Core) for real schemas.
- PostgreSQL docs: transaction isolation — https://www.postgresql.org/docs/current/transaction-iso.html
- Npgsql EF Core provider — https://www.npgsql.org/efcore/
- Use The Index, Luke — https://use-the-index-luke.com/

## Sources
- https://postgresql.org/about/news/postgresql-19-released-3449 and Phoronix coverage — PG 19 dated 2026-11-19; REPACK CONCURRENTLY, pg_plan_advice, faster FK checks, parallel index autovacuum, SNI, RADIUS removed, lz4 TOAST default (searched 2026-12-01)
- https://postgresql.org/about/news/postgresql-18-released-3142/ — PG 18 features (earlier pass)
- https://www.postgresql.org/about/press/presskit18 — PG 18 press kit (earlier pass)
- https://brandur.org/nanoglyphs/045-postgres-18 — PG 18 notes incl. uuidv7 (earlier pass)
- https://postgresql.org/about/news/postgresql-19-released-3449 — PG 19 release (earlier pass)
- https://enterprisedb.com/press-releases/edb-announces-general-availability-postgresql-19-sovereign-ai-data-systems — PG 19 GA (earlier pass)
- https://www.snowflake.com/en/blog/engineering/postgresql-19-release-delay-feature-reverts/ — PG 19 delay and reverts (earlier pass)
- https://www.linuxcompatible.org/story/postgresql-19-released-key-features-changes-and-upgrade-guide/ — PG 19 summary (earlier pass)
- https://neon.com/pricing — Neon plans (checked 2026-11)
- https://supabase.com/pricing — Supabase plans (checked 2026-11)
- https://planetscale.com/docs/postgres/pricing — PlanetScale Postgres (checked 2026-11)
- https://turso.tech/pricing — Turso plans and Supabase banner (checked 2026-11)
- https://developers.cloudflare.com/d1/platform/pricing/ — D1 limits (checked 2026-11)
- https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew — EF Core 10 (checked 2026-11)
- https://encore.dev/articles/valkey-vs-redis — cache store comparison (earlier pass)

## Related
- [[Read Replicas, Connection Pooling and Multi-Region Postgres]] (added 2026-12-01)
- [[Discord Bot Architecture and Scaling]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[SQL as a Language Cheat Sheet]]
- [[Backend & Data MOC]] · [[Schema Design Indexes and Migrations]] · [[Caching and Scaling Just Enough]]
- [[Choosing a Backend as a Solo Dev]] · [[Backups and Disaster Recovery]] · [[Background Jobs and Queues]]
- [[Local Data Storage and Encryption]] · [[Offline-first and Sync]] · [[RAG - Embeddings, Chunking and Vector Stores]]
- [[Integration Tests with SQLite and Testcontainers]] · [[Password Manager Architecture]]
- [[Search and Analytics at Scale]] — when to add Meilisearch/Typesense, ClickHouse or DuckDB
