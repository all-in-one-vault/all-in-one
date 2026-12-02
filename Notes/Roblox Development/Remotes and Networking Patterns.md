---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, networking, remotes, security]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Copy-ready strict-Luau networking layer for Roblox: server-created typed remotes, argument validators, token-bucket rate limits, request/response, replicating player state to the client, batching and when to switch to Blink/ByteNet."
use-when: ["setting up the remotes for a new Roblox game", "writing a validated, rate-limited remote handler", "sending player data or inventory to the client UI", "reducing network bandwidth or remote spam", "deciding whether to adopt Blink, ByteNet or Zap"]
stack: [roblox, luau]
level: intermediate
---

# Remotes and Networking Patterns

> [!summary] TL;DR
> - Let the **server create every remote at startup** in one `Remotes` folder; clients `WaitForChild`. One list to audit, no stray remotes.
> - Wrap `OnServerEvent` in a helper that does **rate limit → validate each argument → call a typed handler**. Handlers never see unvalidated data.
> - Replicate state **server → client** as a full snapshot on join plus small deltas after; use Player attributes for a handful of simple numbers.
> - Send cosmetic, high-frequency data over `UnreliableRemoteEvent`; batch many small updates into one fire per frame or per 0.1 s.
> - Plain remotes are fine for most games. Switch to an IDL/buffer library (**Blink**, Zap, ByteNet) only when the MicroProfiler or Developer Console shows network cost — and keep validating.

## Use this note when
- You are starting the networking for a new game or refactoring a messy one.
- A handler needs validation and you don't want to rewrite the same checks every time.
- UI needs live player data (coins, inventory) and you're unsure how to send it.
- Read instead: [[Client-Server Architecture and Remote Security]] for *why* (trust boundary, exploits); [[Combat, Hitboxes and Server Authority]] for hit registration and prediction.

## Patterns at a glance

| Pattern | When | Cost |
|---|---|---|
| One `RemoteEvent` per action (`BuyItem`, `Equip`, `Rebirth`) | Default; easiest to read and validate | More instances, trivial |
| One remote + action name (`Action:FireServer("Buy", ...)`) | Avoid; one handler validating many shapes gets messy | Easy to forget a check |
| `RemoteFunction` for queries | Client needs a reply (`GetShopStock`) | Client yields; handle errors |
| Request/response with two `RemoteEvent`s | You want timeouts or the server to reply later | Slightly more code |
| `UnreliableRemoteEvent` | 10–60 Hz cosmetic data (aim direction, emotes, VFX positions) | Dropped packets are fine; payload ≤ 1000 bytes or it is dropped |
| Attributes on `Player` / instances | A few replicated values (coins, level, team) | Replicate automatically, server → client only |
| IDL + buffers (Blink, Zap) | Bandwidth-heavy games (shooters, big simulations) | Build step, schema file |

## Code: the networking layer

Three small modules in `ReplicatedStorage/Shared/Net`. Not run — check before use.

### 1. `Remotes.luau` — server creates, client waits

```lua
--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local IS_SERVER = RunService:IsServer()
local FOLDER_NAME = "Remotes"

local function folder(): Folder
	if IS_SERVER then
		local existing = ReplicatedStorage:FindFirstChild(FOLDER_NAME)
		if existing then
			return existing :: Folder
		end
		local f = Instance.new("Folder")
		f.Name = FOLDER_NAME
		f.Parent = ReplicatedStorage
		return f
	end
	return ReplicatedStorage:WaitForChild(FOLDER_NAME) :: Folder
end

local function get<T>(name: string, className: string): T
	local f = folder()
	if IS_SERVER then
		local existing = f:FindFirstChild(name)
		if existing then
			assert(existing.ClassName == className, `Remote {name} has wrong class`)
			return existing :: any
		end
		local r = Instance.new(className :: any)
		r.Name = name
		r.Parent = f
		return r :: any
	end
	return f:WaitForChild(name) :: any
end

local Remotes = {}

function Remotes.event(name: string): RemoteEvent
	return get(name, "RemoteEvent")
end

function Remotes.unreliable(name: string): UnreliableRemoteEvent
	return get(name, "UnreliableRemoteEvent")
end

function Remotes.func(name: string): RemoteFunction
	return get(name, "RemoteFunction")
end

return Remotes
```

