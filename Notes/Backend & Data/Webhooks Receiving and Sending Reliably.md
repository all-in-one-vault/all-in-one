---
created: 2026-11-28
updated: 2026-12-01
tags: [software, backend, webhooks]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Receiving payment and IdP webhooks safely in ASP.NET Core 10 (raw-body signature checks for Stripe, Paddle and Standard Webhooks, dedupe, async processing, re-fetching state, ordering, replay) and sending your own webhooks to customers (signing, retries, SSRF guards, delivery log), with local testing."
use-when: ["handling Stripe, Paddle, Polar or Lemon Squeezy webhooks", "a webhook was processed twice or not at all", "verifying HMAC signatures on the raw body", "offering webhooks from your own API", "testing webhooks locally"]
stack: [csharp, dotnet, aspnet-core, postgres, stripe, paddle, standard-webhooks]
level: intermediate
verified: 2026-11-28
---

# Webhooks Receiving and Sending Reliably

> [!summary] TL;DR
> - Receiving: **read the raw body → verify the signature (constant-time, with timestamp tolerance) → insert the event ID into a dedupe table → enqueue → return 2xx fast.** Do the real work in a durable job.
> - Webhooks are **at-least-once, unordered and sometimes late**. Handlers must be idempotent and must not assume order; **re-fetch the object from the provider** before money/licence decisions.
> - Use the provider's SDK for verification where it exists (Stripe `EventUtility.ConstructEvent`). Many newer providers follow the **Standard Webhooks** spec (`webhook-id`, `webhook-timestamp`, `webhook-signature`).
> - After any outage or restore, **reconcile** against the provider's event list or orders API.
> - Sending your own webhooks: sign them (Standard Webhooks format), retry with exponential backoff for ~a day, log every delivery, and guard against SSRF on customer URLs.

## Use this note when
- You're wiring payment events into licence issuing and revocation.
- A customer paid but never got a key, or got two.
- You want to offer webhooks to users of your API or SaaS.
- Wrong note? BaaS-side webhooks (Supabase, RevenueCat): [[Backend Services and Auth]]. Payment provider choice: [[Monetisation and Payments]]. The jobs that process events: [[Background Jobs and Queues]]. Licence logic triggered by events: [[Licence Server and Activation Backend]].

## How webhooks fail (and the fix for each)

| Failure | What you see | Fix |
|---|---|---|
| Your endpoint was down or slow | Provider retries (hours to days) | Return 2xx fast; process async; alert on failures |
| Same event delivered twice | Two licences / two emails | Dedupe on event ID (unique key) + idempotent handlers |
| Events out of order | `subscription.updated` before `created` | Re-fetch current state from the provider; use object versions/timestamps |
| Forged request | Fake "paid" event | Signature verification on the raw body |
| Replayed old request | Old valid event sent again | Timestamp tolerance (e.g. 5 min) + dedupe |
| Payload doesn't include what you need | Missing fields | Fetch the object by ID from the provider API |
| Body parsed and re-serialised before verifying | Signature never matches | Verify the exact bytes received |
| Provider gave up retrying | Lost event | Daily reconciliation job |

## Receiving: the pattern

```mermaid
flowchart LR
    P[Provider] -->|POST + signature| E[Webhook endpoint]
    E -->|1 read raw body| V{2 signature + timestamp ok?}
    V -- no --> R400[400, log, metric]
    V -- yes --> D{3 insert event id<br/>on conflict do nothing}
    D -- duplicate --> R200a[200]
    D -- new --> Q[4 enqueue job in same tx] --> R200[200 fast]
    Q --> W[Worker: re-fetch from provider, apply change idempotently]
```

### Raw body in minimal APIs

Not run — check before use.
```csharp
// Read the exact bytes. Don't bind a DTO parameter on webhook endpoints.
static async Task<string> ReadRawBodyAsync(HttpRequest req, CancellationToken ct)
{
    if (req.ContentLength is > 512_000) throw new BadHttpRequestException("Too large", 413);
    using var reader = new StreamReader(req.Body, System.Text.Encoding.UTF8);
    return await reader.ReadToEndAsync(ct);
}
```

### Stripe (official SDK)

