---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, libraries, architecture]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "The Roblox open-source library landscape in late 2026 (Knit archived; RbxUtil, Trove, Promise, ProfileStore, Fusion, React-Lua, Vide, Charm, jecs, Blink and more), a recommended solo-dev stack, short usage examples for each major library, and a checklist for judging any library before adopting it."
use-when: ["choosing a framework or deciding to skip one", "picking a UI library (React-Lua vs Fusion vs Vide)", "adding cleanup, signals, promises or state management", "considering an ECS or buffer networking library", "checking whether a library is still maintained"]
stack: [roblox, luau, wally]
level: intermediate
---

# Frameworks and Libraries

> [!summary] TL;DR
> - **Knit is archived** (31 Jul 2024). For new games use no framework or a tiny services/controllers loader ([[Client-Server Architecture and Remote Security]]).
> - Almost every game should use: **Trove** (or Janitor) for cleanup, **ProfileStore** for data, a **Signal** module. Add **Promise** only if you like the style.
> - UI: **React-Lua** (most mature, Roblox-maintained), **Fusion 0.3** or **Vide** (lighter, Luau-native, reactive). Plain Instances are fine for simple simulators.
> - Networking: plain remotes first; **Blink** (IDL + buffers) when bandwidth is proven to be a problem. ECS: **jecs** for simulation-heavy games.
> - Ecosystem distribution is mostly **Wally** (and npm for roblox-ts). Check last commit, typing and licence before adopting anything.

## Use this note when
- You're setting up a project and picking dependencies.
- You inherited a Knit project and wonder whether to migrate.
- Read instead: [[Studio Workflow, Tooling and Testing]] for installing packages; [[UI Development]] for UI patterns.

## Overview table

| Library | Category | What it's for | Status (late 2026) |
|---|---|---|---|
| **Knit** (Sleitnick) | Framework | Services/Controllers + built-in networking | **Archived 31 Jul 2024**, read-only. Still works; no updates. Author cites better tooling as the reason |
| Knit-likes (OwlKnit, Kernel…) | Framework | Same mental model | Community projects, maintenance unverified |
| **RbxUtil** (Sleitnick) | Utility collection | 31 modules: Trove, Signal, Comm, Component, TableUtil, Timer, TypedRemote, BufferUtil, Net, Input, Loader… | Active collection; individual Wally packages (`sleitnick/trove@1.8.0`, `sleitnick/signal@2.0.3`, `sleitnick/component@2.4.9`) |
| **Trove** | Cleanup | Track connections/instances/functions; `:Clean()` all; can cancel pending Promises | Maintained in RbxUtil |
| **Janitor** / **Maid** | Cleanup | Same idea as Trove (Maid is the original pattern) | Janitor widely used; Maid older |
| **Promise** (evaera) | Async | Promise/A+-style async with cancellation | Long-standing standard (*no recent status checked*) |
| **ProfileStore** (loleris) | Data | Session-locked player data | Successor to ProfileService — see [[DataStores, Session Locking and ProfileStore]] |
| **ReplicaService** (loleris) | State replication | Server → client replicated tables | Older; check maintenance (**unverified**) |
| **Lapis** | Data | Alternative session-locked DataStore library with schema validation | Community; **unverified** status |
| **Fusion** (elttob) | UI | Reactive UI: scopes, `Value`, `Computed`, `Observer`, `New`, `Children`, `Tween`, `Spring` | 0.3 docs live at elttob.uk/Fusion/0.3 |
| **React-Lua** (Roblox/jsdotlua) | UI | Port of React; hooks, components | Maintained by Roblox; most mature, best documented |
| **Vide** (centau) | UI | Solid-inspired reactive UI, fully typecheckable, JSX via roblox-ts | Active; no tagged releases on fork page |
| **Charm** (littensy) | State | Reactive atoms/signals with effects; `react-charm` bindings | Active (npm `@rbxts/charm`, Wally) |
| **jecs** (Ukendio) | ECS | Very fast ECS with entity relationships, typed API | Active |
| **Matter** | ECS | Older ECS with debugger | Community maintained (`matter-ecs`) |
| **Blink** (1Axen) | Networking | IDL compiler → generated buffer-serialised remotes with receive-side validation | Active (0.18.x on DevForum); author claims big bandwidth savings |
| **ByteNet** (ffrostflame) | Networking | Buffer serialisation over one reliable + one unreliable remote | Works; packet-ID overhead can cost more for rare events |
| Zap, Packet, NetRay | Networking | Alternatives (Zap is also an IDL; NetRay is Blink-syntax compatible) | Varies |
| **Iris** | Debug UI | Immediate-mode debug windows (Dear ImGui style) | Community; **unverified** status |
| **UI Labs** / Hoarcekat | UI tooling | Storybook-style previews of UI components in Studio | UI Labs active (npm `@rbxts/ui-labs` 2.4.x seen) |
| **Cmdr** | Admin | Typed command console for admins/devs | Long-standing; **unverified** status |
| **TopbarPlus** | UI | Custom icons in the Roblox top bar | Long-standing; check compatibility with current top bar (**unverified**) |
| Spring / Flipper | Animation | Spring physics for UI motion | Many forks; Fusion has built-in `Spring` |

