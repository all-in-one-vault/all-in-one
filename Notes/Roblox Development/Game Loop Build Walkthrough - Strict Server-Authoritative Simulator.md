---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-27
tags: [roblox, walkthrough, simulator, architecture]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "Step-by-step build of a complete collect-upgrade-rebirth-hatch simulator loop in strict Luau: folder layout, typed config, ProfileStore data, validated rate-limited remotes, pure economy maths, egg odds with PolicyService, client UI binding, analytics and tests."
use-when: ["building a new simulator, clicker or tycoon on Roblox", "needing a reference layout for a server-authoritative Roblox game", "wiring data, remotes, economy and UI together for the first time", "asking an AI to scaffold a Roblox game the right way"]
stack: [roblox, luau, rojo, profilestore]
level: intermediate
---

# Game Loop Build Walkthrough - Strict Server-Authoritative Simulator

> [!summary] TL;DR
> - Loop: **click/collect → coins → buy upgrades → rebirth for a permanent multiplier → hatch eggs for pets that multiply income**. This is the core of most 2025–2026 simulator hits ([[Trending Genres and Top Games 2025-2026]]).
> - The client only sends **intent** (`Click`, `BuyUpgrade(id)`, `Rebirth`, `Hatch(eggId)`). The server computes every number from its own data and config.
> - Economy maths lives in one **pure module** (`Economy.luau`) with no Instances, so you can unit-test it and rebalance safely.
> - Data: ProfileStore with a typed template and `Version`. UI reads replicated **attributes** and a snapshot/delta remote.
> - Eggs: weighted random on the server, odds shown in UI before purchase, `PolicyService` checked if anything in the chain can be bought with Robux.

## Use this note when
- You want a working skeleton you can extend into a real simulator or tycoon.
- You want to see how the other notes fit together in one place.
- Read first if new: [[Client-Server Architecture and Remote Security]], [[Remotes and Networking Patterns]], [[DataStores, Session Locking and ProfileStore]]. For design (why this loop works) read [[Core Loops, Progression and Rewards]].

## The design in one table

| Step | Player sees | Server does |
|---|---|---|
| Collect | Taps the big button / walks over coins | Rate-limits clicks to 15/s, adds `clickValue(data)` coins |
| Passive | Coins tick up every second | Adds `incomePerSecond(data)` once per second for each player |
| Upgrade | Buys "Click Power", "Income" levels | Checks cost from `Economy.upgradeCost`, deducts, increments level |
| Rebirth | Resets coins + upgrades for a permanent ×1.5 | Checks `rebirthCost`, resets, increments `Rebirths` |
| Hatch | Buys an egg, gets a pet | Checks price, rolls weighted odds, stores pet by UUID |
| Equip | Picks up to 3 pets | Validates ownership, recalculates multiplier |

## Step 1 — Project layout

Use Rojo (file-first) or Studio + Script Sync. Layout (see [[Studio Workflow, Tooling and Testing]]):

```text
src/
  shared/               -> ReplicatedStorage.Shared
    Net/                   Remotes.luau, Guard.luau, RateLimit.luau
    Config.luau            public config (upgrades, eggs, odds, pets)
    Economy.luau           pure maths
    Types.luau
  server/               -> ServerScriptService.Server
    init.server.luau       service loader
    Services/
      PlayerDataService.luau
      ClickService.luau
      UpgradeService.luau
      RebirthService.luau
      EggService.luau
  client/               -> StarterPlayer.StarterPlayerScripts.Client
    init.client.luau
    Controllers/
      HudController.luau
Packages/               -> ReplicatedStorage.Packages (Wally)
ServerPackages/         -> ServerScriptService.Packages (ProfileStore)
```

Copy `Remotes.luau`, `Guard.luau` and `RateLimit.luau` from [[Remotes and Networking Patterns]], and the service loader from [[Client-Server Architecture and Remote Security]].

## Step 2 — Types and public config

Not run — check before use.

```lua
--!strict
-- shared/Types.luau
export type Upgrade = {
	id: string,
	name: string,
	baseCost: number,
	growth: number,   -- cost multiplier per level
	maxLevel: number,
	perLevel: number, -- effect per level
}

export type PetDef = { id: string, name: string, multiplier: number }

export type EggDef = {
	id: string,
	name: string,
	price: number, -- in Coins
	odds: { { petId: string, weight: number } }, -- weights sum to 100
}

export type Pet = { id: string }

export type Data = {
	Version: number,
	Coins: number,
	TotalCoins: number,
	Rebirths: number,
	Upgrades: { [string]: number },
	Pets: { [string]: Pet },  -- uuid -> pet
	Equipped: { string },     -- uuids, max 3
	Receipts: { [string]: number },
}

return nil
```

