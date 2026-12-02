---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, luau]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "Modern Luau for Roblox in one page: everyday syntax, tables and the standard library, typed OOP/class pattern, error handling, the task scheduler, require-by-string, buffers, native codegen, deprecated APIs to avoid and common runtime errors."
use-when: ["writing any Roblox script and wanting modern idiomatic Luau", "converting old Lua/Roblox tutorials (wait, spawn, pairs) to current style", "writing a class/OOP module in Luau", "debugging common Luau runtime errors", "deciding whether --!native helps"]
stack: [roblox, luau]
level: beginner
---

# Luau Language Essentials

> [!summary] TL;DR
> - Luau = Lua 5.1 + gradual types + modern syntax (string interpolation, `+=`, `continue`, if-expressions, generalised `for k, v in t`) + its own VM and optional native codegen. Write modern syntax by default.
> - Use the **`task`** library (`task.wait`, `task.spawn`, `task.defer`, `task.delay`, `task.cancel`); never `wait`, `spawn`, `delay`.
> - `require` accepts **string paths** on Roblox: `require("./Sibling")`, `require("../Shared/Util")`, `require("@self/Child")`, `require("@game/ReplicatedStorage/Shared/Mod")`.
> - Wrap anything that can fail (DataStore, HTTP, Marketplace, Pathfinding) in `pcall`; use `xpcall` with `debug.traceback` when you want the stack.
> - `--!native` / `@native` speeds up maths-heavy code; it does nothing for code that mostly calls engine APIs.
> - Types are in [[Luau Strict Typing and the New Type Solver]].

## Use this note when
- You're writing Luau and want the current idioms.
- You're adapting a 2018–2022 tutorial and need to know what's deprecated.
- Read instead: [[Luau Strict Typing and the New Type Solver]] for types; [[Client-Server Architecture and Remote Security]] for where scripts run.

## Syntax you should use every day

| Feature | Example | Notes |
|---|---|---|
| String interpolation | `` `Coins: {coins}` `` | Safer than `string.format`; constant strings are constant-folded (2025) |
| Compound assignment | `coins += 10` | `+= -= *= /= //= %= ^= ..=` |
| `continue` | `if not ok then continue end` | Inside any loop |
| If-expressions | `local label = if vip then "VIP" else "Free"` | Expression, not statement; `elseif` works |
| Generalised iteration | `for k, v in t do` | No `pairs`/`ipairs` needed |
| Floor division | `7 // 2 --> 3` | |
| Number separators | `1_000_000` | Readability |
| `task` library | `task.spawn`, `task.defer`, `task.delay`, `task.wait`, `task.cancel` | Replaces legacy `spawn`/`wait`/`delay` |
| Attributes `@native`, `@checked` | `@native local function f() end` | Function attributes |

Not run — check before use.

```lua
--!strict
local Players = game:GetService("Players")

local function greet(player: Player)
	local rank = if player.MembershipType == Enum.MembershipType.Premium then "Premium" else "Player"
	print(`Welcome {player.DisplayName} ({rank})`)
end

Players.PlayerAdded:Connect(greet)
```

## Values and tables

- Types at runtime: `nil`, `boolean`, `number` (64-bit float — integers exact up to 2^53), `string`, `table`, `function`, `thread`, `userdata` (Instances, `Vector3`, `CFrame`...), `vector`, `buffer`.
- Use `typeof(x)` (Roblox-aware: returns `"Instance"`, `"Vector3"`) rather than `type(x)` (returns `"userdata"`).
- Arrays are 1-based. `#t` is only reliable for arrays without holes.
- Dictionaries have **no order**. If order matters (odds tables, menus), store an array of records.

| Table function | Use |
|---|---|
| `table.insert(t, v)` / `table.insert(t, i, v)` | Append / insert |
| `table.remove(t, i)` | Remove and shift (O(n)) |
| `table.find(t, v)` | Index of value in array or `nil` |
| `table.clone(t)` | Shallow copy |
| `table.freeze(t)` / `table.isfrozen(t)` | Make config read-only at runtime |
| `table.create(n, v)` | Pre-sized array |
| `table.clear(t)` | Empty but keep capacity |
| `table.move(a, f, e, t, b)` | Copy ranges |
| `table.sort(t, fn)` | In-place sort; `fn(a, b)` must be a strict "less than" |
| `table.concat(t, sep)` | Join strings |

**Swap-remove** for unordered arrays: `t[i] = t[#t]; t[#t] = nil` — O(1).

