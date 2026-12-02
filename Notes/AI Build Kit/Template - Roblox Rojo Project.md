---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, luau, rojo, template, buildkit]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "A complete file-by-file Rojo project skeleton for a strict-Luau Roblox game: Rokit toolchain, Wally, selene, StyLua, luau-lsp, Server/Client/Shared layout, a typed Net module with validated and rate-limited remotes, a ProfileStore session-locked DataService, bootstrap scripts, one sample feature end to end, Lune tests and GitHub Actions CI."
use-when: ["starting a new Roblox game in VS Code with Git", "asking an AI to scaffold a Roblox project file by file", "adding validated, rate-limited remotes to a fresh project", "setting up session-locked player data from day one", "adding lint, format, type and test checks to a Roblox repo"]
stack: [roblox, luau, rojo, rokit, wally, selene, stylua, luau-lsp, lune, profilestore, github-actions]
level: intermediate
---

# Template - Roblox Rojo Project

> [!summary] TL;DR
> - **File-first**: Rojo syncs `src/` into Studio. Studio holds the world (parts, terrain, UI made in Studio); Git holds the code. Tools are pinned with **Rokit** (`rokit.toml`).
> - **Every file starts with `--!strict`**, `.luaurc` sets strict mode, and `luau-lsp analyze` runs in CI against a Rojo sourcemap.
> - **Remotes are defined once** in `Shared/Remotes.luau` through a typed `Net` module. Every client→server remote has a validator and a token-bucket rate limit; handlers receive typed, cleaned payloads. No `InvokeClient`, ever.
> - **Player data** goes through one `DataService` that wraps **ProfileStore** (session locking, auto-save, `Reconcile`, `AddUserId`). In Studio it uses `Store.Mock` by default, so play-testing never touches live saves.
> - **Bootstrap**: one `Main.server.luau` and one `Main.client.luau` require services/controllers statically, then call `init()` (wire up, no yielding) and `start()` (may yield).
> - The sample feature (gold orbs you collect for coins) touches every layer: config → pure maths (tested in Lune) → server service → remote → client HUD.

## Use this note when

- You are starting a new Roblox experience and want Git, packages, types and CI from the first commit.
- An AI agent needs an exact skeleton to recreate file by file before it writes the game itself.
- Read instead: [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] for a whole simulator built on this kind of layout; [[Remotes and Networking Patterns]] for request/response, state replication and Blink/Zap; [[DataStores, Session Locking and ProfileStore]] for quotas, migrations and receipts; [[Studio Workflow, Tooling and Testing]] for Studio-first workflows, Script Sync and the Studio MCP server; [[Luau Strict Typing and the New Type Solver]] for type details.

## Decision guide

| If… | Then… |
|---|---|
| Solo scripter, want Git + CI | Use this template as is |
| Builders work only in Studio | Keep Rojo for `src/` only; never map `Workspace` contents from files |
| You need server-only Wally packages | Add `[server-dependencies]` and the `ServerPackages` mapping (see How to extend) |
| Very high remote traffic (bullets, movement) | Keep this `Net` for UI/actions; move hot paths to Blink or Zap ([[Remotes and Networking Patterns]]) |
| You want a framework (Knit-style) | You don't need one; `init`/`start` services are enough for a solo dev ([[Frameworks and Libraries]]) |

## File tree

Not run — check before use.
```text
my-game/
├─ .github/
│  └─ workflows/
│     └─ ci.yml
├─ .vscode/
│  ├─ extensions.json
│  └─ settings.json
├─ scripts/
│  └─ setup.ps1
├─ src/
│  ├─ client/
│  │  ├─ Controllers/
│  │  │  └─ CoinController.luau
│  │  └─ Main.client.luau
│  ├─ server/
│  │  ├─ Services/
│  │  │  ├─ CoinService.luau
│  │  │  └─ DataService.luau
│  │  ├─ Vendor/
│  │  │  └─ ProfileStore.luau        (pasted from upstream, not written by you)
│  │  └─ Main.server.luau
│  └─ shared/
│     ├─ Config/
│     │  └─ Coins.luau
│     ├─ Net/
│     │  ├─ Guard.luau
│     │  ├─ RateLimiter.luau
│     │  └─ init.luau
│     ├─ Economy.luau
│     ├─ Remotes.luau
│     └─ Types.luau
├─ tests/
│  └─ economy.spec.luau
├─ .gitignore
├─ .luaurc
├─ default.project.json
├─ rokit.toml
├─ selene.toml
├─ stylua.toml
└─ wally.toml

Generated, git-ignored: Packages/, sourcemap.json, globalTypes.d.luau, build/
```

How Rojo maps it into Studio:

| Folder on disk | In Studio |
|---|---|
| `src/shared` | `ReplicatedStorage.Shared` |
| `Packages` (Wally) | `ReplicatedStorage.Packages` |
| `src/server` | `ServerScriptService.Server` |
| `src/client` | `StarterPlayer.StarterPlayerScripts.Client` |

`init.luau` turns its folder into a ModuleScript (so `Shared/Net` is a module with `Guard` and `RateLimiter` as children). `*.server.luau` → Script, `*.client.luau` → LocalScript, other `.luau` → ModuleScript.

## Toolchain and config files

### `rokit.toml`

Not run — check before use.
```toml
# Pinned tool versions. Get the newest with: rokit add <owner/repo>  (it rewrites this file)
# Versions below are examples; confirm each on its GitHub releases page.
[tools]
rojo = "rojo-rbx/rojo@7.7.0"
wally = "UpliftGames/wally@0.3.2"
wally-package-types = "JohnnyMorganz/wally-package-types@1.3.2"
selene = "Kampfkarren/selene@0.28.0"
stylua = "JohnnyMorganz/StyLua@2.1.0"
luau-lsp = "JohnnyMorganz/luau-lsp@1.50.0"
lune = "lune-org/lune@0.10.4"
```

### `wally.toml`

Not run — check before use.
```toml
[package]
name = "yourname/my-game"
version = "0.1.0"
registry = "https://github.com/UpliftGames/wally-index"
realm = "shared"

[dependencies]
# Shared packages land in Packages/ (ReplicatedStorage.Packages)
Signal = "sleitnick/signal@2.0.3"

# [server-dependencies]
# Server-only packages land in ServerPackages/. Add the Rojo mapping when you add the first one.
```

### `default.project.json`

Not run — check before use.
```json
{
  "name": "MyGame",
  "servePort": 34872,
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "Shared": { "$path": "src/shared" },
      "Packages": { "$path": "Packages" }
    },
    "ServerScriptService": {
      "Server": { "$path": "src/server" }
    },
    "StarterPlayer": {
      "StarterPlayerScripts": {
        "Client": { "$path": "src/client" }
      }
    }
  }
}
```

### `.luaurc`

Not run — check before use.
```json
{
  "languageMode": "strict",
  "lint": { "*": true },
  "lintErrors": false
}
```

### `selene.toml`

Not run — check before use.
```toml
std = "roblox"

[lints]
# Luau type casts and generalised iteration are fine; keep the rest strict.
shadowing = "warn"
unused_variable = "warn"
```

### `stylua.toml`

Not run — check before use.
```toml
syntax = "Luau"
column_width = 120
line_endings = "Unix"
indent_type = "Tabs"
indent_width = 4
quote_style = "AutoPreferDouble"
call_parentheses = "Always"
```

### `.gitignore`

Not run — check before use.
```gitignore
# Wally output (re-created by `wally install`)
Packages/
ServerPackages/
DevPackages/

# Generated by Rojo / luau-lsp / CI
sourcemap.json
globalTypes.d.luau
build/

# Local place files (the place lives on Roblox; code lives here)
*.rbxl
*.rbxlx
*.rbxl.lock
*.rbxlx.lock

# OS / editor
.DS_Store
Thumbs.db
```

Commit `wally.lock` so every machine installs the same package versions.

### `.vscode/extensions.json`

Not run — check before use.
```json
{
  "recommendations": [
    "JohnnyMorganz.luau-lsp",
    "JohnnyMorganz.stylua",
    "Kampfkarren.selene-vscode",
    "evaera.vscode-rojo"
  ]
}
```

