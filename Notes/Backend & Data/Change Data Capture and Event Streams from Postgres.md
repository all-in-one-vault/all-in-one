---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, cdc, change-data-capture, logical-replication, debezium, sequin, outbox, event-sourcing, postgres, kafka]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Stream every committed change out of Postgres safely, and know when to use event sourcing instead: polling outbox vs LISTEN/NOTIFY vs triggers vs logical decoding, publications, replication slots and the WAL-bloat trap (max_slot_wal_keep_size, PG 17 failover slots, PG 18 slot timeouts), tool picker (Debezium 3.x, Sequin, Supabase Realtime, PeerDB/ClickPipes, Airbyte, DIY with pg-logical-replication), outbox + CDC for domain events, idempotent consumers keyed by LSN, backfills, schema changes, managed-Postgres settings, lag monitoring, and a small event-sourced ledger with projections — with SQL, TypeScript and config."
use-when: ["keeping a search index, cache, warehouse or second service in sync with Postgres without dual writes", "publishing domain events reliably from a monolith", "choosing between Debezium, Sequin, an outbox poller and LISTEN/NOTIFY", "running logical replication slots without filling the disk", "deciding whether event sourcing is worth it for a ledger, economy or audit-heavy domain"]
stack: [postgres, logical-replication, debezium, sequin, kafka, nats, typescript, node, sql]
level: advanced
verified: 2026-12-01
---

# Change Data Capture and Event Streams from Postgres

> [!summary] TL;DR
> - **Never dual-write** ("update Postgres, then call Meilisearch/Kafka/the other service"). One of the two writes will eventually fail. Either write an **outbox row in the same transaction** or **capture changes from the WAL** (CDC).
> - **Ladder**: outbox table + polling worker (simple, good to ~hundreds of events/s) → **logical decoding** of just the outbox table or selected tables (Sequin, Debezium, or DIY with `pgoutput`) → Kafka/NATS/Redpanda only when several teams consume the stream. `LISTEN/NOTIFY` is a wake-up signal, not a durable stream.
> - **Replication slots retain WAL until consumers confirm.** A dead consumer fills the disk and can take the primary down. Always set `max_slot_wal_keep_size`, alert on slot lag, drop abandoned slots; on PG 17+ use failover slots for HA, on PG 18 consider `idle_replication_slot_timeout` (**check**).
> - **Consumers are at-least-once**: make them idempotent (upsert by primary key, or store the last applied **LSN** per target), handle deletes, and expect DDL to be **not** replicated.
> - **Tools (2026-12-01)**: Debezium 3.x (3.7 GA, 3.8 in preview; Java 17+; Kafka Connect or Debezium Server for Kinesis/Pub/Sub/NATS/HTTP), **Sequin** (MIT, no Kafka needed, 16 sinks incl. webhooks, SQS, Kafka, NATS, Redis, Meilisearch, Typesense, Elasticsearch), managed options from your database or warehouse vendor.
> - **Event sourcing** (events are the source of truth) is a different decision from CDC (state is the source of truth). Use it for ledgers, game economies and approval workflows — not as a default architecture.

## Use this note when
- A search index, cache, analytics warehouse, second service or partner integration must reflect Postgres changes within seconds.
- Publishing domain events (`order.paid`, `licence.revoked`) reliably to other services or customers.
- Choosing a CDC tool or deciding whether you need Kafka.
- Considering event sourcing for money, credits, inventory or audit-heavy domains.
- Wrong note? Jobs, the basic transactional outbox and skip-locked workers: [[Background Jobs and Queues]]. Read replicas, physical replication and HA: [[Read Replicas, Connection Pooling and Multi-Region Postgres]]. Client sync engines (PowerSync, Electric, Zero) built on logical replication: [[Sync Engines for Local-First Apps - Server Side]]. Search indexing choices: [[Search and Analytics at Scale]]. Customer-facing audit trails (who did it and why — CDC cannot tell you): [[Audit Logs and Activity Feeds for B2B Apps]]. Event design *inside* one process: [[Event-Driven Design Inside an App]].

## Options compared

