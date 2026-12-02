---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, trends, game-design, market]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "What wins on Roblox in 2025-2026: record games (Grow a Garden, Steal a Brainrot), October 2026 charts and genre shares, why the hits work, a genre playbook table (loop, systems, monetisation, risks) and how a small team should pick and research a game idea."
use-when: ["choosing what kind of Roblox game to build next", "pitching a twist on a trending genre", "researching current Roblox charts and competitors", "planning systems for a simulator, steal-a, survival, tycoon or battlegrounds game"]
stack: [roblox]
level: beginner
---

# Trending Genres and Top Games 2025-2026

> [!summary] TL;DR
> - 2025 was the year of **Grow a Garden** (~22M concurrent, Aug 2025) and **Steal a Brainrot** (first game past 25M, Oct 2025). Platform peaked at ~47M concurrent.
> - October 2026 (bloxodes): "Steal an egg"-style games, MM2, Brookhaven, Adopt Me!, 99 Nights in the Forest, Blox Fruits, RIVALS lead. **Simulation 37.1%** of players (falling), **Survival 15.1%** (rising).
> - Winning formula: **familiar loop + one clear twist + social conflict/co-op + daily return hooks + weekly updates**.
> - Charts turn over fast: 28% of top-100 games (Aug 2026) launched in the prior 90 days. Ship a small version in weeks.
> - Live numbers change hourly — check Roblox's **Top Playing Now** / **Top Trending** charts before deciding.

## Use this note when
- You're choosing a genre or idea.
- You want the systems list for a genre before scoping.
- Read instead: [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] to build the core loop; [[Roblox Audience and Virality]] and [[Mobile Game Trends 2025-2026]] for audience context; [[What to Build - Small Dev Takeaways]] for scoping.

Snapshot as of late 2026. Third-party trackers below disagree on methodology.

## Records of the 2025 boom

| Game | Peak | Notes |
|---|---|---|
| **Grow a Garden** | ~22M concurrent (23 Aug 2025) | Built in days by a 16-year-old (BMWLux); Splitting Point joined at ~500 CCU and ran weekly updates; ~1M CCU within a month |
| **Steal a Brainrot** | 24.1M (Sep 2025), ~25.4M (Oct 2025) | First game past 25M; meme "brainrot" characters + stealing from other players' bases |
| Platform | 45–47.4M concurrent (Aug 2025) | More than all of Steam at the time |
| 99 Nights in the Forest | — | Named among the big Aug 2025 games; still top-5 by average players in Oct 2026 |

Both 2025 giants faded from their peaks: Grow a Garden reportedly left the top 10 by Dec 2025; Steal a Brainrot lost ~30% of monthly visits from its peak by then.

## October 2026 (bloxodes.com, average concurrent players)
1. Steal an egg — 1.28M (falling)
2. Murder Mystery 2 — 423K (biggest gainer)
3. Brookhaven RP — 362K
4. Adopt Me! — 228K
5. 99 Nights in the Forest — 194K
6. Blox Fruits — 174K
7. RIVALS — 162K
8. Steal a Brainrot — 159K
9. Jujutsu Shenanigans — 131K
10. +1 Speed Keyboard Escape | Candy & Chocolate — 114K

Genre share (Oct 2026): **Simulation 37.1%** (falling), **Survival 15.1%** (rising, Halloween spike), Roleplay & Avatar Sim 10.8%, Action 7.3%; Sports & Racing climbing since late Aug. Top 10 hold ~29% of all players. Weekends average ~50% more players than weekdays.

Other 2026 names that recur in coverage: Fish It!, Plants vs Brainrots, Sell Lemons, Kick a Lucky Block, Dandy's World, Dress to Impress, "Break and Steal an Egg" (new Oct 2026), DONT SPLASH / Throw Food For Animals (trending per datarefs — *unverified*). **Dead Rails**: not in the October 2026 chart sources found — *unverified* (see [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]).

Earlier 2026 data points (search summaries, 2026-12-01): Brookhaven RP led live charts in February 2026 with nearly 462K concurrent; **Grow a Garden 2** reached ~508.4K concurrent in June 2026. On 18 Nov 2026 the games created in October–November held ~629,690 players, ~16% of the Top Playing Now total (GGRecon).

