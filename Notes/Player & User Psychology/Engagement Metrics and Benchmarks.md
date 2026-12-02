---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, metrics, analytics]
source: claude-chat
cssclasses: [sec-psych]
type: reference
summary: "Definitions and late-2026 benchmarks for retention (D1/D7/D30), activation, session length, stickiness, payer conversion, ARPPU and LTV across mobile games, PC games, Roblox, subscription apps and desktop utilities, plus a cohort SQL query, an LTV formula and how to read the numbers without fooling yourself."
use-when: ["setting retention or conversion targets", "judging whether a Roblox game or app is doing well", "building an analytics dashboard or cohort chart", "estimating LTV before spending on ads", "choosing which metric to fix next"]
stack: [analytics, sql, roblox, mobile, web, desktop]
level: intermediate
verified: 2026-11-28
---

# Engagement Metrics and Benchmarks

> [!summary] TL;DR
> - Fix metrics in order: **D1** (FTUE + performance) → **D7** (core + meta loop) → **D30** (live ops, social) → **monetisation**.
> - **Roblox medians** (GameAnalytics, 500+ games with >1M MAU, Aug 2025–Jul 2026): D1 **10.3%**, D7 **1.6%**, D30 **0.5%**; top 1%: 22.2% / 9.1% / 4.7%. Median session ~9.8 min. ~3.8% of players pay anything in a year.
> - **Mobile game medians** (GameAnalytics 2026 report): D1 ~22%, D7 ~3.4–4%, D30 ~0.7–0.8%. "40/20/10" is now a top-decile target.
> - **Subscription apps** (RevenueCat 2026): hard-paywall trial-to-paid ~10.7% vs freemium 2.1%; annual-plan 1-year retention ~27–28%.
> - Compare against **your own genre and your last version** first. Benchmarks are medians of huge mixed datasets.
> - On Roblox, retention also drives discovery (organic Home players only, D1/D2–7/D8–28), so ad-bought players do not fix your ranking.

## Use this note when

- You need targets for a launch or an update.
- You are building dashboards and need exact definitions.
- **Read instead:** how to set up tracking tools → [[Analytics Crash Reporting and Experiments]]; desktop app sales metrics → [[Analytics and Metrics for a Paid Desktop App]]; Roblox discovery signals → [[Discovery and the Algorithm]].

## Core definitions

- **D1 / D7 / D30 retention**: % of new users who return on day 1 / 7 / 30 after first play. **Classic (exact-day)** counts only that day; **rolling/unbounded** counts that day or any later day (higher numbers). Always say which.
- **D7/D1 ratio**: how well early interest turns into habit.
- **Activation rate**: % of new users who reach the activation event ([[First-Time User Experience]]).
- **Session length / sessions per day / daily playtime**.
- **DAU/MAU (stickiness)**: average fraction of days a monthly user is active. 30% ≈ 9 days a month.
- **L28 / power-user curve**: histogram of how many days out of 28 each user was active. A "smile" (bump at 20–28 days) means a core of habitual users (Andrew Chen/a16z idea).
- **Churn**: % of users or subscribers lost in a period. For subscriptions, monthly churn of 5% ≈ 46% lost in a year.
- **Payer conversion**: % of users who pay anything in a period.
- **ARPDAU** = revenue ÷ DAU. **ARPPU** = revenue ÷ paying users. **ARPU** = revenue ÷ all users.
- **LTV (lifetime value)**: expected revenue per user over their lifetime. Simple version below.
- **K-factor (virality)** = invites per user × invite conversion rate. Above 1 means self-sustaining growth (rare and temporary).
- **Roblox-specific**: play-through rate, first-play bounce rate, play days per user, playtime per user, intentional co-play days, qualified play sessions, spend days (Home recommendations dashboard).
- **Desktop utility**: active installs (pinged in last 30 days), daily active machines, crash-free sessions %, update adoption %, trial-to-paid %, refund rate.

## Mobile games (GameAnalytics 2026 report, 2025 data, 16k+ games)

