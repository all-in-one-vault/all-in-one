---
created: 2026-11-28
updated: 2026-12-01
tags: [software, languages, sql, postgres, sqlite, databases]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "SQL as a language for app developers: evaluation order, joins and anti-joins, CTEs and recursive CTEs, window functions, upserts and MERGE, JSON columns, index-aware query writing, keyset pagination and job-queue locking, with every Postgres vs SQLite difference called out and November 2026 versions (Postgres 19, SQLite 3.5x)."
use-when: ["writing a query more complex than a single-table SELECT", "needing top-N per group, running totals or deduplication", "writing an insert-or-update that is safe under concurrency", "querying JSON stored in a Postgres or SQLite column", "a query is slow and you suspect it can't use an index", "porting SQL between SQLite and Postgres"]
stack: [sql, postgres, sqlite, dotnet, efcore, dapper]
level: intermediate
verified: 2026-11-28
---

# SQL as a Language Cheat Sheet

SQL is a language you write, not only a thing an ORM writes for you. This note covers the **query language** with Postgres and SQLite side by side, because those are the two databases this vault uses most (Postgres for servers, SQLite for desktop apps and tests). Table design, indexes as schema objects and migrations are in [[Schema Design Indexes and Migrations]]. Engine choice is in [[Databases SQL Engines and NoSQL]].

Examples use one small schema from a licence server ([[Licence Server and Activation Backend]]):

Not run — check before use.
```sql
CREATE TABLE customers  (id BIGINT PRIMARY KEY, email TEXT NOT NULL UNIQUE, country TEXT, created_at TIMESTAMPTZ NOT NULL);
CREATE TABLE licences   (id BIGINT PRIMARY KEY, customer_id BIGINT NOT NULL REFERENCES customers(id),
                         product TEXT NOT NULL, tier TEXT NOT NULL, status TEXT NOT NULL,
                         meta JSONB, created_at TIMESTAMPTZ NOT NULL);
CREATE TABLE activations(id BIGINT PRIMARY KEY, licence_id BIGINT NOT NULL REFERENCES licences(id),
                         machine_hash TEXT NOT NULL, activated_at TIMESTAMPTZ NOT NULL,
                         UNIQUE (licence_id, machine_hash));
```

(In SQLite use `INTEGER PRIMARY KEY`, `TEXT` for timestamps and `TEXT`/`BLOB` for JSON.)

> [!summary] TL;DR
> - SQL runs in this order: **FROM/JOIN → WHERE → GROUP BY → HAVING → window functions → SELECT → DISTINCT → ORDER BY → LIMIT**. That is why you can't use a SELECT alias in WHERE.
> - Use **`NOT EXISTS`** for "rows with no match". `NOT IN` returns nothing if the subquery contains a NULL.
> - **Window functions** (`ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)`) solve top-N per group, dedup, running totals and "previous row" questions. Both engines support them.
> - **Upsert** is `INSERT … ON CONFLICT (cols) DO UPDATE SET col = excluded.col` in **both** Postgres and SQLite. Postgres also has `MERGE` (15+, `RETURNING` since 17).
> - A predicate can use an index only if the **column is left bare**: `created_at >= $1`, not `date(created_at) = $1`. Check with `EXPLAIN ANALYZE` (Postgres) or `EXPLAIN QUERY PLAN` (SQLite).
> - Always pass values as **parameters** (`$1`, `@p`, `?`), never by string concatenation.

## Use this note when

- You need a query pattern and want the version that works in both engines.
- An EF Core query is slow and you want to write or read the SQL behind it.
- **Read instead:** [[Schema Design Indexes and Migrations]] for table design and migrations; [[Local Data Storage and Encryption]] for SQLite in desktop apps; [[Integration Tests with SQLite and Testcontainers]] for testing SQL; [[Docker and Dev Containers for Local Development]] to run Postgres locally.

## Versions (checked 2026-11-28)

| Engine | Current | Recent language features worth knowing |
|---|---|---|
| PostgreSQL | **19** (released 2026-11-19); 18 since 2025-09 | 19: `GROUP BY ALL`, SQL/PGQ property-graph queries, `WAIT FOR LSN`, `REPACK`. 18: `uuidv7()`, virtual generated columns, `OLD`/`NEW` in `RETURNING`. 17: `MERGE … RETURNING`, `JSON_TABLE` |
| SQLite | 3.5x (exact latest **unverified**) | 3.45: JSONB functions. 3.38: `->`/`->>`. 3.37: `STRICT` tables. 3.35: `RETURNING`, `DROP COLUMN`. 3.31: generated columns. 3.25: window functions. 3.24: upsert |

Data point (2026-11-28): the `sqlite3` module in Python 3.15.0 on Windows reports `sqlite_version()` = **3.53.4**, so 3.53.x is at least current; the newest upstream release may be later (**unverified**).

The SQLite you get is the one bundled with your driver (for .NET, `Microsoft.Data.Sqlite` via SQLitePCLRaw), not the one on the OS. Check with `SELECT sqlite_version();`.

## Evaluation order and why it matters

| Step | Clause | Consequence |
|---|---|---|
| 1 | `FROM`, `JOIN` | Builds the row set |
| 2 | `WHERE` | Filters rows; **can't** see SELECT aliases or aggregates |
| 3 | `GROUP BY` | Collapses rows; Postgres 19 adds `GROUP BY ALL` (group by every non-aggregate SELECT item) |
| 4 | `HAVING` | Filters groups; can use aggregates |
| 5 | Window functions | Computed over the filtered, grouped rows |
| 6 | `SELECT` | Aliases created here |
| 7 | `DISTINCT` | Removes duplicates |
| 8 | `ORDER BY` | **Can** use aliases |
| 9 | `LIMIT` / `OFFSET` | Last |

