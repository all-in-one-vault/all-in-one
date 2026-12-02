---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, core-loop]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How to design the core loop, session loop and meta loop, progression curves, reward schedules (fixed, variable, pity), the Hook model, flow and game juice, with Luau code and examples for Roblox, web and desktop apps."
use-when: ["designing the 10-second core loop of a game", "choosing between fixed and variable rewards", "setting upgrade cost curves and rebirth multipliers", "adding a meta layer to a simple game", "making a habit loop for an app"]
stack: [game-design, roblox, luau]
level: intermediate
verified: 2026-11-28
---

# Core Loops, Progression and Rewards

> [!summary] TL;DR
> - Design in three layers: **core loop** (seconds), **session loop** (5–20 min), **meta loop** (days–weeks). Each layer needs its own reward and its own visible next goal.
> - The core loop must be fun with grey boxes. Rewards and juice multiply fun; they cannot create it.
> - **Mix reward schedules:** a guaranteed base reward + a small variable bonus. Add a **pity timer** to cap bad luck. On Roblox, anything paid and random needs odds shown (and pity counts as a disclosed "probability modifier").
> - Use **exponential costs with exponential income** (Cookie Clicker style, ~1.15x per purchase) and a **rebirth** to reset the curve before it feels like a wall.
> - Keep players in **flow**: challenge should rise with skill. Use adaptive hints and difficulty rather than one fixed curve.
> - **Investment** (things users build, own and customise) brings people back more reliably than notifications.

## Use this note when

- You are starting a new game or habit app and need the loop on paper first.
- Your game feels "grindy" or players stop at a certain level.
- You want to add randomness (eggs, drops, crits) and need to do it fairly.
- **Read instead:** what makes people return day to day → [[Retention Mechanics That Work]]; streak details → [[Habit and Streak Design]]; first session → [[First-Time User Experience]]; visual polish → [[Game Feel and Juice]].

## Loop layers

| Layer | Time scale | Roblox simulator | Web/SaaS app | Desktop utility |
|---|---|---|---|---|
| **Core loop** | seconds–minutes | click/collect → earn coins → spend on upgrade → collect faster | create item → see result → tweak | press hotkey → audio moves to the headset → hear it instantly |
| **Session loop** | 5–20 min | finish a zone, hatch eggs, complete a quest set | finish a task list, publish a doc | set up per-app rules for tonight's games and calls |
| **Meta loop** | days–weeks | rebirths, pet index, seasonal pass, base decoration | streak, team adoption, workspace history | library of tuned profiles, "set and forget" trust |

- Unity defines the core loop as the repeatable action cycle the player does most often, with levels/upgrades layered on top.
- **Compulsion loop vs core loop:** "compulsion loop" is the older industry term for anticipation → action → reward → new anticipation. It is useful as a description, but if the only reason to loop is the reward, players leave when rewards slow down. Aim for a loop that is enjoyable in itself.
- **Hybrid-casual** = a simple, marketable core + a meta layer (collection, decoration/renovation, clans, power progression). See [[Mobile Game Trends 2025-2026]].
- Naavik's point for Roblox: menu-only meta from mobile should become something players can *walk through, show off and do together* (e.g. a visible garden or base).

### The MDA lens

Hunicke, LeBlanc & Zubek (2004): designers build **Mechanics**, which create **Dynamics** (what happens in play), which create **Aesthetics** (what players feel). Players experience the game in the opposite order. Start from the feeling you want ("tense raids", "cosy collecting"), then pick mechanics that produce it.

## Progression systems

- **Power progression**: stats, upgrades, rebirth multipliers. Feeds Achievement/Power motivation.
- **Horizontal progression**: new zones, cosmetics, pets, build pieces. Feeds Discovery/Design and autonomy.
- **Mastery progression**: player skill. Feeds Challenge/competence; hardest to fake, longest-lasting.
- **Collection**: indexes and sets make "one more" goals visible (Completion).
- **Social progression**: guild rank, reputation, trade history.
- Show the *next* goal at all times. Unknown goals do not motivate.

### Cost curves and the rebirth reset

Incremental games use exponential costs. Cookie Clicker raises each building's price by 15% per purchase (cost = base × 1.15^owned). Income per building is linear, so each purchase pays back a little slower, which naturally creates "save up" moments.

