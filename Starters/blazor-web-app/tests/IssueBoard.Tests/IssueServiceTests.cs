using IssueBoard.Data;

namespace IssueBoard.Tests;

public sealed class IssueServiceTests
{
    [Fact]
    public async Task Create_trims_and_stamps_times()
    {
        using var t = new TestDb();
        var issue = await t.Service.CreateAsync(new IssueForm { Title = "  Crash on save  ", Body = "   " });
        Assert.Equal("Crash on save", issue.Title);
        Assert.Null(issue.Body);
        Assert.Equal(t.Clock.GetUtcNow(), issue.CreatedAt);
    }

    [Fact]
    public async Task List_is_newest_first_and_filters_by_status()
    {
        using var t = new TestDb();
        var a = await t.Service.CreateAsync(new IssueForm { Title = "First" });
        t.Clock.Advance(TimeSpan.FromMinutes(1));
        await t.Service.CreateAsync(new IssueForm { Title = "Second" });
        await t.Service.SetStatusAsync(a.Id, IssueStatus.Done);

        Assert.Equal(["Second", "First"], (await t.Service.ListAsync()).Select(i => i.Title));
        Assert.Equal(["First"], (await t.Service.ListAsync(IssueStatus.Done)).Select(i => i.Title));
    }

    [Fact]
    public async Task SetStatus_returns_false_for_unknown_id()
    {
        using var t = new TestDb();
        Assert.False(await t.Service.SetStatusAsync(999, IssueStatus.Done));
    }

    [Fact]
    public async Task Counts_include_zero_buckets()
    {
        using var t = new TestDb();
        await t.Service.CreateAsync(new IssueForm { Title = "One" });
        var counts = await t.Service.CountsAsync();
        Assert.Equal(1, counts[IssueStatus.Open]);
        Assert.Equal(0, counts[IssueStatus.Done]);
    }
}
