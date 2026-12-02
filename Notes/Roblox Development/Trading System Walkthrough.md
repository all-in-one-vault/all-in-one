---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, trading, economy, datastores, security, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "A complete, dupe-resistant player-to-player trading system for Roblox in strict Luau: same-server trades over session-locked profiles, UUID items, item locks, a ready-then-confirm two-phase flow with a version token, an atomic no-yield swap, immediate saves, trade logs, rate-limited validated remotes and PolicyService gating for paid items."
use-when: ["adding trading to a pet, farming, steal-a or collection game", "auditing an existing trade system for duplication bugs", "deciding how to stop scam trades (last-second swaps)", "gating trades of paid items for restricted players", "designing trade logs for rollbacks"]
stack: [roblox, luau]
level: advanced
---

# Trading System Walkthrough

> [!summary] TL;DR
> - **Dupes come from three places**: data not session-locked (rejoin/teleport races), items copied instead of moved, and a **yield between "check" and "write"**. Fix all three: ProfileStore (or a tested lock), UUID items that **move** between tables, and a commit function with **no yields**.
> - Trade only between players **on the same server**. Cross-server trading needs a ledger and is rarely worth it.
> - Two phases: **Ready** (both lock their offers; any change un-readies both and bumps a `version`) → **Confirm** (after a 3–5 s countdown, both confirm the **same version**). This kills last-second swap scams.
> - **Lock every offered item** (`lockedBy[uuid] = tradeId`) so it can't be sold, deleted, equipped-and-fused or offered in another trade during the trade.
> - Gate paid items with `PolicyService` (`IsPaidItemTradingAllowed`), fail closed. Save both profiles right after commit and write a trade log with every UUID.

## Use this note when
- You're adding trading or gifting of items between players.
- Players report duplicated pets or "I lost my item after a trade".
- Read first: [[DataStores, Session Locking and ProfileStore]] (the profile layer this depends on); [[Remotes and Networking Patterns]] (rate limiting); [[Monetisation Policy, Safety and Age Rules]] (trading gates).
- Read instead: [[MemoryStore and MessagingService]] if you are tempted by cross-server trading (and then reconsider).

## Data model

Not run — check before use (data shape only).

```text
profile.Data = {
  version = 3,
  inventory = {
    ["7F3C..."] = { id = "DragonPet", level = 12, xp = 340, paid = true, tradable = true, obtainedAt = 1764300000 },
    ...
  },
  coins = 1200,
}
```

- **Each item instance has a UUID** (`HttpService:GenerateGUID(false)`) created only by server code that grants items.
- Stackables (seeds, potions) are counts; trade them as `{ id, amount }` and check `amount <= owned - lockedAmount`.
- `paid = true` if the item came from Robux directly or indirectly (eggs bought with Robux-bought currency count). This drives policy gating.
- `tradable = false` for starter items, limited rewards or anything you don't want moving.

## The trade state machine

| State | Who acts | Allowed actions | Exits |
|---|---|---|---|
| `Requested` | Target | Accept / Decline | Accept → `Open`; Decline/timeout 20 s → closed |
| `Open` | Both | Add/remove items, set coins, Ready, Cancel | Both ready → `Countdown` |
| `Countdown` | Server timer (3–5 s) | Any change → back to `Open` (both un-ready, version+1); Cancel | Timer ends → `Confirm` |
| `Confirm` | Both | Confirm(version), Cancel | Both confirmed same version → `Committing` |
| `Committing` | Server only | none (no yields) | Success → `Done`; failure → `Failed` (nothing moved) |

Cancel conditions: either player leaves, dies (optional), moves > N studs apart (optional), profile becomes inactive, 3 minutes total, or any validation failure.

## Why each defence exists

| Attack / bug | Defence |
|---|---|
| Trade item, rejoin on another server before save, keep both | Session-locked profiles; saves after commit; other server can't load until release |
| Offer item in two trades at once | `lockedBy[uuid]` item locks |
| Sell/delete/fuse an item while it's offered | Every other system calls `TradeService.isLocked(uuid)` first |
| Swap a rare pet for a common one at the last second | Ready resets on any change; `version` must match at confirm; countdown |
| Spam remote to commit twice | State machine: commit only from `Confirm`; state set to `Committing` before work |
| Yield in the middle of commit (another thread edits inventory) | Commit is pure table work; no `pcall` to services, no `task.wait`, no DataStore calls |
| Client sends fake UUIDs | Server checks UUID exists in that player's inventory and is tradable |
| Restricted player trades paid items | `IsPaidItemTradingAllowed` per player; fail closed |
| Bots spamming trade requests | Rate limit per player; request cooldown per target |
| Scam via misleading UI | Server sends the full authoritative offer list to both clients; UI shows exactly that |

