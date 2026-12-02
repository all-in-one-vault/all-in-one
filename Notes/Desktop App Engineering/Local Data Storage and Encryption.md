---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, data-storage]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Where a desktop app should keep settings, databases, logs and secrets on Windows (plus macOS/Linux/Tauri/Electron equivalents), how to write files atomically, migrate JSON and SQLite schemas, use DPAPI, and build an AES-256-GCM envelope-encrypted vault file."
use-when: ["deciding between JSON, SQLite, LiteDB or the registry for an app's data", "choosing the right folder (AppData Local vs Roaming, ProgramData, MSIX) for settings and databases", "adding schema versions and migrations to a settings file or SQLite database", "storing a token, licence key or database key with DPAPI or Credential Manager", "designing an encrypted vault file for secrets such as authenticator seeds or a private journal", "fixing database is locked, DPAPI CryptographicException or AES-GCM tag mismatch errors"]
stack: [csharp, dotnet, wpf, winui3, sqlite, tauri, rust, electron, windows]
level: advanced
verified: 2026-11-27
---

# Local Data Storage and Encryption

> [!summary] TL;DR
> - **JSON** (System.Text.Json source-generated) for settings and small whole-file data; **SQLite** (`Microsoft.Data.Sqlite` + Dapper) for anything you query; an **envelope-encrypted vault file** for secrets. Registry only for tiny flags other tools must read.
> - Default folder: `%LOCALAPPDATA%\YourCompany\MyUtility\`. **Never** the install folder (Velopack replaces `current\` on every update). MSIX builds are virtualised into `%LOCALAPPDATA%\Packages\<PFN>\…` and wiped on uninstall.
> - **Every write is atomic**: temp file in the same folder → flush to disk → `File.Replace` with rolling backups. Schema version inside the data, append-only migrations, and old builds **refuse to write** newer data.
> - Vault: PBKDF2-HMAC-SHA256 **600,000** iterations (or Argon2id ≥ 19 MiB, t=2, p=1) → KEK wraps a random DEK → AES-256-GCM with a **fresh 12-byte nonce per save**, 16-byte tag, header authenticated as AAD.
> - DPAPI `CurrentUser` is great for tokens and "remember on this device", useless against same-user malware, Windows-only, and must never hold the **only** copy of a key.
> - **Changed 2026-11:** `SQLitePCLRaw.bundle_e_sqlcipher` is **deprecated on NuGet** ("legacy, no longer maintained", last 2.1.11, 2025-03-07), even though Microsoft's encryption page still shows it. For new apps prefer the custom vault file, or a supported SQLCipher build.

Where and how a Windows utility keeps its data. That covers small settings files, a profile library, logs, and the hard case: an **encrypted vault file** protected at rest (a 2FA authenticator's seeds, a private journal or notes). Settings-file basics (versioned JSON, export/import) are in [[Notifications Settings Logging and System Integration]]. This note goes deeper on choosing a store, writing safely, migrating schemas and encrypting. The paths match [[Desktop Starter Template]].

## Use this note when

- You're choosing a store (JSON / SQLite / LiteDB / registry / Credential Manager) for a new app.
- You need the right **folder** for settings, logs, caches, databases or user exports, including Store/MSIX and portable builds.
- You're adding **schema versions and migrations**, or an old build just overwrote new data.
- You're storing a **secret** (API token, licence key, DB key) or designing an **encrypted vault**.
- You're debugging `database is locked`, a DPAPI `CryptographicException`, or an AES-GCM tag mismatch.

Read instead:
- Full design of a secrets app (threat model, unlock flow, sync): [[TOTP Authenticator Build Guide]], and the longer worked design in [[Password Manager Architecture]].
- Which crypto libraries to trust: [[Crypto Libraries - Don't Roll Your Own]].
- Import/export formats for credential vaults (CSV, Bitwarden JSON, KeePass): [[Vault Formats and Import-Export]].
- Memory wiping, clipboard, auto-lock: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Server-side databases and schema design: [[Databases SQL Engines and NoSQL]], [[Schema Design Indexes and Migrations]].
- Offline-first sync between devices: [[Offline-first and Sync]].
- Exact folder paths, registry keys and protocol handlers as a lookup table: [[Windows Paths Registry and Protocol Handlers Reference]].

## 1. Pick a store

| Need | Pick | Why | Avoid when |
|---|---|---|---|
| Settings, a few profiles (< ~1 MB, read whole, write whole) | **JSON file** (`System.Text.Json`, source-generated) | Human-readable, diff-able, trivial export/import | Many concurrent writers, or a large data set you edit piece by piece |
| Hundreds to millions of records, queries, partial updates | **SQLite** via `Microsoft.Data.Sqlite` (+ Dapper, or EF Core) | One file, transactions, crash-safe journal, mature everywhere | You need the file to be readable in Notepad |
| Encrypted records (authenticator seeds, a private journal or notes) | **Your own encrypted file** (envelope encryption, below), or **SQLite + a supported SQLCipher build** | A custom vault file gives you full control of the format. SQLCipher encrypts every page | You can't commit to supporting a crypto format for years |
| Document store with no SQL | **LiteDB** 5.0.21 (stable, MIT). v6 is still prerelease (6.0.0-prerelease.355, Oct 2026) | Embedded, POCO-friendly | **Don't rely on its encryption** until you have checked the current README. A fetch of the project page showed a "not secure" warning for encryption that could not be confirmed on the master README |
| Secrets (API tokens, licence key, DB key) | **DPAPI** (`ProtectedData`, CurrentUser) or **Credential Manager** | The OS ties the protection to the user account | It is the *only* copy of a key the user can't regenerate |
| Large blobs (screenshots, recordings) | Plain files in `%LOCALAPPDATA%`, with paths in SQLite/JSON | Databases are bad at big blobs | — |
| Tiny flags other programs or the installer read (Run-at-startup, install path) | **Registry** `HKCU\Software\YourCompany\MyUtility` | The OS and installers already use it; `HKCU\…\Run` *is* the startup mechanism | Anything structured, anything large, anything you want to back up or export |

Rule of thumb by app type:
- **Gaming utility**: JSON for settings and profiles.
- **Productivity tool**: SQLite.
- **Security app** (2FA authenticator, file encryptor, encrypted journal): an encrypted vault file (or SQLCipher) plus a DPAPI-protected "remember on this device" key.

### Decision guide: settings format

| If… | Then |
|---|---|
| Fewer than ~50 settings, edited by one process | JSON file, versioned (section 4) |
| Settings must be readable/editable by power users | JSON with `WriteIndented = true` and comments ignored on read (`JsonCommentHandling.Skip`) |
| You already ship SQLite for data | A `setting(key TEXT PRIMARY KEY, value TEXT)` table in the same DB is fine; one file to back up |
| An installer, a GPO or another tool must set a value | Registry under `HKCU\Software\YourCompany\MyUtility` (per user) or `HKLM\SOFTWARE\Policies\YourCompany\MyUtility` (admin policy, read-only for the app) |
| Settings should roam across a company domain | `%APPDATA%` (Roaming), small file only |
| Store/MSIX app wants OS-managed settings | Packaged `ApplicationData.Current.LocalSettings` (WinRT) or Windows App SDK 2.0's `ApplicationData`, which now also works **unpackaged** (API surface **unverified**; check the 2.0 release notes before relying on it) |
| Cross-platform (Avalonia, Tauri, Electron) | JSON in the platform's app-data folder (section 2b) |

### Dapper vs EF Core on the desktop
| | Dapper (+ hand-written SQL) | EF Core (SQLite provider) |
|---|---|---|
| Start-up cost | Tiny | Model building on first use. Noticeable for a tray app at logon (no measurements here) |
| Migrations | Your own `user_version` runner (below) | `dotnet ef migrations add`, then `Database.Migrate()` at start-up |
| Trimming/AOT friendliness | Good (use Dapper's AOT source generator, `Dapper.AOT`, if you publish AOT — **unverified** current status) | Weaker (general knowledge, unverified); EF Core 10 has compiled-model / precompiled-query work aimed at AOT (**unverified** completeness) |
| Fit | Utilities with 3–10 tables | Apps with rich domain models and many relations |

## 2. Where files go

| Data | Folder | Notes |
|---|---|---|
| Settings, profiles, small DBs | `%LOCALAPPDATA%\YourCompany\MyUtility\` | Machine-specific and not synced. Use this by default |
| Settings that should follow a domain user | `%APPDATA%\YourCompany\MyUtility\` (Roaming) | Only in enterprise roaming setups. Keep files small |
| Logs, caches | `%LOCALAPPDATA%\YourCompany\MyUtility\logs`, `\cache` | Safe to delete |
| User documents (exports, vault the user wants to back up) | A user-chosen path (`SaveFileDialog`), default `Documents` | **Warn if it's inside a OneDrive / Dropbox folder** and the store is SQLite (see gotchas) |
| Never | The install folder (`%LOCALAPPDATA%\YourCompany.MyUtility\current\`) | Velopack **replaces `current\`** on every update |

- **MSIX/Store builds:** writes to AppData are redirected into a per-package location and deleted on uninstall. Add an "Open data folder" button that resolves the real path at runtime, and offer export before uninstall.
- **Portable mode:** a `data\` folder beside the launcher stub, never inside `current\`.

### 2a. Full "where does it go" table (Windows)

| Location | .NET API | Typical path | Scope | Use for | Don't use for |
|---|---|---|---|---|---|
| **Local AppData** | `Environment.GetFolderPath(SpecialFolder.LocalApplicationData)` | `C:\Users\<u>\AppData\Local` | This user, this PC | Settings, DBs, logs, caches, Velopack install | Anything you expect to follow the user to another PC |
| **Roaming AppData** | `SpecialFolder.ApplicationData` | `C:\Users\<u>\AppData\Roaming` | This user, roams with domain profiles | Small preferences in managed companies | Big files, caches, DBs (slows logon, sync conflicts) |
| **LocalLow** | No `SpecialFolder` value; `SHGetKnownFolderPath(FOLDERID_LocalAppDataLow)` | `C:\Users\<u>\AppData\LocalLow` | This user, low integrity | Data written by **low-integrity** sandboxed processes (browser plugins, some game engines like Unity write here) | Normal desktop apps — they don't need it |
| **ProgramData** | `SpecialFolder.CommonApplicationData` | `C:\ProgramData` | All users on the PC | Machine-wide data written by an **installer or service** (shared licence, service config) | Per-user data; anything a SYSTEM service trusts **unless you set an ACL**, because standard users can create files there by default |
| **Temp** | `Path.GetTempPath()` | `%LOCALAPPDATA%\Temp` | This user | Short-lived scratch files, deleted by you | Atomic-write temp files (use the **same folder** as the target so `File.Replace` works) |
| **Documents** | `SpecialFolder.MyDocuments` | Often redirected to OneDrive | This user, often cloud-synced | User-visible exports, backups the user owns | Live SQLite DBs (WAL files sync separately) |
| **Install folder** | `AppContext.BaseDirectory` | Velopack: `%LOCALAPPDATA%\<AppId>\current` | Replaced on update | Read-only app assets | Any writes |
| **Registry, per user** | `Registry.CurrentUser.CreateSubKey(@"Software\YourCompany\MyUtility")` | `HKCU\Software\…` | This user | Startup `Run` value, a handful of flags | Structured data, secrets, anything > a few KB |
| **Registry, machine** | `Registry.LocalMachine` | `HKLM\SOFTWARE\…` | All users, admin to write | Installer-written values, policy keys the app only reads | Anything the app writes at runtime (needs admin) |
| **MSIX virtualised AppData** | Same APIs as above (redirected) | `%LOCALAPPDATA%\Packages\<PackageFamilyName>\LocalCache\Local\…` and `\Roaming\…` | Per package; **deleted on uninstall** | Automatic for Store builds | Assuming the path is the classic one in support docs |
| **Packaged ApplicationData** | `Windows.Storage.ApplicationData.Current.LocalFolder` (WinRT) | `%LOCALAPPDATA%\Packages\<PFN>\LocalState` | Per package | Packaged WinUI/UWP-style apps | Unpackaged apps (throws), except via Windows App SDK 2.0's unpackaged `ApplicationData` (**unverified** API) |

Path helper used by the rest of this note:
Not run — check before use.
```csharp
public static class AppPaths
{
    public const string Company = "YourCompany", Product = "MyUtility";

