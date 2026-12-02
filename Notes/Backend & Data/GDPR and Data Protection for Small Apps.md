---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, privacy]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "The engineering side of UK GDPR / EU GDPR (with a UK / EU / US side-by-side table covering US state laws and COPPA) for a solo seller of apps with accounts, sync and telemetry: lawful bases per data type, ICO fee and breach rules, processors and transfers, export/delete endpoints and purge jobs in ASP.NET Core, a retention schedule, privacy-friendly telemetry, website cookies, children and DPIAs. Not legal advice."
use-when: ["launching an app with accounts or telemetry to UK/EU users", "a user asks for a copy or deletion of their data", "choosing what telemetry to collect", "writing a privacy notice and retention schedule", "handling a possible data breach"]
stack: [gdpr, uk-gdpr, csharp, aspnet-core, postgres]
level: intermediate
verified: 2026-11-28
---

# GDPR and Data Protection for Small Apps

> [!summary] TL;DR
> - **Collect less**: random install IDs, hashed machine IDs, no IPs in telemetry, opt-in analytics. Most GDPR work disappears when you don't hold the data.
> - Pick and **record a lawful basis per data type** (contract for licences/accounts, legal obligation for invoices, consent for analytics). Publish a privacy notice listing processors and retention.
> - Build **export and delete** as real endpoints plus jobs from day one, covering telemetry, R2, the IdP, the email provider and post-restore re-deletion.
> - UK sellers: pay the **ICO data protection fee** if required (about £52/year for most small businesses per ICO guidance; confirm on the fee page). Keep a **breach plan** with the 72-hour clock.
> - Selling to the EU from the UK may require an **EU representative** (Art. 27) unless an exemption applies — check. EU-based sellers deal with their own country's regulator; US-based sellers still owe EU/UK GDPR to users they target there, plus US state privacy laws (for example California's CCPA/CPRA) once over their thresholds.
> - **Not legal advice.** For health data, children, large-scale tracking or international transfers, get proper advice.

## Use this note when
- You're about to launch an app that has accounts, sync, crash reports or telemetry.
- A customer emails "delete my data" or "send me my data".
- You're designing telemetry for a gaming utility, mobile app or security app.
- Wrong note? Business and legal setup (company, terms, EULA): [[Legal and Ops for Indie Software]]. Payment/VAT: [[VAT and Sales Tax for Software Sellers]] and [[Monetisation and Payments]]. Product analytics design: [[Analytics and Metrics for a Paid Desktop App]]. Children and Roblox-specific rules: [[Monetisation Policy, Safety and Age Rules]].

> **Not legal advice.** This is a developer's summary from public guidance. Business and legal setup is in [[Legal and Ops for Indie Software]].

## Which rules apply

- **UK GDPR + Data Protection Act 2018** if you're UK-based or target UK users. The regulator is the **ICO**.
- **EU GDPR** if you offer goods or services to people in the EU, even from the UK or the US. Each EU country has its own regulator.
- **Outside the UK and EU:** UK/EU GDPR still apply to UK/EU users you target. Your home rules apply too, for example US state privacy laws (California CCPA/CPRA and others with revenue or user-count thresholds, *check current thresholds*), Canada's PIPEDA or Australia's Privacy Act. The engineering in this note (minimise, export, delete, breach plan) covers most of them.
- **PECR** (UK) / the **ePrivacy** rules (EU) cover cookies and similar storage or access on a user's device, and electronic marketing. How they apply to desktop-app telemetry is worth checking against current guidance (*not verified here*): the conservative reading is that reading/writing identifiers on the device for non-essential purposes needs consent.
- The UK's **Data (Use and Access) Act 2025** is changing parts of the UK regime (for example some cookie exemptions, complaints handling and legitimate-interest rules), with provisions commencing in stages. The ICO notes its breach guidance is under review because of it. Check the ICO site for what is in force (*commencement details not verified this pass*).
  - **Update, checked 2026-11-28:** the main data protection changes commenced on **2026-02-05** (SI 2026/82), including the new cookie/storage exemptions (a statistics/analytics exemption among them; advertising uses are not exempt). The complaints duty (section 103) commenced on **2026-06-19**: you must **acknowledge a data protection complaint within 30 days** and respond without undue delay. The ICO says all outstanding DUAA data protection provisions are now in force. Commentators disagree on the exact number of new cookie exemptions, so read the ICO's storage-and-access guidance before relying on one for desktop telemetry.
- **EU representative (Art. 27 EU GDPR):** a UK business with no EU establishment that targets EU customers generally must appoint a representative in the EU, unless processing is occasional, low-risk and doesn't include special categories at scale. Small services exist for this; weigh it against using a merchant of record and minimising data (*check your case*).
- **Children:** the UK **Age Appropriate Design Code** applies to online services likely to be accessed by children. Gaming utilities and Roblox-adjacent tools can be. Default to high privacy, no profiling, no nudges (see [[Dark Patterns and Ethical Monetization]]).

## The principles, translated

| Principle | Meaning for your backend |
|---|---|
| Lawfulness, fairness, transparency | Have a lawful basis for each use. Say what you do in a privacy notice people can find |
| Purpose limitation | Licence data is for licensing. Don't quietly reuse it for ad targeting |
| **Data minimisation** | Don't collect it if you don't need it: no IPs in telemetry, no full machine names, hash machine IDs |
| Accuracy | Let users fix their email/name |
| **Storage limitation** | A retention period for every table, enforced by jobs (below) |
| Integrity and confidentiality | TLS, encryption, access control, backups (see [[API Security Hardening Checklist]]) |
| Accountability | Write down what you decided and why (records, assessments) |

## Lawful basis per data type (typical choices)