### `.vscode/settings.json`

Not run — check before use.
```json
{
  "luau-lsp.platform.type": "roblox",
  "luau-lsp.sourcemap.enabled": true,
  "luau-lsp.sourcemap.autogenerate": true,
  "luau-lsp.sourcemap.rojoProjectFile": "default.project.json",
  "luau-lsp.completion.imports.enabled": true,
  "luau-lsp.ignoreGlobs": ["**/Packages/**", "**/ServerPackages/**"],
  "[luau]": {
    "editor.defaultFormatter": "JohnnyMorganz.stylua",
    "editor.formatOnSave": true
  },
  "files.eol": "\n"
}
```

### `scripts/setup.ps1`

Not run — check before use.
```powershell
# One-time and after-pull setup on Windows. Run from the repo root: .\scripts\setup.ps1
$ErrorActionPreference = "Stop"

rokit install --no-trust-check
wally install

# Sourcemap first, then give Wally's thunk files real types for luau-lsp
rojo sourcemap default.project.json --output sourcemap.json
wally-package-types --sourcemap sourcemap.json Packages/

# Install / update the Rojo Studio plugin to match the CLI version
rojo plugin install

Write-Host "Setup done. Run 'rojo serve' and press Connect in the Rojo plugin in Studio."
```

## Shared code

### `src/shared/Types.luau`

Not run — check before use.
```lua
--!strict
-- Shared type definitions. Requiring this module gives you the types; the value is empty.

export type PlayerData = {
	schemaVersion: number,
	coins: number,
	totalCollected: number,
	settings: {
		musicOn: boolean,
	},
}

export type CollectRequest = {
	nodeId: number,
}

export type CollectReason = "no_node" | "no_character" | "too_far" | "cooldown" | "not_loaded"

export type CollectResult = {
	ok: boolean,
	amount: number,
	reason: CollectReason?,
}

export type Stats = {
	coins: number,
	totalCollected: number,
}

-- Every service and controller follows this shape.
-- init: create instances and connect signals, never yield.
-- start: begin work, may yield.
export type Lifecycle = {
	init: (() -> ())?,
	start: (() -> ())?,
}

return {}
```

### `src/shared/Config/Coins.luau`

Not run — check before use.
```lua
--!strict
-- Public tuning values. Safe for the client to read; the server is still the authority.
return table.freeze({
	NODE_COUNT = 8,
	NODE_RING_RADIUS = 40, -- studs from the world origin
	NODE_BASE_REWARD = 5,
	COLLECT_RANGE = 12, -- studs; server checks this, client only uses it for hints
	NODE_COOLDOWN = 3, -- seconds, per player per node
})
```

### `src/shared/Economy.luau`

Not run — check before use.
```lua
--!strict
-- Pure maths. No Roblox globals, so Lune can test it outside Studio.
local Economy = {}

-- +1% reward per 100 coins ever collected, capped at +100%.
function Economy.rewardFor(base: number, totalCollected: number): number
	local bonus = math.min(1, math.floor(totalCollected / 100) / 100)
	return math.floor(base * (1 + bonus))
end

function Economy.isOffCooldown(lastAt: number?, now: number, cooldown: number): boolean
	if lastAt == nil then
		return true
	end
	return now - lastAt >= cooldown
end

return Economy
```

### `src/shared/Net/Guard.luau`

Not run — check before use.
```lua
--!strict
-- Validators turn an untrusted `unknown` into a typed value, or reject it.
-- Every client-to-server payload passes through one of these on the server.
export type Validator<T> = (value: unknown) -> (boolean, T?)

local Guard = {}

function Guard.int(min: number, max: number): Validator<number>
	return function(v: unknown): (boolean, number?)
		if typeof(v) ~= "number" then
			return false, nil
		end
		local n = v :: number
		-- n ~= n catches NaN; range check catches inf
		if n ~= n or n % 1 ~= 0 or n < min or n > max then
			return false, nil
		end
		return true, n
	end
end

function Guard.number(min: number, max: number): Validator<number>
	return function(v: unknown): (boolean, number?)
		if typeof(v) ~= "number" then
			return false, nil
		end
		local n = v :: number
		if n ~= n or n < min or n > max then
			return false, nil
		end
		return true, n
	end
end

function Guard.string(maxLen: number, pattern: string?): Validator<string>
	return function(v: unknown): (boolean, string?)
		if typeof(v) ~= "string" then
			return false, nil
		end
		local s = v :: string
		if #s == 0 or #s > maxLen or utf8.len(s) == nil then
			return false, nil
		end
		if pattern ~= nil and string.match(s, pattern) == nil then
			return false, nil
		end
		return true, s
	end
end

Guard.boolean = function(v: unknown): (boolean, boolean?)
	if typeof(v) ~= "boolean" then
		return false, nil
	end
	return true, v :: boolean
end :: Validator<boolean>

function Guard.oneOf(options: { string }): Validator<string>
	local set: { [string]: true } = {}
	for _, option in options do
		set[option] = true
	end
	return function(v: unknown): (boolean, string?)
		if typeof(v) ~= "string" or set[v :: string] == nil then
			return false, nil
		end
		return true, v :: string
	end
end

function Guard.optional<T>(inner: Validator<T>): Validator<T?>
	return function(v: unknown): (boolean, T?)
		if v == nil then
			return true, nil
		end
		return inner(v)
	end
end

function Guard.array<T>(inner: Validator<T>, maxLen: number): Validator<{ T }>
	return function(v: unknown): (boolean, { T }?)
		if typeof(v) ~= "table" then
			return false, nil
		end
		local t = v :: { [unknown]: unknown }
		local count = 0
		for _ in t do
			count += 1
			if count > maxLen then
				return false, nil
			end
		end
		local out: { T } = {}
		for i = 1, count do
			local ok, item = inner(t[i])
			if not ok then
				return false, nil -- also fails on holes and non-integer keys
			end
			out[i] = item :: T
		end
		return true, out
	end
end

-- Exact-shape table: rejects unknown keys and rebuilds a clean table.
-- Cast the result to the payload type: Guard.shape({...}) :: Guard.Validator<MyType>
function Guard.shape(fields: { [string]: Validator<any> }): Validator<any>
	return function(v: unknown): (boolean, any)
		if typeof(v) ~= "table" then
			return false, nil
		end
		local t = v :: { [unknown]: unknown }
		for key in t do
			if typeof(key) ~= "string" or fields[key :: string] == nil then
				return false, nil
			end
		end
		local out: { [string]: any } = {}
		for key, validate in fields do
			local ok, value = validate(t[key])
			if not ok then
				return false, nil
			end
			out[key] = value
		end
		return true, out
	end
end

-- Accepts nil only. For remotes that carry no payload.
Guard.none = function(v: unknown): (boolean, nil)
	return v == nil, nil
end :: Validator<nil>

-- No checking. ONLY for server-to-client events (the client trusts the server).
Guard.unchecked = function(v: unknown): (boolean, any)
	return true, v
end :: Validator<any>

return Guard
```

### `src/shared/Net/RateLimiter.luau`

Not run — check before use.
```lua
--!strict
-- Token bucket per player. capacity = burst size, perSecond = refill rate.
local Players = game:GetService("Players")

export type Config = {
	capacity: number,
	perSecond: number,
}

type Bucket = {
	tokens: number,
	last: number,
}

local RateLimiter = {}

-- Returns allow(player) -> boolean. Buckets are dropped when the player leaves.
function RateLimiter.new(config: Config): (player: Player) -> boolean
	local buckets: { [Player]: Bucket } = {}

	Players.PlayerRemoving:Connect(function(player: Player)
		buckets[player] = nil
	end)

	return function(player: Player): boolean
		local now = os.clock()
		local bucket = buckets[player]
		if bucket == nil then
			bucket = { tokens = config.capacity, last = now }
			buckets[player] = bucket
		end
		local b = bucket :: Bucket
		b.tokens = math.min(config.capacity, b.tokens + (now - b.last) * config.perSecond)
		b.last = now
		if b.tokens < 1 then
			return false
		end
		b.tokens -= 1
		return true
	end
end

return RateLimiter
```

