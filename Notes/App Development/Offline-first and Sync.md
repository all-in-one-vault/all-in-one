---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, offline-sync]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Making a mobile app work offline and sync across devices: five offline levels, conflict strategies, a complete local SQLite + outbox + pull-cursor pattern for Expo and Supabase with triggers and backoff, cached reads with TanStack Query, sync engines (PowerSync, ElectricSQL, Zero, Firestore, CloudKit), testing and pitfalls."
use-when: ["deciding how much offline support an app needs", "implementing sync between a local SQLite database and Supabase", "choosing a sync engine or local-first database", "handling conflicts when the same item is edited on two devices", "testing sync under bad network conditions"]
stack: [expo, react-native, expo-sqlite, supabase, postgres, tanstack-query, powersync, firestore, swiftdata, room]
level: advanced
verified: 2026-11-28
---

# Offline-first and Sync

> [!summary] TL;DR
> - **Pick a level up front.** Most solo apps should aim for **level 2**: local writes + an outbox + a pull cursor. Use a sync engine (level 3) when data *is* the product or users have many devices.
> - **Four rules make sync boring:** server-assigned `updated_at`, client-generated UUIDs, soft deletes (tombstones), idempotent upserts.
> - **Conflicts:** last-write-wins per row is fine for one user's own devices; use per-item versions with "keep both" for high-value data (journal entries, password-vault items).
> - **Never trust device clocks.** Re-read a small overlap window when pulling, or use a server sequence number.
> - **Sync on foreground, reconnect, after writes and on a timer while open.** Don't promise background sync on iOS.
> - **Wipe the local DB and outbox on sign-out.**

## Use this note when
- Your app must work on a plane, in a basement, or across a phone and a PC.
- **Read instead:** [[Backend Services and Auth]] for backend setup and RLS; [[Cross-platform Companion Apps]] for live device-to-device links; [[Local Data Storage and Encryption]] for encrypting local data on desktop; [[Password Manager Architecture]] and [[Vault Formats and Import-Export]] for vault sync; [[Databases SQL Engines and NoSQL]] for engine choice.

## Pick your level

| Level | What works offline | Effort | Good for |
|---|---|---|---|
| **0. Online-only** | Nothing (error screen) | None | Apps that are useless offline anyway |
| **1. Cached reads** | Last-seen data, read-only | Low: persist the TanStack Query cache | Dashboards, status apps |
| **2. Optimistic writes + outbox** | Reads and writes; writes queue until online | Medium (this note's DIY pattern) | Notes, trackers, gaming planners |
| **3. Local-first database + sync engine** | Everything; the local DB is the source of truth for the UI | Medium–high, but the engine does the hard parts | Collaborative or data-heavy apps, many devices |
| **4. CRDT documents** | Concurrent editing that merges automatically | High | Shared text/whiteboards (Yjs, Automerge) |

Most solo-dev apps should aim for **level 2**, or level 3 with an off-the-shelf engine if data is central to the product.

## Decision guide

| Situation | Approach |
|---|---|
| Read-mostly app (server status, patch notes) | Level 1: persisted query cache |
| One user, their own devices, simple records | Level 2 with LWW per row |
| Settings / preferences | LWW per field |
| Money, credits, entitlements | Server authority; never offline writes |
| Workout sets, logs, history | Append-only events |
| High-value or encrypted items (journal entries, password-vault items) | Per-item version + "keep both" on conflict; encrypted blobs only for end-to-end encrypted apps |
| Shared lists between users | Level 3 engine (PowerSync, Zero) or Convex |
| Real-time co-editing text | CRDT (Yjs, Automerge) |
| iOS-only, Apple users | SwiftData + CloudKit sync |
| Firebase already | Firestore offline persistence |

## Conflict strategies

| Strategy | How it works | Use when | Risk |
|---|---|---|---|
| **Last write wins (LWW)** per row | Newest `updated_at` (server-assigned) wins | Single-user data across own devices | Silent loss of a concurrent edit |
| **LWW per field** | Merge fields; newest value per field wins | Settings, forms | Odd combinations of fields |
| **Server authority** | Server validates and may reject; client rolls back | Money, inventory, entitlements | Needs good error UX |
| **Append-only events** | Never update, only add events; state is derived | Logs, history, workout sets | Storage grows; needs compaction |
| **CRDT** | Data types that merge mathematically | Real-time co-editing | Complexity, larger payloads |
| **Ask the user** | Keep both versions and show a conflict screen | Rare, high-value edits (long notes, journal entries, vault items) | Annoying if frequent |

For data people can't recreate (a journal entry, a long note, a stored credential), prefer per-item versions with "keep both" on conflict, because silently losing it is unacceptable (for the encrypted case see [[Password Manager Architecture]]).

### Detecting conflicts with a version number

Not run — check before use.
```sql
-- each row carries a version; an update only succeeds if the client saw the latest version
alter table public.notes add column version int not null default 1;

create or replace function public.update_note_if_current(p_id uuid, p_body text, p_base_version int)
returns table (ok boolean, current_version int) language plpgsql security invoker as $$
begin
  update public.notes set body = p_body, version = version + 1
   where id = p_id and version = p_base_version and user_id = (select auth.uid());
  if found then
    return query select true, p_base_version + 1;
  else
    return query select false, (select n.version from public.notes n where n.id = p_id);
  end if;
end $$;
-- On ok = false: pull the server row, keep the local edit as a copy ("Conflict: edited on another device").
```

## Level 1: persisted cached reads (TanStack Query)

Not run — check before use.
```tsx
// app/_layout.tsx (fragment)
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: 1000 * 60 * 60 * 24, staleTime: 1000 * 60 } }, // keep 24 h
});
const persister = createAsyncStoragePersister({ storage: AsyncStorage });

export default function RootLayout() {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 }}>
      {/* ... */}
    </PersistQueryClientProvider>
  );
}
```

Don't persist sensitive data in AsyncStorage (it isn't encrypted). Pair with `onlineManager` from TanStack Query and NetInfo so queries pause offline.