### 2. `Guard.luau` — composable validators

Each validator takes `unknown` and returns `(ok, value)`. Because validators return a refined value, the handler receives real types.

```lua
--!strict
export type Validator<T> = (value: unknown) -> (boolean, T?)

local Guard = {}

function Guard.string(maxLen: number, pattern: string?): Validator<string>
	return function(v)
		if typeof(v) ~= "string" or #v == 0 or #v > maxLen then
			return false, nil
		end
		if pattern and not string.match(v, pattern) then
			return false, nil
		end
		return true, v
	end
end

function Guard.int(min: number, max: number): Validator<number>
	return function(v)
		if typeof(v) ~= "number" or v ~= v or v % 1 ~= 0 or v < min or v > max then
			return false, nil
		end
		return true, v
	end
end

function Guard.number(min: number, max: number): Validator<number>
	return function(v)
		if typeof(v) ~= "number" or v ~= v or v < min or v > max then
			return false, nil -- NaN fails v ~= v; inf fails range
		end
		return true, v
	end
end

function Guard.boolean(): Validator<boolean>
	return function(v)
		if typeof(v) ~= "boolean" then
			return false, nil
		end
		return true, v
	end
end

-- Must be a key of a server-side table (item IDs, ability names...)
function Guard.oneOf<K>(set: { [K]: any }): Validator<K>
	return function(v)
		if (typeof(v) == "string" or typeof(v) == "number") and set[v :: any] ~= nil then
			return true, v :: any
		end
		return false, nil
	end
end

function Guard.instance(className: string, under: Instance?): Validator<Instance>
	return function(v)
		if typeof(v) ~= "Instance" or not v:IsA(className) then
			return false, nil
		end
		if under and not v:IsDescendantOf(under) then
			return false, nil
		end
		return true, v
	end
end

function Guard.vector3(maxMagnitude: number): Validator<Vector3>
	return function(v)
		if typeof(v) ~= "Vector3" then
			return false, nil
		end
		if v.X ~= v.X or v.Y ~= v.Y or v.Z ~= v.Z or v.Magnitude > maxMagnitude then
			return false, nil
		end
		return true, v
	end
end

return Guard
```

### 3. `RateLimit.luau` — token bucket per player

```lua
--!strict
local Players = game:GetService("Players")

export type Limiter = {
	allow: (player: Player) -> boolean,
}

local RateLimit = {}

-- rate = tokens per second, burst = max stored tokens
function RateLimit.new(rate: number, burst: number): Limiter
	local buckets: { [Player]: { tokens: number, last: number } } = {}

	Players.PlayerRemoving:Connect(function(p: Player)
		buckets[p] = nil
	end)

	local function allow(player: Player): boolean
		local now = os.clock()
		local b = buckets[player]
		if not b then
			buckets[player] = { tokens = burst - 1, last = now }
			return true
		end
		b.tokens = math.min(burst, b.tokens + (now - b.last) * rate)
		b.last = now
		if b.tokens < 1 then
			return false
		end
		b.tokens -= 1
		return true
	end

	return { allow = allow }
end

return RateLimit
```

### Using them together (server)