To filter on a window function result, wrap the query in a CTE or subquery and filter outside.

## Joins cheat sheet

| Need | Pattern |
|---|---|
| Rows with a match on both sides | `JOIN` (inner) |
| Keep every left row, match if any | `LEFT JOIN` |
| Left rows with **no** match | `WHERE NOT EXISTS (SELECT 1 FROM … WHERE …)` |
| Left rows with **at least one** match, no duplicates | `WHERE EXISTS (…)` |
| Every row paired with every row | `CROSS JOIN` (rare; calendars, test data) |
| "For each row, the top 1 related row" | Postgres `JOIN LATERAL (… LIMIT 1)`; SQLite: window function or correlated subquery |
| Both sides, matched or not | `FULL OUTER JOIN` (Postgres; SQLite 3.39+) |

Not run — check before use.
```sql
-- Customers who have never activated anything (anti-join)
SELECT c.id, c.email
FROM customers c
WHERE NOT EXISTS (
  SELECT 1
  FROM licences l
  JOIN activations a ON a.licence_id = l.id
  WHERE l.customer_id = c.id
);

-- Postgres: each licence with its most recent activation
SELECT l.id, l.product, last_act.activated_at
FROM licences l
LEFT JOIN LATERAL (
  SELECT a.activated_at
  FROM activations a
  WHERE a.licence_id = l.id
  ORDER BY a.activated_at DESC
  LIMIT 1
) AS last_act ON true;
```

**LEFT JOIN trap:** a condition on the right table in `WHERE` (`WHERE a.machine_hash = 'x'`) turns the LEFT JOIN back into an inner join. Put it in the `ON` clause instead.

## CTEs

A CTE (`WITH name AS (…)`) names a subquery so the main query reads top to bottom. In Postgres 12+ and SQLite, a CTE used once is usually inlined; add `MATERIALIZED` (both engines) to force it to run once.

Not run — check before use.
```sql
WITH monthly AS (
  SELECT date_trunc('month', created_at) AS month, tier, count(*) AS sold
  FROM licences
  WHERE status = 'active'
  GROUP BY 1, 2
)
SELECT month, tier, sold,
       sold - lag(sold) OVER (PARTITION BY tier ORDER BY month) AS change
FROM monthly
ORDER BY month, tier;
```

SQLite has no `date_trunc`; use `strftime('%Y-%m', created_at)`.

### Recursive CTE (trees, chains, number series)

Not run — check before use. Works in both engines (add `RECURSIVE`, required by Postgres).
```sql
-- folders(id, parent_id, name): full path for every folder
WITH RECURSIVE tree(id, path, depth) AS (
  SELECT id, name, 0 FROM folders WHERE parent_id IS NULL
  UNION ALL
  SELECT f.id, t.path || '/' || f.name, t.depth + 1
  FROM folders f
  JOIN tree t ON f.parent_id = t.id
  WHERE t.depth < 50                    -- guard against cycles
)
SELECT * FROM tree ORDER BY path;
```

## Window functions

| Function | Answers |
|---|---|
| `row_number()` | Unique rank per partition: dedup, top-N per group |
| `rank()` / `dense_rank()` | Ranking with ties (gaps / no gaps) |
| `lag(x)` / `lead(x)` | Previous / next row's value |
| `sum(x) OVER (ORDER BY …)` | Running total |
| `avg(x) OVER (… ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)` | Moving average |
| `first_value(x)` / `last_value(x)` | First/last in the frame (watch the default frame for `last_value`) |
| `count(*) OVER (PARTITION BY …)` | Group size next to each row, without collapsing |
| `ntile(4)` | Quartiles |

Not run — check before use.
```sql
-- Top 3 newest licences per customer
WITH ranked AS (
  SELECT l.*, row_number() OVER (PARTITION BY customer_id ORDER BY created_at DESC) AS rn
  FROM licences l
)
SELECT * FROM ranked WHERE rn <= 3;

-- Delete duplicate activations, keep the earliest per (licence, machine)
DELETE FROM activations
WHERE id IN (
  SELECT id FROM (
    SELECT id, row_number() OVER (PARTITION BY licence_id, machine_hash ORDER BY activated_at) AS rn
    FROM activations
  ) d
  WHERE rn > 1
);

-- Running revenue per day
SELECT day, revenue, sum(revenue) OVER (ORDER BY day) AS running_total
FROM daily_revenue;
```

**Conditional aggregates:** `count(*) FILTER (WHERE tier = 'pro')` works in Postgres and SQLite 3.30+. The portable fallback is `sum(CASE WHEN tier = 'pro' THEN 1 ELSE 0 END)`.

## Upserts and MERGE

Not run — check before use. Same syntax in Postgres and SQLite (3.24+); the conflict target must match a unique index or constraint.
```sql
-- Record an activation, or refresh its timestamp if this machine already activated
INSERT INTO activations (licence_id, machine_hash, activated_at)
VALUES ($1, $2, now())
ON CONFLICT (licence_id, machine_hash)
DO UPDATE SET activated_at = excluded.activated_at
RETURNING id, activated_at;

-- Insert only if missing
INSERT INTO customers (id, email, created_at) VALUES ($1, $2, now())
ON CONFLICT (email) DO NOTHING;
```