## Level 2, the DIY pattern: local SQLite + outbox + pull cursor

```mermaid
sequenceDiagram
    participant UI
    participant L as Local SQLite
    participant O as Outbox table
    participant S as Server (Supabase + RLS)
    UI->>L: write note (client UUID)
    UI->>O: enqueue upsert(note)
    Note over UI,L: UI updates instantly from local DB
    loop when online (app foreground, connectivity change, timer)
        O->>S: push queued ops in order
        S-->>O: ok -> delete from outbox
        L->>S: pull rows where updated_at > cursor (minus overlap)
        S-->>L: changed rows (incl. soft-deleted)
        L->>L: upsert by id, keep server version, advance cursor
    end
```

### Server side (Postgres)

Not run — check before use.
```sql
-- server assigns updated_at, so client clocks don't matter
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger notes_touch
before insert or update on public.notes
for each row execute function public.touch_updated_at();

-- for pulls: index on (user_id, updated_at)
create index notes_user_updated_idx on public.notes (user_id, updated_at);
```

Deletes are soft (`deleted_at = now()`), so other devices learn about them on their next pull. A nightly job can hard-delete rows soft-deleted more than, say, 30 days ago:

Not run — check before use.
```sql
-- Supabase pg_cron: purge old tombstones nightly at 03:00 UTC
select cron.schedule('purge-tombstones', '0 3 * * *',
  $$ delete from public.notes where deleted_at < now() - interval '30 days' $$);
```

A device offline longer than the purge window may miss a deletion; on reconnect after more than 30 days, do a full re-sync instead of an incremental pull.

### Client side (Expo + `expo-sqlite`)

Not run — check before use.
```ts
// src/sync/db.ts (expo-sqlite async API; check the docs for your SDK version)
import * as SQLite from "expo-sqlite";

let _db: SQLite.SQLiteDatabase | null = null;
export async function getDb() {            // lazy: avoids top-level await in the RN bundle
  if (_db) return _db;
  const db = await SQLite.openDatabaseAsync("app.db");
  await db.execAsync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY, body TEXT NOT NULL, updated_at TEXT, deleted_at TEXT, dirty INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS outbox (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, op TEXT NOT NULL, payload TEXT NOT NULL, attempts INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS sync_state (key TEXT PRIMARY KEY, value TEXT);
  `);
  _db = db;
  return db;
}

// write path: local first, then queue
export async function saveNote(id: string, body: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("INSERT OR REPLACE INTO notes (id, body, dirty) VALUES (?, ?, 1)", [id, body]);
    await db.runAsync("INSERT INTO outbox (op, payload) VALUES ('upsert_note', ?)", [JSON.stringify({ id, body })]);
  });
}