```lua
--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Net = ReplicatedStorage.Shared.Net
local Remotes = require(Net.Remotes)
local Guard = require(Net.Guard)
local RateLimit = require(Net.RateLimit)

local ITEMS = { Sword = 100, Shield = 150, Potion = 25 } -- normally ServerStorage config

local equipRemote = Remotes.event("EquipItem")
local equipLimit = RateLimit.new(3, 5)
local checkItem = Guard.oneOf(ITEMS)
local checkSlot = Guard.int(1, 6)

equipRemote.OnServerEvent:Connect(function(player: Player, rawItem: unknown, rawSlot: unknown)
	if not equipLimit.allow(player) then
		return
	end
	local okItem, itemId = checkItem(rawItem)
	local okSlot, slot = checkSlot(rawSlot)
	if not okItem or not okSlot then
		return
	end
	-- itemId: string, slot: number from here on
	print(player.Name, "equips", itemId, "in slot", slot)
end)
```

## Request/response

### RemoteFunction (simple)

Not run — check before use.

```lua
--!strict
-- server
local getStock = Remotes.func("GetShopStock")
local stockLimit = RateLimit.new(1, 3)

getStock.OnServerInvoke = function(player: Player): { [string]: number }?
	if not stockLimit.allow(player) then
		return nil
	end
	return { Sword = 3, Shield = 1 } -- server-owned stock
end

-- client
local ok, stock = pcall(function()
	return Remotes.func("GetShopStock"):InvokeServer()
end)
if ok and stock then
	-- render shop
end
```

### Two events with a request ID (timeouts, server replies later)

Use this when the server must do something slow (DataStore read, MemoryStore queue) or when you want a client-side timeout. The client sends `(requestId, ...)`, the server replies on a second event with the same ID, and the client resolves a waiting thread or gives up after N seconds. Validate `requestId` as `Guard.int(1, 2^31)` on the server.

## Replicating player state to the client

| Data | How |
|---|---|
| 1–10 simple values (Coins, Level, Rebirths) | `player:SetAttribute("Coins", n)`; client listens with `player:GetAttributeChangedSignal("Coins")` |
| `leaderstats` board | `Folder` named `leaderstats` under `Player` with `IntValue`s (shows in the default player list) |
| Inventory, quests, settings | Snapshot remote on join, then delta remote per change |
| World objects (doors, plots) | Attributes on the instance; client reacts with `GetAttributeChangedSignal` |
| Other players' cosmetics | Attributes on their character or a broadcast event |

Attributes are **server → client only** for game logic: a client can set an attribute locally but it won't replicate. Server Authority games also use attributes to sync predicted state ([[Combat, Hitboxes and Server Authority]]).

### Snapshot + delta

Not run — check before use.

```lua
--!strict
-- server side, inside a PlayerDataService
local Remotes = require(game:GetService("ReplicatedStorage").Shared.Net.Remotes)
local snapshot = Remotes.event("DataSnapshot")
local delta = Remotes.event("DataDelta")

local function sendSnapshot(player: Player, data: { [string]: any })
	-- send only what the UI needs, never server-only fields (receipts, flags)
	snapshot:FireClient(player, {
		Coins = data.Coins,
		Gems = data.Gems,
		Inventory = data.Inventory,
	})
end

local function setField(player: Player, data: { [string]: any }, key: string, value: any)
	data[key] = value
	delta:FireClient(player, key, value)
end
```

The client keeps its own read-only copy and fires a local `Signal` when it changes; UI binds to that signal. Libraries that do this for you: ReplicaService (loleris), Charm + sync helpers (see [[Frameworks and Libraries]]).

## Bandwidth and frequency

- **Batch:** collect events in a table and fire once per `Heartbeat` (or every 0.1 s) instead of per change. A coin magnet that picks up 30 coins sends one "coins +30" update.
- **Quantise:** send `math.floor(x * 100)` instead of full floats where precision doesn't matter, or let a buffer library pack it.
- **Don't replicate what the client can compute:** send the seed, not the generated map; send "start tween to X over 0.5 s", not 30 positions.
- **Server tweens replicate every frame** — tween on the client.
- **Throttle unreliable sends** to 10–20 Hz for other players' cosmetic data; interpolate on receive.
- `FireAllClients` costs one send per player. For events only nearby players need, loop over players within a radius.