| Approach | Durable? | Ordering | Captures | Latency | Ops cost | Use when |
|---|---|---|---|---|---|---|
| **Dual write** (DB then external call) | No | — | What you remember to send | Low | Low | **Never** for anything that must stay in sync |
| **`LISTEN/NOTIFY`** | No (lost if no listener; 8 KB payload) | Per session | What triggers send | ~ms | Low | Wake-up hints, cache busting, SSE fan-out |
| **Triggers → changes table + poller** | Yes | By sequence | Rows you trigger on (incl. who via `set_config`) | Poll interval | Medium (write amplification) | No logical replication available; need actor context |
| **Transactional outbox + poller** | Yes | By id/time | Domain events you design | 100 ms–1 s | Low | **Default** for domain events at small scale |
| **Logical decoding (CDC)** of outbox only | Yes | Commit order | Domain events | ~10–100 ms | Medium (slot management) | Outbox at higher volume, lower latency, no polling load |
| **Logical decoding of tables** | Yes | Commit order (per transaction) | Every row change | ~10–100 ms | Medium–high | Search/cache/warehouse sync of many tables, legacy apps you cannot change |
| **Event sourcing** | Yes (events are the data) | Per stream version | Every business fact | Immediate | High (projections, versioning) | Ledgers, economies, workflows needing full history |

## How Postgres logical decoding works (just enough)

```text
INSERT/UPDATE/DELETE ──► WAL (write-ahead log, physical bytes)
                            │  wal_level = logical adds the extra info needed to rebuild rows
                            ▼
                 logical decoding via an output plugin
                    pgoutput (built in, used by native logical replication and most tools)
                    wal2json / decoderbufs (extensions; availability varies on managed hosts)
                            ▼
                 replication SLOT (named, durable position = confirmed_flush_lsn)
                    - remembers what the consumer has acknowledged
                    - Postgres KEEPS all WAL after that position  ◄── the disk-filling trap
                            ▼
                 PUBLICATION (which tables / operations / columns / row filters)
                            ▼
                 consumer: Debezium, Sequin, native subscriber, or your own code
```

Key facts:
- Changes are emitted **at commit**, in commit order, grouped by transaction (begin … changes … commit). Uncommitted or rolled-back work never appears.
- `UPDATE`/`DELETE` events include the **primary key** of the old row by default; set `REPLICA IDENTITY FULL` on a table to get full old rows (costs WAL volume).
- Unchanged **TOASTed** (large) columns are not sent on updates unless they changed or identity is FULL — consumers must merge, not overwrite with nulls.
- **DDL is not replicated.** Adding a column appears as a new relation message on the next change; renames/drops need coordinated consumer changes.
- Sequences, large objects and `TRUNCATE` (unless published) need care.
- **PG 17**: logical slots can be **failover slots** synced to physical standbys (`failover = true`, `sync_replication_slots = on`, `hot_standby_feedback = on`, `dbname` in `primary_conninfo`), so CDC survives a primary failover.
- **PG 18**: `publish_generated_columns = stored` publishes stored generated columns (virtual ones never); idle slot invalidation via `idle_replication_slot_timeout` (**check** exact name and default for your version).

## Setup: publication, slot and a least-privilege role

Not run — check before use. Postgres 16–19, self-managed. Managed providers differ (see the table below).

```sql
-- postgresql.conf (restart needed for wal_level / max_* settings)
--   wal_level = logical
--   max_replication_slots = 10
--   max_wal_senders = 10
--   max_slot_wal_keep_size = '20GB'     -- cap WAL kept for lagging slots (slot is invalidated beyond this)
--   wal_sender_timeout = '60s'

-- Role for the CDC consumer
create role cdc_reader with login replication password 'SET_FROM_SECRET_MANAGER';
grant connect on database app to cdc_reader;
grant usage on schema public to cdc_reader;
grant select on public.products, public.outbox to cdc_reader;   -- needed for initial snapshots/backfills

-- Publish only what consumers need. Row filters and column lists (PG 15+) keep PII out of the stream.
create publication search_pub
  for table public.products (id, org_id, name, description, price_cents, status, updated_at)
  where (status <> 'draft')
  with (publish = 'insert, update, delete');

create publication outbox_pub for table public.outbox with (publish = 'insert');

-- Make deletes and updates carry enough data
alter table public.products replica identity default;    -- PK only; use FULL only if consumers need old values

-- The slot (tools usually create their own; create manually for DIY consumers)
select pg_create_logical_replication_slot('search_slot', 'pgoutput', false, false, true);  -- name, plugin, temporary, two_phase, failover (PG 17+)
```

Caution with row filters: if an `UPDATE` moves a row **out** of the filter (status becomes `draft`), Postgres publishes it as a `DELETE` for that subscriber, and moving in becomes an `INSERT` — consumers must handle both.

### Managed Postgres switches (check provider docs)