In SQLite, use `?` or `@name` placeholders and `CURRENT_TIMESTAMP` instead of `now()`. `DO NOTHING … RETURNING` returns **no row** when the row already existed; select it afterwards if you need the id.

Not run — check before use. Postgres 15+ (`RETURNING` on MERGE needs 17+).
```sql
MERGE INTO licences AS t
USING (VALUES ($1::bigint, $2::text, $3::text)) AS s(id, tier, status)
ON t.id = s.id
WHEN MATCHED AND s.status = 'refunded' THEN DELETE
WHEN MATCHED THEN UPDATE SET tier = s.tier, status = s.status
WHEN NOT MATCHED THEN INSERT (id, customer_id, product, tier, status, created_at)
                      VALUES (s.id, $4, 'app', s.tier, s.status, now())
RETURNING merge_action(), t.id;
```

Prefer `ON CONFLICT` for single-row upserts: it is atomic under concurrency. `MERGE` can still hit unique violations when two sessions insert the same new key at once.

## JSON columns

| Task | Postgres (`jsonb`) | SQLite (`TEXT` JSON or JSONB blob) |
|---|---|---|
| Get a field as JSON | `meta -> 'limits'` | `meta -> '$.limits'` or `json_extract(meta, '$.limits')` |
| Get a field as text | `meta ->> 'channel'` | `meta ->> '$.channel'` |
| Nested path | `meta #>> '{limits,seats}'` | `meta ->> '$.limits.seats'` |
| Contains | `meta @> '{"beta": true}'` | `json_extract(meta, '$.beta') = 1` |
| Key exists | `meta ? 'beta'` | `json_type(meta, '$.beta') IS NOT NULL` |
| Expand array to rows | `jsonb_array_elements(meta -> 'tags')` | `json_each(meta, '$.tags')` |
| Set a field | `jsonb_set(meta, '{beta}', 'true')` | `json_set(meta, '$.beta', json('true'))` |
| Table from JSON | `JSON_TABLE(...)` (17+) | `json_each` / `json_tree` |
| Index | GIN: `CREATE INDEX … USING gin (meta jsonb_path_ops)`; or expression index on `(meta ->> 'channel')` | Expression index: `CREATE INDEX … ON licences (meta ->> '$.channel')` |

Not run — check before use.
```sql
-- Postgres: active beta licences on the "insider" channel, using a GIN index for @>
SELECT id, meta ->> 'channel' AS channel
FROM licences
WHERE status = 'active' AND meta @> '{"beta": true, "channel": "insider"}';

-- SQLite: same idea with an expression index
CREATE INDEX IF NOT EXISTS ix_licences_channel ON licences (meta ->> '$.channel');
SELECT id FROM licences WHERE meta ->> '$.channel' = 'insider';
```

Rule: if you filter or join on a JSON field on every request, make it a real column. JSON is for optional, per-row extras.

## Index-aware querying

Indexes are designed in [[Schema Design Indexes and Migrations]]. These rules are about writing queries that **can use** them.

| Write this (sargable) | Not this | Why |
|---|---|---|
| `created_at >= '2026-11-01' AND created_at < '2026-12-01'` | `date(created_at) = '2026-11-01'`, `extract(month …) = 11` | A function on the column hides it from a plain index |
| `email = lower($1)` with stored lower-case emails | `lower(email) = lower($1)` | Same; or add an expression index on `lower(email)` |
| `name LIKE 'abc%'` | `name LIKE '%abc%'` | Leading wildcard can't seek (use trigram/FTS instead) |
| `customer_id = $1 AND created_at > $2` with index `(customer_id, created_at)` | index `(created_at, customer_id)` for the same query | Equality columns first, then the range column |
| `id = $1` with a `BIGINT` parameter | comparing a `TEXT` column to a number | Type mismatch can force a cast on every row |
| `WHERE status = 'active'` with a partial index `WHERE status = 'active'` | the same index without the predicate in the query | Partial indexes only apply when the query repeats the condition |

Useful index shapes (both engines unless noted): composite `(a, b)` serves `a` alone and `a, b`, not `b` alone; **covering** with `INCLUDE (cols)` (Postgres) lets an index-only scan skip the table; **partial** `WHERE deleted_at IS NULL`; **expression** `(lower(email))`.

### Reading a plan

Not run — check before use.
```sql
-- Postgres: real timings and buffer use
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM licences WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;

-- SQLite
EXPLAIN QUERY PLAN SELECT * FROM licences WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;
```

| You see | Means | Try |
|---|---|---|
| Postgres `Seq Scan` on a big table with a selective filter | No usable index, or stats are stale | Add the index; `ANALYZE licences` |
| `Sort` after an index scan | Index order doesn't match `ORDER BY` | Composite index ending in the sort column |
| Estimated rows far from actual | Bad statistics | `ANALYZE`; extended statistics for correlated columns |
| SQLite `SCAN licences` | Full table scan | Index, or rewrite the predicate |
| SQLite `USE TEMP B-TREE FOR ORDER BY` | Extra sort step | Index that matches the order |

## Pagination

`OFFSET 10000` reads and throws away 10,000 rows. Use **keyset** pagination: remember the last row's sort key.

