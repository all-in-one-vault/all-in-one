---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, difficulty, flow, game-design, ux]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How to tune challenge so players and users stay in flow: flow-channel and learning-curve models, good vs bad frustration, failure cost budgets, checkpoint and retry design, dynamic difficulty and assist modes, rage-quit telemetry, with Luau, TypeScript and Python code and worked examples for a Roblox obby and a mobile puzzle game."
use-when: ["tuning difficulty or a level curve in a Roblox obby, indie game or mobile puzzle game", "players are quitting at one level, boss or step and you need to know why", "adding dynamic difficulty, assist options or hints without insulting skilled players", "designing retry, checkpoint and failure costs", "making a complex app or tool feel learnable instead of overwhelming"]
stack: [roblox, luau, typescript, python, godot, unity]
level: intermediate
verified: 2026-12-01
---

# Difficulty, Flow and Frustration Design

> [!summary] TL;DR
> - **Difficulty is a curve, not a number.** Ramp challenge in a saw-tooth: a few steps up, then an easier "breather" step, then a new peak. A flat or steadily rising curve both lose people.
> - **Separate challenge from punishment.** Players accept hard; they hate *expensive* failure. Keep the **failure cost** (time lost, progress lost, currency lost) under about **30 seconds of replay** for skill content, and show *why* they failed within **1 second**.
> - **Measure the funnel per level/step:** attempts per completion, fail-to-quit rate and time-to-first-success. A step where more than **~15–20% of players who reach it quit for good** is a wall, not a challenge (starting value, tune to your game).
> - **Dynamic difficulty works best hidden and gentle** (small assists after repeated fails), or **visible and opt-in** (assist mode, hint button). Never secretly *raise* difficulty to sell boosters.
> - **Frustration is useful only when the player blames themselves and can see a way to improve.** If they blame the game (unfair hitbox, random death, unclear goal), fix the game.
> - The same rules apply to apps: one new concept per screen, progressive disclosure, undo instead of "are you sure", and empty states that teach.

## Use this note when

- A level, boss, puzzle or onboarding step has a big drop-off and you need to decide: make it easier, make it clearer, or make failure cheaper.
- You are designing the difficulty curve of a Roblox obby, tower or battleground, a Godot/Unity indie game, a mobile puzzle game, a rhythm game or a typing/learning app.
- You want hints, assist modes or dynamic difficulty and need defaults that respect both beginners and experts.
- You are building a complex tool (an editor, a DAW-style app, a Discord bot with many commands) and users say it is "too hard".
- **Read instead:** reward pacing and economy curves → [[Core Loops, Progression and Rewards]]; the first 5 minutes specifically → [[First-Time User Experience]]; disability-driven options → [[Accessibility as Motivation and Retention]]; implementation of screen shake and hit feedback → [[Game Feel and Juice]]; level layout tools → [[Tilemaps and Level Design Workflow]].

## 1. The models that matter

### 1.1 Flow (Csikszentmihalyi)

Flow is the state of full absorption when **challenge roughly matches skill**, goals are clear and feedback is immediate. Below the channel you get boredom; above it, anxiety. As skill grows, challenge must grow too, or players drift into boredom.

| Flow condition | Game version | App version |
|---|---|---|
| Clear goal | "Reach the flag", visible next checkpoint | One primary button per screen, a visible "done" state |
| Immediate feedback | Hit sparks, sound, score pop within ~100 ms | Inline validation, optimistic UI, toasts |
| Challenge ≈ skill | Level curve, matchmaking, DDA | Progressive disclosure, "advanced" sections |
| Sense of control | Responsive input, no random deaths | Undo, drafts, no data loss |
| Loss of self-consciousness | No pop-ups mid-run, no ads mid-level | No interruptions during a focused task |

Practical consequence: **anything that breaks one condition breaks flow** even if difficulty is perfect. An ad between attempts, a 6-second respawn, or an unclear goal will push a well-tuned level into frustration.

### 1.2 Learning curves and the "interest curve"

