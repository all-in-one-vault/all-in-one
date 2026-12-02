---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, postgres, scaling, replication, pgbouncer, multi-region, data-residency]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Scale Postgres past one box without breaking correctness: the scaling ladder, connection maths, PgBouncer 1.25/1.26 modes and config, Supavisor/Neon/RDS Proxy/Hyperdrive, read replicas with read-your-writes routing (LSN tokens) in Node, .NET, Python and Go, replica lag and query conflicts, HA failover vs replicas, regional read replicas and per-tenant data residency (UK/EU/US), and why active-active multi-region is almost never worth it."
use-when: ["Postgres is running out of connections from serverless or many instances", "adding a read replica for reports, search or analytics", "users see stale data after saving because reads hit a replica", "serving users on several continents with acceptable latency", "keeping EU or UK customer data in-region", "planning failover and high availability for Postgres"]
stack: [postgres, pgbouncer, supavisor, neon, supabase, aws-rds, npgsql, node, python, go]
level: advanced
verified: 2026-12-01
---

# Read Replicas, Connection Pooling and Multi-Region Postgres

> [!summary] TL;DR
> - **Climb the ladder in order**: fix queries and indexes → bigger primary → **connection pooler** → cache hot reads → **one read replica** for reports/analytics → regional read replicas → per-region primaries for data residency. **Active-active multi-writer Postgres is almost never worth it** for a small team.
> - **Pooling**: `instances × pool size + headroom < max_connections`. Serverless or many instances → **PgBouncer in transaction mode** (1.25+ enables prepared-statement support by default) or the host's pooler (Supavisor, Neon pooled endpoint, RDS Proxy, Cloudflare Hyperdrive).
> - **Replicas are asynchronous**: reads can be seconds stale. Route **only lag-tolerant reads** (dashboards, search, exports, public pages) to replicas; keep "read after my write" on the primary, or use an **LSN token** to wait for the replica to catch up.
> - **HA standby ≠ read replica.** HA is for failover (same region, often synchronous); replicas are for read scale. Managed HA flips DNS — your app must reconnect and retry.
> - **Data residency**: pin each tenant to a home region (`orgs.region`), run one primary per region, route by tenant at the edge. Global tables (accounts index, billing) stay in one region.

## Use this note when
- `FATAL: sorry, too many clients already` or `remaining connection slots are reserved` appears.
- A dashboard, export or analytics query slows down everyone else.
- Considering a replica, a second region, or a "global database".
- A customer asks "where is our data stored?" and you need EU/UK-only storage.
- Wrong note? Basic engine choice and single-box tuning: [[Databases SQL Engines and NoSQL]]. Caching first: [[Caching and Scaling Just Enough]]. Indexes and query plans: [[Schema Design Indexes and Migrations]]. Backups, PITR and DR: [[Backups and Disaster Recovery]]. Analytics stores: [[Search and Analytics at Scale]]. Legal side of residency: [[GDPR and Data Protection for Small Apps]].

## The scaling ladder

| Step | Do this | Signal it's needed | Cost/complexity |
|---|---|---|---|
| 0 | `pg_stat_statements`, `EXPLAIN (ANALYZE, BUFFERS)`, add indexes, kill N+1 | p95 latency up, one query dominates | Free |
| 1 | Tune: `shared_buffers` ~25% RAM, `work_mem`, autovacuum, `statement_timeout` | Disk reads high, bloat | Free |
| 2 | Bigger primary (vertical) | CPU > 70% sustained after step 0 | Linear money |
| 3 | **Connection pooler** | Many instances/serverless, connection errors, high idle connection count | Low |
| 4 | Cache hot shared reads (HTTP/CDN, app cache) | Same queries repeated across users | Low–medium |
| 5 | **One read replica** for heavy reads (reports, search indexing, exports, BI) | Long read queries slow OLTP | Medium: lag, routing |
| 6 | Move analytics out (ClickHouse, DuckDB on Parquet) | Replica still overloaded by analytics | Medium |
| 7 | Partition big tables (time-based) | Tables > ~100M rows, vacuum/index pain | Medium |
| 8 | Regional read replicas + edge caching | Users far from primary complain about read latency | Medium–high |
| 9 | Per-region primaries, tenants pinned | Data residency contracts, write latency for regional customers | High |
| 10 | Sharding / distributed SQL (Citus, CockroachDB, YugabyteDB, Spanner, PgDog sharding) | Single primary can't take the write volume | Very high |