### Signal behaviour (Deferred)

New places use `Workspace.SignalBehavior = Deferred`: event handlers run at the next resumption point, not instantly inside the `Fire`. Code that expects a handler to have run on the same line breaks. Server Authority requires Deferred. Write handlers that don't depend on ordering between different signals.

## When to adopt Blink / Zap / ByteNet

| Signal | Action |
|---|---|
| Network Receive/Send in the Developer Console (F9 → Network/Stats) is high and climbing with players | Profile which remotes; batch first |
| Hundreds of small fires per second per player | Batch; then consider buffer packing |
| Big arrays of numbers (positions, ECS state) every frame | Blink/Zap with a schema |
| Simulator with a few dozen events per minute | Stay with plain remotes |

**Blink** (1Axen) is an IDL compiler: you write a `.blink` schema that declares each event, its direction, reliability and data types, and its CLI generates client and server Luau modules that pack data into a `buffer` and check incoming data against the declared types. Example (approximate syntax — **check the Blink docs** for the current version):

```text
option ClientOutput = "src/client/Net.luau"
option ServerOutput = "src/server/Net.luau"

event BuyItem {
    From: Client,
    Type: Reliable,
    Call: SingleSync,
    Data: (string(1..40), u8)
}
```

Declared types (`u8`, string length ranges) reject wrong-shaped data, but a correctly-shaped lie ("I bought the item, quantity 1") still has to be checked against server state. **Zap** is a similar IDL; **ByteNet** packs over one reliable + one unreliable remote with packet IDs, which costs extra for rare events.

## Limits, sizes and serialisation numbers

| Thing | Limit / behaviour | Status |
|---|---|---|
| `UnreliableRemoteEvent` payload | Over **1000 bytes** → the whole event is dropped (Studio warns how far over) | Confirmed 2026-11-28 (class reference) |
| `RemoteEvent` ordering | Reliable and ordered **per remote**; no ordering guarantee *between* different remotes | Docs; design as if unordered across remotes |
| Event fired before the receiver connected | Queued; a "Remote event invocation queue exhausted" warning means events were discarded | Queue size **unverified** |
| Attribute names | Up to 100 characters, letters/digits/underscore, must not start with `RBX` | From the attributes docs (**unverified** for 2026 changes) |
| Attribute value types | `string`, `boolean`, `number`, `UDim`, `UDim2`, `BrickColor`, `Color3`, `Vector2`, `Vector3`, `CFrame`, `NumberSequence`, `ColorSequence`, `NumberRange`, `Rect`, `Font` — no tables, no Instances | Docs |
| Under Server Authority | Only the first 64 attributes per instance replicate; names and string values ≤ 50 chars | Server Authority docs ([[Combat, Hitboxes and Server Authority]]) |
| Numbers | Sent as 64-bit doubles; `NaN`/`inf` pass through | Docs |
| Dictionary keys | Must be strings to arrive intact; mixed/sparse tables lose data | Docs |
| `buffer` | Can be sent over remotes and stored in DataStores; compact for numeric arrays | Docs |
| Per-client bandwidth budget | Community figure ~50 KB/s before players feel lag | **Unverified** |

### Rough byte costs (for planning, not exact)