- **Teach → test → twist → combine.** Introduce a mechanic in a safe space, test it with mild risk, twist it (new context), then combine it with earlier mechanics. Nintendo-style "kishōtenketsu" level design is a well-known version.
- **Interest curve (Schell):** a strong hook at the start, rising tension with dips, a climax near the end. Apply it to a level, a session and the whole game.
- **Saw-tooth difficulty:** each world or chapter starts slightly easier than the end of the previous one, then rises above it. Players feel mastery at the start of each chapter, then challenge.

```
challenge
  ^            /|          /|
  |       /|  / |     /|  / |
  |  /|  / | /  |/|  / | /  |
  | / | /  |/     | /  |/
  |/  |/          |/
  +-----------------------------> levels
     world 1        world 2
```

### 1.3 Good frustration vs bad frustration

| Signal | Good frustration ("one more try") | Bad frustration ("this game is broken") |
|---|---|---|
| Who the player blames | Themselves | The game |
| Cause of failure is | Visible, learnable | Hidden, random or unfair |
| Retry cost | Seconds | Minutes or lost progress |
| Near-miss feeling | "I almost had it" | "I had no chance" |
| Improvement between tries | Noticeable | None |
| Typical review words | "hard but fair", "addictive" | "rigged", "cheap", "unfair", "pay to win" |

Research on "near misses" (Clark et al. 2009, gambling) shows near-misses increase the urge to continue. That is the same mechanism that makes "one more try" feel compelling in skill games. Using it on **skill** outcomes is fine; faking near-misses on **paid random** outcomes is a dark pattern and, under some loot-box rules, a legal problem (see [[Dark Patterns and Ethical Monetization]]).

### 1.4 Attribution and self-efficacy

Players who believe failure is due to **controllable, changeable** causes keep trying (Weiner's attribution theory; Bandura's self-efficacy). Design to support those beliefs:

- Show the cause: a death replay, a ghost of the last run, "You fell 0.3 s too early".
- Show progress across failures: "Best: 82% of the level", a progress bar that keeps your furthest point.
- Make every attempt teach: the third fail on a jump shows a tiny arrow or slows the platform slightly.

### 1.5 Cognitive load in apps

The app version of difficulty is **cognitive load** (Sweller). Intrinsic load (the task itself) cannot be removed; extraneous load (bad layout, jargon, too many choices) can. Hick's law and Miller's "chunking" are covered in [[Laws of UX]]. The practical rules:

- One new concept per screen in onboarding.
- Hide advanced options until the user has completed the basic task once (progressive disclosure).
- Prefer recognition over recall: command palettes, autocomplete, recent items.
- Replace "Are you sure?" with **undo**; fear of irreversible mistakes is the app equivalent of an expensive death.

## 2. The failure cost budget

Failure has a price. Write it down for each type of content.

| Content type | Target retry time (start value) | Progress lost on fail | Notes |
|---|---|---|---|
| Precision platforming (obby, Celeste-like) | ≤ 3 s to be moving again | Back to last checkpoint (≤ 30 s of play) | Instant respawn; no death animation longer than ~0.5 s |
| Boss fight | ≤ 10 s to retry; skippable cutscenes | Boss phase or full fight (≤ 3 min) | Checkpoint between phases if fight > 3 min |
| Puzzle level (mobile) | ≤ 5 s | The level only | Never take boosters spent before the fail without warning |
| Roguelike run | 15–60 s to start a new run | The run, but **keep meta-progress** | Meta unlocks soften loss (Hades, Balatro) |
| Competitive match | ~60 s back in queue | Rank points (bounded) | Loss protection for new players and streak protection |
| Survival / loot game | ≤ 30 s | Some items, never the account | Insurance, gravestones, "keep inventory" option |
| App task (form, editor) | 0 s | Nothing | Autosave drafts; undo; restore on crash |

Rules of thumb:

1. **Retry time scales with how often players fail.** If a section's median player fails 8 times, an 8-second respawn costs over a minute of dead time.
2. **Never stack losses.** Losing progress *and* currency *and* a life timer is three punishments for one mistake.
3. **Loss aversion is strong** (losses weigh roughly twice gains, Kahneman and Tversky). A lost item hurts more than a found one pleases, so small losses feel big.
4. **Paid retries change the meaning of failure.** If a "continue" costs money, every hard level becomes a sales pitch, and players will read difficulty spikes as greed. Keep paid continues rare, cheap and never required.

