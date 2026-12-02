---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, backend, sync, local-first, crdt, postgres]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "The server side of local-first sync in late 2026: what PowerSync, ElectricSQL, Zero and Replicache actually run and need from you, when CRDTs (Yjs, Automerge 3, Loro) beat row sync, and a complete own change-feed design (mutation log, per-account revisions, idempotent push, pull cursor, conflict replies, compaction) in ASP.NET Core 10 + EF Core 10, plus a Yjs relay in TypeScript."
use-when: ["choosing a sync engine for a desktop, web or mobile app with offline use", "building your own sync API for encrypted notes or settings sync", "deciding between row-level sync and CRDT documents", "running PowerSync, Electric or Zero next to your Postgres", "migrating off Electric Cloud or Replicache"]
stack: [csharp, dotnet, aspnet-core, efcore, postgres, typescript, powersync, electric, zero, yjs, automerge, loro]
level: advanced
---

# Sync Engines for Local-First Apps - Server Side

> [!summary] TL;DR
> - **Status, Nov 2026:** **PowerSync** is the safest hosted-or-self-hosted row sync for Postgres (Sync Streams replaced Sync Rules in 2026; writes go through *your* API). **Zero** hit 1.0 in 2026 and is the best web/TS-first option (queries + server mutators). **ElectricSQL** is read-path only and **Electric Cloud is winding down** after Electric joined Databricks (announced 2026-08-11): self-host or move. **Replicache** is in maintenance mode, open-sourced and free.
> - **None of the engines has a .NET client.** For a C#/.NET desktop app (WPF/WinUI), the realistic choices are **your own change feed** (this note) or a CRDT library with a .NET binding (Automerge and Loro have Rust cores; .NET bindings are community, **check**).
> - **End-to-end encrypted data (private notes, password managers): the server cannot merge.** Use an own change feed of opaque encrypted records with versions; conflicts resolve on the client.
> - **CRDTs are for documents people edit at the same time** (notes, whiteboards, rich text). For records like settings, presets and encrypted items, **row sync with per-row versions and last-writer-wins + conflict copies** is simpler and easier to debug.
> - The server's jobs never change: **authenticate, authorise every row, validate every write, keep an ordered change log, hand out cursors, compact old history.**

## Use this note when
- You are picking how the app's local database stays in step with the server and other devices.
- You are writing the push/pull endpoints yourself.
- You need to run a sync service next to Postgres and want to know what it needs (replication slot, JWT, write API).
- Wrong note? Client-side storage and the five offline levels: [[Offline-first and Sync]]. Local encryption: [[Local Data Storage and Encryption]]. Realtime transport (SSE vs WebSockets vs SignalR, LISTEN/NOTIFY fan-out): [[API Styles and Realtime]]. Sync tables and indexes: [[Schema Design Indexes and Migrations]]. Password-manager specifics: [[Password Manager Architecture]].

## The four shapes of sync

| Shape | Who merges | Server stores | Good for | Examples |
|---|---|---|---|---|
| **Read-path replication** | Server is truth; client is a cache | Normal tables | Dashboards, catalogues, read-heavy apps | Electric shapes |
| **Row sync + write API** | Server validates each mutation; last-writer-wins or custom | Normal tables + change log | Most apps: settings, tasks, profiles | PowerSync, own change feed |
| **Server mutators (re-run)** | Client runs mutation optimistically, server re-runs authoritative version, client rebases | Normal tables | Web apps with rich interactions | Zero, Replicache |
| **CRDT documents** | Every peer, mathematically | Opaque update blobs (or snapshots) | Concurrent text/whiteboard editing, peer-to-peer | Yjs, Automerge, Loro |

## The engines, from the server's point of view