Not run — check before use.
```csharp
// dotnet add package Stripe.net
using Stripe;

app.MapPost("/v1/webhooks/stripe", async (HttpRequest req, AppDb db, IConfiguration cfg, ILogger<Program> log, CancellationToken ct) =>
{
    var json = await ReadRawBodyAsync(req, ct);
    Event evt;
    try
    {
        evt = EventUtility.ConstructEvent(json, req.Headers["Stripe-Signature"], cfg["Stripe:WebhookSecret"],
                                          tolerance: 300, throwOnApiVersionMismatch: false);
    }
    catch (StripeException ex)
    {
        log.LogWarning("Stripe signature invalid: {Message}", ex.Message);
        AppTelemetry.WebhookFailures.Add(1, new KeyValuePair<string, object?>("provider", "stripe"));
        return Results.BadRequest();
    }

    // Dedupe + enqueue in one transaction
    var inserted = await db.Database.ExecuteSqlAsync(
        $"insert into webhook_events (id, source, payload) values ({evt.Id}, 'stripe', {json}::jsonb) on conflict do nothing", ct);
    if (inserted == 1)
    {
        db.Jobs.Add(new Job { Kind = "stripe_event", DedupeKey = $"stripe:{evt.Id}",
                              Payload = JsonSerializer.SerializeToDocument(new { id = evt.Id, type = evt.Type }) });
        await db.SaveChangesAsync(ct);
    }
    return Results.Ok();
}).AllowAnonymous().DisableRateLimiting();   // provider IPs; rely on signatures (or a generous dedicated limit)
```

Wrap the insert and job in one transaction (or the execution strategy) if you want strict atomicity; the `dedupe_key` unique index makes a retry after a crash safe either way. `throwOnApiVersionMismatch: false` avoids failures when your account's API version differs from the SDK's pinned one; prefer re-fetching objects with the SDK in the worker so you parse with a known version (*check parameter names in your Stripe.net version*).

Not run — check before use.
```csharp
// Worker: re-fetch authoritative state, then act idempotently
public sealed class StripeEventHandler(AppDb db, IStripeClient stripe, OrderPaidHandler orders) : IJobHandler
{
    public string Kind => "stripe_event";
    public async Task HandleAsync(JsonDocument payload, CancellationToken ct)
    {
        var id = payload.RootElement.GetProperty("id").GetString()!;
        var evt = await new EventService(stripe).GetAsync(id, cancellationToken: ct);     // re-fetch: never trust the POST body alone
        switch (evt.Type)
        {
            case "checkout.session.completed":
                var s = await new Stripe.Checkout.SessionService(stripe).GetAsync(((Stripe.Checkout.Session)evt.Data.Object).Id,
                            new() { Expand = ["line_items"] }, cancellationToken: ct);
                if (s.PaymentStatus != "paid") return;                                   // async payment methods: wait for the next event
                await orders.HandleAsync("stripe", evt.Id, s.Id, s.CustomerDetails.Email,
                    s.LineItems.Data[0].Price.LookupKey, s.AmountTotal ?? 0, s.Currency, ct);
                break;
            case "charge.refunded":
            case "charge.dispute.created":
                // look up the order by payment intent, revoke its licences (idempotent: only where revoked_at is null)
                break;
        }
        await db.Database.ExecuteSqlAsync($"update webhook_events set processed_at = now() where id = {id}", ct);
    }
}
```

Event type names and object shapes: check Stripe's docs for the events you subscribe to. Subscribe only to what you handle.

### Paddle (HMAC over `ts:body`)

Paddle Billing sends `Paddle-Signature: ts=1700000000;h1=<hex hmac>`. The signed payload is `ts + ":" + rawBody`, HMAC-SHA256 with your endpoint's secret key (*per Paddle docs as remembered; verify and prefer Paddle's SDK if available for .NET*).

Not run — check before use.
```csharp
using System.Security.Cryptography;
using System.Text;

static bool VerifyPaddle(string rawBody, string header, string secret, TimeProvider clock, int toleranceSeconds = 300)
{
    var parts = header.Split(';').Select(p => p.Split('=', 2)).Where(p => p.Length == 2).ToDictionary(p => p[0], p => p[1]);
    if (!parts.TryGetValue("ts", out var ts) || !long.TryParse(ts, out var t)) return false;
    if (Math.Abs(clock.GetUtcNow().ToUnixTimeSeconds() - t) > toleranceSeconds) return false;     // replay window
    var expected = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{ts}:{rawBody}"));
    // There may be several h1 values during secret rotation; accept any match
    return header.Split(';').Where(p => p.StartsWith("h1=")).Any(p =>
    {
        try { return CryptographicOperations.FixedTimeEquals(expected, Convert.FromHexString(p[3..])); }
        catch (FormatException) { return false; }
    });
}
```

### Standard Webhooks (Polar and many newer APIs)

