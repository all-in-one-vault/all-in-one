---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, cookbook, roblox, luau]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "71 paste-ready --!strict Luau recipes for Roblox: typed modules and classes, signals, task-based async, maids, player and character lifecycle, validated rate-limited remotes, session-locked DataStore load/save, MemoryStore, server-side tools and hitboxes, tweens, tags, attributes, responsive UI, ProcessReceipt done right, badges, text filtering and teleports, plus simulator staples: promo codes, daily streak rewards, rebirths, TextChatService admin commands and soft shutdown."
use-when: ["writing any Roblox server or client script in strict Luau", "adding a remote that must be safe against exploiters", "saving player data without a library, or understanding what ProfileStore does", "building combat, tools, prompts, tweens or UI quickly", "selling developer products or game passes and granting them correctly"]
stack: [luau, roblox]
level: intermediate
---

# Cookbook - Luau and Roblox Recipes

> [!summary] TL;DR
> - Every script starts with `--!strict`. Type module exports, cast `WaitForChild` results (`:: RemoteEvent`), refine remote arguments from `unknown`.
> - **Server owns the truth.** Clients ask; the server checks type, range, rate, distance and cooldown, then acts. Never trust a number from a client.
> - **Data:** for production use ProfileStore; the session-lock recipes here show the same idea in ~120 lines. Always `UpdateAsync`, retry with backoff, save on leave, autosave, `BindToClose`.
> - **Purchases:** grant in `ProcessReceipt` only, record `PurchaseId` in the player's saved data, return `PurchaseGranted` only after the save succeeds.
> - Use `task.*` (`spawn`, `delay`, `defer`, `wait`, `cancel`), never `wait()`/`spawn()`/`delay()`. Clean up every connection with a maid.
> - API names checked 2026-11: `BadgeService:AwardBadgeAsync` (old `AwardBadge` deprecated), `MarketplaceService:GetProductInfoAsync` (old `GetProductInfo` deprecated), `TeleportService:ReserveServerAsync` deprecated in favour of `TeleportOptions`.

## Use this note when
- You are an AI or a dev writing Roblox code and want strict-typed, server-authoritative snippets to paste in.
- Wrong note? Language basics: [[Luau Language Essentials]] and [[Luau Strict Typing and the New Type Solver]]. Architecture and threat model: [[Client-Server Architecture and Remote Security]]. Remote design: [[Remotes and Networking Patterns]]. Data in depth: [[DataStores, Session Locking and ProfileStore]]. A full worked game: [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].