```lua
--!strict
-- shared/Config.luau  (public: the client shows these in UI)
local Types = require(script.Parent.Types)

local Config = {}

Config.MaxEquipped = 3
Config.RebirthMultiplier = 0.5 -- +50% per rebirth
Config.MaxClicksPerSecond = 15

Config.Upgrades = {
	ClickPower = { id = "ClickPower", name = "Click Power", baseCost = 25, growth = 1.35, maxLevel = 100, perLevel = 1 },
	Income = { id = "Income", name = "Income", baseCost = 100, growth = 1.4, maxLevel = 100, perLevel = 2 },
} :: { [string]: Types.Upgrade }

Config.Pets = {
	Cat = { id = "Cat", name = "Cat", multiplier = 0.10 },
	Dog = { id = "Dog", name = "Dog", multiplier = 0.15 },
	Dragon = { id = "Dragon", name = "Dragon", multiplier = 1.00 },
} :: { [string]: Types.PetDef }

Config.Eggs = {
	Starter = {
		id = "Starter",
		name = "Starter Egg",
		price = 500,
		odds = {
			{ petId = "Cat", weight = 60 },
			{ petId = "Dog", weight = 39 },
			{ petId = "Dragon", weight = 1 },
		},
	},
} :: { [string]: Types.EggDef }

return Config
```

## Step 3 — Pure economy maths

No Instances, no services: testable in Lune or Jest Lua ([[Studio Workflow, Tooling and Testing]]).

Not run — check before use.

```lua
--!strict
-- shared/Economy.luau
local Config = require(script.Parent.Config)
local Types = require(script.Parent.Types)

local Economy = {}

function Economy.upgradeCost(upgrade: Types.Upgrade, level: number): number
	return math.floor(upgrade.baseCost * upgrade.growth ^ level)
end

function Economy.rebirthCost(rebirths: number): number
	return math.floor(10_000 * 2.5 ^ rebirths)
end

function Economy.petMultiplier(data: Types.Data): number
	local m = 1
	for _, uuid in data.Equipped do
		local pet = data.Pets[uuid]
		local def = pet and Config.Pets[pet.id]
		if def then
			m += def.multiplier
		end
	end
	return m
end

local function globalMultiplier(data: Types.Data): number
	return (1 + data.Rebirths * Config.RebirthMultiplier) * Economy.petMultiplier(data)
end

function Economy.clickValue(data: Types.Data): number
	local level = data.Upgrades.ClickPower or 0
	local base = 1 + level * Config.Upgrades.ClickPower.perLevel
	return math.floor(base * globalMultiplier(data))
end

function Economy.incomePerSecond(data: Types.Data): number
	local level = data.Upgrades.Income or 0
	return math.floor(level * Config.Upgrades.Income.perLevel * globalMultiplier(data))
end

-- Weighted pick; rng injected so tests can use a fixed seed.
function Economy.rollEgg(egg: Types.EggDef, rng: Random): string
	local total = 0
	for _, entry in egg.odds do
		total += entry.weight
	end
	local roll = rng:NextNumber() * total
	local acc = 0
	for _, entry in egg.odds do
		acc += entry.weight
		if roll < acc then
			return entry.petId
		end
	end
	return egg.odds[#egg.odds].petId -- float edge case
end

return Economy
```

## Step 4 — PlayerDataService (ProfileStore)

The only module that touches the profile. Other services call `get`, `addCoins`, `changed`.

Not run — check before use.