Most indie products and small SaaS stop at step 4 or 5. A single modern Postgres box (16–32 vCPU, NVMe) handles tens of thousands of simple transactions per second. See [[Numbers Every Developer Should Know]].

## Connection maths

Each Postgres connection is a process using roughly 5–10 MB plus `work_mem` per sort/hash while active. Hundreds of mostly idle connections waste memory and slow snapshot computation.

```text
max_connections (e.g. 100)
  - superuser_reserved_connections (3)
  - admin/migrations/backups/monitoring headroom (~10)
  = budget for apps (~87)

budget ≥ Σ over services (instances × pool_max)
  e.g. API 3 instances × 15 + worker 2 × 5 + admin 1 × 5 = 60  ✓
       serverless functions: 200 concurrent × 1 = 200          ✗ → pooler
```

Rules:
- Size app pools by **concurrency you can actually use**, not request rate. A useful starting point for the *total* active connections is around `2–4 × CPU cores` of the database server; beyond that, more connections queue inside Postgres instead of in your pool.
- Set `statement_timeout` (e.g. 5–15 s for APIs) and `idle_in_transaction_session_timeout` (e.g. 30–60 s) so stuck clients release connections.
- Set `application_name` per service so `pg_stat_activity` shows who holds connections.

```sql
-- Who is using connections right now?
select application_name, state, count(*), max(now() - state_change) as longest
from pg_stat_activity
where backend_type = 'client backend'
group by 1, 2
order by 3 desc;
```

## Poolers

| Pooler | Where it runs | Modes | Notes |
|---|---|---|---|
| **PgBouncer** 1.25/1.26 | Sidecar, separate container, or managed (many hosts) | session, transaction, statement | Single-threaded per process (run several with `so_reuseport` for high load); prepared statements in transaction mode supported (default on since 1.25) |
| **Supavisor** | Supabase (managed) | session (port 5432), transaction (port 6543) | Multi-tenant Elixir pooler; use transaction port for serverless |
| **Neon pooled endpoint** | Neon (managed, PgBouncer-based) | transaction | Hostname with `-pooler` suffix |
| **RDS Proxy** | AWS | transaction-like with pinning | Pins a session when you use session features; IAM auth |
| **Cloudflare Hyperdrive** | Cloudflare edge | pooled + optional query caching | For Workers reaching any Postgres; see [[Node and TypeScript APIs with Hono and Fastify]] |
| **PgCat / PgDog** | Self-hosted (Rust) | transaction + load balancing + sharding | Multi-threaded; built-in read/write splitting; younger projects — evaluate carefully |
| **App-side pool** (Npgsql, pgxpool, HikariCP, SQLAlchemy) | In process | — | Always use one; a pooler doesn't replace it |

### PgBouncer modes

| Mode | Connection returned to pool | Session features (`SET`, `LISTEN`, advisory session locks, temp tables, `WITH HOLD` cursors) | Use for |
|---|---|---|---|
| **session** | When the client disconnects | All work | Long-lived app servers that want fewer total connections only modestly; admin tools |
| **transaction** | At end of each transaction | **Broken** unless scoped to the transaction (`SET LOCAL`, `pg_advisory_xact_lock`) | Default for APIs and serverless |
| **statement** | After each statement | Multi-statement transactions forbidden | Rare |

### PgBouncer config (transaction mode)

Not run — check before use.

```ini
; /etc/pgbouncer/pgbouncer.ini
[databases]
; route by database alias; host can be the primary or a replica
app      = host=10.0.0.10 port=5432 dbname=app
app_ro   = host=10.0.0.11 port=5432 dbname=app        ; read replica alias

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt               ; or auth_query against pg_shadow via a lookup user
pool_mode = transaction
max_client_conn = 2000                                ; clients PgBouncer accepts
default_pool_size = 20                                ; server connections per (db,user) pair
min_pool_size = 5
reserve_pool_size = 5
reserve_pool_timeout = 3
max_db_connections = 60                               ; hard cap per database across users
server_idle_timeout = 300
server_lifetime = 3600
query_wait_timeout = 30                               ; fail fast instead of queueing forever
max_prepared_statements = 200                         ; default since 1.25; 0 disables
ignore_startup_parameters = extra_float_digits,options
server_tls_sslmode = require
client_tls_sslmode = require
client_tls_cert_file = /etc/pgbouncer/tls.crt
client_tls_key_file = /etc/pgbouncer/tls.key
admin_users = pgbouncer_admin
stats_users = pgbouncer_stats
```

