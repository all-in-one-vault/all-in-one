---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, ftue, onboarding]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How to design the first 5 minutes of a Roblox game, web app or desktop utility so new users reach the fun or the value fast, with activation metrics, funnel logging code and the psychology behind it (cognitive load, endowed progress, peak-end)."
use-when: ["designing a tutorial or first session", "D1 retention is low", "defining an activation metric or aha moment", "adding onboarding funnel analytics", "deciding when to ask for sign-up, permissions or payment"]
stack: [roblox, luau, typescript, web, desktop]
level: intermediate
verified: 2026-11-28
---

# First-Time User Experience (FTUE)

> [!summary] TL;DR
> - The first 5 minutes decide **D1 retention**. Roblox judges FTUE by D1 and whether players hit your onboarding goals.
> - **Fun or value first, teaching second, menus and payment last.** Core action in under ~10 s, first reward in under ~30 s (rules of thumb).
> - Teach **in context** (when the player meets a feature) and **adaptively** (hints only when stuck). Never a wall of text.
> - Define an **activation event** (the action that predicts users staying) and measure the % of new users who reach it.
> - Log a **funnel** for every onboarding step; fix the single biggest drop, ship, re-measure.
> - Performance is part of FTUE: a stutter or a long load on a cheap phone or old PC loses the user before the tutorial starts.

## Use this note when

- You are building the first session of any game or app.
- D1 is below your benchmark ([[Engagement Metrics and Benchmarks]]).
- You need to decide when to ask for an account, notifications or money.
- **Read instead:** UI patterns for onboarding screens → [[Onboarding Patterns That Work]] and [[Game Menus Inventory Shop and Onboarding]]; push permission flows → [[Retention Onboarding and Push]]; paywall timing → [[Paywalls and Upgrade Prompts in Desktop Apps]].

## The psychology of a first session