### `src/shared/Net/init.luau`

Not run — check before use.
```lua
--!strict
--[[
	Net: typed remotes with validation and rate limits.

	Rules:
	- Each remote carries ONE payload value (a table for several fields).
	- Client -> server: validator + rate limit run before your handler; handler errors are caught.
	- Server -> client: use Guard.unchecked; the type still flows to the client handler.
	- Functions are client -> server only. The server never calls InvokeClient.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")

local Guard = require(script.Guard)
local RateLimiter = require(script.RateLimiter)

export type Validator<T> = Guard.Validator<T>
export type RateConfig = RateLimiter.Config

export type Event<T> = {
	name: string,
	-- server side
	onServer: (handler: (player: Player, payload: T) -> ()) -> RBXScriptConnection,
	fireClient: (player: Player, payload: T) -> (),
	fireAllClients: (payload: T) -> (),
	-- client side
	fireServer: (payload: T) -> (),
	onClient: (handler: (payload: T) -> ()) -> RBXScriptConnection,
}

export type Func<T, R> = {
	name: string,
	onInvoke: (handler: (player: Player, payload: T) -> R) -> (), -- server side
	invoke: (payload: T) -> R, -- client side, yields
}

local IS_SERVER = RunService:IsServer()
local FOLDER_NAME = "Remotes"
local DEFAULT_RATE: RateConfig = { capacity = 10, perSecond = 5 }
local MAX_STRIKES = 25 -- invalid payloads before kick; a normal client never sends one

local strikes: { [Player]: number } = {}
if IS_SERVER then
	Players.PlayerRemoving:Connect(function(player: Player)
		strikes[player] = nil
	end)
end

local function strike(player: Player, name: string, reason: string)
	local count = (strikes[player] or 0) + 1
	strikes[player] = count
	if count == 1 or count % 10 == 0 then
		warn(`[Net] {name} rejected from {player.UserId}: {reason} (strike {count})`)
	end
	if count >= MAX_STRIKES then
		player:Kick("Unexpected network traffic.")
	end
end

local function getFolder(): Folder
	if IS_SERVER then
		local existing = ReplicatedStorage:FindFirstChild(FOLDER_NAME)
		if existing ~= nil then
			return existing :: Folder
		end
		local folder = Instance.new("Folder")
		folder.Name = FOLDER_NAME
		folder.Parent = ReplicatedStorage
		return folder
	end
	return ReplicatedStorage:WaitForChild(FOLDER_NAME) :: Folder
end

local function getInstance(name: string, className: string): Instance
	local folder = getFolder()
	if IS_SERVER then
		local existing = folder:FindFirstChild(name)
		if existing ~= nil then
			assert(existing.ClassName == className, `[Net] {name} already exists as {existing.ClassName}`)
			return existing
		end
		local inst = Instance.new(className :: any)
		inst.Name = name
		inst.Parent = folder
		return inst
	end
	return folder:WaitForChild(name)
end

local Net = {}

function Net.defineEvent<T>(name: string, validator: Validator<T>, rate: RateConfig?): Event<T>
	local cached: RemoteEvent? = nil
	local function remote(): RemoteEvent
		if cached == nil then
			cached = getInstance(name, "RemoteEvent") :: RemoteEvent
		end
		return cached :: RemoteEvent
	end
	if IS_SERVER then
		remote() -- create now so clients can WaitForChild it
	end

	local event = {}
	event.name = name

	function event.onServer(handler: (player: Player, payload: T) -> ()): RBXScriptConnection
		assert(IS_SERVER, `[Net] {name}.onServer is server-only`)
		local allow = RateLimiter.new(rate or DEFAULT_RATE)
		return remote().OnServerEvent:Connect(function(player: Player, payload: unknown, ...: unknown)
			if select("#", ...) > 0 then
				strike(player, name, "extra arguments")
				return
			end
			if not allow(player) then
				return -- silently drop; spam is not worth a log line each time
			end
			local ok, value = validator(payload)
			if not ok then
				strike(player, name, "invalid payload")
				return
			end
			local success, err = pcall(handler, player, value :: T)
			if not success then
				warn(`[Net] {name} handler error: {err}`)
			end
		end)
	end

	function event.fireClient(player: Player, payload: T)
		assert(IS_SERVER, `[Net] {name}.fireClient is server-only`)
		remote():FireClient(player, payload)
	end

	function event.fireAllClients(payload: T)
		assert(IS_SERVER, `[Net] {name}.fireAllClients is server-only`)
		remote():FireAllClients(payload)
	end

	function event.fireServer(payload: T)
		assert(not IS_SERVER, `[Net] {name}.fireServer is client-only`)
		remote():FireServer(payload)
	end

	function event.onClient(handler: (payload: T) -> ()): RBXScriptConnection
		assert(not IS_SERVER, `[Net] {name}.onClient is client-only`)
		return remote().OnClientEvent:Connect(handler)
	end

	return (event :: any) :: Event<T>
end

-- fallback is returned to the client when the call is rate-limited, invalid or errors.
function Net.defineFunction<T, R>(name: string, validator: Validator<T>, rate: RateConfig?, fallback: R): Func<T, R>
	local cached: RemoteFunction? = nil
	local function remote(): RemoteFunction
		if cached == nil then
			cached = getInstance(name, "RemoteFunction") :: RemoteFunction
		end
		return cached :: RemoteFunction
	end
	if IS_SERVER then
		remote()
	end

	local func = {}
	func.name = name

	function func.onInvoke(handler: (player: Player, payload: T) -> R)
		assert(IS_SERVER, `[Net] {name}.onInvoke is server-only`)
		local allow = RateLimiter.new(rate or DEFAULT_RATE)
		remote().OnServerInvoke = function(player: Player, payload: unknown): R
			if not allow(player) then
				return fallback
			end
			local ok, value = validator(payload)
			if not ok then
				strike(player, name, "invalid payload")
				return fallback
			end
			local success, result = pcall(handler, player, value :: T)
			if not success then
				warn(`[Net] {name} handler error: {result}`)
				return fallback
			end
			return result :: R
		end
	end

	function func.invoke(payload: T): R
		assert(not IS_SERVER, `[Net] {name}.invoke is client-only`)
		return remote():InvokeServer(payload)
	end

	return (func :: any) :: Func<T, R>
end

return Net
```

### `src/shared/Remotes.luau`

Not run — check before use.
```lua
--!strict
-- The ONLY place remotes are declared. Server and client both require this.
local Net = require(script.Parent.Net)
local Guard = require(script.Parent.Net.Guard)
local Types = require(script.Parent.Types)
local CoinConfig = require(script.Parent.Config.Coins)

return {
	-- client -> server: "collect this orb"
	CollectCoin = Net.defineEvent(
		"CollectCoin",
		Guard.shape({ nodeId = Guard.int(1, CoinConfig.NODE_COUNT) }) :: Net.Validator<Types.CollectRequest>,
		{ capacity = 6, perSecond = 3 }
	),

	-- server -> client: result for toasts
	CollectResult = Net.defineEvent("CollectResult", Guard.unchecked :: Net.Validator<Types.CollectResult>),

	-- client -> server request/response
	GetStats = Net.defineFunction(
		"GetStats",
		Guard.none,
		{ capacity = 3, perSecond = 0.5 },
		{ coins = 0, totalCollected = 0 } :: Types.Stats
	),
}
```

## Server code

### `src/server/Vendor/ProfileStore.luau`

ProfileStore is one ModuleScript (its README says so). Get it from the official source (Roblox Creator Store asset `109379033046155` or the `MadStudioRoblox/ProfileStore` GitHub repo), copy the module source into this file unchanged, and add `--!nocheck` as the first line if luau-lsp reports errors inside it. Do not edit it; update it by pasting a newer release. (A Wally package may exist; its name was not confirmed on 2026-11-28, so vendoring is the safe default.)