## November 2026 snapshot (added 2026-11-28)

Sources disagree; treat as direction, not exact numbers.

| Source (date) | Finding |
|---|---|
| datarefs (data recorded 4 Nov 2026) | **Steal an Egg** ~981.6K active players, Brookhaven ~285.5K, Blox Fruits ~281.1K |
| bloxodes October report | Steal an egg lost ~501K players over October — more than the two biggest gainers gained combined |
| GGRecon (18 Nov 2026) | **30 of the 99** games on Top Playing Now were created in October or November 2026; new entries include *Volley Bomb* (1 Nov) and *Realistic Ragdoll MMA* (5 Nov); **ragdoll-physics** games are a noticeable share of new hits |
| Secondary 2026 listicles | *Escape Tsunami For Brainrots!* often over 600K concurrent; MM2 ~538K and *Grow a Garden 2* ~454K live players in an Aug 2026 article — dates and methods **unverified** |

Reading: the "Steal a ___" wave is still the biggest single genre block but **decaying**; the churn rate (30% of the chart under two months old) is even higher than RDC 2026's "28% launched in the prior 90 days"; physics comedy (ragdolls, throwing, knock-back sports) is the visible rising theme going into December 2026. Christmas/winter events will distort December charts — compare like with like.

### Trend lifecycle (how to time an entry)

| Phase | Signs on the charts | What a solo dev should do |
|---|---|---|
| Spark | 1–2 new games with the theme in Up-and-Coming; TikTok clips | Prototype in a weekend; don't commit yet |
| Wave | 5–20 clones in Top Trending within 2–4 weeks | Ship a twisted version **within 2–3 weeks** or skip |
| Peak | Theme holds several top-10 slots; leader's CCU flattens | Only enter with a genuinely different twist |
| Decay | Leader losing players month on month (Steal an egg, Oct 2026) | Borrow the loop, change the theme |
| Evergreen | Survives a year (Brookhaven, Adopt Me!, Blox Fruits, MM2) | Learn their retention systems; don't fight them head-on |

## Why these games work
- **Remix model** (Naavik, Jul 2025): take proven mobile/Facebook F2P loops (farming, gacha, timers, collection) and rebuild them for Roblox's 3rd-person, social, avatar-driven format.
- **"Steal a ___" / collect-upgrade-steal**: idle income + visible bases + raiding others = conflict, revenge loops and friend invites (co-play signal). Spawned a wave of clones (Steal an egg, Break and Steal an Egg).
- **Grow a Garden**: universal "watch it grow" fantasy, **offline progress** (plants grow while away), rotating rare seed stock → strong daily return.
- **Survival co-op (99 Nights)**: survival share jumped with Halloween events in Oct 2026; the co-op-with-friends appeal is an interpretation, not a sourced design analysis — see [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] for the teardown (*partly unverified*).
- **Meme IP + speed**: brainrot characters spread via TikTok/YouTube; teams ship fast and update weekly.
- **Live-ops standard**: battle passes, limited-time events, admin-abuse events, collection economies.
- Platform reality: 28% of top-100 games (Aug 2026) launched in the prior 90 days — trends die fast, so the first good version plus fast updates wins.

These map directly to the discovery signals: offline growth and rotating stock → D2–7/D8–28 play days; raiding and co-op → co-play days; instant first reward → low bounce ([[Discovery and the Algorithm]]).

## Genre playbook

