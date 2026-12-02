---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, luau, typing]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Luau's type system for Roblox: the three modes, the new type solver timeline and what it adds (type functions, read-only props), everyday annotations, generics, refinements, typing Instances and remotes, .luaurc / luau-lsp setup, and a table of common strict-mode errors with fixes."
use-when: ["turning on --!strict in a Roblox project", "fixing a type error you don't understand", "typing modules, classes, remotes or player data", "deciding whether to switch a project to the new type solver", "setting up luau-lsp with Rojo for external editors"]
stack: [roblox, luau, luau-lsp]
level: intermediate
---

# Luau Strict Typing and the New Type Solver

> [!summary] TL;DR
> - Luau types are **edit-time only** (Studio / luau-lsp). They never run on servers and never validate remote data — real `typeof` checks do.
> - Modes: `--!nocheck`, `--!nonstrict` (**default** since the new solver, low noise), `--!strict` (full inference; use on every module you own).
> - New Type Solver: general release 20 Nov 2025; Beta toggle removed 7 Jan 2026. **Strict projects stayed on the old solver by default** and opt in with the place property `UseNewLuauTypeSolver`. It adds **type functions** and **read-only/write-only properties**.
> - Type remote parameters as `unknown` and narrow with `typeof()` — validation and typing in one step.
> - Share `export type`s from one `Types` module; annotate public function signatures; let inference handle locals.

## Use this note when
- You're adding types to a project or a new module.
- Studio or luau-lsp shows a type error and you're not sure if it's real.
- Read instead: [[Luau Language Essentials]] for runtime language features; [[Studio Workflow, Tooling and Testing]] for editor setup.

## Modes

| Directive | Behaviour |
|---|---|
| `--!nocheck` | No type checking |
| `--!nonstrict` | **Default since the new solver.** Redesigned: warns only on lint-style issues (unknown globals) and code that *provably* fails at runtime |
| `--!strict` | Full inference and checking; annotate public APIs |

Set a project default in `.luaurc` (luau-lsp, Rojo projects) or `Workspace.LuauTypeCheckMode` (Studio); the per-file comment overrides it.

```json
{
  "languageMode": "strict",
  "aliases": {
    "shared": "src/shared",
    "packages": "Packages"
  }
}
```

(`.luaurc` aliases work with require-by-string like `require("@shared/Types")` in luau-lsp; whether Studio resolves custom `.luaurc` aliases is **unverified** — Studio documents `@self` and `@game`.)

## The New Type Solver timeline

- **20 Nov 2025** — general release announced; New Type Solver + "Non-Strict by Default" leave Studio Beta.
- **7 Jan 2026** — Beta toggle removed. nocheck/nonstrict users moved automatically to the new solver.
- **Strict-mode projects stayed on the old solver by default**; opt in per place via the workspace property `UseNewLuauTypeSolver`. `LuauTypeCheckMode` sets the project default mode.
- The old solver stays available through 2026 (property kept for at least a year). 2026 release notes keep shipping fixes (better table indexer inference, generic lambdas in tables, shorter type-mismatch messages in Aug 2026).
- Confirmed 2026-11-28 from the general-release announcement: strict-mode experiences are **opted out by default** and stay on the old solver unless you set the Workspace property `UseNewLuauTypeSolver` from `Default` to `Enabled`; the old inference engine stays available **through 2026**. No later post making the new solver the strict default was found — re-check in 2027 when the old engine may be retired.

## What the new solver adds

- **Type functions** — functions that run on types to produce types (overloaded operators, "keys of", "partial" helpers).
- **Read-only (and write-only) table properties.**
- Better refinements, singleton handling and more permissive casts (less `:: any`).
- Known issues at launch: verbose errors, high memory on big projects, some strict-mode false positives. Many older open-source libraries were not yet typed for it — check before upgrading.

Not run — check before use.

```lua
--!strict
export type Profile = {
	read userId: number,     -- read-only property (new solver)
	coins: number,
	inventory: { [string]: number },
}

-- Type function example (syntax per luau.org/typecheck; verify against current docs)
type function keysOf(t)
	local parts = {}
	for key in t:properties() do
		table.insert(parts, key)
	end
	return types.unionof(table.unpack(parts))
end

type ProfileField = keysOf<Profile> -- "userId" | "coins" | "inventory"
```

