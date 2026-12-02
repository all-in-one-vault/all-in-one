---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, habits, streaks, retention]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How habits form (Lally, Wood, Fogg, the Hook model) and how to design forgiving daily or weekly streaks, freezes, repairs and reminder notifications, with lessons from Duolingo, Snapchat, GitHub and Apple Fitness, TypeScript and Luau streak code, metrics, and the ethical and legal line."
use-when: ["adding a streak or daily goal to an app or game", "deciding between daily and weekly streaks", "designing streak freezes or repair", "writing habit reminder notifications", "checking whether a streak feature pressures kids"]
stack: [typescript, luau, roblox, web, mobile]
level: intermediate
verified: 2026-11-28
---

# Habit and Streak Design

> [!summary] TL;DR
> - Habits form through **repetition in a stable context**, not willpower. Lally et al. (2010) found a median of about **66 days** to automaticity (range 18–254), and missing a single day did not ruin it. Design for "most days", not "every day".
> - A streak works through **loss aversion, identity and goal-gradient**, so it is powerful and can turn into anxiety. Always add **forgiveness**: grace days, freezes, repair windows, or weekly streaks.
> - Duolingo's tests: users with a 7-day streak were 2.4x more likely to come back the next day; splitting the streak from the daily goal gave +3.3% D14 retention; allowing two equipped freezes gave +0.38% DAU.
> - Count days in the **user's local time zone**, compute on the server, and handle DST, travel and clock tampering.
> - Use streaks for learning, fitness, creative practice and games. **Do not** put streaks in utilities (clipboard managers, screenshot tools, security apps); there, the habit is automatic and the reward is reliability.
> - Paid streak repair for kids, guilt messages and "lose everything" resets are the dark side. The EU DFA proposal would let adults switch off compulsive-use features.

## Use this note when

- You are adding a daily goal, streak, calendar or reminder.
- Users complain that the streak feels stressful, or churn after losing it.
- **Read instead:** broader return mechanics → [[Retention Mechanics That Work]]; push permission setup → [[Retention Onboarding and Push]]; the ethics line → [[Dark Patterns and Ethical Monetization]].

## How habits form

| Idea | Source | Design meaning |
|---|---|---|
| Automaticity grows with repetition in the same context; median ~66 days; one missed day had little effect | Lally, van Jaarsveld, Potts & Wardle (2010), *European Journal of Social Psychology* | Forgive misses; keep the cue stable (same time, same place in the UI) |
| Habits are cue → routine links that run with little thought | Wendy Wood, *Good Habits, Bad Habits* (2019) | Attach your action to an existing cue ("after you launch a game", "after breakfast") |
| B = MAP: behaviour needs motivation, ability and a prompt at the same moment; start tiny | BJ Fogg, *Tiny Habits* (2019) | Make the daily action take under a minute on bad days (one Duolingo lesson, one obby stage) |
| Trigger → action → variable reward → investment | Nir Eyal, *Hooked* (2014) | Move from external triggers (push) to internal ones (boredom, curiosity) |
| Implementation intentions ("If X, then I will Y") roughly double follow-through in many studies | Gollwitzer (1999) and later meta-analyses | Let users pick *when* they will do it during onboarding |

### Newer evidence (2006–2024)

| Finding | Source | Design meaning |
|---|---|---|
| A 2024 systematic review pooled 20 studies (2,601 adults). Four reported timings: **medians 59–66 days**, means 106–154 days, individual estimates **4 to 335 days**. Only about 23% of participants reached the studies' habit threshold. Morning habits and self-chosen habits tended to be stronger. The "21 days" figure traces back to Maltz's *Psycho-Cybernetics* (1960), not research | Singh, Murphy, Maher and Smith, "Time to Form a Habit", *Healthcare* 12(23):2488 (2024-12-09) | Judge a habit feature on D30–D60, not week 1. Let users choose the action and the time |
| Implementation intentions had a medium-to-large average effect on goal attainment (**d ≈ 0.65**, 94 studies) | Gollwitzer and Sheeran, *Advances in Experimental Social Psychology* 38 (2006) (from knowledge) | Ask "When will you practise?" during setup and use that time for the reminder |
| **Broken streaks reduce later engagement**: once a streak breaks, people are less likely to continue the behaviour than if it never existed, because the "on track" feeling is gone | Silverman and Barasch, *Journal of Consumer Research* (2023), "On or Off Track: How (Broken) Streaks Affect Consumer Decisions" (from knowledge) | The moment after a lost streak is the riskiest; show best streak, offer repair, and reframe ("12 of the last 14 days") |
| The **"what-the-hell" effect**: after breaking a rule, people abandon the goal entirely | Polivy and Herman, dieting research (1985 onward); Cochran and Tesser (1996) (from knowledge) | Soft resets and percentage-based framing stop one miss from becoming quitting |
| Context stability predicts habit strength more than motivation | Wood and Neal, *Psychological Review* (2007); Wood and Rünger, *Annual Review of Psychology* (2016) | Keep the cue in the same place (same button, same time, same trigger) |