The ICO lists six lawful bases (consent, contract, legal obligation, vital interests, public task, legitimate interests) and offers an interactive checker to pick one and record it.

| Data | Typical basis | Notes |
|---|---|---|
| Account email, licence, order, activations | **Contract** (needed to provide what they bought) | |
| Invoices, tax records | **Legal obligation** | Keep for the tax-law period (see [[VAT and Sales Tax for Software Sellers]]) |
| Security logs (auth failures, abuse detection) | **Legitimate interests** | Short retention. Do a quick balancing test and write it down |
| Crash reports | Legitimate interests **or** consent | Opt-in is the safer, friendlier default for dumps that may contain personal data |
| Usage telemetry/analytics | **Consent** (opt-in) is the safe default for desktop apps | Consent must be freely given, specific and revocable. Telemetry off ≠ app broken |
| Marketing emails | Consent (or the "soft opt-in" for existing customers under PECR, with easy opt-out) | Separate from transactional email ([[Transactional Email for Apps]]) |
| End-to-end encrypted user content (notes, files, vault items) | Contract | Zero-knowledge: you can't read it, but it's still their data. Delete it on request |
| Support emails | Contract / legitimate interests | Retention in the help desk |
| Website analytics | Consent (cookie banner) unless a cookieless, aggregate tool qualifies for an exemption (*check DUAA changes*) | See "Website" below |

**Legitimate interests assessment (LIA), three questions to write down:** What's the interest? Is the processing necessary for it? Do the person's interests override it? Two paragraphs per use is enough at this size.

## What the ICO expects from a small business

- **Data protection fee:**
  - Most organisations that process personal data must pay it, unless exempt (the ICO's fee page, checked 2026-11-27, confirms the duty but didn't show amounts).
  - The ICO's beginner guide gives **£52/year for most businesses** (tier 1). Confirm on the ICO fee page; a direct-debit discount has existed in the past (*unverified*).
  - Use the ICO's self-assessment to see whether you must register and which tier applies.
  - The ICO's head office moved from Wilmslow to Manchester in September 2026 (relevant only for postal addresses in your notice).
- **Privacy notice:** tell people what you collect, why, the lawful basis, who you share it with (processors), how long you keep it, international transfers, their rights, and how to complain (to the ICO). Review it when your data use changes. The ICO has a generator for small organisations.
- **Records of processing:** a simple spreadsheet is fine at this size. The retention table below is a good start.
- **Breach response:**
  - Assess the risk to people's rights and freedoms.
  - If a risk is **likely**, notify the ICO as soon as possible and, where feasible, **within 72 hours** of becoming aware.
  - Tell affected people directly when the risk is high.
  - Keep an internal log of all breaches, even ones you don't report.
  - The ICO publishes a short "72 hours" guide for small businesses.

### Breach playbook (copy into your ops notes)

```markdown
## Personal data breach
T+0   Contain: rotate keys, revoke tokens, block the hole. Preserve logs.
T+4h  Facts: what data, how many people, which countries, encrypted or not, still ongoing?
T+24h Risk assessment written down (likely risk? high risk?). Decide ICO / EU regulator notification.
T+72h Notify regulator(s) if required (partial info allowed, follow up later).
      If high risk: email affected users in plain words + what they should do (e.g. change password elsewhere).
After  Breach log entry, postmortem, fixes. Update DPIA/threat model.
```

For an end-to-end encrypted app (notes, files, passwords), a server breach exposing **ciphertext only** is still a breach of personal data (account emails, metadata). Zero-knowledge lowers the risk; it doesn't remove the duty to assess.

## Processors and transfers

Every service that handles personal data for you is a **processor**:
- hosting (Hetzner, Fly.io, Railway, Render, Azure);
- R2 / object storage;
- email (Postmark, Resend, SES…);
- error tracking (Sentry) and observability (Grafana Cloud, Seq if hosted);
- uptime monitors (if they see personal data, usually not);
- your OIDC provider (Clerk, Auth0, Supabase…);
- help desk.

| Do | Why |
|---|---|
| Accept or sign each provider's **DPA** (data processing agreement) | Required for processors. Usually click-through in the dashboard or terms |
| List them in your privacy notice ("sub-processors") | Transparency |
| Prefer **EU/UK regions** for the DB and storage | Simplifies transfer rules |
| For US providers, check their transfer mechanism (EU–US Data Privacy Framework and the UK "data bridge" extension, or standard contractual clauses / the UK IDTA addendum) | Restricted-transfer rules apply. Details vary and change, so check current guidance |
| The payment provider (Paddle/Lemon Squeezy as merchant of record, or Stripe) | A merchant of record is often a separate controller for payment data (see [[Monetisation and Payments]]) |
| Keep a **sub-processor list** page and update it before adding a new one | Many B2B customers ask |

## Data subject rights, as endpoints and jobs

Respond within **one month** (extendable in some cases). Verify identity: being signed in is usually enough. Requests can arrive by email in any wording; you can't insist on a form.

| Right | Implementation |
|---|---|
| **Access / portability** | `POST /v1/me/export` → job builds a JSON/ZIP (profile, licences, activations, orders, settings, encrypted sync blobs) → emailed link or presigned download, expiring in 24 h |
| **Erasure** | `DELETE /v1/me` → soft-delete now (sign out everywhere, stop processing) → purge job after N days (for example 14, a grace period for "oops") deletes rows, R2 objects and IdP user. Keep only what law requires (invoices) |
| **Rectification** | Edit profile/email (with re-verification) |
| **Objection / withdraw consent** | Telemetry toggle in the app **and** server-side deletion of that install's events |
| **Restriction** | A `processing_restricted` flag that pauses non-essential jobs for the user |