## Strings

- `string.format("%.1f", n)`, `string.split(s, ",")`, `string.lower/upper`, `string.sub(s, i, j)`, `string.find(s, pattern, init, plain)`, `string.match`, `string.gsub`, `string.rep`, `#s` (bytes, not characters).
- Lua patterns are **not** regex: `%d` digit, `%a` letter, `%w` alphanumeric, `%s` space, `.-` lazy, anchors `^ $`. Escape magic chars with `%`.
- For user-visible text, use `utf8.len(s)` and `utf8.codes(s)`.
- Text players type must be filtered through `TextService:FilterStringAsync` before other players see it (chat uses TextChatService automatically).

## Modules and require

Every `ModuleScript` runs once per environment (server or each client) and returns exactly one value; `require` caches it.

```lua
--!strict
-- ReplicatedStorage/Shared/MathUtil.luau
local MathUtil = {}

function MathUtil.round(n: number, step: number): number
	return math.floor(n / step + 0.5) * step
end

return table.freeze(MathUtil)
```

**Require-by-string** (documented on the `require` global): `"./X"` = `script.Parent.X`, `"../X"` = `script.Parent.Parent.X` (chainable), `"@self/X"` = child of this script, `"@game/..."` = path from the DataModel root. Instance paths (`require(script.Parent.X)`) still work and are what most code uses.

## Typed class pattern (OOP)

Not run — check before use.

```lua
--!strict
-- A typed class without inheritance; works with the new solver.
local Timer = {}
Timer.__index = Timer

export type Timer = typeof(setmetatable(
	{} :: { duration: number, startedAt: number?, onDone: (() -> ())? },
	Timer
))

function Timer.new(duration: number): Timer
	return setmetatable({ duration = duration, startedAt = nil, onDone = nil }, Timer)
end

function Timer.start(self: Timer, onDone: () -> ())
	self.startedAt = os.clock()
	self.onDone = onDone
	task.delay(self.duration, function()
		if self.onDone then
			self.onDone()
		end
	end)
end

function Timer.remaining(self: Timer): number
	local s = self.startedAt
	if not s then
		return self.duration
	end
	return math.max(0, self.duration - (os.clock() - s))
end

return Timer
```

Prefer composition over deep inheritance. Many Roblox codebases use plain tables of functions plus data (no metatables) — simpler and easier to type.

## The task scheduler

| Call | Behaviour |
|---|---|
| `task.wait(s?)` | Yield ≥ `s` seconds (default one frame); returns time waited |
| `task.spawn(fn, ...)` | Run now, until it yields |
| `task.defer(fn, ...)` | Run at the end of the current resumption cycle |
| `task.delay(s, fn, ...)` | Run after `s` seconds; returns the thread |
| `task.cancel(thread)` | Stop a delayed/yielded thread |
| `task.desynchronize()` / `task.synchronize()` | Parallel Luau inside an `Actor` |

- Use `RunService.Heartbeat` (after physics), `PreSimulation`, `PostSimulation`, and on the client `RenderStepped`/`PreRender` for per-frame work. Do as little as possible per frame.
- `os.clock()` = high-precision CPU timer for measuring durations. `time()` = game time (used by Server Authority). `os.time()` = Unix seconds (UTC) for saved timestamps. `workspace:GetServerTimeNow()` = time synced between server and clients. `tick()` is deprecated.

## Error handling

Not run — check before use.

```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")

local function getPrice(productId: number): number?
	local ok, info = pcall(function()
		return MarketplaceService:GetProductInfoAsync(productId, Enum.InfoType.Product)
	end)
	if not ok then
		warn("Price lookup failed:", info)
		return nil
	end
	return (info :: any).PriceInRobux
end

-- xpcall keeps the stack trace
local ok, err = xpcall(function()
	error("boom")
end, debug.traceback)
if not ok then
	warn(err)
end
```

`GetProductInfoAsync` is the async-named form; older code uses `GetProductInfo`. Check which name your Studio version shows (**unverified** which is current).

## Runtime and library additions (2025 Luau recap)

- **`vector` library** built in (construction + methods), with native lowering for `vector.dot` and FMA for `vector.lerp`/`math.lerp`.
- **`math.map`, `math.lerp`, `math.isnan`, `math.isinf`, `math.isfinite`.**
- **`buffer.readbits` / `buffer.writebits`** on top of the existing `buffer` type (byte-level binary data; the basis of networking libs like Blink/ByteNet, see [[Frameworks and Libraries]]).
- **Require-by-string** (`Luau.Require` library with alias/config resolution) landed in core Luau; on Roblox the `require` docs show `./`, `../`, `@self` and `@game` paths.
- Compiler constant folding for `string.char`, `string.sub`, concatenation, interpolation and vector ops; better inlining cost model.
- Native codegen gained Android support plus several optimisations (branch-free type checks, load-store propagation).