| Curve | Formula | Feel |
|---|---|---|
| Linear | base + k·n | Boring fast; no tension |
| Polynomial | base · n^2 | Gentle wall |
| Exponential | base · r^n, r ≈ 1.07–1.20 | Classic idle; needs a reset |
| Soft cap | income × 1/(1 + n/c) | Slows without a hard wall |

**Rebirth/prestige**: reset coins and upgrades in exchange for a permanent multiplier (e.g. ×1.5 per rebirth, or a separate rebirth currency). Rules of thumb:
- First rebirth should be reachable in the first 1–3 sessions so players learn the mechanic.
- After a rebirth the player should be back to their old progress in a fraction of the time (e.g. 20–30%). That "I'm so much faster now" moment is the reward.
- Give something visible for rebirths (title, aura, badge) for show-off value.

### Endowed progress and goal gradient

- **Endowed progress effect** (Nunes & Drèze 2006): a car-wash loyalty card needing 10 stamps with 2 already stamped was completed more often (about 34%) than an 8-stamp card with none (about 19%), even though both needed 8 washes. Start progress bars partly filled ("you're 20% set up").
- **Goal-gradient effect** (Kivetz, Urminsky & Zheng 2006): people speed up as they near a goal (coffee-card buyers bought more often near the free coffee). Put small milestones close together near the end of a long track.

## Reward schedules (behavioural basics)

From B.F. Skinner's operant conditioning work:

| Schedule | Meaning | Example | Effect |
|---|---|---|---|
| Fixed ratio | Reward every N actions | 10 kills → chest | Steady, pause after reward |
| Variable ratio | Reward after a random number of actions | Egg hatches, drops | Highest, most persistent response; most compulsive |
| Fixed interval | Reward after a fixed time | Daily login, 5-min restock | Check-in habit near the time |
| Variable interval | Reward after random time | Random events, rare spawns | Steady checking |

- Neuroscience: dopamine neurons respond most to **unexpected** rewards (reward prediction error; Schultz, Dayan & Montague 1997). That is why variable rewards feel exciting and why fully predictable rewards lose their thrill.
- **Fixed**: predictable, builds habit, low excitement.
- **Variable**: more exciting and more compulsive. On Roblox, *paid* random rewards must show odds (see [[Dark Patterns and Ethical Monetization]] and [[Monetisation Policy, Safety and Age Rules]]).
- **Mix them**: a guaranteed base reward plus a small chance of a bonus feels generous without being exploitative.
- **Pity timers** / guaranteed-by-N reduce frustration (and on Roblox count as "probability modifiers" that must be disclosed if paid). Genshin Impact's "hard pity" at 90 wishes is the famous example.
- **Near-misses** ("so close!" reel stops) increase play in gambling research. Do not fake them; showing a near-miss that was not really close is deceptive and is named in the University of Sydney Roblox study.

### Code: base reward + variable bonus + pity (Luau)

Not compiled or run; written for a server Script. Free gameplay reward, so no odds disclosure is required, but showing odds anyway builds trust.

```lua
--!strict
-- RewardRoller: guaranteed base + chance of rare bonus, with pity.
local RewardRoller = {}

local RARE_CHANCE = 0.05      -- 5% per roll
local PITY_LIMIT = 30         -- guaranteed rare by roll 30
local rng = Random.new()

local pityCounter: {[number]: number} = {} -- userId -> rolls since last rare

function RewardRoller.roll(player: Player): (number, boolean)
	local id = player.UserId
	local count = (pityCounter[id] or 0) + 1
	local baseCoins = 10
	local gotRare = rng:NextNumber() < RARE_CHANCE or count >= PITY_LIMIT
	if gotRare then
		pityCounter[id] = 0
		return baseCoins * 5, true
	end
	pityCounter[id] = count
	return baseCoins, false
end

function RewardRoller.clear(player: Player)
	pityCounter[player.UserId] = nil
end

return RewardRoller
```

Save `pityCounter` in the player's profile if it should survive rejoining (see [[DataStores, Session Locking and ProfileStore]]). If this roll is ever bought with Robux, the full odds including pity must be shown before purchase.

