---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, analytics]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Privacy-friendly measurement for a paid desktop app: the 10-step funnel from visit to refund, metric formulas (activation, D7/D30, free→Pro, revenue per visitor, refund and chargeback rates), tool options (Aptabase, Sentry, Plausible, store reports), UTM-to-checkout attribution, opt-in C# telemetry client and an ASP.NET Core aggregation endpoint, and a weekly review."
use-when: ["adding usage analytics to a desktop app without spyware", "working out which channel sold", "defining conversion and retention metrics", "passing UTM data into Paddle, Stripe or Polar checkout", "building a weekly metrics review"]
stack: [csharp, dotnet, aspnet-core, sqlite, aptabase, sentry]
level: intermediate
verified: 2026-11-28
---

# Analytics and Metrics for a Paid Desktop App

> [!summary] TL;DR
> - **Measure the funnel, not the person**: visit → download → first run → activation → retained → upgrade prompt → checkout → paid → licence activated → refund.
> - **Revenue per visitor** is the pricing metric; **activation rate** is the product metric; **refund and chargeback rates** are the trust metrics (Polar targets chargebacks under 0.4%).
> - Telemetry is **opt-in, allow-listed, anonymous**, with raw rows deleted after 30–90 days, and disclosed in the privacy policy. Bartender's 2024 backlash was about undisclosed analytics.
> - Use **store and MoR data first** (Steamworks, Partner Center, MoR dashboards); app telemetry fills the gaps.
> - Attribute with **UTMs passed into checkout** (`customData` on Paddle, `client_reference_id`/`metadata` on Stripe) plus **one discount code per creator**.

## Use this note when

- You're adding telemetry or crash reporting.
- You need to know which launch channel actually sold.
- You're setting up a weekly review.

Read instead:
- Crash reporting and A/B experiments in general → [[Analytics Crash Reporting and Experiments]].
- Observability for your licence server → [[Observability Logs Metrics Traces and Uptime]].
- Data protection law → [[GDPR and Data Protection for Small Apps]].
- Benchmarks for engagement in apps and games → [[Engagement Metrics and Benchmarks]].

How to know what's working (which channel sells, where free users drop off, whether a price change helped) without turning a privacy-friendly utility into spyware. Related: [[Pricing Models for Desktop Utilities]] (experiments), [[Free vs Pro Feature Splits]] (upgrade prompts), [[Legal and Ops for Indie Software]] (privacy policy).

## Principles

1. **Measure the funnel, not the person.** Count events. Don't build profiles.
2. **No unique IDs unless the user opts in.** A random install ID that is reset on reinstall is the most you need. Never send hardware serials, usernames, file paths or window titles.
3. **Opt-in for anything beyond anonymous counts.** Offer an onboarding toggle ("Share anonymous usage stats to help improve <App>"), default **off** (the trust-first choice; your call). Crash reports are opt-in too.
4. **Say it in the privacy policy and the app.** Bartender's 2024 backlash was largely about an analytics framework users weren't told about.
5. **Lean on store-side data first.** Steam, Partner Center and your MoR already know the sales; you only need to fill the gaps.

## The funnel

| Stage | Event / source | Where it comes from |
|---|---|---|
| 1. Visit | Landing page view, with UTM source | Website analytics (cookie-free) |
| 2. Download | Click on the download button / Store / Steam link | Website analytics outbound events; Partner Center installs; Steam traffic |
| 3. First run | `app_first_run` | App (anonymous) |
| 4. **Activation** (the "aha") | `first_rule_applied` (audio switcher), `first_capture_saved` (screenshot tool), `first_note_synced` (notes app), `first_command_used` (Discord bot) | App |
| 5. Retained | `app_open` on day 7 / day 30 | App (needs a random install ID) |
| 6. Pro intent | `upgrade_prompt_shown{prompt}`, `upgrade_clicked{prompt}` | App |
| 7. Checkout | Checkout started / completed | MoR dashboard + webhooks |
| 8. Paid | `order.paid` / `transaction.completed` / `checkout.session.completed` | MoR webhook → your licence server |
| 9. Activated licence | `/v1/activate` success | Licence server |
| 10. Refund / chargeback | Refund and dispute webhooks | MoR |

## Core metrics (definitions)