Monitor with `SHOW POOLS;` (watch `cl_waiting` and `maxwait`) and `SHOW STATS;` from the admin console.

### Driver settings behind a transaction pooler

| Driver | Setting |
|---|---|
| Npgsql (.NET) | With PgBouncer ≥ 1.21 prepared statements work; otherwise `Max Auto Prepare=0`. Add `No Reset On Close=true` (PgBouncer resets). Don't use `Multiplexing` together with a transaction pooler unless tested |
| pgx (Go) | Works with 1.21+; on older poolers use `QueryExecModeSimpleProtocol` or `QueryExecModeExec` |
| node-postgres / postgres.js | postgres.js: `prepare: false` for old poolers; node-postgres doesn't prepare unless you name queries |
| asyncpg (Python) | `statement_cache_size=0` for old poolers (or rely on PgBouncer 1.21+ support) |
| psycopg 3 | `prepare_threshold=None` for old poolers |
| Prisma | `?pgbouncer=true` on old poolers; check current docs for prepared statement handling |

Session features in transaction mode: replace `SET search_path` with schema-qualified names or `SET LOCAL` inside the transaction; replace `LISTEN/NOTIFY` listeners with a **direct (unpooled) connection** used only for listening; use `pg_advisory_xact_lock` instead of session locks.

## Read replicas

### How streaming replication behaves

- The primary streams WAL to replicas; replicas replay it. **Asynchronous by default**: a commit on the primary returns before replicas have it.
- **Lag** is usually milliseconds on a quiet same-region link, but spikes to seconds or minutes during bulk writes, vacuum, network issues, or long-running replica queries.
- Replicas are **read-only**: any write (including `nextval`, temp tables in some cases, `SELECT ... FOR UPDATE`) fails with `cannot execute ... in a read-only transaction`.
- **Query conflicts**: a long query on the replica can be cancelled when the primary vacuums rows it needs (`canceling statement due to conflict with recovery`). Options: `hot_standby_feedback = on` (replica tells primary to keep rows — can bloat the primary), or raise `max_standby_streaming_delay` (lets replay wait — increases lag). For a reporting replica, accept higher lag; for a read-scaling replica, keep queries short.

```sql
-- On the primary: lag per replica
select application_name, client_addr, state, sync_state,
       write_lag, flush_lag, replay_lag,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) as bytes_behind
from pg_stat_replication;

-- On a replica: how far behind in time (approximate; 0-ish when idle)
select now() - pg_last_xact_replay_timestamp() as replay_delay,
       pg_is_in_recovery() as is_replica;
```

Alert when replay lag exceeds what your routed reads tolerate (e.g. 5 s for dashboards, 60 s for analytics).

### What to route to replicas

| Read | Replica OK? | Why |
|---|---|---|
| Analytics dashboards, reports, CSV exports | ✅ | Seconds of staleness acceptable; heavy queries isolated |
| Search indexing / outbox readers that tolerate lag | ✅ (careful) | Use LSN or re-check on primary before acting |
| Public pages (pricing, leaderboards, profiles) | ✅ | Also cacheable |
| "Load the item I just saved" | ❌ unless LSN-gated | Read-your-writes |
| Permission checks, balances, licence/activation limits | ❌ | Must be current; race conditions |
| Anything inside a write transaction | ❌ | Must be primary |
| Auth session lookups | ❌ usually | Revocation must take effect immediately |

### Read-your-writes strategies

1. **Primary for the user's own recent data** (simplest): reads of a resource the user just changed go to the primary; others to the replica.
2. **Sticky primary for N seconds after a write**: set a cookie/session flag `pw_until = now + 5s`; while set, route that user's reads to the primary. Works if lag rarely exceeds N.
3. **LSN token (precise)**: after a write, return the commit LSN (`pg_current_wal_lsn()`); the client sends it back (header/cookie); the server routes to a replica only if `pg_last_wal_replay_lsn() >= token`, else primary (or wait briefly).
4. **Synchronous replication** (`synchronous_commit = remote_apply` with `synchronous_standby_names`): replicas always have committed data before the commit returns. Costs write latency and availability (writes stall if the sync replica is down). Usually reserved for HA, not read scaling.

### LSN routing in Node (postgres.js)

Not run — check before use.