## Code

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Trading/TradeService.luau
-- Same-server, two-phase, dupe-resistant trading over session-locked profiles.
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local PolicyService = game:GetService("PolicyService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

-- ===== Types =====
export type Item = { id: string, level: number, paid: boolean, tradable: boolean }
export type PlayerData = { inventory: { [string]: Item }, coins: number }
-- Minimal interface over ProfileStore's profile object.
export type Profile = {
	Data: PlayerData,
	IsActive: (self: Profile) -> boolean,
	Save: (self: Profile) -> (),
}
type ProfileProvider = { get: (player: Player) -> Profile? }

type Side = { player: Player, items: { [string]: true }, coins: number, ready: boolean, confirmed: number? }
type State = "Requested" | "Open" | "Countdown" | "Confirm" | "Committing" | "Done" | "Failed"
type Trade = {
	id: string, state: State, version: number, createdAt: number,
	a: Side, b: Side, countdownToken: number,
}

-- ===== Config =====
local MAX_ITEMS_PER_SIDE = 12
local MAX_INVENTORY = 500
local REQUEST_TIMEOUT = 20
local TRADE_TIMEOUT = 180
local COUNTDOWN = 4
local MAX_DISTANCE = 60
local RATE_TOKENS, RATE_REFILL_PER_S = 10, 2

local TradeService = {}
local profiles: ProfileProvider
local tradeLog: (entry: { [string]: any }) -> () = function() end

local trades: { [string]: Trade } = {}
local tradeOf: { [Player]: string } = {}
local lockedBy: { [string]: string } = {} -- uuid -> tradeId
local canTradePaid: { [Player]: boolean } = {}
local bucket: { [Player]: { tokens: number, at: number } } = {}

-- ===== Remotes (server-created) =====
local folder = Instance.new("Folder")
folder.Name = "TradeRemotes"
folder.Parent = ReplicatedStorage
local actionRemote = Instance.new("RemoteEvent")
actionRemote.Name = "TradeAction"
actionRemote.Parent = folder
local stateRemote = Instance.new("RemoteEvent")
stateRemote.Name = "TradeState"
stateRemote.Parent = folder

-- ===== Helpers =====
local function allow(player: Player): boolean
	local now = os.clock()
	local b = bucket[player] or { tokens = RATE_TOKENS, at = now }
	b.tokens = math.min(RATE_TOKENS, b.tokens + (now - b.at) * RATE_REFILL_PER_S)
	b.at = now
	bucket[player] = b
	if b.tokens < 1 then return false end
	b.tokens -= 1
	return true
end

local function sideOf(trade: Trade, player: Player): (Side?, Side?)
	if trade.a.player == player then return trade.a, trade.b end
	if trade.b.player == player then return trade.b, trade.a end
	return nil, nil
end

local function snapshot(trade: Trade, side: Side): { [string]: any }
	local profile = profiles.get(side.player)
	local items = {}
	if profile then
		for uuid in side.items do
			local item = profile.Data.inventory[uuid]
			if item then table.insert(items, { uuid = uuid, id = item.id, level = item.level }) end
		end
	end
	return { userId = side.player.UserId, items = items, coins = side.coins, ready = side.ready,
		confirmed = side.confirmed == trade.version }
end

local function push(trade: Trade)
	local payload = { id = trade.id, state = trade.state, version = trade.version,
		a = snapshot(trade, trade.a), b = snapshot(trade, trade.b) }
	for _, side in { trade.a, trade.b } do
		if side.player.Parent then stateRemote:FireClient(side.player, payload) end
	end
end

local function unlockAll(trade: Trade)
	for _, side in { trade.a, trade.b } do
		for uuid in side.items do
			if lockedBy[uuid] == trade.id then lockedBy[uuid] = nil end
		end
	end
end

local function close(trade: Trade, state: State, reason: string)
	if trades[trade.id] == nil then return end
	trade.state = state
	unlockAll(trade)
	trades[trade.id] = nil
	if tradeOf[trade.a.player] == trade.id then tradeOf[trade.a.player] = nil end
	if tradeOf[trade.b.player] == trade.id then tradeOf[trade.b.player] = nil end
	push(trade)
	for _, side in { trade.a, trade.b } do
		if side.player.Parent then stateRemote:FireClient(side.player, { id = trade.id, state = state, reason = reason }) end
	end
end

-- Any change to offers: everyone un-readies, version bumps, countdown cancels.
local function invalidate(trade: Trade)
	trade.version += 1
	trade.countdownToken += 1
	trade.a.ready, trade.b.ready = false, false
	trade.a.confirmed, trade.b.confirmed = nil, nil
	trade.state = "Open"
end

local function near(a: Player, b: Player): boolean
	local ra = a.Character and a.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local rb = b.Character and b.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	return ra ~= nil and rb ~= nil and (ra.Position - rb.Position).Magnitude <= MAX_DISTANCE
end

local function countKeys(t: { [string]: any }): number
	local n = 0
	for _ in t do n += 1 end
	return n
end

-- Pure validation, no yields. Returns an error string or nil.
local function validateSide(trade: Trade, side: Side, other: Side, profile: Profile, otherProfile: Profile): string?
	if not profile:IsActive() then return "profile inactive" end
	if side.coins < 0 or side.coins % 1 ~= 0 or side.coins > profile.Data.coins then return "coins" end
	local paidAllowedForOther = canTradePaid[other.player] == true
	local paidAllowedForMe = canTradePaid[side.player] == true
	for uuid in side.items do
		local item = profile.Data.inventory[uuid]
		if not item then return "missing item" end
		if not item.tradable then return "untradable" end
		if lockedBy[uuid] ~= trade.id then return "lock mismatch" end
		if item.paid and not (paidAllowedForMe and paidAllowedForOther) then return "paid item blocked" end
	end
	local incoming = countKeys(other.items)
	local outgoing = countKeys(side.items)
	if countKeys(profile.Data.inventory) - outgoing + incoming > MAX_INVENTORY then return "inventory full" end
	return nil
end

-- ===== Commit: the only place inventories change. MUST NOT YIELD. =====
local function commit(trade: Trade)
	if trade.state ~= "Confirm" then return end
	trade.state = "Committing"
	local pa, pb = profiles.get(trade.a.player), profiles.get(trade.b.player)
	if not pa or not pb then close(trade, "Failed", "profile missing") return end
	local errA = validateSide(trade, trade.a, trade.b, pa, pb)
	local errB = validateSide(trade, trade.b, trade.a, pb, pa)
	if errA or errB then close(trade, "Failed", errA or errB or "invalid") return end

	-- Move (not copy) item records by UUID.
	local moved: { { uuid: string, from: number, to: number, id: string } } = {}
	for uuid in trade.a.items do
		local item = pa.Data.inventory[uuid]
		pa.Data.inventory[uuid] = nil
		pb.Data.inventory[uuid] = item
		table.insert(moved, { uuid = uuid, from = trade.a.player.UserId, to = trade.b.player.UserId, id = item.id })
	end
	for uuid in trade.b.items do
		local item = pb.Data.inventory[uuid]
		pb.Data.inventory[uuid] = nil
		pa.Data.inventory[uuid] = item
		table.insert(moved, { uuid = uuid, from = trade.b.player.UserId, to = trade.a.player.UserId, id = item.id })
	end
	pa.Data.coins += trade.b.coins - trade.a.coins
	pb.Data.coins += trade.a.coins - trade.b.coins
	-- ===== end of no-yield section =====

	close(trade, "Done", "ok")
	-- Persist soon; ProfileStore queues these saves.
	pa:Save()
	pb:Save()
	task.spawn(tradeLog, { tradeId = trade.id, at = os.time(), a = trade.a.player.UserId, b = trade.b.player.UserId,
		coinsA = trade.a.coins, coinsB = trade.b.coins, moved = moved, version = trade.version })
end

local function startCountdown(trade: Trade)
	trade.state = "Countdown"
	trade.countdownToken += 1
	local token = trade.countdownToken
	push(trade)
	task.delay(COUNTDOWN, function()
		if trades[trade.id] ~= trade or trade.countdownToken ~= token or trade.state ~= "Countdown" then return end
		trade.state = "Confirm"
		push(trade)
	end)
end

-- ===== Actions =====
local handlers: { [string]: (player: Player, a: unknown, b: unknown) -> () } = {}

handlers.Request = function(player, targetId)
	if typeof(targetId) ~= "number" or tradeOf[player] then return end
	local target = Players:GetPlayerByUserId(targetId)
	if not target or target == player or tradeOf[target] then return end
	if not profiles.get(player) or not profiles.get(target) or not near(player, target) then return end
	local trade: Trade = {
		id = HttpService:GenerateGUID(false), state = "Requested", version = 1, createdAt = os.clock(),
		a = { player = player, items = {}, coins = 0, ready = false },
		b = { player = target, items = {}, coins = 0, ready = false },
		countdownToken = 0,
	}
	trades[trade.id] = trade
	tradeOf[player], tradeOf[target] = trade.id, trade.id
	push(trade)
	task.delay(REQUEST_TIMEOUT, function()
		if trades[trade.id] == trade and trade.state == "Requested" then close(trade, "Failed", "timeout") end
	end)
	task.delay(TRADE_TIMEOUT, function()
		if trades[trade.id] == trade then close(trade, "Failed", "timeout") end
	end)
end

handlers.Respond = function(player, accept)
	local trade = trades[tradeOf[player] or ""]
	if not trade or trade.state ~= "Requested" or trade.b.player ~= player then return end
	if accept == true then
		trade.state = "Open"
		push(trade)
	else
		close(trade, "Failed", "declined")
	end
end

handlers.SetItem = function(player, uuid, include)
	local trade = trades[tradeOf[player] or ""]
	if not trade or (trade.state ~= "Open" and trade.state ~= "Countdown" and trade.state ~= "Confirm") then return end
	if typeof(uuid) ~= "string" or #uuid > 64 or typeof(include) ~= "boolean" then return end
	local me = sideOf(trade, player)
	local profile = profiles.get(player)
	if not me or not profile then return end
	if include then
		local item = profile.Data.inventory[uuid]
		if not item or not item.tradable or lockedBy[uuid] then return end
		if countKeys(me.items) >= MAX_ITEMS_PER_SIDE then return end
		if item.paid and not canTradePaid[player] then return end
		lockedBy[uuid] = trade.id
		me.items[uuid] = true
	else
		if not me.items[uuid] then return end
		me.items[uuid] = nil
		if lockedBy[uuid] == trade.id then lockedBy[uuid] = nil end
	end
	invalidate(trade)
	push(trade)
end

handlers.SetCoins = function(player, amount)
	local trade = trades[tradeOf[player] or ""]
	if not trade or trade.state == "Requested" or trade.state == "Committing" then return end
	if typeof(amount) ~= "number" or amount ~= amount or amount < 0 or amount % 1 ~= 0 then return end
	local me = sideOf(trade, player)
	local profile = profiles.get(player)
	if not me or not profile or amount > profile.Data.coins then return end
	me.coins = amount
	invalidate(trade)
	push(trade)
end

handlers.Ready = function(player)
	local trade = trades[tradeOf[player] or ""]
	if not trade or trade.state ~= "Open" then return end
	local me, other = sideOf(trade, player)
	if not me or not other then return end
	if next(me.items) == nil and next(other.items) == nil and me.coins == 0 and other.coins == 0 then return end
	me.ready = true
	if other.ready then startCountdown(trade) else push(trade) end
end

handlers.Confirm = function(player, version)
	local trade = trades[tradeOf[player] or ""]
	if not trade or trade.state ~= "Confirm" or version ~= trade.version then return end
	local me, other = sideOf(trade, player)
	if not me or not other then return end
	me.confirmed = trade.version
	if other.confirmed == trade.version then commit(trade) else push(trade) end
end

handlers.Cancel = function(player)
	local trade = trades[tradeOf[player] or ""]
	if trade and trade.state ~= "Committing" then close(trade, "Failed", "cancelled") end
end

actionRemote.OnServerEvent:Connect(function(player: Player, action: unknown, a: unknown, b: unknown)
	if not allow(player) or typeof(action) ~= "string" then return end
	local handler = handlers[action]
	if handler then handler(player, a, b) end
end)

-- ===== Public API for other systems =====
function TradeService.isLocked(uuid: string): boolean
	return lockedBy[uuid] ~= nil
end

function TradeService.init(provider: ProfileProvider, logger: ((entry: { [string]: any }) -> ())?)
	profiles = provider
	if logger then tradeLog = logger end
end

-- Policy: cache per player, fail closed.
Players.PlayerAdded:Connect(function(player)
	canTradePaid[player] = false
	for attempt = 1, 3 do
		local ok, info = pcall(function() return PolicyService:GetPolicyInfoForPlayerAsync(player) end)
		if ok and typeof(info) == "table" then
			canTradePaid[player] = (info :: any).IsPaidItemTradingAllowed == true
			return
		end
		task.wait(attempt)
	end
end)

-- Cancel trades before the profile layer releases the profile on leave.
Players.PlayerRemoving:Connect(function(player)
	local trade = trades[tradeOf[player] or ""]
	if trade and trade.state ~= "Committing" then close(trade, "Failed", "player left") end
	canTradePaid[player] = nil
	bucket[player] = nil
end)

-- Distance watchdog.
task.spawn(function()
	while true do
		task.wait(1)
		for _, trade in trades do
			if trade.state ~= "Committing" and not near(trade.a.player, trade.b.player) then
				close(trade, "Failed", "too far apart")
			end
		end
	end
end)

return TradeService
```

Wiring (server bootstrap):

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Main.server.luau (excerpt)
local DataStoreService = game:GetService("DataStoreService")
local TradeService = require(script.Parent.Trading.TradeService)
local ProfileManager = require(script.Parent.ProfileManager) -- returns ProfileStore profiles

local logStore = DataStoreService:GetDataStore("TradeLog_v1")
TradeService.init(ProfileManager, function(entry)
	for attempt = 1, 4 do
		local ok = pcall(function() logStore:SetAsync(entry.tradeId, entry) end)
		if ok then return end
		task.wait(2 ^ attempt * 0.5)
	end
	warn("[TradeLog] failed", entry.tradeId)
end)
```

Every other system that removes items must check the lock.

Not run — check before use.

```lua
-- in SellService / FuseService / DeleteService (excerpt)
if TradeService.isLocked(uuid) then return false, "Item is in a trade" end
```

## Client UI rules
- Show **both** offers from the server's `TradeState` payload only; never from local selections.
- Big visible countdown; disable Confirm until state is `Confirm`; send `Confirm` with the `version` you are looking at.
- Highlight changes: when the other side changes an offer, flash it and show "Offer changed — check again".
- Show item stats (level, rarity) from server data so a "fake" lookalike can't be shown.
- Confirm button needs a deliberate press (hold 1 s on mobile is a nice touch).
- Show "Trading is not available for this item" when paid items are blocked by policy, without explaining the player's policy status.

## Testing plan
- [ ] Two-player local server test: normal trade, cancel, decline, timeout, walk away.
- [ ] Change an offer during countdown → both un-ready, version up.
- [ ] Confirm with an old version → ignored.
- [ ] Fire `Confirm` 50 times in a frame from an executor-like test → one commit.
- [ ] Offer the same UUID in two trades → second refused.
- [ ] Sell an item mid-trade → refused.
- [ ] Leave during `Confirm` → trade fails, nothing moved, other player's items unlocked.
- [ ] Rejoin immediately after a trade on another server → data shows the trade (session lock waited).
- [ ] Inventory full → trade fails cleanly.
- [ ] Policy-restricted test account can't offer or receive paid items.
- [ ] Trade log entry written with all UUIDs.

## Decision guide

| If… | Then |
|---|---|
| Game has pets/items people value | Build this; trading drives social play and retention |
| You sell items for Robux | Mark them `paid`; gate with policy; consider making Robux exclusives untradable at first |
| Scams are common | Longer countdown (5 s), value hints, trade history UI, untradable cooldown on newly obtained items (e.g. 24 h) |
| You want cross-server trading | Prefer a "trading plaza" server players teleport to; true cross-server needs a ledger with two-phase commit across profiles — high risk |
| You want gifting only | Same system with one side empty; still lock, version and log |

## Scam patterns and what stops them

| Scam | How it works | Countermeasure in this design |
|---|---|---|
| Last-second swap | Scammer swaps the rare pet for a lookalike right before the victim confirms | Any change bumps `version`, un-readies both, restarts countdown; confirm must quote the version |
| Lookalike items | A common pet with a nickname or skin that looks rare | UI shows server-sent rarity, level and an "official name" line; nicknames shown smaller and filtered |
| "Trust trade" | "Give me yours first and I'll give mine back" | Gifting UI shows a red "You get nothing" warning when one side is empty; optional rule: one-sided trades only between friends |
| Overflow / duplicate offer | Offer the same UUID twice or more than the inventory holds | `me.items` is a set keyed by UUID; locks; inventory-cap check in `validateSide` |
| Off-platform deals | "Pay me on another site" / cross-trading for other games' items | Not technically stoppable; show a rules notice, accept reports ([[Admin, Moderation and Reporting Tools]]). Selling items for real money breaks Roblox's Terms of Use |
| Account sharing to "check" a pet | Victim hands over login | Out of scope for code; rules text + Roblox's own security messaging |

### Numbers worth fixing in config

| Setting | Suggested | Why |
|---|---|---|
| Request timeout | 20 s | Long enough to read, short enough to stop request spam blocking a player |
| Per-target request cooldown | 10 s after a decline | Stops harassment-by-request |
| Max items per side | 12 | Fits one UI page; keeps validation and payloads small |
| Countdown | 4 s (5 s if scams are reported) | Shorter feels laggy-safe; longer annoys honest traders |
| Total trade timeout | 180 s | Frees item locks if someone walks off |
| New-item trade cooldown | 0–24 h | Slows dupe laundering and hatch-and-flip bots; 24 h is common in pet games |
| Payload size | ~12 items × 2 sides × ~60 bytes | Under 2 KB per `TradeState` push |

## Worked example

Bolt the `TradeService` above onto the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]], where pets live in `Data.Pets` as `{ [uuid]: { id } }`, coins are `Data.Coins` and up to three pets are listed in `Data.Equipped`. The trade core stays the same; you add the game-specific rules around it.

