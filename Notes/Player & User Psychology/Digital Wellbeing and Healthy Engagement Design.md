---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, wellbeing, healthy-engagement, problematic-use, stopping-cues, screen-time, minors]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How to design games and apps people enjoy without overuse: healthy vs problematic engagement (harmonious vs obsessive passion, WHO gaming disorder), the mechanics that remove stopping cues (infinite feeds, autoplay, endless timers), natural endpoints, session and daily-limit features, break reminders, late-night defaults, wellbeing metrics, and 2024–2026 platform and legal context (Roblox parental screen-time limits, Instagram Teen Accounts, EU DSA minors guidelines, China's minors' play-time rules), with a Luau break-reminder module, a TypeScript 'done for today' session design, wellbeing-metric SQL, and examples for a Roblox simulator and a short-video style web app."
use-when: ["designing session length, energy systems, feeds or autoplay", "adding screen-time, break-reminder or daily-limit features", "checking whether a retention mechanic crosses into compulsive design", "building for children or teens where time limits matter", "choosing metrics that reward healthy engagement instead of raw time spent"]
stack: [luau, roblox, typescript, react, sql]
level: intermediate
verified: 2026-12-01
---

# Digital Wellbeing and Healthy Engagement Design

> [!summary] TL;DR
> - **High engagement is not the same as harm, and time spent is not the same as value.** Research separates *harmonious* passion (play fits into life, linked to wellbeing) from *obsessive* passion (play feels compulsive, linked to conflict and worse wellbeing) (Vallerand). A small minority of players meet clinical criteria for gaming disorder (WHO ICD-11, code 6C51, in force 2022-01-01); most heavy players are fine.
> - **The design risk is removing stopping cues.** Infinite feeds, autoplay, "one more" timers that always end mid-task, and streak threats at midnight make stopping hard. Add **natural endpoints**: a finished daily set, a chapter end, a "you're all caught up" message.
> - **Give people control and information:** optional session timers, break reminders, daily limits, play-time summaries, and late-night quiet defaults. Platforms now ship these: Roblox lets linked parents set a **daily screen-time limit** (child is blocked for the rest of the day once reached, v); Instagram Teen Accounts mute notifications **10 PM–7 AM** and remind teens to leave after **60 minutes** a day (v).
> - **Law is moving toward wellbeing-by-default for minors:** EU DSA Art. 28 guidelines (2025) target autoplay, streaks and engagement pressure for minors; the UK Children's Code bans nudges that extend use; China limits online-game play for minors to 1 hour on Fridays, weekends and holidays (2021 rules, gk).
> - **Measure wellbeing, not only time:** share of late-night sessions, sessions over 3 hours, regret/"time well spent" survey answers, and whether limits are respected. Reward teams for good retention with healthy session shapes, not raw minutes.

## Use this note when

- You're designing session length, energy/stamina systems, feeds, autoplay or idle timers.
- You want break reminders, daily limits or play-time summaries.
- You're unsure whether a retention mechanic is "sticky" or "compulsive".
- Your audience includes children or teens.
- You're choosing north-star metrics and want to avoid optimising for harm.
- **Read instead:** dark patterns and monetisation ethics → [[Dark Patterns and Ethical Monetization]]; the law in detail → [[Dark Patterns and the Law - Regulation Tracker]]; children's development → [[Designing for Children and Teens - Developmental Psychology]]; metrics → [[Engagement Metrics and Benchmarks]] (healthy-engagement signals section); streaks → [[Habit and Streak Design]]; notifications → [[Notifications, Interruptions and Attention Psychology]]; developer burnout (your own wellbeing) → [[Focus, Time and Burnout for Part-Time Devs]].

---

## 1. What "healthy" means

### 1.1 Key research ideas

