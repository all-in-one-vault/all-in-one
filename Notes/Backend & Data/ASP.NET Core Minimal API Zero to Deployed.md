---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, aspnet-core]
source: claude-chat
cssclasses: [sec-backend]
type: walkthrough
summary: "A complete .NET 10 licence-and-account API built step by step: EF Core 10 + Postgres, RFC 9457 errors, built-in validation, OpenAPI 3.1, JWT, rate limits, health checks, tests with Testcontainers, Dockerfile, Compose and migration bundles."
use-when: ["starting a new ASP.NET Core 10 minimal API", "adding validation, OpenAPI or ProblemDetails to an API", "setting up EF Core 10 with Postgres", "writing integration tests against real Postgres", "containerising and deploying a .NET API"]
stack: [csharp, dotnet, aspnet-core, efcore, postgres, docker]
level: intermediate
verified: 2026-11-28
---

# ASP.NET Core Minimal API Zero to Deployed

> [!summary] TL;DR
> - .NET 10 minimal APIs ship **validation (`AddValidation`)**, **RFC 9457 ProblemDetails**, **OpenAPI 3.1 documents (JSON or YAML)**, **SSE**, **rate limiting** and **health checks** in the box. You rarely need FluentValidation or Swashbuckle now.
> - Layout: one project, **feature folders**, `TypedResults` + `Results<...>` return types, DTOs separate from EF entities.
> - **Object-level authorisation in every query** (`where UserId == sub`). The framework can't do it for you.
> - Partition rate limits by user/IP; they're **per instance, in memory**.
> - Test against **real Postgres** (Testcontainers), not the EF in-memory provider.
> - Ship a **non-root image on port 8080**; run **EF migration bundles** as a separate deploy step, never `Migrate()` at start-up with several instances.

## Use this note when
- You're creating the backend for a paid desktop app: licence activation, accounts, sync, telemetry.
- You want a known-good `Program.cs` to copy, with the order of middleware explained.
- You need EF Core 10 + Npgsql, migrations and tests wired up properly.
- Wrong note? Why this stack and not a BaaS: [[Choosing a Backend as a Solo Dev]]. The TypeScript version: [[Node and TypeScript APIs with Hono and Fastify]]. Hosting choices: [[Deploying Backends Docker PaaS and VPS]]. The licence logic in depth: [[Licence Server and Activation Backend]].

## What you'll build
1. Project layout
2. EF Core 10 + Postgres (local Compose)
3. Errors (ProblemDetails + exception handler)
4. Built-in validation
5. OpenAPI 3.1 (+ Scalar UI in dev)
6. JWT auth and policies
7. Rate limiting
8. Health checks
9. Proxy headers
10. Paging, idempotency and versioning conventions
11. Tests (WebApplicationFactory + Testcontainers)
12. Container + Compose
13. Deploy + migrations

## 1. Create the project

Not run — check before use.
```powershell
dotnet new web -n Api -o src/Api --framework net10.0
dotnet new xunit -n Api.Tests -o tests/Api.Tests --framework net10.0
dotnet new sln -n MyBackend
dotnet sln add src/Api tests/Api.Tests
dotnet add tests/Api.Tests reference src/Api

cd src/Api
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package Microsoft.AspNetCore.OpenApi
dotnet add package Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore
dotnet add package BouncyCastle.Cryptography          # Ed25519 for offline licence tokens
dotnet add package Scalar.AspNetCore                  # optional API reference UI (dev only)
dotnet tool install --global dotnet-ef
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Database=app;Username=app;Password=dev"
```

Folder layout (feature folders, one project):

```
src/Api/
  Program.cs
  Data/AppDb.cs, Data/Migrations/
  Licensing/LicenseEndpoints.cs, LicenseSigner.cs, LicenseKey.cs, Models.cs
  Accounts/MeEndpoints.cs
  Sync/SyncEndpoints.cs
  Telemetry/TelemetryEndpoints.cs
  Webhooks/PaymentWebhooks.cs
  Infrastructure/RateLimits.cs, Health.cs, ErrorHandling.cs, Options.cs
tests/Api.Tests/
  PostgresFixture.cs, ActivateTests.cs, AuthzTests.cs
compose.dev.yaml
Dockerfile
```

Keep **one project** until a real reason appears (a shared contracts library for the desktop client is the usual first split). See [[Modularity and Dependency Management]].

### Local Postgres for development

Not run — check before use.
```yaml
# compose.dev.yaml  -> docker compose -f compose.dev.yaml up -d
services:
  db:
    image: postgres:18
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: dev          # local only; never reuse in production
      POSTGRES_DB: app
    ports: ["5432:5432"]              # fine on your dev PC; never publish in production
    volumes: [pgdata:/var/lib/postgresql]
  # Optional: local OpenTelemetry UI (see the Observability note)
  aspire:
    image: mcr.microsoft.com/dotnet/aspire-dashboard
    ports: ["18888:18888", "4317:18889"]
volumes: { pgdata: {} }
```

The `postgres:18` image changed its data-directory layout; check the image README for the exact mount path for your tag.

## 2. Data model and DbContext

Not run — check before use.
```csharp
// Data/AppDb.cs
using Microsoft.EntityFrameworkCore;

public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<License> Licenses => Set<License>();
    public DbSet<Activation> Activations => Set<Activation>();
    public DbSet<IdempotencyRecord> Idempotency => Set<IdempotencyRecord>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<License>(e =>
        {
            e.ToTable("licenses");
            e.HasIndex(x => x.KeyHash).IsUnique();
            e.Property(x => x.KeyHash).HasMaxLength(64);
            e.HasMany(x => x.Activations).WithOne().HasForeignKey(x => x.LicenseId);
        });
        b.Entity<Activation>(e =>
        {
            e.ToTable("activations");
            e.HasIndex(x => new { x.LicenseId, x.MachineId }).IsUnique()
             .HasFilter("deactivated_at is null");              // one live activation per machine
        });
        b.Entity<IdempotencyRecord>(e =>
        {
            e.ToTable("idempotency_keys");
            e.HasKey(x => new { x.UserId, x.Key });
        });
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder c)
    {
        c.Properties<string>().HaveMaxLength(256);              // sane default; override per property
    }
}

public sealed class License
{
    public Guid Id { get; set; } = Guid.CreateVersion7();     // time-ordered UUID (.NET 9+)
    public string KeyHash { get; set; } = "";                  // never store raw keys
    public string ProductId { get; set; } = "";
    public string? UserId { get; set; }                        // OIDC "sub", null for key-only licences
    public int MaxActivations { get; set; } = 3;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public List<Activation> Activations { get; set; } = [];
}

public sealed class Activation
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid LicenseId { get; set; }
    public string MachineId { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset LastSeenAt { get; set; }
    public DateTimeOffset? DeactivatedAt { get; set; }
}

public sealed class IdempotencyRecord
{
    public string UserId { get; set; } = "";
    public string Key { get; set; } = "";
    public int StatusCode { get; set; }
    public string ResponseJson { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
}
```