## Why streaks work (and why they hurt)

- **Loss aversion**: losing a 40-day streak feels worse than gaining day 41 feels good (prospect theory, Kahneman & Tversky 1979). This is the main engine.
- **Sunk cost and endowment**: the longer it gets, the more it feels like a possession.
- **Identity**: "I'm a person who practises every day" (Duolingo leans on this with streak milestones and the "Streak Society").
- **Goal-gradient**: milestones (7, 30, 100, 365) make people speed up near them.
- **The dark side**: at long lengths, the streak can become the goal instead of the activity (overjustification), and losing it often causes people to quit altogether ("what-the-hell effect"). Users report anxiety and doing low-effort "streak-saving" actions.

## Case studies

| Product | What they did | Lesson |
|---|---|---|
| **Duolingo** | Streak, streak freezes (earned or bought with gems), streak repair, Friend Streaks (about a third of DAUs had one per its Q4 2024 letter), separated streak from XP goal, milestone celebrations | Forgiveness and social streaks raise retention; test every change |
| **Snapchat Snapstreaks** | Mutual daily snaps; streak shown with a fire emoji and an hourglass warning; a paid restore option was added later (**details unverified**) | Social streaks are very sticky and widely criticised for pressuring teens |
| **GitHub** | Removed the "longest streak" and "current streak" counters from profiles in 2016 | Public streak counters can push unhealthy work habits; a contribution graph without a counter is enough |
| **Apple Fitness rings** | watchOS 11 (2024) added pausing rings and different goals per day of the week | Rest days and flexible goals keep long-term users |
| **Wordle** | One puzzle per day, streak shown after you play, no notifications in the original | Scarcity of content (one per day) + a quiet streak can go viral without nagging |

## Streak design options

| Option | How it works | Best for |
|---|---|---|
| Daily streak | +1 per day with the action | Learning, short daily games |
| **Weekly streak** | +1 per week with N active days (e.g. 3 of 7) | Fitness, creative work, adults, web apps |
| Grace day | Miss one day, streak holds automatically | Everyone; cheapest forgiveness |
| Freeze item | Equip up to N; consumed on a missed day | Games and learning apps; can be earned |
| Repair window | Lost streak can be restored within 24–72 h by doing extra | Turns loss into a comeback moment |
| Weekend pass | Weekends don't count | Work/study tools |
| Soft reset | Streak resets but rewards tier only drops a step | Roblox daily rewards |
| Personal best | Show "best streak" so a reset isn't a total loss | All |

**Defaults that work for a small team:** daily streak + 1 automatic grace day + up to 2 earnable freezes + "best streak" shown. For adults in productivity apps, prefer weekly streaks.

## Notifications for habits

- Ask permission after the first success, with a reason ("Want a reminder at the time you picked?").
- Send at the **user's chosen or usual time**, not a global blast. Duolingo published a "sleeping, recovering" bandit algorithm for choosing reminder messages (Yancey & Settles, KDD 2020).
- Tone: encouraging, specific, short. "Your 12-day streak is waiting. 2 minutes keeps it going." Avoid guilt ("you made us sad") especially for kids, and avoid more than one reminder per day.
- Stop after inactivity: if a user ignores reminders for ~7 days, slow down, then stop. Duolingo's own research found re-engagement messages lose effect when sent too often (**exact figures unverified**).

## Platform playbooks