| Genre | Core loop | Must-have systems | Monetisation | Risks | Read |
|---|---|---|---|---|---|
| **Simulator / clicker** | Collect → upgrade → rebirth → hatch | Data, economy maths, eggs+odds, pets, rebirth, daily rewards | 2× pass, luck, currency packs, auto-collect | Saturated; numbers inflation; odds rules | [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] |
| **Steal-a / base raid** | Earn idle income → defend base → steal from others | Plots, server-authoritative stealing with timers/locks, offline income, leaderboards | Base locks, speed, exclusive brainrots/units | Exploits (remote stealing), toxicity, clone wave | [[Client-Server Architecture and Remote Security]] |
| **Farming / growing** | Plant → wait → harvest → sell → rare seeds | Timers on server time, offline growth, rotating shop stock, trading | Seed packs, growth speed, garden slots | Trading dupes (session lock!) | [[DataStores, Session Locking and ProfileStore]] |
| **Tycoon** | Buy droppers/conveyors → more income → expand | Plot ownership, purchase buttons, rebirth | 2× cash, auto-collect, VIP areas | Low long-term retention without prestige | [[Core Loops, Progression and Rewards]] |
| **Survival co-op** | Gather → build → survive nights → progress | NPC waves, day/night, crafting, co-op scaling | Classes/kits, cosmetics, revives | Content burn; server perf with NPCs | [[NPCs, Pathfinding and AI Behaviour]] |
| **Roleplay / hangout** | Express → socialise → own homes/cars | Houses, vehicles, avatar editor, jobs | Passes for houses/vehicles, cosmetics | Age-banded chat limits (2026); moderation | [[Monetisation Policy, Safety and Age Rules]] |
| **Battlegrounds / fighting** | Fight → learn moves → rank up | Combat with server validation, combos, ragdolls | Characters/move sets, cosmetics | Hit-reg complaints; exploiters | [[Combat, Hitboxes and Server Authority]] |
| **Shooter (RIVALS-like)** | Match → aim → win → unlock | Hitscan + lag comp, matchmaking, ranked | Weapon skins, battle pass | Needs high skill to build; Server Authority helps | [[MemoryStore and MessagingService]] |
| **Obby / tower** | Jump → checkpoint → finish | Checkpoints saved, skip-stage products, timers | Skip stage, gravity coil, trails | Low depth; heavy competition | [[Performance, Streaming and Mobile]] |
| **Horror / story** | Explore → escape → story beats | Monster AI, scripted events, lobbies | Revives, cosmetics, paid chapters | Finite content (not penalised by RFY) | [[Discovery and the Algorithm]] |
| **Tower defense** | Place units → survive waves → unlock units | Many-unit performance, gacha units, waves | Unit summons (odds rules), passes | Odds compliance, perf | [[NPCs, Pathfinding and AI Behaviour]] |

## How to research what's hot
1. Roblox **Charts** (Top Playing Now, Top Trending, Up-and-Coming) daily for a week; note genre and the "twist".
2. Play the top 3 in a genre for 20 minutes each; write down the first-session funnel (what you do in the first 60 s, first purchase prompt, first reason to come back).
3. Check third-party trackers (bloxodes, RoMonitor-style stats sites) for trend direction, not exact numbers.
4. Watch TikTok/YouTube clips: which *moments* get shared (steals, rare hatches, fails)? Design for those moments.
5. Look for **under-served twists**: a proven loop + a new theme/verb (food, animals, vehicles, sports) you can show in one thumbnail.

## Lessons for a small team
1. Pick a proven loop; add one clear twist you can explain in a thumbnail.
2. Ship a minimal playable version in weeks, not months; iterate on retention data ([[Discovery and the Algorithm]]).
3. Build social pressure (raids, trading, co-op) — but respect odds/trading rules ([[Monetisation Policy, Safety and Age Rules]]).
4. Plan weekly content drops and seasonal events from day one ([[Analytics, Live Ops and Events]]).
5. Expect decay; design for D8–28 retention, not only the launch spike.
6. Use original art and names — meme IP spreads fast but copyrighted IP gets taken down.
7. Make the game hold up on a cheap phone; most of the audience is there ([[Performance, Streaming and Mobile]]).

## Worked example

Turns the late-2026 **"Steal an Egg"** trend into a twist on the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — without cloning it. The twist: **Egg Heist**. Eggs you buy don't hatch instantly; they **incubate on your plot** (real time, continues offline), and while incubating other players can **carry them off** if your plot isn't locked. Hatched pets are safe forever. This borrows the trend's conflict and revenge loop while keeping the simulator's collect → upgrade → rebirth core.

### Step 1 — Design on one page

