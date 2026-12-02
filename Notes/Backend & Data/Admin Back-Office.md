---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, backend, admin, support, audit, feature-flags, gdpr]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Building the internal admin and support console for a paid app: where it runs and how it is locked down, the customer 360 page, support actions (resend key, reset activations, comp, extend trial, refund via Stripe/Paddle/Polar), safe read-only impersonation with an RFC 8693 act claim and audit trail, an append-only tamper-evident audit log, server-side runtime feature flags with per-user/org overrides and kill switches, and GDPR export/erasure workflows, in ASP.NET Core 10."
use-when: ["building a support console or admin panel for a desktop app, SaaS or game backend", "letting support see what a customer sees without their password", "issuing refunds, comps or trial extensions from your own tools", "adding runtime feature flags and kill switches on the server", "handling GDPR access and erasure requests with a paper trail", "deciding between a custom admin, Retool-style tools or Blazor"]
stack: [csharp, dotnet, aspnet-core, efcore, postgres, blazor, stripe, paddle, polar, openfeature]
level: intermediate
---

# Admin Back-Office

> [!summary] TL;DR
> - **Separate surface, same API codebase:** an `/admin` route group (or separate host) behind **SSO + passkey/MFA**, a network gate (Cloudflare Access, Tailscale or an IP allowlist), and an `Admin` policy. Never reuse the customer login session.
> - **Every admin action writes to an append-only `admin_audit` table** with actor, target, reason and before/after. The app DB role can `INSERT` but not `UPDATE`/`DELETE` it; hash-chain rows if you want tamper evidence.
> - **Impersonation = a separate short-lived token** (15 min) carrying the user as `sub` and the staff member in an `act` claim (RFC 8693). **Read-only by default**; a reason is required; a banner shows in the UI; secrets, payments, password/2FA changes and deletes are blocked. For end-to-end encrypted apps (private notes, password vaults) impersonation can't see the encrypted content at all, which is the point.
> - **Refunds go through the provider API, never your DB.** The provider's refund webhook then revokes access through the normal sync path ([[Payments Backend Deep Dive - Stripe Paddle and Polar]]).
> - **Runtime flags on the server:** Microsoft.FeatureManagement with a DB-backed definition provider (or OpenFeature + a hosted provider), 30-second cache, per-user/org overrides, and kill switches that need no deploy.

## Use this note when
- Support tickets need you to look up a customer, fix their licence or refund them, and you are doing it in SQL.
- You want a safe "see as user" mode.
- You want feature flags you can flip without shipping a build.
- Wrong note? Client-side flags and the signed remote flag file: [[Configuration and Feature Flags]]. Licence-specific admin endpoints (revoke, reset activations): [[Licence Server and Activation Backend]]. Support policy, refund wording and macros: [[Customer Support and Refunds Playbook]]. GDPR rules: [[GDPR and Data Protection for Small Apps]]. Cross-tenant data access rules: [[Multi-Tenant and Team Accounts]].

## What a solo-dev back-office needs (in build order)

| Priority | Feature | Why |
|---|---|---|
| 1 | **Customer search** by email, order ID, licence key hint (last 4), provider customer ID, device ID | Every ticket starts here |
| 1 | **Customer 360 page**: account, orgs, entitlements, subscriptions mirror, orders, licences + activations, recent webhooks, emails sent, sync status, last seen, app version | Answers 80% of tickets without touching anything |
| 1 | **Audit log viewer** | Who changed what, including you |
| 2 | Resend licence email / rotate key | Most common request |
| 2 | Reset activations / remove one device | "New PC" tickets |
| 2 | Refund (full/partial) | Through provider API |
| 2 | Comp licence / extend trial / grant entitlement with expiry | Goodwill, reviewers, streamers |
| 3 | Feature flag console with overrides | Kill switches, betas |
| 3 | Impersonation (read-only) | Hard bugs only |
| 3 | GDPR request queue | Legal deadlines (one month) |
| 4 | Metrics dashboard | Use Grafana/your analytics instead ([[Observability Logs Metrics Traces and Uptime]]) |

## Build options

| Option | Cost | Fit | Watch |
|---|---|---|---|
| **Blazor Server / Razor Pages inside your ASP.NET Core app**, mapped under `/admin` | Free | Best for a C# dev: same EF models, same services, cookie auth with OIDC | Keep it on a separate auth scheme and policy; separate host name is better |
| **React-admin / Refine** over your `/admin` API | Free (OSS cores) | Fast CRUD UI if you prefer TS | You still write the API and audit |
| **Retool / Appsmith / Budibase** (hosted or self-hosted) | Free tiers + per-user pricing (**re-check**) | Very fast to build tables and buttons | Gives a third party DB or API credentials; make it call your **admin API**, not the database directly, so audit and rules apply |
| **Direct SQL in a DB client** | Free | Emergencies only | No audit, easy to break invariants; never routine |

Recommendation: admin **API** endpoints in the main app (so business rules and audit are shared) + a small Blazor or React-admin UI on `admin.example.com`.

## Locking it down

