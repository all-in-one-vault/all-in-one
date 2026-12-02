---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [psychology, retention, metrics, desktop, telemetry, privacy]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How to measure retention for a Windows utility when no public benchmarks exist: what 'retained' means for a tray app, ID-less counting with update-check pings (Omaha-style active/rollcall days), licence activation proxies, opt-in telemetry that stays private, weekly cohort tables with SQL, setting your own baselines with honest error bars, plus the few public ARPDAU and payer-conversion figures that can be sourced."
use-when: ["deciding what retention means for a tray or background utility", "counting active installs without collecting personal data", "building a weekly install-cohort table", "setting your own retention targets with no industry benchmark", "judging whether an update made retention better or worse", "looking for public ARPDAU or payer-conversion numbers to compare against"]
stack: [csharp, dotnet, sql, sqlite, telemetry, windows]
level: intermediate
---

# Measuring Retention for Desktop Utilities

> [!summary] TL;DR
> - **No trusted public retention benchmark exists for small desktop utilities** (checked 2026-11-28). Your own cohorts are the benchmark: measure 6–8 weeks, then judge every release against that.
> - For a tray app, "retained" is not "opened the window". Use three layers: **alive** (app ran that day), **engaged** (user touched the UI or a hotkey), **value delivered** (a clip pasted from history, an audio device switched automatically). Value-delivered retention is your North Star.
> - You can count actives **without any user ID** by having the update check send two numbers it computes locally: days since last active and days since last check (the Google Omaha protocol trick). Add an install-week bucket and you get cohort tables with no personal data.
> - Free proxies before telemetry: update-check pings, licence activations and re-validations, update adoption speed, store reports, refund rate, uninstall-survey hits.
> - Opt-in telemetry gets low uptake (Mozilla measured about **2%** for a notification-bar opt-in) and skews to power users. Use it for **why**, not for **how many**.
> - Public monetisation figures you can cite: GameAnalytics 2026 PC tiers (top 25% D1 15–16%, top 10% D30 ~2.5%), RevenueCat trial-to-paid 10.7% hard paywall vs 2.1% freemium, Roblox ~30M monthly payers on 138M DAU (Q3 2026). ARPDAU medians and mobile payer conversion are **unverified**.

## Use this note when

- You are shipping a clipboard manager, screenshot tool, audio switcher or other utility and need to know if people keep using it.
- You want retention numbers without becoming spyware.
- You need to decide whether version 1.4 helped or hurt.
- **Read instead:** the full sales funnel, attribution and an opt-in C# telemetry client → [[Analytics and Metrics for a Paid Desktop App]]; definitions and game/mobile benchmarks → [[Engagement Metrics and Benchmarks]]; what moves retention → [[Retention Mechanics That Work]]; crash and experiment tooling → [[Analytics Crash Reporting and Experiments]]; the law on telemetry → [[GDPR and Data Protection for Small Apps]].

## Why there are no public benchmarks

- Games have SDK vendors (GameAnalytics, Unity, AppsFlyer) that pool data from thousands of titles and publish medians. Desktop utilities do not: most ship no analytics SDK at all, and the ones that do (Microsoft, Adobe, JetBrains) do not publish retention.
- Utilities are used differently. A good audio switcher may run all day and be opened twice a month. Game-style D1/D7/D30 "came back and played" makes no sense for it.
- Distribution is fragmented: direct download, Microsoft Store, Steam (for tools), winget, Chocolatey. Each sees a slice.
- Privacy expectations are higher. Utility users are often technical and react badly to hidden telemetry (Audacity's 2021 telemetry plan and Bartender's 2024 analytics both drew backlash; see [[Analytics and Metrics for a Paid Desktop App]]).

So you build your own baseline. That is also the honest answer: a utility's "good" retention depends on how often its job comes up. A clipboard manager or launcher should be used most days; a monitor-calibration tool might be used once a month.

## What "retained" means for a utility

Define three layers and track each separately.

| Layer | Definition | Example: audio-switcher tray app | Example: clipboard-history tool |
|---|---|---|---|
| **Alive** | The app process ran at least once that day | Started with Windows | Started with Windows |
| **Engaged** | The user deliberately interacted | Opened tray menu, used a hotkey, edited a rule | Opened the history palette, searched a clip |
| **Value delivered** | The app did its job for the user | A per-app rule switched the output device automatically | A clip was pasted from history |