### Buffers in 30 seconds

```lua
--!strict
local b = buffer.create(8)
buffer.writeu16(b, 0, 513)      -- offset 0, 2 bytes
buffer.writef32(b, 2, 3.5)      -- offset 2, 4 bytes
buffer.writeu8(b, 6, 255)
print(buffer.readu16(b, 0), buffer.readf32(b, 2), buffer.readu8(b, 6)) --> 513 3.5 255
```

Buffers can be sent over remotes and saved to DataStores, and are compact for large numeric data.

## Native code generation

- Opt in per script with `--!native` at the top, or per function with the `@native` attribute.
- Good candidates: heavy maths on tables and `buffer`s, procedural generation, server simulation loops. Little gain for code that mostly calls engine APIs.
- Type annotations help native code (it can skip type checks for annotated `number`/`vector` parameters).

```lua
-- Per-function opt-in (use --!native at the top instead to compile the whole script)
@native
local function noiseSum(x: number, z: number): number
	local total = 0
	for octave = 1, 4 do
		total += math.noise(x * octave, z * octave) / octave
	end
	return total
end
```

## Deprecated → modern

| Old | Use | Why |
|---|---|---|
| `wait(n)` | `task.wait(n)` | Old one throttles, min ~0.03 s, unreliable |
| `spawn(fn)` / `delay(n, fn)` | `task.spawn` / `task.delay` | Same |
| `tick()` | `os.clock()` / `os.time()` / `workspace:GetServerTimeNow()` | `tick` is timezone-dependent |
| `pairs(t)` / `ipairs(t)` | `for k, v in t do` | Still work; generalised iteration is idiomatic |
| `Instance.new("Part", parent)` | Create, set properties, then `.Parent = parent` last | Faster, fewer replication events |
| `:connect` / `:wait` lowercase | `:Connect` / `:Wait` | Deprecated aliases |
| `game.Workspace`, `game.Players` | `workspace`, `game:GetService("Players")` | Services may be renamed/absent |
| `BodyVelocity`, `BodyGyro`, `BodyPosition` | `LinearVelocity`, `AlignOrientation`, `AlignPosition` | Legacy movers |
| `Humanoid:LoadAnimation` | `Animator:LoadAnimation` | Deprecated |
| `_G` / `shared` globals | ModuleScripts | Hidden coupling, load-order bugs |
| `loadstring` | Don't | Disabled by default; never enable for client data |

## Habits that avoid bugs

- Use `task.*` everywhere; never the deprecated globals.
- Prefer `game:GetService("X")` over `game.X`.
- Disconnect connections and `Destroy()` instances you create (cleanup libraries in [[Frameworks and Libraries]]).
- Keep modules small and return a table or a single function; avoid shared global state (`_G`/`shared`).
- Use `FindFirstChild` (returns `nil`) when something may be missing, `WaitForChild` on the client for things the server creates, and **never** `WaitForChild` without a reason on the server (it can yield forever; pass a timeout).

## Common runtime errors

| Error | Usual cause | Fix |
|---|---|---|
| `attempt to index nil with 'X'` | Instance not there yet / streamed out / typo | `WaitForChild` (client), `FindFirstChild` + check |
| `Infinite yield possible on 'X:WaitForChild("Y")'` | Child never created or wrong name | Fix name, add timeout, create it on the server |
| `attempt to perform arithmetic on nil` | Missing data field | `Reconcile` profile; default values |
| `Script timeout: exhausted allowed execution time` | Loop without yield | Add `task.wait()` or chunk work |
| `Module code did not return exactly one value` | Module returns nothing or two values | `return Module` |
| `Requested module experienced an error while loading` | Error inside the required module | Check output for the first error |
| `Maximum event re-entrancy depth exceeded` | Signal handler triggers itself | Guard flag, `task.defer` |
| `Not running script because past shutdown deadline` | `BindToClose` took > ~30 s | Save in parallel, shorter retries |

## Operators and number gotchas

