---
created: 2026-11-28
updated: 2026-12-01
tags: [software, backend, email]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Sending licence keys, receipts, sign-in links and alerts from a .NET backend: provider comparison with Nov 2026 prices (Postmark, Resend, Amazon SES), SPF/DKIM/DMARC and Gmail/Yahoo sender rules, a provider-agnostic IEmailSender with Postmark/Resend/SES/SMTP code, outbox delivery, bounce and complaint webhooks, local testing with Mailpit."
use-when: ["sending licence keys or receipts after purchase", "choosing an email API for a small app", "licence emails landing in spam", "setting up SPF, DKIM and DMARC", "wiring ASP.NET Identity confirmation emails"]
stack: [csharp, dotnet, aspnet-core, postmark, resend, amazon-ses, dns]
level: intermediate
verified: 2026-11-28
---

# Transactional Email for Apps

> [!summary] TL;DR
> - Use an **email API**, not your VPS's SMTP. Good small-app choices (2026-11): **Postmark** (Basic $15/mo for 10,000, best-known for deliverability; free 100/mo for testing), **Resend** (free 3,000/mo with 100/day; Pro $20 for 50,000), **Amazon SES** ($0.10 per 1,000; cheapest at volume, more setup).
> - Authenticate your sending domain with **SPF + DKIM + DMARC** before the first real email. Gmail and Yahoo enforce sender requirements (authentication, DMARC for bulk senders, one-click unsubscribe for marketing, low spam rates).
> - Keep **transactional and marketing separate** (different streams/subdomains). Licence emails must never be blocked by a marketing complaint.
> - Send through a **durable job (outbox)**, with retries, a **suppression list** fed by bounce/complaint webhooks, and idempotency so a retry never sends two keys.
> - Test locally with **Mailpit**; never send real email from dev.

## Use this note when
- Your webhook handler needs to email a licence key.
- You're adding email confirmation, password reset or magic links.
- Customers say "I never got my key" (spam folder).
- Wrong note? Marketing emails and audience building: [[Building an Audience Before Launch]] and [[Marketing a PC Utility]]. Consent rules for marketing: [[GDPR and Data Protection for Small Apps]]. The job runner: [[Background Jobs and Queues]]. Support inbox and replies: [[Customer Support and Refunds Playbook]].

## What a paid app sends

| Email | Trigger | Type | Must arrive? |
|---|---|---|---|
| Licence key + receipt | Payment webhook | Transactional | **Critical** |
| Email confirmation / magic link / password reset | User action | Transactional | Critical, within a minute |
| New device signed in / new activation | Security event | Transactional | Important |
| Trial ending | Delayed job | Transactional-ish (check consent rules) | Nice |
| Data export ready | Job | Transactional | Important |
| Refund / licence revoked notice | Webhook | Transactional | Important |
| Product news, discounts | You | **Marketing** | Needs consent / soft opt-in + unsubscribe |

If your payment provider is a **merchant of record** (Paddle, Lemon Squeezy, Polar), it sends the receipt; you may only need the licence email (or the MoR can deliver keys too).

## Providers (checked 2026-11-27)

| Provider | Free | Entry paid | Overage | Notes |
|---|---|---|---|---|
| **Postmark** | 100 emails/mo (no overage allowed) | **Basic $15/mo, 10,000 emails**; Pro $16.50; Platform $18 (each 10,000 included) | Basic $1.80 / Pro $1.30 / Platform $1.20 per 1,000 | Separate "message streams" for transactional vs broadcast; 45-day message retention default (Pro+ customisable up to 365 days) |
| **Resend** | **3,000/mo, 100/day**, 3 custom domains | **Pro $20/mo, 50,000** (a $35 tier lists 100,000) | $0.90 per 1,000 | Developer-friendly API, React Email templates |
| **Amazon SES** | New AWS customers get Free Tier credits (up to $200, plan lasts 6 months) usable on SES | **$0.10 per 1,000** (à la carte) | Same; attachments $0.12/GB | Cheapest at volume; you build bounce handling; starts in sandbox (must request production access) |
| SES dedicated IP | — | $24.95/mo per IP (standard), managed $15/mo + per-email | — | Not needed at small volume |
| **Brevo, Mailgun, SendGrid, MailerSend, Azure Communication Services Email** | Varies | Varies | Varies | Not checked this pass (SendGrid reportedly dropped its permanent free plan in 2025 — *unverified*) |

**Pick:** Postmark if deliverability of licence emails is everything and volume is small; Resend if you want a free tier that covers launch; SES if you're on AWS or expect volume. All three are fine with good DNS.

## DNS: SPF, DKIM, DMARC (do this first)

Use a **subdomain** for app email (`mail.example.com` or `notify.example.com`) so its reputation is separate from your personal mailbox domain and from marketing.