## 3. Measuring difficulty

### 3.1 The per-step funnel

For every level, stage, boss, puzzle or onboarding step, log:

| Metric | Definition | Healthy start range (tune per game) |
|---|---|---|
| Reach | Players who started the step | — |
| Clear rate | Players who completed it ÷ reach | Early steps 90%+, mid 60–85%, optional hard content 10–40% |
| Attempts per clear | Total attempts ÷ clears (median and p90) | Early 1–2, mid 2–6, hard 5–20 |
| Fail-to-quit | Players whose **last** event in the game was a fail on this step ÷ reach | Under ~5% early; investigate anything over ~15% |
| Time to first clear | Median minutes from first attempt to first clear | Compare with neighbours; spikes reveal walls |
| Hint/assist use | Players who used a hint ÷ reach | High use + high clear = hint working; high use + low clear = unclear goal |

A **wall** shows a spike in fail-to-quit and attempts at the same step. A **confusion point** shows high time-to-clear with *few* attempts (people are wandering, not failing). These need different fixes: walls need easier tuning or cheaper failure; confusion needs clearer goals.

### 3.2 Python: find walls and confusion points

Not run — check before use.

```python
# difficulty_report.py — reads events.csv with columns:
# player_id,step,event,ts   (event in {"start","fail","clear","hint","session_end"})
import csv
from collections import defaultdict
from statistics import median

def load(path):
    rows = []
    with open(path, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            r["ts"] = float(r["ts"])
            rows.append(r)
    rows.sort(key=lambda r: (r["player_id"], r["ts"]))
    return rows

def report(rows):
    reach = defaultdict(set)
    clears = defaultdict(set)
    attempts = defaultdict(lambda: defaultdict(int))
    first_start = {}
    first_clear = {}
    hints = defaultdict(set)
    last_event = {}

    for r in rows:
        p, s, e = r["player_id"], r["step"], r["event"]
        if e == "start":
            reach[s].add(p)
            attempts[s][p] += 1
            first_start.setdefault((p, s), r["ts"])
        elif e == "clear":
            clears[s].add(p)
            first_clear.setdefault((p, s), r["ts"])
        elif e == "hint":
            hints[s].add(p)
        if e in ("fail", "clear", "start"):
            last_event[p] = (s, e)

    quit_on = defaultdict(int)
    for p, (s, e) in last_event.items():
        if e == "fail":
            quit_on[s] += 1

    out = []
    for s in sorted(reach, key=lambda x: (len(x), x)):
        n = len(reach[s])
        c = len(clears[s])
        per_player = [attempts[s][p] for p in clears[s]]
        ttc = [(first_clear[(p, s)] - first_start[(p, s)]) / 60
               for p in clears[s] if (p, s) in first_start]
        out.append({
            "step": s, "reach": n,
            "clear_rate": round(c / n, 3) if n else 0,
            "attempts_median": median(per_player) if per_player else None,
            "fail_to_quit": round(quit_on[s] / n, 3) if n else 0,
            "ttc_median_min": round(median(ttc), 2) if ttc else None,
            "hint_rate": round(len(hints[s]) / n, 3) if n else 0,
        })
    return out

def flag(rows_out, wall_quit=0.15, confuse_ttc_mult=2.5):
    ttcs = [r["ttc_median_min"] for r in rows_out if r["ttc_median_min"]]
    base = median(ttcs) if ttcs else 0
    for r in rows_out:
        tags = []
        if r["fail_to_quit"] >= wall_quit:
            tags.append("WALL")
        if r["ttc_median_min"] and base and r["ttc_median_min"] > confuse_ttc_mult * base \
           and (r["attempts_median"] or 0) <= 2:
            tags.append("CONFUSING")
        r["flags"] = ",".join(tags)
    return rows_out

if __name__ == "__main__":
    import sys
    for r in flag(report(load(sys.argv[1]))):
        print(r)
```

Read the output with sample sizes in mind: a step with 40 players reaching it can swing 10 points by chance. Use the Wilson interval code in [[Engagement Metrics and Benchmarks]] before acting on small numbers.

### 3.3 Qualitative signals