```lua
--!strict
-- server/Services/PlayerDataService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local ProfileStore = require(ServerScriptService.Packages.ProfileStore)
local Types = require(ReplicatedStorage.Shared.Types)
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)

local TEMPLATE: Types.Data = {
	Version = 1,
	Coins = 0,
	TotalCoins = 0,
	Rebirths = 0,
	Upgrades = {},
	Pets = {},
	Equipped = {},
	Receipts = {},
}

local Store = ProfileStore.New("PlayerData_v1", TEMPLATE)
local profiles: { [Player]: any } = {}
local snapshot = Remotes.event("DataSnapshot")
local delta = Remotes.event("DataDelta")

local PlayerDataService = {}

function PlayerDataService.get(player: Player): Types.Data?
	local p = profiles[player]
	return if p then p.Data :: Types.Data else nil
end

-- Push replicated values after any change.
function PlayerDataService.changed(player: Player, key: string)
	local data = PlayerDataService.get(player)
	if not data then
		return
	end
	local value = (data :: any)[key]
	if typeof(value) == "number" then
		player:SetAttribute(key, value) -- HUD reads attributes
	else
		delta:FireClient(player, key, value)
	end
end

function PlayerDataService.addCoins(player: Player, amount: number)
	local data = PlayerDataService.get(player)
	if not data or amount <= 0 then
		return
	end
	data.Coins += amount
	data.TotalCoins += amount
	PlayerDataService.changed(player, "Coins")
end

function PlayerDataService.spendCoins(player: Player, amount: number): boolean
	local data = PlayerDataService.get(player)
	if not data or amount < 0 or data.Coins < amount then
		return false
	end
	data.Coins -= amount
	PlayerDataService.changed(player, "Coins")
	return true
end

local function onPlayerAdded(player: Player)
	local profile = Store:StartSessionAsync(`Player_{player.UserId}`, {
		Cancel = function()
			return player.Parent ~= Players
		end,
	})
	if not profile then
		player:Kick("Data failed to load, please rejoin.")
		return
	end
	profile:AddUserId(player.UserId)
	profile:Reconcile()
	profile.OnSessionEnd:Connect(function()
		profiles[player] = nil
		player:Kick("Your data was loaded on another server.")
	end)
	if player.Parent ~= Players then
		profile:EndSession()
		return
	end
	profiles[player] = profile
	local data = profile.Data :: Types.Data
	player:SetAttribute("Coins", data.Coins)
	player:SetAttribute("Rebirths", data.Rebirths)
	snapshot:FireClient(player, { Upgrades = data.Upgrades, Pets = data.Pets, Equipped = data.Equipped })
end

function PlayerDataService:Start()
	for _, p in Players:GetPlayers() do
		task.spawn(onPlayerAdded, p)
	end
	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(function(player: Player)
		local profile = profiles[player]
		if profile then
			profile:EndSession()
		end
		profiles[player] = nil
	end)
end

return PlayerDataService
```

Note: the snapshot fires as soon as data loads. If the client's scripts haven't connected yet, Roblox queues the event; for big games add a `ClientReady` handshake ([[Remotes and Networking Patterns]]).

## Step 5 — ClickService and passive income

Not run — check before use.

```lua
--!strict
-- server/Services/ClickService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Remotes = require(Shared.Net.Remotes)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local ClickService = {}

function ClickService:Start()
	local click = Remotes.event("Click")
	local limiter = RateLimit.new(Config.MaxClicksPerSecond, Config.MaxClicksPerSecond + 5)

	-- The client sends NO arguments. Anything it sends is ignored.
	click.OnServerEvent:Connect(function(player: Player)
		if not limiter.allow(player) then
			return
		end
		local data = PlayerData.get(player)
		if data then
			PlayerData.addCoins(player, Economy.clickValue(data))
		end
	end)

	-- Passive income: one loop for all players, once per second.
	task.spawn(function()
		while true do
			task.wait(1)
			for _, player in Players:GetPlayers() do
				local data = PlayerData.get(player)
				if data then
					local income = Economy.incomePerSecond(data)
					if income > 0 then
						PlayerData.addCoins(player, income)
					end
				end
			end
		end
	end)
end

return ClickService
```

**Offline progress** (Grow a Garden-style "it grew while you were away"): save `LastSeen = os.time()` on leave; on join add `min(os.time() - LastSeen, 8 * 3600) * incomePerSecond * 0.25`. Cap it, and show a "While you were away" popup.

## Step 6 — Upgrades and rebirth

Not run — check before use.

```lua
--!strict
-- server/Services/UpgradeService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local UpgradeService = {}

function UpgradeService:Start()
	local buy = Remotes.event("BuyUpgrade")
	local rebirth = Remotes.event("Rebirth")
	local limiter = RateLimit.new(5, 8)
	local checkUpgrade = Guard.oneOf(Config.Upgrades)

	buy.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, id = checkUpgrade(rawId)
		local data = PlayerData.get(player)
		if not ok or not id or not data then
			return
		end
		local upgrade = Config.Upgrades[id]
		local level = data.Upgrades[id] or 0
		if level >= upgrade.maxLevel then
			return
		end
		if PlayerData.spendCoins(player, Economy.upgradeCost(upgrade, level)) then
			data.Upgrades[id] = level + 1
			PlayerData.changed(player, "Upgrades")
		end
	end)

	rebirth.OnServerEvent:Connect(function(player: Player)
		if not limiter.allow(player) then
			return
		end
		local data = PlayerData.get(player)
		if not data then
			return
		end
		local cost = Economy.rebirthCost(data.Rebirths)
		if data.Coins < cost then
			return
		end
		data.Coins = 0
		data.Upgrades = {}
		data.Rebirths += 1
		PlayerData.changed(player, "Coins")
		PlayerData.changed(player, "Upgrades")
		PlayerData.changed(player, "Rebirths")
	end)
end

return UpgradeService
```