    public static string Data { get; } = Resolve();
    public static string Logs => Ensure(Path.Combine(Data, "logs"));
    public static string Cache => Ensure(Path.Combine(Data, "cache"));
    public static string SettingsFile => Path.Combine(Data, "settings.json");

    private static string Resolve()
    {
        // Portable mode: a "data" folder next to the Velopack stub / exe's parent, never inside current\
        string? stubDir = Directory.GetParent(AppContext.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar))?.FullName;
        if (stubDir is not null && File.Exists(Path.Combine(stubDir, "portable.flag")))
            return Ensure(Path.Combine(stubDir, "data"));

        string root = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData,
                                                Environment.SpecialFolderOption.Create);
        return Ensure(Path.Combine(root, Company, Product));
    }

    private static string Ensure(string p) { Directory.CreateDirectory(p); return p; }
}
```
- `SpecialFolder` works on macOS/Linux too (it maps to `~/.local/share`, `~/.config` etc.; mapping details **unverified** per .NET version), so the same helper is a reasonable start for Avalonia.
- In an MSIX build, `GetFolderPath` returns the classic path but file operations are redirected. When you show the path to the user ("Open data folder"), resolve the real one; for packaged apps `ApplicationData.Current.LocalCacheFolder` gives the package root (**unverified** which subfolder the redirect uses on your build — test it).

### 2b. Cross-platform equivalents

| Platform / framework | App data (settings, DB) | Cache | Secrets | Notes |
|---|---|---|---|---|
| **Windows** | `%LOCALAPPDATA%\Company\App` | `…\cache` | DPAPI, Credential Manager | This note |
| **macOS** | `~/Library/Application Support/<bundle-id or App>` | `~/Library/Caches/<bundle-id>` | **Keychain** (Security framework) | Sandboxed apps get `~/Library/Containers/<bundle-id>/Data/…` automatically |
| **Linux** | `$XDG_DATA_HOME` (default `~/.local/share/app`) for data, `$XDG_CONFIG_HOME` (`~/.config/app`) for config | `$XDG_CACHE_HOME` (`~/.cache/app`) | **Secret Service / libsecret** (GNOME Keyring, KWallet) | Flatpak redirects these to `~/.var/app/<app-id>/…` |
| **.NET (any OS)** | `SpecialFolder.LocalApplicationData` / `ApplicationData` | — | No built-in cross-platform store; `ProtectedData` throws `PlatformNotSupportedException` off Windows | Use a keyring library (**unverified** package choice) or your own password-derived key |
| **Avalonia 11/12** | Same as .NET | — | Same as .NET | Avalonia 12 removed BinaryFormatter usage; never use it for settings |
| **Tauri 2** | `app.path().app_data_dir()` / `app_config_dir()` / `app_local_data_dir()` (Rust), `appDataDir()` (JS `@tauri-apps/api/path`) | `app_cache_dir()` | `keyring` crate (unverified); Stronghold plugin (status below) | Folder name comes from the `identifier` in `tauri.conf.json` |
| **Electron 45** | `app.getPath('userData')` (Windows: `%APPDATA%\<app name>`, i.e. **Roaming**) | `app.getPath('cache')` / `sessionData` | **`safeStorage`** (`encryptString` / `decryptString`; DPAPI on Windows, Keychain on macOS, kwallet/libsecret on Linux) | Electron's default `userData` is Roaming; move big data to Local yourself (**unverified** whether `sessionData` defaults differ on your version) |

## 3. Writing safely: atomic replace, locks and backups

Power loss, a crash, or antivirus scanning mid-write must never leave a half-written file.

Not run — check before use.
```csharp
using System.IO;

namespace MyUtility.Core.Storage;

public static class SafeFile
{
    /// Writes bytes so the target is always either the old or the new content.
    public static void WriteAtomic(string path, ReadOnlySpan<byte> bytes, int keepBackups = 5)
    {
        string dir = Path.GetDirectoryName(path)!;
        Directory.CreateDirectory(dir);
        string tmp = path + ".tmp";

        using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None,
                                       bufferSize: 4096, FileOptions.WriteThrough))
        {
            fs.Write(bytes);
            fs.Flush(flushToDisk: true);           // push through the OS cache before the swap
        }

        if (File.Exists(path))
        {
            RotateBackups(path, keepBackups);      // path.1.bak … path.N.bak
            Retry(() => File.Replace(tmp, path, path + ".1.bak", ignoreMetadataErrors: true));
        }
        else
        {
            File.Move(tmp, path);
        }
    }

    private static void RotateBackups(string path, int keep)
    {
        for (int i = keep - 1; i >= 1; i--)
        {
            string from = $"{path}.{i}.bak", to = $"{path}.{i + 1}.bak";
            if (File.Exists(from)) File.Move(from, to, overwrite: true);
        }
    }

    // AV scanners and indexers briefly lock freshly written files.
    private static void Retry(Action a, int attempts = 5)
    {
        for (int i = 1; ; i++)
        {
            try { a(); return; }
            catch (IOException) when (i < attempts) { Thread.Sleep(50 * i); }
            catch (UnauthorizedAccessException) when (i < attempts) { Thread.Sleep(50 * i); }
        }
    }
}
```
- `File.Replace` swaps in one call and keeps the previous version as `.bak`. It fails across volumes, so keep the temp file in the same folder.
- On macOS/Linux `File.Replace` maps to a rename-based implementation; atomic rename is the POSIX norm, so the pattern still holds (**unverified** whether the backup step is atomic there).
- A leftover `settings.json.tmp` at start-up means the last write died before the swap. Delete it; the real file is still the old good version.
- **Single-writer lock** for a vault or DB that two processes might open (the tray app and an elevated helper, for example). Hold a lock file for the whole session:
Not run — check before use.
```csharp
public sealed class DataLock : IDisposable
{
    private readonly FileStream _fs;
    public DataLock(string dataDir) =>
        _fs = new FileStream(Path.Combine(dataDir, ".lock"), FileMode.OpenOrCreate, FileAccess.ReadWrite,
                             FileShare.None, 1, FileOptions.DeleteOnClose);   // IOException if already held
    public void Dispose() => _fs.Dispose();
}
```
- **Backups:** keep the last 5 versions of vault/profile files (above). Add a weekly **"export to a file of your choice"** reminder for apps that hold the only copy of the user's secrets or writing. Local backups don't survive a dead disk. Strategy in general: [[Backups and Disaster Recovery]].

## 4. JSON documents with a schema version

For small data, put a version number in the document and migrate the raw JSON **before** deserialising into today's types.
Not run — check before use.
```csharp
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

public sealed record ProfileLibrary(int SchemaVersion, List<Profile> Profiles);
public sealed record Profile(string Id, string Name, int RefreshHz, string? Hotkey);

[JsonSerializable(typeof(ProfileLibrary))]
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
internal partial class StorageJson : JsonSerializerContext;

public static class ProfileLibraryStore
{
    public const int CurrentVersion = 3;