- **Identity:** staff accounts are separate from customer accounts (different IdP tenant or at least a `staff` role granted only in config). Require phishing-resistant MFA (passkeys) — see [[Auth Protocols OAuth OIDC JWT and Passkeys]].
- **Network:** Cloudflare Access / Zero Trust in front of `admin.` (free for small teams, **re-check**), or Tailscale-only, or an IP allowlist. Defence in depth: also check the policy in the app.
- **Roles:** `support` (read, resend, reset activations, extend trial ≤ 30 days), `admin` (refunds, comps, flags, impersonation), `owner` (staff management, GDPR erasure, bulk actions).
- **Reason field** required on every write action; stored in the audit row.
- **Step-up** for dangerous actions (refunds over £100, erasure, bulk revoke): re-authenticate within the last 5 minutes.
- **Rate limits** on admin endpoints too (a stolen staff session should not be able to export the customer list in a minute).

Not run — check before use.
```csharp
// Program.cs — separate cookie scheme + OIDC for staff, admin policy, route group
builder.Services.AddAuthentication()
    .AddCookie("StaffCookie", o => { o.Cookie.Name = "__Host-staff"; o.ExpireTimeSpan = TimeSpan.FromHours(8); o.SlidingExpiration = false; })
    .AddOpenIdConnect("StaffOidc", o =>
    {
        o.SignInScheme = "StaffCookie";
        o.Authority = builder.Configuration["StaffIdp:Authority"];
        o.ClientId = builder.Configuration["StaffIdp:ClientId"];
        o.ClientSecret = builder.Configuration["StaffIdp:ClientSecret"];   // from env / secret store
        o.ResponseType = "code"; o.UsePkce = true; o.SaveTokens = false;
        o.Scope.Add("email");
    });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("Staff", p => p.AddAuthenticationSchemes("StaffCookie").RequireAuthenticatedUser()
                              .RequireClaim("amr", "mfa", "hwk", "pop").RequireRole("support", "admin", "owner"))
    .AddPolicy("StaffAdmin", p => p.AddAuthenticationSchemes("StaffCookie").RequireAuthenticatedUser()
                              .RequireClaim("amr", "mfa", "hwk", "pop").RequireRole("admin", "owner"));

var admin = app.MapGroup("/admin/api").RequireAuthorization("Staff").RequireRateLimiting("admin")
               .AddEndpointFilter<RequireReasonOnWrites>();
```

The `amr` values your IdP emits for MFA differ (**check** yours); the point is to require MFA in the policy, not only at the IdP.

## Audit log

Not run — check before use.
```sql
create table admin_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,                  -- staff email or "system:job-name"
  actor_ip inet,
  action text not null,                 -- "license.reset_activations", "refund.create", "impersonation.start"
  target_type text not null,            -- "user", "org", "license", "order", "flag"
  target_id text not null,
  reason text not null,
  before jsonb,
  after jsonb,
  prev_hash bytea,
  row_hash bytea not null               -- sha256(prev_hash || canonical row) → tamper evidence
);
create index admin_audit_target on admin_audit (target_type, target_id, at desc);
revoke update, delete, truncate on admin_audit from app_user;
grant insert, select on admin_audit to app_user;
```

Not run — check before use.
```csharp
// Admin/AdminAudit.cs
public sealed class AdminAudit(AppDb db, IHttpContextAccessor http, TimeProvider clock)
{
    static readonly SemaphoreSlim ChainLock = new(1, 1);   // single instance; with several instances use pg_advisory_xact_lock

    public async Task WriteAsync(string action, string targetType, string targetId, object? before, object? after, CancellationToken ct)
    {
        var ctx = http.HttpContext!;
        var reason = ctx.Items["admin_reason"] as string ?? throw new InvalidOperationException("Reason required");
        var row = new AdminAuditRow
        {
            At = clock.GetUtcNow(), Actor = ctx.User.FindFirstValue("email") ?? "unknown",
            ActorIp = ctx.Connection.RemoteIpAddress, Action = action, TargetType = targetType, TargetId = targetId, Reason = reason,
            Before = before is null ? null : JsonSerializer.SerializeToDocument(before),
            After = after is null ? null : JsonSerializer.SerializeToDocument(after)
        };
        await ChainLock.WaitAsync(ct);
        try
        {
            row.PrevHash = await db.AdminAudit.OrderByDescending(a => a.Id).Select(a => a.RowHash).FirstOrDefaultAsync(ct) ?? [];
            var canonical = JsonSerializer.SerializeToUtf8Bytes(new { row.At, row.Actor, row.Action, row.TargetType, row.TargetId,
                                                                      row.Reason, before = row.Before, after = row.After });
            row.RowHash = SHA256.HashData([.. row.PrevHash, .. canonical]);
            db.AdminAudit.Add(row);
            await db.SaveChangesAsync(ct);
        }
        finally { ChainLock.Release(); }
    }
}

// Filter: every POST/PUT/PATCH/DELETE under /admin/api must carry X-Admin-Reason (min 8 chars)
public sealed class RequireReasonOnWrites : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext c, EndpointFilterDelegate next)
    {
        var req = c.HttpContext.Request;
        if (!HttpMethods.IsGet(req.Method) && !HttpMethods.IsHead(req.Method))
        {
            var reason = req.Headers["X-Admin-Reason"].ToString().Trim();
            if (reason.Length < 8) return Results.Problem("A reason (8+ chars) is required", statusCode: 428);
            c.HttpContext.Items["admin_reason"] = reason;
        }
        return await next(c);
    }
}
```

Write the audit row in the **same transaction** as the change where possible. A nightly job recomputes the chain and alerts if any `row_hash` doesn't match. Keep audit rows longer than customer data (they contain IDs and reasons, not content); note the retention in your privacy notice.