- **Roblox game**: daily reward calendar + "play days" streak with a grace day; reward the streak with cosmetics or titles rather than power, so missing a day doesn't make players weaker than friends. Check in via a HUD button, not a forced popup. Remember Roblox's D2–7 and D8–28 discovery signals reward real return, not streak-farming.
- **Web app (habit, learning, writing)**: weekly streak with a target the user picks (e.g. 3 sessions/week); calendar heatmap; email reminder at the chosen time; easy pause for holidays.
- **Desktop utility**: no streaks. If you want a habit cue, use the natural one (copy as usual → the history is there when you need it). Show an optional monthly "value recap" instead.
- **Security apps (2FA, password managers)**: no streaks; an issues list that shrinks as you fix problems (accounts without backup codes, weak passwords) is a competence loop, not a streak.
- **Discord bot**: an economy `/daily` streak can fit a community server if it forgives missed days and rewards only cosmetics; a moderation bot gets no streak.

## Code: streak with grace day and freezes (TypeScript)

Not compiled. Server-side; stores the user's IANA time zone and computes local dates with `Intl`. Pass the time zone saved at sign-up, not one sent by the client on each request.

```typescript
export interface StreakState {
  current: number;
  best: number;
  lastActiveDate: string | null; // "YYYY-MM-DD" in the user's time zone
  freezes: number;               // equipped freezes, max 2
}

const GRACE_DAYS = 1;
const MAX_FREEZES = 2;

function localDate(now: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z");
  return Math.round(ms / 86_400_000);
}

export function recordActivity(s: StreakState, now: Date, timeZone: string): StreakState {
  const today = localDate(now, timeZone);
  if (s.lastActiveDate === today) return s;           // already counted today
  if (s.lastActiveDate === null) {
    return { ...s, current: 1, best: Math.max(s.best, 1), lastActiveDate: today };
  }
  const gap = daysBetween(s.lastActiveDate, today);   // 1 = consecutive day
  if (gap < 1) return s;                               // clock went backwards; ignore
  const missed = gap - 1;
  let freezes = s.freezes;
  let current = s.current;
  const uncovered = Math.max(0, missed - GRACE_DAYS);
  if (uncovered === 0) {
    current += 1;
  } else if (uncovered <= freezes) {
    freezes -= uncovered;
    current += 1;
  } else {
    current = 1;                                       // soft reset; best is kept
  }
  return { current, best: Math.max(s.best, current), lastActiveDate: today, freezes };
}

export function awardFreeze(s: StreakState): StreakState {
  return { ...s, freezes: Math.min(MAX_FREEZES, s.freezes + 1) };
}
```

## Code: weekly streak (Luau)

Not compiled or run. Counts a week as kept if the player played on at least 3 distinct days of it (UTC weeks, starting Thursday because Unix day 0 was a Thursday; shift if you want Monday starts).

```lua
--!strict
local WeeklyStreak = {}
local DAYS_NEEDED = 3

export type State = { week: number, daysThisWeek: {[number]: boolean}, streak: number, best: number }

local function dayNumber(): number return math.floor(os.time() / 86400) end
local function weekNumber(day: number): number return math.floor(day / 7) end

local function countDays(days: {[number]: boolean}): number
	local n = 0
	for _ in days do n += 1 end
	return n
end

function WeeklyStreak.recordPlay(s: State): State
	local day = dayNumber()
	local week = weekNumber(day)
	if week ~= s.week then
		local keptLastWeek = countDays(s.daysThisWeek) >= DAYS_NEEDED
		local consecutive = week == s.week + 1
		-- streak survives only if the previous week was kept AND it was the week just before
		local streak = if keptLastWeek and consecutive then s.streak else 0
		s = { week = week, daysThisWeek = {}, streak = streak, best = s.best }
	end
	if not s.daysThisWeek[day] then
		s.daysThisWeek[day] = true
		if countDays(s.daysThisWeek) == DAYS_NEEDED then
			s.streak += 1
			s.best = math.max(s.best, s.streak)
		end
	end
	return s
end

return WeeklyStreak
```

## Edge cases the streak code must handle

