---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, teardown, game-design, survival, virality]
source: claude-chat
cssclasses: [sec-roblox]
type: teardown
summary: "Design breakdowns of two 2025 Roblox survival hits — Dead Rails (RCM Games, train journey through a zombie Wild West) and 99 Nights in the Forest (Grandma's Favourite Games, co-op campfire survival) — covering core loops, hooks, session shape, monetisation, why they spread, what to copy, and a strict-Luau run/night director you can adapt. Figures are marked by source and unverified items flagged."
use-when: ["designing a co-op survival or journey game on Roblox", "studying why a Roblox game went viral in 2025", "planning a run-based loop with meta progression (classes, currency)", "pitching a survival twist on a trend", "building a night-escalation or distance-progress director"]
stack: [roblox, luau, game-design]
level: intermediate
---

# Dead Rails and 99 Nights in the Forest — Design Breakdowns

> [!summary] TL;DR
> - Both are **short co-op survival runs with one clear number on screen** (distance to the end / night count) and a **meta currency that buys classes** between runs. Easy to understand in 5 seconds, a reason to replay for weeks.
> - **Dead Rails** (RCM Games): defend a steam train across an 1899 zombie Wild West, scavenge fuel and parts, fight at night. Spread via Roblox's own TikTok/Instagram/X posts in **late Feb 2025**, big YouTubers, and Trending/Up-and-Coming sorts (GameAnalytics). Peaks quoted at 200K+ then 600K+ CCU (undated in the source).
> - **99 Nights in the Forest** (Grandma's Favourite Games, New Zealand): keep a campfire alive, gather and craft, survive a monster at night, rescue lost children, reach night 99. Press-reported peak **14.2M concurrent** (PC Gamer); still top-5 by average players in Oct 2026 per [[Trending Genres and Top Games 2025-2026]].
> - What made them spread: **fear + friends** (clip-worthy panic), **visible progress**, **a fresh theme on a proven format**, and **sessions that end** (win or wipe) so players re-queue with friends.
> - Copy the structure, not the content: a run with escalating threat, a shared base to protect, a meta currency, and classes that change how a run plays.

## Use this note when
- You're designing a survival, horror-lite, or journey game.
- You want to understand 2025's survival wave and what still works in late 2026.
- Read instead: [[Trending Genres and Top Games 2025-2026]] for chart data; [[Roblox Audience and Virality]] for audience psychology; [[Core Loops, Progression and Rewards]] and [[Retention Mechanics That Work]] for general loop design; [[Vehicles and Physics Constraints]] if you build a train or cart.

> [!warning] Source quality
> Gameplay details below come from general knowledge of the games and community coverage unless a source is named. Treat anything marked **(unverified)** as a hypothesis to check by playing the current version.

## Dead Rails

### Facts with sources
| Fact | Source |
|---|---|
| Made by RCM Games; their most successful title by far | GameAnalytics blog (last updated 3 Sep 2026) |
| Setting: 1899 Wild West zombie apocalypse; defend a steam-powered train; scavenge fuel and parts; mounted turrets; "survival on rails" | GameAnalytics |
| Borrows from *Build A Boat For Treasure* and *a dusty trip* | GameAnalytics |
| Roblox official TikTok/Instagram/X promoted it in late Feb 2025 (TikTok clip 499K+ likes) | GameAnalytics |
| YouTubers Flamingo, KreekCraft, Thinknoodles, Sketch played it | GameAnalytics |
| Hit Top Trending and Up-and-Coming | GameAnalytics |
| Peak 200K+ CCU, later "over 600K this past weekend" (undated) | GameAnalytics |
| Later mode/event names in the title: `[ENDLESS]`, `[HEATWAVE]`, `[EVENT]` | RoWatcher / profitable.app listings |
| Late-2026 CCU in the tens of thousands, declining | RoWatcher / profitable.app (third-party trackers) |
| Revenue around $4M/year | RoWatcher estimate (third-party, **unverified**) |

### Core loop
1. **Lobby**: pick a class, form a party, enter a run.
2. **Drive**: keep the train fuelled (coal and burnable items) and moving toward the end of the line (a fixed distance — about 80 km, ending at a destination; **unverified**).
3. **Stop and scavenge**: towns, houses and landmarks along the track hold guns, ammo, fuel, bandages and valuables (**unverified** specifics).
4. **Sell and upgrade**: valuables sell for in-run money to buy gear (**unverified**).
5. **Night**: zombies and other enemies attack in waves; defend the train with weapons and turrets.
6. **End**: reach the destination (win) or everyone dies (wipe). Earn **bonds** (meta currency) based on what you did (**unverified**).
7. **Meta**: spend bonds on classes, then run again.

### Hooks
- **One number**: distance remaining. Every player understands progress instantly.
- **Mobile base**: the train is your base and your timer. Leaving it is a risk/reward choice (loot vs getting left behind).
- **Day/night rhythm**: calm scavenging → tense defence. Natural pacing without levels.
- **Landmarks** along a fixed route give "have you reached X yet?" talk and video titles (**unverified** exact landmarks).
- **Classes** change roles in a party (healer, fighter, support), which drives co-op talk.
- **Fresh theme on a known format** (journey games like *a dusty trip*) lowered the learning cost.

### Monetisation (unverified)
- Robux for classes and/or bonds; possibly passes for extra capacity. No confirmed breakdown found 2026-11-28.
- Run-based games monetise well through **class unlocks** (each is new content) and **revives** (emotional moment of loss).

## 99 Nights in the Forest

### Facts with sources
| Fact | Source |
|---|---|
| Peak player count **14.2 million** (concurrent, per headline) | PC Gamer article title |
| Developer Grandma's Favourite Games, based in New Zealand | PC Gamer (via search summary) |
| Named among the big Aug 2025 games; still top-5 by average players in Oct 2026 (~194K average) | [[Trending Genres and Top Games 2025-2026]] (bloxodes data) |
| Survival genre share rose with Halloween events in Oct 2026 | Same note |

### Core loop (unverified details)
1. **Spawn in the forest** with a small group around a **campfire**.
2. **Day**: gather wood, scrap, food; open chests; explore for points of interest.
3. **Feed the fire**: fuel keeps the fire alive and **upgrading it grows the safe area** and unlocks a crafting bench tier.
4. **Craft**: tools, beds, defences, better gear from scrap.
5. **Night**: a monster (the **Deer**) stalks players; light (a flashlight) is the main defence; cultists and wildlife add pressure. Leaving the light is dangerous.
6. **Rescue the lost children** held at camps around the map — the long-term objective alongside surviving.
7. **Goal**: survive until night 99. Meta currency (**diamonds**) earned by play buys **classes** with different perks; Robux can also buy them.

### Hooks
- **Title = goal**: "99 Nights" is the whole pitch. The night counter is the progress bar.
- **Safe zone you build**: the fire's radius is a visible, shared achievement; losing light is instant tension.
- **Fear without gore**: a stalking monster fits Roblox's young audience and produces scream-reaction clips.
- **Rescues** add story and a reason to explore.
- **Co-op roles**: someone gathers, someone guards, someone crafts.
- **Seasonal events** (Halloween 2025/2026) brought players back.

### Monetisation (unverified)
- Diamonds (earned + bought) → classes; class variety is the main spend.
- Possible extras: revives, cosmetics, event items. Check the current shop before quoting.
- If any class or item comes from random rolls bought with Robux (directly or via Robux-bought diamonds), the paid random item rules apply ([[Monetisation Policy, Safety and Age Rules]]).

## 2026 state of both games (checked 2026-11-28, third-party sources)

| Game | What happened in 2026 | Source |
|---|---|---|
| 99 Nights | **"The Forest Wakes Up"** content update released 2026-06-13: pick a **biome** and **hardcore mode** from the lobby, 8 collectible badges, 7 new default structures. The developers then announced a return to a **bi-weekly update cycle** | rocodes.gg update guide (search snippet) |
| 99 Nights | Scheduled events kept running in summer 2026 (one listed for 8–15 Aug 2026); about **260K players online** when a fan site captured its events page (late Jul 2026) | allthings.how events schedule (search snippet) |
| 99 Nights | Roblox ran a **Creator Spotlight** DevForum post on the studio and the game's story | devforum.roblox.com "Creator Spotlight: The Story Behind 99 Nights in the Forest" |
| Dead Rails | **Crafting system** update with a Travelling Merchant active **2026-03-01 to 2026-03-15** | Search summary of update trackers |
| Dead Rails | Further update/event in June 2026 (sources disagree: an event to 2026-06-21, "last updated 2026-06-16") | techwiser.com countdown, rotrends.com (search snippets) |

What this tells a small dev:
- **Live ops kept both alive.** A big content drop plus a predictable cadence (bi-weekly) is the pattern after the viral spike ([[Analytics, Live Ops and Events]]).
- **Player-chosen difficulty** (hardcore mode) and **map variety** (biome choice) are cheap ways to add replay value to a run game without new systems.
- **Badges as long-term goals** for players who have already "finished" the run.
- **Limited-time vendors** (Dead Rails' Travelling Merchant) create a reason to log in during a window — the same lever as rotating shops in simulators.
- Neither game is at its 2025 peak; current CCU numbers after mid-2026 were not found — check a live tracker before quoting.

## Why they went viral

| Factor | Dead Rails | 99 Nights |
|---|---|---|
| Understand in 5 s | Train, distance, zombies | Fire, nights, monster |
| Clip moments | Horde attacks on the train; getting left behind | Deer jumpscares; fire going out |
| Social | Party runs, class roles | Party runs, rescue objective |
| Platform push | Roblox's own socials (Feb 2025), Trending sorts | Huge discovery momentum mid-2025 (details **unverified**) |
| Creator content | Flamingo, KreekCraft etc. | Many YouTubers/TikTok (names **unverified**) |
| Session shape | 20–40 min runs (**unverified**) that end clearly | Long runs with clear checkpoints (nights) |
| Theme | Wild West + zombies (fresh on Roblox) | Cosy-scary forest camp |

Roblox discovery now rewards retention and engaged days over 28 days ([[Discovery and the Algorithm]]). Run-based co-op with meta progress produces **many short repeat sessions with friends**, which is exactly what those signals reward.

## What to copy (and what not to)

Copy:
- A **single progress number** in the HUD and the game title.
- A **shared base** that defines safety (train, fire, wall) and **grows** with team effort.
- **Day/night or calm/storm** rhythm for pacing.
- **Meta currency → classes** (new ways to play, not just bigger numbers).
- **Clear end states** with a results screen that shows what you earned and nudges "play again".
- **Seasonal events** reskinning the map and enemies.

Don't copy:
- Their names, monster designs, or map layouts — make your own theme. Players and Roblox notice clones; "99 Nights" spin-offs flooded search in 2025–2026 (RoWatcher listings).
- Paywalls that block finishing a run.
- Random paid rolls without proper odds disclosure.

Twists that still look open (opinion): survival on a **boat/airship** convoy, **underground** mining with a lamp-light base, **space station** oxygen as the "fire", **winter** journey with warmth as fuel.

## Code: a run director (distance + nights)

A server-side director that drives the phase (day/night), escalates threat per night, tracks distance for a journey game, and grants meta currency at the end. Server-authoritative; clients only display.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/RunDirector.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")

export type Phase = "Day" | "Night" | "Ended"
export type Config = {
	dayLength: number,         -- seconds
	nightLength: number,
	totalNights: number,       -- e.g. 99 for a long run, 10 for a short one
	targetDistance: number?,   -- studs; nil for non-journey games
	baseReward: number,
	rewardPerNight: number,
}
type SpawnFn = (night: number, budget: number) -> ()
type RewardFn = (player: Player, amount: number, won: boolean) -> ()

local stateRemote = Instance.new("RemoteEvent")
stateRemote.Name = "RunState"
stateRemote.Parent = ReplicatedStorage

local RunDirector = {}
RunDirector.__index = RunDirector

export type Director = typeof(setmetatable({} :: {
	config: Config, phase: Phase, night: number, distance: number,
	alive: { [Player]: boolean }, spawnEnemies: SpawnFn, reward: RewardFn, running: boolean,
}, RunDirector))

function RunDirector.new(config: Config, spawnEnemies: SpawnFn, reward: RewardFn): Director
	local self = setmetatable({
		config = config, phase = "Day" :: Phase, night = 0, distance = 0,
		alive = {}, spawnEnemies = spawnEnemies, reward = reward, running = false,
	}, RunDirector)
	return self
end

-- Threat budget grows per night: gentle early, steep late, capped for performance.
local function threatBudget(night: number): number
	return math.min(6 + night * 2 + math.floor((night / 10) ^ 2 * 8), 120)
end

function RunDirector.broadcast(self: Director)
	stateRemote:FireAllClients({
		phase = self.phase, night = self.night, total = self.config.totalNights,
		distance = self.distance, target = self.config.targetDistance,
	})
end

-- Called by your train/cart code each step with server-measured travel (never from a client).
function RunDirector.addDistance(self: Director, studs: number)
	if self.phase == "Ended" or studs <= 0 or studs > 500 then return end
	self.distance += studs
	local target = self.config.targetDistance
	if target and self.distance >= target then
		self:finish(true)
	end
end

function RunDirector.markDead(self: Director, player: Player)
	if self.alive[player] == nil then return end
	self.alive[player] = false
	for _, isAlive in self.alive do
		if isAlive then return end
	end
	self:finish(false) -- party wipe
end

function RunDirector.finish(self: Director, won: boolean)
	if self.phase == "Ended" then return end
	self.phase = "Ended"
	self.running = false
	local amount = self.config.baseReward + self.night * self.config.rewardPerNight
	for player in self.alive do
		if player.Parent then
			task.spawn(self.reward, player, if won then amount * 2 else amount, won)
		end
	end
	self:broadcast()
end

function RunDirector.start(self: Director, party: { Player })
	for _, p in party do self.alive[p] = true end
	self.running = true
	task.spawn(function()
		while self.running and self.night < self.config.totalNights do
			self.phase = "Day"
			Lighting.ClockTime = 12
			self:broadcast()
			task.wait(self.config.dayLength)
			if not self.running then return end

			self.night += 1
			self.phase = "Night"
			Lighting.ClockTime = 0
			self:broadcast()
			self.spawnEnemies(self.night, threatBudget(self.night))
			task.wait(self.config.nightLength)
		end
		if self.running then self:finish(true) end -- survived every night
	end)
end

-- Leavers count as dead so a run can't stall on an empty slot.
function RunDirector.watchLeavers(self: Director)
	Players.PlayerRemoving:Connect(function(player)
		self:markDead(player)
	end)
end

return RunDirector
```

Usage sketch: `local d = RunDirector.new({ dayLength = 90, nightLength = 60, totalNights = 10, targetDistance = nil, baseReward = 10, rewardPerNight = 5 }, spawnWave, grantBonds)`; `d:watchLeavers()`; `d:start(Players:GetPlayers())`. Grant currency through your profile layer ([[DataStores, Session Locking and ProfileStore]]); spawn enemies with the NPC manager in [[NPCs, Pathfinding and AI Behaviour]].

## Decision guide

| If you want… | Then |
|---|---|
| Short sessions for mobile | 10–20 min runs, 5–10 nights or a short route |
| Long-haul goals | Many nights with checkpoints and saved progress between sessions (watch save complexity) |
| Strong co-op | Shared base, class roles, revive-a-friend |
| Big spend without pay-to-win anger | Classes as new playstyles; cosmetics; revives with limits |
| Virality | Clip-friendly scares, a name that states the goal, launch with events and YouTuber outreach ([[Discovery and the Algorithm]]) |

## Checklist (for a game in this style)
- [ ] One progress number visible at all times.
- [ ] Shared base that grows; failure is visible and dramatic.
- [ ] Threat escalates per night/stage with a capped budget.
- [ ] Run end screen with rewards and a fast "play again".
- [ ] Meta currency → classes; first class unlock reachable in the first session.
- [ ] Odds disclosed for any paid randomness; policy checks.
- [ ] Original theme, names and monsters.
- [ ] Performance tested with full party and peak enemy count on phones.

## Worked example

Borrow the 99 Nights structure as a **timed "Night Survival" event mode** inside the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]. Every two hours (or when an admin starts it), the island goes dark for 5 short nights. Players collect **logs**, feed a **beacon** at the hatch area whose light radius is the safe zone, and survive shadow creatures. Surviving earns **Embers**, an event currency spent on a limited-time event egg. Original theme, same proven loop: one number on screen (night 3/5), a shared base that grows, a clear end.

### Step 1 — Event config

Not run — check before use.

```lua
--!strict
-- shared/EventConfig.luau (public)
local EventConfig = {
	EventId = "NightSurvival_2026_12", -- change per event run so rewards can't double-claim
	Nights = 5,
	DayLength = 45,       -- seconds of gathering
	NightLength = 40,     -- seconds of defence
	BeaconStartRadius = 30,
	BeaconMaxRadius = 70,
	RadiusPerLog = 2,
	BeaconDecayPerSecond = 0.5, -- radius lost per second at night
	LogPickupRange = 10,
	FeedRange = 14,
	MaxLogsCarried = 10,
	DarkDamagePerSecond = 8,    -- outside the light at night
	EmbersPerNight = 20,
	WinBonusEmbers = 100,
}
return EventConfig
```

### Step 2 — EventService: phases with the RunDirector

Reuse `RunDirector` from the Code section above with `totalNights = 5`. The event service adds the beacon, logs and rewards around it, and uses `DayNightService.setNightEvent` from [[Building, Terrain and Lighting Workflow]] for the lighting.

Not run — check before use.

```lua
--!strict
-- server/Services/NightEventService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local Shared = ReplicatedStorage.Shared
local EventConfig = require(Shared.EventConfig)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)
local DayNight = require(script.Parent.DayNightService)
local RunDirector = require(ServerScriptService.Server.RunDirector)

local beaconPart = workspace:WaitForChild("Map"):WaitForChild("Beacon") :: BasePart
local logFolder = workspace:WaitForChild("EventLogs") :: Folder

local NightEventService = {}

local active = false
local director: RunDirector.Director? = nil
local radius = EventConfig.BeaconStartRadius
local carried: { [Player]: number } = {}
local nightsSurvived: { [Player]: number } = {}

local function setRadius(r: number)
	radius = math.clamp(r, 0, EventConfig.BeaconMaxRadius)
	beaconPart:SetAttribute("Radius", radius) -- clients draw the light ring from this
	local light = beaconPart:FindFirstChildOfClass("PointLight")
	if light then
		light.Range = math.min(radius, 60) -- PointLight.Range max is 60 studs
	end
end

local function rootOf(player: Player): BasePart?
	local c = player.Character
	local r = c and c:FindFirstChild("HumanoidRootPart")
	return if r and r:IsA("BasePart") then r else nil
end
```

### Step 3 — Logs and feeding (validated, rate-limited)

Logs are server-spawned parts in `EventLogs`. Picking one up checks the server's view of distance; feeding checks distance to the beacon and that the player actually carries logs.

Not run — check before use.

```lua
--!strict
-- NightEventService.luau (continued)
local function bindRemotes()
	local pickup = Remotes.event("PickupLog")
	local feed = Remotes.event("FeedBeacon")
	local pickupLimit = RateLimit.new(4, 6)
	local feedLimit = RateLimit.new(2, 4)
	local checkLog = Guard.instance("BasePart", logFolder)
	local checkCount = Guard.int(1, EventConfig.MaxLogsCarried)

	pickup.OnServerEvent:Connect(function(player: Player, rawLog: unknown)
		if not active or not pickupLimit.allow(player) then
			return
		end
		local ok, inst = checkLog(rawLog)
		local root = rootOf(player)
		if not ok or inst == nil or not root then
			return
		end
		local log = inst :: BasePart
		if (log.Position - root.Position).Magnitude > EventConfig.LogPickupRange then
			return
		end
		if (carried[player] or 0) >= EventConfig.MaxLogsCarried then
			return
		end
		log:Destroy() -- first valid claim wins; a second request finds no instance
		carried[player] = (carried[player] or 0) + 1
		player:SetAttribute("Logs", carried[player])
	end)

	feed.OnServerEvent:Connect(function(player: Player, rawCount: unknown)
		if not active or not feedLimit.allow(player) then
			return
		end
		local ok, n = checkCount(rawCount)
		local root = rootOf(player)
		if not ok or n == nil or not root then
			return
		end
		if (beaconPart.Position - root.Position).Magnitude > EventConfig.FeedRange then
			return
		end
		local count = math.min(n :: number, carried[player] or 0)
		if count <= 0 then
			return
		end
		carried[player] -= count
		player:SetAttribute("Logs", carried[player])
		setRadius(radius + count * EventConfig.RadiusPerLog)
	end)
end
```

### Step 4 — Night pressure: decay and darkness damage on the server

One loop, once a second. At night the beacon shrinks and anyone outside its radius takes damage. Enemies come from the NPC manager in [[NPCs, Pathfinding and AI Behaviour]] via the director's `spawnEnemies` callback (pass it a budget; cap it).

Not run — check before use.

```lua
--!strict
-- NightEventService.luau (continued)
local function pressureLoop()
	while active do
		task.wait(1)
		local d = director
		if d and d.phase == "Night" then
			setRadius(radius - EventConfig.BeaconDecayPerSecond)
			for _, player in Players:GetPlayers() do
				local root = rootOf(player)
				local hum = root and root.Parent and root.Parent:FindFirstChildOfClass("Humanoid")
				if root and hum and hum.Health > 0 then
					local flat = (root.Position - beaconPart.Position) * Vector3.new(1, 0, 1)
					if flat.Magnitude > radius then
						hum:TakeDamage(EventConfig.DarkDamagePerSecond)
					end
				end
			end
		end
	end
end
```

### Step 5 — Rewards: once per event, saved in the session-locked profile

Embers are granted on the server at the end. `EventClaims[EventId]` in the profile makes the grant idempotent, so a crash-and-rejoin or a second `finish` call can't double-pay.

Not run — check before use.

```lua
--!strict
-- NightEventService.luau (continued)
local function grantEmbers(player: Player, _amount: number, won: boolean)
	local data = PlayerData.get(player) :: any
	if not data then
		return
	end
	data.EventClaims = data.EventClaims or {}
	if data.EventClaims[EventConfig.EventId] then
		return -- already rewarded for this event
	end
	local nights = nightsSurvived[player] or 0
	local embers = nights * EventConfig.EmbersPerNight + (if won then EventConfig.WinBonusEmbers else 0)
	data.EventClaims[EventConfig.EventId] = os.time()
	data.Embers = (data.Embers or 0) + embers
	PlayerData.changed(player, "Embers")
end

local function spawnShadows(night: number, budget: number)
	-- Hand off to NpcService with a capped count; e.g. NpcService.spawnWave("Shadow", math.min(budget, 30))
	local _ = night
	local _b = budget
end

function NightEventService.startEvent()
	if active then
		return
	end
	active = true
	carried, nightsSurvived = {}, {}
	setRadius(EventConfig.BeaconStartRadius)
	DayNight.setNightEvent(true)

	local d = RunDirector.new({
		dayLength = EventConfig.DayLength,
		nightLength = EventConfig.NightLength,
		totalNights = EventConfig.Nights,
		targetDistance = nil,
		baseReward = 0,
		rewardPerNight = 0,
	}, function(night: number, budget: number)
		-- a new night started: everyone alive survived the previous one
		for _, p in Players:GetPlayers() do
			local r = rootOf(p)
			local h = r and r.Parent and r.Parent:FindFirstChildOfClass("Humanoid")
			if h and h.Health > 0 and night > 1 then
				nightsSurvived[p] = (nightsSurvived[p] or 0) + 1
			end
		end
		spawnShadows(night, budget)
	end, grantEmbers)
	director = d
	d:watchLeavers()
	d:start(Players:GetPlayers())
	task.spawn(pressureLoop)

	-- End-of-event cleanup when the director finishes
	task.spawn(function()
		while d.phase ~= "Ended" do
			task.wait(1)
		end
		active = false
		director = nil
		DayNight.setNightEvent(false)
		logFolder:ClearAllChildren()
	end)
end

function NightEventService:Start()
	bindRemotes()
	Players.PlayerRemoving:Connect(function(p: Player)
		carried[p] = nil
		nightsSurvived[p] = nil
	end)
	-- Every 2 hours on the server clock; admins can also call startEvent()
	task.spawn(function()
		while true do
			task.wait(7200 - (os.time() % 7200))
			NightEventService.startEvent()
		end
	end)
end

return NightEventService
```

Note: `RunDirector` hooks `PlayerRemoving` per director via `watchLeavers`; in a long-running server, disconnect that connection when the event ends (store the `RBXScriptConnection` in the director) so old directors don't pile up.

### Step 6 — Client presentation and the event egg
- HUD: "Night 3/5" from the `RunState` remote, beacon ring drawn from the `Radius` attribute, log count from the player's `Logs` attribute.
- Audio: low drone at night, a crackle that gets louder as the beacon grows, and a sting when the radius drops below 15 ([[Audio and Sound Design on Roblox]]).
- Event egg: add an egg whose `price` is in Embers instead of coins (a new currency field in `EggService`), shown with odds before purchase. Embers are earned only — don't sell them for Robux unless you follow the paid random item rules ([[Monetisation Policy, Safety and Age Rules]]).
- Players who join mid-event can still gather and feed; they earn only for the nights they survive.

### Step 7 — Test
Two-account Team Test: pick up the same log at once (one wins), feed from far away (ignored), stand in the dark at night (damage), rejoin after the event (no second Ember grant), and run 3 events back to back to check no leftover connections or logs.

## Pitfalls
- **Copying the surface** (deer monster, train skin) without the loop structure — clones rarely chart.
- **Runs with no end** — players need a win/wipe moment to share and to re-queue.
- **Threat that scales forever** — servers lag at high nights; cap budgets and use stronger enemies instead of more.
- **Classes that are strictly better** — feels pay-to-win; make them different, not bigger.
- **Distance or night counters trusted from the client** — exploiters skip to the end. Server measures progress.
- **Event rewards without an event id** — crash-and-rejoin or a double `finish` pays twice. Store a claim per event in the profile.
- **Light radius only on the client** — exploiters can pretend to be inside the safe zone. The server measures distance to the beacon.

## FAQ

**Q: Is it allowed to make a game "like 99 Nights"?**
Game mechanics aren't owned, so a co-op campfire survival loop is fine. Copying names, the monster design, map layouts, thumbnails or icons is not — and misleading titles or thumbnails can break Roblox rules and get the game removed from search ([[Platform Policies and Guidelines Directory]]).

**Q: How long should a run be?**
For a small dev on mobile-heavy Roblox, 10–20 minutes with checkpoints. 99 Nights shows long runs can work, but only with lots of content and saving; start short and add length later.

**Q: How do these games make money without pay-to-win complaints?**
Mainly classes as new playstyles, cosmetics, and convenience. Keep revives limited and never sell things that block other players. Any paid random reward needs odds shown and policy checks ([[Monetisation]], [[Monetisation Policy, Safety and Age Rules]]).

**Q: Is horror allowed for Roblox's young audience?**
Mild, non-gory fear is common; heavier horror needs the right content maturity label from the Maturity & Compliance questionnaire. Jumpscares and darkness are fine; gore and realistic violence push the rating up.

**Q: How many enemies can a night have before the server lags?**
Plan for 20–40 active Humanoid enemies at most, fewer on busy servers; use stronger enemies rather than more ([[NPCs, Pathfinding and AI Behaviour]]). Cap the threat budget like `RunDirector` does.

**Q: How do exploiters usually break survival games?**
Speed and teleport to loot, client-side "god mode" if damage is client-decided, and remote spam for resources. Decide damage, loot pickup and progress on the server, check distances, and rate-limit every remote ([[Client-Server Architecture and Remote Security]]).

**Q: What keeps players after the first win?**
Badges, harder modes (hardcore), map/biome choice, classes and a steady event cadence — the same levers 99 Nights added in its 2026 update ([[Retention Mechanics That Work]]).

**Q: Can I put a timed event mode inside a simulator?**
Yes — the Worked example does this. Keep it optional, short, and give rewards that matter in the main loop (an event egg) so it doesn't split the player base.

## Unverified / changes fast
- All gameplay specifics marked **(unverified)**: Dead Rails' route length, bonds, selling, landmarks and monetisation; 99 Nights' monster names, children rescue details, diamonds and classes.
- 99 Nights' 14.2M peak: from a press headline; no official Roblox statement found.
- Dead Rails' CCU figures: undated in the GameAnalytics post; third-party trackers disagree.
- Revenue estimates: third-party guesses.
- 2026 update details (The Forest Wakes Up contents, Dead Rails crafting update and June event dates) come from fan/tracker sites via search snippets, not official patch notes — **unverified**.
- No CCU data for either game after mid-2026 was found on 2026-11-28.

## Real-world references
- [[Trending Genres and Top Games 2025-2026]] — chart data and genre shares.
- [[Architecture Case Studies - Games and Roblox]] — how big Roblox games structure servers, streaming and live ops.
- [[Algorithms for Games - Movement, Space and AI]] — wave budgets, spawning and steering for horde enemies.
- [[Cookbook - Luau and Roblox Recipes]] and [[Template - Roblox Rojo Project]] — where an event service fits in the project.
- https://devforum.roblox.com/t/creator-spotlight-the-story-behind-99-nights-in-the-forest/4036940 — Roblox's own creator spotlight on 99 Nights.
- https://gameanalytics.com/blog/dead-rails-and-the-hit-makers-formula — Dead Rails launch breakdown.
- https://www.pcgamer.com/games/survival-crafting/with-a-peak-player-count-of-14-2-million-99-nights-in-the-forest-has-an-audience-other-multiplayer-games-would-kill-for-to-find-these-behemoth-playerbases-you-need-to-be-on-a-platform-like-roblox/ — 14.2M peak coverage.

## Sources
- https://gameanalytics.com/blog/dead-rails-and-the-hit-makers-formula — Dead Rails setting, influences, Feb 2025 Roblox social posts, YouTubers, Trending sorts, CCU claims (checked 2026-11-28)
- https://www.pcgamer.com/games/survival-crafting/with-a-peak-player-count-of-14-2-million-99-nights-in-the-forest-has-an-audience-other-multiplayer-games-would-kill-for-to-find-these-behemoth-playerbases-you-need-to-be-on-a-platform-like-roblox/ — 14.2M peak headline, NZ developer (body truncated; checked 2026-11-28)
- https://rowatcher.com/games/7018190066/dead-rails — tracker data and title variants (search snippet, 2026-11-28)
- https://profitable.app/roblox/games/dead-rails-endless — tracker CCU snapshots (search snippet, 2026-11-28)
- https://rocodes.gg/guides/99-nights-in-the-forest-the-forest-wakes-up — "The Forest Wakes Up" update 2026-06-13, biome/hardcore choice, badges, bi-weekly cadence (search snippet, 2026-11-28)
- https://allthings.how/99-nights-in-the-forest-events-schedule/ — Aug 2026 event, ~260K online snapshot (search snippet, 2026-11-28)
- https://rotrends.com/game/7018190066/Dead-Rails and https://techwiser.com/countdowns/dead-rails/ — Dead Rails June 2026 update dates (search snippets, conflicting, 2026-11-28)

## Related
- [[Trending Genres and Top Games 2025-2026]]
- [[Roblox Audience and Virality]]
- [[Core Loops, Progression and Rewards]]
- [[Retention Mechanics That Work]]
- [[Discovery and the Algorithm]]
- [[NPCs, Pathfinding and AI Behaviour]]
- [[Vehicles and Physics Constraints]]
- [[Roblox Development MOC]]