## Picking a stack (solo / small team, 2026)

- **No framework** or a hand-rolled services/controllers loader (RbxUtil `Loader`) — the common "life after Knit" answer.
- **Trove** for cleanup, **Signal** for custom events, **Promise** only if you like the style (`task` + `pcall` is often enough).
- **ProfileStore** for player data.
- **UI**: React-Lua if you know React or want the biggest docs base; Fusion or Vide for lighter, Luau-native reactive code — details in [[UI Development]].
- **Networking**: plain RemoteEvents until profiling shows bandwidth is a problem; then Blink (schema + codegen) is the most "complete" option. See [[Remotes and Networking Patterns]].

## Decision guide

| If… | Use |
|---|---|
| Simulator with ~10 menus, solo dev | Plain Instances + small tween helper, or Fusion |
| Many screens, shared components, team used to React | React-Lua (+ UI Labs stories) |
| You want typed, minimal reactive UI and use roblox-ts | Vide |
| Global client state (inventory, settings) feeding UI | Charm atoms (or a Signal-backed store) |
| 1,000s of simulated entities (bullets, units, crops) | jecs |
| Existing Knit project that works | Keep it; it's stable. Migrate only if you're rewriting anyway |
| Bandwidth-heavy shooter | Blink or Zap |

## Usage sketches

All examples: Not run — check before use. APIs change between versions; read each library's docs for the version you install.

### Trove in practice

```lua
--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Trove = require(ReplicatedStorage.Packages.Trove)

local function onCharacter(character: Model)
	local trove = Trove.new()
	trove:Connect(RunService.Heartbeat, function(_dt: number)
		-- per-frame work
	end)
	local highlight = trove:Add(Instance.new("Highlight"))
	highlight.Parent = character
	trove:AttachToInstance(character) -- cleans when character is destroyed
end
```

### Signal (RbxUtil)

```lua
--!strict
local Signal = require(game:GetService("ReplicatedStorage").Packages.Signal)

local coinsChanged = Signal.new()
local conn = coinsChanged:Connect(function(newValue: number)
	print("coins", newValue)
end)
coinsChanged:Fire(100)
conn:Disconnect()
```

### Component (RbxUtil) — behaviour bound to CollectionService tags

```lua
--!strict
local Component = require(game:GetService("ReplicatedStorage").Packages.Component)

local Spinner = Component.new({ Tag = "Spinner" })

function Spinner:HeartbeatUpdate(dt: number)
	local part = self.Instance :: BasePart
	part.CFrame *= CFrame.Angles(0, dt, 0)
end

return Spinner
```

Tag a part `Spinner` in Studio and it spins; the component starts/stops automatically as tagged instances appear, disappear or stream in/out.

### Promise

```lua
--!strict
local Promise = require(game:GetService("ReplicatedStorage").Packages.Promise)
local MarketplaceService = game:GetService("MarketplaceService")

local function getInfo(id: number)
	return Promise.new(function(resolve, reject)
		local ok, info = pcall(function()
			return MarketplaceService:GetProductInfoAsync(id, Enum.InfoType.Product)
		end)
		if ok then resolve(info) else reject(info) end
	end)
end

getInfo(0) -- YOUR_PRODUCT_ID
	:timeout(5)
	:andThen(function(info) print(info.Name) end)
	:catch(warn)
```