// delete path: tombstone locally, queue the soft delete
export async function deleteNote(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("UPDATE notes SET deleted_at = ?, dirty = 1 WHERE id = ?", [new Date().toISOString(), id]);
    await db.runAsync("INSERT INTO outbox (op, payload) VALUES ('delete_note', ?)", [JSON.stringify({ id })]);
  });
}
```

Not run — check before use.
```ts
// src/sync/sync.ts
import { supabase } from "@/api/supabase";
import { getDb } from "./db";

const OVERLAP_MS = 5_000; // re-read a few seconds to cover in-flight transactions

export async function syncOnce() {
  const db = await getDb();
  // 1. push, oldest first; stop on the first failure to keep order
  const ops = await db.getAllAsync<{ seq: number; op: string; payload: string }>(
    "SELECT seq, op, payload FROM outbox ORDER BY seq LIMIT 100");
  for (const o of ops) {
    const p = JSON.parse(o.payload);
    const { error } = o.op === "delete_note"
      ? await supabase.from("notes").update({ deleted_at: new Date().toISOString() }).eq("id", p.id)
      : await supabase.from("notes").upsert({ id: p.id, body: p.body });   // user_id defaulted server-side
    if (error) {
      await db.runAsync("UPDATE outbox SET attempts = attempts + 1 WHERE seq = ?", [o.seq]);
      return;                         // retry later with backoff
    }
    await db.runAsync("DELETE FROM outbox WHERE seq = ?", [o.seq]);
  }

  // 2. pull changes since the cursor
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM sync_state WHERE key = 'notes_cursor'");
  const since = new Date(new Date(row?.value ?? 0).getTime() - OVERLAP_MS).toISOString();
  const { data, error } = await supabase
    .from("notes").select("id, body, updated_at, deleted_at")
    .gt("updated_at", since).order("updated_at").limit(500);
  if (error || !data) return;

  await db.withTransactionAsync(async () => {
    for (const n of data) {
      // skip rows with pending local edits: the outbox will push them and the next pull returns the result
      await db.runAsync(
        `INSERT INTO notes (id, body, updated_at, deleted_at, dirty) VALUES (?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at, dirty = 0
         WHERE notes.dirty = 0`,
        [n.id, n.body, n.updated_at, n.deleted_at]);
    }
    const last = data.at(-1)?.updated_at;
    if (last) await db.runAsync("INSERT OR REPLACE INTO sync_state (key, value) VALUES ('notes_cursor', ?)", [last]);
  });
  // If data.length === 500, call syncOnce() again to fetch the next page.
}
```

For `user_id` to be filled without the client sending it, give the column a default of `auth.uid()` (`user_id uuid not null default auth.uid()`). The RLS `with check` policy still ensures it matches the caller. A full implementation also clears `dirty` once a row's outbox entries are gone:

Not run — check before use.
```sql
-- run after a successful push (local SQLite)
UPDATE notes SET dirty = 0
 WHERE dirty = 1 AND id NOT IN (SELECT json_extract(payload, '$.id') FROM outbox);
```

### When to run sync

Not run — check before use.
```ts
// src/sync/useSync.ts
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { syncOnce } from "./sync";

let running = false;
let failures = 0;
export async function requestSync() {
  if (running) return;                                // one sync at a time
  running = true;
  try { await syncOnce(); failures = 0; }
  catch { failures++; }
  finally { running = false; }
}