## Support actions (examples)

Not run — check before use.
```csharp
// Admin/SupportEndpoints.cs
admin.MapPost("/licenses/{id:guid}/reset-activations", async (Guid id, AppDb db, AdminAudit audit, CancellationToken ct) =>
{
    var lic = await db.Licenses.Include(l => l.Activations).SingleOrDefaultAsync(l => l.Id == id, ct);
    if (lic is null) return Results.NotFound();
    var before = new { active = lic.Activations.Count(a => a.DeactivatedAt == null) };
    foreach (var a in lic.Activations.Where(a => a.DeactivatedAt == null)) a.DeactivatedAt = DateTimeOffset.UtcNow;
    await audit.WriteAsync("license.reset_activations", "license", id.ToString(), before, new { active = 0 }, ct);
    await db.SaveChangesAsync(ct);
    return Results.NoContent();
});

admin.MapPost("/accounts/{id:guid}/comp", async (Guid id, CompRequest req, AppDb db, AdminAudit audit, CancellationToken ct) =>
{
    if (req.Days is < 1 or > 365) return Results.Problem("1–365 days", statusCode: 422);
    var ent = new Entitlement { AccountId = id, Feature = req.Feature, Source = $"comp:{Guid.CreateVersion7()}",
                                ValidUntil = DateTimeOffset.UtcNow.AddDays(req.Days) };
    db.Entitlements.Add(ent);
    await audit.WriteAsync("entitlement.comp", "account", id.ToString(), null, ent, ct);
    await db.SaveChangesAsync(ct);
    return Results.Ok(ent);
}).RequireAuthorization("StaffAdmin");

// Refund: call the provider; the refund webhook revokes access through the normal sync path
admin.MapPost("/orders/{id:guid}/refund", async (Guid id, RefundRequest req, AppDb db, IStripeClient stripe,
                                                 PaddleClient paddle, AdminAudit audit, CancellationToken ct) =>
{
    var order = await db.Orders.SingleOrDefaultAsync(o => o.Id == id, ct);
    if (order is null) return Results.NotFound();
    if (req.AmountCents is { } amt && (amt <= 0 || amt > order.AmountCents)) return Results.Problem("Bad amount", statusCode: 422);

    string providerRefundId = order.Provider switch
    {
        "stripe" => (await new RefundService(stripe).CreateAsync(new RefundCreateOptions
                    {
                        PaymentIntent = order.ProviderPaymentId, Amount = req.AmountCents,
                        Reason = "requested_by_customer", Metadata = new() { ["order_id"] = id.ToString() }
                    }, new RequestOptions { IdempotencyKey = $"refund:{id}:{req.AmountCents ?? order.AmountCents}" }, ct)).Id,
        "paddle" => await paddle.CreateRefundAdjustmentAsync(order.ProviderOrderId, req.AmountCents, req.CustomerFacingReason, ct),
        _ => throw new NotSupportedException(order.Provider)   // Polar: refunds API / dashboard (check endpoint)
    };
    await audit.WriteAsync("refund.create", "order", id.ToString(), new { order.Status },
                           new { providerRefundId, req.AmountCents }, ct);
    await db.SaveChangesAsync(ct);
    return Results.Accepted(value: new { providerRefundId });
}).RequireAuthorization("StaffAdmin");

public sealed record CompRequest(string Feature, int Days);
public sealed record RefundRequest(long? AmountCents, string CustomerFacingReason);
```

Paddle refunds are **adjustments** (`POST /adjustments` with `action: "refund"`, `transaction_id`, `items` and `reason`); they can be pending approval, so wait for `adjustment.updated` (**check** current fields). Polar exposes a refunds endpoint in its API (**check** name). With an MoR, refunds may also be issued by the MoR itself to stop a dispute: your webhook handler must cope with refunds you didn't start.

## Impersonation, safely

Design:
1. Staff opens the customer page → "View as user" → must enter a reason and pick **read-only** (default) or **assist** (admin only, a short allowlist of write actions).
2. API mints a **15-minute JWT** signed with a separate key: `sub` = user ID, `act` = `{ "sub": "staff:alice@example.com" }` (RFC 8693 actor claim), `imp_mode` = `read`, `imp_id` = session ID, audience = the web app only (never the desktop licence API).
3. Middleware: if `act` is present → block non-GET unless the route is on the assist allowlist; block secret-revealing routes (`/keys`, `/recovery-codes`, `/payment-methods`, `/export`), password/2FA/passkey changes, account deletion and billing changes, always.
4. UI shows a red banner "Viewing as sam@… — read-only — ends 14:35" and an "End" button.
5. Audit `impersonation.start` / `impersonation.end`, and every request made with the token logs `imp_id`.
6. Optional but good: email the customer afterwards ("Support viewed your account on 2026-11-28 to investigate ticket 1234"). Required if your privacy notice promises it.