### `src/server/Services/DataService.luau`

Not run — check before use.
```lua
--!strict
-- Session-locked player data via ProfileStore. The ONLY module that touches player saves.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local ProfileStore = require(script.Parent.Parent.Vendor.ProfileStore) :: any -- untyped boundary
local Signal = require(ReplicatedStorage.Packages.Signal)
local Types = require(ReplicatedStorage.Shared.Types)

type PlayerData = Types.PlayerData

-- Only the parts of ProfileStore's Profile we use. Keeps the untyped boundary here.
type Profile = {
	Data: PlayerData,
	AddUserId: (self: Profile, userId: number) -> (),
	Reconcile: (self: Profile) -> (),
	EndSession: (self: Profile) -> (),
	OnSessionEnd: any,
}

local STORE_NAME = "PlayerData_v1"
local USE_MOCK_IN_STUDIO = true -- flip to false (and enable Studio API access) to test real saves
local SCHEMA_VERSION = 1

local TEMPLATE: PlayerData = {
	schemaVersion = SCHEMA_VERSION,
	coins = 0,
	totalCollected = 0,
	settings = {
		musicOn = true,
	},
}

-- Step N upgrades data from version N-1 to N. Never edit a step after it has shipped.
local MIGRATIONS: { [number]: (data: any) -> () } = {
	-- [2] = function(data) data.gems = 0 end,
}

local function migrate(data: any)
	local version = if typeof(data.schemaVersion) == "number" then data.schemaVersion else 1
	while version < SCHEMA_VERSION do
		version += 1
		local step = MIGRATIONS[version]
		if step ~= nil then
			step(data)
		end
		data.schemaVersion = version
	end
end

local store = ProfileStore.New(STORE_NAME, TEMPLATE)
if RunService:IsStudio() and USE_MOCK_IN_STUDIO then
	store = store.Mock -- in-memory, thrown away when the session ends
end

local profiles: { [Player]: Profile } = {}

local DataService = {}

-- Fires (player, data) once the profile is loaded and locked.
DataService.Loaded = Signal.new()

local function publishAttributes(player: Player, data: PlayerData)
	-- Attributes replicate to every client; only put public values here.
	player:SetAttribute("Coins", data.coins)
end

local function onPlayerAdded(player: Player)
	local result = store:StartSessionAsync(`Player_{player.UserId}`, {
		Cancel = function(): boolean
			return player.Parent ~= Players -- stop waiting if they left
		end,
	})
	if result == nil then
		player:Kick("Your data could not be loaded. Please rejoin.")
		return
	end
	local profile = result :: Profile

	profile:AddUserId(player.UserId) -- right-to-be-forgotten support
	profile:Reconcile() -- fill keys added to TEMPLATE since the last save
	migrate(profile.Data)

	profile.OnSessionEnd:Connect(function()
		profiles[player] = nil
		player:Kick("Your data was opened on another server. Please rejoin.")
	end)

	if player.Parent ~= Players then
		profile:EndSession() -- left while loading
		return
	end

	profiles[player] = profile
	publishAttributes(player, profile.Data)
	DataService.Loaded:Fire(player, profile.Data)
end

function DataService.isLoaded(player: Player): boolean
	return profiles[player] ~= nil
end

-- Read-only use. Do not keep the table; it is replaced on rejoin.
function DataService.get(player: Player): PlayerData?
	local profile = profiles[player]
	return if profile ~= nil then profile.Data else nil
end

-- All writes go through here so attributes stay in sync. Returns false if not loaded.
function DataService.update(player: Player, mutate: (data: PlayerData) -> ()): boolean
	local profile = profiles[player]
	if profile == nil then
		return false
	end
	mutate(profile.Data)
	publishAttributes(player, profile.Data)
	return true
end

function DataService.start()
	Players.PlayerAdded:Connect(onPlayerAdded)
	for _, player in Players:GetPlayers() do
		task.spawn(onPlayerAdded, player)
	end
	Players.PlayerRemoving:Connect(function(player: Player)
		local profile = profiles[player]
		if profile ~= nil then
			profile:EndSession() -- final save + release lock
		end
	end)
	-- ProfileStore handles BindToClose itself (it saves and releases sessions on shutdown).
end

return DataService
```

### `src/server/Services/CoinService.luau` (the sample feature, server half)

Not run — check before use.
```lua
--!strict
-- Gold orbs around the spawn. Walk near one, press E, get coins. Server checks everything.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local CoinConfig = require(ReplicatedStorage.Shared.Config.Coins)
local Economy = require(ReplicatedStorage.Shared.Economy)
local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Types = require(ReplicatedStorage.Shared.Types)
local DataService = require(script.Parent.DataService)

local nodes: { [number]: BasePart } = {}
local lastCollect: { [Player]: { [number]: number } } = {}

local function spawnNodes()
	local folder = Instance.new("Folder")
	folder.Name = "CoinNodes"
	for i = 1, CoinConfig.NODE_COUNT do
		local angle = (i / CoinConfig.NODE_COUNT) * math.pi * 2
		local part = Instance.new("Part")
		part.Name = `Node{i}`
		part.Shape = Enum.PartType.Ball
		part.Size = Vector3.new(3, 3, 3)
		part.Anchored = true
		part.CanCollide = false
		part.Material = Enum.Material.Neon
		part.Color = Color3.fromRGB(255, 200, 40)
		part.Position = Vector3.new(
			math.cos(angle) * CoinConfig.NODE_RING_RADIUS,
			4,
			math.sin(angle) * CoinConfig.NODE_RING_RADIUS
		)
		part:SetAttribute("NodeId", i)
		part.Parent = folder
		nodes[i] = part
	end
	folder.Parent = Workspace
end

local function reply(player: Player, result: Types.CollectResult)
	Remotes.CollectResult.fireClient(player, result)
end

local function handleCollect(player: Player, request: Types.CollectRequest)
	local node = nodes[request.nodeId]
	if node == nil then
		return reply(player, { ok = false, amount = 0, reason = "no_node" })
	end

	local character = player.Character
	local root = if character ~= nil then character:FindFirstChild("HumanoidRootPart") else nil
	if root == nil or not root:IsA("BasePart") then
		return reply(player, { ok = false, amount = 0, reason = "no_character" })
	end
	local distance = ((root :: BasePart).Position - node.Position).Magnitude
	if distance > CoinConfig.COLLECT_RANGE then
		return reply(player, { ok = false, amount = 0, reason = "too_far" })
	end

	local perNode = lastCollect[player]
	if perNode == nil then
		perNode = {}
		lastCollect[player] = perNode
	end
	local now = os.clock()
	if not Economy.isOffCooldown(perNode[request.nodeId], now, CoinConfig.NODE_COOLDOWN) then
		return reply(player, { ok = false, amount = 0, reason = "cooldown" })
	end

	local amount = 0
	local saved = DataService.update(player, function(data)
		amount = Economy.rewardFor(CoinConfig.NODE_BASE_REWARD, data.totalCollected)
		data.coins += amount
		data.totalCollected += amount
	end)
	if not saved then
		return reply(player, { ok = false, amount = 0, reason = "not_loaded" })
	end

	perNode[request.nodeId] = now
	reply(player, { ok = true, amount = amount })
end

local function addLeaderstats(player: Player, data: Types.PlayerData)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = data.coins
	coins.Parent = leaderstats
	leaderstats.Parent = player
	player:GetAttributeChangedSignal("Coins"):Connect(function()
		local value = player:GetAttribute("Coins")
		if typeof(value) == "number" then
			coins.Value = value
		end
	end)
end

local CoinService = {}

function CoinService.init()
	spawnNodes()
	Remotes.CollectCoin.onServer(handleCollect)
	Remotes.GetStats.onInvoke(function(player: Player, _payload: nil): Types.Stats
		local data = DataService.get(player)
		if data == nil then
			return { coins = 0, totalCollected = 0 }
		end
		return { coins = data.coins, totalCollected = data.totalCollected }
	end)
	DataService.Loaded:Connect(addLeaderstats)
	Players.PlayerRemoving:Connect(function(player: Player)
		lastCollect[player] = nil
	end)
end

return CoinService
```

