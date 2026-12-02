---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, integration-tests, sqlite, testcontainers]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Integration-test .NET apps against real infrastructure: SQLite files and in-memory databases, migration tests across every shipped version, files, named pipes, HTTP with in-process fake servers, ASP.NET Core APIs with WebApplicationFactory, and Postgres via Testcontainers 4.x on a Linux CI job."
use-when: ["testing database code or EF Core migrations", "making sure users can upgrade from any old version without data loss", "testing file saves, file locking, IPC or HTTP clients for real", "testing an ASP.NET Core licence or sync API end to end", "setting up Testcontainers for Postgres in xUnit v3"]
stack: [csharp, dotnet, sqlite, efcore, testcontainers, postgres, aspnetcore, xunit]
level: intermediate
verified: 2026-11-28
---

# Integration Tests with SQLite and Testcontainers

> [!summary] TL;DR
> - Integration tests run code against **real** infrastructure and catch what fakes can't: SQL typos, migration order, file locking, encoding, transactions.
> - Desktop: test against **real SQLite** (temp file per test for realism, `:memory:` for speed). **Not** the EF Core InMemory provider.
> - Keep a **synthetic database/settings file from every shipped version** and test every upgrade path, including a failing step leaving the database untouched.
> - Files, pipes, HTTP: real temp folders, real named pipes with unique names, in-process fake servers (WireMock.Net or a minimal API). APIs: `WebApplicationFactory`.
> - Server side: **Testcontainers** (`Testcontainers.PostgreSql` 4.16.0 seen, `Testcontainers.XunitV3`), pinned image tags, run on an `ubuntu-latest` CI job.

## Use this note when

- You're testing storage, migrations, files, IPC or HTTP clients.
- You run a small backend (licence server, sync API, webhook handler) and want real-database tests.
- **Read instead:** storage design → [[Local Data Storage and Encryption]]; schema and migration design → [[Schema Design Indexes and Migrations]]; unit-level fakes → [[Test Doubles Mocking and OS Seams]]; IPC design → [[IPC and Background Workers]].

Desktop apps mostly need **local** integration tests (SQLite, files, IPC). **Testcontainers** comes in when you have a server side, such as a licence or sync API backed by Postgres.

## Local storage: test against real SQLite

`Microsoft.Data.Sqlite` ships its own SQLite build (through SQLitePCLRaw bundles), so tests use the same engine version as the app on every machine. Keep the bundle package version identical in app and tests (central package management does this for you).

### Option A: a temporary database file per test (most realistic)

A real file behaves like production: WAL mode, file locks, the journal, and what happens when the folder is read-only.

Not run — check before use.
```csharp
public sealed class SqliteFileFixture : IAsyncLifetime
{
    public string Path { get; private set; } = "";
    public string ConnectionString => $"Data Source={Path};Pooling=False";

    public ValueTask InitializeAsync()
    {
        var dir = Directory.CreateTempSubdirectory("db-tests-").FullName;
        Path = System.IO.Path.Combine(dir, "app.db");
        return ValueTask.CompletedTask;
    }

    public ValueTask DisposeAsync()
    {
        SqliteConnection.ClearAllPools();
        Directory.Delete(System.IO.Path.GetDirectoryName(Path)!, recursive: true);
        return ValueTask.CompletedTask;
    }
}
```

`Pooling=False` (or `ClearAllPools`) stops the delete from failing because a pooled connection still holds the file.

### Option B: in-memory SQLite (fast)

The database lives only while the connection stays open, so open it once per test and keep it open:

Not run — check before use.
```csharp
public sealed class InMemoryDb : IDisposable
{
    public SqliteConnection Connection { get; } = new("Data Source=:memory:");
    public InMemoryDb() { Connection.Open(); Schema.Apply(Connection); }
    public void Dispose() => Connection.Dispose();
}
```

If code under test opens its *own* connections, use a shared-cache named in-memory database (`Data Source=file:test1?mode=memory&cache=shared`) with a unique name per test, and keep one "anchor" connection open for the test's lifetime.

### EF Core

Test with the **SQLite provider**, not the EF Core InMemory provider. The InMemory provider isn't a relational database (no SQL, no constraints, different transaction behaviour), and Microsoft's EF Core testing guidance advises against it for this purpose (from memory, not re-checked this session).

Not run — check before use.
```csharp
var options = new DbContextOptionsBuilder<AppDbContext>()
    .UseSqlite(db.Connection)
    .Options;
await using var ctx = new AppDbContext(options);
await ctx.Database.MigrateAsync();   // run the real migrations, not EnsureCreated
```

Add a test that fails when someone changes the model without adding a migration. EF Core 8+ has `context.Database.HasPendingModelChanges()` (**unverified** name/version); otherwise compare `dotnet ef migrations has-pending-model-changes` in CI.

Not run — check before use.
```csharp
[Fact]
public void Model_has_no_unmigrated_changes()
{
    using var db = new InMemoryDb();
    using var ctx = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(db.Connection).Options);
    ctx.Database.HasPendingModelChanges().ShouldBeFalse();
}
```

## Migration tests (the ones that save you)

Users skip versions. Someone on 1.2 jumps straight to 2.5. Test every path:

