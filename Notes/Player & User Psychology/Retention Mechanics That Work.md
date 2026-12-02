---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, retention]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "The retention mechanics that bring players and users back because they want to (daily rewards, soft streaks, restocks, events, passes, collections, social hooks, notifications), which retention window each one moves, evidence from Duolingo and 2025-2026 Roblox hits, and Luau code for a forgiving daily reward."
use-when: ["D7 or D30 retention is weak", "choosing which return mechanics to launch with", "designing daily rewards, events or a season pass", "adding notifications or win-back without nagging", "improving Roblox Recommended For You retention signals"]
stack: [roblox, luau, web, desktop, mobile]
level: intermediate
verified: 2026-11-28
---

# Retention Mechanics That Work

> [!summary] TL;DR
> - Retention starts with the **core loop**. If session 1 is not fun, no daily reward will fix it. Roblox's own Discovery FAQ says fix core gameplay first.
> - Match the mechanic to the window: **D1** = FTUE + performance; **D2–7** = daily reward, timers, collection, soft streak; **D8–30** = events, season pass, social, regular updates.
> - On Roblox this is now also discovery: since June 2026 **Recommended For You** measures retention over 28 days (**D1, D2–7, D8–28**) for organic Home-page players only.
> - **Reward returning, never punish leaving.** Streak freezes, catch-up days and welcome-back gifts beat harsh resets. Duolingo's data shows forgiveness raises retention.
> - A cheap proven baseline: **daily reward + soft streak + short restock/idle timer + collection index + one weekly event + a social hook**.
> - Desktop utilities retain by **quiet reliability** (it works every time the game launches), not by daily rewards.

## Use this note when

- Your D1 is fine but D7/D30 drops off.
- You are choosing which return mechanics to build for launch.
- You need to plan events, passes or notifications.
- **Read instead:** streak mechanics in depth → [[Habit and Streak Design]]; first session → [[First-Time User Experience]]; the ethics line → [[Dark Patterns and Ethical Monetization]]; push and email setup for apps → [[Retention Onboarding and Push]].

## Which mechanic moves which window

| Window | Main question for the user | Mechanics that help |
|---|---|---|
| D0–D1 | "Was that fun / useful?" | FTUE, performance, first reward, a reason for tomorrow |
| D2–D7 | "Is this part of my routine?" | Daily reward, soft streak, restock/idle timers, quests, collection gaps |
| D8–D30 | "Is there still more for me?" | Events, season pass, social ties, updates, mastery goals, rebirths |
| D30+ | "Is this where my stuff and friends are?" | Investment (bases, collections), community, creator tools, trading |

## The toolkit