    public static ProfileLibrary Load(string path)
    {
        if (!File.Exists(path)) return new(CurrentVersion, []);
        var node = JsonNode.Parse(File.ReadAllBytes(path))!.AsObject();
        int v = node["schemaVersion"]?.GetValue<int>() ?? 1;
        if (v > CurrentVersion) throw new InvalidDataException("Created by a newer version of My Utility.");

        if (v < 2) { foreach (var p in node["profiles"]!.AsArray()) p!["refreshHz"] = p["hz"]?.DeepClone() ?? 60; v = 2; } // renamed field
        if (v < 3) { foreach (var p in node["profiles"]!.AsArray()) p!["id"] ??= Guid.NewGuid().ToString("N"); v = 3; }  // v3 added stable ids
        node["schemaVersion"] = v;

        return node.Deserialize(StorageJson.Default.ProfileLibrary)!;
    }

    public static void Save(string path, ProfileLibrary lib) =>
        SafeFile.WriteAtomic(path, JsonSerializer.SerializeToUtf8Bytes(lib with { SchemaVersion = CurrentVersion },
                                                                      StorageJson.Default.ProfileLibrary));
}
```
- **Downgrade rule:** an older app that finds a newer `schemaVersion` must refuse to write, so it can't destroy data. Tell the user to update.
- Keep a `tests/fixtures/profiles-v1.json`, `-v2.json` and so on, and unit-test that each one loads ([[Snapshot Testing with Verify]] is a nice fit).
- **Corrupt file at start-up** (power loss on a disk without write-through, a user edit with a typo): catch `JsonException`, rename the bad file to `settings.json.corrupt-2026-11-27T10-15-00`, load the newest `.bak` that parses, and tell the user once. Never silently reset to defaults over a file you couldn't read.
- System.Text.Json writes with invariant culture by default, so a settings file saved on a German PC loads on an English one ([[Localisation for Desktop Apps]]).

## 5. SQLite with Microsoft.Data.Sqlite

### Open, configure and migrate with `PRAGMA user_version`
Not run — check before use.
```csharp
using Microsoft.Data.Sqlite;

namespace MyUtility.Core.Storage;

public static class Database
{
    // Append-only. Never edit a shipped migration; add a new one.
    private static readonly string[] Migrations =
    [
        /* 1 */ """
                CREATE TABLE profile (
                    id          TEXT PRIMARY KEY,
                    name        TEXT NOT NULL,
                    json        TEXT NOT NULL,
                    updated_utc TEXT NOT NULL
                );
                """,
        /* 2 */ """
                ALTER TABLE profile ADD COLUMN hotkey TEXT NULL;
                CREATE INDEX ix_profile_name ON profile(name);
                """,
        /* 3 */ """
                CREATE TABLE history (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    profile_id TEXT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
                    applied_utc TEXT NOT NULL
                );
                """,
    ];

    public static SqliteConnection Open(string path, string? password = null)
    {
        var cs = new SqliteConnectionStringBuilder
        {
            DataSource = path,
            Mode = SqliteOpenMode.ReadWriteCreate,
            Password = password,          // only has an effect with a SQLCipher-enabled native library (section 6)
        }.ToString();

        var conn = new SqliteConnection(cs);
        conn.Open();
        Exec(conn, "PRAGMA journal_mode = WAL;");    // readers don't block the writer; crash-safe
        Exec(conn, "PRAGMA foreign_keys = ON;");     // off by default in SQLite
        Exec(conn, "PRAGMA busy_timeout = 5000;");   // wait instead of failing with SQLITE_BUSY
        Migrate(conn, path);
        return conn;
    }

    private static void Migrate(SqliteConnection conn, string path)
    {
        long current = (long)Scalar(conn, "PRAGMA user_version;")!;
        if (current > Migrations.Length)
            throw new InvalidOperationException("This database was created by a newer version of My Utility.");
        if (current == Migrations.Length) return;

        if (current > 0) BackupBeforeMigration(conn, path, current);

        for (int v = (int)current; v < Migrations.Length; v++)
        {
            using var tx = conn.BeginTransaction();
            using (var cmd = conn.CreateCommand())
            {
                cmd.Transaction = tx;
                cmd.CommandText = Migrations[v];
                cmd.ExecuteNonQuery();
            }
            using (var cmd = conn.CreateCommand())
            {
                cmd.Transaction = tx;
                cmd.CommandText = $"PRAGMA user_version = {v + 1};";   // a constant, not user input
                cmd.ExecuteNonQuery();
            }
            tx.Commit();                                               // each step is all-or-nothing
        }
    }

    private static void BackupBeforeMigration(SqliteConnection conn, string path, long fromVersion)
    {
        string backup = $"{path}.v{fromVersion}.bak";
        using var dest = new SqliteConnection($"Data Source={backup}");
        dest.Open();
        conn.BackupDatabase(dest);     // online backup API, consistent copy even in WAL mode
    }

    private static void Exec(SqliteConnection c, string sql) { using var cmd = c.CreateCommand(); cmd.CommandText = sql; cmd.ExecuteNonQuery(); }
    private static object? Scalar(SqliteConnection c, string sql) { using var cmd = c.CreateCommand(); cmd.CommandText = sql; return cmd.ExecuteScalar(); }
}
```
Querying with Dapper (always parameterised):
Not run — check before use.
```csharp
using Dapper;
var rows = conn.Query<ProfileRow>("SELECT id, name, json, hotkey FROM profile WHERE name LIKE $q ORDER BY name",
                                  new { q = $"%{search}%" });
```
The migration runner's fine print:
- SQLite stores `user_version` in the file header. Changing it inside the transaction is meant to commit or roll back together with the DDL (general SQLite knowledge, not re-verified this session).
- Some schema changes (dropping or renaming columns on old SQLite versions) need the "create new table, copy, drop, rename" dance. Write those as one migration string.
- `PRAGMA foreign_keys` is a no-op inside a transaction, which is why `Open` sets it before migrating. If a migration rebuilds a table, turn foreign keys off *before* `BeginTransaction` and back on after, then run `PRAGMA foreign_key_check` (general SQLite knowledge).
- Test every migration against fixture DBs from each shipped version (see Testing).

### SQLite settings quick reference

| PRAGMA / setting | Value | Why |
|---|---|---|
| `journal_mode` | `WAL` | Readers don't block the writer; crash-safe. Creates `-wal` and `-shm` side files |
| `synchronous` | `NORMAL` (with WAL) | Default `FULL` is safer on power loss; `NORMAL` is the common WAL pairing and still consistent, may lose the last commit (general SQLite knowledge) |
| `foreign_keys` | `ON` | Off by default |
| `busy_timeout` | `5000` | Wait up to 5 s for a lock instead of failing |
| `user_version` | integer | Your schema version |
| `integrity_check` | — | Run from a `--verify-data` CLI flag |
| `wal_checkpoint(TRUNCATE)` | — | Before copying/backing up the DB file manually; better still use `BackupDatabase` |
| `Pooling=False` (connection string) | — | When you must move/delete the file right after closing; or call `SqliteConnection.ClearAllPools()` |

## 6. SQLCipher: encrypting the whole SQLite file

**Status check 2026-11:** Microsoft's encryption page (last updated 2025-07-31) still documents this route and calls the bundle "an unsupported, open-source build of SQLCipher". On NuGet, `SQLitePCLRaw.bundle_e_sqlcipher` is now **marked deprecated ("legacy and is no longer maintained")**, latest 2.1.11 from 2025-03-07. Treat it as **not suitable for a new paid app**. Options:

| Option | Status (2026-11) | Notes |
|---|---|---|
| `SQLitePCLRaw.bundle_e_sqlcipher` | **Deprecated**, last 2.1.11 (2025-03-07) | Works for existing apps; no security fixes. Plan a migration |
| Zetetic's official **SQLCipher for .NET** (commercial) | **Unverified** package name and price | The supported upstream; read the licence |
| Other SQLite encryption builds (SQLiteCrypt, wxSQLite3 / SQLite3 Multiple Ciphers) | Named by Microsoft's page as alternatives; .NET packaging **unverified** | "Generally follow the same pattern" (Microsoft) |
| **Your own envelope-encrypted file** (section 8) | Fully under your control | Best fit for a password vault (whole file in memory) |
| Field-level encryption in plain SQLite | Your code | Encrypt sensitive columns with AES-GCM; metadata (row counts, timestamps) stays visible |

Microsoft's documented route (still valid mechanically):
Not run — check before use.
```powershell
dotnet remove package Microsoft.Data.Sqlite
dotnet add package Microsoft.Data.Sqlite.Core
dotnet add package SQLitePCLRaw.bundle_e_sqlcipher   # deprecated on NuGet; see table above
```
- Set the key with the **`Password`** connection-string keyword (`SqliteConnectionStringBuilder.Password`). Every page is encrypted. Use the builder, never string concatenation, to avoid connection-string injection.
- **Change the key** with `PRAGMA rekey`. PRAGMAs can't take parameters, so Microsoft's sample quotes the value through SQLite first:
Not run — check before use.
```csharp
static void Rekey(SqliteConnection conn, string newPassword)
{
    using var q = conn.CreateCommand();
    q.CommandText = "SELECT quote($newPassword);";
    q.Parameters.AddWithValue("$newPassword", newPassword);
    var quoted = (string)q.ExecuteScalar()!;

    using var rekey = conn.CreateCommand();
    rekey.CommandText = "PRAGMA rekey = " + quoted;
    rekey.ExecuteNonQuery();
}
```
- **Encrypting an existing plaintext DB** requires `sqlcipher_export()` into a new encrypted file. It can't be done in place.
- **Caveat:** the bundle is an **unsupported, open-source build** of SQLCipher (Microsoft's wording) and now deprecated on NuGet. Licensing of the bundle wasn't checked (unverified). Re-read the terms before you sell.
- **Where the key comes from:**
  - *Security app or encrypted journal*: derive it from the master password (section 8). Or better, generate a random DB key and wrap it with the password-derived key (envelope pattern).
  - *Productivity app*: generate a random 32-byte key on first run, store it DPAPI-protected (section 7), and pass it as Base64 in `Password`.

## 7. DPAPI: OS-bound protection for small secrets

Not run — check before use.
```csharp
// <PackageReference Include="System.Security.Cryptography.ProtectedData" />  (Windows only)
using System.Security.Cryptography;