- **Alive** retention mostly measures "didn't uninstall and didn't remove from startup". It flatters you.
- **Engaged** retention punishes good background apps. A perfectly tuned audio switcher needs no clicks.
- **Value-delivered** retention is the one that matches the user's reason to keep the app. Make it the North Star, with alive retention as a guardrail (if alive drops, people are uninstalling).

### The job-frequency rule

Pick the retention window to match how often the job naturally happens:

| Job frequency | Use | Example |
|---|---|---|
| Daily | D1, D7, D30 and DAU/WAU | Clipboard manager, launcher, 2FA app |
| Several times a week | Weekly active (W1, W4, W8) | Gaming utility used on gaming nights |
| Monthly or rarer | Monthly active (M1, M3, M6) and "still installed" | Calibration, driver cleaner, backup checker |

Duolingo-style daily metrics on a weekly-use app make you add nagging. Don't.

## Data sources, from most private to least

### 1. Things you already have (no telemetry at all)

- **Download counts** from your site, GitHub Releases, winget or Chocolatey stats.
- **Store reports**: Microsoft Partner Center shows acquisitions and has usage reports for Store apps (active devices, sessions; exact fields **unverified** and change over time). Steamworks shows owners and daily active users for tools sold on Steam.
- **Licence server logs**: activations, re-validations, deactivations, seat transfers. A licence that re-validates every week is a retained paying user. See [[Licence Server and Activation Backend]].
- **Merchant of record dashboards** (Paddle, Lemon Squeezy, Polar, Stripe): trials started, conversions, refunds, renewals, churn.
- **Support load**: tickets per 100 active installs. Rising support with flat installs means a broken release.
- **Uninstall survey**: open a short web page on uninstall (the installer can do this). Count visits per version. Keep it optional and anonymous.

### 2. The update check (lightweight, ID-less)

Every utility should check for updates for security reasons ([[Auto-Update Options]], [[Secure Auto-Update and Supply-Chain Safety]]). That request can carry a few non-identifying numbers, which lets you count actives without storing an ID.

**The Omaha idea.** Google's update protocol (Omaha, used by Chrome) avoids unique IDs by having the client report two counters it keeps locally (from knowledge; see Sources):

- `a` = days since this install was last **active** and reported it.
- `r` = days since the last **roll call** (any check-in at all).

The server counts "actives today" as pings where the client says it has not yet reported activity today. Each install is counted once per day without being identifiable, because the client remembers what it already reported.

Your version can be simpler. Have the app keep, on device, the date of the last "active" report, and send:

- app version and channel (stable/beta)
- install week as a bucket (`2026-W47`), not an exact timestamp
- `first_active_report_today` = true or false
- `days_active_last_7` and `value_events_last_7` as small counts (0–7, and a capped bucket like 0, 1–5, 6–20, 21+)
- Windows build bucket (`10.0.26xxx`), not the full build string

No machine name, no user name, no IP stored (drop it at the edge or log only country), no stable ID. You can still build cohort tables because the **client tells you its cohort**.

