using Microsoft.EntityFrameworkCore;

namespace Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Item> Items => Set<Item>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)   // CA1725: keep the base parameter name
    {
        modelBuilder.Entity<Item>(b =>
        {
            b.HasKey(i => i.Id);
            b.Property(i => i.OwnerId).HasMaxLength(200);
            b.Property(i => i.Title).HasMaxLength(200);
            b.Property(i => i.Version).IsRowVersion();          // Npgsql maps uint row version to xmin
            b.HasIndex(i => new { i.OwnerId, i.Id });          // "my items, in order" query
        });
    }
}