The `types` library used inside type functions is documented on luau.org's Type Function Library page (checked 2026-12-01): constructors `types.singleton`, `types.unionof`, `types.intersectionof`, `types.optional`, `types.negationof`, `types.newtable`, `types.newfunction`, `types.copy`, `types.generic`; table-type methods such as `:properties()`, `:readproperty()`, `:setproperty()`, `:indexer()`; and a `.tag` field (`"table"`, `"union"`, `"singleton"`, …). Inside a type function only a sandboxed set of globals is available (`assert`, `error`, `print`, `pairs`, `ipairs`, `select`, `typeof`, `math`, `table`, `string`, `buffer` and similar — no Roblox APIs). The luau.org Type Functions page uses a simplified `keyof` as its example; `index<T, K>` and the exact built-in list should still be checked there.

## Everyday annotations

```lua
--!strict
-- primitives, optionals, unions
local name: string = "Ava"
local target: Player? = nil                -- Player | nil
local mode: "Easy" | "Hard" = "Easy"       -- singleton union

-- arrays and dictionaries
local scores: { number } = { 10, 20 }
local owned: { [string]: number } = {}

-- function types
local onHit: (target: Model, damage: number) -> () = function(_target, _damage) end

-- tables with fields
type Item = { id: string, price: number, tags: { string }? }

-- generics
local function first<T>(list: { T }): T?
	return list[1]
end

-- variadics
local function sum(...: number): number
	local total = 0
	for _, n in { ... } do
		total += n
	end
	return total
end
```

### `any` vs `unknown` vs `never`

| Type | Meaning | Use |
|---|---|---|
| `any` | Opt out of checking | Escape hatch; avoid spreading it |
| `unknown` | Could be anything; must narrow before use | Remote args, JSON, attributes |
| `never` | Impossible | Exhaustiveness checks |

### Refinements

```lua
--!strict
local function onBuy(player: Player, itemId: unknown)
	if typeof(itemId) ~= "string" then
		return
	end
	-- itemId is now refined to string
end

local function describe(x: Instance)
	if x:IsA("BasePart") then
		print(x.Size)              -- refined to BasePart
	elseif x:IsA("Model") then
		print(x:GetPivot())
	end
end
```

Refinements come from `typeof`, `type`, `x:IsA("Class")`, `== nil` / truthiness checks, and equality with singletons (`if mode == "Hard"`).

### Casting

`expr :: Type` asserts a type. Use it for `WaitForChild`/`FindFirstChild` results and `require` of untyped modules: `local gui = player.PlayerGui:WaitForChild("Hud") :: ScreenGui`. A cast between unrelated types errors; cast through `any` only when you're sure.

## Typing common Roblox things

| Thing | Pattern |
|---|---|
| Instance from Studio tree | `workspace:WaitForChild("Map") :: Folder` (in Studio the checker also reads the live tree; external editors need a Rojo sourcemap) |
| Character parts | `character:FindFirstChild("HumanoidRootPart") :: BasePart?` |
| Remotes | `Remotes:WaitForChild("Buy") :: RemoteEvent`; handler args `unknown` |
| Player data | `export type Data = typeof(TEMPLATE)` or an explicit table type |
| Signals | `(callback: (Player, number) -> ()) -> RBXScriptConnection` |
| Classes | `typeof(setmetatable({} :: Fields, Class))` — see [[Luau Language Essentials]] |
| Enum values | `Enum.KeyCode`, `Enum.Material` are types too: `local k: Enum.KeyCode = Enum.KeyCode.E` |

### A typed Signal (no dependency)

Not run — check before use.

```lua
--!strict
export type Connection = { Disconnect: (self: Connection) -> () }
export type Signal<T...> = {
	Connect: (self: Signal<T...>, fn: (T...) -> ()) -> Connection,
	Fire: (self: Signal<T...>, T...) -> (),
}

local function newSignal<T...>(): Signal<T...>
	local listeners: { (T...) -> () } = {}
	local signal = {}

	function signal.Connect(_self: Signal<T...>, fn: (T...) -> ()): Connection
		table.insert(listeners, fn)
		local conn = {}
		function conn.Disconnect(_c: Connection)
			local i = table.find(listeners, fn)
			if i then
				table.remove(listeners, i)
			end
		end
		return conn :: Connection
	end

	function signal.Fire(_self: Signal<T...>, ...: T...)
		for _, fn in table.clone(listeners) do
			task.spawn(fn, ...)
		end
	end

	return signal :: any
end

return newSignal
```