Not run — check before use.
```csharp
// Erasure endpoint: fast, reversible for a short window, completed by a job
me.MapDelete("/", async (ClaimsPrincipal user, AppDb db, TimeProvider clock, CancellationToken ct) =>
{
    var sub = user.FindFirstValue("sub")!;
    var now = clock.GetUtcNow();
    await db.Users.Where(u => u.OidcSub == sub && u.DeletedAt == null)
        .ExecuteUpdateAsync(s => s.SetProperty(u => u.DeletedAt, now), ct);
    db.Jobs.Add(new Job { Kind = "purge_account", RunAt = now.AddDays(14),
                          Payload = JsonSerializer.SerializeToDocument(new { sub }) });
    db.AuditLog.Add(new AuditEntry { Actor = $"user:{sub}", Action = "account.delete_requested" });
    await db.SaveChangesAsync(ct);
    return Results.Accepted();
});
```

Not run — check before use.
```csharp
// Export endpoint + job: everything about the user in one JSON file, delivered by presigned link
me.MapPost("/export", async (ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    var sub = user.FindFirstValue("sub")!;
    db.Jobs.Add(new Job { Kind = "export_account", DedupeKey = $"export:{sub}:{DateTime.UtcNow:yyyyMMdd}",
                          Payload = JsonSerializer.SerializeToDocument(new { sub }) });
    await db.SaveChangesAsync(ct);                       // unique dedupe key = max one export per day
    return Results.Accepted();
}).RequireRateLimiting("per-user");

public sealed class ExportAccountHandler(AppDb db, UploadUrls storage, IEmailSender email) : IJobHandler
{
    public string Kind => "export_account";
    public async Task HandleAsync(JsonDocument payload, CancellationToken ct)
    {
        var sub = payload.RootElement.GetProperty("sub").GetString()!;
        var u = await db.Users.SingleAsync(x => x.OidcSub == sub, ct);
        var export = new
        {
            exportedAt = DateTimeOffset.UtcNow,
            profile = new { u.Email, u.CreatedAt },
            licences = await db.Licenses.Where(l => l.UserId == sub).Select(l => new { l.Id, l.ProductId, l.CreatedAt, l.RevokedAt }).ToListAsync(ct),
            activations = await db.Activations.Where(a => db.Licenses.Any(l => l.Id == a.LicenseId && l.UserId == sub))
                                              .Select(a => new { a.CreatedAt, a.LastSeenAt, a.DeactivatedAt }).ToListAsync(ct),
            orders = await db.Orders.Where(o => o.UserId == u.Id).Select(o => new { o.ProviderOrderId, o.AmountCents, o.Currency, o.CreatedAt }).ToListAsync(ct),
            syncedItems = await db.SyncItems.Where(s => s.UserId == u.Id && !s.Deleted)
                                            .Select(s => new { s.Id, ciphertext = Convert.ToBase64String(s.Ciphertext), s.UpdatedAt }).ToListAsync(ct),
        };
        var key = $"users/{u.Id}/exports/{Guid.CreateVersion7()}.json";
        await storage.PutJsonAsync(key, export, ct);
        await email.SendAsync(u.Email, "Your data export", $"Download (valid 24 hours): {storage.CreateDownloadUrl(key, "export.json", TimeSpan.FromHours(24))}", ct);
    }
}
// Lifecycle rule deletes users/*/exports/* after 2 days.
```

The purge job (see [[Background Jobs and Queues]]) must also:
- delete or anonymise in **telemetry** (by linked install IDs);
- remove **R2 objects** under `users/{id}/`;
- delete the user at the **IdP**;
- remove them from the **email provider's** contact lists/suppression where appropriate (keep a suppression entry if they unsubscribed, so you never email them again);
- cancel or flag subscriptions at the payment provider;
- delete help-desk conversations after their own retention;
- leave **backups** to age out on their normal retention, with that stated in the privacy notice. Don't re-import deleted users when restoring: re-apply a "deleted users" list after any restore (see [[Backups and Disaster Recovery]]).

Not run — check before use.
```sql
-- Keep a minimal erasure log (no personal data beyond a hash) so restores can re-apply deletions
create table erasures (
  sub_hash text primary key,                  -- sha256(oidc_sub)
  erased_at timestamptz not null default now()
);
-- After a restore:
-- delete from users where encode(sha256(oidc_sub::bytea), 'hex') in (select sub_hash from erasures);
```

## Retention schedule (example: adapt and publish)

| Data | Keep | Enforced by |
|---|---|---|
| Account + licences | While the account is active, then deleted after a 14-day grace period | Purge job |
| Orders/invoices | As long as tax law requires (often several years; check yours) | Kept, minimised to billing fields |
| Activations | Until the licence is deleted. Stale activations pruned after 1 year unseen | Daily job |
| Auth/security logs | 30–90 days | Log backend retention |
| Raw telemetry events | 13 months (allows a year-on-year comparison) | Monthly partition drop |
| Crash dumps | 30–90 days | R2 lifecycle rule |
| Webhook payloads | 30 days (keep event IDs longer for dedupe) | Daily job |
| Data exports | 2 days | R2 lifecycle rule |
| Backups | 35 daily + 12 monthly | Bucket lifecycle |
| Support emails | 2 years after the last contact | Help desk setting |
| Email provider logs | Provider default (Postmark: 45 days) | Provider setting |

## Telemetry that stays on the right side

