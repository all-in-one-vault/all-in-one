---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, migrations]
source: claude-chat
cssclasses: [sec-backend]
type: reference
summary: "A complete Postgres schema for selling and syncing desktop apps (users, products, orders, licences, activations, devices, sync, webhooks, outbox, audit), naming conventions, how to choose indexes, and zero-downtime migrations with EF Core 10, Drizzle and Prisma, including CI checks."
use-when: ["designing tables for licences, orders and sync", "choosing indexes for a slow query", "changing a production schema without downtime", "setting up EF Core migrations in CI", "renaming a column safely"]
stack: [postgres, efcore, csharp, typescript, drizzle, prisma, sql]
level: intermediate
verified: 2026-11-27
---

# Schema Design Indexes and Migrations

> [!summary] TL;DR
> - Conventions: **UUIDv7 keys, `timestamptz` in UTC, integer money + currency, `snake_case`, hashed secrets, explicit FKs with `on delete`, text + check instead of enums.**
> - Index the **queries you run**: composite with equality columns first, then range/sort. Use **partial unique indexes** to enforce rules ("one live activation per machine"). Always `explain (analyze, buffers)`.
> - Production migrations are **forward-only, reviewed SQL, run as a deploy step**, following **expand → migrate → contract**.
> - Use `create index concurrently`, `not valid` + `validate constraint`, and `lock_timeout` so migrations never take the app down.
> - In CI, fail the build if the EF model has changes with no migration (`dotnet ef migrations has-pending-model-changes`).

## Use this note when
- You're creating the first tables for a licence/account/sync backend.
- A query is slow and you need the right index.
- You must change a column on a live table.
- Wrong note? SQL basics, isolation and engines: [[Databases SQL Engines and NoSQL]]. The sync protocol on top of these tables: [[Offline-first and Sync]]. Licence token format: [[Licensing and Anti-Piracy]]. The licence endpoints: [[Licence Server and Activation Backend]].

## Conventions that save you later

| Rule | Why |
|---|---|
| `snake_case` table and column names, plural tables | Postgres folds unquoted names to lower case. Mixed case means quoting forever |
| Primary key: **UUIDv7** (`Guid.CreateVersion7()` in .NET 9+, `uuidv7()` in PG 18+) or `bigint generated always as identity` | v7 is time-ordered, so index inserts stay local, unlike random v4. Client-generated IDs suit offline sync |
| `timestamptz` everywhere, store UTC | `timestamp` without zone causes DST and offset bugs |
| Money as **integer minor units** (`amount_cents bigint`) plus a `currency char(3)` | Floats can't represent 0.10 exactly |
| `created_at`, `updated_at` on every table. `deleted_at` on synced tables | Auditing, sync cursors, soft deletes that other devices can see |
| Enumerations as `text` + `check (status in (...))` | Easier to evolve than Postgres `enum` types |
| Foreign keys **on**, with an explicit `on delete` | `cascade` for owned children, `restrict` for things like orders |
| Never store secrets you don't need. Hash licence keys and API keys; store only the hash | A DB leak then doesn't leak usable keys |
| Separate PII columns (email, name) from behavioural data | Makes deletion, export and minimisation easier (see [[GDPR and Data Protection for Small Apps]]) |
| Store the **payment provider's IDs** (`provider_order_id`, `provider_customer_id`) with unique constraints | Idempotency and reconciliation |
| `text` instead of `varchar(n)` unless the limit is a real rule | Same performance in Postgres; limits belong in validation or a `check` |
| One schema per app (`public` is fine); separate schemas for job libraries (`hangfire`, `quartz`) | Keeps migrations and permissions tidy |

## Reference schema (Postgres)

```mermaid
erDiagram
    users ||--o{ licenses : owns
    users ||--o{ devices : has
    licenses ||--o{ activations : "activated on"
    users ||--o{ sync_items : stores
    users ||--o{ orders : places
    orders ||--o{ licenses : grants
    products ||--o{ licenses : "is for"
    users {
      uuid id PK
      text oidc_sub UK
      text email
      timestamptz created_at
      timestamptz deleted_at
    }
    products {
      text id PK
      text name
      int default_max_activations
    }
    licenses {
      uuid id PK
      text key_hash UK
      text product_id FK
      uuid user_id FK
      int max_activations
      timestamptz revoked_at
    }
    activations {
      uuid id PK
      uuid license_id FK
      text machine_id
      timestamptz last_seen_at
      timestamptz deactivated_at
    }
    sync_items {
      uuid id PK
      uuid user_id FK
      bigint revision
      bytea ciphertext
      boolean deleted
      timestamptz updated_at
    }
    orders {
      uuid id PK
      text provider_order_id UK
      bigint amount_cents
      char currency
    }
    webhook_events {
      text id PK
      text source
      timestamptz received_at
    }
```