Usage: `local coinsChanged = newSignal() :: Signal<Player, number>`. For production, the RbxUtil `Signal` package is faster and well-tested ([[Frameworks and Libraries]]).

## Practical strict-typing workflow

1. Put `--!strict` on every ModuleScript you own; leave quick prototypes nonstrict.
2. `export type` your data shapes (player data, remote payloads) in one shared `Types` module and reuse them on client and server.
3. Annotate function parameters and return types of public module APIs; let inference handle locals.
4. Type remote payloads as `unknown` on the server and narrow with `typeof()` checks — this doubles as validation (see [[Client-Server Architecture and Remote Security]] and the `Guard` module in [[Remotes and Networking Patterns]]).
5. In external editors use **luau-lsp** with a Rojo sourcemap (`rojo sourcemap --watch -o sourcemap.json`) so types match Studio ([[Studio Workflow, Tooling and Testing]]).
6. Add type definitions for Wally packages (most modern ones ship typed) and avoid `:: any` except at boundaries.

## Common strict errors and fixes

| Error (roughly) | Cause | Fix |
|---|---|---|
| `Key 'Remotes' not found in class 'ReplicatedStorage'` | Child exists only at runtime | `ReplicatedStorage:WaitForChild("Remotes")` + cast, or a sourcemap |
| `Type 'Instance' could not be converted into 'Part'` | `FindFirstChild` returns `Instance?` | `:: Part?` cast or `IsA` refinement |
| `Value of type 'X?' could be nil` | Optional used without a check | `if x then ... end` or `assert(x)` |
| `Unknown global 'wait'` | Deprecated/undeclared global | `task.wait` |
| `Cannot add property 'foo' to table` | Sealed table type | Declare the field in the type, or build the table in one literal |
| `Type pack ... could not be converted` | Function returns wrong number of values | Match the declared return type |
| `Generic type ... could not be inferred` | Empty table literal | Annotate: `local list: { string } = {}` |
| `Recursive type being used with different parameters` | Recursive generic type | Restructure or simplify the type |
| `TypeError: Type function instance ... errored` (new solver) | Bug in your type function | Test it on a small type first |

## Decision guide

| If… | Then |
|---|---|
| New project, you want the best inference | `--!strict` + `UseNewLuauTypeSolver` on; check your libraries work |
| Big existing strict project on the old solver | Try the new solver on a branch/test place; compare error counts first |
| Library you depend on throws hundreds of errors | Keep it `--!nocheck` in `Packages`, type the boundary yourself |
| Quick prototype or one-off plugin | Nonstrict is fine |

## Generics, type packs and `typeof` in more depth

| Feature | Syntax | Notes |
|---|---|---|
| Generic function | `local function map<T, U>(list: { T }, fn: (T) -> U): { U }` | Inferred at the call site |
| Generic type alias | `type Pair<A, B> = { first: A, second: B }` | Instantiate as `Pair<string, number>` |
| Default type parameter | `type Callback<T = ()> = (T) -> ()` | RFC "Default type alias type parameters" |
| Generic type pack | `type Handler<T...> = (T...) -> ()` | Used for Signals (`Signal<Player, number>`) |
| Explicit instantiation at a call | `f<<number>>(x)` | RFC "Explicit type parameter instantiation" — **unverified** on Roblox as of 2026-11 |
| Type of a value | `type Data = typeof(TEMPLATE)` | `typeof` in type position takes an *expression* |
| Exported types | `export type Data = ...` then `Types.Data` after `require` | Only `export type` crosses modules |
| Tagged union | `{ kind: "Coins", amount: number }` and `{ kind: "Pet", id: string }` joined with a pipe (see the `Reward` code below) | `if x.kind == "Coins"` refines the whole table |
| Intersection | `A & B` | Mostly for overloaded functions: `((string) -> number) & ((number) -> string)` |
| Negation (new solver) | `~nil`-style results appear in hover text | You rarely write it yourself |