- **Playtest silently.** Watch five new players without helping (see [[Game Testing and QA]] and [[Beta Testing and Manual QA]]). Note where they pause, what they say, and where they die repeatedly.
- **Heatmaps of deaths** (position of each fail event) show unfair spots: a cluster on a single ledge edge usually means a hitbox or camera problem, not a skill test.
- **Review words:** "unfair", "rigged", "impossible", "pay to win" mean bad frustration. "Hard", "challenging", "satisfying" mean good frustration. The tagger in [[App User Preferences and Reviews]] can count them.

## 4. Tools to tune difficulty

### 4.1 The tuning levers (cheapest first)

| Lever | Changes | Side effects |
|---|---|---|
| Clarity (telegraphing, colour, sound cues) | Nothing about difficulty; reduces *unfair* deaths | None; always do this first |
| Cheaper failure (checkpoints, faster respawn) | Cost, not challenge | Can reduce tension if overdone |
| Order (move a hard step later) | Curve shape | May need re-teaching |
| Breather step after a peak | Curve shape | Slightly longer content |
| Generosity (coyote time, input buffering, larger hitboxes for the player, smaller for hazards) | Feel of fairness | Experts rarely notice; great default |
| Raw numbers (speed, gap length, enemy HP, move count) | Challenge | Changes for everyone; retest the whole chapter |
| Optional help (hints, assist mode, skip) | Challenge for those who opt in | Needs UI; must not shame |
| Dynamic difficulty | Challenge per player | Can feel patronising or, if discovered, unfair |

**Generosity defaults (starting values for platformers, gk):** coyote time 80–120 ms (jump still allowed after leaving a ledge), jump input buffer 100–150 ms, hazard hitboxes 70–85% of their visual size, player hurtbox slightly smaller than the sprite. Celeste's developers have described several of these "forgiveness" tricks publicly (gk).

### 4.2 Assist modes and difficulty options

| Approach | Example (gk) | When to use |
|---|---|---|
| Classic difficulty select | Many action games | Clear audience split; let players change it any time |
| Assist mode with sliders | Celeste (game speed, invincibility, infinite stamina) | Skill games where finishing the story matters |
| Granular accessibility options | The Last of Us Part II (60+ options) | Big games; see [[Accessibility as Motivation and Retention]] |
| Optional helper item/character | Super Mario "Super Guide", Cuphead's simple mode in some versions | Family games |
| Skip after N fails | Several puzzle and narrative games | When content past the wall matters more than beating it |
| Hint economy | Puzzle games | Hints earned by play; first hint free |

Copy rules that avoid shame:

- Offer help as **a choice, not a judgement**: "Want a hint?" not "This seems too hard for you".
- Never brand easy modes with insults ("Baby mode"). Use neutral names ("Story", "Relaxed", "Assist").
- Do not lock achievements or cosmetics behind not using assists unless the audience is explicitly competitive; if you do, say so up front.

### 4.3 Dynamic difficulty adjustment (DDA)

DDA changes challenge based on player performance. Research (Hunicke 2005 "The case for dynamic difficulty adjustment in games"; later work on rubber-banding in racing) shows it can increase completion, but players who notice it may feel cheated.

| DDA style | How | Risk |
|---|---|---|
| Hidden assist after repeated fails | After 3 fails on the same step, widen a platform 5%, slow a hazard 5% | Low, if gentle and capped |
| Item drop tuning | More health drops when low on health (Resident Evil 4 and many shooters are often cited, gk) | Low |
| Rubber-banding | AI racers slow when ahead, speed up when behind (Mario Kart, gk) | Experts feel robbed when obvious |
| Opponent selection | Matchmaking against suitable bots/players | Bots must be disclosed in some contexts; see section 5 |
| Content selection | Pick easier puzzle seeds after fails | Must not loop players on easy content forever |
| **Monetised DDA** | Raise difficulty to push boosters, or vary difficulty by spend | **Avoid.** Seen as manipulation; patents on spend-aware matchmaking drew strong criticism (gk) |

Rules for ethical DDA:

1. **Only help, never hinder** unless the player has opted into "adaptive challenge".
2. **Cap the help** (for example, at most 15% easier than baseline).
3. **Decay it**: after a clear, step back towards baseline.
4. **Never tie difficulty to spending** or to whether the player is likely to pay.
5. **Log it** so you can tell whether a clear came from skill or assist.

