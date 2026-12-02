using Microsoft.EntityFrameworkCore;

namespace IssueBoard.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Issue> Issues => Set<Issue>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Issue>(e =>
        {
            e.Property(i => i.Status).HasConversion<string>().HasMaxLength(16);
            e.Property(i => i.Priority).HasConversion<string>().HasMaxLength(16);
            // SQLite can't ORDER BY DateTimeOffset natively; store UTC ticks.
            e.Property(i => i.CreatedAt).HasConversion(v => v.UtcTicks, v => new DateTimeOffset(v, TimeSpan.Zero));
            e.Property(i => i.UpdatedAt).HasConversion(v => v.UtcTicks, v => new DateTimeOffset(v, TimeSpan.Zero));
            e.HasIndex(i => new { i.Status, i.CreatedAt });
        });
    }
}