| Idea | What it says | Design meaning |
|---|---|---|
| **Harmonious vs obsessive passion** (Vallerand 2003; Przybylski et al. 2009 for games) | Same hours can be healthy or unhealthy depending on whether play feels freely chosen and fits with life | Support autonomy; don't punish stopping |
| **Need satisfaction vs need frustration** (SDT) | Games that satisfy competence/autonomy/relatedness are linked to wellbeing; play used to escape need frustration elsewhere is linked to problems | Design for real satisfaction, not compulsion |
| **Playtime and wellbeing telemetry studies** (Vuorre et al. 2022; Johannes et al. 2021) | Little to no average relationship between objectively measured playtime and wellbeing | Hours alone aren't the problem; motivation and context matter |
| **Gaming disorder** (WHO ICD-11, 6C51) | Impaired control, priority over other activities, continuing despite harm, usually ≥ 12 months | Affects a small minority; don't diagnose, but don't exploit vulnerability |
| **Problematic smartphone/social media use** | Associations with sleep loss and lower wellbeing, especially for some teens; causality debated | Sleep is the clearest lever: protect nights |
| **Stopping cues** (Alter, *Irresistible*, 2017; Schüll on slot machines) | Natural ends (chapter, episode, page) help people stop; removing them extends use | Keep or add endpoints |
| **Ludic loop** (Schüll, *Addiction by Design*, 2012) | Fast, repeated, uncertain rewards create a trance-like state | Slow down repeated random rewards; avoid near-misses |

Evidence note: research quality varies and effects are often small; many findings are correlational (gk). That is a reason for humility and user control, not for ignoring the issue.

### 1.2 Signs of healthy vs compulsive design

| Healthy | Compulsive |
|---|---|
| Clear endpoints ("All done for today") | Infinite feed or endless loop with no end state |
| Rewards that don't decay if you leave for a day | Timers that punish leaving (crops wither, base raided, streak gone) |
| Players stop when satisfied | Players stop when exhausted or interrupted |
| Notifications the user asked for | Notifications designed to pull people back at night |
| Random rewards with pity and no near-miss animations | Near-misses, variable ratios with no cap, sunk-cost loops |
| Social features that are optional | "Your team needs you" guilt at all hours |
| Spending is planned and transparent | Spending happens in hot moments after losses |

---

## 2. Mechanics that remove stopping cues (and safer versions)

| Mechanic | Why it extends use | Safer version |
|---|---|---|
| **Infinite scroll feeds** | No end point; variable reward per swipe | "You're all caught up" marker; daily digest view; pagination for minors |
| **Autoplay next video/round** | Default is to continue | Autoplay off for minors; countdown with clear "Stop" focus; ask after 3 autoplays |
| **Energy/stamina that refills** | Pulls you back on the refill schedule | Refill notifications opt-in; cap storage high enough for 1–2 sessions/day |
| **Timers that punish absence** | Fear of loss | Timers that pause or bank progress; no destruction while offline |
| **Streaks at midnight** | Loss aversion at night | Freezes, grace periods, reminders before 21:00 ([[Habit and Streak Design]]) |
| **Endless runs with instant restart** | "One more" | Session summary after N runs; optional break suggestion |
| **Mid-task cliffhanger timers** | Session ends with an unfinished task | End sessions on completed tasks; "save and quit" points |
| **Daily rewards with escalating values that reset** | Sunk cost | Non-resetting ladders; catch-up |
| **Limited-time events back to back** | Constant FOMO | Gaps between events; returning items |
| **Loss-chasing** (after losses, offers appear) | Hot-state spending | No offers right after losses; cool-down |

---

## 3. Features that give people control