| Provider | Turn on logical decoding | Notes |
|---|---|---|
| AWS RDS / Aurora PostgreSQL | Parameter group `rds.logical_replication = 1` (reboot) | Role needs `rds_replication`; RDS for PG 17+/18 supports failover slots (**check**) |
| Google Cloud SQL | Flag `cloudsql.logical_decoding = on` | User needs `REPLICATION` attribute set via Cloud SQL |
| Azure Database for PostgreSQL Flexible | `wal_level = logical` server parameter | Restart required |
| Supabase | Enabled; publications via SQL | Realtime uses its own publication; watch slot count |
| Neon | Logical replication supported (enable in project settings) | Compute suspension and slots interact — **check** current behaviour |
| Self-hosted (Hetzner VPS, Docker) | `postgresql.conf` as above | You own disk alerts |

## The WAL-bloat trap and how to avoid it

A slot that stops advancing (consumer crashed, deployed with the wrong slot name, or abandoned after an experiment) makes Postgres keep every WAL segment since. Disks fill; the primary stops accepting writes.

Not run — check before use.

```sql
-- Lag per slot: how much WAL each slot is holding back
select slot_name, plugin, slot_type, active, failover,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn))         as retained_wal,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), confirmed_flush_lsn)) as consumer_lag,
       wal_status, safe_wal_size, inactive_since                                     -- inactive_since: PG 17+
from pg_replication_slots
order by pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) desc;

-- Remove an abandoned slot (consumer must be stopped first)
select pg_drop_replication_slot('old_experiment_slot');
```

Rules:
1. `max_slot_wal_keep_size` **always** set (e.g. 10–20 % of the data disk). A slot past the cap is invalidated (`wal_status = lost`) and must be recreated with a re-snapshot — better than a dead primary.
2. Alert when `retained_wal > 1 GB` or `active = false` for > 10 minutes. Wire it into [[Observability Logs Metrics Traces and Uptime]].
3. Consumers **acknowledge** (advance the slot) only after the target write succeeded — but **do** acknowledge regularly, including when filtered events are skipped.
4. Name slots after the consumer and environment (`search_prod`, `analytics_prod`); delete slots when deleting a consumer; never create slots in tests against production.
5. Low-traffic databases: slots only advance when the consumer acknowledges something; periodic heartbeats (Debezium `heartbeat.interval.ms` with an action query, or writing to a heartbeat table) keep `restart_lsn` moving when other databases on the same server are busy.

## Tool picker (checked 2026-12-01)

| Tool | Licence | Needs | Sinks | Pick when |
|---|---|---|---|---|
| **Debezium** (Kafka Connect) | Apache-2.0 | Kafka + Connect cluster, Java 17+ | Kafka topics (then anything) | You already run Kafka; many databases; mature features (snapshots, outbox router, signals) |
| **Debezium Server** | Apache-2.0 | One Java process | Kinesis, Pub/Sub, Event Hubs, Pulsar, NATS JetStream, Redis Streams, HTTP, RabbitMQ… | Debezium features without Kafka |
| **Sequin** | MIT | Docker + its own Postgres/Redis | Webhooks, Kafka, SQS, SNS, Kinesis, NATS, RabbitMQ, Redis Streams/Strings, GCP Pub/Sub, Azure Event Hubs, Elasticsearch, Meilisearch, Typesense, S2, HTTP pull | Postgres-only, small team, want webhooks/queues/search sinks without Kafka; PG 14+ |
| **Supabase Realtime** | Apache-2.0 | Supabase or self-host | WebSocket clients | Pushing row changes to browsers with RLS |
| **PeerDB / ClickPipes** | PeerDB open source; ClickPipes managed | — | ClickHouse (and others for PeerDB) | Postgres → ClickHouse analytics |
| **Airbyte / Fivetran / Estuary / AWS DMS** | Mixed | Hosted or self-host | Warehouses, lakes | Analytics replication, not app events |
| **Native logical replication** (`CREATE SUBSCRIPTION`) | Postgres | Another Postgres | Postgres | Postgres → Postgres (upgrades, read models, regional copies) |
| **DIY** (`pg-logical-replication` 2.6 in Node, `psycopg` replication in Python, Go `pglogrepl`) | — | Your code | Anything | One or two targets, full control, small scale |

Sequin note: an aggregator reports that Notion acquired Sequin on 2026-02-17 — **unverified** (no primary announcement found); the GitHub repo was active and MIT-licensed on 2026-12-01. Check project status before adopting.

## The outbox + CDC pattern (domain events)