export function useSync() {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    requestSync();
    const appSub = AppState.addEventListener("change", (s) => { if (s === "active") requestSync(); });
    const netUnsub = NetInfo.addEventListener((s) => { if (s.isConnected) requestSync(); });
    // backoff: 30 s normally, up to 5 min after repeated failures
    timer.current = setInterval(() => requestSync(), Math.min(30_000 * 2 ** failures, 300_000));
    return () => { appSub.remove(); netUnsub(); if (timer.current) clearInterval(timer.current); };
  }, []);
}
// Also call requestSync() (debounced ~1 s) after each local write.
```

## Sync engines and local-first databases

| Tool | Model | React Native | Notes |
|---|---|---|---|
| **PowerSync** | Postgres (incl. Supabase) → client SQLite, writes via your backend | Official SDK (per a 2026 comparison) | Self-hostable. Good fit with Supabase; sync rules decide which rows each user gets |
| **ElectricSQL** | Postgres read-path sync ("shapes") | Community support | Writes go through your own API |
| **Replicache / Zero** | Client cache + server mutators | Replicache is browser-only (uses IndexedDB/BroadcastChannel) | Zero is its successor; RN status not checked |
| **InstantDB, Triplit** | Hosted or self-hosted realtime DB with offline | Check each | Listed among 2026 recommendations |
| **Convex** | Online-first reactive DB with optimistic updates | Yes | Not a full offline-first store |
| **Firestore** | Built-in offline persistence on mobile SDKs | Yes (native SDKs) | Easiest "it just works" offline, at Firestore's pricing |
| **WatermelonDB / Legend State / TinyBase** | Local DB/state with sync adapters | Yes | You write the backend sync endpoints |
| **SwiftData + CloudKit** | Apple-native; `ModelConfiguration(cloudKitDatabase: .automatic)` | No (iOS/macOS only) | Free for users' private data; Apple devices only |
| **Room + WorkManager** (Android) | Local DB + scheduled sync jobs | No (native Android) | You write the server API |
| **drift** (Flutter) | Typed SQLite with streams | Flutter | Pair with PowerSync's Flutter SDK or your own sync |

Most comparisons here are vendor-adjacent or SEO blogs, so prototype before committing. Expo SDK 58 removed libSQL support from `expo-sqlite` (`syncLibSQL()`), so don't build on that path.

## Files and large blobs

- Don't sync blobs through the row-sync path. Store files in object storage (Supabase Storage) and sync only a row with the path and a content hash.
- Queue uploads separately, with resumable uploads for large files.
- Keep a local cache with a size limit and evict old files.

## Testing sync

| Test | How |
|---|---|
| Offline create/edit/delete | Airplane mode, make changes, kill the app, reopen, go online |
| Two devices, same item | Edit on both while offline, reconnect both; check the conflict rule |
| Flaky network | Android emulator network throttling, iOS Network Link Conditioner, or a proxy that drops requests |
| Clock skew | Set the device clock a day wrong; ordering must not change |
| Schema upgrade | Install the old build, create data, upgrade, sync |
| Large backlog | Seed 2,000 outbox items; check paging and battery |
| Sign-out | Sign out, sign in as another user; no old data visible |

Unit-test the merge logic as pure functions (input: local row, server row → output) so it doesn't need a network.

A merge function in that style (per-field LWW for settings-like rows):

Not run — check before use.

```ts
// src/sync/merge.ts — pure, easy to unit-test
export type FieldClock = Record<string, string>;            // field -> server timestamp of last change
export type Row = { id: string; values: Record<string, unknown>; clock: FieldClock };

export function mergePerField(local: Row, server: Row): Row {
  const values: Record<string, unknown> = { ...local.values };
  const clock: FieldClock = { ...local.clock };
  for (const [field, serverTs] of Object.entries(server.clock)) {
    const localTs = local.clock[field];
    if (!localTs || serverTs > localTs) {                    // ISO strings compare correctly
      values[field] = server.values[field];
      clock[field] = serverTs;
    }
  }
  return { id: local.id, values, clock };
}
```

## Worked example

**Goal:** timer presets for an example Windows focus-timer tray app (name, work minutes, break minutes, end sound) editable on the phone when the PC is off, and picked up by the Windows app when it next runs. One user, own devices → **level 2, LWW per field**, via Supabase.

**Step 1 — table.** Use the migration template from [[Full-stack Starter Template for a Solo Dev]] with columns `name text`, `work_minutes int check (work_minutes between 5 and 180)`, `break_minutes int`, `sound text`, plus `field_clock jsonb not null default '{}'` that a trigger fills with `now()` for each changed column. RLS: own rows only.

**Step 2 — phone.** The `saveNote` / `syncOnce` pattern above, with `presets` instead of `notes`. Edits write the changed fields only into the outbox payload (`{ id, work_minutes: 50 }`), so a break-length change on the PC and a work-length change on the phone both survive.

**Step 3 — desktop (.NET) pull.** The tray app pulls on start and every 5 minutes while signed in, using PostgREST over `HttpClient` with the user's access token (refreshed via Supabase Auth; store the refresh token in Credential Manager).

Not run — check before use.

```csharp
// desktop/src/FocusTimer.Sync/PresetSync.cs
using System.Net.Http.Headers;
using System.Net.Http.Json;