Not run — check before use.
```csharp
public class MigrationTests
{
    [Fact]
    public async Task Empty_database_migrates_to_latest()
    {
        using var db = new InMemoryDb();
        await Migrator.UpgradeAsync(db.Connection);
        (await Schema.VersionAsync(db.Connection)).ShouldBe(Schema.Latest);
    }

    [Theory]
    [InlineData("app.v1_2.db")]
    [InlineData("app.v2_0.db")]
    [InlineData("app.v2_4.db")]
    public async Task Real_old_databases_upgrade_without_data_loss(string fixture)
    {
        var path = CopyFixtureToTemp($"TestData/Databases/{fixture}");
        await using var conn = new SqliteConnection($"Data Source={path};Pooling=False");
        await conn.OpenAsync();

        var before = await Counts.ReadAsync(conn);         // rows per table before
        await Migrator.UpgradeAsync(conn);
        var after = await Counts.ReadAsync(conn);

        after.Profiles.ShouldBe(before.Profiles);
        (await Schema.VersionAsync(conn)).ShouldBe(Schema.Latest);
    }

    [Fact]
    public async Task Migration_is_atomic_when_a_step_fails()
    {
        var path = CopyFixtureToTemp("TestData/Databases/app.v2_0.db");
        await using var conn = new SqliteConnection($"Data Source={path};Pooling=False");
        await conn.OpenAsync();

        var migrator = Migrator.WithFailingStep(version: 7);
        await Should.ThrowAsync<MigrationException>(() => migrator.UpgradeAsync(conn));

        (await Schema.VersionAsync(conn)).ShouldBe(6);     // untouched, not half-migrated
    }

    [Fact]
    public async Task Running_migrations_twice_is_harmless()
    {
        using var db = new InMemoryDb();
        await Migrator.UpgradeAsync(db.Connection);
        await Should.NotThrowAsync(() => Migrator.UpgradeAsync(db.Connection));
    }

    [Fact]
    public async Task Newer_database_than_app_is_refused_not_damaged()
    {
        var path = CopyFixtureToTemp("TestData/Databases/app.future.db");  // schema version Latest + 1
        await using var conn = new SqliteConnection($"Data Source={path};Pooling=False");
        await conn.OpenAsync();
        await Should.ThrowAsync<DatabaseTooNewException>(() => Migrator.UpgradeAsync(conn));
    }

    private static string CopyFixtureToTemp(string fixture)
    {
        var dir = Directory.CreateTempSubdirectory("mig-").FullName;
        var dest = Path.Combine(dir, Path.GetFileName(fixture));
        File.Copy(fixture, dest);
        return dest;
    }
}
```

The "newer than app" test matters for betas: a tester who downgrades from beta to stable must get a clear message, not a corrupted database ([[Beta Testing and Manual QA]]).

**At every release, save a database (or settings file) created by that version into `TestData/`.** Use synthetic data and never a real user's file. Combine this with [[Snapshot Testing with Verify]] to snapshot the upgraded schema:

Not run — check before use.
```csharp
[Fact]
public async Task Latest_schema_matches_snapshot()
{
    using var db = new InMemoryDb();
    await Migrator.UpgradeAsync(db.Connection);
    var ddl = await db.Connection.QueryScalarsAsync<string>("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY name");
    await Verify(string.Join("\n\n", ddl));
}
```

`QueryScalarsAsync` stands for your own helper or Dapper's `QueryAsync<string>`.

## Other local integration points

| What | Test with |
|---|---|
| Atomic settings save (write temp file, then rename) | A real temp folder. Simulate a crash by killing between steps, or test the recovery path directly |
| File locking (another process has the file open) | Open a `FileStream` with `FileShare.None` in the test, then call your code |
| Unicode and long paths | Temp folder named `Tést Ü 漢字` and paths over 260 characters |
| Read-only or full folder | Set the folder read-only in the test; check for a clear error, not a crash |
| Named-pipe IPC between app and helper/service | Start a real server and client in-process on a unique pipe name. See [[IPC and Background Workers]] |
| HTTP clients (licence check, update feed) | A local fake server: ASP.NET Core minimal API in-process, or WireMock.Net |
| Single-instance mutex | Two `SingleInstance` objects with a unique mutex name per test |

Not run — check before use.
```csharp
[Fact]
public async Task Save_reports_locked_file_instead_of_crashing()
{
    var dir = Directory.CreateTempSubdirectory("lock-").FullName;
    var path = Path.Combine(dir, "settings.json");
    await File.WriteAllTextAsync(path, "{}");

    await using (var hold = new FileStream(path, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
    {
        var store = new SettingsStore(path);
        var result = await store.TrySaveAsync(Settings.Default, TestContext.Current.CancellationToken);
        result.ShouldBe(SaveResult.FileLocked);
    }
}

[Fact]
public async Task Interrupted_save_keeps_previous_file()
{
    var dir = Directory.CreateTempSubdirectory("atomic-").FullName;
    var path = Path.Combine(dir, "settings.json");
    await new SettingsStore(path).SaveAsync(Settings.Default with { Hotkey = "Ctrl+F9" }, CancellationToken.None);

    var failing = new SettingsStore(path, failAfterTempWrite: true);   // test hook: throw before the rename
    await Should.ThrowAsync<IOException>(() =>
        failing.SaveAsync(Settings.Default with { Hotkey = "Ctrl+F10" }, CancellationToken.None));

    new SettingsStore(path).Load().Hotkey.ShouldBe("Ctrl+F9");
}

[Fact]
public async Task Pipe_round_trip()
{
    var name = $"myapp-test-{Guid.NewGuid():N}";
    await using var server = new HelperPipeServer(name);
    var serving = server.RunAsync(TestContext.Current.CancellationToken);

    await using var client = await HelperPipeClient.ConnectAsync(name, TimeSpan.FromSeconds(5));
    (await client.PingAsync()).ShouldBe("pong");
}
```