| Feature | Example | Starting values |
|---|---|---|
| **Session timer (opt-in)** | Many games, YouTube "Remind me to take a break" (gk) | Choices: 30 / 60 / 90 min; gentle overlay, not a hard stop |
| **Break reminders** | Nintendo Switch parental controls, YouTube | Default off for adults, on for under-13s (e.g. every 60 min) |
| **Daily limit** | Roblox parental daily limit; Instagram teen 60-min reminder | Parent- or self-set; show remaining time |
| **Bedtime / quiet mode** | Instagram sleep mode 10 PM–7 AM for teens | Minors on by default; adults opt-in |
| **Play-time summary** | Weekly "You played 6 h this week" (console dashboards) | Weekly, neutral tone, compared with own past only |
| **Spending summary and limits** | Platform spend limits (Roblox parental spending limits) | Monthly cap options; history visible |
| **"Done for today" endpoint** | Wordle's one puzzle; daily quests | Make the daily set finishable in 10–20 min |
| **Pause / vacation mode** | Habit apps' streak freeze | Pauses timers and streaks |
| **Self-exclusion** | Monzo gambling block ([[Fintech and Personal Finance App Teardowns]]) | For gambling-like features: on instantly, off after 24–72 h |

### 3.1 Platform features (checked 2026-12-01)

- **Roblox:** parents with a linked account set a **daily screen-time limit** under Parental Controls → Screen time; once reached, the child can't use Roblox for the rest of the day; parents see weekly averages and top experiences; children can request more time, which emails the parent; teens 13+ can set their own limits (v: Roblox help "Managing Screen Time"; Roblox newsroom 2024-11 and 2025-04).
- **Instagram Teen Accounts:** sleep mode 10 PM–7 AM by default; reminder to leave after 60 minutes a day; under-16s need parental permission to loosen settings (v: Meta Family Center; about.fb.com 2024-09 and 2025 updates).
- **Consoles and OS:** Nintendo Switch Parental Controls, Xbox Family Settings, PlayStation Family, Apple Screen Time, Google Family Link and Digital Wellbeing (gk).
- **Your game/app on these platforms** should respect OS-level limits and never route around them (e.g. no "play in the web version" prompts to bypass a limit).

---

## 4. Wellbeing and minors (UK / EU / US / elsewhere)

| Region | Rule or guidance | Design effect |
|---|---|---|
| **EU** | DSA Art. 28 guidelines on protection of minors (2025): discourage engagement-pressure features for minors (streaks, autoplay, push), privacy and safety by default | Autoplay off, streak pressure off, notifications off by default for minors |
| **UK** | ICO Children's Code (2021): no nudge techniques to extend use or lower privacy; Ofcom children's codes under the Online Safety Act (from 2025-07-25) | Wellbeing-by-default for under-18s |
| **US** | State laws on minors' feeds and notifications (e.g. New York SAFE for Kids Act: no algorithmic feeds or overnight notifications for minors without parental consent, rules pending; California SB 976) (gk, **unverified** status); COPPA | Overnight notification limits; chronological feed options |
| **China** | 2021 NPPA rules: minors may play online games only 20:00–21:00 on Fridays, Saturdays, Sundays and public holidays; real-name verification (gk) | Hard limits for games published there |
| **Platforms** | Roblox parental controls; Apple/Google family controls | Respect and integrate |

See [[Dark Patterns and the Law - Regulation Tracker]] for dates and status.

---

## 5. Measuring healthy engagement

### 5.1 Metrics

| Metric | Why | Starting alert |
|---|---|---|
| Share of sessions starting 23:00–05:00 local (by age band) | Sleep is the clearest harm signal | Rising trend; any meaningful share for under-13s |
| Share of sessions > 3 hours | Marathon sessions | Rising trend after a feature launch |
| Days per week vs minutes per day | Many short visits on many days is usually healthier than binges | Shift toward binges |
| Spend after losses (within 2 min) | Loss-chasing | Any offer shown in that window |
| Limit adherence (sessions ending within 5 min of a set limit) | Whether your reminder works | Low adherence → reminder too weak |
| "Time well spent" survey (1–5) | User's own judgement | Average falling after a change |
| Regret signals (uninstall then reinstall, self-exclusion use) | Ambivalent users | Spikes |

The Engagement Metrics note has a broader "healthy-engagement signals" list ([[Engagement Metrics and Benchmarks]]).

### 5.2 SQL: session-shape dashboard (PostgreSQL)

Not run — check before use. Assumes a `sessions` table with `user_id`, `started_at` (timestamptz), `ended_at`, `user_tz` (IANA) and `age_band`.