```ts
// db.ts
import postgres from "postgres";

export const primary = postgres(process.env.DATABASE_URL!, { max: 10, idle_timeout: 30 });
export const replica = postgres(process.env.DATABASE_REPLICA_URL!, { max: 10, idle_timeout: 30 });

export async function commitLsn(tx: postgres.TransactionSql): Promise<string> {
  const [{ lsn }] = await tx`select pg_current_wal_lsn()::text as lsn`;
  return lsn;                       // e.g. "1A/3F00B2C8"
}

// Choose a connection for a read given an optional LSN from the client.
export async function readerFor(minLsn?: string) {
  if (!minLsn) return replica;
  try {
    const [{ ok }] = await replica`
      select coalesce(pg_last_wal_replay_lsn() >= ${minLsn}::pg_lsn, false) as ok`;
    return ok ? replica : primary;
  } catch {
    return primary;                 // replica down → primary
  }
}
```

```ts
// routes.ts (Hono) — Not run — check before use.
import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { primary, readerFor, commitLsn } from "./db";

const app = new Hono();

app.post("/v1/notes", async (c) => {
  const body = await c.req.json<{ title: string }>();
  const { note, lsn } = await primary.begin(async (tx) => {
    const [note] = await tx`insert into notes (title) values (${body.title}) returning *`;
    return { note, lsn: await commitLsn(tx) };   // LSN read before commit is ≤ commit LSN; good enough as a floor
  });
  setCookie(c, "min_lsn", lsn, { httpOnly: true, sameSite: "Lax", maxAge: 30, path: "/" });
  return c.json(note, 201);
});

app.get("/v1/notes", async (c) => {
  const db = await readerFor(getCookie(c, "min_lsn"));
  const rows = await db`select * from notes order by created_at desc limit 50`;
  return c.json(rows);
});
```

> The LSN taken inside the transaction is the WAL position before the commit record, so a replica past it may not yet include the commit. To be strict, read `pg_current_wal_insert_lsn()` *after* commit on the same connection, or fall back to "sticky primary for N seconds". Treat the code as a pattern.

### .NET (Npgsql multi-host)

Not run — check before use. Npgsql 8+/9 supports multiple hosts and target session attributes.

```csharp
// Program.cs
var csPrimary = builder.Configuration.GetConnectionString("Primary")!;   // Host=db-primary;...
var csReplicas = builder.Configuration.GetConnectionString("Replicas")!; // Host=db-r1,db-r2;...;Load Balance Hosts=true

builder.Services.AddNpgsqlDataSource(csPrimary, serviceKey: "rw");
builder.Services.AddNpgsqlDataSource(csReplicas, serviceKey: "ro");

// Or one multi-host data source and pick per use:
// var multi = new NpgsqlDataSourceBuilder("Host=db1,db2,db3;Username=app;Database=app").BuildMultiHost();
// await using var rw = await multi.OpenConnectionAsync(TargetSessionAttributes.Primary);
// await using var ro = await multi.OpenConnectionAsync(TargetSessionAttributes.PreferStandby);

builder.Services.AddDbContext<AppDb>((sp, o) => o.UseNpgsql(sp.GetRequiredKeyedService<NpgsqlDataSource>("rw")));
builder.Services.AddDbContext<ReportsDb>((sp, o) =>
    o.UseNpgsql(sp.GetRequiredKeyedService<NpgsqlDataSource>("ro"))
     .UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking));
```

A separate `ReportsDb` context (no tracking, read-only) makes "this goes to the replica" visible in code review. EF Core has no built-in read/write splitting.

### Python (SQLAlchemy 2.x routing session)

```python
# Not run — check before use.
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

primary = create_async_engine(PRIMARY_URL, pool_size=10, max_overflow=5, pool_pre_ping=True)
replica = create_async_engine(REPLICA_URL, pool_size=10, max_overflow=5, pool_pre_ping=True)

RW = async_sessionmaker(primary, expire_on_commit=False)
RO = async_sessionmaker(replica, expire_on_commit=False)

async def get_ro_session(recent_write: bool = False) -> AsyncSession:
    return (RW if recent_write else RO)()
```

### Go (pgx)

```go
// Not run — check before use.
type DB struct{ RW, RO *pgxpool.Pool }

func (d DB) Reader(ctx context.Context, minLSN string) *pgxpool.Pool {
	if minLSN == "" {
		return d.RO
	}
	var ok bool
	err := d.RO.QueryRow(ctx, `select coalesce(pg_last_wal_replay_lsn() >= $1::pg_lsn, false)`, minLSN).Scan(&ok)
	if err != nil || !ok {
		return d.RW
	}
	return d.RO
}
```