| Question | Answer |
|---|---|
| Thumbnail moment | Avatar running with a glowing egg on their head, owner chasing |
| Why come back tomorrow | Eggs finish incubating offline (D1/D2–7 play days) |
| Social signal | Stealing creates revenge + "guard my base" co-play with friends |
| Fairness limits | Max 1 egg carried; carry is slow (walk speed −40%); steals only from plots with an owner online; a **60 s lock** button per player every 5 min; newly bought eggs are safe for 2 minutes |
| What is never stealable | Hatched pets, Coins, anything bought **directly** with Robux |
| Monetisation | Extra incubator slot pass, incubation speed boost (non-random — no odds rules), cosmetic egg skins. **Not** "steal protection" sold for Robux — that makes paying a requirement to play safely |
| Policy check | Eggs stay paid random items if Coins are Robux-buyable: odds shown at purchase and the PolicyService gate from [[Monetisation Policy, Safety and Age Rules]] still applies. A stolen egg's odds were disclosed to the buyer; the thief hatches it with the same odds |
| Exploit surface | Remote stealing from across the map, teleport-carry, dupes on leave |

### Step 2 — The HeistService module

Server-authoritative: the client sends only `Grab(plotIndex, slot)` and `Lock()`. The server checks distance from the server-side character position, ownership, lock timers and carry state. Plots are `workspace.Plots[n]` with an `Owner` attribute (UserId), as in the walkthrough's "Steal-a-style bases" extension.

Not run — check before use.

```lua
--!strict
-- server/Services/HeistService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

export type Incubating = { eggId: string, readyAt: number, safeUntil: number }

local MAX_SLOTS = 6
local GRAB_RANGE = 10 -- studs from the incubator pad
local DROP_RANGE = 12 -- studs from your own plot's drop zone
local LOCK_SECONDS = 60
local LOCK_COOLDOWN = 300
local CARRY_SPEED_FACTOR = 0.6

local plotsFolder = workspace:WaitForChild("Plots") :: Folder
local carrying: { [Player]: { egg: Incubating, fromUserId: number } } = {}
local lockedUntil: { [Player]: number } = {}
local lockReadyAt: { [Player]: number } = {}

local function plotOf(player: Player): Model?
	for _, plot in plotsFolder:GetChildren() do
		if plot:GetAttribute("Owner") == player.UserId then
			return plot :: Model
		end
	end
	return nil
end

local function rootPos(player: Player): Vector3?
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	return if root then root.Position else nil
end

local function setCarrySpeed(player: Player, on: boolean)
	local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.WalkSpeed = if on then 16 * CARRY_SPEED_FACTOR else 16
	end
	player:SetAttribute("CarryingEgg", on)
end

local HeistService = {}

-- Called by EggService after a successful purchase instead of rolling immediately.
function HeistService.addIncubating(player: Player, eggId: string, incubateSeconds: number): boolean
	local data = PlayerData.get(player) :: any
	if not data then
		return false
	end
	data.Incubators = data.Incubators or {}
	if #data.Incubators >= MAX_SLOTS then
		return false
	end
	local now = os.time()
	table.insert(data.Incubators, { eggId = eggId, readyAt = now + incubateSeconds, safeUntil = now + 120 })
	PlayerData.changed(player, "Incubators")
	return true
end

function HeistService:Start()
	local grab = Remotes.event("HeistGrab")
	local lock = Remotes.event("HeistLock")
	local limiter = RateLimit.new(2, 4)
	local checkPlot = Guard.int(1, #plotsFolder:GetChildren())
	local checkSlot = Guard.int(1, MAX_SLOTS)

	grab.OnServerEvent:Connect(function(thief: Player, rawPlot: unknown, rawSlot: unknown)
		if not limiter.allow(thief) or carrying[thief] then
			return
		end
		local okP, plotIndex = checkPlot(rawPlot)
		local okS, slot = checkSlot(rawSlot)
		if not okP or not okS or not plotIndex or not slot then
			return
		end
		local plot = plotsFolder:FindFirstChild(`Plot{plotIndex}`) :: Model?
		local ownerId = plot and plot:GetAttribute("Owner")
		local owner = if typeof(ownerId) == "number" then Players:GetPlayerByUserId(ownerId) else nil
		if not plot or not owner or owner == thief then
			return -- empty plot, offline owner, or own plot
		end
		if (lockedUntil[owner] or 0) > os.clock() then
			return
		end
		local pad = plot:FindFirstChild(`Incubator{slot}`) :: BasePart?
		local pos = rootPos(thief)
		if not pad or not pos or (pos - pad.Position).Magnitude > GRAB_RANGE then
			return -- server-side distance check: no remote stealing
		end
		local ownerData = PlayerData.get(owner) :: any
		local egg: Incubating? = ownerData and ownerData.Incubators and ownerData.Incubators[slot]
		if not egg or egg.safeUntil > os.time() or egg.readyAt <= os.time() then
			return -- missing, still protected, or already hatchable (hatched pets are never stealable)
		end
		-- Move the egg out of the owner's data FIRST, so it can't exist twice.
		table.remove(ownerData.Incubators, slot)
		PlayerData.changed(owner, "Incubators")
		carrying[thief] = { egg = egg, fromUserId = owner.UserId }
		setCarrySpeed(thief, true)
	end)

	lock.OnServerEvent:Connect(function(player: Player)
		if not limiter.allow(player) then
			return
		end
		local now = os.clock()
		if (lockReadyAt[player] or 0) > now then
			return
		end
		lockedUntil[player] = now + LOCK_SECONDS
		lockReadyAt[player] = now + LOCK_COOLDOWN
		player:SetAttribute("LockedUntil", os.time() + LOCK_SECONDS) -- UI countdown
	end)

	-- Deliver carried eggs when the thief reaches their own drop zone (server polls; no client claim).
	task.spawn(function()
		while true do
			task.wait(0.5)
			for thief, carry in carrying do
				local plot = plotOf(thief)
				local drop = plot and plot:FindFirstChild("DropZone") :: BasePart?
				local pos = rootPos(thief)
				if drop and pos and (pos - drop.Position).Magnitude <= DROP_RANGE then
					local data = PlayerData.get(thief) :: any
					if data then
						data.Incubators = data.Incubators or {}
						if #data.Incubators < MAX_SLOTS then
							carry.egg.safeUntil = os.time() + 120
							table.insert(data.Incubators, carry.egg)
							PlayerData.changed(thief, "Incubators")
						end -- full: egg is lost (tell the player before they grab — UI shows free slots)
					end
					carrying[thief] = nil
					setCarrySpeed(thief, false)
				end
			end
		end
	end)

	-- Thief dies or leaves while carrying: the egg returns to its owner if online, otherwise is lost.
	local function dropCarry(thief: Player)
		local carry = carrying[thief]
		carrying[thief] = nil
		if not carry then
			return
		end
		local owner = Players:GetPlayerByUserId(carry.fromUserId)
		local ownerData = owner and PlayerData.get(owner) :: any
		if owner and ownerData and ownerData.Incubators and #ownerData.Incubators < MAX_SLOTS then
			table.insert(ownerData.Incubators, carry.egg)
			PlayerData.changed(owner, "Incubators")
		end
	end
	Players.PlayerRemoving:Connect(function(p: Player)
		dropCarry(p)
		lockedUntil[p] = nil
		lockReadyAt[p] = nil
	end)
	Players.PlayerAdded:Connect(function(p: Player)
		p.CharacterAdded:Connect(function(char: Model)
			local hum = char:WaitForChild("Humanoid") :: Humanoid
			hum.Died:Connect(function()
				dropCarry(p)
			end)
		end)
	end)
end

return HeistService
```