Not run — check before use. Row-value comparison works in Postgres and SQLite 3.15+.
```sql
SELECT id, created_at, product
FROM licences
WHERE customer_id = $1
  AND (created_at, id) < ($2, $3)        -- last row of the previous page
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

## Transactions and locking patterns

| Need | Postgres | SQLite |
|---|---|---|
| Lock a row you'll update | `SELECT … FOR UPDATE` | Whole-database write lock; start with `BEGIN IMMEDIATE` |
| Job queue: each worker takes a different job | `SELECT … FOR UPDATE SKIP LOCKED LIMIT 1` | One writer at a time; keep jobs in-process ([[Background Jobs and Queues]]) |
| Many readers + one writer | MVCC, default | `PRAGMA journal_mode = WAL;` |
| Retry on conflict | Catch serialization failure (SQLSTATE `40001`) at `SERIALIZABLE` | Catch `SQLITE_BUSY`; set `PRAGMA busy_timeout = 5000;` |

Not run — check before use.
```sql
-- Postgres job claim, safe with many workers
WITH next AS (
  SELECT id FROM jobs
  WHERE status = 'queued' AND run_at <= now()
  ORDER BY run_at
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE jobs SET status = 'running', started_at = now()
FROM next WHERE jobs.id = next.id
RETURNING jobs.*;
```

## Postgres vs SQLite dialect table

| Topic | Postgres | SQLite |
|---|---|---|
| Parameters (from .NET) | Npgsql: `@name` or `$1` | Microsoft.Data.Sqlite: `@name`, `$name`, `:name` or `?` |
| Auto ID | `BIGINT GENERATED ALWAYS AS IDENTITY`; `uuidv7()` (18+) | `INTEGER PRIMARY KEY` (rowid alias) |
| Types | Strict | Type affinity, loose unless `STRICT` table |
| Booleans | `boolean` | `0`/`1` integers |
| Timestamps | `timestamptz`, `now()`, `interval '7 days'` | `TEXT` ISO-8601, `datetime('now', '-7 days')`, `unixepoch()` |
| String concat | `\|\|` or `concat()` | `\|\|` |
| Case-insensitive match | `ILIKE`, or `citext` column | `LIKE` is case-insensitive for ASCII; `COLLATE NOCASE` |
| Regex | `~`, `~*`, `regexp_replace` | Not built in (needs an extension or app function) |
| Full-text search | `tsvector`, `to_tsquery`, GIN | FTS5 virtual table |
| Arrays | `text[]`, `ANY($1)` | None; use JSON or a child table |
| `RETURNING` | Yes (`OLD`/`NEW` from 18) | Yes (3.35+) |
| `ALTER TABLE` | Full | Limited; many changes need table rebuild (EF Core does this for you) |
| Foreign keys | Always enforced | **Off by default**: `PRAGMA foreign_keys = ON;` per connection |
| Concurrency | Many writers | One writer at a time |

## Common errors and fixes

| Error | Cause | Fix |
|---|---|---|
| `column "x" must appear in the GROUP BY clause or be used in an aggregate function` (Postgres) | Selecting a non-grouped column | Add it to `GROUP BY` (or `GROUP BY ALL` on 19), or aggregate it. SQLite silently picks a value, which hides bugs |
| `there is no unique or exclusion constraint matching the ON CONFLICT specification` | Conflict target isn't a unique index | Create the unique index, or name the right columns |
| `ON CONFLICT DO UPDATE command cannot affect row a second time` | Same key twice in one multi-row insert | Deduplicate the input first |
| `column reference "id" is ambiguous` | Same name in two joined tables | Qualify with the alias: `l.id` |
| `invalid input syntax for type json` | Text isn't valid JSON | Validate in the app; use `jsonb` and parameters, not string building |
| `operator does not exist: text = integer` | Type mismatch | Cast the parameter (`$1::bigint`) or fix the column type |
| `database is locked` (SQLite) | Another connection holds the write lock | WAL mode, `busy_timeout`, shorter transactions, one writer |
| `FOREIGN KEY constraint failed` only in tests, never in dev | Foreign keys were off in dev | Turn on `PRAGMA foreign_keys` everywhere |
| `NOT IN` returns nothing | Subquery returned a NULL | `NOT EXISTS` |
| Query fast in SQLite tests, slow on Postgres | Different planner and data sizes | Test on Postgres with Testcontainers for anything query-heavy |
| `cannot insert a non-DEFAULT value into column "id"` (Postgres) | Column is `GENERATED ALWAYS AS IDENTITY` | Leave `id` out of the insert, or use `OVERRIDING SYSTEM VALUE` for imports |
| `cannot store TEXT value in INTEGER column` (SQLite `STRICT` table) | Strict typing caught a wrong type | Fix the parameter type; this is the point of `STRICT` |
| A syntax error near `ON`/`DO` on `INSERT … SELECT … ON CONFLICT` (SQLite; exact wording **unverified**) | Parsing ambiguity when the `SELECT` has no `WHERE` | Add `WHERE true` before `ON CONFLICT` |
| `deadlock detected` (Postgres) | Two transactions lock the same rows in different orders | Lock in a fixed order (for example the licence row first), keep transactions short, retry |

## Worked example

**Goal:** the licence server's activation endpoint must enforce a seat limit (for example a "pro" licence = 2 PCs) without a race where two PCs activating at the same moment both get the last seat. Re-activating the same PC must never cost a seat. A nightly job frees seats from PCs not seen for 90 days.

### Step 1: schema for the example (SQLite flavour, `STRICT` tables)

Ran with Python 3.15.0's `sqlite3` (SQLite 3.53.4) on 2026-11-28, together with Steps 2 to 4 below; output in Step 4.
```sql
PRAGMA foreign_keys = ON;
CREATE TABLE licences (
  id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, product TEXT NOT NULL,
  tier TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('active','refunded','revoked')),
  seats INTEGER NOT NULL CHECK (seats > 0), created_at TEXT NOT NULL
) STRICT;
CREATE TABLE activations (
  id INTEGER PRIMARY KEY, licence_id INTEGER NOT NULL REFERENCES licences(id),
  machine_hash TEXT NOT NULL, activated_at TEXT NOT NULL, last_seen_at TEXT NOT NULL,
  UNIQUE (licence_id, machine_hash)
) STRICT;
CREATE INDEX ix_act_last_seen ON activations (last_seen_at);
```

The `UNIQUE (licence_id, machine_hash)` constraint is the last line of defence: even if the app logic is wrong, one PC can't hold two seats.

### Step 2: the two statements, run inside one write transaction

Same run as Step 1.
```sql
-- (a) Already activated on this PC? Refresh it and stop.
UPDATE activations SET last_seen_at = :now
WHERE licence_id = :lic AND machine_hash = :mh
RETURNING id;

