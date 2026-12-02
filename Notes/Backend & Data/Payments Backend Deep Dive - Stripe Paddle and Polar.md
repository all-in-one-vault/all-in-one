---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, backend, payments, subscriptions, stripe, paddle, polar]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "The server side of taking money with Stripe, Paddle Billing and Polar: checkout sessions, subscription states, proration modes, trials, dunning and grace periods, tax IDs, and one entitlement-sync function that turns webhooks into licence state, with ASP.NET Core 10 / EF Core 10 and TypeScript code."
use-when: ["adding subscriptions or one-off checkout to a desktop app, SaaS or game tool", "mapping Stripe/Paddle/Polar subscription statuses to licence or feature access", "handling upgrades, downgrades and proration", "designing trials, failed-payment grace periods and dunning", "collecting VAT/tax IDs from business buyers", "switching payment provider without rewriting the app"]
stack: [csharp, dotnet, aspnet-core, efcore, typescript, stripe, paddle, polar, postgres]
level: intermediate
---

# Payments Backend Deep Dive - Stripe Paddle and Polar

> [!summary] TL;DR
> - **The provider owns billing; you own entitlements.** Keep a small mirror (`billing_customers`, `subscriptions`) and one function, `SyncCustomerAsync(customer)`, that **re-fetches state from the provider and recomputes access**. Every webhook just calls it. Never apply webhook payloads as deltas.
> - **Pick by tax burden first:** Paddle and Polar are **merchants of record** (they collect and pay VAT/sales tax); Stripe makes **you** the seller unless you use Stripe Managed Payments. Fees are in [[Payment Providers Compared - Fees Table]].
> - **Proration words differ:** Stripe `proration_behavior` = `create_prorations` | `always_invoice` | `none`. Paddle `proration_billing_mode` is **required** on item changes = `prorated_immediately` | `prorated_next_billing_period` | `full_immediately` | `full_next_billing_period` | `do_not_bill`.
> - **Access rule that survives everything:** `active` or `trialing` → full; `past_due` → full until a grace deadline (7–14 days); `canceled` with `period_end` in the future → full until then; anything else → free tier. Data is never deleted.
> - **Polar** sends one event, `customer.state_changed`, carrying active subscriptions and granted benefits (including licence keys). **Stripe** has an Entitlements API with `entitlements.active_entitlement_summary.updated`. Paddle has neither: map price IDs to features yourself.

## Use this note when
- You are wiring a checkout and subscription system into your own ASP.NET Core or TypeScript backend.
- You need to decide what "past due", "paused" or "cancelled at period end" means for the app.
- You are adding seat-based or tiered plans and need upgrades/downgrades to bill correctly.
- Wrong note? Fees and who is merchant of record: [[Payment Providers Compared - Fees Table]]. Raw webhook signature checks and dedupe: [[Webhooks Receiving and Sending Reliably]]. Turning access into signed licence tokens: [[Licence Server and Activation Backend]]. Mobile store billing: [[In-app Purchases and Subscriptions]]. Pricing strategy: [[Pricing Models for Desktop Utilities]], [[Subscriptions vs One-Time vs Lifetime Deals]]. Seats and organisations: [[Multi-Tenant and Team Accounts]].

## The mental model

Three layers, never mixed:

| Layer | Owner | Examples | Rule |
|---|---|---|---|
| **Billing** | Provider | customers, prices, subscriptions, invoices, payment methods, tax | Change it only through the provider API or its hosted portal |
| **Mirror** | You (cache) | `billing_customers`, `subscriptions` rows | Overwritten from the provider on every sync; safe to wipe and rebuild |
| **Entitlements** | You (truth for the app) | `entitlements(user/org, feature, source, valid_until)` | Derived from the mirror by one pure function; the app and licence server read only this |

Why: webhooks are at-least-once, unordered and sometimes days late. If every event triggers "fetch the customer's current subscriptions, recompute entitlements, upsert", order stops mattering and duplicates are harmless. This is the pattern Stripe's own Entitlements docs and Polar's customer-state docs push you towards.

## Provider concepts side by side