```sql
-- Weekly wellbeing view by age band
with s as (
  select
    user_id, age_band,
    date_trunc('week', started_at) as week,
    extract(epoch from (ended_at - started_at)) / 60.0 as minutes,
    extract(hour from (started_at at time zone user_tz)) as local_hour
  from sessions
  where started_at >= now() - interval '8 weeks'
)
select
  week, age_band,
  count(*) as sessions,
  round(100.0 * avg(case when local_hour >= 23 or local_hour < 5 then 1 else 0 end), 1) as pct_late_night,
  round(100.0 * avg(case when minutes > 180 then 1 else 0 end), 2) as pct_over_3h,
  round(percentile_cont(0.5) within group (order by minutes)::numeric, 1) as median_minutes,
  round(percentile_cont(0.95) within group (order by minutes)::numeric, 1) as p95_minutes
from s
group by week, age_band
order by week, age_band;

-- Users with 3+ late-night sessions in the last 7 days (for opt-in wellbeing nudges, never for targeting offers)
select user_id, count(*) as late_sessions
from sessions
where started_at >= now() - interval '7 days'
  and extract(hour from (started_at at time zone user_tz)) between 0 and 4
group by user_id
having count(*) >= 3;
```

**Never use these signals to target offers.** Using vulnerability signals to sell is a dark pattern and a legal risk.

---

## 6. Code: Luau break reminder and session summary