The `failAfterTempWrite` constructor flag is a test hook. Keep hooks like this `internal` and expose them with `InternalsVisibleTo` to the test project.

### HTTP: a fake server in-process

Not run — check before use.
```csharp
[Fact]
public async Task Licence_client_handles_server_500_with_retry()
{
    await using var server = await FakeLicenceServer.StartAsync(respond: [500, 500, 200]);
    var client = new LicenceClient(new HttpClient { BaseAddress = server.Url });

    var result = await client.ValidateAsync("KEY-1", TestContext.Current.CancellationToken);

    result.Status.ShouldBe(LicenceStatus.Valid);
    server.RequestCount.ShouldBe(3);
}
```

A tiny `FakeLicenceServer` built on ASP.NET Core minimal APIs (port 0 = random free port):

Not run — check before use.
```csharp
public sealed class FakeLicenceServer : IAsyncDisposable
{
    private readonly WebApplication _app;
    private int _count;
    public Uri Url { get; private set; } = null!;
    public int RequestCount => _count;

    private FakeLicenceServer(WebApplication app) => _app = app;

    public static async Task<FakeLicenceServer> StartAsync(int[] respond)
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        var app = builder.Build();
        var server = new FakeLicenceServer(app);
        app.MapPost("/v1/validate", () =>
        {
            var i = Interlocked.Increment(ref server._count) - 1;
            var code = respond[Math.Min(i, respond.Length - 1)];
            return code == 200 ? Results.Json(new { status = "valid" }) : Results.StatusCode(code);
        });
        await app.StartAsync();
        server.Url = new Uri(app.Urls.First());
        return server;
    }

    public async ValueTask DisposeAsync() { await _app.StopAsync(); await _app.DisposeAsync(); }
}
```

The test project needs `<FrameworkReference Include="Microsoft.AspNetCore.App" />`.

## Testing your own ASP.NET Core API: `WebApplicationFactory`

For a licence or sync API ([[ASP.NET Core Minimal API Zero to Deployed]]), `Microsoft.AspNetCore.Mvc.Testing` hosts the real app in memory:

Not run — check before use.
```csharp
public class LicenceApiTests(PostgresFixture db) : IClassFixture<PostgresFixture>
{
    private HttpClient CreateClient() =>
        new WebApplicationFactory<Program>()
            .WithWebHostBuilder(b => b.UseSetting("ConnectionStrings:Licences", db.ConnectionString))
            .CreateClient();

    [Fact]
    public async Task Third_activation_is_rejected()
    {
        var client = CreateClient();
        var key = await db.SeedKeyAsync(maxActivations: 2);

        (await client.PostAsJsonAsync("/v1/activate", new { key, machine = "PC-1" })).EnsureSuccessStatusCode();
        (await client.PostAsJsonAsync("/v1/activate", new { key, machine = "PC-2" })).EnsureSuccessStatusCode();
        var third = await client.PostAsJsonAsync("/v1/activate", new { key, machine = "PC-3" });

        third.StatusCode.ShouldBe(HttpStatusCode.Conflict);
    }
}
```

Minimal-API projects need `public partial class Program;` at the end of `Program.cs` so the test can reference it.

## Testcontainers for server-side pieces

If you run a licence server, sync service or webhook handler (for example with Postgres), Testcontainers starts a throwaway Docker container per test run.

- Packages: `Testcontainers.PostgreSql` (module, **4.16.0** seen on the NuGet feed) and `Testcontainers.XunitV3` (xUnit v3 integration; `Testcontainers.Xunit` is the v2 package).
- 4.0.0 (the last major) reworked `IImage` property names, removed Azure SQL Edge and the Papercut module, and made missing Docker resources throw instead of being ignored.
- Current docs show the image passed to the builder **constructor** (`new PostgreSqlBuilder("postgres:16-alpine")`); older examples use `.WithImage(...)`. Use whichever your version doesn't mark obsolete.
- The xUnit integration offers `ContainerFixture<TBuilder, TContainer>` for sharing one container per class, or per assembly with an `[assembly: AssemblyFixture(...)]` attribute. In v3 you can also get the fixture from `TestContext.Current.GetFixture<T>()` (**unverified** method name).
- Docker Desktop runs on Windows 11 Home through WSL 2.

Not run — check before use.
```csharp
using Testcontainers.PostgreSql;

public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _pg = new PostgreSqlBuilder()
        .WithImage("postgres:16-alpine")      // pin the image tag: "latest" breaks builds later
        .Build();

    public string ConnectionString => _pg.GetConnectionString();

    public async ValueTask InitializeAsync()
    {
        await _pg.StartAsync();
        await LicenceDb.MigrateAsync(ConnectionString);
    }

    public ValueTask DisposeAsync() => _pg.DisposeAsync();

    public Task<string> SeedKeyAsync(int maxActivations) =>
        new LicenceRepository(ConnectionString).CreateAsync(maxActivations);
}

public class LicenceRepositoryTests(PostgresFixture db) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task Activation_limit_is_enforced_in_sql()
    {
        var repo = new LicenceRepository(db.ConnectionString);
        var key = await repo.CreateAsync(maxActivations: 2);

        await repo.ActivateAsync(key, "PC-1");
        await repo.ActivateAsync(key, "PC-2");
        await Should.ThrowAsync<ActivationLimitException>(() => repo.ActivateAsync(key, "PC-3"));
    }
}
```

