---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, architecture, security]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How Roblox's client-server split works, what exploiters can and cannot do, where code and data must live, and a strict-Luau validation + rate-limit pattern for every remote."
use-when: ["starting any Roblox game and laying out folders and scripts", "writing or reviewing a RemoteEvent/RemoteFunction handler", "deciding whether something can run on the client", "auditing a game for exploits (dupes, speed, free items)", "choosing network ownership for physics objects"]
stack: [roblox, luau]
level: intermediate
---

# Client-Server Architecture and Remote Security

> [!summary] TL;DR
> - Every Roblox game is client-server. The **server is the authority**; clients render, read input and *ask* for actions. Exploiters control their own client completely.
> - Put secrets (prices, loot tables, admin lists, remote handlers) in `ServerScriptService` / `ServerStorage`. Anything in `ReplicatedStorage`, `Workspace`, `StarterGui` or `StarterPlayer` can be read by every player.
> - Every remote handler: **rate-limit → type-check → range-check → check against server state → act**. Type remote parameters as `unknown`.
> - Never accept a price, damage number, reward amount, position "I teleported to" or "I won" flag from a client. The client sends *intent* ("buy item X", "swing at target Y"); the server decides the outcome.
> - Physics the client owns (its character, unanchored parts near it) can be faked. Keep important physics server-owned, or use the opt-in **Server Authority** model (full release 9 Jul 2026), see [[Combat, Hitboxes and Server Authority]].
> - Ready-to-use remote wrappers, rate limiters and payload validators are in [[Remotes and Networking Patterns]].

## Use this note when
- You are laying out a new place (folders, scripts, modules) and want it secure from day one.
- You are writing a remote handler or reviewing someone else's.
- You found a dupe, a free-item exploit, or speed/fly hacks and need to know what went wrong.
- Read instead: [[Remotes and Networking Patterns]] for networking code and libraries; [[DataStores, Session Locking and ProfileStore]] for saving; [[Combat, Hitboxes and Server Authority]] for hit validation and prediction.

## The trust boundary

Roblox has used **FilteringEnabled** for every game since 2018: changes a client makes to the DataModel do **not** replicate to the server or other clients, with a few exceptions. That makes the server the only place where game state is real.

| Replicates client → server? | Examples |
|---|---|
| **Yes** | Physics of parts the client has **network ownership** of (its own character, unanchored parts it is simulating); `Humanoid` state and movement of own character; animations played on own character through its `Animator`; `RemoteEvent`/`RemoteFunction` calls; some sound playback when `SoundService.RespectFilteringEnabled` is off (leave it on) |
| **No** | Creating/destroying instances, changing properties of server-owned parts, changing `Attributes`, values, GUI, leaderstats, `Player` properties, tools' server copies |