Not run — check before use.
```sql
create table users (
  id uuid primary key default uuidv7(),          -- PG 18+; else gen_random_uuid() or app-generated
  oidc_sub text not null unique,                 -- identity from your IdP
  email text not null,
  email_verified boolean not null default false,
  sync_revision bigint not null default 0,       -- per-user revision counter for sync (see below)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table products (
  id text primary key,                           -- 'clipstack-pro', 'notes-sync'
  name text not null,
  default_max_activations int not null default 3,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default uuidv7(),
  user_id uuid references users(id) on delete set null,
  provider text not null check (provider in ('stripe','paddle','lemonsqueezy','polar')),
  provider_order_id text not null,
  email text not null,                           -- buyer email at purchase time
  amount_cents bigint not null check (amount_cents >= 0),
  currency char(3) not null,
  status text not null check (status in ('paid','refunded','chargeback')),
  created_at timestamptz not null default now(),
  unique (provider, provider_order_id)
);

create table licenses (
  id uuid primary key default uuidv7(),
  key_hash text not null unique,
  product_id text not null references products(id) on delete restrict,
  user_id uuid references users(id) on delete set null,
  order_id uuid references orders(id) on delete restrict,
  max_activations int not null default 3 check (max_activations between 1 and 100),
  updates_until timestamptz,                     -- perpetual licence with N years of updates
  expires_at timestamptz,                        -- subscriptions
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoke_reason text
);
create index licenses_user_idx on licenses (user_id) where user_id is not null;
create index licenses_order_idx on licenses (order_id);

create table activations (
  id uuid primary key default uuidv7(),
  license_id uuid not null references licenses(id) on delete cascade,
  machine_id text not null,                      -- a hash, never the raw hardware id
  machine_name text,                             -- user-visible label, optional
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  deactivated_at timestamptz
);
-- One live activation per machine per licence; deactivated rows don't count
create unique index activations_live_uq on activations (license_id, machine_id) where deactivated_at is null;

create table devices (                           -- signed-in sync devices (separate from licence activations)
  id uuid primary key,                           -- client-generated
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  platform text not null,
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index devices_user_idx on devices (user_id, last_seen_at desc);

-- Sync: server-assigned, monotonically increasing revision per user = the pull cursor
create table sync_items (
  id uuid primary key,                          -- client-generated (offline creation)
  user_id uuid not null references users(id) on delete cascade,
  revision bigint not null,
  ciphertext bytea not null,                    -- end-to-end encrypted: server can't read it
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index sync_items_pull_idx on sync_items (user_id, revision);

create table webhook_events (
  id text primary key,                          -- provider's event id = idempotency key
  source text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  payload jsonb                                 -- keep briefly for debugging, then null it (retention)
);

create table outbox (
  id bigint generated always as identity primary key,
  kind text not null,                           -- 'license.created', 'email.send'
  payload jsonb not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index outbox_unsent_idx on outbox (id) where sent_at is null;

create table idempotency_keys (
  user_id text not null,
  key text not null,
  status_code int not null,
  response_json text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,                          -- 'user:<id>', 'admin:<id>', 'system'
  action text not null,                         -- 'license.revoke', 'account.delete'
  target text,
  details jsonb not null default '{}'
);
create index audit_log_target_idx on audit_log (target, at desc);
```

The job queue table (`jobs`) is in [[Background Jobs and Queues]]. The telemetry partitioned table is in [[Databases SQL Engines and NoSQL]].

### Assigning sync revisions safely

A per-user counter that increments in the same transaction as the write gives a gap-free, ordered cursor per user, and serialises concurrent pushes from one user's devices (which is what you want):

Not run — check before use.
```sql
-- Inside the push transaction, once per pushed item (or once per batch with + n)
update users set sync_revision = sync_revision + 1 where id = $1 returning sync_revision;   -- row lock = per-user ordering
insert into sync_items (id, user_id, revision, ciphertext, deleted, updated_at)
values ($2, $1, $3, $4, $5, now())
on conflict (id) do update
  set revision = excluded.revision, ciphertext = excluded.ciphertext,
      deleted = excluded.deleted, updated_at = now()
  where sync_items.user_id = excluded.user_id;   -- never let one user overwrite another's item id
```

A single global `bigserial` looks simpler, but sequence values become visible out of commit order, so a client can miss a row committed late with a lower number. The per-user counter avoids that. Full protocol: [[Offline-first and Sync]].

### Soft delete vs hard delete

| Table | Choice | Why |
|---|---|---|
| `sync_items` | Soft (`deleted = true`) as a tombstone, purge after N days | Other devices must learn about the delete |
| `users` | Soft (`deleted_at`) then hard purge after a grace period | GDPR erasure with an "oops" window |
| `activations` | Soft (`deactivated_at`) | History for support; partial index ignores them |
| `orders` | Never delete; mark `refunded` | Tax records |
| `webhook_events` | Hard delete after 30–90 days | Only needed for dedupe |