| Concept | Stripe | Paddle Billing | Polar |
|---|---|---|---|
| Who is the seller | You (or Stripe with Managed Payments) | Paddle (MoR) | Polar (MoR) |
| Catalogue | Product + Price (`lookup_key` for stable names) | Product + Price (`pri_…`) | Product (with prices) + Benefits |
| Hosted checkout | Checkout Session (`mode: payment` / `subscription`) | Paddle.js overlay or inline, opened with a transaction or price list | Checkout session / checkout link |
| Link checkout to your user | `client_reference_id` + `metadata` + `customer` | `customData` on the transaction | `external_customer_id` / `customer_external_id`, `metadata` (**check field name per API version**) |
| Self-service | Customer Portal session | Customer portal (hosted) | Customer portal |
| Subscription statuses | `incomplete`, `incomplete_expired`, `trialing`, `active`, `past_due`, `unpaid`, `canceled`, `paused` | `trialing`, `active`, `past_due`, `paused`, `canceled` | `incomplete`, `trialing`, `active`, `past_due`, `canceled`, `unpaid` (**unverified** full list) |
| Plan change | `subscription.update` with `items` + `proration_behavior` | `PATCH /subscriptions/{id}` with `items` + `proration_billing_mode` (required) | Update subscription product; proration behaviour set per org or per call (**unverified**) |
| Failed payments | Smart Retries + emails, then cancel / mark `unpaid` / leave `past_due` (dashboard setting) | Built-in payment recovery, then `canceled` | Retries, `past_due`, then revoke (**unverified** timings) |
| Tax IDs | `tax_id_collection[enabled]=true` on Checkout; `customer.tax_ids` | Business buyers enter tax ID in checkout; Paddle applies reverse charge | Business purchase option in checkout (**unverified** details) |
| Access helper | Entitlements API (Features attached to Products) | None: map `price_id` → features yourself | Benefits (licence keys, files, Discord, GitHub, custom) + customer state |
| Webhook signature | `Stripe-Signature` (SDK `EventUtility.ConstructEvent`) | `Paddle-Signature` (`ts=…;h1=…` HMAC) | Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`) |
| Official .NET SDK | Yes, `Stripe.net` | No official .NET SDK (use `HttpClient`; **check** for one before starting) | No official .NET SDK; official TS SDK `@polar-sh/sdk` |

## Checkout: always create it on the server

1. The app (or website) calls **your** API: `POST /v1/billing/checkout { plan: "pro_yearly" }` with the user's token.
2. Your API maps `plan` to a provider price ID (never accept a raw price ID from the client), finds or creates the provider customer for this user, and creates the session.
3. The browser goes to the hosted page. Success URL lands on a page that says "Activating…" and **polls your API**; it does not grant anything itself.
4. The webhook arrives → `SyncCustomerAsync` → entitlements updated → the polling page flips to "You're Pro". For a desktop app, the app's next licence refresh picks it up (or push a poke over SSE, see [[API Styles and Realtime]]).

Create the provider customer **once per user (or per org)** and store the mapping. Reusing the customer keeps payment methods, tax IDs and the portal history in one place, and stops duplicate trials.

## Subscription states → access

| Provider state | Access | Why |
|---|---|---|
| `trialing` | Full | Trial is real access |
| `active` | Full | |
| `active` + `cancel_at_period_end` (Stripe) / scheduled cancel (Paddle) | Full until `current_period_end` | They paid for the period; show "ends on 2027-01-12" and a resubscribe button |
| `past_due` | Full until `grace_until` = first failure + 7–14 days, then free tier | Most failures are expired cards; cutting access instantly causes chargebacks and churn |
| `unpaid` (Stripe) | Free tier | Retries exhausted, sub kept for records |
| `paused` | Free tier | User or you paused billing |
| `incomplete` (Stripe first payment needs 3DS/SCA) | None yet | Becomes `active` or `incomplete_expired` within ~23 hours |
| `canceled` after period end | Free tier | Keep their data and settings |

One-off purchases (lifetime licences) skip all this: a paid order creates an entitlement with `valid_until = null`, removed only by refund or chargeback (see the refund table in [[Licence Server and Activation Backend]]).

## Proration, upgrades and downgrades

| Change | Usual choice | Stripe | Paddle |
|---|---|---|---|
| Upgrade (monthly → higher tier) | Charge the difference now | `proration_behavior: "always_invoice"` | `prorated_immediately` |
| Downgrade | Apply at renewal, no refund | Use a **subscription schedule** (phase 2 = cheaper price) or change with `none` at renewal | `full_next_billing_period` or schedule the change |
| Monthly → yearly | Bill the year now, credit unused month | `always_invoice` + `billing_cycle_anchor: "now"` | `prorated_immediately` |
| Add seats | Charge prorated now | `always_invoice` on quantity change | `prorated_immediately` |
| Remove seats | Credit at renewal or no credit | `create_prorations` (credit on next invoice) or `none` | `prorated_next_billing_period` or `do_not_bill` |
| Free change (support fix) | No charge | `none` | `do_not_bill` |

Paddle rules from its docs (checked 2026-11): `do_not_bill` is the **only** mode allowed on a paused subscription; a subscription with a scheduled change only accepts `do_not_bill`, `full_immediately` or `prorated_immediately`; prices with allowances can't be prorated. Paddle calculates proration to the minute.

Preview before you charge: Stripe `invoices.createPreview` (newer name for "upcoming invoice", **check** your API version) and Paddle `PATCH …/preview` return the amount so the UI can say "You'll be charged £4.17 today".

## Trials

| Question | Stripe | Paddle | Polar |
|---|---|---|---|
| Where set | `subscription_data.trial_period_days` on the Checkout Session | Trial period on the price | Trial on the product/price (**unverified**: added 2025) |
| Card required? | Optional: `payment_method_collection: "if_required"` + `trial_settings.end_behavior.missing_payment_method: "cancel" | "pause" | "create_invoice"` | Card required by default (**check** current no-card option) | **Check** |
| Abuse control | One trial per customer: check your own `trial_used_at` on the user/org before creating the session | Same | Same |

Card-less trials convert worse but bring more sign-ups; for a desktop utility a **server-issued, card-less 14-day trial** inside your own licence server is often simpler than a provider trial (see [[Licence Server and Activation Backend]]). Use provider trials when you want automatic conversion to paid.

## Dunning and grace

- Turn on the provider's retries and failed-payment emails (Stripe Smart Retries; Paddle payment recovery). Don't build your own retry schedule.
- On `past_due`, set `grace_until` once (don't extend it on each retry event). In-app: a yellow banner "Payment failed — update card" linking to a **portal session your API creates**.
- When grace ends, a daily job ([[Background Jobs and Queues]]) recomputes entitlements, so access drops even if no webhook arrives.
- Stripe dashboard: decide what happens after the last retry: cancel, mark `unpaid`, or leave `past_due`. "Cancel" is simplest for small apps.
- Send your own "access paused" email only when access actually changes ([[Transactional Email for Apps]]).

## Tax IDs and invoices

- **Paddle / Polar (MoR):** they are the seller on the invoice. Let business buyers enter their VAT number in checkout; the MoR applies reverse charge and issues the invoice. You store nothing tax-related except the country for analytics.
- **Stripe (you are the seller):** enable Stripe Tax and `tax_id_collection[enabled]=true` + `customer_update[name]=auto` + `billing_address_collection=required` on Checkout. Stripe validates EU VAT numbers against VIES and UK numbers against HMRC asynchronously (**check** current validation behaviour). You must register for VAT/OSS where thresholds apply: see [[VAT and Sales Tax for Software Sellers]].
- Keep invoices downloadable from the portal; don't build your own PDFs.

## Data model (EF Core 10)

Not run — check before use.
```csharp
// Billing/BillingModels.cs
public sealed class BillingCustomer
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid AccountId { get; set; }                 // user or organisation that pays
    public required string Provider { get; set; }       // "stripe" | "paddle" | "polar"
    public required string ProviderCustomerId { get; set; }
    public DateTimeOffset? TrialUsedAt { get; set; }
    public DateTimeOffset? LastSyncedAt { get; set; }
}