| Metric | Median | Top 25% | Top 10% | Top 1% |
|---|---|---|---|---|
| D1 | ~22% (secondary summaries) | ~30% | ~40% | 64–68% |
| D7 | ~3.4–4% | 6–7% | 11–12% | >25% |
| D30 | ~0.7–0.8% | ~1.6–1.8% | ~4% (secondary) | 13–15% |
| Session length | n/a | ~5.2 min | 8 min | ~22 min |
| Sessions/day | n/a | 5.3–5.7 | ~9.6 | ~14 |
| Daily playtime | n/a | 22–24 min | 40–42 min | >94 min |

- Retention declined again through 2025.
- The old "40/20/10" D1/D7/D30 rule is now a top-decile target. One 2026 source suggests ~35/15/5 as a realistic "good" (opinion).
- Earlier GameAnalytics data (2024) showed top-25% sessions of 7–9 min, so definitions changed or sessions shortened (unclear).

**Genre-level (indicative, unverified year)**: one table attributed to Mistplay gives D1/D7/D30 of roughly 33/14/7% for match, 32/12/5% puzzle, 31/10/3.5% RPG, 30/9/3% simulation and 29/6/1.4% hypercasual. These are much higher than the GameAnalytics medians, which suggests a different sample or rolling retention.

## PC games (same report, 3.5k games)

- Median session ~18 min. Median daily playtime ~32–33 min. Median DAU/MAU 4–5% (top 10% 13–15%).
- D1 top 25% ~15–16%.

## Roblox (GameAnalytics, 500+ games >1M MAU, Aug 2025–Jul 2026)

| Metric | Median | Top 1% |
|---|---|---|
| D1 | 10.3% | 22.2% |
| D7 | 1.6% | 9.1% |
| D30 | 0.5% | 4.7% |
| Session length | 9.8 min | 21.1 min (top 5%: 16.6) |
| Sessions/day per game | 1.56 | 8.3 (top 10%: 3.22) |

- **Payer conversion**: 3.80% of players spent anything in a year (4.2% two years earlier).
- **Spend per paying player/year**: median $0.81, top 10% $8.88, top 1% $86.36.
- **ARPPU (game level)**: median $0.70, top 10% $2.33, top 1% $55.31.
- Roblox numbers are lower than mobile because one install gives access to millions of games and players hop constantly. Benchmark Roblox against Roblox only.
- Roblox Q3 2026 platform-wide: 30M monthly unique payers out of 138M DAU (different measures, so not a conversion rate).
- Sample bias: the dataset is games with >1M MAU, so the "median" is already a successful game. A brand-new game's realistic first targets are lower.

## Subscription apps (RevenueCat SOSA 2026)

- Trial-to-paid (Day 35): hard paywall 10.7% median vs freemium 2.1%.
- 1-year retention of annual subscribers ~27–28%. AI apps are lower (21.1% vs 30.7% non-AI). See [[App User Preferences and Reviews]].
- Lower-priced apps retain better (36% vs 23% median).

## Web/SaaS and desktop utilities

No single trusted public benchmark set exists for small desktop utilities. Commonly quoted rough ranges (all **unverified**, use only as a starting guess):
- SaaS activation rate: often quoted around 30–40%.
- Consumer app DAU/MAU: 10–20% typical, 50%+ for messaging/social leaders.
- Desktop utility trial-to-paid: varies widely by model; track your own cohorts ([[Analytics and Metrics for a Paid Desktop App]]).
- Crash-free sessions: aim for 99.5%+ (common mobile target; **unverified** as a standard).

## Gaps

- **ARPDAU**: no reliable, citable 2026 cross-industry benchmark found. Vendor blogs quote ranges without sources, so they are omitted here.
- **Mobile F2P payer conversion**: no primary 2026 figure found.
- **Desktop utility retention**: no public benchmark found. How to measure it privately and set your own baseline: [[Measuring Retention for Desktop Utilities]].

## How to use