### Fusion 0.3

```lua
--!strict
local Fusion = require(game:GetService("ReplicatedStorage").Packages.Fusion)
local scoped, peek = Fusion.scoped, Fusion.peek

local scope = scoped(Fusion)
local coins = scope:Value(0)

local label = scope:New "TextLabel" {
	Size = UDim2.fromScale(0.2, 0.06),
	Text = scope:Computed(function(use)
		return `Coins: {use(coins)}`
	end),
}

coins:set(peek(coins) + 10) -- label updates
-- later: scope:doCleanup()
```

### React-Lua

```lua
--!strict
local Packages = game:GetService("ReplicatedStorage").Packages
local React = require(Packages.React)
local ReactRoblox = require(Packages.ReactRoblox)

local function Counter()
	local count, setCount = React.useState(0)
	return React.createElement("TextButton", {
		Size = UDim2.fromOffset(200, 50),
		Text = `Clicks: {count}`,
		[React.Event.Activated] = function()
			setCount(count + 1)
		end,
	})
end

local screenGui = Instance.new("ScreenGui")
screenGui.Parent = game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")
local root = ReactRoblox.createRoot(screenGui)
root:render(React.createElement(Counter))
```

### Charm

```lua
--!strict
local Charm = require(game:GetService("ReplicatedStorage").Packages.Charm)

local coins = Charm.atom(0)
local doubled = Charm.computed(function()
	return coins() * 2
end)
Charm.effect(function()
	print("doubled:", doubled())
end)
coins(5) -- prints "doubled: 10"
```

### jecs

```lua
--!strict
local jecs = require(game:GetService("ReplicatedStorage").Packages.jecs)

local world = jecs.World.new() -- newer versions: jecs.world()
local Position = world:component() :: jecs.Entity<Vector3>
local Velocity = world:component() :: jecs.Entity<Vector3>

local e = world:entity()
world:set(e, Position, Vector3.zero)
world:set(e, Velocity, Vector3.new(1, 0, 0))

local function step(dt: number)
	for id, pos, vel in world:query(Position, Velocity) do
		world:set(id, Position, pos + vel * dt)
	end
end
```

## Blink in one paragraph
You write a `.blink` schema declaring events/functions and their typed payloads; the CLI generates client and server Luau modules that pack data into buffers and validate incoming data. Example schema in [[Remotes and Networking Patterns]] (syntax approximate — see the Blink site).

## Judging a library

| Check | Good sign |
|---|---|
| Last commit / release | Within ~6 months, or "done" and stable with few open bugs |
| Typed | Ships `--!strict` / exported types; works with the new solver |
| Install | On Wally (or npm for roblox-ts) |
| Docs | Has a docs site or thorough README with examples |
| Licence | MIT/MPL/Apache — read it before selling a game kit |
| Size | Small and focused beats framework-everything |
| Exit cost | Can you remove it later without rewriting the game? |

## Archived, replaced and legacy (what old tutorials still mention)

| Old thing | Status | Use instead |
|---|---|---|
| Knit | Archived 31 Jul 2024 | Hand-rolled loader (Worked example) or RbxUtil `Loader` |
| Roact (Roblox) | Archived; Roblox moved to React-Lua | React-Lua |
| TestEZ (Roblox) | Archived | Jest Lua (jsdotlua) — see [[Studio Workflow, Tooling and Testing]] |
| Red (red-blox networking) | Archived | Zap (same organisation, IDL) or Blink |
| Rodux | Old Redux port; still works | Charm, or React-Lua state + a store module |
| ProfileService | Superseded by ProfileStore | ProfileStore ([[DataStores, Session Locking and ProfileStore]]) |
| DataStore2 | Legacy; no session locking | ProfileStore |
| Aero Game Framework | Predecessor of Knit; long dead | Plain modules |
| `BodyVelocity`-based spring modules | Use legacy movers | Constraint movers or Fusion `Spring` |

