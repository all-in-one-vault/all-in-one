---
created: 2026-11-28
updated: 2026-12-01
tags: [software, backend, licensing]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "The server side of selling desktop app licences: build vs buy (Keygen, Polar, Paddle, Lemon Squeezy), the purchase → licence → activation → offline token → refresh → revoke lifecycle, endpoints and tables, Ed25519 key rotation, refunds and chargebacks, trials, abuse signals and support tools, in ASP.NET Core 10."
use-when: ["building a licence activation server for a paid Windows app", "deciding whether to use Keygen or roll your own", "handling refunds, chargebacks and seat limits", "rotating the licence-signing key", "designing trials and update entitlements"]
stack: [csharp, dotnet, aspnet-core, postgres, ed25519, stripe, paddle]
level: intermediate
verified: 2026-11-28
---

# Licence Server and Activation Backend

> [!summary] TL;DR
> - **Buy first if you can:** Keygen (Dev tier free up to 100 active licensed users; CE free to self-host), Polar, Paddle or Lemon Squeezy licence features. **Build** when you want full control, no per-user fees, or account-based licences tied to your own sync service.
> - Lifecycle: **payment webhook → licence row + emailed key → activation (seat check) → signed offline token (Ed25519) → periodic refresh → deactivate / revoke**.
> - The client trusts **only the signature** and a grace period; the server is the source of truth for seats, refunds and revocations.
> - Store **hashes** of keys and machine IDs; include a **`kid`** in tokens so you can rotate the signing key; keep the private key off the server's disk image and backed up offline.
> - Refund or chargeback webhook → **revoke**; the client learns at its next refresh (short token lifetimes + grace period balance UX and revocation speed).

## Use this note when
- You're turning a free gaming utility into a paid one and need keys that activate on N PCs.
- You're deciding between a hosted licensing service and your own endpoint.
- You need to handle refunds, seat transfers and "I got a new PC".
- Wrong note? Licence models, token format and **client-side** verification code: [[Licensing and Anti-Piracy]]. Pricing and free/pro splits: [[Pricing Models for Desktop Utilities]] and [[Free vs Pro Feature Splits]]. Payment providers: [[Monetisation and Payments]]. The API skeleton this builds on: [[ASP.NET Core Minimal API Zero to Deployed]].

## Build vs buy (checked 2026-11-27)

| Option | Cost | You get | Watch for |
|---|---|---|---|
| **Keygen Cloud** | **Dev tier free up to 100 ALUs** (active licensed users in the last 90 days) and 10 releases; paid tiers' prices load dynamically (*not captured*) | Licences, machines, policies, offline licence files, Ed25519-signed responses, release hosting | Hard limit on Dev (`402` when exceeded); ALU-based pricing as you grow |
| **Keygen CE** (self-hosted) | Free | Same core, you run it | Another service + DB to run and back up |
| **Polar** | Fee on sales (*see its pricing*) | Merchant of record + licence keys + activation limits | Check offline support and API limits |
| **Paddle / Lemon Squeezy** | MoR fees | Licence key features with the checkout | Licence features are thinner than Keygen's; check activation APIs |
| **Your own (this note)** | Your hosting (€5–10/mo) | Exactly what you want; accounts + licences + sync in one place | You own security, uptime, backups and support tooling |