-- (b) Otherwise claim a seat only if the licence is active and has room.
INSERT INTO activations (licence_id, machine_hash, activated_at, last_seen_at)
SELECT l.id, :mh, :now, :now
FROM licences l
WHERE l.id = :lic AND l.status = 'active'
  AND (SELECT count(*) FROM activations a WHERE a.licence_id = l.id) < l.seats
RETURNING id;
-- No row returned = denied (seat limit reached, refunded or revoked).
```

The app runs (a); if it returns no row, it runs (b); if (b) returns no row, it answers "seat limit reached". In SQLite the pair runs inside `BEGIN IMMEDIATE … COMMIT`, which takes the database write lock up front, so two activations can't interleave.

### Step 3: report and cleanup queries

Same run as Step 1.
```sql
-- Seats used and free per licence (support dashboard)
SELECT l.id, l.tier, l.seats, count(a.id) AS used,
       l.seats - count(a.id) AS free,
       max(a.last_seen_at) AS last_seen
FROM licences l LEFT JOIN activations a ON a.licence_id = l.id
GROUP BY l.id, l.tier, l.seats ORDER BY l.id;

-- Nightly: free seats from machines not seen since the cutoff (90 days in production)
DELETE FROM activations WHERE last_seen_at < :cutoff RETURNING licence_id, machine_hash;
```

ISO-8601 UTC strings with a `Z` sort correctly as text, which is why `last_seen_at < :cutoff` works in SQLite. Keep one format everywhere.

### Step 4: what the run printed

Licence 1 = pro, 2 seats, active. Licence 2 = refunded.

| Call | Result |
|---|---|
| activate(1, `pc-a`) | activated, id 1 |
| activate(1, `pc-b`) | activated, id 2 |
| activate(1, `pc-c`) | **denied** (2 of 2 seats used) |
| activate(1, `pc-a`) again | refreshed, id 1 (no seat used) |
| activate(2, `pc-z`) | **denied** (licence refunded) |
| report | `(1, 'pro', 2, 2, 0, '2026-11-28T11:00:00Z')`, `(2, 'basic', 1, 0, 1, None)` |
| cleanup with cutoff 10:30 | removed `(1, 'pc-b')` |
| activate(1, `pc-c`) after cleanup | activated |

### Step 5: the Postgres version for production

Not run — check before use. Uses `timestamptz`, `now()` and a row lock on the licence instead of SQLite's database lock.
```sql
BEGIN;

-- Serialise activations per licence: other transactions for the SAME licence wait here,
-- other licences are not blocked.
SELECT seats, status FROM licences WHERE id = $1 FOR UPDATE;

UPDATE activations SET last_seen_at = now()
WHERE licence_id = $1 AND machine_hash = $2
RETURNING id;

-- only if the UPDATE returned no row:
INSERT INTO activations (licence_id, machine_hash, activated_at, last_seen_at)
SELECT l.id, $2, now(), now()
FROM licences l
WHERE l.id = $1 AND l.status = 'active'
  AND (SELECT count(*) FROM activations a WHERE a.licence_id = l.id) < l.seats
ON CONFLICT (licence_id, machine_hash) DO NOTHING
RETURNING id;