The [Standard Webhooks](https://www.standardwebhooks.com/) spec defines three headers: `webhook-id`, `webhook-timestamp` (Unix seconds) and `webhook-signature` (space-separated `v1,<base64>` values). The signed content is `{id}.{timestamp}.{body}`, HMAC-SHA256, with a secret usually given as `whsec_<base64>`. Which providers use it exactly (Polar is commonly cited) — *verify per provider*.

Not run — check before use.
```csharp
static bool VerifyStandardWebhook(HttpRequest req, string rawBody, string secret, TimeProvider clock)
{
    string id = req.Headers["webhook-id"], ts = req.Headers["webhook-timestamp"], sigs = req.Headers["webhook-signature"];
    if (string.IsNullOrEmpty(id) || !long.TryParse(ts, out var t) || string.IsNullOrEmpty(sigs)) return false;
    if (Math.Abs(clock.GetUtcNow().ToUnixTimeSeconds() - t) > 300) return false;

    var key = Convert.FromBase64String(secret.StartsWith("whsec_") ? secret[6..] : secret);
    var expected = HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"{id}.{ts}.{rawBody}"));
    foreach (var s in sigs.Split(' ', StringSplitOptions.RemoveEmptyEntries))
    {
        var p = s.Split(',', 2);
        if (p.Length == 2 && p[0] == "v1")
        {
            try { if (CryptographicOperations.FixedTimeEquals(expected, Convert.FromBase64String(p[1]))) return true; }
            catch (FormatException) { }
        }
    }
    return false;
}
// Dedupe key = webhook-id header
```

Official Standard Webhooks libraries exist for several languages; check for a maintained .NET one before hand-rolling.

## Ordering and state
- Treat events as **"something changed about object X"**. In the worker, fetch X's current state from the provider and apply it (state-based, not event-based). Out-of-order delivery then doesn't matter.
- If you must apply deltas, store the provider's object `updated` timestamp/version and ignore older events.
- Use **unique constraints** on provider IDs (`(provider, provider_order_id)`) so concurrent workers can't double-create.

## Reconciliation (the safety net)

Not run — check before use.
```csharp
// Daily job: compare the provider's paid orders from the last 3 days with your orders table
public sealed class StripeReconcile(IStripeClient stripe, AppDb db, OrderPaidHandler orders, ILogger<StripeReconcile> log) : IJobHandler
{
    public string Kind => "stripe_reconcile";
    public async Task HandleAsync(JsonDocument _, CancellationToken ct)
    {
        var svc = new Stripe.Checkout.SessionService(stripe);
        var opts = new Stripe.Checkout.SessionListOptions { Created = new DateRangeOptions { GreaterThan = DateTime.UtcNow.AddDays(-3) }, Limit = 100 };
        await foreach (var s in svc.ListAutoPagingAsync(opts, cancellationToken: ct))
        {
            if (s.PaymentStatus != "paid") continue;
            if (await db.Orders.AnyAsync(o => o.Provider == "stripe" && o.ProviderOrderId == s.Id, ct)) continue;
            log.LogWarning("Missing order {SessionId}; creating from reconciliation", s.Id);
            // fetch line items and call orders.HandleAsync(... eventId: $"reconcile:{s.Id}" ...)
        }
    }
}
```

Alert whenever reconciliation finds a gap: it means webhooks are failing silently.

## Testing locally

Not run — check before use.
```bash
# Stripe CLI: forward live test-mode events to your local API and print the signing secret to use
stripe listen --forward-to https://localhost:5001/v1/webhooks/stripe
stripe trigger checkout.session.completed
# Generic: expose localhost temporarily with a tunnel (cloudflared, ngrok) and use the provider's "send test event"
cloudflared tunnel --url https://localhost:5001
```

Also write unit tests for the verifier with a known body/secret/signature, including: wrong secret, modified body, old timestamp, multiple signatures.

## Sending webhooks (if your API offers them)

If you build a SaaS or a public API (see [[Designing APIs and SDKs]]), customers will want webhooks. Do it the way you'd like to receive them:

| Rule | How |
|---|---|
| Sign every delivery | Standard Webhooks headers + HMAC-SHA256; per-endpoint secret shown once |
| Thin payloads | `{ type, id, occurredAt, data: { id } }` and let them fetch details (avoids leaking data to wrong URLs) |
| Retries | Exponential backoff with jitter: e.g. 30 s, 2 min, 10 min, 1 h, 6 h, 24 h; then mark the endpoint failing and email the owner |
| Timeouts | 5–10 s; any non-2xx = retry |
| SSRF | Only `https`, block private/link-local IPs at connect time, no redirects (see [[API Security Hardening Checklist]]) |
| Delivery log | Table of attempts with status codes, visible to the customer; "resend" button |
| Ordering | Don't promise it; include `occurredAt` |
| Versioning | `type` names are a contract; add new types, don't change shapes |

Not run — check before use.
```sql
create table webhook_endpoints (
  id uuid primary key default uuidv7(),
  user_id uuid not null references users(id) on delete cascade,
  url text not null check (url like 'https://%'),
  secret_enc bytea not null,                 -- encrypted with Data Protection / KMS, never plaintext
  event_types text[] not null,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);
create table webhook_deliveries (
  id bigint generated always as identity primary key,
  endpoint_id uuid not null references webhook_endpoints(id) on delete cascade,
  message_id text not null,                  -- the webhook-id header; same across retries
  type text not null,
  payload jsonb not null,
  attempt int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_status int,
  delivered_at timestamptz
);
create index webhook_deliveries_due_idx on webhook_deliveries (next_attempt_at) where delivered_at is null;
```

Not run — check before use.
```csharp
// Sending one delivery (called by the job worker); safeHttp = the SSRF-guarded HttpClient
static async Task<int> SendAsync(HttpClient safeHttp, Uri url, byte[] secret, string msgId, string body, CancellationToken ct)
{
    var ts = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
    var sig = Convert.ToBase64String(HMACSHA256.HashData(secret, Encoding.UTF8.GetBytes($"{msgId}.{ts}.{body}")));
    using var req = new HttpRequestMessage(HttpMethod.Post, url) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
    req.Headers.Add("webhook-id", msgId);
    req.Headers.Add("webhook-timestamp", ts);
    req.Headers.Add("webhook-signature", $"v1,{sig}");
    req.Headers.UserAgent.ParseAdd("MyAppWebhooks/1.0");
    using var resp = await safeHttp.SendAsync(req, ct);
    return (int)resp.StatusCode;
}
```

Hosted options (Svix and similar) handle delivery, retries and a customer portal if you'd rather not build this (*pricing not checked*).

## Decision guide

| If… | Then… |
|---|---|
| Provider has an SDK verifier | Use it (Stripe) |
| Provider follows Standard Webhooks | Use a library or the verifier above |
| Webhook handling is slow | Enqueue, return 200, process in a job |
| Main API may be down | Edge intake: Worker verifies + Cloudflare Queue ([[Node and TypeScript APIs with Hono and Fastify]]) |
| Money/licence decision | Re-fetch from the provider first |
| You send webhooks | Standard Webhooks format, retries, delivery log, SSRF guard |

## Worked example

**Goal:** a Polar `order.paid` webhook issues exactly one licence key for an example paid app (a SaaS plan, desktop tool or indie game key), even if Polar delivers it three times, out of order with `order.refunded`, while the API is restarting.

**Step 1 — tables.** One dedupe row per delivery ID, one order row per provider order (unique), licences point at the order.

Not run — check before use.
```sql
create table webhook_events (
  id text primary key,                         -- webhook-id header (Standard Webhooks) or Stripe evt_...
  source text not null,
  payload jsonb,                               -- nulled after 30 days (GDPR: data minimisation)
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create table orders (
  id uuid primary key default uuidv7(),
  provider text not null,
  provider_order_id text not null,
  status text not null,                        -- paid | refunded | disputed
  provider_updated_at timestamptz not null,    -- ignore events older than this
  unique (provider, provider_order_id)
);
```

**Step 2 — endpoint (ASP.NET Core 10).** Verify, dedupe, enqueue, return 202 within milliseconds.

Not run — check before use.
```csharp
app.MapPost("/v1/webhooks/polar", async (HttpRequest req, AppDb db, IConfiguration cfg, TimeProvider clock, CancellationToken ct) =>
{
    var raw = await ReadRawBodyAsync(req, ct);
    if (!VerifyStandardWebhook(req, raw, cfg["Polar:WebhookSecret"]!, clock))
        return Results.BadRequest();                                   // 4xx: Polar will retry, which is fine for a rotated secret

    var id = req.Headers["webhook-id"].ToString();
    await using var tx = await db.Database.BeginTransactionAsync(ct);
    var inserted = await db.Database.ExecuteSqlAsync(
        $"insert into webhook_events (id, source, payload) values ({id}, 'polar', {raw}::jsonb) on conflict do nothing", ct);
    if (inserted == 1)
    {
        db.Jobs.Add(new Job { Kind = "polar_event", DedupeKey = $"polar:{id}",
                              Payload = JsonDocument.Parse($$"""{"id":"{{id}}"}""") });
        await db.SaveChangesAsync(ct);
    }
    await tx.CommitAsync(ct);
    return Results.Accepted();
}).AllowAnonymous().DisableRateLimiting();
```

**Step 3 — worker applies state, not deltas.** Re-fetch the order from Polar's API, then upsert with a version guard so an older `order.paid` can't undo a newer refund.

Not run — check before use.
```csharp
// EF Core 10: ExecuteUpdateAsync with a "newer than" guard
var rows = await db.Orders
    .Where(o => o.Provider == "polar" && o.ProviderOrderId == remote.Id && o.ProviderUpdatedAt < remote.ModifiedAt)
    .ExecuteUpdateAsync(s => s
        .SetProperty(o => o.Status, remote.Status)
        .SetProperty(o => o.ProviderUpdatedAt, remote.ModifiedAt), ct);
if (rows == 0 && !await db.Orders.AnyAsync(o => o.Provider == "polar" && o.ProviderOrderId == remote.Id, ct))
    await orders.CreateAsync(remote, ct);       // unique index makes a concurrent double-create fail safely; catch 23505 and move on
if (remote.Status == "refunded") await licences.RevokeForOrderAsync(remote.Id, ct);   // idempotent: where revoked_at is null
```

**Step 4 — prove it.** An xUnit test sends the same signed body twice and checks one licence exists.

Not run — check before use.
```csharp
[Fact]
public async Task Duplicate_delivery_creates_one_licence()
{
    await using var app = new ApiFactory();                       // WebApplicationFactory<Program> + Testcontainers Postgres
    var client = app.CreateClient();
    var (body, headers) = TestSigner.StandardWebhook("msg_123", """{"type":"order.paid","data":{"id":"ord_1"}}""", app.PolarSecret);
    for (var i = 0; i < 2; i++)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "/v1/webhooks/polar") { Content = new StringContent(body, Encoding.UTF8, "application/json") };
        foreach (var (k, v) in headers) req.Headers.TryAddWithoutValidation(k, v);
        (await client.SendAsync(req)).EnsureSuccessStatusCode();
    }
    await app.DrainJobsAsync();
    Assert.Equal(1, await app.Db.Licences.CountAsync());
}
```

**Step 5 — TypeScript edge intake (optional).** If the VPS goes down for a deploy, a Cloudflare Worker can verify and park events in a queue. The `standardwebhooks` npm package does the verification.

Not run — check before use.
```ts
import { Hono } from "hono";
import { Webhook } from "standardwebhooks";

type Env = { POLAR_WEBHOOK_SECRET: string; EVENTS: Queue };
const app = new Hono<{ Bindings: Env }>();

app.post("/webhooks/polar", async (c) => {
  const raw = await c.req.text();                         // raw body, never c.req.json() first
  const headers = Object.fromEntries(c.req.raw.headers);
  try {
    new Webhook(c.env.POLAR_WEBHOOK_SECRET).verify(raw, headers);   // throws on bad signature or old timestamp
  } catch {
    return c.body(null, 400);
  }
  await c.env.EVENTS.send({ id: headers["webhook-id"], raw });   // origin consumer dedupes on id
  return c.body(null, 202);
});
export default app;
```

**Step 6 — reconcile.** Schedule the daily reconciliation job (above) against Polar's orders list for the last 3 days and alert if it creates anything.

## Pitfalls
- **Verifying a re-serialised body.** Fix: raw bytes.
- **`==` string compare on signatures.** Fix: `CryptographicOperations.FixedTimeEquals`.
- **No timestamp tolerance** → replay. Fix: 5-minute window + dedupe.
- **Doing the work inline** and timing out → provider retries → duplicates. Fix: enqueue.
- **Trusting payload amounts/emails.** Fix: re-fetch.
- **Returning 500 for events you don't handle** → endless retries. Fix: 200 and ignore.
- **Logging full payloads forever** (emails, addresses). Fix: store briefly, then null the payload.
- **Rate-limiting the provider's IPs** into failure. Fix: exempt or a generous dedicated policy.

## Checklist
- [ ] Raw body read; signature verified in constant time with timestamp tolerance
- [ ] Event ID dedupe table; unique provider object IDs
- [ ] Enqueue + 2xx within a second or two
- [ ] Worker re-fetches state; idempotent
- [ ] Refund/dispute events revoke licences
- [ ] Daily reconciliation with alert on gaps
- [ ] Webhook failures metric + alert
- [ ] Secrets in secret store; rotation supported (multiple signatures)

## FAQ

**Should I return 200 or 202?** Any 2xx counts as delivered for Stripe, Paddle and Polar. 202 Accepted is the honest code when work is queued; what matters is replying within a few seconds (Stripe's timeout is short, roughly 10–20 s, **unverified** exact figure).

**What status code for a bad signature?** 400 (or 401). The provider retries, which helps if you were mid-rotation of the secret. Never 2xx a request you couldn't verify.

**How long should I keep `webhook_events` rows?** Keep the ID forever (it's tiny and blocks replays), but null the `payload` after about 30 days. Payloads hold names, emails and addresses, so keeping them longer needs a reason under UK GDPR — see [[GDPR and Data Protection for Small Apps]].

**Do I need a queue product (RabbitMQ, SQS)?** No. A Postgres jobs table with `for update skip locked` is enough up to thousands of events per minute. See [[Background Jobs and Queues]].

**What if I restore the database from last night's backup?** Your dedupe table is now behind. Run reconciliation for the gap and let the unique indexes absorb duplicates. See [[Backups and Disaster Recovery]].

**Can I allowlist provider IP ranges instead of checking signatures?** Use both if you like, but signatures are the real control. IP lists change and don't stop replays.

**How do I rotate a webhook secret without downtime?** Add the new secret, accept either for a window (Paddle and Standard Webhooks can send several signatures), then remove the old one. Store both in env vars like `Polar__WebhookSecret` and `Polar__WebhookSecretPrevious`.

**Is it worth paying for Svix or Hookdeck?** For receiving, rarely; the code above is small. For sending webhooks to many customers with a portal, a hosted service saves weeks. Check current pricing yourself (**unverified**).

**Does the leaderboard or telemetry need webhooks?** Usually not. Webhooks are for third parties telling you something changed; your own clients should call your API directly.

## What great looks like

An AI-built webhook integration is production-grade only when every line below can be shown (test, log line or config), not just claimed:

| Area | Acceptance check |
|---|---|
| Authenticity | Unit tests cover: valid signature, wrong secret, body changed by one byte, timestamp 6 min old, two signatures during rotation (one valid) |
| Speed | p99 handler time under 1 s at the endpoint (it only verifies, inserts and enqueues) |
| Exactly-once *effect* | Integration test sends the same delivery 2–3 times concurrently; one row, one email, one licence |
| Order independence | Test delivers `refunded` before `paid`; final state is refunded |
| Re-fetch | Worker reads money/state from the provider API, never from the POST body alone |
| Unknown events | Unhandled `type` returns 2xx and is logged at debug, not 500 |
| Safety net | Scheduled reconciliation exists, runs, and alerts on any gap it fills |
| Observability | Metrics: deliveries received, signature failures, queue lag, processing failures; alert on failures > 0 for 15 min |
| Privacy | Payload column nulled after a fixed retention (e.g. 30 days); no full payloads in logs |
| Secrets | Secret in a secret store; a previous-secret slot exists for rotation |
| Sending (if offered) | Signed, retried with backoff + jitter, SSRF-guarded, delivery log visible to the customer, endpoint auto-disabled after repeated failure with an email |

## Stripe specifics re-checked 2026-12-01

From Stripe's webhook guide (read 2026-12-01):
- **Retries:** live mode retries for up to **three days** with exponential backoff; sandbox retries **three times over a few hours**. Manual resend works for 15 days in the Dashboard and 30 days with `stripe events resend`.
- **Redirects count as failures** (3xx = failed delivery). Register the final URL, including the trailing-slash form your framework expects.
- **TLS 1.2 or 1.3** only, valid certificate chain required.
- **Thin vs snapshot events.** New event destinations offer a *thin* payload (recommended by Stripe for new integrations) that carries only a reference; you call `fetchRelatedObject()` / `fetch_related_object()` to load current state. That is the same "re-fetch" rule this note already gives. *Snapshot* events carry the object as it was at event time. Thin events need their own endpoint.
- **Up to 16 event destinations** per account.
- **Duplicates:** besides re-delivery of one event, Stripe can occasionally generate **two separate Event objects** for one change. Dedupe on `event.id` *and* make the handler idempotent on `(event.type, data.object.id)` or on your own business key.
- **Ordering:** `created` has one-second resolution, so distinct events can share it; never use it to order or dedupe.
- **Signature header** can include extra unsigned debug entries (`secret`, `destination`, `payload`). Only `t` and `v1` matter; ignore `v0` (sandbox-only fake) and any unknown entries. Never parse the header assuming a fixed order or count.
- **Secret rotation:** "Roll secret" can keep the old secret valid for **up to 7 days**; Stripe sends one `v1` signature per active secret.
- **Tolerance:** libraries default to **5 minutes**; a tolerance of `0` disables the recency check entirely. Keep server clocks on NTP.

## Same pattern in Node (Fastify) and Python (FastAPI)

The raw-body trap is the most common failure in JavaScript and Python frameworks because they parse JSON before your handler runs.

Not run — check before use.
```ts
// Fastify 5: keep the raw buffer for one route only
import Fastify from "fastify";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const app = Fastify({ logger: true, bodyLimit: 512 * 1024 });

app.register(async (scope) => {
  // Inside this plugin scope, application/json arrives as a Buffer, not an object
  scope.addContentTypeParser("application/json", { parseAs: "buffer" }, (_req, body, done) => done(null, body));

  scope.post("/v1/webhooks/stripe", async (req, reply) => {
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body as Buffer, req.headers["stripe-signature"] as string,
                                             process.env.STRIPE_WEBHOOK_SECRET!);
    } catch {
      req.log.warn("stripe signature invalid");
      return reply.code(400).send();
    }
    // insert into webhook_events ... on conflict do nothing; enqueue job in the same transaction
    await enqueueIfNew("stripe", event.id, { id: event.id, type: event.type });
    return reply.code(200).send();
  });
});
```

Not run — check before use.
```python
# FastAPI: read the raw bytes from the Request, never declare a Pydantic body parameter here
import os, stripe
from fastapi import FastAPI, Request, Response

app = FastAPI()
client = stripe.StripeClient(os.environ["STRIPE_SECRET_KEY"])
WHSEC = os.environ["STRIPE_WEBHOOK_SECRET"]

@app.post("/v1/webhooks/stripe")
async def stripe_webhook(request: Request) -> Response:
    raw = await request.body()
    if len(raw) > 512_000:
        return Response(status_code=413)
    try:
        event = stripe.Webhook.construct_event(raw, request.headers.get("stripe-signature", ""), WHSEC)
    except (ValueError, stripe.SignatureVerificationError):
        return Response(status_code=400)
    await enqueue_if_new(source="stripe", event_id=event["id"], payload={"id": event["id"], "type": event["type"]})
    return Response(status_code=200)
```

`enqueue_if_new` / `enqueueIfNew` is the same SQL as the C# version: `insert ... on conflict do nothing` into `webhook_events`, and if a row was inserted, insert the job in the same transaction (see [[Background Jobs and Queues]] for a Postgres queue in each language).

## Second worked example — Discord bot premium tier paid through Stripe

**Goal:** a Discord bot sells a "Premium server" subscription on its website. Stripe subscription events must turn premium on and off for the right guild, even though the bot runs as several shards and the web API restarts during deploys. Background on the bot side: [[Discord Bot Architecture and Scaling]] and [[Discord Bot Monetisation and Growth]].

1. **Checkout carries the guild.** The website creates a Checkout Session with `client_reference_id = guild_id` and `subscription_data.metadata.guild_id`. Never trust a guild ID typed by the user at fulfilment time; it was chosen, and permission-checked (Manage Server), when the session was created.
2. **Webhook intake** (FastAPI above) handles `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.
3. **Worker applies state, not deltas.** For any of those events, fetch the subscription from Stripe, then write one row:

Not run — check before use.
```sql
create table guild_entitlements (
  guild_id bigint primary key,                    -- Discord snowflake fits in bigint
  stripe_subscription_id text not null unique,
  status text not null,                           -- active | past_due | canceled
  current_period_end timestamptz not null,
  provider_updated_at timestamptz not null
);
-- Upsert with a "newer than" guard so a late event can't undo a newer one
insert into guild_entitlements as g (guild_id, stripe_subscription_id, status, current_period_end, provider_updated_at)
values ($1, $2, $3, $4, $5)
on conflict (guild_id) do update
  set status = excluded.status,
      current_period_end = excluded.current_period_end,
      provider_updated_at = excluded.provider_updated_at,
      stripe_subscription_id = excluded.stripe_subscription_id
  where g.provider_updated_at < excluded.provider_updated_at;
```

4. **Tell the shards.** After the upsert, publish `entitlement.changed {guild_id}` on Redis pub/sub (or Postgres `NOTIFY`). The shard that owns the guild drops its cached entitlement. Shards *also* re-read the row with a short TTL (60 s), so a lost pub/sub message only delays the change by a minute.
5. **Grace period.** Treat `past_due` as premium for the dunning window (e.g. 7 days) so a failed card does not instantly break a server's features; switch off on `canceled` or after `current_period_end` plus grace.
6. **Discord's own entitlements.** If premium is also sold through Discord's native monetisation (SKUs), Discord sends entitlement events over the gateway and its own webhook events. Store both sources in the same table with a `source` column and grant premium if *either* is active. Check Discord's current developer docs for event names (**unverified** here).
7. **Prove it.** Test: deliver `subscription.deleted` then an older `subscription.updated (active)`; the guild must end without premium.

## Common AI mistakes

| Mistake | Why it happens | Fix |
|---|---|---|
| `app.use(express.json())` / Fastify default parser / FastAPI Pydantic body on the webhook route | Copying a normal JSON route | Raw bytes on that route only |
| Comparing signatures with `==` / `===` | Looks fine in tests | `crypto.timingSafeEqual`, `hmac.compare_digest`, `CryptographicOperations.FixedTimeEquals` (check equal lengths first in Node) |
| Doing fulfilment, emails and Discord API calls inside the request | "It works locally" | Enqueue, return 2xx |
| Deduping on the *payload* hash | Retries re-sign with a new timestamp, and Stripe can emit two event objects | Dedupe on event ID plus idempotent business keys |
| Using event `created` to order | Seconds resolution, unordered delivery | Re-fetch state; version guard on the provider's `updated` field |
| Hard-coding `whsec_...` in code or a test fixture committed to git | Convenience | Env var / secret store; tests generate their own secret |
| Returning 500 for an unknown event type | Default `switch` throws | 2xx + log |
| One shared secret across test and live | Copy-paste | Stripe issues a different secret per endpoint and mode |
| Forgetting CSRF exemption (Django, Rails, ASP.NET MVC antiforgery) | Framework default | Exempt the webhook route only |
| Behind a proxy that rewrites or decompresses the body | Ingress "helpfully" re-encodes | Pass the body through untouched; verify on the app, not after transformation |

## More FAQ

**Thin or snapshot events for a new Stripe integration?** Thin, if your SDK version supports it: they force the re-fetch pattern and avoid API-version mismatches in payloads. Use snapshot when a third-party tool needs the full object or you rely on `previous_attributes`.

**My serverless function cold-starts slowly; will webhooks time out?** Possibly. Keep the webhook function tiny (verify + queue send), or put intake on an always-warm edge runtime (the Hono Worker above) and process from the queue.

**Can one endpoint serve several providers?** Prefer one route per provider (`/webhooks/stripe`, `/webhooks/polar`): different verification, different secrets, cleaner metrics.

**What about GitHub, Twitch or Discord interaction webhooks?** Same skeleton, different signature: GitHub uses `X-Hub-Signature-256` (HMAC-SHA256 of the body), Twitch EventSub signs `message_id + timestamp + body` and sends a challenge on subscribe, Discord interactions use Ed25519 over `timestamp + body` and expect a reply within 3 seconds. Check each provider's docs (exact header names **unverified** in this pass).

**Should a webhook endpoint sit behind my auth middleware?** No. It is anonymous by design; the signature is the authentication. Make sure global auth middleware does not reject it before verification runs.

## Unverified / changes fast
- Paddle signature format details and SDK availability for .NET.
- Which providers implement Standard Webhooks exactly (Polar commonly cited).
- Stripe.net `ConstructEvent` parameter names and API-version behaviour in your SDK version.
- Svix pricing.
- Stripe's exact webhook timeout and retry schedule (documented as retries for up to 3 days in live mode, as remembered).
- The `standardwebhooks` npm package's API shape (`new Webhook(secret).verify(body, headers)` as remembered).
- Stripe thin-event SDK method names (`parse_event_notification`, `fetch_related_object`) — taken from Stripe's docs on 2026-12-01, but SDK versions differ.
- GitHub, Twitch and Discord signature header names and timeouts (from memory).
- Discord native-monetisation entitlement event names.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe section: idempotency keys and dated API versions, the same ideas you apply on the receiving side.
- [[Reference Repos - Backends and APIs]] — Keygen and Lago both receive payment webhooks and turn them into entitlements; read their handlers.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — why reconciliation matters when a provider or your host has a long outage.
- [[Standards, RFCs and Specs Every App Developer Meets]] — HTTP status semantics and HMAC.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — exponential backoff with jitter for your own retries.
- Standard Webhooks spec — https://www.standardwebhooks.com/
- Stripe webhooks guide — https://docs.stripe.com/webhooks
- Paddle signature verification — https://developer.paddle.com/webhooks/signature-verification

## Sources
- https://docs.stripe.com/webhooks — re-read 2026-12-01: 3-day live retries, sandbox 3 retries, 15/30-day manual resend, 3xx = failure, TLS 1.2+, 16 destinations, thin vs snapshot, 5-minute default tolerance, 7-day secret roll overlap, duplicate event objects.
- https://www.standardwebhooks.com/ — Standard Webhooks spec (not re-read this pass; verify header/signature details)
- https://docs.stripe.com/webhooks — Stripe webhook verification and retries (not re-read this pass)
- https://developer.paddle.com/webhooks/signature-verification — Paddle signature verification (not re-read this pass)
- https://api-security.owasp.org/editions/2023/en/0x11-t10 — API10 unsafe consumption, API7 SSRF (earlier pass)

## Related
- [[Backend & Data MOC]] · [[Licence Server and Activation Backend]] · [[Background Jobs and Queues]]
- [[Monetisation and Payments]] · [[Backend Services and Auth]] · [[API Security Hardening Checklist]]
- [[Schema Design Indexes and Migrations]] · [[Backups and Disaster Recovery]] · [[Designing APIs and SDKs]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — what to do with subscription events once verified (entitlement sync)
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Monetisation and Growth]] — premium entitlements across shards
- [[Node and TypeScript APIs with Hono and Fastify]]