See [[Go API Backend Zero to Deployed]] for the rest of that service.

### Replica pitfalls in application code
- **Transactions that start on a replica and then write** fail; decide the connection before the transaction.
- **ORM lazy loading** after switching contexts can hit the wrong database.
- **Background jobs** reading from a replica then writing based on stale reads (e.g. "send renewal email if not sent") → duplicates. Read decision data from the primary.
- **Sequences/IDs** are not available for new values on replicas.
- **Caches filled from replicas** extend staleness; include the source in the cache key or fill from primary for user-specific data.

## High availability and failover

| Concept | Purpose | Typical setup |
|---|---|---|
| **HA standby** | Take over if the primary dies | Same region, different zone; sync or async; managed (RDS Multi-AZ, Supabase/Neon HA options, Crunchy Bridge HA) or Patroni self-hosted |
| **Read replica** | Serve reads | Async; can be promoted in a disaster with data loss up to its lag |
| **PITR backups** | Recover from mistakes (bad migration, deleted rows) | WAL archiving (pgBackRest, WAL-G, managed) — replicas replicate mistakes instantly |

Application side of failover:
- Managed failover usually moves a DNS name or VIP; existing connections die. Pools must **retry connect** and **drop dead connections** (`MaxConnLifetime`, health checks, `pool_pre_ping`).
- Retry **idempotent** operations once on connection errors; don't blindly retry non-idempotent writes (use idempotency keys). See [[Error Handling Result Types and Resilience]].
- Keep DNS TTL short for database endpoints; some drivers cache DNS — check.
- Test failover in staging at least once (managed providers offer "reboot with failover").
- Self-hosting HA (Patroni + etcd + HAProxy/pgBouncer) is a real operations job. For a small team, prefer a managed provider's HA. See [[Deploying Backends Docker PaaS and VPS]] and [[Backups and Disaster Recovery]].

## Managed options (replicas and pooling)

| Provider | Replicas | Pooling | Notes (verify prices) |
|---|---|---|---|
| **Neon** | Read replicas are extra computes on shared storage (no data copy); can scale to zero; regional only within the project's region | Built-in PgBouncer endpoint | Plan limits on replica count; check pricing page |
| **Supabase** | Read replicas (priced like databases + WAL transfer), optional geo-distributed replicas; API load balancer can route reads | Supavisor (session/transaction ports) | Replicas moved under "Infrastructure" billing in August 2026 per a third-party report; docs listed conflicting disk-throughput prices — **check** |
| **AWS RDS / Aurora PostgreSQL** | Up to 15 RDS read replicas; Aurora replicas share storage; Aurora Global Database for cross-region | RDS Proxy | Mature, pricier; Aurora Serverless v2 for spiky loads |
| **Google Cloud SQL / AlloyDB** | Read replicas, cross-region replicas | Managed connection pooling (check availability) | |
| **Azure Database for PostgreSQL Flexible Server** | Read replicas incl. cross-region; virtual endpoints for read/write | Built-in PgBouncer | |
| **Crunchy Bridge** | Replicas, HA | PgBouncer | Postgres specialists |
| **PlanetScale Postgres** | HA tiers include replicas | — | Single node from $5/month (no replicas), HA from $15 (per vault note, Nov 2026) |
| **Fly Managed Postgres** | Check current replica support | — | See [[Deploying Backends Docker PaaS and VPS]] |

## Multi-region

### Latency reality

Round trip times are bounded by physics: roughly London–Frankfurt 10–15 ms, London–US East 70–80 ms, US East–US West 60–70 ms, Europe–Sydney 250–300 ms. An API call that makes 5 sequential queries to a database on another continent adds 5 × RTT. **Put the API next to its database**, then move the user closer with CDN caching and regional read paths — never run the app in Sydney against a primary in Virginia.

### Patterns

| Pattern | Reads | Writes | Consistency | Use when |
|---|---|---|---|---|
| **Single region + CDN** | Edge-cached public data; API in one region | One region | Strong | Default. Most products |
| **Regional read replicas + regional API read paths** | Local replica for lag-tolerant reads | Forwarded to primary region (API in primary region handles writes) | Writes strong, regional reads stale by lag | Read-heavy global apps (leaderboards, catalogues, docs) |
| **Per-tenant home region (data residency)** | Tenant's region | Tenant's region | Strong within tenant | B2B with EU/UK/US residency demands; latency for regional customers |
| **Global tables + regional tenant data** | Mixed | Global table writes in one region | Mixed | Auth/billing index global, everything else regional |
| **Active-active multi-writer** (pgEdge/BDR-style logical replication, or distributed SQL: CockroachDB, YugabyteDB, Spanner) | Local | Local | Conflict resolution or consensus latency | Large teams with real global write needs |