So an exploiter **can**:
- Read every `LocalScript` and `ModuleScript` that reaches their machine (they are decompiled). Assume all client code and anything in `ReplicatedStorage` is public.
- Fire any remote, any number of times, with any arguments (wrong types, `NaN`, huge strings, other players' instances, nested tables).
- Move, fly, noclip, or teleport **their own character** (they own its physics), and fling unanchored parts they own.
- Delete or change anything locally (remove kill bricks, walls, UI cooldowns) — this only affects their own view, but it can matter if your server trusts touch events from client-owned parts.
- Call `InvokeServer` and never return from `OnClientInvoke`, or error it.

An exploiter **cannot**:
- Read `ServerScriptService` or `ServerStorage`.
- Change server-side values directly (currency in a server table, DataStore contents).
- Fire `BindableEvent`s that live on the server, or run code on the server, unless **you** gave them a remote that does it (e.g. a `loadstring` admin remote — never do this).

## Where code and data live

| Container | Replicated to clients? | Put here |
|---|---|---|
| `ServerScriptService` | No | Server `Script`s, server modules, remote handlers, economy logic |
| `ServerStorage` | No | Server-only assets, templates, loot tables, NPC models before spawn |
| `ReplicatedStorage` | Yes | Shared modules (types, config that is safe to show, pure maths), `RemoteEvent`s, assets the client clones |
| `ReplicatedFirst` | Yes (first) | Loading screen only — keep tiny |
| `StarterPlayerScripts` / `StarterCharacterScripts` | Yes | Client code (controllers, camera, input) |
| `StarterGui` | Yes | UI (cloned into `PlayerGui`) |
| `Workspace` | Yes (streamed) | The world — see [[Performance, Streaming and Mobile]] |

Roblox's security docs say to keep remote logic and data in `ServerScriptService`, not `ReplicatedStorage`/`Workspace`, and to expose only what a feature needs.

**Shared config trick:** split config into a public part (display names, icons, prices shown in UI — prices should really come from `MarketplaceService` for Robux items) in `ReplicatedStorage`, and a private part (drop weights, server-only flags) in `ServerStorage`. Odds you are legally required to show for paid random items ([[Monetisation Policy, Safety and Age Rules]]) are public by definition, so those can live in shared config.

## Remote types

| Type | Direction | Use | Notes |
|---|---|---|---|
| `RemoteEvent` | both | Fire-and-forget, **reliable, ordered** | The default for almost everything |
| `UnreliableRemoteEvent` | both | High-frequency, droppable data (VFX, cosmetic aim direction, positions you send 20+ times a second) | No ordering or delivery guarantee; payloads over **1000 bytes are dropped** (class reference, confirmed 2026-11-28; buffers are compressed so size is hard to predict — Studio logs how far over you went) |
| `RemoteFunction` | client → server | Request/response ("can I afford this?", "get shop stock") | The client thread yields; still validate everything |
| `RemoteFunction` `InvokeClient` | server → client | **Avoid.** A malicious client can yield forever or error, stalling your server thread | Use two `RemoteEvent`s instead |
| `BindableEvent` / `BindableFunction` | same side only | Module-to-module messages | Not a network boundary; a plain Signal module is faster |

### What survives a remote call

Arguments are serialised. Learn these rules or you will get silent bugs:
- **Functions, threads and metatables are dropped.** A class instance arrives as a plain table without its methods.
- **Mixed tables** (array part + string keys) lose data. Non-string keys in dictionaries are converted to strings; sparse arrays (holes / `nil`) get cut at the first `nil`.
- **Instances** arrive only if the receiver can see them. A server-only instance sent to a client arrives as `nil`; a part that is streamed out on a client arrives as `nil`.
- `NaN`, `inf` and `-inf` numbers **do** pass through — check for them.
- The first argument of `OnServerEvent` is always the `Player` who fired it. Roblox fills it; it cannot be spoofed.

## The threat-model question

Roblox's own guidance: *what happens if this remote is fired 1,000+ times a second with arbitrary arguments?* If the answer is anything other than "the extra calls are dropped and nothing changes", fix it.

| Exploit | Root cause | Fix |
|---|---|---|
| Free items | Client sends `price` or `itemData` | Server looks up price from its own config |
| Infinite money | `GiveCoins:FireServer(1e9)` remote exists | Remove it. Rewards come from server events (kills, timers) |
| Item dupe | Trade/inventory not atomic; no session lock; yield between check and write | Do check-and-write with no yield in between; session lock data ([[DataStores, Session Locking and ProfileStore]]) |
| Kill aura / reach | Server trusts "I hit player X" without distance/line-of-sight | Validate distance, angle, cooldown, LoS ([[Combat, Hitboxes and Server Authority]]) |
| Speed / fly / teleport | Character physics is client-owned | Server sanity checks on position deltas, or Server Authority |
| Server lag / crash | Unbounded loops over client-supplied tables, huge strings, `InvokeClient` | Cap sizes, rate-limit, never `InvokeClient` |
| Remote spam lag | No rate limit; each call does DataStore / heavy work | Token bucket per player per remote |

## Code: a strict validated remote handler

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Services/ShopService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local ShopConfig = require(ServerStorage.Config.ShopConfig) -- { [string]: { price: number, maxStack: number } }
local PlayerData = require(script.Parent.PlayerDataService)  -- returns the live, session-locked table

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local BuyItem = Remotes:WaitForChild("BuyItem") :: RemoteEvent
local ShopResult = Remotes:WaitForChild("ShopResult") :: RemoteEvent

-- Simple per-player token bucket: 4 calls/second, burst of 6.
local RATE, BURST = 4, 6
type Bucket = { tokens: number, last: number }
local buckets: { [Player]: Bucket } = {}

local function allow(player: Player): boolean
	local now = os.clock()
	local b = buckets[player]
	if not b then
		b = { tokens = BURST, last = now }
		buckets[player] = b
	end
	b.tokens = math.min(BURST, b.tokens + (now - b.last) * RATE)
	b.last = now
	if b.tokens < 1 then
		return false
	end
	b.tokens -= 1
	return true
end

local MAX_ID_LEN = 40

BuyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown, quantity: unknown)
	-- 1. rate limit (drop silently; don't reply, replies are also bandwidth)
	if not allow(player) then
		return
	end

	-- 2. type + shape validation
	if typeof(itemId) ~= "string" or #itemId == 0 or #itemId > MAX_ID_LEN then
		return
	end
	if typeof(quantity) ~= "number" or quantity ~= quantity or quantity % 1 ~= 0 then
		return -- rejects NaN and non-integers
	end
	if quantity < 1 or quantity > 99 then
		return
	end

	-- 3. look up SERVER data, never trust client values
	local item = ShopConfig[itemId]
	if not item then
		return
	end
	local data = PlayerData.get(player)
	if not data then
		return
	end

	-- 4. check and write with NO yield in between (prevents race dupes)
	local cost = item.price * quantity
	local owned = data.inventory[itemId] or 0
	if data.coins < cost or owned + quantity > item.maxStack then
		ShopResult:FireClient(player, false, "CannotAfford")
		return
	end
	data.coins -= cost
	data.inventory[itemId] = owned + quantity
	ShopResult:FireClient(player, true, itemId)
end)