### 4.4 Luau: gentle assist after repeated fails (Roblox obby)

Not run — check before use. Server-side; the client only renders.

```lua
--!strict
-- ServerScriptService/AssistService.server.lua
-- Gives a small, capped, decaying assist on a stage after repeated fails.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local AssistChanged = Instance.new("RemoteEvent")
AssistChanged.Name = "AssistChanged"
AssistChanged.Parent = ReplicatedStorage

local FAILS_BEFORE_ASSIST = 3
local STEP_PER_FAIL = 0.05   -- 5% per fail past the threshold
local MAX_ASSIST = 0.15      -- never more than 15%
local DECAY_ON_CLEAR = 0.5   -- halve assist after a clear

type StageState = { fails: number, assist: number }
local state: { [Player]: { [number]: StageState } } = {}

local function get(player: Player, stage: number): StageState
	local p = state[player]
	if not p then
		p = {}
		state[player] = p
	end
	local s = p[stage]
	if not s then
		s = { fails = 0, assist = 0 }
		p[stage] = s
	end
	return s
end

local AssistService = {}

function AssistService.OnFail(player: Player, stage: number)
	local s = get(player, stage)
	s.fails += 1
	if s.fails >= FAILS_BEFORE_ASSIST then
		s.assist = math.min(MAX_ASSIST, (s.fails - FAILS_BEFORE_ASSIST + 1) * STEP_PER_FAIL)
		AssistChanged:FireClient(player, stage, s.assist)
	end
end

function AssistService.OnClear(player: Player, stage: number)
	local s = get(player, stage)
	s.fails = 0
	s.assist *= DECAY_ON_CLEAR
	if s.assist < 0.01 then
		s.assist = 0
	end
	AssistChanged:FireClient(player, stage, s.assist)
end

function AssistService.GetAssist(player: Player, stage: number): number
	return get(player, stage).assist
end

Players.PlayerRemoving:Connect(function(player)
	state[player] = nil
end)

return AssistService
```

Apply the assist only to things that do not affect other players: the local player's moving-platform speed (if platforms are client-simulated), a slightly larger landing pad visual and hitbox owned by the server, or a brief ghost-path hint. In competitive obbies with leaderboards, **do not apply assists to timed runs**; mark the run as assisted instead.

### 4.5 TypeScript: hint ladder for puzzles and apps

Not run — check before use.

```ts
// hintLadder.ts — escalating hints: nudge → direction → answer.
export type HintLevel = 0 | 1 | 2 | 3;

export interface HintPolicy {
  idleMsBeforeOffer: number;   // offer, don't force
  failsBeforeOffer: number;
  maxFreeLevel: HintLevel;     // free hints up to this level
}

export const defaultPolicy: HintPolicy = {
  idleMsBeforeOffer: 45_000,
  failsBeforeOffer: 3,
  maxFreeLevel: 2,
};

export interface PuzzleProgress {
  fails: number;
  lastActionAt: number;
  hintLevel: HintLevel;
}

export function shouldOfferHint(p: PuzzleProgress, now: number, policy = defaultPolicy): boolean {
  if (p.hintLevel >= 3) return false;
  const idle = now - p.lastActionAt >= policy.idleMsBeforeOffer;
  const stuck = p.fails >= policy.failsBeforeOffer;
  return idle || stuck;
}

export function nextHint(p: PuzzleProgress, policy = defaultPolicy): { level: HintLevel; free: boolean } {
  const level = Math.min(3, p.hintLevel + 1) as HintLevel;
  return { level, free: level <= policy.maxFreeLevel };
}

export const hintCopy: Record<Exclude<HintLevel, 0>, string> = {
  1: "Look at the corners first.",          // nudge: where to look
  2: "The blue piece can only go one way.", // direction: what to try
  3: "Show the solution",                   // answer: explicit, opt-in
};
```

The same ladder works in software: after a user fails a form validation three times, offer an example value; after 45 s idle on an empty editor, show a template picker.

## 5. Matchmaking, bots and difficulty in multiplayer