### Step 1 — Extend the pet record (schema Version 3)

Trading needs to know if a pet is tradable, whether Robux was involved and when it was obtained. Existing pets get conservative defaults in a migration.

Not run — check before use.

```lua
--!strict
-- shared/Types.luau (Pet gains fields)
export type Pet = {
	id: string,
	paid: boolean,       -- came from Robux directly or indirectly
	tradable: boolean,
	obtainedAt: number,  -- os.time() when granted
}

-- server/Data/Migrations.luau (add a step)
-- [2] = function(d)
--	for _, pet in d.Pets do
--		if pet.tradable == nil then pet.tradable = true end
--		if pet.paid == nil then pet.paid = COINS_SOLD_FOR_ROBUX end -- unknown history: assume paid if coins were ever sold
--		if pet.obtainedAt == nil then pet.obtainedAt = 0 end        -- old pets: no cooldown
--	end
-- end
```

`EggService` must now write `{ id = petId, paid = COINS_SOLD_FOR_ROBUX, tradable = true, obtainedAt = os.time() }`. Assuming `paid = true` when unsure is the fail-closed choice: it only limits trading for policy-restricted players.

### Step 2 — Map the trade core to this game's field names

The core uses `Data.inventory` and `Data.coins`. For this game, rename them in `TradeService.luau` (`inventory` → `Pets`, `coins` → `Coins`) and change the types to match — a search-and-replace inside that one module. Then give it a provider:

Not run — check before use.

```lua
--!strict
-- server/Services/PlayerDataService.luau (addition)
-- Returns the ProfileStore profile so TradeService can call IsActive() and Save().
function PlayerDataService.getProfile(player: Player): any?
	local p = profiles[player]
	return if p and p:IsActive() then p else nil
end

-- server/init.server.luau (wiring excerpt)
-- TradeService.init({ get = PlayerDataService.getProfile }, TradeLog.write)
```

### Step 3 — Game rules as a pure function

Equipped pets add income, so letting one leave mid-equip would desync the multiplier. New pets get a cooldown. Keep the rules pure and call them from `handlers.SetItem` before locking.

Not run — check before use.

```lua
--!strict
-- server/Trading/TradeRules.luau
local Types = require(game:GetService("ReplicatedStorage").Shared.Types)

local NEW_ITEM_COOLDOWN = 24 * 3600

local TradeRules = {}

function TradeRules.canOffer(data: Types.Data, uuid: string, now: number): (boolean, string?)
	local pet = data.Pets[uuid]
	if not pet then
		return false, "Missing"
	end
	if not pet.tradable then
		return false, "Untradable"
	end
	if table.find(data.Equipped, uuid) then
		return false, "Unequip it first"
	end
	if pet.obtainedAt > 0 and now - pet.obtainedAt < NEW_ITEM_COOLDOWN then
		return false, "Too new to trade"
	end
	return true, nil
end

return TradeRules
```