A remote fire carries a header plus each argument with a small type tag. Rough planning numbers: a number ≈ 9 bytes, a `Vector3` ≈ 13, a short string ≈ its length + a few bytes, an Instance reference ≈ a few bytes (it's an ID), a dictionary repeats every key string every time. That last one is why `{ Coins = 10, Gems = 2 }` sent 30 times a second is wasteful; send an array, a `buffer`, or only the changed field. These sizes are **unverified** estimates — measure in the Developer Console (F9 → Network) before optimising.

### Manual buffer packing (no library)

Not run — check before use.

```lua
--!strict
-- Pack up to 40 pet positions (for follow-pet cosmetics) into one buffer.
-- 2 bytes id + 3 × 4-byte floats = 14 bytes each → 40 pets = 560 bytes, under the 1000-byte unreliable cap.
local ENTRY = 14

local function packPets(list: { { id: number, pos: Vector3 } }): buffer
	local n = math.min(#list, 40)
	local b = buffer.create(n * ENTRY)
	for i = 1, n do
		local o = (i - 1) * ENTRY
		local e = list[i]
		buffer.writeu16(b, o, e.id)
		buffer.writef32(b, o + 2, e.pos.X)
		buffer.writef32(b, o + 6, e.pos.Y)
		buffer.writef32(b, o + 10, e.pos.Z)
	end
	return b
end

local function unpackPets(b: buffer): { { id: number, pos: Vector3 } }
	local out = {}
	local len = buffer.len(b)
	if len % ENTRY ~= 0 or len > 40 * ENTRY then
		return out -- reject wrong-sized data (matters if a client ever sends one)
	end
	for o = 0, len - ENTRY, ENTRY do
		table.insert(out, {
			id = buffer.readu16(b, o),
			pos = Vector3.new(buffer.readf32(b, o + 2), buffer.readf32(b, o + 6), buffer.readf32(b, o + 10)),
		})
	end
	return out
end

return { pack = packPets, unpack = unpackPets }
```

If a **client** sends a buffer, validate `buffer.len` before reading and check every float for NaN/inf — `buffer.readf32` on attacker bytes can return either.

## Worked example

Upgrading the simulator's networking from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: a `ClientReady` handshake so the first snapshot is never lost, batched deltas (one fire per player per frame, not one per change), and a typed request/response with timeout for hatching eggs so the UI can show a spinner and a result. Uses the `Remotes`, `Guard` and `RateLimit` modules above and the session-locked `PlayerDataService` (ProfileStore).

### Step 1 — ReplicationService: handshake plus batched deltas

The snapshot goes out only when **both** the data has loaded and the client said it is ready. After that, services call `Replication.mark(player, key)` instead of firing remotes themselves.

Not run — check before use.

```lua
--!strict
-- server/Services/ReplicationService.luau
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local RateLimit = require(Shared.Net.RateLimit)
local Types = require(Shared.Types)

type State = { ready: boolean, data: Types.Data?, dirty: { [string]: boolean }, sent: boolean }
local states: { [Player]: State } = {}

-- Only these keys ever reach the client (no Receipts, no server flags).
local PUBLIC_KEYS: { [string]: boolean } = { Upgrades = true, Pets = true, Equipped = true }

local snapshotRemote = Remotes.event("DataSnapshot")
local deltaRemote = Remotes.event("DataDelta")
local readyRemote = Remotes.event("ClientReady")

local function state(player: Player): State
	local s = states[player]
	if not s then
		s = { ready = false, data = nil, dirty = {}, sent = false }
		states[player] = s
	end
	return s
end

local function trySnapshot(player: Player)
	local s = state(player)
	local data = s.data
	if s.sent or not s.ready or not data then
		return
	end
	s.sent = true
	snapshotRemote:FireClient(player, {
		Upgrades = data.Upgrades,
		Pets = data.Pets,
		Equipped = data.Equipped,
	})
end

local Replication = {}

-- Called by PlayerDataService once the profile session has started.
function Replication.loaded(player: Player, data: Types.Data)
	state(player).data = data
	trySnapshot(player)
end

-- Called after any change to a public key.
function Replication.mark(player: Player, key: string)
	if PUBLIC_KEYS[key] then
		state(player).dirty[key] = true
	end
end

function Replication:Start()
	local readyLimit = RateLimit.new(0.2, 2) -- a real client sends this once
	readyRemote.OnServerEvent:Connect(function(player: Player)
		if not readyLimit.allow(player) then
			return
		end
		state(player).ready = true
		trySnapshot(player)
	end)

	-- One delta fire per player per frame, containing every changed key.
	RunService.Heartbeat:Connect(function()
		for player, s in states do
			local data = s.data
			if s.sent and data and next(s.dirty) ~= nil then
				local payload: { [string]: any } = {}
				for key in s.dirty do
					payload[key] = (data :: any)[key]
				end
				table.clear(s.dirty)
				deltaRemote:FireClient(player, payload)
			end
		end
	end)

	Players.PlayerRemoving:Connect(function(player: Player)
		states[player] = nil
	end)
end

return Replication
```

Wire it in: in `PlayerDataService`, replace the `snapshot:FireClient(...)` line with `Replication.loaded(player, data)`, and make `PlayerDataService.changed` call `Replication.mark(player, key)` for non-number keys (numbers like `Coins` still go through attributes). A pet magnet that changes `Pets` ten times in one frame now sends one delta.

### Step 2 — Client store that applies snapshot and deltas

Not run — check before use.

```lua
--!strict
-- client/Controllers/DataController.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)

type Listener = (key: string, value: any) -> ()

local store: { [string]: any } = {}
local listeners: { Listener } = {}

local DataController = {}

function DataController.get(key: string): any
	return store[key]
end

function DataController.onChanged(fn: Listener)
	table.insert(listeners, fn)
end

local function set(key: string, value: any)
	store[key] = value
	for _, fn in listeners do
		task.spawn(fn, key, value)
	end
end

function DataController:Start()
	Remotes.event("DataSnapshot").OnClientEvent:Connect(function(snap: { [string]: any })
		for key, value in snap do
			set(key, value)
		end
	end)
	Remotes.event("DataDelta").OnClientEvent:Connect(function(delta: { [string]: any })
		for key, value in delta do
			set(key, value)
		end
	end)
	-- Connect first, then say ready: nothing can arrive before the handlers exist.
	Remotes.event("ClientReady"):FireServer()
end

return DataController
```

### Step 3 — Typed request/response with a timeout (hatching)

The client sends `(requestId, eggId)`; the server replies on `HatchReply` with the same ID. Refactor the body of `EggService`'s Step 7 handler into `EggService.tryHatch(player, eggId): (boolean, string, string?)` so both the old event and this request can call it.

Not run — check before use.

```lua
--!strict
-- server: inside EggService:Start()
local requestRemote = Remotes.event("HatchRequest")
local replyRemote = Remotes.event("HatchReply")
local hatchLimit = RateLimit.new(2, 3)
local checkId = Guard.int(1, 2 ^ 31)
local checkEgg = Guard.oneOf(Config.Eggs)

requestRemote.OnServerEvent:Connect(function(player: Player, rawId: unknown, rawEgg: unknown)
	local okId, id = checkId(rawId)
	if not okId or not id then
		return -- can't even reply without an id
	end
	if not hatchLimit.allow(player) then
		replyRemote:FireClient(player, id, false, "Slow down")
		return
	end
	local okEgg, eggId = checkEgg(rawEgg)
	if not okEgg or not eggId then
		replyRemote:FireClient(player, id, false, "BadEgg")
		return
	end
	local ok, a, b = EggService.tryHatch(player, eggId)
	replyRemote:FireClient(player, id, ok, a, b)
end)
```

```lua
--!strict
-- client/Net/Request.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)

local requestRemote = Remotes.event("HatchRequest")
local replyRemote = Remotes.event("HatchReply")

local nextId = 0
local pending: { [number]: thread } = {}

replyRemote.OnClientEvent:Connect(function(id: number, ok: boolean, a: string?, b: string?)
	local waiting = pending[id]
	if waiting then
		pending[id] = nil
		task.spawn(waiting, ok, a, b)
	end
end)

local Request = {}

-- Yields until the server answers or `timeout` seconds pass.
function Request.hatch(eggId: string, timeout: number): (boolean, string?, string?)
	nextId += 1
	local id = nextId
	pending[id] = coroutine.running()
	local timer = task.delay(timeout, function()
		local waiting = pending[id]
		if waiting then
			pending[id] = nil
			task.spawn(waiting, false, "Timeout", nil)
		end
	end)
	requestRemote:FireServer(id, eggId)
	local ok, a, b = coroutine.yield()
	if coroutine.status(timer) == "suspended" then
		task.cancel(timer)
	end
	return ok :: boolean, a :: string?, b :: string?
end

return Request
```

UI usage: show a spinner, `local ok, petOrReason, uuid = Request.hatch("Starter", 5)`, then play the hatch animation or show the reason. A late reply after a timeout finds no `pending[id]` and is ignored.

### Step 4 — Test it

1. Studio → Test → *Clients and Servers*, 2 players. Both HUDs show pets immediately on join (snapshot not lost).
2. Throttle the client to 300 ms latency (Studio network simulation) and hatch: spinner, then result; with the server handler temporarily `task.wait(10)`-ed, the client gets `"Timeout"` after 5 s.
3. Developer Console → Network: hatching 10 eggs fast shows one `DataDelta` per frame, not one per pet.
4. From the client command bar: `HatchRequest:FireServer(0/0, "Starter")` and `HatchRequest:FireServer(1, {})` → no reply / `BadEgg`, no server errors.

## Pitfalls
- **Firing to a client before its scripts have connected** → Roblox queues the event and may discard it with a "Remote event invocation queue exhausted" warning. Send the snapshot after the client signals "ready" (a `ClientReady` remote) or when the player's data loads, whichever is later.
- **Creating remotes from client scripts** → they exist only locally; the server never sees them.
- **Validating in the client "for UX" and skipping it on the server** → client checks are UI hints only.
- **Sending whole profiles to the client** → leaks server-only fields and wastes bandwidth.
- **Unbounded per-player tables in the limiter** → clean on `PlayerRemoving` (the module does).
- **`RemoteFunction` handler that errors** → the client's `InvokeServer` errors too; always `pcall` on the client.
- **`OnServerInvoke` assigned twice** → only the last assignment works. One owner per remote.

## Checklist
- [ ] All remotes created by `Remotes.luau` on the server.
- [ ] Every handler uses a limiter and `Guard` validators.
- [ ] Snapshot sent once after data load; deltas after that.
- [ ] No server-only fields replicated.
- [ ] Cosmetic high-frequency data on `UnreliableRemoteEvent`, throttled.
- [ ] Network stats checked with 10+ players in a live test server.

## Quick reference

| API | Note |
|---|---|
| `Instance:SetAttribute(name, value)` | Replicates server → client; supports string, number, boolean, Vector3, Color3, UDim2, CFrame and more |
| `Instance:GetAttributeChangedSignal(name)` | React to changes |
| `RemoteEvent:FireAllClients(...)` | One send per player |
| `UnreliableRemoteEvent` | Same API as `RemoteEvent` |
| `HttpService:GenerateGUID(false)` | Request IDs, UUIDs for items |
| `buffer.create`, `buffer.writeu8`, `buffer.readf32` | Manual packing if you skip libraries |
| `buffer.len(b)` | Check size before reading a client-sent buffer |
| `RemoteEvent:FireClient(player, ...)` | One send to one player |
| `Player:GetNetworkPing()` | Latency estimate, for timeouts and lag compensation |

## FAQ

**Q: How big can a remote payload be?**
`UnreliableRemoteEvent` drops anything over 1000 bytes (confirmed 2026-11-28). Reliable `RemoteEvent`s have no small documented cap that matters for normal games, but big payloads cost bandwidth for every player you send them to — keep them small and send deltas (exact reliable cap **unverified**).

**Q: How many RemoteEvents is too many?**
Instance count is not the problem; hundreds of remotes are fine. Fire frequency and payload size are what cost. One remote per action keeps validation readable.

**Q: Should I use one remote with an action string to save instances?**
No. A single handler that validates many shapes is where checks get forgotten. One remote per action, one `Guard` set per remote.

**Q: When should I use `UnreliableRemoteEvent`?**
For data where the newest value replaces the old one and a lost packet doesn't matter: aim direction, cosmetic pet positions, VFX. Never for purchases, damage claims or anything that must arrive.

**Q: Attributes or remotes for player stats?**
Attributes for a handful of numbers the HUD shows (`Coins`, `Rebirths`) — they replicate automatically and late-joining UI can read them. Remotes for tables (inventory, quests), because attributes can't hold tables.

**Q: Why did my client miss the first snapshot?**
The server fired before the client's handler existed and the queued event was dropped, or you fired before the data loaded. Use the `ClientReady` handshake in the Worked example.

**Q: Is `RemoteFunction` slower than two events?**
Not meaningfully; both are one round trip. Use two events when you need a timeout, a late reply, or to avoid a yielding call on the client.

**Q: Do I need Blink/Zap for a simulator?**
Almost never — a simulator fires a few dozen events a minute per player. Adopt an IDL when the Developer Console shows network cost climbing with player count ([[Frameworks and Libraries]]).

**Q: Does `FireAllClients` cost the same as one `FireClient`?**
No — it is one send per player. In a 50-player server, a 200-byte broadcast at 10 Hz is ~100 KB/s of server upload; send to nearby players only when you can.

## Unverified / changes fast
- Blink schema syntax above is approximate — **unverified** against the latest release.
- Remote queue size before "invocation queue exhausted" discards events — exact number **unverified**.
- `UnreliableRemoteEvent` payload limit: 1000 bytes, larger events dropped (class reference, confirmed 2026-11-28; was 900 at launch).
- Reliable `RemoteEvent` maximum payload size and per-client bandwidth budget — **unverified**.
- Per-type byte costs in "Rough byte costs" — **unverified** estimates; measure.
- Attribute name rules (100 chars, no `RBX` prefix) — **unverified** for 2026 changes.

## Real-world references
- [[Reference Repos - Roblox and Luau]] — networking libraries and example games (Red is archived)
- [[Architecture Case Studies - Games and Roblox]] — Valve/Overwatch netcode, Roblox streaming and ownership
- [[Template - Roblox Rojo Project]] — where `Shared/Net` sits in a Rojo project
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]] — remote recipes and "invocation queue exhausted"-type fixes
- https://create.roblox.com/docs/scripting/events/remote — official remote events and callbacks guide, argument limitations
- https://github.com/1Axen/blink — Blink IDL compiler source
- https://github.com/red-blox/zap — Zap IDL compiler source

## Sources
- https://create.roblox.com/docs/reference/engine/classes/UnreliableRemoteEvent.md — 1000-byte payload limit (checked 2026-11-28)
- https://create.roblox.com/docs/scripting/security/security-tactics — validation guidance (checked 2026-11)
- https://create.roblox.com/docs/projects/server-authority — attributes, remote ordering caveats, Deferred signals (checked 2026-11)
- https://1axen.github.io/blink — Blink docs
- https://devforum.roblox.com/t/blink-an-idl-compiler-written-in-luau-for-roblox-buffer-networking-0185/2959671
- https://github.com/ffrostflame/bytenet

## Related
- [[Client-Server Architecture and Remote Security]] — threat model behind every pattern here
- [[Combat, Hitboxes and Server Authority]] — high-frequency combat networking
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — these modules in a full game
- [[Frameworks and Libraries]] — Blink, ByteNet, Zap, Charm, ReplicaService
- [[Luau Strict Typing and the New Type Solver]] — typing `unknown` and generics
- [[Multiplayer Netcode]]
- [[Roblox Development MOC]]