Not run — check before use.
```csharp
// Admin/Impersonation.cs
admin.MapPost("/users/{id:guid}/impersonate", async (Guid id, ImpersonateRequest req, ClaimsPrincipal staff,
                                                     ImpersonationTokens tokens, AdminAudit audit, CancellationToken ct) =>
{
    var mode = req.Mode == "assist" && staff.IsInRole("admin") ? "assist" : "read";
    var impId = Guid.CreateVersion7();
    var jwt = tokens.Create(userId: id, actor: staff.FindFirstValue("email")!, mode, impId, TimeSpan.FromMinutes(15));
    await audit.WriteAsync("impersonation.start", "user", id.ToString(), null, new { mode, impId, expiresInMin = 15 }, ct);
    return Results.Ok(new { token = jwt, url = $"https://app.example.com/impersonate#t={jwt}" });   // fragment: not logged by servers
});

public sealed class ImpersonationTokens(IConfiguration cfg)
{
    public string Create(Guid userId, string actor, string mode, Guid impId, TimeSpan life)
    {
        var key = new SymmetricSecurityKey(Convert.FromBase64String(cfg["Impersonation:SigningKey"]!));   // separate key
        var claims = new Dictionary<string, object>
        {
            ["sub"] = userId.ToString(), ["imp_mode"] = mode, ["imp_id"] = impId.ToString(),
            ["act"] = new Dictionary<string, object> { ["sub"] = $"staff:{actor}" }
        };
        return new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = "admin.example.com", Audience = "web-app-impersonation", Claims = claims,
            Expires = DateTime.UtcNow.Add(life), SigningCredentials = new(key, SecurityAlgorithms.HmacSha256)
        });
    }
}

// In the customer-facing app: a second JWT bearer scheme "Impersonation" validating the issuer/audience/key above,
// and this middleware after authentication:
app.Use(async (ctx, next) =>
{
    var act = ctx.User.FindFirst("act");
    if (act is not null)
    {
        var path = ctx.Request.Path;
        var blockedAlways = path.StartsWithSegments("/v1/account/password") || path.StartsWithSegments("/v1/account/passkeys")
                         || path.StartsWithSegments("/v1/billing") || path.StartsWithSegments("/v1/export")
                         || path.StartsWithSegments("/v1/keys") || HttpMethods.IsDelete(ctx.Request.Method);
        var isWrite = !HttpMethods.IsGet(ctx.Request.Method) && !HttpMethods.IsHead(ctx.Request.Method);
        var assistAllowed = ctx.User.FindFirstValue("imp_mode") == "assist" && AssistAllowlist.Matches(path);
        if (blockedAlways || (isWrite && !assistAllowed))
        { ctx.Response.StatusCode = 403; await ctx.Response.WriteAsJsonAsync(new { error = "Not allowed while impersonating" }); return; }
        using (ctx.RequestServices.GetRequiredService<ILogger<Program>>()
                  .BeginScope(new Dictionary<string, object> { ["imp_id"] = ctx.User.FindFirstValue("imp_id")! }))
            await next();
        return;
    }
    await next();
});
public sealed record ImpersonateRequest(string Mode);
```

Never implement impersonation by logging in with the user's password, by copying their refresh token, or by giving the staff cookie the user's ID. Those leave no trace and can't be limited.

## Runtime feature flags (server side)

Use cases: kill switch for a broken sync endpoint, gradual rollout of a new licence check, a beta for selected orgs, enabling a feature for one customer while debugging.

| Option | Cost | Notes |
|---|---|---|
| **Microsoft.FeatureManagement** (4.x) + your own DB-backed `IFeatureDefinitionProvider` | Free | Built-in filters: percentage, time window, targeting (users/groups) |
| **Azure App Configuration** feature flags | Free tier + paid (**re-check**) | Same library, hosted store |
| **OpenFeature .NET SDK** + provider (Flagsmith, Unleash, GrowthBook, PostHog, flagd) | Free OSS / hosted tiers | Vendor-neutral API; swap providers later |
| Hosted: LaunchDarkly, Statsig, PostHog flags | Free tiers vary | Overkill solo unless you already use PostHog |

Not run — check before use.
```csharp
// Flags/DbFeatureDefinitionProvider.cs — flags stored in Postgres, cached 30 s, editable from the admin console
// dotnet add package Microsoft.FeatureManagement.AspNetCore
public sealed class DbFeatureDefinitionProvider(IServiceScopeFactory scopes, HybridCache cache) : IFeatureDefinitionProvider
{
    public async Task<FeatureDefinition> GetFeatureDefinitionAsync(string featureName) =>
        (await LoadAsync()).FirstOrDefault(f => f.Name == featureName) ?? new FeatureDefinition { Name = featureName };

    public async IAsyncEnumerable<FeatureDefinition> GetAllFeatureDefinitionsAsync()
    { foreach (var f in await LoadAsync()) yield return f; }

    private async Task<List<FeatureDefinition>> LoadAsync() =>
        await cache.GetOrCreateAsync("feature-flags", async ct =>
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDb>();
            var rows = await db.FeatureFlags.AsNoTracking().ToListAsync(ct);
            return rows.Select(r => new FeatureDefinition
            {
                Name = r.Name,
                EnabledFor = r.KillSwitch ? [] : r.Enabled
                    ? [new FeatureFilterConfiguration { Name = "AlwaysOn" }]
                    : r.Targeting is null ? [] :
                      [new FeatureFilterConfiguration
                      {
                          Name = "Microsoft.Targeting",
                          Parameters = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
                          {
                              ["Audience:DefaultRolloutPercentage"] = r.Targeting.Percentage.ToString(),
                              ["Audience:Users:0"] = null    // fill Users/Groups from r.Targeting lists (see docs for the exact shape)
                          }).Build()
                      }]
            }).ToList();
        }, new HybridCacheEntryOptions { Expiration = TimeSpan.FromSeconds(30) }, tags: ["flags"]);
}

// Program.cs
builder.Services.AddSingleton<IFeatureDefinitionProvider, DbFeatureDefinitionProvider>();
builder.Services.AddFeatureManagement().WithTargeting<OrgAwareTargetingContextAccessor>();   // user id + org ids as groups

// Use: endpoint gating and in-code checks
app.MapPost("/v1/sync/push", SyncEndpoints.Push).WithFeatureGate("SyncPushEnabled");   // kill switch → 404 when off
// if (await features.IsEnabledAsync("NewLicenceCheck")) { … }

// Admin: flip a flag, audited, cache invalidated
admin.MapPut("/flags/{name}", async (string name, FlagUpdate u, AppDb db, HybridCache cache, AdminAudit audit, CancellationToken ct) =>
{
    var flag = await db.FeatureFlags.SingleAsync(f => f.Name == name, ct);
    var before = new { flag.Enabled, flag.KillSwitch, flag.Targeting };
    (flag.Enabled, flag.KillSwitch, flag.Targeting) = (u.Enabled, u.KillSwitch, u.Targeting);
    await audit.WriteAsync("flag.update", "flag", name, before, u, ct);
    await db.SaveChangesAsync(ct);
    await cache.RemoveByTagAsync("flags", ct);       // other instances pick it up within 30 s
    return Results.NoContent();
}).RequireAuthorization("StaffAdmin");
public sealed record FlagUpdate(bool Enabled, bool KillSwitch, FlagTargeting? Targeting);
```