Use snake_case names in Postgres. Either name tables/columns explicitly, or add the community `EFCore.NamingConventions` package and call `.UseSnakeCaseNamingConvention()` (check it supports EF Core 10 before adding).

Not run — check before use.
```powershell
dotnet ef migrations add Initial -o Data/Migrations
dotnet ef migrations script --idempotent -o migrate.sql   # read the SQL before applying
dotnet ef database update
```

Schema design and safe migrations are covered in [[Schema Design Indexes and Migrations]].

### EF Core 10 features worth using here

| Feature (EF Core 10) | What it gives you | Example |
|---|---|---|
| **Named query filters** | Several filters per entity, and switch one off by name | `HasQueryFilter("SoftDelete", x => x.DeletedAt == null)` then `.IgnoreQueryFilters(["SoftDelete"])` |
| **`LeftJoin` / `RightJoin` LINQ operators** | No more `GroupJoin` + `SelectMany` + `DefaultIfEmpty` | `db.Licenses.LeftJoin(db.Activations, l => l.Id, a => a.LicenseId, (l, a) => new { l, a })` |
| **Complex types, optional complex types, `ToJson()`** | Value objects stored inline or as JSON columns; `ExecuteUpdate` into JSON requires complex types, not owned entities | `e.ComplexProperty(x => x.Billing).ToJson()` |
| **`ExecuteUpdateAsync` with a normal lambda** | Conditional setters without expression-tree gymnastics | see below |

Not run — check before use.
```csharp
// Named filters: a soft-delete filter and a tenant/owner filter that can be disabled independently
b.Entity<Device>().HasQueryFilter("SoftDelete", d => d.DeletedAt == null);
b.Entity<Device>().HasQueryFilter("Owner", d => d.UserId == _currentUserId);   // _currentUserId set per request

// Admin "show deleted" view keeps the owner filter but drops soft-delete
var all = await db.Devices.IgnoreQueryFilters(["SoftDelete"]).ToListAsync(ct);

// EF Core 10: conditional bulk update with a plain lambda
await db.Licenses.Where(l => l.Id == id).ExecuteUpdateAsync(s =>
{
    s.SetProperty(l => l.RevokedAt, now);
    if (reason is not null) s.SetProperty(l => l.RevokeReason, reason);
}, ct);
```

Named filters are a safety net for ownership (OWASP API1), not a replacement for the explicit `where` (see [[API Security Hardening Checklist]]). Check the EF Core 10 "What's new" page for exact signatures before relying on them.

## 3–9. Program.cs (the whole thing)

Not run — check before use.
```csharp
using System.ComponentModel.DataAnnotations;
using System.Diagnostics;
using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// --- Options validated at start-up (fail fast on missing config) --------
builder.Services.AddOptions<AuthOptions>()
    .BindConfiguration("Auth")
    .ValidateDataAnnotations()
    .ValidateOnStart();

// --- Data ---------------------------------------------------------------
builder.Services.AddDbContext<AppDb>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default"),
                npg => npg.EnableRetryOnFailure(3)));   // transient network blips (conflicts with user-started transactions: use an execution strategy then)
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<LicenseSigner>();             // Ed25519 signer, see Licence Server note

// --- JSON: reject unknown fields (mass assignment), web defaults ---------
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow;
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

// --- Errors, validation, OpenAPI ----------------------------------------
builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = ctx =>
{
    // RFC 9457 allows extension members: add a trace id so users can quote it to support
    ctx.ProblemDetails.Extensions["traceId"] = Activity.Current?.Id ?? ctx.HttpContext.TraceIdentifier;
});
builder.Services.AddExceptionHandler<KnownExceptionHandler>();  // maps your domain exceptions to 4xx
builder.Services.AddValidation();                             // .NET 10 built-in minimal API validation
builder.Services.AddOpenApi();                                // OpenAPI 3.1 by default in .NET 10

// --- Auth: accept access tokens from your OIDC provider ------------------
builder.Services.AddAuthentication().AddJwtBearer(o =>
{
    o.Authority = builder.Configuration["Auth:Authority"];   // https://auth.example.com
    o.Audience  = builder.Configuration["Auth:Audience"];    // api
    o.MapInboundClaims = false;                               // keep "sub", don't rename to long URIs
    o.TokenValidationParameters.ValidAlgorithms = ["RS256", "ES256"];
    o.TokenValidationParameters.ClockSkew = TimeSpan.FromMinutes(1);   // default is 5 min
});
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("admin", p => p.RequireClaim("role", "admin"))
    .SetFallbackPolicy(new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser().Build());                 // deny by default; AllowAnonymous() the public ones

// --- Rate limiting -----------------------------------------------------
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.OnRejected = (ctx, _) =>
    {
        if (ctx.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retry))
            ctx.HttpContext.Response.Headers.RetryAfter = ((int)retry.TotalSeconds).ToString();
        return ValueTask.CompletedTask;
    };

    // Per signed-in user, falling back to client IP
    o.AddPolicy("per-user", ctx =>
        RateLimitPartition.GetTokenBucketLimiter(
            ctx.User.FindFirstValue("sub") ?? ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new TokenBucketRateLimiterOptions
            {
                TokenLimit = 60, TokensPerPeriod = 30,
                ReplenishmentPeriod = TimeSpan.FromSeconds(30),
                QueueLimit = 0, AutoReplenishment = true
            }));

    // Activation is anonymous and brute-forceable: tight, per IP
    o.AddPolicy("activate", ctx =>
        RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10), QueueLimit = 0 }));
});

// --- Health ------------------------------------------------------------
builder.Services.AddHealthChecks()
    .AddDbContextCheck<AppDb>(tags: ["ready"]);

// --- Behind Caddy / a platform proxy ------------------------------------
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // In Compose the proxy isn't loopback: trust the Docker network (property name differs by version:
    // KnownIPNetworks in newer releases, KnownNetworks in older ones). Example:
    // o.KnownIPNetworks.Add(System.Net.IPNetwork.Parse("172.16.0.0/12"));
});

builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 1_000_000); // 1 MB default for JSON APIs

var app = builder.Build();

app.UseForwardedHeaders();          // first, so RemoteIpAddress/scheme are the real client's
app.UseExceptionHandler();          // unhandled exceptions -> ProblemDetails 500 (no stack trace)
app.UseStatusCodePages();           // bare 404/405 -> ProblemDetails too
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();                        // /openapi/v1.json
    app.MapOpenApi("/openapi/{documentName}.yaml").AllowAnonymous();   // YAML output (.NET 10)
    app.MapScalarApiReference().AllowAnonymous();             // /scalar UI
}
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapHealthChecks("/healthz/live",  new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous();        // process is up
app.MapHealthChecks("/healthz/ready", new HealthCheckOptions { Predicate = c => c.Tags.Contains("ready") }).AllowAnonymous(); // DB reachable

var v1 = app.MapGroup("/v1").RequireRateLimiting("per-user");

v1.MapPost("/licenses/activate", LicenseEndpoints.Activate)
  .AllowAnonymous()
  .RequireRateLimiting("activate")            // endpoint policy replaces the group's
  .WithName("ActivateLicense")
  .WithSummary("Activate a licence key on one machine and return a signed offline token")
  .ProducesProblem(StatusCodes.Status409Conflict);

var me = v1.MapGroup("/me").RequireAuthorization();
me.MapGet("/licenses", async (ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
    await db.Licenses
        .Where(l => l.UserId == user.FindFirstValue("sub"))    // object-level authorisation, every time
        .OrderByDescending(l => l.CreatedAt)
        .Select(l => new LicenseDto(l.Id, l.ProductId, l.MaxActivations, l.RevokedAt))
        .ToListAsync(ct));

me.MapGet("/activations", ActivationEndpoints.ListPaged);             // cursor paging, section 10
me.MapDelete("/activations/{id:guid}", ActivationEndpoints.Deactivate);

v1.MapGroup("/admin").RequireAuthorization("admin")
  .MapPost("/licenses/{id:guid}/revoke", LicenseEndpoints.Revoke);

app.Run();

public partial class Program { }   // lets WebApplicationFactory<Program> see it in tests

// --- Options ----------------------------------------------------------
public sealed class AuthOptions
{
    [Required, Url] public string Authority { get; init; } = "";
    [Required] public string Audience { get; init; } = "";
}

// --- DTOs -------------------------------------------------------------
public sealed class ActivateRequest
{
    [Required, StringLength(64, MinimumLength = 16)]
    public string Key { get; init; } = "";

    [Required, RegularExpression("^[A-Za-z0-9_-]{16,128}$")]
    public string MachineId { get; init; } = "";

    [StringLength(64)]
    public string? MachineName { get; init; }                // shown on the account page; optional
}
public sealed record ActivationResponse(string Token);
public sealed record LicenseDto(Guid Id, string ProductId, int MaxActivations, DateTimeOffset? RevokedAt);
public sealed record ActivationDto(Guid Id, string? MachineName, DateTimeOffset LastSeenAt);
public sealed record Page<T>(IReadOnlyList<T> Items, string? Next);
```