COMMIT;
```

Without the `FOR UPDATE`, Postgres's default `READ COMMITTED` lets two transactions both count 1 of 2 seats and both insert, ending at 3 of 2. The row lock (or `SERIALIZABLE` with a retry on SQLSTATE `40001`) closes that race. Wrap the whole thing in one method in the ASP.NET Core API and test it with two parallel requests against a real Postgres in Testcontainers ([[Integration Tests with SQLite and Testcontainers]], [[Template - ASP.NET Core API]]).

Hash the machine identifier on the client and never store raw hardware serials ([[GDPR and Data Protection for Small Apps]]). The licence-file signing side is in [[Licence Server and Activation Backend]].

## What great looks like

Use this as the review checklist for any query an AI (or a person) writes:

- [ ] **Parameters only.** No value is concatenated or interpolated into SQL text. Identifiers that must be dynamic (sort column) come from an allow-list.
- [ ] **Named columns**, never `SELECT *` in application code.
- [ ] **The plan was looked at** for anything that runs on a request path or over more than a few thousand rows (`EXPLAIN ANALYZE` / `EXPLAIN QUERY PLAN`), and every filter or join column has a usable index.
- [ ] **Bounded results:** every list query has `LIMIT` and uses keyset pagination for user-facing paging.
- [ ] **NULL handled on purpose:** `NOT EXISTS` instead of `NOT IN`, `IS DISTINCT FROM` / `IS NOT` where NULLs are possible, `COALESCE` only where a default really makes sense.
- [ ] **Writes are atomic:** read-modify-write happens in one statement (upsert, `UPDATE … RETURNING`) or one transaction with the right lock, and a unique constraint backs up every "must be unique" rule.
- [ ] **Times are UTC** and range filters are half-open (`>= start AND < end`), never `BETWEEN` on timestamps.
- [ ] **The dialect matches production.** Engine-specific syntax is isolated and tested on the real engine.
- [ ] **No `DISTINCT` used to hide duplicate rows** created by a wrong join.

## Idiomatic vs AI-typical SQL

| AI-typical | Idiomatic | Why |
|---|---|---|
| `SELECT DISTINCT c.* FROM customers c JOIN licences l …` to "fix" duplicates | `WHERE EXISTS (SELECT 1 FROM licences l WHERE l.customer_id = c.id …)` | `DISTINCT` hides a fan-out join and costs a sort |
| Correlated subquery per row for "latest licence per customer" | `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC)` or Postgres `DISTINCT ON` / `LATERAL` | One pass instead of N lookups |
| `WHERE date(created_at) = '2026-11-28'` | `WHERE created_at >= '2026-11-28' AND created_at < '2026-11-29'` | Index-friendly, time-zone explicit |
| `BETWEEN '2026-11-01' AND '2026-11-30'` on timestamps | Half-open range `>= '2026-11-01' AND < '2026-12-01'` | `BETWEEN` drops everything after midnight on the last day |
| `LIMIT 20 OFFSET 10000` | Keyset: `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20` | Constant cost per page |
| `SELECT … ; if none then INSERT` in app code | `INSERT … ON CONFLICT … DO UPDATE/NOTHING RETURNING …` | No race |
| `COUNT(*) > 0` | `EXISTS (…)` | Stops at the first row |
| `UPDATE … SET n = n + 1` after a `SELECT n` | Single `UPDATE … SET n = n + 1 … RETURNING n` | Atomic |
| `OR` across different columns in one predicate on a hot path | `UNION ALL` of two indexed queries, or a covering index | Many planners can't use two indexes for one `OR` well |
| `'yes'`/`'no'` strings for flags | `BOOLEAN` (Postgres) / `INTEGER` 0/1 with `CHECK` (SQLite) | Type safety, smaller |

## Common AI mistakes with SQL dialects

Assistants mix MySQL, SQL Server, Postgres and SQLite syntax freely. Watch for:

| Wrong for Postgres/SQLite | Comes from | Use instead |
|---|---|---|
| Backtick identifiers `` `order` `` | MySQL | Double quotes `"order"` (or rename the column) |
| `LIMIT 10, 20` | MySQL | `LIMIT 20 OFFSET 10` |
| `AUTO_INCREMENT` | MySQL | Postgres `GENERATED ALWAYS AS IDENTITY`; SQLite `INTEGER PRIMARY KEY` |
| `TOP 10`, `GETDATE()`, `ISNULL()` | SQL Server | `LIMIT 10`, `now()` (Postgres) / `CURRENT_TIMESTAMP` (both), `COALESCE()` |
| `ILIKE` in SQLite | Postgres | SQLite `LIKE` is already case-insensitive for ASCII; use `lower(x) LIKE lower(?)` for clarity |
| `::int` casts in SQLite | Postgres | `CAST(x AS INTEGER)` (works in both) |
| `NOW()` in SQLite | Postgres/MySQL | `CURRENT_TIMESTAMP` or `strftime('%Y-%m-%dT%H:%M:%fZ','now')` |
| `GROUP BY` with non-aggregated, non-grouped columns | MySQL's old permissive mode | Group by every selected column, or aggregate it (SQLite silently picks an arbitrary row — a correctness bug) |
| `INSERT IGNORE` | MySQL | `INSERT … ON CONFLICT DO NOTHING` |
| `FOR UPDATE` in SQLite | Postgres | SQLite locks the whole database on write; use `BEGIN IMMEDIATE` |

## Debugging slow or wrong queries

| Situation | Recipe |
|---|---|
| Which queries are slow in production (Postgres) | Enable `pg_stat_statements`; sort by `total_exec_time` and `mean_exec_time` |
| Capture plans of slow queries automatically | `auto_explain` with `auto_explain.log_min_duration = '500ms'` |
| Log slow statements | `log_min_duration_statement = 250` (ms) |
| Plan looks wrong | `ANALYZE table_name;` to refresh statistics, then `EXPLAIN (ANALYZE, BUFFERS)` again |
| SQLite query slow | `EXPLAIN QUERY PLAN`; look for `SCAN` (full scan) vs `SEARCH … USING INDEX`; run `ANALYZE` and `PRAGMA optimize` |
| Wrong row counts | Run each join step alone with `COUNT(*)` to find where rows multiply |
| Deadlock or lock wait (Postgres) | `SELECT * FROM pg_stat_activity WHERE wait_event_type = 'Lock';` and `pg_blocking_pids(pid)` |
| EF Core generated SQL is odd | `optionsBuilder.LogTo(Console.WriteLine, LogLevel.Information)` or `query.ToQueryString()` |

## Second worked example - Discord bot XP, leaderboards and streaks in SQLite

**Goal:** a community Discord bot stores message XP per member per server and needs three queries: award XP with a per-minute cooldown, show a leaderboard with ties ranked correctly, and compute each member's current daily streak. SQLite, because a single bot process with one database file is plenty ([[Discord Bot Architecture and Scaling]]). Feature ideas come from [[Discord Bot Features That Make a Great Bot]].

Not run — check before use.

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE member_xp (
  guild_id     TEXT    NOT NULL,         -- Discord snowflakes are 64-bit; store as TEXT to avoid JS number loss
  user_id      TEXT    NOT NULL,
  xp           INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  last_award   TEXT,                     -- ISO-8601 UTC
  PRIMARY KEY (guild_id, user_id)
) STRICT;

CREATE TABLE activity_days (
  guild_id TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  day      TEXT NOT NULL,                -- 'YYYY-MM-DD' in UTC
  PRIMARY KEY (guild_id, user_id, day)
) STRICT;

CREATE INDEX ix_member_xp_board ON member_xp (guild_id, xp DESC);
```