### Property modifiers: `read` and `write`

With the new solver, table type properties can be marked `read` (callers can read but not assign) or `write` (assign only). Use `read` for config shapes and IDs so a typo like `def.multiplier = 5` in UI code is a type error.

Not run — check before use.

```lua
--!strict
export type PetDef = {
	read id: string,
	read name: string,
	read multiplier: number,
}

local function show(def: PetDef)
	print(def.name)       -- fine
	-- def.multiplier = 2 -- type error under the new solver: property is read-only
end
```

Under the **old** solver (the strict default until you opt in) the `read` keyword is a syntax/type error in some versions — check `UseNewLuauTypeSolver` before using it in shared modules (**unverified** exact old-solver behaviour). Pair it with `table.freeze` for a runtime guarantee.

### Exhaustiveness with `never`

Not run — check before use.

```lua
--!strict
type Reward = { kind: "Coins", amount: number } | { kind: "Pet", id: string }

local function describe(r: Reward): string
	if r.kind == "Coins" then
		return `{r.amount} coins`
	elseif r.kind == "Pet" then
		return `pet {r.id}`
	end
	local _impossible: never = r -- errors if a new kind is added and not handled
	return ""
end
```

## Type-checking in CI and editors

- **Studio**: Script Analysis window shows errors per script; it uses the live DataModel, so Instance paths type-check without a sourcemap.
- **luau-lsp** (VS Code and other editors): needs `sourcemap.json` from `rojo sourcemap --watch -o sourcemap.json` and Roblox type definitions (the extension downloads them).
- **CI**: the luau-lsp binary has an `analyze` command, roughly `luau-lsp analyze --sourcemap=sourcemap.json --definitions=<roblox definitions file> src/` (flag names **unverified** — check `luau-lsp analyze --help`). Fail the build on any error so strict stays strict ([[Template - GitHub Actions Release Pipeline for a Windows App]] shows the CI shape).
- **Selene** lints (unused variables, deprecated APIs, shadowing); **StyLua** formats. Neither replaces type checking.

## Worked example

Typing the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] end to end: read-only config types, typed remote payloads shared by client and server, a `Result<T, E>` type for the hatch request, and a typed Signal for the client store. Goal: a renamed field or a missing error case is a red squiggle, not a live bug. Remember types never validate remote data — the `Guard` checks in [[Remotes and Networking Patterns]] still run.

### Step 1 — Shared types with payloads and errors

Not run — check before use.

```lua
--!strict
-- shared/Types.luau (additions to the walkthrough's file)

-- Generic result: a tagged union refined by `ok`.
export type Result<T, E> = { ok: true, value: T } | { ok: false, err: E }

export type HatchError = "Restricted" | "InventoryFull" | "CannotAfford" | "BadEgg" | "Timeout"
export type HatchSuccess = { petId: string, uuid: string }

-- What the server is allowed to send in a snapshot (no Receipts, no flags).
export type PublicData = {
	Upgrades: { [string]: number },
	Pets: { [string]: { id: string } },
	Equipped: { string },
}
export type PublicKey = "Upgrades" | "Pets" | "Equipped"

return nil
```

### Step 2 — Result helpers

Not run — check before use.

```lua
--!strict
-- shared/Result.luau
local Types = require(script.Parent.Types)

type Result<T, E> = Types.Result<T, E>

local Result = {}

function Result.ok<T, E>(value: T): Result<T, E>
	return { ok = true, value = value }
end

function Result.err<T, E>(err: E): Result<T, E>
	return { ok = false, err = err }
end

return table.freeze(Result)
```

### Step 3 — A server function that returns a typed Result

`EggService.tryHatch` from the networking note, now typed. Callers must handle both branches before touching `value`.

Not run — check before use.