## Contents
1. [[#Modules and types]] (5)
2. [[#Signals and async with task]] (6)
3. [[#Cleanup]] (3)
4. [[#Players and characters]] (6)
5. [[#Remotes]] (7)
6. [[#DataStores]] (7)
7. [[#MemoryStore and MessagingService]] (3)
8. [[#Tools, combat and cooldowns]] (5)
9. [[#World - tags, attributes, prompts, tweens, sound]] (8)
10. [[#UI]] (5)
11. [[#Monetisation and badges]] (4)
12. [[#Text filtering and teleports]] (3)
13. [[#Serialisation]] (3)
14. [[#Misc]] (1)
15. [[#Simulator staples (added 2026-11-28)]] (5): [[#Promo codes]] · [[#Daily reward with a streak]] · [[#Rebirth with a rising cost]] · [[#Admin chat command with TextChatService]] · [[#Soft shutdown for updates]]

Folder layout assumed: `ReplicatedStorage/Shared` (modules both sides use), `ServerScriptService/Server` (server scripts and modules), `StarterPlayer/StarterPlayerScripts` (client), `ReplicatedStorage/Remotes` (RemoteEvents).

---

## Modules and types

### Typed config module
Use when sharing item or game data between server and client.

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Items.lua
export type Rarity = "Common" | "Rare" | "Epic" | "Legendary"

export type ItemDef = {
	id: string,
	displayName: string,
	price: number,
	rarity: Rarity,
}

local Items: { [string]: ItemDef } = {
	Sword = { id = "Sword", displayName = "Iron Sword", price = 100, rarity = "Common" },
	Bow = { id = "Bow", displayName = "Hunter Bow", price = 250, rarity = "Rare" },
}

for _, def in Items do
	table.freeze(def)
end
table.freeze(Items)

return Items
```
- `table.freeze` makes accidental edits throw instead of silently changing shared data.
- Clients can read everything in ReplicatedStorage. Keep secrets (admin lists, webhook URLs) in ServerStorage or ServerScriptService.

### Typed class with metatables
Use when you need objects with methods (enemies, rounds, shops).

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Enemy.lua
local Enemy = {}
Enemy.__index = Enemy

type EnemyData = {
	name: string,
	health: number,
	maxHealth: number,
}

export type Enemy = typeof(setmetatable({} :: EnemyData, Enemy))

function Enemy.new(name: string, maxHealth: number): Enemy
	local data: EnemyData = { name = name, health = maxHealth, maxHealth = maxHealth }
	return setmetatable(data, Enemy)
end

function Enemy.TakeDamage(self: Enemy, amount: number): boolean
	self.health = math.max(0, self.health - amount)
	return self.health == 0
end

function Enemy.IsAlive(self: Enemy): boolean
	return self.health > 0
end

return Enemy
```
- Write methods as `function Enemy.Method(self: Enemy, ...)` so `self` is typed; call them with `enemy:Method()`.

### String-literal unions instead of enums
Use when a value is one of a fixed set (game state, rarity).

Not run — check before use.
```lua
--!strict
export type RoundState = "Lobby" | "Intermission" | "Playing" | "Ended"

local function nextState(state: RoundState): RoundState
	if state == "Lobby" then
		return "Intermission"
	elseif state == "Intermission" then
		return "Playing"
	elseif state == "Playing" then
		return "Ended"
	else
		return "Lobby"
	end
end
```
- Strict mode flags `nextState("Plaing")` as a type error at edit time.

### Type guards for untrusted values
Use when checking anything from a client, a DataStore or an attribute.

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Guard.lua
local Guard = {}

function Guard.finiteNumber(x: unknown): boolean
	return typeof(x) == "number" and x == x and x > -math.huge and x < math.huge -- rejects NaN and inf
end

function Guard.integerInRange(x: unknown, min: number, max: number): boolean
	return typeof(x) == "number" and x == x and x % 1 == 0 and x >= min and x <= max
end

function Guard.shortString(x: unknown, maxLen: number): boolean
	return typeof(x) == "string" and #x > 0 and #x <= maxLen and utf8.len(x) ~= nil
end

function Guard.instanceOf(x: unknown, className: string): boolean
	return typeof(x) == "Instance" and x:IsA(className)
end

function Guard.vector3(x: unknown, maxMagnitude: number): boolean
	return typeof(x) == "Vector3" and x == x and x.Magnitude <= maxMagnitude
end

return Guard
```
- NaN is the classic exploit: `NaN < 0` and `NaN > 0` are both false, so it slips past range checks. `x == x` is false only for NaN.
- `utf8.len` returns nil for invalid UTF-8, which can break text rendering.
- A `Vector3` containing NaN does not equal itself either, so `x == x` works there too.

### Generic table helpers
Use when mapping, filtering or counting typed lists.

Not run — check before use.
```lua
--!strict
local List = {}

function List.map<T, U>(list: { T }, fn: (T) -> U): { U }
	local out = table.create(#list)
	for i, v in list do
		out[i] = fn(v)
	end
	return out
end

function List.filter<T>(list: { T }, pred: (T) -> boolean): { T }
	local out = {}
	for _, v in list do
		if pred(v) then
			table.insert(out, v)
		end
	end
	return out
end

function List.count<K, V>(dict: { [K]: V }): number
	local n = 0
	for _ in dict do
		n += 1
	end
	return n
end

return List
```
- `#t` only counts the array part. Use `List.count` for dictionaries.

---

## Signals and async with task

### Lightweight Signal
Use when a module needs its own events without BindableEvents.

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Signal.lua
local Signal = {}
Signal.__index = Signal

export type Connection = {
	Connected: boolean,
	Disconnect: (self: Connection) -> (),
}

type SignalData = {
	_handlers: { [Connection]: (...any) -> () },
}

export type Signal = typeof(setmetatable({} :: SignalData, Signal))

function Signal.new(): Signal
	local data: SignalData = { _handlers = {} }
	return setmetatable(data, Signal)
end

function Signal.Connect(self: Signal, fn: (...any) -> ()): Connection
	local handlers = self._handlers
	local connection: Connection = {
		Connected = true,
		Disconnect = function(c: Connection)
			c.Connected = false
			handlers[c] = nil
		end,
	}
	handlers[connection] = fn
	return connection
end

function Signal.Fire(self: Signal, ...: any)
	-- copy so handlers can connect or disconnect while we loop
	for connection, fn in table.clone(self._handlers) do
		if connection.Connected then
			task.spawn(fn, ...)
		end
	end
end

function Signal.Wait(self: Signal): ...any
	local thread = coroutine.running()
	local connection: Connection
	connection = self:Connect(function(...)
		connection:Disconnect()
		task.spawn(thread, ...)
	end)
	return coroutine.yield()
end

function Signal.Destroy(self: Signal)
	for connection in self._handlers do
		connection.Connected = false
	end
	table.clear(self._handlers)
end

return Signal
```
- Handler order is not guaranteed (keys are tables). If order matters, use an array.
- For typed arguments, the community `Signal` / `GoodSignal` packages are battle-tested; see [[Frameworks and Libraries]].

### Run yielding jobs in parallel and wait for all
Use when loading several things at once (badges, data, product info).

Not run — check before use.
```lua
--!strict
local function all(jobs: { () -> any }): ({ any }, { string })
	local results: { any } = {}
	local errors: { string } = {}
	local remaining = #jobs
	local thread = coroutine.running()
	local waiting = false

	for i, job in jobs do
		task.spawn(function()
			local ok, value = pcall(job)
			if ok then
				results[i] = value
			else
				errors[i] = tostring(value)
			end
			remaining -= 1
			if remaining == 0 and waiting then
				task.spawn(thread)
			end
		end)
	end

	if remaining > 0 then
		waiting = true
		coroutine.yield()
	end
	return results, errors
end

-- usage
local results = all({
	function() return BadgeService:UserHasBadgeAsync(userId, 111) end,
	function() return MarketplaceService:UserOwnsGamePassAsync(userId, 222) end,
})
```
- The `waiting` flag matters: if every job finishes without yielding, resuming the running thread would error.

### Wait for an event with a timeout
Use when waiting for something that may never happen.

Not run — check before use.
```lua
--!strict
local function waitForEvent(signal: RBXScriptSignal, timeout: number): (boolean, ...any)
	local thread = coroutine.running()
	local done = false
	local timer: thread? = nil
	local connection = signal:Once(function(...)
		if done then return end
		done = true
		if timer then task.cancel(timer) end
		task.spawn(thread, true, ...)
	end)
	timer = task.delay(timeout, function()
		if done then return end
		done = true
		connection:Disconnect()
		task.spawn(thread, false)
	end)
	return coroutine.yield()
end

local fired = waitForEvent(humanoid.Died, 10)
```
- For children, `parent:WaitForChild("Name", 5)` already takes a timeout and returns nil.

### Retry with exponential backoff
Use when wrapping any web call (DataStore, MessagingService, HttpService).

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Retry.lua
local function retry(attempts: number, baseDelay: number, fn: () -> any): (boolean, any)
	local lastError: any = nil
	for attempt = 1, attempts do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastError = result
		if attempt < attempts then
			task.wait(baseDelay * 2 ^ (attempt - 1) + math.random() * 0.5)
		end
	end
	return false, lastError
end

return retry
```
- Don't retry errors that will never succeed (value too big, invalid key). Check the message and bail early.

### Delay and cancel
Use when scheduling something you may need to call off (despawn timer, round timer).

Not run — check before use.
```lua
--!strict
local despawnThread: thread? = task.delay(30, function()
	coin:Destroy()
end)

-- player collected it early
if despawnThread then
	task.cancel(despawnThread)
	despawnThread = nil
end

task.defer(function()
	print("runs at the end of this frame's resumption cycle")
end)
```
- `task.wait()` with no argument waits one frame (about 1/60 s), not zero.

### Fixed-timestep loop
Use when game logic must tick at a steady rate regardless of frame rate.

Not run — check before use.
```lua
--!strict
local RunService = game:GetService("RunService")

local STEP = 1 / 20 -- 20 ticks per second
local accumulator = 0

local function tick(dt: number)
	-- update cooldowns, AI, round timers
end

RunService.Heartbeat:Connect(function(dt: number)
	accumulator = math.min(accumulator + dt, 0.25) -- avoid a spiral after a lag spike
	while accumulator >= STEP do
		accumulator -= STEP
		tick(STEP)
	end
end)
```

---

## Cleanup

### Maid (Trove/Janitor-style)
Use when an object owns connections, instances or threads that must all go away together.

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Maid.lua
type Destroyable = { Destroy: (any) -> () }
export type MaidTask = RBXScriptConnection | Instance | thread | () -> () | Destroyable

local Maid = {}
Maid.__index = Maid

type MaidData = { _tasks: { MaidTask } }
export type Maid = typeof(setmetatable({} :: MaidData, Maid))

function Maid.new(): Maid
	local data: MaidData = { _tasks = {} }
	return setmetatable(data, Maid)
end

function Maid.Add(self: Maid, item: MaidTask)
	table.insert(self._tasks, item)
end

function Maid.Connect(self: Maid, signal: RBXScriptSignal, fn: (...any) -> ()): RBXScriptConnection
	local connection = signal:Connect(fn)
	table.insert(self._tasks, connection)
	return connection
end

function Maid.Clean(self: Maid)
	local tasks = self._tasks
	self._tasks = {}
	for i = #tasks, 1, -1 do -- reverse order: last added, first cleaned
		local item = tasks[i]
		if typeof(item) == "RBXScriptConnection" then
			item:Disconnect()
		elseif typeof(item) == "Instance" then
			item:Destroy()
		elseif typeof(item) == "thread" then
			if coroutine.running() ~= item then
				pcall(task.cancel, item)
			end
		elseif typeof(item) == "function" then
			item()
		elseif typeof(item) == "table" then
			item:Destroy()
		end
	end
end

Maid.Destroy = Maid.Clean

return Maid
```
- Trove (Sleitnick) and Janitor are maintained library versions with more features.

### Per-player cleanup
Use when anything is created per player (loops, UI state, data sessions).

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")
local Maid = require(game:GetService("ReplicatedStorage").Shared.Maid)

local maids: { [Player]: Maid.Maid } = {}

local function onPlayerAdded(player: Player)
	local maid = Maid.new()
	maids[player] = maid
	maid:Connect(player:GetAttributeChangedSignal("Level"), function()
		print(player.Name, "levelled up")
	end)
	maid:Add(task.spawn(function()
		while true do
			task.wait(60)
			-- give playtime reward
		end
	end))
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayerAdded, p)
end

Players.PlayerRemoving:Connect(function(player: Player)
	local maid = maids[player]
	if maid then
		maid:Clean()
		maids[player] = nil
	end
end)
```
- Tables keyed by `Player` leak memory if you forget `PlayerRemoving`.

### Per-character cleanup
Use when effects or connections belong to one life of a character.

Not run — check before use.
```lua
--!strict
local function onCharacterAdded(player: Player, character: Model)
	local maid = Maid.new()
	local humanoid = character:WaitForChild("Humanoid") :: Humanoid
	maid:Connect(humanoid.HealthChanged, function(health: number)
		character:SetAttribute("LowHealth", health < 20)
	end)
	maid:Connect(character.AncestryChanged, function(_, parent: Instance?)
		if parent == nil then
			maid:Clean()
		end
	end)
end
```
- Characters are destroyed on respawn, which disconnects their own events, but connections to other objects (player, workspace, RunService) stay alive until you disconnect them.

---

## Players and characters

### Handle players who joined before the script ran
Use when setting up anything per player on the server.

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")

local function onPlayerAdded(player: Player)
	print("Hello", player.Name, player.UserId)
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end
```
- In Studio play tests, the player often joins before your script connects. The loop fixes that.

### Character spawned and died
Use when reacting to spawns and deaths on the server.

Not run — check before use.
```lua
--!strict
local function onCharacterAdded(player: Player, character: Model)
	local humanoid = character:WaitForChild("Humanoid") :: Humanoid
	humanoid.Died:Connect(function()
		print(player.Name, "died")
	end)
end

local function onPlayerAdded(player: Player)
	player.CharacterAdded:Connect(function(character: Model)
		onCharacterAdded(player, character)
	end)
	if player.Character then
		task.spawn(onCharacterAdded, player, player.Character)
	end
end
```
- Use `CharacterAppearanceLoaded` if you need accessories to exist first.

### Get the local character on the client
Use when a LocalScript needs the player's character and root part.

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")
local player = Players.LocalPlayer

local function getRoot(): BasePart
	local character: Model = player.Character or player.CharacterAdded:Wait()
	return character:WaitForChild("HumanoidRootPart") :: BasePart
end

player.CharacterAdded:Connect(function(character: Model)
	local humanoid = character:WaitForChild("Humanoid") :: Humanoid
	humanoid.WalkSpeed = 16
end)
```
- Scripts in `StarterCharacterScripts` re-run each spawn; scripts in `StarterPlayerScripts` run once, so they must listen to `CharacterAdded`.

### Leaderstats
Use when showing coins or wins on the player list.

Not run — check before use.
```lua
--!strict
local function createLeaderstats(player: Player): (IntValue, IntValue)
	local stats = Instance.new("Folder")
	stats.Name = "leaderstats" -- exact lowercase name is required

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = 0
	coins.Parent = stats

	local wins = Instance.new("IntValue")
	wins.Name = "Wins"
	wins.Value = 0
	wins.Parent = stats

	stats.Parent = player
	return coins, wins
end
```
- Leaderstats are a display. Keep the real value in the player's data table and copy it in after each change, so there is one source of truth.

### Player state with attributes
Use when the client should see simple per-player state (level, team role, in-round).

Not run — check before use.
```lua
--!strict
-- server
player:SetAttribute("Level", 5)
player:SetAttribute("InRound", true)

-- client
local function readLevel(p: Player): number
	local v = p:GetAttribute("Level")
	return if typeof(v) == "number" then v else 1
end

player:GetAttributeChangedSignal("Level"):Connect(function()
	print("Level is now", readLevel(player))
end)
```
- Attributes set on the server replicate to all clients. Attributes a client sets stay on that client only.

### Respawn after a delay
Use when you control respawns yourself (round games, custom death screens).

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")
Players.CharacterAutoLoads = false
local RESPAWN_TIME = 5

local function spawnPlayer(player: Player)
	if player.Parent == nil then return end -- left the game
	player:LoadCharacter()
	local character = player.Character
	if not character then return end
	local humanoid = character:WaitForChild("Humanoid") :: Humanoid
	humanoid.Died:Once(function()
		task.delay(RESPAWN_TIME, spawnPlayer, player)
	end)
end

Players.PlayerAdded:Connect(spawnPlayer)
```
- `LoadCharacter` yields; check the player is still in the game after it returns. Whether it has an `Async` rename is **unverified** for 2026-11.

---

## Remotes

### Create remotes in one place
Use when setting up the networking layer.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Remotes.server.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local folder = Instance.new("Folder")
folder.Name = "Remotes"

local function event(name: string): RemoteEvent
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = folder
	return r
end

event("BuyItem")
event("Notify")
event("Attack")

local vfx = Instance.new("UnreliableRemoteEvent")
vfx.Name = "Vfx"
vfx.Parent = folder

folder.Parent = ReplicatedStorage -- parent last so clients see all children at once
```

Not run — check before use.
```lua
--!strict
-- client
local Remotes = game:GetService("ReplicatedStorage"):WaitForChild("Remotes")
local BuyItem = Remotes:WaitForChild("BuyItem") :: RemoteEvent
BuyItem:FireServer("Sword")
```
- Making remotes as instances in Studio works just as well and avoids the `WaitForChild` race.

### Validated remote handler
Use when the client asks the server to do something.

Not run — check before use.
```lua
--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Items = require(ReplicatedStorage.Shared.Items)
local RateLimiter = require(script.Parent.RateLimiter)
local Sessions = require(script.Parent.Sessions) -- your data module

local BuyItem = ReplicatedStorage.Remotes:WaitForChild("BuyItem") :: RemoteEvent
local Notify = ReplicatedStorage.Remotes:WaitForChild("Notify") :: RemoteEvent
local limiter = RateLimiter.new(2, 5) -- 2 per second, bursts of 5

BuyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
	if not limiter:Allow(player) then return end
	if typeof(itemId) ~= "string" or #itemId > 40 then return end

	local item = Items[itemId]
	if not item then return end

	local data = Sessions.get(player)
	if not data then return end -- still loading
	if data.Coins < item.price then
		Notify:FireClient(player, "Not enough coins")
		return
	end

	data.Coins -= item.price
	data.Inventory[item.id] = (data.Inventory[item.id] or 0) + 1
	Notify:FireClient(player, "Bought " .. item.displayName)
end)
```
- Type every client argument as `unknown` and refine. Exploiters can send any type, including tables with metatables.
- Never let the client send the price, the reward or the target player's stats.

### Per-player rate limiter (token bucket)
Use when any remote could be spammed.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/RateLimiter.lua
local Players = game:GetService("Players")

type Bucket = { tokens: number, last: number }
type LimiterData = { _rate: number, _burst: number, _buckets: { [Player]: Bucket } }

local RateLimiter = {}
RateLimiter.__index = RateLimiter

export type RateLimiter = typeof(setmetatable({} :: LimiterData, RateLimiter))

function RateLimiter.new(perSecond: number, burst: number): RateLimiter
	local data: LimiterData = { _rate = perSecond, _burst = burst, _buckets = {} }
	local self = setmetatable(data, RateLimiter)
	Players.PlayerRemoving:Connect(function(p: Player)
		self._buckets[p] = nil
	end)
	return self
end

function RateLimiter.Allow(self: RateLimiter, player: Player): boolean
	local now = os.clock()
	local bucket: Bucket = self._buckets[player] or { tokens = self._burst, last = now }
	self._buckets[player] = bucket
	bucket.tokens = math.min(self._burst, bucket.tokens + (now - bucket.last) * self._rate)
	bucket.last = now
	if bucket.tokens < 1 then
		return false
	end
	bucket.tokens -= 1
	return true
end

return RateLimiter
```
- Drop over-limit requests silently. Kicking on one burst punishes laggy players whose packets arrive together.

### RemoteFunction the safe way
Use when the client needs an answer from the server (shop prices, can-I-afford checks).

Not run — check before use.
```lua
--!strict
-- server
local GetShop = Instance.new("RemoteFunction")
GetShop.Name = "GetShop"
GetShop.Parent = game:GetService("ReplicatedStorage").Remotes

GetShop.OnServerInvoke = function(player: Player, category: unknown): { string }
	if typeof(category) ~= "string" then return {} end
	return { "Sword", "Bow" }
end
```

Not run — check before use.
```lua
--!strict
-- client
local GetShop = game:GetService("ReplicatedStorage").Remotes:WaitForChild("GetShop") :: RemoteFunction
local ok, items = pcall(function()
	return GetShop:InvokeServer("Weapons")
end)
```
- Never call `InvokeClient` from the server. A client can make it hang forever or throw.

### UnreliableRemoteEvent for effects
Use when sending frequent cosmetic updates where a dropped packet doesn't matter.

Not run — check before use.
```lua
--!strict
-- server
local Vfx = game:GetService("ReplicatedStorage").Remotes:WaitForChild("Vfx") :: UnreliableRemoteEvent
Vfx:FireAllClients("Hit", hitPosition)

-- client
Vfx.OnClientEvent:Connect(function(kind: string, position: Vector3)
	-- spawn particles at position
end)
```
- Unreliable events can arrive out of order or not at all, and have a small payload cap (about 1 KB, **unverified**). Never use them for state changes.

### Distance and line-of-sight check
Use when a client claims to interact with something.

Not run — check before use.
```lua
--!strict
local MAX_REACH = 12
local LEEWAY = 4 -- latency allowance

local function isNear(player: Player, target: BasePart): boolean
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not root or not root:IsA("BasePart") then return false end
	return (root.Position - target.Position).Magnitude <= MAX_REACH + LEEWAY
end
```

### Compact payloads with buffer
Use when sending many numbers often (positions, inputs).

Not run — check before use.
```lua
--!strict
local function packPosition(v: Vector3): buffer
	local b = buffer.create(12)
	buffer.writef32(b, 0, v.X)
	buffer.writef32(b, 4, v.Y)
	buffer.writef32(b, 8, v.Z)
	return b
end

local function unpackPosition(b: buffer): Vector3?
	if buffer.len(b) ~= 12 then return nil end -- validate on the server
	return Vector3.new(buffer.readf32(b, 0), buffer.readf32(b, 4), buffer.readf32(b, 8))
end
```
- Still validate: an exploiter can send any bytes, including NaN floats.

---

## DataStores

> [!warning] Production data
> These recipes show how session locking works. For a real game, use **ProfileStore** (or ProfileService) and read [[DataStores, Session Locking and ProfileStore]]. Test with Studio API access on a separate test place.

### DataStore call with retry
Use when making any DataStore request.

Not run — check before use.
```lua
--!strict
local DataStoreService = game:GetService("DataStoreService")
local retry = require(game:GetService("ReplicatedStorage").Shared.Retry)

local store = DataStoreService:GetDataStore("PlayerData_v1")

local ok, value = retry(5, 1, function()
	return store:GetAsync("Player_123")
end)
if not ok then
	warn("DataStore failed:", value)
end
```
- Requests share a per-server budget that grows with player count. Check `DataStoreService:GetRequestBudgetForRequestType(Enum.DataStoreRequestType.UpdateAsync)` before bursts.

### Session-locked load
Use when a player joins and you must stop two servers editing their data at once.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/PlayerData.lua (part 1)
local DataStoreService = game:GetService("DataStoreService")
local store = DataStoreService:GetDataStore("PlayerData_v1")

local JOB_ID = if game.JobId ~= "" then game.JobId else "studio"
local LOCK_EXPIRY = 30 * 60 -- seconds; a crashed server's lock is ignored after this

export type PlayerData = {
	Version: number,
	Coins: number,
	Inventory: { [string]: number },
	ReceiptIds: { string },
}

type Lock = { JobId: string, Time: number }
type Stored = { Data: PlayerData, Lock: Lock? }

local function defaultData(): PlayerData
	return { Version = 1, Coins = 0, Inventory = {}, ReceiptIds = {} }
end

local function loadLocked(userId: number): PlayerData?
	local key = "Player_" .. userId
	for attempt = 1, 6 do
		local lockedElsewhere = false
		local ok, result = pcall(function()
			return store:UpdateAsync(key, function(current: Stored?, keyInfo: DataStoreKeyInfo?)
				local now = os.time()
				local lock = current and current.Lock
				if lock and lock.JobId ~= JOB_ID and now - lock.Time < LOCK_EXPIRY then
					lockedElsewhere = true
					return nil -- cancel: another server owns this session
				end
				lockedElsewhere = false
				local stored: Stored = current or { Data = defaultData(), Lock = nil }
				stored.Lock = { JobId = JOB_ID, Time = now }
				local userIds = if keyInfo then keyInfo:GetUserIds() else { userId }
				return stored, userIds
			end)
		end)
		if ok and result and not lockedElsewhere then
			return (result :: Stored).Data
		end
		task.wait(math.min(2 ^ attempt, 15)) -- old server may still be saving
	end
	return nil
end
```
- The transform can run more than once. Set flags on every path, as above, and never yield inside it.
- Return `keyInfo:GetUserIds()` (and metadata if you use it), or the stored user IDs are wiped. User IDs help with GDPR removal requests.
- If load fails, kick the player with a friendly message. Never let them play on default data that will overwrite their real save.

### Save and release
Use when autosaving, and when the player leaves.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/PlayerData.lua (part 2)
local function save(userId: number, data: PlayerData, release: boolean): boolean
	local key = "Player_" .. userId
	local lostLock = false
	local ok, err = pcall(function()
		store:UpdateAsync(key, function(current: Stored?, keyInfo: DataStoreKeyInfo?)
			local lock = current and current.Lock
			if lock and lock.JobId ~= JOB_ID then
				lostLock = true
				return nil -- never overwrite another server's session
			end
			lostLock = false
			local stored: Stored = {
				Data = data,
				Lock = if release then nil else { JobId = JOB_ID, Time = os.time() },
			}
			local userIds = if keyInfo then keyInfo:GetUserIds() else { userId }
			return stored, userIds
		end)
	end)
	if not ok then
		warn("Save failed for", userId, err)
	elseif lostLock then
		warn("Lost session lock for", userId)
	end
	return ok and not lostLock
end
```
- Each save refreshes `Lock.Time`, so autosave interval must be well under `LOCK_EXPIRY`.
- Max value size per key is 4 MB (from knowledge, **unverified** for 2026-11). Keep data far smaller.

### Wire up join, leave and autosave
Use when connecting the load/save functions to the player lifecycle.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/PlayerData.lua (part 3)
local Players = game:GetService("Players")
local AUTOSAVE_INTERVAL = 120

local sessions: { [Player]: PlayerData } = {}
local activeSaves = 0

local function trackedSave(player: Player, data: PlayerData, release: boolean): boolean
	activeSaves += 1
	local ok = save(player.UserId, data, release)
	activeSaves -= 1
	return ok
end

Players.PlayerAdded:Connect(function(player: Player)
	local data = loadLocked(player.UserId)
	if player.Parent == nil then
		if data then save(player.UserId, data, true) end -- left during load: release
		return
	end
	if not data then
		player:Kick("Could not load your data. Please rejoin in a minute.")
		return
	end
	sessions[player] = migrate(data) -- see the migration recipe
end)

Players.PlayerRemoving:Connect(function(player: Player)
	local data = sessions[player]
	if not data then return end
	sessions[player] = nil
	trackedSave(player, data, true)
end)

task.spawn(function()
	while true do
		task.wait(AUTOSAVE_INTERVAL)
		for player, data in sessions do
			task.spawn(trackedSave, player, data, false)
		end
	end
end)

local PlayerData = {}
function PlayerData.get(player: Player): PlayerData?
	return sessions[player]
end
function PlayerData.saveNow(player: Player): boolean
	local data = sessions[player]
	return if data then trackedSave(player, data, false) else false
end
PlayerData.sessions = sessions
PlayerData.activeSaves = function(): number return activeSaves end
return PlayerData
```
- Code must check `PlayerData.get(player)` for nil; the player exists before their data does.

### BindToClose
Use when the server shuts down (update, last player left) and must save everyone.

Not run — check before use.
```lua
--!strict
local RunService = game:GetService("RunService")

game:BindToClose(function()
	for player, data in PlayerData.sessions do
		PlayerData.sessions[player] = nil
		task.spawn(function()
			save(player.UserId, data, true)
		end)
	end
	local deadline = os.clock() + (if RunService:IsStudio() then 5 else 25)
	while PlayerData.activeSaves() > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
	task.wait(1) -- let the spawned saves finish their first request
end)
```
- The server gets about 30 seconds total after `BindToClose` starts. Save in parallel, not one by one.

### Schema versions, migrations and defaults
Use when you add or rename fields after launch.

Not run — check before use.
```lua
--!strict
local CURRENT_VERSION = 3

local TEMPLATE: PlayerData = defaultData()
TEMPLATE.Version = CURRENT_VERSION

-- each function upgrades from version N to N+1
local MIGRATIONS: { [number]: (any) -> any } = {
	[1] = function(d)
		d.Inventory = d.Inventory or {}
		return d
	end,
	[2] = function(d)
		d.Coins = math.floor(d.Coins or 0) -- fix old float coins
		return d
	end,
}

local function reconcile(target: { [any]: any }, template: { [any]: any })
	for k, v in template do
		if target[k] == nil then
			target[k] = if typeof(v) == "table" then table.clone(v) else v
		elseif typeof(v) == "table" and typeof(target[k]) == "table" then
			reconcile(target[k], v)
		end
	end
end

local function migrate(data: any): PlayerData
	local version = if typeof(data.Version) == "number" then data.Version else 1
	while version < CURRENT_VERSION do
		local step = MIGRATIONS[version]
		if step then data = step(data) end
		version += 1
	end
	data.Version = CURRENT_VERSION
	reconcile(data, TEMPLATE)
	return data :: PlayerData
end
```
- Put this block above part 3 in the module: a `local function` can only be called by code written below it.
- `table.clone` is shallow. For nested template tables, clone deeply.

### Global leaderboard with OrderedDataStore
Use when showing all-time top players.

Not run — check before use.
```lua
--!strict
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local winsStore = DataStoreService:GetOrderedDataStore("Wins_v1")

local function submit(userId: number, wins: number)
	pcall(function()
		winsStore:SetAsync(tostring(userId), math.floor(wins)) -- integers only
	end)
end

local nameCache: { [number]: string } = {}
local function nameFor(userId: number): string
	if nameCache[userId] then return nameCache[userId] end
	local ok, name = pcall(function()
		return Players:GetNameFromUserIdAsync(userId)
	end)
	nameCache[userId] = if ok then name else "Unknown"
	return nameCache[userId]
end

local function top(n: number): { { name: string, wins: number } }
	local ok, pages = pcall(function()
		return winsStore:GetSortedAsync(false, n) -- false = descending
	end)
	if not ok then return {} end
	local out = {}
	for _, entry in (pages :: DataStorePages):GetCurrentPage() do
		table.insert(out, { name = nameFor(tonumber(entry.key) or 0), wins = entry.value })
	end
	return out
end
```
- Refresh the board every 60+ seconds, not every frame. For weekly boards, use a dated store name (`Wins_2026W48`) or a MemoryStore sorted map.

---

## MemoryStore and MessagingService

### Weekly leaderboard with a sorted map
Use when you need a fast, expiring cross-server ranking.

Not run — check before use.
```lua
--!strict
local MemoryStoreService = game:GetService("MemoryStoreService")
local board = MemoryStoreService:GetSortedMap("WeeklyCoins")
local WEEK = 7 * 24 * 60 * 60

local function submitScore(player: Player, score: number)
	pcall(function()
		-- value = display name, sortKey = score
		board:SetAsync(tostring(player.UserId), player.DisplayName, WEEK, score)
	end)
end

local function topTen(): { { key: string, value: any, sortKey: any } }
	local ok, items = pcall(function()
		return board:GetRangeAsync(Enum.SortDirection.Descending, 10)
	end)
	return if ok then items else {}
end
```
- MemoryStore is memory, not storage. Items expire (max 45 days) and the whole store can be evicted. Never keep the only copy of anything there.

### Cross-server queue
Use when matchmaking or handing jobs between servers.

Not run — check before use.
```lua
--!strict
local MemoryStoreService = game:GetService("MemoryStoreService")
local queue = MemoryStoreService:GetQueue("Matchmaking", 30) -- items read are hidden for 30 s

local function enqueue(player: Player)
	pcall(function()
		queue:AddAsync({ userId = player.UserId, joined = os.time() }, 300, 0) -- expire after 5 min
	end)
end

local function takeBatch(count: number): { any }
	local ok, items, readId = pcall(function()
		return queue:ReadAsync(count, false, 5)
	end)
	if not ok or not items or #items == 0 then return {} end
	-- process, then remove so they don't reappear after the invisibility timeout
	pcall(function()
		queue:RemoveAsync(readId)
	end)
	return items
end
```
- If you crash before `RemoveAsync`, the items come back after the invisibility timeout. That is the point: no job is lost.

### Announce to every server
Use when sending global events (admin messages, limited drops).

Not run — check before use.
```lua
--!strict
local MessagingService = game:GetService("MessagingService")
local TOPIC = "Announcements"

local ok, connection = pcall(function()
	return MessagingService:SubscribeAsync(TOPIC, function(message: { Data: any, Sent: number })
		if typeof(message.Data) == "table" and typeof(message.Data.text) == "string" then
			print("Announcement:", message.Data.text)
		end
	end)
end)

local function announce(text: string)
	pcall(function()
		MessagingService:PublishAsync(TOPIC, { text = text }) -- payload limit about 1 KB
	end)
end
```
- Delivery is best effort. Don't use it for anything that must arrive (currency). Limits: [[MemoryStore and MessagingService]].

---

## Tools, combat and cooldowns

### Server-side tool with a cooldown
Use when a tool does damage or gives rewards.

Not run — check before use.
```lua
--!strict
-- Script (server) inside the Tool
local Players = game:GetService("Players")
local tool = script.Parent :: Tool
local COOLDOWN = 0.6
local DAMAGE = 20
local lastUse: { [Player]: number } = {}

tool.Activated:Connect(function()
	local character = tool.Parent
	if not character or not character:IsA("Model") then return end
	local player = Players:GetPlayerFromCharacter(character)
	if not player then return end

	local now = os.clock()
	if now - (lastUse[player] or 0) < COOLDOWN then return end
	lastUse[player] = now

	local root = character:FindFirstChild("HumanoidRootPart")
	if not root or not root:IsA("BasePart") then return end
	local cf = root.CFrame * CFrame.new(0, 0, -3)
	for _, humanoid in hitbox(cf, Vector3.new(5, 5, 5), { character }) do
		humanoid:TakeDamage(DAMAGE)
	end
end)

Players.PlayerRemoving:Connect(function(p: Player)
	lastUse[p] = nil
end)
```
- `Tool.Activated` fires on the server when the client clicks, so the server decides hits. The client only plays the swing animation.

### Box hitbox with GetPartBoundsInBox
Use when checking who is inside an attack area.

Not run — check before use.
```lua
--!strict
local function hitbox(cframe: CFrame, size: Vector3, ignore: { Instance }): { Humanoid }
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = ignore

	local seen: { [Humanoid]: boolean } = {}
	local hits: { Humanoid } = {}
	for _, part in workspace:GetPartBoundsInBox(cframe, size, params) do
		local model = part:FindFirstAncestorOfClass("Model")
		local humanoid = if model then model:FindFirstChildOfClass("Humanoid") else nil
		if humanoid and not seen[humanoid] and humanoid.Health > 0 then
			seen[humanoid] = true
			table.insert(hits, humanoid)
		end
	end
	return hits
end
```
- One model has many parts, so de-duplicate by humanoid or one swing hits 15 times. Deeper patterns: [[Combat, Hitboxes and Server Authority]].

### Raycast and validate a shot
Use when a client fires a weapon and the server decides the hit.

Not run — check before use.
```lua
--!strict
local MAX_RANGE = 300
local MAX_ORIGIN_DRIFT = 10

Shoot.OnServerEvent:Connect(function(player: Player, origin: unknown, direction: unknown)
	if typeof(origin) ~= "Vector3" or typeof(direction) ~= "Vector3" then return end
	if origin ~= origin or direction ~= direction or direction.Magnitude < 0.01 then return end

	local character = player.Character
	local head = character and character:FindFirstChild("Head")
	if not head or not head:IsA("BasePart") then return end
	if (head.Position - origin).Magnitude > MAX_ORIGIN_DRIFT then return end -- origin must be near the player

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { character :: Instance }

	local result = workspace:Raycast(origin, direction.Unit * MAX_RANGE, params)
	if result then
		local model = result.Instance:FindFirstAncestorOfClass("Model")
		local humanoid = if model then model:FindFirstChildOfClass("Humanoid") else nil
		if humanoid then humanoid:TakeDamage(25) end
	end
end)
```
- Rate-limit shooting to the weapon's fire rate on the server too.

### Reusable cooldown module
Use when many actions share cooldown logic.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Cooldowns.lua
local Players = game:GetService("Players")

local last: { [Player]: { [string]: number } } = {}

local Cooldowns = {}

function Cooldowns.try(player: Player, action: string, seconds: number): boolean
	local now = os.clock()
	local map = last[player]
	if not map then
		map = {}
		last[player] = map
	end
	local t = map[action]
	if t and now - t < seconds then
		return false
	end
	map[action] = now
	return true
end

Players.PlayerRemoving:Connect(function(p: Player)
	last[p] = nil
end)

return Cooldowns
```
- Use `os.clock()` for short cooldowns; it is per-server. For cooldowns that survive rejoining (daily rewards), store `os.time()` in player data.

### Touched with a debounce
Use when parts give rewards or damage on touch.

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")
local part = script.Parent :: BasePart
local COOLDOWN = 1
local lastTouch: { [Player]: number } = {}

part.Touched:Connect(function(hit: BasePart)
	local character = hit.Parent
	if not character then return end
	local player = Players:GetPlayerFromCharacter(character)
	if not player then return end
	local now = os.clock()
	if now - (lastTouch[player] or 0) < COOLDOWN then return end
	lastTouch[player] = now
	-- give reward
end)

Players.PlayerRemoving:Connect(function(p: Player)
	lastTouch[p] = nil
end)
```
- `Touched` fires many times per contact and is driven by client physics for the player's own parts. Treat it as a hint and re-check distance for valuable rewards.

---

## World - tags, attributes, prompts, tweens, sound

### CollectionService tagged objects
Use when many parts share behaviour (lava, coins, doors).

Not run — check before use.
```lua
--!strict
local CollectionService = game:GetService("CollectionService")
local Maid = require(game:GetService("ReplicatedStorage").Shared.Maid)

local TAG = "Lava"
local maids: { [Instance]: Maid.Maid } = {}

local function setup(instance: Instance)
	if not instance:IsA("BasePart") then return end
	local maid = Maid.new()
	maids[instance] = maid
	maid:Connect(instance.Touched, function(hit: BasePart)
		local humanoid = hit.Parent and hit.Parent:FindFirstChildOfClass("Humanoid")
		if humanoid then humanoid.Health = 0 end
	end)
end

local function teardown(instance: Instance)
	local maid = maids[instance]
	if maid then
		maid:Clean()
		maids[instance] = nil
	end
end

for _, inst in CollectionService:GetTagged(TAG) do
	task.spawn(setup, inst)
end
CollectionService:GetInstanceAddedSignal(TAG):Connect(setup)
CollectionService:GetInstanceRemovedSignal(TAG):Connect(teardown)
```
- Add tags in Studio's Tag Editor or with `part:AddTag("Lava")`. With streaming on, clients get added/removed signals as parts stream in and out.

### Attributes for configuration and state
Use when parts carry settings (reward amount, door locked) or small replicated state.

Not run — check before use.
```lua
--!strict
local function numberAttr(inst: Instance, name: string, default: number): number
	local v = inst:GetAttribute(name)
	return if typeof(v) == "number" then v else default
end

local chest = workspace:WaitForChild("Chest") :: Model
local reward = numberAttr(chest, "Reward", 50)

chest:SetAttribute("Opened", false)
chest:GetAttributeChangedSignal("Opened"):Connect(function()
	print("Opened:", chest:GetAttribute("Opened"))
end)
```
- Attribute names: letters, numbers and underscores, up to 100 characters, no `RBX` prefix (from knowledge). Values cannot be tables or instances.

### ProximityPrompt interaction
Use when players press E (or tap) to interact.

Not run — check before use.
```lua
--!strict
local chest = workspace:WaitForChild("Chest") :: Model
local primary = chest.PrimaryPart :: BasePart

local prompt = Instance.new("ProximityPrompt")
prompt.ActionText = "Open"
prompt.ObjectText = "Chest"
prompt.HoldDuration = 0.5
prompt.MaxActivationDistance = 10
prompt.RequiresLineOfSight = false
prompt.Parent = primary

prompt.Triggered:Connect(function(player: Player)
	if chest:GetAttribute("Opened") then return end
	if not Cooldowns.try(player, "OpenChest", 1) then return end
	chest:SetAttribute("Opened", true)
	prompt.Enabled = false
	-- give reward on the server
end)
```
- `Triggered` fires on the server with the player, but an exploiter can fire prompts from far away. Re-check distance for valuable actions.

### Tween a part
Use when moving doors, platforms or UI smoothly.

Not run — check before use.
```lua
--!strict
local TweenService = game:GetService("TweenService")
local door = workspace:WaitForChild("Door") :: BasePart

local info = TweenInfo.new(0.6, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local openTween = TweenService:Create(door, info, { CFrame = door.CFrame * CFrame.new(0, 8, 0) })

openTween:Play()
openTween.Completed:Wait()
```
- Tween anchored parts only; physics fights tweens on unanchored parts.
- Server tweens replicate in steps and look choppy. For smooth visuals, set the state on the server (attribute) and tween on each client.

### Client-side tween from a server attribute
Use when the server decides and every client animates locally.

Not run — check before use.
```lua
--!strict
-- LocalScript: animates every door tagged "Door" when its "Open" attribute changes
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local INFO = TweenInfo.new(0.5, Enum.EasingStyle.Sine)

local function bind(door: Instance)
	if not door:IsA("BasePart") then return end
	local closed = door.CFrame
	local open = closed * CFrame.new(0, 8, 0)
	local function apply()
		local target = if door:GetAttribute("Open") then open else closed
		TweenService:Create(door, INFO, { CFrame = target }):Play()
	end
	door:GetAttributeChangedSignal("Open"):Connect(apply)
	apply()
end

for _, d in CollectionService:GetTagged("Door") do bind(d) end
CollectionService:GetInstanceAddedSignal("Door"):Connect(bind)
```
- The server must not also move the door, or server and client fight. Use an invisible server-side collider if collisions matter.

### Play a sound in the world or locally
Use when giving audio feedback.

Not run — check before use.
```lua
--!strict
local SoundService = game:GetService("SoundService")

local function playAt(soundId: string, parent: Instance, volume: number?)
	local sound = Instance.new("Sound")
	sound.SoundId = soundId -- "rbxassetid://123456"
	sound.Volume = volume or 0.5
	sound.RollOffMaxDistance = 80
	sound.Parent = parent
	sound:Play()
	sound.Ended:Once(function()
		sound:Destroy()
	end)
end

-- client only: UI click that only this player hears
local click = SoundService:WaitForChild("Click") :: Sound
SoundService:PlayLocalSound(click)
```
- Preload important sounds with `ContentProvider:PreloadAsync` on the client. The newer Audio API (`AudioPlayer`, wires) is covered in [[Audio and Sound Design on Roblox]].

### Clone, place and auto-despawn
Use when spawning coins, enemies or projectiles from a template.

Not run — check before use.
```lua
--!strict
local ServerStorage = game:GetService("ServerStorage")
local template = ServerStorage:WaitForChild("Coin") :: Model
local container = workspace:WaitForChild("Coins")

local function spawnCoin(position: Vector3): Model
	local coin = template:Clone()
	coin:PivotTo(CFrame.new(position))
	coin.Parent = container
	task.delay(30, function()
		if coin.Parent then coin:Destroy() end
	end)
	return coin
end
```
- Use `PivotTo` for models, not `SetPrimaryPartCFrame` (deprecated).

### Weighted random pick
Use when rolling loot or eggs.

Not run — check before use.
```lua
--!strict
local rng = Random.new()

export type Weighted<T> = { item: T, weight: number }

local function weightedPick<T>(entries: { Weighted<T> }): T
	local total = 0
	for _, e in entries do
		total += e.weight
	end
	local roll = rng:NextNumber() * total
	for _, e in entries do
		roll -= e.weight
		if roll <= 0 then
			return e.item
		end
	end
	return entries[#entries].item
end

local pet = weightedPick({
	{ item = "Dog", weight = 70 },
	{ item = "Cat", weight = 25 },
	{ item = "Dragon", weight = 5 },
})
```
- Roll on the server only. Paid random items must show odds; see [[Monetisation Policy, Safety and Age Rules]].

---

## UI

### Build a ScreenGui with UIListLayout in code
Use when generating a menu from data.

Not run — check before use.
```lua
--!strict
-- LocalScript in StarterPlayerScripts
local Players = game:GetService("Players")
local player = Players.LocalPlayer

local gui = Instance.new("ScreenGui")
gui.Name = "Shop"
gui.ResetOnSpawn = false
gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets -- stay clear of the top bar and notches

local panel = Instance.new("Frame")
panel.AnchorPoint = Vector2.new(0.5, 0.5)
panel.Position = UDim2.fromScale(0.5, 0.5)
panel.Size = UDim2.fromOffset(420, 320)
panel.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
panel.Parent = gui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 12)
corner.Parent = panel

local padding = Instance.new("UIPadding")
padding.PaddingTop = UDim.new(0, 12)
padding.PaddingBottom = UDim.new(0, 12)
padding.PaddingLeft = UDim.new(0, 12)
padding.PaddingRight = UDim.new(0, 12)
padding.Parent = panel

local layout = Instance.new("UIListLayout")
layout.FillDirection = Enum.FillDirection.Vertical
layout.Padding = UDim.new(0, 8)
layout.SortOrder = Enum.SortOrder.LayoutOrder
layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
layout.Parent = panel

for i, name in { "Sword", "Bow", "Shield" } do
	local button = Instance.new("TextButton")
	button.Name = name
	button.LayoutOrder = i
	button.Size = UDim2.new(1, 0, 0, 48)
	button.Text = name
	button.Font = Enum.Font.GothamBold
	button.TextSize = 20
	button.TextColor3 = Color3.new(1, 1, 1)
	button.BackgroundColor3 = Color3.fromRGB(60, 120, 220)
	button.Parent = panel
end

gui.Parent = player:WaitForChild("PlayerGui")
```
- Parent the `ScreenGui` last so the engine lays everything out once.
- `Font` enums still work; `FontFace` with `Font.new(...)` is the newer API for custom fonts.

### Responsive scaling with UIScale
Use when a fixed-size menu must fit phones and 4K screens.

Not run — check before use.
```lua
--!strict
local BASE = Vector2.new(1280, 720) -- size you designed at
local camera = workspace.CurrentCamera

local scale = Instance.new("UIScale")
scale.Parent = panel

local function update()
	local vp = camera.ViewportSize
	scale.Scale = math.clamp(math.min(vp.X / BASE.X, vp.Y / BASE.Y), 0.6, 1.5)
end

camera:GetPropertyChangedSignal("ViewportSize"):Connect(update)
update()
```
- Pair with `UIAspectRatioConstraint` on square elements and `UISizeConstraint` for max sizes. Layout guidance: [[UI Development]].

### Button with hover and press feedback
Use when buttons should feel alive.

Not run — check before use.
```lua
--!strict
local TweenService = game:GetService("TweenService")
local FAST = TweenInfo.new(0.08, Enum.EasingStyle.Quad)

local function juice(button: GuiButton, onClick: () -> ())
	local s = Instance.new("UIScale")
	s.Parent = button
	local function to(value: number)
		TweenService:Create(s, FAST, { Scale = value }):Play()
	end
	button.MouseEnter:Connect(function() to(1.05) end)
	button.MouseLeave:Connect(function() to(1) end)
	button.MouseButton1Down:Connect(function() to(0.95) end)
	button.MouseButton1Up:Connect(function() to(1.05) end)
	button.Activated:Connect(onClick) -- Activated works for mouse, touch and gamepad
end
```
- Use `Activated` for the action, not `MouseButton1Click`, so gamepad and touch work.

### Inventory grid with UIGridLayout
Use when showing items as tiles.

Not run — check before use.
```lua
--!strict
local scroller = Instance.new("ScrollingFrame")
scroller.Size = UDim2.fromScale(1, 1)
scroller.CanvasSize = UDim2.new()
scroller.AutomaticCanvasSize = Enum.AutomaticSize.Y
scroller.ScrollBarThickness = 6
scroller.BackgroundTransparency = 1
scroller.Parent = panel

local grid = Instance.new("UIGridLayout")
grid.CellSize = UDim2.fromOffset(90, 90)
grid.CellPadding = UDim2.fromOffset(8, 8)
grid.SortOrder = Enum.SortOrder.LayoutOrder
grid.Parent = scroller

for i, itemId in inventoryIds do
	local tile = Instance.new("ImageButton")
	tile.Name = itemId
	tile.LayoutOrder = i
	tile.Image = "rbxassetid://0" -- your icon
	tile.Parent = scroller
end
```
- `AutomaticCanvasSize = Y` with `CanvasSize = 0` removes the manual canvas maths.

### Bind a label to a server value
Use when HUD numbers should update when the server changes them.

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")
local player = Players.LocalPlayer

local function bindCoins(label: TextLabel)
	local leaderstats = player:WaitForChild("leaderstats")
	local coins = leaderstats:WaitForChild("Coins") :: IntValue
	local function render()
		label.Text = string.format("%d coins", coins.Value)
	end
	coins.Changed:Connect(render)
	render()
end
```
- `IntValue.Changed` passes the new value and only fires for `Value`, unlike `Instance.Changed` on other classes.

---

## Monetisation and badges

### ProcessReceipt done right
Use when selling developer products (consumables, currency packs).

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Receipts.server.lua  (the ONLY script that sets ProcessReceipt)
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local PlayerData = require(script.Parent.PlayerData)

type ReceiptInfo = {
	PlayerId: number,
	ProductId: number,
	PurchaseId: string,
	CurrencySpent: number,
	PlaceIdWherePurchased: number,
}

local MAX_RECEIPTS = 200

-- Grant functions must not yield
local PRODUCTS: { [number]: (player: Player, data: PlayerData.PlayerData) -> () } = {
	[1234567] = function(_player, data) data.Coins += 1000 end,
	[2345678] = function(_player, data) data.Coins += 5000 end,
}

local function processReceipt(info: ReceiptInfo): Enum.ProductPurchaseDecision
	local player = Players:GetPlayerByUserId(info.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- retried when they rejoin
	end
	local data = PlayerData.get(player)
	if not data then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- data still loading
	end

	if table.find(data.ReceiptIds, info.PurchaseId) then
		return Enum.ProductPurchaseDecision.PurchaseGranted -- already granted earlier
	end

	local grant = PRODUCTS[info.ProductId]
	if not grant then
		warn("Unknown product", info.ProductId)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	local ok, err = pcall(grant, player, data)
	if not ok then
		warn("Grant failed", err)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	table.insert(data.ReceiptIds, info.PurchaseId)
	while #data.ReceiptIds > MAX_RECEIPTS do
		table.remove(data.ReceiptIds, 1)
	end

	if not PlayerData.saveNow(player) then
		-- Grant + receipt ID stay in memory; the retry will see the ID and
		-- answer PurchaseGranted once a later save has gone through.
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end

MarketplaceService.ProcessReceipt = processReceipt
```
- Returning `PurchaseGranted` before the grant is saved is the top cause of "I paid and got nothing" reports.
- Only one script may set the callback. Never grant from `PromptProductPurchaseFinished`; it is a UI hint, not proof of payment.
- Roblox's own sample stores receipts in a separate purchase-history DataStore with `UpdateAsync`. Storing them inside session-locked player data (as here, and as ProfileStore does) keeps the grant and the record in one atomic save.

### Game pass ownership
Use when a pass unlocks a perk.

Not run — check before use.
```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local VIP_PASS = 98765

local owns: { [Player]: boolean } = {}

local function applyVip(player: Player)
	owns[player] = true
	player:SetAttribute("VIP", true)
end

Players.PlayerAdded:Connect(function(player: Player)
	local ok, result = pcall(function()
		return MarketplaceService:UserOwnsGamePassAsync(player.UserId, VIP_PASS)
	end)
	if ok and result then applyVip(player) end
end)

MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player: Player, passId: number, purchased: boolean)
	if purchased and passId == VIP_PASS then applyVip(player) end
end)

Players.PlayerRemoving:Connect(function(p: Player)
	owns[p] = nil
end)
```
- `UserOwnsGamePassAsync` is cached by Roblox and may lag right after purchase, which is why the `PromptGamePassPurchaseFinished` path exists.

### Prompt a purchase from the client
Use when a shop button sells a product.

Not run — check before use.
```lua
--!strict
-- LocalScript
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local PRODUCT_ID = 1234567

buyButton.Activated:Connect(function()
	MarketplaceService:PromptProductPurchase(Players.LocalPlayer, PRODUCT_ID)
end)
```
- Show the price from `MarketplaceService:GetProductInfoAsync(id, Enum.InfoType.Product)` (the non-Async `GetProductInfo` is deprecated per the docs, 2026-11). Cache it.

### Award a badge
Use when giving achievement badges.

Not run — check before use.
```lua
--!strict
local BadgeService = game:GetService("BadgeService")

local function awardOnce(player: Player, badgeId: number)
	local okHas, has = pcall(function()
		return BadgeService:UserHasBadgeAsync(player.UserId, badgeId)
	end)
	if okHas and has then return end

	local okAward, err = pcall(function()
		return BadgeService:AwardBadgeAsync(player.UserId, badgeId)
	end)
	if not okAward then
		warn("Badge award failed:", err)
	end
end
```
- `AwardBadge` and `UserHasBadge` (no `Async`) are deprecated; use the `Async` versions (checked on the docs 2026-11). `CheckUserBadgesAsync` checks several badges in one call.
- Badges cannot be awarded in Studio test sessions for unpublished places.

---

## Text filtering and teleports

### Filter player-written text
Use when showing any text a player typed (pet names, signs, guild names) to others.

Not run — check before use.
```lua
--!strict
local TextService = game:GetService("TextService")

local function filterForEveryone(text: string, fromUserId: number): string?
	if #text == 0 or #text > 100 then return nil end
	local ok, filtered = pcall(function(): string
		local result = TextService:FilterStringAsync(text, fromUserId, Enum.TextFilterContext.PublicChat)
		return result:GetNonChatStringForBroadcastAsync()
	end)
	return if ok then filtered else nil -- fail closed: show nothing if filtering fails
end
```
- Filter on the server before showing text to anyone else. Common guidance is to save the raw text and filter again when displaying, so filter updates apply (**unverified** as a hard rule).
- For one specific viewer use `GetNonChatStringForUserAsync(toUserId)`. `GetChatForUserAsync` is deprecated.

### Teleport a group with data
Use when moving a party to another place (round servers, dungeons).

Not run — check before use.
```lua
--!strict
local TeleportService = game:GetService("TeleportService")
local DUNGEON_PLACE_ID = 1234567890

local function teleportParty(players: { Player }, partyId: string): boolean
	local options = Instance.new("TeleportOptions")
	options.ShouldReserveServer = true -- private server just for this group
	options:SetTeleportData({ partyId = partyId, fromPlace = game.PlaceId })

	local ok, err = pcall(function()
		return TeleportService:TeleportAsync(DUNGEON_PLACE_ID, players, options)
	end)
	if not ok then warn("Teleport failed:", err) end
	return ok
end

TeleportService.TeleportInitFailed:Connect(function(player: Player, result: Enum.TeleportResult, message: string, placeId: number, options: Instance)
	warn("Teleport init failed", player.Name, result, message)
	-- retry once after a short wait for transient results like Flooded or Failure
end)
```
- `TeleportService:ReserveServerAsync` is marked deprecated on the docs page (checked 2026-11); use `TeleportOptions.ShouldReserveServer` or `ReservedServerAccessCode`.
- Teleports don't work in Studio play tests; test in a published game.

### Read teleport data on arrival
Use when the destination needs to know where the player came from.

Not run — check before use.
```lua
--!strict
local Players = game:GetService("Players")

Players.PlayerAdded:Connect(function(player: Player)
	local joinData = player:GetJoinData()
	local data = joinData.TeleportData
	if typeof(data) == "table" and typeof(data.partyId) == "string" then
		print(player.Name, "arrived with party", data.partyId)
	end
end)
```
- Teleport data passes through the client and can be tampered with. Use it for hints (party ID, spawn point), never for currency or items; load those from DataStores.
- `TeleportService:GetLocalPlayerTeleportData()` reads the same data on the client.

---

## Serialisation

### Vector3, CFrame and Color3 for DataStores
Use when saving positions, builds or colours (DataStores only take JSON-like values).

Not run — check before use.
```lua
--!strict
local Codec = {}

function Codec.vec3(v: Vector3): { number }
	return { v.X, v.Y, v.Z }
end
function Codec.toVec3(t: { number }): Vector3
	return Vector3.new(t[1], t[2], t[3])
end

function Codec.cframe(cf: CFrame): { number }
	local x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22 = cf:GetComponents()
	return { x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22 }
end
function Codec.toCFrame(t: { number }): CFrame
	return CFrame.new(t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8], t[9], t[10], t[11], t[12])
end

function Codec.color(c: Color3): string
	return c:ToHex() -- "ff8800"
end
function Codec.toColor(s: string): Color3
	return Color3.fromHex(s)
end

return Codec
```
- Round positions (`math.round(x * 100) / 100`) to cut size. For grid builds, store grid indices instead of CFrames.

### JSON with HttpService
Use when sending data to a web API or logging tables.

Not run — check before use.
```lua
--!strict
local HttpService = game:GetService("HttpService")

local json = HttpService:JSONEncode({ score = 10, tags = { "a", "b" } })
local ok, decoded = pcall(function()
	return HttpService:JSONDecode(json)
end)
```
- Mixed tables (array part plus string keys) encode badly. Keep arrays and dictionaries separate.
- Outgoing HTTP needs "Allow HTTP Requests" in Game Settings, and secrets belong in Secrets Store (`HttpService:GetSecret`), never in scripts.

### Unique IDs
Use when items need IDs (unique weapons, trades).

Not run — check before use.
```lua
--!strict
local HttpService = game:GetService("HttpService")
local id = HttpService:GenerateGUID(false) -- "7C2E...": no braces
```
- Use GUIDs for item instances so trades and duplication checks can track each item. See [[Trading System Walkthrough]].

---

## Misc

### Know where code is running
Use when a shared module behaves differently on server, client or Studio.

Not run — check before use.
```lua
--!strict
local RunService = game:GetService("RunService")

if RunService:IsServer() then
	-- server-only setup
elseif RunService:IsClient() then
	-- client-only setup
end

local DEBUG = RunService:IsStudio()
```
- Requiring a server-only module from the client still runs it if it's replicated. Keep server modules out of ReplicatedStorage.

---

## Simulator staples (added 2026-11-28)

Same conventions as the rest of the note: `--!strict`, server-authoritative, `Sessions.get(player)` is your data module (or ProfileStore's `profile.Data`), `RateLimiter` is [[#Per-player rate limiter (token bucket)]]. Add the new fields (`RedeemedCodes`, `DailyStreak`, `DailyLastDay`, `Rebirths`, `Multiplier`, `Gems`, `Upgrades`) to your template and bump the schema version ([[#Schema versions, migrations and defaults]]).

### Promo codes
Use when giving out codes on social media ("RELEASE" for 500 coins) that each player can redeem once.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Codes.server.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RateLimiter = require(script.Parent.RateLimiter)
local Sessions = require(script.Parent.Sessions)

type Reward = { coins: number?, gems: number? }
type CodeDef = { reward: Reward, expires: number? } -- expires = Unix seconds, UTC

local CODES: { [string]: CodeDef } = {
	RELEASE = { reward = { coins = 500 } },
	XMAS2026 = { reward = { gems = 25 }, expires = 1798761600 }, -- 2027-01-01T00:00:00Z
}

local RedeemCode = ReplicatedStorage.Remotes:WaitForChild("RedeemCode") :: RemoteFunction
local limiter = RateLimiter.new(0.5, 3) -- one try every 2 s, bursts of 3: stops brute-forcing

RedeemCode.OnServerInvoke = function(player: Player, raw: unknown): (boolean, string)
	if not limiter:Allow(player) then return false, "Slow down" end
	if typeof(raw) ~= "string" or #raw > 30 then return false, "Invalid code" end

	local code = string.upper((string.gsub(raw, "%s", "")))
	local def = CODES[code]
	if not def then return false, "Invalid code" end
	if def.expires and os.time() >= def.expires then return false, "That code has expired" end

	local data = Sessions.get(player)
	if not data then return false, "Still loading, try again" end
	if data.RedeemedCodes[code] then return false, "Already redeemed" end

	data.RedeemedCodes[code] = os.time()
	data.Coins += def.reward.coins or 0
	data.Gems += def.reward.gems or 0
	return true, "Code redeemed!"
end
```
- Codes live on the server only; never put the list in `ReplicatedStorage` (exploiters read it).
- To add codes without a new place version, load `CODES` from a DataStore or Open Cloud-managed config at server start (cache it; refresh every few minutes).
- The client `InvokeServer` call should be wrapped in `pcall` as in [[#RemoteFunction the safe way]].

### Daily reward with a streak
Use when rewarding players for coming back each day, with a bigger prize for consecutive days.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Daily.server.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RateLimiter = require(script.Parent.RateLimiter)
local Sessions = require(script.Parent.Sessions)

local DAY = 86400
local REWARDS: { number } = { 100, 150, 200, 300, 400, 600, 1000 } -- day 1..7; day 8+ keeps paying day 7

local ClaimDaily = ReplicatedStorage.Remotes:WaitForChild("ClaimDaily") :: RemoteFunction
local limiter = RateLimiter.new(1, 3)

local function utcDay(unixSeconds: number): number
	return unixSeconds // DAY -- whole days since 1970-01-01 UTC; resets at 00:00 UTC for everyone
end

ClaimDaily.OnServerInvoke = function(player: Player): (boolean, string)
	if not limiter:Allow(player) then return false, "Slow down" end
	local data = Sessions.get(player)
	if not data then return false, "Still loading" end

	local today = utcDay(os.time())
	local last: number = data.DailyLastDay -- 0 when never claimed
	if last == today then return false, "Come back tomorrow" end

	data.DailyStreak = if last == today - 1 then data.DailyStreak + 1 else 1
	data.DailyLastDay = today
	local reward = REWARDS[math.min(data.DailyStreak, #REWARDS)]
	data.Coins += reward
	return true, `Day {data.DailyStreak}: +{reward} coins`
end
```
- Use the server's `os.time()`, never a time the client sends.
- Show "next reward in hh:mm" on the client from `(today + 1) * DAY - os.time()`, computed on the server and sent with the reply if you want it exact.
- A 1-day grace (`last >= today - 2`) is kinder for players in other time zones; decide and write it down.

### Rebirth with a rising cost
Use when players reset progress for a permanent multiplier, the core loop of most simulators.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Rebirth.server.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RateLimiter = require(script.Parent.RateLimiter)
local Sessions = require(script.Parent.Sessions)

local BASE_COST = 1_000
local COST_GROWTH = 1.5
local MULTIPLIER_PER_REBIRTH = 0.25

local Rebirth = ReplicatedStorage.Remotes:WaitForChild("Rebirth") :: RemoteFunction
local limiter = RateLimiter.new(0.5, 2)

local function rebirthCost(rebirths: number): number
	return math.floor(BASE_COST * COST_GROWTH ^ rebirths)
end

Rebirth.OnServerInvoke = function(player: Player): (boolean, string)
	if not limiter:Allow(player) then return false, "Slow down" end
	local data = Sessions.get(player)
	if not data then return false, "Still loading" end

	local cost = rebirthCost(data.Rebirths)
	if data.Coins < cost then return false, `You need {cost} coins` end

	data.Coins = 0
	table.clear(data.Upgrades)       -- reset run-based upgrades; keep pets, passes and Robux items
	data.Rebirths += 1
	data.Multiplier = 1 + data.Rebirths * MULTIPLIER_PER_REBIRTH
	player:SetAttribute("Multiplier", data.Multiplier) -- for UI, see "Bind a label to a server value"
	return true, `Rebirth {data.Rebirths}! Coins now x{data.Multiplier}`
end
```
- Confirm on the client first ("Reset 12,500 coins for x1.5?"), but the server repeats every check.
- Apply `data.Multiplier` on the server where coins are earned; never accept a multiplier from the client.
- Exponential costs (1.5^n) grow fast: rebirth 20 costs ~3.3 million at these numbers. Tune with a spreadsheet; see [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].

### Admin chat command with TextChatService
Use when you (and only you) need a quick `/give PlayerName 500` in live servers for testing or support.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/AdminCommands.server.lua
local Players = game:GetService("Players")
local TextChatService = game:GetService("TextChatService")
local Sessions = require(script.Parent.Sessions)

local ADMINS: { [number]: boolean } = { [123456789] = true } -- your UserId, not your name

local function findPlayer(prefix: string): Player?
	local p = string.lower(prefix)
	for _, player in Players:GetPlayers() do
		if string.sub(string.lower(player.Name), 1, #p) == p or string.sub(string.lower(player.DisplayName), 1, #p) == p then
			return player
		end
	end
	return nil
end

local give = Instance.new("TextChatCommand")
give.Name = "GiveCoinsCommand"
give.PrimaryAlias = "/give"
give.Parent = TextChatService

give.Triggered:Connect(function(source: TextSource, text: string)
	if not ADMINS[source.UserId] then return end
	local targetName, amountText = string.match(text, "^%S+%s+(%S+)%s+(%d+)$")
	if not targetName or not amountText then return end

	local target = findPlayer(targetName)
	local amount = math.clamp(tonumber(amountText) or 0, 1, 1_000_000)
	local data = if target then Sessions.get(target) else nil
	if not target or not data then return end

	data.Coins += amount
	print(`[admin] {source.UserId} gave {amount} coins to {target.UserId}`)
end)
```
- Check by **UserId** on the server; names can change and clients can fake anything.
- Whether `TextChatCommand.Triggered` fires on the server for every client's message in all chat setups is **unverified**; if it doesn't in your game, send the command through a rate-limited remote and run the same admin check there.
- Log every admin action somewhere you can review (a DataStore list or an external webhook, sparingly).

### Soft shutdown for updates
Use when publishing an update: instead of kicking players, move them to a temporary server and straight back into a fresh one running the new version.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/SoftShutdown.server.lua
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TeleportService = game:GetService("TeleportService")

-- A reserved server has a PrivateServerId but no owner.
local isTemporaryServer = game.PrivateServerId ~= "" and game.PrivateServerOwnerId == 0

local function teleport(players: { Player }, options: TeleportOptions?)
	local ok, err = pcall(function()
		TeleportService:TeleportAsync(game.PlaceId, players, options)
	end)
	if not ok then warn("Soft shutdown teleport failed:", err) end
end

if isTemporaryServer then
	-- Holding server: wait a moment so the old servers finish closing, then send everyone back.
	local function sendBack(player: Player)
		task.wait(8)
		teleport({ player }, nil)
	end
	Players.PlayerAdded:Connect(sendBack)
	for _, player in Players:GetPlayers() do task.spawn(sendBack, player) end
else
	game:BindToClose(function()
		if RunService:IsStudio() or #Players:GetPlayers() == 0 then return end
		local options = Instance.new("TeleportOptions")
		options.ShouldReserveServer = true
		teleport(Players:GetPlayers(), options)
		task.wait(10) -- the data module's BindToClose saves in parallel; total BindToClose time is ~30 s
	end)
end
```
- Roblox's own **"Migrate to Latest Update"** option in the Creator Dashboard does much of this for you; use this script only if you want the custom flow or a message.
- Data must save before players leave; your session-lock release in [[#BindToClose]] runs alongside this.
- Teleports fail in Studio; test in a published test place with two accounts.

## Worked example

**Goal:** add the "come back tomorrow" layer to a simulator: promo codes, a 7-day streak and rebirths, without opening a single exploit.

1. **Schema.** Bump `CURRENT_VERSION` to 4; add a migration that sets `RedeemedCodes = {}`, `DailyStreak = 0`, `DailyLastDay = 0`, `Rebirths = 0`, `Multiplier = 1`, `Gems = 0`, `Upgrades = {}` ([[#Schema versions, migrations and defaults]]).
2. **Remotes.** Add `RedeemCode`, `ClaimDaily` and `Rebirth` as `RemoteFunction`s in [[#Create remotes in one place]].
3. **Server.** Drop in [[#Promo codes]], [[#Daily reward with a streak]] and [[#Rebirth with a rising cost]]. Every handler: rate limit → type check → data loaded? → rule check → change data → reply.
4. **Coins earned use the multiplier** on the server, e.g. in the collect handler: `data.Coins += math.floor(baseAmount * data.Multiplier)`.
5. **Client UI.** A codes box, a daily button showing the streak, a rebirth button with a confirm dialog; each calls `InvokeServer` inside `pcall` and shows the returned message ([[#Button with hover and press feedback]], [[#Bind a label to a server value]]).
6. **Exploit test** from the Studio command bar (client side) while playing:
   Not run — check before use.
   ```lua
   local R = game.ReplicatedStorage.Remotes
   print(R.RedeemCode:InvokeServer({}))            -- table instead of string → "Invalid code"
   print(R.RedeemCode:InvokeServer(string.rep("A", 5000))) -- huge string → "Invalid code"
   for i = 1, 20 do print(R.ClaimDaily:InvokeServer()) end -- spam → one success, then "Come back tomorrow"/"Slow down"
   print(R.Rebirth:InvokeServer())                  -- without enough coins → "You need 1000 coins"
   ```
7. **Persistence test.** Redeem a code, leave, rejoin: "Already redeemed". Claim daily, change nothing, rejoin: "Come back tomorrow".
8. **Soft shutdown.** Publish once with [[#Soft shutdown for updates]] in place before you need it.

## What great looks like
Added 2026-12-01. A system built from these recipes is ready when:

- [ ] Every module is `--!strict` with exported types; `luau-lsp` and `selene` report nothing.
- [ ] Remotes validate argument types, ranges and rate per player on the server, and reject silently-but-logged on failure.
- [ ] Data saves use session locking, `UpdateAsync`, retries with backoff, autosave and `BindToClose`; a schema version supports migrations.
- [ ] Purchases are idempotent and saved before `PurchaseGranted`.
- [ ] Connections and instances are cleaned up (maid/trove) when players leave or UI closes; memory stable over a 1-hour soak.
- [ ] No per-frame `Instance.new`, table allocation or `FindFirstChild` chains in hot loops.
- [ ] UI responsive on phone/tablet/PC/console ([[Premium UI Polish Pass - Checklist per Platform]], Roblox section).
- [ ] Tested with multiple clients in Studio and, for pure modules, with unit tests (Lune or Jest-Lua) ([[Testing Roblox Games]]).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Old globals: `wait`, `spawn`, `delay`, `game.Players.LocalPlayer` on the server | Deprecated or nil on server | `task.*`; `LocalPlayer` only in client scripts |
| `RemoteFunction:InvokeClient` | Client can hang the server thread forever | RemoteEvents client → server; never wait on the client |
| Storing player state on `Player` attributes the client can see and trusting it | Exploitable reads; misleading | Server-side tables; replicate a read-only view |
| `HttpService:JSONEncode` of big tables every autosave | Budget and size issues | Save only changed data; watch the 4 MB key limit |
| `Touched` events without debounce | Fires many times per contact | Debounce per player/part |
| `TweenService` tweens created every frame | Allocation churn | Create once, play when needed |
| Copying Roact-era UI code | Unmaintained library | React-lua (Roblox's) or plain instances / Fusion |

## Pitfalls
- **Trusting the client.** Prices, damage, positions, "I won" events. Server checks everything.
- **No NaN check.** Range checks pass NaN. Use `x == x`.
- **`SetAsync` for player data.** Overwrites a newer save from another server. Use `UpdateAsync` with a session lock (or ProfileStore).
- **Granting purchases outside `ProcessReceipt`** or returning `PurchaseGranted` before saving.
- **Leaking per-player tables.** Every `{ [Player]: ... }` needs a `PlayerRemoving` cleanup.
- **Deprecated globals.** `wait`, `spawn`, `delay` → `task.wait`, `task.spawn`, `task.delay`. `SetPrimaryPartCFrame` → `PivotTo`.
- **Yielding in transforms and receipt grants.** `UpdateAsync` transforms and grant functions must not yield.
- **Server tweens for visuals.** Choppy on clients. Replicate state, tween locally.
- **`InvokeClient`.** Can hang the server thread forever.
- **Promo codes in `ReplicatedStorage`.** Exploiters dump the list. Keep codes server-side.
- **Daily rewards on client time.** Players change their PC clock. Use the server's `os.time()`.
- **Admin checks by name.** Names change and can be impersonated by display names. Check `UserId` on the server.

## FAQ

**Should I write my own data layer or use ProfileStore?** ProfileStore for production; the session-lock recipes show what it does so you can debug it. See [[DataStores, Session Locking and ProfileStore]].

**RemoteEvent or RemoteFunction for a shop purchase?** Either works if the server validates. RemoteFunction gives the client a direct reply ("Not enough coins"); RemoteEvent plus a `Notify` event avoids a yielding client call. Never use `InvokeClient`.

**How do I test exploits without exploit tools?** Call remotes from the Studio command bar on the client with wrong types, huge values, NaN (`0/0`) and spam, as in the worked example. If the server accepts any of it, fix the validation.

**Is `--!strict` worth it on a small game?** Yes: it catches nil-index and wrong-type bugs before players do, and the new type solver makes it friendlier. See [[Luau Strict Typing and the New Type Solver]].

**Why `task.wait` instead of `wait`?** `wait()` is deprecated, throttled and can wait much longer than asked; `task.wait` resumes on the next Heartbeat after the time passes.

**How many DataStore calls can I make?** Budgets scale with player count (per-server request limits per minute); batch writes into one save per player on autosave and leave. Exact formulas are **unverified** here — see [[DataStores, Session Locking and ProfileStore]].

**Can these recipes be tested outside Studio?** Pure modules (cost formulas, code parsing, streak maths) can run in Lune or Jest-Lua; anything touching services needs Studio or a test place. See [[Testing Roblox Games]].

**Are paid random rewards (eggs) allowed?** Yes with rules: show odds before purchase and follow the age and region rules. Check [[Monetisation Policy, Safety and Age Rules]] before shipping any paid random item.

## Unverified / changes fast
- DataStore limits (4 MB per value, key length 50, request budget formulas) — from knowledge, **unverified** for 2026-11.
- UnreliableRemoteEvent payload cap (about 1 KB) — **unverified**.
- Whether `Player:LoadCharacter` has an `Async` replacement — **unverified**; Roblox has been adding `Async` names (badges, product info).
- MessagingService payload (~1 KB) and subscription limits — **unverified**.
- MemoryStore maximum expiration (45 days) and quota formulas — **unverified**.
- Roblox odds-disclosure and paid random item rules change often — check [[Monetisation Policy, Safety and Age Rules]].
- The five [[#Simulator staples (added 2026-11-28)]] recipes are written from knowledge and not run. `TextChatCommand.Triggered` server behaviour, the "Migrate to Latest Update" option name and the ~30 s `BindToClose` limit are **unverified** for 2026-11.

## Real-world references
- [[Reference Repos - Roblox and Luau]] — ProfileStore, Knit/Flamework, Trove and other open-source Roblox code.
- [[Architecture Case Studies - Games and Roblox]] — how big simulators structure data, remotes and live ops.
- [[Algorithms for Games - Movement, Space and AI]] — hitboxes, spatial queries and movement maths behind the combat recipes.
- Roblox Creator Docs: Remote events and callbacks — https://create.roblox.com/docs/scripting/events/remote
- Roblox Creator Docs: TextChatCommand — https://create.roblox.com/docs/reference/engine/classes/TextChatCommand
- Luau language site — https://luau.org/
- ProfileStore (MadStudioRoblox) — https://github.com/MadStudioRoblox/ProfileStore

## Sources
- MarketplaceService reference, https://create.roblox.com/docs/reference/engine/classes/MarketplaceService — ProcessReceipt sample keyed on `PurchaseId`, `NotProcessedYet` retried on rejoin, grants must not yield, `GetProductInfo` deprecated for `GetProductInfoAsync` (checked 2026-11).
- BadgeService reference, https://create.roblox.com/docs/reference/engine/classes/BadgeService — `AwardBadgeAsync`, `UserHasBadgeAsync`, `CheckUserBadgesAsync`; `AwardBadge`/`UserHasBadge` deprecated (checked 2026-11).
- TeleportService reference, https://create.roblox.com/docs/reference/engine/classes/TeleportService — `TeleportAsync(placeId, players, options)`, `TeleportInitFailed` parameters, `ReserveServerAsync` marked deprecated (checked 2026-11).
- TextService and TextFilterResult references, https://create.roblox.com/docs/reference/engine/classes/TextService — `FilterStringAsync` signature; `GetChatForUserAsync` deprecated (checked 2026-11).
- MemoryStoreQueue and MemoryStoreSortedMap references, https://create.roblox.com/docs/reference/engine/classes/MemoryStoreSortedMap — method signatures and `sortKey` (checked 2026-11).
- GlobalDataStore reference and Data stores guide, https://create.roblox.com/docs/cloud-services/data-stores — `UpdateAsync` transform gets `DataStoreKeyInfo`; return user IDs and metadata or they are cleared (checked 2026-11).

## Related
- [[Luau Language Essentials]]
- [[Luau Strict Typing and the New Type Solver]]
- [[Remotes and Networking Patterns]]
- [[Client-Server Architecture and Remote Security]]
- [[DataStores, Session Locking and ProfileStore]]
- [[MemoryStore and MessagingService]]
- [[Combat, Hitboxes and Server Authority]]
- [[UI Development]]
- [[Monetisation]]
- [[Frameworks and Libraries]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]
- [[Note Standard - AI Reference Format]]