Not run — check before use.
```csharp
// Licensing/LicenseEndpoints.cs
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

public static class LicenseEndpoints
{
    public static async Task<Results<Ok<ActivationResponse>, NotFound, Conflict<ProblemDetails>>> Activate(
        ActivateRequest req, AppDb db, LicenseSigner signer, TimeProvider clock, CancellationToken ct)
    {
        var hash = LicenseKey.Hash(LicenseKey.Normalize(req.Key));   // SHA-256 hex of the normalised key
        var lic = await db.Licenses.Include(l => l.Activations)
                                   .SingleOrDefaultAsync(l => l.KeyHash == hash, ct);
        if (lic is null || lic.RevokedAt is not null)
            return TypedResults.NotFound();                          // same answer for "unknown" and "revoked"

        var now = clock.GetUtcNow();
        var act = lic.Activations.FirstOrDefault(a => a.MachineId == req.MachineId && a.DeactivatedAt == null);
        if (act is null)
        {
            if (lic.Activations.Count(a => a.DeactivatedAt == null) >= lic.MaxActivations)
                return TypedResults.Conflict(new ProblemDetails
                {
                    Type = "https://example.com/problems/activation-limit",
                    Title = "Activation limit reached",
                    Status = StatusCodes.Status409Conflict,
                    Detail = "Deactivate another device from your account page, then try again."
                });
            act = new Activation { LicenseId = lic.Id, MachineId = req.MachineId, CreatedAt = now };
            lic.Activations.Add(act);
        }
        act.LastSeenAt = now;
        try
        {
            await db.SaveChangesAsync(ct);   // the unique partial index stops double-activation races
        }
        catch (DbUpdateException ex) when (ex.InnerException is Npgsql.PostgresException { SqlState: "23505" })
        {
            // Another request activated the same machine a millisecond earlier: treat as success
            db.ChangeTracker.Clear();
            act = await db.Activations.SingleAsync(a => a.LicenseId == lic.Id && a.MachineId == req.MachineId && a.DeactivatedAt == null, ct);
        }

        return TypedResults.Ok(new ActivationResponse(signer.SignOfflineToken(lic, act, now.AddDays(30))));
    }

    public static async Task<Results<NoContent, NotFound>> Revoke(Guid id, AppDb db, TimeProvider clock, CancellationToken ct)
    {
        var n = await db.Licenses.Where(l => l.Id == id && l.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(l => l.RevokedAt, clock.GetUtcNow()), ct);
        return n == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }
}
```

Not run — check before use.
```csharp
// Licensing/LicenseKey.cs  — normalise and hash keys; never store or log the raw key
using System.Security.Cryptography;
using System.Text;

public static class LicenseKey
{
    // "abcd-efgh ijkl" -> "ABCDEFGHIJKL": users paste keys with spaces, dashes and lower case
    public static string Normalize(string key) =>
        new string(key.Where(char.IsLetterOrDigit).Select(char.ToUpperInvariant).ToArray());

    public static string Hash(string normalized) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(normalized)));   // 64 hex chars

    // 20 random chars from an unambiguous alphabet = ~100 bits; format as XXXXX-XXXXX-XXXXX-XXXXX
    public static string Generate()
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // no I, O, 0, 1
        var chars = RandomNumberGenerator.GetItems<char>(alphabet, 20);
        return string.Join('-', Enumerable.Range(0, 4).Select(i => new string(chars, i * 5, 5)));
    }
}
```

A plain SHA-256 is fine here because keys are long random values (not passwords). For short human-chosen secrets you'd use a slow hash; see [[Crypto Libraries - Don't Roll Your Own]].