public sealed record PresetRow(Guid id, string name, int work_minutes, int break_minutes, string sound,
                                DateTimeOffset updated_at, DateTimeOffset? deleted_at);

public sealed class PresetSync(HttpClient http, ISessionProvider session, ILocalPresets local)
{
    private static readonly TimeSpan Overlap = TimeSpan.FromSeconds(5);

    public async Task PullAsync(CancellationToken ct)
    {
        var since = (local.Cursor - Overlap).ToUniversalTime().ToString("O");
        var url = $"rest/v1/presets?select=id,name,work_minutes,break_minutes,sound,updated_at,deleted_at" +
                  $"&updated_at=gt.{Uri.EscapeDataString(since)}&order=updated_at.asc&limit=500";
        using var req = new HttpRequestMessage(HttpMethod.Get, url);
        req.Headers.Add("apikey", session.PublishableKey);                  // public key, RLS protects data
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", await session.GetAccessTokenAsync(ct));
        using var res = await http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        var rows = await res.Content.ReadFromJsonAsync<List<PresetRow>>(cancellationToken: ct) ?? [];
        foreach (var r in rows)
        {
            if (r.deleted_at is not null) local.Delete(r.id);
            else if (!local.HasPendingEdit(r.id)) local.Upsert(r);         // same "skip dirty rows" rule as the phone
        }
        if (rows.Count > 0) local.Cursor = rows[^1].updated_at;
        if (rows.Count == 500) await PullAsync(ct);                          // next page
    }
}
```

`http.BaseAddress` is the Supabase project URL. Pushes from the desktop use `POST rest/v1/presets` with `Prefer: resolution=merge-duplicates` for upserts.

**Step 4 — apply safely.** The desktop never changes a preset while a session using it is running; it queues the change and applies it when the next session starts, so a phone edit doesn't reset a timer mid-session.

**Step 5 — test the nasty cases.** Edit work minutes on the phone offline and break minutes on the PC offline → reconnect both → both changes present. Delete on the phone while the PC is off for 40 days (past the 30-day tombstone purge) → PC does a full re-sync on reconnect. Set the PC clock a day ahead → ordering unchanged because the server stamps times.

## What great looks like (offline acceptance bar)

- [ ] **Airplane-mode test passes:** create, edit, delete and search work offline; restart the app offline and everything is still there.
- [ ] **No infinite spinners:** every screen renders from local data first; network refresh happens in the background.
- [ ] **Honest sync status:** a subtle indicator ("Saved on this phone · will sync", "Synced 2 min ago", "Sync problem — tap for details"); pending items show a small badge.
- [ ] **No silent data loss:** concurrent edits follow the documented conflict rule; high-value items keep both versions and show a conflict screen.
- [ ] **Bounded work:** pulls are paged; the outbox processes in batches; a 2,000-item backlog syncs without freezing the UI or draining the battery.
- [ ] **Resilient to bad input:** a poison operation moves to a failed table after N attempts and is visible to the user, instead of blocking the queue.
- [ ] **Sign-out and account switch** leave no previous-user data on the device.
- [ ] **Schema upgrades** are tested from the previous store version with a full outbox.

## Sync UX patterns

| Situation | UI | Copy example |
|---|---|---|
| Offline, nothing pending | Small grey cloud-off icon in the header | (icon only; label for screen readers: "Offline") |
| Offline, edits pending | Badge on the item, header text | "3 changes saved on this phone" |
| Syncing | Subtle progress in the header, never a blocking modal | "Syncing…" |
| Synced | Fades away after 2 s; timestamp in Settings | "Synced just now" |
| Failed op | Inline banner with action | "One change couldn't sync. Review" |
| Conflict (keep both) | Duplicate item marked "Conflict copy" with both versions side by side | "Edited on two devices. Keep which?" |
| Long offline (> purge window) | Full re-sync with progress | "Updating your data — this may take a minute" |

Use the same pattern for every list so users learn it once. See [[Component State Matrix]] for the full state set (loading, empty, error, offline, pending).

## Reactive reads from SQLite (Expo)

Make the UI read from SQLite and re-render when rows change, so the sync loop and the UI never fight.

Not run — check before use. Drizzle's `useLiveQuery` for `expo-sqlite` requires opening the database with change listeners enabled (general knowledge; check drizzle-orm docs for your version).

```ts
// src/data/client.ts
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  body: text("body").notNull(),
  updatedAt: text("updated_at"),
  deletedAt: text("deleted_at"),
  dirty: integer("dirty").default(0),
});