### Per-tenant regions (the residency pattern)

```text
             ┌───────────────── global (US or EU) ─────────────────┐
             │ accounts_index(email → org_id, region), billing,    │
             │ marketing site, auth provider tenant                │
             └──────────────────────────┬──────────────────────────┘
                                        │ lookup org → region (cached)
           ┌────────────────────────────┼─────────────────────────────┐
           ▼                            ▼                             ▼
  eu.api.example.com            us.api.example.com            uk.api.example.com
  API + Postgres (Frankfurt)    API + Postgres (Virginia)     API + Postgres (London)
  tenant data for EU orgs       tenant data for US orgs       tenant data for UK orgs
```

Implementation notes:
- `orgs.region` chosen at signup (default from billing country, editable before data exists). Moving a tenant later is a **migration project** (export, import, cut over, verify) — build the tooling once and test it.
- Region routing: the web app reads the org's region from the session/JWT claim and calls `https://{region}.api.example.com`; or an edge worker routes by org id. Never let a request for an EU org be served by the US stack.
- **Processors** must match: emails, logs, error tracking, backups, search indexes and AI providers also hold personal data. A "EU region" that ships logs to a US SaaS isn't EU-only. Check each vendor's region options and sign DPAs.
- Global tables stay minimal: email → org/region index, billing customer ids. Keep personal data out of them where possible.
- Migrations run per region; deploy pipelines fan out; schema versions must stay in step.
- Observability: tag every metric/log with `region`.

### Legal context (not legal advice)

| | UK | EU | US |
|---|---|---|---|
| Is in-country storage legally required? | Generally no; transfers allowed with safeguards (UK adequacy regulations, IDTA/Addendum) | Generally no; transfers need adequacy (e.g. EU–US Data Privacy Framework for certified US companies) or SCCs + transfer assessment | No general federal rule; sector rules (health, government: FedRAMP, CJIS) and contracts drive it |
| Why customers still ask | Public sector, finance, health procurement | Same, plus works councils and Schrems-era caution | Government, healthcare, state privacy contracts |
| What you must document | Records of processing, processors, transfer mechanism | Same + transfer impact assessments | Contractual commitments, state law disclosures |

Customer contracts and enterprise procurement (not general law) are usually what force residency. See [[GDPR and Data Protection for Small Apps]] and [[Legal and Ops for Indie Software]].

## Logical replication: the other replication

Streaming (physical) replication copies the whole cluster byte-for-byte. **Logical replication** publishes row changes per table:
- Major-version upgrades with minimal downtime (replicate from 17 → 18/19, cut over).
- Moving a tenant or a table set between regions/providers.
- Feeding a search index or warehouse (or use CDC tools like Debezium, Sequin, PeerDB).
- PG 19 adds logical replication of **sequences** (per vault notes), removing a classic cutover chore — check final release notes.

Logical replication doesn't copy DDL; apply schema changes on the subscriber first.

## Operational checklist

```sql
-- Primary: replication slots must not retain WAL forever (disk fills up)
select slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) as retained
from pg_replication_slots;

-- Guard: cap WAL kept for slots (PG 13+)
-- postgresql.conf: max_slot_wal_keep_size = '20GB'
```

- Alert on: replica lag, inactive replication slots retaining WAL, connection count > 80% of `max_connections`, pooler `cl_waiting` > 0 for more than a minute, query cancellations due to recovery conflicts.
- Load test with the pooler and replicas in place, not just against a single DB. See [[Load and Soak Testing for Backends]].

## What great looks like
- [ ] Documented connection budget: every service's `instances × pool_max` sums below `max_connections` minus headroom.
- [ ] `statement_timeout`, `idle_in_transaction_session_timeout` and `application_name` set per service.
- [ ] Serverless and edge callers go through a transaction-mode pooler; session features avoided or on a direct connection.
- [ ] Replica reads are opt-in per query (separate context/pool), never the default.
- [ ] Read-your-writes handled (primary for own data, sticky window, or LSN token).
- [ ] Permission, balance and limit checks always on the primary.
- [ ] Replica lag monitored and alerted; recovery-conflict cancellations tracked.
- [ ] HA failover tested; pools reconnect; idempotent retries only.
- [ ] Replication slots capped (`max_slot_wal_keep_size`) and monitored.
- [ ] For residency: tenant region stored, routing enforced server-side, processors region-matched, per-region migrations and backups.
- [ ] PITR backups independent of replicas.