Rule of thumb: **one small paid utility → hosted** (Keygen or the MoR's keys). **Several products, or accounts/sync anyway → own server**, reusing the same Postgres and API. The Licensing note covers the provider APIs in detail.

## Lifecycle

```mermaid
sequenceDiagram
    participant Buyer
    participant Pay as Paddle/Stripe/Polar
    participant API as Licence API
    participant Mail as Email API
    participant App as Desktop app
    Buyer->>Pay: checkout
    Pay->>API: webhook order.paid (signed)
    API->>API: verify, dedupe, create order + licence (key hash), outbox job
    API->>Mail: job sends key + receipt
    Buyer->>App: paste key
    App->>API: POST /v1/licenses/activate {key, machineIdHash}
    API->>API: seat check (row lock / unique index)
    API-->>App: offline token (Ed25519, exp 30 d, kid)
    loop every few days while online
      App->>API: POST /v1/licenses/refresh {token}
      API-->>App: new token or 403 revoked
    end
    Pay->>API: webhook refund / chargeback
    API->>API: revoke licence (refresh fails from now on)
```

## Data model

The tables (`products`, `orders`, `licenses`, `activations`, `webhook_events`, `outbox`, `audit_log`) are in [[Schema Design Indexes and Migrations]]. Licence-specific columns worth having:

| Column | Purpose |
|---|---|
| `licenses.key_hash` (unique) | SHA-256 of the normalised key. The raw key exists only in the email and the user's app |
| `licenses.key_hint` | Last 4 characters, for support ("key ending K7QX") |
| `licenses.max_activations` | Seats; copied from the product at purchase, editable by support |
| `licenses.updates_until` | Perpetual licence with a year of updates: the app compares against its build date |
| `licenses.expires_at` | Subscriptions and trials |
| `licenses.revoked_at`, `revoke_reason` | `refund`, `chargeback`, `abuse`, `support` |
| `activations.machine_id` | Salted hash of the machine fingerprint, never raw hardware IDs |
| `activations.last_seen_at` | Updated on refresh; stale seats can be auto-released |
| `licenses.transfer_count` / `deactivations_30d` | Abuse signals and self-service limits |

## Endpoints

| Method | Path | Auth | Does |
|---|---|---|---|
| `POST` | `/v1/webhooks/{provider}` | Signature | Creates/updates orders and licences; revokes on refund/chargeback |
| `POST` | `/v1/licenses/activate` | Anonymous + key | Seat check, returns offline token |
| `POST` | `/v1/licenses/refresh` | Current token | Re-checks revocation/expiry, returns a fresh token |
| `POST` | `/v1/licenses/deactivate` | Current token | Frees this machine's seat (uninstall, "move to new PC") |
| `GET` | `/v1/me/licenses` | Account | Lists licences and devices (if you have accounts) |
| `DELETE` | `/v1/me/activations/{id}` | Account | Remote deactivate a lost PC |
| `POST` | `/v1/licenses/recover` | Email | Re-sends keys to the purchase email (rate-limited, generic response) |
| `POST` | `/v1/admin/licenses/{id}/revoke` etc. | Admin | Support tools |
| `GET` | `/.well-known/licence-keys.json` | Public | Current and previous **public** keys by `kid` (optional; apps usually embed them) |

### Activation and refresh (ASP.NET Core 10)

The activate endpoint is in [[ASP.NET Core Minimal API Zero to Deployed]]. Refresh and deactivate verify the client's *current* token, so a machine can only act on its own seat:

Not run — check before use.
```csharp
// Licensing/RefreshEndpoints.cs
public sealed record TokenRequest([property: Required, StringLength(2048)] string Token);

public static class RefreshEndpoints
{
    public static async Task<Results<Ok<ActivationResponse>, ProblemHttpResult>> Refresh(
        TokenRequest req, AppDb db, LicenseSigner signer, TimeProvider clock, CancellationToken ct)
    {
        if (!signer.TryVerify(req.Token, out var claims))                    // signature + known kid; expiry may be past
            return TypedResults.Problem(title: "Invalid token", statusCode: 401);
        if (claims.ExpiresAt < clock.GetUtcNow().AddDays(-60))              // too old to refresh: re-activate with the key
            return TypedResults.Problem(title: "Token too old", statusCode: 401, type: "https://example.com/problems/reactivate");

        var act = await db.Activations
            .Include(a => a.License)
            .SingleOrDefaultAsync(a => a.LicenseId == claims.LicenseId && a.MachineId == claims.MachineId && a.DeactivatedAt == null, ct);
        if (act is null || act.License.RevokedAt is not null)
            return TypedResults.Problem(title: "Licence not active", statusCode: 403, type: "https://example.com/problems/licence-inactive");
        if (act.License.ExpiresAt is { } exp && exp < clock.GetUtcNow())
            return TypedResults.Problem(title: "Subscription expired", statusCode: 403, type: "https://example.com/problems/licence-expired");

        act.LastSeenAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        var validUntil = Min(clock.GetUtcNow().AddDays(30), act.License.ExpiresAt);
        return TypedResults.Ok(new ActivationResponse(signer.SignOfflineToken(act.License, act, validUntil)));
    }

    public static async Task<Results<NoContent, ProblemHttpResult>> Deactivate(
        TokenRequest req, AppDb db, LicenseSigner signer, TimeProvider clock, CancellationToken ct)
    {
        if (!signer.TryVerify(req.Token, out var c)) return TypedResults.Problem(title: "Invalid token", statusCode: 401);
        await db.Activations.Where(a => a.LicenseId == c.LicenseId && a.MachineId == c.MachineId && a.DeactivatedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.DeactivatedAt, clock.GetUtcNow()), ct);
        db.AuditLog.Add(new AuditEntry { Actor = "machine", Action = "activation.deactivate", Target = c.LicenseId.ToString() });
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    static DateTimeOffset Min(DateTimeOffset a, DateTimeOffset? b) => b is { } x && x < a ? x : a;
}
// v1.MapPost("/licenses/refresh", RefreshEndpoints.Refresh).AllowAnonymous().RequireRateLimiting("activate");
// v1.MapPost("/licenses/deactivate", RefreshEndpoints.Deactivate).AllowAnonymous().RequireRateLimiting("activate");
```

### Token signing with key rotation

Not run — check before use.
```csharp
// LicenseSigner (extends the ASP.NET note's version): sign with the current key, verify with any known key
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Crypto.Signers;

public sealed record TokenClaims(string Kid, Guid LicenseId, string ProductId, string MachineId, DateTimeOffset ExpiresAt);

public sealed partial class LicenseSigner
{
    // Licensing__Keys__2026-1 = base64 private key (current), Licensing__Keys__2025-1 = previous (verify only)
    private readonly Dictionary<string, Ed25519PublicKeyParameters> _public = new();

    public bool TryVerify(string token, out TokenClaims claims)
    {
        claims = default!;
        var parts = token.Split('.');
        if (parts.Length != 2) return false;
        byte[] payload, sig;
        try { payload = B64UrlDecode(parts[0]); sig = B64UrlDecode(parts[1]); } catch (FormatException) { return false; }

        using var doc = JsonDocument.Parse(payload);
        var root = doc.RootElement;
        if (!root.TryGetProperty("kid", out var kidEl) || !_public.TryGetValue(kidEl.GetString()!, out var pub)) return false;

        var v = new Ed25519Signer();
        v.Init(false, pub);
        v.BlockUpdate(payload, 0, payload.Length);
        if (!v.VerifySignature(sig)) return false;

        claims = new TokenClaims(kidEl.GetString()!, root.GetProperty("lid").GetGuid(), root.GetProperty("prd").GetString()!,
            root.GetProperty("mid").GetString()!, DateTimeOffset.FromUnixTimeSeconds(root.GetProperty("exp").GetInt64()));
        return true;
    }

    static byte[] B64UrlDecode(string s)
    {
        s = s.Replace('-', '+').Replace('_', '/');
        return Convert.FromBase64String(s.PadRight(s.Length + (4 - s.Length % 4) % 4, '='));
    }
}
```

**Rotation plan:**
1. Generate a new Ed25519 key pair offline. Give it a new `kid` (`2027-1`).
2. Ship an app update that **embeds both public keys** (old and new).
3. Wait until most active installs have the update (check telemetry/refresh `User-Agent` versions).
4. Switch the server to sign with the new key; keep verifying the old one for refresh.
5. Retire the old key after the longest token lifetime + grace period has passed.

If the private key **leaks**, steps 1–2 become urgent and you also stop accepting old-`kid` tokens on refresh (which forces re-activation with the key). Old app versions that only know the leaked key can't be protected; that's why the offline key backup and secrecy matter so much (see [[Backups and Disaster Recovery]]).

## Purchase webhook → licence

Not run — check before use.
```csharp
// Webhooks/PaymentWebhooks.cs — provider-agnostic core after signature verification (see the Webhooks note)
public sealed class OrderPaidHandler(AppDb db, TimeProvider clock)
{
    public async Task HandleAsync(string provider, string eventId, string providerOrderId, string email,
                                  string productId, long amountCents, string currency, CancellationToken ct)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            // 1. Dedupe on the provider's event id (unique PK)
            if (await db.Database.ExecuteSqlAsync(
                    $"insert into webhook_events (id, source) values ({eventId}, {provider}) on conflict do nothing", ct) == 0)
                return;                                                              // already processed
            // 2. Dedupe on the order too (a provider may send several event types for one order)
            if (await db.Orders.AnyAsync(o => o.Provider == provider && o.ProviderOrderId == providerOrderId, ct)) { await tx.CommitAsync(ct); return; }

            var product = await db.Products.SingleAsync(p => p.Id == productId, ct);
            var rawKey = LicenseKey.Generate();
            var order = new Order { Provider = provider, ProviderOrderId = providerOrderId, Email = email,
                                    AmountCents = amountCents, Currency = currency, Status = "paid", CreatedAt = clock.GetUtcNow() };
            var lic = new License { KeyHash = LicenseKey.Hash(LicenseKey.Normalize(rawKey)), KeyHint = rawKey[^4..],
                                    ProductId = productId, MaxActivations = product.DefaultMaxActivations,
                                    UpdatesUntil = clock.GetUtcNow().AddYears(1), CreatedAt = clock.GetUtcNow(), Order = order };
            db.Orders.Add(order);
            db.Licenses.Add(lic);
            // 3. Outbox: the raw key goes only into the email job payload, which is deleted after sending
            db.Jobs.Add(new Job { Kind = "send_license_email", DedupeKey = $"license_email:{lic.Id}",
                                  Payload = JsonSerializer.SerializeToDocument(new { licenseId = lic.Id, email, key = rawKey }) });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });
    }
}
```

The raw key lives briefly in the job payload; null the payload once the email is sent (or encrypt it with Data Protection) so a DB dump doesn't contain usable keys. "Resend my key" then needs a **new key** (rotate: new hash, old one revoked) rather than recovering the old one — or keep the key encrypted with a server-side key if you prefer re-sending the same key.

## Refunds, chargebacks and disputes

| Event | Action | Client effect |
|---|---|---|
| Refund (full) | `revoked_at = now`, reason `refund` | Next refresh fails → app falls back to free mode after grace |
| Partial refund | Usually no revoke; log it | None |
| Chargeback / dispute opened | Revoke, reason `chargeback`; flag the email | Same |
| Dispute won | Un-revoke via admin | Next refresh succeeds |
| Subscription cancelled | Keep valid until `expires_at` | Token lifetime capped at expiry |

Make the free fallback graceful: the app keeps the user's settings and data, shows a clear message, and offers to re-activate. Never delete user data on revocation.

## Machine identity

- Build the fingerprint client-side from stable values (for example `MachineGuid` from the registry), then send **`SHA-256(productSalt + fingerprint)`**. Hardware changes (new GPU, Windows reinstall) change it; treat a changed ID as a new seat and make self-service deactivation easy.
- Don't use MAC addresses or disk serials alone (VMs, docks and USB NICs change them).
- See [[Licensing and Anti-Piracy]] for the client code and the "heavy DRM backfires" argument.

## Policies to decide (write them in the docs)

| Policy | Typical choice for a utility |
|---|---|
| Seats per licence | 2–3 PCs per person |
| Offline token lifetime | 30 days, refresh every 3–7 days when online |
| Grace after a failed refresh | 7–14 days before downgrading |
| Self-service deactivations | Unlimited, but rate-limited (e.g. 5 per 30 days) |
| Auto-release stale seats | After 180 days unseen |
| Updates entitlement | Perpetual + 1 year of updates, or subscription |
| Trial | 14 days, one per verified email or per machine hash, server-issued trial token |

### Trials, server-issued

Not run — check before use.
```csharp
// One trial per machine hash per product; trial token = normal offline token with exp = now + 14 days
v1.MapPost("/trials", async (TrialRequest req, AppDb db, LicenseSigner signer, TimeProvider clock, CancellationToken ct) =>
{
    var exists = await db.Trials.AnyAsync(t => t.ProductId == req.ProductId && t.MachineId == req.MachineId, ct);
    if (exists) return Results.Problem(title: "Trial already used on this PC", statusCode: 409, type: "https://example.com/problems/trial-used");
    var trial = new Trial { ProductId = req.ProductId, MachineId = req.MachineId, StartedAt = clock.GetUtcNow() };
    db.Trials.Add(trial);
    await db.SaveChangesAsync(ct);            // unique (product_id, machine_id) index enforces "once"
    return Results.Ok(new ActivationResponse(signer.SignTrialToken(trial, clock.GetUtcNow().AddDays(14))));
}).AllowAnonymous().RequireRateLimiting("activate");
```

Machine-hash trials are easy to reset by a determined user; that's fine. The goal is to stop casual repeat trials, not to win an arms race (see [[Licensing and Anti-Piracy]]).

## Abuse signals worth alerting on

| Signal | Likely meaning | Response |
|---|---|---|
| Many `not_found` activations from one IP | Key guessing | Rate limits already block; alert if sustained |
| One licence hitting the seat limit repeatedly from many countries | Shared/leaked key | Contact buyer; revoke if posted publicly |
| High deactivate/activate churn on one licence | Seat rotation abuse | Lower self-service limit for that licence |
| Refund right after many activations | Refund abuse | Revoke (automatic) |
| Keys appearing on key-sharing sites | Leak | Revoke and re-issue to the real buyer |

Log these as metrics (`myapp.license.activations{result}`) and alert on spikes ([[Observability Logs Metrics Traces and Uptime]]).

## Support tools (admin endpoints)
- Find licence by email, order ID or key hint.
- Show activations with `last_seen_at`; deactivate one; raise seats.
- Revoke / un-revoke with a reason (audit-logged).
- Re-send key (issues a new key if you don't store keys).
- Transfer a licence to a new email.

Put them behind the admin policy and MFA, on a separate route group, and log every action to `audit_log` ([[API Security Hardening Checklist]]). The playbook for refunds and support replies is in [[Customer Support and Refunds Playbook]].

## Client behaviour (summary)

| Situation | App does |
|---|---|
| First launch, no token | Free mode or trial; "Enter key" button |
| Valid token, not expired | Pro features; refresh in the background every few days |
| Token expired < grace | Pro features + gentle banner; keep trying refresh |
| Token expired > grace, offline | Downgrade politely; keep data |
| Refresh returns `licence-inactive` | Downgrade; show "contact support / buy again" |
| Refresh returns `reactivate` | Ask for the key again (or use the stored encrypted key) |
| Server unreachable | Treat as offline; never downgrade immediately |

The client code (verification, storage, clock-rollback checks) is in [[Licensing and Anti-Piracy]].

## Decision guide

| If… | Then… |
|---|---|
| One product, < 100 active users, want zero ops | Keygen Dev tier or your MoR's licence keys |
| Several products, own API already | Build it here |
| You also sell accounts/sync | Build it: licences link to `users.id` |
| Customers are often offline (LAN parties, studios) | Longer token lifetime (60–90 days) + longer grace |
| Subscriptions | Cap token `exp` at `expires_at`; renewals extend on refresh |
| A key leaked publicly | Revoke, re-issue to the buyer, consider lowering seats |

## Worked example

**Goal:** make seat counting race-proof for an example paid desktop utility or CLI (3 machines per licence), generate the signing key properly, and check the money side of build vs buy for a £12 product.

**Step 1 — generate the Ed25519 key pair offline** (a one-off console app on a machine that never runs the API). .NET 10 has no built-in Ed25519 type, so use BouncyCastle (`BouncyCastle.Cryptography` package).

Not run — check before use.
```csharp
// dotnet new console -n KeyGen && dotnet add package BouncyCastle.Cryptography
using Org.BouncyCastle.Crypto.Generators;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Security;

var gen = new Ed25519KeyPairGenerator();
gen.Init(new Ed25519KeyGenerationParameters(new SecureRandom()));
var pair = gen.GenerateKeyPair();
var priv = ((Ed25519PrivateKeyParameters)pair.Private).GetEncoded();
var pub = ((Ed25519PublicKeyParameters)pair.Public).GetEncoded();
var kid = $"{DateTime.UtcNow:yyyy}-1";
File.WriteAllText($"licence-{kid}.private.b64", Convert.ToBase64String(priv));   // move to your password manager + 2 offline copies, then delete
Console.WriteLine($"kid={kid}");
Console.WriteLine($"public={Convert.ToBase64String(pub)}");                        // embed in the app
```

Set the server's `Licensing__Keys__2026-1` env var from the secret store; never bake it into the image.

**Step 2 — race-proof seat check.** Two PCs activating at the same moment must not both get the third seat. Lock the licence row, count, insert, all in one transaction; a partial unique index stops the same machine taking two seats.

Not run — check before use.
```sql
create unique index activations_one_live_per_machine
  on activations (license_id, machine_id) where deactivated_at is null;
```

Not run — check before use.
```csharp
public async Task<ActivationResult> ActivateAsync(string rawKey, string machineHash, string? name, CancellationToken ct)
{
    var keyHash = LicenseKey.Hash(LicenseKey.Normalize(rawKey));
    var strategy = db.Database.CreateExecutionStrategy();
    return await strategy.ExecuteAsync(async () =>
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        // Row lock on the licence: concurrent activations for the same key queue here
        var lic = await db.Licenses
            .FromSql($"select * from licenses where key_hash = {keyHash} for update")
            .SingleOrDefaultAsync(ct);
        if (lic is null || lic.RevokedAt is not null || lic.ExpiresAt < clock.GetUtcNow())
            return ActivationResult.Invalid;                                     // same answer for all three cases

        var existing = await db.Activations.SingleOrDefaultAsync(
            a => a.LicenseId == lic.Id && a.MachineId == machineHash && a.DeactivatedAt == null, ct);
        if (existing is null)
        {
            var live = await db.Activations.CountAsync(a => a.LicenseId == lic.Id && a.DeactivatedAt == null, ct);
            if (live >= lic.MaxActivations) return ActivationResult.LimitReached;
            existing = new Activation { LicenseId = lic.Id, MachineId = machineHash, Name = name, CreatedAt = clock.GetUtcNow() };
            db.Activations.Add(existing);
        }
        existing.LastSeenAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return ActivationResult.Ok(signer.SignOfflineToken(lic, existing, Min(clock.GetUtcNow().AddDays(30), lic.ExpiresAt)));
    });
}
```

**Step 3 — prove it with a concurrency test.** Fire 10 activations from 10 different machine hashes at once; exactly 3 succeed.

Not run — check before use.
```csharp
[Fact]
public async Task Ten_parallel_activations_get_three_seats()
{
    var key = await factory.SeedLicenceAsync(maxActivations: 3);
    var client = factory.CreateClient();
    var tasks = Enumerable.Range(0, 10).Select(i => client.PostAsJsonAsync("/v1/licenses/activate",
        new { key, machineHash = Convert.ToHexStringLower(SHA256.HashData(BitConverter.GetBytes(i))) }));
    var results = await Task.WhenAll(tasks);
    Assert.Equal(3, results.Count(r => r.IsSuccessStatusCode));
}
```

**Step 4 — the build-vs-buy money check for a £12 sale to a UK buyer** (prices from 2026-11; check before deciding):

| Route | Fees per £12 sale | Extra monthly |
|---|---|---|
| Stripe direct + own licence server | 1.5% + 20p ≈ **£0.38**, but you handle VAT/sales tax yourself | VPS share (~€5–10) |
| Polar Starter (MoR) + own server | 5% + 50¢ + 1.5% non-US card ≈ **£1.18** (at $1 ≈ £0.79, **unverified** rate) | £0 |
| Paddle (MoR) | 5% + 50¢ ≈ **£1.00** | £0 |
| Keygen Cloud on top of any of these | — | Free up to 100 ALUs, then paid tiers |

MoR fees buy you UK VAT, EU VAT and US sales-tax handling. For a solo dev selling worldwide, that usually outweighs the extra ~70p. A US seller selling a $15 licence to a US buyer sees the same shape: Stripe 2.9% + 30¢ ≈ $0.74 but state sales tax is yours to handle; Paddle or Polar 5% + 50¢ ≈ $1.25 with tax handled (rates **unverified**, check the pricing pages). See [[Payments Backend Deep Dive - Stripe Paddle and Polar]].

**Step 5 — run the lifecycle once in test mode.** Test purchase → email arrives → activate on 3 VMs → 4th fails with `activation-limit` → deactivate one → 4th succeeds → refund in the provider dashboard → next refresh returns `licence-inactive` → app downgrades after grace.

## Pitfalls
- **Storing raw keys** in the DB. Fix: hashes (+ hint); raw key only in the email.
- **One signing key with no `kid`.** Fix: `kid` from day one.
- **Downgrading on the first failed refresh.** Fix: grace period; offline ≠ revoked.
- **Seat check without a lock or unique index** → races allow N+1 activations. Fix: partial unique index + row lock.
- **Trusting webhook payload amounts/products blindly.** Fix: verify signature; re-fetch the order from the provider for anything money-related.
- **No self-service deactivation** → every new PC is a support ticket. Fix: deactivate endpoint + account page.
- **Revocation lists cached for hours.** Fix: short TTLs; refresh checks the DB.

## Checklist
- [ ] Build vs buy decided and written down
- [ ] Webhook → order → licence → email via outbox, deduped by event and order ID
- [ ] Activate / refresh / deactivate endpoints rate-limited
- [ ] Tokens carry `kid`, `exp`, licence, product, machine hash
- [ ] Private key in a secret store + two offline backups; rotation plan written
- [ ] Refund/chargeback → revoke; dispute won → un-revoke
- [ ] Support/admin tools behind MFA with audit log
- [ ] Metrics + alerts for activation failures and seat abuse

## Quick reference

| Problem type URI | Meaning |
|---|---|
| `/problems/activation-limit` | All seats used |
| `/problems/licence-inactive` | Revoked or deactivated |
| `/problems/licence-expired` | Subscription/trial over |
| `/problems/reactivate` | Token too old; send the key again |
| `/problems/trial-used` | Trial already used on this machine |

## FAQ

**What does hosting my own licence server cost?** A share of a small VPS (Hetzner prices rose in three 2026 waves; budget roughly €5–10/month for a box that also runs the API and Postgres), plus backups to R2 (pennies). The real cost is your time on security and support.

**What happens if my server is down for a day?** Activated users keep working: their offline token lasts 30 days and refresh failures fall into the grace period. Only new activations fail, so show a clear "try again later" and monitor uptime. See [[Observability Logs Metrics Traces and Uptime]].

**Can a cracker just patch out the check?** Yes, for any offline-capable desktop app. The server's job is to make honest use smooth and casual sharing awkward, not to stop determined crackers. See [[Licensing and Anti-Piracy]].

**Is a hashed machine ID personal data under GDPR?** Probably yes (it's a persistent identifier linked to a buyer). Salt it per product, keep it only while the activation is live plus a short audit window, and mention it in the privacy notice. See [[GDPR and Data Protection for Small Apps]].

**How do I back up the signing key?** Two offline copies (password manager entry plus an encrypted USB or paper backup in a different place). Losing it means every installed app must be updated to a new public key; leaking it means anyone can mint licences. See [[Backups and Disaster Recovery]].

**Should I use JWT for the offline token?** You can (EdDSA JWTs), but a minimal `payload.signature` format with a fixed algorithm avoids the `alg` confusion class of bugs and is easy to verify in C# and TypeScript clients. Either way, pin the algorithm.

**How do refunds reach the app quickly?** They don't need to be instant. Revocation takes effect at the next refresh (every 3–7 days when online). If you need faster, shorten token lifetime, at the cost of more offline downgrades.

**Can the same server handle a Roblox game's purchases?** No. Roblox purchases go through Roblox's own `MarketplaceService` and receipts; your server only sees them if the game calls your API. Keep desktop licences and Roblox entitlements in separate tables. See [[Game Backends beyond Roblox]].

## What great looks like

| Area | Acceptance check |
|---|---|
| Purchase → key | A test-mode purchase produces exactly one licence and one email, even with webhook redelivery (see [[Webhooks Receiving and Sending Reliably]]) |
| Seat limit | 20 concurrent activations of a 3-seat key yield exactly 3 successes (concurrency test, not a sequential one) |
| Offline | Client with network disabled for 29 days keeps Pro; on day 31 (no refresh) shows a clear "reconnect" state, not a crash or silent downgrade mid-work |
| Revocation | Refund in the provider's test mode → next refresh returns `licence-inactive`; dispute won → restored |
| Key rotation | A token signed with the new `kid` verifies in the current client; old-`kid` tokens keep working until expiry; the procedure is written down |
| Secrets | Private signing key not in git, not in the container image, backed up offline twice |
| Privacy | Keys and machine IDs stored hashed; activation records deleted after deactivation + audit window |
| Support | Admin can look up by email/order, see activations, free a seat, resend the key, all audited |
| Abuse | Activation, refresh and trial endpoints rate-limited; alerts on keys with unusual activation churn |
| Client UX | Every server error maps to a problem type with a human message and an action button |

## Signing in Node and Python (same token format)

The C# signer above uses Ed25519 with a `kid`. If the licence API is written in Node or Python, the format must stay identical so existing clients verify it.

Not run — check before use.
```ts
// Node 24/26: Ed25519 is built into node:crypto — no dependency needed
import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";

const KEYS: Record<string, string> = { k2026a: process.env.LICENCE_SIGNING_KEY_K2026A! };   // PEM (PKCS#8), from the secret store
const ACTIVE_KID = "k2026a";

export function signLicenceToken(claims: object): string {
  const payload = Buffer.from(JSON.stringify({ ...claims, kid: ACTIVE_KID })).toString("base64url");
  const sig = sign(null, Buffer.from(payload), createPrivateKey(KEYS[ACTIVE_KID]));          // null algorithm = Ed25519
  return `${payload}.${sig.toString("base64url")}`;
}

export function verifyLicenceToken(token: string, publicKeysPem: Record<string, string>) {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  const pem = publicKeysPem[claims.kid];
  if (!pem) return null;
  const ok = verify(null, Buffer.from(payload), createPublicKey(pem), Buffer.from(sig, "base64url"));
  return ok && claims.exp * 1000 > Date.now() ? claims : null;
}
```

Not run — check before use.
```python
# Python: cryptography's Ed25519
import base64, json, time
from cryptography.hazmat.primitives.serialization import load_pem_private_key

def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()

def sign_licence_token(claims: dict, kid: str, private_pem: bytes) -> str:
    key = load_pem_private_key(private_pem, password=None)          # Ed25519PrivateKey
    payload = b64u(json.dumps({**claims, "kid": kid}, separators=(",", ":")).encode())
    return f"{payload}.{b64u(key.sign(payload.encode()))}"

# Example claims: {"lic": "<licence id>", "prod": "pro", "mh": "<machine hash>", "iat": int(time.time()), "exp": int(time.time()) + 30*86400}
```

The signature covers the **base64url payload string**, exactly as the C# version must; write one cross-language test vector (fixed key, fixed claims, expected token) and run it in every implementation.

## Second worked example — browser extension "Pro" licence

**Situation (example):** a productivity browser extension sells Pro for a yearly fee. Extensions have no stable machine ID, run on several browsers per person, and their code is fully readable by anyone.

1. **Account-based, not key-based.** Pro attaches to a user account (email magic link or Google sign-in via `chrome.identity.launchWebAuthFlow` with PKCE). Seat = account, with a soft cap of e.g. 5 active browsers.
2. **Purchase:** a hosted checkout from a Merchant of Record (Paddle, Polar, Lemon Squeezy, or Stripe's merchant-of-record offering where available — **unverified** availability) opened in a tab; the webhook marks the account Pro.
3. **Entitlement token:** the extension calls `GET /v1/entitlements` with its session token and receives the same signed Ed25519 token (7-day `exp`), stored in `chrome.storage.local`. The service worker checks the signature with the bundled public key, so features keep working offline for a week.
4. **Device list:** each install generates a random install ID on first run (no fingerprinting; fingerprinting browsers raises privacy and store-policy problems). The server keeps `(user_id, install_id, browser, last_seen)`; when over the cap, the user picks which to sign out.
5. **Server-side features are the real protection.** Anything valuable (sync, AI calls, cloud storage) is enforced by the API on each request, so a patched extension gets only the client-only features.
6. **Store policies:** extension stores require disclosure of data collection and may restrict remote code; payments are your own (Chrome Web Store payments were retired years ago). Check each store's current policy (**unverified** details).

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Verifying licences with an online call on every app start, with no offline path | Signed offline token + grace period |
| Using HMAC (shared secret) for offline tokens, shipping the secret in the client | Asymmetric signatures (Ed25519); only the public key ships |
| Machine fingerprint from MAC address or a single volatile ID | Several stable components, hashed with a per-product salt; tolerate partial changes |
| Seat counting with `count(*)` then insert, no lock | Transaction + row lock on the licence, or a unique-slot design |
| Revoking on any failed refresh | Distinguish "offline" from "revoked by server" |
| Returning different errors for "no such key" and "revoked key" | Same generic message to unauthenticated callers |
| Licence key in URL query strings | Body or header |
| Logging raw keys | Hash or hint (`ABCD-…-WXYZ`) only |

## More FAQ

**Per-seat licences for teams?** Sell seats on an organisation; members activate with their own account, the org admin assigns seats. Tie seat counts to the subscription quantity from the payment provider. See [[Multi-Tenant and Team Accounts]].

**Lifetime licences and update entitlements?** Common model: perpetual use of versions released before `updates_until`, with paid renewal for later versions. Put `updates_until` in the token and compare with the build date compiled into the app.

**What about Steam or console games?** The platform handles ownership. For online features, verify a platform session ticket on your server (e.g. Steam's auth session tickets checked via the Steam Web API) and link it to your player record. Don't build a parallel key system. See [[Game Backends beyond Roblox]].

**Do UK, EU and US consumer rules affect refunds of digital licences?** Yes. UK (Consumer Contracts Regulations) and EU (Consumer Rights Directive) give a 14-day withdrawal right for distance sales, which for digital content is lost only if the buyer expressly consents to immediate supply and acknowledges losing the right. The US has no general federal cooling-off right for software; card-network chargeback rules and state laws apply. Merchants of record handle much of this for you. See [[GDPR and Data Protection for Small Apps]] for the data side.

## Unverified / changes fast
- Stripe merchant-of-record ("Managed Payments") availability by country in late 2026.
- Browser extension store payment and remote-code policies.
- Keygen paid tier prices (not shown on the page); Polar/Paddle/Lemon Squeezy licence API limits and fees.
- Provider event names for refunds/chargebacks (check each provider's docs).
- Whether your MoR re-fetch APIs are rate-limited.
- The per-sale fee table uses an assumed USD→GBP rate; recompute with today's rate and your provider's current pricing page.
- Whether a future .NET release adds a built-in Ed25519 type (none in .NET 10 as far as checked).

## Real-world references
- [[Reference Repos - Backends and APIs]] — Keygen API (licences, machines, policies, signed responses) is the closest open reference for this design; Lago for usage billing.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — Storm-0558 (stolen signing key): why the licence private key is kept offline with a `kid` rotation plan.
- [[Postmortems - Supply Chain and Update Failures]] — signing and update-channel compromises that apply equally to licence-signing keys.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 8032 (Ed25519), RFC 9457 (problem details), RFC 7519 (JWT) if you choose JWT tokens.
- Keygen docs — https://keygen.sh/docs/
- Polar pricing — https://polar.sh/resources/pricing
- RFC 8032 EdDSA — https://www.rfc-editor.org/rfc/rfc8032

## Sources
- https://keygen.sh/pricing/ — Keygen Dev tier (100 ALUs, 10 releases), CE free, ALU definition (checked 2026-11-27)
- https://keygen.sh/docs/ — Keygen licensing concepts (not re-read this pass)
- https://polar.sh/resources/pricing — Polar Starter 5% + 50¢, +1.5% non-US cards, paid plans (checked 2026-11-28)
- Hetzner 2026 price adjustments (three waves: 2026-04-01, 2026-04-29, 2026-06-15) per press coverage seen 2026-11-28
- https://www.bouncycastle.org/ — BouncyCastle Ed25519 for .NET (not re-read this pass)

## Related
- [[Multi-Tenant and Team Accounts]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Webhooks Receiving and Sending Reliably]]
- [[Backend & Data MOC]] · [[Licensing and Anti-Piracy]] · [[ASP.NET Core Minimal API Zero to Deployed]]
- [[Webhooks Receiving and Sending Reliably]] · [[Transactional Email for Apps]] · [[Schema Design Indexes and Migrations]]
- [[Monetisation and Payments]] · [[Pricing Models for Desktop Utilities]] · [[Free vs Pro Feature Splits]]
- [[Customer Support and Refunds Playbook]] · [[Backups and Disaster Recovery]] · [[Paywalls and Upgrade Prompts in Desktop Apps]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] (subscriptions → entitlements) · [[Admin Back-Office]] (support console, audit, refunds)
