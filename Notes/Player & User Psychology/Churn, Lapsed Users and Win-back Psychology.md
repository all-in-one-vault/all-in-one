---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, churn, retention, win-back, subscriptions, cancellation]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "Why users and players leave, how to find out (exit surveys, last-session analysis, churn signals), how to design honest cancellation and pause flows that pass UK/EU/US rules, and how to bring lapsed users back (welcome-back experience, catch-up mechanics, win-back message cadence), with SQL churn-risk scoring, a TypeScript cancel flow, a Luau welcome-back module and examples for a SaaS app, a Roblox game and a Discord bot."
use-when: ["users are leaving and you need to know why", "designing a cancel, downgrade or pause flow for a subscription", "planning win-back emails, pushes or comeback rewards", "designing what a returning player sees after weeks away", "a Discord bot keeps getting removed from servers"]
stack: [sql, typescript, luau, roblox, discord-js, stripe]
level: intermediate
verified: 2026-12-01
---

# Churn, Lapsed Users and Win-back Psychology

> [!summary] TL;DR
> - **Most churn is decided early and quietly.** The biggest drop is in the first session and first week; by the time someone cancels, they usually stopped getting value weeks before. Watch *value signals* (core action frequency), not only logins.
> - **Ask why, cheaply and kindly:** a one-question exit survey (5–7 reasons + "other") gets far more answers than a long form. Combine with last-session analysis (what they did right before leaving).
> - **Cancellation must be as easy as sign-up.** One save offer at most, a pause option, and a clear "Cancel subscription" button. The US FTC click-to-cancel rule was vacated on 2025-07-08, but ROSCA, state auto-renewal laws, the UK DMCC regime and EU consumer law still require easy, honest cancellation.
> - **Returning users need a re-onboarding, not a wall.** Show what changed, give a catch-up boost, and remove the "you missed X days" guilt. Lost streaks and expired items are the main reasons returners leave again.
> - **Win-back messages work best when they carry news or value** (a new feature, an update, an unused credit), sent 2–4 times over 30–90 days, then stop. Frequent "we miss you" pings mostly drive unsubscribes.
> - **Involuntary churn** (failed card payments) can be a large share of subscription churn; fix it with retries and card-update emails before any psychology.

## Use this note when

- Retention is falling and you need to find out *why* people leave.
- You are building a cancel, downgrade, pause or "delete account" flow.
- You plan re-engagement emails, push notifications or comeback rewards.
- You are designing what a player sees on returning to a game after a long break.
- A Discord bot is being kicked from servers, or an extension is being uninstalled.
- **Read instead:** keeping users before they lapse → [[Retention Mechanics That Work]]; measuring retention → [[Engagement Metrics and Benchmarks]] and [[Measuring Retention for Desktop Utilities]]; billing mechanics and dunning → [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]; push implementation → [[Push Notifications and Deep Links]] and [[Retention Onboarding and Push]]; the law in detail → [[Dark Patterns and the Law - Regulation Tracker]].

## 1. Why people leave

### 1.1 A churn taxonomy

| Type | What happened | Signals | Main fix |
|---|---|---|---|
| **Never activated** | Didn't reach the first value moment | No core action in session 1 | FTUE ([[First-Time User Experience]]) |
| **Value faded** | Used it, then the need shrank or the novelty wore off | Core-action frequency falling over weeks | New goals, mid-game content, deeper features |
| **Friction** | Bugs, slowness, confusing update | Error events, support tickets, rage clicks | Fix quality; communicate |
| **Better alternative** | Switched to a competitor | Exit survey "switched to X" | Competitive gap analysis |
| **Price/value** | Too expensive for what they get | Exit survey "too expensive", downgrade attempts | Cheaper tier, annual discount, pause |
| **Life change** | Season, exam, job, holiday | Clean stop after steady use | Pause; come-back path |
| **Social loss** | Friends left; community died | Friend activity falling first | Group re-engagement; new social hooks |
| **Burnout** | Too much grind or pressure | Long sessions then sudden stop | Lower pressure; forgiving streaks |
| **Trust broken** | Price rise, dark pattern, data issue, ban wave | Review spike, social media | Apologise, fix, grandfather |
| **Involuntary** | Payment failed | Card decline events | Dunning (retries, card updater, emails) |

### 1.2 The psychology of quitting