const expoDb = openDatabaseSync("app.db", { enableChangeListener: true });
export const db = drizzle(expoDb);
```

```tsx
// app/(tabs)/index.tsx
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { isNull, desc } from "drizzle-orm";
import { db, notes } from "@/data/client";

export default function NotesList() {
  const { data } = useLiveQuery(
    db.select().from(notes).where(isNull(notes.deletedAt)).orderBy(desc(notes.updatedAt)),
  );
  return <NotesFlashList data={data ?? []} />;   // re-renders when sync writes rows
}
declare function NotesFlashList(p: { data: unknown[] }): JSX.Element;
```

## Flutter: drift + outbox

Not run — check before use.

```dart
// lib/data/db.dart — drift tables mirror the Expo pattern
import 'dart:convert';
import 'package:drift/drift.dart';

part 'db.g.dart';

class Notes extends Table {
  TextColumn get id => text()();
  TextColumn get body => text()();
  DateTimeColumn get updatedAt => dateTime().nullable()();
  DateTimeColumn get deletedAt => dateTime().nullable()();
  BoolColumn get dirty => boolean().withDefault(const Constant(true))();
  @override Set<Column> get primaryKey => {id};
}

class Outbox extends Table {
  IntColumn get seq => integer().autoIncrement()();
  TextColumn get op => text()();
  TextColumn get payload => text()();
  IntColumn get attempts => integer().withDefault(const Constant(0))();
}

@DriftDatabase(tables: [Notes, Outbox])
class AppDb extends _$AppDb {
  AppDb(super.e);
  @override int get schemaVersion => 1;

  Stream<List<Note>> watchNotes() =>
      (select(notes)..where((n) => n.deletedAt.isNull())
                    ..orderBy([(n) => OrderingTerm.desc(n.updatedAt)])).watch();

  Future<void> saveNote(String id, String body) => transaction(() async {
        await into(notes).insertOnConflictUpdate(NotesCompanion.insert(id: id, body: body));
        await into(outbox).insert(OutboxCompanion.insert(
            op: 'upsert_note', payload: jsonEncode({'id': id, 'body': body})));
      });
}
```

Run `dart run build_runner build` to generate `_$AppDb`. The push/pull loop is the same as `syncOnce()` above, using `supabase_flutter`. A `StreamBuilder` or Riverpod `StreamProvider` on `watchNotes()` keeps the UI reactive.

## Native Android: Room + WorkManager sync worker

Not run — check before use.

```kotlin
// SyncWorker.kt — runs when the network is available; the OS decides exact timing
class SyncWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val repo = (applicationContext as App).syncRepository
        return try {
            repo.pushOutbox()   // ordered, stops on first failure
            repo.pullSince()    // paged, overlap window
            Result.success()
        } catch (e: IOException) {
            if (runAttemptCount < 5) Result.retry() else Result.failure()
        }
    }
}