public sealed class SubscriptionMirror
{
    public required string Provider { get; set; }
    public required string ProviderSubscriptionId { get; set; }   // PK with Provider
    public Guid AccountId { get; set; }
    public required string Status { get; set; }                   // provider's raw status
    public required string PlanKey { get; set; }                  // your stable key, e.g. "pro"
    public int Quantity { get; set; } = 1;
    public DateTimeOffset? CurrentPeriodEnd { get; set; }
    public bool CancelAtPeriodEnd { get; set; }
    public DateTimeOffset? GraceUntil { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

public sealed class Entitlement
{
    public Guid AccountId { get; set; }
    public required string Feature { get; set; }        // "pro", "seats", "cloud_sync"
    public int Value { get; set; } = 1;                 // e.g. seat count
    public required string Source { get; set; }         // "stripe:sub_123", "order:…", "comp:admin"
    public DateTimeOffset? ValidUntil { get; set; }     // null = lifetime
}

// In OnModelCreating:
// b.Entity<BillingCustomer>().HasIndex(x => new { x.Provider, x.ProviderCustomerId }).IsUnique();
// b.Entity<BillingCustomer>().HasIndex(x => new { x.AccountId, x.Provider }).IsUnique();
// b.Entity<SubscriptionMirror>().HasKey(x => new { x.Provider, x.ProviderSubscriptionId });
// b.Entity<Entitlement>().HasKey(x => new { x.AccountId, x.Feature, x.Source });
```

## The access function (pure, testable)

Not run — check before use.
```csharp
// Billing/AccessRules.cs — the only place that decides access from billing state
public static class AccessRules
{
    public static (bool HasAccess, DateTimeOffset? Until) Evaluate(SubscriptionMirror s, DateTimeOffset now) => s.Status switch
    {
        "active" or "trialing" => (true, s.CancelAtPeriodEnd ? s.CurrentPeriodEnd : s.CurrentPeriodEnd?.AddDays(3)),
        "past_due" when s.GraceUntil is { } g && g > now => (true, g),
        "canceled" when s.CurrentPeriodEnd is { } end && end > now => (true, end),
        _ => (false, null)
    };

    // Plan key → features. Keep this table in code (or config) so the app, licence server and tests agree.
    public static IReadOnlyList<(string Feature, int Value)> FeaturesFor(string planKey, int quantity) => planKey switch
    {
        "pro"  => [("pro", 1), ("cloud_sync", 1)],
        "team" => [("pro", 1), ("cloud_sync", 1), ("seats", quantity)],
        _ => []
    };
}
```

`CurrentPeriodEnd + 3 days` on active subs gives slack for a late renewal webhook; the licence token lifetime is capped by `Until` (see [[Licence Server and Activation Backend]]).

## Stripe: checkout, portal and sync (ASP.NET Core 10)

Not run — check before use.
```csharp
// dotnet add package Stripe.net
// Program.cs: builder.Services.AddSingleton<IStripeClient>(new StripeClient(builder.Configuration["Stripe:SecretKey"]));
using Stripe;
using Stripe.Checkout;

var billing = app.MapGroup("/v1/billing").RequireAuthorization();

billing.MapPost("/checkout", async (CheckoutRequest req, ClaimsPrincipal user, AppDb db, IStripeClient stripe,
                                     IConfiguration cfg, CancellationToken ct) =>
{
    var accountId = user.GetAccountId();
    var priceLookup = req.Plan switch { "pro_monthly" => "pro_monthly_gbp", "pro_yearly" => "pro_yearly_gbp", _ => null };
    if (priceLookup is null) return Results.Problem("Unknown plan", statusCode: 400);

    var prices = await new PriceService(stripe).ListAsync(new PriceListOptions { LookupKeys = [priceLookup], Active = true }, cancellationToken: ct);
    var customer = await EnsureStripeCustomerAsync(db, stripe, accountId, user.GetEmail(), ct);

    var opts = new SessionCreateOptions
    {
        Mode = "subscription",
        Customer = customer.ProviderCustomerId,
        ClientReferenceId = accountId.ToString(),
        LineItems = [new() { Price = prices.Data[0].Id, Quantity = 1 }],
        SubscriptionData = new()
        {
            Metadata = new() { ["account_id"] = accountId.ToString() },
            TrialPeriodDays = customer.TrialUsedAt is null ? 14 : null
        },
        TaxIdCollection = new() { Enabled = true },
        CustomerUpdate = new() { Name = "auto", Address = "auto" },
        AutomaticTax = new() { Enabled = true },             // only if Stripe Tax is set up
        AllowPromotionCodes = true,
        SuccessUrl = $"{cfg["App:WebUrl"]}/billing/success?session_id={{CHECKOUT_SESSION_ID}}",
        CancelUrl = $"{cfg["App:WebUrl"]}/pricing"
    };
    var session = await new SessionService(stripe).CreateAsync(opts,
        new RequestOptions { IdempotencyKey = $"checkout:{accountId}:{req.Plan}:{req.ClientNonce}" }, ct);
    return Results.Ok(new { url = session.Url });
});

billing.MapPost("/portal", async (ClaimsPrincipal user, AppDb db, IStripeClient stripe, IConfiguration cfg, CancellationToken ct) =>
{
    var c = await db.BillingCustomers.SingleOrDefaultAsync(x => x.AccountId == user.GetAccountId() && x.Provider == "stripe", ct);
    if (c is null) return Results.NotFound();
    var portal = await new Stripe.BillingPortal.SessionService(stripe).CreateAsync(
        new() { Customer = c.ProviderCustomerId, ReturnUrl = $"{cfg["App:WebUrl"]}/account" }, cancellationToken: ct);
    return Results.Ok(new { url = portal.Url });
});

static async Task<BillingCustomer> EnsureStripeCustomerAsync(AppDb db, IStripeClient stripe, Guid accountId, string email, CancellationToken ct)
{
    var existing = await db.BillingCustomers.SingleOrDefaultAsync(x => x.AccountId == accountId && x.Provider == "stripe", ct);
    if (existing is not null) return existing;
    var created = await new CustomerService(stripe).CreateAsync(
        new CustomerCreateOptions { Email = email, Metadata = new() { ["account_id"] = accountId.ToString() } },
        new RequestOptions { IdempotencyKey = $"customer:{accountId}" }, ct);
    var row = new BillingCustomer { AccountId = accountId, Provider = "stripe", ProviderCustomerId = created.Id };
    db.BillingCustomers.Add(row);
    await db.SaveChangesAsync(ct);          // unique index on (AccountId, Provider) catches a race; retry reads the winner
    return row;
}

public sealed record CheckoutRequest(string Plan, string ClientNonce);
```

The worker that handles **every** Stripe subscription-related event (`customer.subscription.created/updated/deleted`, `invoice.paid`, `invoice.payment_failed`, `checkout.session.completed`, `entitlements.active_entitlement_summary.updated`) does the same thing: find the customer ID, call `SyncStripeCustomerAsync`.

Not run — check before use.
```csharp
// Billing/StripeSync.cs
public sealed class StripeSync(AppDb db, IStripeClient stripe, TimeProvider clock, ILogger<StripeSync> log)
{
    public async Task SyncCustomerAsync(string stripeCustomerId, CancellationToken ct)
    {
        var bc = await db.BillingCustomers.SingleOrDefaultAsync(x => x.Provider == "stripe" && x.ProviderCustomerId == stripeCustomerId, ct);
        if (bc is null) { log.LogWarning("Unknown Stripe customer {Id}", stripeCustomerId); return; }
        var now = clock.GetUtcNow();

        var subs = await new SubscriptionService(stripe).ListAsync(new SubscriptionListOptions
        {
            Customer = stripeCustomerId, Status = "all", Limit = 20, Expand = ["data.items.data.price"]
        }, cancellationToken: ct);

        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            foreach (var s in subs.Data)
            {
                var item = s.Items.Data[0];
                var row = await db.Subscriptions.FindAsync(["stripe", s.Id], ct)
                          ?? db.Subscriptions.Add(new SubscriptionMirror { Provider = "stripe", ProviderSubscriptionId = s.Id,
                                                                           Status = s.Status, PlanKey = "" }).Entity;
                var wasPastDue = row.Status == "past_due";
                row.AccountId = bc.AccountId;
                row.Status = s.Status;
                row.PlanKey = item.Price.LookupKey?.Split('_')[0] ?? "unknown";   // "pro_monthly_gbp" → "pro"
                row.Quantity = (int)(item.Quantity);
                row.CurrentPeriodEnd = item.CurrentPeriodEnd;    // period fields moved to items in newer API versions — check yours
                row.CancelAtPeriodEnd = s.CancelAtPeriodEnd;
                row.GraceUntil = s.Status == "past_due" ? (wasPastDue ? row.GraceUntil : now.AddDays(10)) : null;
                row.UpdatedAt = now;
                if (s.TrialStart is not null) bc.TrialUsedAt ??= s.TrialStart;
            }
            await RecomputeEntitlementsAsync(bc.AccountId, now, ct);
            bc.LastSyncedAt = now;
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });
    }

