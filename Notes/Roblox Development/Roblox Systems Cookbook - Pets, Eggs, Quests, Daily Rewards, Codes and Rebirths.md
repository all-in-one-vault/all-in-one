---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, luau, systems, pets, eggs, quests, rewards]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "Copy-ready --!strict server-authoritative modules for the six systems almost every simulator ships: pets (inventory, equip, delete), eggs (weighted rolls with odds disclosure and PolicyService), quests (daily rotation and progress), daily login rewards (UTC streaks), promo codes and rebirths, with data shapes, remotes and UI hooks."
use-when: ["adding pets and an egg shop to a Roblox game", "building daily quests or a login streak", "adding promo codes for a YouTube or update launch", "adding a rebirth/prestige system", "checking that a paid egg meets Roblox odds disclosure rules", "asking an AI to write any of these systems with the right shape"]
stack: [roblox, luau]
level: intermediate
---

# Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths

> [!summary] TL;DR
> - Every system here is **one server module + one data slice + one or two remotes**. The client only ever sends intent ("hatch egg Basic", "redeem code X", "claim quest 2"); the server decides the outcome.
> - All six share the same helpers: a typed profile accessor, a per-player token-bucket limiter, and a `Guard` that rejects anything that isn't the exact type and range expected.
> - Eggs: roll with integer weights on the server, compute the **displayed odds from the same table** you roll from, sum to exactly 100%, and gate paid eggs on `PolicyService:GetPolicyInfoForPlayerAsync` (`ArePaidRandomItemsRestricted`), failing closed.
> - Daily rewards and quests key on **UTC day numbers** (`os.time() // 86400`), never on client clocks. Codes are normalised (trim + upper case), checked for expiry, and recorded per player.
> - Rebirth resets the right fields in one function and multiplies income with a pure formula you can unit-test in Lune.
> - These modules plug into the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]; data persistence comes from [[DataStores, Session Locking and ProfileStore]].

## Use this note when
- You need working, typed versions of the standard simulator systems and want them consistent with each other.
- You are reviewing AI-written pet/egg/code systems and need a reference shape to compare against.
- Read instead: [[Trading System Walkthrough]] for moving pets between players; [[Monetisation]] for `ProcessReceipt` and selling eggs/luck; [[Monetisation Policy, Safety and Age Rules]] for the full odds and PolicyService rules; [[Remotes and Networking Patterns]] for a full networking layer; [[Global Leaderboards with OrderedDataStore]] for boards.

## How the pieces fit

| System | Data slice in the profile | Remote(s) (client → server) | Server push (server → client) |
|---|---|---|---|
| Pets | `Pets: {[string]: PetRecord}`, `Equipped: {string}` | `PetAction` (equip/unequip/delete/lock) | `PetsChanged` |
| Eggs | none (writes into Pets), `HatchCount` | `HatchEgg` (RemoteFunction-free: event + result event) | `HatchResult`, `EggOdds` |
| Quests | `Quests: {Day: number, Slots: {QuestSlot}}` | `ClaimQuest` | `QuestsChanged` |
| Daily rewards | `Daily: {LastDay: number, Streak: number}` | `ClaimDaily` | `DailyState` |
| Codes | `RedeemedCodes: {[string]: boolean}` | `RedeemCode` | `CodeResult` |
| Rebirths | `Rebirths: number` (+ fields it resets) | `Rebirth` | `RebirthDone` |

Folder layout (Rojo or Studio, same thing):

```
ServerScriptService/
  Services/
    PetService.luau
    EggService.luau
    QuestService.luau
    DailyRewardService.luau
    CodeService.luau
    RebirthService.luau
  Data/PlayerData.luau        -- ProfileStore wrapper (see DataStores note)
ReplicatedStorage/
  Shared/Types.luau
  Shared/Guard.luau
  Shared/Config/Pets.luau     -- display names, rarities (safe to share)
ServerStorage/
  Config/Eggs.luau            -- weights, prices (server only)
  Config/Codes.luau           -- active codes (server only, never replicate)
  Config/Quests.luau
```

Codes and egg weights live in `ServerStorage` so exploiters can't read upcoming codes. Odds are still shown to players, but they are sent by the server, computed from the server table.

## Shared data shape

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Types.luau
export type Rarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic"

export type PetRecord = {
	Id: string,          -- GUID, unique per pet instance
	Kind: string,        -- key into Config/Pets
	Level: number,
	Locked: boolean,     -- locked pets can't be deleted or traded
	Obtained: number,    -- os.time()
}

export type QuestSlot = {
	QuestId: string,
	Progress: number,
	Goal: number,
	Claimed: boolean,
}