fun scheduleSync(context: Context) {
    val request = OneTimeWorkRequestBuilder<SyncWorker>()
        .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
        .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
        .build()
    WorkManager.getInstance(context)
        .enqueueUniqueWork("sync", ExistingWorkPolicy.KEEP, request)   // one sync at a time
}
```

Call `scheduleSync` after each local write and on app start. Expose Room queries as `Flow` so Compose screens update automatically.

## SwiftData + CloudKit gotchas

- CloudKit-backed models need every property optional or defaulted and no unique constraints (general knowledge of the CloudKit mirroring rules; check current docs).
- Sync is automatic but not instant; show local data and don't promise timing.
- Test with two devices on the same Apple ID and with iCloud turned off (the app must still work locally).
- Schema changes after release must be additive in the CloudKit development environment before deploying to production.

## Second worked example — cloud saves for a mobile game

**Game:** an example single-player mobile RPG (Unity or Godot) with ~50 KB of save data. Players switch phones or play on a tablet and phone.

| Choice | Decision | Why |
|---|---|---|
| Unit of sync | Whole save blob + metadata (`slot`, `play_time_s`, `level`, `device_name`, `saved_at` server-stamped, `version`) | Game state is internally consistent only as a whole |
| Backend | Platform services first: Google Play Games Services Saved Games / Apple Game Center saved games (**unverified** current APIs), or your own table with a blob column | No account needed with platform services |
| Conflict rule | **Ask the player:** show both saves with level, play time and device; never auto-merge | Losing hours of progress is the worst outcome |
| When to upload | On save points, on app background, at most every 60 s | Bandwidth and quota |
| Integrity | Server stores; client validates schema version; checksums detect corruption; keep the last 3 versions per slot | Recover from bad saves |
| Cheating | Single-player: accept it. If the save affects leaderboards or trading, validate on the server instead ([[App Security Basics]]) | Effort where it matters |

Conflict screen copy: "Two saves found. **This phone:** Level 23, 14 h 02 m, today 09:14. **Cloud (Pixel tablet):** Level 25, 15 h 40 m, yesterday 21:30. Which one do you want to keep?" with the other kept as a backup for 30 days.

## Common AI mistakes in sync code

| Mistake | Fix |
|---|---|
| Uses `Date.now()` from the device as `updated_at` for ordering | Server trigger stamps the time |
| Auto-increment integer IDs created offline | Client UUIDs (v4 or v7) |
| Hard-deletes rows | Soft delete + purge window |
| Pull overwrites rows with pending local edits | Skip `dirty` rows, or merge |
| Retries the same failing op forever | Attempt counter + failed table + user-visible state |
| Runs several syncs in parallel on reconnect events | A single-flight lock |
| Stores the whole dataset in AsyncStorage / `shared_preferences` | SQLite / drift / Room |
| Forgets RLS on the synced tables | Migration template with policies |
| Promises background sync on iOS | Foreground + push nudge |

## Pitfalls
- **Client clocks lie.** Never use device time for ordering; let the server stamp `updated_at` (trigger above).
- **Same-timestamp edge cases:** a strict `> cursor` pull can skip rows committed slightly out of order. Re-read a small overlap and upsert by ID (idempotent), or use a server sequence number.
- **Deletes need tombstones.** Hard deletes are invisible to other devices.
- **Auth expires offline.** Queue writes even when the token is stale; refresh before pushing.
- **Schema changes:** the local SQLite schema needs migrations too (a `user_version` pragma and ordered migration steps). Old app versions will keep pushing the old shape, so keep the server tolerant.
- **RLS still applies to sync.** Pulls only return the user's rows, which is exactly what you want, and policies must allow upserts of their own rows.
- **iOS background limits:** don't promise "syncs in the background". Sync on foreground and use push to nudge.
- **Sign-out:** wipe the local DB and outbox, or the next user on the device sees the previous user's data.
- **Poison messages:** one op that always fails blocks the queue. After N attempts, move it to a "failed" table and tell the user.
- **Free-tier limits enforced offline.** The server must have the final say (see the trigger in [[Backend Services and Auth]]).

## Checklist
- [ ] Offline level chosen and written down.
- [ ] Server-assigned `updated_at`, client UUIDs, soft deletes, idempotent upserts.
- [ ] Local migrations with `user_version`.
- [ ] Sync triggers: foreground, reconnect, after writes, timer with backoff.
- [ ] Conflict rule tested with two devices.
- [ ] Poison-op handling and a visible "sync failed" state.
- [ ] Sign-out wipes local data.
- [ ] `sync_failed` analytics event (see [[Analytics Crash Reporting and Experiments]]).
- [ ] Desktop and mobile clients use the same conflict rule and the same tombstone purge window.

## FAQ

**Do I need a sync engine for a small app?**
Usually not. Level 2 (local SQLite + outbox + pull cursor) covers one user's own devices; reach for PowerSync or similar when data is the product or many users share it.

**Is last-write-wins really OK?**
For one person's own devices and low-value fields, yes. For vault items, notes people care about or anything shared, keep both versions or use versions with a conflict screen.

**Can I sync in the background on iOS?**
Not reliably. Sync when the app comes to the foreground, after writes and on a timer while open; use push only as a nudge.

**Why do I need tombstones?**
A hard delete leaves nothing for other devices to pull, so the item reappears from their local copy. Soft-delete, then purge after a window like 30 days.

**Where should I store the local data in Expo?**
`expo-sqlite` for structured data. AsyncStorage is unencrypted and slow for lots of data; secrets go in `expo-secure-store`.

**Can a .NET desktop app join the same sync?**
Yes. It talks to the same Supabase tables over PostgREST (or the Supabase C# client) and follows the same rules: server timestamps, client UUIDs, tombstones, idempotent upserts.

**What happens with PocketBase as a sync backend?**
Its GitHub repo was archived on 2026-10-26 and moved elsewhere; check its new home before choosing it. The patterns here work with any backend that stamps `updated_at` on the server.

**How do I sync end-to-end encrypted data (a private journal, a password vault)?**
Sync only encrypted item blobs with per-item versions; never let the server see plaintext. See [[Server Sync Design for End-to-End Encrypted Apps]].

**UUID v4 or v7 for client IDs?**
Either avoids collisions. v7 is time-ordered, which keeps database indexes tidier and makes "newest first" cheap; it is not a substitute for the server timestamp in conflict decisions.

**How do I show the user that something hasn't synced yet?**
A small badge on the item and one line of header text, never a modal. See the sync UX table above.

**Is Firestore's built-in offline mode enough?**
For many apps, yes: it caches reads and queues writes automatically. Know its limits (query support offline, cache size, cost per read on resync) and still design conflict rules.

## Unverified / changes fast
- PowerSync, ElectricSQL, Zero, InstantDB and Triplit React Native support levels (2026 comparisons are vendor-adjacent).
- TanStack Query persister package names for v5+ (from memory).
- SwiftData CloudKit configuration API details.
- PostgREST `Prefer: resolution=merge-duplicates` upsert header (standard PostgREST, not re-checked for 2026 Supabase).
- Drizzle `useLiveQuery` + `enableChangeListener`, drift API names, CloudKit model rules and platform saved-games APIs are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — backoff, cursors and sync algorithms in depth.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — data-loss incidents and what prevented recovery.
- [[Reference Repos - Backends and APIs]] — sync servers and backends to study.
- [[Server Sync Design for End-to-End Encrypted Apps]] — the encrypted-vault version of this pattern.
- PowerSync docs: https://docs.powersync.com/
- PostgREST API reference: https://postgrest.org/en/stable/references/api.html
- Local-first software (Ink & Switch essay): https://www.inkandswitch.com/local-first/

## Sources
- https://supabase.com/docs/guides/database/postgres/row-level-security (checked 2026-11)
- https://expo.dev/changelog/sdk-58 — libSQL removal (2026-11)
- https://telemetry-landing.pages.dev/blog/electricsql-vs-powersync-vs-replicache/ (2026-11)
- https://www.letsdatascience.com/news/developers-adopt-local-first-databases-for-performance-94cb2640 (2026-11)
- https://www.pistack.xyz/posts/2026-10-21-local-first-sync-engines-electricsql-powersync-triplit/ (2026-11)
- https://dev.to/bkniffler/offline-reads-are-easy-durable-offline-writes-are-the-hard-part-202k (2026-11)
- https://powersync.com/ (vendor, 2026-11)
- https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient (general knowledge, not re-fetched)
- https://supabase.com/docs/guides/database/extensions/pg_cron (general knowledge, not re-fetched)

- https://orm.drizzle.team/docs/connect-expo-sqlite (general knowledge, not re-fetched)
- https://drift.simonbinder.eu/ (general knowledge, not re-fetched)
- https://developer.android.com/develop/background-work/background-tasks/persistent (WorkManager; general knowledge)

## Related
- [[Component State Matrix]] · [[Mobile App Build Walkthrough with Flutter]] · [[Testing Mobile Companion Apps]]
- [[Backend Services and Auth]] · [[Cross-platform Companion Apps]] · [[Full-stack Starter Template for a Solo Dev]] · [[Mobile App Build Walkthrough with Expo]] · [[App Security Basics]] · [[Password Manager Architecture]] · [[Local Data Storage and Encryption]] · [[Schema Design Indexes and Migrations]] · [[App Development MOC]]
- [[Background Work on iOS and Android]] — when background sync can run · [[Camera, Photos and Media Uploads in Mobile Apps]] — queued photo uploads