| Mechanic | Why it works | Do it well | Watch out |
|---|---|---|---|
| **Daily rewards** | Fixed-interval reward builds a habit | Escalating calendar, catch-up days, big day-7 prize | Don't wipe progress for missing a day |
| **Streaks** | Loss aversion + identity ("my 30-day streak") | Streak freezes / repair, separate streak from a hard daily goal | Guilt-heavy nagging backfires |
| **Timed restocks / rotations** | Reason to check back (Grow a Garden's seed shop refreshes every 5 min) | Free-to-check, small cadence | FOMO pressure on kids |
| **Live events** | Novelty + shared moment | Weekly "admin abuse"-style events, seasonal hooks (Halloween, Christmas, Valentine's) | Burnout if every week is "mandatory" |
| **Battle/season pass** | Clear goals + tiered rewards over weeks (goal-gradient) | Free track with real rewards, daily/weekly tasks | Paid-only tracks feel like a toll |
| **Collections / index** | Completion motivation; visible gaps | Show silhouettes of missing items, set bonuses | Paid-random-only collections = policy risk |
| **Social features** | Relatedness; friends pull friends back | Co-op goals, trading, gifting, friend join bonuses, shared plots | Trading scams; must respect chat/age rules |
| **Regular updates** | Content refresh, "what's new" | Predictable cadence (e.g. weekly), changelog in game | Shipping broken updates hurts D1 |
| **Offline progress / idle earnings** | Return to a reward | Cap it so it rewards return, not absence | — |
| **Quests (daily/weekly)** | Small goals, endowed progress | 3 dailies + 1 weekly; first one nearly done | Too many feel like homework |
| **Welcome-back gift** | Lowers the shame of returning | Gift after 3+ days away; recap "what's new" | Do not punish the absence |
| **Notifications** | External trigger (Hook model) | Opt-in, about *their* stuff ("your crops are ready") | Generic "come back!" spam gets muted |

## Evidence snippets

- **Duolingo**: learners reaching a 7-day streak were 2.4x more likely to continue the next day. Separating the streak from the daily goal gave +3.3% D14 retention. Allowing up to two equipped streak freezes gave +0.38% daily active learners. Retention is most fragile in the first 7 days. Duolingo reported about 1.5M DAUs with 365+ day streaks in its first shareholder letter (2021) and 52.7M DAUs in Q4 2025. A "10M+ users with year-long streaks" figure circulated in early 2026 from a conference talk (**unverified**).
- **Roblox 2025 hits**: Grow a Garden and Steal a Brainrot used recurring limited-time "Admin Abuse" events that created weekend spikes. Their "Admin War" pushed Roblox to a ~47.4M concurrent-user record in August 2025.
- **Mobile live ops (AppMagic)**: the average events per game rose from ~73/month to ~89/month through 2025, mostly aimed at session length and short-term retention. About 30% of titles ran dedicated Black Friday events.
- **Sensor Tower**: top-grossing live ops games layer recurring, feature and large-scale events (seasonal, PvP/PvE competitions, alliance championships, collections). But 78% of top-1000 live ops games still declined in revenue from 1H'24 to 1H'25, so events are necessary, not sufficient.
- **Duolingo, Q3 2026** (secondary summaries of the shareholder letter, checked 2026-11-28): **64.9M DAU** (+29% YoY from 50.5M), 153.1M MAU, 13.1M paid subscribers. DAU/MAU is therefore about **42%**, very high for a consumer app, and DAU growth accelerated through 2026 (21% → 23% → 29%). Streak-specific counts weren't in the summaries found.

## More research behind the mechanics

| Finding | Research (year) | Retention mechanic it supports |
|---|---|---|
| **Fresh start effect**: people start goals more often after temporal landmarks (new week, month, birthday, holiday). Gym visits rose after these dates | Dai, Milkman and Riis, *Management Science* (2014) | Welcome-back events on Mondays and the 1st of the month; "Season 2 starts today" resets |
| **Missing one day doesn't break a forming habit** | Lally, van Jaarsveld, Potts and Wardle, *European Journal of Social Psychology* (2010), 96 participants, median 66 days to automaticity | Grace days and freezes instead of resets |
| **Habits form over weeks to months, with huge spread** | Singh et al., *Healthcare* (2024): four studies with medians of 59–66 days and individual estimates from 4 to 335 days | Don't judge a return mechanic on week 1 alone; watch D8–28 |
| **People get many notifications and dismiss most** | Pielot, Church and de Oliveira, MobileHCI (2014): participants received about 63 notifications a day (from knowledge) | Your notification competes with dozens of others; it must be personal and rare |
| **Intrinsic motivation predicts long-term play better than rewards** | Ryan, Rigby and Przybylski (2006); Przybylski, Rigby and Ryan (2010) | Daily rewards bring people back; competence and relatedness keep them |
| **Recurring social commitments raise return rates** | Ducheneaut et al., "Alone together?" CHI (2006), World of Warcraft: many players played alongside others more than with them (from knowledge) | Shared spaces and co-op events help even without deep teamwork |
| **Overjustification risk** | Deci, Koestner and Ryan, meta-analysis, *Psychological Bulletin* (1999): expected, tangible rewards reduced intrinsic motivation for interesting tasks | Don't pay players to do the fun part; reward chores and returns, not play itself |

**What this means:** the mechanics in the toolkit are triggers and reasons, but they only work on top of a loop people enjoy. If D2–7 rises after you add a daily reward but D8–28 doesn't, you bought visits without building attachment.

## Roblox: how retention feeds discovery (June 2026 change)

- Recommended For You moved from a 7-day view to a **28-day** view of retention, with signals for **day 1, day 2–7 and day 8–28**.
- The old "qualified play-through rate" was split into separate signals for play-through, session quality and spend.
- Most important first: play-through rate, first-play bounce rate, play days per user, playtime per user. Then intentional co-play days, qualified play sessions, spend days and Robux spend.
- Signals are **per-user averages**, only for players who arrived **organically via Home recommendations**. Ad-acquired players are excluded even if they later return via Home. Playtime is capped at 60 min per user per game per day, so endless AFK farming does not help.
- Practical meaning: a strong D2–7 needs daily reasons to return; a strong D8–28 needs events, social ties and updates. Co-play days are a named signal, so make friends-together play rewarding.

Details: [[Discovery and the Algorithm]].

## Platform playbooks

### Roblox game

- Daily reward calendar (7 or 28 days), claimable from a HUD button that pulses when ready.
- Short timers: a 5–15 min restock or idle cap gives a reason to check back several times a day; a 24 h quest reset gives a reason tomorrow.
- Friend features: `SocialService:PromptGameInvite`, a friend join bonus, shared plots, co-op bosses. Respect age-based chat rules ([[Monetisation Policy, Safety and Age Rules]]).
- Experience notifications: Roblox lets experiences send opt-in notifications to players (Experience Notifications / Open Cloud user notifications). Ask for opt-in after a success moment, and only notify about the player's own state ("Your Legendary seed is ready"). Check current API names and limits before building (**changes fast**).
- Weekly event slot at a fixed time (e.g. Saturday), templated so it is cheap to run.

### Web app / SaaS

- Make the product better with use (investment): saved work, history, templates, team members.
- Weekly digest email that shows *their* value ("You finished 12 tasks"), not generic marketing.
- Re-engagement only for users who got value before; win-back offers sparingly.
- In-app "what's new" panel after updates, dismissible.

### Desktop utility (audio switcher, clipboard manager, screenshot tool)

- Retention means **still installed and still running**, so the levers are: start with Windows (opt-in), never crash, never annoy, do the job automatically.
- "Silent value" metrics: number of times a rule switched audio automatically, pastes from history, captures saved. Show a gentle monthly summary if users opt in ("Your rules switched audio 84 times this month").
- Updates: auto-update quietly, with a short changelog the user can open ([[Auto-Update Options]]).
- Never use daily rewards or streaks in a utility. It feels childish and erodes trust.

## Code: forgiving daily reward (Luau)

Not compiled or run. Pure logic module; store `lastClaimDay` and `streakDay` in the player's profile ([[DataStores, Session Locking and ProfileStore]]). Uses UTC day numbers so the reset is the same for everyone.

```lua
--!strict
local DailyReward = {}

local REWARDS = { 50, 75, 100, 150, 200, 300, 1000 } -- day 7 is the big prize
local GRACE_DAYS = 1 -- missing one day keeps the streak (built-in freeze)

local function utcDay(): number
	return math.floor(os.time() / 86400)
end

export type DailyState = { lastClaimDay: number, streakDay: number }

function DailyReward.canClaim(state: DailyState): boolean
	return utcDay() > state.lastClaimDay
end

function DailyReward.claim(state: DailyState): (number, DailyState)
	local today = utcDay()
	assert(today > state.lastClaimDay, "already claimed today")
	local gap = today - state.lastClaimDay
	local nextDay: number
	if state.lastClaimDay == 0 or gap > 1 + GRACE_DAYS then
		nextDay = 1 -- soft reset: back to day 1, nothing else is lost
	else
		nextDay = (state.streakDay % #REWARDS) + 1
	end
	local reward = REWARDS[nextDay]
	return reward, { lastClaimDay = today, streakDay = nextDay }
end

return DailyReward
```

Run `claim` on the server only, after a RemoteFunction request, and validate ([[Client-Server Architecture and Remote Security]]).

### Discord bot (community, levelling, economy)

- A Discord bot rides the server's own rhythm. The strongest retention lever is a **recurring server ritual** the bot runs: a daily question, a weekly game night, a monthly leaderboard reset, a seasonal event.
- `/daily` style claims are fine for economy bots, but use **UTC day numbers with a grace day**, reply ephemerally, and never ping members to claim.
- Leaderboards: reset **monthly** (or per season) so newcomers can compete; keep an all-time "hall of fame" separately.
- Reminders: opt-in per member, delivered in a channel or DM the member chose, max 1 per day, stop after 3 ignored.
- Owner-facing retention matters as much: a weekly summary to admins showing the bot's value keeps the bot installed ([[Discord Bot Features That Make a Great Bot]]).

## Code: forgiving `/daily` for a Discord bot (TypeScript, discord.js v14)

Not run — check before use. Same logic as the Luau module: UTC days, one grace day, soft reset. Storage is abstracted; use your database with a per-guild, per-user key ([[Discord Bot Architecture and Scaling]]).

```ts
import { ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from "discord.js";

const REWARDS = [50, 75, 100, 150, 200, 300, 1000];
const GRACE_DAYS = 1;
const utcDay = () => Math.floor(Date.now() / 86_400_000);

export interface DailyState { lastClaimDay: number; streakDay: number }
export interface DailyStore {
  get(guildId: string, userId: string): Promise<DailyState | null>;
  // Must be atomic (compare-and-set on lastClaimDay) so double-clicks can't claim twice.
  setIfUnchanged(guildId: string, userId: string, prev: DailyState | null, next: DailyState): Promise<boolean>;
  addCoins(guildId: string, userId: string, amount: number): Promise<void>;
}

export const data = new SlashCommandBuilder().setName("daily").setDescription("Claim your daily reward");

export async function execute(i: ChatInputCommandInteraction, store: DailyStore) {
  if (!i.guildId) return i.reply({ content: "Use this in a server.", flags: MessageFlags.Ephemeral });
  const today = utcDay();
  const prev = await store.get(i.guildId, i.user.id);

  if (prev && prev.lastClaimDay >= today) {
    const msToReset = (today + 1) * 86_400_000 - Date.now();
    const hours = Math.ceil(msToReset / 3_600_000);
    return i.reply({ content: `Already claimed. Next reward in about ${hours} h (00:00 UTC).`, flags: MessageFlags.Ephemeral });
  }

  const gap = prev ? today - prev.lastClaimDay : Infinity;
  const streakDay = !prev || gap > 1 + GRACE_DAYS ? 1 : (prev.streakDay % REWARDS.length) + 1;
  const next: DailyState = { lastClaimDay: today, streakDay };

  if (!(await store.setIfUnchanged(i.guildId, i.user.id, prev, next))) {
    return i.reply({ content: "That was already claimed a moment ago.", flags: MessageFlags.Ephemeral });
  }
  const reward = REWARDS[streakDay - 1];
  await store.addCoins(i.guildId, i.user.id, reward);

  const note = prev && gap === 2 ? " Your grace day kept the streak going." : "";
  return i.reply({
    content: `+${reward} coins (day ${streakDay} of ${REWARDS.length}).${note}`,
    flags: MessageFlags.Ephemeral,
  });
}
```

## Tuning numbers for common mechanics (starting values)

Rules of thumb from live games and apps; test against your own cohorts.

| Mechanic | Parameter | Starting value | Notes |
|---|---|---|---|
| Daily reward calendar | Length / big prize day | 7 days, day 7 worth ~3× day 6 | 28-day calendars suit established games; show the whole calendar |
| Grace | Missed days before soft reset | 1 (games), 1–2 freezes per week (habit apps) | Never reset collected items or currency |
| Restock / idle timer | Interval | 5–15 min for in-session checks; 1–4 h for "come back later today"; cap offline earnings at 8–12 h | Free to check; no paid "restock now" for minors |
| Daily quests | Count / time | 3 quests, 5–15 min total | First one nearly complete (endowed progress) |
| Weekly quests | Count / time | 1–3, 1–2 h total over the week | Reset Monday 00:00 UTC (fresh start) |
| Season / battle pass | Length / tiers | 4–8 weeks, 30–60 tiers; completable by a player active ~4 days a week | Free track must contain real rewards; show the finish date from day 1 |
| Weekly event | Duration / time | 30–60 min, same weekday and hour, plus a repeat slot for other time zones | Template it so running it costs under an hour |
| Welcome-back | Trigger / gift | After 3+ days away; gift spread over the next 3 logins | Pair with a "what's new" panel |
| Catch-up | Boost | 1.25–1.5× until the returner reaches ~50% of the median | Free; ends automatically |
| Push / experience notifications | Frequency | Games: ≤1 per day about the player's own state; apps: ≤1 per day; Roblox: ~1 per week | Stop after 3 ignored; respect quiet hours 21:00–08:00 local |

## Minors: what changes in 2026

Several regulators now treat some retention mechanics as risky for children. If minors may use the product:

- **EU:** the Commission's DSA Article 28 guidelines (July 2025) say features that contribute to excessive use, such as **streaks, autoplay and push notifications**, should be **off by default** for minors, and persuasive design aimed mainly at engagement should be removed. They are guidelines, but the Commission uses them to assess compliance by online platforms.
- **UK:** the ICO Children's Code nudge standard says not to use nudges that lead children to extend use or weaken privacy; Ofcom's children's codes under the Online Safety Act apply to user-to-user features since 2025-07-25.
- **US:** no federal ban on streaks; COPPA governs data for under-13s (amended rule compliance 2026-04-22), and several state laws on "addictive feeds" and design codes are in force or in litigation.
- **Platforms:** Roblox Kids/Select eligibility excludes reward-for-viewing media feeds; Discord now defaults all accounts to teen settings unless the user is age-assured as an adult.

**Practical pattern:** build every retention mechanic with a per-user switch and a default that depends on age group. For under-18s: streak display and reminders off by default, daily rewards claimable without notifications, no limited-time paid items.

## Second worked example: a weekly ritual for a community Discord bot

**Situation:** a hobby server (1,500 members) uses a levelling bot. Messages spike on launch week, then the server goes quiet; D30 member activity is 8%.

| Change | Mechanic | Detail |
|---|---|---|
| "Question of the day" at 18:00 server-local time | Daily trigger owned by the community | Bot posts one prompt from a mod-curated list; replies earn XP once per day |
| Friday game night | Weekly appointment | Bot opens a voice event and posts a sign-up button 24 h before; reminders only for those who clicked "Remind me" |
| Monthly leaderboard reset | Fresh start + fair competition | Top 3 get a cosmetic role for the next month; all-time hall of fame kept |
| Welcome-back | Lower the shame of returning | Members inactive 14+ days get a gentle ephemeral "Welcome back, here's what happened" summary on their next message, not a DM |
| Owner recap | Keep the bot installed | Weekly admin-only embed: active members, top threads, event turnout |

**Measures after 6 weeks:** members active on 2+ days a week (target +30%), game-night turnout, reminder opt-out rate (keep under 10%), and the server's D30 member activity (target 8% → 11%). If XP farming appears (one-word replies), cap XP per hour and reward replies with 20+ characters.

## Design rules

1. **Retention starts with the core loop**: Roblox's Discovery FAQ says to fix core gameplay first if retention is low.
2. **Reward returning, never punish leaving**: soft streaks, catch-up mechanics, welcome-back gifts.
3. **Give a reason for tomorrow** at the end of every session (timer finishing, quest reset, event start).
4. **Make it social**: co-play is an explicit long-term value signal Roblox measures.
5. **Cadence > size**: small regular updates beat rare huge ones for a small team.
6. **One reason per time scale**: something for in 10 minutes, tomorrow, and this weekend.
7. **Notifications about their stuff only**, opt-in, with a frequency cap.

## Measuring retention

- **Classic retention (Dn)**: % of a cohort active exactly on day n. **Rolling/unbounded**: % active on day n *or later*. Know which your tool shows.
- **Cohort charts** by install week, version, platform and source. One number alone is noise.
- **Stickiness** = DAU/MAU. ~20% is often quoted as good for consumer apps (**unverified**); PC games median 4–5% (GameAnalytics).
- **Feature retention**: D7 of users who claimed a daily reward vs those who did not (watch for selection bias; run an A/B test where you can).
- **Resurrection rate**: % of lapsed users who come back each week; welcome-back features should move this.
- Benchmarks: [[Engagement Metrics and Benchmarks]].

## Worked example

**Fixing a weak D8–28 in an example Roblox simulator with a returner event and a weekly rhythm.**

**Symptoms (organic players, 4-week average):** D1 15%, D2–7 11%, D8–28 3.5%. Players do the daily reward for a week, then drift off once they've filled the first zone's index.

**Diagnosis:** a strong first week (daily reward and timers work) but nothing for weeks 2–4. The index runs out, there's no event rhythm, and returning after a break feels pointless because friends are far ahead.

**Changes (two-week build):**

| Change | Mechanic | Window | Detail |
|---|---|---|---|
| Zone 2 index revealed at 70% of Zone 1 | Collection gaps (Ovsiankina) | D8–28 | Silhouettes of 12 new pets shown before the zone unlocks |
| Saturday event at 17:00 UTC, 30 min | Appointment + shared moment | D8–28 | Rotates between double-hatch luck (odds shown) and a co-op boss |
| Monday "fresh start" quests | Fresh start effect | D8–28 | New weekly quest board each Monday; first quest pre-filled 1/3 |
| Welcome back (3+ days away) | Lower the shame of returning | Resurrection | 3-step gift over the next 3 logins + "What's new" panel |
| Catch-up boost | Fairness for returners | Resurrection | 1.5× coins until the player reaches 50% of the server median rebirth count |
| Opt-in experience notification | External trigger about their stuff | D2–28 | "Your Saturday event starts in 1 hour", max 1 per week |

**Events to track:**

| Event | Property | Question |
|---|---|---|
| `index_zone2_preview_seen` | — | Did players notice the next goal? |
| `weekly_event_joined` | event type | Which template pulls more? |
| `weekly_quest_completed` | quest n | Are Monday quests too long? |
| `welcome_back_shown` | days away bucket (3–6, 7–13, 14+) | Who comes back? |
| `catchup_boost_ended` | sessions to reach 50% | Is the boost too strong? |
| `notification_opt_in` | prompt moment | Where do players accept? |

**Targets after 4 weeks:** D8–28 from 3.5% to 4.5–5%; resurrection (lapsed 7+ days who return in a week) up 1–2 points; event-day CCU 1.5× a normal Saturday. If D8–28 doesn't move but event CCU does, the event entertains people who were staying anyway; switch effort to the Zone 2 content.

**Kid-safety check:** event timers are announced, never reset; nothing paid is limited to the event window; the catch-up boost is free.

## What great looks like (retention system acceptance checklist)

- [ ] One written reason to return for each window (10 min, tomorrow, this weekend, next month)
- [ ] Every timer is real, server-authoritative and uses UTC day numbers (no client clock exploits)
- [ ] Missing a day, a week or an event never removes earned progress
- [ ] Returners get a welcome-back path and a free catch-up mechanic
- [ ] Notifications opt-in, about the user's own state, capped, and silenced after 3 ignored
- [ ] Age-dependent defaults: streaks and reminders off for minors where required
- [ ] Each mechanic has an event in analytics and a guardrail (opt-out rate, late-night play, complaints)
- [ ] Event calendar planned 8–12 weeks ahead, with a repeat slot for other time zones

## Common AI mistakes with retention mechanics

- **Adding every mechanic at once.** Ship one per window, measure, then add.
- **Using local device time for daily resets.** Players change the clock; use server UTC.
- **Hard streak resets** because they "raise urgency". They raise churn and complaints, and regulators cite them.
- **Pinging a whole Discord server** for daily claims or events. Use opt-in roles or "Remind me" buttons.
- **Limited-time paid items** to drive returns. Make limited items earnable, and keep paid items available.
- **Judging a mechanic on D2–7 alone.** Check D8–28; visits without attachment fade.

## Pitfalls

- **Daily rewards on a broken loop.** Fix: fix D1 first.
- **Harsh streak resets.** Fix: grace days, freezes, repair.
- **Every week is a must-attend event.** Fix: events are bonuses; nobody falls behind permanently for missing one.
- **Generic push spam.** Fix: personal, opt-in, capped (e.g. max 1/day).
- **FOMO aimed at kids.** Fix: soft timers, no paid-only limited items for under-13s, follow [[Dark Patterns and Ethical Monetization]].
- **Measuring retention including ad-acquired users only.** Fix: segment by source; Roblox discovery counts organic only.
- **Gamifying a utility.** Fix: reliability and automation are the retention features.

## Checklist

- [ ] D1 healthy before adding retention systems
- [ ] Daily reward with grace day + soft reset
- [ ] At least one 5–15 min timer and one 24 h reset
- [ ] Collection index with silhouettes
- [ ] Weekly event template + seasonal calendar for the next 3 months
- [ ] One social hook (co-op, trade, gift, invite bonus)
- [ ] Notifications opt-in, personal, capped
- [ ] Cohort retention dashboard by version and source
- [ ] Welcome-back flow for players away 3+ days, with a catch-up path
- [ ] One reason to return in each window (D1, D2–7, D8–28) written down

## FAQ

**Which one mechanic should I add first?**
If D1 is healthy, a forgiving daily reward plus a short timer. They're cheap and move D2–7. If D1 is weak, none of these; fix the first session ([[First-Time User Experience]]).

**Do daily rewards work in utilities?**
No. In a tray app or security tool, they feel childish. Reliability, automation and an optional monthly recap are the utility versions.

**How many notifications are too many?**
On Roblox, keep to about one a week about the player's own state or a scheduled event. For apps, at most one a day, and stop after a few ignored ones.

**Is FOMO always a dark pattern?**
No. Honest, announced limited-time events are fine. It becomes a dark pattern when timers are fake or reset, when paid items are only available for a moment, or when it's aimed at kids.

**What's resurrection rate and why track it?**
The share of lapsed users who come back in a period. Welcome-back events and catch-up boosts should move it; daily rewards mostly don't.

**How do I know if an event actually helped retention?**
Compare D8–28 and resurrection of cohorts who were active during the event week with a normal week, and look at whether players stayed after the event, not just CCU during it.

**Does Roblox count players I bring in with ads?**
Not for Recommended For You ranking signals. Measure ad cohorts separately.

**How fast do habits form?**
Weeks to months. Lally et al. (2010) found a median of 66 days, and a 2024 review found medians of 59–66 days with huge individual differences. Don't expect daily habits in a week ([[Habit and Streak Design]]).

**Are streaks illegal for children in the EU?**
Not illegal as such. The DSA Article 28 guidelines (July 2025) say platforms should switch features like streaks and push notifications off by default for minors; the Commission uses the guidelines to assess compliance. Build an age-based default and a per-user switch.

**How long should a season pass be?**
Four to eight weeks is common. Size it so a player active about four days a week can finish the free track, and show the end date from day one.

## Unverified / changes fast

- Tuning values in "Tuning numbers for common mechanics" are practitioner rules of thumb.
- discord.js v14 `MessageFlags.Ephemeral` usage reflects the API as known on 2026-12-01; check the current docs.
- Duolingo's 2026 year-long streak count is from secondary reporting.
- Roblox notification APIs and discovery signal details change; re-check the Creator Hub.
- DAU/MAU "good" thresholds vary by category; treat as rough.
- Duolingo Q3 2026 figures are from secondary summaries; the shareholder letter itself was not read.
- Pielot et al. (2014) notification count and Ducheneaut et al. (2006) findings are from knowledge.
- The worked example's targets are illustrative.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: *The Art of Game Design* (loops, lenses) and UX books.
- [[Talks, Courses and Channels Worth Your Time]]: GDC design talks and RDC talks on live ops and discovery.
- [[Architecture Case Studies - Games and Roblox]]: how live Roblox games structure events and data.
- Dai, H., Milkman, K. and Riis, J. (2014), "The Fresh Start Effect", *Management Science* 60(10): https://doi.org/10.1287/mnsc.2014.1901 (DOI from knowledge)
- Lally, P. et al. (2010), "How are habits formed", *European Journal of Social Psychology* 40(6): https://doi.org/10.1002/ejsp.674 (DOI from knowledge)
- Deci, E., Koestner, R. and Ryan, R. (1999), "A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation", *Psychological Bulletin* 125(6): https://doi.org/10.1037/0033-2909.125.6.627 (DOI from knowledge)
- Roblox Discovery FAQ: https://create.roblox.com/docs/discovery-faq

## Sources

- https://blog.duolingo.com/how-duolingo-streak-builds-habit (7-day streak 2.4x)
- https://blog.duolingo.com/improving-the-streak (streak vs goal split, freezes)
- https://blog.duolingo.com/duolingo-streak-research/
- https://www.lennysnewsletter.com/p/behind-the-product-duolingo-streaks
- https://investors.duolingo.com/static-files/68e16a0b-f189-4e37-b5ad-97a27a6dfca6 (shareholder letters; Q4 2025 DAU; checked 2026-11)
- https://about.roblox.com/newsroom/2026/06/optimizing-discovery-great-games-reach-millions-players-roblox (28-day retention signals)
- https://create.roblox.com/docs/production/promotion/discovery (signal list, organic-only, 60 min cap; checked 2026-11)
- https://create.roblox.com/docs/discovery-faq (fix core gameplay first)
- https://www.tubefilter.com/2025/08/25/roblox-grow-garden-steal-brainrot-admin-war-record/amp/
- https://www.pocketgamer.biz/robloxs-peak-concurrent-user-count-hits-record-474m-as-steal-a-brainrot-and-grow-a-garden-compete
- https://fortune.com/2025/07/30/roblox-video-game-grow-a-garden-viral-summer-hit/
- https://gamedevreports.substack.com/p/appmagic-mobile-live-ops-in-2025
- https://appmagic.rocks/blog/mechanicsfor2026
- https://sensortower.com/blog/top-grossing-mobile-games-live-ops-strategies-2025-report
- https://www.pocketgamer.biz/2026-live-ops-trends-templatisation-personalisation-and-ai
- https://naavik.co/digest/predicting-the-next-big-hits-on-roblox/
- https://investingnews.com/duolingo-reports-third-quarter-2026-results/ (Duolingo Q3 2026 DAU/MAU; checked 2026-11-28)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/ (Singh et al. 2024 habit review; checked 2026-11-28)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors (DSA Art. 28 guidelines: streaks, autoplay, push off by default for minors; checked 2026-12-01 via summaries, e.g. https://www.hunton.com/privacy-and-information-security-law/european-commission-issues-guidelines-on-the-protection-of-minors)
- https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally (Discord teen-by-default)

## Related

- [[Player & User Psychology MOC]]
- [[Habit and Streak Design]] · [[Core Loops, Progression and Rewards]] · [[Engagement Metrics and Benchmarks]]
- [[Discovery and the Algorithm]] · [[Retention Onboarding and Push]] · [[UI Patterns That Keep Users]]
- [[Dark Patterns and Ethical Monetization]] · [[Motivation Design Checklist for Apps and Games]]
- [[Accessibility as Motivation and Retention]] · [[Community and Moderation Psychology]] · [[Measuring Retention for Desktop Utilities]]
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Architecture and Scaling]] · [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[Churn, Lapsed Users and Win-back Psychology]] · [[Competition, Leaderboards and Social Comparison]] · [[Designing for Children and Teens - Developmental Psychology]]
- [[Notifications, Interruptions and Attention Psychology]] · [[Cooperation, Gifting and Social Play Psychology]] · [[Digital Wellbeing and Healthy Engagement Design]]