| Expression | Result | Note |
|---|---|---|
| `7 // 2` | `3` | Floor division = `math.floor(7 / 2)` |
| `-7 // 2` | `-4` | Floors toward negative infinity, not toward zero |
| `-7 % 2` | `1` | Result has the sign of the divisor (Lua rule) |
| `7.5 // 2` | `3` | Works on non-integers too; result is still a float value |
| `1 / 0` | `inf` (`math.huge`) | No error; check with `math.isinf` or `x == math.huge` |
| `0 / 0` | `nan` | `nan ~= nan` is `true`; `math.isnan(x)` reads better |
| `2^53 + 1 == 2^53` | `true` | Integers are exact only up to 2^53 (~9.0e15) |
| `"10" + 5` | `15` | String coercion still exists — don't rely on it; `tonumber` explicitly |
| `"a" .. 1` | `"a1"` | Concatenation converts numbers |
| `x and y or z` | Old ternary | Breaks when `y` is `false`/`nil`; use `if x then y else z` |

### String interpolation details

- Any expression goes inside braces: `` `{player.Name} has {#pets} pets ({math.floor(pct * 100)}%)` ``.
- A literal brace needs a backslash: `` `\{not a value\}` ``.
- There are **no format specifiers** inside braces; for decimals use `string.format("%.2f", n)` (or format first, then interpolate).
- Values are converted with `tostring`, so tables print as `table: 0x...` — format them yourself.
- Interpolated strings can't be used as a type and can't be function-call shorthand (`` print `x` `` is not allowed — use `` print(`x`) ``) (**unverified** whether the no-parentheses form was ever added).

### Coroutines and threads (the parts you still need)

The `task` library covers most uses, but these are fine to call: `coroutine.running()` (current thread, used for "wait for a reply" helpers), `coroutine.yield(...)` / `task.spawn(thread, ...)` to resume, `coroutine.status(t)` (`"suspended"`, `"running"`, `"normal"`, `"dead"`), `coroutine.close(t)` to kill a suspended thread, and `coroutine.wrap(fn)`. Don't resume engine-yielded threads (ones waiting inside `task.wait` or a `...Async` call) yourself — use `task.cancel`.

### `debug.info` for logging

`debug.info(1, "sln")` returns the current source, line and function name; `debug.traceback()` gives the stack. Use these in your own error logger rather than parsing `error` strings.

## Parallel Luau in one paragraph

Scripts under an `Actor` can run in parallel: call `task.desynchronize()` to switch to the parallel phase (read-only access to most of the DataModel), do pure maths, then `task.synchronize()` before writing to Instances. `Actor:SendMessage(topic, ...)` / `BindToMessage` / `BindToMessageParallel` move data between actors, and `SharedTable` shares data across them. Worth it only for measurable CPU work — terrain generation, big pathfinding batches, many NPC brains. See [[Performance, Streaming and Mobile]].

## Worked example

A typed, pure `PetInventory` module for the simulator in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]], plus a number formatter for the HUD. No Instances and no services, so the same module runs on the server (the authority), on the client (for display) and in tests. It reads the walkthrough's `Shared/Types.luau` (`Data.Pets: { [uuid]: Pet }`, `Data.Equipped: { string }`) and `Shared/Config.luau` (`Config.Pets`, `Config.MaxEquipped`).

### Step 1 — Freeze the shared config

Freezing turns accidental writes ("the client set Dragon's multiplier to 50 on its copy") into an error during testing. It does not protect the server from exploits — the client's copy is its own — but it stops your own bugs.

Not run — check before use.

```lua
--!strict
-- at the bottom of shared/Config.luau, replace `return Config` with:
for _, def in Config.Pets do
	table.freeze(def)
end
for _, egg in Config.Eggs do
	table.freeze(egg)
end
return table.freeze(Config)
```

### Step 2 — Pure inventory functions

Not run — check before use.