## Step 7 — Eggs, odds and PolicyService

**Is this a paid random item?** Roblox's rule covers random items bought *directly or indirectly* with Robux, including currency bought with Robux. If you **sell Coins for Robux**, these eggs are in scope: show full odds before purchase and respect `ArePaidRandomItemsRestricted`. If Coins are only earned by play, disclosure isn't required — but show odds anyway (players expect it and it future-proofs you). Rules: [[Monetisation Policy, Safety and Age Rules]].

Not run — check before use.

```lua
--!strict
-- server/Services/EggService.luau
local HttpService = game:GetService("HttpService")
local PolicyService = game:GetService("PolicyService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local COINS_SOLD_FOR_ROBUX = true -- set false if Coins can't be bought
local MAX_PETS = 200

local rng = Random.new()
local restricted: { [Player]: boolean } = {}

local function loadPolicy(player: Player)
	local ok, info = pcall(function()
		return PolicyService:GetPolicyInfoForPlayerAsync(player)
	end)
	-- fail closed: if we can't tell, treat as restricted
	restricted[player] = not ok or (info :: any).ArePaidRandomItemsRestricted == true
end

local function count(t: { [string]: any }): number
	local n = 0
	for _ in t do
		n += 1
	end
	return n
end

local EggService = {}

function EggService:Start()
	local hatch = Remotes.event("Hatch")
	local result = Remotes.event("HatchResult")
	local limiter = RateLimit.new(2, 3)
	local checkEgg = Guard.oneOf(Config.Eggs)

	for _, p in Players:GetPlayers() do
		task.spawn(loadPolicy, p)
	end
	Players.PlayerAdded:Connect(loadPolicy)
	Players.PlayerRemoving:Connect(function(p: Player)
		restricted[p] = nil
	end)

	hatch.OnServerEvent:Connect(function(player: Player, rawEgg: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, eggId = checkEgg(rawEgg)
		local data = PlayerData.get(player)
		if not ok or not eggId or not data then
			return
		end
		if COINS_SOLD_FOR_ROBUX and restricted[player] ~= false then
			result:FireClient(player, false, "Restricted") -- UI shows the free/earnable alternative
			return
		end
		if count(data.Pets) >= MAX_PETS then
			result:FireClient(player, false, "InventoryFull")
			return
		end
		local egg = Config.Eggs[eggId]
		if not PlayerData.spendCoins(player, egg.price) then
			result:FireClient(player, false, "CannotAfford")
			return
		end
		local petId = Economy.rollEgg(egg, rng)
		local uuid = HttpService:GenerateGUID(false)
		data.Pets[uuid] = { id = petId }
		PlayerData.changed(player, "Pets")
		result:FireClient(player, true, petId, uuid)
	end)
end

return EggService
```

`restricted[player] ~= false` also blocks the short window before the policy has loaded.

## Step 8 — Client HUD

Not run — check before use.

```lua
--!strict
-- client/Controllers/HudController.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)

local player = Players.LocalPlayer

local HudController = {}

local function abbreviate(n: number): string
	local suffixes = { "", "K", "M", "B", "T", "Qa" }
	local i = 1
	while n >= 1000 and i < #suffixes do
		n /= 1000
		i += 1
	end
	return if i == 1 then tostring(math.floor(n)) else string.format("%.1f%s", n, suffixes[i])
end

function HudController:Start()
	local gui = player:WaitForChild("PlayerGui"):WaitForChild("Hud") :: ScreenGui
	local coinsLabel = gui:WaitForChild("Coins") :: TextLabel
	local clickButton = gui:WaitForChild("ClickButton") :: GuiButton
	local click = Remotes.event("Click")

	local function render()
		local coins = player:GetAttribute("Coins")
		coinsLabel.Text = if typeof(coins) == "number" then abbreviate(coins) else "..."
	end
	player:GetAttributeChangedSignal("Coins"):Connect(render)
	render()

	clickButton.Activated:Connect(function()
		click:FireServer() -- intent only; play a local pop tween here for juice
	end)
end

return HudController
```

UI style, safe areas and the left-rail layout: [[UI Development]]. Juice ideas: [[Game Feel and Juice]].

## Step 9 — Analytics