- **Limited attention and working memory.** New users can hold only a few new things at once (Miller's "7±2" is the famous number; Cowan 2001 argues closer to 4 chunks). One new concept at a time.
- **First impressions form fast.** Lindgaard et al. (2006) found people judge a web page's visual appeal in about 50 ms, and those snap judgments stick. Your thumbnail, loading screen and first frame matter.
- **Endowed progress.** A setup checklist that starts partly done ("2 of 5 complete") gets finished more often. See [[Behavioural Science Cheat Sheet for Product Design]].
- **Peak-end rule** (Kahneman et al. 1993): people remember an experience by its best moment and its end. End session 1 on a high: a rare reward, a level-up, a tease of what's next.
- **Competence first** (SDT): early wins build the belief "I can do this", which predicts staying. See [[Player Motivation Models]].
- **Cost before value feels like a toll.** Asking for sign-up, permissions or money before the user has seen value triggers loss aversion ("I'm giving something up for nothing yet").

## What tutorial research actually found

| Study | Finding | Design rule |
|---|---|---|
| Andersen et al., "The Impact of Tutorials on Games of Varying Complexity", CHI 2012 (three games, about 45,000 players, from knowledge) | Tutorials only measurably helped in the **most complex** game; in simpler games they had little effect on play time or progress. **Context-sensitive** help (shown when needed) worked better than up-front instructions, and letting players skip didn't hurt | Simple Roblox loops need almost no tutorial; complex systems (trading, crafting) need just-in-time help |
| Sweller, cognitive load theory (1988 onward) | Working memory is the bottleneck when learning; extraneous load (clutter, popups) competes with the actual lesson | Remove everything not needed in the first minute: HUD buttons, currencies, menus |
| Kalyuga, Ayres, Chandler and Sweller, "The Expertise Reversal Effect", *Educational Psychologist* (2003) | Guidance that helps novices can **hurt** experts, who find it redundant | Make tutorials skippable; detect veterans (saved data, alt accounts, fast inputs) and skip hints |
| Doherty and Thadani, IBM Systems Journal (1982) | Productivity rose sharply when system response was under about 400 ms | The first click must respond instantly; a 2-second hitch on the first action feels broken |
| Lindgaard et al. (2006) | Visual appeal judged in about 50 ms | Thumbnail, splash and first frame set expectations |
| Nunes and Drèze (2006) | Endowed progress raised completion (about 34% vs 19%) | Checklists that start partly done |

**The practical summary:** for a simple loop, show the target and let people play. For complex systems, teach at the moment of need. For everyone, cut load and respond instantly.

## Roblox's three FTUE principles (Creator Hub)

1. **Teach the essentials**: only what is needed to play the core loop.
2. **Get to the fun quickly**: players should see what is fun and different within the first few minutes.
3. **Leave them wanting more**: tease the next zone, pet or unlock before the session ends.

## Techniques that work

- **Contextual tutorials**: teach a feature when the player first meets it, not up front.
- **Timed/adaptive hints**: show a hint only if the player is stuck (e.g. no core action within 8–10 s), so fast players are not slowed.
- **Show, don't tell**: arrows, glowing paths (Beam objects on Roblox) and a highlighted next button beat text walls.
- **First reward in under ~30 s**: a coin, a pet or a level-up early sets the loop (rule of thumb, not a measured benchmark).
- **Drop into gameplay**: skip hub worlds, popups, shop offers and daily-reward modals on first join.
- **Social onboarding**: some Roblox devs report D1 rose after cutting a long tutorial and letting existing players guide newcomers (anecdotal).
- **Defer the store**: monetisation prompts in minute 1 feel predatory, especially to kids.
- **Progressive disclosure**: hide advanced settings and menus until they matter. Unlock HUD buttons one by one as features unlock.
- **Skippable for veterans**: returning players and alt accounts should be able to skip the tutorial.
- **Gradual engagement** (Luke Wroblewski's term): let people use the product before creating an account. Duolingo lets you take a lesson before signing up; many web tools let you try the editor first.

## Celia Hodent's brain-based UX (The Gamer's Brain)

- Every game is a learning experience: perception, attention and memory are limited.
- Cut cognitive load: one new concept at a time, consistent icons and colours, clear signifiers (what can I interact with?).
- Learning by doing beats reading. Spread teaching over time and reinforce it.
- Her GDC 2016 talk covered common onboarding pitfalls and UX best practice. Her later talks cover ethics, including addiction.

## Activation: the "aha moment"

**Activation** = a new user does the thing that predicts they will stay. Find it by comparing retained vs churned users' first-week actions.

Widely cited examples (from growth-team talks; treat exact numbers as folklore, **unverified**):
- Facebook: 7 friends in 10 days.
- Slack: a team sending about 2,000 messages.
- Twitter: following about 30 accounts.
- Dropbox: putting one file in the folder on one device.

Examples by product type:

| Product | Candidate activation event |
|---|---|
| Clipboard-history tray tool | 3 pastes from history on day one |
| Discord moderation bot | First automatic action logged in a real channel |
| Workout mobile app | First workout logged and a reminder time chosen |
| Web habit app | 3 check-ins in the first 7 days |
| Roblox simulator | First upgrade bought + first egg hatched in session 1 |
| Roblox obby | Stage 5 reached in session 1 |

**Time to value (TTV)** = time from first open to activation. Shorter is almost always better.

## Platform playbooks

### Roblox game

- Spawn players facing the core action, not a wall of shops. Short or no loading screen; use streaming so the spawn area loads first ([[Performance, Streaming and Mobile]]).
- First 10 s: one big glowing target ("click the coin pile"). First 30 s: a reward with sound and particles. First 2 min: first upgrade. First 5 min: tease the next zone or egg behind a visible gate.
- Hold daily rewards, codes UI, shop and Premium prompts until after the first upgrade (or session 2).
- Mobile first: big tap targets, no keyboard-only instructions ([[Game Input and Readability]]).
- Kid-safe by default: no chat-dependent tutorial (younger users may have chat off).

### Web app / SaaS

- Land on a working example or template, not an empty screen. Empty states should say what to do and offer one button.
- Ask only what personalises the product (role, goal); every extra field must change what the user sees.
- Use a 3–5 step checklist with the first step pre-ticked (endowed progress).
- Delay sign-up until there is something to save.

### Desktop utility (tray tool, screenshot tool, security app)

- First run: a small welcome window that does one thing ("Press Ctrl+Shift+S and drag over anything") with an instant visible result.
- Show users where the app lives (tray icon tooltip or a one-time notification "I'm here in the tray"), because tray apps disappear from view.
- Ask to start with Windows **after** value is shown, as a clear opt-in, not a pre-ticked box.
- Security apps (password managers, 2FA apps): import from the browser or the incumbent app in step 1; an empty list is the worst first screen ([[Accessibility and UX of Security Apps]]).

## Measure it: the onboarding funnel

Log a funnel event at each step (Roblox Analytics supports funnel events):

`Join → Spawned → First action → First reward → First upgrade → Tutorial done → Second session`

- Find the biggest drop and fix only that, then re-measure.
- Re-check the funnel after every update, since new features often add friction (Roblox's engagement docs say this explicitly).
- Watch performance too: Roblox's retention docs tie D1 to the core loop, the FTUE **and** performance (crash rate, frame rate).
- Segment by platform (phone vs PC vs console) and by acquisition source.

### Code: Roblox onboarding funnel (Luau)

Not compiled or run. Uses `AnalyticsService:LogOnboardingFunnelStepEvent`, which records each step once per player; check the current API page before shipping.

```lua
--!strict
-- ServerScriptService/OnboardingFunnel.server.lua
local AnalyticsService = game:GetService("AnalyticsService")
local Players = game:GetService("Players")

local STEPS = {
	"Spawned",        -- 1
	"FirstCollect",   -- 2
	"FirstReward",    -- 3
	"FirstUpgrade",   -- 4
	"FirstEgg",       -- 5
	"TutorialDone",   -- 6
}

local logged: {[number]: {[number]: boolean}} = {}

local function logStep(player: Player, step: number)
	local done = logged[player.UserId]
	if not done or done[step] then return end
	done[step] = true
	AnalyticsService:LogOnboardingFunnelStepEvent(player, step, STEPS[step])
end

Players.PlayerAdded:Connect(function(player)
	logged[player.UserId] = {}
	player.CharacterAdded:Once(function()
		logStep(player, 1)
	end)
end)

Players.PlayerRemoving:Connect(function(player)
	logged[player.UserId] = nil
end)

return { logStep = logStep }
```

Call `logStep(player, 2)` and so on from your collect/reward/upgrade code. Only log onboarding for new players (check a saved `tutorialDone` flag).

### Code: web app activation tracking (TypeScript)

Not compiled. Generic `track()` stands in for PostHog, Amplitude or your own endpoint ([[Analytics Crash Reporting and Experiments]]).

```typescript
type OnboardingStep = "signed_up" | "template_opened" | "first_item_created" | "invited_teammate" | "activated";

const firstSeen = new Set<OnboardingStep>();

export function trackOnboarding(step: OnboardingStep, props: Record<string, unknown> = {}) {
  if (firstSeen.has(step)) return;          // log each step once per session
  firstSeen.add(step);
  track(`onboarding_${step}`, { ...props, ts: Date.now() });
}

// Activation rule example: 3 items created within 7 days of sign-up
export function checkActivation(itemsCreated: number, daysSinceSignup: number) {
  if (itemsCreated >= 3 && daysSinceSignup <= 7) trackOnboarding("activated");
}

declare function track(event: string, props: Record<string, unknown>): void;
```

## Apps (non-game)

- Users expect value quickly. Vendor data says most first-time drop-off happens in the first days (figures vary a lot, so treat as **unverified**).
- Adapty's State of Onboarding 2026 claims longer, well-designed flows can earn more per open. Length is fine if every screen adds value or personalisation. See [[App User Preferences and Reviews]].
- Ask for permissions (notifications, tracking) in context, after showing value, with a pre-prompt that explains the benefit.

## Benchmarks to aim for

| Metric | Reference point |
|---|---|
| Roblox D1 | Median 10.3%, top 1% 22.2% (GameAnalytics, Aug 2025–Jul 2026) |
| Mobile game D1 | Median ~22%, top 25% ~30% (GameAnalytics 2026 report) |
| Tutorial completion | No reliable public benchmark; track your own trend |
| Activation rate (SaaS) | Often quoted around 30–40% in growth blogs (**unverified**) |

## Decision guide

| If… | Then… |
|---|---|
| Big drop between join and first action | Spawn closer to the action, add one glowing target, cut loading time |
| Drop at the tutorial step | Make it contextual and skippable; cut text by half |
| Good session 1, weak session 2 | Add a "reason for tomorrow" at the end of session 1 (timer, daily, tease) |
| Sign-up wall loses users | Move sign-up after the first saved result |
| Mobile funnel worse than PC | Check tap targets, frame rate and text size on a cheap phone |

## Worked example

**The first 10 minutes of an example Discord moderation bot (invite + slash-command setup), step by step.**

The activation event is "the bot's first automatic action logged in a real channel within 3 days of the invite". The worst first experience is a bot that joins silently and does nothing visible, so setup and a safe test come first.

| # | Step | Admin does | Time target | Funnel event | Psychology |
|---|---|---|---|---|---|
| 1 | Invite page | Clicks "Add to server" (one button; "See what it does" as a text link) | < 30 s | `ftue_invite_clicked` | One choice, low load |
| 2 | Permissions | Reviews a short permission list with one line of why for each; no Administrator request | < 30 s | `ftue_bot_joined` | Trust: asks only for what it needs |
| 3 | `/setup` | Runs the command the bot suggests in its welcome message; picks or creates a `#mod-log` channel | < 45 s | `ftue_setup_started`, `ftue_log_channel_set` | Endowed progress: checklist shows 1 of 4 done |
| 4 | Template | Picks "Gaming community", "Study server" or "Creator fan server"; a preview lists the 5 rules it turns on | < 60 s | `ftue_template_chosen` (template id) | Smart defaults, editable later |
| 5 | Safe test | Posts the bot's sample fake scam link in a temporary private `#bot-test` channel and watches it get removed and logged | < 60 s | `ftue_test_passed` | The "aha" in a safe place |
| 6 | Done | "5 rules on. Every action is logged in #mod-log and can be undone." Tip: "Add your own rules from the dashboard later" | — | `ftue_complete` | Peak-end: success, not upsell |

**Total time-to-value target:** under 5 minutes from invite to the safe test.

**What's deliberately missing in session 1:** premium upsell, dashboard sign-in, DMs to server members, a "server health score".

**Funnel targets to test (own baselines):** invite → bot joined 85%+; joined → setup started 70%+; setup → test passed 50%+; first real automatic action within 3 days 50%+ of servers.

**Fix order if numbers are low:**
- Drop at step 2: the permission list looks too broad. Remove anything not needed for v1 and say why each remaining one is there.
- Drop at step 3: admins can't find or run `/setup` (commands not yet synced, or they lack Manage Server). Log `setup_error` with a reason code and post a clearer welcome message.
- Drop at step 5: the test channel is confusing. Create it automatically, explain it in one line, and delete it afterwards.

**Veteran path (expertise reversal):** if the admin pastes a config share code from another server, skip steps 4–5 and go straight to "Imported 9 rules from your other server."

Related build notes: [[Discord Bots Build Guide]], [[Template - Discord Bot]], [[Community and Moderation Psychology]].

## What great looks like: the first-session script

Write the first session as a timed script before building it. Each beat has a target time, a single thing the user learns or feels, and a funnel event. These are rules of thumb to test, not measured standards.

| Time | Game (Roblox / mobile) | Web app | Desktop utility | Discord bot (admin) |
|---|---|---|---|---|
| 0–3 s | Spawn facing the action; first frame readable; no popup | Landing on a working template | Welcome window with one action | Bot posts a short welcome with one command |
| 3–10 s | First input produces a visible, audible response (< 100 ms) | First click edits something real | Hotkey or button produces a result | `/setup` starts with a pre-filled checklist |
| 10–30 s | First reward lands (coin burst, pet, level) | First saved result | Visible before/after | First rule enabled |
| 30–120 s | First upgrade or choice; one new concept | Activation step 2 (share, schedule, import) | Ask about auto-start after value | Safe test passes ("aha") |
| 2–5 min | Tease next zone/egg behind a visible gate | Checklist 3/5; sign-up to save | Tray location explained | Done screen; log channel shows the test |
| End of session 1 | Peak moment + reason for tomorrow (timer, daily, tease) | "Come back to see your report on Monday" | Nothing; it works silently | Weekly summary opt-in offered |

Pass criteria an AI can verify in a playtest recording or funnel: 90%+ reach the first input, 80%+ reach the first reward, no modal before the first reward, median time to first reward under 30 s (games) or first result under 2 min (apps), and no step loses more than 20% of users.

## Code: adaptive "stuck" hint (Luau)

Not run — check before use. Shows a hint only when a new player hasn't done the core action for 8 seconds, so fast players never see it (expertise reversal).

```lua
--!strict
-- StarterPlayerScripts/StuckHint.client.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local coreActionDone = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("CoreActionDone") :: RemoteEvent
local STUCK_SECONDS = 8

local lastActionAt = os.clock()
local hintShown = false

coreActionDone.OnClientEvent:Connect(function()
	lastActionAt = os.clock()
	if hintShown then
		hintShown = false
		-- hide your hint UI here (fade out over 0.2 s)
	end
end)

task.spawn(function()
	while player.Parent do
		task.wait(1)
		if not hintShown and os.clock() - lastActionAt >= STUCK_SECONDS then
			hintShown = true
			-- show a Beam or arrow from the character to the nearest target, plus 3–5 words of text
		end
	end
end)
```

Only run this for players without a saved `tutorialDone` flag, and log `hint_shown` so you can see which step confuses people.

## Onboarding when children may be the user

- **Age screens must be neutral** (UK ICO Children's Code and US FTC COPPA guidance): don't pre-fill an adult birth year, don't hint at the "right" answer, and don't let a child retry instantly with a new age.
- **High-privacy defaults for under-18s:** location off, profiling off, public profile off (ICO standard on default settings; EU DSA Art. 28 guidelines).
- **No engagement nudges at onboarding for minors:** don't ask a child to turn on notifications or start a streak in session 1; the DSA Art. 28 guidelines expect streaks and push notifications off by default for minors.
- **Under 13 in the US:** collecting personal data (including persistent identifiers for ads) needs verifiable parental consent under COPPA; the amended rule's compliance date was 2026-04-22.
- **On Roblox and Discord,** the platform handles age checks: design onboarding that works with chat off (Roblox) and with teen-default settings (Discord).

## Second worked example: a mobile workout app's first 3 minutes

**Activation event:** first workout logged **and** a reminder time chosen within 48 hours.

| # | Screen | User does | Target | Event |
|---|---|---|---|---|
| 1 | Goal picker (3 big cards) | Picks "Get stronger" | < 10 s | `ob_goal_picked` |
| 2 | Level picker | "Beginner / some experience / regular" | < 10 s | `ob_level_picked` |
| 3 | First workout preview | Sees a 7-minute plan, taps Start | < 20 s | `ob_workout_started` |
| 4 | Workout | Follows 3 moves with a timer and big Next button | 7 min | `ob_workout_completed` |
| 5 | Success | Confetti, "Workout 1 of your week done" (1/3 ring filled) | — | `ob_success_seen` |
| 6 | Reminder pre-prompt | "When do you usually have 10 minutes? Morning / lunch / evening" → then OS notification dialog | < 15 s | `ob_reminder_time_set`, `push_permission_result` |
| 7 | Account | "Save your progress" with Apple / Google / email | Optional | `ob_account_created` |
| 8 | Paywall | Shown after step 7, with a visible close button and the trial end date | Optional | `paywall_viewed`, `trial_started` |

Why this order: value (a finished workout) comes before every ask; the reminder is an implementation intention chosen by the user; the paywall is honest about the trial date (see [[Dark Patterns and the Law - Regulation Tracker]]). Targets to test: 60%+ finish the first workout, 50%+ set a reminder time, push opt-in above your platform baseline.

## Common AI mistakes in FTUE design

- **Writing a 10-step tutorial up front.** Simple loops need a target and a reward, not instructions.
- **Asking for notifications, ATT or sign-up on first launch.** Ask after value, in context.
- **Daily reward and shop popups on first join** because "they increase engagement". They hide the core action.
- **Skipping the funnel.** Without step events, you can't find the drop.
- **Testing only on a fast PC.** Most new Roblox and mobile users are on phones; test on a low-end Android.
- **Forgetting returning players.** Saved data or a share code should skip the tutorial.

## Pitfalls

- **Front-loaded tutorial.** Fix: teach each mechanic when it first appears.
- **Popup storm on first join** (daily reward + codes + shop + Premium). Fix: zero popups in session 1 until the first upgrade.
- **Empty states.** Fix: templates, sample data or an import button.
- **Asking for notifications on launch.** Fix: ask after a success, with a reason.
- **Measuring only tutorial completion.** Fix: measure activation and D1; a completed tutorial is not a retained player.
- **Changing many things at once.** Fix: one fix per iteration so you know what worked.

## Checklist

- [ ] Core action reachable in under 10 s from spawn/launch
- [ ] First reward or visible result in under 30 s
- [ ] No shop/paywall/daily popup before the first upgrade or first saved result
- [ ] Tutorial is contextual, adaptive and skippable
- [ ] Activation event defined and tracked
- [ ] Funnel events for every step, segmented by platform
- [ ] Session 1 ends on a peak plus a tease for tomorrow
- [ ] Tested on a low-end phone and an old PC
- [ ] Veteran or restore path skips the tutorial
- [ ] First action responds in under ~400 ms

## FAQ

**How long should a Roblox tutorial be?**
For a simple collect-and-upgrade loop, barely any: a glowing target and a reward. Research on tutorials (Andersen et al., 2012) found they mainly help in complex games, so save teaching for trading, crafting or combat.

**Should I force sign-up before use in a web app?**
No. Let people do something worth saving first (gradual engagement), then ask for an account to save it.

**When should a desktop utility ask to start with Windows?**
After it has shown value, for example after the third automatic profile apply. Never as a pre-ticked installer box.

**What if my activation event is unclear?**
Compare the first-week actions of retained vs churned users and pick the action with the biggest gap that the user controls. Re-check it every few months.

**Is a long onboarding flow ever OK?**
Yes, if every screen personalises the product or shows value. Length isn't the problem; screens that ask without giving are.

**How do I make onboarding work for kids who can't read well?**
Show, don't tell: arrows, Beams, icons and short voice or sound cues. Keep text to a few words and test with the target age ([[Accessibility as Motivation and Retention]]).

**Should the daily reward show on the first join?**
No. Hold it until after the first upgrade or the second session. A popup before any fun is a distraction, and on Roblox it often hides the core action.

**How do I know a FTUE change worked?**
Compare D1 and funnel step rates for new players before and after, with enough players to see a real difference ([[Engagement Metrics and Benchmarks]]).

**How should a mobile app ask for notification permission?**
After the first success, with a pre-prompt that lets the user pick the time ("Morning / lunch / evening"), then the OS dialog. Never on first launch; a declined OS dialog is hard to recover.

**What changes if the users might be children?**
Neutral age screens, high-privacy defaults, no streak or notification prompts in session 1, and parental consent before collecting data from US under-13s. See the section above and [[Dark Patterns and the Law - Regulation Tracker]].

## Unverified / changes fast

- First-session script timings are practitioner rules of thumb.
- Children's onboarding rules summarised from the ICO Children's Code, FTC COPPA guidance and EU DSA Art. 28 guidelines (checked via secondary summaries 2026-12-01).
- Classic activation numbers (Facebook 7 friends, Slack 2,000 messages) are widely repeated but not from primary sources.
- `AnalyticsService` funnel APIs and dashboards on Roblox get updated; check the Creator Hub page before shipping.
- Adapty's onboarding findings are vendor research without a visible method.
- Andersen et al. (2012) sample size and Kalyuga et al. (2003) are cited from knowledge.
- The Discord bot funnel targets are suggestions, not benchmarks.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: *Don't Make Me Think*, *The Design of Everyday Things* and *Laws of UX*.
- [[Screen Blueprints - Common App and Web Screens]]: layouts for welcome, setup checklist and empty-state screens.
- [[Talks, Courses and Channels Worth Your Time]]: GDC design talks (including onboarding and level design).
- Hodent, C. (2017), *The Gamer's Brain: How Neuroscience and UX Can Impact Video Game Design*, CRC Press.
- Andersen, E. et al. (2012), "The Impact of Tutorials on Games of Varying Complexity", CHI 2012: https://doi.org/10.1145/2207676.2207687 (DOI from knowledge)
- Roblox Creator Hub, onboarding: https://create.roblox.com/docs/production/game-design/onboarding
- NIST SP 800-63B (password guidance): https://pages.nist.gov/800-63-4/sp800-63b.html (URL from knowledge)

## Sources

- https://create.roblox.com/docs/production/game-design/onboarding (three FTUE principles)
- https://create.roblox.com/docs/en-us/production/game-design/onboarding-techniques (contextual and adaptive tutorials)
- https://create.roblox.com/docs/production/analytics/engagement (re-check funnels after updates)
- https://create.roblox.com/docs/production/analytics/retention (D1 tied to core loop, FTUE, performance)
- https://create.roblox.com/docs/get-started/strategies
- https://devforum.roblox.com/t/3064458 (Improving onboarding through funnel events)
- https://devforum.roblox.com/t/learn-more-about-first-time-user-experience-onboarding/2621940
- https://medium.com/roblox-developer/from-the-devs-the-importance-of-first-impressions-on-player-retention-by-silky-dev-e63a90291279
- https://world.hey.com/thome/game-101-new-player-experience-5d943039
- https://www.goodreads.com/author_blog_posts/21085992-the-gamer-s-brain-part-2-ux-of-onboarding-and-player-engagement-gdc16?tab=author
- https://www.routledge.com/The-Gamers-Brain-How-Neuroscience-and-UX-Can-Impact-Video-Game-Design/Hodent/p/book/9780367638184
- https://gamedeveloper.com/design/former-i-fortnite-i-ux-lead-digs-into-ethical-game-design
- https://adapty.io/state-of-onboarding/report/
- https://gamedevreports.substack.com/p/gameanalytics-key-roblox-and-roblox (Roblox D1 benchmarks)
- Lindgaard et al. (2006), "Attention web designers: You have 50 milliseconds to make a good first impression!", *Behaviour & Information Technology* (from knowledge)
- Kahneman, Fredrickson, Schreiber & Redelmeier (1993), peak-end rule, *Psychological Science* (from knowledge)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors (DSA Art. 28 guidelines, July 2025)
- https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/ (ICO Children's Code; URL from knowledge)

## Related

- [[Player & User Psychology MOC]]
- [[Core Loops, Progression and Rewards]] · [[Engagement Metrics and Benchmarks]] · [[Retention Mechanics That Work]]
- [[Onboarding Patterns That Work]] · [[Game Menus Inventory Shop and Onboarding]] · [[Retention Onboarding and Push]]
- [[Motivation Design Checklist for Apps and Games]] · [[Laws of UX]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Sleek Mobile App UI References]] · [[Push Notifications and Deep Links]]
