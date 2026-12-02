---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, security]
source: claude-chat
cssclasses: [sec-backend]
type: checklist
summary: "Pre-launch and per-release security checklist for a licence/account/sync API, organised around the OWASP API Security Top 10 (2023) with concrete ASP.NET Core 10 and Node controls: BOLA-safe queries, mass assignment, rate limits, SSRF-safe fetching, headers, CORS, secrets, webhooks, dependency scanning and authz tests."
use-when: ["before launching an API", "reviewing a new endpoint for security", "fixing a broken object-level authorization bug", "fetching user-supplied URLs safely", "setting up dependency and image scanning in CI"]
stack: [csharp, dotnet, aspnet-core, typescript, node, owasp]
level: intermediate
verified: 2026-11-28
---

# API Security Hardening Checklist

> [!summary] TL;DR
> - **BOLA (API1) is the most common API flaw.** Put the owner in every query (`where UserId == sub`), return 404 for others' objects, and test as a second user.
> - Separate request/response **DTOs**, reject unknown JSON fields, cap body sizes and page sizes, rate-limit auth and activation: that covers API3 and API4.
> - **Deny-by-default** authorisation (fallback policy), admin routes isolated, OpenAPI hidden in production, strict CORS, no stack traces: API5 and API8.
> - **Verify webhook signatures on the raw body**, re-fetch state from the provider, inventory your versions, patch dependencies and images, log security events with alerts.
> - Anything shipped in a desktop app is public. **Client checks are UX; server checks are security.**