1. Track D1 first. It is fixed by the FTUE and performance ([[First-Time User Experience]]).
2. Then D7 (core + meta loop) and D30 (live ops, social, collections; see [[Retention Mechanics That Work]]).
3. Monetise only after D1/D7 are healthy. On Roblox, retention now directly drives discovery.
4. Always compare cohorts (by version, source, device). One number in isolation is noise.
5. Pick one **North Star** metric that reflects value delivered (e.g. weekly play days per player, profiles auto-applied per week, tasks completed per week) and a few guardrails (crash rate, refund rate, complaint rate).

## Code: weekly cohort retention (SQL)

Not run. PostgreSQL syntax; assumes an `events(user_id, event_time)` table with one row per session start.

```sql
WITH first_seen AS (
  SELECT user_id, MIN(event_time)::date AS cohort_day
  FROM events
  GROUP BY user_id
),
activity AS (
  SELECT DISTINCT e.user_id, f.cohort_day,
         (e.event_time::date - f.cohort_day) AS day_n
  FROM events e
  JOIN first_seen f USING (user_id)
)
SELECT date_trunc('week', cohort_day)::date AS cohort_week,
       COUNT(DISTINCT user_id)                                   AS new_users,
       ROUND(100.0 * COUNT(DISTINCT user_id) FILTER (WHERE day_n = 1)  / COUNT(DISTINCT user_id), 1) AS d1_pct,
       ROUND(100.0 * COUNT(DISTINCT user_id) FILTER (WHERE day_n = 7)  / COUNT(DISTINCT user_id), 1) AS d7_pct,
       ROUND(100.0 * COUNT(DISTINCT user_id) FILTER (WHERE day_n = 30) / COUNT(DISTINCT user_id), 1) AS d30_pct
FROM activity
GROUP BY 1
ORDER BY 1;
```

Recent cohorts will show 0% for D30 until 30 days have passed; hide those cells.

## Code: simple LTV estimate (TypeScript)

Not compiled. Good enough for "can I afford this ad spend?"; not for investor reports.

```typescript
// Subscription LTV: ARPU per month × gross margin ÷ monthly churn
export function subscriptionLtv(arpuMonthly: number, grossMargin: number, monthlyChurn: number): number {
  if (monthlyChurn <= 0) throw new Error("churn must be > 0");
  return (arpuMonthly * grossMargin) / monthlyChurn;
}

// F2P game LTV: sum of ARPDAU × expected active days, using a retention curve
export function gameLtv(arpdau: number, retentionByDay: number[]): number {
  // retentionByDay[0] = 1 (install day), [1] = D1 fraction, ... up to day N
  return arpdau * retentionByDay.reduce((sum, r) => sum + r, 0);
}

// Example: £4/month, 85% margin (after store/payment fees), 6% churn → ~£56.67
console.log(subscriptionLtv(4, 0.85, 0.06).toFixed(2));
```

## Reading numbers without fooling yourself

- **Small samples**: with 200 new users, D7 of 2% is 4 people. Wait for bigger cohorts or pool weeks.
- **Mix shifts**: a featured placement or a TikTok spike brings different users; retention drops even if the game didn't change.
- **Survivorship**: "players who used feature X retain better" may only mean engaged players use more features. A/B test.
- **Definition drift**: check whether your tool counts calendar days or 24-hour windows, and time zones.
- **Bots and alts** inflate Roblox numbers; filter accounts with zero inputs.
- **Privacy**: in the EU/UK, non-essential analytics needs consent; plan for missing data ([[GDPR and Data Protection for Small Apps]]).

## Decision guide

| If… | Then look at… |
|---|---|
| D1 below genre median | FTUE funnel, load time, crash rate, first-reward time |
| D1 OK, D7 weak | Meta loop, daily reasons to return, collection gaps |
| D7 OK, D30 weak | Events, updates, social ties, end-game goals |
| Retention OK, revenue weak | Offer placement and value, not more prompts; check price anchors |
| Revenue OK, reviews bad | Monetisation fairness ([[Dark Patterns and Ethical Monetization]]) |
| Desktop app: installs high, active low | First-run value, start-with-Windows opt-in, silent failures |