Status of Knit, Roact, Red and TestEZ as archived matches [[Reference Repos - Roblox and Luau]]. Archived code still runs — the risk is no fixes when Roblox changes an API, and no new-solver typing work.

## Tooling that comes with the libraries

| Tool | Role | Notes |
|---|---|---|
| **Rojo** | Sync files ↔ Studio | 7.x; the base of every file-first workflow ([[Template - Roblox Rojo Project]]) |
| **Wally** | Package manager | `wally.toml`; `wally install` puts packages in `Packages/` and `ServerPackages/` |
| **pesde** | Newer Luau package manager (also handles Lune/standalone Luau) | Growing; **unverified** how much of the Roblox ecosystem publishes there |
| **Rokit** / Aftman / Foreman | Toolchain managers that pin Rojo/Wally/StyLua/Selene versions | Rokit is the current choice; Aftman/Foreman older |
| **Lune** | Standalone Luau runtime | Run pure modules and scripts outside Studio (tests, build steps) |
| **wally-package-types** | Re-exports types through Wally's generated link files | Needed for strict typing of Wally packages in luau-lsp |
| **StyLua / Selene** | Formatter / linter | Run in CI |

## Worked example

Wiring the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] with **no framework**: a typed loader with explicit start order and error isolation, a per-player cleanup object built on Trove, and the same service written "the Knit way" for comparison, so an AI migrating an old project knows what maps to what. The services themselves (`PlayerDataService`, `ClickService`, `UpgradeService`, `EggService`, `PetService`) stay exactly as in the walkthrough; their remotes stay validated and rate-limited.

### Step 1 — Declare dependencies with Wally

Not run — check before use. (Package versions are examples — run `wally search` or check each repo for the current one.)

```toml
# wally.toml
[package]
name = "yourname/simulator"
version = "0.1.0"
registry = "https://github.com/UpliftGames/wally-index"
realm = "shared"

[dependencies]
Trove = "sleitnick/trove@1.8.0"
Signal = "sleitnick/signal@2.0.3"

[server-dependencies]
ProfileStore = "lm-loleris/profilestore@1.0.3"
```

`wally install` then maps `Packages/` to `ReplicatedStorage.Packages` and `ServerPackages/` to `ServerScriptService.Packages` through `default.project.json`. The ProfileStore package name and version are **unverified** — confirm on the ProfileStore DevForum thread.

### Step 2 — A typed loader with explicit order and isolation

Explicit order beats "require everything in the folder" once services depend on each other: data must load before anything reads it.

Not run — check before use.

```lua
--!strict
-- server/init.server.luau
local Services = script.Services

export type Service = {
	Init: ((self: any) -> ())?,
	Start: ((self: any) -> ())?,
}

-- Order matters: dependencies first.
local ORDER = {
	"PlayerDataService",
	"ReplicationService",
	"ClickService",
	"UpgradeService",
	"EggService",
	"PetService",
	"OrbService",
}

local loaded: { { name: string, service: Service } } = {}

for _, name in ORDER do
	local module = Services:FindFirstChild(name)
	if module and module:IsA("ModuleScript") then
		local ok, result = pcall(require, module)
		if ok then
			table.insert(loaded, { name = name, service = result :: any })
		else
			warn(`[Loader] {name} failed to load: {result}`)
		end
	else
		warn(`[Loader] {name} not found`)
	end
end

-- Init: synchronous, must not yield. One bad service doesn't stop the rest.
for _, entry in loaded do
	local init = entry.service.Init
	if init then
		local ok, err = pcall(init, entry.service)
		if not ok then
			warn(`[Loader] {entry.name}:Init errored: {err}`)
		end
	end
end

-- Start: may yield, so each gets its own thread.
for _, entry in loaded do
	local start = entry.service.Start
	if start then
		task.spawn(function()
			local ok, err = xpcall(start, debug.traceback, entry.service)
			if not ok then
				warn(`[Loader] {entry.name}:Start errored: {err}`)
			end
		end)
	end
end
```

Should a failed data service stop the game? Yes — in production, if `PlayerDataService` fails to load, kick joining players with a message rather than letting them play unsaved. Add `if name == "PlayerDataService" and not ok then error(...) end` if you want that hard stop.

### Step 3 — Per-player cleanup with Trove