```lua
--!strict
-- shared/PetInventory.luau
local Config = require(script.Parent.Config)
local Types = require(script.Parent.Types)

export type Row = { uuid: string, id: string, name: string, multiplier: number, equipped: boolean }

local PetInventory = {}

function PetInventory.count(data: Types.Data): number
	local n = 0
	for _ in data.Pets do
		n += 1
	end
	return n
end

function PetInventory.isEquipped(data: Types.Data, uuid: string): boolean
	return table.find(data.Equipped, uuid) ~= nil
end

-- Returns true if the change was made. Caller (server) has already validated `uuid`.
function PetInventory.setEquipped(data: Types.Data, uuid: string, on: boolean): boolean
	if data.Pets[uuid] == nil then
		return false
	end
	local index = table.find(data.Equipped, uuid)
	if on then
		if index or #data.Equipped >= Config.MaxEquipped then
			return false
		end
		table.insert(data.Equipped, uuid)
		return true
	end
	if not index then
		return false
	end
	table.remove(data.Equipped, index)
	return true
end

-- Sorted rows for the inventory UI: equipped first, then best multiplier, then name.
function PetInventory.rows(data: Types.Data): { Row }
	local rows: { Row } = {}
	for uuid, pet in data.Pets do
		local def = Config.Pets[pet.id]
		if def then
			table.insert(rows, {
				uuid = uuid,
				id = pet.id,
				name = def.name,
				multiplier = def.multiplier,
				equipped = PetInventory.isEquipped(data, uuid),
			})
		end
	end
	table.sort(rows, function(a: Row, b: Row): boolean
		if a.equipped ~= b.equipped then
			return a.equipped -- true sorts first
		end
		if a.multiplier ~= b.multiplier then
			return a.multiplier > b.multiplier
		end
		if a.name ~= b.name then
			return a.name < b.name
		end
		return a.uuid < b.uuid -- strict tie-break keeps the order stable
	end)
	return rows
end

-- Equip the best N pets (an "Equip Best" button).
function PetInventory.equipBest(data: Types.Data)
	local rows = PetInventory.rows(data)
	table.sort(rows, function(a: Row, b: Row): boolean
		if a.multiplier ~= b.multiplier then
			return a.multiplier > b.multiplier
		end
		return a.uuid < b.uuid
	end)
	table.clear(data.Equipped)
	for i = 1, math.min(Config.MaxEquipped, #rows) do
		table.insert(data.Equipped, rows[i].uuid)
	end
end

return table.freeze(PetInventory)
```

`table.sort` errors with "invalid order function for sorting" if the comparator isn't a strict less-than (never return `true` for equal items); the final `uuid` tie-break guarantees that.

### Step 3 — HUD number formatting with `//` and interpolation

Not run — check before use.