## Metrics frameworks that keep psychology in the numbers

Engagement numbers measure behaviour, not happiness. Two frameworks stop you optimising the wrong thing.

**Google's HEART framework** (Rodden, Hutchinson and Fu, CHI 2010): **H**appiness, **E**ngagement, **A**doption, **R**etention, **T**ask success. For each, write Goals → Signals → Metrics. Happiness is usually a survey (a one-question in-app rating or a short CSAT), and task success is completion rate or time on task.

| HEART | Roblox simulator | Clipboard-history tray app | Discord moderation bot |
|---|---|---|---|
| Happiness | Thumbs-up ratio on the game page; optional 1-tap "Fun?" after session 3 | Store rating; occasional "Found what you needed?" yes/no in the palette | "How confident are you that the server is protected?" (1–5) to admins after a month |
| Engagement | Play days per user in 28 | Pastes from history per active machine per week | Correct automatic actions per active server per week |
| Adoption | % new players who hatch first egg | % installs with ≥1 paste from history on day 1 | % servers that finish `/setup` |
| Retention | D1, D2–7, D8–28 (Roblox discovery definitions) | 7/30-day "alive" retention | 30/90-day active servers (bot still present and acting) |
| Task success | % completing first rebirth | % palette opens that end in a paste | % automatic actions not undone by mods |

**Goodhart's law** (Charles Goodhart, 1975; popular wording by Marilyn Strathern, 1997): "When a measure becomes a target, it ceases to be a good measure." Push session length and you'll get confusing menus and padded timers. Push DAU and you'll get guilt notifications. Fix: every target metric gets a guardrail that would catch the cheat (session length + task success; DAU + notification opt-out rate; Robux per DAU + refund-like complaints).

**Vanity vs actionable metrics** (Eric Ries, *The Lean Startup*, 2011): total installs, total visits and total players are vanity numbers because they only go up. Cohort retention, activation rate and conversion by cohort are actionable because they tell you whether the last change helped.

## How sure is a retention number? (confidence intervals)

A D1 of 18% from 150 players is not the same as 18% from 15,000. Use the **Wilson score interval** for a quick range.

Not run — check before use.

```typescript
// Wilson 95% interval for a proportion, e.g. D1 retention = returned / cohortSize
export function wilson95(returned: number, cohortSize: number): [number, number] {
  if (cohortSize <= 0) return [0, 0];
  const z = 1.96;
  const p = returned / cohortSize;
  const denom = 1 + (z * z) / cohortSize;
  const centre = p + (z * z) / (2 * cohortSize);
  const margin = z * Math.sqrt((p * (1 - p)) / cohortSize + (z * z) / (4 * cohortSize * cohortSize));
  return [(centre - margin) / denom, (centre + margin) / denom];
}

// Example: 27 of 150 returned on D1 → about 12.7% to 24.9%
console.log(wilson95(27, 150).map(x => (x * 100).toFixed(1) + "%"));
```

Rules of thumb that follow from the maths:
- With 150 players, two versions need to differ by about 8–10 points of D1 before you can tell them apart. Pool weeks or wait.
- With 2,000 players per version, a 2–3 point D1 difference becomes visible.
- For D7 at 2–5%, you need thousands per cohort; on a small Roblox game, use D2–7 (any return in days 2–7) because it's larger and steadier.

## Worked example

**A weekly metrics review for an example Roblox simulator in its third week.**

Setup: events go to Roblox's built-in analytics (retention, funnels, economy) plus custom `AnalyticsService` events. One dashboard, reviewed every Monday.

**This week's numbers (organic players only):**