- **Opt-in** at first run, in plain words, with a link to exactly what's sent. Respect the choice in every build, including betas.
- Use a random **install ID** (UUID) generated locally, not a hardware fingerprint, email or Windows username. Reset it when the user opts out and back in.
- Don't store IP addresses with events. If your proxy logs them, keep those logs briefly.
- Batch and send aggregates where you can. Strip file paths, which often contain the user's name (`C:\Users\jane\...`), from crash reports and logs.
- For **security and private-content apps** (password managers, journals, file encryptors): never send content metadata (site names, note titles, item counts per domain) in telemetry. Even counts can be sensitive.
- For **gaming utilities**: the list of installed games or running processes is personal data and can reveal a lot. Keep game detection on-device ([[Game Detection and Per-Game Profiles]]); send at most "a profile was applied", not which game, unless opted in.
- More product-side guidance: [[Analytics and Metrics for a Paid Desktop App]].

Not run — check before use.
```csharp
// Server side: telemetry ingest that refuses anything it shouldn't have
public sealed record TelemetryBatch(
    [property: Required] Guid InstallId,
    [property: Required, StringLength(32)] string AppVersion,
    [property: MaxLength(200)] List<TelemetryEvent> Events);
public sealed record TelemetryEvent(
    [property: Required, RegularExpression("^[a-z0-9_.]{1,64}$")] string Name,
    DateTimeOffset OccurredAt,
    Dictionary<string, string>? Props);       // allow-list keys server-side; drop anything else

app.MapPost("/v1/telemetry", async (TelemetryBatch b, AppDb db, CancellationToken ct) =>
{
    var allowed = new HashSet<string> { "feature", "gpuVendor", "result", "durationBucket" };
    db.TelemetryEvents.AddRange(b.Events.Select(e => new TelemetryRow
    {
        InstallId = b.InstallId, AppVersion = b.AppVersion, Name = e.Name, OccurredAt = e.OccurredAt,
        Props = (e.Props ?? []).Where(kv => allowed.Contains(kv.Key)).ToDictionary(kv => kv.Key, kv => kv.Value[..Math.Min(64, kv.Value.Length)])
    }));
    await db.SaveChangesAsync(ct);             // no IP, no user ID stored
    return Results.Accepted();
}).AllowAnonymous().RequireRateLimiting("per-user");

app.MapDelete("/v1/telemetry/{installId:guid}", async (Guid installId, AppDb db, CancellationToken ct) =>
{
    await db.TelemetryEvents.Where(e => e.InstallId == installId).ExecuteDeleteAsync(ct);   // opt-out = delete
    return Results.NoContent();
}).AllowAnonymous();
```