Every service that keeps per-player state or connections registers it on a session object, cleaned once on leave.

Not run — check before use.

```lua
--!strict
-- server/Services/SessionService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Trove = require(ReplicatedStorage.Packages.Trove)

type Trove = typeof(Trove.new())

local sessions: { [Player]: Trove } = {}

local SessionService = {}

-- Returns the player's trove; anything added is cleaned when they leave.
function SessionService.trove(player: Player): Trove?
	return sessions[player]
end

function SessionService:Start()
	local function add(player: Player)
		if not sessions[player] then
			sessions[player] = Trove.new()
		end
	end
	for _, p in Players:GetPlayers() do
		add(p)
	end
	Players.PlayerAdded:Connect(add)
	Players.PlayerRemoving:Connect(function(player: Player)
		local trove = sessions[player]
		sessions[player] = nil
		if trove then
			trove:Clean() -- disconnects, destroys, runs cleanup functions
		end
	end)
end

return SessionService
```

Usage inside another service: `local trove = SessionService.trove(player); if trove then trove:Connect(player.CharacterAdded, onCharacter) end`, or `trove:Add(function() lastPunch[player] = nil end)`. Put `SessionService` first in `ORDER`.

### Step 4 — The same service the Knit way (for migrations)

If you inherit a Knit game, this is what `ClickService` looks like there, and how it maps.

Not run — check before use.

```lua
--!strict
-- Knit version (archived framework) — for reading old code, not for new projects
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Knit = require(ReplicatedStorage.Packages.Knit)

local ClickService = Knit.CreateService({
	Name = "ClickService",
	Client = {}, -- Knit creates remotes for functions/signals placed here
})

function ClickService.Client:Click(player: Player)
	-- Still needs a rate limit; Knit does not add one.
	return self.Server:_click(player)
end

function ClickService:KnitInit() end   -- ≈ Init
function ClickService:KnitStart() end  -- ≈ Start

return ClickService
```

| Knit | Framework-free equivalent |
|---|---|
| `Knit.CreateService({ Name, Client })` | A ModuleScript in `Services/` returning a table |
| `KnitInit` / `KnitStart` | `Init` / `Start` called by the loader |
| `Client` table methods (auto RemoteFunctions) | `Remotes.func(name)` + `Guard` + `RateLimit` |
| `Client` signals (`Knit.CreateSignal()`) | `Remotes.event(name)` |
| `Knit.GetService("X")` | `require(script.Parent.X)` |
| `Knit.Start():andThen(...)` (Promise) | The loader script finishing; a `Ready` BindableEvent if something must wait |

Migration path: keep Knit running, move one service at a time to a plain module that the Knit service forwards to, then delete the Knit wrapper. Client calls change from `ClickService:Click()` to `Remotes.event("Click"):FireServer()`.

### Step 5 — Check it

1. Play solo: output shows no `[Loader]` warnings; all services start.
2. Temporarily add `error("x")` to `OrbService:Init` → a warning, and clicks/upgrades still work.
3. Join and leave with 2 test clients; confirm per-player tables are empty afterwards (print `next(sessions)` from the server command bar).
4. `rojo sourcemap` + luau-lsp: Trove and Signal types resolve (needs wally-package-types if they show as `any`).

## What great looks like (a healthy dependency set)

| Area | Quality bar |
|---|---|
| Count | Fewer than ~8 runtime packages for a typical game; each one solves a pain you actually had |
| Pinning | Exact versions in `wally.toml`; `wally.lock` committed; upgrades done on purpose in their own PR |
| Types | Every package resolves to real types in luau-lsp (wally-package-types where needed); no `any` leaking from a package into game code |
| Boundaries | Game code depends on **your** small wrapper for anything you may swap (UI library, networking, data); swapping touches one folder |
| Security | Networking libraries never replace server validation; data libraries never bypass your migration/receipt rules |
| Licences | A `THIRD_PARTY_NOTICES` file lists each package and licence if you sell or share the project |
| Status | Each package checked against the Judging table at least every 6 months; archived packages have a replacement plan |

## Code: a dependency-free typed Signal