| Metric | Week 2 | Week 3 | Wilson 95% (week 3) | Benchmark |
|---|---|---|---|---|
| New players | 4,100 | 5,600 | — | — |
| D1 | 11.8% | 14.1% | ~13.2–15.0% | Roblox median 10.3% |
| D2–7 (any return) | 9.0% | 10.5% | ~9.7–11.3% | Own baseline |
| D7 (exact day) | 2.0% | 2.4% | ~2.0–2.8% | Median 1.6% |
| Median session | 8.5 min | 10.2 min | — | Median 9.8 min |
| Payer conversion (7-day) | 0.9% | 1.1% | — | ~3.8% per **year** (not comparable) |
| Co-play sessions | 11% | 13% | — | Own baseline |
| Client crash rate | 1.4% | 0.6% | — | Aim < 1% |

**Funnel (week 3 new players):** joined 100% → first coin 96% → first sell 81% → first upgrade 64% → first egg 41% → second session 14%.

**Reading it:**
1. D1 rose by 2.3 points and the intervals of the two weeks (about 10.8–12.8% vs 13.2–15.0%) do not overlap, so it's probably real. The change that week was the faster first sell (spawn moved next to the sell pad) and the crash fix.
2. The biggest funnel drop is first upgrade → first egg (64% → 41%). That's this week's fix: show the egg price as a progress bar from the first sell, and put the egg stand on the path back from the sell pad.
3. Session length went up, and so did task success (first upgrade), so it's not Goodhart padding.
4. Payer conversion is a 7-day figure; don't compare it with the yearly GameAnalytics number.

**Guardrails checked:** crash rate down, no rise in "purchase after death" (0 events), no complaint spike in group wall posts.

**Decision:** ship the egg-path fix; next Monday check first-egg % (target 50%) and D1 (hold at 14%+).

## All-app and category retention (non-game)

Adjust's long-running benchmark page gives an all-category mobile app average of about **D1 26% / D7 13% / D14 10% / D30 7%** (iOS slightly higher than Android: D1 ~28% vs ~25%). Category figures circulate widely (social apps highest, finance and e-commerce lower), but most 2026 category tables are secondary blogs that disagree with each other; treat them as directional only. Sensor Tower retention numbers for competitors are **modelled estimates**, not measured data.

## Discord bot metrics (no public benchmark, so define them precisely)

Bots have two users: the server (installed by an admin) and the member (who uses commands). Track both.

| Metric | Definition | Starting target (rule of thumb) |
|---|---|---|
| Install → setup rate | % of new servers that run the setup command or configure at least one feature within 24 h | 60%+ |
| Server D7 / D30 retention | % of servers that still have the bot installed and had at least one interaction on day 7 / day 30 | D7 70%+, D30 50%+ |
| Weekly active servers (WAS) | Servers with ≥1 successful interaction in 7 days | Growing week on week |
| Interactions per active server per week | Slash commands + component clicks + automatic actions | Depends on bot type; watch the trend |
| Member reach | Distinct members who interacted ÷ server member count | Engagement bots: 10–20%; moderation bots: low is fine |
| Kick rate | Servers that removed the bot within 7 days ÷ new installs | Under 30% |
| Error rate | Failed interactions ÷ all interactions | Under 0.5% |
| Premium conversion | Paying servers ÷ weekly active servers | Measure; compare with your own last month |

Kick reasons are the best qualitative data: post a short, optional "Why are you removing me?" link in the bot's leave flow only if the bot has a dashboard; never DM admins after removal.

## A measurement plan template (fill it before writing code)

A measurement plan is the contract between design and analytics. Write it in the spec ([[One-Page Spec Template]]) and keep it under ~25 events.

| Field | Example (Roblox simulator) | Example (habit web app) |
|---|---|---|
| North Star | Play days per new player in first 28 days | Weekly active users who complete ≥3 habits |
| Activation event | First egg hatched | First habit checked off on 2 different days |
| Funnel steps | spawn → first coin → first sell → first upgrade → first egg → second session | sign-up → first habit created → reminder set → first check-off → day-2 check-off |
| Retention definitions | Roblox dashboard D1, D2–7, D8–28 (organic) | Classic D1/D7/D30 by sign-up week, UTC |
| Guardrails | Crash rate, purchase complaints, late-night play share of under-13s | Notification opt-out rate, unsubscribe rate, refund rate |
| Wellbeing signals | Share of sessions over 2 h; break reminders accepted | "Did today's reminder help?" yes/no; streak-break churn |
| Monetisation | Payer rate (7- and 30-day), ARPPU, refunds | Trial → paid, monthly churn, refund rate |
| Privacy | No personal data in events; hashed IDs; Roblox analytics only | Consent banner for EU/UK; analytics off until opt-in |
| Review rhythm | Every Monday, one fix per week | Every Monday, one fix per week |