- **New-player protection:** first matches against bots or other new players is now standard in mobile shooters and battle royales (gk). Disclose bots where rules or community norms expect it; Roblox games often label NPC opponents clearly.
- **Skill ratings:** Elo, Glicko-2 or TrueSkill estimate skill; show a separate, friendlier "rank" that rises with play. See [[Competition, Leaderboards and Social Comparison]] for visible rank design.
- **Loss streak protection:** after 3 losses in a row, match against slightly weaker opponents or bots. Many games do this (gk); it reduces rage-quits more than it hurts fairness, if capped.
- **Party mixing:** grouping friends of different skill is a difficulty problem. Use the highest or a weighted average rating, and give weaker players roles that matter.

## 6. Difficulty in apps and tools

| Game concept | App equivalent | Example pattern |
|---|---|---|
| Tutorial level | First-run checklist with a sample project | Linear and Notion templates ([[Onboarding Patterns That Work]]) |
| Checkpoint | Autosave + version history | Google Docs, Figma |
| Retry cost | How much work is lost on error | Form data kept after a failed submit |
| Assist mode | Simple/advanced view toggle | Settings with "Show advanced" |
| Hint | Contextual tip, example value, command suggestion | Inline help, "Did you mean /ban?" in Discord bots |
| Boss fight | Hard one-off setup (OAuth, DNS, permissions) | A wizard with a "test connection" button |
| Skill curve | Shortcuts revealed after repeated mouse use | "Tip: press Ctrl+K" after the 5th menu click |