public static class SecretStore
{
    private static readonly byte[] Entropy = "YourCompany.MyUtility.v1"u8.ToArray(); // app-specific; not a secret

    public static void Save(string path, ReadOnlySpan<byte> secret)
    {
        byte[] blob = ProtectedData.Protect(secret.ToArray(), Entropy, DataProtectionScope.CurrentUser);
        SafeFile.WriteAtomic(path, blob);
    }

    public static byte[]? Load(string path)
    {
        if (!File.Exists(path)) return null;
        try { return ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser); }
        catch (CryptographicException) { return null; }   // other user, other PC, or profile reset → treat as missing
    }
}
```
- **`CurrentUser`**: only code running as this user can unprotect.
- **`LocalMachine`**: any process on the PC can unprotect. **Don't use it for user secrets.**
- DPAPI blobs don't move. A copy restored to another PC or another account won't decrypt, by design. So **never make a DPAPI blob the only copy of a key that guards user data.** Always have the master password or a recovery key as the second path.
- An admin resetting a user's Windows password (as opposed to the user changing it) can make DPAPI-protected data unrecoverable (general knowledge, unverified).
- `ProtectedData` is Windows-only: on macOS/Linux it throws `PlatformNotSupportedException`. Wrap it behind an `ISecretStore` interface and pick Keychain / libsecret implementations per OS.
- **Credential Manager** is the alternative for tokens: P/Invoke `CredWriteW`/`CredReadW`, or WinRT `Windows.Security.Credentials.PasswordVault` from a `net10.0-windows10.0.19041.0` TFM (desktop support unverified). Users can see and delete entries in Control Panel, which is good for transparency.

### Credential Manager via P/Invoke (generic credential)
Not run — check before use. Struct layout from memory of `wincred.h`; verify or generate with CsWin32.
```csharp
using System.Runtime.InteropServices;

public static partial class CredStore
{
    private const int CRED_TYPE_GENERIC = 1, CRED_PERSIST_LOCAL_MACHINE = 2;

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct CREDENTIAL
    {
        public int Flags, Type;
        public string TargetName;
        public string? Comment;
        public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
        public int CredentialBlobSize;
        public nint CredentialBlob;
        public int Persist, AttributeCount;
        public nint Attributes;
        public string? TargetAlias, UserName;
    }