Not run — check before use.
```csharp
// Licensing/LicenseSigner.cs — Ed25519 offline token (format matches the Licensing note)
using System.Text;
using System.Text.Json;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Crypto.Signers;

public sealed class LicenseSigner
{
    private readonly Ed25519PrivateKeyParameters _key;
    private readonly string _kid;

    public LicenseSigner(IConfiguration cfg)
    {
        // 32-byte private key, base64, from an environment variable / secret store. Never in git.
        _key = new Ed25519PrivateKeyParameters(Convert.FromBase64String(cfg["Licensing:SigningKey"]!), 0);
        _kid = cfg["Licensing:KeyId"] ?? "2026-1";
    }

    public string SignOfflineToken(License lic, Activation act, DateTimeOffset validUntil)
    {
        var payload = JsonSerializer.SerializeToUtf8Bytes(new
        {
            kid = _kid, lid = lic.Id, prd = lic.ProductId, mid = act.MachineId,
            iat = DateTimeOffset.UtcNow.ToUnixTimeSeconds(), exp = validUntil.ToUnixTimeSeconds()
        });
        var signer = new Ed25519Signer();
        signer.Init(true, _key);
        signer.BlockUpdate(payload, 0, payload.Length);
        var sig = signer.GenerateSignature();
        return B64Url(payload) + "." + B64Url(sig);
    }

    static string B64Url(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
```

Not run — check before use.
```csharp
// Infrastructure/ErrorHandling.cs — turn known domain exceptions into 4xx ProblemDetails
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

public sealed class DomainConflictException(string title, string detail) : Exception(detail)
{
    public string Title { get; } = title;
}

public sealed class KnownExceptionHandler(IProblemDetailsService problems) : IExceptionHandler
{
    // Parameter names match IExceptionHandler's own (CA1725 fails the build otherwise when analyzers are on)
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is not DomainConflictException dc) return false;     // let the default 500 handler run
        httpContext.Response.StatusCode = StatusCodes.Status409Conflict;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = new ProblemDetails { Status = 409, Title = dc.Title, Detail = dc.Message },
            Exception = exception
        });
    }
}
```

### What each piece does (and its gotchas)

**Middleware order** (top to bottom matters):

| Order | Middleware | Why there |
|---|---|---|
| 1 | `UseForwardedHeaders` | Everything after needs the real client IP and scheme |
| 2 | `UseExceptionHandler` | Catches exceptions from everything below |
| 3 | `UseStatusCodePages` | Turns empty 404/405 into ProblemDetails |
| 4 | `MapOpenApi` (dev) | Endpoints, not middleware; routing is implicit in minimal APIs |
| 5 | `UseAuthentication` → `UseAuthorization` | Identity before policy |
| 6 | `UseRateLimiter` | After auth so partitions can use `sub`; after routing for endpoint policies |
| (opt) | `UseOutputCache`, `UseCors` | CORS before auth if you serve a browser front-end; desktop apps don't need CORS |

**Validation (`AddValidation`, new in .NET 10)**
- A source generator finds the parameter types in your endpoint signatures and validates their DataAnnotations (and `IValidatableObject`) before the handler runs. It covers query, header and body binding.
- On failure the client gets a 400 ProblemDetails with an `errors` dictionary.
- Gotchas from the Microsoft docs:
  - Metadata is generated only for types in the assembly that calls `AddValidation`. Types in a class library need their own `AddValidation` call inside that library.
  - Missing metadata fails **silently**: invalid input just reaches your handler.
  - Unknown JSON properties are ignored by default. `UnmappedMemberHandling = Disallow` (set above) rejects them, which also helps against mass assignment.
  - In .NET 10, a nullable value-type *parameter* (`int?`) isn't validated. That's a known issue fixed in .NET 11.
  - `[ValidatableType]` and `[SkipValidation]` are marked experimental in .NET 10 (warning ASP0029 in plain class libraries).
- Cross-field rules ("end after start") go in `IValidatableObject.Validate`. Database rules ("key exists") stay in the handler.

**OpenAPI (.NET 10)**
- `AddOpenApi()` plus `MapOpenApi()` serves `/openapi/v1.json`. **OpenAPI 3.1 is the default** document version in .NET 10 (full JSON Schema 2020-12). The underlying Microsoft.OpenApi library moved to 2.0, which has breaking changes if you wrote document or schema transformers for .NET 9.
- To emit 3.0 for an older client generator: `AddOpenApi(o => o.OpenApiVersion = Microsoft.OpenApi.OpenApiSpecVersion.OpenApi3_0)` (check the enum's namespace in your version).
- YAML: map a route ending in `.yaml` as above.
- Build-time generation: the `Microsoft.Extensions.ApiDescription.Server` package writes the document at build, handy for generating a typed C# client for the WPF app with **NSwag** or **Kiota**.
- Use `.WithName`, `.WithSummary`, `.Produces<T>`, `.ProducesProblem` so the document is useful. `TypedResults` + `Results<...>` let the generator infer response types.
- Keep the document and Scalar UI **out of production**, or behind the admin policy (OWASP API8/API9).

**JWT bearer**
- `MapInboundClaims = false` keeps claim names as issued (`sub`, `role`).
- Pin `ValidAlgorithms` so a token signed with an unexpected algorithm is rejected.
- The fallback policy makes every endpoint require a signed-in user unless it says `.AllowAnonymous()`: activation, webhooks, health and dev docs.
- Who issues the tokens is covered in [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]].