Desktop clients shouldn't call this per check: expose the evaluated flags for the signed-in user in the existing signed flag file or the licence refresh response ([[Configuration and Feature Flags]]). Flag hygiene (owners, expiry dates, removal) is in that note too.

## GDPR requests workflow

| Step | Tool | Deadline |
|---|---|---|
| 1. Request arrives (email/form) → ticket + `gdpr_requests` row (type: access / erasure / rectification / portability) | Admin console | Clock starts (one month, extendable by two for complex cases) |
| 2. Verify identity: request must come from the account email, or user confirms via a signed link | Email job | Before acting |
| 3. **Access/portability:** export job builds JSON + CSV zip (account, orgs, orders, licences, activations, sync metadata, emails sent), uploads to R2, presigned link valid 7 days | [[Background Jobs and Queues]], [[File Storage and CDNs]] | |
| 4. **Erasure:** soft-delete → 30-day undo window (if your notice says so) → purge job deletes rows, sync data, files; pseudonymise orders kept for tax (UK: keep records 6 years for HMRC; the MoR keeps its own) | Purge job | |
| 5. Processors: delete or pseudonymise at email provider, analytics, error tracker; Stripe customer deletion where not needed for records | Checklist per processor | |
| 6. Erasure log: hashed email + date + what was deleted (so a restore from backup can re-apply) | `erasure_log` | |
| 7. Close ticket, reply to user | Admin console | |

Full rules: [[GDPR and Data Protection for Small Apps]]. Restores must replay the erasure log ([[Backups and Disaster Recovery]]).

## Decision guide

| If… | Then |
|---|---|
| Solo, < 50 tickets/month | Customer 360 page + resend/reset/comp/refund buttons + audit; no impersonation yet |
| Hard-to-reproduce UI bugs | Read-only impersonation, or better: a support bundle the user sends from the app (logs + settings, no secrets) |
| E2E-encrypted product | Impersonation shows metadata only; support works from support bundles |
| Contractors help with support | Separate `support` role, no refunds, no exports, reason + audit mandatory |
| You need flags now, one server | DB-backed provider above |
| Several services / client SDKs too | OpenFeature + flagd or a hosted provider |
| Someone asks for "a quick DB query" | Build the button instead; the second time, definitely |

## Worked example

**Ticket (2026-11-28):** "I bought your CLI tool twice by mistake. One key now says *activation limit reached* on my new laptop." (an example ticket for a paid CLI or desktop tool) Goal: solve it in under five minutes from the console, leaving a clean audit trail, and prove the audit chain is intact overnight.

**Step 1 — gate the console.** `admin.example.com` sits behind Cloudflare Access (one-time PIN or your staff IdP, policy: your email only), and the app still enforces the `Staff` policy with MFA. Two locks, different vendors.

**Step 2 — the customer 360 query** behind the search box. One round trip, projections only, no tracking.

Not run — check before use.
```csharp
admin.MapGet("/customers/search", async (string q, AppDb db, CancellationToken ct) =>
{
    q = q.Trim().ToLowerInvariant();
    var hint = q.Length == 4 ? q.ToUpperInvariant() : null;            // "key ending K7QX"
    var hits = await db.Orders.AsNoTracking()
        .Where(o => o.Email == q || o.ProviderOrderId == q || o.Licenses.Any(l => l.KeyHint == hint))
        .Select(o => new
        {
            o.Id, o.Email, o.Provider, o.ProviderOrderId, o.AmountCents, o.Currency, o.Status, o.CreatedAt,
            Licences = o.Licenses.Select(l => new
            {
                l.Id, l.KeyHint, l.ProductId, l.MaxActivations, l.RevokedAt,
                Activations = l.Activations.Where(a => a.DeactivatedAt == null)
                                .Select(a => new { a.Id, a.Name, a.CreatedAt, a.LastSeenAt }).ToList()
            }).ToList(),
            Emails = db.Jobs.Where(j => j.Kind == "send_license_email" && j.DedupeKey!.Contains(o.Id.ToString()))
                            .Select(j => new { j.DoneAt, j.Attempts, j.LastError }).ToList()
        })
        .OrderByDescending(o => o.CreatedAt).Take(20).ToListAsync(ct);
    return Results.Ok(hits);
}).RequireRateLimiting("admin-search");
```