1. Award XP atomically, honouring a 60-second cooldown, in one statement:

```sql
-- params: :guild, :user, :amount, :now (ISO-8601 UTC, e.g. 2026-12-01T10:15:00Z)
INSERT INTO member_xp (guild_id, user_id, xp, last_award)
VALUES (:guild, :user, :amount, :now)
ON CONFLICT (guild_id, user_id) DO UPDATE
SET xp = xp + excluded.xp,
    last_award = excluded.last_award
WHERE member_xp.last_award IS NULL
   OR julianday(excluded.last_award) - julianday(member_xp.last_award) >= 60.0 / 86400
RETURNING xp;                      -- no row returned = still on cooldown

INSERT INTO activity_days (guild_id, user_id, day)
VALUES (:guild, :user, substr(:now, 1, 10))
ON CONFLICT DO NOTHING;
```

The `WHERE` on `DO UPDATE` makes the cooldown part of the write, so two messages arriving together can't both award XP. Run both statements in one transaction.

2. Leaderboard with correct ties and the caller's own rank:

```sql
WITH ranked AS (
  SELECT user_id, xp,
         RANK() OVER (ORDER BY xp DESC) AS pos      -- 1,2,2,4 : ties share a position
  FROM member_xp
  WHERE guild_id = :guild
)
SELECT user_id, xp, pos FROM ranked WHERE pos <= 10
UNION ALL
SELECT user_id, xp, pos FROM ranked WHERE user_id = :caller AND pos > 10
ORDER BY pos, user_id;
```

3. Current daily streak (the "gaps and islands" pattern):

```sql
WITH days AS (
  SELECT day,
         julianday(day) - ROW_NUMBER() OVER (ORDER BY day) AS grp   -- consecutive days share grp
  FROM activity_days
  WHERE guild_id = :guild AND user_id = :user
),
islands AS (
  SELECT MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*) AS len
  FROM days GROUP BY grp
)
SELECT COALESCE(
  (SELECT len FROM islands
   WHERE end_day >= date(:today, '-1 day')      -- streak survives until the end of the next day
   ORDER BY end_day DESC LIMIT 1), 0) AS current_streak;
```

Why it's written this way: snowflake IDs as `TEXT` (a JavaScript `number` loses precision above 2^53, and Discord IDs exceed it); `STRICT` tables reject wrong types; `RANK()` rather than `ROW_NUMBER()` so tied members aren't arbitrarily ordered; the streak uses dates computed in UTC, so the bot must also show "streak resets at 00:00 UTC" in its help text (or store per-guild time zones). Moving to Postgres later changes `julianday` arithmetic to `interval` comparisons and `STRICT` to normal typed columns; everything else ports.

## Pitfalls

- **String-building SQL.** Always parameters. In EF Core, `FromSql($"…{x}")` parameterises; `FromSqlRaw` with concatenation does not ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).
- **`SELECT *` in app code.** Breaks when columns are added and blocks index-only scans. Name columns.
- **`COUNT(*)` for "does any exist?"** Use `EXISTS`.
- **Comparing with `= NULL`.** Always false. Use `IS NULL` / `IS DISTINCT FROM`.
- **Time zones.** Store UTC (`timestamptz` in Postgres, ISO-8601 with `Z` in SQLite) and convert in the app.
- **Floating point money.** Use integer pennies or `numeric(12,2)`.
- **Testing only on SQLite when production is Postgres.** Dialect gaps above will bite.
- **Check-then-insert without a lock.** "Count seats, then insert" in two round trips races under load. Do it in one transaction with a lock (see the worked example) and keep a unique constraint as a backstop.
- **MySQL or SQL Server syntax in Postgres/SQLite code** (backticks, `LIMIT x,y`, `TOP`, `AUTO_INCREMENT`). See the dialect table above.
- **`BETWEEN` on timestamps.** Use half-open ranges.
- **Storing 64-bit IDs (Discord snowflakes, Twitter IDs) as numbers read by JavaScript.** Precision is lost above 2^53; store and transfer as text.
- **`DISTINCT` to remove duplicates from a join.** Find the join that multiplies rows and use `EXISTS` instead.

## FAQ

**Should I write raw SQL or let EF Core generate it?**
Let EF Core write simple CRUD and use raw SQL (Dapper or `FromSql`) for reports, upserts with conditions, and anything where you need to see the plan. Log EF Core's SQL in development so you can read what it sends.