> [!warning] UK, EU and US law
> Storing a counter on the device and sending it is "accessing terminal equipment" under PECR (UK) and the ePrivacy Directive (EU). The update check itself is arguably strictly necessary. Usage counters on top of it are analytics. The UK Data (Use and Access) Act 2025 adds an exemption for some statistical/analytics purposes if users get a clear way to object, but commencement dates and exact scope are **unverified** here. In the US there is no federal ePrivacy equivalent, but state privacy laws (for example California's) can apply depending on the seller's size and data (**unverified** thresholds). Safest pattern everywhere: update check on by default with a visible "Send anonymous usage counts" toggle, explained in one sentence in the first-run screen and the privacy policy. See [[GDPR and Data Protection for Small Apps]].

### 3. Opt-in event telemetry

Full events (which feature, which error) answer "why". Rules:

- Opt-in, explained in plain words, with an example of what is sent.
- Allow-list events; never free-text fields.
- Delete raw events after 30–90 days; keep only aggregates.
- Expect **low uptake**. Mozilla measured around 2% opt-in from a notification bar (Bugzilla 843807). The Go team chose an opt-in design while noting opt-in rates are usually very low and biased to power users (Russ Cox, "Opting In to Transparent Telemetry", 2023).
- Treat opt-in data as a **panel of enthusiasts**, not the population. Use it to find which features matter and where errors happen, then confirm with ID-less counts.

Tools and a ready C# client are in [[Analytics and Metrics for a Paid Desktop App]] (Aptabase, Sentry, Plausible for the website).

## Proxy metrics that track retention

| Proxy | How to compute | What it tells you |
|---|---|---|
| **Update adoption speed** | % of pings on the newest version 7 and 14 days after release | High = engaged base that leaves the app running; a slow tail = dormant installs |
| **Licence re-validation rate** | Licences that validated in the last 30 days ÷ all active licences | Paying-user retention; churn shows as licences that go silent |
| **Activation-to-validation gap** | Days from purchase to last validation, per cohort | Buyers who stop using the app soon after paying are refund risks |
| **Download-to-first-run** | First-run pings ÷ downloads (same week) | Installer, SmartScreen and antivirus friction ([[Code Signing and SmartScreen]], [[Antivirus False Positives]]) |
| **First-run-to-activation** | Installs reporting a first value event within 24 h ÷ first runs | Onboarding quality ([[First-Time User Experience]]) |
| **Refund rate** | Refunds ÷ orders, per version and per channel | Expectation mismatch; a spike after a release is a bug or a broken promise |
| **Uninstall-survey hits** | Visits ÷ new installs, per version | Churn trend you can compare between versions |
| **Support tickets per 100 actives** | Tickets ÷ (weekly actives / 100) | Quality guardrail |

## Building a weekly cohort table

The goal: rows are install weeks, columns are weeks since install, cells are % still active.

```
Install week | Installs | W1   | W2   | W4   | W8
2026-W40     | 312      | 58%  | 49%  | 41%  | 33%
2026-W41     | 287      | 61%  | 52%  | 43%  |
2026-W42     | 405      | 54%  | 45%  |      |
```

With ID-less pings, "installs" for a cohort is the number of first-run pings that reported that install week. "Active in week N" is the number of distinct weekly-active reports from that cohort in week N. Because each client reports "first active report this week" only once a week, a plain count works.

SQL for SQLite (not run against real data; check column names against your schema):

```sql
-- pings(received_utc TEXT, install_week TEXT, app_version TEXT,
--       is_first_run INTEGER, first_active_report_this_week INTEGER,
--       value_events_bucket TEXT)

WITH cohort AS (
  SELECT install_week, COUNT(*) AS installs
  FROM pings
  WHERE is_first_run = 1
  GROUP BY install_week
),
weekly AS (
  SELECT install_week,
         strftime('%Y-W%W', received_utc) AS active_week,
         SUM(first_active_report_this_week) AS actives,
         SUM(CASE WHEN first_active_report_this_week = 1
                   AND value_events_bucket <> '0' THEN 1 ELSE 0 END) AS value_actives
  FROM pings
  GROUP BY install_week, active_week
)
SELECT w.install_week,
       c.installs,
       w.active_week,
       ROUND(100.0 * w.actives / c.installs, 1)       AS alive_pct,
       ROUND(100.0 * w.value_actives / c.installs, 1) AS value_pct
FROM weekly w
JOIN cohort c USING (install_week)
ORDER BY w.install_week, w.active_week;
```

Notes:
- `%W` in SQLite is Monday-based week of year, not ISO week. Compute the install week on the client with ISO rules (`System.Globalization.ISOWeek.GetWeekOfYear` in .NET) and use the same function server-side, or store week-start dates instead of labels.
- Convert `active_week` into "weeks since install" in your dashboard code.
- Split the table by `app_version` of the **first run** to compare onboarding changes.

### Client side: what to keep and send (C#, .NET 8)

Not compiled; a sketch to adapt. It keeps counters locally and sends only buckets.

```csharp
public sealed record UsagePing(
    string AppVersion,
    string Channel,
    string InstallWeek,          // e.g. "2026-W47", set once at first run
    bool IsFirstRun,
    bool FirstActiveReportThisWeek,
    int DaysActiveLast7,         // 0..7, computed on device
    string ValueEventsBucket);   // "0", "1-5", "6-20", "21+"

public static class UsageCounters
{
    public static string Bucket(int n) => n switch
    {
        0 => "0",
        <= 5 => "1-5",
        <= 20 => "6-20",
        _ => "21+"
    };

    public static string IsoWeekLabel(DateTime utc) =>
        $"{System.Globalization.ISOWeek.GetYear(utc)}-W{System.Globalization.ISOWeek.GetWeekOfYear(utc):D2}";
}
```

Store the local state (install week, last reported week, a 7-day bitmask of active days, value-event count this week) in the app's settings file. Send the ping with the normal update check, at most once a day. If the user turns off usage counts, send only the version for the update check.

### Server side: an ID-less ping endpoint (TypeScript, Cloudflare Worker + D1)

Not run — check before use. Accepts only allow-listed fields and buckets, never reads or stores the IP address or user agent, and keeps one row per ping for later aggregation. Any small serverless platform works the same way.

```ts
// wrangler.toml binds a D1 database as DB. Table:
// CREATE TABLE pings (received_day TEXT, install_week TEXT, app_version TEXT, channel TEXT,
//   is_first_run INTEGER, first_active_report_this_week INTEGER, value_events_bucket TEXT);
export interface Env { DB: D1Database }

const BUCKETS = new Set(["0", "1-5", "6-20", "21+"]);
const CHANNELS = new Set(["site", "store", "winget", "steam", "beta"]);
const WEEK = /^\d{4}-W\d{2}$/;
const VERSION = /^\d+\.\d+\.\d+$/;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    let p: Record<string, unknown>;
    try { p = await req.json(); } catch { return new Response(null, { status: 400 }); }

    const ok =
      typeof p.appVersion === "string" && VERSION.test(p.appVersion) &&
      typeof p.channel === "string" && CHANNELS.has(p.channel) &&
      typeof p.installWeek === "string" && WEEK.test(p.installWeek) &&
      typeof p.isFirstRun === "boolean" &&
      typeof p.firstActiveReportThisWeek === "boolean" &&
      typeof p.valueEventsBucket === "string" && BUCKETS.has(p.valueEventsBucket);
    if (!ok) return new Response(null, { status: 400 });

    // Day granularity only; no IP, no user agent, no headers stored.
    const day = new Date().toISOString().slice(0, 10);
    await env.DB.prepare(
      "INSERT INTO pings VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(day, p.installWeek, p.appVersion, p.channel,
           p.isFirstRun ? 1 : 0, p.firstActiveReportThisWeek ? 1 : 0, p.valueEventsBucket).run();

    return new Response(null, { status: 204 });
  },
};
```

Also switch off request logging that records IPs on the platform side (or reduce it to country), and delete raw rows after 90 days once weekly aggregates are saved.

## Setting your own baselines

1. **Collect before judging.** Wait for 6–8 weekly cohorts with at least 100 installs each before setting targets.
2. **Pick the window that matches the job** (see the job-frequency rule).
3. **Write the baseline down** in a dated note: "v1.2, cohorts W40–W47: W1 value retention 47% (range 42–53%), W4 34%".
4. **Use error bars.** With small cohorts, chance alone moves numbers a lot. For a rate p from n installs, the 95% margin is roughly ±1.96 × √(p(1−p)/n). At p = 50%:

| Installs in cohort | ±95% margin |
|---|---|
| 50 | ±14 pp |
| 100 | ±10 pp |
| 200 | ±7 pp |
| 500 | ±4.4 pp |
| 1,000 | ±3.1 pp |

5. **Compare like with like.** Same channel (a Reddit spike brings curious, low-intent installs), same season, same OS mix.
6. **One change per release when you can.** If you ship onboarding and a new feature together, you cannot tell which moved W1.
7. **Track the shape, not just the level.** A curve that flattens (W4 ≈ W8) means you have a core of habitual users. A curve still sliding at W8 means people drift away; look at value events.
8. **Set targets as deltas**: "raise W1 value retention by 5 pp from baseline", not "hit 60% because a blog said so".

## Public figures you can compare against

These come from games and subscription apps, not utilities. Use them as context, not targets.

| Metric | Figure | Source and status |
|---|---|---|
| PC game D1, top 25% | 15–16% (top 1%: 50–60%) | GameAnalytics 2026 report, via GameDev Reports summary; checked 2026-11-28 |
| PC game D7, top 1% | above 20%; top 10% about half that | Same |
| PC game D30, top 10% | ~2.5% (top 1% ~10%) | Same |
| Mobile game D1 / D7 / D30 median | ~22% / <4% / 0.7–0.8% | GameAnalytics 2026, secondary summaries; see [[Engagement Metrics and Benchmarks]] |
| Subscription app trial-to-paid (Day 35) | 10.7% hard paywall vs 2.1% freemium | RevenueCat State of Subscription Apps 2026 |
| Roblox payers | ~30M monthly unique payers vs ~138M DAU (Q3 2026) | Roblox Q3 2026 results via GamesBeat; see [[Roblox Audience and Virality]] |
| Roblox annual payer share | ~3.8% of players pay anything in a year | GameAnalytics Roblox benchmarks; see [[Engagement Metrics and Benchmarks]] |
| Mobile daily payer conversion, top 15% | 0.8–1.2% (RPG ~3%, strategy up to 2.5%) | **Unverified**: a Playio blog attributes it to GameAnalytics; not found in the primary report |
| Mobile D90 IAP ARPPU | ~$7–10 | **Unverified**: same Playio blog, "public data as of October 2026" |
| ARPDAU median (mobile, 2026) | No verified figure | GameAnalytics says RPGs lead ARPDAU and strategy games reach about double the market average; no citable median found |
| Freemium desktop utility free-to-paid | Often quoted 1–5% | **Unverified** folklore; no primary source |

**Why ARPDAU is the wrong metric for most utilities.** ARPDAU (revenue ÷ daily actives) assumes ongoing in-app spending. A one-time-purchase utility makes money once. Use instead:
- **Revenue per download** (or per first run) for pricing and channel decisions.
- **Revenue per weekly active install per month** if you sell subscriptions or add-ons.
- **Licence retention** (renewal rate, or re-validation rate for perpetual licences) as the paying-user retention metric.

See [[Pricing Models for Desktop Utilities]] and [[Subscriptions vs One-Time vs Lifetime Deals]].

## Decision guide

| Situation | Do this |
|---|---|
| You have no telemetry and don't want any | Use downloads, licence validations, update adoption and refunds. Good enough for a solo app below ~1,000 users |
| You want active counts with minimum privacy cost | Add ID-less counters to the update check with a visible toggle |
| You need to know which features matter | Add opt-in events for a panel; ask in-app once after a value moment |
| Cohorts have under 100 installs | Merge into 2-week or monthly cohorts; avoid conclusions from single weeks |
| W1 is fine but W4 slides | The job happens but the app doesn't keep doing it: check value events, profile auto-apply reliability, startup failures |
| Alive is high but value is low | App runs but does nothing useful: onboarding never set up a profile, or detection fails |
| Retention fell after a release | Compare by first-run version; check crash rate, startup errors, antivirus flags, SmartScreen |

## Worked example

**Measuring retention for an example clipboard-history tool without ever identifying a user.**

**1. Define the layers.** The job (copying and pasting) happens most days, but single days are noisy, so use **weekly** windows.

| Layer | Definition | Source |
|---|---|---|
| Alive | Update check received in the week | ID-less update ping |
| Engaged | History palette opened on 2+ days in the week | Capped counter in the update ping (`palette_days`: 0, 1, 2–3, 4–7) |
| Value delivered | 3+ pastes from history in the week | Capped counter (`paste_bucket`: 0, 1–2, 3–9, 10+) |

**2. What the weekly ping sends (and nothing else):** app version, channel (`site`, `store`, `winget`), install-week bucket (ISO week of first run), `palette_days` bucket, `paste_bucket`. No clip contents, no app names, no IDs, no exact timestamps. Shown in Settings → Privacy with an example payload and a toggle (on by default only if your privacy policy and first-run screen say so clearly; opt-in is safer for a tool that sees everything users copy).

**3. A cohort table after 8 weeks (illustrative numbers):**

| Install week | Installs (first pings) | W1 value | W4 value | W8 value | W4 margin (±95%) |
|---|---|---|---|---|---|
| W36 | 420 | 52% | 41% | 37% | ±4.7 pp |
| W37 | 380 | 50% | 40% | 36% | ±4.9 pp |
| W38 (Reddit post) | 1,150 | 38% | 27% | 23% | ±2.6 pp |
| W39 (v1.3: search as you type) | 410 | 58% | 46% | — | ±4.8 pp |

**4. Reading it:**
- W38's drop is a **channel mix** effect (curious Reddit visitors), not a product problem. Its W1 rate falls well outside the other weeks' range, and the channel tag shows 70% came from `site` with a Reddit referrer.
- v1.3 (W39) lifted W1 value retention by about 6–8 points over W36–37. With about 400 installs per week, the margin is about ±5 points, so the lift is likely real but needs one more cohort to confirm.
- The W4 → W8 curve flattens (41% → 37%), which suggests a habitual core: people who reach 3+ pastes from history a week tend to stay.

**5. Baseline note (written in `Projects/`):** "v1.2, cohorts W36–W37: W1 value 50–52%, W4 40–41%, ±5 pp. Target for v1.4: W1 value +5 pp."

**6. Paying-user retention:** for Pro subscribers, use licence re-validation rate per month and renewal rate at month 12 ([[Analytics and Metrics for a Paid Desktop App]]); not paste counts.

**7. Guardrails each release:** crash-free sessions, clipboard-access errors (bucketed), refund rate, and support tickets tagged "lost my history" or "stored something private". A retention gain that comes with more privacy complaints isn't a gain.

## Second worked example: retention for a browser extension

Browser extensions sit between desktop utilities and web apps. The same layered approach works, with browser-specific sources.

| Layer | Definition | Source |
|---|---|---|
| Alive | Extension enabled and the browser ran that week | A weekly `chrome.alarms` job sends an ID-less ping (same fields as above) |
| Engaged | Popup or side panel opened on 2+ days | Capped local counter in the weekly ping |
| Value delivered | The extension did its job 3+ times (for example blocked a tracker, saved an article, filled a template) | Capped local counter |
| Uninstall | Extension removed | `chrome.runtime.setUninstallURL()` opens an optional one-question survey page; count visits per version |

```ts
// background.ts (Manifest V3). Not run — check before use.
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    const week = isoWeekLabel(new Date());
    await chrome.storage.local.set({ installWeek: week, valueEventsThisWeek: 0, lastReportedWeek: "" });
  }
  chrome.alarms.create("weekly-ping", { periodInMinutes: 24 * 60 }); // daily check, reports once per ISO week
  chrome.runtime.setUninstallURL(`https://example.com/bye?v=${chrome.runtime.getManifest().version}`);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "weekly-ping") return;
  const { usageCountsEnabled } = await chrome.storage.sync.get({ usageCountsEnabled: false }); // opt-in
  if (!usageCountsEnabled) return;
  const s = await chrome.storage.local.get(["installWeek", "valueEventsThisWeek", "lastReportedWeek"]);
  const thisWeek = isoWeekLabel(new Date());
  if (s.lastReportedWeek === thisWeek) return;
  await fetch("https://stats.example.com/ping", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      appVersion: chrome.runtime.getManifest().version,
      channel: "store",
      installWeek: s.installWeek,
      isFirstRun: s.lastReportedWeek === "",
      firstActiveReportThisWeek: true,
      valueEventsBucket: bucket(s.valueEventsThisWeek ?? 0),
    }),
  }).catch(() => undefined);
  await chrome.storage.local.set({ lastReportedWeek: thisWeek, valueEventsThisWeek: 0 });
});