## Nir Eyal's Hook model (apps and habit products)

From *Hooked* (2014):

1. **Trigger**: external (notification, email) → later internal (boredom, curiosity, "I wonder if my crops are ready").
2. **Action**: the simplest behaviour done in anticipation of a reward (ties to Fogg: motivation + ability + prompt; see [[Player Motivation Models]]).
3. **Variable reward**: rewards of the **tribe** (social: likes, trades), **hunt** (resources: loot, deals), **self** (mastery: completion, skill).
4. **Investment**: user stores value (data, items, friends, streaks, settings), which makes the product better and loads the next trigger.

For games, the investment step is the big one: bases, pets, friends lists and progress make returning feel natural. Eyal calls investment the most overlooked step. Critics note the model only suits products meant to be used out of habit and should be applied ethically. Eyal's own "Manipulation Matrix" asks two questions: would you use it yourself, and does it materially improve users' lives? If not, you are a "dealer". His later book *Indistractable* (2019) is about resisting these same hooks.

| Hook step | Roblox game | Web app | Desktop utility |
|---|---|---|---|
| Trigger | Friend joined, restock timer | Mention notification | Game or call app launched (auto-detect) |
| Action | Join, collect | Open, reply | Nothing: the rule applies itself |
| Variable reward | Rare seed in stock | New comments | (Avoid; utilities should be predictable) |
| Investment | Bigger garden, pets | Docs, team | Tuned rules per app |

Note: **utilities should not be variable.** Users of an audio switcher, clipboard manager or security app want certainty. Their "hook" is trust plus investment (rules, saved snippets, stored data). See [[Tray Utilities and Background Helpers Build Guide]].

## Flow and difficulty

Mihaly Csikszentmihalyi (*Flow*, 1990): deep absorption happens when challenge matches skill, goals are clear and feedback is immediate. Too hard → anxiety; too easy → boredom. Jenova Chen's MFA thesis "Flow in Games" (2006) and his game *flOw* let players choose their own difficulty by diving deeper.

How to apply:
- **Sawtooth difficulty**: ramp up, then a short easy stretch (new zone, new tool), then ramp again. Constant ramps exhaust players.
- **Player-chosen difficulty**: optional hard paths in obbies, harder zones with better rewards.
- **Dynamic difficulty adjustment (DDA)**: quietly ease off after repeated failure (Crash Bandicoot gave extra masks after deaths; many mobile puzzle games are reported to tune level difficulty per player — **unverified** for specific titles). Be transparent if it affects paid outcomes.
- **Clear goals + instant feedback** in every UI: progress bars, numbers rising, sound.

### Zeigarnik and "open loops" (use carefully)

The classic claim (Zeigarnik 1927) is that people remember unfinished tasks better than finished ones, which designers use to justify "leave a quest half-done at session end". A 2025 meta-analysis (Ghibellini & Meier, *Humanities and Social Sciences Communications*) found **no general memory advantage** for unfinished tasks, but did find a reliable tendency to **resume** interrupted tasks (the Ovsiankina effect). Practical reading: an unfinished, visible goal ("3/5 pets collected", crops growing) does pull people back, but the effect is about resumption, not memory, and it depends on how involved the user is.

## Game feel and "juice"

From Jonasson & Purho, *Juice It or Lose It* (GDC Europe 2012): they took a plain block-breaker and added layers until it felt alive. Steve Swink's book *Game Feel* (2008) is the deeper reference. Full guide: [[Game Feel and Juice]].

Cheap, high-impact juice checklist:
- Tweened UI (scale-pop on buttons, bounce on reward)
- Particles + screen shake (small!) on hits, collects, level-ups
- Satisfying, layered SFX; pitch-shift rising combos
- Number pop-ups ("+25"), counters that roll up, not jump
- Squash & stretch, hit-pause (a few frames)
- Camera FOV kick on speed or reward

Caveats: juice cannot fix a dull loop, and a later counter-talk ("Don't Juice It or Lose It") argued that heavy polish can hurt immersion. Keep effects readable and cheap on low-end phones (a large share of Roblox players are on mobile; exact current share **unverified** here). Offer a "reduce motion / screen shake" setting for accessibility ([[Accessibility Checklist]]).