EF Core 10's **named query filters** make soft delete less error-prone: `HasQueryFilter("SoftDelete", u => u.DeletedAt == null)` and `.IgnoreQueryFilters(["SoftDelete"])` for admin views.

### Row-level security (optional extra layer)
Postgres RLS can enforce "rows belong to the current user" inside the DB (Supabase relies on it). With your own API it's an extra safety net, not the main control: set `app.user_id` per connection (`set_config('app.user_id', $1, true)` inside a transaction) and add `create policy owner on devices using (user_id = current_setting('app.user_id')::uuid)`. It complicates pooling and migrations; most solo APIs skip it and rely on query filters plus tests (see [[API Security Hardening Checklist]] and [[Backend Services and Auth]]).

## Indexes: how to choose

An index costs write time and disk, and saves read time. Add one for each **query you actually run**, not for each column.

| Index | Use for | Example |
|---|---|---|
| B-tree (default) | `=`, `<`, `>`, `between`, `order by`, prefix `like 'abc%'` | `(user_id, revision)` |
| **Composite** | Filters on several columns. Order matters: equality columns first, then the range/sort column | `(user_id, created_at desc)` serves `where user_id=? order by created_at desc` |
| **Partial** | Only the rows you query | `where deleted_at is null`, `where done_at is null` (job queues) |
| **Unique** | Business rules and idempotency | `key_hash`, `(provider, provider_order_id)`, `webhook_events.id` |
| **Covering** (`include`) | Index-only scans for hot queries | `create index … (user_id) include (product_id, revoked_at)` |
| **Expression** | Queries on a function of a column | `create index on users (lower(email))` for case-insensitive lookup |
| GIN | `jsonb` containment, arrays, full-text, trigram | `using gin (props jsonb_path_ops)` |
| BRIN | Huge append-only tables ordered by time | Telemetry `occurred_at` |
| HNSW (pgvector) | Vector similarity | `using hnsw (embedding vector_cosine_ops)` |

**Workflow:**
1. Find slow queries with the `pg_stat_statements` extension, or your traces (see [[Observability Logs Metrics Traces and Uptime]]).
2. Run `explain (analyze, buffers) <query>`. Look for `Seq Scan` on big tables, and for estimated vs actual row counts that are far apart (run `analyze <table>` if stats are stale).
3. Add the index with **`create index concurrently`**, so writes aren't blocked. Re-run `explain`.
4. Periodically find unused indexes: `pg_stat_user_indexes` with `idx_scan = 0`.

**Foreign keys:** Postgres doesn't index the referencing column automatically. Index `activations(license_id)`, or a composite index that starts with it (like the unique one above). Otherwise deletes and joins scan the whole table.

**Reading a plan, the 4 things that matter:**

| You see | It means | Try |
|---|---|---|
| `Seq Scan` on a big table with a selective filter | No usable index | Index the filter columns |
| `rows=10` estimated vs `rows=100000` actual | Bad statistics | `analyze`, or extended statistics for correlated columns |
| `Sort` with `external merge Disk` | `work_mem` too small or missing index for `order by` | Composite index matching `where` + `order by` |
| `Nested Loop` with a big inner scan | Missing join index | Index the join column |

Unused and duplicate indexes:

```sql
select relname as table, indexrelname as index, idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) as size
from pg_stat_user_indexes order by idx_scan asc, pg_relation_size(indexrelid) desc limit 20;
```

## Migrations

### Principles
- **Every schema change is a versioned migration file in git.** Never hand-edit production.
- **Forward-only in production.** Write "down" migrations for local dev if you like, but fix production by rolling forward.
- **One migration per PR**, reviewed as SQL.
- **Migrations run before the new code starts**, so **old code must keep working on the new schema** while the rollout happens (and after a rollback). That's why expand/contract exists.
- **Expand → migrate → contract** for anything that breaks running code:

```mermaid
flowchart LR
    A[Expand<br/>add nullable column / new table] --> B[Deploy code that writes both<br/>and reads new with fallback]
    B --> C[Backfill in batches]
    C --> D[Deploy code that reads only new]
    D --> E[Contract<br/>add NOT NULL, drop old column]
```

**Locks to avoid on big tables:**

