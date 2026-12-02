using IssueBoard.Data;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Time.Testing;

namespace IssueBoard.Tests;

/// <summary>In-memory SQLite: real SQL semantics, no files. The open connection keeps the DB alive.</summary>
public sealed class TestDb : IDisposable
{
    private readonly SqliteConnection connection = new("Data Source=:memory:");
    public IDbContextFactory<AppDbContext> Factory { get; }
    public FakeTimeProvider Clock { get; } = new(new DateTimeOffset(2026, 12, 1, 9, 0, 0, TimeSpan.Zero));
    public IssueService Service { get; }

    public TestDb()
    {
        connection.Open();
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
        Factory = new OptionsFactory(options);
        using (var db = Factory.CreateDbContext()) db.Database.EnsureCreated();
        Service = new IssueService(Factory, Clock);
    }

    public void Dispose() => connection.Dispose();

    private sealed class OptionsFactory(DbContextOptions<AppDbContext> options) : IDbContextFactory<AppDbContext>
    {
        public AppDbContext CreateDbContext() => new(options);
    }
}
