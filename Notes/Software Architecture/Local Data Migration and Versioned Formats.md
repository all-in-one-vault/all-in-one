---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, migrations, data, versioning, sqlite, save-files]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to version and migrate data that lives on users' devices or in per-player stores (SQLite databases, JSON settings, save files, IndexedDB, Roblox profiles) across app releases: version stamps, ordered migration chains, backup-before-migrate, forward-compatible readers, downgrade policy and golden-file tests, with C#, TypeScript, Python and Luau code."
use-when: ["shipping version 2 of an app whose users already have version 1 data on disk", "adding, renaming or removing a field in settings, save files or a local database", "a user downgraded and the app crashed or wiped their data", "designing a file format, game save or player profile that must last years", "choosing between EF Core migrations, hand-written SQL steps and schema-less JSON"]
stack: [csharp, dotnet, sqlite, typescript, indexeddb, python, luau, roblox, godot]
level: intermediate
---

# Local Data Migration and Versioned Formats

> [!summary] TL;DR
> - **Every persisted thing carries a version number from day one**: SQLite `PRAGMA user_version`, `"schemaVersion": 1` in JSON, a header field in binary files, `Version` in a Roblox profile. Adding it later means guessing which version an old file is.
> - **Migrate with an ordered chain of small, pure steps** (`v1→v2`, `v2→v3`, …). Never one giant "upgrade to latest" function, and never edit a step after it has shipped.
> - **Back up before migrating, migrate in a transaction or to a temp file, then swap atomically.** A crash mid-migration must leave either the old data or the new data, never a mix.
> - **Readers are forward-tolerant:** ignore and preserve unknown fields, default missing ones. **Writers never write a version they cannot read back.** Decide a downgrade policy (usually: refuse to open newer data read-write, offer read-only or the backup).
> - **Test with golden files**: a real v1, v2 and v3 file checked into the repo, migrated in CI to the current version and compared to an expected result.
> - Server databases are a different problem with different tools; see [[Schema Design Indexes and Migrations]]. This note is about data you **cannot** migrate centrally because it sits on millions of devices or in per-player stores.

## Use this note when

- A pull request changes a class that is serialised to disk, to a DataStore, or to `localStorage`.
- You are designing settings, a document format, a save game, a cache or a local database for a new app.
- A bug report says "after updating, my settings reset", "the app crashes on start after downgrading", or "my save is gone".
- **Read instead:** [[Schema Design Indexes and Migrations]] for server Postgres/MySQL migrations, [[Data Formats and Serialisation Cheat Sheet]] for choosing JSON vs MessagePack vs Protobuf, [[Save Systems and Settings Menus]] for engine save systems, [[DataStores, Session Locking and ProfileStore]] for Roblox data safety, [[Vault Formats and Import-Export]] for encrypted vault formats, [[Sync and Conflict Resolution as Architecture]] when the same data syncs between devices with different app versions.

## What needs versioning

| Data | Where | Who migrates | Typical lifetime | Notes |
|---|---|---|---|---|
| Settings / preferences | JSON/TOML in app data, `localStorage`, `chrome.storage` | App on start | Years | Small; migrate in memory, write atomically |
| Local database | SQLite, IndexedDB, Realm, Room | App on start or first access | Years | Migration may be slow; show progress for big ones |
| User documents | Your file format (`.myproj`) | App on open | Decades; shared between users | Users email old files to people with new versions and vice versa |
| Game saves | JSON/binary in user dir, Steam Cloud | Game on load | Years | Players keep saves across many patches |
| Player profiles | Roblox DataStore/ProfileStore, PlayFab | Game server on load | Years | Migrated lazily, per player, when they next join |
| Caches | Disk cache, thumbnail DB | Nobody: **delete and rebuild** | Disposable | Bump a cache version and wipe; do not write migrations for caches |
| Sync payloads | Messages between app versions | Both sides | Overlapping versions in the wild | Needs forward compatibility, not just migration |

The cheapest migration is the one you do not need: **caches and derived data get a version and are wiped on mismatch.**

## The version stamp

| Store | Where the version lives | Read | Write |
|---|---|---|---|
| SQLite | `PRAGMA user_version` (32-bit int in the file header) | `PRAGMA user_version;` | `PRAGMA user_version = 3;` inside the migration transaction |
| JSON file | Top-level `"schemaVersion": 3` | Parse to a `JsonNode`/`dict` first, read the number, then bind | Always written by the current writer |
| Binary file | Magic bytes + `uint16 version` in a fixed header | Read the header before anything else | Header first |
| IndexedDB | Database version passed to `indexedDB.open(name, version)` | `onupgradeneeded` gives `oldVersion` | The open call |
| `localStorage` / `chrome.storage` | A key such as `__schemaVersion` | Read on start | After migrating |
| Roblox profile | `Data.Version` field inside the profile table | On profile load | After migrating, before use |
| Godot `ConfigFile` / `Resource` | A `version` key / exported property | On load | On save |