Small enough to own instead of adding a package. Handlers run in their own threads so one error doesn't stop the others.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Signal.luau
export type Connection = { Disconnect: (self: Connection) -> (), Connected: boolean }
export type Signal<T...> = {
	Connect: (self: Signal<T...>, fn: (T...) -> ()) -> Connection,
	Once: (self: Signal<T...>, fn: (T...) -> ()) -> Connection,
	Fire: (self: Signal<T...>, T...) -> (),
	Wait: (self: Signal<T...>) -> T...,
	DisconnectAll: (self: Signal<T...>) -> (),
}

local Signal = {}

function Signal.new<T...>(): Signal<T...>
	local handlers: { [Connection]: (T...) -> () } = {}
	local self = {} :: Signal<T...>

	function self:Connect(fn: (T...) -> ()): Connection
		local conn = { Connected = true } :: Connection
		function conn:Disconnect()
			if self.Connected then
				self.Connected = false
				handlers[self] = nil
			end
		end
		handlers[conn] = fn
		return conn
	end

	function self:Once(fn: (T...) -> ()): Connection
		local conn: Connection
		conn = self:Connect(function(...: T...)
			conn:Disconnect()
			fn(...)
		end)
		return conn
	end

	function self:Fire(...: T...)
		for conn, fn in handlers do
			if conn.Connected then
				task.spawn(fn, ...)
			end
		end
	end

	function self:Wait(): T...
		local thread = coroutine.running()
		self:Once(function(...: T...)
			task.spawn(thread, ...)
		end)
		return coroutine.yield()
	end

	function self:DisconnectAll()
		for conn in handlers do
			conn.Connected = false
		end
		table.clear(handlers)
	end

	return self
end

return Signal
```

Usage: `local coinsChanged: Signal.Signal<number> = Signal.new()`. Generic type packs in method tables can trip either type solver; if strict mode complains, specialise per use (`Signal<number>`) or use RbxUtil Signal.

## Code: a tiny client store (instead of Rodux/Charm for small games)

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Store.luau — one table of client state + change events per key
local Signal = require(script.Parent.Signal)

export type State = { Coins: number, Gems: number, Pets: { string }, Settings: { Music: boolean } }

local state: State = { Coins = 0, Gems = 0, Pets = {}, Settings = { Music = true } }
local changed: { [string]: Signal.Signal<any> } = {}

local Store = {}

function Store.get(): State
	return state
end

function Store.set(key: string, value: any)
	(state :: any)[key] = value
	local sig = changed[key]
	if sig then
		sig:Fire(value)
	end
end

function Store.onChanged(key: string, fn: (any) -> ()): Signal.Connection
	local sig = changed[key]
	if not sig then
		sig = Signal.new()
		changed[key] = sig
	end
	fn((state :: any)[key]) -- fire once with the current value
	return sig:Connect(fn)
end

return Store
```

The server pushes snapshots and deltas ([[Remotes and Networking Patterns]]); a client controller calls `Store.set`. UI binds with `Store.onChanged("Coins", ...)`. When the app grows past a few dozen keys or needs derived values, switch to Charm.

## Decision guide: own it or adopt it

| Situation | Choice |
|---|---|
| Under ~100 lines and on a hot path (Signal, cleanup, rate limiter) | Own it; fewer moving parts |
| Hard, subtle and security/data-critical (session locking, IDL networking) | Adopt the well-tested library (ProfileStore, Blink/Zap) |
| UI framework | Adopt one (React-Lua, Fusion or Vide); don't write your own reactive system |
| Library archived but working | Keep for now; wrap it so replacing it touches one module |
| Library has no types | Add a typed wrapper module or pick another |

## Second worked example: a roblox-ts project (TypeScript)

Teams coming from web development sometimes use **roblox-ts** (TypeScript compiled to Luau). The library picture is the same, installed from npm under `@rbxts/`.

1. `npm init roblox-ts` (choose "game"), then `npm i @rbxts/react @rbxts/react-roblox @rbxts/charm @rbxts/services` — package names as commonly used; **check** each on npm.
2. State with Charm, UI with React (or Vide), data on the server with a ProfileStore typing package or your own wrapper.
3. Same rules as Luau: remotes validated on the server, no trust in client values ([[Client-Server Architecture and Remote Security]]).