Event naming rules: `object_action` in past tense (`egg_hatched`, `habit_checked`), snake_case, properties in a fixed schema, and a version property so you can split by build.

## Healthy-engagement metrics (measure harm, not only growth)

Regulators now ask for evidence that design does not drive compulsive use (EU DSA Art. 28 guidelines for minors, July 2025; UK ICO Children's Code; DFA proposal). Track at least three of these and show them next to growth numbers:

| Signal | Why | Healthy direction |
|---|---|---|
| Share of sessions over 2 hours (games) or late-night use by under-18s (22:00–06:00 local) | Compulsive-use risk | Flat or down |
| Notification opt-out and mute rate | Nagging | Under ~10% per month |
| "Regret" survey ("Was this a good use of your time?") | Time well spent | 70%+ yes |
| Streak-break churn | Punitive loss framing | Users who break a streak should not churn much more than similar users who didn't |
| Spend concentration | Share of revenue from the top 1% of payers | Watch for very high concentration among minors |
| Refunds and chargebacks | Regret purchases | Flat or down after monetisation changes |

## Code: L28 power-user curve and D2–7 (SQL)

Not run — check before use. PostgreSQL; same `events(user_id, event_time)` table as above.

```sql
-- L28: how many distinct active days each user had in the last 28 days.
WITH days AS (
  SELECT user_id, COUNT(DISTINCT event_time::date) AS active_days
  FROM events
  WHERE event_time >= now() - interval '28 days'
  GROUP BY user_id
)
SELECT active_days, COUNT(*) AS users
FROM days
GROUP BY active_days
ORDER BY active_days;
-- A bump at 20–28 days (a "smile") means a habitual core.

-- D2–7: returned on any day 2..7 after first play (larger, steadier than exact D7).
WITH first_seen AS (
  SELECT user_id, MIN(event_time)::date AS cohort_day FROM events GROUP BY user_id
)
SELECT f.cohort_day,
       COUNT(*) AS new_users,
       ROUND(100.0 * COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM events e
         WHERE e.user_id = f.user_id
           AND e.event_time::date BETWEEN f.cohort_day + 2 AND f.cohort_day + 7
       )) / COUNT(*), 1) AS d2_7_pct
FROM first_seen f
GROUP BY f.cohort_day
ORDER BY f.cohort_day;
```

## Code: sample size for an A/B test on a retention rate

Not run — check before use. Two-proportion test, 95% confidence, 80% power.

```typescript
// Users needed PER VARIANT to detect a change from p1 to p2.
export function sampleSizePerVariant(p1: number, p2: number): number {
  const zAlpha = 1.96;  // two-sided 95%
  const zBeta = 0.8416; // 80% power
  const pBar = (p1 + p2) / 2;
  const a = zAlpha * Math.sqrt(2 * pBar * (1 - pBar));
  const b = zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  return Math.ceil(((a + b) ** 2) / ((p1 - p2) ** 2));
}

// D1 12% → 14%: about 4,400 per variant. D7 2% → 2.5%: about 13,800 per variant.
console.log(sampleSizePerVariant(0.12, 0.14), sampleSizePerVariant(0.02, 0.025));
```

The formula was checked in Python on 2026-12-01 (4,438 and 13,810 per variant; the TypeScript itself was not run). The figures show why small games should test **big** changes on D1 or D2–7, not small changes on D7.

## Second worked example: a monthly review for a community Discord bot

**Bot:** levelling + weekly events bot in 1,200 servers. Data from its own Postgres (interaction logs with hashed guild IDs, 90-day retention).

| Metric | October | November | Reading |
|---|---|---|---|
| New installs | 310 | 420 | Bot-list feature in week 2 |
| Install → setup (24 h) | 58% | 49% | Drop: new installs from the bot list are less intentional |
| Server D30 | 52% | — | November cohort not mature yet |
| Weekly active servers | 640 | 700 | Growing |
| Kick rate (7 days) | 24% | 33% | Over the 30% guardrail |
| Error rate | 0.3% | 1.1% | Spike on 14 November: missing permission on new role-reward feature |
| Premium servers / WAS | 2.0% | 2.1% | Flat |

**Decision:** the kick rate rose with the error spike, not because of the feature itself. Fix: check permissions in `/setup` and explain the missing one in plain words ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]); add a "test your setup" button. Next month's success: kick rate under 25% and setup rate back above 55%.