Players.PlayerRemoving:Connect(function(player: Player)
	buckets[player] = nil
end)
```

### Validation checklist for every argument
- **Type:** `typeof(x) == "string" | "number" | "boolean" | "Instance" | "Vector3" | "CFrame" | "table"`.
- **Numbers:** reject `x ~= x` (NaN) and `math.abs(x) == math.huge`; clamp ranges; require integers with `x % 1 == 0` where needed.
- **Strings:** max length, allowed characters (`string.match(s, "^[%w_]+$")`), then look up in a server table — a string ID that isn't a key in your config is rejected automatically.
- **Instances:** `typeof(x) == "Instance"`, then `x:IsA("BasePart")`, `x:IsDescendantOf(workspace.Interactables)`, and distance from the player's `HumanoidRootPart` (see below).
- **Tables:** avoid sending them from client to server. If you must, check `#t` against a cap, iterate with a counter that stops at the cap, and validate each field. Never `for k, v in t` over a table of unknown size before checking.
- **Vectors/CFrames:** check components for NaN/inf, and that a target point is within a sane radius of the player.

### Interaction distance check

Not run — check before use.

```lua
--!strict
local MAX_REACH = 12 -- studs; add a little slack for latency

local function canReach(player: Player, target: BasePart): boolean
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root then
		return false
	end
	return (root.Position - target.Position).Magnitude <= MAX_REACH
end
```

## Network ownership

The physics of an unanchored assembly is simulated by one machine: the server or one client. By default the engine hands ownership to the nearest player. The owner's results replicate to everyone, so a client owner can move the part anywhere.

| Situation | Setting |
|---|---|
| Player's own character | Client-owned (cannot change; sanity-check on server or use Server Authority) |
| Loot drops, carts, balls in a competitive game | `part:SetNetworkOwner(nil)` — server owns it |
| A vehicle the player drives | `seat:SetNetworkOwner(player)` while driving for smooth control, back to `nil` on exit; validate speed |
| Cosmetic debris | Leave automatic, or make it client-only |

APIs: `BasePart:SetNetworkOwner(player?)`, `BasePart:GetNetworkOwner()`, `BasePart:SetNetworkOwnershipAuto()`, `BasePart:CanSetNetworkOwnership()` (returns false for anchored parts). Call them on the root part of the assembly, on the server.

## Movement sanity checks (classic model)

Without Server Authority, a simple server loop catches the worst teleports. Keep thresholds generous so laggy players are not punished; **rubber-band** (move back) rather than kick on the first hit.

Not run — check before use.