```lua
--!strict
-- server/Services/EggService.luau (excerpt)
local Types = require(Shared.Types)
local Result = require(Shared.Result)

type HatchResult = Types.Result<Types.HatchSuccess, Types.HatchError>

function EggService.tryHatch(player: Player, eggId: string): HatchResult
	local data = PlayerData.get(player)
	local egg = Config.Eggs[eggId]
	if not data or not egg then
		return Result.err("BadEgg")
	end
	if COINS_SOLD_FOR_ROBUX and restricted[player] ~= false then
		return Result.err("Restricted")
	end
	if count(data.Pets) >= MAX_PETS then
		return Result.err("InventoryFull")
	end
	if not PlayerData.spendCoins(player, egg.price) then
		return Result.err("CannotAfford")
	end
	local petId = Economy.rollEgg(egg, rng)
	local uuid = HttpService:GenerateGUID(false)
	data.Pets[uuid] = { id = petId }
	PlayerData.changed(player, "Pets")
	return Result.ok({ petId = petId, uuid = uuid })
end

-- In the request handler:
local r = EggService.tryHatch(player, eggId)
if r.ok then
	replyRemote:FireClient(player, id, true, r.value.petId, r.value.uuid)
else
	replyRemote:FireClient(player, id, false, r.err) -- r.err: HatchError
end
```

A typo like `Result.err("Restrictd")` is a type error because `HatchError` is a singleton union. If you add `"Cooldown"` to `HatchError`, every `if r.err == ...` UI switch that ends in a `never` check (above) flags the missing case.

### Step 4 — Typed client store with a typed Signal

Uses the `Signal<T...>` type from "A typed Signal" above.

Not run — check before use.

```lua
--!strict
-- client/Controllers/DataController.luau (typed version)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Types = require(ReplicatedStorage.Shared.Types)
local newSignal = require(ReplicatedStorage.Shared.Signal)

type Signal<T...> = newSignal.Signal<T...> -- if Signal.luau exports the type; else redeclare it

local data: Types.PublicData = { Upgrades = {}, Pets = {}, Equipped = {} }

local DataController = {
	changed = newSignal() :: Signal<Types.PublicKey>,
}

function DataController.pets(): { [string]: { id: string } }
	return data.Pets
end

function DataController.equipped(): { string }
	return data.Equipped
end

-- Network data arrives as unknown; trust the server's shape but still guard tables.
function DataController.apply(key: Types.PublicKey, value: unknown)
	if typeof(value) ~= "table" then
		return
	end
	if key == "Upgrades" then
		data.Upgrades = value :: any
	elseif key == "Pets" then
		data.Pets = value :: any
	elseif key == "Equipped" then
		data.Equipped = value :: any
	end
	DataController.changed:Fire(key)
end

return DataController
```

The `:: any` casts sit at exactly one boundary (data arriving from the network); everything the UI reads after that is typed. To use `newSignal.Signal<T...>`, make `Signal.luau` return a table `{ new = newSignal }` and `export type Signal<T...> = ...` from it — a module that returns a bare function can still export types, but you access them through the require result's name.

### Step 5 — Check it

1. Put `--!strict` on every file above; open Script Analysis (Studio) or run luau-lsp — zero errors.
2. Rename `Equipped` to `EquippedPets` in `PublicData` only: every use lights up. Rename it back.
3. Add `"Cooldown"` to `HatchError`: the UI's exhaustive switch errors until you handle it.
4. Toggle `UseNewLuauTypeSolver` to `Enabled` in a test place and compare error counts; keep `read` modifiers only if you stay on the new solver.

## What great looks like (a strictly typed Roblox project)

| Area | Quality bar |
|---|---|
| Coverage | Every file you own starts with `--!strict`; `luau-lsp analyze` (or Studio Script Analysis) shows zero errors; CI fails on any error |
| Boundaries | `any` appears only at named boundaries (network input, untyped packages, `DataStore` results) and is narrowed or cast once there |
| Shared shapes | One `Types` module with `export type`s for profile data, config, remote payloads and results; client and server import the same types |
| Remotes | Handler arguments typed `unknown` and narrowed by validators that also refine types; no `rawArg :: string` casts |
| Config | Read-only config types (`read` on the new solver, plus `table.freeze` at runtime) |
| Errors as data | Fallible server operations return a tagged `Result` union; UI switches are exhaustive (`never` check) |
| Solver choice | Recorded in the README: which solver, why, and the date it was last compared |

## Code: typed validators that also refine