Result: two orders 3 minutes apart, licence A has 3 live activations (two last seen 200+ days ago on old PCs), licence B has 0.

**Step 3 — fix with buttons, each with a reason.**
1. Licence A → "remove device" on the two stale activations. Reason: `Ticket 1234: stale PCs, customer moved to new PC`.
2. Order B → "Refund full". Reason: `Ticket 1234: duplicate purchase`. The provider API creates the refund; the refund webhook revokes licence B through the normal path ([[Webhooks Receiving and Sending Reliably]]).
3. Reply using the "duplicate purchase" macro from [[Customer Support and Refunds Playbook]].

**Step 4 — what the audit shows.**

Not run — check before use.
```sql
select at, actor, action, target_type, target_id, reason
from admin_audit where target_id in ('LICENCE_A_ID', 'ORDER_B_ID') order by at;
-- 2026-11-28 10:02  you@example.com  activation.remove   activation  …  Ticket 1234: stale PCs…
-- 2026-11-28 10:02  you@example.com  activation.remove   activation  …  Ticket 1234: stale PCs…
-- 2026-11-28 10:03  you@example.com  refund.create       order       …  Ticket 1234: duplicate purchase
-- 2026-11-28 10:03  system:webhook   licence.revoke      license     …  provider refund ev_…
```

**Step 5 — nightly hash-chain verification job.**

Not run — check before use.
```csharp
public sealed class AuditChainCheck(AppDb db, ILogger<AuditChainCheck> log) : IJobHandler
{
    public string Kind => "audit_chain_check";
    public async Task HandleAsync(JsonDocument _, CancellationToken ct)
    {
        byte[] prev = [];
        await foreach (var row in db.AdminAudit.AsNoTracking().OrderBy(a => a.Id).AsAsyncEnumerable().WithCancellation(ct))
        {
            var canonical = JsonSerializer.SerializeToUtf8Bytes(new { row.At, row.Actor, row.Action, row.TargetType, row.TargetId,
                                                                      row.Reason, before = row.Before, after = row.After });
            var expected = SHA256.HashData([.. prev, .. canonical]);
            if (!row.PrevHash.AsSpan().SequenceEqual(prev) || !row.RowHash.AsSpan().SequenceEqual(expected))
            {
                log.LogCritical("Audit chain broken at row {Id}", row.Id);       // alert: page yourself
                AppTelemetry.AuditChainBreaks.Add(1);
                return;
            }
            prev = row.RowHash;
        }
    }
}
```

Canonical serialisation must be byte-identical to what `WriteAsync` produced: keep the same anonymous-object shape and serializer options in one shared helper, or the check reports false breaks after a refactor.

**Step 6 — a TypeScript admin UI (optional).** React-admin with a simple REST data provider pointed at `/admin/api`, adding the `X-Admin-Reason` header from a modal before every mutation:

Not run — check before use.
```ts
import simpleRestProvider from "ra-data-simple-rest";
import { fetchUtils } from "react-admin";

const httpClient = (url: string, options: fetchUtils.Options = {}) => {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (method !== "GET") {
    const reason = window.prompt("Reason for this change (8+ characters)") ?? "";
    headers.set("X-Admin-Reason", reason);
  }
  return fetchUtils.fetchJson(url, { ...options, headers, credentials: "include" });  // staff cookie, same site
};
export const dataProvider = simpleRestProvider("https://admin.example.com/admin/api", httpClient);
```

## Pitfalls

| Mistake | Fix |
|---|---|
| Admin pages on the public app domain, same login | Separate host + scheme + network gate + MFA |
| Admin tool with direct DB credentials (Retool on prod DB) | Point it at the admin API; audited and validated |
| Audit log the app can edit | `INSERT`-only grants; hash chain; off-site copy in backups |
| Impersonation via the user's session | Separate token with `act`, read-only, short-lived, banner, audited |
| Refund by editing the order row | Provider API; webhook revokes access |
| Comps with no expiry | Every comp has `ValidUntil` and a source you can find |
| Flags evaluated per request against the DB | Cache 30 s with tag invalidation |
| Kill switch that needs a deploy | Flag in DB/remote file, checked at the gate |
| Customer data exported to staff laptops | Exports go to presigned links for the customer only; staff see in-console |
| GDPR erasure that a backup restore undoes | Erasure log replayed after restore |

## Checklist
- [ ] `admin.` host behind Cloudflare Access/Tailscale + staff OIDC with MFA.
- [ ] Roles: support / admin / owner; step-up for refunds and erasure.
- [ ] Reason required on every write; audit row in the same transaction.
- [ ] `admin_audit` insert-only for the app role; nightly hash-chain check.
- [ ] Customer 360 page shows entitlements, subscriptions, licences, activations, webhooks, emails.
- [ ] Refunds via provider API with idempotency keys; webhook path revokes.
- [ ] Impersonation: separate key, 15 min, read-only default, blocked routes, banner, audit start/end.
- [ ] Flags: DB-backed, cached, kill switches tested, admin changes audited.
- [ ] GDPR queue with deadlines, export job, purge job, erasure log.