## Common AI mistakes with metrics

- **Mixing rolling and classic retention** in one comparison. Always label.
- **Quoting "40/20/10" as a normal target.** It is now top-decile for mobile games and unreachable for most Roblox games.
- **Reading a 7-day payer rate against a yearly benchmark.** Match periods.
- **Building dashboards without guardrails or wellbeing signals.** Add at least one per growth metric.
- **Logging free-form event names** (`clicked_button_3_new`). Use a fixed taxonomy and a schema version.
- **Declaring A/B winners from a few hundred users.** Compute the sample size first.

## Pitfalls

- **Chasing benchmarks from other platforms.** Fix: Roblox vs Roblox, mobile vs mobile.
- **Reporting rolling retention as classic.** Fix: label definitions on every chart.
- **Optimising session length alone.** Fix: longer sessions can mean confusion; pair with completion and satisfaction.
- **Ignoring guardrails.** Fix: track crash rate, refund rate and complaint tags next to growth metrics.
- **Monetising before retention.** Fix: you can't earn from players who leave on day 1.

## Checklist

- [ ] Retention definition (classic vs rolling) written on the dashboard
- [ ] D1, D7, D30 cohorts by version, platform and source
- [ ] Activation event tracked
- [ ] North Star + 3 guardrails chosen
- [ ] Payer conversion, ARPPU and refund/chargeback rate tracked
- [ ] Analytics consent handled for EU/UK users
- [ ] Confidence interval (or at least the cohort size) shown next to every retention number
- [ ] Each target metric paired with a guardrail that would catch gaming it (Goodhart)

## FAQ

**What's a good D1 for a brand-new Roblox game?**
Beat the 10.3% median of the GameAnalytics sample, which is already games with over 1M MAU. 12%+ is a good start; aim for ~15%+ with organic players before scaling ads; 20%+ is top tier. Under ~8%, fix onboarding first.

**Classic or rolling retention?**
Either, but label it. Rolling (returned on day N or later) is always higher. Roblox's own dashboard and discovery signals use their own definitions; match those for Roblox.

**Why is my Roblox D7 so much lower than mobile benchmarks?**
On Roblox, one app gives access to millions of games and players hop constantly. Compare Roblox with Roblox only.

**What should a desktop utility track instead of D1?**
Alive retention (app ran), engaged retention (feature used) and value-delivered retention (profile applied). See [[Measuring Retention for Desktop Utilities]].

**How many users do I need before trusting an A/B test?**
For D1 differences of 2–3 points, roughly 2,000 per variant. For smaller samples, use the Wilson interval and only act on big differences.

**Is longer session time always good?**
No. It can mean confusion or padding. Pair it with task success and an occasional happiness question (HEART).

**What's the single best North Star for a Discord moderation bot?**
Correct automatic actions (not undone by mods) per active server per week. It measures value delivered, not just servers joined.

**Where do subscription benchmarks come from?**
RevenueCat's State of Subscription Apps 2026, which covers mobile apps using its SDK. Desktop subscription numbers can differ.

**What does a healthy Discord bot look like in numbers?**
No public benchmark exists. As rules of thumb: 60%+ of new servers configure it within a day, 70%+ still have it at day 7, under 30% kick it in the first week, and errors stay under 0.5% of interactions.