## Your website and download page
- Analytics cookies and similar tracking need consent under PECR unless an exemption applies (the DUAA 2025 introduced some new exemptions; check the ICO's current cookie guidance). Cookieless, aggregate analytics (Plausible-style) reduce the problem.
- Cookie banners: "Reject all" as easy as "Accept all", no pre-ticked boxes.
- Don't embed third-party trackers on account pages.

## When to do a DPIA (data protection impact assessment)

Do one, at least a short written one, if you process **sensitive data at scale**, do **systematic monitoring**, use new tech in risky ways, or process **children's data**. For a security, health or journaling app it's good practice even if not strictly required: describe the privacy design (for example zero-knowledge encryption), threats and mitigations. It doubles as marketing material (see [[Selling a Security App]]).

Short DPIA outline: (1) what and why; (2) data flows diagram; (3) necessity and minimisation; (4) risks to people (not to you); (5) mitigations; (6) residual risk and sign-off; (7) review date.

## Privacy notice skeleton
1. Who we are (name, contact, EU representative if any).
2. What we collect, per product (account, licence, sync, telemetry, crash reports, support, website).
3. Why and the lawful basis for each.
4. Who we share it with (processor list link) and international transfers.
5. How long we keep it (the retention table).
6. Your rights and how to use them (email + in-app buttons).
7. How to complain (ICO, or your EU regulator).
8. Changes to this notice (date at top).

## Decision guide

| If… | Then… |
|---|---|
| Field isn't needed for the feature | Don't collect it |
| Analytics | Opt-in, install ID, allow-listed props |
| Crash dumps | Opt-in, private bucket, 30–90 days |
| User asks for deletion | `DELETE /v1/me` flow + purge job within a month |
| Restore from backup | Re-apply erasures |
| Breach suspected | Playbook above; 72-hour clock starts on awareness |
| Selling to EU from UK | Check Art. 27 representative duty; prefer merchant of record |
| Product likely used by children | Age Appropriate Design Code defaults |

## Worked example

**Goal:** a records-of-processing table for your five backend services (an example paid desktop app with end-to-end encrypted notes sync, plus a small Roblox game leaderboard), then a purge job that really deletes a user everywhere, with a test that proves it.

**Step 1 — records of processing (one row per service).** This is the spreadsheet the ICO expects; keep it in git next to the privacy notice.

| Service | Personal data | Lawful basis | Processors | Retention |
|---|---|---|---|---|
| Licence server | Purchase email, order ID, licence, hashed machine IDs, activation times | Contract; legal obligation (invoices) | Polar/Paddle (MoR, own controller for payment data), Hetzner, Postmark | Licence: while active + 14 days after account deletion; invoices: tax period |
| Update feed | IP and user agent in CDN/proxy logs | Legitimate interests (delivery, abuse) | Cloudflare | Proxy logs ≤ 30 days; no app-side storage |
| Notes sync | Account email, device names, encrypted note blobs, sync timestamps | Contract | Hetzner, Cloudflare R2, auth provider | Until deletion + 14-day grace; backups age out in 35 days |
| Telemetry | Random install ID, app version, allow-listed events | Consent (opt-in) — check whether the DUAA statistics exemption covers your case | Hetzner or Grafana Cloud | Raw 13 months, rollups indefinitely (no personal data) |
| Game leaderboard | Roblox user ID, display name, scores | Legitimate interests (running the game); players may be children | Hetzner | Season + 1 year; delete on Roblox erasure request |

Roblox sends "Right to Erasure" requests for players to developers who store their data off-platform; honour them in the leaderboard store too (**unverified** current delivery mechanism; see [[Monetisation Policy, Safety and Age Rules]]).

**Step 2 — the purge job.** One handler, each step idempotent, so a retry after a partial failure is safe.

Not run — check before use.
```csharp
public sealed class PurgeAccountHandler(
    AppDb db, IAmazonS3 s3, UserManager<IdentityUser> users, IEmailProviderAdmin emailAdmin,
    ILogger<PurgeAccountHandler> log, TimeProvider clock) : IJobHandler
{
    public string Kind => "purge_account";

    public async Task HandleAsync(JsonDocument payload, CancellationToken ct)
    {
        var sub = payload.RootElement.GetProperty("sub").GetString()!;
        var user = await db.Users.SingleOrDefaultAsync(u => u.OidcSub == sub, ct);
        if (user is null) return;                                            // already purged
        if (user.DeletedAt is null) return;                                  // user cancelled deletion in the grace window

        // 1. Object storage: everything under users/{id}/
        await DeleteR2PrefixAsync($"users/{user.Id}/", ct);

        // 2. Database rows (FK cascades do most of it; explicit for tables without FKs)
        await db.TelemetryEvents.Where(e => db.UserInstalls.Any(i => i.UserId == user.Id && i.InstallId == e.InstallId)).ExecuteDeleteAsync(ct);
        await db.Orders.Where(o => o.UserId == user.Id).ExecuteUpdateAsync(s => s
            .SetProperty(o => o.Email, "erased@invalid")
            .SetProperty(o => o.UserId, (Guid?)null), ct);                  // keep invoice fields required by tax law, unlinked
        await db.Users.Where(u => u.Id == user.Id).ExecuteDeleteAsync(ct);   // cascades: licences, activations, synced notes, devices

        // 3. Identity / IdP
        if (await users.FindByIdAsync(sub) is { } idUser) await users.DeleteAsync(idUser);

        // 4. Email provider: remove from lists, but keep a suppression entry if they had unsubscribed
        await emailAdmin.DeleteContactAsync(user.Email, keepSuppression: true, ct);

        // 5. Erasure log so a restore can re-apply this
        var subHash = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(sub)));
        await db.Database.ExecuteSqlAsync($"insert into erasures (sub_hash) values ({subHash}) on conflict do nothing", ct);

        log.LogInformation("Purged account {SubHash}", subHash);             // never log the email
    }

    async Task DeleteR2PrefixAsync(string prefix, CancellationToken ct) { /* list + DeleteObjects, see File Storage note */ }
}
```

**Step 3 — prove it.** An integration test seeds a user with a licence, synced notes, an R2 object (against MinIO in Testcontainers) and telemetry, runs the handler, and asserts every store is empty.

Not run — check before use.
```csharp
[Fact]
public async Task Purge_removes_user_from_every_store()
{
    var u = await fx.SeedFullUserAsync();                 // DB rows + MinIO object + Identity user + telemetry
    await fx.Db.Users.Where(x => x.Id == u.Id).ExecuteUpdateAsync(s => s.SetProperty(x => x.DeletedAt, DateTimeOffset.UtcNow));
    await fx.RunJobAsync("purge_account", new { sub = u.Sub });

    Assert.False(await fx.Db.Users.AnyAsync(x => x.Id == u.Id));
    Assert.False(await fx.Db.SyncItems.AnyAsync(x => x.UserId == u.Id));
    Assert.Empty(await fx.ListObjectsAsync($"users/{u.Id}/"));
    Assert.Null(await fx.UserManager.FindByIdAsync(u.Sub));
    Assert.True(await fx.Db.Erasures.AnyAsync());
}
```

**Step 4 — answer the email.** Within one month: "Your account and synced data were deleted on 2026-11-28. Invoices are kept for the period tax law requires (for example 6 years in the UK; it varies by country and US state), without a link to your account. Backups that still contain encrypted copies expire within 35 days." Log the request and the reply date.

**Step 5 — TypeScript variant** for a Node-hosted web app: the same order of steps, with the AWS SDK v3 `DeleteObjectsCommand` (max 1,000 keys per call) and your auth library's delete-user API.

## Pitfalls
- **Telemetry on by default** with a hardware fingerprint. Fix: opt-in, random ID.
- **Deleting from the DB but not R2, IdP, email provider or telemetry.** Fix: one purge job that does all of them, with tests.
- **Restores resurrecting deleted users.** Fix: erasure log.
- **Infinite retention "just in case".** Fix: schedule + jobs.
- **IPs and emails in logs.** Fix: hashes/IDs, short retention.
- **No DPA with processors.** Fix: accept each one; keep a list.
- **Marketing to customers without the soft opt-in conditions.** Fix: separate consent, easy unsubscribe.

## Checklist
- [ ] Lawful basis recorded per data type
- [ ] Privacy notice published, linked from the app and website
- [ ] ICO fee checked/paid; EU representative question answered
- [ ] DPAs accepted; sub-processor list published
- [ ] Export and delete endpoints + jobs working end to end
- [ ] Retention jobs and lifecycle rules match the notice
- [ ] Telemetry opt-in, no IPs, allow-listed properties
- [ ] Breach playbook written; breach log exists
- [ ] DPIA for any security, health or other sensitive-data product
- [ ] Complaints process: acknowledge within 30 days (DUAA, in force 2026-06-19)

## FAQ

**Do I need to register with the ICO?** Most UK businesses processing personal data must pay the data protection fee unless exempt; for most small businesses it's tier 1 (about £52/year per the ICO's beginner guide; confirm on the fee page). Use the ICO's self-assessment.