Rules:
- **Integers, monotonically increasing.** Not the app version string; app 2.4.1 and 2.5.0 may share a data version, and data version 7 may ship in app 3.0.0.
- **One version per store.** If settings and the database migrate independently, they have independent versions.
- **Missing version = version 0 or 1**, decided once and documented. Files written before you added the stamp are "version 0".

## The migration chain

```text
load raw ──▶ read version v ──▶ v > CURRENT? ──yes──▶ downgrade policy
                                   │no
                                   ▼
                     backup (once per upgrade) ──▶ for step in steps[v..CURRENT-1]: apply
                                   ▼
                     validate ──▶ write atomically with version = CURRENT ──▶ bind to model
```

Properties of a good step:
- **Small and named:** `M0003_SplitDisplayNameIntoFirstLast`.
- **Pure for document data:** `JsonObject → JsonObject`, `table → table`. No clock, no network, no UI. Pure steps are trivially testable and can run in a worker.
- **Frozen once shipped.** If a step was wrong, add a new step that fixes the data. Editing an old step means users who already ran it never get the fix, and users who did not get different data.
- **Works on the raw shape, not today's classes.** A step from v2 to v3 must not use the v7 `Settings` class; that class will change again. Operate on `JsonNode`, `dict`, SQL, or a frozen snapshot type such as `SettingsV2`.
- **Idempotent where possible** (SQL `IF NOT EXISTS`, "only set if missing"), so a crash-retry does not double-apply.

## Backup, atomicity and crash safety

| Store | Atomic approach |
|---|---|
| SQLite | All steps in **one transaction** per step or for the whole chain; `user_version` set in the same transaction. Before a big upgrade, copy the file with the backup API (`VACUUM INTO 'backup.db'` or the online backup API) |
| JSON / binary file | Write `file.tmp`, flush (`fsync`/`FileOptions.WriteThrough`), rename over the original (`File.Replace` / `File.Move(overwrite: true)` / `os.replace`). Keep `file.v{old}.bak` |
| IndexedDB | The `versionchange` transaction is atomic: if it aborts, the database stays at the old version |
| Roblox profile | Migrate the in-memory table after load; it is saved by the normal autosave. Session locking (ProfileStore) prevents two servers migrating the same profile at once |
| Mobile (Room / Core Data) | Framework-provided migrations run in a transaction; test with exported schemas |

Keep **one backup per data-version upgrade** (`settings.v2.bak`), and prune them after a few releases. Tell support where they are; they are the best recovery tool for "update ate my data" tickets. Encrypted stores: back up the **ciphertext**, never decrypted data ([[Local Data Storage and Encryption]]).

## Forward compatibility and downgrades

Old app versions will meet new data: a user restores from a backup, rolls back an update, opens a document from a colleague, or has two devices on different versions syncing.

| Strategy | What it means | Cost |
|---|---|---|
| **Tolerant reader** | Ignore unknown fields when reading | Free with most JSON libraries (do not enable "fail on unknown") |
| **Preserve unknowns** | Round-trip fields you do not understand (`[JsonExtensionData]` in .NET, `**extra` in Pydantic `extra="allow"`, spread in TS) | Small; prevents old versions deleting new data |
| **Additive changes only within a major format** | New optional fields with defaults; never change a field's meaning or type | Discipline |
| **Min reader version** | File stores `schemaVersion` **and** `minReaderVersion`; an old app opens it if `minReaderVersion <= its version` | Lets you add optional features without locking old apps out |
| **Refuse newer data read-write** | If `schemaVersion > CURRENT` and `minReaderVersion > CURRENT`: open read-only or show "This file needs version X or later" | Safe default |

**Never auto-migrate "down".** If a user rolls back, the backup made before the upgrade is the downgrade path.

## Change cookbook

| Change | Safe recipe |
|---|---|
| Add a field | Optional with a default in the reader; migration step only if a default must be computed from other data |
| Rename a field | Step copies old → new and removes old; tolerant readers in older apps lose it, so consider keeping both for one release if old clients sync |
| Change a type (string → enum, int seconds → `TimeSpan`) | New field name, step converts, remove the old one later |
| Split / merge fields | Step computes; keep the original for one version if lossy |
| Remove a field | Stop reading it; remove in a later step; preserve-unknowns readers will round-trip it until then |
| Change units (px → dp, seconds → ms) | **New field name with the unit in it** (`timeoutMs`); never reinterpret an existing number |
| SQLite: add column | `ALTER TABLE … ADD COLUMN … DEFAULT …` |
| SQLite: drop/rename/change column | `ALTER TABLE … RENAME COLUMN` / `DROP COLUMN` (SQLite 3.25+/3.35+) where constraints allow; otherwise the 12-step "create new table, copy, drop, rename" procedure from the SQLite docs |
| Encryption or KDF parameters | Re-encrypt on next unlock (needs the key); store the KDF params with the data, never assume ([[Password Manager Architecture]]) |
| Big data reshapes (100k+ rows) | Run in batches with progress; consider lazy migration on read |

## Code: C# SQLite migrations with `user_version`

Not run — check before use. .NET 10, `Microsoft.Data.Sqlite`.