    private async Task RecomputeEntitlementsAsync(Guid accountId, DateTimeOffset now, CancellationToken ct)
    {
        var subs = await db.Subscriptions.Where(x => x.AccountId == accountId && x.Provider == "stripe").ToListAsync(ct);
        await db.Entitlements.Where(e => e.AccountId == accountId && e.Source.StartsWith("stripe:")).ExecuteDeleteAsync(ct);
        foreach (var s in subs)
        {
            var (ok, until) = AccessRules.Evaluate(s, now);
            if (!ok) continue;
            foreach (var (feature, value) in AccessRules.FeaturesFor(s.PlanKey, s.Quantity))
                db.Entitlements.Add(new Entitlement { AccountId = accountId, Feature = feature, Value = value,
                                                      Source = $"stripe:{s.ProviderSubscriptionId}", ValidUntil = until });
        }
        db.Jobs.Add(new Job { Kind = "entitlements_changed", DedupeKey = $"ent:{accountId}:{now.ToUnixTimeSeconds()}",
                              Payload = JsonSerializer.SerializeToDocument(new { accountId }) });   // pokes clients, emails on change
    }
}
```

`ExecuteDeleteAsync` runs immediately inside the open transaction, so the delete + re-insert is atomic with the commit. Only entitlements from this source are replaced, so admin comps (`comp:admin`) and lifetime orders survive.

## Paddle: change plan with proration (HttpClient)

Not run — check before use.
```csharp
// Billing/PaddleClient.cs — Paddle Billing API v1 (sandbox: https://sandbox-api.paddle.com)
public sealed class PaddleClient(HttpClient http)   // BaseAddress + "Authorization: Bearer {PADDLE_API_KEY}" set in AddHttpClient
{
    public async Task<JsonDocument> ChangePlanAsync(string subscriptionId, string newPriceId, int quantity,
                                                    string prorationMode, bool previewOnly, CancellationToken ct)
    {
        var body = new
        {
            items = new[] { new { price_id = newPriceId, quantity } },     // full replacement list of items
            proration_billing_mode = prorationMode                         // required when items change
        };
        var path = previewOnly ? $"subscriptions/{subscriptionId}/preview" : $"subscriptions/{subscriptionId}";
        using var res = await http.PatchAsJsonAsync(path, body, ct);
        var json = await res.Content.ReadFromJsonAsync<JsonDocument>(ct);
        if (!res.IsSuccessStatusCode)
            throw new InvalidOperationException($"Paddle {res.StatusCode}: {json?.RootElement.GetProperty("error").GetProperty("code")}");
        return json!;
    }

    public Task<JsonDocument?> GetSubscriptionAsync(string id, CancellationToken ct) =>
        http.GetFromJsonAsync<JsonDocument>($"subscriptions/{id}", ct);
}

// Upgrade endpoint: preview first in the UI, then confirm with the same arguments
billing.MapPost("/paddle/change-plan", async (ChangePlan req, ClaimsPrincipal user, AppDb db, PaddleClient paddle, CancellationToken ct) =>
{
    var sub = await db.Subscriptions.SingleOrDefaultAsync(s => s.AccountId == user.GetAccountId() && s.Provider == "paddle"
                                                               && (s.Status == "active" || s.Status == "trialing"), ct);
    if (sub is null) return Results.NotFound();
    var priceId = PlanCatalog.PaddlePriceFor(req.Plan) ?? throw new BadHttpRequestException("Unknown plan");
    var isUpgrade = PlanCatalog.Rank(req.Plan) > PlanCatalog.Rank(sub.PlanKey);
    var mode = isUpgrade ? "prorated_immediately" : "full_next_billing_period";
    var result = await paddle.ChangePlanAsync(sub.ProviderSubscriptionId, priceId, req.Quantity, mode, req.PreviewOnly, ct);
    // Don't update entitlements here: the subscription.updated webhook → PaddleSync does it.
    return Results.Ok(result.RootElement.GetProperty("data"));
});
public sealed record ChangePlan(string Plan, int Quantity, bool PreviewOnly);
```

Paddle webhook events to subscribe to: `subscription.created`, `subscription.updated`, `subscription.activated`, `subscription.past_due`, `subscription.paused`, `subscription.resumed`, `subscription.canceled`, `transaction.completed`, `adjustment.created` / `adjustment.updated` (refunds and chargebacks). Each one → re-fetch `GET /subscriptions/{id}` → same mirror + `RecomputeEntitlementsAsync`.

## Polar: checkout and customer state (TypeScript)

Not run — check before use.
```ts
// npm i @polar-sh/sdk hono
import { Hono } from "hono";
import { Polar } from "@polar-sh/sdk";
import { validateEvent, WebhookVerificationError } from "@polar-sh/sdk/webhooks";

const polar = new Polar({ accessToken: process.env.POLAR_ACCESS_TOKEN!, server: process.env.POLAR_SERVER as "sandbox" | "production" });
const app = new Hono<{ Variables: { accountId: string; email: string } }>();

// 1. Checkout: your account id becomes Polar's external customer id
app.post("/v1/billing/polar/checkout", async (c) => {
  const { plan } = await c.req.json<{ plan: "pro" | "team" }>();
  const productId = plan === "pro" ? process.env.POLAR_PRODUCT_PRO! : process.env.POLAR_PRODUCT_TEAM!;
  const checkout = await polar.checkouts.create({
    products: [productId],
    externalCustomerId: c.get("accountId"),     // check exact field name for your SDK/API version
    customerEmail: c.get("email"),
    successUrl: `${process.env.WEB_URL}/billing/success?checkout_id={CHECKOUT_ID}`,
    metadata: { account_id: c.get("accountId") },
  });
  return c.json({ url: checkout.url });
});

// 2. Webhook: verify (Standard Webhooks), dedupe, then sync from customer state
app.post("/v1/webhooks/polar", async (c) => {
  const raw = await c.req.text();
  let event;
  try {
    event = validateEvent(raw, Object.fromEntries(c.req.raw.headers), process.env.POLAR_WEBHOOK_SECRET!);
  } catch (e) {
    if (e instanceof WebhookVerificationError) return c.body(null, 403);
    throw e;
  }
  const webhookId = c.req.header("webhook-id")!;
  if (!(await db.insertWebhookEventIfNew("polar", webhookId, raw))) return c.body(null, 202);   // duplicate
  if (event.type === "customer.state_changed") {
    await enqueue("polar_sync", { externalId: event.data.externalId, customerId: event.data.id });
  }
  return c.body(null, 202);
});