```lua
--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local MAX_SPEED = 32      -- studs/s you allow (WalkSpeed 16 + dashes + slack)
local CHECK_EVERY = 0.5   -- seconds
local lastPos: { [Player]: Vector3 } = {}
local acc = 0

RunService.Heartbeat:Connect(function(dt: number)
	acc += dt
	if acc < CHECK_EVERY then
		return
	end
	local elapsed = acc
	acc = 0
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then
			local prev = lastPos[player]
			local pos = root.Position
			if prev then
				local flat = Vector3.new(pos.X - prev.X, 0, pos.Z - prev.Z)
				if flat.Magnitude > MAX_SPEED * elapsed * 1.5 then
					root.CFrame = CFrame.new(prev) -- rubber-band
					pos = prev
				end
			end
			lastPos[player] = pos
		end
	end
end)

Players.PlayerRemoving:Connect(function(p: Player)
	lastPos[p] = nil
end)
```

Remember to **reset `lastPos`** when your own code teleports the player (portals, respawn), otherwise you rubber-band legit moves.

## Code organisation patterns

- **Single-script architecture**: one server `Script` and one client `LocalScript` that `require` and start modules ("services" on the server, "controllers" on the client). This is what Knit formalised; Knit is archived (31 Jul 2024), and many devs hand-roll the pattern. See [[Frameworks and Libraries]].
- Shared `Types` + public `Config` modules in `ReplicatedStorage`; server-only economy tables in `ServerStorage`.
- One `Remotes` folder created by the server at startup (or a networking library such as Blink), so clients can't find remotes that don't exist yet and you have one list to audit.
- ECS (e.g. jecs) is an alternative for simulation-heavy games.

### Recommended folder layout

```text
ReplicatedStorage/
  Shared/          -- Types.luau, Config (public), pure logic modules
  Packages/        -- Wally packages (client + shared)
  Remotes/         -- created by server at runtime
ServerScriptService/
  Server/
    init.server.luau   -- the one server Script: requires and starts services
    Services/          -- PlayerDataService, ShopService, CombatService...
ServerStorage/
  Config/          -- private config: prices, loot weights
  Assets/
StarterPlayer/StarterPlayerScripts/
  Client/
    init.client.luau   -- the one LocalScript: starts controllers
    Controllers/       -- UIController, InputController, CameraController...
```

### Typed service loader

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/init.server.luau
type Service = {
	Init: ((self: any) -> ())?,
	Start: ((self: any) -> ())?,
}

local services: { Service } = {}
for _, child in script.Services:GetChildren() do
	if child:IsA("ModuleScript") then
		table.insert(services, require(child) :: any)
	end
end

-- Init runs in order and must not yield; Start may yield, so spawn it.
for _, s in services do
	if s.Init then
		s:Init()
	end
end
for _, s in services do
	local start = s.Start
	if start then
		task.spawn(start, s)
	end
end
```

`Init` is where a service creates its remotes and reads config; `Start` is where it connects events and begins loops. Splitting them avoids "service A used service B before B was ready".

## Decision guide

| If… | Do… |
|---|---|
| The value affects currency, inventory, damage, win/lose | Compute on the server only |
| It is purely visual (tweens, particles, sounds, camera shake) | Client only; server tells the client *that* it happened |
| The player needs instant feedback for an action the server must approve | Play the effect immediately on the client (prediction), server confirms or the client rolls back |
| It is a competitive shooter/fighter where movement must be fair | Consider `Workspace.AuthorityMode = Server` ([[Combat, Hitboxes and Server Authority]]) |
| You need a reply from the server | `RemoteFunction` (client → server) or a request/response pair of `RemoteEvent`s |
| You are tempted to `InvokeClient` | Use a `RemoteEvent` to the client plus a reply `RemoteEvent` with a timeout on the server |

## Client anti-tamper, executors and what that means for you

Since 2023 the Windows desktop client ships **Hyperion** (Byfron) anti-tamper, and Roblox runs its own detection and bans for known executors. That raised the cost of exploiting, but in 2026 executors still exist (mobile, emulators and paid Windows tools come and go), so the design rule does not change: **assume one player in every server has a fully controlled client**.

| Layer | Who runs it | What it stops | What it can't stop |
|---|---|---|---|
| Hyperion / platform bans | Roblox | Most free, public executors on desktop | Paid or new executors, emulators, modified mobile clients (**unverified** which platforms are weakest right now) |
| Your client "anti-cheat" `LocalScript` | You | Lazy script-kiddies | Anyone who deletes or hooks the script — worthless as security |
| Server validation (this note) | You | Every remote abuse, every economy exploit | Movement of client-owned physics (needs sanity checks or Server Authority) |
| Server Authority | You (opt-in) | Speed, fly, teleport, physics fling | Aimbots and ESP (the client still sees what it renders) |

ESP (seeing players through walls) and aim assistance cannot be fixed by validation, because the client legitimately has that data. Reduce what you send: use streaming (`Workspace.StreamingEnabled`) so far-away characters aren't on the client, and don't replicate hidden-role or loot-location data until the player should see it.

## Detect, log, respond

Validation failures are evidence. Count them per player instead of ignoring them silently, and escalate only on patterns.

| Signal | Likely cause | Response |
|---|---|---|
| Rate limit hit a few times | Autoclicker, lag burst on reconnect | Drop extra calls; nothing else |
| Wrong argument **types** (`NaN`, tables where a string goes, nil instances) | The normal client never sends these — it is an exploit or a bug in your client | Log with remote name; after N per minute, kick |
| Asking for things they don't own (`EquipPet` on another player's UUID) | Exploit probing | Log; kick on repeats |
| Movement 3× over the speed cap for several checks | Speed/teleport hack (or a teleport your own code forgot to whitelist) | Rubber-band; flag; review before banning |

Bans: `Players:BanAsync(config)` takes `UserIds`, `Duration` (seconds, `-1` = permanent), `DisplayReason` (shown to the player), `PrivateReason` (for your logs), `ExcludeAltAccounts` and `ApplyToUniverse`. It is permanent-ish state — ban only from a human review or an automatic rule you are sure has no false positives. Full admin patterns: [[Admin, Moderation and Reporting Tools]].

Not run — check before use.

```lua
--!strict
-- server/Services/ExploitLog.luau — count suspicious events per player
local Players = game:GetService("Players")