```csharp
// Data/Migrations/SqliteMigrator.cs
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Logging;

namespace MyApp.Data.Migrations;

public sealed record Migration(int ToVersion, string Name, Action<SqliteConnection, SqliteTransaction> Apply);

public sealed class SqliteMigrator(ILogger<SqliteMigrator> log)
{
    // Append only. Never edit a migration that has shipped.
    private static readonly Migration[] Steps =
    [
        new(1, "Initial", (c, t) => Exec(c, t, """
            CREATE TABLE IF NOT EXISTS clip (
              id INTEGER PRIMARY KEY,
              text TEXT NOT NULL,
              created_utc TEXT NOT NULL
            );
            """)),
        new(2, "AddPinned", (c, t) => Exec(c, t,
            "ALTER TABLE clip ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;")),
        new(3, "AddSourceAppAndIndex", (c, t) => Exec(c, t, """
            ALTER TABLE clip ADD COLUMN source_app TEXT NULL;
            CREATE INDEX IF NOT EXISTS ix_clip_created ON clip(created_utc DESC);
            """)),
        new(4, "SplitTagsIntoTable", (c, t) => Exec(c, t, """
            CREATE TABLE clip_tag (clip_id INTEGER NOT NULL REFERENCES clip(id) ON DELETE CASCADE,
                                   tag TEXT NOT NULL, PRIMARY KEY (clip_id, tag));
            -- v3 had no tags column, so nothing to copy; shown as the shape of a data-moving step.
            """)),
    ];

    public static int CurrentVersion => Steps[^1].ToVersion;

    public async Task MigrateAsync(string dbPath, CancellationToken ct)
    {
        await using var conn = new SqliteConnection($"Data Source={dbPath};Pooling=False");
        await conn.OpenAsync(ct);
        Exec(conn, null, "PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");

        var version = Convert.ToInt32(Scalar(conn, "PRAGMA user_version;"));
        if (version == CurrentVersion) return;
        if (version > CurrentVersion)
            throw new DataTooNewException(version, CurrentVersion);   // UI offers read-only or backup

        if (version > 0) Backup(conn, dbPath, version);

        foreach (var step in Steps.Where(s => s.ToVersion > version))
        {
            ct.ThrowIfCancellationRequested();
            using var tx = conn.BeginTransaction();
            log.LogInformation("Migrating {Db} {From} -> {To} ({Name})", dbPath, version, step.ToVersion, step.Name);
            step.Apply(conn, tx);
            Exec(conn, tx, $"PRAGMA user_version = {step.ToVersion};");   // same transaction
            tx.Commit();
            version = step.ToVersion;
        }

        var check = Scalar(conn, "PRAGMA integrity_check;") as string;
        if (check != "ok") throw new InvalidDataException($"integrity_check: {check}");
    }

    private static void Backup(SqliteConnection conn, string dbPath, int fromVersion)
    {
        var backupPath = $"{dbPath}.v{fromVersion}.bak";
        if (File.Exists(backupPath)) return;
        // VACUUM INTO writes a consistent copy even in WAL mode (SQLite 3.27+).
        Exec(conn, null, $"VACUUM INTO '{backupPath.Replace("'", "''")}';");
    }

    private static void Exec(SqliteConnection c, SqliteTransaction? t, string sql)
    {
        using var cmd = c.CreateCommand();
        cmd.Transaction = t;
        cmd.CommandText = sql;
        cmd.ExecuteNonQuery();
    }

    private static object? Scalar(SqliteConnection c, string sql)
    {
        using var cmd = c.CreateCommand();
        cmd.CommandText = sql;
        return cmd.ExecuteScalar();
    }
}

public sealed class DataTooNewException(int found, int supported)
    : Exception($"Data version {found} is newer than supported {supported}.")
{
    public int Found { get; } = found;
    public int Supported { get; } = supported;
}
```

Notes:
- SQLite runs DDL inside transactions, so a failed step rolls back including `user_version`.
- `PRAGMA user_version = N` cannot take a parameter; the number comes from code, never from input.
- Some `ALTER TABLE` operations cannot run while foreign keys are enforced in a transaction; the SQLite docs' 12-step procedure covers turning `foreign_keys` off around a table rebuild.

**EF Core migrations on desktop?** They work (`context.Database.MigrateAsync()` on start), and they are a good fit if the app already uses EF Core. Two cautions: EF's migration history table replaces `user_version` (pick one), and generated migrations for SQLite sometimes need hand edits because SQLite cannot alter many column properties in place, so EF emits table rebuilds. Always run generated migrations against golden databases in CI. See [[Local Data Storage and Encryption]].

## Code: C# JSON settings with a migration chain

Not run — check before use. `System.Text.Json` `JsonNode` keeps steps independent of today's classes.