    [DllImport("advapi32", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool CredWriteW(ref CREDENTIAL cred, int flags);
    [DllImport("advapi32", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool CredReadW(string target, int type, int flags, out nint cred);
    [DllImport("advapi32")] private static extern void CredFree(nint buffer);

    // Target like "YourCompany.MyUtility/api-token". Blob max is 2560 bytes (CRED_MAX_CREDENTIAL_BLOB_SIZE, from memory).
    public static void Write(string target, ReadOnlySpan<byte> secret, string userName = "default")
    {
        nint blob = Marshal.AllocHGlobal(secret.Length);
        try
        {
            Marshal.Copy(secret.ToArray(), 0, blob, secret.Length);
            var c = new CREDENTIAL { Type = CRED_TYPE_GENERIC, TargetName = target, UserName = userName,
                                     CredentialBlob = blob, CredentialBlobSize = secret.Length,
                                     Persist = CRED_PERSIST_LOCAL_MACHINE };
            if (!CredWriteW(ref c, 0)) throw new System.ComponentModel.Win32Exception();
        }
        finally { Marshal.FreeHGlobal(blob); }
    }

    public static byte[]? Read(string target)
    {
        if (!CredReadW(target, CRED_TYPE_GENERIC, 0, out nint p)) return null;   // ERROR_NOT_FOUND (1168)
        try
        {
            var c = Marshal.PtrToStructure<CREDENTIAL>(p);
            var bytes = new byte[c.CredentialBlobSize];
            Marshal.Copy(c.CredentialBlob, bytes, 0, bytes.Length);
            return bytes;
        }
        finally { CredFree(p); }
    }
}
```
- `CRED_PERSIST_LOCAL_MACHINE` means "this user, persists across logons on this PC", not "all users" (the naming is confusing). `CRED_PERSIST_ENTERPRISE` roams (general knowledge).
- Credential Manager entries are protected by DPAPI underneath, so the same threat table applies.

### What DPAPI does and doesn't protect against

| Threat | DPAPI CurrentUser | Master-password vault (section 8) | SQLCipher, key in DPAPI |
|---|---|---|---|
| Another Windows account on the same PC reads the file | Protected | Protected | Protected |
| Laptop stolen, disk copied, no BitLocker | Only as strong as the user's Windows password (offline guessing) | Strong **if** the master password is strong | Same as DPAPI |
| File synced to the cloud or copied to USB | Useless to the attacker (and to the user on a new PC) | Protected, and portable for the user | Useless elsewhere |
| Malware running **as the same user** | **Not protected**: it can just call Unprotect | Not protected while the vault is **unlocked** (memory). A keylogger gets the master password | Not protected |
| Admin / SYSTEM attacker | Not protected | Not protected while unlocked | Not protected |
| User forgets the password | n/a | **Data is gone** unless you designed a recovery key | n/a |

Honest messaging for any app that encrypts user data: at-rest encryption protects **files at rest**. It can't protect a compromised, logged-in account. Say so in your security FAQ ([[Security Mistakes, Incidents and Threat Model]]).

## 8. Envelope encryption for an encrypted vault file

```mermaid
flowchart TD
    PW[Master password] -->|PBKDF2-HMAC-SHA256 600k iterations, salt<br/>or Argon2id| KEK[Key-encryption key KEK<br/>256-bit, never stored]
    KEK -->|AES-256-GCM unwrap| DEK[Data-encryption key DEK<br/>random 256-bit, stored only wrapped]
    DEK -->|AES-256-GCM, fresh nonce per save| VAULT[Vault payload<br/>JSON entries]
    DEK -. optional: DPAPI CurrentUser .-> REMEMBER[Remember-on-this-device blob<br/>%LOCALAPPDATA%]
    RK[Recovery key printed at setup] -->|wraps a second copy| DEK
    HDR[File header: magic, version, KDF params, salt, nonces] -->|authenticated as AAD| VAULT
```

Why the envelope:
- **Changing the password** re-wraps a 32-byte DEK. It doesn't re-encrypt the whole vault.
- **A recovery key** or **"remember on this device"** is simply another wrapped copy of the DEK.
- **KDF parameters** live in the header. You can raise iterations or switch to Argon2 on the next save.

**KDF settings** (OWASP Password Storage Cheat Sheet, checked):
- PBKDF2-HMAC-SHA256: **600,000 iterations**.
- PBKDF2-HMAC-SHA512: 220,000 iterations.
- Argon2id: at least **19 MiB memory, 2 iterations, parallelism 1**.

.NET has PBKDF2 built in (`Rfc2898DeriveBytes.Pbkdf2`, static one-shot, .NET 6+). There is no built-in Argon2 (none found as of 2026-11). Use a third-party package such as `Konscious.Security.Cryptography.Argon2` (unverified) or do the KDF in a Rust core with the RustCrypto `argon2` crate (unverified). Calibrate iterations on a low-end PC so unlocking takes about 0.5–1 s. Library choice guidance: [[Crypto Libraries - Don't Roll Your Own]].

### AES-GCM rules (do not break these)

| Rule | Value | Why |
|---|---|---|
| Key size | 32 bytes (AES-256) | |
| Nonce size | **12 bytes**, random per encryption | GCM's standard nonce size |
| Nonce reuse with the same key | **Never** | Reuse leaks the XOR of plaintexts and lets an attacker forge tags |
| Random-nonce budget | Stay well below ~2^32 encryptions per key (NIST guidance for random 96-bit nonces, general knowledge) | A vault saved 100 times a day is nowhere near it |
| Tag size | **16 bytes** (`new AesGcm(key, 16)`) | Shorter tags weaken integrity |
| AAD | Header bytes you need to be tamper-evident (magic, version, KDF params, nonces) | Changing them breaks decryption |
| Decrypt failure | `AuthenticationTagMismatchException` (.NET 8+, derives from `CryptographicException`) | Wrong key **or** tampered data — never return partial plaintext |

### File format v1

| Offset | Size | Field |
|---|---|---|
| 0 | 8 | Magic `MUVAULT1` |
| 8 | 2 | Format version (LE) = 1 |
| 10 | 1 | KDF id (1 = PBKDF2-SHA256) |
| 11 | 4 | KDF iterations (LE) |
| 15 | 16 | Salt |
| 31 | 12 | KEK nonce |
| 43 | 32 | Wrapped DEK |
| 75 | 16 | DEK tag |
| 91 | 12 | Data nonce (new on every save) |
| 103 | n | Ciphertext |
| 103+n | 16 | Data tag |

The DEK wrap authenticates bytes 0–30 (magic, version and KDF params) as associated data, so nobody can quietly lower the iteration count. The payload authenticates the whole 103-byte header.

**Nonce note for the key wrap:** the KEK nonce is only regenerated when the password changes (`WrapDek`), and a new **salt** is generated at the same time, so each wrap uses a new KEK. The KEK+nonce pair is therefore never reused. Don't "optimise" by keeping the salt on password change.

### Complete implementation (.NET 10)
Not run — check before use. Not audited; get a security review before selling.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

namespace MyUtility.Core.Vault;

public sealed class VaultFormatException(string message) : Exception(message);
public sealed class WrongPasswordException() : Exception("Wrong password, or the vault file was modified.");

internal static class VaultLayout
{
    public static ReadOnlySpan<byte> Magic => "MUVAULT1"u8;
    public const ushort Version = 1;
    public const byte KdfPbkdf2Sha256 = 1;
    public const int SaltLen = 16, NonceLen = 12, TagLen = 16, KeyLen = 32;
    public const int PreambleLen  = 8 + 2;                                    // magic + version
    public const int KdfParamsLen = 1 + 4 + SaltLen;                          // 21
    public const int KeyBlockLen  = KdfParamsLen + NonceLen + KeyLen + TagLen; // 81
    public const int HeaderLen    = PreambleLen + KeyBlockLen + NonceLen;      // 103
    public const int DefaultIterations = 600_000;                             // OWASP PBKDF2-HMAC-SHA256
    public const int MinIterations = 100_000, MaxIterations = 20_000_000;     // reject tampered/absurd params
}

/// An unlocked vault: holds the DEK in pinned memory until disposed.
public sealed class VaultSession : IDisposable
{
    private readonly byte[] _dek = GC.AllocateArray<byte>(VaultLayout.KeyLen, pinned: true); // GC won't copy it around
    private readonly byte[] _keyBlock = new byte[VaultLayout.KeyBlockLen];
    private bool _disposed;

    private VaultSession() { }

    /// New vault: random DEK wrapped with a key derived from the master password.
    public static VaultSession Create(ReadOnlySpan<char> password, int iterations = VaultLayout.DefaultIterations)
    {
        var s = new VaultSession();
        RandomNumberGenerator.Fill(s._dek);
        s.WrapDek(password, iterations);
        return s;
    }

    /// Unlock an existing file. Returns the session and the decrypted payload.
    public static (VaultSession Session, byte[] Plaintext) Open(ReadOnlySpan<byte> file, ReadOnlySpan<char> password)
    {
        if (file.Length < VaultLayout.HeaderLen + VaultLayout.TagLen || !file[..8].SequenceEqual(VaultLayout.Magic))
            throw new VaultFormatException("This is not a My Utility vault file.");
        ushort version = BinaryPrimitives.ReadUInt16LittleEndian(file.Slice(8, 2));
        if (version != VaultLayout.Version)
            throw new VaultFormatException($"Vault format {version} is not supported by this version of the app.");

        var s = new VaultSession();
        try
        {
            file.Slice(VaultLayout.PreambleLen, VaultLayout.KeyBlockLen).CopyTo(s._keyBlock);
            s.UnwrapDek(password);
            return (s, s.DecryptPayload(file));
        }
        catch { s.Dispose(); throw; }
    }

    /// Encrypt the payload with a fresh nonce. Call on every save.
    public byte[] Seal(ReadOnlySpan<byte> plaintext)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        var file = new byte[VaultLayout.HeaderLen + plaintext.Length + VaultLayout.TagLen];
        Span<byte> f = file;

        VaultLayout.Magic.CopyTo(f);
        BinaryPrimitives.WriteUInt16LittleEndian(f.Slice(8, 2), VaultLayout.Version);
        _keyBlock.CopyTo(f.Slice(VaultLayout.PreambleLen));
        Span<byte> nonce = f.Slice(VaultLayout.PreambleLen + VaultLayout.KeyBlockLen, VaultLayout.NonceLen);
        RandomNumberGenerator.Fill(nonce);                     // NEVER reuse a nonce with the same key

        ReadOnlySpan<byte> header = f[..VaultLayout.HeaderLen];
        Span<byte> ciphertext = f.Slice(VaultLayout.HeaderLen, plaintext.Length);
        Span<byte> tag = f.Slice(VaultLayout.HeaderLen + plaintext.Length, VaultLayout.TagLen);

        using var aes = new AesGcm(_dek, VaultLayout.TagLen);  // (key, tagSize) ctor; the key-only ctor is obsolete
        aes.Encrypt(nonce, plaintext, ciphertext, tag, associatedData: header);
        return file;
    }

    /// Re-wrap the same DEK under a new password (and/or stronger KDF). Then Seal + save.
    public void ChangePassword(ReadOnlySpan<char> newPassword, int iterations = VaultLayout.DefaultIterations)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        WrapDek(newPassword, iterations);
    }

    /// For "remember on this device": export the DEK protected by DPAPI (CurrentUser).
    public byte[] ExportDekForThisDevice(byte[] entropy) =>
        ProtectedData.Protect(_dek, entropy, DataProtectionScope.CurrentUser);

    public void Dispose()
    {
        if (_disposed) return;
        CryptographicOperations.ZeroMemory(_dek);
        _disposed = true;
    }

    // ---- internals ----

    private void WrapDek(ReadOnlySpan<char> password, int iterations)
    {
        if (iterations is < VaultLayout.MinIterations or > VaultLayout.MaxIterations)
            throw new ArgumentOutOfRangeException(nameof(iterations));

        Span<byte> kb = _keyBlock;
        kb[0] = VaultLayout.KdfPbkdf2Sha256;
        BinaryPrimitives.WriteInt32LittleEndian(kb.Slice(1, 4), iterations);
        Span<byte> salt = kb.Slice(5, VaultLayout.SaltLen);
        Span<byte> kekNonce = kb.Slice(5 + VaultLayout.SaltLen, VaultLayout.NonceLen);
        Span<byte> wrapped = kb.Slice(5 + VaultLayout.SaltLen + VaultLayout.NonceLen, VaultLayout.KeyLen);
        Span<byte> tag = kb.Slice(5 + VaultLayout.SaltLen + VaultLayout.NonceLen + VaultLayout.KeyLen, VaultLayout.TagLen);
        RandomNumberGenerator.Fill(salt);                      // new salt on every password change
        RandomNumberGenerator.Fill(kekNonce);

        Span<byte> kek = stackalloc byte[VaultLayout.KeyLen];
        try
        {
            Rfc2898DeriveBytes.Pbkdf2(password, salt, kek, iterations, HashAlgorithmName.SHA256);
            using var aes = new AesGcm(kek, VaultLayout.TagLen);
            aes.Encrypt(kekNonce, _dek, wrapped, tag, associatedData: WrapAad(kb));
        }
        finally { CryptographicOperations.ZeroMemory(kek); }
    }

    private void UnwrapDek(ReadOnlySpan<char> password)
    {
        ReadOnlySpan<byte> kb = _keyBlock;
        if (kb[0] != VaultLayout.KdfPbkdf2Sha256) throw new VaultFormatException("Unknown key-derivation method.");
        int iterations = BinaryPrimitives.ReadInt32LittleEndian(kb.Slice(1, 4));
        if (iterations is < VaultLayout.MinIterations or > VaultLayout.MaxIterations)
            throw new VaultFormatException("Implausible key-derivation parameters.");   // also stops a CPU-burn DoS

        ReadOnlySpan<byte> salt = kb.Slice(5, VaultLayout.SaltLen);
        ReadOnlySpan<byte> kekNonce = kb.Slice(5 + VaultLayout.SaltLen, VaultLayout.NonceLen);
        ReadOnlySpan<byte> wrapped = kb.Slice(5 + VaultLayout.SaltLen + VaultLayout.NonceLen, VaultLayout.KeyLen);
        ReadOnlySpan<byte> tag = kb.Slice(5 + VaultLayout.SaltLen + VaultLayout.NonceLen + VaultLayout.KeyLen, VaultLayout.TagLen);

        Span<byte> kek = stackalloc byte[VaultLayout.KeyLen];
        try
        {
            Rfc2898DeriveBytes.Pbkdf2(password, salt, kek, iterations, HashAlgorithmName.SHA256);
            using var aes = new AesGcm(kek, VaultLayout.TagLen);
            aes.Decrypt(kekNonce, wrapped, tag, _dek, associatedData: WrapAad(kb));
        }
        catch (CryptographicException) { throw new WrongPasswordException(); }   // tag mismatch = wrong password (or tampering)
        finally { CryptographicOperations.ZeroMemory(kek); }
    }

    private byte[] DecryptPayload(ReadOnlySpan<byte> file)
    {
        ReadOnlySpan<byte> header = file[..VaultLayout.HeaderLen];
        ReadOnlySpan<byte> nonce = header.Slice(VaultLayout.PreambleLen + VaultLayout.KeyBlockLen, VaultLayout.NonceLen);
        int ctLen = file.Length - VaultLayout.HeaderLen - VaultLayout.TagLen;
        var plaintext = new byte[ctLen];
        using var aes = new AesGcm(_dek, VaultLayout.TagLen);
        try
        {
            aes.Decrypt(nonce, file.Slice(VaultLayout.HeaderLen, ctLen), file.Slice(VaultLayout.HeaderLen + ctLen, VaultLayout.TagLen),
                        plaintext, associatedData: header);
        }
        catch (CryptographicException)
        {
            throw new VaultFormatException("The vault is damaged or was modified. Restore a backup.");   // password was right, data is not
        }
        return plaintext;
    }

    // Authenticate magic + version + KDF params with the key wrap.
    private static byte[] WrapAad(ReadOnlySpan<byte> keyBlock)
    {
        var aad = new byte[VaultLayout.PreambleLen + VaultLayout.KdfParamsLen];
        VaultLayout.Magic.CopyTo(aad);
        BinaryPrimitives.WriteUInt16LittleEndian(aad.AsSpan(8, 2), VaultLayout.Version);
        keyBlock[..VaultLayout.KdfParamsLen].CopyTo(aad.AsSpan(VaultLayout.PreambleLen));
        return aad;
    }
}
```
- `ProtectedData` lives in `System.Security.Cryptography` (same namespace) but needs the `System.Security.Cryptography.ProtectedData` package and is Windows-only. Put `ExportDekForThisDevice` behind `[SupportedOSPlatform("windows")]` if the core library is cross-platform.
- `Pbkdf2(ReadOnlySpan<char> password, …)` encodes the password as UTF-8 internally. Normalise the password (`string.Normalize(NormalizationForm.FormC)`) before calling, or a user who types the same password with a different keyboard/IME may be locked out (general knowledge; decide once and record it in the format spec).

### "Remember on this device" (DPAPI-wrapped DEK)
Not run — check before use.
```csharp
// After a successful password unlock, if the user ticks "Remember on this device":
byte[] blob = session.ExportDekForThisDevice("YourCompany.MyUtility.dek.v1"u8.ToArray());
SafeFile.WriteAtomic(Path.Combine(AppPaths.Data, "device.key"), blob);

// Next start: try the blob first; on CryptographicException (other user/PC, profile reset) fall back to the password.
// Opening with a raw DEK needs an extra VaultSession.OpenWithDek(file, dek) entry point that skips UnwrapDek —
// keep it internal and zero the DEK array after copying it into the session.
```
- Offer "Forget this device" that deletes `device.key`, and delete it automatically when the master password changes.
- Treat this as a convenience that lowers security to "whoever can run code as this Windows user". Say so in the UI.

### Using it: open, edit, save
Not run — check before use.
```csharp
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;

// Example payload: a 2FA authenticator's accounts (the vault format itself doesn't care what the JSON holds)
public sealed record AuthenticatorData(int SchemaVersion, List<AccountEntry> Entries);
public sealed record AccountEntry(Guid Id, string Issuer, string AccountName, string Secret, int Digits, DateTimeOffset Updated);

[JsonSerializable(typeof(AuthenticatorData))]
internal partial class AuthenticatorJson : JsonSerializerContext;

public sealed class AuthenticatorStore : IDisposable
{
    private readonly string _path;
    private VaultSession? _session;
    public AuthenticatorData? Data { get; private set; }

    public AuthenticatorStore(string path) => _path = path;

    public void Unlock(ReadOnlySpan<char> password)
    {
        var (session, plaintext) = VaultSession.Open(File.ReadAllBytes(_path), password);
        try { Data = JsonSerializer.Deserialize(plaintext, AuthenticatorJson.Default.AuthenticatorData); }
        finally { CryptographicOperations.ZeroMemory(plaintext); }
        _session = session;
    }

    public void Save()
    {
        if (_session is null || Data is null) throw new InvalidOperationException("Vault is locked.");
        byte[] plaintext = JsonSerializer.SerializeToUtf8Bytes(Data, AuthenticatorJson.Default.AuthenticatorData);
        try { SafeFile.WriteAtomic(_path, _session.Seal(plaintext), keepBackups: 5); }
        finally { CryptographicOperations.ZeroMemory(plaintext); }
    }

    public void Lock()          // call on auto-lock timer, session lock (SystemEvents.SessionSwitch), sleep
    {
        _session?.Dispose(); _session = null; Data = null;
        GC.Collect();           // best effort; managed strings may still linger (see limits below)
    }

    public void Dispose() => Lock();
}
```
**Honest limits in .NET:**
- `string` is immutable and the GC may copy it, so secrets held as `string` (the `Secret` in `AccountEntry`, or a password typed into a WPF `TextBox`) can't be reliably wiped. Mitigations: use `PasswordBox` (it uses `SecureString` internally), decrypt individual fields only on demand, keep the vault locked most of the time, and auto-lock. Note Microsoft discourages `SecureString` for new code because it gives limited protection on .NET Core (general knowledge) — the real defence is short unlock windows.
- A Rust core with `zeroize` gives you stronger guarantees (see [[Windows Desktop Stack Picks]] and [[Rust for App Developers]]).

### Other vault hardening
- Auto-lock after N minutes idle, on Windows lock (`SystemEvents.SessionSwitch` → `SessionLock`) and on sleep (`SystemEvents.PowerModeChanged`). Wiring: [[IPC and Background Workers]] Pattern 3.
- Clear the clipboard after 30 s, and set `CanIncludeInClipboardHistory` to 0 when copying secrets ([[Notifications Settings Logging and System Integration]], [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).
- `SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)` (Windows 10 2004+) keeps the vault out of screenshots. It is not a DRM guarantee.
- Never log decrypted data or exception messages that contain entry fields. Sentry gets an allow-list ([[Desktop Testing Crash Reporting and CI]]).
- Get a security review before you sell. Crypto formats are easy to get subtly wrong. This sample has not been audited (the [[Security Code Review Checklist - Apps That Hold Secrets]] applies to any vault format).

## 9. Tauri / Rust side

Checked against Tauri 2.12.7 (2026-11-18).

| Need | Crate / plugin | Status |
|---|---|---|
| Simple key-value settings | `tauri-plugin-store` (`app.store("store.json")?`, `set`/`get` with `serde_json::Value`, JS `load('store.json', { autoSave: false })`, permission `store:default`) | Verified on v2.tauri.app |
| App folders | `app.path().app_data_dir()`, `app_config_dir()`, `app_local_data_dir()`, `app_cache_dir()`, `app_log_dir()` (Rust); `appDataDir()` etc. in `@tauri-apps/api/path` | General knowledge of Tauri 2 path API; exact list **unverified** |
| SQLite | `rusqlite` with the `bundled` feature, or `sqlx`, or `tauri-plugin-sql` | Unverified here |
| SQLCipher | `rusqlite` with a `bundled-sqlcipher` feature | Unverified |
| AES-GCM / Argon2 | RustCrypto `aes-gcm`, `argon2`, `zeroize` | Unverified here |
| OS credential store | `keyring` crate (Credential Manager on Windows, Keychain on macOS, Secret Service on Linux) | Unverified |
| Encrypted secret store plugin | Tauri Stronghold plugin | Unverified, including its maintenance status (there were signs it would be deprecated in favour of OS keychains; **check before adopting**) |

Not run — check before use.
```rust
use tauri_plugin_store::StoreExt;
use serde_json::json;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .setup(|app| {
            let store = app.store("settings.json")?;
            if store.get("theme").is_none() { store.set("theme", json!("System")); }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running app");
}
```
For a vault, keep the crypto in Rust commands (`unlock`, `save`, `lock`). Only send individual decrypted fields to the webview, on demand. Never send the whole vault.

## 10. Electron side (brief)

Checked against Electron 45.5.0 (2026-11-24).
- Data folder: `app.getPath('userData')` — Roaming on Windows by default. Call `app.setPath('userData', …)` **before** `app.whenReady()` if you want Local (**unverified** that this is still the recommended way).
- Settings: a JSON file written atomically (write temp + `fs.rename`), or a small library such as `electron-store` (**unverified** current version).
- Secrets: `safeStorage.isEncryptionAvailable()` then `safeStorage.encryptString(token)` → store the Buffer; `decryptString(buf)` later. On Linux without a keyring it can fall back to a weak/plain backend — check `safeStorage.getSelectedStorageBackend()` and warn (**unverified** API name on your version).
- Never store secrets in `localStorage` in the renderer.

## 11. Testing storage code

| Test | How | Expect |
|---|---|---|
| Round trip | Create → Seal → Open with the same password | Same bytes |
| Wrong password | Open with a different password | `WrongPasswordException` |
| Tampering | Flip one byte in each region (header, wrapped DEK, ciphertext, tag) in a loop | Every case throws. None returns data |
| Downgraded KDF | Patch iterations in the header to 1 | `VaultFormatException` (bounds check) or a wrap failure (AAD) |
| Truncation | Cut the file at random lengths | `VaultFormatException`, never a crash |
| Power loss | A helper process writes in a loop and the test kills it with `Process.Kill()` at random times, 500 iterations | The file always opens as either the old or the new version, never corrupt |
| Migration | Fixture DB or JSON for **every shipped schema version** in `tests/fixtures/` | Opens, ends at the latest `user_version`, data intact |
| Newer-version guard | A fixture with `user_version` = latest + 1 | Refuses to open for writing, with a friendly message |
| Concurrency | Two processes take `DataLock` | The second gets `IOException`, so you can show "already open" |
| KDF timing | Benchmark `Pbkdf2` at 600k on the slowest supported PC | Unlock in ≤ ~1 s, else consider Argon2 tuning ([[Benchmarks and Performance Tests]]) |
| Real-world paths | Username with spaces/Unicode, OneDrive-redirected folders, a read-only folder | Clear errors, no data loss ([[Desktop Testing Crash Reporting and CI]]) |
| Nonce uniqueness | Seal the same plaintext 10,000 times | All data nonces differ; all ciphertexts differ |

Not run — check before use.
```csharp
[Fact]
public void Any_single_byte_flip_is_detected()
{
    using var s = VaultSession.Create("correct horse".AsSpan(), iterations: 100_000);
    byte[] file = s.Seal("""{"schemaVersion":1,"entries":[]}"""u8);
    for (int i = 0; i < file.Length; i++)
    {
        var copy = (byte[])file.Clone();
        copy[i] ^= 0x01;
        Assert.ThrowsAny<Exception>(() => VaultSession.Open(copy, "correct horse".AsSpan()).Session.Dispose());
    }
}
```
Use 100,000 iterations in tests (the minimum the format accepts) to keep the suite fast. Production uses the default. More test patterns: [[Integration Tests with SQLite and Testcontainers]], [[Property-Based Testing and Fuzzing]].

## Quick reference

| Task | API |
|---|---|
| Local AppData path | `Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)` |
| Atomic swap with backup | `File.Replace(tmp, path, backupPath, ignoreMetadataErrors: true)` |
| Flush to disk | `FileStream.Flush(flushToDisk: true)` + `FileOptions.WriteThrough` |
| JSON without reflection | `[JsonSerializable]` context + `JsonSerializer.Serialize(value, Ctx.Default.Type)` |
| Raw JSON migration | `JsonNode.Parse(...)!.AsObject()` |
| SQLite schema version | `PRAGMA user_version` |
| SQLite online backup | `SqliteConnection.BackupDatabase(dest)` |
| Release pooled file handles | `SqliteConnection.ClearAllPools()` |
| DPAPI | `ProtectedData.Protect/Unprotect(data, entropy, DataProtectionScope.CurrentUser)` |
| Random bytes | `RandomNumberGenerator.Fill(span)` / `GetBytes(n)` |
| PBKDF2 | `Rfc2898DeriveBytes.Pbkdf2(password, salt, output, iterations, HashAlgorithmName.SHA256)` |
| AES-GCM | `new AesGcm(key, tagSizeInBytes: 16)`; `Encrypt(nonce12, pt, ct, tag16, aad)` |
| Wipe a buffer | `CryptographicOperations.ZeroMemory(span)` |
| Constant-time compare | `CryptographicOperations.FixedTimeEquals(a, b)` |
| Pinned array | `GC.AllocateArray<byte>(n, pinned: true)` |
| Registry per-user key | `Registry.CurrentUser.CreateSubKey(@"Software\YourCompany\MyUtility")` |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| `SqliteException: SQLite Error 5: 'database is locked'` (SQLITE_BUSY) | A second connection is writing, or a long reader without WAL | `journal_mode=WAL`, `busy_timeout`, one writer connection per process |
| `SqliteException: SQLite Error 26: 'file is not a database'` | Wrong key, or the plain `Microsoft.Data.Sqlite` package (no SQLCipher) is still referenced; or opening an encrypted DB without a key | Remove `Microsoft.Data.Sqlite`. Keep only `.Core` + the SQLCipher native library; check the key |
| `SqliteException: SQLite Error 11: 'database disk image is malformed'` | Corruption (sync tool, bad disk, copying the file without `-wal`) | Restore the `.bak`; run `PRAGMA integrity_check`; keep live DBs out of synced folders |
| Can't delete or move the DB file after `Close()` | Microsoft.Data.Sqlite **pools connections** and keeps the file open | `SqliteConnection.ClearAllPools()` before moving or deleting |
| SQLite DB corrupt after sync | The DB lives in OneDrive/Dropbox and the `-wal`/`-shm` files synced separately | Keep live DBs in `%LOCALAPPDATA%`. Export snapshots to synced folders |
| `File.Replace` throws `IOException` intermittently | Antivirus or indexer holding the new file | Retry with backoff (see `SafeFile`) |
| `IOException: The process cannot access the file because it is being used by another process` on `.lock` | Another instance (or the elevated helper) holds `DataLock` | Show "already open in another window"; use single-instance hand-off |
| Settings "vanish" after a Store install | MSIX AppData virtualisation | Resolve paths at runtime, and add an "Open data folder" button |
| Settings lost after every update | Data written under `AppContext.BaseDirectory` (Velopack `current\`) | Move to `%LOCALAPPDATA%\YourCompany\MyUtility`; migrate on first run of the fixed version |
| `CryptographicException` from `ProtectedData.Unprotect` ("Key not valid for use in specified state" / "The data is invalid") | Blob made by another user/PC, a reset profile, or an admin password reset | Treat it as missing. Fall back to the master password or recovery key |
| `PlatformNotSupportedException` from `ProtectedData` | Running on macOS/Linux (Avalonia, tests on a Linux CI runner) | `ISecretStore` per OS; skip DPAPI tests with `OperatingSystem.IsWindows()` |
| `AuthenticationTagMismatchException` (.NET 8+) / `CryptographicException: The computed authentication tag did not match the input authentication tag` | Wrong key, wrong nonce, wrong AAD, or tampered/corrupt data | Wrong password → ask again; right password → "vault damaged, restore a backup". Check you pass the **same AAD** bytes on encrypt and decrypt |
| `ArgumentException` on `AesGcm.Encrypt` ("The specified nonce is not a valid size") | Nonce not 12 bytes, or tag length not matching the constructor | 12-byte nonce, `new AesGcm(key, 16)` with a 16-byte tag span |
| `SYSLIB` obsolete warning on `new AesGcm(key)` | The key-only constructor is obsolete in .NET 8+ | `new AesGcm(key, 16)` |
| Obsolete warnings on `new Rfc2898DeriveBytes(...)` | Constructors marked obsolete in recent .NET (reported in .NET 10 as SYSLIB0060, unverified) | Use the static `Rfc2898DeriveBytes.Pbkdf2(...)` |
| NuGet warning: `SQLitePCLRaw.bundle_e_sqlcipher` is deprecated | Package marked legacy/unmaintained | Plan a move to a supported SQLCipher build or the envelope vault file |
| Unlock takes 5+ s on old laptops | KDF too heavy for the hardware | Store iterations per vault, so calibrate at creation. Show a progress indicator |
| Data from a newer version overwritten by an old build | No downgrade guard | Check `schemaVersion`/`user_version` > current and refuse to write |
| `JsonException` loading settings after a crash | Partially written file (no atomic write) or user edit | Atomic writes; on load failure fall back to the newest parsable `.bak` |

## Worked example
**Goal:** upgrade a 2FA authenticator's vault from PBKDF2 (format v1, above) to Argon2id key derivation without ever risking the user's only copy, and do the matching (simpler) migration for an audio-switcher tray app's profile library.

**Step 1 — decide the rule:** the KDF upgrade happens **on the next successful unlock**, because that is the only moment you hold the master password. The DEK does not change, so the entries are not re-encrypted; only the key block (KDF params + wrapped DEK) is rewritten.

**Step 2 — back up, then rewrap, then write atomically.**

Not run — check before use. Not audited; get a security review before selling.
```csharp
public void UnlockAndUpgrade(ReadOnlySpan<char> password)
{
    byte[] file = File.ReadAllBytes(_path);
    var (session, plaintext) = VaultSession.Open(file, password);   // v1 or v2, header says which
    try
    {
        Data = JsonSerializer.Deserialize(plaintext, AuthenticatorJson.Default.AuthenticatorData);
        _session = session;

        if (session.Kdf is KdfKind.Pbkdf2Sha256)                     // you add Kdf + Rewrap to VaultSession
        {
            var backup = _path + $".pre-argon2-{DateTime.UtcNow:yyyyMMddHHmmss}.bak";
            File.Copy(_path, backup, overwrite: false);              // keep the old file until the new one opens
            session.Rewrap(password, new Argon2idParams(MemoryKiB: 64 * 1024, Iterations: 3, Parallelism: 1));
            Save();                                                  // SafeFile.WriteAtomic: temp → flush → File.Replace
            using var check = VaultSession.Open(File.ReadAllBytes(_path), password).Session; // prove it reopens
            File.Delete(backup);                                     // or keep N days; it's still encrypted
        }
    }
    finally { CryptographicOperations.ZeroMemory(plaintext); }
}
```
- Bump the file **format** version to 2 and keep the v1 reader forever; the AAD covers the new KDF id and parameters so they can't be downgraded in the file.
- Argon2id parameters above are a common desktop choice (64 MiB, t=3, p=1); the minimum in the TL;DR (19 MiB, t=2, p=1) is the floor, not the target. Measure unlock time on a slow laptop and aim for well under a second.
- A build that only knows v1 must refuse to open (and never overwrite) a v2 file: "This vault was saved by a newer version."

**Step 3 — the audio-switcher profile library** is plain JSON, so the migration is a schema step, not crypto.

Not run — check before use.
```csharp
// profiles.json  v1: { "schemaVersion": 1, "profiles": [ { "name": "Gaming", "volume": 80 } ] }
// profiles.json  v2: per-device levels: { "schemaVersion": 2, "profiles": [ { "name": "Gaming", "levels": { "*": 80 } } ] }
static JsonObject MigrateProfiles(JsonObject doc)
{
    int v = doc["schemaVersion"]?.GetValue<int>() ?? 1;
    if (v > 2) throw new NewerDataException(v);                       // never write data from a newer build
    if (v == 1)
    {
        foreach (var p in doc["profiles"]!.AsArray().OfType<JsonObject>())
        {
            int level = p["volume"]!.GetValue<int>();
            p.Remove("volume");
            p["levels"] = new JsonObject { ["*"] = level };           // "*" = all output devices
        }
        doc["schemaVersion"] = 2;
    }
    return doc;
}
```

**Step 4 — test both** with fixture files from every released version (`tests/fixtures/vault-v1.bin` made from test data, `profiles-v1.json`), plus a truncated file and a file with a lowered iteration count, which must fail authentication.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Location | All data under `%LOCALAPPDATA%\Company\App` (or the platform equivalent); nothing next to the exe |
| Durability | Atomic writes (temp file + replace), SQLite in WAL mode with proper transactions, automatic backup before every migration; a power cut mid-save never corrupts the main file |
| Migrations | Versioned settings and schema; every migration has a test that loads a real file from the previous version |
| Secrets | Tokens and keys protected with DPAPI / Credential Manager (Windows), Keychain (macOS), Secret Service (Linux) or a user-password-derived key (Argon2id) for zero-knowledge apps |
| Encryption | Authenticated encryption (AES-GCM or XChaCha20-Poly1305) from a vetted library; unique nonces; keys never logged or written in plain text |
| User control | Export in an open format, import, "open data folder" and "delete my data" all exist |
| Recovery | Corrupt files are detected, moved aside and reported; the app starts with defaults instead of crashing |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `File.WriteAllText` directly over the settings file | Write to a temp file, flush, then `File.Replace`/`File.Move(overwrite: true)` |
| Hand-rolled crypto (AES-CBC without MAC, static IVs, `Rfc2898DeriveBytes` with low iterations) | AES-GCM/ChaCha20-Poly1305; Argon2id (or PBKDF2-SHA256 with high iterations) for passwords |
| Storing tokens in `settings.json` | DPAPI/Credential Manager/Keychain |
| Using `BinaryFormatter` | Removed from modern .NET; use System.Text.Json (source-generated) or MessagePack |
| Opening SQLite from multiple processes without WAL and busy timeouts | WAL mode, `busy_timeout`, one writer process where possible |
| Deleting user data on uninstall without asking | Keep by default; ask explicitly |
| No backups before migrations | Copy the old file to `backups\` with the version in the name first |

## Pitfalls

- **Writing next to the exe.** Velopack wipes `current\`; MSIX makes the install folder read-only.
- **`File.WriteAllText` directly over the real file.** A crash mid-write leaves a truncated settings file. Always temp + flush + replace.
- **Temp file in `%TEMP%` instead of the target folder.** `File.Replace` across volumes fails.
- **Saving settings with `CurrentCulture`.** `1,5` vs `1.5`: the file breaks when the user changes region.
- **Live SQLite in OneDrive/Dropbox.** WAL side files sync separately and corrupt the DB.
- **DPAPI as the only key.** New PC, reinstalled Windows or an admin password reset = data gone.
- **`DataProtectionScope.LocalMachine` for user secrets.** Every process on the PC can read them.
- **Reusing an AES-GCM nonce**, or deriving it from a counter you reset on restart. Random 12 bytes every Seal.
- **Not authenticating the KDF parameters.** An attacker lowers the iteration count in the file to speed up cracking. The AAD in this format prevents it.
- **Catching the decrypt exception and returning empty data.** That silently "loses" the vault on the next save.
- **Sending the whole decrypted vault to a webview** (Tauri/Electron). Send single fields on demand.
- **Trusting a deprecated crypto package** (`bundle_e_sqlcipher`) for a new paid security product.
- **Granting Everyone write on a `ProgramData` folder** that a SYSTEM service reads. Users can then plant config the service trusts.

## Checklist

- [ ] Data folder resolved once (`AppPaths`), never the install folder; portable mode handled.
- [ ] Every write goes through `SafeFile.WriteAtomic`; 5 rolling backups for user data.
- [ ] Schema version in every JSON document and DB; append-only migrations; fixture per shipped version.
- [ ] Older build refuses to write newer data, with a friendly message.
- [ ] SQLite opened with WAL, `foreign_keys=ON`, `busy_timeout`; pools cleared before file moves.
- [ ] Secrets in DPAPI/Credential Manager (Windows), Keychain/libsecret elsewhere; never in plain JSON or logs.
- [ ] Vault: PBKDF2 600k (or Argon2id ≥ 19 MiB/t=2), AES-256-GCM, fresh 12-byte nonce, 16-byte tag, header as AAD, keys zeroed, tamper tests pass.
- [ ] "Open data folder", "Back up now", "Restore from backup…" in Settings.
- [ ] Security review booked before selling a vault product.

## Key takeaways
- JSON for small whole-file data, SQLite for anything you query, and an encrypted vault (envelope pattern) or a supported SQLCipher build for secrets.
- **Every write is atomic** (temp file, flush, `File.Replace`) and keeps rolling backups. Data never lives in the install folder.
- Schema versions go in the data, migrations are append-only and tested against fixtures, and old builds refuse to write newer data.
- DPAPI CurrentUser is great for tokens and device keys, useless against same-user malware, and must never hold the only copy of a data key.
- For vaults: PBKDF2-SHA256 at 600k iterations (or Argon2id 19 MiB/t=2), AES-256-GCM with a fresh nonce per save, the header authenticated as AAD, keys zeroed, and an audit before you sell.

## Feature ideas to reuse
- "Open data folder", "Back up now" and "Restore from backup…" buttons in every app's Settings page.
- A vault health check on unlock: if the KDF iterations are below today's default, silently re-wrap on the next save.
- A printable recovery-key sheet (a second wrapped copy of the DEK) during vault setup, with a "have you saved it?" confirmation.
- A `--verify-data` CLI flag that opens every store read-only, runs `PRAGMA integrity_check`, and reports. It's handy for support tickets.
- "Export everything" (settings + profiles as one zip) before uninstall — especially important for MSIX builds, whose data is deleted on uninstall.

## FAQ
**JSON or SQLite for app data?** JSON for settings and small whole-file data; SQLite as soon as you query, filter or grow past a few thousand records. See the decision guide in section 1.

**Where exactly do files go?** `%LOCALAPPDATA%\YourCompany\AppName\` for app data, never the install folder. Full table in section 2a and [[Windows Paths Registry and Protocol Handlers Reference]].

**Is DPAPI enough to protect an encrypted vault?** No. DPAPI is fine for "remember on this device" and tokens, but it doesn't stop same-user malware and must never hold the only copy of the key. The vault is protected by the master password via the envelope format.

**PBKDF2 or Argon2id?** Argon2id if you can take a maintained library; otherwise PBKDF2-HMAC-SHA256 with 600,000 iterations. Store the KDF id and parameters in the authenticated header so you can upgrade later (worked example).

**Can I still use SQLCipher in .NET?** `SQLitePCLRaw.bundle_e_sqlcipher` is deprecated on NuGet. Use the custom vault file, or a supported commercial SQLCipher build (**unverified** packaging and price).

**How do I avoid corrupting files on crash or power loss?** Temp file in the same folder, flush to disk, `File.Replace` with backups. Never `File.WriteAllText` over the real file.

**Can the vault live in OneDrive?** A single encrypted vault file synced whole is fine with atomic replace; a live SQLite database with WAL files in a synced folder is not.

**How do I wipe secrets from memory in .NET?** You can't fully: strings are immutable and the GC copies objects. Keep unlock windows short, decrypt fields on demand, zero byte arrays with `CryptographicOperations.ZeroMemory`, and see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

## Unverified / changes fast

- Windows App SDK 2.0 `ApplicationData` for unpackaged apps: feature confirmed in "What's new", exact API and storage location not checked.
- Zetetic SQLCipher for .NET package name, licence and price; .NET packaging of other SQLite encryption builds.
- LiteDB encryption warning; LiteDB 6 still prerelease (as of 2026-10).
- `Konscious.Security.Cryptography.Argon2`, `Dapper.AOT`, EF Core 10 AOT status.
- SYSLIB0060 diagnostic ID for `Rfc2898DeriveBytes` constructors.
- DPAPI behaviour after an admin password reset.
- Credential Manager struct layout and blob size limit (from memory).
- Tauri path API names, `keyring`, `rusqlite` features, Stronghold maintenance status.
- Electron `userData` default details, `safeStorage` backend API, `electron-store`.
- .NET `SpecialFolder` mappings on macOS/Linux.

## Real-world references
- [[Reference Repos - Security and Password Apps]] — KeePassXC (KDBX 4 with Argon2), Bitwarden and others: real vault formats to compare with this one.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — the LastPass 2022 vault theft and low-iteration legacy vaults: why KDF parameters must be upgradable.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — where shipped apps keep data and how they migrate it.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 9106 (Argon2), NIST SP 800-38D (GCM) and related specs.
- [[Secure Coding Quick Checks by Stack]], [[Data Formats and Serialisation Cheat Sheet]] and [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] — Build Kit checks for the crypto, JSON and file handling here.
- DPAPI `ProtectedData`: https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.protecteddata
- AES-GCM in .NET: https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.aesgcm
- Microsoft.Data.Sqlite overview: https://learn.microsoft.com/en-us/dotnet/standard/data/sqlite/

## Sources
- https://learn.microsoft.com/en-us/dotnet/standard/data/sqlite/encryption — SQLCipher route, `Password` keyword, `PRAGMA rekey` with `quote()`, "unsupported, open-source build"; page updated 2025-07-31 (checked 2026-11)
- https://www.nuget.org/packages/SQLitePCLRaw.bundle_e_sqlcipher — deprecated as legacy, no longer maintained; latest 2.1.11 (2025-03-07) (checked 2026-11)
- https://www.nuget.org/packages/LiteDB — LiteDB 5.0.21 stable
- https://www.litedb.org/docs/connection-string/ — LiteDB connection options
- https://github.com/litedb-org/LiteDB/releases — v6 prerelease
- https://learn.microsoft.com/en-us/dotnet/standard/security/how-to-use-data-protection — DPAPI usage
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.dataprotectionscope — CurrentUser vs LocalMachine
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.aesgcm — `(key, tagSize)` constructor
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.rfc2898derivebytes.pbkdf2 — static PBKDF2
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — 600k / 220k iterations, Argon2id 19 MiB t=2 p=1
- https://learn.microsoft.com/en-us/windows/win32/dataxchg/clipboard-formats — clipboard history exclusion
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity — `WDA_EXCLUDEFROMCAPTURE`
- https://v2.tauri.app/plugin/store/ — tauri-plugin-store API
- https://v2.tauri.app/release/ — Tauri 2.12.7 (2026-11-18) (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 (2026-11-24) (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/whats-new/whats-new-for-developers — Windows App SDK 2.0: ApplicationData for unpackaged apps (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.7.0 stable (2026-11-17) (checked 2026-11)
- https://avaloniaui.net/blog/avalonia-12 — BinaryFormatter usage removed (checked 2026-11)
- https://docs.velopack.io/packaging/operating-systems/windows — install layout, `current\` replaced on update

## Related
- [[TOTP Authenticator Build Guide]] · [[Password Manager Architecture]] — full secrets-app designs that use this kind of format
- [[Crypto Libraries - Don't Roll Your Own]] — which primitives and libraries to trust
- [[Vault Formats and Import-Export]] — getting data in and out
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — protecting the unlocked state
- [[Security Code Review Checklist - Apps That Hold Secrets]] — review before selling
- [[Notifications Settings Logging and System Integration]] — settings service and export/import
- [[Windows Paths Registry and Protocol Handlers Reference]] — folder and registry lookup table
- [[IPC and Background Workers]] — auto-lock on session lock, single-writer processes
- [[Schema Design Indexes and Migrations]] · [[Databases SQL Engines and NoSQL]] — deeper database design
- [[Offline-first and Sync]] — syncing local data between devices
- [[Cross-Platform Desktop Frameworks Compared]] — storage differences per framework
- [[Desktop Starter Template]] · [[Packaging and Installers]]
- [[Document Files - Open, Save, Recent Files and Autosave]] — user documents: atomic saves, recovery and file formats
