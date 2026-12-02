using Bunit;
using IssueBoard.Components.Issues;
using IssueBoard.Data;
using Microsoft.Extensions.DependencyInjection;

namespace IssueBoard.Tests;

public sealed class IssueEditorTests : BunitContext
{
    private readonly TestDb db = new();

    public IssueEditorTests() => Services.AddSingleton(db.Service);

    [Fact]
    public void Shows_validation_message_for_short_title()
    {
        var cut = Render<IssueEditor>();
        cut.Find("#title").Change("x");
        cut.Find("form").Submit();
        Assert.Contains("minimum length", cut.Markup, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Valid_submit_saves_and_raises_OnCreated()
    {
        Issue? created = null;
        var cut = Render<IssueEditor>(p => p.Add(x => x.OnCreated, (Issue i) => created = i));
        cut.Find("#title").Change("Tray icon disappears");
        cut.Find("#priority").Change("High");
        cut.Find("form").Submit();

        cut.WaitForAssertion(() => Assert.NotNull(created));
        Assert.Equal(IssuePriority.High, created!.Priority);
        Assert.Single(await db.Service.ListAsync());
        Assert.Equal("", cut.Find("#title").GetAttribute("value") ?? "");
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) db.Dispose();
        base.Dispose(disposing);
    }
}