In `handlers.SetItem`, inside the `include` branch and before `lockedBy[uuid] = trade.id`:

Not run — check before use.

```lua
--!strict
-- excerpt for handlers.SetItem (include branch)
local allowed, why = TradeRules.canOffer(profile.Data :: any, uuid, os.time())
if not allowed then
	stateRemote:FireClient(player, { id = trade.id, notice = why })
	return
end
```

And the **equip** handler in the pet service must refuse locked pets: `if TradeService.isLocked(uuid) then return end` — the mirror of the sell/delete rule above.

### Step 4 — After commit: clean up equips, recompute income, keep history

The commit already moved pets by UUID. The simulator then needs: refresh the pets UI for both players, drop any moved UUID from the old owner's `Equipped` (defence in depth — Step 3 should prevent it), and keep a short per-player history the UI can show. Do this right after `close(trade, "Done", "ok")`, still without yields.

Not run — check before use.

```lua
--!strict
-- server/Trading/AfterTrade.luau
local PlayerData = require(game:GetService("ServerScriptService").Server.Services.PlayerDataService)

local HISTORY_MAX = 20

export type HistoryRow = { tradeId: string, at: number, with: number, gave: number, got: number }

local AfterTrade = {}

local function scrubEquipped(data: any)
	local kept = {}
	for _, uuid in data.Equipped do
		if data.Pets[uuid] then
			table.insert(kept, uuid)
		end
	end
	data.Equipped = kept
end

function AfterTrade.apply(player: Player, tradeId: string, otherUserId: number, gave: number, got: number)
	local data = PlayerData.get(player) :: any
	if not data then
		return
	end
	scrubEquipped(data)
	data.TradeHistory = data.TradeHistory or {}
	table.insert(data.TradeHistory, 1, { tradeId = tradeId, at = os.time(), with = otherUserId, gave = gave, got = got })
	while #data.TradeHistory > HISTORY_MAX do
		table.remove(data.TradeHistory)
	end
	PlayerData.changed(player, "Pets")
	PlayerData.changed(player, "Equipped")
	PlayerData.changed(player, "Coins")
end

return AfterTrade
```