## Use this note when
- You're about to launch, or ship a major release.
- You're adding an endpoint and want a quick security pass.
- A user reports they can see someone else's data.
- Wrong note? App-side (desktop) security basics: [[App Security Basics]]. Password-manager-specific review: [[Security Code Review Checklist - Apps That Hold Secrets]]. Threat modelling: [[Security Mistakes, Incidents and Threat Model]]. Supply chain for updates: [[Secure Auto-Update and Supply-Chain Safety]]. AI-feature abuse and key protection: [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

## OWASP API Security Top 10 (2023) mapped to controls

| # | Risk | What it looks like in your API | Control |
|---|---|---|---|
| **API1** | **Broken Object Level Authorization (BOLA)** | `GET /v1/devices/{id}` returns any user's device if you know the ID | Every query filters by owner: `where d.UserId == sub`. Return 404, not 403, for others' objects. Test as a second user |
| **API2** | **Broken Authentication** | Long-lived tokens, no lockout, unverified JWT `alg`, licence keys brute-forced | OIDC + PKCE, pinned algorithms, short tokens, rate limits on auth and activation (see [[Auth Protocols OAuth OIDC JWT and Passkeys]]) |
| **API3** | **Broken Object Property Level Authorization** (merges 2019's Excessive Data Exposure and Mass Assignment) | Returning the whole entity (with `KeyHash`, `IsAdmin`). Binding request JSON straight onto entities | Separate request/response DTOs. Reject unknown JSON fields. Never bind to EF entities |
| **API4** | **Unrestricted Resource Consumption** | Huge uploads, `limit=1000000`, expensive endpoints spammed, runaway SMS/email sends | Body size limits, capped page sizes, rate limits, timeouts, quotas per user. Edge protection |
| **API5** | **Broken Function Level Authorization** | `/v1/admin/licenses/{id}/revoke` reachable by any signed-in user | Admin routes in a group with `.RequireAuthorization("admin")`. Deny by default. Ideally separate host or network for admin |
| **API6** | **Unrestricted Access to Sensitive Business Flows** | Scripts mass-creating trial accounts, abusing free trials or referral credits, scraping | Per-account/device/IP limits on trials. Detect automation. Require verified email for trials |
| **API7** | **Server-Side Request Forgery (SSRF)** | User-supplied URL (avatar URL, webhook target, "import from URL") makes your server fetch `http://169.254.169.254/` or internal services | Avoid fetching user URLs. Otherwise use an allow-list of schemes and hosts, block private/link-local ranges after DNS resolution, no redirects, short timeouts |
| **API8** | **Security Misconfiguration** | Stack traces in responses, permissive CORS, debug endpoints/OpenAPI exposed, default credentials, missing TLS headers | `UseExceptionHandler` + ProblemDetails, strict CORS, OpenAPI only in dev (or behind auth), HSTS, security headers, patched images |
| **API9** | **Improper Inventory Management** | Old `/v0` still live and unpatched, forgotten staging API with production data | Keep an inventory (the OpenAPI doc). Retire old versions on a schedule. No production data in staging |
| **API10** | **Unsafe Consumption of APIs** | Trusting payment/email/IdP responses blindly, following redirects, no timeouts | Verify webhook signatures, validate third-party responses, set timeouts and retries, re-fetch state from the provider instead of trusting event payloads |

## BOLA: the one to get right

Not run — check before use.
```csharp
// WRONG: authenticated, but no ownership check
me.MapGet("/devices/{id:guid}", async (Guid id, AppDb db) =>
    await db.Devices.FindAsync(id) is { } d ? Results.Ok(d) : Results.NotFound());

// RIGHT: ownership is part of the query, DTO hides internal fields
me.MapGet("/devices/{id:guid}", async (Guid id, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    var sub = user.FindFirstValue("sub")!;
    var dto = await db.Devices
        .Where(d => d.Id == id && d.UserId == sub)
        .Select(d => new DeviceDto(d.Id, d.Name, d.LastSeenAt))
        .SingleOrDefaultAsync(ct);
    return dto is null ? Results.NotFound() : Results.Ok(dto);
});
```

Consider an EF Core **global query filter** on user-owned entities as a safety net (EF Core 10 lets you name it, e.g. `HasQueryFilter("Owner", …)`, and disable only that one for admin tools). Keep the explicit check too, and an integration test per endpoint that runs as user B against user A's IDs.

Not run — check before use.
```csharp
// Authz test: user B can't touch user A's device (test auth handler sets "sub" from a header)
[Fact]
public async Task Other_users_device_is_404()
{
    var a = factory.CreateClientAs("user-a");
    var b = factory.CreateClientAs("user-b");
    var created = await (await a.PostAsJsonAsync("/v1/me/devices", new { name = "PC", platform = "windows" }))
        .Content.ReadFromJsonAsync<DeviceDto>();
    Assert.Equal(HttpStatusCode.NotFound, (await b.GetAsync($"/v1/me/devices/{created!.Id}")).StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, (await b.DeleteAsync($"/v1/me/devices/{created.Id}")).StatusCode);
}
```

UUIDv7 IDs are **time-ordered and partly guessable**; they're not a security boundary. Ownership checks are.

## Mass assignment and data exposure (API3)

Not run — check before use.
```csharp
// Request DTO lists only what a user may change; server sets everything else
public sealed record UpdateDeviceRequest([property: StringLength(64, MinimumLength = 1)] string Name);

me.MapPatch("/devices/{id:guid}", async (Guid id, UpdateDeviceRequest req, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    var n = await db.Devices.Where(d => d.Id == id && d.UserId == user.FindFirstValue("sub"))
        .ExecuteUpdateAsync(s => s.SetProperty(d => d.Name, req.Name), ct);
    return n == 0 ? Results.NotFound() : Results.NoContent();
});
// Plus: ConfigureHttpJsonOptions(o => o.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow)
// so { "name": "x", "userId": "someone-else" } is a 400, not silently ignored.
```

In Fastify, `additionalProperties: false` on body schemas **and** response schemas (which strip unknown fields on the way out). In zod, `.strict()`.

## Resource limits (API4)

| Control | ASP.NET Core | Node |
|---|---|---|
| Body size | Kestrel `MaxRequestBodySize` (global), `[RequestSizeLimit]` / `.WithMetadata(new RequestSizeLimitAttribute(n))` per endpoint | Fastify `bodyLimit` |
| Page size | `Math.Clamp(limit, 1, 200)` | Same |
| Rate limits | `AddRateLimiter` partitioned per user/IP | `@fastify/rate-limit`, Workers rate-limit binding |
| Timeouts | `HttpClient.Timeout`, EF `CommandTimeout`, `CancellationToken` | `AbortSignal.timeout(ms)` |
| Concurrency | `ConcurrencyLimiter` policy for exports | p-limit |
| Per-user quotas | Storage, devices, exports per day | Same |
| Edge | Cloudflare WAF/rate rules | Same |

Suggested starting limits for a licence/sync API:

| Endpoint | Limit (per partition) |
|---|---|
| `POST /v1/licenses/activate` (anonymous) | 10 / 10 min per IP |
| Sign-in, password reset, magic link (if you host them) | 5 / 15 min per account + 20 / hour per IP |
| Trial creation | 1 per verified email; 3 / day per IP |
| `/v1/me/*` general | Token bucket 60 burst, 1 req/s sustained per user |
| Sync push | 10 / min per device, max 500 items per request |
| Export | 2 / day per user, concurrency 1 |
| Emails triggered by user action | 5 / hour per user |

## SSRF-safe fetching (API7)

If you must fetch a user-supplied URL (avatar import, custom webhook target), resolve DNS yourself and refuse private addresses **at connect time** so DNS rebinding can't bypass the check:

Not run — check before use.
```csharp
using System.Net;
using System.Net.Sockets;

static bool IsPublic(IPAddress ip)
{
    if (IPAddress.IsLoopback(ip) || ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal || ip.IsIPv6Multicast) return false;
    if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
    var b = ip.GetAddressBytes();
    if (ip.AddressFamily == AddressFamily.InterNetwork)
        return !(b[0] == 10 || b[0] == 127 || b[0] == 0 ||
                 (b[0] == 172 && b[1] >= 16 && b[1] <= 31) ||
                 (b[0] == 192 && b[1] == 168) ||
                 (b[0] == 169 && b[1] == 254) ||          // link-local incl. cloud metadata 169.254.169.254
                 (b[0] == 100 && b[1] >= 64 && b[1] <= 127) ||   // carrier-grade NAT
                 b[0] >= 224);                            // multicast/reserved
    return !(b[0] == 0xfc || b[0] == 0xfd);               // IPv6 unique local fc00::/7
}

var safeHttp = new HttpClient(new SocketsHttpHandler
{
    AllowAutoRedirect = false,                            // a redirect could point inside
    ConnectTimeout = TimeSpan.FromSeconds(3),
    ConnectCallback = async (ctx, ct) =>
    {
        var addrs = await Dns.GetHostAddressesAsync(ctx.DnsEndPoint.Host, ct);
        var ip = addrs.FirstOrDefault(IsPublic) ?? throw new HttpRequestException("Blocked address");
        var s = new Socket(ip.AddressFamily, SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        try { await s.ConnectAsync(ip, ctx.DnsEndPoint.Port, ct); return new NetworkStream(s, ownsSocket: true); }
        catch { s.Dispose(); throw; }
    }
}) { Timeout = TimeSpan.FromSeconds(10), MaxResponseContentBufferSize = 5_000_000 };
// Also: allow only https, only ports 443, cap response size, never return raw fetched bodies to the caller.
```

## Security headers and CORS

Not run — check before use.
```csharp
// Minimal header middleware for an API (Caddy can set these instead; don't set them twice)
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h.XContentTypeOptions = "nosniff";
    h["Referrer-Policy"] = "no-referrer";
    h["Cross-Origin-Resource-Policy"] = "same-origin";
    h.CacheControl = ctx.User.Identity?.IsAuthenticated == true ? "private, no-store" : h.CacheControl;
    await next();
});
if (!app.Environment.IsDevelopment()) app.UseHsts();      // plus HTTPS redirect at the proxy

// CORS only for your own web front-end. Desktop apps need none.
builder.Services.AddCors(o => o.AddPolicy("web", p => p
    .WithOrigins("https://app.example.com")
    .WithMethods("GET", "POST", "PATCH", "DELETE")
    .WithHeaders("authorization", "content-type", "idempotency-key")));
// app.UseCors("web");  — never AllowAnyOrigin together with credentials
```

## Checklist

### Transport and edge
- [ ] HTTPS only. HTTP redirects to HTTPS (Caddy does this). HSTS set
- [ ] Cloudflare (or the platform edge) in front for DDoS absorption. Origin accepts traffic only from the proxy if possible (firewall to Cloudflare IP ranges, or Cloudflare Tunnel)
- [ ] TLS certificates auto-renew. Expiry is monitored
- [ ] Cloudflare SSL mode "Full (strict)", never "Flexible"

### Authentication and sessions
- [ ] Tokens validated: issuer, audience, expiry, **pinned algorithms**, small clock skew
- [ ] Access tokens ≤ 15 min. Refresh tokens rotated and revocable
- [ ] Server-side kill switch: disabled user / revoked licence takes effect without waiting for token expiry
- [ ] Rate limits on sign-in, password reset, activation and trial creation (partitioned per IP/user)
- [ ] Licence keys and API keys stored **hashed**. Compare in constant time (`CryptographicOperations.FixedTimeEquals`)
- [ ] Generic errors: "invalid key" and "revoked key" look the same to the caller
- [ ] MFA available for your own admin accounts everywhere (IdP, hosting, registrar, GitHub, payment provider, email provider)

### Authorisation
- [ ] Deny by default: `builder.Services.AddAuthorizationBuilder().SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())`, then explicitly `.AllowAnonymous()` the public endpoints (activation, webhooks, health)
- [ ] Object-level checks in every query (above). Function-level checks on admin groups
- [ ] Admin actions written to an `audit_log`
- [ ] Admin UI/API ideally on a separate hostname, behind IdP + MFA, optionally IP-restricted or Cloudflare Access

### Input and output
- [ ] Validation on every DTO (`AddValidation` / zod / TypeBox). `UnmappedMemberHandling = Disallow` or `additionalProperties: false`
- [ ] Request body limit (Kestrel `MaxRequestBodySize`; per-endpoint overrides for uploads). Page size caps
- [ ] Parameterised SQL only. EF Core `FromSql($"... {x}")` is parameterised; **`FromSqlRaw` with string concatenation is not**
- [ ] Response DTOs only, never entities. No internal IDs, hashes or flags leak
- [ ] File uploads per [[File Storage and CDNs]] (size, type, server-generated keys, `nosniff`)
- [ ] Sort/filter fields from an allow-list (no dynamic column names from input)
- [ ] Any HTML you render (emails, web pages) encodes user input

### Errors, headers, CORS
- [ ] `UseExceptionHandler()` + `AddProblemDetails()`: no stack traces or SQL in responses
- [ ] Security headers: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and a `Content-Security-Policy` on any HTML you serve. Remove the `Server` header
- [ ] CORS: only your web origins, only needed methods. **Desktop apps don't need CORS at all**, so don't add `AllowAnyOrigin` "for the app"
- [ ] OpenAPI/Scalar UI not public in production (or behind auth)

### Webhooks (payments, IdP)
- [ ] Verify signatures on the **raw body**, with the provider's library (Stripe `constructEvent` / `EventUtility.ConstructEvent` etc.), with timestamp tolerance
- [ ] Idempotency table on event ID. Process asynchronously. Return 2xx fast
- [ ] Re-fetch authoritative state from the provider rather than trusting payload fields (see [[Webhooks Receiving and Sending Reliably]] and [[Backend Services and Auth]])
- [ ] Webhook endpoints anonymous but rate-limited and excluded from body logging

### Secrets and dependencies
- [ ] Secrets in environment or platform secret stores. `dotnet user-secrets` locally. Nothing in git (add secret scanning, e.g. GitHub push protection)
- [ ] DB user for the app has only the rights it needs (no superuser). A separate migration user if practical
- [ ] `dotnet list package --vulnerable --include-transitive` and `npm audit` in CI. Dependabot/Renovate on
- [ ] NuGet audit warnings (`NuGetAudit`, on by default in recent SDKs) treated as errors in CI for high/critical
- [ ] Base images rebuilt regularly (`mcr.microsoft.com/dotnet/aspnet:10.0` gets patch updates); container image scanning in CI (Trivy, Grype or Docker Scout)
- [ ] GitHub Actions pinned to versions (or SHAs), `permissions:` minimal, environment secrets for production
- [ ] SSH keys only, no root login, `unattended-upgrades` on any VPS (see [[Deploying Backends Docker PaaS and VPS]])

### Logging, monitoring, response
- [ ] Security events logged: auth failures, activation limit hits, admin actions, webhook signature failures. **No secrets in logs**
- [ ] Alerts on spikes in 401/403/404 and activation failures (key guessing), and webhook failures (see [[Observability Logs Metrics Traces and Uptime]])
- [ ] An incident plan, including a personal-data breach plan (72-hour regulator notification where required; see [[GDPR and Data Protection for Small Apps]])
- [ ] Backups encrypted and restore-tested ([[Backups and Disaster Recovery]])
- [ ] A `security.txt` (`/.well-known/security.txt`, RFC 9116) with a contact address for researchers

### Test it yourself
- [ ] Integration tests for authz: user B can't read, update or delete user A's objects. Anonymous can't reach `/me` or `/admin`
- [ ] Run an automated scanner against **staging** (OWASP ZAP baseline scan, for example)
- [ ] Fuzz activation and sync endpoints with malformed and huge payloads
- [ ] Review against this list before each major release

Not run — check before use.
```bash
# OWASP ZAP baseline scan against staging (passive; safe-ish). Image name per ZAP docs; verify current tag.
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://staging-api.example.com -r zap.html
# API scan using your OpenAPI document
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-api-scan.py -t https://staging-api.example.com/openapi/v1.json -f openapi
# Dependency and image checks
dotnet list package --vulnerable --include-transitive
trivy image ghcr.io/you/myapp-api:latest
```

## Desktop-app-specific notes

- **Anything in your shipped app is public**: endpoints, client IDs, embedded keys. The API must be safe even when someone calls it with a script. Client checks are UX, server checks are security.
- **Licence checks belong on the server plus signed offline tokens.** Don't trust a client's "isPro=true" (see [[Licensing and Anti-Piracy]] and [[Licence Server and Activation Backend]]).
- **Never ship third-party secret keys** (AI providers, email APIs, payment secret keys) in the client. Proxy through your API with per-user limits ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
- Pin TLS only if you can ship updates quickly when certificates rotate. Most apps should rely on normal certificate validation and **never disable it**, even "temporarily".
- Gaming utilities: never accept arbitrary file paths or commands from the server in the client. A compromised API would then become remote code execution on users' PCs (see [[Secure Auto-Update and Supply-Chain Safety]]).
- Machine IDs: hash them with a per-product salt before sending; never send raw hardware serials.

## Worked example

**Goal:** a 30-minute security pass over two real endpoints before launch: `POST /v1/licenses/activate` (anonymous, called by an example desktop app or CLI) and `POST /v1/telemetry` (anonymous, batched events). Walk the OWASP list, write the fixes, and prove them with tests.

**Step 1 — map each endpoint to the Top 10.**

| Risk | `/licenses/activate` | `/telemetry` |
|---|---|---|
| API2 auth | Key guessing → rate limit per IP and per key prefix; keys ≥ 100 bits of entropy | n/a (anonymous by design) |
| API3 property | Response returns only token + expiry, never `KeyHash` or other activations | Reject unknown fields; drop anything not on the allow-list |
| API4 resources | Body ≤ 4 KB | Body ≤ 64 KB, ≤ 100 events per batch, per-install daily cap |
| API6 business flow | Seat limit (3 machines) enforced server-side in a transaction | Fake installs inflating stats → count only signed-in or activated installs in dashboards |
| API8 misconfig | ProblemDetails with no detail on 4xx | Same |
| API10 unsafe consumption | n/a | n/a |

**Step 2 — the hardened activation endpoint (ASP.NET Core 10).**

Not run — check before use.
```csharp
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("activate", ctx => RateLimitPartition.GetSlidingWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",          // real client IP via ForwardedHeaders from your proxy only
        _ => new SlidingWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10), SegmentsPerWindow = 5 }));
});

public sealed record ActivateRequest(
    [property: Required, RegularExpression("^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$")] string Key,
    [property: Required, RegularExpression("^[a-f0-9]{64}$")] string MachineHash,      // salted hash, never raw serials
    [property: StringLength(64)] string? MachineName);

app.MapPost("/v1/licenses/activate", async (ActivateRequest req, LicenceService svc, ILogger<Program> log, CancellationToken ct) =>
{
    var result = await svc.ActivateAsync(req, ct);           // hashes the key, FixedTimeEquals, seat check in a serializable tx
    if (result is null)
    {
        log.LogWarning("Activation failed for key prefix {Prefix}", req.Key[..5]);   // never log the full key
        AppTelemetry.ActivationFailures.Add(1);
        return Results.Problem(statusCode: 400, title: "Invalid or inactive licence key");   // same message for unknown/revoked/expired
    }
    return Results.Ok(new { token = result.SignedToken, expiresAt = result.ExpiresAt });
})
.AllowAnonymous()
.RequireRateLimiting("activate")
.WithMetadata(new RequestSizeLimitAttribute(4_096));
```

**Step 3 — telemetry with strict shape and caps (Hono + zod, if the ingest runs on Workers).**

Not run — check before use.
```ts
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { bodyLimit } from "hono/body-limit";

const Event = z.object({
  name: z.enum(["app_start", "profile_applied", "crash"]),       // allow-list, not free text
  ts: z.number().int(),
  props: z.record(z.string().max(32), z.union([z.string().max(64), z.number(), z.boolean()])).optional(),
}).strict();
const Batch = z.object({ installId: z.string().uuid(), appVersion: z.string().max(20), events: z.array(Event).max(100) }).strict();

const app = new Hono();
app.post("/v1/telemetry",
  bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.body(null, 413) }),
  zValidator("json", Batch, (r, c) => { if (!r.success) return c.body(null, 400); }),
  async (c) => {
    const batch = c.req.valid("json");
    // per-install daily cap via a Durable Object or KV counter, then enqueue
    return c.body(null, 202);
  });
export default app;
```

**Step 4 — tests that fail if someone loosens it later.**

Not run — check before use.
```csharp
[Fact]
public async Task Activation_is_rate_limited_and_errors_are_uniform()
{
    var client = factory.CreateClient();
    var bodies = new[] { "AAAAA-AAAAA-AAAAA-AAAAA-AAAAA", factory.RevokedKey, factory.ExpiredKey };
    var titles = new HashSet<string>();
    foreach (var key in bodies)
    {
        var r = await client.PostAsJsonAsync("/v1/licenses/activate", new { key, machineHash = new string('a', 64) });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        titles.Add((await r.Content.ReadFromJsonAsync<ProblemDetails>())!.Title!);
    }
    Assert.Single(titles);                                   // unknown, revoked, expired look identical

    HttpStatusCode last = 0;
    for (var i = 0; i < 12; i++)
        last = (await client.PostAsJsonAsync("/v1/licenses/activate", new { key = bodies[0], machineHash = new string('a', 64) })).StatusCode;
    Assert.Equal(HttpStatusCode.TooManyRequests, last);
}

[Fact]
public async Task Unknown_fields_are_rejected()
{
    var r = await factory.CreateClient().PostAsJsonAsync("/v1/licenses/activate",
        new { key = "AAAAA-AAAAA-AAAAA-AAAAA-AAAAA", machineHash = new string('a', 64), seats = 999 });
    Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
}
```

**Step 5 — run the scanners against staging** (`zap-api-scan.py` with the OpenAPI document, `dotnet list package --vulnerable --include-transitive`, `trivy image`) and file anything high/critical before launch.

**Step 6 — add the alert.** Activation failures above 50 in 10 minutes from many IPs means key guessing or a leaked key list; page yourself. See [[Observability Logs Metrics Traces and Uptime]].

## Pitfalls
- **"It's behind auth, so it's safe."** Authenticated ≠ authorised. Fix: ownership in every query.
- **403 for others' objects** confirms existence. Fix: 404.
- **Binding to entities.** Fix: DTOs + reject unknown fields.
- **Shared rate-limit bucket** for everyone (plain fixed-window policy). Fix: partitions.
- **Trusting `X-Forwarded-For` from anyone.** Fix: trust only your proxy.
- **Stripe/Paddle signature check on re-serialised JSON.** Fix: raw body.
- **OpenAPI and Hangfire dashboard public.** Fix: dev-only or admin policy.
- **Staging with production data and weaker auth.** Fix: synthetic data.

## Quick reference

| Control | ASP.NET Core 10 |
|---|---|
| Deny by default | `AddAuthorizationBuilder().SetFallbackPolicy(...)` |
| Admin group | `MapGroup("/admin").RequireAuthorization("admin")` |
| Validation | `AddValidation()` + DataAnnotations |
| Unknown fields | `UnmappedMemberHandling = Disallow` |
| Errors | `AddProblemDetails()` + `UseExceptionHandler()` |
| Rate limits | `AddRateLimiter` + `RateLimitPartition` |
| Constant-time compare | `CryptographicOperations.FixedTimeEquals` |
| HSTS | `UseHsts()` (or the proxy) |

## FAQ

**Do I need a penetration test before launch?** For a solo product, a self-review against this list, authz tests, and a ZAP scan of staging catch most issues. A paid pentest (typically several thousand dollars, pounds or euros, **unverified**) makes sense once business customers ask for one or before handling sensitive user data (payments, health, encrypted sync) at scale.

**Is Cloudflare's free plan enough protection?** It absorbs volumetric DDoS and gives basic WAF and rate-limiting rules. It does nothing for BOLA or logic bugs, which are the common API flaws.

**Should the desktop app pin the server certificate?** Usually no. Pinning breaks the app when certificates rotate unless you ship updates quickly. Normal TLS validation plus signed licence tokens and signed update packages is the better trade.

**How do I keep secrets out of the repo?** Env vars or the platform secret store, `dotnet user-secrets` locally, GitHub push protection on, and rotate anything that ever touched git history.

**What's the minimum logging for security incidents?** Auth failures, activation failures, admin actions, webhook signature failures, rate-limit hits, with timestamps, user/install IDs and IPs. Keep 30–90 days. No tokens, keys or passwords. GDPR treats IPs as personal data, so state the retention.

**What must I do if the database leaks?** Contain it, rotate secrets, assess the risk to people, and if it's a personal-data breach likely to harm them, report to the ICO within 72 hours and tell affected users. See [[GDPR and Data Protection for Small Apps]].

**Is a licence key in the URL query string OK?** No. Query strings end up in proxy logs, browser history and analytics. Send keys in the body or a header.

**How often should I re-run this checklist?** Before each major release, after adding any new endpoint group, and after any dependency with a published critical CVE.

**Are API keys for the leaderboard needed if game servers post scores?** Yes: give each game server its own key (stored hashed), scope it to `scores:write`, rate-limit per key, and validate scores server-side for plausibility. Clients should never post scores directly.

## What great looks like

A secure API build ships with **tests that fail if a control is removed**, not just code that has the control:

| Control | Test that proves it |
|---|---|
| BOLA | For every route with an ID: user B requests user A's object → 404. Generated from the route table so new routes can't skip it |
| Function-level authz | Every `/admin` route called with a normal user token → 403; with no token → 401 |
| Deny by default | A test enumerates endpoints and fails if one is anonymous without being on an explicit allow-list |
| Mass assignment | POST/PATCH with `isAdmin: true`, `ownerId`, `plan` → 400 or field ignored, never applied |
| Resource limits | Body over the limit → 413; `limit=100000` → capped or 400; burst over rate limit → 429 with `Retry-After` |
| Token validation | Expired, wrong-audience, wrong-issuer, `alg: none`, HS256-with-public-key tokens → 401 |
| SSRF | Webhook/import URL pointing at `127.0.0.1`, `169.254.169.254`, `[::1]`, a DNS name resolving to `10.x`, and a redirect to any of those → rejected |
| Errors | Forced exception returns ProblemDetails without stack trace or SQL |
| Headers/CORS | Response headers snapshot test; CORS preflight from an unlisted origin is refused |
| Supply chain | CI fails on known critical vulnerabilities; lockfile committed; installs use `npm ci` / `pip install --require-hashes` / locked restore |

## Same controls in Fastify, Hono and FastAPI

| Control | Fastify 5 | Hono 4 | FastAPI |
|---|---|---|---|
| Reject unknown fields | JSON Schema `additionalProperties: false` (note: Fastify's default Ajv config **removes** extra properties rather than failing, `removeAdditional: true`; set `ajv.customOptions.removeAdditional: false` if you want 400s) | Zod `.strict()` with `@hono/zod-validator` | Pydantic `model_config = ConfigDict(extra="forbid")` |
| Body size | `bodyLimit` option (default 1 MiB) | `bodyLimit()` middleware | Limit at the proxy (Caddy/nginx) or a middleware reading `Content-Length`; Starlette has no single global switch (**unverified** for current versions) |
| Rate limit | `@fastify/rate-limit` (Redis store for multi-instance) | Cloudflare rate-limit rules / a KV or Durable Object counter | `slowapi` or a Redis counter dependency |
| Security headers | `@fastify/helmet` | `secureHeaders()` | Middleware setting headers, or at the proxy |
| CORS | `@fastify/cors` with an explicit origin list | `cors({ origin: [...] })` | `CORSMiddleware(allow_origins=[...])`, never `["*"]` with credentials |
| Deny by default | `onRequest` hook that requires auth unless the route config has `public: true` | Middleware on `/v1/*`, public routes mounted separately | Router-level `dependencies=[Depends(require_user)]`; public routers separate |

Not run — check before use.
```python
# FastAPI: owner-scoped query + strict input model — the two most important lines in API security
from pydantic import BaseModel, ConfigDict, Field
from fastapi import APIRouter, Depends, HTTPException

router = APIRouter(prefix="/v1/devices", dependencies=[Depends(require_user)])

class RenameDevice(BaseModel):
    model_config = ConfigDict(extra="forbid")          # {"name": "x", "ownerId": "..."} → 422
    name: str = Field(min_length=1, max_length=64)

@router.patch("/{device_id}")
async def rename(device_id: str, body: RenameDevice, user=Depends(require_user), db=Depends(get_db)):
    row = await db.fetchrow(
        "update devices set name = $1 where id = $2 and user_id = $3 returning id, name",
        body.name, device_id, user.id)                 # owner in the WHERE clause, not checked afterwards
    if row is None:
        raise HTTPException(404)                        # same answer for "not yours" and "doesn't exist"
    return dict(row)
```

## Supply-chain hardening (2025–2026 lessons)

The npm ecosystem saw large self-spreading credential-stealing worms in 2025 (the "Shai-Hulud" campaign compromised hundreds of packages in September and November 2025) and maintainer-account phishing that pushed malicious versions of very popular packages. The same patterns hit PyPI and other registries. Practical defences:

- **Lockfiles committed; CI uses `npm ci` / `pnpm install --frozen-lockfile` / `uv sync --locked` / `pip install --require-hashes`.**
- **Delay new versions:** pnpm `minimumReleaseAge` (minutes) and similar "cooldown" settings in other tools refuse versions published in the last N days; most malicious versions are pulled within hours (**unverified** option availability in your tool version).
- **Disable install scripts** where possible (`pnpm` blocks dependency lifecycle scripts by default since v10; npm `--ignore-scripts` for CI where builds allow it).
- **Least-privilege CI tokens**, short-lived OIDC credentials for publishing and cloud access, no long-lived tokens in repo secrets if avoidable.
- **Dependabot/Renovate** with grouped updates and a review step; `npm audit signatures` / provenance checks for critical packages.
- **Pin container base images by digest** and rebuild weekly to pick up patches.

The OWASP Top 10 for web applications was revised in 2025 and now has a dedicated "Software Supply Chain Failures" category (A03:2025); see [[Web Security - OWASP Top 10 2025, CSP and Headers]].

## Second worked example — Discord bot dashboard API (BOLA by guild)

**Situation (example):** the dashboard API has `PUT /v1/guilds/{guildId}/settings`. The classic bug: checking that the user is logged in, not that they manage *that* guild.

1. **Authorisation function, used by every guild route:** `assertCanManage(userId, guildId)` returns true only if (a) the bot is in the guild and (b) the user has Manage Server or Administrator there *now*, or is the owner. Fetch from the bot's own gateway cache or Discord REST, cache the answer for 30–60 s.
2. **Query shape:** settings are always loaded with `where guild_id = $1` *after* `assertCanManage`. Never accept `guildId` from the body; take it from the path and check it.
3. **Mass assignment:** the settings DTO lists editable fields; `premium`, `blacklisted`, `ownerOverride` are not in it.
4. **Abuse limits:** per-user write limit (e.g. 30/min), per-guild limit, and a cap on things like custom command count and embed size to stop storage abuse.
5. **Audit log + rollback:** every change stores old and new values; the dashboard shows "changed by X" so server owners can detect a rogue moderator.
6. **Tests:** user who manages guild A tries guild B → 404; user who lost Manage Server 2 minutes ago → 404 after cache expiry.

More bot-specific threats (token theft, permission escalation, raid tooling): [[Discord Bot Security, Permissions and Abuse Prevention]].

## Mobile app and game clients

- **Device attestation** raises the cost of scripted abuse: Apple **App Attest** (DeviceCheck) and Google **Play Integrity API** produce tokens your server verifies before granting trials, rewards or leaderboard writes. They are a signal, not proof; rate limits and server validation still apply.
- **Never ship long-lived secrets in the app binary.** Anything in an APK/IPA, game build or browser extension is public. Call your API, which holds provider keys.
- **Game scores:** validate plausibility server-side (max score per second played, replay checks where feasible); see [[Game Backends beyond Roblox]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `findById(id)` then rendering, with ownership "checked in the UI" | Owner in the query |
| `cors({ origin: "*", credentials: true })` or reflecting any `Origin` | Explicit allow-list |
| Returning ORM entities directly (`return user`) | Response DTO / schema with only intended fields |
| `jwt.decode` instead of `jwt.verify` | Verify with pinned algorithms and audience |
| Rate limiting only by IP (shared NAT, IPv6 rotation) | Partition by user/API key too; for IPv6 use the /64 prefix |
| Trusting `X-Forwarded-For` everywhere | Trust only your proxy's hop (`trustProxy` set to the proxy, `ForwardedHeaders` with known proxies) |
| SQL built with template strings | Parameterised queries / query builder |
| Secrets in `.env` committed "temporarily" | `.gitignore` + push protection; rotate if it ever landed |
| Logging full request bodies on auth routes | Redact; log event + user ID only |
| Disabling TLS verification to "fix" a cert error | Fix the chain; never `rejectUnauthorized: false` / `verify=False` in production |

## More FAQ

**Is GraphQL harder to secure?** It has extra risks: query depth/complexity limits, introspection in production, per-field authorisation and batching attacks. Apply the same BOLA rule in resolvers. See [[API Styles and Realtime]].

**What about AI endpoints that call an LLM?** Treat prompts as untrusted input, cap tokens per user per day, never let model output trigger privileged actions without a server-side check, and keep provider keys server-side. See [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

**Which security headers matter for a pure JSON API?** `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on authenticated responses, and a restrictive CORS policy. CSP matters for HTML responses, less for JSON.

## Unverified / changes fast
- pnpm `minimumReleaseAge` and default lifecycle-script blocking in your pnpm version; equivalent options in npm/uv.
- Fastify Ajv `removeAdditional` default in Fastify 5.x.
- Scale and dates of the 2025 npm worm campaigns (from news coverage; not re-read this pass).
- ZAP container image name/tag and script names.
- `NuGetAudit` defaults in the .NET 10 SDK.
- Cloudflare IP ranges change; fetch them from Cloudflare rather than hard-coding.
- `hono/body-limit` and `@hono/zod-validator` option names in current versions.
- Typical pentest prices (they vary widely between the UK, US and EU).

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — LastPass, Norton credential stuffing, Dashlane device-registration brute force (2026): rate limits and uniform errors matter.
- [[Postmortems - Supply Chain and Update Failures]] — Shai-Hulud worms, axios hijack (2026-03), tj-actions: why dependency scanning and pinned Actions are on the list.
- [[Reference Repos - Security and Password Apps]] — Bitwarden server's authorisation and rate-limit code is worth reading.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 9116 security.txt, RFC 9457 problem details, OWASP references.
- OWASP API Security Top 10 (2023) — https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- OWASP ASVS — https://owasp.org/www-project-application-security-verification-standard/
- ASP.NET Core rate limiting — https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit

## Sources
- https://api-security.owasp.org/editions/2023/en/0x11-t10 — OWASP API Top 10 2023 (earlier pass)
- https://www.paloaltonetworks.com/blog/cloud-security/demystifying-api-security — API security overview (earlier pass)
- https://www.wiz.io/academy/api-security/owasp-api-security — OWASP API explainer (earlier pass)
- https://akamai.com/blog/security/owasp-top-10-api-security-risks-2023-edition — 2023 edition changes (earlier pass)
- https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit — partitioning and DoS warning (checked 2026-11-27)
- https://learn.microsoft.com/aspnet/core/validation/overview — validation (checked 2026-11-27)
- https://www.rfc-editor.org/rfc/rfc9116 — security.txt (not re-read this pass)

## Related
- [[API Keys, Personal Access Tokens and Usage Quotas]] (key format, hashing, scopes, rate limits, secret scanning) (added 2026-12-01)
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Backend & Data MOC]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Webhooks Receiving and Sending Reliably]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[File Storage and CDNs]] · [[GDPR and Data Protection for Small Apps]]
- [[App Security Basics]] · [[Security Code Review Checklist - Apps That Hold Secrets]] · [[Security Mistakes, Incidents and Threat Model]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