```lua
--!strict
-- shared/Format.luau
local SUFFIXES = { "", "K", "M", "B", "T", "Qa", "Qi" }

local Format = {}

-- 1234 -> "1.23K", 15_000_000 -> "15M", 999 -> "999"
function Format.short(n: number): string
	if n ~= n or math.abs(n) == math.huge then
		return "∞"
	end
	local sign = if n < 0 then "-" else ""
	n = math.abs(n)
	local tier = 1
	while n >= 1000 and tier < #SUFFIXES do
		n /= 1000
		tier += 1
	end
	if tier == 1 then
		return `{sign}{n // 1}`
	end
	local text = string.format("%.2f", n):gsub("%.?0+$", "")
	return `{sign}{text}{SUFFIXES[tier]}`
end

-- 3725 -> "1h 2m 5s"
function Format.duration(seconds: number): string
	local s = math.max(0, seconds // 1)
	local h, m = s // 3600, (s % 3600) // 60
	if h > 0 then
		return `{h}h {m}m {s % 60}s`
	end
	return if m > 0 then `{m}m {s % 60}s` else `{s}s`
end

return table.freeze(Format)
```

`string.format(...):gsub(...)` returns two values (string and count); wrapping it in `local text = ...` keeps only the first. Strip-zero pattern turns `"15.00"` into `"15"` and `"1.50"` into `"1.5"`.

### Step 4 — Use it from the server

Not run — check before use.

```lua
--!strict
-- server/Services/PetService.luau (excerpt) — the remote is validated first
local PetInventory = require(ReplicatedStorage.Shared.PetInventory)

equipBest.OnServerEvent:Connect(function(player: Player)
	if not limiter.allow(player) then
		return
	end
	local data = PlayerData.get(player)
	if data then
		PetInventory.equipBest(data)
		PlayerData.changed(player, "Equipped")
	end
end)
```

The client calls `PetInventory.rows(localCopy)` to draw the grid and `Format.short(coins)` for labels, but only the server's call changes saved data.

### Step 5 — Test it without Studio

Because the modules are pure, run them in Lune or a Jest Lua/TestEZ-style spec ([[Studio Workflow, Tooling and Testing]]): `Format.short(1234) == "1.23K"`, `Format.short(0/0) == "∞"`, `Format.duration(3725) == "1h 2m 5s"`, `setEquipped` returns `false` for a fourth pet and for an unknown UUID, and `rows` puts equipped pets first.

## What great looks like (idiomatic Luau a reviewer accepts)

| Area | Quality bar |
|---|---|
| Style | `--!strict`; `local` everywhere; `game:GetService`; modern syntax (interpolation, `+=`, if-expressions, generalised `for`); StyLua-formatted; selene clean |
| Scheduling | Only `task.*`; no busy loops; per-frame work bound to the right `RunService` event and kept tiny |
| Errors | Every yielding engine call that can fail is in `pcall` with a retry policy; errors logged with context (`debug.traceback` or `debug.info`) |
| Lifetimes | Every `Connect` has an owner that disconnects it; per-player tables cleared on `PlayerRemoving`; created Instances destroyed |
| Data | Arrays for ordered data; integers for currency; `table.freeze` on config; no hidden globals (`_G`, `shared`) |
| Modules | Small, single-purpose, return one table or function; pure logic separated from Instance code so it can be tested in Lune |
| Randomness | `Random.new()` objects (seeded when determinism matters), never `math.random` for anything that must be reproducible across servers |

## Code: retry with exponential backoff and jitter

One helper for DataStore, HTTP, Marketplace and Teleport calls. Returns `(ok, result)` like `pcall`.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Retry.luau
export type Options = { attempts: number?, baseDelay: number?, maxDelay: number?, label: string? }

local Retry = {}

function Retry.call<T>(fn: () -> T, opts: Options?): (boolean, T | string)
	local o: Options = opts or {}
	local attempts = o.attempts or 4
	local delay = o.baseDelay or 0.5
	local maxDelay = o.maxDelay or 8
	local lastErr = ""
	for attempt = 1, attempts do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastErr = tostring(result)
		if attempt < attempts then
			-- full jitter: spread retries so many servers don't retry in lockstep
			task.wait(math.random() * math.min(maxDelay, delay * 2 ^ (attempt - 1)))
		end
	end
	warn(("[Retry] %s failed after %d attempts: %s"):format(o.label or "call", attempts, lastErr))
	return false, lastErr
end

return Retry
```

Usage: `local ok, value = Retry.call(function() return store:GetAsync(key) end, { label = "GetAsync " .. key })`. Don't use it inside `UpdateAsync` transforms or `BindToClose` paths with tight deadlines.

## Code: owned connections and per-player state

A pattern that removes the two most common leaks: connections nobody disconnects, and per-player tables nobody clears.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Services/PlayerScope.luau
local Players = game:GetService("Players")

export type Scope = {
	connect: (self: Scope, signal: RBXScriptSignal, fn: (...any) -> ()) -> (),
	add: (self: Scope, cleanup: () -> ()) -> (),
	destroy: (self: Scope) -> (),
}

local scopes: { [Player]: Scope } = {}

local function newScope(): Scope
	local connections: { RBXScriptConnection } = {}
	local cleanups: { () -> () } = {}
	local scope = {} :: Scope
	function scope:connect(signal, fn)
		table.insert(connections, signal:Connect(fn))
	end
	function scope:add(cleanup)
		table.insert(cleanups, cleanup)
	end
	function scope:destroy()
		for _, c in connections do
			c:Disconnect()
		end
		for _, f in cleanups do
			task.spawn(f)
		end
		table.clear(connections)
		table.clear(cleanups)
	end
	return scope
end

local PlayerScope = {}

function PlayerScope.get(player: Player): Scope
	local s = scopes[player]
	if not s then
		s = newScope()
		scopes[player] = s
	end
	return s
end

Players.PlayerRemoving:Connect(function(player)
	local s = scopes[player]
	scopes[player] = nil
	if s then
		s:destroy()
	end
end)

return PlayerScope
```

Usage: `PlayerScope.get(player):connect(player.CharacterAdded, onCharacter)` and `PlayerScope.get(player):add(function() cooldowns[player] = nil end)`. Libraries like Trove do the same with more features ([[Frameworks and Libraries]]).

## Code: deterministic randomness

Not run — check before use.

```lua
--!strict
-- Same seed => same sequence on every server: good for shared shop stock, daily challenges, map seeds.
local DAY = os.time() // 86400
local rng = Random.new(DAY * 7919 + 12345)

local roll = rng:NextNumber()          -- [0, 1)
local pick = rng:NextInteger(1, 6)     -- inclusive
local shuffled = { "a", "b", "c", "d" }
rng:Shuffle(shuffled)                  -- in place

-- Independent RNG per system so one system's draws don't shift another's sequence.
local lootRng = Random.new()           -- unseeded: different per server, for drops
```

Never seed a **paid** random roll from something the client can predict (time-of-purchase seeds are guessable); use an unseeded `Random.new()` on the server for loot and eggs, and disclose odds ([[Monetisation Policy, Safety and Age Rules]]).

## Second worked example: an animated number counter (client UI)

Game-feel code is Luau too. A counter that tweens from the old value to the new one with a scale pop, formatted with `Format.short` from the worked example above.

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/UI/CoinCounter.luau
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Format = require(game:GetService("ReplicatedStorage").Shared.Format)

local CoinCounter = {}
CoinCounter.__index = CoinCounter

export type CoinCounter = typeof(setmetatable({} :: {
	label: TextLabel,
	scale: UIScale,
	shown: number,
	target: number,
	conn: RBXScriptConnection?,
}, CoinCounter))

function CoinCounter.new(label: TextLabel): CoinCounter
	local scale = label:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = label
	return setmetatable({ label = label, scale = scale, shown = 0, target = 0, conn = nil }, CoinCounter)
end

function CoinCounter.set(self: CoinCounter, value: number)
	local gained = value > self.target
	self.target = value
	if gained then
		self.scale.Scale = 1.15
		TweenService:Create(self.scale, TweenInfo.new(0.2, Enum.EasingStyle.Back), { Scale = 1 }):Play()
	end
	if self.conn then
		return -- already animating toward the (new) target
	end
	self.conn = RunService.RenderStepped:Connect(function(dt: number)
		-- exponential approach: fast at first, settles smoothly; frame-rate independent
		local diff = self.target - self.shown
		self.shown += diff * (1 - math.exp(-12 * dt))
		if math.abs(self.target - self.shown) < 0.5 then
			self.shown = self.target
			if self.conn then
				self.conn:Disconnect()
				self.conn = nil
			end
		end
		self.label.Text = Format.short(math.floor(self.shown + 0.5))
	end)
end

return CoinCounter
```

The displayed number is cosmetic; the real balance comes from the server. `1 - math.exp(-k * dt)` keeps the animation speed the same at 30 and 120 FPS ([[UI Development]], [[Game Feel and Juice]]).

## Common AI mistakes
- **`wait()`, `spawn()`, `delay()`, `tick()`** from old tutorials.
- **`Instance.new("Part", parent)`** then setting properties (extra replication); set `Parent` last.
- **Using `pairs`/`ipairs` on dictionaries and expecting order.**
- **`x and y or z` with a falsy `y`** — use if-expressions.
- **Missing `pcall`** around `GetAsync`, `UpdateAsync`, `TeleportAsync`, `GetProductInfo`, `ComputeAsync`.
- **Connecting events inside loops or `CharacterAdded`** without disconnecting.
- **Using `math.random` for shared deterministic systems** — use seeded `Random` objects.
- **Inventing library functions** (e.g. `table.contains`, `string.startswith`) — use `table.find`, `string.sub(s, 1, #p) == p`.

## Pitfalls
- **Assuming dictionary order** in odds tables or UI lists → random order each run. Use arrays.
- **Float equality** (`0.1 + 0.2 == 0.3` is false) → compare with an epsilon; store currency as integers.
- **Numbers past 2^53** (idle games) lose precision; past ~1.8e308 become `inf`. Use a big-number library or log-scale.
- **Yielding inside a metamethod or iterator** → errors ("attempt to yield across metamethod/C-call boundary").
- **Connecting inside a loop** without disconnecting → leaks and duplicate handlers.

## Quick reference

| Need | Luau |
|---|---|
| Ternary | `if a then b else c` |
| Integer division | `a // b` |
| Clamp | `math.clamp(x, lo, hi)` (errors if `lo > hi`) |
| Round to step | `math.round(x / step) * step` |
| Lerp | `math.lerp(a, b, t)` |
| Check finite | `math.isfinite(x)` |
| Copy / freeze | `table.clone(t)` / `table.freeze(t)` |
| Find in array | `table.find(t, v)` |
| Wait | `task.wait(s)` |
| Run later | `task.delay(s, fn)`; cancel with `task.cancel(thread)` |
| Run next resumption | `task.defer(fn)` |
| Protected call | `pcall(fn, ...)` / `xpcall(fn, debug.traceback, ...)` |
| Unique ID | `HttpService:GenerateGUID(false)` |
| Shared clock | `workspace:GetServerTimeNow()` |

## FAQ

**Q: Is `pairs`/`ipairs` wrong now?**
No, they still work. Generalised iteration (`for k, v in t do`) is shorter and idiomatic; `ipairs` still stops at the first `nil`, which can be what you want.

**Q: Why is `wait()` banned in this vault?**
Legacy `wait`, `spawn` and `delay` run on a throttled 30 Hz scheduler with minimum delays and can resume late under load. `task.*` resumes on the next frame and is what Roblox documents ([[Errors and Fixes - Roblox and Luau]]).

**Q: When does `--!native` help?**
On pure maths over numbers, vectors and buffers (noise, pathfinding grids, simulations). It barely helps code that mostly calls engine APIs, and Roblox caps how much native code a place can compile, so don't put it on everything ([[Performance, Streaming and Mobile]]).

**Q: How big can numbers get in an idle game?**
Exact integers to 2^53 (~9 quadrillion), then precision loss, then `inf` past ~1.8e308. For idle games past 1e15, store a mantissa/exponent pair or use a big-number module, and save it as such.

**Q: Should I use metatables/OOP for game code?**
For a few genuine objects (timers, projectiles, UI components) yes; for services, plain module tables are simpler and type better. Avoid deep inheritance chains.

**Q: Is `require` by string ready to use in Roblox?**
Yes for `./`, `../`, `@self` and `@game` paths (documented on the `require` global). Instance paths still work and are fine; pick one style per project.

**Q: Does `table.freeze` stop exploiters changing my config?**
No — the client's copy is on the client. It stops *your own code* mutating shared config by accident, which is the bug it is for.

**Q: How should I retry a failed DataStore or HTTP call?**
Exponential backoff with jitter and a small attempt cap (the `Retry` helper above). Never retry in a tight loop, and never retry inside an `UpdateAsync` transform.

**Q: Why does my animation or counter run faster on high-refresh phones?**
Per-frame code must scale by `dt`. Use `1 - math.exp(-k * dt)` for smoothing and `speed * dt` for movement.

**Q: Can I yield inside `table.sort` comparators or `__index`?**
No. Yielding across a metamethod or a C call boundary errors; keep comparators and metamethods pure and instant.

## Unverified / changes fast
- Whether `GetProductInfoAsync` or `GetProductInfo` is the current non-deprecated name — **unverified**.
- Exact list of Luau features added after the 2025 runtime recap — check luau.org/news. Re-checked 2026-12-01: luau.org/news lists 36 posts and none from 2026; the newest is "Luau Recap for 2025: Runtime" (19 Dec 2025). New features may still ship through release notes and RFCs.
- RFCs listed on rfcs.luau.org that may or may not be live on Roblox yet: **Const Keyword**, **Explicit type parameter instantiation**, **Deprecated attribute for functions**, **Math constants**, `coroutine.finally`, `string.pack/unpack` — implementation status **unverified**; test in Studio before using.
- Native code size cap per place — exists, exact number **unverified**.
- Whether `` print `text` `` (call without parentheses) is allowed — **unverified**; always use parentheses.

## Real-world references
- [[Coding Conventions - CSharp, TypeScript and Luau]] — the Luau naming and style rules this vault uses
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]] — snippets and runtime-error fixes
- [[Template - Roblox Rojo Project]] — where shared pure modules live
- [[Reference Repos - Roblox and Luau]] — well-written Luau codebases to read
- https://luau.org — language reference, news and recaps
- https://github.com/luau-lang/rfcs — accepted and proposed language changes
- https://create.roblox.com/docs/luau — Roblox's Luau guide

## Sources
- https://luau.org/news/2025-12-19-luau-recap-runtime-2025/ — 2025 runtime additions
- https://create.roblox.com/docs/reference/engine/globals/LuaGlobals — `require` string paths (`./`, `../`, `@self`, `@game`) (checked 2026-11)
- https://create.roblox.com/docs/luau/native-code-gen
- https://luau.org/2023/02/02/luau-string-interpolation.html
- https://rfcs.luau.org/syntax-string-interpolation.html
- https://github.com/luau-lang/
- https://luau.org/news — post list re-checked 2026-12-01 (no 2026 posts)

## Related
- [[Luau Strict Typing and the New Type Solver]] · [[Frameworks and Libraries]]
- [[Performance, Streaming and Mobile]] — when native codegen and Parallel Luau matter
- [[Client-Server Architecture and Remote Security]]
- [[UI Development]] · [[Game Feel and Juice]] · [[Learning Resources]]
- [[Roblox Development MOC]]
