using IssueBoard.Components;
using IssueBoard.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents();

var cs = builder.Configuration.GetConnectionString("Default") ?? "Data Source=issueboard.db";
builder.Services.AddDbContextFactory<AppDbContext>(o => o.UseSqlite(cs));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IssueService>();
builder.Services.AddHealthChecks();

var app = builder.Build();

// First-run convenience. Switch to EF migrations before the first schema change (see CLAUDE.md).
await using (var scope = app.Services.CreateAsyncScope())
{
    var db = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<AppDbContext>>().CreateDbContextAsync();
    await db.Database.EnsureCreatedAsync();
}

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
app.UseHttpsRedirection();
app.UseAntiforgery();

app.MapStaticAssets();
app.MapHealthChecks("/health");
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode();

app.Run();

public partial class Program; // lets WebApplicationFactory find the entry point in tests
