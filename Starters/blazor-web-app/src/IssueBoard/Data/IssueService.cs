using Microsoft.EntityFrameworkCore;

namespace IssueBoard.Data;

/// <summary>
/// All data access goes through here. Uses IDbContextFactory because a Blazor Server circuit
/// lives for minutes: one short-lived DbContext per operation, never one per circuit.
/// </summary>
public sealed class IssueService(IDbContextFactory<AppDbContext> dbFactory, TimeProvider clock)
{
    public async Task<Issue> CreateAsync(IssueForm form, CancellationToken ct = default)
    {
        await using var db = await dbFactory.CreateDbContextAsync(ct);
        var now = clock.GetUtcNow();
        var issue = new Issue
        {
            Title = form.Title.Trim(),
            Body = string.IsNullOrWhiteSpace(form.Body) ? null : form.Body.Trim(),
            Priority = form.Priority,
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Issues.Add(issue);
        await db.SaveChangesAsync(ct);
        return issue;
    }

    public async Task<IReadOnlyList<Issue>> ListAsync(IssueStatus? status = null, CancellationToken ct = default)
    {
        await using var db = await dbFactory.CreateDbContextAsync(ct);
        var q = db.Issues.AsNoTracking();
        if (status is { } s) q = q.Where(i => i.Status == s);
        return await q.OrderByDescending(i => i.CreatedAt).Take(500).ToListAsync(ct);
    }

    public async Task<bool> SetStatusAsync(int id, IssueStatus status, CancellationToken ct = default)
    {
        await using var db = await dbFactory.CreateDbContextAsync(ct);
        var rows = await db.Issues.Where(i => i.Id == id)
            .ExecuteUpdateAsync(u => u.SetProperty(i => i.Status, status).SetProperty(i => i.UpdatedAt, clock.GetUtcNow()), ct);
        return rows == 1;
    }

    public async Task<Dictionary<IssueStatus, int>> CountsAsync(CancellationToken ct = default)
    {
        await using var db = await dbFactory.CreateDbContextAsync(ct);
        var counts = await db.Issues.GroupBy(i => i.Status).Select(g => new { g.Key, Count = g.Count() }).ToListAsync(ct);
        return Enum.GetValues<IssueStatus>().ToDictionary(s => s, s => counts.FirstOrDefault(c => c.Key == s)?.Count ?? 0);
    }
}