### `src/server/Main.server.luau`

Not run — check before use.
```lua
--!strict
-- Server bootstrap. Static requires keep luau-lsp types working.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Types = require(ReplicatedStorage.Shared.Types)

local Services = script.Parent.Services
local DataService = require(Services.DataService)
local CoinService = require(Services.CoinService)

-- Order matters: dependencies first.
local ordered: { Types.Lifecycle } = {
	DataService :: any,
	CoinService :: any,
}

for _, service in ordered do
	if service.init ~= nil then
		service.init()
	end
end

for _, service in ordered do
	if service.start ~= nil then
		task.spawn(service.start)
	end
end

print("[Server] started")
```

## Client code

### `src/client/Controllers/CoinController.luau` (the sample feature, client half)

Not run — check before use.
```lua
--!strict
-- HUD coin counter + "collect nearest orb" action (E key, gamepad X, auto touch button).
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local CoinConfig = require(ReplicatedStorage.Shared.Config.Coins)
local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Types = require(ReplicatedStorage.Shared.Types)

local player = Players.LocalPlayer

local REASON_TEXT: { [Types.CollectReason]: string } = {
	no_node = "That orb is gone",
	no_character = "Respawning…",
	too_far = "Get closer to a gold orb",
	cooldown = "That orb is recharging",
	not_loaded = "Loading your data…",
}

local coinsLabel: TextLabel? = nil
local toastLabel: TextLabel? = nil
local toastToken = 0

local function buildGui()
	local gui = Instance.new("ScreenGui")
	gui.Name = "CoinHud"
	gui.ResetOnSpawn = false
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling

	local coins = Instance.new("TextLabel")
	coins.Name = "Coins"
	coins.AnchorPoint = Vector2.new(0.5, 0)
	coins.Position = UDim2.new(0.5, 0, 0, 12)
	coins.Size = UDim2.fromOffset(220, 44)
	coins.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
	coins.BackgroundTransparency = 0.2
	coins.TextColor3 = Color3.fromRGB(255, 210, 60)
	coins.Font = Enum.Font.GothamBold
	coins.TextScaled = true
	coins.Text = "Coins: 0"
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 10)
	corner.Parent = coins
	coins.Parent = gui

	local toast = Instance.new("TextLabel")
	toast.Name = "Toast"
	toast.AnchorPoint = Vector2.new(0.5, 0)
	toast.Position = UDim2.new(0.5, 0, 0, 62)
	toast.Size = UDim2.fromOffset(320, 30)
	toast.BackgroundTransparency = 1
	toast.TextColor3 = Color3.new(1, 1, 1)
	toast.TextStrokeTransparency = 0.4
	toast.Font = Enum.Font.GothamMedium
	toast.TextScaled = true
	toast.Text = "Walk to a gold orb and press E"
	toast.Parent = gui

	gui.Parent = player:WaitForChild("PlayerGui")
	coinsLabel = coins
	toastLabel = toast
end

local function showToast(text: string)
	local label = toastLabel
	if label == nil then
		return
	end
	toastToken += 1
	local myToken = toastToken
	label.Text = text
	label.Visible = true
	task.delay(1.5, function()
		if toastToken == myToken then
			label.Visible = false
		end
	end)
end

local function renderCoins()
	local value = player:GetAttribute("Coins")
	if coinsLabel ~= nil and typeof(value) == "number" then
		coinsLabel.Text = `Coins: {value}`
	end
end

local function nearestNodeId(): number?
	local character = player.Character
	local root = if character ~= nil then character:FindFirstChild("HumanoidRootPart") else nil
	if root == nil or not root:IsA("BasePart") then
		return nil
	end
	local folder = Workspace:FindFirstChild("CoinNodes")
	if folder == nil then
		return nil
	end
	local origin = (root :: BasePart).Position
	local bestId: number? = nil
	local bestDistance = CoinConfig.COLLECT_RANGE
	for _, node in folder:GetChildren() do
		if node:IsA("BasePart") then
			local distance = ((node :: BasePart).Position - origin).Magnitude
			local id = node:GetAttribute("NodeId")
			if distance <= bestDistance and typeof(id) == "number" then
				bestId = id
				bestDistance = distance
			end
		end
	end
	return bestId
end

local function onCollectAction(_name: string, state: Enum.UserInputState, _input: InputObject): Enum.ContextActionResult
	if state == Enum.UserInputState.Begin then
		local id = nearestNodeId()
		if id == nil then
			showToast(REASON_TEXT.too_far)
		else
			Remotes.CollectCoin.fireServer({ nodeId = id })
		end
	end
	return Enum.ContextActionResult.Sink
end

local CoinController = {}

function CoinController.init()
	buildGui()
	player:GetAttributeChangedSignal("Coins"):Connect(renderCoins)
	Remotes.CollectResult.onClient(function(result: Types.CollectResult)
		if result.ok then
			showToast(`+{result.amount} coins`)
		elseif result.reason ~= nil then
			showToast(REASON_TEXT[result.reason])
		end
	end)
end

function CoinController.start()
	renderCoins()
	ContextActionService:BindAction("CollectCoin", onCollectAction, true, Enum.KeyCode.E, Enum.KeyCode.ButtonX)
	ContextActionService:SetTitle("CollectCoin", "Collect")
end

return CoinController
```

### `src/client/Main.client.luau`

Not run — check before use.
```lua
--!strict
-- Client bootstrap.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Types = require(ReplicatedStorage.Shared.Types)

local Controllers = script.Parent.Controllers
local CoinController = require(Controllers.CoinController)

local ordered: { Types.Lifecycle } = {
	CoinController :: any,
}

for _, controller in ordered do
	if controller.init ~= nil then
		controller.init()
	end
end

for _, controller in ordered do
	if controller.start ~= nil then
		task.spawn(controller.start)
	end
end
```

## Tests

### `tests/economy.spec.luau` (Lune, runs outside Roblox)

Not run — check before use.
```lua
--!strict
local process = require("@lune/process")
local Economy = require("../src/shared/Economy")

local passed, failed = 0, 0

local function test(name: string, fn: () -> ())
	local ok, err = pcall(fn)
	if ok then
		passed += 1
		print(`PASS  {name}`)
	else
		failed += 1
		print(`FAIL  {name}: {err}`)
	end
end

local function eq(actual: any, expected: any)
	if actual ~= expected then
		error(`expected {expected}, got {actual}`, 2)
	end
end

test("base reward with no history", function()
	eq(Economy.rewardFor(5, 0), 5)
end)

test("bonus grows 1% per 100 collected", function()
	eq(Economy.rewardFor(100, 1000), 110)
end)

test("bonus caps at +100%", function()
	eq(Economy.rewardFor(5, 1e12), 10)
end)

test("first collect is always allowed", function()
	eq(Economy.isOffCooldown(nil, 10, 3), true)
end)

test("cooldown blocks early collect", function()
	eq(Economy.isOffCooldown(9, 10, 3), false)
	eq(Economy.isOffCooldown(7, 10, 3), true)
end)

print(`{passed} passed, {failed} failed`)
if failed > 0 then
	process.exit(1)
end
```

For tests that need Instances (services, remotes), use Jest Lua run inside Studio or Open Cloud Luau execution; see [[Testing Roblox Games]] and [[Studio Workflow, Tooling and Testing]].

## CI

### `.github/workflows/ci.yml`

Not run — check before use.
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - name: Install Rokit and pinned tools
        uses: CompeyDev/setup-rokit@v0.2.1

      - name: Install Wally packages
        run: wally install

      - name: Sourcemap and package types
        run: |
          rojo sourcemap default.project.json --output sourcemap.json
          wally-package-types --sourcemap sourcemap.json Packages/

      - name: Format check
        run: stylua --check src tests

      - name: Lint
        run: selene src

      - name: Type check
        run: |
          curl -sSfL -o globalTypes.d.luau https://raw.githubusercontent.com/JohnnyMorganz/luau-lsp/main/scripts/globalTypes.d.luau
          luau-lsp analyze --definitions=globalTypes.d.luau --base-luaurc=.luaurc --sourcemap=sourcemap.json --ignore="Packages/**" src

      - name: Unit tests (Lune)
        run: lune run tests/economy.spec

      - name: Build place
        run: rojo build default.project.json --output build/game.rbxl

      - uses: actions/upload-artifact@v4
        with:
          name: place
          path: build/game.rbxl