Not run — check before use. Opt-in for most players; on by default for players under 13 if you know the age band (use Roblox's PolicyService and your own settings; Roblox does not give exact ages). The reminder pauses nothing; it shows a friendly overlay with a summary and a "Keep playing" button.

```lua
--!strict
-- ServerScriptService/BreakReminders.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ShowBreak = ReplicatedStorage.Remotes.ShowBreakReminder :: RemoteEvent
local SetPref = ReplicatedStorage.Remotes.SetBreakPreference :: RemoteEvent

local ALLOWED = { [0] = true, [30] = true, [60] = true, [90] = true } -- minutes; 0 = off
local DEFAULT_ADULT = 0
local DEFAULT_YOUNG = 60

type Session = { joinedAt: number, lastReminderAt: number, intervalMin: number, stats: { coins: number, stagesCleared: number } }
local sessions: { [Player]: Session } = {}

local function isYoungPlayer(player: Player): boolean
	-- Replace with your own age-band logic (e.g. settings chosen at first run, PolicyService flags).
	return player:GetAttribute("YoungMode") == true
end

Players.PlayerAdded:Connect(function(player)
	sessions[player] = {
		joinedAt = os.clock(),
		lastReminderAt = os.clock(),
		intervalMin = isYoungPlayer(player) and DEFAULT_YOUNG or DEFAULT_ADULT,
		stats = { coins = 0, stagesCleared = 0 },
	}
end)

Players.PlayerRemoving:Connect(function(player) sessions[player] = nil end)

SetPref.OnServerEvent:Connect(function(player, minutes: any)
	local s = sessions[player]
	if s and typeof(minutes) == "number" and ALLOWED[minutes] then
		s.intervalMin = minutes
		s.lastReminderAt = os.clock()
		-- persist to the player's settings profile here
	end
end)

-- Call from game systems so the summary is meaningful.
local BreakReminders = {}
function BreakReminders.addStat(player: Player, key: "coins" | "stagesCleared", amount: number)
	local s = sessions[player]
	if s then s.stats[key] += amount end
end

task.spawn(function()
	while true do
		task.wait(30)
		local now = os.clock()
		for player, s in sessions do
			if s.intervalMin > 0 and now - s.lastReminderAt >= s.intervalMin * 60 then
				s.lastReminderAt = now
				ShowBreak:FireClient(player, {
					minutesPlayed = math.floor((now - s.joinedAt) / 60),
					coins = s.stats.coins,
					stagesCleared = s.stats.stagesCleared,
					-- Client shows: "You've played 60 min and cleared 14 stages. Good time for a stretch?"
					-- Buttons: [Keep playing] [Change reminder]. No penalty, no guilt, no offer on this screen.
				})
			end
		end
	end
end)

return BreakReminders
```

Design rules for the overlay: neutral tone, no purchase offers, no "are you sure?" pressure, dismissible with one tap, readable at small sizes ([[Accessibility as Motivation and Retention]]).

---

## 7. Code: "done for today" daily set (TypeScript, React)

Not run — check before use. A finite daily set with a clear end state for a puzzle, learning or feed-style app.

```tsx
// DailySet.tsx
import { useMemo } from "react";

type Item = { id: string; done: boolean };
type Props = { items: Item[]; onOpen: (id: string) => void; onExtra?: () => void; extraAllowed: boolean };

export function DailySet({ items, onOpen, onExtra, extraAllowed }: Props) {
  const doneCount = useMemo(() => items.filter(i => i.done).length, [items]);
  const allDone = doneCount === items.length;

  if (allDone) {
    return (
      <section aria-live="polite" style={{ textAlign: "center", padding: 32 }}>
        <h2>All done for today</h2>
        <p>You finished {items.length} of {items.length}. New set tomorrow at 06:00.</p>
        {extraAllowed && onExtra && (
          // Extra content is clearly optional and visually secondary.
          <button onClick={onExtra} style={{ background: "transparent", border: "1px solid currentColor", padding: "8px 16px", borderRadius: 8 }}>
            Practise more (optional)
          </button>
        )}
      </section>
    );
  }

  return (
    <section>
      <h2>Today: {doneCount} / {items.length}</h2>
      <progress max={items.length} value={doneCount} aria-label="Daily progress" />
      <ul>
        {items.map(i => (
          <li key={i.id}>
            <button disabled={i.done} onClick={() => onOpen(i.id)}>{i.done ? "Done" : "Start"}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

Pair with a server rule: the daily set refreshes at a local morning time (06:00, not midnight, to remove the midnight pull), and "practise more" grants no streak credit or extra rewards beyond a small amount.

---

## 8. Feature wellbeing review (run before shipping any engagement feature)

Score each question 0 (no), 1 (partly), 2 (yes). Total ≥ 12 of 16: ship. 8–11: fix the weak answers first. Below 8: redesign.

| # | Question | Example of a 2 |
|---|---|---|
| 1 | Does the feature have a natural endpoint? | Daily set ends with "All done" |
| 2 | Can a user leave for a day with no loss? | Progress banked, timers paused |
| 3 | Are notifications tied to it opt-in and outside quiet hours? | Refill alerts opt-in, none 21:00–08:00 |
| 4 | Is randomness capped (pity) with no near-miss effects? | Pity at 50 pulls, plain reveal |
| 5 | Are offers kept away from losses and break screens? | No offer within 2 minutes of a loss |
| 6 | Do minors get quieter defaults? | Autoplay/streak pressure off for under-18s |
| 7 | Will we measure its effect on late-night and long sessions? | Dashboard tile added |
| 8 | Would we be comfortable describing exactly how it works in public? | Yes, in the patch notes |

### 8.1 Wellbeing statement template

Publish a short statement in your help centre or store page; it builds trust with parents and players.

> **How we design [Game/App] to be fun without taking over your day**
> - Daily content ends when you've done it; there's no penalty for taking days off.
> - Your progress keeps going while you're away (up to 8 hours of offline earnings).
> - We never send game notifications between 21:00 and 08:00 in your time zone.
> - Players in young mode get a friendly break reminder every 60 minutes (anyone can turn it on in Settings).
> - Random rewards show their odds and have a guaranteed drop after [N] tries. Nothing random is sold to players under 18.
> - Parents can use [platform] parental controls to set daily time and spending limits; we respect them.
> - Questions? [contact link]

Only publish what is true; regulators treat public promises as claims you can be held to.

---

## Decision guide

| If… | Do this |
|---|---|
| Median session is fine but p95 sessions are very long | Add opt-in session timers and end-of-run summaries; check for loops without endpoints |
| Late-night sessions rising among minors | Move resets to morning; quiet hours; break reminders on by default for young players |
| Feed or autoplay drives most time | Add "caught up" markers; autoplay off for minors; daily digest view |
| Energy refills drive night-time notifications | Make refill notifications opt-in; increase storage cap |
| Spending clusters after losses | Remove offers within a few minutes of losses |
| A feature boosts time but survey "time well spent" falls | Treat it as a regression; redesign or roll back |
| You publish in China or for under-18s in the EU/UK | Apply legal minimums first, then design above them |

---

## What great looks like

- [ ] Every core loop has a **natural endpoint** (daily set, run end, chapter, "caught up").
- [ ] **No punishment for leaving** (no destruction, no lost progress while offline).
- [ ] **Opt-in session timers and break reminders**, on by default for young players.
- [ ] **Quiet hours** for notifications; daily resets at a morning time.
- [ ] **No offers** after losses or in break/limit screens.
- [ ] **Play-time and spending summaries** available to users (and parents for minors).
- [ ] Respect for **platform limits** (Roblox, console, OS); never route around them.
- [ ] Wellbeing metrics on the team dashboard next to retention (late-night share, > 3 h share, "time well spent").
- [ ] Autoplay and streak pressure **off by default for minors**.
- [ ] A short public **wellbeing statement** (what you do and don't do).

---

## Worked example: a Roblox simulator with a late-night problem

**Situation.** A clicker-simulator's analytics show 18% of sessions from the "under 13 likely" segment start after 22:00 local; daily rewards reset at midnight local, and a "golden hour" event runs 00:00–01:00 server time.

**Changes.**
1. **Daily reset moved to 06:00 local** (computed from the client's reported time zone offset; fall back to UTC 06:00).
2. **Golden hour** scheduled twice at 17:00 and 19:00 in the main regions' local times ([[Localisation and Cultural Differences in Motivation]]); no midnight events.
3. **Break reminders** (section 6) on by default every 60 minutes for players in "young mode"; off by default for others but offered in settings.
4. **Offline earnings** so leaving never feels like losing; cap at 8 hours.
5. **Session summary** on leave: "Today: 2,300 coins, 3 new pets. See you tomorrow!"
6. **Dashboard**: late-night share and > 3 h share by segment, reviewed weekly next to D1/D7.

**Expected effects (to verify).** Late-night share falls; D7 holds or improves (healthier session shape often keeps players longer, gk). If D7 drops, check whether the change also removed a fun event rather than just moving it.

---

## Worked example 2: a short-video style web app (UGC clips)

**Situation.** A web app for game clips with an infinite vertical feed and autoplay. Average session is long, but the 30-day survey shows low "time well spent" scores and many users say they "lose track of time".

**Changes.**
1. **"You're caught up"** after the user has seen all new clips from people they follow; the algorithmic "For you" feed continues only after an explicit tap.
2. **Autoplay** continues within the feed but **pauses after 20 minutes** with a card: "You've watched 47 clips. Keep going / Take a break / Set a daily limit". Off by default for under-18s (EU/UK).
3. **Daily limit** setting with a gentle overlay when reached; teens' limit defaults to 60 minutes (mirrors Instagram's teen reminder, v).
4. **Notifications**: no "new trending clips" pushes after 21:00; teen accounts get none at night.
5. **Metrics**: "time well spent" survey monthly; sessions > 2 h share; returns per week.

**Expected effects (to verify).** Session length falls; weekly active days may rise; survey score rises. Measure with a holdout; if the business depends on very long sessions, treat that as a risk, not a goal.

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Optimising for total minutes | Rewards compulsion and late nights | Pair retention with wellbeing metrics |
| Midnight daily resets | Pulls players to stay up | Morning resets |
| Hard lockouts for adults | Paternalistic; users route around | Opt-in timers and reminders for adults |
| Offers on the break screen | Turns care into a sales trick | Break screens are offer-free |
| Diagnosing users ("You might be addicted") | Not your role; stigmatising | Neutral information and controls; link to help resources where relevant |
| Using late-night signals to target pushes | Exploits vulnerability | Use them only for wellbeing nudges |
| Infinite feed with no end marker | Removes stopping cues | "Caught up" and digest views |
| Ignoring platform parental controls | Undermines families' choices | Respect and mention them in settings |

## FAQ

**Is "playing a lot" bad?** Not by itself. Large telemetry studies find little link between hours and wellbeing on average; motivation and displacement of sleep, school or work matter more.

**Should adults get break reminders by default?** Usually opt-in for adults, default-on for young players. Some games offer it in first-run settings.

**Will wellbeing features hurt retention?** Sometimes session length falls; weekly retention and long-term trust often hold or improve (gk). Measure with holdouts.

**What about energy systems — are they healthy?** They create natural stopping points (good) but can pull people back on a schedule (bad if paired with night notifications and paid refills). Keep refills generous and notifications opt-in.

**Do I need these features for Roblox?** Roblox provides parental screen-time limits at platform level; in-experience reminders are optional but good practice for young audiences.

**Where do I point users who struggle?** Link to reputable help resources for your main regions in a help page (for example national health services or gaming-disorder support organisations), without diagnosing.

## Pitfalls

- Wellbeing features hidden deep in settings are wellbeing theatre; surface them in first-run settings.
- Reminders that interrupt critical moments (boss fights) annoy; trigger at natural breaks.
- Time-zone errors make "morning resets" happen at night for some users; test with several zones.
- Teams under pressure for DAU/minutes targets will erode these features; put wellbeing metrics in the same review.
- Copy that moralises ("Go outside!") feels patronising; keep it neutral.

## Unverified / changes fast

- Research citations (Vallerand 2003; Przybylski et al. 2009; Vuorre et al. 2022; Johannes et al. 2021; Schüll 2012; Alter 2017) are from general knowledge, not re-checked on 2026-12-01.
- WHO ICD-11 gaming disorder code and date, China's 2021 minors' rules, US state laws (New York SAFE for Kids Act, California SB 976) status: general knowledge, **unverified** here.
- Roblox screen-time and Instagram Teen Account details were checked via official pages on 2026-12-01; features change often.
- "Healthier session shape keeps players longer" is an industry belief, **unverified** with a primary study.

## Real-world references

- [[Consumer and Cool App Teardowns]] — Wordle and BeReal as endpoint-first designs.
- [[Gaming and Social App Teardowns]] — Wordle's one-a-day puzzle.
- [[Mobile Game Teardowns]] — energy systems and live-ops cadence.
- [[Platform Policies and Guidelines Directory]] — ICO, Ofcom, Roblox policy links.
- [[Reading List - Books for App and Game Developers]].

## Sources

- Roblox screen time: en.help.roblox.com "Managing Screen Time" (article 30428328969492); about.roblox.com/newsroom/2024/11/major-updates-to-our-safety-systems-and-parental-controls; corp.roblox.com/newsroom/2025/04/new-parental-controls-on-roblox (checked 2026-12-01).
- Instagram Teen Accounts: familycenter.meta.com/instagram-safety; about.fb.com/news/2024/09/instagram-teen-accounts; about.fb.com/news/2025/instagram-teen-accounts (checked 2026-12-01).
- EU DSA guidelines, UK codes: see [[Dark Patterns and the Law - Regulation Tracker]] sources.
- Research: general knowledge, not re-checked on 2026-12-01.

## Related

- [[Player & User Psychology MOC]] · [[Engagement Metrics and Benchmarks]] · [[Retention Mechanics That Work]] · [[Habit and Streak Design]]
- [[Dark Patterns and Ethical Monetization]] · [[Dark Patterns and the Law - Regulation Tracker]] · [[Designing for Children and Teens - Developmental Psychology]]
- [[Notifications, Interruptions and Attention Psychology]] · [[Difficulty, Flow and Frustration Design]] · [[Cooperation, Gifting and Social Play Psychology]]