export type Profile = {
	Version: number,
	Coins: number,
	Gems: number,
	Rebirths: number,
	Pets: { [string]: PetRecord },
	Equipped: { string },
	MaxEquipped: number,
	MaxStorage: number,
	HatchCount: number,
	Quests: { Day: number, Slots: { QuestSlot } },
	Daily: { LastDay: number, Streak: number },
	RedeemedCodes: { [string]: boolean },
	Upgrades: { [string]: number },
}

return nil
```

The `PlayerData` module (from [[DataStores, Session Locking and ProfileStore]]) exposes `PlayerData.get(player): Profile?` (returns nil until loaded) and `PlayerData.waitFor(player): Profile?` (yields until loaded, nil if the player left). Every service below assumes that API. If the profile isn't loaded yet, every action is refused.

## Shared helpers: Guard and limiter

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Guard.luau
local Guard = {}

function Guard.str(v: unknown, maxLen: number): string?
	if typeof(v) ~= "string" then return nil end
	local s = v :: string
	if #s == 0 or #s > maxLen then return nil end
	if not utf8.len(s) then return nil end -- reject invalid UTF-8
	return s
end

function Guard.int(v: unknown, min: number, max: number): number?
	if typeof(v) ~= "number" then return nil end
	local n = v :: number
	if n ~= n or n % 1 ~= 0 or n < min or n > max then return nil end -- NaN, fractions, range
	return n
end

function Guard.oneOf<T>(v: unknown, set: { [string]: T }): string?
	if typeof(v) ~= "string" then return nil end
	if set[v :: string] == nil then return nil end
	return v :: string
end

return Guard
```

```lua
--!strict
-- ServerScriptService/Net/Limiter.luau  (token bucket per player per action)
local Players = game:GetService("Players")

type Bucket = { tokens: number, last: number }
local buckets: { [Player]: { [string]: Bucket } } = {}

local Limiter = {}

function Limiter.allow(player: Player, action: string, ratePerSec: number, burst: number): boolean
	local perPlayer = buckets[player]
	if not perPlayer then
		perPlayer = {}
		buckets[player] = perPlayer
	end
	local now = os.clock()
	local b = perPlayer[action]
	if not b then
		b = { tokens = burst, last = now }
		perPlayer[action] = b
	end
	b.tokens = math.min(burst, b.tokens + (now - b.last) * ratePerSec)
	b.last = now
	if b.tokens < 1 then return false end
	b.tokens -= 1
	return true
end

Players.PlayerRemoving:Connect(function(p) buckets[p] = nil end)
return Limiter
```

Remotes are created by the server in one place (`ReplicatedStorage.Remotes`), as shown in [[Cookbook - Luau and Roblox Recipes]]. A client can never create a remote the server listens to.

## Pets

Rules worth fixing in code, not in UI:
- Storage cap (`MaxStorage`) is checked when a pet is **added**, not only when the shop button is shown.
- Equipped list holds pet **Ids**; it can't contain duplicates or Ids that aren't owned.
- Locked pets can't be deleted. A pet in an active trade is also locked (see [[Trading System Walkthrough]]).
- Stats (multiplier) come from config + level, never from the record stored on the client.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Services/PetService.luau
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Types = require(ReplicatedStorage.Shared.Types)
local Guard = require(ReplicatedStorage.Shared.Guard)
local PetConfig = require(ReplicatedStorage.Shared.Config.Pets) -- { [kind]: { Name, Rarity, Multiplier } }
local PlayerData = require(script.Parent.Parent.Data.PlayerData)
local Limiter = require(script.Parent.Parent.Net.Limiter)

local Remotes = ReplicatedStorage.Remotes
local PetAction = Remotes.PetAction :: RemoteEvent
local PetsChanged = Remotes.PetsChanged :: RemoteEvent

local PetService = {}

local ACTIONS = { Equip = true, Unequip = true, Delete = true, Lock = true, Unlock = true }

local function push(player: Player, profile: Types.Profile)
	PetsChanged:FireClient(player, profile.Pets, profile.Equipped)
end

function PetService.count(profile: Types.Profile): number
	local n = 0
	for _ in profile.Pets do n += 1 end
	return n
end

-- Called by EggService / rewards only. Returns the new pet or nil if storage full.
function PetService.add(player: Player, kind: string): Types.PetRecord?
	local profile = PlayerData.get(player)
	if not profile or PetConfig[kind] == nil then return nil end
	if PetService.count(profile) >= profile.MaxStorage then return nil end
	local pet: Types.PetRecord = {
		Id = HttpService:GenerateGUID(false),
		Kind = kind,
		Level = 1,
		Locked = false,
		Obtained = os.time(),
	}
	profile.Pets[pet.Id] = pet
	push(player, profile)
	return pet
end

function PetService.multiplier(profile: Types.Profile): number
	local total = 1
	for _, id in profile.Equipped do
		local pet = profile.Pets[id]
		local cfg = pet and PetConfig[pet.Kind]
		if pet and cfg then
			total += cfg.Multiplier * (1 + 0.1 * (pet.Level - 1))
		end
	end
	return total