| Dangerous | Safer |
|---|---|
| `create index` | `create index concurrently` (can't run inside a transaction) |
| `alter table add column … not null default <volatile>` | Add it nullable, backfill, then `set not null` (a constant default is cheap on modern Postgres) |
| `alter column type` | New column, backfill, swap |
| Adding a FK on a big table | `add constraint … not valid`, then `validate constraint` separately |
| `set not null` on a big table | Add `check (col is not null) not valid`, validate it, then `set not null` (Postgres uses the validated check to skip the scan) |
| Renaming a column the old code uses | Add new, dual-write, drop old later |
| Dropping a column the old code still reads | Deploy code that stops reading it first, then drop |

Set `lock_timeout` (for example `set lock_timeout = '5s'`) in migration sessions, so a blocked migration fails fast instead of queueing every request behind it.

### Worked example: rename `machine_id` to `device_hash` with zero downtime

Not run — check before use.
```sql
-- Migration 1 (expand): add the new column
alter table activations add column device_hash text;
-- Release A: code writes both columns, reads coalesce(device_hash, machine_id)

-- Job: backfill in batches (repeat until 0 rows)
update activations set device_hash = machine_id
where id in (select id from activations where device_hash is null limit 5000);

-- Migration 2: new unique index concurrently, then constraint
create unique index concurrently activations_live_uq2 on activations (license_id, device_hash) where deactivated_at is null;
alter table activations add constraint device_hash_nn check (device_hash is not null) not valid;
alter table activations validate constraint device_hash_nn;
-- Release B: code reads and writes only device_hash

-- Migration 3 (contract), at least one release later
drop index concurrently activations_live_uq;
alter table activations drop column machine_id;
```

### EF Core

Not run — check before use.
```powershell
dotnet ef migrations add AddActivationsLiveIndex
dotnet ef migrations script --idempotent -o migrate.sql          # review the SQL in PRs
dotnet ef migrations bundle --self-contained -r linux-x64 -o efbundle
dotnet ef migrations has-pending-model-changes                   # EF 8+: non-zero exit if the model changed without a migration
dotnet ef migrations list                                        # what's applied vs pending
```

Not run — check before use.
```csharp
public partial class AddActivationsLiveIndex : Migration
{
    protected override void Up(MigrationBuilder mb)
    {
        // CONCURRENTLY must run outside a transaction
        mb.Sql("""
            create unique index concurrently if not exists activations_live_uq
            on activations (license_id, machine_id) where deactivated_at is null;
            """, suppressTransaction: true);
    }
    protected override void Down(MigrationBuilder mb) =>
        mb.Sql("drop index concurrently if exists activations_live_uq;", suppressTransaction: true);
}
```

Fluent API equivalents for normal indexes:

Not run — check before use.
```csharp
b.Entity<Activation>()
 .HasIndex(a => new { a.LicenseId, a.MachineId })
 .IsUnique()
 .HasFilter("deactivated_at is null");                 // partial index

b.Entity<License>()
 .HasIndex(l => l.UserId)
 .IncludeProperties(l => new { l.ProductId, l.RevokedAt });   // Npgsql covering index

b.Entity<Order>()
 .HasIndex(o => new { o.Provider, o.ProviderOrderId }).IsUnique();

b.Entity<Order>().Property(o => o.Status)
 .HasConversion<string>();                              // enum stored as text
b.Entity<Order>().ToTable(t => t.HasCheckConstraint("orders_status_ck", "status in ('paid','refunded','chargeback')"));
```

- Review the generated SQL in every PR. EF sometimes turns a rename into drop + add (data loss). Use `migrationBuilder.RenameColumn` explicitly, or the expand/contract route above.
- Run the bundle as a deploy step before the new containers start (see [[ASP.NET Core Minimal API Zero to Deployed]]).
- Squash old migrations occasionally on a fresh project only: delete them, re-create a baseline, and mark it applied in existing databases. On a live product, leave history alone.
- Data seeding for reference rows (products): use `HasData` for small static tables, or a migration with `mb.InsertData`.

### CI: catch schema mistakes before production

Not run — check before use.
```yaml
# .github/workflows/ci.yml (fragment)
  db-checks:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:18
        env: { POSTGRES_USER: app, POSTGRES_PASSWORD: ci, POSTGRES_DB: app }
        ports: ["5432:5432"]
        options: --health-cmd "pg_isready -U app" --health-interval 5s --health-retries 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { dotnet-version: "10.0.x" }
      - run: dotnet tool install --global dotnet-ef
      - run: dotnet ef migrations has-pending-model-changes --project src/Api
      - run: dotnet ef database update --project src/Api --connection "Host=localhost;Database=app;Username=app;Password=ci"
      - run: dotnet test   # integration tests run against the migrated DB
```

Also worth it: apply the new migrations to a **restored copy of production** (staging) before a risky release, and time them.

### Drizzle (TypeScript)

Not run — check before use.
```powershell
npx drizzle-kit generate     # diff schema.ts against the last snapshot, write SQL into ./drizzle
npx drizzle-kit migrate      # apply pending SQL files (in CI/deploy)
npx drizzle-kit push         # sync the schema directly, no files: local dev only
```

Drizzle's docs say `generate` only writes files. You apply them with `migrate`, `drizzle-orm`'s `migrate()`, another tool, or by running the SQL yourself. `push` is meant for local development. Hand-edit generated SQL for `concurrently` (and split it into its own file, since it can't run in a transaction).

### Prisma

- `prisma migrate dev` creates and applies migrations locally.
- `prisma migrate deploy` applies them in CI/production and never creates new ones.
- `prisma migrate diff` shows SQL between two states (useful in CI).
- Edit the generated SQL for `concurrently` indexes or batched backfills when needed.

### Backfills
- Batch them: `update … where id in (select id from … where new_col is null limit 5000)`, looped by a job (see [[Background Jobs and Queues]]).
- Never run one giant update. It holds locks and bloats the table.
- Sleep briefly between batches on a busy DB; log progress; make it resumable (it naturally is, because it filters on `is null`).

## Decision guide

| If… | Then… |
|---|---|
| New table | UUIDv7 PK, `timestamptz` audit columns, FKs with explicit `on delete` |
| Rule "only one X per Y" | Unique (partial) index |
| Rule "at most N" | Row lock or conditional update (see [[Databases SQL Engines and NoSQL]]) |
| Status field | `text` + check |
| Flexible extra attributes | `jsonb` column, real columns for anything filtered |
| Big table, new index | `concurrently` in a non-transactional migration |
| Rename/retype | Expand → backfill → contract over 2–3 releases |
| TS backend | Drizzle `generate` + `migrate`, or Prisma `migrate deploy` |

## Worked example

**Situation:** the admin console's "orders for this customer" page and the desktop app's `GET /v1/me/licenses` both slowed to ~900 ms after the licence table passed 400,000 rows. Goal: find the cause, add the right index without blocking writes, and lock the fix in with EF Core 10 config and a CI check.

**Step 1 — find the query.**

Not run — check before use.
```sql
select calls, round(mean_exec_time) as ms, left(query, 120) as q
from pg_stat_statements order by mean_exec_time * calls desc limit 5;
-- 12034 | 870 | SELECT l.id, l.product_id, l.revoked_at, l.created_at FROM licenses AS l WHERE l.user_id = $1 ORDER BY l.created_at DESC LIMIT $2
```

**Step 2 — read the plan.**

Not run — check before use.
```sql
explain (analyze, buffers)
select id, product_id, revoked_at, created_at from licenses
where user_id = '0193…' order by created_at desc limit 20;
-- Limit  (actual time=860..860 rows=3)
--   -> Sort  (Sort Method: top-N heapsort)
--     -> Bitmap Heap Scan on licenses  (rows=3) Recheck Cond: (user_id = …)  Buffers: shared read=4120
--        -> Bitmap Index Scan on licenses_user_idx
```

The partial `licenses_user_idx (user_id) where user_id is not null` finds the rows, but the heap reads are cold and scattered, and every call sorts. A composite index matching **filter + sort**, covering the selected columns, gives an index-only scan.

**Step 3 — migration with EF Core 10, concurrently.**

Not run — check before use.
```csharp
// Model (keeps EF's snapshot in sync with the real index)
b.Entity<License>()
 .HasIndex(l => new { l.UserId, l.CreatedAt })
 .HasDatabaseName("licenses_user_created_idx")
 .IsDescending(false, true)                                // (user_id asc, created_at desc)
 .IncludeProperties(l => new { l.ProductId, l.RevokedAt }) // Npgsql covering index
 .HasFilter("user_id is not null");

// Migration body: replace the generated CreateIndex with concurrent SQL
public partial class LicensesUserCreatedIdx : Migration
{
    protected override void Up(MigrationBuilder mb)
    {
        mb.Sql("set lock_timeout = '5s';", suppressTransaction: true);
        mb.Sql("""
            create index concurrently if not exists licenses_user_created_idx
            on licenses (user_id, created_at desc) include (product_id, revoked_at)
            where user_id is not null;
            """, suppressTransaction: true);
        mb.Sql("drop index concurrently if exists licenses_user_idx;", suppressTransaction: true);   // now redundant
    }
    protected override void Down(MigrationBuilder mb)
    {
        mb.Sql("create index concurrently if not exists licenses_user_idx on licenses (user_id) where user_id is not null;", suppressTransaction: true);
        mb.Sql("drop index concurrently if exists licenses_user_created_idx;", suppressTransaction: true);
    }
}
```

If `create index concurrently` fails midway it leaves an **invalid** index; check with `select indexrelid::regclass from pg_index where not indisvalid;`, drop it and retry.

**Step 4 — confirm.** Re-run `explain (analyze, buffers)`: expect `Index Only Scan using licenses_user_created_idx`, a handful of buffers, and well under 1 ms. Run `vacuum (analyze) licenses;` if "Heap Fetches" stays high (the visibility map needs updating for index-only scans).

**Step 5 — the leaderboard table, designed right the first time** (Drizzle for the TS edge service, matching SQL):

Not run — check before use.
```ts
import { pgTable, integer, bigint, text, timestamp, primaryKey, index } from "drizzle-orm/pg-core";

export const leaderboardScores = pgTable("leaderboard_scores", {
  season: integer("season").notNull(),
  playerId: bigint("player_id", { mode: "number" }).notNull(),        // Roblox UserId
  displayName: text("display_name").notNull(),
  score: bigint("score", { mode: "number" }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.season, t.playerId] }),                    // one row per player per season
  index("leaderboard_top_idx").on(t.season, t.score.desc(), t.updatedAt),   // serves "top 100" and rank counts
]);
// npx drizzle-kit generate  → review SQL → npx drizzle-kit migrate (CI)
```

**Step 6 — keep it fixed.** Add an integration test that runs `explain (format json)` for the hot query against a seeded Testcontainers database and asserts the plan uses `licenses_user_created_idx`. Cheap, and it fails loudly if someone drops the index.

## Pitfalls
- **EF rename becomes drop + add.** Fix: review SQL; use `RenameColumn` or expand/contract.
- **`create index` without `concurrently`** on a busy table blocks writes. Fix: concurrently + `suppressTransaction`.
- **Unindexed foreign keys** make cascades and joins slow. Fix: index referencing columns.
- **Global sequence as a sync cursor** misses late commits. Fix: per-user revision counter.
- **Enums in Postgres** that need a new value mid-release. Fix: text + check.
- **Storing raw licence keys or machine IDs.** Fix: hashes.
- **Migrations at app start** with several instances. Fix: bundle/`migrate deploy` as a release step.
- **No `lock_timeout`**: a migration waits behind a long query while every request waits behind the migration. Fix: `set lock_timeout = '5s'` and retry.

## Checklist
- [ ] Every table has PK, `created_at`, `updated_at`; synced tables have tombstones
- [ ] All FKs indexed and have explicit `on delete`
- [ ] Unique constraints for keys, provider IDs and webhook event IDs
- [ ] CI runs `has-pending-model-changes` and applies migrations to a fresh DB
- [ ] Risky migrations rehearsed on a restored copy
- [ ] Each migration PR shows its SQL
- [ ] Backfills are batched jobs

## Quick reference

| Task | Command |
|---|---|
| New EF migration | `dotnet ef migrations add Name` |
| Review SQL | `dotnet ef migrations script --idempotent` |
| Bundle | `dotnet ef migrations bundle --self-contained -r linux-x64` |
| Pending model changes | `dotnet ef migrations has-pending-model-changes` |
| Drizzle | `drizzle-kit generate` → `drizzle-kit migrate` |
| Prisma | `prisma migrate dev` / `prisma migrate deploy` |
| Lock-safe session | `set lock_timeout = '5s'; set statement_timeout = '15min';` |

## FAQ

**UUIDv7 or bigint identity?** UUIDv7 when clients create IDs offline (sync items, devices) or IDs appear in URLs; bigint identity for internal append-only tables (jobs, audit, telemetry). Both index well; v4 random UUIDs don't.

**How many indexes is too many?** When write latency or disk grows and `pg_stat_user_indexes` shows indexes with `idx_scan = 0` for weeks. A typical table needs its PK, unique business keys, FK indexes and one or two composites for hot queries.

**Should migrations run at app start-up?** Not in production. Run the EF bundle (or `drizzle-kit migrate` / `prisma migrate deploy`) as a deploy step, once, before new containers start. Start-up migrations race when two instances boot.

**Can I roll back a migration?** Treat production as forward-only: fix with a new migration. Expand/contract keeps the previous app version working on the new schema, so an app rollback doesn't need a schema rollback. Take a pre-migration dump for real emergencies. See [[Backups and Disaster Recovery]].

**Where do personal data columns go for GDPR?** Keep them in few places (`users.email`, `orders.email`) so export and erasure touch a short list. Behavioural tables reference IDs only. See [[GDPR and Data Protection for Small Apps]].

**Is `jsonb` a schema escape hatch?** For optional, unqueried attributes, yes. Anything you filter, join, constrain or index heavily deserves a real column.

**Does Postgres 19 change any of this?** No conventions change. PG 18 added `uuidv7()`, which this note's schema uses; on older versions generate v7 IDs in the app (`Guid.CreateVersion7()`).

**How do I test migrations?** CI applies all migrations to an empty Postgres 18, runs `has-pending-model-changes`, then the integration tests. Before risky releases, apply them to a restored production copy and time them.

## What great looks like

| Area | Acceptance check |
|---|---|
| Migrations in CI | Every PR applies all migrations to an empty database of the production major version and runs integration tests; a migration linter runs on new SQL |
| Lint rules | No non-concurrent index on existing tables, no `alter column type` on big tables, no `add column ... not null` without a constant default, every new FK `not valid` first on big tables, `lock_timeout` set |
| Reversible app rollback | The previous app version runs against the new schema (test: run the old image's test suite against the migrated DB, or keep expand/contract discipline) |
| Timing known | Risky migrations timed on a restored production copy; the PR states the expected duration |
| Constraints | Business invariants as constraints; every FK indexed and with explicit `on delete` |
| Naming | Consistent `snake_case`, singular/plural chosen once, `*_at` for timestamps, `*_id` for references |
| Data lifecycle | Tables with personal data are listed; retention jobs exist for logs, events, webhook payloads |
| Big tables | Append-only, high-volume tables (events, telemetry, message logs) are partitioned by time with a drop-old-partitions job |

## Migration tooling across stacks

| Stack | Tool | Generate | Apply in production |
|---|---|---|---|
| .NET | EF Core migrations | `dotnet ef migrations add` | Bundle as a release step |
| Node | Drizzle Kit / Prisma Migrate / Kysely migrator | `drizzle-kit generate` / `prisma migrate dev` | `drizzle-kit migrate` / `prisma migrate deploy` |
| Python | **Alembic** (SQLAlchemy), Django migrations | `alembic revision --autogenerate -m "..."` (always review) | `alembic upgrade head` as a release step |
| Any | **dbmate**, **Atlas**, **sqitch**, **Flyway**, **goose** | Hand-written SQL (dbmate/Flyway/goose) or schema-as-code diffs (Atlas) | CLI in CI/CD |
| Linting | **Squawk** (Postgres migration linter), Atlas lint | — | Run in CI on changed `.sql` files |

Not run — check before use.
```python
# Alembic migration: add an index concurrently (must run outside a transaction)
from alembic import op

revision = "20261201_add_activations_idx"
down_revision = "20261120_base"

def upgrade() -> None:
    with op.get_context().autocommit_block():               # leaves Alembic's transaction for this block
        op.execute("set lock_timeout = '5s'")
        op.execute("create index concurrently if not exists activations_licence_live_idx "
                   "on activations (licence_id) where deactivated_at is null")

def downgrade() -> None:
    with op.get_context().autocommit_block():
        op.execute("drop index concurrently if exists activations_licence_live_idx")
```

Alembic autogenerate misses or misreads some changes (renames become drop + add, server defaults, some constraint changes). Read every generated file before committing, as with EF.

Not run — check before use.
```yaml
# CI fragment: lint new SQL migrations with Squawk (check current action/CLI usage)
- name: Lint migrations
  run: |
    npx squawk-cli $(git diff --name-only origin/main -- 'migrations/*.sql')
```

## Postgres 18/19 features that help migrations

- **PG 18:** `uuidv7()` built in; `NOT NULL` constraints can be added as `NOT VALID` and validated later (check the release notes for exact syntax), which simplifies the "set not null on a big table" recipe above; virtual generated columns (computed on read, no table rewrite).
- **PG 19** (released 2026-11-19): `REPACK (CONCURRENTLY)` rebuilds bloated tables without blocking writes, useful after large backfills or deletes; faster FK checks on bulk inserts. Confirm in the final release notes and wait for your host's support before relying on it.

## Second worked example — schema for a Discord bot

**Situation (example):** a moderation + utility bot with per-guild settings, warnings, tags (custom responses), scheduled messages and a 30-day message-event log for moderation. Architecture: [[Discord Bot Architecture and Scaling]].

Not run — check before use.
```sql
create table guilds (
  guild_id bigint primary key,                          -- Discord snowflake
  joined_at timestamptz not null default now(),
  left_at timestamptz,                                  -- set on GUILD_DELETE; purge job deletes data 30 days later
  locale text not null default 'en-US',
  mod_log_channel_id bigint,
  modules jsonb not null default '{}'::jsonb,           -- optional per-module toggles; nothing queried heavily
  updated_at timestamptz not null default now()
);

create table warnings (
  id bigint generated always as identity primary key,
  guild_id bigint not null references guilds on delete cascade,
  user_id bigint not null,
  moderator_id bigint not null,
  reason text not null check (length(reason) <= 1000),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index warnings_guild_user_idx on warnings (guild_id, user_id, created_at desc) where revoked_at is null;

create table tags (
  guild_id bigint not null references guilds on delete cascade,
  name text not null check (name ~ '^[a-z0-9_-]{1,32}$'),
  content text not null check (length(content) <= 2000),
  owner_id bigint not null,
  uses bigint not null default 0,
  primary key (guild_id, name)                          -- unique per guild, not globally
);

create table message_events (                           -- high volume: partition by day, drop after 30 days
  guild_id bigint not null,
  channel_id bigint not null,
  message_id bigint not null,
  author_id bigint not null,
  kind text not null check (kind in ('delete', 'edit')),
  occurred_at timestamptz not null
) partition by range (occurred_at);
-- Create daily partitions ahead of time (pg_partman or a scheduled job) and drop ones older than 30 days.
```

Design notes: tenant key (`guild_id`) leads every composite index; tag autocomplete uses `where guild_id = $1 and name like $2 || '%'` served by the primary key; message content is not stored unless a feature needs it (privacy and Discord policy); `on delete cascade` from `guilds` makes the purge job a single delete.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `int` IDs for Discord snowflakes or other 64-bit IDs | `bigint` |
| `varchar(255)` everywhere | `text` + `check (length(...) <= n)` where a limit matters |
| Postgres `enum` types for statuses that will grow | `text` + `check (status in (...))` |
| Global unique constraints in multi-tenant tables | Composite unique with the tenant key first |
| Migrations generated and committed without reading them | Review SQL every time |
| `create index` in a migration on a live table | `concurrently`, outside a transaction |
| Running migrations from each app instance at start-up | One release step |
| Deleting old rows from huge tables with `delete ... where created_at < ...` daily | Time partitions + `drop table` of old partitions |
| No `updated_at` maintenance | Trigger or ORM hook; or set it explicitly in every update |

## More FAQ

**Schema-as-code (Atlas, Prisma schema) or hand-written migrations?** Either works if migrations are reviewed SQL in git and applied by one release step. Schema-as-code helps spot drift; hand-written SQL gives full control over locks.

**How do I rename a table safely?** Same as a column: create the new table or a view with the new name, dual-write or use the view, move readers, then drop the old name. Simple `alter table ... rename` is instant but breaks old code still running during a rolling deploy.

**Should soft-deleted rows stay in unique indexes?** Usually not: make unique indexes partial (`where deleted_at is null`) so a deleted name can be reused.

## Unverified / changes fast
- PG 18 `NOT NULL ... NOT VALID` syntax and PG 19 `REPACK (CONCURRENTLY)` details (release coverage).
- Squawk CLI invocation and rule names in its current version; Alembic `autocommit_block` behaviour in current versions.
- Exact EF Core 10 named-filter API names (see the EF Core 10 What's New page).
- Whether `has-pending-model-changes` output/exit code changed in EF Core 10 (introduced in EF 8).
- PostgreSQL's use of a validated `check (col is not null)` to skip the `set not null` scan (true since PG 12 per docs as remembered; verify).
- Npgsql `IsDescending` + `IncludeProperties` + `HasFilter` combination producing exactly the SQL above (check the generated migration).
- Drizzle `t.score.desc()` index syntax in your drizzle-orm version.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — GitHub splitting `mysql1` and Figma's Postgres scaling: schema and index work at scale, done without downtime.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — GitLab 2017 and other destructive-operation incidents: why migrations are reviewed SQL with dumps first.
- [[Reference Repos - Backends and APIs]] — Lago and Keygen schemas for billing and licensing tables.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — logical clocks behind per-user revision counters.
- PostgreSQL `CREATE INDEX` (concurrently) — https://www.postgresql.org/docs/current/sql-createindex.html
- EF Core migrations overview — https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/
- Strong Migrations (Ruby, but the safe-operation table is universal) — https://github.com/ankane/strong_migrations

## Sources
- https://orm.drizzle.team/docs/drizzle-kit-generate — Drizzle generate (earlier pass)
- https://orm.drizzle.team/docs/faq — generate vs push (earlier pass)
- https://orm.drizzle.team/kit-docs/overview — Drizzle Kit overview (earlier pass)
- https://postgresql.org/about/news/postgresql-18-released-3142/ — `uuidv7()` in PG 18 (earlier pass)
- https://neon.com/postgresql/postgresql-18-new-features — PG 18 features (earlier pass)
- https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew — EF Core 10 named query filters (checked 2026-11)
- https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/ — EF migrations, bundles, scripts (checked from memory of docs; verify)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Multi-Tenant and Team Accounts]] · [[Databases SQL Engines and NoSQL]]
- [[Backend & Data MOC]] · [[Databases SQL Engines and NoSQL]] · [[Offline-first and Sync]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[Licence Server and Activation Backend]] · [[Background Jobs and Queues]]
- [[Webhooks Receiving and Sending Reliably]] · [[GDPR and Data Protection for Small Apps]] · [[Backups and Disaster Recovery]]
- [[Integration Tests with SQLite and Testcontainers]] · [[Refactoring Legacy Code Safely]]