## Worked example: B2B SaaS adds an EU region for a customer contract

A US-hosted project-management SaaS (Next.js + Node API + Postgres) signs a German customer who requires EU data storage.

1. **Inventory personal data flows**: Postgres, object storage (attachments), email provider, error tracker, logs, search index, AI summarisation provider, backups.
2. **Global vs regional split**: `accounts_index(email_hash, org_id, region)` and Stripe customer mapping stay in the US global DB; everything else becomes per-region.
3. **EU stack**: Postgres in Frankfurt (managed, HA), R2 bucket with EU jurisdiction, EU endpoints for email/error tracking where available, Meilisearch in EU, AI provider with EU data processing (check availability) or feature disabled for EU orgs.
4. **Routing**: session JWT carries `org_region`; the Next.js server calls `process.env[`API_${region}`]`; the EU API rejects any org not in its region (defence in depth).
5. **Migrations**: CI runs migrations in US, then EU; app deploy waits for both.
6. **Moving the existing trial org**: export/import tool (ordered table copy with `COPY`, attachment copy, verify row counts and checksums, flip `orgs.region`, delete US copy after 30 days). Rehearse on staging.
7. **Contract**: DPA lists sub-processors per region; privacy notice updated.

Cost: a second full stack (~1.5–2× infra). Price the "EU data residency" option accordingly (often an enterprise-tier feature).

## Worked example 2: Discord bot with a heavy stats dashboard

A large Discord bot (economy + moderation) stores events in Postgres; a public dashboard shows server leaderboards and charts that scan millions of rows.