Add `TradeHistory = {}` to the template. Income recalculates automatically because `Economy.incomePerSecond` reads `Equipped` every tick.

### Step 5 — Support lookup and rollback

The trade log (keyed by `tradeId`) plus each player's `TradeHistory` answers "I got scammed" tickets. A rollback is a **new, logged admin action**, not an edit of the log: lock both profiles (both players online, or use ProfileStore `MessageAsync` to queue the reversal), check each UUID is still where the trade put it, move it back, and write a ModLog entry. If a pet has since been traded on, stop — chasing chains causes more damage than it fixes. Admin tooling: [[Admin, Moderation and Reporting Tools]].

### Step 6 — Run the tests

Run the **Testing plan** above, plus three simulator-specific cases: offer an equipped pet (refused with "Unequip it first"), offer a pet hatched a minute ago (refused with "Too new to trade"), and check both players' income per second after a trade matches `Economy.incomePerSecond` on their new data.

## Pitfalls
- **Using Instances (ObjectValues, Tools) as the source of truth for items.** Data lives in the profile; Instances are views.
- **Calling `DataStore:UpdateAsync` per item inside the commit.** Yields and partial failures = dupes or losses. Commit in memory, then let the profile save.
- **No session lock.** The single biggest dupe cause on Roblox.
- **Trusting client "ready" or "confirmed" flags in a payload.** The server tracks them.
- **Unlimited request spam.** Rate limit and add a per-target cooldown.
- **Forgetting to unlock items on every exit path.** Items get stuck "in trade". `close` must always unlock.
- **Trading items that have value outside the item (equipped buffs, active timers).** Unequip and stop timers before allowing an item into a trade.