**Is `SERIALIZABLE` safer than `FOR UPDATE` for the seat check?**
Both are correct. `SERIALIZABLE` needs a retry loop on SQLSTATE `40001`; `FOR UPDATE` on the parent row is simpler to reason about for one-licence-at-a-time logic like seats.

**Why use `NOT EXISTS` instead of `LEFT JOIN … IS NULL`?**
Both work and usually plan the same. `NOT EXISTS` states the intent, can't produce duplicates, and has no NULL trap like `NOT IN`.

**How do I store money?**
Integer minor units (pennies) in a `BIGINT`/`INTEGER` column, plus a currency code. Avoid floats; `numeric(12,2)` in Postgres is fine for reports.

**Do I need Postgres for a small licence server, or is SQLite enough?**
SQLite with WAL handles a single-server licence API with modest traffic well. Move to Postgres when you need several app instances, many concurrent writers or managed backups ([[Choosing a Backend as a Solo Dev]]).

**How do I page through activations in an admin screen?**
Keyset pagination on `(activated_at, id)` as shown in the Pagination section. `OFFSET` gets slower with every page.

**Why does my query ignore the index?**
Usually a function or cast on the column, a leading wildcard, or the wrong column order in a composite index. Run `EXPLAIN (ANALYZE, BUFFERS)` or `EXPLAIN QUERY PLAN` and check the index-aware table above.

**Can I share one SQL file between SQLite tests and Postgres production?**
Only for the common subset (no `now()`, no `FOR UPDATE`, no `::` casts). Keep engine-specific SQL in separate files, and run the integration tests on the production engine.
**`RANK`, `DENSE_RANK` or `ROW_NUMBER` for a leaderboard?**
`RANK` (1, 2, 2, 4) for public leaderboards where ties share a place; `DENSE_RANK` (1, 2, 2, 3) when positions must be consecutive; `ROW_NUMBER` only when ties must be broken, and then add a deterministic tie-breaker column to `ORDER BY`.

**How do I find consecutive runs (streaks, uptime windows)?**
The gaps-and-islands trick: subtract `ROW_NUMBER()` from the date (or sequence) so consecutive rows share a group key, then `GROUP BY` that key. See the Discord streak example.

## Unverified / changes fast

- Latest SQLite version in November 2026, and the exact version for `FULL OUTER JOIN` (3.39) and `FILTER` (3.30).
- Postgres 19 `GROUP BY ALL` exact semantics; read the release notes before relying on it.
- Npgsql's support for `$1` positional parameters alongside `@name`.
- The Postgres variant of the worked example was not run; the SQLite variant was.
- Added 2026-12-01: SQLite's `julianday` arithmetic for the cooldown and `date(:today, '-1 day')` modifiers are standard SQLite date functions (from documentation knowledge). `auto_explain` and `pg_stat_statements` setting names are long-standing but not re-checked against Postgres 19 (**unverified** for 19).

## Real-world references

- [[Reference Repos - Backends and APIs]]: open-source backends whose migrations and queries are worth reading.
- [[Template - ASP.NET Core API]]: where the activation endpoint and its integration tests live.
- [[Official Documentation Directory]]: database and ORM documentation entry points.
- [[Standards, RFCs and Specs Every App Developer Meets]]: ISO 8601 / RFC 3339 timestamps used for the text-sorted dates above.
- PostgreSQL documentation: https://www.postgresql.org/docs/
- SQLite SQL language reference: https://sqlite.org/lang.html

## Sources

- https://postgresql.org/about/news/postgresql-19-released-3449 — Postgres 19 released 2026-11-19; `GROUP BY ALL`, SQL/PGQ, `WAIT FOR LSN`, `REPACK` (search result 2026-11)
- https://www.postgresql.org/docs/19/release-19.html — Postgres 19 release notes (search result 2026-11, not fully read)
- https://www.postgresql.org/docs/current/sql-insert.html — `ON CONFLICT` (from knowledge)
- https://www.postgresql.org/docs/current/sql-merge.html — `MERGE` and `merge_action()` (from knowledge)
- https://sqlite.org/lang_upsert.html, https://sqlite.org/json1.html, https://sqlite.org/windowfunctions.html — SQLite upsert, JSON and window functions (from knowledge, **unverified** this month)
- Local run, Python 3.15.0 `sqlite3` module — SQLite 3.53.4, `STRICT` tables, `RETURNING`, `INSERT … SELECT` seat check (checked 2026-11-28)
- https://sqlite.org/lang_upsert.html — upsert with `WHERE` on `DO UPDATE` (doc home, not re-fetched 2026-12-01)
- https://sqlite.org/lang_datefunc.html — `julianday`, `date` modifiers (doc home, not re-fetched 2026-12-01)
- https://www.postgresql.org/docs/current/pgstatstatements.html — `pg_stat_statements` (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Schema Design Indexes and Migrations]]
- [[Databases SQL Engines and NoSQL]]
- [[Local Data Storage and Encryption]]
- [[Integration Tests with SQLite and Testcontainers]]
- [[Background Jobs and Queues]]
- [[Licence Server and Activation Backend]]
- [[Docker and Dev Containers for Local Development]]
- [[Regex and Text Processing Cheat Sheet]]
- [[Discord Bot Architecture and Scaling]]
- [[Discord Bot Features That Make a Great Bot]]