function bucket(n: number) { return n === 0 ? "0" : n <= 5 ? "1-5" : n <= 20 ? "6-20" : "21+"; }
function isoWeekLabel(d: Date): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
```

Store dashboards (Chrome Web Store, Firefox Add-ons, Edge Add-ons) show weekly users and installs per day; use them as the "alive" total and the pings for cohort shape. Browser store policies require disclosing data collection in the listing's privacy section; keep the declaration consistent with what the code sends.

## What great looks like (utility retention measurement checklist)

| # | Check | Pass condition |
|---|---|---|
| 1 | Definitions | Alive, engaged and value-delivered events written down; window matches job frequency |
| 2 | Privacy | No stable IDs, no IPs stored, buckets only; toggle visible; example payload shown |
| 3 | Endpoint | Rejects anything outside the allow-list; raw rows auto-deleted after ≤ 90 days |
| 4 | Cohorts | Weekly (or 2-weekly) cohort table by install week, first-run version and channel |
| 5 | Baseline | Dated baseline with margins after 6–8 cohorts of 100+ installs |
| 6 | Proxies | Licence validations, refunds, update adoption and uninstall-survey hits reviewed each release |
| 7 | Decision rule | Each release compared with baseline on value W1/W4, crash rate and refund rate before declaring a win |

## Common AI mistakes when measuring utility retention

- **Generating a GUID per install "for analytics".** A stable ID is personal data under GDPR when combined with other data; buckets and install-week cohorts are enough.
- **Using D1/D7 game metrics for a weekly-use tool.** Match the window to the job.
- **Counting window opens as engagement.** Background utilities deliver value without being opened.
- **Logging IP addresses by default** in the web server or platform logs.
- **Treating opt-in telemetry totals as the user count.** Opt-in rates can be around 2%.
- **Declaring wins on small cohorts.** Check the margin table first.

## Pitfalls

- **Counting "app opened" as retention for a tray app.** Fix: count value events.
- **Reinstalls counted as new users.** Without IDs you will overcount new installs a bit. Fix: keep the install-week file in `%LOCALAPPDATA%` so an in-place reinstall keeps it; accept a small bias and keep it constant between versions.
- **Mixing channels.** A YouTube mention brings a cohort with half the retention. Fix: send a coarse channel tag (`site`, `store`, `steam`, `winget`) baked into the installer build.
- **Reading opt-in telemetry as the whole user base.** Fix: treat it as a panel; check totals with ID-less counts.
- **Benchmark chasing.** Game numbers do not apply. Fix: compare with your own last version.
- **Silent telemetry.** Utility users find it, and reviews punish it. Fix: say what is sent, show an example payload, give a toggle.
- **Exact timestamps and full OS builds.** Together they can fingerprint a machine. Fix: buckets.
- **Celebrating update adoption when auto-update is forced.** Adoption then measures your updater, not engagement. Fix: use it only with prompt-based or user-visible updates, or read it as "alive" only.
- **Calling a 4-point change a win on 150 installs.** Fix: check the margin table first.

## Checklist

- [ ] Retention window chosen to match job frequency (daily, weekly or monthly)
- [ ] Alive, engaged and value-delivered layers defined, with the value event named
- [ ] Update check sends only version, channel, install-week bucket and capped counters
- [ ] Usage-counts toggle visible in first run and settings; privacy policy updated
- [ ] No stable IDs, no exact timestamps, IP dropped or reduced to country
- [ ] Licence validation and refund data exported weekly
- [ ] Weekly cohort table by install week and first-run version
- [ ] Baseline written down with date, version and margin of error
- [ ] Opt-in event telemetry treated as a panel, raw rows auto-deleted
- [ ] Each release reviewed against baseline (value W1, W4; crash rate; refund rate)

## FAQ

**Is there any public retention benchmark for Windows utilities?**
None found as of 2026-11-28. Set your own baseline from 6–8 weekly cohorts and improve against it.

**Can I count active users without an ID?**
Yes. Count update-check pings per week with an install-week bucket and capped counters, as Omaha-style "active days" do. You get cohort shapes without knowing who anyone is.

**Should telemetry be opt-in?**
For a password manager, clipboard tool or anything else privacy-sensitive, yes. For an audio switcher or window manager, opt-in or a clearly shown default with a toggle. Silent telemetry costs more in reviews than it gives in data.

**Daily or weekly retention?**
Match the job. A clipboard manager or an audio switcher used on gaming nights suits weekly windows; a monthly backup tool suits monthly windows.

**What's the "value event" for a background utility?**
The moment the job gets done: a paste from history for a clipboard tool, an automatic device switch for an audio switcher, a saved capture for a screenshot tool. Opening the window isn't value.

**My cohorts are tiny. What can I do?**
Merge into two-week or monthly cohorts, use the margin table, and only act on big differences. Qualitative signals (support emails, reviews) matter more at this size.

**How do I tell a product change from a channel spike?**
Bake a coarse channel tag into each installer build and compare cohorts by channel and by first-run version.

**Is ARPDAU useful for my one-time-purchase app?**
No. Use revenue per download, refund rate and (for subscriptions) licence renewal.

**How do I measure retention for a browser extension?**
Use the store dashboard for weekly users, an opt-in weekly ID-less ping for cohort shape and value events, and `chrome.runtime.setUninstallURL` for an optional exit survey.

**Do I need a server for ID-less pings?**
A tiny serverless function and database is enough (example above). Make sure the platform's own request logs don't keep IP addresses longer than needed.

## Unverified / changes fast

- The Cloudflare Worker, D1 and Manifest V3 snippets follow APIs as known on 2026-12-01 and were not run.
- Browser store data-disclosure requirements change; check each store's current policy.
- Microsoft Partner Center usage report fields and availability for non-Store (MSIX sideloaded or Win32) apps.
- UK Data (Use and Access) Act 2025 analytics exemption: commencement date and whether it covers desktop software as well as websites.
- Playio's GameAnalytics-attributed payer conversion and ARPPU figures.
- The "1–5% freemium conversion" range for desktop utilities.
- Omaha protocol details are from knowledge of the public spec; field names may have changed in newer versions (Omaha 4 / Chrome's update client).
- The worked example's cohort numbers are illustrative.

## Real-world references

- [[Analytics and Metrics for a Paid Desktop App]] and [[Product Metrics for Solo Builders]]: business metrics around retention.
- [[Secure Auto-Update and Supply-Chain Safety]]: the update channel the pings ride on.
- [[Reference Repos - Windows Desktop Apps]]: open-source Windows apps with update and telemetry code to study.
- [[Postmortems - Supply Chain and Update Failures]]: what goes wrong with update channels.
- Google Omaha protocol (public spec): https://github.com/google/omaha/blob/main/doc/ServerProtocolV3.md (URL from knowledge)
- ICO, guidance on storage and access technologies (cookies and similar): https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/ (URL from knowledge)
- Data (Use and Access) Act 2025: https://www.legislation.gov.uk/ukpga/2025/18/contents (URL from knowledge)

## Sources

- https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game: PC D1/D7/D30 tiers from GameAnalytics 2026 (checked 2026-11-28; page has no ARPDAU or payer figures).
- https://investgame.net/wp-content/uploads/2026/01/2026-01-27-2026-mobile-pc-benchmarks_compressed.pdf: GameAnalytics 2026 report PDF (not re-read for this note).
- https://blog.playio.co/arppu-mobile-games and https://blog.playio.co/arpdau-benchmarks-mobile-games: payer conversion and ARPPU claims (secondary, unverified; seen 2026-11-28).
- https://gameindustrylibrary.com/documents/benchmarks-industry-report-gameanalytics-2018/read: GameAnalytics genre notes on ARPDAU (RPG, strategy) (seen 2026-11-28).
- https://www.revenuecat.com/state-of-subscription-apps-2026/: trial-to-paid medians (via [[Engagement Metrics and Benchmarks]], checked 2026-11-27).
- https://gamesbeat.com/roblox-grows-revenues-in-q3-by-16-but-stock-falls-in-after-hours-trading/: Roblox Q3 2026 DAU and payers (via [[Roblox Audience and Virality]]).
- https://bugzilla.mozilla.org/show_bug.cgi?id=843807: Mozilla telemetry opt-in around 2% from notification bar (seen 2026-11-28).
- https://research.swtch.com/telemetry-opt-in: Russ Cox on opt-in transparent telemetry and low opt-in rates (seen 2026-11-28).
- https://go.dev/doc/telemetry: Go's opt-in telemetry design (seen 2026-11-28).
- https://github.com/google/omaha/blob/main/doc/ServerProtocolV3.md: Omaha protocol, `ping` element with active/rollcall day counters (from knowledge, not re-checked).
- https://learn.microsoft.com/dotnet/api/system.globalization.isoweek: ISO week helpers (from knowledge).
- https://developer.chrome.com/docs/extensions/reference/api/runtime#method-setUninstallURL and https://developer.chrome.com/docs/extensions/reference/api/alarms (extension APIs; from knowledge)
- https://developers.cloudflare.com/d1/ (D1 database; from knowledge)

## Related

- [[Engagement Metrics and Benchmarks]] · [[Retention Mechanics That Work]] · [[Habit and Streak Design]]
- [[Analytics and Metrics for a Paid Desktop App]] · [[Analytics Crash Reporting and Experiments]] · [[Product Metrics for Solo Builders]]
- [[Licence Server and Activation Backend]] · [[Auto-Update Options]] · [[GDPR and Data Protection for Small Apps]]
- [[App User Preferences and Reviews]] · [[Player & User Psychology MOC]]