Log the funnel and economy from the server ([[Analytics, Live Ops and Events]]):
- `AnalyticsService:LogOnboardingFunnelStepEvent(player, 1, "Joined")`, step 2 "First Click", step 3 "First Upgrade", step 4 "First Hatch", step 5 "First Rebirth".
- Economy: don't log every click. Accumulate click coins per player and log one `Source` event every 60 s; log each upgrade/egg as a `Sink` with an item SKU.

## Step 10 — Tests and exploit pass

1. Unit-test `Economy` (costs never negative, `rollEgg` distribution with a fixed-seed `Random.new(42)` over 100,000 rolls lands within ±0.5% of the weights).
2. Studio → Test → *Clients and Servers*, 2 players. In a client's command bar run `game.ReplicatedStorage.Remotes.BuyUpgrade:FireServer("Nope")`, `...:FireServer(0/0)`, and a loop of 1,000 `Click` fires. Coins must rise at no more than 15 clicks/s.
3. Rejoin fast between two servers (publish to a test place) to confirm session lock.

## Extending the loop
- **Trading** → needs session locking (done), atomic swaps on one server, `IsPaidItemTradingAllowed` gating, and a confirm screen with a 3-second countdown.
- **Steal-a-style bases** → plots per player (`workspace.Plots[n]` with an `Owner` attribute), server-side proximity checks for stealing, a lock timer. See [[Trending Genres and Top Games 2025-2026]].
- **Daily rewards / streaks** → `LastClaim` timestamp in data, server checks `os.time()`; see [[Retention Mechanics That Work]].
- **Monetisation** → 2× coins game pass (multiply in `globalMultiplier` after checking ownership server-side), coin packs as developer products ([[Monetisation]]).

## Server budget and numbers for this loop

The loop above is cheap, but an AI scaffolding it should know where the ceilings are.

| Thing | Number to plan around | Why it matters here |
|---|---|---|
| Click remote | 15/s per player accepted (`Config.MaxClicksPerSecond`), burst 20 | 30 players × 15 = 450 events/s, trivial for the server; the limiter is about fairness, not load |
| Passive income loop | 1 pass per second over `Players:GetPlayers()` | O(players); with 50 players that's 50 table reads and ≤ 50 attribute writes per second |
| Attribute replication | Each `SetAttribute` replicates to every client that can see the instance | Coins are on the `Player` object, so every client receives every player's coin ticks. Fine for ≤ 50 players; for bigger servers, put private values in a per-player folder in `PlayerGui` or send them only via `FireClient` |
| Recommended network budget | Keep steady-state traffic per client well under ~50 KB/s (common community guidance, **unverified** as an official figure) | Snapshot once, then small deltas |
| Integer precision | Luau numbers are doubles: exact integers up to `2^53` = 9,007,199,254,740,992 (~9 quadrillion) | Idle/simulator late game passes this quickly; switch to a mantissa/exponent pair before it does |
| Profile size | Aim < 100 KB per player (DataStore cap 4,194,304 chars) | 200 pets × ~40 chars ≈ 8 KB, so pets are not the problem; logs and history are |
| DataStore writes | ProfileStore autosave every 300 s + on leave | Per-server write budget is `60 + 40n`/min — this loop uses a small fraction of it |

### Big numbers when you outgrow `2^53`

Store `{ m: number, e: number }` (mantissa 1–10, exponent integer) or a single `log10` value for display-only stats. Keep **Coins** as a plain number until real players near `1e15`; switching early makes every maths function harder to test. If you switch, do it with a migration (see [[DataStores, Session Locking and ProfileStore]]) and keep the pure `Economy` API the same shape so services don't change.

### Monetisation hook: 2× coins game pass

Check ownership on the server, cache it, and update the cache when a purchase finishes in-session. Multiply in one place (`globalMultiplier`), never in the click handler.

Not run — check before use.

```lua
--!strict
-- server/Services/PassService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local DOUBLE_COINS_PASS = 0 -- YOUR_GAMEPASS_ID
local owns: { [Player]: boolean } = {}

local PassService = {}

function PassService.hasDoubleCoins(player: Player): boolean
	return owns[player] == true
end

local function check(player: Player)
	for attempt = 1, 3 do
		local ok, result = pcall(function()
			return MarketplaceService:UserOwnsGamePassAsync(player.UserId, DOUBLE_COINS_PASS)
		end)
		if ok then
			owns[player] = result == true
			player:SetAttribute("DoubleCoins", owns[player])
			return
		end
		task.wait(attempt * 2)
	end
	owns[player] = false -- fail closed; re-checked on next join
end

function PassService:Start()
	for _, p in Players:GetPlayers() do
		task.spawn(check, p)
	end
	Players.PlayerAdded:Connect(check)
	Players.PlayerRemoving:Connect(function(p: Player)
		owns[p] = nil
	end)
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player: Player, passId: number, purchased: boolean)
		if purchased and passId == DOUBLE_COINS_PASS then
			owns[player] = true
			player:SetAttribute("DoubleCoins", true)
		end
	end)
end

return PassService
```