```

## Commands

### Create (Windows, once per machine)

Not run — check before use.
```powershell
# 1. Rokit: download rokit-<version>-windows-x86_64.zip from github.com/rojo-rbx/rokit/releases,
#    unzip, then in that folder:
.\rokit.exe self-install
# restart the terminal so rokit is on PATH

# 2. New repo
mkdir my-game; cd my-game; git init
rokit init
rokit add rojo-rbx/rojo
rokit add UpliftGames/wally
rokit add JohnnyMorganz/wally-package-types
rokit add Kampfkarren/selene
rokit add JohnnyMorganz/StyLua
rokit add JohnnyMorganz/luau-lsp
rokit add lune-org/lune
# 3. Create every file in this note, then:
.\scripts\setup.ps1
```

### Run (daily loop)

Not run — check before use.
```powershell
rojo serve                       # leave running
# Studio: open a Baseplate, Plugins tab → Rojo → Connect. Press Play.
# VS Code regenerates sourcemap.json on save (luau-lsp.sourcemap.autogenerate).
```

### Test and check locally (same as CI)

Not run — check before use.
```powershell
stylua src tests                 # format (CI uses --check)
selene src
lune run tests/economy.spec
rojo build default.project.json --output build/game.rbxl
```

### Ship

1. Studio: open the published place (or `build/game.rbxl` for a new one), connect Rojo so code matches `main`, then **File → Publish to Roblox**.
2. Before the first publish: Game Settings → Security → turn on **Enable Studio Access to API Services** only if you set `USE_MOCK_IN_STUDIO = false`; set age guidance/maturity questionnaire, icon and thumbnails.
3. Optional automated deploy: Open Cloud place publishing (`POST https://apis.roblox.com/universes/v1/{universeId}/places/{placeId}/versions?versionType=Published`, body = the `.rbxl`, header `x-api-key`). Store the key as a GitHub secret `ROBLOX_API_KEY`, never in the repo. Endpoint details are **unverified** for 2026-11; check the Open Cloud docs.
4. Tag the commit (`git tag v0.1.0`) so you know which code is live.

## How to extend

**Add a remote**
1. Add the payload type to `Types.luau`.
2. Add one line in `Remotes.luau` with a `Guard` validator and a rate (`{ capacity, perSecond }` sized for real play, e.g. 2× the fastest legit rate).
3. Server: call `Remotes.X.onServer(handler)` in a service's `init()`.
4. Client: call `Remotes.X.fireServer(payload)`; the type checker rejects wrong shapes.

**Add a service**
1. Create `src/server/Services/ThingService.luau` with `init`/`start`.
2. Require it in `Main.server.luau` and put it in `ordered` after the services it uses.

**Add a saved field**
1. Add it to `PlayerData` in `Types.luau` and to `TEMPLATE`. `Reconcile()` fills it for old saves.
2. If old saves need a computed value, bump `SCHEMA_VERSION` and add `MIGRATIONS[n]`.
3. Never rename or reuse a field name in a live game; add a new one and migrate.

**Add a server-only Wally package**
1. Add it under `[server-dependencies]` in `wally.toml`, run `wally install`.
2. Add `"ServerPackages": { "$path": "ServerPackages" }` under `ServerScriptService` in `default.project.json`.
3. Run `wally-package-types --sourcemap sourcemap.json ServerPackages/` (add this to `setup.ps1` and CI).

**Add a client controller**: same as a service, under `src/client/Controllers/`, required from `Main.client.luau`.

## Worked example

**Extend this template with a real feature: a coin shop, plus a Robux coin pack.** Players spend the coins they collect on permanent upgrades (**Speed Boots**: faster walking; **Lucky Charm**: bigger orb rewards), and can buy a coin pack with Robux through a developer product. It's the standard simulator loop — collect, upgrade, collect faster — and it touches every layer of the template: config, pure maths tested in Lune, a schema migration in `DataService`, a validated and rate-limited remote, a server service, and `ProcessReceipt` done safely. Rules for paid items and odds: [[Monetisation Policy, Safety and Age Rules]].

Files touched:

| File | Change |
|---|---|
| `src/shared/Config/Shop.luau` | new: items, prices, effects |
| `src/shared/Shop.luau` | new: pure price/effect maths |
| `src/shared/Types.luau` | `owned` and `purchases` in `PlayerData`; `BuyRequest`/`BuyResult` |
| `src/shared/Remotes.luau` | `BuyItem` function |
| `src/server/Services/DataService.luau` | `SCHEMA_VERSION = 2`, template + migration |
| `src/server/Services/ShopService.luau` | new: buy handler, apply effects, `ProcessReceipt` |
| `src/server/Services/CoinService.luau`, `Main.server.luau` | use Lucky Charm; register the service |
| `tests/shop.spec.luau` | new Lune tests |

**Step 1 — config and pure maths.** Prices rise ×1.5 per level, capped; the client may read this for the shop UI, but the server recomputes everything.

Not run — check before use.
```lua
--!strict
-- src/shared/Config/Shop.luau
return table.freeze({
	Items = table.freeze({
		SpeedBoots = table.freeze({ basePrice = 50, growth = 1.5, maxLevel = 5, perLevel = 2 }), -- +2 WalkSpeed per level
		LuckyCharm = table.freeze({ basePrice = 120, growth = 1.5, maxLevel = 5, perLevel = 0.1 }), -- +10% reward per level
	}),
	BASE_WALK_SPEED = 16,
	-- Developer products: create them in the Creator Dashboard, paste the IDs here.
	Products = table.freeze({
		[0] = { coins = 500 }, -- replace 0 with YOUR_PRODUCT_ID
	}),
})
```

Not run — check before use.
```lua
--!strict
-- src/shared/Shop.luau — no Roblox globals, so Lune can test it
local Shop = {}

export type ItemConfig = { basePrice: number, growth: number, maxLevel: number, perLevel: number }

-- Price to go from `level` to `level + 1`, or nil when maxed.
function Shop.priceFor(item: ItemConfig, level: number): number?
	if level >= item.maxLevel then
		return nil
	end
	return math.floor(item.basePrice * item.growth ^ level + 0.5)
end

function Shop.canAfford(item: ItemConfig, level: number, coins: number): boolean
	local price = Shop.priceFor(item, level)
	return price ~= nil and coins >= price
end

function Shop.walkSpeed(base: number, boots: ItemConfig, level: number): number
	return base + boots.perLevel * math.clamp(level, 0, boots.maxLevel)
end

function Shop.rewardMultiplier(charm: ItemConfig, level: number): number
	return 1 + charm.perLevel * math.clamp(level, 0, charm.maxLevel)
end

return Shop
```

**Step 2 — types, schema v2 and the remote.**

Not run — check before use.
```lua
-- Types.luau: extend PlayerData and add two types
export type PlayerData = {
	schemaVersion: number,
	coins: number,
	totalCollected: number,
	settings: { musicOn: boolean },
	owned: { [string]: number },   -- item id -> level
	purchases: { string },         -- last receipt PurchaseIds, newest last (idempotency)
}

export type ItemId = "SpeedBoots" | "LuckyCharm"
export type BuyRequest = { itemId: string }
export type BuyReason = "unknown_item" | "maxed" | "too_poor" | "not_loaded"
export type BuyResult = { ok: boolean, level: number, coins: number, reason: BuyReason? }

-- DataService.luau
--   local SCHEMA_VERSION = 2
--   TEMPLATE gains:  owned = {}, purchases = {},
--   MIGRATIONS[2] = function(data) data.owned = data.owned or {}; data.purchases = data.purchases or {} end
-- (Reconcile already fills missing keys from TEMPLATE; the explicit step documents the change
--  and is where a computed value would go.)

-- Remotes.luau: add
BuyItem = Net.defineFunction(
	"BuyItem",
	Guard.shape({ itemId = Guard.string(32, "^%a+$") }) :: Net.Validator<Types.BuyRequest>,
	{ capacity = 4, perSecond = 1 },
	{ ok = false, level = 0, coins = 0, reason = "not_loaded" } :: Types.BuyResult
),
```
A `RemoteFunction` is fine here because it is client → server only (the template never uses `InvokeClient`), and the fallback value covers rate limits and errors.