## FAQ

**Is a custom admin worth building as a solo dev?** A customer 360 page plus five buttons (resend, remove device, comp, extend trial, refund) takes a day or two and saves that time within a month of support. Skip impersonation until a bug really needs it.

**Can I just use Retool on the production database?** Avoid it. A third party then holds database credentials and every action skips your audit and business rules. Point any low-code tool at your admin API instead.

**How long should I keep the audit log?** Longer than customer data (it holds IDs and reasons, not content): 2–6 years is common; state it in the privacy notice. Include it in backups and off-site copies.

**What does Cloudflare Access cost?** Its Zero Trust free plan has covered small teams (**unverified** current seat limit). Tailscale's free personal plan is an alternative if you prefer a private network.

**How do I handle data protection complaints?** Since 2026-06-19 (DUAA) you must acknowledge a data protection complaint within 30 days and respond without undue delay; track complaints in the same GDPR queue. See [[GDPR and Data Protection for Small Apps]].

**Can support read a user's end-to-end encrypted content (private notes, vault items)?** No, and the console should make that obvious. Support sees account metadata, devices and sync status; the content itself is end-to-end encrypted. Ask for a support bundle (logs without secrets) instead.

**Should refunds be automatic for duplicate purchases?** Detect duplicates (same email + product within 24 hours) and show a banner in the 360 view, but keep the refund a human click; MoRs may also refund on their own to avoid disputes.

**How do I stop a stolen staff session doing damage?** Short staff sessions (8 hours, no sliding), MFA and step-up for refunds/erasure, rate limits on search and exports, and alerts on unusual admin activity (e.g. more than 20 admin writes an hour).

## What great looks like

| Area | Acceptance check |
|---|---|
| Access | Admin host unreachable without the network gate (test from a normal connection → blocked); staff login requires phishing-resistant MFA (passkey) |
| Least privilege | Roles (support / admin / owner) with a written permission matrix; support can't refund above a threshold or erase data |
| Every write audited | A test calls each admin write endpoint and asserts exactly one `admin_audit` row with actor, target, reason, before/after |
| Tamper evidence | Nightly job verifies the hash chain and alerts on a break; audit rows included in off-site backups |
| Provider is the source of truth | Refunds/cancellations go through the payment provider API; the console shows the provider's status, not a local guess |
| Safe search | Search by email/order ID/licence hint/Discord ID returns masked data by default (e.g. `j***@example.com`); full reveal is an audited action |
| Impersonation | Read-only, 15-minute, banner shown, blocked routes enforced server-side, start/end audited |
| Flags | Kill switches tested monthly; flag changes audited and cached with a known propagation time |
| Data rights | GDPR/US-state requests tracked with deadlines; export and erasure jobs produce a completion record |
| Abuse visibility | Alerts on unusual admin activity (bulk exports, many reveals, off-hours spikes) |

## Building it in other stacks

| Stack | Fast route | Keep in mind |
|---|---|---|
| **Node/TS** | Admin routes in the same Hono/Fastify app under `/admin` (separate auth middleware + host check) and a React-admin or Refine UI | Share the same service layer as the public API so rules and audit are identical |
| **Python** | **Django admin** pointed at the same Postgres (unmanaged models) for read-heavy support, or FastAPI admin routes + a React-admin UI | Django admin writes skip your FastAPI business rules; restrict it to reads, or put writes behind admin actions that call your service code |
| **Low-code** (Retool, Appsmith, Budibase) | Point at the admin API with a scoped service token | Never give them production DB credentials |
| **Supabase** | Supabase Studio is a developer tool, not a support console | Build a small admin app with the service role only on the server |

Not run — check before use.
```ts
// Node (Hono): admin write with reason + audit row in the same transaction
app.post("/admin/users/:id/comp", requireStaff("admin"), async (c) => {
  const { id } = c.req.param();
  const body = CompSchema.parse(await c.req.json());                   // { plan, days, reason } — reason required, min 10 chars
  const staff = c.get("staff");
  await sql.begin(async (tx) => {
    const [before] = await tx`select plan, comp_until from entitlements where user_id = ${id} for update`;
    const [after] = await tx`
      update entitlements set plan = ${body.plan}, comp_until = now() + (${body.days} || ' days')::interval, comp_source = 'admin'
      where user_id = ${id} returning plan, comp_until`;
    await tx`insert into admin_audit (actor_id, action, target_type, target_id, reason, before, after)
             values (${staff.id}, 'entitlement.comp', 'user', ${id}, ${body.reason}, ${tx.json(before)}, ${tx.json(after)})`;
  });
  return c.json({ ok: true });
});
```

## Second worked example — Discord bot staff console

**Situation (example):** a public bot in thousands of servers needs a staff console for abuse reports, premium support and global bans. Background: [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Monetisation and Growth]].