For apps, juice is subtle: a checkmark animation when a task completes (Todoist, Things), confetti on a milestone (Asana's celebration creatures), a soft sound. One small delight per success moment is enough. See [[Delight and Polish Details]].

## Economy basics: sources and sinks

- **Sources** create currency (drops, quests, idle income). **Sinks** remove it (upgrades, cosmetics, fees, crafting).
- If sources outpace sinks, inflation makes rewards meaningless. Watch average balance per player over time.
- Trading economies (Grow a Garden, Adopt Me) need sinks for rare items too, or the top end becomes worthless.
- Never let a Robux purchase be the only sink for a power stat; keep a free path.

## Measuring loops

| Question | Metric |
|---|---|
| Is the core loop fun? | Actions per minute in session 1; % who repeat the core action 3+ times |
| Does the session loop close? | % sessions that finish a quest/zone; session length distribution |
| Does the meta loop hold? | D7/D30 retention; % who rebirth; collection completion curve |
| Where's the wall? | Level/zone distribution of churned players (a spike = a wall) |
| Is the economy healthy? | Median currency balance by day; sink usage |

Benchmarks: [[Engagement Metrics and Benchmarks]].

## Decision guide

| If… | Then… |
|---|---|
| Players churn at one level | Lower that cost, add a mid-goal, or move the first rebirth earlier |
| Session 1 is fun but D7 is low | Meta loop is missing or invisible; add index/pass/base |
| Rewards feel boring | Add a small variable bonus on top of the fixed reward |
| Players complain about bad luck | Add or lower the pity limit; show the pity counter |
| Utility app users ignore features | Do not gamify; reduce steps (Fogg ability) and surface the feature at the right moment |

## Research on rewards in games (beyond Skinner)

| Research | Finding | Design meaning |
|---|---|---|
| John Hopson, "Behavioral Game Design", Gamasutra (2001) | Applied operant schedules to games: ratio schedules drive high activity, interval schedules drive checking, and "the pause after a reward" is when players quit | Put the next small goal right after a big reward so the post-reward pause doesn't become a quit point |
| Deci, Koestner and Ryan, meta-analysis, *Psychological Bulletin* (1999), 128 studies | Expected, tangible rewards for an interesting task lowered free-choice intrinsic motivation; unexpected rewards and positive feedback didn't | Surprise bonuses and praise are safe; paying coins for the fun part isn't |
| Schultz (1997) and later reward prediction error work | Dopamine responds to **better-than-expected** outcomes; fully expected rewards stop exciting | Keep a small variable layer on top of a fixed base |
| Reza, Chu, Khan, Nicholas and Kelly; and Larche et al. on loot box openings (2019–2021, from knowledge) | Loot box animations, near-miss presentation and celebration effects increased arousal and urge to open more | Keep opening animations short, show the real result clearly, never fake a near-miss |
| Csikszentmihalyi (1990); Sweetser and Wyeth, "GameFlow", *Computers in Entertainment* (2005) | GameFlow adapted flow into eight criteria: concentration, challenge, skills, control, clear goals, feedback, immersion, social interaction | A usable checklist for reviewing a level or zone |
| Juul, *The Art of Failure* (2013) | Players accept failure when it feels fair and teaches them something | Show why the player failed; never sell a fix right after a loss |

## Worked example

**Modelling the cost curve and first rebirth for an example Roblox simulator.**

**Design target:** first upgrade in under 30 s, first rebirth around minute 20–25 of total play (session 2 for most players), and after the rebirth the player regains old progress in 20–30% of the time.

**Model:** upgrade cost = 50 × 1.15^n; base income 5 coins/s, each upgrade adds +2 coins/s. Computed with a short script (illustrative, not tuned with real players):

| Upgrade # | Cost (coins) | Income after (coins/s) | Total play time to reach it |
|---|---|---|---|
| 1 | 50 | 7 | 0.2 min |
| 5 | 87 | 15 | 0.7 min |
| 10 | 176 | 25 | 1.2 min |
| 15 | 354 | 35 | 2.0 min |
| 20 | 712 | 45 | 3.2 min |
| 25 | 1,431 | 55 | 5.0 min |
| 30 | 2,879 | 65 | 8.2 min |
| 35 | 5,790 | 75 | 13.5 min |
| 40 | 11,646 | 85 | 22.9 min |

**Reading the curve:**
- Each upgrade around #40 takes over 2 minutes to afford. That's the "wall", and it lines up with the 20–25 minute target, so offer the first rebirth at upgrade 40.
- A plain ×1.5 income multiplier gets the player back to upgrade 40 in about 15 minutes (22.9 ÷ 1.5), which is 67% of the original time. That fails the 20–30% rule and will feel like a punishment.
- Options that pass: a ×3.5–×4.5 multiplier (back in about 5–6.5 minutes, 22–28% of the first run), or ×2 plus a rebirth-only perk that roughly doubles effective income again (for example auto-collect while walking). Pick one, then playtest.
- *Correction 2026-12-01:* an earlier version listed "×2 plus keeping the first 15 upgrades" as passing. A simulation of this model (Python, run 2026-12-01; buy each upgrade as soon as affordable) gives about 10.5 minutes, 46% of the first run, so it fails the 20–30% rule. Plain ×2 gives 11.5 minutes (50%); ×1.5 gives 15.3 minutes (67%).

**Events to track:**

| Event | Property | Question |
|---|---|---|
| `upgrade_bought` | n, seconds since last upgrade | Where does the gap between buys exceed 2–3 min? |
| `rebirth_offered` | upgrade n, total play minutes | Is the offer arriving at the wall? |
| `rebirth_done` | rebirth count | % of players who rebirth at least once (target 40%+ of D1 returners) |
| `post_rebirth_catchup` | minutes to previous max | Inside 20–30% of the first run? |
| `session_end` | upgrade n | Spikes in where players quit = walls |

**What to watch for:** a spike of `session_end` around upgrades 30–35 means the wall arrives before the rebirth offer. Either flatten r to 1.12 for those levels or show the rebirth preview earlier ("Rebirth at 40 for ×4 coins").

Not run — check before use.

```lua
--!strict
-- CostCurve: shared by server (authority) and client (display only)
local CostCurve = {}

local BASE_COST = 50
local GROWTH = 1.15

function CostCurve.upgradeCost(owned: number): number
	return math.floor(BASE_COST * GROWTH ^ owned)
end

-- Time in seconds to afford the next upgrade at the current income
function CostCurve.secondsToNext(owned: number, coinsPerSecond: number): number
	if coinsPerSecond <= 0 then return math.huge end
	return CostCurve.upgradeCost(owned) / coinsPerSecond
end

return CostCurve
```

Validate every purchase on the server ([[Client-Server Architecture and Remote Security]]); the client copy only displays prices.

### Code: simulate the curve before building it (Python)

Run on 2026-12-01 with Python 3; it reproduces the table above (small rounding differences) and the rebirth catch-up times. Change the constants to test your own economy.

```python
import math

BASE_COST, GROWTH = 50, 1.15
BASE_INCOME, INCOME_PER_UPGRADE = 5, 2

def run(multiplier=1.0, keep=0, target=40):
    """Buy each upgrade as soon as affordable. Returns {upgrades_owned: seconds}."""
    owned, coins, t, times = keep, 0.0, 0.0, {}
    while owned < target:
        cost = math.floor(BASE_COST * GROWTH ** owned)
        income = (BASE_INCOME + INCOME_PER_UPGRADE * owned) * multiplier
        wait = max(0.0, cost - coins) / income
        t += wait
        coins += income * wait - cost
        owned += 1
        times[owned] = t
    return times

first = run()[40] / 60
for m in (1.5, 2, 3.5, 4.5):
    again = run(m)[40] / 60
    print(f"x{m}: back to 40 in {again:.1f} min = {100*again/first:.0f}% of first run")
# Output on 2026-12-01: x1.5 67%, x2 50%, x3.5 28%, x4.5 22%
```

## Loop recipes with starting numbers

Starting values for common genres and app types. They are rules of thumb from shipped games and practice, not measured standards; simulate and playtest.

| Product | Core loop (seconds) | Session loop | Meta loop | Key numbers to start from |
|---|---|---|---|---|
| Roblox simulator | Collect → sell → upgrade | Zone cleared, egg hatched | Rebirths, pet index, events | First reward < 30 s; upgrade cost ×1.12–1.15; first rebirth at 20–60 min; rebirth catch-up 20–30% of first run |
| Roblox tycoon | Collect drops → buy dropper/conveyor | Floor completed | Rebirth, base decoration | Next purchase visible every 15–45 s early; base "complete" in 30–60 min |
| Roblox obby | Jump → land → checkpoint | Stage group / world | Badges, worlds, cosmetics | Checkpoint every 30–90 s of play; skip after ~10 fails (earned) |
| Tower defense | Place → upgrade → survive wave | Map completed | Unit collection, difficulty tiers | Waves 20–45 s; a new unit or upgrade choice every 1–2 waves |
| Merge (mobile) | Merge 2 → higher tier | Board order filled | Renovation, story | 3–5 merges per order early; first room in about 1 day of play |
| Idle / incremental | Buy → income rises | Milestone unlocked | Prestige layers | Cost growth 1.07–1.15; prestige when buys take > 2–3 min |
| Roguelite run | Fight → loot → choose upgrade | One run (10–30 min) | Permanent unlocks | 3 upgrade choices per pick; meta unlock every 1–3 runs |
| Discord economy bot | `/work` or minigame → coins | Daily claim + shop purchase | Collections, monthly leaderboard | Cooldowns 30–60 min for `/work`; leaderboard reset monthly; sinks ≥ 60% of sources |
| Habit / learning app | Do the habit → check off | Daily goal | Weekly streak, level, history | Action ≤ 1 min on bad days; weekly goal 3–5 of 7 days |
| Desktop utility | Trigger → automatic action → visible result | — | Library of rules and presets | Result < 1 s after trigger; no variable rewards |

## Reward table template (write it before coding)

| Reward | Source | Schedule | Probability / interval | Expected time to earn | Paid? | Disclosure |
|---|---|---|---|---|---|---|
| Coins (base) | Collect | Fixed ratio (every action) | 100% | seconds | No | — |
| Coins bonus ×5 | Collect | Variable ratio | 5% per action, pity 30 | ~16 actions average (20 without pity) | No | Optional odds panel |
| Common pet | Egg (coins) | Variable ratio | 70% | 1 egg | No | Show odds anyway |
| Legendary pet | Egg (Robux) | Variable ratio | 0.5%, pity 200 | ~126 eggs average, 200 max | **Yes** | Odds + pity before purchase; PolicyService |
| Daily reward | Login | Fixed interval | 24 h, grace 1 day | 1 day | No | Calendar visible |
| Event token | Collect during event | Variable ratio | 8% per action | ~12–13 actions | No | Track visible |

Two checks for the table: (1) every reward that is paid **and** random has odds, pity and a direct-buy or free path; (2) the expected time to earn each meta reward fits the session length (a 10-minute median session should complete at least one session-loop reward).

## Second worked example: the loop and economy of a Discord economy bot

**Problem:** an economy bot (coins, `/work`, `/fish`, shop) in 800 servers. After two months, coins inflate: the top 10% of members hold 80% of coins and the shop feels pointless.

**Diagnosis with sources and sinks:**

| Flow | Per active member per day (median) |
|---|---|
| Sources: `/work` (5 uses), `/fish`, `/daily` | +1,250 coins |
| Sinks: shop items, fishing rod repairs | −300 coins |
| Net | +950 coins/day (inflation) |

**Fixes:**
1. **Sinks that players want:** cosmetic profile items with rotating stock (real end dates), a monthly server "community goal" that members donate to (unlocks a server-wide cosmetic for everyone), and upgrade costs that scale ×1.12 per level.
2. **Soft cap on sources:** `/work` rewards decline after the 5th use per day (100%, 100%, 100%, 60%, 30%), explained in the command reply.
3. **Monthly leaderboard by coins earned this month**, not total balance, so newcomers can compete (fresh start effect).
4. **No pay-for-coins.** Premium is per-server customisation only; buying coins would turn the economy into pay-to-win and, with teen-heavy servers, raise gambling-like concerns ([[Dark Patterns and Ethical Monetization]]).
5. **Target:** sinks at 60–80% of sources; median balance growth under 20% per week; share of members who buy at least one shop item per month above 40%.

## What great looks like (loop and economy acceptance checklist)

- [ ] Core, session and meta loops each written as one sentence with their reward and visible next goal
- [ ] Grey-box playtest: 5 new players repeat the core action 3+ times without being told
- [ ] Cost curve simulated (code above); first rebirth and catch-up within targets
- [ ] Reward table written; paid random rewards have odds, pity, and an alternative path
- [ ] Sources and sinks balanced in a simulation; median balance tracked weekly after launch
- [ ] A small next goal after every big reward (no post-reward quit point)
- [ ] Juice tested on a low-end phone with reduce-motion honoured

## Common AI mistakes with loops and rewards

- **Designing the meta before the core is fun.** Grey-box the core first.
- **Picking cost-curve constants without simulating.** Walls appear where nobody expected; the catch-up claim in this note was wrong until it was simulated.
- **Variable rewards everywhere**, including utilities and paid items without odds.
- **No sinks** in a trading or bot economy, so currency inflates within weeks.
- **Pity limits that are too high to matter** (e.g. 1,000 pulls). Show expected and worst-case cost.
- **Rewarding the fun part with currency** (overjustification). Reward chores and returns; use recognition for creative play.

## Pitfalls

- **Grinding with no skill element.** Fix: add mastery (timing, routing, combos) so effort feels like getting better.
- **Hidden next goal.** Fix: always show the next unlock with its cost and a progress bar.
- **Variable rewards on paid items with no odds.** Fix: disclose odds and pity; on Roblox it is mandatory.
- **Exponential costs with no reset.** Fix: rebirth/prestige before the wall.
- **Juice that tanks frame rate.** Fix: test on a cheap Android phone; pool particles.
- **Fake near-misses.** Fix: show real outcomes only.

## Checklist

- [ ] 10-second core loop written as one sentence and fun in grey-box
- [ ] Each loop layer has its own reward and a visible next goal
- [ ] Fixed + variable rewards mixed; pity limit defined
- [ ] Cost curve modelled in a spreadsheet; first rebirth within sessions 1–3
- [ ] Sources and sinks balanced
- [ ] Juice pass done and tested on low-end mobile, with a reduce-motion option
- [ ] Funnel and level-distribution analytics in place
- [ ] Post-rebirth catch-up time measured (target 20–30% of the first run)
- [ ] A small next goal placed right after every big reward

## FAQ

**What's the difference between a core loop and a compulsion loop?**
They describe the same cycle. "Compulsion loop" stresses the reward-anticipation part. Aim for a loop people enjoy for itself, with rewards as a bonus.

**How steep should my cost curve be?**
Many idle games use a 1.07–1.20 growth rate per purchase. Model it in a spreadsheet or script, find where each purchase takes more than 2–3 minutes, and put the rebirth there.

**When should the first rebirth happen?**
Within the first 1–3 sessions, so players learn the mechanic while they're still curious. Make the post-rebirth catch-up fast.

**Do free random rewards need odds shown on Roblox?**
No, only paid ones (directly or indirectly with Robux). Showing odds anyway builds trust.

**How big should a pity limit be?**
Small enough that an unlucky player still feels the system is fair. For a 5% rare, a pity of 30–40 rolls caps bad luck without removing excitement. Show the counter.

**Should a utility have variable rewards?**
No. Users of a clipboard manager, audio switcher or security app want certainty. Their reward is that it works the same every time.

**How do I find the wall in my game?**
Plot where churned players were when they stopped (level, zone, upgrade count). A spike is a wall. Also look at the gap between purchases.

**Does juice really matter?**
Yes for feel, no as a fix. It multiplies a good loop and can't save a dull one. Keep it cheap on phones and add reduce-motion ([[Game Feel and Juice]]).

**How do I stop a bot or trading economy from inflating?**
Track sources and sinks per active user per day. Keep sinks at roughly 60–80% of sources with sinks players want (cosmetics, upgrades, community goals), add diminishing returns on repeated earning, and rank leaderboards by "earned this month" instead of total balance.

**How do I compute the expected cost of a pity system?**
Expected pulls = (1 − (1 − p)^N) / p for probability p and hard pity N. A 0.5% item with pity at 200 averages about 127 pulls; a 5% item with pity at 30 averages about 16.

## Unverified / changes fast

- Loop recipe numbers and the economy targets (sinks 60–80% of sources) are practitioner rules of thumb.
- The cost-curve simulation and pity arithmetic were run in Python on 2026-12-01; the Luau and other code was not run.
- Specific DDA practices in commercial mobile games are mostly reported second-hand.
- Mobile share of Roblox players changes; check the latest shareholder letter.
- Cookie Clicker's 1.15 multiplier is from the game's community wiki and code knowledge, not re-checked 2026-11.
- Loot box animation studies (Reza et al., Larche et al.) and Sweetser and Wyeth (2005) are cited from knowledge.
- The worked example's numbers come from a simple model, not playtests.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: *The Art of Game Design* (Schell), *Game Feel* (Swink), *Game Programming Patterns* (Nystrom).
- [[Talks, Courses and Channels Worth Your Time]]: "Juice It or Lose It", "The Art of Screenshake" and other GDC talks.
- [[Algorithms for Games - Movement, Space and AI]]: maths for movement and AI that sits under the loop.
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: building this loop on Roblox.
- Hunicke, R., LeBlanc, M. and Zubek, R. (2004), "MDA: A Formal Approach to Game Design and Game Research": https://users.cs.northwestern.edu/~hunicke/MDA.pdf (URL from knowledge)
- Sweetser, P. and Wyeth, P. (2005), "GameFlow: A Model for Evaluating Player Enjoyment in Games", *Computers in Entertainment* 3(3): https://doi.org/10.1145/1077246.1077253 (DOI from knowledge)
- Eyal, N. (2014), *Hooked: How to Build Habit-Forming Products*, Portfolio.

## Sources

- https://unity.com/glossary/core-game-loop (core loop definition)
- https://unity.com/glossary/hybrid-gaming (hybrid-casual)
- https://www.gameanalytics.com/blog/six-games-that-successfully-layer-in-meta-mechanics (meta layers)
- https://www.blog.udonis.co/mobile-marketing/mobile-games/hybrid-casual-games
- https://naavik.co/digest/predicting-the-next-big-hits-on-roblox/ (walkable, social meta on Roblox)
- https://fs.blog/hooked/ (Hook model summary)
- https://amplitude.com/blog/the-hook-model
- https://www.mindtools.com/aapqtdb/the-hook-model-of-behavioral-design/
- https://gdcvault.com/play/1016487/contactUs (Juice It or Lose It, GDC Vault listing)
- https://en.wikipedia.org/wiki/Game_feel
- https://create.roblox.com/docs/production/monetization/paid-random-items (odds and probability modifiers)
- https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html (Ghibellini & Meier 2025 Zeigarnik/Ovsiankina meta-analysis; checked 2026-11)
- https://en.wikipedia.org/wiki/Zeigarnik_effect (background)
- Nunes & Drèze (2006), "The Endowed Progress Effect", *Journal of Consumer Research* 32(4) (from knowledge)
- Kivetz, Urminsky & Zheng (2006), "The Goal-Gradient Hypothesis Resurrected", *Journal of Marketing Research* 43(1) (from knowledge)
- Schultz, Dayan & Montague (1997), "A Neural Substrate of Prediction and Reward", *Science* 275 (from knowledge)
- Hunicke, LeBlanc & Zubek (2004), "MDA: A Formal Approach to Game Design" (from knowledge)

## Related

- [[Player & User Psychology MOC]]
- [[Player Motivation Models]] · [[First-Time User Experience]] · [[Retention Mechanics That Work]]
- [[Habit and Streak Design]] · [[Behavioural Science Cheat Sheet for Product Design]]
- [[Game Feel and Juice]] · [[Monetisation]] · [[State Machines for Apps and Games]]
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] · [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] · [[Discord Bot Features That Make a Great Bot]]
- [[Difficulty, Flow and Frustration Design]] · [[Competition, Leaderboards and Social Comparison]]
- [[Collection, Customisation and Ownership Psychology]] · [[Digital Wellbeing and Healthy Engagement Design]]