Then in `Economy` keep the maths pure by passing the flag in: `Economy.clickValue(data, hasDouble)` multiplies by 2 when `hasDouble` is true, and the service calls `Economy.clickValue(data, PassService.hasDoubleCoins(player))`. The 2× pass is the most common first purchase in simulators ([[Monetisation]]).

## Worked example

Extend this same simulator with a **daily reward streak** and **capped offline earnings** ("While you were away"). Both are retention features ([[Retention Mechanics That Work]]) and both are classic exploit targets: players change their phone clock, rejoin repeatedly, or spam the claim remote. Everything below runs on the server from `os.time()`; the client only asks.

### Step 1 — Extend the schema

Add three fields to `Types.Data` and the `TEMPLATE` in `PlayerDataService`. `profile:Reconcile()` fills them on old saves, so no migration function is needed for added fields; bump `Version` to 2 anyway so later migrations know where they start.

Not run — check before use.

```lua
--!strict
-- shared/Types.luau (add to the Data type)
export type Data = {
	Version: number,
	Coins: number,
	TotalCoins: number,
	Rebirths: number,
	Upgrades: { [string]: number },
	Pets: { [string]: Pet },
	Equipped: { string },
	Receipts: { [string]: number },
	LastSeen: number,     -- os.time() when last online (0 = never)
	LastClaimDay: number, -- UTC day index of last daily claim (-1 = never)
	Streak: number,       -- consecutive days claimed
}

-- server/Services/PlayerDataService.luau (TEMPLATE additions)
-- Version = 2,
-- LastSeen = 0,
-- LastClaimDay = -1,
-- Streak = 0,
```

### Step 2 — Pure reward maths

Same rule as `Economy`: no Instances, no services, the time is passed in. That makes "what if the clock goes backwards" a one-line test.

Not run — check before use.

```lua
--!strict
-- shared/Rewards.luau
local Rewards = {}

Rewards.DAY = 86_400
Rewards.OFFLINE_CAP = 8 * 3600 -- never pay for more than 8 h away
Rewards.OFFLINE_RATE = 0.25    -- 25% of live income
Rewards.STREAK_COINS = { 100, 250, 500, 1_000, 2_000, 3_500, 5_000 } -- day 1..7, then repeats

export type ClaimResult = { ok: boolean, reason: string?, streak: number, coins: number }

function Rewards.dayIndex(t: number): number
	return t // Rewards.DAY -- UTC day number
end

function Rewards.offlineCoins(lastSeen: number, now: number, incomePerSecond: number): number
	if lastSeen <= 0 or now <= lastSeen or incomePerSecond <= 0 then
		return 0
	end
	local seconds = math.min(now - lastSeen, Rewards.OFFLINE_CAP)
	return math.floor(seconds * incomePerSecond * Rewards.OFFLINE_RATE)
end

function Rewards.claim(lastClaimDay: number, streak: number, now: number): ClaimResult
	local today = Rewards.dayIndex(now)
	if today == lastClaimDay then
		return { ok = false, reason = "AlreadyClaimed", streak = streak, coins = 0 }
	end
	if today < lastClaimDay then
		return { ok = false, reason = "ClockSkew", streak = streak, coins = 0 } -- server clock moved back
	end
	local newStreak = if today == lastClaimDay + 1 then streak + 1 else 1
	local index = ((newStreak - 1) % #Rewards.STREAK_COINS) + 1
	return { ok = true, reason = nil, streak = newStreak, coins = Rewards.STREAK_COINS[index] }
end

return Rewards
```

### Step 3 — Give PlayerDataService a "loaded" hook and stamp `LastSeen`

Other services must not reach into profiles, so add a tiny listener list. These lines go **into** the Step 4 module.

Not run — check before use.

```lua
--!strict
-- server/Services/PlayerDataService.luau (additions)
type LoadedFn = (player: Player, data: Types.Data) -> ()
local loadedListeners: { LoadedFn } = {}

function PlayerDataService.onLoaded(fn: LoadedFn)
	table.insert(loadedListeners, fn)
end

-- at the end of onPlayerAdded, after `profiles[player] = profile`:
--	for _, fn in loadedListeners do
--		task.spawn(fn, player, data)
--	end

-- in PlayerRemoving, before profile:EndSession():
--	(profile.Data :: Types.Data).LastSeen = os.time()
```