| Engine | What you run | Needs from Postgres | Write path | Auth | Clients (2026-11) |
|---|---|---|---|---|---|
| **PowerSync** | PowerSync Service (cloud or self-hosted Docker, "Open Edition") + your backend | Logical replication (`wal_level=logical`), a publication, a replication role; also MongoDB/MySQL sources | Client SDK queues local writes in a FIFO upload queue; your `uploadData` sends them to **your API**, which writes to Postgres | Your JWT (JWKS) with `sub` and custom claims used in stream parameters | JS/web, React Native, Flutter, Kotlin, Swift, .NET (**check**: an alpha .NET SDK has been mentioned, **unverified**) |
| **ElectricSQL** | Electric sync service (Elixir) — self-host; Electric Cloud winding down | Logical replication | **None**: you build writes (your API, optimistic UI via TanStack DB) | A proxy in front of Electric that adds the `where` clause per user | TypeScript (`@electric-sql/client`, TanStack DB), any HTTP client (it's plain HTTP + JSON) |
| **Zero** | `zero-cache` (Node) + your API server for mutators and queries | Logical replication; Zero keeps a SQLite replica | Custom mutators: same TS code runs on client (optimistic) and on your server (authoritative) | Your JWT / cookie forwarded to your API endpoints | TypeScript web, React, React Native (**check** RN status) |
| **Replicache** | Your own push/pull endpoints (any language) | Anything | Push endpoint applies mutations; pull returns patch since cookie | Yours | Browser JS. Maintenance mode, free, open source |
| **Own change feed** | Your ASP.NET Core API | Any SQL DB (Postgres here) | `POST /sync/push` | Yours | Anything, including .NET |

### PowerSync in practice
- Since 2026 the dashboard and CLI offer **Sync Streams** (production-ready, recommended); **Sync Rules** are legacy but supported (`powersync migrate sync-rules` to move).
- Streams/rules are SQL-like definitions such as "rows of `items` where `owner_id = auth.user_id()`". Keep the partitioning column (`owner_id`, `org_id`) **plaintext**; the payload columns can be encrypted blobs.
- Your backend still owns validation: the upload endpoint receives `PUT`/`PATCH`/`DELETE` operations per table and must check ownership and business rules exactly like any API ([[API Security Hardening Checklist]]).
- Self-hosting means running the service container plus its own bucket storage (MongoDB or Postgres, **check** current options).

### Electric in practice
- A **shape** = table + `where` + columns. Clients fetch `GET /v1/shape?table=items&where=…&offset=…` and then long-poll for changes. It's cacheable HTTP, so a CDN can sit in front.
- Never expose Electric directly: put an auth proxy (Hono/ASP.NET) in front that **forces** the `where` clause from the token (`owner_id = '<sub>'`) and ignores any client `where`.
- Electric Cloud users must self-host or migrate (PowerSync published a migration guide). Open-source parts (Postgres sync, PGlite, TanStack DB) stay open source per Electric's announcement.

### Zero in practice
- You define a schema and **queries** in TypeScript; `zero-cache` keeps a replica and pushes query results to clients incrementally.
- **Custom mutators** run on the client for instant UI, then your server endpoint runs the same mutator inside a Postgres transaction with full permissions checks; the client rebases on the result.
- Release notes list 1.x versions through at least 1.10 (unique keys, more reliable replication). The status page lists SSR and aggregates as 2026 wishes, not promises.

## CRDTs: when and which

| Library | Core | Best at | Server role | Notes |
|---|---|---|---|---|
| **Yjs** | JS (Rust port `y-crdt`/`yrs`) | Collaborative rich text (ProseMirror, TipTap, Lexical, Monaco), awareness/cursors | Relay + persistence (y-websocket, Hocuspocus, Liveblocks, PartyKit) | Biggest ecosystem; garbage-collects deleted content by default |
| **Automerge 3** | Rust + WASM/JS | JSON-like documents with full history | `automerge-repo` sync server, or store binary docs | 3.0 cut memory use by over 10x in some cases by keeping the compressed columnar format in memory |
| **Loro** | Rust + WASM/JS/Swift | Fast; text, lists, maps, **movable tree** (folders/outlines), version checkout | Store updates/snapshots | 1.x stable; youngest ecosystem |

Server rules for CRDTs:
- The server **does not need to understand** the document to relay and store it. Store append-only update blobs per document, plus periodic snapshots; merge on compaction with the library (`Y.mergeUpdates`, Automerge `save()`, Loro `export({ mode: "snapshot" })`).
- Authorisation is per document (who can read/write doc X), not per field. If you need field-level permissions, CRDTs are the wrong tool.
- Validation is weak: a malicious client can write any valid update. Keep anything with rules (balances, licence state, quotas) **out of CRDTs**.
- E2E encryption works with CRDTs (encrypt each update; the server stores ciphertext) but then the server can't compact; clients upload encrypted snapshots instead.

## Decision guide

| If… | Then |
|---|---|
| C#/.NET desktop app (WPF/WinUI) syncing settings, presets, encrypted items | **Own change feed** (below) |
| End-to-end encrypted app (notes, journal, password manager) | Own change feed of encrypted records; client-side conflict copies ([[Password Manager Architecture]] shows the strictest case) |
| React Native / Flutter / web app on Postgres or Supabase, want offline writes | **PowerSync** |
| TS web app, want instant UI and server-authoritative rules, can run Node | **Zero** |
| Read-mostly web data, happy to build writes | Electric (self-hosted) or just a cached REST API |
| Notes/whiteboard with real-time co-editing | **Yjs** (text) or **Loro** (trees, outlines); Automerge if you want history and JSON docs |
| Already on Replicache | It keeps working (maintenance mode); plan a move to Zero or your own push/pull when you next touch it |
| Small app, one device per user mostly | Don't sync engine: REST + ETag/If-Match ([[API Styles and Realtime]]) |

## Own change feed: the design

Goals: works with any client language, works with encrypted payloads, survives retries, offline for weeks, and many devices.

1. Every syncable row has `account_id`, `id` (client-generated UUIDv7), `version` (int, per row), `revision` (bigint, per account, increasing), `deleted` (tombstone), `payload` (jsonb or bytea, possibly encrypted), `updated_by_device`.
2. Each account has a counter `accounts.sync_revision`. Every write in a push transaction takes `sync_revision + 1` (row-locked) and stamps the row. Ordering per account is total and gap-free, so a cursor is just the last revision seen.
3. **Pull:** `GET /v1/sync/pull?since=1234&limit=500` → rows with `revision > since` ordered by revision, plus `next` and `hasMore`. Tombstones included.
4. **Push:** `POST /v1/sync/push` with a batch of mutations, each with a client `mutationId` (idempotency), `id`, `baseVersion` (the version the client edited) and the new payload. Server applies each: if `baseVersion == current.version` → accept, `version + 1`; else → **conflict**, return the server's current row; the client keeps both (conflict copy) or merges.
5. **Poke:** after commit, `NOTIFY sync_account, '<accountId>'`; connected devices on SSE get "pull now" ([[API Styles and Realtime]]).
6. **Compaction:** tombstones older than, say, 90 days are deleted; a device whose cursor is older than the oldest kept tombstone gets `410 Gone` → full resync.

Not run — check before use.
```mermaid
sequenceDiagram
    participant D as Device
    participant API as ASP.NET Core
    participant PG as Postgres
    D->>API: POST /sync/push [mutations, mutationId, baseVersion]
    API->>PG: tx: lock account counter, apply/conflict, record mutationIds
    PG-->>API: commit, NOTIFY sync_account
    API-->>D: results [accepted | conflict(server row)], newRevision
    API-->>D: SSE "poke" on other devices
    D->>API: GET /sync/pull?since=cursor
    API-->>D: rows with revision > cursor, next cursor
```

### Schema (Postgres)

Not run — check before use.
```sql
create table sync_accounts (
  account_id uuid primary key,
  sync_revision bigint not null default 0,
  min_retained_revision bigint not null default 0      -- raised by compaction
);

create table sync_items (
  account_id uuid not null,
  id uuid not null,                 -- client-generated UUIDv7
  collection text not null,         -- "settings", "preset", "note"
  version int not null,
  revision bigint not null,
  deleted boolean not null default false,
  payload bytea,                    -- encrypted blob or UTF-8 JSON; null when deleted
  updated_at timestamptz not null default now(),
  updated_by_device uuid not null,
  primary key (account_id, id)
);
create index sync_items_pull on sync_items (account_id, revision);

create table sync_mutations (       -- idempotency: replayed pushes return the stored result
  account_id uuid not null,
  mutation_id uuid not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (account_id, mutation_id)
);
```

### Endpoints (ASP.NET Core 10 + EF Core 10)

Not run — check before use.
```csharp
// Sync/SyncEndpoints.cs
public sealed record Mutation(Guid MutationId, Guid Id, string Collection, int BaseVersion, bool Delete, byte[]? Payload);
public sealed record PushRequest(Guid DeviceId, IReadOnlyList<Mutation> Mutations);
public sealed record MutationResult(Guid MutationId, string Status, int? Version, SyncRow? Server);
public sealed record SyncRow(Guid Id, string Collection, int Version, long Revision, bool Deleted, byte[]? Payload);

public static class SyncEndpoints
{
    const int MaxBatch = 200, MaxPayloadBytes = 64 * 1024;
    static readonly HashSet<string> Collections = ["settings", "preset", "note"];

    public static void MapSync(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/v1/sync").RequireAuthorization().RequireRateLimiting("sync");

        g.MapGet("/pull", async (long since, int? limit, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
        {
            var accountId = user.GetAccountId();
            var acct = await db.SyncAccounts.AsNoTracking().SingleOrDefaultAsync(a => a.AccountId == accountId, ct);
            if (acct is null) return Results.Ok(new { rows = Array.Empty<SyncRow>(), next = 0L, hasMore = false });
            if (since > 0 && since < acct.MinRetainedRevision)
                return Results.Problem("Cursor too old; full resync required", statusCode: 410);

            var take = Math.Clamp(limit ?? 500, 1, 1000);
            var rows = await db.SyncItems.AsNoTracking()
                .Where(i => i.AccountId == accountId && i.Revision > since)
                .OrderBy(i => i.Revision).Take(take + 1)
                .Select(i => new SyncRow(i.Id, i.Collection, i.Version, i.Revision, i.Deleted, i.Payload))
                .ToListAsync(ct);
            var hasMore = rows.Count > take;
            if (hasMore) rows.RemoveAt(rows.Count - 1);
            return Results.Ok(new { rows, next = rows.Count > 0 ? rows[^1].Revision : since, hasMore });
        });

        g.MapPost("/push", async (PushRequest req, ClaimsPrincipal user, AppDb db, TimeProvider clock, CancellationToken ct) =>
        {
            if (req.Mutations.Count is 0 or > MaxBatch) return Results.Problem("1–200 mutations per push", statusCode: 400);
            foreach (var m in req.Mutations)
                if (!Collections.Contains(m.Collection) || (m.Payload?.Length ?? 0) > MaxPayloadBytes || (!m.Delete && m.Payload is null))
                    return Results.Problem($"Invalid mutation {m.MutationId}", statusCode: 422);

            var accountId = user.GetAccountId();
            var results = new List<MutationResult>(req.Mutations.Count);
            long newRevision = 0;

            var strategy = db.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                results.Clear();
                await using var tx = await db.Database.BeginTransactionAsync(ct);
                // Lock (or create) the per-account counter row: serialises pushes for one account only
                await db.Database.ExecuteSqlAsync(
                    $"insert into sync_accounts (account_id) values ({accountId}) on conflict do nothing", ct);
                var rev = await db.Database.SqlQuery<long>(
                    $"select sync_revision as \"Value\" from sync_accounts where account_id = {accountId} for update").SingleAsync(ct);

                var ids = req.Mutations.Select(m => m.MutationId).ToList();
                var done = await db.SyncMutations.Where(x => x.AccountId == accountId && ids.Contains(x.MutationId))
                                                 .ToDictionaryAsync(x => x.MutationId, x => x.Result, ct);
                var itemIds = req.Mutations.Select(m => m.Id).Distinct().ToList();
                var current = await db.SyncItems.Where(i => i.AccountId == accountId && itemIds.Contains(i.Id))
                                                .ToDictionaryAsync(i => i.Id, ct);

                foreach (var m in req.Mutations)
                {
                    if (done.TryGetValue(m.MutationId, out var prior))          // retry of an applied mutation
                    { results.Add(prior.Deserialize<MutationResult>()!); continue; }

                    current.TryGetValue(m.Id, out var row);
                    MutationResult r;
                    if (row is not null && row.Version != m.BaseVersion)
                    {
                        r = new(m.MutationId, "conflict", null,
                                new SyncRow(row.Id, row.Collection, row.Version, row.Revision, row.Deleted, row.Payload));
                    }
                    else if (row is null && m.BaseVersion != 0)
                    {
                        r = new(m.MutationId, "conflict", null, null);           // edited something the server never had (or purged)
                    }
                    else
                    {
                        rev++;
                        row ??= db.SyncItems.Add(new SyncItem { AccountId = accountId, Id = m.Id, Collection = m.Collection }).Entity;
                        row.Version = m.BaseVersion + 1;
                        row.Revision = rev;
                        row.Deleted = m.Delete;
                        row.Payload = m.Delete ? null : m.Payload;
                        row.UpdatedAt = clock.GetUtcNow();
                        row.UpdatedByDevice = req.DeviceId;
                        current[m.Id] = row;
                        r = new(m.MutationId, "accepted", row.Version, null);
                    }
                    db.SyncMutations.Add(new SyncMutation { AccountId = accountId, MutationId = m.MutationId,
                                                            Result = JsonSerializer.SerializeToDocument(r) });
                    results.Add(r);
                }

                await db.Database.ExecuteSqlAsync(
                    $"update sync_accounts set sync_revision = {rev} where account_id = {accountId}", ct);
                await db.SaveChangesAsync(ct);
                await db.Database.ExecuteSqlAsync($"select pg_notify('sync_account', {accountId.ToString()})", ct);
                await tx.CommitAsync(ct);                                      // NOTIFY is delivered on commit
                newRevision = rev;
            });

            return Results.Ok(new { results, revision = newRevision });
        });
    }
}
```

Why it holds up:
- **Per-account lock** (`for update` on one counter row) gives gap-free revisions without a global bottleneck. Two devices of the same account push one after the other; different accounts never wait.
- **Idempotency** via `sync_mutations`: a client that lost the response re-sends; it gets the same answer and nothing is applied twice. Purge rows older than 30 days.
- **Conflicts are data, not errors:** the response carries the server row so the client can keep a conflict copy ("Edited on Laptop and Desktop") or auto-merge fields it understands.
- **Encrypted payloads** fit as-is: the server checks size and collection, never content. For plaintext JSON, add per-collection validation (JSON schema or typed DTO) before accepting.

### Client loop (any language)
1. On start, on SSE poke, on reconnect and every few minutes: **push** the local outbox (in order, batches of ≤200), then **pull** from the saved cursor until `hasMore = false`. Save the cursor only after the rows are written locally in one local transaction.
2. On `410`: wipe the local mirror (not unsynced outbox entries), pull from 0, then re-push the outbox (expect conflicts, handle as above).
3. Backoff with jitter on 429/5xx; respect `Retry-After`.

### Compaction job

Not run — check before use.
```sql
-- Nightly: drop tombstones older than 90 days and raise the floor so old cursors get 410
with purged as (
  delete from sync_items
  where deleted and updated_at < now() - interval '90 days'
  returning account_id, revision
)
update sync_accounts a
set min_retained_revision = greatest(a.min_retained_revision, p.max_rev)
from (select account_id, max(revision) as max_rev from purged group by account_id) p
where a.account_id = p.account_id;

delete from sync_mutations where created_at < now() - interval '30 days';
```

## A Yjs relay with persistence (TypeScript)

For co-edited documents next to the row sync. The server stores updates and merges them; it never parses the document.

Not run — check before use.
```ts
// npm i yjs hono postgres
import * as Y from "yjs";
import { Hono } from "hono";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!);
// create table doc_updates (doc_id uuid, seq bigserial, update bytea not null, primary key (doc_id, seq));
// create table doc_acl (doc_id uuid, account_id uuid, can_write boolean, primary key (doc_id, account_id));

const app = new Hono<{ Variables: { accountId: string } }>();

async function canAccess(docId: string, accountId: string, write: boolean) {
  const [row] = await sql`select can_write from doc_acl where doc_id = ${docId} and account_id = ${accountId}`;
  return !!row && (!write || row.can_write);
}

// Client sends its Y.encodeStateVector(doc); server replies with the missing updates as one merged update
app.post("/v1/docs/:id/sync", async (c) => {
  const docId = c.req.param("id");
  if (!(await canAccess(docId, c.get("accountId"), false))) return c.body(null, 404);
  const stateVector = new Uint8Array(await c.req.arrayBuffer());
  const rows = await sql`select update from doc_updates where doc_id = ${docId} order by seq`;
  const merged = Y.mergeUpdates(rows.map((r) => r.update as Uint8Array));
  const diff = Y.diffUpdate(merged, stateVector);
  return c.body(diff, 200, { "content-type": "application/octet-stream" });
});

// Client posts a local update (Y.encodeStateAsUpdate since last sync, or the doc 'update' event bytes)
app.put("/v1/docs/:id/updates", async (c) => {
  const docId = c.req.param("id");
  if (!(await canAccess(docId, c.get("accountId"), true))) return c.body(null, 404);
  const update = new Uint8Array(await c.req.arrayBuffer());
  if (update.byteLength > 256 * 1024) return c.body(null, 413);
  try { Y.applyUpdate(new Y.Doc(), update); } catch { return c.body(null, 422); }   // reject garbage cheaply
  await sql`insert into doc_updates (doc_id, update) values (${docId}, ${update})`;
  await sql`select pg_notify('doc_changed', ${docId})`;                              // fan out a poke
  return c.body(null, 204);
});

// Compaction: replace many small updates with one merged update (run when count > 500)
export async function compact(docId: string) {
  await sql.begin(async (tx) => {
    const rows = await tx`select seq, update from doc_updates where doc_id = ${docId} order by seq for update`;
    if (rows.length < 500) return;
    const merged = Y.mergeUpdates(rows.map((r) => r.update as Uint8Array));
    const last = rows[rows.length - 1].seq;
    await tx`delete from doc_updates where doc_id = ${docId} and seq <= ${last}`;
    await tx`insert into doc_updates (doc_id, update) values (${docId}, ${merged})`;
  });
}
```

For live cursors and sub-second co-editing, run a WebSocket relay (Hocuspocus or y-websocket) in front of the same storage instead of HTTP polling.

## Worked example

**Goal (example):** a Windows screenshot tool syncs capture presets across a user's PCs, and the same account syncs end-to-end encrypted notes, both against the own change feed above. Walk one real conflict end to end and write the .NET client loop that never loses a row.

**Step 1 — the scenario.**
1. Laptop and Desktop both hold preset `P` at `version = 4`.
2. Laptop goes offline, user changes the capture delay to 5 s (local outbox: `baseVersion = 4`).
3. Desktop, online, changes the delay to 10 s → server accepts, `version = 5`, `revision = 812`.
4. Laptop reconnects and pushes → server sees `baseVersion 4 ≠ 5` → returns `conflict` with the server row.
5. Laptop's rule for **presets** (plaintext, low-stakes): field-level merge, last local edit wins for the changed field, then re-push with `baseVersion = 5`. Rule for **notes** (encrypted): keep both, show "Edited on two devices — keep Laptop / keep Desktop / keep both".

**Step 2 — the client loop (WPF/.NET 10, local SQLite).** Push outbox first, then pull; write pulled rows and the cursor in one local transaction.

Not run — check before use.
```csharp
public sealed class SyncClient(HttpClient api, SqliteConnection local, ILogger<SyncClient> log)
{
    public async Task SyncOnceAsync(CancellationToken ct)
    {
        await PushOutboxAsync(ct);
        long cursor = await GetCursorAsync(ct);
        while (true)
        {
            using var resp = await api.GetAsync($"/v1/sync/pull?since={cursor}&limit=500", ct);
            if (resp.StatusCode == HttpStatusCode.Gone) { await ResetMirrorAsync(ct); cursor = 0; continue; }   // 410: full resync
            resp.EnsureSuccessStatusCode();
            var page = (await resp.Content.ReadFromJsonAsync<PullPage>(ct))!;

            await using var tx = (SqliteTransaction)await local.BeginTransactionAsync(ct);
            foreach (var row in page.Rows)
            {
                if (await HasPendingLocalEditAsync(row.Id, tx, ct)) continue;      // outbox wins until its push resolves
                await UpsertMirrorAsync(row, tx, ct);
            }
            await SetCursorAsync(page.Next, tx, ct);                               // same transaction as the rows
            await tx.CommitAsync(ct);

            cursor = page.Next;
            if (!page.HasMore) break;
        }
    }

    async Task PushOutboxAsync(CancellationToken ct)
    {
        foreach (var batch in (await ReadOutboxAsync(ct)).Chunk(200))
        {
            using var resp = await api.PostAsJsonAsync("/v1/sync/push", new PushRequest(DeviceId, batch), ct);
            if ((int)resp.StatusCode is 429 or >= 500) { await BackoffAsync(resp, ct); return; }   // try again later; outbox kept
            resp.EnsureSuccessStatusCode();
            var body = (await resp.Content.ReadFromJsonAsync<PushResponse>(ct))!;
            foreach (var r in body.Results)
            {
                if (r.Status == "accepted") await RemoveFromOutboxAsync(r.MutationId, r.Version!.Value, ct);
                else await ResolveConflictAsync(r, ct);   // presets: merge + re-queue with new baseVersion; notes: conflict copy
            }
        }
    }
    // ReadOutboxAsync, UpsertMirrorAsync, ResolveConflictAsync etc.: plain Microsoft.Data.Sqlite commands
}
public sealed record PullPage(List<SyncRow> Rows, long Next, bool HasMore);
public sealed record PushResponse(List<MutationResult> Results, long Revision);
```

**Step 3 — the poke.** The app keeps one SSE connection to `/v1/sync/events`; on `poke` it calls `SyncOnceAsync` (debounced 500 ms). Without SSE (corporate proxy), it polls every 5 minutes. Server side, a `BackgroundService` `LISTEN`s on `sync_account` and fans out to connected SSE clients for that account ([[API Styles and Realtime]]).

**Step 4 — the restore case.** After a server restore (see [[Backups and Disaster Recovery]]), the server bumps `min_retained_revision` above every issued cursor. Clients get `410`, reset the mirror (not the outbox), pull from 0 and re-push anything newer, which turns into ordinary conflicts or accepts.

**Step 5 — load sanity.** 2,000 users × 3 devices × a sync every 5 minutes ≈ 20 pull requests/second at peak, each an index range scan on `(account_id, revision)` returning zero rows most of the time. One small VPS handles that; return `304`-style empty pages cheaply and never cache them at the CDN (per-user data).

**Step 6 — test the invariants** (xUnit + Testcontainers): replaying the same push twice changes nothing; two concurrent pushes to one item yield exactly one accept and one conflict; a cursor below `min_retained_revision` gets 410; pull pages never skip a revision.

## Pitfalls

| Mistake | Fix |
|---|---|
| Using timestamps as the sync cursor | Clock skew and same-millisecond writes lose rows. Use a per-account revision counter (or Postgres `xid8`/LSN with care) |
| Global sequence for revisions with concurrent transactions | Commits can land out of sequence order → a reader skips a row. Per-account locked counter avoids it |
| Saving the cursor before writing pulled rows | Crash = rows skipped forever. One local transaction for rows + cursor |
| No tombstones | Deletes never reach offline devices. Keep tombstones; compact later with a 410 floor |
| Trusting the sync engine's write path for rules | PowerSync/Electric writes go through your API; validate there exactly like REST |
| Electric exposed without a proxy | Anyone can request any shape. Proxy forces the `where` from the token |
| Sync partition column encrypted | Engine can't route rows. Keep `account_id`/`org_id` plaintext; encrypt payload |
| CRDT for money, licences or quotas | CRDTs accept any valid update. Keep rule-bound data in validated rows |
| Unbounded update logs | Compact CRDT updates and tombstones on a schedule |
| Building on Electric Cloud or new Replicache work in 2026 | Self-host Electric or pick PowerSync/Zero; Replicache only for existing apps |
| Last-writer-wins silently losing edits | Return conflicts with the server row; show a conflict copy for user content |

## Checklist
- [ ] Partition key (account/org) on every synced row, plaintext, indexed with revision.
- [ ] Client-generated UUIDv7 IDs; mutation IDs for idempotency.
- [ ] Push validates collection, size, ownership and (if plaintext) schema.
- [ ] Conflicts return the server row; client UI for conflict copies.
- [ ] Pull is paged, ordered by revision; cursor saved atomically on the client.
- [ ] Tombstones + compaction + `410` full-resync path tested.
- [ ] Poke channel (SSE) and periodic pull as fallback.
- [ ] Rate limits on push/pull ([[Caching and Scaling Just Enough]]).
- [ ] Backups include the sync tables; restore drill forces clients to resync ([[Backups and Disaster Recovery]]).
- [ ] If using an engine: replication slot monitored (a stuck slot fills the disk), JWT keys rotated, self-host plan written.

## Quick reference

| Need | Command / setting |
|---|---|
| Postgres logical replication on | `wal_level = logical`, then restart; `create publication powersync for table items, settings;` (names per engine docs) |
| Watch replication slots | `select slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) from pg_replication_slots;` |
| Drop a dead slot (frees WAL) | `select pg_drop_replication_slot('slot_name');` |
| Yjs merge / diff | `Y.mergeUpdates(updates)`, `Y.diffUpdate(update, stateVector)`, `Y.encodeStateVector(doc)` |
| Automerge save/load | `Automerge.save(doc)`, `Automerge.load(bytes)`, `automerge-repo` for sync |
| Loro snapshot | `doc.export({ mode: "snapshot" })`, `doc.import(bytes)` |

## FAQ

**Should I use PowerSync for a WPF app?** Only if its .NET SDK is production-ready when you start (**unverified**; it was reported as alpha). Otherwise the own change feed is a few hundred lines of C# you fully understand, and it works with encrypted payloads.

**What does sync cost to host?** For the own change feed, nothing beyond the API and Postgres you already run. PowerSync Cloud and similar have free tiers and paid plans by usage (**unverified** current prices); self-hosting adds a service and storage to run and back up.

**How big can a user's data get?** Keep per-item payloads small (64 KB cap above) and per-user totals reasonable (for example 50 MB); put attachments in R2 via presigned URLs ([[File Storage and CDNs]]). Large blobs in sync tables make every full resync slow.

**Does logical replication affect backups?** A stuck replication slot keeps WAL forever and fills the disk. Monitor `pg_replication_slots` and alert on retained WAL size. The own change feed needs no slots.

**How do I delete a user's synced data for GDPR?** Delete their `sync_items`, `sync_mutations` and `sync_accounts` rows in the purge job; tombstones aren't needed because no other user receives them. See [[GDPR and Data Protection for Small Apps]].

**Can the server merge encrypted items?** No, by design. Conflicts return to the client, which decrypts both versions locally and asks the user or applies a rule.

**Is last-writer-wins ever fine?** For device-local preferences (window size, last tab) and low-stakes settings, yes. For anything the user typed and would miss, return conflicts and keep copies.

**How do I scale past one Postgres?** Shard by `account_id` (every query already filters on it), the same idea as Notion sharding by workspace. Most solo products never need to.

## What great looks like

| Area | Acceptance check |
|---|---|
| No lost writes | Randomised test: 3 simulated devices, random offline periods, 1,000 mutations; at the end every device's state equals the server's, and every user edit is either applied or present as a conflict copy |
| Idempotency | Replaying a whole push batch returns the same results and changes nothing |
| Cursor safety | Kill the client between "write rows" and "save cursor" → after restart, no row missing (atomic local transaction) |
| Ordering | Concurrent pushes from two devices never produce a pull that skips a revision (test with parallel transactions) |
| Authorisation | Pushing a row with another account's ID, or pulling with another account's cursor, returns 404/403 and changes nothing |
| Limits | Payload size, batch size and per-account total enforced with clear errors |
| Compaction | Device with a cursor older than the compaction floor gets `410` and completes a full resync |
| Observability | Metrics: push/pull rate, conflict rate, batch sizes, oldest active cursor age, replication-slot lag (if an engine is used) |
| Deletion | Account deletion removes all sync rows and blobs; a deleted account's devices get 401 and wipe local data on next contact (client behaviour documented) |

## The push endpoint in TypeScript

Same design as the C# endpoint, for a Hono/Fastify backend. Run the whole batch in one transaction with the account counter locked.

Not run — check before use.
```ts
import postgres from "postgres";
import { z } from "zod";
const sql = postgres(process.env.DATABASE_URL!, { max: 10 });

const Mutation = z.object({
  mutationId: z.string().uuid(),
  id: z.string().uuid(),                     // client-generated UUIDv7
  collection: z.enum(["notes", "presets"]),
  baseVersion: z.number().int().min(0),      // 0 = create
  deleted: z.boolean().default(false),
  payload: z.string().max(64 * 1024),        // opaque (possibly encrypted) base64 or JSON string
}).strict();
const PushBody = z.object({ deviceId: z.string().uuid(), mutations: z.array(Mutation).max(200) }).strict();

app.post("/v1/sync/push", requireUser, async (c) => {
  const accountId = c.get("user").id;
  const body = PushBody.parse(await c.req.json());
  const results = await sql.begin(async (tx) => {
    const [acct] = await tx`select sync_revision from sync_accounts where account_id = ${accountId} for update`;
    let rev: bigint = BigInt(acct.sync_revision);
    const out = [];
    for (const m of body.mutations) {
      const seen = await tx`select result from sync_mutations where account_id = ${accountId} and mutation_id = ${m.mutationId}`;
      if (seen.length) { out.push(seen[0].result); continue; }                         // idempotent replay
      const [cur] = await tx`select version, deleted, payload, revision from sync_items
                             where account_id = ${accountId} and id = ${m.id} for update`;
      let result;
      if ((cur?.version ?? 0) !== m.baseVersion) {
        result = { mutationId: m.mutationId, status: "conflict", server: cur ?? null };
      } else {
        rev += 1n;
        await tx`insert into sync_items (account_id, id, collection, version, revision, deleted, payload, updated_by_device)
                 values (${accountId}, ${m.id}, ${m.collection}, ${m.baseVersion + 1}, ${rev.toString()}, ${m.deleted}, ${m.payload}, ${body.deviceId})
                 on conflict (account_id, id) do update set version = excluded.version, revision = excluded.revision,
                   deleted = excluded.deleted, payload = excluded.payload, updated_by_device = excluded.updated_by_device`;
        result = { mutationId: m.mutationId, status: "accepted", version: m.baseVersion + 1, revision: rev.toString() };
      }
      await tx`insert into sync_mutations (account_id, mutation_id, result) values (${accountId}, ${m.mutationId}, ${tx.json(result)})`;
      out.push(result);
    }
    await tx`update sync_accounts set sync_revision = ${rev.toString()} where account_id = ${accountId}`;
    await tx`select pg_notify('sync_account', ${accountId})`;                           // delivered on commit
    return out;
  });
  return c.json({ results });
});
```

Revisions are `bigint` in Postgres; keep them as strings or `BigInt` in JavaScript to avoid precision loss past 2^53.

## Second worked example — mobile journaling app (Expo) with photo attachments

**Situation (example):** an Expo/React Native journal works fully offline; entries sync across phone and tablet; photos can be large. Entries are end-to-end encrypted.

1. **Local store:** SQLite on device (expo-sqlite) with the same columns as the server's `sync_items` plus a local `outbox` table.
2. **Choice of engine:** the own change feed (encrypted payloads rule out server-side merging; most engines expect plaintext rows for partitioning rules beyond `account_id`). PowerSync is a candidate if entries were plaintext and its React Native SDK fits (check its current docs).
3. **Photos:** never in sync rows. The client encrypts the photo, requests a presigned PUT for `blobs/{account}/{uuid}`, uploads, then pushes an entry whose encrypted payload references the blob ID. Pull side downloads blobs lazily on view. Orphaned blobs (uploaded but never referenced after 7 days) are deleted by a job. See [[File Storage and CDNs]].
4. **Background sync:** mobile OSes limit background execution; sync on app open, on network regain and via silent push "pokes" where allowed. Don't promise realtime background sync.
5. **Conflicts:** journal entries are rarely edited on two devices at once; when it happens, keep both versions ("Edited on two devices") — never silently drop text.
6. **Deletion and export:** in-app export produces a decrypted archive locally; account deletion on the server removes rows and blobs; the app wipes its local copy on the next 401.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `updated_at > lastSync` timestamp cursors | Per-account revision counter |
| Server-generated IDs for offline-created rows | Client-generated UUIDv7 |
| No idempotency on push → duplicates after flaky networks | `mutationId` table |
| Silent last-writer-wins on user-authored content | Conflict response + conflict copies |
| Syncing large blobs inline | Object storage + references |
| Choosing a CRDT for everything | Rows for records; CRDTs only for collaborative documents |
| Using Firebase/Firestore offline cache as "sync" for encrypted data | Encrypted payloads in your own feed; Firestore can't enforce versioned conflicts the same way |
| No full-resync path | `410 Gone` floor + client reset |

## More FAQ

**Can a Discord bot dashboard or a game use this pattern?** Rarely needed: dashboards are online-only. Games with offline single-player saves benefit from a simpler "save slot with version + conflict prompt" design; see [[Game Backends beyond Roblox]].

**How often should clients pull without pokes?** On app focus, on network regain, and every 1–5 minutes while active; back off when idle.

## Unverified / changes fast
- Expo SQLite API names and background-task limits in current Expo SDKs.
- PowerSync .NET SDK status, self-host storage options and Sync Streams syntax: check the PowerSync docs and changelog before building.
- Electric Cloud's actual shutdown date (no end date found 2026-11).
- Zero React Native support and the exact latest 1.x version.
- Community .NET bindings for Automerge/Loro (names and maturity **unverified**).
- Download/benchmark numbers for CRDT libraries come from blogs; not used here for that reason.
- PowerSync Cloud pricing tiers (not checked this pass).

## Real-world references
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — logical clocks, vector clocks, CRDT basics, operational transform vs CRDT.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Notion's block model and workspace sharding; Figma's Postgres scaling; Supabase Realtime on Postgres.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how editors and password managers structure local-first data.
- [[Reference Repos - Security and Password Apps]] — Bitwarden's sync endpoints: a real-world feed of encrypted items.
- Ink & Switch, "Local-first software" — https://www.inkandswitch.com/local-first/
- PowerSync docs — https://docs.powersync.com/
- Yjs docs — https://docs.yjs.dev/

## Sources
- https://electric.ax/blog/2026/08/11/electric-joining-databricks — Electric joining Databricks, Electric Cloud winding down, open-source projects continue (2026-11).
- https://docs.powersync.com/migration-guides/electric — "Electric provides read-path sync only"; migration path (2026-11).
- https://powersync.com/blog/powersync-changelog-march-2026 — Sync Streams production-ready, Sync Rules legacy, CLI migrate command (2026-11, via search summary).
- https://zero.rocicorp.dev/docs/release-notes/1.0 and https://zero.rocicorp.dev/docs/status — Zero 1.0 stable, GA, 2026 wishes (2026-11).
- https://infoq.com/news/2026/06/zero-version-1 — Zero 1.0 coverage (2026-11).
- https://replicache.dev/ — maintenance mode, open-sourced, free (2026-11).
- https://automerge.org/blog/automerge-3/ — 10x+ memory reduction (2026-11).
- https://loro.dev/docs — Loro features incl. movable tree (2026-11).

## Related
- [[Node and TypeScript APIs with Hono and Fastify]] · [[File Storage and CDNs]] · [[Game Backends beyond Roblox]]
- [[Offline-first and Sync]] — client side, conflict strategies, local SQLite outbox.
- [[API Styles and Realtime]] — SSE pokes and LISTEN/NOTIFY fan-out.
- [[Schema Design Indexes and Migrations]] — sync tables and indexes.
- [[Password Manager Architecture]] · [[Local Data Storage and Encryption]]
- [[Multi-Tenant and Team Accounts]] — org-scoped sync partitions.
- [[Backend & Data MOC]]