| Record | Example (values come from the provider's dashboard) | Purpose |
|---|---|---|
| SPF (TXT on the return-path/bounce domain) | `v=spf1 include:<provider-spf-domain> ~all` | Which servers may send |
| DKIM (TXT/CNAME) | `<selector>._domainkey.notify.example.com` → provider key | Cryptographic signature |
| Return-Path / custom MAIL FROM (CNAME) | `pm-bounces.notify.example.com` → provider | Aligns SPF with your domain |
| DMARC (TXT) | `_dmarc.example.com` → `v=DMARC1; p=none; rua=mailto:dmarc@example.com` | Policy + reports; move to `p=quarantine` then `p=reject` once reports are clean |

- Only **one SPF record** per name; merge includes. SPF has a 10-DNS-lookup limit.
- **Alignment:** DMARC passes when the visible `From:` domain aligns with the DKIM `d=` domain or the SPF domain. Custom DKIM + custom return-path give you both.
- Check with the provider's DNS checker and a mail-tester style service before launch.

### Gmail / Yahoo sender requirements (since 2024)
Per Google's and Yahoo's announced rules (from February 2024, tightened since — *check current pages*): all senders need SPF or DKIM, valid forward/reverse DNS and TLS, and spam complaint rates well below 0.3%. **Bulk senders** (roughly 5,000+ messages/day to Gmail) additionally need SPF **and** DKIM, DMARC (at least `p=none`) with alignment, and **one-click unsubscribe** (RFC 8058 `List-Unsubscribe-Post`) on marketing mail. Transactional mail is exempt from the unsubscribe requirement, which is another reason to keep streams separate.

## Code: a provider-agnostic sender

Not run — check before use.
```csharp
public sealed record EmailMessage(string To, string Subject, string HtmlBody, string TextBody,
                                  string Stream = "outbound", string? IdempotencyKey = null, string? Tag = null);

public interface IEmailSender
{
    Task SendAsync(EmailMessage msg, CancellationToken ct);
}

public sealed class EmailOptions
{
    [Required] public string From { get; init; } = "MyApp <licences@notify.example.com>";
    [Required] public string Provider { get; init; } = "postmark";     // postmark | resend | ses | smtp
    public string? ApiKey { get; init; }                                 // from env: Email__ApiKey
    public string? ReplyTo { get; init; } = "support@example.com";
}
```

### Postmark (HTTP API)

Not run — check before use.
```csharp
public sealed class PostmarkSender(HttpClient http, IOptions<EmailOptions> opt) : IEmailSender
{
    public async Task SendAsync(EmailMessage m, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.postmarkapp.com/email")
        {
            Content = JsonContent.Create(new
            {
                From = opt.Value.From, To = m.To, Subject = m.Subject,
                HtmlBody = m.HtmlBody, TextBody = m.TextBody, ReplyTo = opt.Value.ReplyTo,
                MessageStream = m.Stream, Tag = m.Tag, TrackOpens = false, TrackLinks = "None"   // no tracking on licence mail
            })
        };
        req.Headers.Add("X-Postmark-Server-Token", opt.Value.ApiKey);
        req.Headers.Accept.ParseAdd("application/json");
        using var resp = await http.SendAsync(req, ct);
        if ((int)resp.StatusCode == 422)                                   // e.g. inactive recipient: don't retry forever
            throw new PermanentEmailException(await resp.Content.ReadAsStringAsync(ct));
        resp.EnsureSuccessStatusCode();                                    // 5xx/429 -> job retries with backoff
    }
}
public sealed class PermanentEmailException(string msg) : Exception(msg);
```

### Resend (HTTP API)

Not run — check before use.
```csharp
public sealed class ResendSender(HttpClient http, IOptions<EmailOptions> opt) : IEmailSender
{
    public async Task SendAsync(EmailMessage m, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails")
        {
            Content = JsonContent.Create(new { from = opt.Value.From, to = new[] { m.To }, subject = m.Subject,
                                               html = m.HtmlBody, text = m.TextBody, reply_to = opt.Value.ReplyTo })
        };
        req.Headers.Authorization = new("Bearer", opt.Value.ApiKey);
        if (m.IdempotencyKey is not null) req.Headers.Add("Idempotency-Key", m.IdempotencyKey);   // check Resend supports it in your API version
        using var resp = await http.SendAsync(req, ct);
        resp.EnsureSuccessStatusCode();
    }
}
```

### Amazon SES (SDK)

Not run — check before use.
```csharp
// dotnet add package AWSSDK.SimpleEmailV2
using Amazon.SimpleEmailV2;
using Amazon.SimpleEmailV2.Model;

public sealed class SesSender(IAmazonSimpleEmailServiceV2 ses, IOptions<EmailOptions> opt) : IEmailSender
{
    public Task SendAsync(EmailMessage m, CancellationToken ct) => ses.SendEmailAsync(new SendEmailRequest
    {
        FromEmailAddress = opt.Value.From,
        Destination = new Destination { ToAddresses = [m.To] },
        ReplyToAddresses = opt.Value.ReplyTo is null ? [] : [opt.Value.ReplyTo],
        ConfigurationSetName = "transactional",                    // routes bounce/complaint events
        Content = new EmailContent
        {
            Simple = new Message
            {
                Subject = new Content { Data = m.Subject },
                Body = new Body { Html = new Content { Data = m.HtmlBody }, Text = new Content { Data = m.TextBody } }
            }
        }
    }, ct);
}
```

### SMTP (MailKit) — for Mailpit in dev, or a provider's SMTP relay

Not run — check before use.
```csharp
// dotnet add package MailKit
using MailKit.Net.Smtp;
using MimeKit;

public sealed class SmtpSender(IOptions<EmailOptions> opt, IConfiguration cfg) : IEmailSender
{
    public async Task SendAsync(EmailMessage m, CancellationToken ct)
    {
        var msg = new MimeMessage();
        msg.From.Add(MailboxAddress.Parse(opt.Value.From));
        msg.To.Add(MailboxAddress.Parse(m.To));
        msg.Subject = m.Subject;
        msg.Body = new BodyBuilder { HtmlBody = m.HtmlBody, TextBody = m.TextBody }.ToMessageBody();
        using var smtp = new SmtpClient();
        await smtp.ConnectAsync(cfg["Smtp:Host"] ?? "localhost", int.Parse(cfg["Smtp:Port"] ?? "1025"),
                                MailKit.Security.SecureSocketOptions.Auto, ct);
        if (cfg["Smtp:User"] is { Length: > 0 } user) await smtp.AuthenticateAsync(user, cfg["Smtp:Password"], ct);
        await smtp.SendAsync(msg, ct);
        await smtp.DisconnectAsync(true, ct);
    }
}
```

Registration:

Not run — check before use.
```csharp
builder.Services.AddOptions<EmailOptions>().BindConfiguration("Email").ValidateDataAnnotations().ValidateOnStart();
switch (builder.Configuration["Email:Provider"])
{
    case "postmark": builder.Services.AddHttpClient<IEmailSender, PostmarkSender>(c => c.Timeout = TimeSpan.FromSeconds(15))
                                      .AddStandardResilienceHandler(); break;   // Microsoft.Extensions.Http.Resilience
    case "resend":   builder.Services.AddHttpClient<IEmailSender, ResendSender>().AddStandardResilienceHandler(); break;
    default:         builder.Services.AddSingleton<IEmailSender, SmtpSender>(); break;   // Mailpit in dev
}
```

Be careful with automatic HTTP retries on a send call: if the provider accepted the email but the response was lost, a retry sends a second copy. Use the provider's idempotency support where it exists, or accept rare duplicates for non-key emails. For the licence email, the job's "sent" flag prevents duplicates across job retries.

## The licence email job

Not run — check before use.
```csharp
public sealed class SendLicenseEmailHandler(AppDb db, IEmailSender email, ILogger<SendLicenseEmailHandler> log) : IJobHandler
{
    public string Kind => "send_license_email";
    public async Task HandleAsync(JsonDocument payload, CancellationToken ct)
    {
        var p = payload.RootElement;
        var licenseId = p.GetProperty("licenseId").GetGuid();
        var to = p.GetProperty("email").GetString()!;
        var key = p.GetProperty("key").GetString()!;

        var lic = await db.Licenses.Include(l => l.Product).SingleAsync(l => l.Id == licenseId, ct);
        if (lic.EmailSentAt is not null) return;                                    // idempotent across retries
        if (await db.EmailSuppressions.AnyAsync(s => s.Email == to.ToLowerInvariant(), ct))
        { log.LogWarning("Suppressed recipient for licence {LicenseId}", licenseId); return; }   // support follows up

        var (html, text) = LicenseEmailTemplate.Render(lic.Product.Name, key, downloadUrl: "https://example.com/download");
        await email.SendAsync(new EmailMessage(to, $"Your {lic.Product.Name} licence key", html, text,
                              Tag: "licence", IdempotencyKey: $"licence-{licenseId}"), ct);
        lic.EmailSentAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        // Scrub the raw key from the job payload now that it's delivered
        await db.Database.ExecuteSqlAsync($"update jobs set payload = payload - 'key' where kind = 'send_license_email' and payload->>'licenseId' = {licenseId.ToString()}", ct);
    }
}
```

Not run — check before use.
```csharp
public static class LicenseEmailTemplate
{
    public static (string Html, string Text) Render(string product, string key, string downloadUrl)
    {
        var p = System.Net.WebUtility.HtmlEncode(product);
        var k = System.Net.WebUtility.HtmlEncode(key);
        var html = $"""
            <!doctype html><html><body style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto">
            <h1 style="font-size:20px">Thanks for buying {p}</h1>
            <p>Your licence key:</p>
            <p style="font-family:Consolas,monospace;font-size:18px;padding:12px;border:1px solid #ccc;border-radius:6px">{k}</p>
            <p>Open {p}, choose <b>Enter licence key</b>, and paste it. It works on up to 3 PCs.</p>
            <p><a href="{downloadUrl}">Download {p}</a></p>
            <p style="color:#666;font-size:12px">Keep this email. Reply if you need help.</p>
            </body></html>
            """;
        var text = $"Thanks for buying {product}\n\nYour licence key: {key}\n\nOpen {product}, choose Enter licence key, and paste it.\nDownload: {downloadUrl}\n\nKeep this email. Reply if you need help.";
        return (html, text);
    }
}
```

Template rules: always send a **plain-text part**; keep HTML simple (tables or plain blocks; many clients ignore CSS); HTML-encode every value; no images required to understand the message; put the key in text, not an image; no link tracking on security or licence emails. For richer templates, keep them in files (Scriban, Razor via `RazorLight`, or MJML compiled at build time; *check maintenance of whichever you pick*), or use the provider's stored templates.

## Bounces, complaints and suppression

| Event | Meaning | Action |
|---|---|---|
| Hard bounce | Address doesn't exist | Add to suppression; flag the order for support (typo in email?) |
| Soft bounce | Mailbox full, temporary | Provider retries; nothing |
| Spam complaint | User marked as spam | Suppress all non-critical mail to them |
| Delivered | Accepted by the receiving server | Optional: record `delivered_at` for support |

Not run — check before use.
```sql
create table email_suppressions (
  email text primary key,               -- lower-cased
  reason text not null check (reason in ('hard_bounce','complaint','unsubscribe','manual')),
  created_at timestamptz not null default now()
);
```

Wire the provider's bounce/complaint webhook (Postmark webhooks, Resend webhooks, SES → SNS/EventBridge) to an endpoint that verifies the request (signature or basic-auth secret, depending on provider) and upserts into `email_suppressions`. See [[Webhooks Receiving and Sending Reliably]]. Keep suppression entries even after account deletion (as a hash, if you prefer) so you never email an address that unsubscribed.

## ASP.NET Core Identity emails

Identity's API endpoints need an `IEmailSender<TUser>` for confirmation and reset links:

Not run — check before use.
```csharp
public sealed class IdentityEmailSender(IEmailSender email) : Microsoft.AspNetCore.Identity.IEmailSender<IdentityUser>
{
    public Task SendConfirmationLinkAsync(IdentityUser u, string to, string link) =>
        email.SendAsync(new EmailMessage(to, "Confirm your email",
            $"<p><a href=\"{link}\">Confirm your email</a></p>", $"Confirm your email: {link}", Tag: "confirm"), CancellationToken.None);
    public Task SendPasswordResetLinkAsync(IdentityUser u, string to, string link) =>
        email.SendAsync(new EmailMessage(to, "Reset your password",
            $"<p><a href=\"{link}\">Reset your password</a></p>", $"Reset your password: {link}", Tag: "reset"), CancellationToken.None);
    public Task SendPasswordResetCodeAsync(IdentityUser u, string to, string code) =>
        email.SendAsync(new EmailMessage(to, "Your reset code", $"<p>Code: {System.Net.WebUtility.HtmlEncode(code)}</p>", $"Code: {code}"), CancellationToken.None);
}
// builder.Services.AddTransient<Microsoft.AspNetCore.Identity.IEmailSender<IdentityUser>, IdentityEmailSender>();
```

Rate-limit any endpoint that triggers email (reset, magic link, resend key): per address and per IP, with a generic response ("If that address has a licence, we've sent it") so it can't be used to enumerate customers or spam people.

## Local testing with Mailpit

Not run — check before use.
```yaml
# compose.dev.yaml fragment — catches all mail; web UI on http://localhost:8025
  mailpit:
    image: axllent/mailpit:latest
    ports: ["1025:1025", "8025:8025"]
```

Set `Email__Provider=smtp`, `Smtp__Host=localhost`, `Smtp__Port=1025` in development. In staging, use the provider's test/sandbox mode or a separate server token so real customers never get staging mail.

## Decision guide

| If… | Then… |
|---|---|
| Small volume, deliverability first | Postmark Basic |
| Want free at launch | Resend Free (3,000/mo, 100/day) |
| On AWS or high volume | SES |
| MoR sends receipts | Only send licence/security emails yourself |
| Marketing too | Separate stream/subdomain or a separate tool; consent + one-click unsubscribe |
| Emails land in spam | Check SPF/DKIM/DMARC alignment, remove tracking, simplify HTML, separate marketing |

## Worked example

**Goal:** a customer buys an example paid desktop app or CLI tool, the payment webhook lands, and within 60 seconds they get one licence email from `licences@notify.example.com` that passes DMARC. A "resend my key" form works without leaking who is a customer.

**Step 1 — DNS (Postmark example).** In Postmark, add the sender domain `notify.example.com`. It shows a DKIM TXT record and a Return-Path CNAME. Add both at your DNS host, plus DMARC on the organisational domain.

Not run — check before use.
```text
20250101pm._domainkey.notify.example.com  TXT    "k=rsa; p=MIGf...(value from Postmark)"
pm-bounces.notify.example.com             CNAME  pm.mtasv.net
_dmarc.example.com                        TXT    "v=DMARC1; p=none; rua=mailto:dmarc@example.com; adkim=r; aspf=r"
```

Check from PowerShell before sending anything real:

Not run — check before use.
```powershell
Resolve-DnsName -Type TXT 20250101pm._domainkey.notify.example.com
Resolve-DnsName -Type CNAME pm-bounces.notify.example.com
Resolve-DnsName -Type TXT _dmarc.example.com
```

**Step 2 — config from env vars only.** `Email__Provider=postmark`, `Email__ApiKey` from the host's secret store, `Email__From="MyApp <licences@notify.example.com>"`. In development, `Email__Provider=smtp` to Mailpit.

**Step 3 — enqueue from the order handler, in the same transaction as the licence row.**

Not run — check before use.
```csharp
// Inside OrderPaidHandler, after creating the licence (EF Core 10)
db.Jobs.Add(new Job
{
    Kind = "send_license_email",
    DedupeKey = $"licence-email:{licence.Id}",        // unique index: a replayed webhook can't queue a second email
    Payload = JsonSerializer.SerializeToDocument(new { licenseId = licence.Id, email = order.Email, key = plainKey })
});
await db.SaveChangesAsync(ct);                       // licence + job commit together (outbox)
```

**Step 4 — "resend my key" endpoint with a generic answer and rate limits.**

Not run — check before use.
```csharp
builder.Services.AddRateLimiter(o => o.AddPolicy("email-trigger", ctx =>
    RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromHours(1) })));

app.MapPost("/v1/licences/resend", async (ResendRequest r, AppDb db, CancellationToken ct) =>
{
    var email = r.Email.Trim().ToLowerInvariant();
    var recent = await db.Jobs.CountAsync(j => j.Kind == "resend_keys" && j.CreatedAt > DateTimeOffset.UtcNow.AddHours(-1)
                                               && j.Payload.RootElement.GetProperty("email").GetString() == email, ct);
    if (recent < 3)
    {
        db.Jobs.Add(new Job { Kind = "resend_keys", Payload = JsonSerializer.SerializeToDocument(new { email }) });
        await db.SaveChangesAsync(ct);
    }
    return Results.Accepted(value: new { message = "If that address has a licence, we've emailed it." });
}).RequireRateLimiting("email-trigger");

public sealed record ResendRequest([property: EmailAddress, MaxLength(254)] string Email);
```

The `resend_keys` job looks up active licences. It cannot re-send the original key if you only store a hash, so it either issues a fresh key and revokes the old one, or emails a sign-in link to the customer portal. Decide which in [[Licence Server and Activation Backend]].

**Step 5 — bounce webhook.** Postmark posts bounce JSON to `/v1/webhooks/postmark` protected by HTTP basic auth that you set in the webhook URL. Store the credentials in env vars and compare in constant time.

Not run — check before use.
```csharp
app.MapPost("/v1/webhooks/postmark", async (HttpRequest req, AppDb db, IConfiguration cfg, CancellationToken ct) =>
{
    var expected = Encoding.UTF8.GetBytes("Basic " + Convert.ToBase64String(Encoding.UTF8.GetBytes(cfg["Postmark:HookUser"] + ":" + cfg["Postmark:HookPass"])));
    var got = Encoding.UTF8.GetBytes(req.Headers.Authorization.ToString());
    if (!CryptographicOperations.FixedTimeEquals(expected, got)) return Results.Unauthorized();

    var doc = await JsonDocument.ParseAsync(req.Body, cancellationToken: ct);
    var type = doc.RootElement.GetProperty("RecordType").GetString();          // "Bounce" | "SpamComplaint" | ...
    var email = doc.RootElement.GetProperty("Email").GetString()!.ToLowerInvariant();
    var reason = type == "SpamComplaint" ? "complaint" : "hard_bounce";
    if (type == "SpamComplaint" || doc.RootElement.TryGetProperty("Type", out var t) && t.GetString() == "HardBounce")
        await db.Database.ExecuteSqlAsync($"insert into email_suppressions (email, reason) values ({email}, {reason}) on conflict do nothing", ct);
    return Results.Ok();
}).AllowAnonymous();
```

**Step 6 — TypeScript variant (Resend from a Hono API).**

Not run — check before use.
```ts
import { Resend } from "resend";
const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendLicenceEmail(to: string, product: string, key: string, licenceId: string) {
  const { error } = await resend.emails.send(
    {
      from: "MyApp <licences@notify.example.com>",
      to: [to],
      subject: `Your ${product} licence key`,
      text: `Your licence key: ${key}\n\nKeep this email. Reply if you need help.`,
    },
    { idempotencyKey: `licence-${licenceId}` }   // check your SDK version supports this option
  );
  if (error) throw new Error(`resend failed: ${error.name}`);  // let the job retry
}
```

**Step 7 — verify.** Send one test purchase in Stripe/Polar test mode to a Gmail account, open "Show original" and check `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`. After two weeks of clean DMARC reports, move to `p=quarantine`.

## Pitfalls
- **Sending from the VPS with SMTP directly.** Blocked ports, no reputation, spam folder. Fix: an email API.
- **Sending inside the webhook request.** Fix: outbox job.
- **Duplicate key emails** after job retries. Fix: `email_sent_at` flag + idempotency key.
- **Raw keys sitting in job payloads forever.** Fix: scrub after sending.
- **Marketing and licence mail on one stream.** A complaint wave hurts key delivery. Fix: separate streams/subdomains.
- **No plain-text part, image-only emails.** Fix: always both parts; text-first.
- **Open/click tracking on security emails** rewrites links and looks phishy. Fix: off.
- **Resend-key endpoint that reveals whether an email bought.** Fix: generic responses + rate limits.

## Checklist
- [ ] Sending subdomain with SPF, DKIM, custom return-path, DMARC (`p=none` → stricter later)
- [ ] Provider account out of sandbox (SES) / domain verified
- [ ] Licence email via outbox job; idempotent; key scrubbed after send
- [ ] Bounce/complaint webhook → suppression table
- [ ] Separate transactional and marketing streams
- [ ] Rate limits on email-triggering endpoints
- [ ] Mailpit in dev; staging can't email real users
- [ ] Email provider listed as a processor in the privacy notice

## Quick reference

| Provider | Endpoint / SDK | Auth header |
|---|---|---|
| Postmark | `POST https://api.postmarkapp.com/email` | `X-Postmark-Server-Token` |
| Resend | `POST https://api.resend.com/emails` | `Authorization: Bearer` |
| SES | `AWSSDK.SimpleEmailV2` `SendEmailAsync` | AWS credentials / IAM role |
| SMTP | MailKit `SmtpClient` | User/password |

## FAQ

**What will email cost for a small paid app?** At 2,000 sales a year plus sign-in links you send well under 1,000 emails a month. That fits Resend's free tier (if still offered to new accounts) or costs $15/mo on Postmark Basic; SES would be pennies.

**Can I just use Gmail or Microsoft 365 SMTP?** For a handful of test emails, yes; for production, no. Consumer mailbox SMTP has low sending limits, mixes your personal reputation with app mail, and gives you no bounce webhooks.

**Do I need consent to send licence keys and receipts?** No. They are part of the contract (UK GDPR lawful basis: contract). Product news and discounts are marketing and need consent or the PECR soft opt-in plus an unsubscribe link. See [[GDPR and Data Protection for Small Apps]].

**Should I store sent emails?** Store metadata (to, template, provider message ID, sent time) for support. Don't store the body of licence emails: it contains the key. Providers keep content for their retention window (Postmark 45 days by default).

**Why do my emails go to Outlook junk but not Gmail?** Microsoft weighs sender reputation and content heavily. Check DMARC alignment, remove link tracking, avoid URL shorteners and image-only mail, and register with Microsoft SNDS if volume grows (**unverified** that SNDS helps at tiny volume).

**How do I move providers later?** The `IEmailSender` interface makes it a config change. Move DNS first (add the new DKIM alongside the old), switch `Email__Provider`, keep the old account for a month to catch late bounces, and copy your suppression list across.

**Is email a good channel for update notices?** For major releases, yes, as opt-in marketing. For "new version available", use the app's own update feed. See [[Auto-Update Options]].

**What about account security alerts ("new device signed in")?** Send them as transactional security mail, no tracking, with the device name and approximate location, plus a "this wasn't me" link that revokes the session.

## What great looks like

| Area | Acceptance check |
|---|---|
| Authentication | SPF, DKIM (custom, aligned) and DMARC pass in the headers of a real message to Gmail and Outlook.com ("Show original" / message source) |
| Reputation separation | Transactional on its own subdomain/stream; marketing (if any) on another |
| Reliability | Sending runs from a durable job; a forced provider outage in staging retries and later delivers once |
| Idempotency | Retrying a job never sends a second copy (`sent_at` guard + provider idempotency key where supported) |
| Suppression | Hard bounces and complaints are written to a suppression table within a minute and checked before every send |
| Content | Every email has a plain-text part, works with images off, has no link tracking on security mail, and identifies the sender and why the person got it |
| Privacy | No secrets (keys, reset tokens) stored in logs or job payloads after sending; provider listed as processor |
| Abuse resistance | Endpoints that trigger mail (sign-up, reset, magic link, "resend key", invites) are rate-limited per IP *and* per target address, with generic responses |
| Testing | Mailpit locally; staging cannot reach real inboxes (allow-list or sink) |
| Monitoring | Metrics for sent, bounced, complained, suppressed; alert if bounce rate > 5 % or complaint rate > 0.1 % in a day |

## Mailbox-provider rules (2026 snapshot)

| Receiver | Rule set | Applies to |
|---|---|---|
| Gmail | SPF or DKIM for all; SPF **and** DKIM + DMARC + one-click unsubscribe + spam rate < 0.3 % for bulk (≈ 5,000+/day) | Since Feb 2024, enforcement tightened through 2025 (*check Google's sender guidelines*) |
| Yahoo / AOL | Similar to Gmail | Since Feb 2024 |
| Outlook.com / Hotmail / Live (consumer) | Microsoft announced SPF, DKIM and DMARC requirements for domains sending **over 5,000 messages a day**, enforced from **2025-05-05**, with non-compliant mail rejected | Consumer Microsoft mailboxes (**unverified** exact enforcement stage in late 2026) |

The practical rule for a small app: authenticate fully from day one even if you're far below the thresholds; receivers also apply these checks informally to small senders.

## Marketing email law side by side (UK / EU / US)

Transactional mail (receipts, keys, resets, security alerts) needs no marketing consent anywhere. Product news and promotions do:

| | UK | EU | US |
|---|---|---|---|
| Law | PECR + UK GDPR (as amended by the Data (Use and Access) Act 2025) | ePrivacy Directive (national laws) + GDPR | CAN-SPAM Act (federal) |
| Default | Opt-in consent, or **soft opt-in** for existing customers about similar products, with an opt-out at collection and in every message | Opt-in consent; most member states allow a similar soft opt-in for existing customers | **Opt-out**: you may email without prior consent if you honour unsubscribes |
| Every message | Identify sender; easy free unsubscribe | Same | Accurate headers, non-deceptive subject, physical postal address, working opt-out honoured within 10 business days |
| Penalties | PECR fines raised to UK GDPR levels (up to £17.5m or 4 % of turnover) by the DUAA (in force 2026) | National regulators; GDPR fines for the personal-data side | FTC: per-email civil penalties (amount indexed yearly; **unverified** current figure) |
| Note | The DUAA also extended the soft opt-in to charities | — | State laws (e.g. California) add rules on deceptive commercial email |

Safest single design for all three: explicit unticked opt-in checkbox at sign-up, a separate marketing stream, one-click unsubscribe header, and a postal address in the footer.

## Node and Python senders

Not run — check before use.
```ts
// Node: Resend SDK with an idempotency key; called from a job worker, never from the request handler
import { Resend } from "resend";
const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendLicenceEmail(job: { orderId: string; to: string; productName: string; key: string }) {
  const { data, error } = await resend.emails.send(
    {
      from: "Example Apps <keys@notify.example.com>",
      to: job.to,
      subject: `Your ${job.productName} licence key`,
      text: `Thanks for your purchase.\n\nLicence key: ${job.key}\n\nKeep this email. Need help? Reply to this message.`,
      html: `<p>Thanks for your purchase.</p><p>Licence key: <code>${escapeHtml(job.key)}</code></p>`,
      headers: { "X-Entity-Ref-ID": job.orderId },            // stops Gmail threading unrelated receipts together
    },
    { idempotencyKey: `licence-email/${job.orderId}` },       // provider-side dedupe (check SDK option name)
  );
  if (error) throw new Error(`resend: ${error.name}`);       // job runner retries with backoff
  return data!.id;                                            // store provider message ID, not the body
}
```

Not run — check before use.
```python
# Python: Amazon SES v2 via boto3 (sync client; run in a worker thread or a sync job runner)
import boto3
ses = boto3.client("sesv2", region_name="eu-west-2")

def send_licence_email(order_id: str, to: str, product: str, key: str) -> str:
    resp = ses.send_email(
        FromEmailAddress="Example Apps <keys@notify.example.com>",
        Destination={"ToAddresses": [to]},
        ConfigurationSetName="transactional",          # routes bounce/complaint events to SNS/EventBridge
        Content={"Simple": {
            "Subject": {"Data": f"Your {product} licence key"},
            "Body": {"Text": {"Data": f"Licence key: {key}\n"},
                     "Html": {"Data": f"<p>Licence key: <code>{key}</code></p>"}},
        }},
        EmailTags=[{"Name": "order_id", "Value": order_id}],
    )
    return resp["MessageId"]
```

## Second worked example — SaaS magic links and team invites

**Situation (example):** a web SaaS uses passwordless email links for sign-in and lets admins invite teammates. Both are abuse magnets: attackers use them to spam arbitrary addresses through your reputation.

1. **Token design.** 32 random bytes, base64url, sent in the link; store only `sha256(token)` with `expires_at = now() + 15 min`, `used_at`, `purpose` (`login` | `invite`), and the target email. Single use: `update ... set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning ...`.
2. **Generic response.** "If that address can sign in, we've sent a link" — the same response and timing whether or not the account exists.
3. **Rate limits.** Per IP (10/hour), per target address (3/hour), per inviting tenant (e.g. 50 invites/day on free plans). Add a CAPTCHA/turnstile challenge to the public sign-in form after the first few attempts.
4. **Link pre-fetching.** Corporate mail scanners and some clients open links before the user does, consuming single-use tokens. Make the link land on a page with a "Sign in" button that POSTs the token, instead of signing in on GET.
5. **Same-device check (optional).** Bind the request to a cookie set when the link was requested; if the link is opened on another device, show a code to type instead.
6. **Invite emails** name the inviter and tenant, expire in 7 days, and say what happens if ignored. Never let invite text include unescaped user-provided content (phishing vector).
7. **Prove it.** Tests: token reuse fails, expired token fails, GET does not consume, the 4th request per hour for one address returns the generic message without sending.

Tenancy details: [[Multi-Tenant and Team Accounts]]. Auth background: [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Sending email inside the HTTP request or webhook | Queue a job; the request returns immediately |
| Building HTML by string concatenation with user input | Escape everything; use a template engine (React Email, MJML, Razor, Jinja2 with autoescape) |
| Using `noreply@` with no way to get help | Reply-to a monitored support address |
| Turning on open/click tracking for receipts and security mail | Off for transactional; it rewrites links and hurts trust |
| Storing reset/magic tokens in plain text | Store a hash; compare in constant time |
| Forgetting the suppression check before sending | Check the suppression table in the sender, not only in the UI |
| Putting the API key in the front end (e.g. calling Resend from the browser) | Server-side only |
| Same DKIM/subdomain for marketing and transactional | Separate subdomains and streams |

## More FAQ

**Which provider for a mobile app or game with 100k users?** SES (cost) or Postmark/Resend (simplicity). Volume is driven by sign-in and receipts, so model it: users × emails per user per month.

**Do I need BIMI or a VMC?** No for transactional mail at small scale. BIMI shows your logo in some inboxes and needs DMARC at enforcement; it is a brand nicety, not a deliverability fix.

**Should a Discord bot email users?** Usually not; Discord DMs or channel messages are the channel, and DMs are rate-limited and can be closed. Email only for billing receipts from your payment provider.

## Unverified / changes fast
- Microsoft consumer-mailbox enforcement stage for high-volume senders in late 2026.
- CAN-SPAM per-email penalty figure for 2026.
- Resend Node SDK idempotency option name; SES v2 `ConfigurationSetName` event routing setup.
- Resend free-tier domain count (page said 3 custom domains) and Idempotency-Key support.
- SES free-tier credit terms for your account age.
- Current Gmail/Yahoo sender requirement thresholds and enforcement details.
- SendGrid, Brevo, Mailgun, MailerSend and Azure Communication Services prices (not checked).
- Postmark 422 semantics for inactive recipients.
- **Resend free tier for new accounts:** third-party roundups seen on 2026-11-28 still list 3,000/mo free with 100/day, but one claims new accounts have had no dedicated free tier since 2026-07. **Unverified** — check resend.com/pricing before relying on it.
- Postmark bounce webhook JSON field names (`RecordType`, `Type`, `Email`) as remembered.
- Resend Node SDK `idempotencyKey` option.

## Real-world references
- [[Reference Repos - Backends and APIs]] — eShop and the Clean Architecture templates show an email/notification abstraction behind an interface, as here.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — Twilio/Authy and credential-stuffing cases: why "new device" emails and rate-limited reset flows matter.
- [[Standards, RFCs and Specs Every App Developer Meets]] — SPF (RFC 7208), DKIM (RFC 6376), DMARC (RFC 7489) and one-click unsubscribe (RFC 8058).
- [[Platform Policies and Guidelines Directory]] — mailbox-provider and app-store rules that touch email.
- Google email sender guidelines — https://support.google.com/a/answer/81126
- Postmark pricing — https://postmarkapp.com/pricing
- Amazon SES pricing — https://aws.amazon.com/ses/pricing/

## Sources
- ICO and law-firm coverage of the Data (Use and Access) Act 2025 commencement (5 Feb 2026 main provisions; 19 Jun 2026 complaints) — PECR fines raised to UK GDPR levels (searched 2026-12-01)
- https://postmarkapp.com/pricing — Postmark plans, overage, retention (checked 2026-11-27)
- https://resend.com/pricing — Resend free, Pro, Scale (checked 2026-11-27)
- https://aws.amazon.com/ses/pricing/ — SES per-1,000 price, free tier credits, dedicated IPs, attachments (checked 2026-11-27)
- https://support.google.com/a/answer/81126 — Gmail sender guidelines (not re-read this pass)
- https://www.rfc-editor.org/rfc/rfc8058 — one-click unsubscribe (not re-read this pass)
- Web search of 2026 Resend/Postmark pricing roundups — free-tier figures and the conflicting "no free tier since 2026-07" claim (checked 2026-11-28)

## Related
- [[Notification System Backend - Inbox, Preferences and Fan-out]] (added 2026-12-01)
- [[Multi-Tenant and Team Accounts]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Discord Bot Monetisation and Growth]]
- [[Backend & Data MOC]] · [[Background Jobs and Queues]] · [[Licence Server and Activation Backend]]
- [[Webhooks Receiving and Sending Reliably]] · [[GDPR and Data Protection for Small Apps]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[Customer Support and Refunds Playbook]] · [[Building an Audience Before Launch]] · [[Marketing a PC Utility]]