**Should I measure wellbeing if I'm a small developer?**
Yes, cheaply. Late-night play share for minors, notification opt-out rate and a one-question "good use of time?" survey cost little and protect you from building compulsive loops by accident.

## Unverified / changes fast

- Adjust all-app averages (D1 ~26%, D7 ~13%, D30 ~7%) come from Adjust's benchmark page, which is older than 2026; checked via search 2026-12-01.
- Discord bot targets are rules of thumb; no public benchmark found.
- Mobile genre table (Mistplay) year and method unclear.
- Web/SaaS and desktop ranges above are rough folklore.
- Benchmark reports update yearly (GameAnalytics usually early in the year); re-check before quoting.
- Sample-size rules of thumb in "How sure is a retention number?" are approximate; run a power calculation for important tests.
- The worked example's numbers are illustrative.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: product and indie business books for metrics thinking.
- [[Product Metrics for Solo Builders]] and [[Pricing Experiments and A-B Tests for a Solo Product]]: running tests as one person.
- [[Blogs, Newsletters and Communities]]: newsletters that summarise benchmark reports.
- Rodden, K., Hutchinson, H. and Fu, X. (2010), "Measuring the User Experience on a Large Scale: User-Centered Metrics for Web Applications", CHI 2010 (Google HEART): https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/ (URL from knowledge)
- GameAnalytics benchmark reports: https://gameanalytics.com/reports (from knowledge)
- Roblox Creator Hub, retention analytics: https://create.roblox.com/docs/production/analytics/retention
- Ries, E. (2011), *The Lean Startup*, Crown Business (vanity vs actionable metrics).

## Sources

- https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game (2026 mobile/PC report summary)
- https://investgame.net/wp-content/uploads/2026/01/2026-01-27-2026-mobile-pc-benchmarks_compressed.pdf (report PDF)
- https://www.gamigion.com/2026-mobile-pc-gaming-benchmarks-report-by-gameanalytics/
- https://gamegrowthadvisor.com/blog/2026-03-17-mobile-game-kpis-benchmarks-2026/ (35/15/5 opinion)
- https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks (2024 data)
- https://gamedevreports.substack.com/p/gameanalytics-key-roblox-and-roblox (Roblox benchmarks)
- https://segwise.ai/blog/mobile-gaming-app-user-retention-strategies
- https://business.mistplay.com/resources/mobile-game-retention-benchmarks (genre table)
- https://www.revenuecat.com/state-of-subscription-apps-2026/ (subscription benchmarks)
- https://create.roblox.com/docs/production/analytics/retention
- https://create.roblox.com/docs/production/promotion/discovery (signals, organic-only; checked 2026-11)
- https://gamesbeat.com/roblox-grows-revenues-in-q3-by-16-but-stock-falls-in-after-hours-trading/ (Q3 2026 DAU and payers)
- https://a16z.com/the-power-user-curve-the-best-way-to-understand-your-most-engaged-users/ (L28 power-user curve; from knowledge, not re-checked)
- https://www.adjust.com/blog/what-makes-a-good-retention-rate/ (all-app D1/D7/D30 averages; checked 2026-12-01)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors (DSA Art. 28 guidelines, July 2025)

## Related

- [[Player & User Psychology MOC]]
- [[Roblox Audience and Virality]] · [[Mobile Game Trends 2025-2026]] · [[Retention Mechanics That Work]]
- [[Analytics Crash Reporting and Experiments]] · [[Analytics and Metrics for a Paid Desktop App]] · [[Discovery and the Algorithm]]
- [[Measuring Retention for Desktop Utilities]]
- [[Discord Bot Monetisation and Growth]] · [[Discord Bot Architecture and Scaling]] · [[One-Page Spec Template]]
- [[Digital Wellbeing and Healthy Engagement Design]] (session-shape and wellbeing metrics) · [[Notifications, Interruptions and Attention Psychology]] (notification metrics)