A server crash skips `PlayerRemoving`, so also stamp `LastSeen` once a minute (Step 4). Worst case the player gets up to one minute of extra offline time — harmless.

### Step 4 — RewardService

Not run — check before use.

```lua
--!strict
-- server/Services/RewardService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Types = require(Shared.Types)
local Economy = require(Shared.Economy)
local Rewards = require(Shared.Rewards)
local Remotes = require(Shared.Net.Remotes)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local RewardService = {}

function RewardService:Start()
	local claim = Remotes.event("ClaimDaily")
	local result = Remotes.event("RewardResult")
	local limiter = RateLimit.new(0.5, 2) -- one try per 2 s, burst 2

	PlayerData.onLoaded(function(player: Player, data: Types.Data)
		local now = os.time()
		local coins = Rewards.offlineCoins(data.LastSeen, now, Economy.incomePerSecond(data))
		data.LastSeen = now
		if coins > 0 then
			PlayerData.addCoins(player, coins)
			result:FireClient(player, "Offline", coins)
		end
		result:FireClient(player, "DailyStatus", Rewards.dayIndex(now) ~= data.LastClaimDay, data.Streak)
	end)

	-- The client sends NO arguments; the server decides everything.
	claim.OnServerEvent:Connect(function(player: Player)
		if not limiter.allow(player) then
			return
		end
		local data = PlayerData.get(player)
		if not data then
			return
		end
		local now = os.time()
		local r = Rewards.claim(data.LastClaimDay, data.Streak, now)
		if not r.ok then
			result:FireClient(player, "Daily", false, r.reason)
			return
		end
		-- No yields between the check above and these writes.
		data.LastClaimDay = Rewards.dayIndex(now)
		data.Streak = r.streak
		PlayerData.addCoins(player, r.coins)
		result:FireClient(player, "Daily", true, r.coins, r.streak)
	end)

	-- Heartbeat for LastSeen so a crashed server doesn't lose the timestamp.
	task.spawn(function()
		while true do
			task.wait(60)
			local now = os.time()
			for _, player in Players:GetPlayers() do
				local data = PlayerData.get(player)
				if data then
					data.LastSeen = now
				end
			end
		end
	end)
end

return RewardService
```

Why this is exploit-safe:
- **Phone clock changes do nothing** — the server's `os.time()` is the only clock.
- **Rejoin farming does nothing** — offline coins depend on real elapsed time since `LastSeen`, which is stamped on load, every minute and on leave.
- **Server hopping** can't double-claim because the profile is session-locked: the second server can't load `LastClaimDay` until the first has saved and released it.
- **Remote spam**: the limiter plus the same-day check means the 2nd–1,000th fire all return `AlreadyClaimed`.

### Step 5 — Client popup and tests

1. Client: listen to `RewardResult`; on `"Offline"` show "While you were away you earned X" with a Collect button that only closes the popup (the coins were already added by the server). On `"DailyStatus"` light up the daily button if claimable.
2. Unit tests for `Rewards` (Lune or Jest Lua, see [[Studio Workflow, Tooling and Testing]]):
   - `claim(-1, 0, t)` → ok, streak 1, 100 coins.
   - Same day twice → `AlreadyClaimed`.
   - Next day → streak 2; gap of 2+ days → streak 1.
   - `now` earlier than `lastClaimDay` → `ClockSkew`.
   - `offlineCoins(t - 86_400, t, 10)` → `8 * 3600 * 10 * 0.25` = 72,000 (cap applied).
3. Multi-client test: fire `ClaimDaily` 100 times from the command bar → exactly one success.
4. Analytics: log the claim as a `Source` with transaction type `TimedReward` and SKU `Daily_Day{streak}` ([[Analytics, Live Ops and Events]]).

## Pitfalls
- **Putting prices or multipliers in the remote payload.** The client sends only IDs.
- **Calculating income on the client and "syncing" it.** The server owns the number; the client may animate toward it.
- **Using `math.random` for egg rolls in tests** — use an injected `Random` so you can seed it.
- **Forgetting `maxLevel`** → numbers overflow to `inf` after hours of play; also cap at `2^53` or switch to a big-number format for idle games.
- **Rebirth not resetting everything it promises** (or resetting pets by accident). Write a test.
- **Making the first rebirth too expensive** → players quit before seeing the loop. Tune so first rebirth arrives in 10–20 minutes.

## Checklist
- [ ] All remotes: limiter + Guard; client sends IDs only.
- [ ] Economy pure and tested.
- [ ] Profile loads/kicks correctly, `Reconcile`, `AddUserId`.
- [ ] Egg UI shows every pet and its % before the buy button.
- [ ] PolicyService fail-closed if any Robux path leads to eggs.
- [ ] Funnel events for the first 5 steps.
- [ ] Multi-client exploit pass done.