Hatching: a separate `HatchReady(slot)` remote checks `readyAt <= os.time()`, removes the incubator entry, rolls with the disclosed odds (the walkthrough's `Economy.rollEgg`, or `Odds.roll` with policy gating) and stores the pet by UUID — same pattern as `EggService`.

**Dupe safety:** an egg lives in exactly one place at a time — the owner's profile, the server-only `carrying` table, or the thief's profile. Because `carrying` is in memory, a server crash mid-carry loses that egg (acceptable: it's a 10-second window). Never let the client report "I delivered it".

### Step 3 — Tune and ship small

1. Ship with 3 plots per 12-player server and incubation 5–30 minutes; watch steals per player per session (custom analytics event, [[Discovery and the Algorithm]]). If new players are robbed more than ~2× per session, raise `safeUntil` for players under rebirth 1.
2. Clip-worthy moments: the chase, the last-second lock. Add a sound and a big "THIEF!" alert for the owner.
3. Weekly drop: a new egg theme each Friday (weekend traffic is ~50% higher).
4. Exploit pass: fire `HeistGrab(1, 1)` from across the map (must fail), teleport-carry with a speed exploit (drop zone check still needs the server position — add a server-side max speed check if teleporting appears), leave mid-carry (egg returns to owner).

## What great looks like (a validated game idea)

Before writing code, an idea should pass every row:

| Check | Pass |
|---|---|
| One sentence | "Verb + object + twist" fits in one sentence and one thumbnail ("Steal glowing eggs before they hatch") |
| Proven loop | The core loop exists in at least one game holding top-100 slots for 3+ months |
| Direction | The theme is in Spark or Wave phase (rising), or you're borrowing an Evergreen loop with a fresh theme |
| Clip moment | You can name the 5-second moment people will record |
| Return reason | Something brings players back tomorrow (offline growth, timers, events, unfinished goals) |
| Co-play | Something is better with a friend (raid, co-op, trade, race) |
| Scope | A playable v1 is 2–4 weeks for your team; first weekly update is already planned |
| Safety | Paid items don't decide PvP; odds rules understood; nothing depends on text chat; original names and art |
| Phone | The core moment runs at 30+ FPS on a mid phone (ragdolls, NPC counts, particles budgeted) |

## Idea scoring sheet

Score 1–5 per row, multiply by weight, compare 3–5 ideas side by side.

| Criterion | Weight | 1 | 5 |
|---|---|---|---|
| Trend direction | 3 | Peaked/decaying | Spark/early wave |
| Loop proven | 3 | Untested | Several evergreen games use it |
| Twist clarity | 3 | Needs a paragraph | One thumbnail |
| Build cost for your team | 2 | 3+ months | Under 3 weeks |
| Return hooks | 2 | None | Offline progress + daily + events |
| Co-play | 2 | Solo only | Better with friends |
| Monetisation fit | 1 | Only pay-to-win options | Cosmetics/convenience fit naturally |
| Exploit surface | 1 | Physics PvP + trading | Server-only economy |

A 3–5 ideas comparison usually shows one clear winner; if two tie, prototype both for a weekend and keep the one testers play longest.

## Code: track a watchlist of games (CLI)

A small script that records current players for a list of games once a day, so trend direction comes from your own data rather than screenshots. It uses Roblox's **public games web API** (not Open Cloud), which has its own rate limits and can change without notice — keep it to a handful of requests per day.

Not run — check before use. Python 3.10+, standard library only.

```python
#!/usr/bin/env python3
"""trend_watch.py — append today's player counts for watched universes to a CSV."""
import csv, datetime, json, pathlib, urllib.request

# Universe IDs (not place IDs) of the games you watch; find them on each game's page/Creator Hub.
WATCH = {
    "GenreLeader": 0,
    "RisingTwist": 0,
}
OUT = pathlib.Path("trend_watch.csv")

ids = ",".join(str(v) for v in WATCH.values() if v)
url = f"https://games.roblox.com/v1/games?universeIds={ids}"
req = urllib.request.Request(url, headers={"User-Agent": "trend-watch-script/1.0"})
with urllib.request.urlopen(req, timeout=20) as resp:
    data = json.load(resp)["data"]

today = datetime.date.today().isoformat()
new_file = not OUT.exists()
with OUT.open("a", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    if new_file:
        w.writerow(["date", "universe_id", "name", "playing", "visits", "favorites"])
    for g in data:
        w.writerow([today, g["id"], g["name"], g.get("playing"), g.get("visits"), g.get("favoritedCount")])
print(f"Recorded {len(data)} games for {today}")
```

Run it once a day (cron / Task Scheduler) and chart week-over-week change: rising for 2+ weeks = wave; falling for 3+ weeks = decay. The response field names are from the long-standing public endpoint — **check** them before relying on the script.

## Second worked example: riding the ragdoll-physics wave

November 2026's visible rising theme is physics comedy ([[Making a Roblox Trend Game Fast]]). Example idea: **"Fling Volley"** — 2v2 volleyball where spikes ragdoll whoever they hit.

1. **Score it:** trend direction 5, loop proven 4 (volleyball/knockback games exist), twist clarity 5, build cost 3, return hooks 2 (weak — add a ranked ladder and daily challenges), co-play 5, monetisation 4 (ball skins, ragdoll effects, emotes), exploit surface 2 (physics PvP).
2. **Fix the weak rows:** add daily "trick shot" challenges with a streak; run ball physics on the **server** (ball owned by the server, `SetNetworkOwner(nil)`), with hits validated by distance and cooldown ([[Combat, Hitboxes and Server Authority]]); consider Server Authority mode for the arena.
3. **Phone budget:** max 4 ragdolls at once per court; ragdolls recover after 1.5 s; collision groups so ragdolled limbs don't collide with each other.
4. **Clip moment:** the spike that sends an opponent flying into the stands — design the camera and sound for it ([[Animation and VFX in Roblox]]).
5. **Thumbnail:** mid-air spike, opponent ragdolling, big impact VFX ([[Thumbnails, Icons and the Game Page]]).

## Common AI mistakes
- **Quoting chart numbers as current** without a date and source. Charts change hourly; always say "as of" and where from.
- **Recommending a clone of the #1 game** instead of a loop + twist.
- **Ignoring trend direction** (size alone says nothing about rising or falling).
- **Suggesting meme characters or brands you don't own** as the game's cast.
- **Treating 2025's giants as today's leaders** — both faded from their peaks by late 2025.
- **Forgetting phone performance** for physics-heavy trends.

## Pitfalls
- **Cloning the #1 game exactly** → you arrive late with less content; copycat thumbnails hurt discovery.
- **Building a big RPG as a first game** → never ships. See [[Scope Control and Game Jams]].
- **Ignoring safety rules** in social genres → age-banded chat changes how hangouts work.
- **Chasing a trend that peaked** — check direction (rising/falling), not just size.
- **Copying the trend's monetisation blindly** — "steal protection for Robux" in a steal game reads as pay-to-be-safe; sell convenience and cosmetics instead.
- **Stealing logic trusted to the client** ("I'm near the egg", "I delivered it") — the first exploit video kills the game. Server distance checks only (worked example).
- **Meme names you don't own** — "brainrot" characters made by others, or real brands, invite takedowns; make your own cast.
- **Ignoring physics cost** when riding the ragdoll trend — many ragdolls on a phone tank frame rate ([[Performance, Streaming and Mobile]]).

## FAQ

**Q: What's the hottest genre on Roblox right now (late 2026)?**
By players, "Steal a ___" / collect-upgrade-steal games still lead (Steal an Egg ~981.6K on 4 Nov 2026) but are declining; ragdoll-physics games are the visible rising theme in November 2026. Check Top Playing Now and Top Trending the week you decide.

**Q: How fast must I ship to catch a trend?**
Within the wave phase — roughly 2–3 weeks from the first clones. 30 of 99 Top Playing Now games (18 Nov 2026) were under two months old, so small, fast releases are normal.

**Q: Is it OK to clone a hit game?**
Copying loops and genres is normal; copying names, art, characters or thumbnails is not (IP takedowns and the "copycat art" discovery penalty). Add a twist you can show in one thumbnail.

**Q: Which genre is best for a solo dev's first game?**
A simulator or tycoon with a twist: the systems are well-documented in this vault, they run fine on phones, and they monetise without odds-heavy gacha. Avoid shooters and large RPGs first ([[Scope Control and Game Jams]]).

**Q: Does a steal mechanic cause policy problems?**
Not by itself, but don't let players steal anything bought directly with Robux, keep paid-random-item odds rules, and gate trading with `IsPaidItemTradingAllowed` ([[Monetisation Policy, Safety and Age Rules]]).

**Q: Do trends from TikTok matter more than Roblox's charts?**
They're the leading indicator; the charts confirm. Use clips to find the shareable *moment* and the charts to see whether the genre is rising or falling.

**Q: How do the 2026 age-checked chat rules affect trending social games?**
Roleplay and trading games now need text-free ways to cooperate (quick chat, emotes, trade windows) because many players can't chat with each other ([[Roblox Platform Changes and Roadmap 2025-2027]]).

**Q: Can I make money from a trend that fades in a month?**
Yes, if the build is cheap and you reuse your systems (data, shop, eggs) across games; plan for decay and keep the best performer updated. Long-term income comes from D8–28 retention, not the spike ([[Discovery and the Algorithm]]).

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — how top Roblox games structure plots, stealing and live ops
- [[Reference Repos - Roblox and Luau]] — open-source plot/tycoon and pet systems to study
- [[Cookbook - Luau and Roblox Recipes]] — plot ownership, distance checks and rate-limited remotes
- [[Errors and Fixes - Roblox and Luau]] — physics and character errors common in ragdoll/steal games
- [[Official Documentation Directory]] — discovery and analytics docs for judging a trend's fit
- https://create.roblox.com/docs/discovery — how charts and recommendations surface games
- https://www.ggrecon.com/articles/roblox-top-games-didnt-exist-before-october/ — November 2026 chart churn (search 2026-11-28)
- https://devforum.roblox.com/c/updates/announcements/36 — platform announcements that change what's viable

## Unverified / changes fast
- All chart numbers are snapshots; trackers disagree.
- Design analyses of 99 Nights and Dead Rails: now in [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] (many gameplay details still **unverified**).
- Some 2026 trending names (DONT SPLASH etc.) — **unverified**.
- November 2026 figures (datarefs 4 Nov, GGRecon 18 Nov) come from search snippets on 2026-11-28; Escape Tsunami For Brainrots!, MM2 ~538K and Grow a Garden 2 ~454K figures — dates/methods **unverified**.
- Trend lifecycle timings (2–3 week wave window) are rules of thumb, not measured.
- Feb 2026 Brookhaven (~462K) and Jun 2026 Grow a Garden 2 (~508.4K) figures — search summaries (2026-12-01), sources not opened.
- Public games API (`games.roblox.com/v1/games`) field names and rate limits — not documented as a stable API; check before use.
- No full-month November 2026 ranking was found (2026-12-01).

## Sources
- https://www.pocketgamer.biz/robloxs-steal-a-brainrot-becomes-first-game-to-surpass-25m-concurrent-players
- https://www.pocketgamer.biz/robloxs-peak-concurrent-user-count-hits-record-474m-as-steal-a-brainrot-and-grow-a-garden-compete
- https://www.pcgamer.com/games/sim/roblox-had-more-concurrent-players-than-the-entirety-of-steam-over-the-weekend-as-it-reeled-in-over-45-million-users
- https://respawn.outlookindia.com/gaming/gaming-news/robloxs-steal-a-brainrot-breaks-all-time-player-record
- https://steelseries.com/en-tw/blog/most-popular-games-in-roblox
- https://bloxodes.com/stats/reports/roblox-october-2026
- https://www.datarefs.com/?p=3220
- https://studiokrew.com/blog/top-roblox-games-august-2026/
- https://naavik.co/digest/predicting-the-next-big-hits-on-roblox/
- https://gamesbeat.com/janzen-madsen-interview/
- https://kotaku.com/steal-a-brainrot-roblox-empire-review-popular-memes-1851787027
- https://freesystems.substack.com/p/the-algorithm-behind-steal-a-brainrot
- https://about.roblox.com/newsroom/2026/01/roblox-expands-advertising-platform
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880
- https://www.ggrecon.com/articles/roblox-top-games-didnt-exist-before-october/ — 30 of 99 Top Playing Now games created Oct–Nov 2026, ragdoll trend (search snippet, 2026-11-28)
- https://www.datarefs.com/?p=3220 — 4 Nov 2026 player counts (search snippet, 2026-11-28)
- https://www.ggrecon.com/articles/roblox-top-games-didnt-exist-before-october/ — 629,690 players (16%) in games created Oct–Nov 2026, 18 Nov 2026 (search summary, 2026-12-01)
- https://everythingedinburgh.com/games/gaming/best-roblox-games/ and https://www.statista.com/statistics/1220905/roblox-most-visited-games — earlier 2026 figures (search results, 2026-12-01; not opened)

## Related
- [[Discovery and the Algorithm]] · [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Monetisation]]
- [[Roblox Audience and Virality]] · [[Core Loops, Progression and Rewards]] · [[Player Motivation Models]]
- [[What to Build - Small Dev Takeaways]] · [[Mobile Game Trends 2025-2026]] · [[Feature Ideas Bank]]
- [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] — loop, hooks and virality of two 2025 survival hits
- [[Making a Roblox Trend Game Fast]] · [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] · [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]
- [[Roblox Development MOC]]