```csharp
// Settings/SettingsMigrations.cs
using System.Text.Json;
using System.Text.Json.Nodes;

namespace MyApp.Settings;

public static class SettingsMigrations
{
    public const int Current = 4;

    // Index i migrates from version i to i+1. Append only.
    private static readonly Func<JsonObject, JsonObject>[] Steps =
    [
        /* 0 -> 1 */ o => { o["theme"] ??= "system"; return o; },
        /* 1 -> 2 */ o =>
        {   // "darkMode": true|false  ->  "theme": "dark"|"light"
            if (o.Remove("darkMode", out var dm) && dm is JsonValue v && v.TryGetValue(out bool dark))
                o["theme"] = dark ? "dark" : "light";
            return o;
        },
        /* 2 -> 3 */ o =>
        {   // seconds -> milliseconds with the unit in the name
            if (o.Remove("autoLockSeconds", out var s) && s is JsonValue sv && sv.TryGetValue(out int secs))
                o["autoLockMs"] = secs * 1000;
            return o;
        },
        /* 3 -> 4 */ o =>
        {   // flat hotkey string -> structured object
            if (o["hotkey"] is JsonValue hk && hk.TryGetValue(out string? text) && text is not null)
            {
                var parts = text.Split('+', StringSplitOptions.TrimEntries);
                o["hotkey"] = new JsonObject
                {
                    ["modifiers"] = new JsonArray(parts[..^1].Select(p => (JsonNode)p).ToArray()),
                    ["key"] = parts[^1],
                };
            }
            return o;
        },
    ];

    public static (JsonObject Migrated, int FromVersion) Migrate(JsonObject root)
    {
        var from = root["schemaVersion"]?.GetValue<int>() ?? 0;
        if (from > Current) throw new SettingsTooNewException(from);
        for (var v = from; v < Current; v++) root = Steps[v](root);
        root["schemaVersion"] = Current;
        return (root, from);
    }
}

public sealed class SettingsTooNewException(int found) : Exception($"Settings version {found} is newer than this app.");
```

```csharp
// Settings/SettingsStore.cs  — Not run — check before use.
public sealed class SettingsStore(string path)
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web) { WriteIndented = true };

    public AppSettings Load()
    {
        if (!File.Exists(path)) return AppSettings.Default;
        JsonObject raw;
        try { raw = JsonNode.Parse(File.ReadAllText(path)) as JsonObject ?? new JsonObject(); }
        catch (JsonException)
        {
            File.Copy(path, path + ".corrupt", overwrite: true);   // keep evidence, start fresh
            return AppSettings.Default;
        }

        var (migrated, from) = SettingsMigrations.Migrate(raw);
        if (from != SettingsMigrations.Current)
        {
            var bak = $"{path}.v{from}.bak";
            if (!File.Exists(bak)) File.Copy(path, bak);
            WriteAtomic(migrated.ToJsonString(Options));
        }
        return migrated.Deserialize<AppSettings>(Options) ?? AppSettings.Default;
    }

    public void Save(AppSettings s)
    {
        var node = JsonSerializer.SerializeToNode(s, Options)!.AsObject();
        node["schemaVersion"] = SettingsMigrations.Current;
        WriteAtomic(node.ToJsonString(Options));
    }

    private void WriteAtomic(string json)
    {
        var tmp = path + ".tmp";
        using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
        using (var w = new StreamWriter(fs)) w.Write(json);
        File.Move(tmp, path, overwrite: true);
    }
}

public sealed record AppSettings
{
    public static AppSettings Default { get; } = new();
    public string Theme { get; init; } = "system";
    public int AutoLockMs { get; init; } = 300_000;
    public HotkeySetting? Hotkey { get; init; }

    // Preserve fields written by newer versions so a downgrade-then-upgrade keeps them.
    [System.Text.Json.Serialization.JsonExtensionData]
    public Dictionary<string, JsonElement>? Extra { get; init; }
}

public sealed record HotkeySetting(string[] Modifiers, string Key);
```

## Code: TypeScript, IndexedDB with `idb`