A tiny validator library: each validator takes `unknown` and returns the typed value or `nil`. Handlers get real types without casts, and the same code is the security check.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Check.luau
export type Validator<T> = (value: unknown) -> T?

local Check = {}

function Check.str(maxLen: number, pattern: string?): Validator<string>
	return function(v: unknown): string?
		if typeof(v) ~= "string" or #v > maxLen or #v == 0 then
			return nil
		end
		if pattern and not string.match(v, pattern) then
			return nil
		end
		return v
	end
end

function Check.int(min: number, max: number): Validator<number>
	return function(v: unknown): number?
		if typeof(v) ~= "number" or v ~= v or v % 1 ~= 0 or v < min or v > max then
			return nil -- rejects NaN, decimals, out-of-range
		end
		return v
	end
end

function Check.oneOf<T>(set: { [T]: true }): Validator<T>
	return function(v: unknown): T?
		if v ~= nil and (set :: any)[v] == true then
			return v :: any
		end
		return nil
	end
end

function Check.vector(maxMagnitude: number): Validator<Vector3>
	return function(v: unknown): Vector3?
		if typeof(v) ~= "Vector3" then
			return nil
		end
		if v.X ~= v.X or v.Y ~= v.Y or v.Z ~= v.Z or v.Magnitude > maxMagnitude then
			return nil
		end
		return v
	end
end

return Check
```

Use in a handler:

```lua
--!strict
local Check = require(ReplicatedStorage.Shared.Check)
type EggId = "Starter" | "Forest" | "Moon"
local isEggId = Check.oneOf({ Starter = true, Forest = true, Moon = true } :: { [EggId]: true })
local isCount = Check.int(1, 10)

HatchRemote.OnServerEvent:Connect(function(player: Player, rawEgg: unknown, rawCount: unknown)
	if not limiter.allow(player) then return end
	local egg = isEggId(rawEgg)      -- EggId?
	local count = isCount(rawCount)  -- number?
	if not egg or not count then return end
	EggService.hatch(player, egg, count) -- egg: EggId, count: number — no casts
end)
```

`Check.oneOf` uses one internal `any` to index the set; that cast is the boundary, and the result type is the singleton union you declared.

## Code: typed remotes module

Remotes created in one place with their payload types documented as function signatures, so callers can't fire the wrong shape by accident (the server still validates).

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Net.luau
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local FOLDER_NAME = "Remotes"
local folder: Folder
if RunService:IsServer() then
	folder = ReplicatedStorage:FindFirstChild(FOLDER_NAME) :: Folder? or Instance.new("Folder")
	folder.Name = FOLDER_NAME
	folder.Parent = ReplicatedStorage
else
	folder = ReplicatedStorage:WaitForChild(FOLDER_NAME) :: Folder
end

local function event(name: string): RemoteEvent
	if RunService:IsServer() then
		local r = folder:FindFirstChild(name) :: RemoteEvent?
		if not r then
			local created = Instance.new("RemoteEvent")
			created.Name = name
			created.Parent = folder
			return created
		end
		return r
	end
	return folder:WaitForChild(name) :: RemoteEvent
end

local Net = {}

-- Client -> server intents (documented shapes; the server validates anyway)
Net.Hatch = {
	fire = function(eggId: string, count: number)
		event("Hatch"):FireServer(eggId, count)
	end,
	remote = function(): RemoteEvent
		return event("Hatch")
	end,
}

-- Server -> client pushes
Net.CoinsChanged = {
	fire = function(player: Player, coins: number)
		event("CoinsChanged"):FireClient(player, coins)
	end,
	on = function(fn: (coins: number) -> ()): RBXScriptConnection
		return event("CoinsChanged").OnClientEvent:Connect(function(v: unknown)
			if typeof(v) == "number" then
				fn(v)
			end
		end)
	end,
}

return Net
```

For larger games, IDL tools (Blink, Zap) generate this layer with buffer packing and receive-side type checks ([[Frameworks and Libraries]], [[Remotes and Networking Patterns]]).

## Code: luau-lsp settings for a Rojo project

Not run — check before use. Setting names as used by the luau-lsp VS Code extension; check its README.