**Is a hashed machine ID or random install ID personal data?** Treat both as personal data: they're unique identifiers that single out a device. Minimise them, don't link install IDs to accounts unless needed, and give retention periods.

**Do I need consent for crash reports?** Opt-in is the safe default because dumps can contain personal data. Small, scrubbed exception reports may fit legitimate interests; write the balancing test down.

**Does GDPR apply to the Roblox leaderboard?** Yes, if you store Roblox user IDs or names off-platform; many players are children, so keep the minimum (ID, display name, score), no profiling, and honour erasure requests. See [[Game Backends beyond Roblox]].

**What about backups when a user asks for deletion?** You don't have to edit backups if they're secured, expire on a stated schedule, and you re-apply deletions after any restore (the `erasures` table). Say so in the privacy notice. See [[Backups and Disaster Recovery]].

**Is a US host or US email provider a problem?** Not by itself. Use providers with a UK/EU transfer mechanism (UK data bridge / EU–US DPF certification, or IDTA/SCCs), sign their DPA, and list them. Prefer EU regions for the database.

**What changed with the Data (Use and Access) Act?** Main changes commenced 2026-02-05 (including new cookie/storage exemptions and changes to legitimate interests), and the complaints duty on 2026-06-19 (acknowledge within 30 days). Re-read the ICO's DUAA pages before relying on an exemption.

**What if I get a breach at 2 am on Saturday?** The 72-hour clock runs from awareness, including weekends. Contain first, then write down facts and risk; partial notification is allowed, with updates later.

**How much does compliance cost a solo dev?** Mostly time: the ICO fee, a privacy notice, DPAs (free click-throughs), and engineering for export/delete. An EU Art. 27 representative service costs extra if you need one (**unverified** prices).

## UK, EU and US side by side (snapshot 2026-12-01)

Not legal advice. The engineering answer (minimise, document, export, delete, secure, notify) is nearly identical across all three; the paperwork and thresholds differ.

| Topic | UK | EU | US |
|---|---|---|---|
| Main law | UK GDPR + DPA 2018, amended by the **Data (Use and Access) Act 2025** (main data protection changes in force 2026-02-05; complaints duty 2026-06-19) | EU GDPR; ePrivacy Directive (national laws); **Data Act** applies from 2025-09-12 (connected products, cloud switching); **AI Act** phasing in; **Digital Omnibus** amendments to GDPR/cookies **proposed, still in negotiation** at the last check | No federal comprehensive law. **~20 state comprehensive laws** (California CCPA/CPRA plus others; Indiana, Kentucky and Rhode Island took effect 2026-01-01). Sector laws: **COPPA** (children under 13), HIPAA (health providers/insurers and their vendors), GLBA (finance), FTC Act §5 (unfair/deceptive practices) |
| Applies to a small app when… | You target or monitor UK users | You target or monitor EU users | Mostly **thresholds**: e.g. California applies to businesses over ~$26.6M revenue (inflation-adjusted, **verify**), or buying/selling/sharing data of 100k+ consumers, or 50 %+ revenue from selling/sharing; many states use 100k consumers (some lower). COPPA and FTC Act apply regardless of size |
| Legal basis needed? | Yes (6 lawful bases); DUAA added "recognised legitimate interests" | Yes (6 lawful bases) | No general requirement; **notice at collection** and **opt-out** rights (sale, sharing, targeted ads, some profiling); opt-in for sensitive data in several states |
| Cookies / device storage | PECR: consent unless strictly necessary or a DUAA exemption applies (e.g. some statistics/analytics, with conditions) | ePrivacy: consent unless strictly necessary | No consent rule; honour **Global Privacy Control** where state law requires (California and several others) |
| Rights | Access, rectification, erasure, restriction, portability, objection; 1 month (extendable); **complaints procedure with 30-day acknowledgement** (DUAA) | Same rights; 1 month (extendable by 2) | Know/access, delete, correct, portability, opt-out; typically **45 days** (extendable by 45); appeals process required in many states |
| Breach notice | Regulator (ICO) within 72 h if risk likely; individuals if high risk | Regulator within 72 h; individuals if high risk | **All 50 states** have breach-notification laws; timelines vary (often "without unreasonable delay", some 30–60 days); some require AG notice |
| Children | **Age Appropriate Design Code** (under 18); Online Safety Act duties for user-to-user services | GDPR Art. 8: parental consent for information-society services under 13–16 (by country); DSA protections for minors | **COPPA** (under 13): verifiable parental consent; the FTC's amended COPPA Rule took effect 2025-06-23 with compliance required by 2026-04-22 (**verify**); several states add teen protections |
| International transfers | UK adequacy regs, **UK–US data bridge**, IDTA/Addendum | Adequacy decisions, **EU–US Data Privacy Framework** (upheld by the EU General Court in September 2025; further appeal possible), SCCs | No general transfer restrictions; new federal rules restrict bulk sensitive data transfers to "countries of concern" (DOJ rule, 2025) |
| Representative | UK representative if no UK establishment and targeting UK users (exemptions exist) | **EU representative (Art. 27)** if no EU establishment (exemptions exist) | None, but state laws require specific contact methods (e.g. toll-free number or webform in some cases) |
| Max penalties | £17.5m or 4 % of global turnover (PECR now aligned to this level) | €20m or 4 % | State AG penalties per violation (e.g. $7,500 in Indiana/Kentucky, $10,000 in Rhode Island); California CPPA administrative fines; FTC consent orders |
| Regulator | ICO | National DPAs (lead authority via one-stop-shop if established in the EU) | State AGs, California Privacy Protection Agency, FTC |