- **Habit decay:** a habit depends on cues. When the cue changes (new phone, holiday, routine change) the habit breaks, even if the person liked the app (Wood and Neal; see [[Habit and Streak Design]]). This is why holidays and term ends create churn spikes.
- **Sunk cost and endowment:** people who invested time (collections, progress, created content) are less likely to leave — and more upset if that investment is lost. Never delete progress quickly.
- **Status quo bias** keeps people subscribed past their need ("I'll cancel later"). Exploiting it with hard cancellation is a dark pattern and now legally risky.
- **Broken streak effect:** losing a long streak often triggers quitting entirely, sometimes called the "what-the-hell effect" (Polivy and Herman, in dieting research). Streak repair and freezes reduce it.
- **Reactance:** heavy-handed save attempts ("Are you SURE you want to lose everything?") cause people to resist and leave angrier (Brehm's reactance theory).
- **Peak-end rule:** people remember an experience by its peak and its end (Kahneman). A respectful cancellation leaves a better memory and makes return more likely.

### 1.3 Churn timing

| Window | Typical share of eventual churn | Focus |
|---|---|---|
| Session 1 | Largest single drop for most products | Activation |
| Days 2–7 | Next largest | Second-session reasons, habit cue |
| Days 8–30 | Moderate | Depth, social ties, goals |
| Day 30+ / subscription renewal | Smaller but valuable users | Value reminders before renewal, pause, annual plans |

Benchmarks for D1/D7/D30 are in [[Engagement Metrics and Benchmarks]].

## 2. Finding out why

### 2.1 Exit surveys that get answered

Rules:
- **One question, one tap.** "What's the main reason you're leaving?" with 5–7 options + "Other (optional text)".
- Show it **after** the cancel is confirmed (or make it clearly optional before), never as a blocker.
- Rotate option order to avoid order bias, keeping "Other" last.
- Ask uninstalled extension users via the uninstall URL (`chrome.runtime.setUninstallURL`) — see [[Browser Extensions Build Guide]].
- For Discord bots, the bot can't message after removal; use the `guildDelete` event to log, and add a "Removing the bot? Tell us why" link in `/help` and the dashboard.

Starter reason list (adapt per product):

| Reason | Follow-up action |
|---|---|
| Too expensive | Offer cheaper plan or pause (once) |
| Not using it enough | Offer pause; ask what would make it useful |
| Missing a feature | Optional text: which one? |
| Switched to another product | Optional: which one? |
| Too hard to use / confusing | Log; triage UX |
| Technical problems | Link to support; log |
| Temporary (break, holiday, finished project) | Offer pause; set a reminder only if they opt in |
| Other | Optional text |

### 2.2 Last-session analysis

Look at what churned users did in their **last 1–3 sessions** compared with retained users at the same tenure:

- Did they hit an error, a paywall, a difficulty wall, a long queue, a price change?
- Did they finish something (a season, a course, a project)? Natural endings cause churn that isn't a failure.
- Did their friends stop playing first?

### 2.3 SQL: simple churn-risk scoring (PostgreSQL)

Not run — check before use. A transparent rule-based score beats a black-box model when you have little data.

```sql
-- events(user_id text, name text, ts timestamptz)
-- subscriptions(user_id text, status text, current_period_end timestamptz, plan text)
-- Core action = the thing that delivers value (e.g., 'project_saved', 'match_played', 'command_used').

WITH activity AS (
  SELECT user_id,
         count(*) FILTER (WHERE name = 'core_action' AND ts >= now() - interval '7 days')  AS core_7d,
         count(*) FILTER (WHERE name = 'core_action' AND ts >= now() - interval '28 days'
                                              AND ts <  now() - interval '7 days')         AS core_prev_21d,
         count(*) FILTER (WHERE name = 'error_shown' AND ts >= now() - interval '7 days')  AS errors_7d,
         max(ts) AS last_seen
  FROM events
  GROUP BY user_id
),
scored AS (
  SELECT a.user_id, s.plan, s.current_period_end, a.last_seen,
         -- Each rule adds points; tune weights by checking which predicted churn last quarter.
         (CASE WHEN a.core_7d = 0 THEN 3 ELSE 0 END)
       -- last 7 days below half of the previous 3 weeks' weekly average
       + (CASE WHEN a.core_prev_21d > 0 AND a.core_7d < 0.5 * (a.core_prev_21d / 3.0) THEN 2 ELSE 0 END)
       + (CASE WHEN a.errors_7d >= 3 THEN 1 ELSE 0 END)
       + (CASE WHEN s.current_period_end < now() + interval '7 days' THEN 1 ELSE 0 END)
       AS risk
  FROM activity a
  JOIN subscriptions s USING (user_id)
  WHERE s.status = 'active'
)
SELECT * FROM scored
WHERE risk >= 3
ORDER BY risk DESC, current_period_end ASC;
```

The second rule compares the last 7 days with the weekly average of the previous 21 days (days 8–28) and flags a drop of more than half. The first and second rules overlap when `core_7d = 0` (score 5); that is intended — a full stop after steady use is the strongest signal.

What to do with at-risk users: **deliver value, not discounts.** Show them a feature they haven't used, a summary of what the product did for them, or an offer to pause. Discounts train people to threaten to leave.

## 3. Cancellation, downgrade and pause flows

### 3.1 The legal floor (summary; detail in the tracker)

| Market | Key rules for cancellation (2026-12-01) |
|---|---|
| **US** | ROSCA (clear disclosure, express consent, simple cancellation for online negative-option sales); FTC Act Section 5; the 1973 Negative Option Rule. The 2024 "click-to-cancel" rule was **vacated by the Eighth Circuit on 2025-07-08**; the FTC's later steps are tracked in [[Dark Patterns and the Law - Regulation Tracker]]. More than half of states have automatic-renewal laws (e.g., California requires online cancellation for online sign-ups). |
| **UK** | DMCC Act 2024 subscription contract rules (reminder notices, easy exit, cooling-off) expected to start in spring 2027 per the tracker; CMA enforcement of unfair practices now. |
| **EU** | Unfair Commercial Practices Directive; Consumer Rights Directive (withdrawal button for online contracts from 2026-06-19 under Directive (EU) 2023/2673, gk — check); Digital Fairness Act proposal (2026-11) targets subscription traps. |
| **App stores** | Apple and Google handle cancellation for in-app subscriptions; you must link to their management pages, not build your own blockers. |

### 3.2 Psychology of a respectful cancel flow

| Step | Do | Don't |
|---|---|---|
| Entry point | "Cancel subscription" in Billing/Account, findable in ≤ 2 clicks from settings | Hide it, require chat or phone |
| Reason (optional) | One-tap question; skip button | Required free-text |
| One offer | Pause (1–3 months), cheaper plan, or a discount — **one** relevant to the reason | Multiple screens of offers |
| Confirm | Plain summary: "Your plan ends on 14 Jan 2027. You keep access until then. Your data stays for 90 days." | Confirmshaming ("No, I don't care about my progress") |
| After | Email confirmation; how to come back; data export link | Silent cancel with no record |

**Pause beats discount** for life-change and "not using it enough" reasons: it respects autonomy and keeps the relationship.

### 3.3 TypeScript: a cancel flow state machine with one offer

Not run — check before use. Framework-agnostic; wire to your billing provider (for example Stripe's `cancel_at_period_end` or `pause_collection`).

```ts
// cancelFlow.ts
export type Reason =
  | "too_expensive" | "not_using" | "missing_feature" | "switched"
  | "too_hard" | "technical" | "temporary" | "other" | "skipped";

export type Offer =
  | { kind: "pause"; months: 1 | 2 | 3 }
  | { kind: "downgrade"; planId: string }
  | { kind: "discount"; percent: number; months: number }
  | { kind: "support" }
  | { kind: "none" };

export type State =
  | { step: "reason" }
  | { step: "offer"; reason: Reason; offer: Offer }
  | { step: "confirm"; reason: Reason; declinedOffer: Offer | null }
  | { step: "done"; outcome: "cancelled" | "paused" | "downgraded" | "kept" };

export function pickOffer(reason: Reason, ctx: { hasCheaperPlan: boolean; offeredInLast180d: boolean }): Offer {
  if (ctx.offeredInLast180d) return { kind: "none" }; // don't train discount-hunting
  switch (reason) {
    case "temporary":
    case "not_using":      return { kind: "pause", months: 2 };
    case "too_expensive":  return ctx.hasCheaperPlan ? { kind: "downgrade", planId: "basic" }
                                                     : { kind: "discount", percent: 30, months: 3 };
    case "technical":
    case "too_hard":       return { kind: "support" };
    default:               return { kind: "none" };
  }
}

export function next(state: State, action:
  | { type: "chooseReason"; reason: Reason; ctx: Parameters<typeof pickOffer>[1] }
  | { type: "acceptOffer" }
  | { type: "declineOffer" }
  | { type: "confirmCancel" }
  | { type: "keepPlan" }): State {
  switch (state.step) {
    case "reason":
      if (action.type !== "chooseReason") return state;
      {
        const offer = pickOffer(action.reason, action.ctx);
        return offer.kind === "none"
          ? { step: "confirm", reason: action.reason, declinedOffer: null }
          : { step: "offer", reason: action.reason, offer };
      }
    case "offer":
      if (action.type === "acceptOffer") {
        const k = state.offer.kind;
        return { step: "done", outcome: k === "pause" ? "paused" : k === "downgrade" ? "downgraded" : "kept" };
      }
      if (action.type === "declineOffer") return { step: "confirm", reason: state.reason, declinedOffer: state.offer };
      return state;
    case "confirm":
      if (action.type === "confirmCancel") return { step: "done", outcome: "cancelled" };
      if (action.type === "keepPlan") return { step: "done", outcome: "kept" };
      return state;
    default:
      return state;
  }
}
```

The decline button on the offer screen must be as visible as the accept button, with neutral copy: "No thanks, continue to cancel".

## 4. The returning user experience

### 4.1 What returners feel

Returners arrive with **mixed feelings**: curiosity, some guilt, and fear that they're now behind or have lost things. If the first screen confirms the fear ("Your streak is gone", "Your crops died", "Season pass expired", 40 unread notifications), many leave again within minutes.

### 4.2 Welcome-back design

| Element | Purpose | Example |
|---|---|---|
| "Welcome back" summary | Orients; reduces guilt | "Since you left: 3 new worlds, trading is back, your pets kept 2,400 coins safe" |
| What's new (3 items max) | Novelty; reason to stay | Short cards, each with a "try it" button |
| Catch-up boost | Removes "too far behind" | 2× XP for 3 days; skip-to-current-season level |
| Restored progress | Endowment; trust | Streak repair, kept items, offline earnings (capped) |
| Re-onboarding of changed UI | Prevents confusion | Highlight moved buttons once |
| Social reconnect | Relatedness | "2 friends are playing now — join?" |
| No paywall in the first minute | Trust | Offers can wait until the second session back |

**Catch-up mechanics** in games (gk examples): many MMOs and live games give returning-player XP boosts or skip earlier content; seasonal games let returners buy into the current season without past ones. The psychology: reduce the perceived distance to the group (social comparison) so the goal feels reachable again.

### 4.3 Luau: welcome-back for a Roblox game

Not run — check before use. Assumes a profile table loaded by your data layer (for safe loading/saving see [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] and the datastore notes).

```lua
--!strict
-- ServerScriptService/WelcomeBack.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ShowWelcomeBack = Instance.new("RemoteEvent")
ShowWelcomeBack.Name = "ShowWelcomeBack"
ShowWelcomeBack.Parent = ReplicatedStorage

local DAY = 86400
local LAPSED_AFTER_DAYS = 7
local BOOST_SECONDS = 3 * DAY
local OFFLINE_CAP_HOURS = 24

export type Profile = {
	LastSeen: number,           -- os.time() at last leave
	Streak: number,
	StreakRepairsUsed: number,
	Coins: number,
	OfflineRatePerHour: number,
	BoostUntil: number,
	SeenUpdateIds: { string },
}

local CURRENT_UPDATES = {
	{ id = "2026-11-trading", title = "Trading is back", body = "Swap pets safely with friends." },
	{ id = "2026-11-world5", title = "World 5: Crystal Caves", body = "New pets and a boss." },
}

local WelcomeBack = {}

function WelcomeBack.OnJoin(player: Player, profile: Profile)
	local now = os.time()
	local away = now - (profile.LastSeen or now)
	if away < LAPSED_AFTER_DAYS * DAY then
		return
	end

	-- 1. Offline earnings, capped, so time away still "counted".
	local hours = math.min(OFFLINE_CAP_HOURS, away / 3600)
	local earned = math.floor(hours * profile.OfflineRatePerHour)
	profile.Coins += earned

	-- 2. Catch-up boost.
	profile.BoostUntil = math.max(profile.BoostUntil or 0, now + BOOST_SECONDS)

	-- 3. Keep the streak number visible; repair once per 90 days instead of resetting silently.
	local streakNote: string? = nil
	if profile.Streak > 0 then
		streakNote = ("Your %d-day streak is paused, not lost. Play today to continue it."):format(profile.Streak)
	end

	-- 4. Up to 3 unseen updates.
	local seen: { [string]: boolean } = {}
	for _, id in profile.SeenUpdateIds do
		seen[id] = true
	end
	local news = {}
	for _, u in CURRENT_UPDATES do
		if not seen[u.id] and #news < 3 then
			table.insert(news, u)
			table.insert(profile.SeenUpdateIds, u.id)
		end
	end

	ShowWelcomeBack:FireClient(player, {
		daysAway = math.floor(away / DAY),
		offlineCoins = earned,
		boostHours = BOOST_SECONDS / 3600,
		streakNote = streakNote,
		news = news,
	})
end

return WelcomeBack
```

Client UI: one panel, friendly art, the three news cards, "Let's go" button. No shop offer on this panel.

## 5. Win-back messaging

### 5.1 Channels and consent

| Channel | Notes |
|---|---|
| Email | Needs marketing consent in UK/EU (PECR/ePrivacy) unless "soft opt-in" applies to existing customers for similar products; US CAN-SPAM requires unsubscribe |
| Push | User opted in at OS level; respect quiet hours; for minors, see [[Designing for Children and Teens - Developmental Psychology]] |
| In-game/in-app | Only reaches people who come back; use for the welcome-back experience |
| Roblox | Experience notifications (opt-in by players, rate-limited by Roblox) — check current Roblox docs for limits |
| Discord | Bots should not DM users who didn't opt in; post in the server's update channel instead |

### 5.2 Cadence and content (starting values)

| When (after last activity) | Message | Content |
|---|---|---|
| Day 3–7 | Gentle reminder (only if they had a habit) | Progress they'd keep: "Your plan for week 2 is ready" |
| Day 14–21 | News | Real update or feature; one call to action |
| Day 30–45 | Value | Unused credit, saved work, "your data is safe" |
| Day 60–90 | Last one | "We'll stop emailing; here's how to come back" + data export link |
| After 90 | Stop | Only major launches, if consented |

Research and industry reports consistently show that **relevance beats frequency**; frequent generic reminders raise unsubscribe and uninstall rates (gk; see notification-load discussion in [[Retention Mechanics That Work]]).

### 5.3 Copy rules

- Lead with **what's in it for them**, not with "we miss you".
- No guilt ("Your plants are dying because of you").
- No fake urgency ("Your account will be deleted!" when it won't).
- Make "unsubscribe" and "delete my data" easy.

## 6. Involuntary churn

For subscriptions, failed payments can be a significant share of churn (industry reports often put it at 20–40% of subscription churn, **unverified**). Fixes:

1. Smart retries over 1–3 weeks (most billing providers support this).
2. Card-updater services (network account updater).
3. Pre-expiry email: "Your card ends this month".
4. Grace period with full access and a clear banner.
5. In-app "update payment method" link that works on mobile.

Mechanics live in [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] and [[In-app Purchases and Subscriptions]].

## Decision guide

| If... | Then... |
|---|---|
| Most churn happens in session 1 | Stop here; fix activation first ([[First-Time User Experience]]) |
| Exit survey says "too expensive" | Offer cheaper tier or annual plan; check price perception, not just price |
| Exit survey says "not using it enough" | Offer pause; improve habit cues; weekly summaries of value |
| Many returners leave again within one session | Fix the welcome-back screen: remove loss messages, add catch-up |
| Win-back emails have high unsubscribe | Fewer, more relevant messages; stop after 3–4 |
| Big churn after a price change | Grandfather existing users, explain clearly ([[Post-Launch Updates and Pricing Changes]]) |
| Discord bot removed soon after invite | Setup friction or spammy behaviour; see section 7 example |
| Payment failures high | Dunning before any other churn work |

## What great looks like

- [ ] A churn taxonomy with counts exists, fed by an exit survey and last-session analysis.
- [ ] Cancel is reachable in ≤ 2 clicks from settings, has at most one offer, and confirms the end date.
- [ ] Pause is available for subscriptions where it makes sense.
- [ ] Data is kept for a stated period after cancel; export is available.
- [ ] Returning users see a welcome-back summary, what's new, and a catch-up mechanic — never a loss message first.
- [ ] Win-back sequence is ≤ 4 messages over ≤ 90 days, each with real news or value, then stops.
- [ ] Involuntary churn is handled with retries, reminders and a grace period.
- [ ] Churn-risk rules are reviewed quarterly against who actually churned.

## Worked example: a B2C SaaS (online recipe planner) with monthly churn of 9%

**Findings** (exit survey, 1,200 responses): not using enough 38%, too expensive 24%, temporary 14%, missing feature 9%, switched 7%, other 8%. Last-session analysis: 41% of cancellers hadn't planned a week of meals in their last 3 weeks.

**Changes:**

1. **Value signal:** track "weeks planned". A weekly Sunday email shows "Your plan saved about 2 hours of decisions this week" only for active planners; at-risk users (no plan for 2 weeks) get a one-tap "Plan this week for me" button instead of a discount.
2. **Pause:** 1, 2 or 3 months; offered to "not using" and "temporary".
3. **Cheaper plan:** a basic tier without nutrition analytics at 60% of the price; offered to "too expensive".
4. **One offer only,** then a plain confirm screen with the end date and a data-export link.
5. **Win-back:** day 21 ("New: 15-minute dinners collection"), day 45 ("Your 63 saved recipes are still here"), day 80 (last message + export).
6. **Legal:** online cancellation for online sign-ups (California-style ARL), renewal reminders before annual renewals, UK/EU consumer notices.

**Result to measure:** monthly churn, share of cancels converted to pause, pause → resume rate, 90-day reactivation.

## Worked example 2: a Discord moderation bot losing servers

**Data:** 35% of servers remove the bot within 7 days; most removals happen within 1 hour of invite. `guildDelete` logs show many servers never completed setup.

**Diagnosis:** never activated (setup friction), plus some servers removed it after it posted an unsolicited welcome message in `#general`.

**Changes:**

| Problem | Fix |
|---|---|
| Unsolicited message on join | Post nothing publicly; DM-free; the inviter gets an ephemeral setup prompt when they first use any command |
| Setup needs 6 permissions | Ask for minimal permissions at invite; request more only when a feature needs them, with a "why" line |
| Role hierarchy errors | `/setup check` verifies the bot's role is above managed roles and explains fixes in plain words |
| No reason data | Add "Removing the bot? 30-second survey" link in `/help` and on the dashboard; log `guildDelete` with setup state |
| Re-invites lose config | Keep config for 30 days after removal; on re-join say "Welcome back — restore your previous settings?" |

discord.js v14 snippet (not run — check before use):

```ts
import { Client, Events, Guild } from "discord.js";

export function registerRemovalLogging(client: Client, db: {
  setupState(guildId: string): Promise<"none" | "partial" | "complete">;
  logRemoval(e: { guildId: string; memberCount: number; setup: string; hoursInstalled: number }): Promise<void>;
  installedAt(guildId: string): Promise<Date | null>;
  markRetainUntil(guildId: string, until: Date): Promise<void>;
}) {
  client.on(Events.GuildDelete, async (guild: Guild) => {
    // guild may be partial (unavailable); only id is guaranteed.
    const installed = await db.installedAt(guild.id);
    const hours = installed ? (Date.now() - installed.getTime()) / 3_600_000 : -1;
    await db.logRemoval({
      guildId: guild.id,
      memberCount: guild.memberCount ?? 0,
      setup: await db.setupState(guild.id),
      hoursInstalled: Math.round(hours),
    });
    await db.markRetainUntil(guild.id, new Date(Date.now() + 30 * 86_400_000));
  });
}
```

Store only what you need (guild ID, counts, setup state). Delete retained config after 30 days, and say so in the privacy policy.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Five-screen "save" flows | Dark pattern; legal risk; angrier users | One relevant offer, then confirm |
| Defaulting to discounts for every at-risk user | Trains threats; erodes revenue | Deliver value first; discount only for price reasons |
| "We miss you!" pushes every 2 days | Uninstalls, unsubscribes | 2–4 messages with real news, then stop |
| Resetting streaks and showing it first to returners | Triggers quitting again | Pause or repair streak; lead with news |
| Deleting data immediately on cancel | Returners lose everything; trust lost | Retain for a stated period; export link |
| Building cancel for in-app subscriptions yourself | Apple/Google manage them | Deep-link to the store's subscription page |
| Required free-text exit survey | Few answers, annoyed users | One tap, optional text |
| Ignoring failed payments | Losing customers who wanted to stay | Dunning |

## FAQ

**How many save offers can I show?** One is the safe default. More screens drift into "obstruction", which regulators in the UK, EU and US have targeted.

**Is a pause option worth it?** Usually yes for subscriptions with seasonal or life-event churn; measure pause → resume.

**How soon should I message a lapsed user?** If they had a daily habit, a gentle reminder at day 3–7. Otherwise start with news at day 14–21.

**What counts as "lapsed"?** Define by your product's natural cadence: a daily game might use 7 days with no session; a weekly tool 21 days; a monthly utility 60 days.

**Should returners get free items?** A catch-up boost or a small welcome pack is fine. Big gifts can annoy loyal players; keep it modest and time-limited.

**Can I keep emailing after they cancel?** Transactional messages (receipts, data deletion) yes. Marketing needs consent rules per market; stop after a short sequence.

**How do I measure win-back success?** Reactivation rate (lapsed users who return and do the core action), and *second-week* retention of returners, not just the click.

## Pitfalls

- **Counting reactivations that churn again in a day.** Measure returner D7.
- **Making the cancel flow different on web vs mobile.** Regulators look at the hardest path.
- **Forgetting refunds and data deletion requests** in the cancel path.
- **Assuming churn is about price** because it's the easiest answer to pick in a survey; cross-check with usage.
- **Big update that resets UI** with no re-onboarding: returners can't find anything.
- **Win-back emails to people who never activated.** They need a different message: "Here's the 2-minute way to start".

## Unverified / changes fast

- US: click-to-cancel rule vacated 2025-07-08 (confirmed by law-firm summaries, checked 2026-12-01); any later FTC action is tracked in the law tracker.
- UK DMCC subscription regime start date (spring 2027) is as tracked in the law tracker; check before relying on it.
- EU "withdrawal button" date from Directive (EU) 2023/2673 is from knowledge (**unverified**); check official sources.
- Involuntary churn share (20–40%) is an industry-report range, **unverified**.
- Roblox experience notification limits and Discord bot DM rules change; check current docs.
- Research citations (Wood and Neal, Polivy and Herman, Brehm, Kahneman peak-end) are from knowledge.

## Real-world references

- [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] — billing mechanics.
- [[Post-Launch Updates and Pricing Changes]] — grandfathering and price changes.
- [[Consumer and Cool App Teardowns]] — Duolingo streak repair and comeback mechanics.
- [[Discord Bot Monetisation and Growth]] — bot growth and removal reasons.

## Sources

- https://www.dlapiper.com/en-gb/insights/publications/2025/07/ftcs-click-to-cancel-rule-voided — Eighth Circuit vacatur (checked 2026-12-01).
- https://www.wilmerhale.com/en/sitecore/content/whlaunch/home/research/news-publications/20250801-eighth-circuit-vacates-the-ftcs-click-to-cancel-rule-but-federal-and-state-regulators-likely-to-remain-active — ROSCA, state laws remain (checked 2026-12-01).
- https://www.gtlaw.com/en/insights/2025/7/eighth-circuit-vacates-ftcs-click-to-cancel-rule — procedural basis (checked 2026-12-01).
- Wood, W. and Neal, D. T. on habit cues — from knowledge.
- Polivy, J. and Herman, C. P. "what-the-hell effect" — from knowledge.
- Brehm, J. W. reactance theory (1966) — from knowledge.
- Kahneman, D. peak-end rule — from knowledge.

## Related

- [[Retention Mechanics That Work]] · [[Habit and Streak Design]] · [[First-Time User Experience]] · [[Engagement Metrics and Benchmarks]]
- [[Dark Patterns and Ethical Monetization]] · [[Dark Patterns and the Law - Regulation Tracker]]
- [[Difficulty, Flow and Frustration Design]] · [[Competition, Leaderboards and Social Comparison]] · [[Designing for Children and Teens - Developmental Psychology]]
- [[Retention Onboarding and Push]] · [[Push Notifications and Deep Links]] · [[In-app Purchases and Subscriptions]]
- [[Player & User Psychology MOC]]