```json
// .vscode/settings.json
{
  "luau-lsp.sourcemap.enabled": true,
  "luau-lsp.sourcemap.autogenerate": true,
  "luau-lsp.sourcemap.rojoProjectFile": "default.project.json",
  "luau-lsp.platform.type": "roblox",
  "luau-lsp.types.roblox": true,
  "luau-lsp.diagnostics.strictDatamodelTypes": true,
  "luau-lsp.require.mode": "relativeToFile",
  "luau-lsp.completion.imports.enabled": true
}
```

`strictDatamodelTypes` makes Instance paths from the sourcemap strongly typed (`workspace.Map.Spawn` becomes a `Part` if the sourcemap says so); it can produce false errors for instances created at runtime — use `WaitForChild` + cast for those.

## Second worked example: typing a Studio plugin

Plugins are a different kind of project (they run in Studio with plugin security) and benefit even more from types because errors appear while designers use them ([[Figma, Blender and Roblox Studio Plugins Build Guide]]).

1. `--!strict` at the top; `plugin` is a global typed as `Plugin` in Studio.
2. Type the toolbar objects: `local toolbar: PluginToolbar = plugin:CreateToolbar("Align")`, `local button: PluginToolbarButton = toolbar:CreateButton(...)`.
3. Selection results are `{ Instance }`: refine with `IsA("BasePart")` before touching `Position`.
4. Settings: `plugin:GetSetting(key)` returns `any` — wrap it in a typed getter with a default (`local snap = tonumber(plugin:GetSetting("Snap")) or 1`).
5. Undo: wrap edits in `ChangeHistoryService:TryBeginRecording(name)` / `FinishRecording(id, Enum.FinishRecordingOperation.Commit)`, typing the recording id as `string?` and handling `nil` (recording refused).
6. Result: zero `any` beyond the settings boundary, and a designer can't trigger "attempt to index nil" by selecting a Model instead of a Part.

## Common AI mistakes
- **Typing remote parameters as `string`/`number`** and skipping runtime checks. Types are erased; type as `unknown` and validate.
- **Casting to silence errors** (`x :: any`, `rawId :: string`) instead of narrowing.
- **Using new-solver syntax** (`read`, type functions) in code meant for strict places still on the old solver.
- **Inventing type-function APIs** — check the luau.org Type Function Library page.
- **Annotating every local** while leaving public function signatures untyped (the reverse of what helps).
- **Different payload types on client and server** — one shared `Types` module.

## Pitfalls
- **Treating types as validation.** `function(player, amount: number)` on a remote still receives a string from an exploiter.
- **`:: any` everywhere** to silence errors — you lose all the value. Narrow instead.
- **Annotating every local** — noisy; annotate boundaries.
- **Different types on client and server** for the same payload. One shared `Types` module.
- **Studio and luau-lsp disagree** — usually sourcemap out of date or different solver; regenerate and check `UseNewLuauTypeSolver`.
- **Casting a remote argument to the type you want** (`local id = rawId :: string`) → silences the checker and skips validation in one move. Narrow with `typeof`/`Guard` instead.
- **Using new-solver-only syntax (`read`, type functions) in a shared package** consumed by old-solver strict places → errors for everyone downstream. Keep packages to syntax both solvers accept.

## Quick reference

| Want | Write |
|---|---|
| Optional | `T?` |
| Union / singleton | `"A"` and `"B"` joined with a pipe, e.g. `mode: "Easy"` or `"Hard"` (see Everyday annotations) |
| Array / dictionary | `{ T }` / `{ [K]: V }` |
| Function | `(a: A, b: B) -> R` |
| Multiple returns | `(A, B) -> (R1, R2)` |
| Variadic | `(...number) -> ()` |
| Generic | `<T>(x: T) -> T` |
| Type of value | `typeof(value)` (in type position) |
| Cast | `expr :: T` |
| Read-only prop (new solver) | `{ read id: string }` |
| Type function (new solver) | `type function f(t) ... end` |
| Escape hatches | `any`, `--!nocheck` |

## FAQ

**Q: Should my strict project switch to the new solver now?**
Try it on a test place or branch first. It is the default for nonstrict code and is generally released, but strict places stay on the old solver until you set `UseNewLuauTypeSolver` to `Enabled` (confirmed 2026-11-28). Switch when your error count is equal or lower and your libraries check cleanly.