end

local function isEquipped(profile: Types.Profile, id: string): number?
	return table.find(profile.Equipped, id)
end

PetAction.OnServerEvent:Connect(function(player: Player, rawAction: unknown, rawId: unknown)
	if not Limiter.allow(player, "PetAction", 5, 10) then return end
	local action = Guard.oneOf(rawAction, ACTIONS)
	local id = Guard.str(rawId, 64)
	if not action or not id then return end

	local profile = PlayerData.get(player)
	if not profile then return end
	local pet = profile.Pets[id]
	if not pet then return end -- not owned

	if action == "Equip" then
		if isEquipped(profile, id) or #profile.Equipped >= profile.MaxEquipped then return end
		table.insert(profile.Equipped, id)
	elseif action == "Unequip" then
		local i = isEquipped(profile, id)
		if i then table.remove(profile.Equipped, i) end
	elseif action == "Delete" then
		if pet.Locked then return end
		local i = isEquipped(profile, id)
		if i then table.remove(profile.Equipped, i) end
		profile.Pets[id] = nil
	elseif action == "Lock" then
		pet.Locked = true
	elseif action == "Unlock" then
		pet.Locked = false
	end
	push(player, profile)
end)

return PetService
```

UI hook: the client listens to `PetsChanged` and rebuilds the inventory grid from the table it receives. It never edits its local copy and assumes success; it waits for the push. "Equip best" is a server action too (sort by multiplier on the server), otherwise exploiters can equip pets they don't own by sending fake Ids — which the ownership check above already rejects.

## Eggs

### Weighted roll

Use **integer weights** (e.g. 6000/3000/900/99/1) so totals are exact and the displayed percent is `weight / total * 100`. Roll with a per-server `Random.new()`; never accept a seed or result from the client.

### Odds disclosure (what the rules require)

From the Creator Docs paid-random-items rules (summarised in [[Monetisation Policy, Safety and Age Rules]], checked 2026-11):
- Applies when the egg is bought **directly or indirectly** with Robux — including coins or gems that are also sold for Robux.
- Show **every possible outcome with numeric odds** before purchase; percentages must sum to 100% (rounding allowed to four or more places past the first non-zero digit, with a disclaimer).
- Many outcomes → a pop-up labelled "Info" or "Details"; a bare (i) icon isn't enough.
- Luck boosts must show their numeric effect, and displayed odds must update while a boost is active.
- If an outcome can only be owned once, update the remaining odds for that player.
- Players for whom `ArePaidRandomItemsRestricted` is true must not be able to buy them.

Not run — check before use.

```lua
--!strict
-- ServerStorage/Config/Eggs.luau
export type EggEntry = { Kind: string, Weight: number }
export type Egg = {
	Price: number,
	Currency: "Coins" | "Gems",
	PaidCurrency: boolean, -- true if this currency can be bought with Robux (in scope for odds rules)
	Entries: { EggEntry },
}
local Eggs: { [string]: Egg } = {
	Basic = {
		Price = 250, Currency = "Coins", PaidCurrency = true,
		Entries = {
			{ Kind = "Dog", Weight = 6000 },
			{ Kind = "Cat", Weight = 3000 },
			{ Kind = "Bunny", Weight = 900 },
			{ Kind = "Unicorn", Weight = 99 },
			{ Kind = "Dragon", Weight = 1 },
		},
	},
}
return Eggs
```

```lua
--!strict
-- ServerScriptService/Services/EggService.luau
local PolicyService = game:GetService("PolicyService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local Players = game:GetService("Players")

local Eggs = require(ServerStorage.Config.Eggs)
local Guard = require(ReplicatedStorage.Shared.Guard)
local PlayerData = require(script.Parent.Parent.Data.PlayerData)
local Limiter = require(script.Parent.Parent.Net.Limiter)
local PetService = require(script.Parent.PetService)

local Remotes = ReplicatedStorage.Remotes
local HatchEgg = Remotes.HatchEgg :: RemoteEvent
local HatchResult = Remotes.HatchResult :: RemoteEvent
local EggOdds = Remotes.EggOdds :: RemoteEvent

local rng = Random.new()
local restricted: { [Player]: boolean } = {}
local EggService = {}

-- Fail closed: if the policy call fails, treat the player as restricted.
local function loadPolicy(player: Player)
	local ok, info = pcall(function()
		return PolicyService:GetPolicyInfoForPlayerAsync(player)
	end)
	restricted[player] = (not ok) or (info :: any).ArePaidRandomItemsRestricted == true
end

-- luck: 1 = normal. Applies only to entries rarer than 1% here; adjust to your design.
local function effectiveWeights(egg: Eggs.Egg, luck: number): ({ number }, number)
	local weights = {}
	local total = 0
	for i, e in egg.Entries do
		local w = e.Weight
		if e.Weight < 100 then w = math.floor(w * luck + 0.5) end
		weights[i] = w
		total += w
	end
	return weights, total
end

-- The SAME function feeds the roll and the odds UI, so they can never disagree.
function EggService.odds(eggName: string, luck: number): { { Kind: string, Percent: number } }?
	local egg = Eggs[eggName]
	if not egg then return nil end
	local weights, total = effectiveWeights(egg, luck)
	local out = {}
	for i, e in egg.Entries do
		table.insert(out, { Kind = e.Kind, Percent = weights[i] / total * 100 })
	end
	return out
end

local function roll(egg: Eggs.Egg, luck: number): string
	local weights, total = effectiveWeights(egg, luck)
	local pick = rng:NextInteger(1, total)
	for i, e in egg.Entries do
		pick -= weights[i]
		if pick <= 0 then return e.Kind end
	end
	return egg.Entries[1].Kind
end

local function luckFor(player: Player): number
	return player:GetAttribute("LuckMultiplier") :: number? or 1 -- set by server-side boost code only
end

HatchEgg.OnServerEvent:Connect(function(player: Player, rawEgg: unknown)
	if not Limiter.allow(player, "Hatch", 2, 3) then return end
	local eggName = Guard.oneOf(rawEgg, Eggs)
	if not eggName then return end
	local egg = Eggs[eggName]
	local profile = PlayerData.get(player)
	if not profile then return end

	if egg.PaidCurrency and restricted[player] ~= false then
		HatchResult:FireClient(player, { ok = false, reason = "Restricted" })
		return
	end
	if PetService.count(profile) >= profile.MaxStorage then
		HatchResult:FireClient(player, { ok = false, reason = "StorageFull" })
		return
	end
	local balance = (profile :: any)[egg.Currency] :: number
	if balance < egg.Price then
		HatchResult:FireClient(player, { ok = false, reason = "NotEnough" })
		return
	end

	-- No yields between check and write.
	(profile :: any)[egg.Currency] = balance - egg.Price
	local kind = roll(egg, luckFor(player))
	local pet = PetService.add(player, kind)
	profile.HatchCount += 1
	HatchResult:FireClient(player, { ok = true, kind = kind, id = pet and pet.Id })
end)

Players.PlayerAdded:Connect(function(player)
	loadPolicy(player)
	for name in Eggs do
		EggOdds:FireClient(player, name, EggService.odds(name, luckFor(player)))
	end
	player:GetAttributeChangedSignal("LuckMultiplier"):Connect(function()
		for name in Eggs do
			EggOdds:FireClient(player, name, EggService.odds(name, luckFor(player)))
		end
	end)
end)
Players.PlayerRemoving:Connect(function(p) restricted[p] = nil end)

return EggService
```

Notes on this code:
- `restricted[player] ~= false` means "not yet known" counts as restricted, so a fast clicker who hatches before the policy call returns is refused rather than allowed.
- The odds pushed to the client are recomputed whenever the luck attribute changes, which is how "odds must update live while a boost is active" is met.
- Formatting the percent for display (4 significant places after the first non-zero digit, plus the "may not total 100%" disclaimer) is shown in [[Monetisation Policy, Safety and Age Rules]].
- Triple-hatch: loop the roll three times **after** charging three times the price in one write; check storage for three slots first.

UI hook: the egg billboard opens an odds panel built only from `EggOdds`. The hatch button sends `HatchEgg` and plays the animation only after `HatchResult.ok` arrives, with the result kind already known — the animation is decoration, not the roll.

## Quests (daily rotation)

Pattern: each UTC day, every player gets N quests chosen deterministically from a pool using the day number as a seed, so all players see the same set (good for "today's quests" posts) and you don't need to store the pool choice server-side beyond the slot list.

Progress is incremented by game events on the server (`QuestService.track(player, "HatchEgg", 1)`) — never by a client remote.

Not run — check before use.

```lua
--!strict
-- ServerStorage/Config/Quests.luau
export type QuestDef = { Id: string, Event: string, Goal: number, Reward: { Coins: number?, Gems: number? } }
return {
	SlotsPerDay = 3,
	Pool = {
		{ Id = "hatch10", Event = "HatchEgg", Goal = 10, Reward = { Gems = 5 } },
		{ Id = "collect5k", Event = "CollectCoins", Goal = 5000, Reward = { Gems = 3 } },
		{ Id = "play15", Event = "PlayMinute", Goal = 15, Reward = { Coins = 2000 } },
		{ Id = "upgrade3", Event = "BuyUpgrade", Goal = 3, Reward = { Gems = 4 } },
	} :: { QuestDef },
}
```

```lua
--!strict
-- ServerScriptService/Services/QuestService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local Players = game:GetService("Players")

local Types = require(ReplicatedStorage.Shared.Types)
local Guard = require(ReplicatedStorage.Shared.Guard)
local QuestConfig = require(ServerStorage.Config.Quests)
local PlayerData = require(script.Parent.Parent.Data.PlayerData)
local Limiter = require(script.Parent.Parent.Net.Limiter)

local ClaimQuest = ReplicatedStorage.Remotes.ClaimQuest :: RemoteEvent
local QuestsChanged = ReplicatedStorage.Remotes.QuestsChanged :: RemoteEvent

local QuestService = {}

local function today(): number
	return os.time() // 86400 -- UTC day number
end

local function defById(id: string): QuestConfig.QuestDef?
	for _, q in QuestConfig.Pool do
		if q.Id == id then return q end
	end
	return nil
end

local function rollSlots(day: number): { Types.QuestSlot }
	local r = Random.new(day) -- same quests for everyone that day
	local pool = table.clone(QuestConfig.Pool)
	local slots = {}
	for _ = 1, math.min(QuestConfig.SlotsPerDay, #pool) do
		local q = table.remove(pool, r:NextInteger(1, #pool)) :: QuestConfig.QuestDef
		table.insert(slots, { QuestId = q.Id, Progress = 0, Goal = q.Goal, Claimed = false })
	end
	return slots
end

local function ensureToday(profile: Types.Profile)
	local d = today()
	if profile.Quests.Day ~= d then
		profile.Quests = { Day = d, Slots = rollSlots(d) }
	end
end

function QuestService.track(player: Player, event: string, amount: number)
	local profile = PlayerData.get(player)
	if not profile or amount <= 0 then return end
	ensureToday(profile)
	local changed = false
	for _, slot in profile.Quests.Slots do
		local def = defById(slot.QuestId)
		if def and def.Event == event and slot.Progress < slot.Goal then
			slot.Progress = math.min(slot.Goal, slot.Progress + amount)
			changed = true
		end
	end
	if changed then QuestsChanged:FireClient(player, profile.Quests) end
end

ClaimQuest.OnServerEvent:Connect(function(player: Player, rawIndex: unknown)
	if not Limiter.allow(player, "ClaimQuest", 2, 4) then return end
	local index = Guard.int(rawIndex, 1, QuestConfig.SlotsPerDay)
	local profile = PlayerData.get(player)
	if not index or not profile then return end
	ensureToday(profile)
	local slot = profile.Quests.Slots[index]
	if not slot or slot.Claimed or slot.Progress < slot.Goal then return end
	local def = defById(slot.QuestId)
	if not def then return end
	slot.Claimed = true -- mark first, then pay
	profile.Coins += def.Reward.Coins or 0
	profile.Gems += def.Reward.Gems or 0
	QuestsChanged:FireClient(player, profile.Quests)
end)

Players.PlayerAdded:Connect(function(player)
	local profile = PlayerData.waitFor(player)
	if profile then
		ensureToday(profile)
		QuestsChanged:FireClient(player, profile.Quests)
	end
end)

return QuestService
```

Hook `track` into the other services: `EggService` calls `QuestService.track(player, "HatchEgg", 1)` after a successful hatch; your coin collector calls it with the amount; a one-minute loop calls `"PlayMinute"`. Avoid circular requires by passing a callback or using a small signal module.

`Random.new(day)` is deterministic within a Roblox version but **unverified** to stay identical across engine updates; that only matters if you need yesterday's set to be reproducible, which this design doesn't.

## Daily login rewards (streak)

Decisions:
- **Day boundary = UTC.** Show players a countdown to the next UTC midnight so it feels fair worldwide.
- **Grace:** claiming on day `LastDay + 1` continues the streak; anything later resets to 1 (or allow one missed day — your design).
- **Cycle:** a 7-day table that repeats; day 7 is the big one.
- Claim is a button, not automatic, so players see the reward and return for it.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Services/DailyRewardService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local PlayerData = require(script.Parent.Parent.Data.PlayerData)
local Limiter = require(script.Parent.Parent.Net.Limiter)

local ClaimDaily = ReplicatedStorage.Remotes.ClaimDaily :: RemoteEvent
local DailyState = ReplicatedStorage.Remotes.DailyState :: RemoteEvent

type Reward = { Coins: number?, Gems: number? }
local CYCLE: { Reward } = {
	{ Coins = 500 }, { Coins = 1000 }, { Gems = 5 }, { Coins = 2500 },
	{ Gems = 10 }, { Coins = 5000 }, { Gems = 30 },
}

local function today(): number
	return os.time() // 86400
end

local function state(profile: any): { CanClaim: boolean, Streak: number, NextIndex: number, SecondsToReset: number }
	local d = today()
	local streak = profile.Daily.Streak
	local canClaim = profile.Daily.LastDay < d
	local nextStreak = if profile.Daily.LastDay == d - 1 then streak + 1 elseif canClaim then 1 else streak
	return {
		CanClaim = canClaim,
		Streak = streak,
		NextIndex = ((nextStreak - 1) % #CYCLE) + 1,
		SecondsToReset = (d + 1) * 86400 - os.time(),
	}
end

ClaimDaily.OnServerEvent:Connect(function(player: Player)
	if not Limiter.allow(player, "ClaimDaily", 1, 2) then return end
	local profile = PlayerData.get(player)
	if not profile then return end
	local d = today()
	if profile.Daily.LastDay >= d then return end -- already claimed today

	local streak = if profile.Daily.LastDay == d - 1 then profile.Daily.Streak + 1 else 1
	local reward = CYCLE[((streak - 1) % #CYCLE) + 1]
	profile.Daily.LastDay = d
	profile.Daily.Streak = streak
	profile.Coins += reward.Coins or 0
	profile.Gems += reward.Gems or 0
	DailyState:FireClient(player, state(profile), reward)
end)

Players.PlayerAdded:Connect(function(player)
	local profile = PlayerData.waitFor(player)
	if profile then DailyState:FireClient(player, state(profile)) end
end)

return {}
```

Because `LastDay` is saved with the session-locked profile, a player can't claim twice by joining two servers at once — the second server can't load the profile while the first holds the lock.

## Promo codes

Rules:
- Store codes in `ServerStorage` (or fetch from a DataStore / [[Open Cloud and External Tools for Roblox]] so you can add codes without publishing).
- **Normalise** input: trim spaces, upper-case. Players paste codes with trailing spaces.
- Each code has an `Expires` (Unix seconds) and optional `MinLevel`/`MaxUses`. Global max-use counters need a shared store (DataStore `UpdateAsync` or MemoryStore); per-player once-only uses `RedeemedCodes`.
- Rate-limit hard (one try every 2 s, burst 3) and log repeated failures — brute-forcing codes is a real pattern.
- Text players type isn't shown to others here, so filtering isn't needed; if you ever echo it to other players, filter it.

Not run — check before use.

```lua
--!strict
-- ServerStorage/Config/Codes.luau
export type Code = { Expires: number, Reward: { Coins: number?, Gems: number?, Pet: string? } }
return {
	RELEASE = { Expires = 1798761600, Reward = { Gems = 25 } }, -- 2027-01-01T00:00:00Z
	THANKS10K = { Expires = 1801440000, Reward = { Pet = "Unicorn" } },
} :: { [string]: Code }
```

```lua
--!strict
-- ServerScriptService/Services/CodeService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local Codes = require(ServerStorage.Config.Codes)
local PlayerData = require(script.Parent.Parent.Data.PlayerData)
local Limiter = require(script.Parent.Parent.Net.Limiter)
local PetService = require(script.Parent.PetService)

local RedeemCode = ReplicatedStorage.Remotes.RedeemCode :: RemoteEvent
local CodeResult = ReplicatedStorage.Remotes.CodeResult :: RemoteEvent

local failures: { [Player]: number } = {}

local function normalise(raw: unknown): string?
	if typeof(raw) ~= "string" or #(raw :: string) > 32 then return nil end
	local s = string.upper(string.gsub(raw :: string, "%s", ""))
	if #s == 0 or not string.match(s, "^[%w]+$") then return nil end
	return s
end

RedeemCode.OnServerEvent:Connect(function(player: Player, raw: unknown)
	if not Limiter.allow(player, "RedeemCode", 0.5, 3) then return end
	local code = normalise(raw)
	local profile = PlayerData.get(player)
	if not code or not profile then return end

	local def = Codes[code]
	if not def then
		failures[player] = (failures[player] or 0) + 1
		if failures[player] == 20 then
			warn(("[Codes] %d failed codes from %d"):format(20, player.UserId)) -- send to your audit log
		end
		CodeResult:FireClient(player, false, "Invalid")
		return
	end
	if os.time() >= def.Expires then CodeResult:FireClient(player, false, "Expired") return end
	if profile.RedeemedCodes[code] then CodeResult:FireClient(player, false, "Used") return end

	if def.Reward.Pet then
		if not PetService.add(player, def.Reward.Pet) then
			CodeResult:FireClient(player, false, "StorageFull") -- don't mark used
			return
		end
	end
	profile.RedeemedCodes[code] = true
	profile.Coins += def.Reward.Coins or 0
	profile.Gems += def.Reward.Gems or 0
	CodeResult:FireClient(player, true, code)
end)

game:GetService("Players").PlayerRemoving:Connect(function(p) failures[p] = nil end)
return {}
```

Keep `RedeemedCodes` small: prune entries for codes that expired more than 90 days ago during profile load (migration step), or it grows forever.

## Rebirths

Rebirth = reset progress fields, keep permanent ones, give a permanent multiplier. Keep the maths **pure** (no Roblox APIs) so you can test it in Lune — see [[Studio Workflow, Tooling and Testing]].

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/RebirthMath.luau  (pure, shared so UI can preview cost)
local RebirthMath = {}

function RebirthMath.cost(rebirths: number): number
	return math.floor(10_000 * 2.5 ^ rebirths)
end

function RebirthMath.multiplier(rebirths: number): number
	return 1 + rebirths * 0.5
end

return RebirthMath
```

```lua
--!strict
-- ServerScriptService/Services/RebirthService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RebirthMath = require(ReplicatedStorage.Shared.RebirthMath)
local PlayerData = require(script.Parent.Parent.Data.PlayerData)
local Limiter = require(script.Parent.Parent.Net.Limiter)

local Rebirth = ReplicatedStorage.Remotes.Rebirth :: RemoteEvent
local RebirthDone = ReplicatedStorage.Remotes.RebirthDone :: RemoteEvent

local MAX_REBIRTHS = 1000

Rebirth.OnServerEvent:Connect(function(player: Player)
	if not Limiter.allow(player, "Rebirth", 0.5, 1) then return end
	local profile = PlayerData.get(player)
	if not profile or profile.Rebirths >= MAX_REBIRTHS then return end
	local cost = RebirthMath.cost(profile.Rebirths)
	if profile.Coins < cost then return end

	-- Reset: coins and upgrades. Keep: pets, gems, codes, daily streak.
	profile.Coins = 0
	profile.Upgrades = {}
	profile.Rebirths += 1
	player:SetAttribute("Rebirths", profile.Rebirths) -- for nametags / leaderstats display
	RebirthDone:FireClient(player, profile.Rebirths, RebirthMath.multiplier(profile.Rebirths))
end)

return {}
```

Income uses `base * RebirthMath.multiplier(rebirths) * PetService.multiplier(profile) * gamepassMultiplier`, computed on the server in the coin service.

## Worked example

Goal: add a "Spring Egg" event to the simulator, with a code that gives a free hatch, a quest that tracks hatches, and correct odds.

1. **Config:** add `Spring` to `ServerStorage/Config/Eggs.luau` with `Currency = "Gems"`, `PaidCurrency = true` (gems are sold), weights `7000/2500/450/49/1`. Total is 10,000, so displayed odds are 70%, 25%, 4.5%, 0.49%, 0.01% — exactly 100%.
2. **Odds UI:** nothing to code — `EggOdds` already pushes every egg on join. Confirm the panel shows all five pets and a "Details" button on small screens.
3. **Free hatch code:** add `SPRING = { Expires = <end of event>, Reward = { Pet = ... } }` — but a pet reward from a code isn't random. If you want a *free random* hatch, add a `FreeHatches` counter instead and let `EggService` spend it before gems. Free, non-purchasable randomness is outside the paid-random-items rules, but showing odds anyway is simpler and consistent.
4. **Quest:** add `{ Id = "springhatch", Event = "HatchEgg", Goal = 5, Reward = { Gems = 10 } }` to the pool. It appears on days when the seed picks it; for a guaranteed event quest, add a separate `EventSlots` list.
5. **Restricted players:** in a country where paid random items are restricted, `HatchResult` returns `Restricted`; the UI shows "This egg isn't available in your region" and offers the coin egg (bought with play-only coins, if your coins are not sold — otherwise that is restricted too).
6. **Test:** in Studio *Clients and Servers*, fire `HatchEgg` with `"Spring"`, `"spring"`, `nil`, `{}`, and 50 times in one frame from the client command bar. Expect: one valid hatch per token, everything else ignored, gems never negative.
7. **Ship:** publish, then restart outdated servers with a delay (see [[Places, Teleports and Server Management]]).

## Checklist
- [ ] Every remote: limiter → `Guard` → profile loaded → state check → write (no yields between check and write).
- [ ] Egg weights and codes live in `ServerStorage`; odds are sent by the server from the same table used to roll.
- [ ] Displayed odds sum to 100%; luck boosts update odds live; "Details" pop-up for long lists.
- [ ] `ArePaidRandomItemsRestricted` checked with fail-closed `pcall`.
- [ ] Daily and quest day = `os.time() // 86400`; countdown shown in UTC.
- [ ] Codes normalised, expiry checked, marked used only after a successful grant, failures logged.
- [ ] Rebirth maths is pure and unit-tested; reset list reviewed with design.
- [ ] Storage cap checked on every pet add path (eggs, codes, quests, trades, admin grants).

## Pitfalls
- **Rolling on the client** "for a snappy animation" → the client picks its own pet. Roll on the server; animate after.
- **Two odds tables** (one for UI, one for rolls) drift apart after a balance patch → generate the UI from the roll table.
- **Charging after a yield** (`DataStore` call, `task.wait`) between the balance check and the deduction → double-spend with spam. Check and write in one go.
- **Marking a code used before granting** → player loses the reward if storage is full. Grant (or confirm grant is possible) first.
- **Local-time daily reset** using `os.date("*t")` on the client → players change their clock. Server UTC only.
- **Quest progress remote** ("I hatched an egg") → infinite quest rewards. Progress comes from server events only.
- **Equipped list with duplicates** → one pet counted three times. Check `table.find` before insert.
- **Unbounded `RedeemedCodes`/`Pets` tables** bloat profiles toward the 4 MB key limit. Cap storage; prune old codes.
- **Luck boost attribute set by a client** → attributes set on the client don't replicate, but if you read a client-owned value elsewhere you'll trust a fake. Only server code sets `LuckMultiplier`.

## FAQ

**Q: RemoteFunction or RemoteEvent for hatching?**
RemoteEvent + a result event. A RemoteFunction is fine if it never yields for long and you handle the client disconnecting mid-call, but events make rate limiting and queueing simpler. See [[Remotes and Networking Patterns]].

**Q: Do I need odds if my eggs only cost coins?**
Only if coins can be bought with Robux in any way (developer product, gem-to-coin exchange). Showing odds anyway is cheap and avoids mistakes when you add a coin pack later.

**Q: How do I do "pity" (guaranteed legendary after N hatches)?**
Store a per-egg counter in the profile, force the result when it hits N, reset on any legendary. It's a probability modifier on a paid egg, so disclose the rule in the odds panel.

**Q: Where do pet models come from if the server only stores records?**
The client spawns visual pets from `PetsChanged` using models in `ReplicatedStorage`. Following and animation can be client-side; nothing gameplay-relevant depends on the visual. See [[NPCs, Pathfinding and AI Behaviour]] for follow logic.

**Q: Can I run codes from a Discord bot instead of publishing?**
Yes — store codes in a DataStore key that the server reads every few minutes, and write that key from Open Cloud. See [[Open Cloud and External Tools for Roblox]].

**Q: How many quests per day?**
Three dailies plus one weekly is the common simulator pattern. More than five and players stop reading them.

**Q: Should rebirth be a RemoteFunction so the UI knows it worked?**
No — fire `Rebirth`, then update the UI on `RebirthDone`. If nothing arrives in a few seconds, show "try again".

**Q: Is `HttpService:GenerateGUID` safe as a pet Id?**
Yes for uniqueness in practice. It's not secret, and doesn't need to be — ownership is checked against the profile.

**Q: How do I test these quickly?**
Pure parts (odds, rebirth maths, streak logic split out as a function of `(lastDay, today)`) in Lune; remote abuse in Studio multi-client playtests. See [[Studio Workflow, Tooling and Testing]].

## Unverified / changes fast
- Paid random item rules are summarised from the Creator Docs as of 2026-11; re-check before launch, especially rounding wording and "Info/Details" labels.
- `Random.new(seed)` giving identical sequences across engine versions is **unverified**.
- Whether PolicyService fields change names in 2027 is unknown; keep the check in one function.

## Real-world references
- Pet Simulator 99 and Bee Swarm Simulator: pets/bees as multipliers, eggs with displayed odds, daily quests and codes posted on social media.
- Most front-page simulators show a "Codes" button in the left rail and a 7-day login calendar — the same shapes as above.
- Players expect codes in UPPER CASE without spaces; normalising avoids support complaints.

## Sources
- https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits — 4,194,304-character value limit, 50-char key names (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/PolicyService — `GetPolicyInfoForPlayerAsync` and `ArePaidRandomItemsRestricted` (as recorded in the policy note, 2026-11).
- Paid random items rules: summarised in [[Monetisation Policy, Safety and Age Rules]] from the Creator Docs (checked 2026-11).
- https://create.roblox.com/docs/reference/engine/datatypes/Random — `Random.new`, `NextInteger`.

## Related
- [[Badges, Achievements and Collection Logs in Roblox]]
- [[Inventory, Tools and Hotbars in Roblox]] — backpacks, Tools vs custom equip, custom hotbar, crafting and drops
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]
- [[DataStores, Session Locking and ProfileStore]]
- [[Remotes and Networking Patterns]]
- [[Client-Server Architecture and Remote Security]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Monetisation]]
- [[Trading System Walkthrough]]
- [[Global Leaderboards with OrderedDataStore]]
- [[Common Roblox Exploits and How to Stop Them]]
- [[Cookbook - Luau and Roblox Recipes]]
- [[Roblox Development MOC]]