local WINDOW = 60     -- seconds
local KICK_AT = 20    -- strikes inside WINDOW

type Entry = { count: number, since: number }
local strikes: { [Player]: Entry } = {}

local ExploitLog = {}

function ExploitLog.flag(player: Player, remoteName: string, reason: string)
	local now = os.clock()
	local e = strikes[player]
	if not e or now - e.since > WINDOW then
		e = { count = 0, since = now }
		strikes[player] = e
	end
	e.count += 1
	warn(`[ExploitLog] {player.UserId} {remoteName}: {reason} ({e.count})`)
	if e.count >= KICK_AT then
		player:Kick("Unexpected network activity.")
	end
end

Players.PlayerRemoving:Connect(function(p: Player)
	strikes[p] = nil
end)

return ExploitLog
```

Send the warnings to your analytics or a webhook relay if you want a dashboard ([[Analytics, Live Ops and Events]]); never put a webhook URL in client-visible code.

## Worked example

Securing the pet and coin-orb remotes of the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]. It reuses `Shared/Net/{Remotes,Guard,RateLimit}.luau` ([[Remotes and Networking Patterns]]), `Shared/Config.luau`, `Shared/Types.luau` (`Data.Pets: { [uuid]: Pet }`, `Data.Equipped: { string }`) and `PlayerDataService` (ProfileStore, session-locked). Goal: an exploiter firing these remotes 1,000 times a second with junk changes nothing.

### Step 1 — Write the threat model for each remote

| Remote | Client sends | Server must check | Server never accepts |
|---|---|---|---|
| `EquipPet` | `uuid: string`, `equip: boolean` | Rate, types, UUID shape, **pet is in this player's `Data.Pets`**, equip cap `Config.MaxEquipped` | A pet ID, a multiplier, a slot count |
| `SellPet` | `uuid: string` | Rate, types, ownership; unequip before removing | A sell price |
| `CollectOrb` | `orb: Instance` | Rate, it is a `BasePart` under `workspace.Orbs`, still exists, within reach of the character | A coin amount |

### Step 2 — PetService: equip and sell with ownership checks

Sell values are private, so they live in the server module (or `ServerStorage/Config`), not in shared `Config`.

Not run — check before use.

```lua
--!strict
-- server/Services/PetService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)
local ExploitLog = require(script.Parent.ExploitLog)

-- Private: never replicated.
local SELL_VALUE: { [string]: number } = { Cat = 50, Dog = 75, Dragon = 2_500 }

-- HttpService:GenerateGUID(false) gives 36 chars of hex and dashes.
local checkUuid = Guard.string(36, "^[%x%-]+$")
local checkFlag = Guard.boolean()

local PetService = {}