CDC on raw tables leaks your schema to consumers and gives "row changed" rather than "order paid". The **outbox** keeps events intentional:

Not run — check before use.

```sql
create table outbox (
  id            uuid primary key,              -- UUIDv7
  aggregate     text not null,                 -- 'order', 'licence', 'member'
  aggregate_id  text not null,                 -- partition/ordering key for consumers
  type          text not null,                 -- 'order.paid'
  payload       jsonb not null,                -- versioned, documented, no secrets
  headers       jsonb not null default '{}',   -- trace id, schema version, tenant
  created_at    timestamptz not null default now()
);
-- With CDC, rows can be deleted soon after insert (the WAL already carries them):
-- a nightly job deletes rows older than 1 day. With a polling outbox, delete after publish.
```

```ts
// In the business transaction (postgres driver)
await sql.begin(async (tx) => {
  await tx`update orders set status = 'paid', paid_at = now() where id = ${orderId}`;
  await tx`insert into outbox (id, aggregate, aggregate_id, type, payload, headers)
           values (${uuidv7()}, 'order', ${orderId}, 'order.paid',
                   ${tx.json({ v: 1, orderId, orgId, amountCents, currency })},
                   ${tx.json({ traceparent: currentTraceparent() })})`;
});
```

Debezium has an **Outbox Event Router** transform that maps outbox rows to topics by `aggregate` and keys by `aggregate_id`; Sequin and DIY consumers do the same mapping in a few lines. Polling version of the outbox (no slots): [[Background Jobs and Queues]].

## DIY consumer in Node (pgoutput)

Not run — check before use. `pg-logical-replication` 2.6.x (API names — `LogicalReplicationService`, `PgoutputPlugin`, `acknowledge` — **check** the README), Node 26, Meilisearch JS client.

```ts
// cdc/search-sync.ts
import { LogicalReplicationService, PgoutputPlugin } from "pg-logical-replication";
import { MeiliSearch } from "meilisearch";

const meili = new MeiliSearch({ host: process.env.MEILI_URL!, apiKey: process.env.MEILI_KEY! });
const index = meili.index("products");

const service = new LogicalReplicationService(
  { connectionString: process.env.CDC_DATABASE_URL! },        // direct connection, NOT through PgBouncer transaction mode
  { acknowledge: { auto: false, timeoutSeconds: 10 } },        // we acknowledge after the target write
);
const plugin = new PgoutputPlugin({ protoVersion: 1, publicationNames: ["search_pub"] });

type Doc = { id: string; org_id: string; name: string; description: string | null; price_cents: number; status: string; updated_at: string };
let batch: { upserts: Map<string, Doc>; deletes: Set<string>; lastLsn: string | null } = { upserts: new Map(), deletes: new Set(), lastLsn: null };

async function flush() {
  if (!batch.lastLsn) return;
  const { upserts, deletes, lastLsn } = batch;
  batch = { upserts: new Map(), deletes: new Set(), lastLsn: null };
  if (upserts.size) await (await index.addDocuments([...upserts.values()], { primaryKey: "id" })).waitTask?.();   // idempotent upsert
  if (deletes.size) await index.deleteDocuments([...deletes]);
  await service.acknowledge(lastLsn);                           // advance the slot only after the index accepted the batch
}

service.on("data", async (lsn: string, msg: any) => {
  switch (msg.tag) {
    case "insert":
    case "update": {
      const row = msg.new as Doc;                                // unchanged TOAST columns may be missing on updates
      const prev = batch.upserts.get(row.id);
      batch.upserts.set(row.id, { ...prev, ...row });
      batch.deletes.delete(row.id);
      break;
    }
    case "delete": {
      const id = (msg.old ?? msg.key)?.id as string;
      batch.upserts.delete(id); batch.deletes.add(id);
      break;
    }
    case "commit":
      batch.lastLsn = lsn;                                       // only acknowledge on transaction boundaries
      if (batch.upserts.size + batch.deletes.size >= 500) await flush();
      break;
  }
});
service.on("error", (err) => { console.error("cdc error", err); process.exit(1); });  // let the supervisor restart us

setInterval(() => void flush().catch((e) => { console.error(e); process.exit(1); }), 1000);   // flush at least every second
await service.subscribe(plugin, "search_slot");
```