**Rate limiting**
- Counters live **in memory, per instance**. Two instances means double the limit.
- A plain `AddFixedWindowLimiter("name", …)` policy is **one shared bucket for everyone**. Partition by user or IP with `AddPolicy` + `RateLimitPartition`, as above.
- Partitioning on client-controlled values (headers, raw IPs without `UseForwardedHeaders` set up properly) lets an attacker create unlimited partitions. Microsoft's docs flag this as a DoS risk.
- `UseRateLimiter` must come after `UseRouting` when you use endpoint-specific policies. With minimal APIs, `WebApplication` adds routing implicitly at the start, so the order above works.
- Built-in algorithms: fixed window, sliding window, token bucket, concurrency. Token bucket suits APIs (bursts allowed, average enforced). Concurrency suits expensive endpoints (exports).
- Rate limiting is not DDoS protection. Put Cloudflare (or the platform's edge) in front.

**Health checks**
- `/healthz/live` answers whether the process is up. Use it for restarts.
- `/healthz/ready` answers whether it can serve, which includes reaching the DB. Use it for load balancers and uptime monitors.
- Don't expose detailed health output publicly.

**Forwarded headers**
- Behind Caddy or a PaaS proxy, the app sees the proxy's IP unless you call `UseForwardedHeaders`.
- By default it trusts only loopback proxies. If the proxy is in another container, add its network to `KnownIPNetworks`/`KnownNetworks` (the property name changed across versions, so check your target).

## 10. Paging, idempotency and versioning conventions

Not run — check before use.
```csharp
// Accounts/ActivationEndpoints.cs — keyset (cursor) paging + ownership in the query
public static class ActivationEndpoints
{
    public static async Task<Ok<Page<ActivationDto>>> ListPaged(
        ClaimsPrincipal user, AppDb db, string? cursor, int? limit, CancellationToken ct)
    {
        var sub = user.FindFirstValue("sub")!;
        var take = Math.Clamp(limit ?? 50, 1, 200);                    // cap page size (OWASP API4)
        Guid? after = Guid.TryParse(cursor, out var g) ? g : null;      // UUIDv7 ids sort by time

        var rows = await db.Activations
            .Where(a => db.Licenses.Any(l => l.Id == a.LicenseId && l.UserId == sub))
            .Where(a => a.DeactivatedAt == null && (after == null || a.Id.CompareTo(after.Value) > 0))
            .OrderBy(a => a.Id)
            .Take(take + 1)
            .Select(a => new ActivationDto(a.Id, null, a.LastSeenAt))
            .ToListAsync(ct);

        var next = rows.Count > take ? rows[take - 1].Id.ToString() : null;
        return TypedResults.Ok(new Page<ActivationDto>(rows.Take(take).ToList(), next));
    }

    public static async Task<Results<NoContent, NotFound>> Deactivate(
        Guid id, ClaimsPrincipal user, AppDb db, TimeProvider clock, CancellationToken ct)
    {
        var sub = user.FindFirstValue("sub")!;
        var n = await db.Activations
            .Where(a => a.Id == id && a.DeactivatedAt == null && db.Licenses.Any(l => l.Id == a.LicenseId && l.UserId == sub))
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.DeactivatedAt, clock.GetUtcNow()), ct);
        return n == 0 ? TypedResults.NotFound() : TypedResults.NoContent();   // 404 for "not yours" too
    }
}
```

Note: Postgres compares `uuid` values bytewise, which matches UUIDv7 time order. Check that the EF provider translates `Guid.CompareTo` for your version; if not, page on `(created_at, id)` instead.

**Idempotency keys** for POSTs that create or charge: store `(user_id, key) → status + body` for 24 h and replay it (the `idempotency_keys` table above). Pattern and SQL in [[API Styles and Realtime]].

**Versioning:** path versioning (`/v1`) via `MapGroup` is enough for a solo product. If you need header/query versioning or sunset headers, the `Asp.Versioning.Http` package adds `NewApiVersionSet()` and `.HasApiVersion(...)` for minimal APIs.

## 11. Integration tests (real Postgres)

Not run — check before use.
```csharp
// tests/Api.Tests/PostgresFixture.cs
// dotnet add package Microsoft.AspNetCore.Mvc.Testing
// dotnet add package Testcontainers.PostgreSql
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // Newer Testcontainers versions may prefer new PostgreSqlBuilder("postgres:18"); check your version
    private readonly PostgreSqlContainer _pg = new PostgreSqlBuilder().WithImage("postgres:18").Build();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", _pg.GetConnectionString());
        builder.UseSetting("Auth:Authority", "https://auth.test.invalid");
        builder.UseSetting("Auth:Audience", "api");
        builder.UseSetting("Licensing:SigningKey", Convert.ToBase64String(new byte[32]));   // test-only key
    }

    public async Task InitializeAsync()
    {
        await _pg.StartAsync();
        using var scope = Services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<AppDb>().Database.MigrateAsync();
    }

    public new async Task DisposeAsync() => await _pg.DisposeAsync();
}
```

Not run — check before use.
```csharp
// tests/Api.Tests/ActivateTests.cs
using System.Net;
using System.Net.Http.Json;

public sealed class ActivateTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Rejects_bad_machine_id_with_problem_details()
    {
        var client = factory.CreateClient();
        var resp = await client.PostAsJsonAsync("/v1/licenses/activate", new { key = "AAAA-BBBB-CCCC-DDDD", machineId = "x" });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        Assert.Equal("application/problem+json", resp.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Rejects_unknown_json_fields()
    {
        var client = factory.CreateClient();
        var resp = await client.PostAsJsonAsync("/v1/licenses/activate",
            new { key = "AAAAA-BBBBB-CCCCC-DDDDD", machineId = "abcdefghijklmnop", isAdmin = true });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Me_requires_auth()
    {
        var resp = await factory.CreateClient().GetAsync("/v1/me/licenses");
        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }
}
```

- For authenticated tests, add a test auth scheme in `ConfigureTestServices` that signs in a fake user with a chosen `sub`, then test **user B against user A's IDs** (see [[API Security Hardening Checklist]]).
- Use a real Postgres in tests (Testcontainers, or a Compose service in CI) rather than the EF in-memory provider. The in-memory provider hides SQL and constraint behaviour. More in [[Integration Tests with SQLite and Testcontainers]].
- Snapshot the OpenAPI document in a test (see [[Snapshot Testing with Verify]]) so accidental contract changes show up in review.

## 12. Container

Not run — check before use.
```dockerfile
# Dockerfile (repo root)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/Api/Api.csproj src/Api/
RUN dotnet restore src/Api/Api.csproj
COPY . .
RUN dotnet publish src/Api/Api.csproj -c Release -o /app --no-restore
# Migration bundle inside the image, so the deploy step can run it
RUN dotnet tool install --global dotnet-ef && export PATH="$PATH:/root/.dotnet/tools" \
 && dotnet ef migrations bundle --project src/Api --self-contained -r linux-x64 -o /app/efbundle

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID                 # non-root user built into the official images
EXPOSE 8080                   # images listen on 8080 by default (ASPNETCORE_HTTP_PORTS)
ENTRYPOINT ["dotnet", "Api.dll"]
```

- Alternatively, `dotnet publish -t:PublishContainer` builds an image without a Dockerfile, using the SDK's built-in container support.
- Smaller images: the `-noble-chiseled` or `-alpine` tags of `mcr.microsoft.com/dotnet/aspnet:10.0` have no shell. Then the Compose `wget` health check won't work; rely on the proxy/platform health check instead.
- Native AOT for minimal APIs is possible but EF Core's AOT support is still limited; stay on JIT for an EF-heavy API.

**Migrations at deploy time.** Don't call `db.Database.Migrate()` at start-up if more than one instance may boot at once. Build a migration bundle in CI and run it as a release step:

Not run — check before use.
```powershell
dotnet ef migrations bundle --self-contained -r linux-x64 -o efbundle --project src/Api
./efbundle --connection "$env:PROD_CONNECTION_STRING"
```

## 13. Deploy

Configuration comes from environment variables. A double underscore means a nested key:

```
ConnectionStrings__Default=Host=db;Database=app;Username=app;Password=YOUR_DB_PASSWORD
Auth__Authority=https://auth.example.com
Auth__Audience=api
Licensing__SigningKey=YOUR_BASE64_ED25519_PRIVATE_KEY
Licensing__KeyId=2026-1
ASPNETCORE_ENVIRONMENT=Production
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp.example.com
```

- Where to run it (VPS + Caddy, Fly.io, Railway, Render, Azure Container Apps) and a full production Compose file are in [[Deploying Backends Docker PaaS and VPS]].
- Logs and traces: [[Observability Logs Metrics Traces and Uptime]].
- Before go-live, run [[API Security Hardening Checklist]].

## Decision guide

| If… | Then… |
|---|---|
| Endpoints are simple CRUD + a few actions | Minimal APIs (this note). Controllers add nothing for you |
| You need validation | `AddValidation` + DataAnnotations. Add FluentValidation only for complex rule sets |
| You need an API UI | Scalar (dev only). Swashbuckle isn't needed on .NET 9+ |
| You need a typed desktop client | Generate from OpenAPI with NSwag or Kiota, or share a contracts project |
| You need realtime | SSE (`TypedResults.ServerSentEvents`) or SignalR, see [[API Styles and Realtime]] |
| You need durable background work | Outbox + worker, Hangfire or Quartz, see [[Background Jobs and Queues]] |
| You need caching | HybridCache + output cache, see [[Caching and Scaling Just Enough]] |

## Worked example

**Goal:** add one new feature to this skeleton end to end — an **update-check endpoint** an example desktop app or CLI calls at start-up — and consume it from the WPF app through a **typed client generated from the OpenAPI document**, so a renamed field breaks the build instead of production.

**Step 1 — the endpoint, with validation, caching headers and a good OpenAPI description.**

Not run — check before use.
```csharp
// Updates/UpdateEndpoints.cs
public sealed record UpdateCheck(
    [property: Required, RegularExpression(@"^\d+\.\d+\.\d+$")] string Current,
    [property: Required, RegularExpression("^(stable|beta)$")] string Channel);

public sealed record UpdateInfo(string Latest, bool Mandatory, string NotesUrl, string FeedUrl);

public static class UpdateEndpoints
{
    public static void MapUpdates(this IEndpointRouteBuilder v1) =>
        v1.MapGet("/updates/check", Check)
          .AllowAnonymous()
          .DisableRateLimiting()                      // cacheable; protect at the CDN instead
          .WithName("CheckForUpdate")
          .WithSummary("Latest version for a channel; Mandatory=true when Current is below the minimum supported")
          .Produces<UpdateInfo>()
          .ProducesValidationProblem();

    static async Task<Ok<UpdateInfo>> Check([AsParameters] UpdateCheck q, ReleaseCatalog releases, HttpContext http, CancellationToken ct)
    {
        var r = await releases.GetAsync(q.Channel, ct);                      // HybridCache over a small releases table
        http.Response.Headers.CacheControl = "public, max-age=300";
        return TypedResults.Ok(new UpdateInfo(r.Latest, Version.Parse(q.Current) < r.MinSupported,
            $"https://example.com/releases/{r.Latest}", $"https://dl.example.com/releases/myapp/{q.Channel}/"));
    }
}
// Program.cs: v1.MapUpdates();
```

`[AsParameters]` binds query values into the record, and `AddValidation` validates its attributes before the handler runs.

**Step 2 — emit the OpenAPI document at build time.**

Not run — check before use.
```xml
<!-- src/Api/Api.csproj -->
<ItemGroup>
  <PackageReference Include="Microsoft.Extensions.ApiDescription.Server" Version="10.*" PrivateAssets="all" />
</ItemGroup>
<PropertyGroup>
  <OpenApiDocumentsDirectory>$(MSBuildProjectDirectory)/../../contracts</OpenApiDocumentsDirectory>
</PropertyGroup>
```

`dotnet build` now writes `contracts/Api.json`. Commit it: the diff shows every contract change in review.

**Step 3 — generate a typed client for the WPF app with Kiota.**

Not run — check before use.
```powershell
dotnet tool install --global Microsoft.OpenApi.Kiota
kiota generate -l CSharp -d contracts/Api.json -c MyApiClient -n MyApp.ApiClient -o src/App/ApiClient --clean-output
dotnet add src/App package Microsoft.Kiota.Bundle
```

**Step 4 — call it from the app.**

Not run — check before use.
```csharp
var adapter = new HttpClientRequestAdapter(new AnonymousAuthenticationProvider(), httpClient: http)
{ BaseUrl = "https://api.example.com" };
var api = new MyApiClient(adapter);
var info = await api.V1.Updates.Check.GetAsync(r =>
{
    r.QueryParameters.Current = AppInfo.Version.ToString(3);
    r.QueryParameters.Channel = settings.BetaChannel ? "beta" : "stable";
}, ct);
if (info?.Mandatory == true) ShowMandatoryUpdateDialog(info.NotesUrl);
```

For authenticated calls, swap `AnonymousAuthenticationProvider` for a `BaseBearerTokenAuthenticationProvider` backed by the token store in [[Auth Protocols OAuth OIDC JWT and Passkeys]].

**Step 5 — a contract test.** Snapshot `contracts/Api.json` with Verify; a field rename now fails a test and the generated client fails to compile ([[Snapshot Testing with Verify]]).

**Step 6 — the TypeScript consumer (web dashboard)** can generate types from the same file: `npx openapi-typescript contracts/Api.json -o web/src/api.d.ts`.

**Note on .NET 11 (GA 2026-11-10, STS):** ASP.NET Core 11 adds asynchronous validation and generates **OpenAPI 3.2 by default** (listed as a breaking change). If you move to 11, pin `OpenApiVersion` to 3.1 until Kiota/NSwag and your other tools read 3.2. This note stays on .NET 10 LTS.

## Pitfalls
- **Returning EF entities** from endpoints leaks columns (`KeyHash`) and creates JSON cycles. Fix: project to DTOs with `.Select`.
- **`Migrate()` at start-up** with two instances races. Fix: migration bundle as a release step.
- **Forgetting `CancellationToken`** in handlers. Fix: accept it and pass it to every EF and HTTP call.
- **Singleton services capturing `AppDb`**. Fix: `DbContext` is scoped; use `IServiceScopeFactory` or `IDbContextFactory<AppDb>` in background services.
- **Validation types in a class library** without their own `AddValidation`. Fix: call it in that library or move the DTOs.
- **Rate limiter before auth**, so `sub` is always null and everyone shares IP partitions behind NAT. Fix: order as above.
- **OpenAPI exposed in production** with admin routes listed. Fix: dev-only or admin-only.
- **Mixed `DateTime` kinds** with Npgsql (`timestamptz` requires UTC). Fix: use `DateTimeOffset` and `TimeProvider`.

## Checklist
- [ ] Options validated on start (`ValidateOnStart`)
- [ ] Fallback policy denies anonymous; public endpoints explicitly `AllowAnonymous`
- [ ] Every user-owned query filters by `sub`
- [ ] Unknown JSON fields rejected; page sizes capped; body limit set
- [ ] ProblemDetails for all errors, with `traceId`
- [ ] Rate limits on activation, sign-in-like and expensive endpoints
- [ ] Health checks live/ready; ready checks DB
- [ ] Tests run against real Postgres in CI
- [ ] Image non-root, port 8080, migrations as a release step

## Quick reference

| Task | API |
|---|---|
| Typed results | `TypedResults.Ok(x)`, `Results<Ok<T>, NotFound>` |
| Group routes | `app.MapGroup("/v1").RequireAuthorization()` |
| Validation | `builder.Services.AddValidation()` |
| Errors | `AddProblemDetails()`, `UseExceptionHandler()`, `IExceptionHandler` |
| OpenAPI | `AddOpenApi()`, `MapOpenApi()`, `MapOpenApi("/openapi/{documentName}.yaml")` |
| SSE | `TypedResults.ServerSentEvents(asyncEnumerable, eventType: "x")` |
| Rate limit | `AddRateLimiter`, `RequireRateLimiting("policy")`, `DisableRateLimiting()` |
| Output cache | `AddOutputCache`, `.CacheOutput("policy")` |
| Health | `AddHealthChecks().AddDbContextCheck<AppDb>()`, `MapHealthChecks` |
| Migrations | `dotnet ef migrations add X`, `script --idempotent`, `bundle` |

## FAQ

**.NET 10 or .NET 11 for a new API?** .NET 10: it's the LTS release, supported until 2028-11. .NET 11 (GA 2026-11-10) is STS with two years of support; move when you need a specific feature (async validation, OpenAPI 3.2) or wait for .NET 12 LTS.

**Minimal APIs or controllers?** Minimal APIs for a solo backend: less ceremony, same performance, built-in validation and OpenAPI in .NET 10. Controllers only if you rely on MVC filters or an existing codebase.

**How much does running this API cost?** One container plus Postgres fits on a small VPS (about €8–9/month all-in on Hetzner after the 2026 price rises) or ~$11/month on Fly.io with managed Postgres. See [[Deploying Backends Docker PaaS and VPS]].

**Do I need FluentValidation?** Rarely. `AddValidation` with DataAnnotations and `IValidatableObject` covers most DTOs; keep database checks in handlers.

**How do I keep secrets out of `appsettings.json`?** `dotnet user-secrets` locally, environment variables (`Licensing__SigningKey`) or the platform secret store in production. Never commit `.env`.

**Is Native AOT worth it?** Not for an EF Core-heavy API in late 2026: EF's AOT support is limited and start-up time rarely matters for an always-on API.

**How do I back up and restore this?** Nightly encrypted `pg_dump` to R2 plus a pre-migration dump in the deploy script. See [[Backups and Disaster Recovery]].

**What about GDPR endpoints?** Add `DELETE /v1/me` and `POST /v1/me/export` backed by jobs from day one. See [[GDPR and Data Protection for Small Apps]].

**When should this one project be split?** When a contracts library for the desktop client is needed (share DTOs or the OpenAPI file), or a background worker needs to scale separately. Not before.

## .NET 10 vs .NET 11 on 2026-12-01

| | .NET 10 (LTS) | .NET 11 (STS) |
|---|---|---|
| Released | November 2025 | **2026-11-10** (with C# 15) |
| Support | To 2028-11 | Two years under the current STS policy (to ~2028-11) |
| Notable for APIs | Built-in validation, OpenAPI 3.1, SSE, passkeys in Identity | Async validation, **OpenAPI 3.2 by default (breaking)**, SignalR auth refresh without reconnecting, Zstandard response compression, Native AOT CLI host, an MCP server template in the SDK (from release coverage) |
| Recommendation | Default for products you sell | Adopt when a specific feature is worth it; pin `global.json` and test OpenAPI clients against 3.2 |

**.NET 8 and .NET 9 reached end of support on 2026-11-10.** Any API still on them should move to .NET 10 now: change `TargetFramework` to `net10.0`, update `Microsoft.*` and EF Core packages to 10.x, rebuild the container on `aspnet:10.0`, and run the integration tests against real Postgres.

## What great looks like

| Area | Acceptance check |
|---|---|
| Startup safety | Options validated on start; app exits with a clear message on missing secrets |
| Contracts | OpenAPI generated at build time and diffed in CI; DTOs separate from entities |
| AuthZ | Fallback policy denies anonymous; test enumerates endpoints and fails on unexpected anonymous ones; BOLA tests per ID route |
| Errors | `IExceptionHandler` + ProblemDetails with `traceId`; no stack traces in production |
| Limits | Rate-limit partitions per user/IP; body size limit; page size caps; request timeouts (`AddRequestTimeouts`) |
| Data | EF queries use projections and `AsNoTracking` for reads; no N+1 (check logs in tests); migrations as a bundle in a release step |
| Resilience | Outbound `HttpClient`s via `AddHttpClient` + `AddStandardResilienceHandler` (timeouts, retries with jitter, circuit breaker) |
| Tests | Integration tests with `WebApplicationFactory` + Testcontainers Postgres run in CI |
| Ops | OpenTelemetry wired; `/healthz/live` and `/healthz/ready`; graceful shutdown tested; non-root image |

## Resilient outbound calls

Not run — check before use.
```csharp
// dotnet add package Microsoft.Extensions.Http.Resilience
builder.Services.AddHttpClient<PaymentsClient>(c =>
{
    c.BaseAddress = new Uri("https://api.example-provider.com/");
    c.Timeout = Timeout.InfiniteTimeSpan;            // let the resilience pipeline own timeouts
})
.AddStandardResilienceHandler(o =>
{
    o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(5);
    o.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(20);
    o.Retry.MaxRetryAttempts = 3;                     // exponential backoff with jitter by default
});

// Per-endpoint server timeouts
builder.Services.AddRequestTimeouts(o => o.DefaultPolicy = new() { Timeout = TimeSpan.FromSeconds(30) });
app.UseRequestTimeouts();
```

Never retry non-idempotent POSTs to payment providers without an idempotency key. Option names per the Microsoft.Extensions.Http.Resilience docs as remembered; check your version.

## Second worked example — a Discord bot and its dashboard API in one .NET host

**Situation (example):** a C# team runs a Discord bot (NetCord or Discord.Net) and wants a settings dashboard API, Stripe webhooks and scheduled jobs without a second language. Bot architecture: [[Discord Bot Architecture and Scaling]]; build guide: [[Discord Bots Build Guide]].

1. **Two processes from one solution, not one process:** `Bot.Worker` (generic host, gateway client as a `BackgroundService`) and `Api` (this note's minimal API). Both reference `Core` (business rules) and `Data` (EF Core 10 + Postgres). A deploy of the API doesn't disconnect the bot.
2. **API endpoints:** `GET/PUT /v1/guilds/{guildId}/settings` behind cookie auth from Discord OAuth2 (`AddAuthentication().AddCookie().AddOAuth("Discord", ...)` or a community Discord provider package), with an authorisation handler that checks Manage Server for that guild.
3. **Guild IDs** are `ulong` in Discord libraries; store as `decimal(20,0)` or `bigint` with a checked conversion (snowflakes fit in a signed 64-bit range in practice — **verify** for your mapping) and expose as strings in JSON (`JsonNumberHandling` or DTO strings) because browsers lose precision on 64-bit numbers.
4. **Cache invalidation to the bot:** after a settings save, publish to Valkey (`StackExchange.Redis` `PublishAsync`) or `NOTIFY`; the worker's subscriber clears its `HybridCache` entry by tag `guild:{id}`.
5. **Stripe webhook** in the API (see [[Webhooks Receiving and Sending Reliably]]) writes `guild_entitlements`; the bot reads entitlements through the same cache.
6. **Jobs:** reminders and giveaways run in the worker with a Postgres `skip locked` queue ([[Background Jobs and Queues]]), posting via Discord REST so they don't depend on shard ownership.
7. **Tests:** the authorisation handler has unit tests for owner, admin, missing permission and bot-not-in-guild; integration tests run the API against Testcontainers Postgres.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Targeting `net8.0`/`net9.0` for new code in late 2026 | `net10.0` (LTS) |
| Swashbuckle + FluentValidation boilerplate copied from old tutorials | Built-in `AddOpenApi` and `AddValidation` |
| `app.UseAuthorization()` before `UseAuthentication()` or rate limiter before auth | Order: exception handler → HSTS/forwarded headers → routing → CORS → authentication → authorisation → rate limiter → endpoints (as in this note) |
| `new HttpClient()` per call | `IHttpClientFactory` with resilience handlers |
| `DbContext` injected into singletons/background services | `IDbContextFactory` or scopes |
| `Database.Migrate()` at start-up in production | Migration bundle in a release step |
| `async void` or fire-and-forget `Task.Run` in endpoints | Durable job queue |
| EF in-memory provider for tests | Testcontainers Postgres |

## More FAQ

**Should a Discord bot in C# use the same host as the API?** No: separate processes (same repo and libraries). Gateway connections and HTTP request handling have different deploy, scaling and failure characteristics.

**How do I serve a Python/Node team's needs from this API?** Publish the OpenAPI document and generate clients (Kiota, openapi-typescript, openapi-python-client); keep the contract versioned.

## Unverified / changes fast
- .NET 11 feature list (async validation, OpenAPI 3.2 default, Zstandard, MCP template) from release coverage; read the official "What's new" pages before relying on details.
- `AddStandardResilienceHandler` option property names in the current package.
- Exact signatures of EF Core 10 named query filters and `LeftJoin` (from third-party write-ups plus the What's New page snippet).
- `KnownIPNetworks` vs `KnownNetworks` property name in your target version.
- Testcontainers builder constructor style in the latest version.
- `EFCore.NamingConventions` support for EF Core 10.
- Whether `Guid.CompareTo` translates in Npgsql's EF provider for keyset paging.
- Kiota CLI flags, the `Microsoft.Kiota.Bundle` package name and the generated request-builder path shape (`V1.Updates.Check`).
- `OpenApiDocumentsDirectory` property behaviour with `Microsoft.Extensions.ApiDescription.Server` 10.x.
- ASP.NET Core 11's OpenAPI 3.2 default and async validation (seen in release coverage 2026-11; details not read).

## Real-world references
- [[Reference Repos - Backends and APIs]] — dotnet/eShop, Aspire samples, ardalis and jasontaylordev Clean Architecture templates, ASP.NET Core doc samples.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify's modular monolith: why feature folders in one project scale further than expected.
- [[Official Documentation Directory]] — Microsoft Learn and the Learn MCP server for current ASP.NET Core APIs.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — bad deploys and config pushes that the release-step migrations and readiness checks guard against.
- ASP.NET Core 10 release notes — https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-10.0
- Minimal API validation — https://learn.microsoft.com/aspnet/core/validation/overview
- Kiota — https://learn.microsoft.com/en-us/openapi/kiota/overview

## Sources
- .NET 11 release coverage (Microsoft .NET blog 2026-11-10, InfoQ, Thurrott) — GA 2026-11-10, STS, .NET 8/9 end of support same day, ASP.NET Core 11 OpenAPI 3.2 default and async validation (searched 2026-12-01)
- https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-10.0 — .NET 10 validation, OpenAPI 3.1 default, YAML, SSE (checked 2026-11)
- https://learn.microsoft.com/aspnet/core/validation/overview — validation behaviour and gotchas (checked 2026-11)
- https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew — EF Core 10 named filters, LeftJoin, complex types/JSON (checked 2026-11)
- https://dev.to/adrianbailador/leftjoin-and-rightjoin-in-ef-core-10-2oik — LeftJoin examples (checked 2026-11)
- https://dev.to/karenpayneoregon/ef-core-named-query-filters-54ej — named filter examples (checked 2026-11)
- https://www.telerik.com/blogs/whats-new-apis-net-10-real-improvements — .NET 10 API overview (checked 2026-11)
- https://timdeschryver.dev/blog/aspnet-10-validating-incoming-models-in-minimal-apis — validation walkthrough (checked 2026-11)
- https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit — rate limiter partitions and DoS warning (checked 2026-11)
- https://infoq.com/news/2025/12/asp-net-core-10-release — ASP.NET Core 10 release summary (checked 2026-11)
- https://infoq.com/news/2026/11/asp-net-11-release and https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-11 — .NET 11 GA 2026-11-10 (STS), async validation, OpenAPI 3.2 default (seen via search 2026-11-28)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bots Build Guide]] · [[Webhooks Receiving and Sending Reliably]]
- [[Backend & Data MOC]] · [[Choosing a Backend as a Solo Dev]]
- [[Licence Server and Activation Backend]] · [[Schema Design Indexes and Migrations]] · [[Databases SQL Engines and NoSQL]]
- [[API Styles and Realtime]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[API Security Hardening Checklist]]
- [[Deploying Backends Docker PaaS and VPS]] · [[Observability Logs Metrics Traces and Uptime]]
- [[Integration Tests with SQLite and Testcontainers]] · [[Modern CSharp Cheat Sheet]] · [[Licensing and Anti-Piracy]]