function PetService:Start()
	local equip = Remotes.event("EquipPet")
	local sell = Remotes.event("SellPet")
	local limiter = RateLimit.new(4, 8)

	equip.OnServerEvent:Connect(function(player: Player, rawUuid: unknown, rawOn: unknown)
		if not limiter.allow(player) then
			return
		end
		local okU, uuid = checkUuid(rawUuid)
		local okB, on = checkFlag(rawOn)
		if not okU or not uuid or not okB or on == nil then
			ExploitLog.flag(player, "EquipPet", "bad args")
			return
		end
		local data = PlayerData.get(player)
		if not data then
			return
		end
		if data.Pets[uuid] == nil then
			ExploitLog.flag(player, "EquipPet", "not owner")
			return
		end
		-- check-and-write with no yield in between
		local index = table.find(data.Equipped, uuid)
		if on then
			if index or #data.Equipped >= Config.MaxEquipped then
				return
			end
			table.insert(data.Equipped, uuid)
		else
			if not index then
				return
			end
			table.remove(data.Equipped, index)
		end
		PlayerData.changed(player, "Equipped")
	end)

	sell.OnServerEvent:Connect(function(player: Player, rawUuid: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, uuid = checkUuid(rawUuid)
		local data = PlayerData.get(player)
		if not ok or not uuid or not data then
			return
		end
		local pet = data.Pets[uuid]
		if not pet then
			ExploitLog.flag(player, "SellPet", "not owner")
			return
		end
		local value = SELL_VALUE[pet.id] or 0
		-- remove first, then pay: a second call for the same uuid finds nothing
		data.Pets[uuid] = nil
		local index = table.find(data.Equipped, uuid)
		if index then
			table.remove(data.Equipped, index)
			PlayerData.changed(player, "Equipped")
		end
		PlayerData.changed(player, "Pets")
		if value > 0 then
			PlayerData.addCoins(player, value)
		end
	end)
end

return PetService
```

### Step 3 — Coin orbs: server spawns, server decides the value

The server creates orbs under `workspace.Orbs` and stores the value in a server-set attribute. The client may *ask* to collect one it touched; the server checks it is real and close.

Not run — check before use.

```lua
--!strict
-- server/Services/OrbService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local MAX_REACH = 12   -- studs, includes latency slack
local MAX_ORBS = 60
local SPAWN_EVERY = 2  -- seconds

local orbFolder = Instance.new("Folder")
orbFolder.Name = "Orbs"
orbFolder.Parent = workspace

local rng = Random.new()

local function spawnOrb()
	if #orbFolder:GetChildren() >= MAX_ORBS then
		return
	end
	local orb = Instance.new("Part")
	orb.Shape = Enum.PartType.Ball
	orb.Size = Vector3.new(2, 2, 2)
	orb.Anchored = true
	orb.CanCollide = false
	orb.Position = Vector3.new(rng:NextNumber(-80, 80), 3, rng:NextNumber(-80, 80))
	orb:SetAttribute("Value", rng:NextInteger(5, 25)) -- server-set; clients can't change it on the server
	orb.Parent = orbFolder -- parent last
end

local OrbService = {}

function OrbService:Start()
	local collect = Remotes.event("CollectOrb")
	local limiter = RateLimit.new(10, 15)
	local checkOrb = Guard.instance("BasePart", orbFolder)

	collect.OnServerEvent:Connect(function(player: Player, rawOrb: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, inst = checkOrb(rawOrb)
		if not ok or not inst then
			return
		end
		local orb = inst :: BasePart
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root or (root.Position - orb.Position).Magnitude > MAX_REACH then
			return
		end
		local value = orb:GetAttribute("Value")
		if typeof(value) ~= "number" then
			return
		end
		-- Destroy before paying, no yield: a duplicate fire arrives with a nil/destroyed orb.
		orb:Destroy()
		PlayerData.addCoins(player, value)
	end)

	task.spawn(function()
		while true do
			task.wait(SPAWN_EVERY)
			spawnOrb()
		end
	end)
end

return OrbService
```

Even simpler and fully exploit-proof: skip the remote and run a server loop that calls `workspace:GetPartBoundsInRadius(root.Position, 6, params)` against `orbFolder` every 0.2 s per player. Use the remote version only when you need instant pickup feel; the client can hide the orb locally the moment it touches it.

### Step 4 — Register the services and run the exploit pass

`PetService`, `OrbService` and `ExploitLog` go in `server/Services/`; the typed loader above requires every ModuleScript there (give `ExploitLog` no `Start` and the loader skips it). Then in Studio → Test → *Clients and Servers* (2 players), from a client's command bar:

1. `game.ReplicatedStorage.Remotes.EquipPet:FireServer("not-a-uuid", true)` → nothing changes, an `ExploitLog` warning appears.
2. Copy player 2's pet UUID from the server view and fire `EquipPet` with it from player 1 → rejected, "not owner".
3. `for i = 1, 1000 do game.ReplicatedStorage.Remotes.SellPet:FireServer(uuid) end` → coins rise once, by one sell value.
4. Fire `CollectOrb` with an orb 200 studs away, and with `workspace.Baseplate` → both rejected.
5. Fire `CollectOrb(0/0)` and `CollectOrb({})` → rejected without errors in the server output.

## Pitfalls
- **Rate limit stored by `UserId` but cleaned by `Player`** (or not cleaned at all) → memory leak. Key by `Player` and clear on `PlayerRemoving`.
- **Yielding between check and write** (`if data.coins >= price then task.wait() data.coins -= price`) → two fast calls both pass the check. Keep the critical section yield-free.
- **Trusting `Touched` on client-owned parts.** An exploiter can fire touches anywhere with their character. Re-check distance on the server.
- **Leaving a debug remote in production** (`AdminCommand`, `GiveItem`). Search the place for every `OnServerEvent` before publishing.
- **Kicking on first anomaly.** Lag spikes cause false positives; log, rubber-band, and only kick on repeated extreme values.
- **Thinking obfuscation or client "anti-cheat" scripts protect you.** Client code can be deleted. Only server checks count.
- **Relying on Device Trust APIs or buffer networking (Blink, ByteNet) as security.** They help, but spoofed values still arrive; validate anyway.

## Checklist
- [ ] Every `OnServerEvent` / `OnServerInvoke` has a rate limit and types its args as `unknown`.
- [ ] No remote accepts prices, amounts, damage or rewards.
- [ ] No `InvokeClient` anywhere.
- [ ] Per-player tables cleared on `PlayerRemoving`.
- [ ] Important physics parts `SetNetworkOwner(nil)`.
- [ ] Loot tables, drop weights, admin lists only in server containers.
- [ ] Multi-client test in Studio (Test → Clients and Servers, 2+ players) passed.
- [ ] A quick "exploiter test": fire each remote from the command bar of a client with garbage args and check the server output.

## Quick reference

| API | Purpose |
|---|---|
| `RemoteEvent:FireServer(...)` / `.OnServerEvent` | Client → server |
| `RemoteEvent:FireClient(player, ...)` / `:FireAllClients(...)` / `.OnClientEvent` | Server → client(s) |
| `RemoteFunction:InvokeServer(...)` / `.OnServerInvoke` | Client → server request |
| `BasePart:SetNetworkOwner(nil)` | Server owns physics |
| `RunService:IsServer()` / `:IsClient()` | Branch shared modules |
| `Players.PlayerRemoving` | Clean per-player state |
| `Workspace.AuthorityMode` | Opt into Server Authority (see combat note) |
| `Players:BanAsync(config)` / `Players:UnbanAsync(config)` | Ban API (universe-wide, alt-account option) |
| `Instance:IsDescendantOf(folder)` | Prove a client-sent instance is one of yours |

## FAQ

**Q: Can an exploiter read my `ServerScriptService` or `ServerStorage` code?**
No. Those containers never replicate, so their contents never reach the client. Everything else that reaches the client (LocalScripts, ModuleScripts in `ReplicatedStorage`, the world) should be treated as public source code.

**Q: Can the `player` argument of `OnServerEvent` be faked?**
No. Roblox fills it from the connection that sent the packet. Everything after it can be faked, so type those parameters as `unknown` and validate them ([[Remotes and Networking Patterns]]).

**Q: Does Hyperion mean I can relax server checks?**
No. It reduces how many people exploit, not what an exploit can do. Every rule in this note assumes a fully controlled client and still applies in 2026.

**Q: Should I kick a player the first time validation fails?**
Not for rate-limit hits or small movement anomalies — lag causes those. Wrong argument types or claiming other players' items never happen from your real client, so count them and kick on repeats (the `ExploitLog` above); ban only after review ([[Admin, Moderation and Reporting Tools]]).

**Q: Is a `RemoteFunction` from client to server safe?**
Yes, with the same validation and a rate limit; a handler that errors makes the client's `InvokeServer` error too. The unsafe direction is `InvokeClient`, because a client can yield forever and hold your server thread.

**Q: How do I stop speed and fly hacks?**
The character's physics is client-owned, so either run the server movement sanity loop above (rubber-band, generous thresholds) or opt into Server Authority for competitive games ([[Combat, Hitboxes and Server Authority]]).

**Q: Can I trust `Touched` for pickups like coins?**
Only as a hint. Re-check on the server that the part is yours, still exists and is within reach, and destroy it before paying so two touches can't pay twice (Worked example, Step 3).

**Q: Is it OK to keep egg odds in `ReplicatedStorage`?**
Yes. Odds for paid random items must be shown to players anyway ([[Monetisation Policy, Safety and Age Rules]]); the roll itself must happen on the server with a server `Random`. Keep sell values, admin lists and unreleased content server-side.

**Q: Does using Blink or another buffer library make my remotes secure?**
It checks shape and size, which removes a class of junk-argument crashes, but a correctly shaped lie still passes. Ownership, range and state checks are still your job.

## Unverified / changes fast
- `UnreliableRemoteEvent` payload cap: 1000 bytes per the class reference (confirmed 2026-11-28; older docs said 900). Can change — re-check.
- Server Authority known issues (tools, animator 8-track limit) were listed in the 9 Jul 2026 release post and may have changed since.
- Remote bandwidth limits per client (often quoted ~50 KB/s) are community figures — **unverified**.
- Which client platforms executors currently target most (mobile, emulators, Windows) changes month to month — **unverified**.
- `Players:BanAsync` config field names as listed — check the `Players` class page before use (**unverified** for 2026 changes).

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — Roblox's 73-hour outage (Oct 2021), network ownership and streaming case studies
- [[Reference Repos - Roblox and Luau]] — open-source games and libraries to read (note Knit is archived)
- [[Template - Roblox Rojo Project]] — the folder layout and loader used here, ready to copy
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]] — snippets and error fixes for remote handlers
- [[Secure Coding Quick Checks by Stack]] — the Luau row of the security checks
- https://create.roblox.com/docs/scripting/security/security-tactics — Roblox's own security tactics (official)
- https://create.roblox.com/docs/scripting/events/remote — remote events and callbacks, argument limitations (official)

## Sources
- https://create.roblox.com/docs/reference/engine/classes/UnreliableRemoteEvent.md — "payloads larger than 1000 bytes are dropped" (checked 2026-11-28)
- https://create.roblox.com/docs/scripting/security/security-tactics — trust boundary, keep logic server-side (checked 2026-11)
- https://create.roblox.com/docs/projects/server-authority — Server Authority setup and APIs (checked 2026-11)
- https://devforum.roblox.com/t/full-release-ship-fair-and-competitive-games-with-server-authority/4727993 — full release 9 Jul 2026 (checked 2026-11)
- https://devforum.roblox.com/t/blink-an-idl-compiler-written-in-luau-for-roblox-buffer-networking-0185/2959671
- https://devforum.roblox.com/t/blinkblox-buffer-networking-that-checks-everything-a-client-sends/4898948
- https://github.com/Sleitnick/Knit — archived 31 Jul 2024
- https://devforum.roblox.com/t/life-after-knit-should-i-use-it-is-it-outdated-how-to-move-on/3605691
- https://create.roblox.com/docs/performance-optimization/improve.md

## Related
- [[Remotes and Networking Patterns]] — remote wrappers, rate limiters, state replication
- [[Combat, Hitboxes and Server Authority]] — hit validation, prediction, Server Authority
- [[DataStores, Session Locking and ProfileStore]] — saving the data your server owns
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — all of this in a full build
- [[Frameworks and Libraries]] · [[Luau Strict Typing and the New Type Solver]]
- [[Multiplayer Netcode]] — engine-agnostic netcode concepts
- [[Admin, Moderation and Reporting Tools]] — server-side permissions, Ban API, reports · [[Vehicles and Physics Constraints]] — client-owned vehicle checks
- [[Roblox Development MOC]]