**Q: Do types slow down or change my game at runtime?**
No. Types are erased; the only runtime effect is that native codegen can use annotations on `number`/`vector` parameters to skip checks ([[Luau Language Essentials]]).

**Q: If I type a remote handler's parameter as `number`, is it safe?**
No. The exploiter still sends a string or `NaN`. Type it `unknown` and narrow with `typeof` or a `Guard` validator, which refines the type for you.

**Q: How do I type `require` of an untyped package?**
Cast once where you require it (`local Pkg = require(path) :: any`, or a hand-written type), and keep `any` from leaking past that module.

**Q: Why does `{}` cause "generic type could not be inferred"?**
An empty table literal has no element type. Annotate it: `local list: { string } = {}`.

**Q: How do I type a class built with metatables?**
`export type Timer = typeof(setmetatable({} :: Fields, Timer))`, and write methods as `function Timer.method(self: Timer, ...)` ([[Luau Language Essentials]]).

**Q: Can I use type functions in production code?**
Yes on the new solver, but keep them small and few; errors inside them are harder to read, and old-solver places can't consume them.

**Q: Does Studio understand `.luaurc` aliases like `@shared`?**
Studio documents `@self` and `@game`; custom `.luaurc` aliases are a luau-lsp/Rojo feature (Studio support **unverified**). Instance paths work everywhere.

## Unverified / changes fast
- Old-solver removal date after 2026 — **unverified** (strict default = old solver confirmed 2026-11-28).
- Type function library (`types.unionof`, `:properties()`, `.tag`) confirmed on luau.org (2026-12-01); the full list of built-in type functions beyond `keyof` — check luau.org/types/type-functions.
- luau-lsp VS Code setting names — check the extension README for your version.
- Studio support for custom `.luaurc` aliases — **unverified**.
- Explicit type instantiation (`f<<T>>()`) — RFC exists on rfcs.luau.org (seen 2026-11-28); live on Roblox **unverified**.
- Old-solver handling of `read`/`write` property syntax — **unverified**.
- `luau-lsp analyze` flag names — **unverified**; check `--help`.

## Real-world references
- [[Coding Conventions - CSharp, TypeScript and Luau]] — when to annotate, naming of exported types
- [[Errors and Fixes - Roblox and Luau]] — more type errors with fixes
- [[Template - Roblox Rojo Project]] — `.luaurc`, sourcemap and luau-lsp setup in a real project
- [[Reference Repos - Roblox and Luau]] — strictly typed open-source codebases to copy patterns from
- https://luau.org/typecheck — official type-checking reference
- https://github.com/luau-lang/rfcs — RFCs for read-only/write-only properties, user-defined type functions, `keyof`/`index`
- https://github.com/JohnnyMorganz/luau-lsp — the language server used outside Studio

## Sources
- https://devforum.roblox.com/t/general-release-luau%E2%80%99s-new-type-solver/4084991 — general release 20 Nov 2025 (re-checked 2026-11-28: strict-mode experiences opted out by default; old engine available through 2026)
- https://devforum.roblox.com/t/new-type-solver-beta/3155804
- https://create.roblox.com/docs/release-notes/release-notes-675
- https://create.roblox.com/docs/updates/2026-08-10.md — Aug 2026 solver fixes
- https://www.github.com/luau-lang/luau/releases
- https://luau.org/typecheck — now redirects to https://luau.org/types (checked 2026-12-01)
- https://luau.org/types/type-functions/ — type functions concept and sandboxed globals (checked 2026-12-01)
- https://luau.org/types-library/ — `types` library constructors, table/function methods, `.tag` values (checked 2026-12-01)
- https://create.roblox.com/docs/reference/engine/globals/LuaGlobals — require string paths (checked 2026-11)

## Related
- [[Luau Language Essentials]] · [[Studio Workflow, Tooling and Testing]]
- [[Remotes and Networking Patterns]] — `unknown` + validators in practice
- [[Frameworks and Libraries]] — typed packages
- [[Common Roblox Exploits and How to Stop Them]] — why validators matter
- [[Figma, Blender and Roblox Studio Plugins Build Guide]] — plugin projects
- [[Roblox Development MOC]]