Not run — check before use.

```tsx
// src/client/ui/Coins.tsx
import React from "@rbxts/react";
import { atom } from "@rbxts/charm";
import { useAtom } from "@rbxts/react-charm";

export const coinsAtom = atom(0);

export function Coins() {
  const coins = useAtom(coinsAtom);
  return (
    <textlabel
      Size={UDim2.fromScale(0.2, 0.06)}
      BackgroundTransparency={1}
      Text={`Coins: ${coins}`}
      TextScaled
    />
  );
}
```

Trade-offs: TypeScript tooling and React familiarity vs. a compile step, a smaller pool of Roblox examples, and extra care with Roblox-specific types. For web-style React patterns see [[Sleek Game and Roblox UI References]] and [[UI Development]].

## Common AI mistakes
- **Starting new projects on Knit, Roact, Rodux or DataStore2** because old tutorials use them.
- **Inventing package names or versions** in `wally.toml`. Look them up (`wally search`, the repo's README) and pin exact versions.
- **Assuming a networking library validates game rules.** It validates types at most; business rules stay in your handlers.
- **Mixing UI libraries** (React-Lua for one menu, Fusion for another).
- **Leaving packages untyped** so `any` spreads through strict code.
- **Using `jecs` for a simple pet list** or Promise chains for one `pcall`.

## Pitfalls
- **Adopting a framework before writing the game** → you fight the framework. Start plain; add libraries when a pain appears.
- **Mixing two UI libraries** in one project → twice the concepts; pick one.
- **Copying modules by hand instead of Wally** → no updates, version drift.
- **Treating buffer networking as security** → validate anyway ([[Client-Server Architecture and Remote Security]]).
- **Old tutorials using Knit/ProfileService/DataStore2** → still teach good ideas, but use the successors.
- **Assuming a framework secures remotes** → Knit's `Client` methods, Comm and TypedRemote create remotes; none of them validate business rules or rate-limit for you.
- **Requiring every module in a folder in arbitrary order** → intermittent "service used before ready" bugs. Use an explicit order list.
- **Pinning `*` or no version in `wally.toml`** → a breaking major update lands silently. Pin exact versions and update on purpose ([[Dependency and Supply-Chain Hygiene]]).

## Quick reference

| Need | Pick (2026) |
|---|---|
| Service/controller structure | Hand-rolled loader (no framework) |
| Cleanup | Trove (or Janitor) |
| Custom events | RbxUtil Signal (or the typed Signal in [[Luau Strict Typing and the New Type Solver]]) |
| Player data | ProfileStore |
| UI | React-Lua, Fusion 0.3 or Vide — one per project |
| Client state | Charm |
| ECS | jecs |
| Buffer networking | Blink or Zap |
| Tag-driven behaviour | RbxUtil Component, or `CollectionService` directly |
| Tests | Jest Lua, Lune for pure modules |

## FAQ

**Q: Should a new 2026 game use Knit?**
No. It is archived (read-only since 31 Jul 2024) and adds little over a 40-line loader. Keep an existing Knit game running if it works; don't start new ones on it.

**Q: Is any framework actively recommended instead?**
The common answer on the DevForum is no framework: modules plus a loader. Knit-like community frameworks exist (OwlKnit and others) but their long-term maintenance is **unverified** — the Judging table applies.

**Q: React-Lua, Fusion or Vide for a simulator?**
For ~10 menus solo, plain Instances or Fusion is enough. Choose React-Lua if you know React or plan many shared components; Vide if you want minimal, fully typed reactive code. Details in [[UI Development]].

**Q: Do I need Promise?**
Not usually. `task` + `pcall` covers most async; Promise helps when you chain many async steps with timeouts and cancellation.

**Q: Is it safe to use archived libraries?**
They run, but get no fixes for engine changes or the new type solver. Fine for stable, small pieces; replace anything security- or data-critical (data stores, networking).

**Q: Can I sell a game kit that includes these libraries?**
Most are MIT or similar, which allows it with the licence notice kept. Read each licence before bundling ([[Dependency and Supply-Chain Hygiene]]).

**Q: Wally or pesde?**
Wally is still where most Roblox packages live in 2026; pesde is newer and also targets Lune/standalone Luau. Use Wally unless a package you need is only on pesde (**unverified** ecosystem split).

**Q: When is an ECS like jecs worth it?**
When you simulate thousands of similar things per frame (bullets, crops, units). For a simulator with one pet list per player, plain tables are simpler.

**Q: Should I write my own Signal or use a package?**
Either is fine. The dependency-free version above is ~60 lines; RbxUtil Signal is well tested. Pick one and use it everywhere.

**Q: Is roblox-ts a good idea?**
For teams who already know TypeScript and React, yes; for solo beginners, plain Luau has far more examples. Security rules are identical.

## Unverified / changes fast
- ProfileStore's official repo is MadStudioRoblox/ProfileStore (checked 2026-12-01); the Wally package name `lm-loleris/profilestore` was not confirmed on the Wally registry.
- roblox-ts package names (`@rbxts/react`, `@rbxts/react-charm`) — check npm.
- Maintenance status of ReplicaService, Lapis, Iris, Cmdr, TopbarPlus — **unverified**.
- jecs constructor name (`jecs.World.new()` vs `jecs.world()`) and Fusion/Charm minor API details — check the version you install.
- Latest versions of Fusion (0.3 assumed), jecs, Vide and Charm as of 2026-11 — a 2026-11-28 search found no release news; **unverified**.
- ProfileStore Wally package name/version, pesde adoption, Rokit as the default toolchain manager — **unverified**.
- Knit `Client` method signature in Step 4 is from memory of the archived API — **unverified**.

## Real-world references
- [[Reference Repos - Roblox and Luau]] — library repos and their archive status (Knit, Roact, Red, TestEZ archived)
- [[Template - Roblox Rojo Project]] — `default.project.json`, `wally.toml` and the loader in a working layout
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]] — Trove/Signal recipes, package require errors
- [[Official Documentation Directory]] — official Roblox and Luau doc links
- https://github.com/Sleitnick/RbxUtil — Trove, Signal, Component, Loader source
- https://github.com/1Axen/blink · https://github.com/red-blox/zap — IDL networking compilers
- https://github.com/UpliftGames/wally — Wally package manager