| Case | What goes wrong | Handling |
|---|---|---|
| DST change (23- or 25-hour day) | Fixed 24-hour windows double-count or skip a day | Compare calendar dates in the user's IANA zone (as in the TypeScript code), never "now − 24 h" |
| Travel across time zones | Flying east can make "today" arrive early; flying west can repeat a date | Keep the zone saved in settings; let the user change it at most once a day; never trust a per-request client zone |
| Activity just after midnight | User finishes at 00:05 and loses "yesterday" | Optional 2–4 hour "late night" buffer: activity before 03:00 local counts for the previous day (Duolingo-style apps do something similar; exact rules **unverified**) |
| Clock tampering | Device clock moved forward to claim rewards | Server time only; reject backwards gaps |
| Offline activity | Mobile app logs a workout offline, syncs later | Record the local timestamp at the time of activity, validate it is within the last 48 h, then apply |
| Concurrent requests | Two devices count the same day twice | Make `recordActivity` idempotent per date and use a database compare-and-set |
| Account merge or restore | Two streak histories collide | Keep the larger `best`; recompute `current` from the union of active dates |

## Tests for the streak function (Vitest)

Not run — check before use. Tests the TypeScript `recordActivity` above.

```ts
import { describe, expect, it } from "vitest";
import { recordActivity, type StreakState } from "./streak";

const tz = "Europe/London";
const start: StreakState = { current: 0, best: 0, lastActiveDate: null, freezes: 0 };
const at = (iso: string) => new Date(iso);

describe("recordActivity", () => {
  it("starts a streak", () => {
    expect(recordActivity(start, at("2026-03-01T10:00:00Z"), tz).current).toBe(1);
  });
  it("counts consecutive days and ignores repeats on the same day", () => {
    let s = recordActivity(start, at("2026-03-01T10:00:00Z"), tz);
    s = recordActivity(s, at("2026-03-01T20:00:00Z"), tz);
    s = recordActivity(s, at("2026-03-02T09:00:00Z"), tz);
    expect(s.current).toBe(2);
  });
  it("uses the grace day for one missed day", () => {
    let s = recordActivity(start, at("2026-03-01T10:00:00Z"), tz);
    s = recordActivity(s, at("2026-03-03T10:00:00Z"), tz);
    expect(s.current).toBe(2);
  });
  it("uses a freeze for a second missed day, then soft-resets", () => {
    let s = { ...recordActivity(start, at("2026-03-01T10:00:00Z"), tz), freezes: 1 };
    s = recordActivity(s, at("2026-03-04T10:00:00Z"), tz); // 2 missed: grace + freeze
    expect([s.current, s.freezes]).toEqual([2, 0]);
    s = recordActivity(s, at("2026-03-08T10:00:00Z"), tz); // 3 missed, no freezes
    expect([s.current, s.best]).toEqual([1, 2]);
  });
  it("counts consecutive local days across the UK clock change (2026-03-29)", () => {
    let s = recordActivity(start, at("2026-03-28T12:00:00Z"), tz); // 28 Mar 12:00 GMT
    s = recordActivity(s, at("2026-03-29T12:00:00Z"), tz);         // 29 Mar 13:00 BST
    expect(s.current).toBe(2);
  });
  it("uses local dates, not UTC dates, near midnight after the change", () => {
    let s = recordActivity(start, at("2026-03-28T23:30:00Z"), tz); // 28 Mar 23:30 GMT
    s = recordActivity(s, at("2026-03-29T23:30:00Z"), tz);         // 30 Mar 00:30 BST: 29 Mar missed locally
    expect(s.current).toBe(2); // grace day covers the missed local day
  });
});
```

The second DST test shows why local dates matter: 23:30 UTC on 29 March is already 30 March in London, so 29 March was missed locally and the grace day applies. If your product uses a "late night buffer", change the expectation to match; DST bugs are a common source of streak complaints.

## Copy that keeps streaks kind

| Moment | Good | Bad (guilt, pressure) |
|---|---|---|
| Reminder | "2 minutes keeps your 12-day streak going." | "Don't let us down!" / "You'll lose everything!" |
| Grace day used | "You missed yesterday, and your grace day covered it." | "Close call! Next time you won't be so lucky." |
| Streak lost | "New streak started. Best: 23 days. You practised 19 of the last 21 days." | "Your streak is gone. Start from zero." |
| Repair offer | "Do 2 lessons in the next 48 hours to restore your streak." | "Restore now for 450 gems! Offer ends in 09:59." |
| Milestone | "30 days! That's about half the time habits usually take to settle." | "Only 1% of users get this far. Don't quit now." |
| Pause | "Streak paused until 6 January. Enjoy your break." | (no pause option) |