### Resetting data between tests

Each test should start from a known state. Options, cheapest first:
1. Each test creates its own rows with unique keys and only reads those.
2. Wrap each test in a transaction and roll it back (doesn't work if the code under test commits its own transactions).
3. Truncate tables after each test. Respawn is a popular library for this (**unverified** current status).
4. A new database per test class (`CREATE DATABASE test_<guid>` from the container's admin connection).

**CI:** run container-based tests in an `ubuntu-latest` job. Keep the Windows job for desktop and unit tests. Running Linux containers on hosted Windows runners isn't something I'd rely on (**unverified**). Pipelines are in [[Desktop Testing Crash Reporting and CI]].

Not run — check before use.
```yaml
server-integration:
  runs-on: ubuntu-latest           # Docker is available on hosted Ubuntu runners
  timeout-minutes: 20
  steps:
    - uses: actions/checkout@v7     # major version unverified
    - uses: actions/setup-dotnet@v6
      with: { global-json-file: global.json }
    - run: dotnet test --project tests/LicenceServer.IntegrationTests -c Release
```

Node/TypeScript backends ([[Node and TypeScript APIs with Hono and Fastify]]) have `testcontainers` on npm with a similar API; Python has `testcontainers` on PyPI.

## Keep integration tests fast and isolated

- Each test gets its own database or schema, or wraps its work in a transaction that's rolled back.
- Share expensive things (a container) per class or assembly. Never share mutable data between tests.
- Keep them in their own project so `dotnet test --project tests/MyApp.Core.Tests` stays near-instant.
- Clean up temp folders in `DisposeAsync`, and use a `"…-tests-"` prefix so leftovers are easy to spot.
- Under xUnit v3 4.0's test-case parallelism, anything with a fixed name (pipe, mutex, port, file) must be unique per test.

## Integration tests outside .NET

| Stack | Real database in tests | Notes |
|---|---|---|
| Node / TypeScript | `@testcontainers/postgresql` (Testcontainers for Node) or `better-sqlite3` / `node:sqlite` on a temp file | Run migrations (Prisma `migrate deploy`, Drizzle `migrate`) in `beforeAll`, never `db push` |
| Python | `sqlite3` on `tmp_path` (worked example below), `testcontainers` for Postgres, or a GitHub Actions service container | pytest fixtures give each test its own file |
| Rust | `sqlx::test` attribute creates a fresh test database per test (Postgres/MySQL/SQLite) | Needs `DATABASE_URL` pointing at a server for Postgres |
| Roblox | No local DataStore; use a fake with failure injection for unit tests and a **separate test place** with real DataStores for integration ([[Testing Roblox Games]]) | Studio's "Enable Studio Access to API Services" writes to the place's real DataStores; never point it at the live place |
| Godot / Unity | Save files on a temp path (`user://` redirected in tests, `Application.temporaryCachePath`) | Test the real serializer, not a mocked one |

### GitHub Actions service container instead of Testcontainers

For a Linux CI job, a service container is simpler than Testcontainers and works in any language:

Not run — check before use.
```yaml
jobs:
  integration:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17-alpine          # pin the major you run in production
        env:
          POSTGRES_PASSWORD: test          # throwaway value for a CI-only container
          POSTGRES_DB: app_test
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 5s --health-timeout 5s --health-retries 10
    env:
      DATABASE_URL: postgres://postgres:test@localhost:5432/app_test
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npx prisma migrate deploy
      - run: npx vitest run --project integration
```

Trade-off: a service container is shared by the whole job, so tests must clean up (transaction rollback per test, or truncate between tests); Testcontainers can give each test class its own database. Action major versions are as used elsewhere in this section (**unverified** for 2026-12).

## Concurrency: the bug fakes can't find

Most "paid twice", "item duplicated" and "streak counted twice" bugs are **read-then-write races**: two requests read the same old value, both decide to act, both write. An in-memory fake runs them one after another and never shows it. Only a test against the real database with real concurrent connections does. The fix is almost always to let the database do the check in one statement (`UPDATE ... WHERE condition` and check the affected row count, `INSERT ... ON CONFLICT DO NOTHING`, a unique constraint, or `SELECT ... FOR UPDATE` in Postgres).

## Decision guide

| Testing… | Use |
|---|---|
| SQL, constraints, migrations (desktop) | SQLite temp file or `:memory:` |
| EF Core queries | EF Core + SQLite provider, real migrations |
| Postgres-specific SQL (JSONB, locking) | Testcontainers Postgres |
| Your own HTTP API | `WebApplicationFactory` + Testcontainers database |
| A client of someone else's HTTP API | In-process fake server / WireMock.Net |
| Files: logic only | `MockFileSystem` (unit) |
| Files: locking, rename, Unicode | Real temp folder (integration) |

## Worked example

**Target: the vault parser's SQLite index cache.** The parser reads an Obsidian-style Markdown vault and caches notes and links in `index.db` so searches don't re-read thousands of notes each time. The schema is versioned with `PRAGMA user_version`. Three things must hold: an old cache upgrades without losing rows, a failed upgrade leaves the cache exactly as it was, and a cache written by a newer (beta) build is refused rather than damaged.

**Step 1 — a migrator with one transaction for all steps.** SQLite DDL is transactional, so `CREATE TABLE`, `ALTER TABLE` and `PRAGMA user_version` all roll back together.

**Step 2 — tests against a real temp file**, `Pooling=False` so the folder can be deleted.

**Step 3 — one test per guarantee, plus the EF Core guard.**

Ran with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed: 6 of 6; xunit.v3 4.0.3, Microsoft.Data.Sqlite 10.0.15, Microsoft.EntityFrameworkCore.Sqlite 10.0.15).
```csharp
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace VaultTools.Core;

// Index cache for the vault parser: notes and links, versioned with PRAGMA user_version.
public static class IndexMigrator
{
    public static readonly string[][] Steps =
    [
        ["CREATE TABLE notes(path TEXT PRIMARY KEY, title TEXT NOT NULL)"],                                     // v1
        ["CREATE TABLE links(src TEXT NOT NULL REFERENCES notes(path), target TEXT NOT NULL)",
         "CREATE INDEX ix_links_target ON links(target)"],                                                      // v2
        ["ALTER TABLE notes ADD COLUMN updated TEXT",
         "UPDATE notes SET updated = '1970-01-01'"],                                                            // v3
    ];
    public static int Latest => Steps.Length;

    public static int Version(SqliteConnection c)
    {
        using var cmd = c.CreateCommand(); cmd.CommandText = "PRAGMA user_version";
        return Convert.ToInt32(cmd.ExecuteScalar());
    }

    public static void Upgrade(SqliteConnection c, int? failAtVersion = null)
    {
        var v = Version(c);
        if (v > Latest) throw new InvalidOperationException($"Index version {v} is newer than this app ({Latest}).");
        using var tx = c.BeginTransaction();          // all steps or none
        for (var next = v + 1; next <= Latest; next++)
        {
            foreach (var sql in Steps[next - 1])
            {
                using var cmd = c.CreateCommand(); cmd.Transaction = tx; cmd.CommandText = sql; cmd.ExecuteNonQuery();
            }
            if (failAtVersion == next) throw new IOException($"simulated failure at v{next}");
            using var ver = c.CreateCommand(); ver.Transaction = tx; ver.CommandText = $"PRAGMA user_version = {next}"; ver.ExecuteNonQuery();
        }
        tx.Commit();
    }
}

public sealed class IndexDb(DbContextOptions<IndexDb> o) : DbContext(o)
{
    public DbSet<NoteRow> Notes => Set<NoteRow>();
}
public sealed class NoteRow { public required string Path { get; set; } public required string Title { get; set; } public int Id { get; set; } }

public class IndexMigrationTests
{
    private static SqliteConnection TempDb(out string dir)
    {
        dir = Directory.CreateTempSubdirectory("vault-index-tests-").FullName;
        var c = new SqliteConnection($"Data Source={Path.Combine(dir, "index.db")};Pooling=False");
        c.Open();
        return c;
    }

    [Fact]
    public void Empty_db_upgrades_to_latest()
    {
        using var c = TempDb(out _);
        IndexMigrator.Upgrade(c);
        Assert.Equal(IndexMigrator.Latest, IndexMigrator.Version(c));
    }

    [Fact]
    public void V1_db_keeps_its_rows()
    {
        using var c = TempDb(out _);
        using (var cmd = c.CreateCommand())
        {
            cmd.CommandText = "CREATE TABLE notes(path TEXT PRIMARY KEY, title TEXT NOT NULL); INSERT INTO notes VALUES('Home.md','Home'); PRAGMA user_version = 1;";
            cmd.ExecuteNonQuery();
        }
        IndexMigrator.Upgrade(c);
        using var q = c.CreateCommand(); q.CommandText = "SELECT title || '|' || updated FROM notes";
        Assert.Equal("Home|1970-01-01", q.ExecuteScalar());
    }

    [Fact]
    public void Failing_step_leaves_db_untouched()
    {
        using var c2 = TempDb(out _);
        using (var cmd = c2.CreateCommand()) { cmd.CommandText = "CREATE TABLE notes(path TEXT PRIMARY KEY, title TEXT NOT NULL); PRAGMA user_version = 1;"; cmd.ExecuteNonQuery(); }
        Assert.Throws<IOException>(() => IndexMigrator.Upgrade(c2, failAtVersion: 3));
        Assert.Equal(1, IndexMigrator.Version(c2));
        using var q = c2.CreateCommand(); q.CommandText = "SELECT count(*) FROM sqlite_master WHERE name = 'links'";
        Assert.Equal(0L, q.ExecuteScalar());             // v2 table rolled back too
    }

    [Fact]
    public void Newer_db_is_refused()
    {
        using var c = TempDb(out _);
        using (var cmd = c.CreateCommand()) { cmd.CommandText = "PRAGMA user_version = 99"; cmd.ExecuteNonQuery(); }
        Assert.Throws<InvalidOperationException>(() => IndexMigrator.Upgrade(c));
        Assert.Equal(99, IndexMigrator.Version(c));
    }

    [Fact]
    public void Temp_folder_can_be_deleted_after_test()
    {
        var c = TempDb(out var dir);
        IndexMigrator.Upgrade(c);
        c.Dispose();
        Directory.Delete(dir, recursive: true);          // Pooling=False: no lingering file handle
        Assert.False(Directory.Exists(dir));
    }

    [Fact]
    public void Ef_core_reports_pending_model_changes_when_no_migration_exists()
    {
        using var conn = new SqliteConnection("Data Source=:memory:"); conn.Open();
        using var ctx = new IndexDb(new DbContextOptionsBuilder<IndexDb>().UseSqlite(conn).Options);
        Assert.True(ctx.Database.HasPendingModelChanges());   // no migrations in this assembly yet
    }
}
```

**What the run settled:**
- `Database.HasPendingModelChanges()` exists and works in EF Core **10.0.15** (it returned `true` for a model with no migrations). In a real project the test asserts `False` after `dotnet ef migrations add`.
- The "failing step" test proves the v2 `links` table rolled back with the v3 failure: SQLite DDL inside one transaction is all-or-nothing, including `PRAGMA user_version`.
- `Pooling=False` let `Directory.Delete` succeed immediately after `Dispose()`.

**Step 4 — add the real fixtures.** At each release, save an `index.db` built by that version from a small synthetic vault into `TestData/Databases/` and add a theory row, exactly like the generic `MigrationTests` above. Snapshot the final DDL with Verify ([[Snapshot Testing with Verify]]).

**Step 5 — run them in their own project** (`tests/VaultTools.IntegrationTests`) so the unit project stays instant, and add a CI step that fails if any `vault-index-tests-*` temp folders are left behind.

### Second worked example: a Discord bot's daily claim under concurrent clicks (ran 2026-12-01)

**Target:** a Python bot (discord.py or similar) stores wallets in SQLite. Users double-click the "Claim" button, and two shards can handle interactions for the same user. Question: can a user be paid twice?

Ran on 2026-12-01 on Windows with Python 3.15.0, pytest 9.2.0 and the standard-library `sqlite3`, five runs: every run gave `3 passed, 1 xfailed`. The `xfail(strict=True)` test documents the race: in a standalone check of the racy version with a 50 ms gap between read and write, 20 simultaneous clicks paid out **8 or 9 times** (800–900 coins instead of 100). With a 5 ms gap, SQLite's lock back-off serialised the clicks and the race did **not** show, which is why the gap stands in for a realistic `await` (an API call or log write) between read and write.

```python
# economy.py — daily claim stored in SQLite, safe under concurrent clicks
import sqlite3

DAY = 24 * 60 * 60

SCHEMA = """
CREATE TABLE IF NOT EXISTS wallets (
  user_id    INTEGER PRIMARY KEY,
  balance    INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  last_daily INTEGER NOT NULL DEFAULT 0
);
"""

def connect(path: str) -> sqlite3.Connection:
    con = sqlite3.connect(path, timeout=5, isolation_level=None)   # autocommit; we use explicit statements
    con.execute("PRAGMA journal_mode=WAL")
    con.execute("PRAGMA busy_timeout=5000")
    con.executescript(SCHEMA)
    return con

def claim_daily_racy(con: sqlite3.Connection, user_id: int, now: int, amount: int = 100, between=lambda: None) -> bool:
    """Read-then-write: looks fine in single-threaded tests, double-pays under concurrency."""
    con.execute("INSERT OR IGNORE INTO wallets(user_id) VALUES (?)", (user_id,))
    (last,) = con.execute("SELECT last_daily FROM wallets WHERE user_id=?", (user_id,)).fetchone()
    if now - last < DAY:
        return False
    between()                     # in a real bot: an `await` (logging, another query) sits here
    con.execute("UPDATE wallets SET balance = balance + ?, last_daily = ? WHERE user_id=?", (amount, now, user_id))
    return True

def claim_daily(con: sqlite3.Connection, user_id: int, now: int, amount: int = 100) -> bool:
    """Atomic: the WHERE clause does the check, rowcount says whether this call won."""
    con.execute("INSERT OR IGNORE INTO wallets(user_id) VALUES (?)", (user_id,))
    cur = con.execute(
        "UPDATE wallets SET balance = balance + ?, last_daily = ? WHERE user_id = ? AND ? - last_daily >= ?",
        (amount, now, user_id, now, DAY),
    )
    return cur.rowcount == 1
```

```python
# tests/test_economy_integration.py
import threading
import time
import pytest
import economy

NOW = 1_800_000_000

@pytest.fixture
def db_path(tmp_path):
    path = tmp_path / "bot.db"
    economy.connect(str(path)).close()
    return str(path)

def balance(path, user_id):
    con = economy.connect(path)
    try:
        return con.execute("SELECT balance FROM wallets WHERE user_id=?", (user_id,)).fetchone()[0]
    finally:
        con.close()

def hammer(path, fn, clicks=20):
    """Simulate a user double/triple-clicking from several shards at once."""
    start = threading.Barrier(clicks)
    wins = []
    def worker():
        con = economy.connect(path)
        try:
            start.wait()
            wins.append(fn(con, 42, NOW))
        finally:
            con.close()
    threads = [threading.Thread(target=worker) for _ in range(clicks)]
    for t in threads: t.start()
    for t in threads: t.join()
    assert len(wins) == clicks, "a worker thread crashed; its exception was only printed"
    return wins

def test_single_claim_pays_once(db_path):
    con = economy.connect(db_path)
    assert economy.claim_daily(con, 42, NOW) is True
    assert economy.claim_daily(con, 42, NOW + 60) is False
    con.close()
    assert balance(db_path, 42) == 100

def test_atomic_claim_pays_once_under_concurrency(db_path):
    for _ in range(5):                                   # repeat: races are probabilistic
        wins = hammer(db_path, economy.claim_daily)
        assert wins.count(True) <= 1
    assert balance(db_path, 42) == 100

@pytest.mark.xfail(reason="documents the race the atomic version fixes", strict=True)
def test_racy_claim_double_pays_under_concurrency(db_path):
    racy = lambda con, uid, now: economy.claim_daily_racy(con, uid, now, between=lambda: time.sleep(0.05))
    hammer(db_path, racy)
    assert balance(db_path, 42) == 100

def test_balance_can_never_go_negative(db_path):
    con = economy.connect(db_path)
    con.execute("INSERT INTO wallets(user_id, balance) VALUES (7, 10)")
    with pytest.raises(Exception):
        con.execute("UPDATE wallets SET balance = balance - 50 WHERE user_id = 7")
    con.close()
    assert balance(db_path, 7) == 10
```

**What the run taught:**

- **A test that can't fail is worse than none.** The first version of `hammer` didn't check that every thread finished; exceptions in Python threads are only printed, so a crashing worker would have left `wins` short and the "pays once" assertion trivially true. The `len(wins) == clicks` line closes that hole.
- **Races need a realistic window.** With a 5 ms gap the racy code passed; with 50 ms it paid out 8–9 times. Real bots have network calls between read and write, so the wide window is the honest one.
- **Let the schema enforce invariants too.** The `CHECK (balance >= 0)` constraint makes "negative balance" impossible regardless of code paths, and the last test proves it.

The same pattern in Postgres uses `UPDATE ... WHERE ... RETURNING` or `SELECT ... FOR UPDATE` inside a transaction; in Roblox, `UpdateAsync` is the atomic read-modify-write on a DataStore key ([[DataStores, Session Locking and ProfileStore]], [[Testing Roblox Games]]).

## Pitfalls

- **EF Core InMemory provider.** Passes tests that fail on real SQL. Fix: SQLite.
- **Pooled connections holding files.** Temp cleanup fails. Fix: `Pooling=False` or `ClearAllPools()`.
- **`EnsureCreated` instead of migrations.** Tests a schema users never get. Fix: `MigrateAsync`.
- **No old-version fixtures.** The upgrade from 1.2 breaks silently. Fix: save a fixture every release.
- **`latest` image tags.** Builds break months later. Fix: pin tags.
- **Shared rows between tests.** Order-dependent failures. Fix: unique data per test or reset.
- **Real user files as fixtures.** Privacy problem. Fix: synthetic data only.

- **Concurrency tested only with fakes.** A `Map` or dictionary never races. Fix: one real-database test with simultaneous connections for every money or inventory write.
- **Thread exceptions swallowed in tests.** Python threads print exceptions and carry on; .NET `Task`s keep them until awaited. Fix: assert every worker finished, or use `concurrent.futures` / `Task.WhenAll` which re-raise.
- **A shared CI service database with no cleanup.** Order-dependent failures. Fix: transaction rollback per test or truncate in a fixture.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Using the EF Core InMemory provider or a dictionary "for speed" as the integration test | Real SQLite / Postgres |
| `SELECT` then `UPDATE` for balances, stock or claims | Single conditional `UPDATE` with row count, or a constraint |
| Concurrency test with 2 threads and no barrier | A barrier so all workers start together, 10–20 workers, several repeats |
| Using `db push` / `EnsureCreated` instead of the real migrations | Run the same migrations production runs |
| Pointing tests at a developer's real database file | `tmp_path` / temp folders per test |

## Checklist

- [ ] Real migrations run in tests (no `EnsureCreated`)
- [ ] A fixture database/settings file for every shipped version
- [ ] Failing-step atomicity and "database too new" tests
- [ ] Locked file, read-only folder and Unicode path tests
- [ ] HTTP clients tested against an in-process fake server
- [ ] Testcontainers images pinned; container tests on a Linux job
- [ ] Integration tests in their own project

- [ ] Every money/inventory/claim write has a real-database concurrency test with a barrier and several repeats
- [ ] Invariants (non-negative balances, unique claims) are also enforced by constraints, with a test proving it

### What great looks like

- Integration tests run against the same engine and migrations as production, in under a minute for the desktop suite.
- Every shipped schema version has an upgrade test; a failing migration step leaves the database untouched.
- Races on money and inventory are proven fixed by a test that fails on the racy version.
- Tests clean up after themselves and pass in any order and in parallel.

## Quick reference

| Task | Command / API |
|---|---|
| Run only integration tests | `dotnet test --project tests/MyApp.IntegrationTests` |
| Exclude slow tests (MTP mode) | `dotnet test --filter-not-trait "Category=Integration"` ([[Unit Testing in .NET]]) |
| Schema version in SQLite | `PRAGMA user_version` / `PRAGMA user_version = N` |
| List schema | `SELECT sql FROM sqlite_master WHERE sql IS NOT NULL` |
| Integrity check after migration | `PRAGMA integrity_check` (expect `ok`) |
| Foreign keys on (off by default per connection) | `PRAGMA foreign_keys = ON` |
| EF Core model drift | `ctx.Database.HasPendingModelChanges()` (EF Core 10.0.15, ran 2026-11-28) |
| Release file handles | `Pooling=False` or `SqliteConnection.ClearAllPools()` |
| Postgres container | `new PostgreSqlBuilder("postgres:16-alpine").Build()` |

## FAQ

**Is `:memory:` SQLite good enough, or do I need a file?** Use `:memory:` for query and schema logic; use a temp file for anything touching WAL, locking, journal files or file permissions.

**Can I use the EF Core InMemory provider for speed?** No. It isn't relational and passes tests that fail on real SQL; use the SQLite provider with real migrations.

**How do I catch a model change without a migration?** Assert `ctx.Database.HasPendingModelChanges()` is false in a test; it exists in EF Core 10.0.15 (ran 2026-11-28).

**Do I need Docker for desktop app tests?** No. Docker/Testcontainers is only for server pieces like a licence API on Postgres; desktop storage tests use SQLite and temp folders.

**Why do my temp folders fail to delete on Windows?** A pooled connection or an undisposed `FileStream` still holds the file. Use `Pooling=False` or `ClearAllPools()`, and dispose before deleting.

**How do I keep upgrade tests honest over years?** Save a synthetic database from every shipped version into `TestData/` and add a theory row each release; never use a real user's file.

**Do Testcontainers tests run on GitHub's Windows runners?** Don't rely on it (**unverified**); run them on `ubuntu-latest` and keep desktop tests on Windows.

**How do these differ from contract tests?** Integration tests check your code against real infrastructure; contract tests check that the app and API agree on the wire format ([[Contract Testing Between App and Your Own API]]).

**Are SQLite foreign keys enforced in tests?** Only if each connection runs `PRAGMA foreign_keys = ON` (or sets `Foreign Keys=True` in the connection string); test with the same setting the app uses.

**How do I test that a Discord bot can't pay a reward twice?** Run 10–20 simultaneous claims against the real database with a barrier, assert exactly one wins, and keep an `xfail(strict=True)` test showing the old read-then-write version failing (worked example, ran 2026-12-01).

**Testcontainers or a GitHub Actions service container?** Service container for a simple Linux job with one database; Testcontainers when tests need their own databases, several services, or must run the same way locally.

**Why didn't my race test fail on the buggy code?** The window between read and write was too small, or a worker crashed silently. Widen the window to match real I/O and assert all workers finished.

## Unverified / changes fast

- `HasPendingModelChanges` name and EF Core version (confirmed in EF Core 10.0.15 on 2026-11-28).
- `TestContext.Current.GetFixture<T>()` name; Respawn status.
- Linux containers on hosted Windows runners.
- Microsoft's EF Core InMemory guidance wording (from memory).

- `postgres:17-alpine` as the current production-like tag; `sqlx::test` behaviour; Testcontainers for Node package names.

## Real-world references

- [[Template - ASP.NET Core API]] — API template with `WebApplicationFactory` and Testcontainers wiring (and the `GenerateDocumentationFile=true` test-project fix).
- [[Template - .NET Solution Conventions]] — test project props and central package versions used above.
- [[Reference Repos - Backends and APIs]] — backends with real-database integration suites worth reading.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — data-loss incidents that migration tests are meant to prevent.
- [[Errors and Fixes - .NET Build and Runtime]] — runtime errors (locked files, native SQLite load failures) you may hit.
- EF Core testing guidance — https://learn.microsoft.com/ef/core/testing/
- SQLite `PRAGMA` reference — https://www.sqlite.org/pragma.html
- Testcontainers for .NET — https://dotnet.testcontainers.org/

## Sources

- Local run 2026-11-28 (.NET SDK 10.0.404): worked example 6/6 passed; Microsoft.Data.Sqlite and EF Core Sqlite `10.*` resolved to 10.0.15; `HasPendingModelChanges()` confirmed.
- https://dotnet.testcontainers.org/test_frameworks/xunit_net/ — xUnit v3 integration
- https://dotnet.testcontainers.org/modules/postgres
- https://feed.nuget.org/packages/Testcontainers.PostgreSql — 4.16.0 seen (checked 2026-11)
- https://newreleases.io/project/github/testcontainers/testcontainers-dotnet/release/4.0.0 — 4.0.0 breaking changes (checked 2026-11)
- https://docsearch.algolia.com/mcp/docs/repo/testcontainers/testcontainers-dotnet — constructor image form in current docs (checked 2026-11)
- https://testcontainers.com/guides/getting-started-with-testcontainers-for-dotnet/
- https://docs.docker.com/guides/testcontainers-dotnet-getting-started/ — `.WithImage` form
- https://blog.jetbrains.com/dotnet/2023/10/24/how-to-use-testcontainers-with-dotnet-unit-tests/

- SQLite concurrency example — run locally with Python 3.15.0, pytest 9.2.0 and standard-library sqlite3 on Windows, five runs, 2026-12-01
- https://docs.github.com/actions/using-containerized-services/about-service-containers — service containers and health options (from memory, not re-fetched 2026-12-01)
- https://www.sqlite.org/lang_update.html and https://www.sqlite.org/lang_createtable.html#check_constraints — conditional UPDATE and CHECK constraints (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Local Data Storage and Encryption]] · [[Schema Design Indexes and Migrations]]
- [[Snapshot Testing with Verify]] · [[Test Doubles Mocking and OS Seams]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[IPC and Background Workers]]
- [[Contract Testing Between App and Your Own API]] · [[Load and Soak Testing for Backends]]
- [[Backups and Disaster Recovery]]

- [[Discord Bot Architecture and Scaling]] · [[Template - Discord Bot]] · [[Cookbook - Python Automation Recipes]]
- [[Test Data - Builders, Factories, Fixtures and Seeding]] (builders, Respawn, template databases) · [[Fault Injection and Resilience Testing]] (Toxiproxy between app and database)