**California extras (2026):** CPPA regulations on **risk assessments**, **automated decision-making technology (ADMT)** and **cybersecurity audits** began phasing in from 2026-01-01 with staggered compliance dates for audits and ADMT (**verify** dates for your size).

**Practical rule for an indie app selling worldwide:** build to the strictest common denominator — opt-in analytics, data minimisation, export/delete endpoints, a complaints/appeals path, 72-hour breach plan, a "Do Not Sell or Share" statement (usually "we don't"), GPC respected on the website, and no children's data without an age-gating plan.

## What great looks like

| Area | Acceptance check |
|---|---|
| Data map | A table of every personal-data field: where stored (DB, object storage, logs, backups, processors), purpose, lawful basis, retention, who can access |
| Export | `POST /v1/me/export` produces a machine-readable archive (JSON/CSV) of everything in the data map within the deadline; tested with a seeded user |
| Deletion | Account deletion removes or anonymises data in **every** location in the data map (DB, object storage, search index, analytics, cache, IdP, email provider suppression rules kept, payment provider per its policy), logs a completion record, and re-applies after any backup restore |
| Retention | Scheduled jobs enforce each retention period; a dashboard or query shows the oldest row per table |
| Consent | Analytics/marketing consent stored with timestamp, version of the notice, and source; withdrawal works immediately |
| Breach readiness | Runbook with contacts; a tabletop exercise done once; logs sufficient to scope a breach |
| Processors | DPAs accepted, sub-processor list published, transfer mechanism noted per processor |
| Security | Encryption in transit everywhere, at rest for backups, least-privilege access, MFA on all admin consoles |
| Requests | A queue for access/deletion/correction requests and complaints, with deadlines per jurisdiction (1 month UK/EU, 45 days most US states) |

## Deletion across systems (Node sketch)

Not run — check before use.
```ts
// One deletion job per account; each step is idempotent and recorded so retries resume where they stopped
const steps: Array<[string, (userId: string) => Promise<void>]> = [
  ["revoke_sessions",   (id) => sql`delete from sessions where user_id = ${id}`.then(() => {})],
  ["delete_files",      (id) => deletePrefix("user-uploads", `u/${id}/`)],                 // object storage
  ["delete_search",     (id) => meili.index("notes").deleteDocuments({ filter: `owner_id = "${id}"` }).then(() => {})],
  ["delete_analytics",  (id) => sql`delete from events where install_id in (select install_id from installs where user_id = ${id})`.then(() => {})],
  ["delete_idp_user",   (id) => idp.deleteUser(id)],                                       // hosted IdP, if any
  ["anonymise_orders",  (id) => sql`update orders set email = null, name = null, user_id = null where user_id = ${id}`.then(() => {})], // keep invoices for tax law
  ["delete_user_row",   (id) => sql`delete from users where id = ${id}`.then(() => {})],
  ["record_erasure",    (id) => sql`insert into erasures (user_id_hash, completed_at) values (encode(sha256(${id}::bytea), 'hex'), now())`.then(() => {})],
];

export async function runDeletion(jobId: string, userId: string) {
  for (const [name, fn] of steps) {
    const done = await sql`select 1 from deletion_steps where job_id = ${jobId} and step = ${name}`;
    if (done.length) continue;
    await fn(userId);
    await sql`insert into deletion_steps (job_id, step, done_at) values (${jobId}, ${name}, now())`;
  }
}
```

Invoices and tax records are usually kept for the statutory period (legal obligation basis) with the rest of the profile removed; say so in the privacy notice.

## Second worked example — a public Discord bot

**Situation (example):** a moderation and levelling bot used in thousands of servers worldwide.

1. **Roles:** for server-specific data (warnings, levels), the bot developer is generally a controller of the data it stores; server admins configure what is collected. Explain this in the privacy policy (**legal characterisation varies; check**).
2. **Discord's own rules:** the Developer Terms and Developer Policy require a privacy policy, limit use of message content and user data to the bot's stated functionality, and restrict selling or sharing data (re-read the current policy). Privileged intents (message content, members, presences) need justification for verified bots.
3. **Minimise:** store IDs, not usernames/avatars (fetch live); don't store message content unless a feature needs it, and then with short retention (e.g. 30 days for mod logs).
4. **Ages:** Discord's minimum age is 13 (higher in some countries). Treat users as potentially children: no profiling, no targeted ads, no selling data — this also keeps COPPA/AADC exposure low.
5. **Rights requests:** a `/privacy` command shows what is stored and offers `/privacy delete` (removes the user's levels, warnings they received *after* weighing the server's legitimate interest in moderation records — document the decision), and an email address for full requests.
6. **Server removal:** when the bot leaves a guild, schedule deletion of that guild's data after a stated grace period.
7. **Processors:** hosting, database, error tracking — listed in the policy with regions.