- **Problem**: dashboard queries spike CPU and the bot's command latency (needs < 3 s for interactions) suffers; 40 bot shards × 10 connections + dashboard instances exceed `max_connections = 200`.
- **Pooling**: PgBouncer transaction mode in front of the primary; shards drop to `max 3` each (they're I/O light); LISTEN-based cache invalidation moved to one dedicated direct connection per process.
- **Replica**: one async read replica for the dashboard; dashboard queries use the `ro` pool with `statement_timeout = 30s`; `hot_standby_feedback = off` and `max_standby_streaming_delay = 60s` so long chart queries rarely cancel, accepting up to a minute of lag ("Updated 1 min ago" label).
- **Rollups**: hourly rollup job on the primary writes `guild_stats_hourly`; dashboard reads rollups from the replica instead of raw events. See [[Background Jobs and Queues]].
- **Correctness**: economy balance reads (`/balance`) and purchases stay on the primary with row locks; the leaderboard (replica) can be slightly behind — documented in the bot's help text.
- Result: bot p95 latency stable, primary CPU down ~40%. See [[Discord Bot Architecture and Scaling]].

## Common AI mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| "Add read replicas" as the first scaling step | Complexity without fixing slow queries | Ladder: queries → size → pooler → cache → replica |
| Routing all `SELECT`s to replicas automatically | Stale reads, broken read-after-write, wrong permission checks | Opt-in replica reads for lag-tolerant queries |
| Pool size 100 per instance "for safety" | Exhausts `max_connections` | Budget connections; small pools |
| Session features through a transaction pooler | Random bugs (wrong `search_path`, lost `LISTEN`) | `SET LOCAL`, xact locks, direct connection for LISTEN |
| Treating a replica as a backup | Deletes replicate instantly | PITR backups |
| Cross-continent app ↔ DB calls | Each query adds 70–300 ms | API co-located with its DB |
| "Multi-region active-active Postgres" for a small SaaS | Conflict resolution, cost, outages | Single primary + caching, or per-tenant regions |
| Residency by moving only the database | Logs, email, search, AI still in US | Region-match every processor |
| Unmonitored replication slots | Primary disk fills with WAL | `max_slot_wal_keep_size`, alerts |
| Retrying every failed write after failover | Duplicate charges/records | Idempotency keys; retry only idempotent operations |

## FAQ

**Do I need PgBouncer if my framework already pools?** One long-running app with a handful of instances: usually no. Serverless functions, many instances, many services, or Workers: yes (or the host's pooler).

**Session or transaction mode?** Transaction for APIs and serverless. Session only if you rely on session state and just want to cap total connections.

**How much replica lag is normal?** Same-region, moderate write load: well under a second. Plan for spikes of tens of seconds during bulk writes and design reads accordingly.

**Can I write to a replica?** No. Use a primary connection for writes; consider "write forwarding" features only where a managed provider offers them and you understand their consistency.

**Is Neon/Aurora shared-storage replication different?** Replicas read the same storage layer, so there's no data copy and lag is typically low, but they're still asynchronous with respect to the primary's in-memory state — keep the same routing rules.

**When should I look at distributed SQL?** When a single well-tuned primary can't keep up with writes, or you truly need multi-region writes with strong consistency. That's rare for products below many thousands of writes per second.

## Pitfalls
- **Long transactions on the primary** (idle in transaction) block vacuum and inflate replica conflicts and bloat.
- **`pg_dump` against the primary at peak** competes with production; run it against a replica (with lag-tolerant expectations) or use physical backups.
- **DDL on the primary** with long locks stalls replicas' replay too (and with sync replication, commits).
- **Connection storms on deploy**: all new instances open pools at once; stagger starts or use `MinConns` small.
- **Auth to replicas**: use the same roles; read-only users (`default_transaction_read_only = on`) for reporting tools prevent accidents even on the primary.
- **Edge runtimes**: no long-lived TCP; use HTTP drivers (Neon serverless driver) or Hyperdrive.

## Unverified / changes fast
- PgBouncer: 1.25 enables prepared statements by default (`max_prepared_statements=200`); 1.26.1 released 2026-10-14; exact 1.26 features beyond the prepared-statement ordering fix **not checked**.
- Supabase read replica pricing after the 2026-08-21 billing change and conflicting disk-throughput prices — **check supabase.com/pricing**.
- Neon replica limits per plan — **check neon.com/pricing**.
- PostgreSQL 19.0 was released on 2026-11-19 (confirmed in postgresql.org's versions list, 2026-12-01); 18.7 is the latest 18.x. Logical replication of sequences in 19 — **check the final release notes**.
- RDS replica limits, Azure virtual endpoints, Cloud SQL managed pooling availability — **not re-checked**.
- PgDog/PgCat maturity — **evaluate current releases** before production use.
- Latency figures are typical public measurements, **not measured** for this note.

## Real-world references
- GitHub's MySQL read-replica routing and "read-your-writes" approaches (engineering blog) — same principles apply to Postgres.
- Notion's Postgres sharding write-ups (sharding at high scale, after exhausting a single primary).
- Figma's Postgres horizontal scaling posts (vertical partitioning, then sharding).
- Supabase docs: read replicas and API load balancer; Neon docs: read replicas on shared storage.

## Sources
- pgbouncer.org changelog and news — 1.25 prepared-statement default; 1.26.1 (2026-10-14); checked 2026-12-01.
- postgresql.org update announcement (2026-11-12) — 18.7, 17.12, 16.16, 15.20, 14.25 and PG 19 RC2; checked 2026-12-01.
- Supabase docs "Read Replicas" and third-party pricing analysis (2026-08) — billing model; checked 2026-12-01.
- Neon docs/blog on read replicas — compute on shared storage, scale to zero; checked 2026-12-01.
- PostgreSQL docs: High Availability, Load Balancing, and Replication; `pg_stat_replication`; hot standby conflicts — stable.
- Npgsql docs: multiple hosts and `TargetSessionAttributes` — from prior research; re-check for current version.

## Related
- [[Change Data Capture and Event Streams from Postgres]] (logical decoding, Debezium, Sequin) (added 2026-12-01)
- [[Backend & Data MOC]] · [[Databases SQL Engines and NoSQL]] · [[Caching and Scaling Just Enough]] · [[Schema Design Indexes and Migrations]] · [[Search and Analytics at Scale]]
- [[Backups and Disaster Recovery]] · [[Deploying Backends Docker PaaS and VPS]] · [[Observability Logs Metrics Traces and Uptime]] · [[Load and Soak Testing for Backends]]
- [[Multi-Tenant and Team Accounts]] · [[GDPR and Data Protection for Small Apps]] · [[Legal and Ops for Indie Software]]
- [[Go API Backend Zero to Deployed]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[Python FastAPI Backend Zero to Deployed]]
- [[Discord Bot Architecture and Scaling]] · [[Numbers Every Developer Should Know]] · [[Error Handling Result Types and Resilience]]