## FAQ

**Q: Can I let players trade across servers?**
Avoid it. Two servers can't hold both session locks at once, so you'd need a ledger with two-phase commit and recovery for every crash point. A "trading plaza" place players teleport into gives the same social result with the same-server design here.

**Q: Is trading Robux-bought items allowed?**
Yes in general, but some players' policies forbid paid-item trading; check `PolicyService:GetPolicyInfoForPlayerAsync(player).IsPaidItemTradingAllowed` for **both** sides and fail closed. Rules: [[Monetisation Policy, Safety and Age Rules]].

**Q: Can players trade for Robux or sell pets for real money?**
Not inside your game via trades — Roblox has no player-to-player Robux transfer API, and selling items for real money or off-platform payment breaks Roblox's Terms of Use. Treat it as a reportable offence in your rules.

**Q: Why not use `RemoteFunction` for Confirm so the client knows it worked?**
The server already pushes the authoritative `TradeState` to both players; a RemoteFunction adds a yield and gives exploiters a handle to hold threads. One-way events plus state pushes are simpler and safer ([[Remotes and Networking Patterns]]).

**Q: How do I find dupes that already happened?**
Scan profiles for UUIDs that appear in more than one player's data (an offline job with `ListKeysAsync`, run off-peak because it shares the DataStore budget) and cross-check the trade log. One UUID in two inventories is proof of a dupe.