| Screen | Contents | Actions (all audited with reason) |
|---|---|---|
| **Guild 360** | Guild ID, name, member count, shard, joined date, premium status and source (Stripe / Discord SKU / comp), settings summary, recent errors, command volume | Comp premium (with expiry), reset settings, force-leave guild, blocklist guild |
| **User 360** | Discord user ID, guilds where they're a dashboard admin, payments, premium history, reports filed/against | Blocklist user from the bot, refund via provider, revoke dashboard sessions |
| **Reports queue** | Abuse reports with evidence (message links, not stored message content beyond what's needed), status, assignee | Resolve, escalate, ban, notify reporter |
| **Global flags** | Kill switches per command/module (e.g. disable image generation during an incident) | Toggle with propagation via pub/sub to all shards |

Rules specific to bots:
- **Staff are not server moderators.** The console acts on the bot's own data (blocklists, premium, settings), never moderates inside a guild on staff's behalf.
- **Message content minimisation:** store links and IDs for reports; if content must be kept as evidence, keep it in a restricted table with a short retention.
- **Blocklist enforcement** happens at the interaction entry point on every shard (cached, invalidated via pub/sub), and guilds on the blocklist are left automatically on join.
- **Transparency:** a public appeal form and a documented policy; record ban reasons that can be shown to the appellant.

## Game backends: player support tools

For an indie multiplayer game, the console adds: player lookup by platform ID (Steam/Epic/console), match history, inventory/currency ledger with a "reverse transaction" action (never edit balances directly), ban with scope (chat/matchmaking/full) and duration, and an appeals queue. Reversals write a compensating ledger row so economy audits stay correct. See [[Game Backends beyond Roblox]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `isAdmin` boolean on the user table checked by the public API | Separate staff identities, roles and auth scheme |
| Admin panel reachable on the public internet with password login only | Network gate + SSO + passkeys |
| Editing balances, orders or licence rows directly | Service-layer actions with compensating records and audit |
| Logging admin actions with `console.log` | Durable, insert-only audit table |
| Showing full personal data in every list | Masked by default, audited reveal |
| One "super admin" shared login | Named accounts per person; offboarding removes access the same day |
| Building analytics dashboards into the admin first | Customer 360 and support actions first; analytics later ([[Search and Analytics at Scale]]) |

## More FAQ

**How do US state privacy requests fit the GDPR queue?** Same queue, different labels and clocks: UK/EU GDPR generally one month (extendable), California (CCPA/CPRA) 45 days (extendable by 45), and most other US state laws 45 days. Verify identity proportionately and keep a record of each request for the period the law requires (California: 24 months). See [[GDPR and Data Protection for Small Apps]].

**Should staff be able to log in as a user to "fix things"?** Only read-only impersonation; fixes go through audited admin actions so they're attributable and reversible.

## Unverified / changes fast
- US state privacy request deadlines beyond California (most are 45 days; check each state).
- Paddle adjustments API fields and approval behaviour; Polar refunds endpoint name.
- Microsoft.FeatureManagement 4.x targeting filter parameter shape when built in code (the `Audience` keys above follow the JSON schema; check the API docs).
- `amr` claim values per IdP.
- Retool/Appsmith/Cloudflare Access free-tier limits and per-seat prices.
- Tax record-keeping periods: UK HMRC (6 years is the commonly stated figure for companies; check for sole traders), US IRS (generally 3–7 years) and your EU country's rules.
- `ra-data-simple-rest` and `fetchUtils` API in the current react-admin major.

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — Okta support-system breaches (2022, 2023): support tooling is a prime target; least privilege and audit matter.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Atlassian 2022 site deletion: a support script with too much reach and no undo.
- [[Screen Blueprints - Common App and Web Screens]] — admin table, detail and audit screens to copy.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — data tables, filters and confirmation dialogs for the console.
- RFC 8693 OAuth 2.0 Token Exchange (`act` claim) — https://www.rfc-editor.org/rfc/rfc8693
- Microsoft.FeatureManagement docs — https://learn.microsoft.com/en-us/azure/azure-app-configuration/feature-management-dotnet-reference
- OpenFeature — https://openfeature.dev/

## Sources
- https://www.rfc-editor.org/rfc/rfc8693 — OAuth 2.0 Token Exchange, `act` (actor) claim for delegation/impersonation (knowledge, **not re-checked** 2026-11).
- https://learn.microsoft.com/en-us/azure/azure-app-configuration/feature-management-dotnet-reference — Microsoft.FeatureManagement, `IFeatureDefinitionProvider`, targeting, `WithFeatureGate` (knowledge, **not re-checked**).
- https://openfeature.dev/docs/reference/technologies/server/dotnet — OpenFeature .NET SDK (knowledge, **not re-checked**).
- https://docs.stripe.com/api/refunds/create — Refund create parameters (knowledge).
- https://developer.paddle.com/api-reference/adjustments/create-adjustment — refunds as adjustments (knowledge, **check**).
- https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/ — one-month response deadline (knowledge; see [[GDPR and Data Protection for Small Apps]] for checked sources).

## Related
- [[Feature Flag and Remote Config Service Backend]] · [[Audit Logs and Activity Feeds for B2B Apps]] (added 2026-12-01)
- [[CSV Import, Export and Bulk Data Operations]] · [[Data Tables, Filters and Dashboards in React]] (added 2026-12-01)
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Monetisation and Growth]] · [[Game Backends beyond Roblox]]
- [[Configuration and Feature Flags]] — client flags, signed flag file, hygiene.
- [[Licence Server and Activation Backend]] — licence admin endpoints.
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — refunds → entitlement sync.
- [[Customer Support and Refunds Playbook]] · [[GDPR and Data Protection for Small Apps]]
- [[Multi-Tenant and Team Accounts]] · [[API Security Hardening Checklist]] · [[Observability Logs Metrics Traces and Uptime]]
- [[Backend & Data MOC]]