For Discord bots specifically, the "wall" is usually **setup**: permissions, role hierarchy and channel choice. A `/setup` wizard that checks permissions and explains each failure in plain words removes most of it (see [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

## Decision guide

| If you see... | Then do... |
|---|---|
| High fail-to-quit at one step, many attempts | It's a wall: make failure cheaper first (checkpoint, faster respawn), then lower raw difficulty 10–20%, then add a breather before it |
| High time-to-clear, few attempts | It's confusion: clarify the goal (arrows, lighting, a line of text), not difficulty |
| Deaths cluster in one exact spot | Probably unfair: check hitboxes, camera, input lag, telegraphing |
| Experts bored, beginners quitting | Add optional hard routes or bonus goals (stars, time trials) and gentle hidden assists |
| Hint use high and clear rate still low | The hint is bad or the puzzle is ambiguous; rewrite |
| Players say "pay to win" or "rigged" | Remove any link between spend and difficulty; publish odds; check paid continues |
| Players finish fast and leave | Too easy or not enough mastery depth: add optional mastery goals, not harder required content |
| An app's setup step loses 40% of users | Treat it like a boss: split into steps, add a test button and a fix-it message per failure |

## What great looks like

- [ ] Each chapter/world has a written difficulty curve (saw-tooth), and the logged clear rates roughly match it.
- [ ] Every fail shows its cause within 1 second, and retry takes ≤ 3 s for precision content.
- [ ] No step has fail-to-quit above ~15% without a documented reason (for example, an optional challenge).
- [ ] Generosity defaults are in (coyote time, input buffer, forgiving hitboxes) and listed in a tuning file.
- [ ] Help is offered, never forced; copy is neutral; help options are reachable from the pause menu at any time.
- [ ] Any DDA only helps, is capped, decays and is logged; difficulty is never tied to spending.
- [ ] Assisted runs are excluded from or marked on competitive leaderboards.
- [ ] For apps: undo instead of confirm dialogs, autosave, progressive disclosure, and every error message says how to fix it.

## Worked example: fixing the wall at stage 14 of a Roblox obby

**Situation.** A 40-stage Roblox obby. Analytics (custom events via AnalyticsService funnel steps) show:

| Stage | Reach | Clear rate | Median attempts | Fail-to-quit |
|---|---|---|---|---|
| 12 | 10,000 | 95% | 2 | 3% |
| 13 | 9,500 | 93% | 3 | 4% |
| **14** | 8,850 | 71% | 11 | **24%** |
| 15 | 6,300 | 96% | 2 | 2% |

Death heatmap: 60% of stage 14 deaths happen on the second of three spinning bars.

**Diagnosis.** It's a wall (high attempts and high quit), with an unfair-looking cluster.

**Fixes, in order:**

1. **Clarity:** the spinning bar's collision box was the full Part size, but the visual had rounded ends. Shrink the hitbox to 80% of the visual (hazard generosity).
2. **Cheaper failure:** add a mid-stage checkpoint after bar 1. Respawn drops from ~25 s of replay to ~8 s.
3. **Breather:** move a later "rest" stage (a simple walk with a coin trail) to sit right after stage 14.
4. **Gentle assist:** use the Luau `AssistService` above to slow the bars 5% per fail after 3 fails, capped at 15%, only for the player's local copy (bars are client-animated, the server checks progress by checkpoint touches).
5. **Optional skip:** a "Skip stage" developer product exists. Keep it, but do not show the prompt until the 8th fail, and show the free assist first. Under the vault's ethics rules, the skip must never be the *only* help (see [[Dark Patterns and Ethical Monetization]]).

**Result to check after one week:** stage 14 fail-to-quit under 10%, median attempts 4–6, stage 15 reach up from 6,300 towards 7,800. If skip purchases fall, that is acceptable: the game was selling relief from a bug.

**Leaderboard rule:** speedrun times that used assist get a small icon and are excluded from the "Fastest" board; see [[Global Leaderboards with OrderedDataStore]] for storage.

## Worked example 2: a mobile match-3 / puzzle game with moves limits

**Situation.** A mobile puzzle game with 300 levels and lives. Level 47 has a 38% first-week fail-to-quit among players who reach it, and a big spike in "extra moves" purchases.

**Diagnosis.** The level is used as a monetisation gate (a "hard level" spike). Hard levels are standard in the genre (Royal Match and Candy Crush label some as "Hard" or "Super Hard", gk), but a 38% quit rate means it is costing more players than it monetises.

**Plan:**

| Change | Why |
|---|---|
| Label the level "Hard" before starting and give one free booster | Sets expectation (attribution: "it's meant to be hard") and lowers anxiety |
| Raise move count from 22 to 25 | Raw tuning; target first-try clear ~20%, clear within 5 tries ~70% |
| After 3 fails, the next attempt seeds a slightly friendlier starting board (capped) | Hidden help that only helps |
| "Out of moves" screen shows progress ("2 jellies left!") and offers +5 moves **once** per attempt, with a clear "Try again" button the same size | Near-miss on a *skill* outcome; no confirmshaming |
| Lives refill timer stays at 30 min/life, but a fail on a "Hard" level does not cost a life the first time | Cheaper failure on the spike |
| Remove "spend-aware" tuning if any exists in the codebase | Ethics and trust |

**Check:** compare 7-day retention and revenue per reaching player in an A/B test (see [[Pricing Experiments and A-B Tests for a Solo Product]] for experiment hygiene). A common outcome is slightly lower booster revenue at level 47 but more players reaching later levels where they spend over a longer life (unverified; measure your own).

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| "Make it easier" by lowering every number globally | Kills challenge for players who were fine; the problem was one step | Fix the specific wall; use the funnel per step |
| Adding a long death animation "for feel" | Retry cost goes up with every fail | Keep death feedback ≤ 0.5 s, then instant respawn |
| Hidden DDA that also makes things harder for good players | Feels like the game is cheating | Help-only, capped, decaying |
| Tying difficulty to purchase likelihood | Manipulative; review and legal risk | Same difficulty for every player at the same skill |
| Treating confusion as difficulty | Lowering numbers won't fix an unclear goal | Add signposting and clearer feedback |
| Showing a "buy skip" prompt on the first fail | Players read the hard part as a paywall | Offer free help first; prompt late and rarely |
| Ignoring sample size | 40 players is noise | Use confidence intervals before tuning |
| Assist mode named "Easy (for noobs)" | Shame stops people using it | Neutral names, reachable any time |
| One confirmation dialog per destructive action in an app | Users learn to click through | Undo with a toast |

## FAQ

**What clear rate should a normal level have?** As a start: early levels 90%+, mid-game 60–85% within a few attempts, optional challenge content can be 10–40%. Your genre's norms differ; compare neighbouring steps more than absolute numbers.

**Is DDA ethical?** Yes when it only helps, is capped, and is never tied to spending. Disclose adaptive challenge if it can make things harder.

**Should a speedrun or competitive mode allow assists?** Allow them, but mark or exclude assisted runs from rankings.

**How do I keep experts interested without losing beginners?** Optional difficulty on top of a fair main path: stars, time trials, hard routes, no-hit badges, higher difficulty modes after completion.

**Why do players say "unfair" when the numbers look fine?** Usually perception: unclear telegraphing, hitboxes bigger than visuals, input lag, camera problems, or randomness that decides the outcome. Fix fairness before difficulty.

**Do apps really need "difficulty design"?** Yes. The equivalent of a wall is a setup step or concept that a big share of users fail. The same funnel metrics apply.

**How many hints should be free?** A common start is "first hint level free, answer opt-in". In paid hint economies, earnable hints keep it fair.

**What about children?** Younger players need shorter retry loops, more visual cues, and fewer losses of progress. See [[Designing for Children and Teens - Developmental Psychology]].

## Pitfalls

- **Testing only with yourself or your team.** You know the solution. Watch fresh players.
- **Tuning on day-one data.** Early players are often your fans; wait for a broader cohort or segment by source.
- **Fixing the step after the real problem.** A wall can be caused by an earlier step that taught the wrong thing.
- **Mixing randomness and skill in the outcome.** If a random event can kill a perfect run, players blame the game. Keep randomness in *setup*, not in the final outcome.
- **Leaderboard pollution after adding assists.** Separate the boards.
- **"Hard levels" as monetisation gates.** They work short-term in some genres and damage trust and reviews long-term; measure retention, not only revenue.
- **Over-helping.** If every step auto-assists, mastery disappears. Cap and decay.

## Unverified / changes fast

- Generosity starting values (coyote time, buffers, hitbox percentages) are common practice from developer talks and posts, not a standard; marked (gk).
- Specific game examples (Celeste assist options, Resident Evil 4 adaptive difficulty, Mario Kart rubber-banding, Royal Match "Hard" levels) are from general knowledge (gk) as of 2026-12-01.
- The 15–20% fail-to-quit wall threshold is a suggested starting point, not a published benchmark.
- Spend-aware matchmaking patents are reported in press coverage (gk); whether any shipped product used them is unverified.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: Schell's *The Art of Game Design* (interest curves), Koster's *A Theory of Fun* (learning as fun).
- [[Talks, Courses and Channels Worth Your Time]]: GDC level design and "juice" talks.
- [[Architecture Case Studies - Games and Roblox]]: how games structure progression data.
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]: obby stage design in practice.

## Sources

- Csikszentmihalyi, M. *Flow: The Psychology of Optimal Experience* (1990) — flow conditions (from knowledge).
- Hunicke, R. "The case for dynamic difficulty adjustment in games" (ACE 2005) — DDA (from knowledge).
- Clark, L. et al. "Gambling near-misses enhance motivation to gamble and recruit win-related brain circuitry", *Neuron* (2009) — near-miss effect (from knowledge).
- Weiner, B. attribution theory; Bandura, A. self-efficacy (1977) — attribution and persistence (from knowledge).
- Sweller, J. cognitive load theory (1988) — intrinsic vs extraneous load (from knowledge).
- Kahneman, D. and Tversky, A. prospect theory (1979) — loss aversion (from knowledge).
- Schell, J. *The Art of Game Design* — interest curve (from knowledge).
- No web sources were needed for this note's facts; game examples are general knowledge, checked for plausibility 2026-12-01.

## Related

- [[Core Loops, Progression and Rewards]] · [[First-Time User Experience]] · [[Accessibility as Motivation and Retention]]
- [[Competition, Leaderboards and Social Comparison]] · [[Designing for Children and Teens - Developmental Psychology]] · [[Churn, Lapsed Users and Win-back Psychology]]
- [[Game Feel and Juice]] · [[Game Testing and QA]] · [[Testing Roblox Games]] · [[Tilemaps and Level Design Workflow]]
- [[Dark Patterns and Ethical Monetization]] · [[Engagement Metrics and Benchmarks]] · [[Laws of UX]]
- [[Player & User Psychology MOC]]