| Metric | Formula | Why |
|---|---|---|
| Visit → download | downloads / unique visits | Is the landing page convincing? |
| Download → first run | first runs / downloads | Installer, SmartScreen or antivirus problems show up here |
| Activation rate | activated installs / first runs | Onboarding quality |
| D7 / D30 retention | installs opening on day 7 (30) / installs from that cohort | Is the app genuinely useful? |
| Free → Pro conversion | paid licences / activated free installs (same cohort, 30 days) | The money number for freemium |
| Prompt CTR | upgrade_clicked / upgrade_prompt_shown, per prompt | Which Pro hook works |
| Checkout completion | paid / checkouts started | Price shock, payment failures, VAT surprise |
| **Revenue per visitor** | net revenue / unique visits | The fairest metric for pricing tests |
| Refund rate | refunds / orders | Mismatched expectations; under-2-hour Steam refunds |
| Chargeback rate | disputes / orders | Keep it below your MoR's limit (Polar targets **under 0.4%**) |
| Support tickets per 100 sales | tickets / sales × 100 | Hidden cost of a feature or of DRM |

There are no published benchmarks for these here. Set your own baseline in month 1 and compare against it.

## Tools (privacy-leaning)

| Need | Option | Facts checked |
|---|---|---|
| App usage events | **Aptabase** (open-source, privacy-first) | Free up to **20k events/month**; $10/mo for 200k, $20/mo for 1M. The project says it works without unique identifiers and claims GDPR/CCPA/PECR compliance. The server is AGPLv3 and self-hostable; the SDKs are MIT. **The only .NET SDK listed is .NET MAUI**, so for WPF/WinForms call it over HTTP or use your own endpoint (*the HTTP API isn't covered here*) |
| App usage events | **Your own endpoint**: POST counts to your licence server, store daily aggregates | Zero third parties; 30 lines of code (below) |
| Crash reports | **Sentry** (has a .NET SDK) | Developer plan: **5k errors**, 1 user (period not stated on the page); Team **$29/mo monthly or $26/mo annual** |
| Website analytics | Plausible, or a self-hosted tool | *Pricing not captured (the page 404'd)*. Prefer cookie-free tools so you don't need a cookie banner |
| Store data | Steamworks sales/traffic reports; Partner Center acquisitions, usage and health reports (MSI/EXE apps get Installs, Usage and Health reports) | Built in, free |
| Sales | MoR dashboard + your licence DB | The source of truth for revenue |

## Attribution: which channel sold?

- Tag every link with UTM parameters: `?utm_source=reddit&utm_medium=post&utm_campaign=launch_pcgaming`.
- Pass the source through to the checkout so it appears on the order:
  - **Paddle:** `customData` on the checkout (it's echoed in webhooks).
  - **Stripe:** `client_reference_id` or `metadata` on the Checkout Session.
  - **Polar:** checkout metadata (*field name not re-checked*).
- Give each creator their **own discount code** (see [[Affiliate and Creator Partnerships]]). Codes survive copy-pasted links and ad blockers.
- On Steam, use whatever Steamworks traffic breakdowns are available, and ask in a post-purchase Discord poll. *Steam's UTM link tracking isn't verified here.*
- Ask the buyer directly: one optional "How did you hear about us?" field in the post-purchase email or the in-app welcome. A low-tech method, but it works.

## Minimal opt-in telemetry in C# (.NET 8)

Not run — check before use.

```csharp
using System.Net.Http.Json;

public sealed class Telemetry
{
    private readonly HttpClient _http = new() { BaseAddress = new Uri("https://licence.example.com/"), Timeout = TimeSpan.FromSeconds(5) };
    private readonly Func<bool> _optedIn;          // from settings; default false
    private readonly string _installId;            // random Guid stored in settings; reset on reinstall
    private readonly string _version = typeof(Telemetry).Assembly.GetName().Version?.ToString() ?? "0";

    public Telemetry(Func<bool> optedIn, string installId) { _optedIn = optedIn; _installId = installId; }

    // Event names come from a fixed allow-list: never free-form user data.
    private static readonly HashSet<string> Allowed = new()
    {
        "app_first_run", "app_open", "first_profile_applied",
        "upgrade_prompt_shown", "upgrade_clicked", "pro_activated"
    };

    public void Track(string name, string? variant = null)
    {
        if (!_optedIn() || !Allowed.Contains(name)) return;
        _ = SendAsync(new { name, variant, v = _version, id = _installId, day = DateTime.UtcNow.ToString("yyyy-MM-dd") });
    }

    private async Task SendAsync(object evt)
    {
        try { await _http.PostAsJsonAsync("v1/events", evt); }
        catch { /* never let telemetry break the app */ }
    }
}
```

Server side: `INSERT INTO events(day, name, variant, version, id)`. Aggregate nightly into counts, then **drop the raw rows after 30–90 days**. State that retention in the privacy policy.

### Server side: receive and aggregate

Not run — check before use. ASP.NET Core minimal API fragment (same server as the licence API). It accepts only allow-listed events, stores nothing but the fields shown, and a nightly job rolls raw rows into counts.

```csharp
// EventsEndpoint.cs
using Microsoft.Data.Sqlite;

public static class EventsEndpoint
{
    private static readonly HashSet<string> Allowed = new()
    { "app_first_run", "app_open", "first_profile_applied", "upgrade_prompt_shown", "upgrade_clicked", "pro_activated" };

    public record Evt(string Name, string? Variant, string V, string Id, string Day);

    public static void Map(WebApplication app, string cs)
    {
        using (var db = new SqliteConnection(cs))
        {
            db.Open();
            var c = db.CreateCommand();
            c.CommandText = """
                CREATE TABLE IF NOT EXISTS events(day TEXT, name TEXT, variant TEXT, version TEXT, id TEXT);
                CREATE TABLE IF NOT EXISTS daily(day TEXT, name TEXT, variant TEXT, version TEXT, count INT, uniques INT,
                  PRIMARY KEY(day, name, variant, version));
                """;
            c.ExecuteNonQuery();
        }

        app.MapPost("/v1/events", (Evt e) =>
        {
            if (!Allowed.Contains(e.Name) || e.Id.Length > 64 || (e.Variant?.Length ?? 0) > 40) return Results.BadRequest();
            using var db = new SqliteConnection(cs); db.Open();
            var ins = db.CreateCommand();
            ins.CommandText = "INSERT INTO events VALUES($d,$n,$va,$v,$i)";
            ins.Parameters.AddWithValue("$d", e.Day); ins.Parameters.AddWithValue("$n", e.Name);
            ins.Parameters.AddWithValue("$va", e.Variant ?? ""); ins.Parameters.AddWithValue("$v", e.V);
            ins.Parameters.AddWithValue("$i", e.Id);
            ins.ExecuteNonQuery();
            return Results.Accepted();                       // no IP stored; strip it from access logs too
        }).RequireRateLimiting("lic");
    }

    // Run nightly: roll up yesterday and older, then delete raw rows older than 30 days.
    public static void RollUp(string cs)
    {
        using var db = new SqliteConnection(cs); db.Open();
        var c = db.CreateCommand();
        c.CommandText = """
            INSERT OR REPLACE INTO daily
              SELECT day, name, variant, version, COUNT(*), COUNT(DISTINCT id) FROM events
              WHERE day < date('now') GROUP BY day, name, variant, version;
            DELETE FROM events WHERE day < date('now', '-30 days');
            """;
        c.ExecuteNonQuery();
    }
}
```

Example queries for the weekly review:

Not run — check before use.

```sql
-- Prompt click-through by prompt, last 7 days
SELECT s.variant AS prompt,
       SUM(s.count) AS shown,
       COALESCE(SUM(c.count), 0) AS clicked,
       ROUND(100.0 * COALESCE(SUM(c.count), 0) / SUM(s.count), 1) AS ctr_pct
FROM daily s
LEFT JOIN daily c ON c.day = s.day AND c.variant = s.variant AND c.version = s.version AND c.name = 'upgrade_clicked'
WHERE s.name = 'upgrade_prompt_shown' AND s.day >= date('now', '-7 days')
GROUP BY s.variant ORDER BY ctr_pct DESC;

-- Activation rate by version
SELECT f.version,
       SUM(f.uniques) AS first_runs,
       SUM(a.uniques) AS activated,
       ROUND(100.0 * SUM(a.uniques) / SUM(f.uniques), 1) AS activation_pct
FROM daily f
LEFT JOIN daily a ON a.day = f.day AND a.version = f.version AND a.name = 'first_profile_applied'
WHERE f.name = 'app_first_run'
GROUP BY f.version;
```

## Metrics by project type

The funnel idea is the same everywhere; the activation event and the money metric change.

| Project | Activation event | Retention metric | Money metrics | Where the data comes from |
|---|---|---|---|---|
| Desktop tool | First rule/capture/profile saved | D7/D30 opens | Free → Pro, revenue per visitor, refund rate | Own telemetry (opt-in), MoR, Steamworks, Partner Center |
| Web/SaaS | First "aha" action (first invoice sent, first project shared) | Weekly active accounts, logo churn | Trial → paid, MRR, net revenue retention (NRR), ARPA, involuntary churn | Product analytics, MoR/Stripe subscription export |
| Discord bot | First command used in a new server within 24 h of invite | Active servers (≥1 command in 7 days), server churn (bot kicked) | Paying servers / active servers, premium command usage, MRR | Bot's own command logs (aggregated), Discord Developer Portal analytics, entitlements |
| Roblox experience | Finishes tutorial / first purchase-free loop | D1, D7, D30 retention, session length | Payer conversion, ARPPU, ARPDAU, Robux per visit | Roblox Creator Dashboard analytics; your own `AnalyticsService` custom events and funnels |
| Mobile app | Onboarding complete, first core action | D1/D7/D30 | Trial start rate, trial → paid, refunds, store conversion rate | App Store Connect / Play Console, RevenueCat-style subscription analytics |
| Indie game (Steam) | Plays past the first 30 minutes (if measured) | Steam concurrent players, review trend | Wishlist → purchase, refund rate, revenue per wishlist | Steamworks reports |

Definitions for the SaaS money metrics:
- **MRR** = sum of monthly-normalised active subscription prices (yearly ÷ 12), after discounts, before tax.
- **Logo churn** = customers lost in the month ÷ customers at the start of the month.
- **NRR** = (starting MRR + expansion − contraction − churned MRR) ÷ starting MRR, for a cohort.
- **ARPPU** (games) = revenue ÷ paying users; **ARPDAU** = revenue ÷ daily active users.

### Code: MRR, churn and NRR from a subscription export

Not run — check before use. Python 3.11+, standard library. Works with any provider's CSV if you map columns to `customer_id, plan_interval (month|year), amount (net of tax, in one currency), started_at, ended_at (blank if active)`.

```python
#!/usr/bin/env python3
"""mrr.py - usage: python mrr.py subscriptions.csv 2026-11"""
import csv, sys
from datetime import date
from decimal import Decimal

path, month = sys.argv[1], sys.argv[2]
y, m = map(int, month.split("-"))
start = date(y, m, 1)
end = date(y + (m == 12), (m % 12) + 1, 1)          # first day of next month

def d(s: str) -> date | None:
    return date.fromisoformat(s[:10]) if s else None

def monthly(row) -> Decimal:
    amt = Decimal(row["amount"])
    return amt / 12 if row["plan_interval"] == "year" else amt

def active_on(row, day: date) -> bool:
    s, e = d(row["started_at"]), d(row["ended_at"])
    return s is not None and s < day and (e is None or e >= day)

rows = list(csv.DictReader(open(path, newline="", encoding="utf-8")))
mrr_by_customer_start = {}
mrr_by_customer_end = {}
for r in rows:
    if active_on(r, start):
        mrr_by_customer_start[r["customer_id"]] = mrr_by_customer_start.get(r["customer_id"], 0) + monthly(r)
    if active_on(r, end):
        mrr_by_customer_end[r["customer_id"]] = mrr_by_customer_end.get(r["customer_id"], 0) + monthly(r)

start_mrr = sum(mrr_by_customer_start.values(), Decimal(0))
end_mrr = sum(mrr_by_customer_end.values(), Decimal(0))
existing = set(mrr_by_customer_start)
churned = [c for c in existing if c not in mrr_by_customer_end]
retained_mrr = sum((mrr_by_customer_end.get(c, Decimal(0)) for c in existing), Decimal(0))
new_mrr = sum((v for c, v in mrr_by_customer_end.items() if c not in existing), Decimal(0))

print(f"MRR start {start_mrr:.2f}  end {end_mrr:.2f}  new {new_mrr:.2f}")
if existing:
    print(f"Logo churn {100 * len(churned) / len(existing):.1f}%  ({len(churned)} of {len(existing)})")
    print(f"NRR {100 * retained_mrr / start_mrr:.1f}%")
```

Convert every currency to one reporting currency at the payout rate before running it, and exclude tax (VAT/sales tax is not revenue).

### Roblox: custom funnel events

Not run — check before use. Luau, server script. `AnalyticsService:LogFunnelStepEvent` and `LogEconomyEvent` feed the Creator Dashboard; check the current API reference for parameter order before use.

```lua
-- ServerScriptService/Funnels.server.lua
local AnalyticsService = game:GetService("AnalyticsService")

local Funnels = {}

-- Onboarding funnel: call once per step per player session.
function Funnels.onboarding(player: Player, step: number, stepName: string)
	AnalyticsService:LogFunnelStepEvent(player, "Onboarding", nil, step, stepName)
end

-- Economy: log sinks and sources so you can see where currency piles up.
function Funnels.coinsEarned(player: Player, amount: number, balance: number, source: string)
	AnalyticsService:LogEconomyEvent(player, Enum.AnalyticsEconomyFlowType.Source, "Coins", amount, balance, source)
end

return Funnels
```

## Unit economics (once you spend money on growth)

| Metric | Formula | Use |
|---|---|---|
| Net revenue per sale | price − VAT − MoR fee − expected refunds | Base for everything else |
| Customer acquisition cost (CAC) | spend on a channel / paid customers from it | Ads, sponsorships, paid key campaigns |
| Payback | CAC / net revenue per sale (one-time) or per month (subscription) | Under 1 sale = good |
| Support cost per sale | (support hours × your hourly value) / sales | Hidden cost of DRM, confusing features |
| LTV (subscription) | see [[Subscriptions vs One-Time vs Lifetime Deals]] | Upper bound for CAC |

## Weekly review (15 minutes)

1. Revenue, orders, refunds and disputes by channel (MoR + Steam + Store).
2. Funnel conversion this week vs last.
3. Prompt CTR by prompt. Kill the worst one, and iterate on the best.
4. Crash-free sessions and new top crash.
5. Support ticket themes (feed them into the FAQ and the next release).
6. One decision, written down: e.g. "Move the multi-monitor prompt to first launch on a dual-monitor PC."

## Rules for telemetry and website analytics (UK, EU, US)

Not legal advice. The detail is in [[GDPR and Data Protection for Small Apps]] and [[Web Analytics, Privacy and Cookie Consent]].

| | UK | EU | US |
|---|---|---|---|
| Storing/reading an ID on the device | PECR reg. 6: consent unless strictly necessary (DUAA 2025 exemptions pending) | ePrivacy Directive art. 5(3): consent unless strictly necessary | No general consent rule |
| Personal data in events | UK GDPR: lawful basis, privacy notice, retention | GDPR: same | State privacy laws (e.g. California CCPA/CPRA) once you pass their thresholds: notice and opt-out rights; FTC treats undisclosed tracking as deceptive |
| Registration fee | ICO fee (tier 1 £52) | None in most countries | None |
| Safe default everywhere | Opt-in toggle, default off; cookie-free website analytics | | |

UK detail:

- **PECR regulation 6** (the "cookie rule") covers storing or reading information on a user's device, and that includes a desktop app writing an install ID and sending it home. Unless an exemption applies, you need clear information and **consent**. An opt-in toggle (default off) meets that.
- The **Data (Use and Access) Act 2025** adds exemptions for some analytics and "service improvement" storage, provided users get clear information and an easy way to object. Whether and when those exemptions are in force, and how they apply to desktop telemetry, is **unverified** here, so keep telemetry opt-in until you've checked current ICO guidance.
- **Strictly necessary** (exempt): the licence check and activation calls the user asked for. Usage counts and crash reports are **not** strictly necessary.
- **UK GDPR:** a random install ID tied to events is still personal data if it can single out a device. Record a lawful basis (consent for telemetry), list the processor (for example Sentry or Aptabase) in the privacy policy, and keep the retention you state.
- **ICO fee (UK only):** if you process personal data (customer emails, licence records) you probably owe the data protection fee, tier 1 **£52 a year** (turnover ≤ £632k or ≤ 10 staff). Check with the ICO's self-assessment.
- **Cookie-free website analytics** (Plausible-style, server logs) avoid the banner question on the website. Anything using cookies or local storage for analytics needs consent under PECR unless a DUAA exemption applies (**unverified**).

## Decision guide

| Question | Answer |
|---|---|
| Third-party analytics SDK or own endpoint? | Own endpoint if it's 5–10 counts; Aptabase if you want dashboards without building them |
| Crash reporting? | Yes, opt-in; Sentry has a .NET SDK and a free Developer plan |
| Website analytics? | Cookie-free tool or server logs, so no cookie banner is needed |
| Track individual users? | No. A random install ID reset on reinstall is the most you need |
| Default telemetry on or off? | Off (trust-first) unless you have a strong reason and say so clearly |

## Worked example

An example audio-switcher tray tool's first 30 days after launch (Pro £5.99 / $6.99 / €6.99), using the vault's canonical prices. Funnel percentages are **assumptions to show the maths**, not benchmarks. Paddle's % applies to the checkout total; confirm in your payout report. £1 = $1.27 is an assumption.

### A. Funnel to revenue (own site, Paddle, UK-priced; a US-priced version follows the table)

| Stage | Count | Rate |
|---|---|---|
| Unique visits to the landing page | 10,000 | |
| Downloads (free tier) | 2,500 | 25% visit → download |
| First runs | 2,000 | 80% (SmartScreen and antivirus losses show up here) |
| Activated (`first_rule_applied`) | 1,400 | 70% activation |
| Opened on day 7 | 560 | 40% D7 of activated |
| Upgrade prompt clicked | 280 | |
| Checkouts started | 140 | |
| **Paid Pro at £5.99** | **84** | 6% of activated installs; 60% checkout completion |
| Refunds | 3 | 3.6% |

Revenue:
- Per sale you keep ≈ **£4.30** (VAT £1.00, Paddle £0.30 + ≈ £0.39). Paddle wants bespoke pricing under $10, so confirm your rate.
- 81 kept sales × £4.30 = **£348.30** net receipts (refunded sales are assumed to come back in full; the fee on a refunded sale may not be returned, so check your MoR terms).
- **Revenue per visitor** = £348.30 ÷ 10,000 = **£0.035** (3.5p). This is the number to beat with a price test. At £7.99 you keep: VAT £1.33, net £6.66, Paddle £0.40 + £0.39 = £0.79, so **≈ £5.87** a sale. The same 10,000 visits must then bring 348.30 ÷ 5.87 ≈ **60 kept sales** to break even, so the higher price can lose about 26% of buyers before it does worse.
- If the same 81 buyers were all American at $6.99, each would leave ≈ $6.14 (no VAT), ≈ **$497** in total (≈ £391); German buyers at €6.99 leave ≈ €5.06 each. Real traffic is a mix, so read revenue per visitor by country.
- Set aside tax on the profit where you live: 26% for a UK basic-rate sole trader in England is £90.56, leaving ≈ **£257.74**; a US sole proprietor would plan for roughly 25–30%; EU rates vary. Not tax advice.

Where to look first: download → first run (80%) is the cheapest fix if it falls, because it usually means a code-signing or SmartScreen problem; see [[Code Signing and SmartScreen]].

### B. Steam alongside

Steamworks reports 300 visits from your UTM'd Reddit post (UTM report details **unverified**) and 40 sales at $6.99. Each pays $4.89 after Valve's 30% (US buyer, no sales tax) ≈ **£3.85**, so 40 × £3.85 = **£154**. Steam's refund rule (14 days and under 2 hours played) means a tray tool, which runs in the background, can rack up hours; watch the refund rate in the Steamworks report rather than assuming it's low.

### C. CPA and payback for a paid ad test

You spend **£100** on a Reddit ad aimed at the PC gaming audience:
- 25,000 impressions → 0.4% click = 100 visits → the same funnel gives about 100 × 0.0081 ≈ **0.8 sales**.
- CAC = £100 ÷ 0.8 = **£125** against £4.30 per sale. Payback = 125 ÷ 4.30 ≈ **29 sales per customer bought**, so it never pays back on a one-time £5.99.
- A subscription app (for example a notes app with sync) at **£24.99 a year** keeps ≈ £19.18 per UK renewal (≈ $27.99 per $29.99 US renewal). With 70% renewal, 3-year net ≈ 2.19 × £19.18 ≈ **£42.00**, so it can afford a CAC up to about £42 (break-even in 3 years) or £19 (break-even in year 1). Paid ads only start to make sense there, and only if the conversion rate is far better than in this example.

### D. A one-page metrics sheet (copy into a spreadsheet)

| Week | Visits | Downloads | First runs | Activated | Paid | Refunds | Net £ | Rev/visitor | Top channel (UTM/code) | One decision |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-07 | | | | | | | | | | |
| 2026-12-14 | | | | | | | | | | |

Fill it every Monday from the MoR export, the Steamworks and Partner Center reports, and the `daily` table.

### E. Second worked example: a Discord bot's monthly metrics review

A moderation bot: 3,200 servers installed, premium at $3.99/month per server.

| Metric | Value | How measured |
|---|---|---|
| New servers this month | 410 | `guildCreate` events (count only) |
| Servers that ran a command within 24 h (activation) | 266 (65%) | First command per guild |
| Servers lost (bot removed) | 230 | `guildDelete` events |
| Active servers (≥1 command in 7 days) | 1,450 | Aggregated daily |
| Paying servers | 58 (4.0% of active) | Entitlements + website subscriptions |
| Premium churn | 5 of 55 at month start (9.1%) | Entitlement ended events |
| MRR | 58 × $3.99 = **$231.42** gross | Before platform/MoR fees |
| Top premium prompt by click-through | "Second ticket panel" (11%) | Prompt id counts |

Decisions: activation at 65% means a third of invites never get set up, so add a setup wizard message on join (in the system channel, once). 9.1% monthly premium churn is high; survey cancelled servers with one optional question. Privacy: store command **counts** per guild, not message content; say so in the bot's privacy policy (required by Discord's developer terms) and keep raw logs short.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Adding an analytics SDK with default-on tracking | Opt-in, allow-listed, disclosed, short retention |
| Using conversion rate alone to judge a price | Revenue per visitor (or per active user) |
| Counting VAT/sales tax as revenue | Report net of tax, in one currency |
| Mixing monthly and yearly plans in MRR without normalising | Yearly ÷ 12 |
| Storing Discord message content for "analytics" | Count commands; never store content you don't need |
| Treating Roblox visits as players | Use unique players, D1/D7 retention, payer conversion |
| Benchmarks without sources | Set your own baseline; label any external benchmark with source and date |
| Logging personal data in events (emails, file paths, IPs) | IDs are random; strip IPs from logs |

## What great looks like

An analytics setup is good enough when:
- [ ] The funnel and the activation event are defined for this project type (table above).
- [ ] Every event is on an allow-list, has no personal data, and raw rows are deleted on schedule.
- [ ] Attribution reaches the order (UTM in checkout custom data, per-creator codes).
- [ ] The money metrics for the model (revenue per visitor, MRR/churn, payer conversion) are computed from MoR/store exports, net of tax.
- [ ] Telemetry consent and the privacy policy match the UK, EU and US rules table.
- [ ] A weekly 15-minute review ends with one written decision.

## Pitfalls

| Mistake | Fix |
|---|---|
| Free-form event properties (window titles, file paths) | Fixed allow-list of names and short variants |
| Hardware serials as IDs | Random install ID |
| Telemetry that can crash or slow the app | Fire-and-forget, short timeout, swallow errors |
| Judging prices on conversion rate only | Revenue per visitor |
| Not passing attribution into checkout | `customData` / `client_reference_id` / metadata |
| Keeping raw events forever | Roll up and delete after 30–90 days; say so in the privacy policy |
| Adding an analytics SDK silently in an update | Changelog + privacy policy first |

## Checklist

- [ ] Opt-in toggle in onboarding and settings (default off)
- [ ] Allow-listed events only
- [ ] UTM links for every channel; source passed into checkout
- [ ] Per-creator codes created
- [ ] Nightly roll-up and raw-row deletion running
- [ ] Privacy policy lists telemetry, crash reporter, retention
- [ ] Weekly review in the calendar

## Key takeaways

- Funnel: visit → download → first run → activation → retained → prompt → checkout → paid → refund.
- Revenue per visitor is the pricing metric; the activation rate is the product metric.
- Opt-in, allow-listed, anonymous events; raw data deleted on a schedule; disclosed up front.
- Attribute with UTMs passed into MoR checkout data, plus per-creator codes.

## FAQ

**Do I need consent to send anonymous usage counts from a desktop app?**
In the UK, storing an install ID and sending it home falls under PECR regulation 6, so assume yes unless a Data (Use and Access) Act 2025 exemption clearly applies (**unverified**). An opt-in toggle, default off, is the safe choice. Not legal advice; see [[GDPR and Data Protection for Small Apps]].

**What single number should I watch?**
Revenue per visitor for pricing and marketing decisions, and activation rate for product decisions. In the worked example that's 3.5p per visitor and 70% activation.

**How many sales do I need before a price test means anything?**
Roughly hundreds of visits per variant and at least 30–50 sales per arm before you read anything into it; below that, run tests for longer rather than calling them early. See [[Pricing Experiments and A-B Tests for a Solo Product]].

**Can Steam tell me which channel sold?**
Partly. Steamworks has traffic and sales reports, and UTM-tagged links to your store page can show up in a traffic breakdown (**unverified** detail). Back it up with a "How did you hear about us?" question.

**Should I use Google Analytics on the landing page?**
It uses cookies, so it needs a consent banner under PECR. A cookie-free tool or server logs avoid that. See [[Web Analytics, Privacy and Cookie Consent]].

**What's a good refund rate?**
No benchmark was researched here. Track your own baseline; a jump after a release usually means a bug or a misleading store page. Keep chargebacks well under your MoR's limit (Polar targets under 0.4%). See [[Customer Support and Refunds Playbook]].

**How long can I keep raw events?**
As long as you say in the privacy policy, and no longer than you need. 30–90 days of raw rows, then daily aggregates only, is the pattern used above.

**Is paid advertising worth it for a £5.99 tray tool?**
On the worked numbers, no: a £125 CAC against £4.30 per sale never pays back. Creators and organic channels work better at £5.99; see [[Marketing a PC Utility]] and [[Affiliate and Creator Partnerships]].

**Do I need to pay a data-protection fee?**
In the UK, probably, if you hold customer emails and licence records: the ICO's tier 1 is £52 a year for small organisations (use its self-assessment to check). The US and most EU countries have no equivalent fee, but GDPR (EU) and state privacy laws (US) still apply.
**What should a Discord bot track?**
Server joins and removals, first command per server, active servers, premium prompts and conversions, command error rates. Not message content. See [[Discord Bot Monetisation and Growth]] and [[Discord Bot Architecture and Scaling]].

**Which Roblox metrics matter for money?**
D1/D7 retention first (discovery depends on it), then payer conversion, ARPPU and ARPDAU. Log custom funnel and economy events with `AnalyticsService`.

**What's a good MRR churn for a small SaaS?**
No benchmark was researched here. Measure monthly logo churn and NRR from your own export and track the trend.

## Unverified / changes fast

- Aptabase HTTP API for non-MAUI .NET apps; Plausible pricing (page 404'd); Sentry Developer plan period.
- Polar checkout metadata field name.
- Steam UTM link tracking.
- No benchmark values for these metrics were researched; use your own baseline.
- Data (Use and Access) Act 2025 analytics exemptions: commencement date and how they apply to desktop telemetry.
- Funnel rates and ad click-through in the worked example are assumptions.
- Roblox `AnalyticsService` method signatures in the Luau snippet are from memory of the API reference; check before use.
- Discord Developer Portal analytics availability for apps.

## Real-world references

- [[Official Documentation Directory]]: Steamworks, Partner Center, Paddle and Stripe docs for report and webhook fields.
- [[Platform Policies and Guidelines Directory]]: store data and privacy policy requirements.
- [[Blogs, Newsletters and Communities]]: indie founders who publish their funnels and revenue.
- [[Reading List - Books for App and Game Developers]]: books on metrics and lean experiments.
- ICO data protection fee: https://ico.org.uk/for-organisations/data-protection-fee/
- Stripe UK pricing (for comparing your fees per sale): https://stripe.com/gb/pricing
- Paddle pricing: https://www.paddle.com/pricing
- Steam refund policy (14 days / under 2 hours): https://store.steampowered.com/steam_refunds/

## Sources

- https://aptabase.com/pricing
- https://github.com/aptabase/aptabase
- https://sentry.io/pricing/
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://polar.sh/docs/merchant-of-record/account-reviews
- https://docs.stripe.com/payments/managed-payments/set-up
- https://www.macrumors.com/2024/06/04/bartender-mac-app-new-owner/
- https://ico.org.uk/for-organisations/data-protection-fee/ — fee tiers £52 / £78 / £3,763 (vault fact sheet, checked 2026-11-28)
- https://www.paddle.com/pricing — 5% + 50¢, sub-$10 bespoke pricing (vault fact sheet, checked 2026-11-28)
- https://create.roblox.com/docs/production/analytics — Roblox analytics, funnels and economy events (not fetched this pass).

## Related

- [[Selling Apps MOC]]
- [[Pricing Models for Desktop Utilities]]
- [[Free vs Pro Feature Splits]]
- [[Affiliate and Creator Partnerships]]
- [[Analytics Crash Reporting and Experiments]]
- [[Observability Logs Metrics Traces and Uptime]]
- [[GDPR and Data Protection for Small Apps]]
- [[Engagement Metrics and Benchmarks]]
- [[Discord Bot Monetisation and Growth]]
- [[Discord Bot Architecture and Scaling]]
- [[Monetisation]]