**Step 3 — the server service.** One function decides and writes inside `DataService.update`, so a purchase can't half-happen.

Not run — check before use.
```lua
--!strict
-- src/server/Services/ShopService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Shop = require(ReplicatedStorage.Shared.Shop)
local ShopConfig = require(ReplicatedStorage.Shared.Config.Shop)
local Types = require(ReplicatedStorage.Shared.Types)
local DataService = require(script.Parent.DataService)

local MAX_RECEIPTS_KEPT = 50

local function applyEffects(player: Player)
	local data = DataService.get(player)
	local humanoid = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if data == nil or humanoid == nil then
		return
	end
	humanoid.WalkSpeed = Shop.walkSpeed(ShopConfig.BASE_WALK_SPEED, ShopConfig.Items.SpeedBoots, data.owned.SpeedBoots or 0)
end

local function handleBuy(player: Player, request: Types.BuyRequest): Types.BuyResult
	local item = (ShopConfig.Items :: any)[request.itemId] :: Shop.ItemConfig?
	if item == nil then
		return { ok = false, level = 0, coins = 0, reason = "unknown_item" }
	end
	local result: Types.BuyResult = { ok = false, level = 0, coins = 0, reason = "not_loaded" }
	DataService.update(player, function(data)
		local level = data.owned[request.itemId] or 0
		local price = Shop.priceFor(item, level)
		result.level, result.coins = level, data.coins
		if price == nil then
			result.reason = "maxed"
		elseif data.coins < price then
			result.reason = "too_poor"
		else
			data.coins -= price
			data.owned[request.itemId] = level + 1
			result = { ok = true, level = level + 1, coins = data.coins }
		end
	end)
	if result.ok then
		applyEffects(player)
	end
	return result
end

-- Developer products. ProcessReceipt must be set exactly once per server, and it may be called
-- again for the same PurchaseId (retries, rejoin). Record the id INSIDE the player's data.
local function processReceipt(receipt: any): Enum.ProductPurchaseDecision
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	local product = (ShopConfig.Products :: any)[receipt.ProductId]
	if player == nil or product == nil or not DataService.isLoaded(player) then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- Roblox retries later
	end
	local granted = DataService.update(player, function(data)
		if table.find(data.purchases, receipt.PurchaseId) then
			return -- already granted on an earlier call
		end
		data.coins += product.coins
		table.insert(data.purchases, receipt.PurchaseId)
		if #data.purchases > MAX_RECEIPTS_KEPT then
			table.remove(data.purchases, 1)
		end
	end)
	return if granted then Enum.ProductPurchaseDecision.PurchaseGranted else Enum.ProductPurchaseDecision.NotProcessedYet
end

local ShopService = {}

function ShopService.init()
	Remotes.BuyItem.onInvoke(handleBuy)
	MarketplaceService.ProcessReceipt = processReceipt
	DataService.Loaded:Connect(function(player: Player)
		player.CharacterAdded:Connect(function()
			task.defer(applyEffects, player) -- after the Humanoid exists
		end)
		applyEffects(player)
	end)
end

return ShopService
```
In `Main.server.luau` add `ShopService` to `ordered` **after** `DataService` (and `CoinService`). In `CoinService.handleCollect`, multiply the reward: `amount = math.floor(Economy.rewardFor(...) * Shop.rewardMultiplier(ShopConfig.Items.LuckyCharm, data.owned.LuckyCharm or 0))`.

`PurchaseGranted` is returned once the coins are in the session-locked profile; ProfileStore saves it on its auto-save interval and on session end. That is the usual ProfileStore receipt pattern; if you need the save confirmed before granting, see the receipt section of [[DataStores, Session Locking and ProfileStore]] **(ProfileStore exact receipt helpers unverified)**.

**Step 4 — client.** A `ShopController` builds the UI (or wires a ScreenGui made in Studio), calls `Remotes.BuyItem.invoke({ itemId = "SpeedBoots" })`, and shows the result: "Bought! Level 2", "Not enough coins", "Maxed". Prices come from `Shop.priceFor` with the level from a `GetStats`-style call or attributes; the coin counter already updates through the `Coins` attribute. For the Robux pack call `MarketplaceService:PromptProductPurchase(Players.LocalPlayer, YOUR_PRODUCT_ID)`. UI style and phone layout: [[Performance, Streaming and Mobile]].

**Step 5 — tests.**

Not run — check before use.
```lua
--!strict
-- tests/shop.spec.luau (Lune)
local process = require("@lune/process")
local Shop = require("../src/shared/Shop")

local boots = { basePrice = 50, growth = 1.5, maxLevel = 5, perLevel = 2 }
local failed = 0
local function check(name: string, cond: boolean)
	print((if cond then "PASS  " else "FAIL  ") .. name)
	if not cond then
		failed += 1
	end
end

check("first level costs the base price", Shop.priceFor(boots, 0) == 50)
check("price grows 1.5x and rounds", Shop.priceFor(boots, 1) == 75 and Shop.priceFor(boots, 2) == 113)
check("maxed returns nil", Shop.priceFor(boots, 5) == nil)
check("can't afford with one coin short", not Shop.canAfford(boots, 0, 49))
check("walk speed is capped", Shop.walkSpeed(16, boots, 99) == 26)

if failed > 0 then
	process.exit(1)
end
```
Add `lune run tests/shop.spec.luau` next to the economy test in CI. In Studio (mock store on), test: buy until "too poor", rejoin and confirm levels persist only when the mock is off on a test place; fire `BuyItem` 20 times a second from the command bar and confirm the rate limit returns the fallback.

**Watch for:** never trust a price or level sent by the client (the request carries only `itemId`); paid random items (crates, eggs) must show odds and follow Roblox's policy; and players under 13 see restricted monetisation — check [[Monetisation Policy, Safety and Age Rules]] before launch.

## What great looks like
Added 2026-12-01.

- [ ] Every script `--!strict`; `luau-lsp` analysis and `selene` clean; StyLua formatting enforced in CI.
- [ ] Server-authoritative: the client only sends intent; the server validates type, range, rate and ownership for every remote ([[Cookbook - Luau and Roblox Recipes]]).
- [ ] Player data uses session locking, retries with backoff, autosave, `BindToClose` and a schema version; tested with a forced server shutdown.
- [ ] `ProcessReceipt` is idempotent (purchase id recorded before granting) and returns `PurchaseGranted` only after saving.
- [ ] Remotes are declared in one module; no `RemoteFunction` invoked server → client.
- [ ] Streaming enabled and code handles parts that are not loaded yet (`WaitForChild` with timeouts or `StreamingEnabled` patterns).
- [ ] UI scales on phone, tablet, PC and console; gamepad navigation works ([[Premium UI Polish Pass - Checklist per Platform]], Roblox section).
- [ ] Server heartbeat budget met with 30+ players in a test server; no per-frame allocations in hot loops.
- [ ] Monetisation follows current Roblox policies, including paid random item rules ([[Platform Policies and Guidelines Directory]]).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Trusting values sent by the client (damage, price, coins) | Exploiters set any value | Server computes from its own state |
| `wait()`, `spawn()`, `delay()` | Deprecated, throttled | `task.wait`, `task.spawn`, `task.delay` |
| `DataStore:SetAsync` for player data | Lost updates across servers | `UpdateAsync` with session lock (or ProfileStore) |
| Granting items in `ProcessReceipt` before saving | Paid-but-nothing or double grants | Save receipt + grant atomically, then return `PurchaseGranted` |
| Scripts in `Workspace` / mixed client-server code | Wrong context, security leaks | `ServerScriptService`, `StarterPlayerScripts`, `ReplicatedStorage` shared modules |
| `Instance.new("Part", parent)` then setting properties | Extra replication work | Set properties, then `Parent` last |
| Unbounded `RemoteEvent` spam handling | Server lag and exploits | Per-player rate limits |
| Editing in Studio while Rojo syncs the same files | Changes overwritten | Code in files, assets in Studio; Rojo for code only |