## Streaks and minors (2026)

- **EU:** the Commission's DSA Article 28 guidelines on protecting minors (July 2025) list streaks among features that contribute to excessive use and say they should be **off by default for minors** on online platforms, along with autoplay and push notifications. Guidelines are not law, but the Commission uses them to judge compliance.
- **UK:** the ICO Children's Code nudge standard says not to use nudges that lead children to extend use; a streak with guilt reminders is the classic example.
- **US:** no federal rule on streaks; several states' design codes and "addictive feed" laws touch notification timing for minors (many are in litigation; see [[Dark Patterns and the Law - Regulation Tracker]]).
- **Design response:** for under-18s, show progress as a calendar or "days this week" without loss framing, keep streak reminders off unless a parent or the user turns them on, and never sell repairs.

## Second worked example: a reading-habit browser extension

**Product:** a browser extension that helps users read one long article a day instead of skimming feeds. Adults; free with an optional supporter tier.

1. **Unit of habit:** "read for 10 minutes on one article" (active tab, scrolling, not idle). Opening the extension doesn't count.
2. **Streak type:** weekly, "4 of 7 days", because reading time depends on work and family. A daily streak would push low-value "streak-saving" reads.
3. **Cue:** the user picks a moment during setup ("with morning coffee", "lunch", "evening"); the extension shows a small toolbar badge at that time instead of a system notification. Implementation intention without push.
4. **Forgiveness:** a holiday pause up to 14 days; best week streak shown; "weeks kept: 9 of the last 10".
5. **Reward:** a monthly "reading recap" page (articles finished, total minutes, top sources). No points or badges.
6. **Privacy:** reading data stays local (`chrome.storage.local`); nothing about which pages were read leaves the device. Sync is opt-in and end-to-end encrypted, or absent.
7. **Measures (local, opt-in aggregate only):** weeks kept per active user, share of reads over 10 minutes, badge-click rate, uninstall rate in month 1. If badge clicks fall below ~10% for two weeks, the cue time is wrong; prompt the user to pick a new one.

## What great looks like (streak acceptance checklist)

- [ ] The counted action delivers real value and takes ≤ 1 minute on a bad day
- [ ] Grace, freeze or repair exists, and best streak is always visible
- [ ] Day boundaries use the user's saved zone (or UTC with a visible countdown on Roblox), computed on the server
- [ ] Edge cases above have tests, including a DST date
- [ ] Reminder copy passes the "kind copy" table; max 1 per day; stops after 3–7 ignored
- [ ] Off switch for streak display and reminders; off by default for minors
- [ ] Post-loss 7-day return and short streak-saving sessions are tracked

## Common AI mistakes with streaks

- **Computing days as `Math.floor(Date.now() / 86400000)` for a web app.** That is UTC; users in other zones lose streaks at odd hours. Use the saved zone (UTC is acceptable on Roblox with a visible countdown).
- **Resetting to zero with no grace.** It maximises churn after the first miss.
- **Streaks in every product.** Utilities, security tools and moderation bots don't need them.
- **Paid repair offers right after a loss**, especially to minors.
- **Counting "opened the app" as the streak action.** It rewards empty visits.

## Measuring streaks