Not run — check before use. Uses the `idb` npm package (Jake Archibald's promise wrapper; **unverified** current major version, 8.x seen in 2025).

```ts
// db.ts
import { openDB, type IDBPDatabase, type IDBPTransaction } from "idb";

const DB_NAME = "notes-app";
export const DB_VERSION = 4;

type Upgrade = (db: IDBPDatabase, tx: IDBPTransaction<unknown, string[], "versionchange">) => Promise<void> | void;

// Index i upgrades from version i to i+1. Append only.
const upgrades: Upgrade[] = [
  /* 0 -> 1 */ (db) => { db.createObjectStore("notes", { keyPath: "id" }); },
  /* 1 -> 2 */ (_db, tx) => { tx.objectStore("notes").createIndex("byUpdated", "updatedAt"); },
  /* 2 -> 3 */ async (_db, tx) => {
    // Data step: body (string) -> blocks (array). Cursor inside the versionchange transaction.
    let cursor = await tx.objectStore("notes").openCursor();
    while (cursor) {
      const n = cursor.value as { body?: string; blocks?: unknown[] };
      if (typeof n.body === "string" && !n.blocks) {
        const { body, ...rest } = n;
        await cursor.update({ ...rest, blocks: [{ type: "paragraph", text: body }] });
      }
      cursor = await cursor.continue();
    }
  },
  /* 3 -> 4 */ (db) => { db.createObjectStore("attachments", { keyPath: "id" }); },
];

export function openAppDb() {
  return openDB(DB_NAME, DB_VERSION, {
    async upgrade(db, oldVersion, _newVersion, tx) {
      for (let v = oldVersion; v < DB_VERSION; v++) await upgrades[v](db, tx);
    },
    blocked() {
      // Another tab has the old version open. Ask the user to close other tabs.
      console.warn("Upgrade blocked by another open tab");
    },
    blocking(_current, _blocked, event) {
      // This tab is old and blocks a newer tab: close and reload.
      (event.target as IDBDatabase).close();
      location.reload();
    },
  });
}
```

IndexedDB specifics:
- You **cannot** await unrelated promises (such as `fetch`) inside `upgrade`; the transaction auto-commits when it has no pending requests. Keep steps local.
- Two tabs on different versions block each other; handle `blocked`/`blocking` or users see a frozen app.
- `localStorage` settings: same chain as the C# JSON example, keyed by `__schemaVersion`.

## Code: Python, a document format with golden-file tests

Not run — check before use. Python 3.13+.

```python
# myproj/format.py
from __future__ import annotations
import json, os, shutil, tempfile
from pathlib import Path
from typing import Any, Callable

CURRENT = 3
MIN_READER_FOR_WRITES = 2      # what we write can be opened by v2+ readers (only additive since v2)
Step = Callable[[dict[str, Any]], dict[str, Any]]

def _v1_to_v2(d: dict[str, Any]) -> dict[str, Any]:
    d["layers"] = [{"name": "Layer 1", "items": d.pop("items", [])}]
    return d

def _v2_to_v3(d: dict[str, Any]) -> dict[str, Any]:
    for layer in d["layers"]:
        layer.setdefault("visible", True)            # additive
    return d

STEPS: dict[int, Step] = {1: _v1_to_v2, 2: _v2_to_v3}   # from-version -> step. Append only.

class TooNewError(Exception):
    pass

def migrate(doc: dict[str, Any]) -> dict[str, Any]:
    version = int(doc.get("schemaVersion", 1))
    if version > CURRENT:
        if int(doc.get("minReaderVersion", version)) > CURRENT:
            raise TooNewError(f"file needs version {doc.get('minReaderVersion')}+")
        return doc                                        # newer but compatible: read, preserve unknowns
    while version < CURRENT:
        doc = STEPS[version](doc)
        version += 1
    doc["schemaVersion"] = CURRENT
    doc["minReaderVersion"] = MIN_READER_FOR_WRITES
    return doc

def load(path: Path) -> dict[str, Any]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    before = raw.get("schemaVersion", 1)
    doc = migrate(raw)
    if before != doc["schemaVersion"]:
        backup = path.with_suffix(path.suffix + f".v{before}.bak")
        if not backup.exists():
            shutil.copy2(path, backup)
    return doc

def save(path: Path, doc: dict[str, Any]) -> None:
    doc["schemaVersion"] = max(CURRENT, int(doc.get("schemaVersion", CURRENT)))
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.flush(); os.fsync(f.fileno())
    os.replace(tmp, path)
```

```python
# tests/test_format_golden.py  — Not run — check before use.
import json
from pathlib import Path
import pytest
from myproj.format import migrate, CURRENT

GOLDEN = Path(__file__).parent / "golden"     # v1.json, v2.json, v3.json, expected_v3.json

@pytest.mark.parametrize("name", ["v1.json", "v2.json", "v3.json"])
def test_every_shipped_version_migrates_to_current(name: str) -> None:
    doc = migrate(json.loads((GOLDEN / name).read_text()))
    expected = json.loads((GOLDEN / f"expected_from_{name}").read_text())
    assert doc["schemaVersion"] == CURRENT
    assert doc == expected

def test_unknown_fields_survive() -> None:
    doc = migrate({"schemaVersion": CURRENT, "layers": [], "futureThing": {"x": 1}})
    assert doc["futureThing"] == {"x": 1}
```

Golden files are **real files saved by real shipped builds**, not hand-written approximations. Add one per release that changes the format; never regenerate old ones. [[Snapshot Testing with Verify]] works well for the expected outputs in .NET.

## Code: Luau, Roblox player profile migration

Not run — check before use. Works with ProfileStore or a hand-rolled DataStore layer; run on load, before any system reads the data.

```lua
--!strict
-- ServerScriptService/Data/ProfileMigrations.luau
local CURRENT_VERSION = 4

type Data = { [string]: any }

-- Index = from-version. Append only; never edit a shipped step.
local steps: { [number]: (Data) -> Data } = {
	[1] = function(d)
		-- v1 stored coins at top level; v2 moves currencies into a table
		d.Currencies = { Coins = d.Coins or 0, Gems = 0 }
		d.Coins = nil
		return d
	end,
	[2] = function(d)
		-- v2 pets were a list of names; v3 gives each pet a unique id and level
		local pets = {}
		for i, name in d.Pets or {} do
			pets[`legacy-{i}`] = { Kind = name, Level = 1 }
		end
		d.Pets = pets
		return d
	end,
	[3] = function(d)
		-- v4 adds settings with defaults (additive)
		d.Settings = d.Settings or { Music = true, Sfx = true }
		return d
	end,
}

local ProfileMigrations = {}

function ProfileMigrations.migrate(data: Data): (boolean, string?)
	local version = data.Version or 1
	if version > CURRENT_VERSION then
		-- A newer server version wrote this profile (old server still running during an update).
		-- Do not touch it and do not save over it.
		return false, `profile version {version} newer than server {CURRENT_VERSION}`
	end
	while version < CURRENT_VERSION do
		local step = steps[version]
		assert(step, `missing migration from {version}`)
		data = step(data)
		version += 1
	end
	data.Version = CURRENT_VERSION
	return true, nil
end

return ProfileMigrations
```

Roblox-specific rules:
- **Old and new servers run at the same time** after you publish (until old servers shut down or you use "Migrate to latest update"). An old server must **refuse to load or save** a profile with a newer `Version`, otherwise it writes old-shaped data over migrated data. Kick the player with "Please rejoin, the game was updated" and let them land on a new server.
- **Lazy migration** is normal: profiles migrate when players next join, possibly years later. Keep every step forever (they are small).
- **Never migrate from the client** or trust client-sent structure.
- Test migrations in Studio with saved fixture tables from real (anonymised) profiles; see [[Testing Roblox Games]].
- Details on session locking: [[DataStores, Session Locking and ProfileStore]].

## Decision guide

| Situation | Do this |
|---|---|
| New app, any persisted data | Add a version stamp now, even if it is 1 forever |
| Cache or derived data changed shape | Bump the cache version, delete, rebuild; no migration |
| Settings changed | JSON chain on raw nodes, backup once, atomic write |
| Local SQLite changed | `user_version` chain, transaction per step, `VACUUM INTO` backup |
| Already using EF Core | EF migrations, but test generated SQLite migrations on golden DBs |
| Browser app data | IndexedDB `onupgradeneeded` chain; handle blocked tabs |
| User-shared documents | `schemaVersion` + `minReaderVersion`, preserve unknowns, never break old readers silently |
| Game saves | Chain on load; keep backups; show "save from a newer version" instead of crashing |
| Roblox profiles | `Data.Version` chain on load; old servers refuse newer profiles |
| Huge local data reshape | Batched background migration with progress, or lazy migrate-on-read |
| Downgrade requested | Restore the pre-upgrade backup; never auto-migrate down |

## What great looks like

- [ ] Every persisted store has an integer version stamp, documented in one place.
- [ ] Migrations are an append-only, ordered chain of small named steps operating on raw shapes.
- [ ] Data is backed up once per version upgrade; migration is transactional or temp-file-and-rename.
- [ ] Readers ignore and preserve unknown fields; newer-than-supported data is never written over.
- [ ] Golden files from every shipped format version run through the chain in CI.
- [ ] Caches are versioned and wiped, not migrated.
- [ ] Migration logs `from -> to` with timings; slow migrations show progress.
- [ ] Support documentation says where backups live and how to restore.

## Worked example

### Clipboard manager: SQLite history from v1.0 to v2.0

**Starting point.** A Windows clipboard manager ([[Clipboard Managers Build Guide]]) shipped 1.0 with a SQLite table `clip(id, text, created)` where `created` was a local-time string like `30/11/2026 14:02`, and no version stamp. For 2.0 the plan is: pinned clips, source app, tags, image clips stored as files, and UTC timestamps.

**Step 1: identify version 0.** Files without `user_version` set report 0. The migrator treats 0 as "the 1.0 schema" and checks for the `clip` table to distinguish "brand new file" from "1.0 file".

**Step 2: write the chain.**

| Step | Change | Notes |
|---|---|---|
| 0→1 | Create tables if missing | New installs start here too |
| 1→2 | `ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0` | Additive |
| 2→3 | Add `created_utc TEXT`; convert `created` using the **culture the 1.0 app wrote it in** | 1.0 used `DateTime.Now.ToString()` with the user's culture, so parse with `CultureInfo.CurrentCulture` and `DateTimeStyles.AssumeLocal`; rows that fail parsing get `created_utc = migration time` and a `created_raw` kept for support |
| 3→4 | `clip_tag` table | Additive |
| 4→5 | `kind` column (`text`/`image`), `blob_path` | Images stored as files next to the DB |
| 5→6 | Table rebuild to drop old `created` | 12-step procedure, foreign keys off during rebuild |

**Step 3: backup and progress.** Users with 200k clips saw step 3 take about 8 s on a slow laptop in testing (**measured on one machine, not a benchmark**). The app shows "Upgrading your clipboard history…" with a progress bar, migrates in batches of 5,000 rows per transaction, and resumes from the last batch if killed (a `migration_progress` table records the last id).

**Step 4: tests.** CI has `golden/clips-v1.0.db` (saved by the real 1.0 build with en-GB and en-US culture rows), `clips-v1.3.db`, `clips-v1.9.db`. Each migrates to v6 and is compared with expected row dumps. A test opens a v7 file (created by hand with `user_version = 7`) and asserts `DataTooNewException` plus no write to the file.

**Step 5: downgrade.** If a user reinstalls 1.9 after 2.0, 1.9 sees `user_version = 6` > its own 4 and shows "History was created by a newer version. Restore the backup `clips.db.v4.bak`?" (1.9 got this check in a patch release before 2.0 shipped: **ship the "too new" check one release before the format change**).

### Godot indie game: save files across patches

A roguelite on Steam ships saves as JSON in `user://saves/slot1.json`. Patch 1.2 renames `hp` to `health`, 1.3 changes `inventory` from a list of item IDs to a dictionary of stacks, 1.4 adds `meta_unlocks`.

```gdscript
# Not run — check before use. Godot 4.x
const CURRENT_VERSION := 4

static func migrate(d: Dictionary) -> Dictionary:
	var v: int = d.get("version", 1)
	if v > CURRENT_VERSION:
		push_warning("Save from a newer game version (%d)" % v)
		return {}   # caller shows "This save needs a newer version" and does not overwrite it
	while v < CURRENT_VERSION:
		match v:
			1:
				d["health"] = d.get("hp", 100); d.erase("hp")
			2:
				var stacks := {}
				for id in d.get("inventory", []):
					stacks[id] = stacks.get(id, 0) + 1
				d["inventory"] = stacks
			3:
				if not d.has("meta_unlocks"): d["meta_unlocks"] = []
		v += 1
	d["version"] = CURRENT_VERSION
	return d
```

Lessons from this shape:
- **Steam Cloud** syncs saves between a player's machines that may be on different patches for a day; the "newer version" branch must not overwrite, or the cloud copy gets clobbered.
- Keep `slot1.json.v{n}.bak` per upgrade; players do report "my run disappeared" and the backup saves the review score.
- JSON number types: Godot's JSON parser returns floats for all numbers; cast IDs and counts explicitly in steps (`int(x)`).
- More on save systems: [[Save Systems and Settings Menus]].

### Also applies to: a Discord bot's per-guild config

A bot stores per-guild settings as JSON blobs in a `guild_config` table. Server-side, so you *could* migrate everything in one deploy, but a lazy chain (migrate on read, write back) avoids a long deploy step across 50k guilds and handles rollbacks: the previous bot version, if redeployed, refuses configs with a newer `schemaVersion` and falls back to read-only defaults for those guilds while logging loudly.

## Telling an AI agent

```markdown
## Persisted data rules
- Any change to a type that is serialised (settings, DB schema, save files, profiles, IndexedDB) needs:
  a version bump, a new append-only migration step, and a golden-file test from the previous version.
- Never edit a migration step that has shipped. Fix bad data with a new step.
- Migration steps operate on raw shapes (JsonObject/dict/table/SQL), not on current model classes.
- Back up once per version upgrade; migrate inside a transaction or via temp file + atomic rename.
- Readers ignore and preserve unknown fields. If stored version > supported: do not write; show a clear message.
- Caches are versioned and wiped on mismatch, never migrated.
- Roblox: migrate profiles on load (server only); servers refuse profiles with a newer Version.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| Renames a property on the settings class and ships | Every user's setting silently resets to default | Migration step copying old → new |
| Migration steps call today's model classes | Old steps break when models change | Raw nodes or frozen snapshot types |
| `catch { return new Settings(); }` on any load error | One parse error wipes all settings on next save | Keep `.corrupt` copy, migrate, only default on true corruption |
| Edits the v2→v3 step to fix a bug | Users who already ran it never get the fix | New step v5→v6 |
| Writes the file in place with `File.WriteAllText` | Crash = truncated file | Temp file + rename |
| No "too new" check | Old version overwrites newer data after a downgrade | Refuse to write newer data |
| Migrates the cache | Wasted code, bugs | Version + wipe |
| Uses `DateTime.Now.ToString()` in persisted data | Culture-dependent, unparseable later | ISO 8601 UTC |
| Roblox: migrates in a client LocalScript | Exploitable, inconsistent | Server-side on load |

## FAQ

**Should the version be the app version?**
No. Use a separate integer per store. Many app releases do not change the data; some change it twice.

**Can I skip writing migrations by making everything optional?**
For additive changes, yes: tolerant readers with defaults need no step. Renames, type changes, unit changes and restructures still need a step.

**How long do I keep old migration steps?**
For local data: forever, or until you drop support for upgrading from those versions (then make the app say "Please install 2.x first, or start fresh" for older data). Steps are small; deleting them saves little.

**What about JSON libraries that fail on unknown properties?**
`System.Text.Json` ignores unknown properties by default; .NET 8+ added `JsonUnmappedMemberHandling.Disallow` to opt into failing. Pydantic v2 ignores extras by default (`extra="ignore"`), use `extra="allow"` to preserve. Zod's `.object()` strips unknown keys by default; use `.passthrough()`/`.loose()` (**unverified**: method names differ between Zod 3 and 4) to keep them.

**Is Protobuf better for versioning?**
Protobuf and similar schema formats make additive changes and unknown-field preservation easy by design (field numbers, unknown fields retained), which helps sync payloads. You still need migrations for meaning changes. See [[Data Formats and Serialisation Cheat Sheet]].

**How do I migrate encrypted data?**
Decrypt with the old parameters, migrate in memory, re-encrypt with the new parameters, write atomically. This can only happen when the user unlocks, so keep the old reader until then. [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] has a header layout with versioned KDF parameters.

**Should migrations run at startup?**
Small ones, yes, before the UI binds. Large ones: run in a background worker with a progress window, and make the app usable read-only or block only the affected feature.

## Pitfalls

- **No version stamp in 1.0.** You will guess later. Add it now.
- **Giant all-in-one upgrade functions.** Impossible to test against every starting version.
- **Editing shipped steps.**
- **Using current classes inside old steps.**
- **In-place writes** and non-transactional migrations.
- **Culture- and time-zone-dependent persisted strings.**
- **Older versions overwriting newer data** (downgrades, two Roblox server versions, Steam Cloud).
- **Hand-made golden files** that do not match what shipped.
- **Migrating caches** instead of wiping them.
- **Silent resets on parse errors.**

## Checklist

- [ ] Version stamp per store, integer, documented.
- [ ] Append-only migration list with names.
- [ ] Backup-before-migrate, one per version.
- [ ] Transaction or temp-file + atomic rename.
- [ ] Tolerant, unknown-preserving readers.
- [ ] Too-new detection that never writes.
- [ ] Golden files from shipped builds in CI.
- [ ] Progress UI for slow migrations; resumable batches.
- [ ] Support doc for backups and restore.

## Quick reference

| Task | Command / API |
|---|---|
| SQLite read version | `PRAGMA user_version;` |
| SQLite set version | `PRAGMA user_version = 5;` (in the migration transaction) |
| SQLite consistent backup | `VACUUM INTO 'path.bak';` (3.27+) or the backup API |
| SQLite check | `PRAGMA integrity_check;`, `PRAGMA foreign_key_check;` |
| .NET preserve unknown JSON | `[JsonExtensionData] Dictionary<string, JsonElement>` |
| .NET atomic replace | `File.Move(tmp, path, overwrite: true)` or `File.Replace` |
| Python atomic replace | `os.replace(tmp, path)` |
| IndexedDB upgrade | `openDB(name, version, { upgrade(db, oldVersion, newVersion, tx) {...} })` |
| Roblox profile | `data.Version` checked and migrated before use |
| Godot | `version` key in the save dictionary |

## Unverified / changes fast

- `idb` package current major version and API surface; Zod 4 method names for unknown-key handling.
- EF Core SQLite migration behaviour for column alterations in the current EF Core version (rebuilds) is from memory.
- The clipboard manager migration timing (about 8 s for 200k rows) is an illustrative figure, not a measured benchmark.
- `JsonUnmappedMemberHandling` availability (.NET 8+) from memory.
- `VACUUM INTO` (SQLite 3.27+), `DROP COLUMN` (3.35+), `RENAME COLUMN` (3.25+) version numbers from memory of SQLite release history.

## Real-world references

- [[Postmortems - Outages, Data Loss and Bad Deploys]]: data-loss incidents from failed migrations and overwrites.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]]: document format evolution in editors.
- [[Reference Repos - Security and Password Apps]]: KeePassXC's KDBX version handling as a long-lived file format.
- [[Reference Repos - Roblox and Luau]]: ProfileStore and its data reconciliation.
- SQLite ALTER TABLE documentation (including the 12-step rebuild): https://www.sqlite.org/lang_altertable.html
- SQLite PRAGMA `user_version`: https://www.sqlite.org/pragma.html#pragma_user_version
- Martin Kleppmann, *Designing Data-Intensive Applications*, chapter 4 "Encoding and Evolution".

## Sources

- https://www.sqlite.org/pragma.html: `user_version` semantics, from memory, not re-fetched 2026-12-01.
- https://www.sqlite.org/lang_altertable.html: supported ALTER operations and the 12-step procedure, from memory.
- https://www.sqlite.org/lang_vacuum.html: `VACUUM INTO`, from memory.
- https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event: `versionchange` transaction behaviour, from memory.
- https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/handle-overflow: `JsonExtensionData`, from memory.

## Related

- [[Schema Design Indexes and Migrations]]: server-side migrations
- [[Local Data Storage and Encryption]]: where local data lives and how it is protected
- [[Document Files - Open, Save, Recent Files and Autosave]]: document formats and autosave
- [[Save Systems and Settings Menus]]: engine save systems
- [[DataStores, Session Locking and ProfileStore]]: Roblox profile safety
- [[Data Formats and Serialisation Cheat Sheet]]: choosing formats
- [[Sync and Conflict Resolution as Architecture]]: multiple versions syncing
- [[Domain Modelling for Apps]]: DTO vs domain split that makes migrations easier
- [[Background Scheduling and Timers in Client Apps]]: persisted job state is migrated like any other data
- [[Software Architecture MOC]]