Why this is safe:
- **At-least-once**: on restart, Postgres replays from the last acknowledged LSN; upserts and deletes by id are idempotent.
- **Ordering**: one consumer process per slot preserves commit order. Do not parallelise across keys unless the target tolerates reordering, or partition by key in your own queue.
- **Partial rows**: merging with the previous batch value avoids nulling unchanged TOAST columns; for full safety, re-read the row from Postgres by id when a field is missing.
- **Direct connection**: replication connections cannot go through PgBouncer in transaction mode — see [[Read Replicas, Connection Pooling and Multi-Region Postgres]].

### Backfill and re-snapshot

A new consumer needs existing rows too. Safe sequence:
1. Create the slot **first** (it starts recording from now).
2. Copy existing rows with a consistent snapshot (`pg_export_snapshot()` from the slot creation, or simply `select … order by id` in batches — later CDC events will overwrite stale copies because upserts are idempotent and newer).
3. Start streaming from the slot.
Debezium (`snapshot.mode`, incremental snapshots via signals) and Sequin (backfills) automate this. Rebuilding an index later = new index name, backfill + stream, then swap aliases.

## Debezium Server: Postgres → NATS JetStream (no Kafka)

Not run — check before use. Debezium Server 3.x `application.properties`; property names — **check** the 3.x docs.

```properties
debezium.source.connector.class=io.debezium.connector.postgresql.PostgresConnector
debezium.source.plugin.name=pgoutput
debezium.source.database.hostname=db.internal
debezium.source.database.port=5432
debezium.source.database.user=cdc_reader
debezium.source.database.password=${CDC_DB_PASSWORD}
debezium.source.database.dbname=app
debezium.source.topic.prefix=app
debezium.source.slot.name=debezium_prod
debezium.source.publication.name=outbox_pub
debezium.source.publication.autocreate.mode=disabled
debezium.source.table.include.list=public.outbox
debezium.source.snapshot.mode=no_data
debezium.source.heartbeat.interval.ms=30000
debezium.source.offset.storage=org.apache.kafka.connect.storage.FileOffsetBackingStore
debezium.source.offset.storage.file.filename=/data/offsets.dat
# Route outbox rows by aggregate type, key by aggregate id
debezium.transforms=outbox
debezium.transforms.outbox.type=io.debezium.transforms.outbox.EventRouter
debezium.transforms.outbox.table.field.event.key=aggregate_id
debezium.transforms.outbox.route.by.field=aggregate
debezium.sink.type=nats-jetstream
debezium.sink.nats-jetstream.url=nats://nats:4222
debezium.sink.nats-jetstream.create-stream=true
debezium.sink.nats-jetstream.subjects=app.>
```

Offsets live in a file here — put `/data` on a persistent volume, or use Redis/JDBC offset storage. Losing offsets means re-reading from the slot's position (fine) or, if the slot is also lost, a re-snapshot.

## Consumer rules (any tool)

| Rule | Why |
|---|---|
| Idempotent writes (upsert by id; or store `last_lsn` per target row/partition and ignore older) | Redelivery after crashes and restarts |
| Treat events as **facts about the past**; re-read current state when in doubt | Events may arrive after later changes were applied elsewhere |
| Dead-letter poison events after N attempts; alert | One bad row must not stall the whole stream |
| Version payloads (`v: 1`) and add fields compatibly | Consumers deploy at different times |
| Never put secrets or full PII in the stream unless the consumer needs it | Streams get copied to logs, queues, vendors; use column lists |
| Tenant id in every event | Per-tenant routing, deletion, residency |
| Handle `TRUNCATE` and bulk backfills explicitly | Large bursts and "everything changed" events |
| Measure end-to-end lag (commit time → applied time) | The metric users feel ("search is stale") |

GDPR: erasure must reach every CDC target (search index, warehouse, caches). Deletes flow through CDC automatically for row deletes; for archives and warehouses, run the cross-system deletion job described in [[GDPR and Data Protection for Small Apps]].

## Event sourcing (a small, honest version)

**Event sourcing** stores the sequence of business events as the source of truth and derives current state ("projections") from them. It shines where history *is* the product: ledgers, credits, game economies, approval workflows, compliance-heavy domains.

