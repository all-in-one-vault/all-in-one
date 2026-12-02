---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, dotnet, blazor, aspnetcore, csharp, efcore, sqlite, quickgrid, bunit]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete, build-checked skeleton for a .NET 10 Blazor Web App (static server rendering + Interactive Server pages): EF Core 10 SQLite through IDbContextFactory, a service layer with TimeProvider, a reusable EditForm component with DataAnnotations, QuickGrid with paging and sorting, health checks, 6 xUnit + bUnit 2 tests on in-memory SQLite, publish output, Dockerfile, CI and CLAUDE.md — with the .NET 11 package-version trap explained."
use-when: ["starting an internal tool, admin panel or small SaaS UI in C# with Blazor", "an AI needs a fixed Blazor Web App layout before adding pages", "choosing between static SSR, Interactive Server, WebAssembly and Auto render modes", "using EF Core safely inside Blazor Server circuits", "unit-testing Blazor components with bUnit"]
stack: [csharp, dotnet, blazor, aspnetcore, efcore, sqlite, quickgrid, xunit, bunit, docker, github-actions]
level: intermediate
---

# Template - Blazor Web App

> [!summary] TL;DR
> - **Versions (2026-12-01):** .NET SDK `10.0.404`, target `net10.0` (LTS); `Microsoft.EntityFrameworkCore.Sqlite` `10.0.15`, `Microsoft.AspNetCore.Components.QuickGrid` (+ `.EntityFrameworkAdapter`) `10.0.15`, `bunit` `2.15.2`, `xunit` `2.9.3`, `Microsoft.Extensions.TimeProvider.Testing` `10.0.0`.
> - **.NET 11 trap:** `dotnet add package Microsoft.EntityFrameworkCore.Sqlite` picked **11.0.0**, which failed with `NU1202 … supports: net11.0` on a `net10.0` project. **Pin 10.0.x** (`--version 10.0.15`) or move the whole app to `net11.0`.
> - **Build check (2026-12-01, Windows 11):** `dotnet build -warnaserror` 0 warnings; `dotnet test` **6 passed** (4 service tests on in-memory SQLite, 2 bUnit component tests); `dotnet run` served `/health` → `Healthy`, the static home page with live counts and the interactive `/issues` page markup; `dotnet publish -c Release` produced a 39 MB framework-dependent output. Dockerfile and CI **not run**; the interactive circuit was not clicked in a real browser.
> - **Fixed rules:** pages are **static SSR by default**; only pages that need clicks opt in with `@rendermode InteractiveServer`; data access goes through a service using **`IDbContextFactory`** (one short-lived DbContext per operation, never one per circuit); forms bind to a form model, never the entity; time comes from `TimeProvider`.
> - Siblings: [[Template - ASP.NET Core API]] (JSON API), [[Template - .NET Solution Conventions]] (repo layout, analyzers), [[Template - WinUI 3 App]] / [[Template - Avalonia App]] (desktop C#).

## Use this note when
- You want a C# web UI for an internal tool, back office, admin panel, dashboard or small SaaS, without a separate JS front end.
- An AI agent is about to scaffold Blazor: give it this layout and the render-mode rules so it doesn't make every page interactive or share a DbContext across a circuit.
- Read instead: public marketing site → [[Template - Astro Marketing Site]]; React front end + API → [[Template - Vite React SPA]] + [[Template - ASP.NET Core API]]; admin panel design → [[Admin Back-Office]]; .NET recipes → [[Cookbook - CSharp Everyday Tasks]].

## Decision guide

### Render modes

| Mode | Runs where | Use for | Costs |
|---|---|---|---|
| **Static SSR** (default, no `@rendermode`) | Server, per request | Content pages, dashboards, forms with plain POST (`[SupplyParameterFromForm]`) | No interactivity without a page post; cheapest |
| **InteractiveServer** | Server, UI over a SignalR circuit | Internal tools, admin panels, rich forms with live validation | A WebSocket and server memory per open tab; latency on every click; reconnects on network loss |
| **InteractiveWebAssembly** | Browser (.NET runtime downloaded) | Offline-capable or high-interactivity UIs, many concurrent users | Multi-MB first download; no direct DB access (needs an API) |
| **InteractiveAuto** | Server first, then WASM once downloaded | Public apps wanting fast first load + client execution | Two code paths to test; components must work in both |

| If… | Then |
|---|---|
| Internal tool, < a few hundred concurrent users, on a reliable network | **This template** (SSR + InteractiveServer per page) |
| Public site with SEO and a few interactive widgets | SSR pages + small interactive islands |
| Thousands of concurrent users or flaky mobile networks | WebAssembly or Auto, with an API project |
| Must work offline | WebAssembly + PWA + local storage sync ([[Offline-first and Sync]]) |
| Team already writes React | React SPA + ASP.NET Core API instead |

### .NET 10 or .NET 11?

| | .NET 10 | .NET 11 |
|---|---|---|
| Support | LTS (three years from November 2025) | STS (shorter support) — check Microsoft's policy page |
| Packages | 10.0.x line (10.0.15 on 2026-12-01) | 11.0.0 released (NuGet, 2026-12-01) |
| Pick when | Default for production line-of-business apps | You want the newest Blazor features and will upgrade yearly |

The SDK on the build machine was 10.0.404 (no .NET 11 SDK installed), so .NET 11 was **not** build-checked here.

## File tree

Build-checked on 2026-12-01 (created with `dotnet new blazor -int Server -e`, then edited).

```text
IssueBoard/
├── IssueBoard.sln
├── CLAUDE.md
├── Dockerfile
├── .github/workflows/ci.yml
├── src/IssueBoard/
│   ├── IssueBoard.csproj
│   ├── Program.cs
│   ├── appsettings.json
│   ├── Properties/launchSettings.json
│   ├── wwwroot/app.css
│   ├── Data/
│   │   ├── Issue.cs              # entity + form model + enums
│   │   ├── AppDbContext.cs
│   │   └── IssueService.cs       # all data access, IDbContextFactory + TimeProvider
│   └── Components/
│       ├── App.razor             # from the template
│       ├── Routes.razor          # from the template
│       ├── _Imports.razor
│       ├── Layout/               # MainLayout, ReconnectModal (template)
│       ├── Issues/IssueEditor.razor   # reusable form component
│       └── Pages/
│           ├── Home.razor        # static SSR
│           ├── IssuesPage.razor  # InteractiveServer + QuickGrid
│           ├── Error.razor / NotFound.razor (template)
└── tests/IssueBoard.Tests/
    ├── IssueBoard.Tests.csproj
    ├── TestDb.cs                 # in-memory SQLite + FakeTimeProvider
    ├── IssueServiceTests.cs
    └── IssueEditorTests.cs       # bUnit
```

## Create, run, test, publish

```bash
dotnet new sln -n IssueBoard
dotnet new blazor -n IssueBoard -o src/IssueBoard -int Server -e      # -e = empty (no sample pages)
dotnet new xunit -n IssueBoard.Tests -o tests/IssueBoard.Tests
dotnet sln add src/IssueBoard tests/IssueBoard.Tests

cd src/IssueBoard
dotnet add package Microsoft.EntityFrameworkCore.Sqlite --version 10.0.15
dotnet add package Microsoft.AspNetCore.Components.QuickGrid --version 10.0.15
dotnet add package Microsoft.AspNetCore.Components.QuickGrid.EntityFrameworkAdapter --version 10.0.15
cd ../../tests/IssueBoard.Tests
dotnet add reference ../../src/IssueBoard
dotnet add package bunit
dotnet add package Microsoft.EntityFrameworkCore.Sqlite --version 10.0.15
dotnet add package Microsoft.Extensions.TimeProvider.Testing --version 10.0.0
cd ../..

dotnet build -warnaserror
dotnet test
dotnet run --project src/IssueBoard          # https://localhost:<port> from launchSettings.json
dotnet publish src/IssueBoard -c Release -o out
```

Template options worth knowing (`dotnet new blazor --help`, SDK 10.0.404): `-int None|Server|WebAssembly|Auto`, `-e` empty, `-au Individual` (ASP.NET Core Identity with SQLite), `-ai` all-interactive (makes every page interactive — avoid for most apps), `--localhost-tld` (`https://app.dev.localhost:port`).

## Files

### src/IssueBoard/IssueBoard.csproj

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <BlazorDisableThrowNavigationException>true</BlazorDisableThrowNavigationException>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.Components.QuickGrid" Version="10.0.15" />
    <PackageReference Include="Microsoft.AspNetCore.Components.QuickGrid.EntityFrameworkAdapter" Version="10.0.15" />
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" Version="10.0.15" />
  </ItemGroup>

</Project>
```

`BlazorDisableThrowNavigationException` comes from the .NET 10 template: `NavigationManager.NavigateTo` during static rendering no longer throws a `NavigationException` to do its redirect. The EF adapter package is only needed if you bind QuickGrid straight to an `IQueryable` from EF (`Items="db.Issues"`); this template passes an in-memory list, so it can be removed.

### Data/Issue.cs

```csharp
using System.ComponentModel.DataAnnotations;

namespace IssueBoard.Data;

public enum IssueStatus { Open, InProgress, Done }
public enum IssuePriority { Low, Normal, High }

public sealed class Issue
{
    public int Id { get; set; }
    [MaxLength(120)] public required string Title { get; set; }
    [MaxLength(4000)] public string? Body { get; set; }
    public IssueStatus Status { get; set; } = IssueStatus.Open;
    public IssuePriority Priority { get; set; } = IssuePriority.Normal;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

/// <summary>Form model: what the user may set. Never bind forms directly to the entity.</summary>
public sealed class IssueForm
{
    [Required, StringLength(120, MinimumLength = 3)]
    public string Title { get; set; } = "";

    [StringLength(4000)]
    public string? Body { get; set; }

    public IssuePriority Priority { get; set; } = IssuePriority.Normal;
}
```

### Data/AppDbContext.cs

```csharp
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
```

Enums stored as strings survive reordering; the ticks conversion is the documented workaround for SQLite's lack of `DateTimeOffset` ordering. On SQL Server or Postgres, drop the conversion.

### Data/IssueService.cs

```csharp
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
```

### Components/Issues/IssueEditor.razor

```razor
@using IssueBoard.Data
@inject IssueService Issues

@* Reusable form. No @rendermode here: it inherits the mode of the page that hosts it. *@
<EditForm Model="form" OnValidSubmit="SaveAsync" FormName="new-issue" class="issue-form">
    <DataAnnotationsValidator />
    <label>
        Title
        <InputText @bind-Value="form.Title" id="title" />
    </label>
    <ValidationMessage For="() => form.Title" />
    <label>
        Details
        <InputTextArea @bind-Value="form.Body" id="body" rows="3" />
    </label>
    <label>
        Priority
        <InputSelect @bind-Value="form.Priority" id="priority">
            @foreach (var p in Enum.GetValues<IssuePriority>())
            {
                <option value="@p">@p</option>
            }
        </InputSelect>
    </label>
    <button type="submit" disabled="@saving">@(saving ? "Saving…" : "Add issue")</button>
</EditForm>

@code {
    [Parameter] public EventCallback<Issue> OnCreated { get; set; }

    private IssueForm form = new();
    private bool saving;

    private async Task SaveAsync()
    {
        saving = true;
        try
        {
            var issue = await Issues.CreateAsync(form);
            form = new IssueForm(); // clears the inputs
            await OnCreated.InvokeAsync(issue);
        }
        finally
        {
            saving = false;
        }
    }
}
```

`FormName` is required for forms that may be posted in static SSR; harmless in interactive mode. Antiforgery tokens are added automatically by `EditForm` with `app.UseAntiforgery()`.

### Components/Pages/IssuesPage.razor

```razor
@page "/issues"
@rendermode InteractiveServer
@using IssueBoard.Data
@using IssueBoard.Components.Issues
@using Microsoft.AspNetCore.Components.QuickGrid
@inject IssueService Issues

<PageTitle>Issues</PageTitle>
<h1>Issues</h1>

<IssueEditor OnCreated="ReloadAsync" />

<nav class="filters" aria-label="Filter by status">
    <button @onclick="() => FilterAsync(null)" aria-pressed="@(filter is null)">All</button>
    @foreach (var s in Enum.GetValues<IssueStatus>())
    {
        <button @onclick="() => FilterAsync(s)" aria-pressed="@(filter == s)">@s</button>
    }
</nav>

@if (items is null)
{
    <p>Loading…</p>
}
else if (items.Count == 0)
{
    <p class="empty">No issues yet. Add the first one above.</p>
}
else
{
    <QuickGrid Items="items.AsQueryable()" Pagination="pagination" Class="issues">
        <PropertyColumn Property="i => i.Title" Sortable="true" />
        <PropertyColumn Property="i => i.Priority" Sortable="true" />
        <PropertyColumn Property="i => i.Status" Sortable="true" />
        <PropertyColumn Property="i => i.CreatedAt" Format="yyyy-MM-dd HH:mm" Title="Created (UTC)" Sortable="true" />
        <TemplateColumn Title="Move">
            @if (context.Status != IssueStatus.Done)
            {
                <button @onclick="() => AdvanceAsync(context)">→ @Next(context.Status)</button>
            }
        </TemplateColumn>
    </QuickGrid>
    <Paginator State="pagination" />
}

@code {
    private List<Issue>? items;
    private IssueStatus? filter;
    private readonly PaginationState pagination = new() { ItemsPerPage = 20 };

    protected override Task OnInitializedAsync() => ReloadAsync();

    private async Task ReloadAsync() => items = [.. await Issues.ListAsync(filter)];

    private async Task FilterAsync(IssueStatus? s)
    {
        filter = s;
        await ReloadAsync();
    }

    private static IssueStatus Next(IssueStatus s) => s == IssueStatus.Open ? IssueStatus.InProgress : IssueStatus.Done;

    private async Task AdvanceAsync(Issue issue)
    {
        await Issues.SetStatusAsync(issue.Id, Next(issue.Status));
        await ReloadAsync();
    }
}
```

With prerendering on (the default), `OnInitializedAsync` runs twice — once for the prerender, once when the circuit starts — so the list loads twice. Fine for a cheap query; for expensive ones persist the prerendered state with `[PersistentState]` (.NET 10) or `PersistentComponentState` (**unverified** exact attribute name — check the docs for your version), or turn prerendering off for that page (`@rendermode @(new InteractiveServerRenderMode(prerender: false))`).

### Components/Pages/Home.razor

```razor
@page "/"
@using IssueBoard.Data
@inject IssueService Issues

@* Static server-side rendering: no circuit, fast first paint, good for dashboards and SEO. *@
<PageTitle>Issue Board</PageTitle>
<h1>Issue Board</h1>

@if (counts is not null)
{
    <ul class="counts">
        @foreach (var (status, n) in counts)
        {
            <li><strong>@n</strong> @status</li>
        }
    </ul>
}
<p><a href="issues">Open the board</a></p>

@code {
    private Dictionary<IssueStatus, int>? counts;
    protected override async Task OnInitializedAsync() => counts = await Issues.CountsAsync();
}
```

### Program.cs

```csharp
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
```

`EnsureCreatedAsync` makes the first run painless but **cannot evolve a schema**. Before your first change: delete the dev database, `dotnet tool install --global dotnet-ef --version 10.0.15`, `dotnet ef migrations add Initial`, and replace `EnsureCreatedAsync` with `MigrateAsync` (or run migrations in deployment) ([[Schema Design Indexes and Migrations]]).

### tests/IssueBoard.Tests/IssueBoard.Tests.csproj

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <IsPackable>false</IsPackable>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="bunit" Version="2.15.2" />
    <PackageReference Include="coverlet.collector" Version="6.0.4" />
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" Version="10.0.15" />
    <PackageReference Include="Microsoft.Extensions.TimeProvider.Testing" Version="10.0.0" />
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.14.1" />
    <PackageReference Include="xunit" Version="2.9.3" />
    <PackageReference Include="xunit.runner.visualstudio" Version="3.1.4" />
  </ItemGroup>

  <ItemGroup>
    <Using Include="Xunit" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\..\src\IssueBoard\IssueBoard.csproj" />
  </ItemGroup>

</Project>
```

The SDK 10.0.404 `xunit` template still uses xUnit v2 (2.9.3). xUnit v3 works too; see [[Unit Testing in .NET]].

### tests/IssueBoard.Tests/TestDb.cs

```csharp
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
```

In-memory SQLite (not the EF InMemory provider) gives real SQL behaviour: constraints, `ExecuteUpdateAsync`, translation errors ([[Integration Tests with SQLite and Testcontainers]]).

### tests/IssueBoard.Tests/IssueServiceTests.cs

```csharp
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
```

### tests/IssueBoard.Tests/IssueEditorTests.cs (bUnit 2)

```csharp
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
```

bUnit 2.x renamed `TestContext` → `BunitContext` and `RenderComponent<T>` → `Render<T>`; v1 snippets from older tutorials won't compile. During the build check, naming the nested factory class `Factory` clashed with the `Factory` property (CS0102) — hence `OptionsFactory`.

### Dockerfile (not run)

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/IssueBoard -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
ENV ASPNETCORE_URLS=http://+:8080 ConnectionStrings__Default="Data Source=/data/issueboard.db"
VOLUME /data
USER app
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://localhost:8080/health || exit 1
ENTRYPOINT ["dotnet", "IssueBoard.dll"]
```

Behind a reverse proxy, forward WebSockets (Interactive Server uses SignalR) and enable sticky sessions if you run more than one instance — a circuit lives on one server. Add `app.UseForwardedHeaders()` with known proxies so HTTPS redirection works ([[Deploying Backends Docker PaaS and VPS]]).

### .github/workflows/ci.yml (not run)

```yaml
name: ci
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { dotnet-version: "10.0.x" }
      - run: dotnet build -warnaserror
      - run: dotnet test --no-build
      - run: dotnet publish src/IssueBoard -c Release -o out
```

### CLAUDE.md

```markdown
# IssueBoard — Blazor Web App (.NET 10)

## Commands
- `dotnet build -warnaserror` · `dotnet test` · `dotnet run --project src/IssueBoard`

## Rules
- Pages are static SSR unless they need clicks; opt in per page with `@rendermode InteractiveServer`.
  Never set a global interactive render mode.
- Components inherit render mode from their page; don't put `@rendermode` on reusable components.
- Data access only via services in `Data/` using `IDbContextFactory<AppDbContext>`; one DbContext per
  operation (`await using`). Never inject AppDbContext into components.
- Forms bind to form models (`IssueForm`), not entities. Validate with DataAnnotations; re-check in the service.
- Time via `TimeProvider` (tests use FakeTimeProvider). Store UTC.
- Package versions: stay on 10.0.x for Microsoft.* packages while targeting net10.0 (11.x needs net11.0).
- Every service method gets an xUnit test on in-memory SQLite; components with logic get a bUnit test.
- Schema changes: EF migrations (`dotnet ef migrations add <Name>`), not EnsureCreated.
- Authorisation: `[Authorize]` on pages + checks in services; never rely on hiding buttons.
```

## How to grow it

| Next step | How |
|---|---|
| Sign-in | `dotnet new blazor -au Individual` in a scratch folder and copy the Identity pieces, or OIDC (`AddOpenIdConnect`) to Entra ID / Auth0 / Keycloak ([[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]) |
| Roles | `[Authorize(Roles = "admin")]` on pages; policy checks in services ([[Authorization Architecture - Roles, Permissions and Policies]]) |
| Real-time updates between users | An in-process event hub (singleton) that services publish to and pages subscribe to, calling `InvokeAsync(StateHasChanged)` |
| Postgres | `Npgsql.EntityFrameworkCore.PostgreSQL` 10.x; drop the ticks conversion |
| Background jobs | `BackgroundService` + `Channel<T>`, or a queue ([[Background Jobs and Queues]]) |
| Big tables | QuickGrid `ItemsProvider` with server-side paging, or `Virtualize` |
| Component library | MudBlazor or Fluent UI Blazor — check their .NET 10 support first |
| End-to-end tests | Playwright for .NET against `WebApplicationFactory` or a running app ([[End-to-End Web Testing with Playwright]]) |

## Worked example 1: an internal returns-processing tool for a small online shop
Staff log in with the company's identity provider; `/returns` is InteractiveServer with a QuickGrid of open returns (filter by status, search by order number). Each row opens a detail page with an `EditForm` for inspection notes and a refund decision. The refund itself is a service method that calls the payment provider's API with an idempotency key and writes an audit row ([[Audit Logs and Activity Feeds for B2B Apps]], [[Payments Backend Deep Dive - Stripe Paddle and Polar]]). The dashboard home stays static SSR so it loads instantly on the warehouse tablets.

## Worked example 2: a Roblox game's live-ops admin panel
A studio needs a web panel to schedule in-game events and inspect player reports. The Blazor app calls Roblox Open Cloud (DataStore and MessagingService endpoints) from server-side services with an API key stored in user secrets / Key Vault — never in the browser, which Interactive Server guarantees because component code runs on the server. Event schedules live in SQLite; a `BackgroundService` publishes "event started" messages to live servers at the scheduled time ([[Open Cloud and External Tools for Roblox]], [[Analytics, Live Ops and Events]]). Moderators get a reports queue page with keyboard shortcuts.

## Quick reference

### Component lifecycle (what runs when)

| Method | Static SSR | Interactive (with prerender) | Use for |
|---|---|---|---|
| `SetParametersAsync` | Once | Prerender + circuit start + every parent re-render | Rarely override |
| `OnInitialized(Async)` | Once | **Twice** (prerender, then interactive) | Loading data; no side effects |
| `OnParametersSet(Async)` | Once | After each parameter change | Reacting to route/query parameters |
| `OnAfterRender(Async)(firstRender)` | Never | After each render | JS interop, focus, measuring DOM |
| `Dispose(Async)` | End of request | Circuit end / navigation away | Unsubscribe events, stop timers |

### Render-mode facts AIs get wrong

| Fact | Consequence |
|---|---|
| A component without `@rendermode` inherits its parent's mode | Put modes on pages, not on reusable components |
| Static SSR pages have no event handlers | `@onclick` silently does nothing there |
| Parameters crossing into an interactive component must be serialisable | Don't pass `RenderFragment`s/delegates from a static parent into an interactive child |
| `HttpContext` is only available during static SSR / prerender | Read what you need there; it's null in interactive callbacks |
| Interactive Server events run on the server | Secrets stay server-side, but every handler is callable by the client — authorise in services |
| Enhanced navigation keeps the page shell | Use `data-enhance-nav="false"` for links that must do a full load |

### Useful commands

| Task | Command |
|---|---|
| New app with Identity | `dotnet new blazor -au Individual -int Server` |
| Add EF migrations tool | `dotnet tool install --global dotnet-ef --version 10.0.15` |
| New migration | `dotnet ef migrations add <Name> --project src/IssueBoard` |
| Watch mode | `dotnet watch --project src/IssueBoard` |
| User secrets | `dotnet user-secrets init` then `dotnet user-secrets set "Api:Key" "…"` |
| Trim/AOT | Native AOT does not support Blazor Server-style interactivity (**unverified** for .NET 10); WebAssembly projects trim by default |

## Security checklist
- [ ] Authentication on every non-public page (`[Authorize]` or a fallback policy) and authorisation in every service method.
- [ ] `app.UseAntiforgery()` stays on; forms use `EditForm` (adds the token).
- [ ] No secrets in `appsettings.json` committed to git; use user secrets locally and environment variables / Key Vault in production.
- [ ] Error page hides stack traces outside Development (template default).
- [ ] Circuit options: keep `DetailedErrors` off in production; set sensible `DisconnectedCircuitRetentionPeriod` and max buffered render batches if users stay idle for long.
- [ ] Rate-limit expensive actions (`AddRateLimiter`) — Interactive Server handlers can be spammed like API calls.
- [ ] HTML from users rendered only through a sanitiser; never `MarkupString` on raw user input.

See [[Secure Coding Quick Checks by Stack]] and [[App Security Basics]].

## What great looks like
- [ ] Only pages that need interactivity are interactive; the rest are static SSR.
- [ ] No DbContext lives longer than one operation; no EF queries in `.razor` files.
- [ ] Every form has a form model, DataAnnotations, server-side re-validation and antiforgery.
- [ ] Tests cover services (in-memory SQLite) and components with logic (bUnit).
- [ ] `/health` endpoint, structured logging, error page with no stack traces in production.
- [ ] Reconnect UI (the template's `ReconnectModal`) styled and tested by killing the network.
- [ ] Microsoft package versions match the target framework major version.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `-ai` / global `InteractiveServer` for every page | Per-page `@rendermode`; static SSR by default |
| Injecting `AppDbContext` into a component | `IDbContextFactory` in a service; one context per operation |
| `dotnet add package` without `--version` on net10.0 | Pin 10.0.x — 11.0.0 fails with NU1202 |
| bUnit v1 API (`TestContext`, `RenderComponent`) | v2: `BunitContext`, `Render<T>` |
| EF InMemory provider in tests | In-memory SQLite with an open connection |
| `DateTime.Now` in services | `TimeProvider` + UTC |
| Calling JS interop in `OnInitializedAsync` | Use `OnAfterRenderAsync(firstRender)`; JS isn't available during prerender |
| Long work on the circuit thread blocking the UI | `await` I/O; offload CPU work; show progress |
| `EnsureCreated` in production with later schema changes | Migrations |
| Putting `@rendermode` on a child of an interactive page | Children inherit; mixing modes throws |

## Pitfalls
- **Prerender double-load:** `OnInitializedAsync` runs twice with prerendering; avoid side effects there (no "create" calls).
- **Circuit memory:** every open tab holds state on the server; keep per-page state small and dispose subscriptions (`IDisposable`).
- **Load balancers:** sticky sessions + WebSockets; otherwise users see constant reconnects.
- **Static SSR forms** post the whole page; use `[SupplyParameterFromForm]` and `FormName`, or make that page interactive.
- **Culture:** server culture formats dates/numbers; set `RequestLocalization` for multi-language apps ([[Localisation for Desktop Apps]] covers .NET resource files).
- **QuickGrid with `AsQueryable()` over a list** sorts in memory — fine for hundreds of rows, not for 100k.

## FAQ
**Blazor or Razor Pages/MVC?** Blazor's static SSR now covers most Razor Pages use cases with components; MVC is still fine for existing apps.
**Can I share components with a MAUI or desktop app?** Yes via a Razor Class Library and BlazorWebView ([[WebView2 in WPF and WinUI 3 Apps]]).
**Is Interactive Server secure?** Component code runs on the server, so secrets and DB access stay there; still authorise every service call, because a malicious client can invoke event handlers it can see.
**How many users can one server handle?** It depends on per-circuit memory and latency; measure with a load test ([[Load and Soak Testing for Backends]]).

## Unverified / changes fast
- .NET 11 support length and Blazor 11 features (not installed on the build machine).
- The persistent-prerender-state attribute name in .NET 10; MudBlazor/Fluent UI .NET 10/11 support.
- Dockerfile and CI were not executed; the interactive page was checked by server-rendered markup only, not by clicking in a browser.

## Real-world references
- dotnet/aspnetcore Blazor samples and the `dotnet new blazor` template source; bUnit docs and samples — [[Reference Repos - Websites and Web Apps]] and [[Official Documentation Directory]].
- Admin panel patterns — [[Admin Back-Office]], [[Data Tables, Filters and Dashboards in React]] (same UX rules).

## Sources
- `dotnet new blazor --help` and generated files, SDK 10.0.404, 2026-12-01.
- NuGet flat-container index (api.nuget.org) 2026-12-01: latest 10.0.x = 10.0.15 for EF Core Sqlite and QuickGrid; 11.0.0 published.
- Local build check 2026-12-01 (results in the TL;DR).

## Related
- [[Template - ASP.NET Core API]] · [[Template - .NET Solution Conventions]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[Unit Testing in .NET]]
- [[Errors and Fixes - .NET Build and Runtime]] · [[Coding Conventions - CSharp, TypeScript and Luau]] · [[Cookbook - CSharp Everyday Tasks]] · [[AI Build Kit MOC]]