// 3. Worker: re-fetch state (never trust the POST body alone), recompute entitlements
export async function polarSync(job: { externalId: string | null; customerId: string }) {
  const state = job.externalId
    ? await polar.customers.getStateExternal({ externalId: job.externalId })
    : await polar.customers.getState({ id: job.customerId });
  const accountId = state.externalId ?? (await db.accountForPolarCustomer(state.id));
  const features = new Map<string, { value: number; until: Date | null }>();
  for (const sub of state.activeSubscriptions) {
    const plan = planKeyForPolarProduct(sub.productId);
    const until = sub.cancelAtPeriodEnd ? sub.currentPeriodEnd : null;
    for (const [f, v] of featuresFor(plan, sub.seats ?? 1)) features.set(f, { value: v, until });
  }
  // Granted benefits (e.g. a licence-key benefit) can drive entitlements directly
  for (const b of state.grantedBenefits) if (b.benefitType === "license_keys") features.set("pro", { value: 1, until: null });
  await db.replaceEntitlements(accountId, "polar", features);   // delete source=polar:* then insert, in one transaction
}
```

Polar's `customer.state_changed` fires on customer create/update/delete, subscription create/update and benefit grant/revoke, and carries active subscriptions, granted benefits and active meters (Polar docs, 2026-11). Profile-only edits fire `customer.updated` instead. **Check field names** (`externalId`, `activeSubscriptions`, `grantedBenefits`, `seats`) against your SDK version: Polar versions its API by date (for example `2026-04`).

## From entitlements to the licence state

The licence server reads `entitlements`, never provider tables:

| Entitlement | Licence token |
|---|---|
| `pro`, `ValidUntil = null` | Perpetual licence; token refresh every 7–30 days only checks revocation |
| `pro`, `ValidUntil = 2027-01-12` | Token `exp` = min(normal lifetime, `ValidUntil`) |
| `seats = 5` | Max 5 active members/activations for the org |
| No `pro` row | Refresh returns `402` + `{ "state": "expired", "reason": "payment_failed" }` → app falls back to free mode, keeps data |

Details of tokens, grace offline and revocation: [[Licence Server and Activation Backend]].

## Decision guide

| If… | Then |
|---|---|
| UK-based seller (example), global buyers, don't want VAT registrations | Paddle or Polar (MoR) |
| You want built-in licence keys and quick payouts | Polar (licence-key benefit) |
| You need complex billing (usage + seats + schedules), or B2B invoicing | Stripe Billing (+ Stripe Tax, or Managed Payments) |
| You already have Stripe and only sell in the UK | Stripe + Stripe Tax; register for VAT when you cross the threshold |
| You might switch provider later | Keep the mirror + entitlements split; store `Provider` on every billing row; plan keys not price IDs in your code |
| Mobile app too | Store billing via RevenueCat for mobile ([[In-app Purchases and Subscriptions]]), web checkout for desktop; both feed the same `entitlements` table with different `Source` |
| Downgrade requests | Apply at renewal; never refund automatically |
| Seats | Quantity on one subscription item; see [[Multi-Tenant and Team Accounts]] |

## Worked example

**Goal:** launch a "Pro" sync subscription for an example web/mobile notes app at **£2.99/month or £24/year**, pick the provider with real numbers, lock the access rules with tests, and rehearse the whole lifecycle in sandbox before launch.

**Step 1 — fees per £24 yearly sale to a UK card** (pricing pages and search, 2026-11-28; $ converted at an assumed $1 ≈ £0.79, **unverified** rate):

| Provider | Headline fee | On £24 | Who handles VAT |
|---|---|---|---|
| Stripe (UK standard card) | 1.5% + 20p (premium UK cards 1.9% + 20p; EU cards 2.5% + 20p) | ≈ **£0.56** + Stripe Billing/Tax fees if used | You (register, file, OSS for EU) |
| Paddle | 5% + 50¢ | ≈ **£1.60** | Paddle (MoR) |
| Polar Starter (free plan) | 5% + 50¢, +1.5% non-US cards | ≈ **£1.96** | Polar (MoR) |
| Polar Pro ($20/mo plan) | 3.8% + 40¢, +1.5% non-US cards | ≈ £1.59 + plan fee | Polar (MoR) |
| Polar Early Member (orgs created before 2026-05-27) | 4% + 40¢ + 0.5% on subscriptions, +1.5% non-US | ≈ £1.76 | Polar (MoR) |

Polar's paid plans break even against Starter at roughly $1,379/month (Pro), $5,634 (Growth, $100/mo, 3.6% + 35¢) and $19,048 (Scale, $400/mo, 3.4% + 30¢) in sales, per its pricing page. Disputes cost $15 each on Polar regardless of outcome. For a small seller with worldwide buyers, an MoR's extra ~$1–1.50 per sale usually beats registering for VAT and sales tax in many places; full comparison in [[Payment Providers Compared - Fees Table]].

**Same check for a US-based seller and a US card** at $29.99/year (same pricing pages, **unverified**): Stripe 2.9% + 30¢ ≈ **$1.17** (plus Stripe Tax and your own state sales-tax filings once you pass nexus thresholds); Paddle and Polar Starter 5% + 50¢ ≈ **$2.00** each (no non-US surcharge on a US card), with the MoR handling sales tax. An EU-based seller sees the same shape: cheaper card fees with Stripe, but OSS VAT filing; an MoR does it for you.

**Step 2 — test the access rules before any provider code.**

Not run — check before use.
```csharp
public class AccessRulesTests
{
    static readonly DateTimeOffset Now = new(2026, 11, 28, 12, 0, 0, TimeSpan.Zero);
    static SubscriptionMirror Sub(string status, int periodEndDays = 10, bool cancelAtEnd = false, int? graceDays = null) => new()
    {
        Provider = "stripe", ProviderSubscriptionId = "sub_1", Status = status, PlanKey = "pro",
        CurrentPeriodEnd = Now.AddDays(periodEndDays), CancelAtPeriodEnd = cancelAtEnd,
        GraceUntil = graceDays is { } g ? Now.AddDays(g) : null
    };

    [Theory]
    [InlineData("active", true)]
    [InlineData("trialing", true)]
    [InlineData("unpaid", false)]
    [InlineData("paused", false)]
    [InlineData("incomplete", false)]
    public void Basic_states(string status, bool expected) => Assert.Equal(expected, AccessRules.Evaluate(Sub(status), Now).HasAccess);