| Use event sourcing when | Avoid when |
|---|---|
| Money/credits/points: every change must be explainable and replayable | CRUD screens (settings, profiles, content) |
| You need "state as of date X" and audits of every transition | A team new to the pattern on a deadline |
| Business rules depend on history (fraud, limits per period) | Heavy ad-hoc querying of current state (you'll build projections anyway) |
| Multiple read models from the same facts | Strict GDPR erasure needs on event payloads (requires crypto-shredding or separated PII) |

Not run — check before use. Postgres 16–19.

```sql
create table events (
  global_seq   bigint generated always as identity primary key,  -- total order for projections
  stream_id    text not null,                                    -- 'wallet:7f3c…'
  version      int  not null,                                    -- 1, 2, 3 … per stream
  type         text not null,                                    -- 'CreditsGranted', 'CreditsSpent'
  data         jsonb not null,
  metadata     jsonb not null default '{}',                      -- actor, request id, causation id
  recorded_at  timestamptz not null default now(),
  unique (stream_id, version)                                    -- optimistic concurrency
);

-- Projection: current balance (rebuildable from events at any time)
create table wallet_balances (
  wallet_id     text primary key,
  balance       bigint not null,
  version       int not null,
  updated_at    timestamptz not null
);
create table projection_checkpoints (name text primary key, last_global_seq bigint not null);
```

```ts
// Append with optimistic concurrency; the unique (stream_id, version) rejects concurrent writers.
export async function spendCredits(walletId: string, amount: number, reason: string, actor: string) {
  return sql.begin(async (tx) => {
    const stream = `wallet:${walletId}`;
    const events = await tx`select type, data, version from events where stream_id = ${stream} order by version`;
    const balance = events.reduce((b, e) => b + (e.type === "CreditsGranted" ? e.data.amount : e.type === "CreditsSpent" ? -e.data.amount : 0), 0);
    if (amount <= 0 || balance < amount) throw new Error("insufficient_credits");        // decision from history
    const version = (events.at(-1)?.version ?? 0) + 1;
    await tx`insert into events (stream_id, version, type, data, metadata)
             values (${stream}, ${version}, 'CreditsSpent', ${tx.json({ amount, reason })}, ${tx.json({ actor })})`;
    // Synchronous projection in the same transaction keeps reads simple at small scale:
    await tx`insert into wallet_balances (wallet_id, balance, version, updated_at) values (${walletId}, ${balance - amount}, ${version}, now())
             on conflict (wallet_id) do update set balance = excluded.balance, version = excluded.version, updated_at = now()`;
  });
}
// On unique violation (23505) for (stream_id, version): another writer won — retry the whole function.
```

Long streams: load a **snapshot** (balance at version N) plus later events instead of the full history. Asynchronous projections read `events` by `global_seq` with a checkpoint — and beware: identity values can commit out of order under concurrency, so a projector reading "everything after seq 100" can skip seq 101 if it commits after 102 was read. Mitigate by reading only events older than a few seconds, or using CDC on `events` (commit order) to drive projections. Dedicated stores (EventStoreDB/KurrentDB, Marten for .NET on Postgres) solve these details for you.

## What great looks like
- [ ] No dual writes; every external side effect is driven by an outbox row or CDC.
- [ ] Publications list only needed tables/columns/rows; PII excluded unless required.
- [ ] `max_slot_wal_keep_size` set; slot lag and inactive slots alerted; slots named per consumer and cleaned up.
- [ ] PG 17+ failover slots (or documented re-snapshot procedure) for HA primaries.
- [ ] Consumers idempotent, acknowledge after successful writes on transaction boundaries, handle deletes, merge partial TOAST rows.
- [ ] Backfill procedure tested; index rebuilds use alias swaps.
- [ ] End-to-end lag metric and dead-letter handling.
- [ ] DDL change process: add columns first, deploy consumers, then use them; renames as add + backfill + drop.
- [ ] Erasure reaches every CDC target.
- [ ] Event sourcing used only where history is the product, with optimistic concurrency and rebuildable projections.

## Worked example: search and cache sync for a multi-tenant SaaS

A B2B catalogue SaaS (Node + Postgres on a managed provider) keeps a Meilisearch index and a Redis-compatible cache in step with products edited by customers and by CSV imports.

1. **Before**: handlers called `index.addDocuments()` after commit; imports and failures left the index stale for days.
2. **Publication** `search_pub` on `products` with a column list (no cost prices, no supplier emails) and a row filter excluding drafts.
3. **Consumer**: Sequin with a Meilisearch sink (or the DIY consumer above), one slot `search_prod`. Cache invalidation via a second sink: a webhook to an internal endpoint that deletes `org:{id}:product:{id}` keys ([[Caching and Scaling Just Enough]]).
4. **Imports**: 50k-row `COPY` imports ([[CSV Import, Export and Bulk Data Operations]]) produce a burst; the consumer batches 500 docs per request; lag peaks at ~40 s, alert threshold 5 min.
5. **Ops**: `max_slot_wal_keep_size = 15GB`, Grafana alert on retained WAL > 2 GB; runbook "slot lost → recreate slot → backfill into `products_v2` → swap alias".
6. **Tenancy**: every document carries `org_id`; Meilisearch tenant tokens restrict queries per org ([[Search and Analytics at Scale]]).
7. **Erasure**: org deletion deletes rows → CDC deletes documents; nightly reconciliation compares counts per org and repairs drift.

## Worked example 2: an event-sourced currency ledger for a mobile game with a Discord companion bot

A mobile game (with a Discord bot that lets players spend premium gems on cosmetic drops) suffered disputed balances and a duplication exploit.

1. **Ledger**: `events` table with streams `wallet:{playerId}`; event types `GemsPurchased` (from store receipt validation — [[Game Backends beyond Roblox]]), `GemsGranted` (live-ops reward), `GemsSpent`, `GemsRefunded`, `GemsClawedBack` (after a store refund notification).
2. **Concurrency**: the unique `(stream_id, version)` constraint makes double-spend from two devices (or the game and the bot at the same moment) impossible; the loser retries and sees the new balance.
3. **Idempotency**: purchase events carry the store transaction id in `metadata`, with a unique index on `(metadata->>'storeTxId')` so receipt replays cannot grant twice.
4. **Projections**: `wallet_balances` updated synchronously; analytics projection (spend per item per day) fed asynchronously via CDC on `events` into ClickHouse ([[Search and Analytics at Scale]]).
5. **Support**: "why is my balance 40?" → the admin tool shows the player's stream with reasons and actors ([[Admin Back-Office]]).
6. **Exploit response**: a bug granted duplicate rewards; a compensating `GemsClawedBack` event per affected player (never editing history), computed by replaying streams in a script.
7. **Privacy**: events reference player ids only; personal data lives in the player profile, so erasure deletes the profile and leaves pseudonymous economic history for fraud and accounting purposes (document the legal basis — UK/EU legitimate interests and legal obligations for financial records; US state-law exceptions for security and legal compliance).

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| "Save to DB then publish to Kafka/queue" in the handler | Lost or phantom events on partial failure | Outbox in the same transaction, published by a relay or CDC |
| Uses `LISTEN/NOTIFY` as the event bus | Not durable; missed while consumers are down; 8 KB limit | NOTIFY only as a wake-up; data in a table or WAL |
| Creates a replication slot and forgets it | WAL piles up until the disk is full | `max_slot_wal_keep_size`, lag alerts, drop unused slots |
| Connects the CDC consumer through PgBouncer transaction mode | Replication protocol needs a direct session | Direct connection or a session-mode pooler |
| Acknowledges the LSN before writing to the target | Data loss on crash | Acknowledge after the target confirms |
| Overwrites documents with update rows that lack unchanged TOAST columns | Fields become null in the index | Merge, use `REPLICA IDENTITY FULL` selectively, or re-read by id |
| Publishes all tables "to be safe" | Leaks PII and internal schema to every consumer | Explicit tables, column lists, row filters |
| Expects `ALTER TABLE` to flow through CDC | DDL is not replicated | Coordinated, additive schema changes |
| Reads an async projection by `id > last_seen` from an identity column | Skips events that commit out of order | Commit-ordered CDC feed or a safety delay |
| Event-sources a whole CRUD app | Complexity without benefit | Event-source the ledger/workflow only |
| Uses CDC to build the customer audit log | No actor, IP or reason in WAL | Explicit audit events ([[Audit Logs and Activity Feeds for B2B Apps]]) |

## FAQ

**Do I need Kafka?** Usually not for a solo developer or small team. Outbox polling, Sequin to webhooks/SQS/NATS, or Debezium Server to NATS cover most needs. Kafka pays off when many independent consumers need replay over days and you have people to run it (or a managed service).

**Polling outbox or CDC on the outbox?** Polling every 200–500 ms with `FOR UPDATE SKIP LOCKED` handles hundreds of events/second and needs no slots. Switch to CDC when polling load, latency or ordering needs justify running a slot.

**Can I use CDC across a major Postgres upgrade?** Slots do not survive `pg_upgrade` in older versions (PG 17 adds preservation of logical slots during upgrade for some paths — **check**). Plan: stop consumers at a known LSN, upgrade, recreate slots, backfill or resume from application-level checkpoints.

**How do I get "who changed it" into CDC events?** Set `select set_config('app.actor_id', $1, true)` in each transaction and write it into an `updated_by` column — the column then appears in CDC rows. Simpler: write audit/outbox rows explicitly.

**What about MySQL/SQLite?** MySQL binlog CDC is well supported by Debezium. SQLite has no CDC stream; use triggers into a changes table, or Litestream for replication (not events).

**Exactly-once?** Not end to end. Design for at-least-once with idempotent consumers; that is what every tool here offers.

### More FAQ

**How do I replay events into a new consumer?** Outbox with CDC: rows are gone after cleanup, so keep a retained stream (Kafka/NATS JetStream with retention) if replay matters. Event sourcing: replay from the `events` table.

**Are row filters enough to enforce tenant isolation for a partner feed?** They help, but the safer design is a per-partner publication or a consumer that filters by tenant and re-checks access.

## Pitfalls
- **Long transactions** delay all CDC output until commit and hold back `xmin`; keep batch jobs in chunks.
- **Huge transactions** (millions of rows) are decoded at commit and can spill to disk on the server (`logical_decoding_work_mem`); PG 14+ can stream in-progress transactions to supporting consumers.
- **Replica identity on tables without a primary key** → updates/deletes cannot be published; add PKs.
- **Failover without failover slots** loses the slot position → full re-snapshot.
- **Sequences** are not replicated by native logical replication; on promotion of a logical replica, sync sequence values.
- **Clock-based ordering** across sources is unreliable; use LSN/commit order per source.
- **Test environments** sharing a production database with "just one more slot" — don't.

## Unverified / changes fast
- Debezium release status: 3.7 GA with 3.7.1 maintenance, 3.8 previews (debezium.io tag pages via search, 2026); Java 17 baseline for connectors — **check** debezium.io/releases.
- Debezium Server property names and the NATS JetStream sink options — **check** 3.x docs.
- Sequin: MIT licence and 16 sinks per GitHub README (2026-12-01); reported acquisition by Notion on 2026-02-17 is from a single aggregator — **unverified**.
- PG 18 `idle_replication_slot_timeout` and `publish_generated_columns`; PG 17 failover slots and `inactive_since` column; logical slot preservation in `pg_upgrade` — from PostgreSQL docs/search; **check** your exact version.
- `pg-logical-replication` 2.6.0 (npm, 2026-10) API names in the example — **check** README.
- Managed provider switches (RDS, Cloud SQL, Azure, Supabase, Neon) — **check** current provider docs.

## Real-world references
- **Debezium outbox pattern** (Gunnar Morling's write-ups) — the canonical description of outbox + CDC.
- **Shopify, Netflix (DBLog), Airbnb (SpinalTap)** engineering posts on CDC for search, caches and data platforms.
- **Supabase Realtime** and **ElectricSQL/PowerSync**: products built on Postgres logical replication.
- **GitLab and Instacart** posts on replication-slot incidents and WAL growth — why slot monitoring matters ([[Postmortems - Outages, Data Loss and Bad Deploys]]).
- **Marten** (.NET) and **EventStoreDB/KurrentDB**: event-sourcing stores with snapshots and projections.

## Sources
- PostgreSQL docs: Logical Decoding concepts, Logical Replication (publications, row filters, column lists), replication slots, `max_slot_wal_keep_size`, `pg_replication_slots`, failover slots (PG 17), generated column publishing (PG 18) — postgresql.org, searched 2026-12-01.
- Debezium release announcements (3.7/3.8) via debezium.io tag pages and aggregators — 2026.
- Sequin GitHub README (github.com/sequinstream/sequin) — licence, sinks; fetched 2026-12-01.
- AWS RDS and Neon docs on logical replication (via search results) — 2026.
- npm registry: `pg-logical-replication` 2.6.0 — 2026-12-01.

## Related
- [[Backend & Data MOC]] · [[Background Jobs and Queues]] · [[Read Replicas, Connection Pooling and Multi-Region Postgres]] · [[Sync Engines for Local-First Apps - Server Side]]
- [[Search and Analytics at Scale]] · [[Caching and Scaling Just Enough]] · [[Webhooks Receiving and Sending Reliably]] · [[Audit Logs and Activity Feeds for B2B Apps]]
- [[Schema Design Indexes and Migrations]] · [[Databases SQL Engines and NoSQL]] · [[Backups and Disaster Recovery]] · [[Observability Logs Metrics Traces and Uptime]]
- [[Event-Driven Design Inside an App]] · [[Game Backends beyond Roblox]] · [[GDPR and Data Protection for Small Apps]] · [[Feature Flag and Remote Config Service Backend]]