## Pitfalls

- **Editing scripts in Studio while Rojo is connected** → Rojo overwrites them. Code lives on disk; the world lives in Studio.
- **Mapping `ServerPackages` before any server dependency exists** → `rojo serve` fails because the folder is missing. Add the mapping with the first server package.
- **Packages show as `any` in VS Code** → you skipped `wally-package-types` or ran it before generating `sourcemap.json`.
- **Trusting the client's numbers** (amount, price, position) → send intent only (`nodeId`); the server computes rewards and checks distance and cooldown.
- **Firing a server→client event before the client connects** → the event is lost. Initial state goes through attributes (as here) or a `GetStats`-style function.
- **Saving in Studio against the live store** → test data pollutes real saves. Keep `USE_MOCK_IN_STUDIO = true` unless you mean it, or use a separate test place.
- **Using `InvokeClient`** → a client can hang the server thread forever. Use events.
- **Changing `STORE_NAME`** → every player starts fresh. Only change it on purpose.
- **Unpinned tools** → CI breaks on a random release. Everything goes in `rokit.toml`.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `rokit: command not found` | PATH not refreshed after `self-install` | Restart the terminal (or log out/in) |
| Tool "is not trusted" | First install of a tool | `rokit install --no-trust-check` or `rokit trust <tool>` |
| `Rojo plugin version does not match` | CLI and plugin differ | `rojo plugin install`, restart Studio |
| `Path does not exist: Packages` | `wally install` not run | Run `.\scripts\setup.ps1` |
| `Unknown require` in luau-lsp | No or stale sourcemap | Check `luau-lsp.sourcemap.rojoProjectFile`; run `rojo sourcemap ... -o sourcemap.json` |
| `Infinite yield possible on ReplicatedStorage:WaitForChild("Remotes")` | Server never required `Remotes` | Make sure a server service requires `Shared.Remotes` at load |
| `[Net] X.onServer is server-only` | Shared code calling server API on the client | Move the call into a server service |
| Player kicked "data could not be loaded" in Studio | Mock off and API access off | Turn on Studio API access or set `USE_MOCK_IN_STUDIO = true` |
| `stylua --check` fails in CI only | Local editor not formatting on save | Run `stylua src tests` and commit |
| selene `incorrect_standard_library_use` on new APIs | Old selene Roblox std | Update selene in `rokit.toml` |

## Checklist

- [ ] `rokit.toml` pins every tool; `wally.lock` committed; `Packages/` ignored.
- [ ] Every `.luau` file starts with `--!strict`; `luau-lsp analyze` passes.
- [ ] Every client→server remote has a validator and a rate limit; no `InvokeClient`.
- [ ] All data writes go through `DataService.update`; `AddUserId` called; mock store in Studio.
- [ ] Rewards, prices and cooldowns are computed on the server.
- [ ] Lune tests cover pure maths; CI is green on `main`.
- [ ] Mobile: action has a touch button; HUD readable on a phone ([[Performance, Streaming and Mobile]]).
- [ ] Security pass done ([[Client-Server Architecture and Remote Security]], [[Secure Coding Quick Checks by Stack]]).

## FAQ

**Do I need Rojo, or can I work in Studio?**
Studio-only works for small games. Rojo gives you Git history, code review, real editors, luau-lsp types and CI; Studio still owns the world. Roblox's own Script Sync is an option too ([[Studio Workflow, Tooling and Testing]]).

**Why ProfileStore and not raw DataStores?**
Session locking (no item duplication when a player hops servers), auto-save, `Reconcile` and mock stores, all in one module. Raw DataStores need you to build that yourself ([[DataStores, Session Locking and ProfileStore]]).

**Why are all remotes declared in one file?**
So every client → server remote is guaranteed a validator and a rate limit, and server and client share one typed definition.

**How do I add a shop or upgrades?**
Follow the [[#Worked example]]: pure maths in `src/shared`, a validated `BuyItem` remote, writes only inside `DataService.update`, and `ProcessReceipt` that records each `PurchaseId`.

**Is `--!strict` worth it in every file?**
Yes: it catches nil and type mistakes before play-testing and makes AI-written code safer. Use `:: any` only at untyped boundaries like the vendored ProfileStore.

**How do I test without Studio?**
Pure modules (Economy, Shop) run in Lune in CI. Anything with Instances needs Studio-side tests (Jest Lua) or Open Cloud Luau execution ([[Testing Roblox Games]]).

**Will Studio play-tests overwrite real saves?**
Not with `USE_MOCK_IN_STUDIO = true` (default): the mock store is thrown away. Test real saving in a separate test place.

**Do I need a framework like Knit?**
No. `init`/`start` services required in a fixed order cover most games ([[Frameworks and Libraries]]).

## Unverified / changes fast

- Tool versions in `rokit.toml` other than Rojo 7.7.0 (selene, StyLua, luau-lsp, lune, wally-package-types) are from memory; run `rokit add` to pin real latest versions.
- `CompeyDev/setup-rokit@v0.2.1` was seen on the repo page; that it runs `rokit install` automatically is inferred from its `path` input, not confirmed.
- `luau-lsp analyze` flag names and the `globalTypes.d.luau` download path are **unverified** (the luau-lsp page returned 503 on 2026-11-28); newer releases may split definitions by security level.
- ProfileStore's Wally package name, and whether it auto-switches to mock without API access, were not confirmed.
- `sleitnick/signal@2.0.3` version and Rokit Windows install steps are from memory.
- Open Cloud place-publishing endpoint shape: **unverified**.

## Real-world references

- [[Reference Repos - Roblox and Luau]] — open-source Roblox games, libraries and tooling (Rojo, Wally, ProfileStore users) to study.
- [[Architecture Case Studies - Games and Roblox]] — how successful experiences structure services, data and remotes.
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — a full simulator built on this layout.
- [[Platform Policies and Guidelines Directory]] — Roblox Community Standards and monetisation policy links.
- https://create.roblox.com/docs/production/monetization/developer-products — developer products and `ProcessReceipt` rules used in the worked example.
- https://rojo.space/docs/ — Rojo docs (project files, sync, syncback).
- https://github.com/MadStudioRoblox/ProfileStore — ProfileStore source and API docs.
- https://luau.org/ — Luau language and type-system reference.

## Sources

- https://newreleases.io/project/github/rojo-rbx/rojo/release/v7.7.0 — Rojo 7.7.0 is the latest full 7.x release, adds `rojo syncback`, websocket + MessagePack sync (checked 2026-11).
- https://github.com/MadStudioRoblox/ProfileStore — ProfileStore is a single ModuleScript; Creator Store asset 109379033046155 (checked 2026-11).
- https://github.com/CompeyDev/setup-rokit — action tag v0.2.1 and `path` input (checked 2026-11).
- [[Studio Workflow, Tooling and Testing]] and [[DataStores, Session Locking and ProfileStore]] — ProfileStore API (`New`, `StartSessionAsync`, `Mock`, `Reconcile`, `AddUserId`, `OnSessionEnd`), Wally realms, Rojo commands (vault notes, verified 2026-11-27/28).

## Related

- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — a full game on this kind of skeleton
- [[Remotes and Networking Patterns]] · [[Client-Server Architecture and Remote Security]]
- [[DataStores, Session Locking and ProfileStore]] · [[Luau Strict Typing and the New Type Solver]]
- [[Studio Workflow, Tooling and Testing]] · [[Testing Roblox Games]] · [[Roblox Dev Tooling]] · [[Frameworks and Libraries]]
- [[Coding Conventions - CSharp, TypeScript and Luau]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]]
