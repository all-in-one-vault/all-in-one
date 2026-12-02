using Api.Data;
using Api.Features.Items;
using Api.Infrastructure;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// ---- Data ----
builder.Services.AddDbContext<AppDbContext>(o => o
    .UseNpgsql(builder.Configuration.GetConnectionString("Default"))
    .UseSnakeCaseNamingConvention());                       // items, owner_id, created_at …

// ---- Errors: RFC 9457 ProblemDetails for everything ----
builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = ctx =>
    ctx.ProblemDetails.Extensions["traceId"] = ctx.HttpContext.TraceIdentifier);
builder.Services.AddExceptionHandler<ConflictExceptionHandler>();

// ---- Validation (DataAnnotations on request types, .NET 10 built-in) ----
builder.Services.AddValidation();

// ---- OpenAPI 3.1 document ----
builder.Services.AddOpenApi();

// ---- Auth: settings come from "Authentication:Schemes:Bearer" (user-jwts in dev, your OIDC provider in prod) ----
builder.Services.AddAuthentication().AddJwtBearer();
builder.Services.AddAuthorization();

// ---- Limits, health, time ----
builder.Services.AddAppRateLimiting(builder.Configuration);
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>(tags: ["ready"]);
builder.Services.AddSingleton(TimeProvider.System);

var app = builder.Build();

app.UseExceptionHandler();      // unhandled → 500 ProblemDetails (no stack trace outside Development)
app.UseStatusCodePages();       // bare 401/404/405 → ProblemDetails

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                         // /openapi/v1.json
    app.MapScalarApiReference();              // /scalar
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });                  // process up
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = c => c.Tags.Contains("ready") }); // DB reachable

app.MapGroup("/v1/items")
   .WithTags("Items")
   .RequireAuthorization()
   .RequireRateLimiting(RateLimiting.PerUserPolicy)
   .MapItemEndpoints();

app.Run();

public partial class Program { }   // lets WebApplicationFactory<Program> find the entry point