    [Fact] public void Past_due_inside_grace_has_access() => Assert.True(AccessRules.Evaluate(Sub("past_due", graceDays: 3), Now).HasAccess);
    [Fact] public void Past_due_after_grace_loses_access() => Assert.False(AccessRules.Evaluate(Sub("past_due", graceDays: -1), Now).HasAccess);
    [Fact] public void Canceled_keeps_access_until_period_end() => Assert.Equal(Now.AddDays(5), AccessRules.Evaluate(Sub("canceled", 5), Now).Until);
    [Fact] public void Cancel_at_period_end_caps_until() => Assert.Equal(Now.AddDays(10), AccessRules.Evaluate(Sub("active", 10, cancelAtEnd: true), Now).Until);
}
```

**Step 3 — rehearse the lifecycle in Stripe test mode** (even if you launch on an MoR, Stripe's CLI makes the state machine easy to see).

Not run — check before use.
```powershell
stripe listen --forward-to https://localhost:5001/v1/webhooks/stripe     # copy the whsec_… into user-secrets, never into git
# 1. Checkout with test card 4242 4242 4242 4242 → expect entitlement "pro" + "cloud_sync"
# 2. Simulate renewal failure: use a test clock to advance past the period end with card 4000 0000 0000 0341 (attaches, then fails)
stripe test_helpers test_clocks create --frozen-time ([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
# 3. Expect status past_due → GraceUntil = now + 10 days → banner in app; advance clock 11 days → entitlement removed
# 4. Update card in the portal → invoice.paid → access back; cancel in portal → access until period end, then free tier
```

Check after each step: `select feature, source, valid_until from entitlements where account_id = …;` and the app's licence refresh response.

**Step 4 — the same flow on Polar sandbox** with `server: "sandbox"` in the SDK: buy, refund from the dashboard, and confirm `customer.state_changed` → `polarSync` removes `pro` while comps (`comp:admin`) survive.

**Step 5 — reconciliation on launch day.** Schedule the nightly job that lists subscriptions changed in the last 48 hours and calls `SyncCustomerAsync` for each; alert if it changes any entitlement (that means a webhook was missed). See [[Webhooks Receiving and Sending Reliably]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Granting access on the success redirect | Only webhooks/sync grant access; success page polls your API |
| Applying webhook payloads as deltas ("+1 seat") | Re-fetch and recompute; idempotent by design |
| Trusting a price ID sent by the client | Map plan keys to price IDs on the server |
| Creating a new provider customer per checkout | One customer per account, stored and reused; idempotency key on create |
| Cutting access on first failed payment | Grace period of 7–14 days, banner, portal link |
| Unlimited trials by re-signing up | Store `trial_used_at` per account (and per email/device hash if abused) |
| Forgetting Paddle's required `proration_billing_mode` | Always send it; tests that hit sandbox |
| Stripe API version drift breaks parsing | Pin the API version in the SDK/webhook endpoint; re-fetch objects with the SDK |
| Using Stripe without registering for VAT | Stripe is a processor; you are liable. Use an MoR or Stripe Tax + registrations |
| Deleting data when a subscription ends | Free tier keeps data; only features lock |
| No reconciliation | Nightly job: list subscriptions changed in the last 48 h from the provider and sync each customer |
| Test and live keys mixed | Separate env vars per environment; refuse to start if a `sk_live_` key appears outside production |

## Checklist
- [ ] Plan keys → price IDs table on the server, per provider and currency.
- [ ] One `billing_customers` row per paying account; unique indexes.
- [ ] Every webhook type → enqueue → `Sync…CustomerAsync` → `RecomputeEntitlementsAsync`.
- [ ] `AccessRules.Evaluate` unit-tested for every status, including cancel-at-period-end and grace expiry.
- [ ] Daily job recomputes entitlements for accounts with `ValidUntil` or `GraceUntil` passing today.
- [ ] Nightly reconciliation against the provider.
- [ ] Portal button in the app and on the website.
- [ ] Upgrade previews show the exact amount before confirming.
- [ ] Tax ID collection on (Stripe) / business purchase enabled (MoR).
- [ ] Refund and chargeback events revoke the right entitlement source only.
- [ ] Sandbox end-to-end test: trial → paid → failed card → recovered → cancelled → expired.

## Quick reference

| Need | Stripe | Paddle | Polar |
|---|---|---|---|
| Sandbox | Test mode keys `sk_test_…` | `sandbox-api.paddle.com` + sandbox dashboard | `sandbox-api.polar.sh` / SDK `server: "sandbox"` |
| CLI for webhooks | `stripe listen --forward-to localhost:5000/v1/webhooks/stripe` | Use a tunnel (cloudflared/ngrok) + simulator in dashboard | Tunnel; Polar dashboard can send test events |
| Key events | `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`, `checkout.session.completed`, `charge.refunded`, `charge.dispute.created` | `subscription.*`, `transaction.completed`, `adjustment.*` | `customer.state_changed`, `order.paid`, `order.refunded`, `subscription.*`, `benefit_grant.*` |
| Fetch truth | `subscriptions.list(customer, status=all)` | `GET /subscriptions/{id}` | `customers.getStateExternal` |
| Portal | `billing_portal.sessions.create` | Customer portal link from `customers/{id}/portal-sessions` (**check**) | Customer portal / customer session |

## FAQ

**Which provider for a solo dev (UK figures as the worked example) selling desktop apps worldwide?** Paddle or Polar, because as merchants of record they register, charge and pay VAT/sales tax for you. Stripe is cheapest per transaction (1.5% + 20p on standard UK cards) but makes you the seller.

**Did Polar's pricing change in 2026?** Yes. New organisations get Starter (free, 5% + 50¢) or paid plans (Pro $20/mo at 3.8% + 40¢, Growth $100/mo at 3.6% + 35¢, Scale $400/mo at 3.4% + 30¢), plus 1.5% on non-US cards. Organisations created before 2026-05-27 keep the Early Member rate (4% + 40¢ + 0.5% on subscriptions) until they change plan.

**Can I switch provider later?** Yes, if you keep plan keys (not price IDs) in code and all access in `entitlements`. Existing subscribers usually stay on the old provider until renewal or a migration campaign; both write entitlements with different `Source` values.

**How do refunds and chargebacks reach the app?** The provider's refund/dispute event → sync → the entitlement from that source disappears → the next licence refresh downgrades the app after its grace period. See [[Licence Server and Activation Backend]].

**Do I need to store card details?** Never. Hosted checkout and portals keep you out of PCI scope beyond the simplest self-assessment (SAQ A for Stripe Checkout, **unverified** for your setup).

**What about GDPR with payment data?** An MoR is usually a separate controller for payment data; Stripe is your processor. Store only the provider customer ID, plan and status; list the provider in your privacy notice. See [[GDPR and Data Protection for Small Apps]].

**How do I avoid losing money to failed payments?** Provider retries plus a 7–14 day grace period, an in-app banner with a portal link, and annual plans (fewer renewals to fail).

**Can Roblox game purchases share this?** No. Robux purchases go through Roblox `MarketplaceService` and Developer Exchange, not Stripe/Paddle/Polar. Keep them out of this entitlements table unless you deliberately link Roblox accounts. See [[Game Backends beyond Roblox]].

**How do I test without real money?** Stripe test mode and test clocks, Paddle sandbox, Polar sandbox; separate env vars per environment and a start-up check that refuses live keys outside production.

## Stripe API versions in late 2026

Stripe names its releases: **Acacia** (2024-09) and **Basil** (2025-03) were followed by **Clover** (2026-02-25), **Dahlia** (2026-03-25) and **Endive** (dated releases 2026-09-30 and 2026-10-28 in the changelog, checked 2026-12-01). Monthly releases within a family are meant to be non-breaking; the named major releases contain breaking changes, and several Endive entries are marked breaking. Different Stripe docs pages disagreed on which version is "current" on 2026-12-01, so:
- **Pin** the API version in your SDK client and on each webhook endpoint (snapshot events are rendered in the endpoint's version).
- Upgrade deliberately: read the changelog for each family between your pin and the target, run the sandbox end-to-end test, then switch.
- Prefer **thin events** for new integrations where your SDK supports them; they carry only references, so API-version payload drift matters less (see [[Webhooks Receiving and Sending Reliably]]).

## What great looks like

| Area | Acceptance check |
|---|---|
| Single source of truth | Provider is truth for billing state; your `entitlements` table is derived by one sync function; a test replays events in random order and gets the same entitlements |
| Server-side pricing | Clients send plan keys; server maps to price IDs; tampering with amounts or price IDs is impossible |
| Lifecycle coverage | Sandbox end-to-end test covers trial → paid → upgrade with proration → failed card → grace → recovery → cancel at period end → expiry → resubscribe |
| Idempotency | Customer and checkout creation use idempotency keys; webhooks deduped; grants keyed on provider object IDs |
| Reconciliation | Nightly job compares provider state with entitlements and alerts on any correction |
| Refunds/disputes | Remove only the entitlement from that source; dispute won restores |
| Tax | Merchant of record, or Stripe Tax with registrations tracked; tax IDs collected for B2B; invoices compliant in the buyer's country |
| Security | No card data touches your servers; webhook secrets and API keys in a secret store; restricted Stripe keys with minimal permissions for services that only read |
| UX | Portal link in app and site; upgrade preview shows the exact charge; clear banners for past-due and ending subscriptions |
| Consumer law | Cancellation as easy as sign-up; renewal reminders where required; cooling-off rules handled (see table below) |

## Python (FastAPI) checkout and sync

Not run — check before use.
```python
import os, stripe
from fastapi import APIRouter, Depends, HTTPException

client = stripe.StripeClient(os.environ["STRIPE_SECRET_KEY"])    # pin the API version via the client options in your SDK version
PRICE_BY_PLAN = {"pro_monthly": os.environ["PRICE_PRO_MONTHLY"], "pro_yearly": os.environ["PRICE_PRO_YEARLY"]}
router = APIRouter()

@router.post("/v1/billing/checkout")
async def create_checkout(plan: str, user=Depends(current_user)):
    price = PRICE_BY_PLAN.get(plan)
    if price is None:
        raise HTTPException(400, "unknown plan")
    customer_id = await get_or_create_customer(user)                # stored once per account; idempotency key on create
    session = client.v1.checkout.sessions.create(params={
        "mode": "subscription",
        "customer": customer_id,
        "line_items": [{"price": price, "quantity": 1}],
        "success_url": "https://app.example.com/billing/return?session_id={CHECKOUT_SESSION_ID}",
        "cancel_url": "https://app.example.com/billing",
        "client_reference_id": str(user.id),
        "automatic_tax": {"enabled": True},                          # only if you use Stripe Tax and are registered
    }, options={"idempotency_key": f"checkout:{user.id}:{plan}:{today_utc()}"})
    return {"url": session.url}

async def sync_customer(customer_id: str) -> None:
    """Called by the webhook worker for any subscription/invoice/charge event. Re-fetch, then recompute."""
    subs = client.v1.subscriptions.list(params={"customer": customer_id, "status": "all", "limit": 20})
    await upsert_subscriptions(customer_id, subs.data)
    await recompute_entitlements(customer_id)                       # pure access rules, same as AccessRules.Evaluate
```

`StripeClient` service paths (`client.v1.checkout.sessions`) follow the newer Python SDK layout; older code uses `stripe.checkout.Session.create(...)`. Check the SDK version you install.

## Usage-based and credit billing

| Model | Stripe | Paddle | Polar | Your backend |
|---|---|---|---|---|
| Metered usage (API calls, GB, AI tokens) | Billing **Meters** + meter events; usage-based prices | Usage via one-time charges/adjustments (check current features) | Usage-based billing with meters/events (check docs) | Record usage in your DB first (source of truth for the customer's view), send aggregates to the provider |
| Prepaid credits | Credit grants / customer balance (check current API) | One-time purchases → your credit ledger | One-time products / benefits → your ledger | **Ledger table** with idempotency keys; balance check in the same transaction as consumption |
| Hard spend caps | Your enforcement | Your enforcement | Your enforcement | Check remaining credits before expensive work; reserve then settle |

Not run — check before use.
```sql
-- Credit ledger: reserve before an expensive AI call, settle after; balance can never go negative
create table credit_ledger (
  id bigint generated always as identity primary key,
  account_id uuid not null,
  delta bigint not null,                         -- positive grant, negative usage/reservation
  kind text not null check (kind in ('grant','reserve','settle','release','refund')),
  ref text not null,                             -- purchase ID, job ID, provider event ID
  created_at timestamptz not null default now(),
  unique (account_id, kind, ref)                 -- idempotency
);
create table credit_balances (account_id uuid primary key, balance bigint not null check (balance >= 0));
```

## Second worked example — AI writing SaaS with plans plus top-up credits

**Situation (example):** a web SaaS gives each plan a monthly credit allowance and sells top-up packs; heavy users must never run up provider costs the business can't recover. Cost-control background: [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

1. **Plans** (subscription) grant `N` credits on each `invoice.paid` (ref = invoice ID, so retries can't double-grant). Unused monthly credits expire at period end (a scheduled `release` row); top-ups don't expire (state this in the terms).
2. **Top-ups** are one-time Checkout payments; `checkout.session.completed` with `payment_status = paid` grants credits (ref = session ID).
3. **Consumption:** before calling the model, `reserve` the estimated maximum (conditional update on `credit_balances`); after the call, `settle` the actual and `release` the remainder. A crash leaves a reservation that a sweeper releases after 15 minutes.
4. **Refunds:** `charge.refunded` claws back unspent top-up credits (never below zero; flag the account if already spent).
5. **Abuse:** free trial credits require a verified email and, for high-risk signups, a card on file; rate limits per account and per IP.
6. **Display:** the app shows the balance from your ledger (instant), not from Stripe.

## Tax and consumer rules side by side (summary)

| | UK | EU | US |
|---|---|---|---|
| Digital sales tax to consumers | VAT from the first sale for non-UK sellers of digital services (no threshold); UK sellers register above the VAT threshold | VAT in the buyer's country; **OSS** one-stop registration; €10,000 EU-wide threshold applies only to EU-established micro-sellers | Sales tax by state; **economic nexus** thresholds (often $100,000 of sales, some also 200 transactions); SaaS taxability varies by state |
| Merchant of record effect | MoR handles it | MoR handles it | MoR handles it |
| Cancellation / cooling-off | 14-day withdrawal right for distance contracts; lost for digital content only with express consent + acknowledgement; **DMCC Act 2024** subscription rules (reminders, easy exit) phased in by secondary legislation (**check commencement**) | 14-day withdrawal right (same digital-content exception); EU "withdrawal button" rules for online contracts being introduced (**check date**) | State automatic-renewal laws (e.g. California) require clear terms, consent and online cancellation; the FTC "click-to-cancel" rule was vacated by a federal court in 2025 (**verify current status**) |

Details and figures: [[VAT and Sales Tax for Software Sellers]] and [[Payment Providers Compared - Fees Table]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Granting access in the checkout success redirect handler | Webhook/sync only; success page polls |
| Accepting `amount`/`price_id` from the client | Server-side plan map |
| Using `float` for money or credits | Integer minor units / integer credits |
| Writing subscription status from the webhook payload without re-fetching | Re-fetch, recompute |
| Not handling `incomplete`/`incomplete_expired`, `paused`, `unpaid` statuses | Explicit access rule for every status |
| Hard-coding live keys or mixing test/live | Env-specific keys; refuse `sk_live_` outside production |
| Forgetting that a customer can have several subscriptions | Compute entitlements over all active subscriptions and one-time purchases |
| Making cancellation hard (dark patterns) | Portal cancel in two clicks; it is also a legal requirement in several places |

## More FAQ

**Stripe or a merchant of record for a Discord bot's premium tier?** An MoR (Paddle, Polar, Lemon Squeezy) if you'd rather not handle VAT/sales tax registrations; Stripe if you're registered or below thresholds where you sell, and want the lowest fees. Discord's native premium (SKUs) is another channel with its own revenue share. See [[Discord Bot Monetisation and Growth]].

**Should mobile apps use Stripe for digital goods?** Store rules generally require in-app purchase for digital content consumed in the app, with regional exceptions (e.g. US external purchase links after the 2025 court rulings, EU DMA alternatives). Check current App Store and Google Play policies. See [[In-app Purchases and Subscriptions]].

## Unverified / changes fast
- Which Stripe API version is the account default for new accounts in December 2026 (docs pages disagreed on 2026-12-01).
- UK DMCC Act subscription-contract commencement date; EU withdrawal-button date; FTC click-to-cancel status after the 2025 court decision.
- Stripe Billing Meters / credit grants API names; Polar and Paddle usage-billing features.
- Polar subscription status list, trial support details, seat field names and proration options: written from docs snippets and SDK memory; check the dated API reference (`2026-04` or later).
- Paddle: whether a card-less trial option exists now, and the exact portal-session endpoint.
- Stripe: period fields moved from subscription to subscription items in newer API versions (2025+, "basil" and later); `invoices.createPreview` naming. Check your pinned version.
- Stripe tax-ID validation timing (VIES/HMRC) and which countries are validated.
- No official .NET SDK for Paddle or Polar as of 2026-11 (**unverified**; community packages exist).
- All fees: see [[Payment Providers Compared - Fees Table]], re-check quarterly.
- The GBP figures in the worked example use an assumed exchange rate and ignore FX spreads and payout fees (Polar: Stripe payout fees of $2/month plus 0.25% + $0.25 per payout, per its pricing page).
- Stripe test-clock CLI command shape and the 4000 0000 0000 0341 test card behaviour (attach succeeds, charge fails), as remembered.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe: dated API versions and idempotency keys, the two ideas this note leans on.
- [[Reference Repos - Backends and APIs]] — Lago (open-source usage billing) and Keygen (licences from payments).
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — provider outages and why the access function must tolerate late webhooks.
- [[Platform Policies and Guidelines Directory]] — store and payment-provider policies (acceptable products, refunds).
- Stripe UK pricing — https://stripe.com/gb/pricing
- Paddle pricing — https://www.paddle.com/pricing
- Polar pricing — https://polar.sh/resources/pricing

## Sources
- https://docs.stripe.com/changelog — release families Clover (2026-02-25), Dahlia (2026-03-25), Endive (2026-09-30, 2026-10-28); some Endive entries breaking (searched 2026-12-01)
- https://docs.stripe.com/webhooks — thin vs snapshot events, retries, secret rolling (read 2026-12-01)
- https://developer.paddle.com/concepts/subscriptions/proration — five proration modes, minute-level proration, paused/scheduled/allowance rules (checked 2026-11).
- https://developer.paddle.com/build/subscriptions/replace-products-prices-upgrade-downgrade — item replacement needs `proration_billing_mode` (2026-11).
- https://docs.stripe.com/billing/entitlements — Entitlements API, `entitlements.active_entitlement_summary.updated`, max 10 entitlements in payload, persist internally, reconcile with list (2026-11).
- https://docs.stripe.com/billing/subscriptions/webhooks — subscription webhook events and statuses (2026-11).
- https://polar.sh/docs/integrate/customer-state — customer state endpoint by internal or external ID (2026-11).
- https://polar.sh/docs/api-reference/webhooks/customer.state_changed — triggers and payload (2026-11).
- Stripe Checkout, Customer Portal, Smart Retries and `tax_id_collection` parameters — from Stripe API knowledge, **not re-checked** this pass.
- https://polar.sh/resources/pricing — Starter/Pro/Growth/Scale plans, Early Member rate, +1.5% non-US cards, $15 disputes, payout fees (checked 2026-11-28).
- https://stripe.com/gb/pricing — UK standard 1.5% + 20p, premium 1.9% + 20p, EU 2.5% + 20p (seen via search 2026-11-28).
- https://www.paddle.com/pricing — 5% + 50¢ (seen via search 2026-11-28).

## Related
- [[Discord Bot Monetisation and Growth]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[VAT and Sales Tax for Software Sellers]]
- [[Webhooks Receiving and Sending Reliably]] — signature checks, dedupe table, reconciliation.
- [[Licence Server and Activation Backend]] — entitlements → signed licence tokens.
- [[Payment Providers Compared - Fees Table]] — who to pick on cost.
- [[Monetisation and Payments]] · [[In-app Purchases and Subscriptions]] · [[VAT and Sales Tax for Software Sellers]]
- [[Multi-Tenant and Team Accounts]] — per-seat billing.
- [[Admin Back-Office]] — refunds, comps and support actions.
- [[Background Jobs and Queues]] · [[Transactional Email for Apps]] · [[Backend & Data MOC]]