| Metric | What it tells you |
|---|---|
| Streak length distribution | Where people drop (often days 2–3 and right after 7) |
| Post-loss churn | % of users inactive 7 days after losing a streak of 7+; high = resets are too harsh |
| Freeze usage rate | How often forgiveness saves a streak |
| D7 / D30 of streak users vs non-streak users | Effect size (A/B test, don't trust correlation) |
| Reminder opt-out and mute rate | Notification fatigue |
| "Streak-saving" low-effort sessions | Sessions under 30 s that only exist to keep the streak; high = the streak replaced the value |

## Worked example

**A "play days" streak for an example Roblox simulator, and why a clipboard-history tool gets no streak.**

**Simulator design:**
- **Streak unit:** a day counts when the player completes one collect-and-sell cycle (about 1 minute), not just joins. This stops AFK "streak-saving" joins and keeps the action meaningful but tiny (Fogg).
- **Day boundary:** UTC midnight on Roblox (players don't share a time zone with the server, and Roblox gives no reliable player time zone). Shown in the UI as "Resets in 5h 12m".
- **Forgiveness:** 1 automatic grace day + up to 2 freezes, earned (one per 7-day milestone), never sold to players flagged by `PolicyService` as restricted, and not sold at all in the first version.
- **Rewards:** titles and an aura colour at 7, 30 and 100 days. No power, so missing days never makes a player weaker than friends.
- **After a loss:** "Best streak: 23 days. You played 19 of the last 21 days." plus a 48-hour repair quest (play 2 sessions to restore). This targets the broken-streak drop-off from Silverman and Barasch (2023).

**Events to track:**

| Event | Properties | Healthy sign |
|---|---|---|
| `streak_day_counted` | streak length bucket | Distribution with a tail past 30 |
| `streak_grace_used` / `streak_freeze_used` | length at the time | Freezes save 20–40% of would-be losses |
| `streak_lost` | length bucket | — |
| `streak_repair_offered` / `_completed` | length bucket | 30%+ of offers completed |
| `post_loss_return_7d` | true/false | 60%+ of players who lost a 7+ streak return within 7 days |
| `short_streak_session` | seconds < 60 | Under 10% of sessions |

**Targets after 6 weeks:** D8–28 up 1 point vs the pre-streak cohort (A/B by server or by join date), post-loss 7-day return above 60%, short streak-saving sessions under 10%. If short sessions climb, the streak has replaced the fun; raise the counting action or drop the streak.

**Clipboard-tool contrast:** the habit is "copy as usual, paste from history when needed", and its cue is already there (needing something copied earlier). A streak would reward opening the app, which isn't the value. Instead:
- Make the history palette open instantly on one hotkey.
- Show a monthly, opt-in summary: "You pasted 140 items from history and used 12 pinned snippets in November."
- Track `history_paste` per active user per week as the habit metric.

## Pitfalls

- **Lose-everything resets.** Fix: grace day, freezes, repair, best-streak display.
- **Using UTC for users' days.** Fix: local time zone saved server-side; handle DST with a date library or `Intl`.
- **Trusting the client clock.** Fix: server time only; ignore backwards jumps.
- **Guilt-based copy.** Fix: encouraging, specific messages; cap at one per day.
- **Selling streak repair to kids.** Fix: earnable freezes only for minors; no paid repair prompts after a loss.
- **Streaks in utilities.** Fix: reliability and automation instead.
- **Public streak leaderboards that shame.** Fix: private by default; share only if the user chooses.

## Checklist

- [ ] Daily action takes under a minute on a bad day
- [ ] Grace day and at least one freeze or repair option
- [ ] Best streak shown alongside current streak
- [ ] Local-time-zone day boundaries, server-computed
- [ ] Reminders opt-in, at user's time, max 1/day, stop after inactivity
- [ ] No paid streak repair for minors; no guilt copy
- [ ] A way to pause (holidays) or switch off streak reminders entirely
- [ ] Post-loss churn tracked
- [ ] The action that counts for the streak delivers real value (not just "opened the app")
- [ ] A post-loss screen that shows the best streak and a repair path

## FAQ

**How long does it take to form a habit?**
About two months on average, with huge differences between people. Lally et al. (2010) found a median of 66 days; a 2024 review found medians of 59–66 days and individual estimates from 4 to 335 days. "21 days" is a myth.

**Daily or weekly streak?**
Daily for short daily content (a lesson, a puzzle, a quick game session). Weekly ("3 of 7 days") for adults, fitness, creative work and web apps, where daily pressure leads to burnout.

**Should I sell streak freezes?**
Earnable freezes are the safe default. Selling them to adults can be fine if the price is clear and nothing is lost permanently. Don't sell them to children or push them right after a loss.

**What time zone should a Roblox streak use?**
Usually UTC with a visible reset countdown, because Roblox doesn't give a reliable player time zone. For web apps, save the user's IANA time zone server-side.

**Do streaks belong in a utility such as a clipboard manager, audio switcher or 2FA app?**
No. The habit is triggered by the user's own life (copying text, launching a game, signing up on a site), and the reward is that it just works. A streak would reward opening the app, not the value.

**Users say the streak stresses them. What do I change first?**
Add a grace day, show the best streak, add a pause option, and soften reminder copy. If stress continues, switch to a weekly streak.

**Will the EU ban streaks?**
Not outright. Two things already point the same way: the Commission's DSA Article 28 guidelines (July 2025) say platforms should switch streaks, autoplay and push notifications **off by default for minors**, and the DFA proposal (adopted by the Commission 2026-11-11) reportedly lets adults turn off features designed to encourage compulsive use. Build an off switch and age-based defaults now.

**What's the best streak design for a browser extension or desktop-adjacent tool?**
If a habit genuinely fits (reading, focus time), use a weekly streak with a self-chosen cue and no system notifications; keep data local. For pure utilities, use no streak at all.

**How do I prove a streak helps retention?**
A/B test it (by join date or server). Comparing streak users with non-streak users only shows that engaged people keep streaks.

## Unverified / changes fast

- Snapchat's paid streak restore details and pricing change; not re-checked.
- Duolingo's newest streak features and 2026 streak counts are mostly from secondary sources.
- Whether the EU DFA's "compulsive use" switch will name streaks explicitly is not confirmed.
- Silverman and Barasch (2023), Gollwitzer and Sheeran (2006) and the what-the-hell effect citations are from knowledge.
- Worked example targets are illustrative.
- DSA Art. 28 guideline wording on streaks checked via secondary summaries (2026-12-01); the "late night buffer" practice in popular apps is unverified.
- The Vitest file was not run; DST expectations were worked out by hand (UK clocks changed on 2026-03-29).

## Real-world references

- [[Reading List - Books for App and Game Developers]]: UX and product books; pair with the habit books named below.
- [[Talks, Courses and Channels Worth Your Time]]: design talks on live games and retention.
- [[UI Patterns That Keep Users]]: UI patterns for streak and progress displays.
- Singh, B. et al. (2024), "Time to Form a Habit: A Systematic Review and Meta-Analysis of Health Behaviour Habit Formation and Its Determinants", *Healthcare* 12(23):2488: https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/
- Lally, P. et al. (2010), "How are habits formed", *European Journal of Social Psychology* 40(6): https://doi.org/10.1002/ejsp.674 (DOI from knowledge)
- Wood, W. (2019), *Good Habits, Bad Habits*; Fogg, B.J. (2019), *Tiny Habits*; Eyal, N. (2014), *Hooked*.
- Duolingo blog, "Improving the streak": https://blog.duolingo.com/improving-the-streak

## Sources

- https://blog.duolingo.com/how-duolingo-streak-builds-habit (7-day streak 2.4x)
- https://blog.duolingo.com/improving-the-streak (streak/goal split +3.3% D14, freezes +0.38% DAU)
- https://blog.duolingo.com/duolingo-streak-research/
- https://www.lennysnewsletter.com/p/behind-the-product-duolingo-streaks
- https://investors.duolingo.com/static-files/68e16a0b-f189-4e37-b5ad-97a27a6dfca6 (shareholder letters: Friend Streaks, 365-day streak counts; checked 2026-11)
- https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns (DFA compulsive-use opt-out; checked 2026-11)
- Lally et al. (2010), "How are habits formed: Modelling habit formation in the real world", *European Journal of Social Psychology* 40(6) (from knowledge)
- https://pubmed.ncbi.nlm.nih.gov/39685110/ (Singh et al. 2024 review; medians 59–66 days, range 4–335; checked 2026-11-28)
- Yancey & Settles (2020), "A Sleeping, Recovering Bandit Algorithm for Optimizing Recurring Notifications", KDD 2020 (from knowledge)
- GitHub blog, "Streaks are no more" (2016-05) (from knowledge)
- Apple watchOS 11 announcement (2024-06), pause rings and daily goals (from knowledge)
- https://www.hunton.com/privacy-and-information-security-law/european-commission-issues-guidelines-on-the-protection-of-minors (DSA Art. 28 guidelines summary: streaks, autoplay, push off by default for minors; checked 2026-12-01)

## Related

- [[Player & User Psychology MOC]]
- [[Retention Mechanics That Work]] · [[Core Loops, Progression and Rewards]] · [[Behavioural Science Cheat Sheet for Product Design]]
- [[Retention Onboarding and Push]] · [[Notifications Settings Logging and System Integration]]
- [[Dark Patterns and Ethical Monetization]] · [[Motivation Design Checklist for Apps and Games]]
- [[Notifications, Interruptions and Attention Psychology]] · [[Digital Wellbeing and Healthy Engagement Design]]