**Q: Should coins be tradable?**
Often no — coin trading enables alt-account farming and real-money coin selling. If you allow it, cap coins per trade (e.g. 10% of the sender's balance) and log it.

**Q: What happens if the server crashes mid-trade?**
Before commit: nothing moved, locks were in memory and vanish. After commit but before save: both profiles revert to their last save together — the trade never happened for either player, so there's no dupe. That symmetry is why the commit is in memory and the save is per profile.

**Q: How do I stop bots spamming trade requests?**
The per-player token bucket on `TradeAction`, a per-target cooldown after decline, a minimum account playtime before trading (e.g. 30 minutes in this game), and a "trade requests: everyone / friends / off" setting.

## Unverified / changes fast
- Suggested cooldowns and timeouts are design defaults, not Roblox requirements.
- PolicyService field names (`IsPaidItemTradingAllowed`) as of late 2026 — check the PolicyService reference.
- ProfileStore's `Profile:Save()` / `IsActive()` method names — check the ProfileStore docs you installed; adapt the `Profile` type.
- Roblox rules on what counts as a "paid" item for trading restrictions — read [[Monetisation Policy, Safety and Age Rules]] and the official policy page.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — how pet and trading games on Roblox structure economies and services.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — duplication and rollback incidents and what they teach.
- [[Reference Repos - Roblox and Luau]] — ProfileStore and maintained libraries this builds on.
- [[Errors and Fixes - Roblox and Luau]] and [[Cookbook - Luau and Roblox Recipes]] — strict-mode fixes and small helpers.
- [[Platform Policies and Guidelines Directory]] — Terms of Use and monetisation policy pages relevant to trading.
- ProfileStore: https://github.com/MadStudioRoblox/ProfileStore
- PolicyService reference: https://create.roblox.com/docs/reference/engine/classes/PolicyService

## Sources
- https://create.roblox.com/docs/reference/engine/classes/PolicyService — `IsPaidItemTradingAllowed` (from knowledge; not fetched 2026-11-28)
- https://create.roblox.com/docs/cloud-services/data-stores — DataStore error handling and limits (not fetched)
- ProfileStore documentation (MadStudioRoblox) — session locking API (not fetched)

## Related
- [[Inventory, Tools and Hotbars in Roblox]] — backpacks, Tools vs custom equip, custom hotbar, crafting and drops
- [[DataStores, Session Locking and ProfileStore]]
- [[Remotes and Networking Patterns]]
- [[Client-Server Architecture and Remote Security]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]
- [[Admin, Moderation and Reporting Tools]]
- [[Roblox Development MOC]]