Architecture context: [[Discord Bot Architecture and Scaling]]; abuse and safety: [[Discord Bot Security, Permissions and Abuse Prevention]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Assuming GDPR doesn't apply because the business is in the US | It applies to EU/UK users you target; US state laws may apply too |
| "Anonymised" data that's really pseudonymised (hashed emails, install IDs) | Treat as personal data |
| Deleting the user row only (files, search index, analytics, IdP left behind) | Deletion across the whole data map |
| Cookie banner with pre-ticked boxes or no "Reject all" | Equal-prominence reject; no pre-ticking |
| Logging full request bodies and IPs forever | Redaction + 30–90 day retention |
| Copying a privacy policy from another product | Write it from your own data map |
| Ignoring breach notification because "no one noticed" | Log every breach; assess; notify when the threshold is met |
| Collecting date of birth "just in case" | Collect only what a feature needs |

## More FAQ

**Do US state laws apply to a tiny indie app?** Usually not the comprehensive ones (thresholds are high), but COPPA, the FTC Act and breach-notification laws apply regardless of size. Following the GDPR-style engineering in this note covers most obligations if you grow past thresholds.

**What's the minimum for a hobby project with accounts?** Privacy notice, minimal data, HTTPS, hashed passwords via a proper library or IdP, export/delete on request (even manual), and a breach plan.

**Does the EU AI Act affect my app?** If you use AI features (chatbots, generated content), transparency duties apply (tell users they're interacting with AI; label some synthetic content), phased in from 2025–2026. High-risk categories (hiring, credit, education scoring, etc.) carry heavy duties; timelines were under review in the Digital Omnibus (**unverified**).

## Unverified / changes fast
- California CCPA thresholds (inflation-adjusted) and CPPA ADMT/risk-assessment/audit compliance dates.
- COPPA amended rule compliance date (2026-04-22 as remembered).
- EU Digital Omnibus final text and timing; AI Act high-risk timeline changes.
- EU–US DPF litigation status after the September 2025 General Court ruling.
- Discord Developer Policy wording on data retention and message content.
- ICO fee tiers and amounts beyond the beginner guide's £52 figure; any direct-debit discount.
- Which Data (Use and Access) Act 2025 provisions are in force on 2026-11-28 (cookies, complaints, legitimate interests).
- Art. 27 representative exemptions for a small UK seller.
- PECR/ePrivacy application to desktop telemetry.
- Current EU–US DPF / UK data bridge status.
- The exact number and wording of DUAA cookie exemptions (commentators disagree) and whether the statistics exemption covers desktop-app telemetry.
- How Roblox currently delivers Right to Erasure requests to developers.

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — LastPass (ICO fine 2025), mSecure (2026-11): what regulators and users expect after a breach.
- [[Platform Policies and Guidelines Directory]] — app-store and Roblox privacy and child-safety rules that sit alongside GDPR.
- [[Standards, RFCs and Specs Every App Developer Meets]] — section 11 links the primary texts (UK GDPR, EU GDPR, PECR).
- [[Architecture Case Studies - Web, Backend and SaaS]] — Plausible: privacy-first analytics architecture.
- ICO: what the DUAA means for organisations — https://ico.org.uk/about-the-ico/what-we-do/legislation-we-cover/data-use-and-access-act-2025/the-data-use-and-access-act-2025-what-does-it-mean-for-organisations
- GOV.UK: DUAA commencement plans — https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement
- ICO: new complaints law in force — https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/new-data-protection-complaints-law-now-in-force/

## Sources
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/02/statement-on-the-commencement-of-the-data-use-and-access-act-duaa — DUAA main commencement 2026-02-05 (searched 2026-12-01)
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/one-year-on-marking-the-12-month-commencement-of-the-data-use-and-access-act/ — all DUAA data protection provisions in force; PECR fines guidance in development (searched 2026-12-01)
- https://trustarc.com/resource/new-in-2026-state-privacy-laws-in-indiana-kentucky-and-rhode-island/ and Bloomberg Government / JD Supra coverage — Indiana, Kentucky, Rhode Island laws effective 2026-01-01; penalties $7,500 / $10,000; 19–20 state laws (searched 2026-12-01)
- https://www.europarl.europa.eu/legislative-train/ (Digital Omnibus, procedure 2025/0359(COD)) — still in negotiation at last result found, May 2026 (searched 2026-12-01)
- https://ico.org.uk/for-organisations/advice-for-small-organisations/your-beginner-s-guide-to-data-protection/ — fee figure, basics (earlier pass)
- https://ico.org.uk/for-organisations/advice-for-small-organisations/news-blogs-and-events/blogs/15-things-all-small-businesses-need-to-know-about-data-protection/ — small business checklist (earlier pass)
- https://ico.org.uk/for-organisations/advice-for-small-organisations/getting-started-with-gdpr/data-protection-advice-on-common-topics/ — common topics (earlier pass)
- https://ico.org.uk/for-organisations/report-a-breach/personal-data-breach/ — breach reporting (earlier pass)
- https://ico.org.uk/for-organisations/sme-web-hub/72-hours-how-to-respond-to-a-personal-data-breach — 72-hour guide (earlier pass)
- https://ico.org.uk/for-organisations/advice-for-small-organisations/key-data-protection-terms-you-need-to-know/ — terms (earlier pass)
- https://ico.org.uk/for-organisations/data-protection-fee/ — fee duty; Manchester office move Sept 2026 (checked 2026-11-27)
- https://postmarkapp.com/pricing — Postmark 45-day default retention (checked 2026-11-27)
- https://www.gov.uk/guidance/data-use-and-access-act-2025-plans-for-commencement and https://legislation.gov.uk/uksi/2026/82 — DUAA stages; main provisions 2026-02-05 (seen via search 2026-11-28)
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/new-data-protection-complaints-law-now-in-force/ — complaints duty in force, 30-day acknowledgement (seen via search 2026-11-28)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Web Analytics, Privacy and Cookie Consent]]
- [[Backend & Data MOC]] · [[Backups and Disaster Recovery]] · [[Background Jobs and Queues]]
- [[API Security Hardening Checklist]] · [[Transactional Email for Apps]] · [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]
- [[Legal and Ops for Indie Software]] · [[Analytics and Metrics for a Paid Desktop App]] · [[Selling a Security App]]
- [[Password Manager Architecture]] · [[Monetisation Policy, Safety and Age Rules]] · [[Dark Patterns and Ethical Monetization]]