## FAQ

**Q: Why is `Click` a RemoteEvent with no arguments instead of a RemoteFunction returning the new balance?**
RemoteFunctions make the client wait for a round trip and let an exploiter hang a server thread if you ever invoke the client. Fire-and-forget intent plus an attribute update is faster and safer; see [[Remotes and Networking Patterns]].

**Q: Is 15 clicks per second the right cap?**
It's above what humans tap (about 8–12/s on phones) and below what autoclickers hit, so legitimate players never notice it. If you sell an "auto-clicker" pass, run the auto-click on the server at a fixed rate rather than raising the limit.

**Q: Should I use Knit, Roact or Red for this layout?**
Knit and Roact are archived (see [[Reference Repos - Roblox and Luau]]); the plain service loader here does the same job with fewer moving parts. For UI use React-lua or Fusion; for networking the small `Remotes`/`Guard`/`RateLimit` trio is enough until you have measured bandwidth problems.

**Q: leaderstats or attributes for Coins?**
Both work. `leaderstats` shows on the player list automatically; attributes are lighter and easy to bind in custom UI. Many games set both from the same `changed` call — just never read either back as the source of truth.

**Q: Do I need to disclose egg odds if Coins can't be bought with Robux?**
Strictly, the paid random items rule covers items bought directly or indirectly with Robux. Show odds anyway — it costs nothing and protects you if you later add coin packs. Rules: [[Monetisation Policy, Safety and Age Rules]].

**Q: How do I stop exploiters teleporting to coin drops in a walk-to-collect variant?**
Spawn drops on the server, and on collect check distance from the player's `HumanoidRootPart` to the drop (e.g. ≤ 12 studs) plus a per-player collect rate. Movement checks: [[Client-Server Architecture and Remote Security]].

**Q: Where does a 2× coins game pass multiply?**
In one place — the global multiplier — with ownership cached on the server from `UserOwnsGamePassAsync` and updated on `PromptGamePassPurchaseFinished` (see the PassService above). Never let the client send "I own the pass".

**Q: How do I test session locking without real players?**
Publish to a private test place, join with one account, leave and immediately join a different server via a friend's server or the server list. Coins earned in the last seconds must be present. ProfileStore's `Store.Mock` is for logic tests only — it doesn't exercise the lock.

## Unverified / changes fast
- ~50 KB/s per-client network budget is community guidance, not an official Roblox number — **unverified**.
- ProfileStore parameter names (`Cancel`) — check the version you install.
- Whether selling Coins for Robux puts gameplay-bought eggs in scope is how the policy reads as of 2026-11 ("indirectly with Robux ... paid in-game currency"); re-read the policy page before launch.

## Real-world references
- [[Template - Roblox Rojo Project]] — the Rojo/Wally project skeleton this layout drops into.
- [[Cookbook - Luau and Roblox Recipes]] — ready snippets (debounce, number abbreviation, tweens) for the HUD and services.
- [[Errors and Fixes - Roblox and Luau]] — strict-mode type errors and `WaitForChild` infinite-yield warnings you'll hit while wiring this.
- [[Coding Conventions - CSharp, TypeScript and Luau]] — naming and module conventions used in the code above.
- [[Reference Repos - Roblox and Luau]] and [[Architecture Case Studies - Games and Roblox]] — maintained libraries and how big Roblox games structure services.
- ProfileStore source and docs: https://github.com/MadStudioRoblox/ProfileStore
- Rojo: https://github.com/rojo-rbx/rojo
- Paid random items policy: https://create.roblox.com/docs/production/monetization/paid-random-items

## Sources
- https://create.roblox.com/docs/production/monetization/paid-random-items — scope incl. indirect purchase (checked 2026-11)
- https://create.roblox.com/docs/production/analytics/funnel-events — funnel API (checked 2026-11)
- https://create.roblox.com/docs/production/analytics/economy-events — economy API (checked 2026-11)
- https://devforum.roblox.com/t/profilestore/3190543

## Related
- [[Client-Server Architecture and Remote Security]] · [[Remotes and Networking Patterns]]
- [[DataStores, Session Locking and ProfileStore]] · [[Monetisation]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Analytics, Live Ops and Events]] · [[UI Development]] · [[Studio Workflow, Tooling and Testing]]
- [[Core Loops, Progression and Rewards]] · [[Game Maths Essentials]]
- [[Trading System Walkthrough]] — the trading extension built on this game's profiles
- [[Roblox Development MOC]]