## Sources
- https://github.com/Sleitnick/Knit
- https://relatedrepos.com/gh/matter-ecs/matter
- https://devforum.roblox.com/t/life-after-knit-should-i-use-it-is-it-outdated-how-to-move-on/3605691
- https://devforum.roblox.com/t/owlknit-a-modern-and-knit-inspired-framework-v112/4761632
- https://github.com/Sleitnick/RbxUtil
- https://devforum.roblox.com/t/profilestore/3190543
- https://madstudioroblox.github.io/ProfileStore/api — ProfileStore API docs; repo MadStudioRoblox/ProfileStore; "not designed for leaderboards or global state" (search result, 2026-12-01)
- https://elttob.uk/Fusion/0.3/
- https://github.com/littensy/vide
- https://github.com/littensy/charm
- https://ukendio.github.io/jecs/learn/overview.html
- https://1axen.github.io/blink
- https://devforum.roblox.com/t/blink-an-idl-compiler-written-in-luau-for-roblox-buffer-networking-0185/2959671
- https://github.com/ffrostflame/bytenet
- https://devforum.roblox.com/t/netray-compile-idl-compiler-v011/4348861
- https://devforum.roblox.com/t/fusion-vs-react-lua-which-one-to-use-for-long-term-development/2781328
- https://cdn.jsdelivr.net/npm/@rbxts/ui-labs@2.4.2/src/Libraries/Janitor.d.ts
- https://github.com/devSparkle/Maid

## Related
- [[UI Development]] · [[Remotes and Networking Patterns]] · [[DataStores, Session Locking and ProfileStore]]
- [[Studio Workflow, Tooling and Testing]] · [[Client-Server Architecture and Remote Security]]
- [[Game Programming Patterns]] · [[Roblox Dev Tooling]]
- [[Dependency and Supply-Chain Hygiene]] · [[Free Models, Plugins and Backdoors - Staying Safe]] · [[Sleek Game and Roblox UI References]]
- [[Roblox Development MOC]]
