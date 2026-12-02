---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, roblox, luau, jest-lua]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "What and how to test in a Roblox game: testable module design, Jest-Lua specs with a fake DataStore and injected services, ProcessReceipt and remote-validation tests, Lune for pure logic, running tests in Studio, via Studio MCP or Open Cloud in CI, multi-client playtests, exploit and mobile checks."
use-when: ["adding automated tests to a Roblox game", "testing DataStore saving, purchases (ProcessReceipt) or remote validation", "setting up Jest-Lua or Lune tests and running them in CI", "planning a playtest before publishing an update", "an AI assistant is writing Luau and needs to test it"]
stack: [roblox, luau, jest-lua, lune, rojo, wally, open-cloud]
level: intermediate
verified: 2026-11-28
---

# Testing Roblox Games

> [!summary] TL;DR
> - The bugs that cost you players and Robux are **lost data, purchases granted twice or never, and exploitable remotes**. Test those first; leave tweens and visuals to playtests.
> - Write game rules as **ModuleScripts that take their dependencies as arguments** (DataStore, MarketplaceService, clock, random). Then they're testable with fakes.
> - **Jest-Lua** (jsdotlua, Jest 27-style API, `JestGlobals` 3.10.0 via Wally) is the unit-test framework; it **only runs inside Roblox**. **TestEZ is legacy.** **Lune** runs pure Luau logic outside Roblox.
> - Run tests in Studio (a runner script), from an AI agent through the **Studio MCP server**, or in CI through **Open Cloud Luau Execution** with a community runner (`jest-roblox` CLI, `jest-rodeo`; both third-party).
> - Before publishing: **multi-client playtest** in Studio, a **test place with separate DataStores**, test purchases, phone emulation, and an exploit pass on every remote.

## Use this note when

- You want automated tests for Luau game code.
- You're changing saving, purchases, trading or any RemoteEvent.
- You're preparing an update and want a playtest plan.
- **Read instead:** tooling setup (Rojo, Wally, Rokit, Selene, StyLua, luau-lsp, Studio MCP) → [[Studio Workflow, Tooling and Testing]]; data design → [[DataStores, Session Locking and ProfileStore]]; remote security → [[Client-Server Architecture and Remote Security]]; monetisation rules → [[Monetisation Policy, Safety and Age Rules]]; performance → [[Performance, Streaming and Mobile]].

## What to test, ranked

| Area | Cost if broken | Test with |
|---|---|---|
| Player data load/save, migrations of the data shape | Lost progress, angry players, refunds of Robux spent | Jest-Lua with a fake DataStore; session-lock and retry tests; a test place playtest |
| `ProcessReceipt` (developer products) | Paid and got nothing, or granted twice | Jest-Lua on a pure receipt handler; Studio test purchases |
| Game pass checks | Paid features missing | Unit test the "owns pass" cache logic; test purchase in Studio |
| Remote validation (server side) | Exploits, economy collapse | Jest-Lua on validators with hostile inputs |
| Economy maths (prices, rebirth costs, drop odds) | Broken progression, odds disclosure problems | Lune or Jest-Lua; property-style loops over many values |
| Trading | Duplication exploits | Jest-Lua on the trade state machine ([[State Machines for Apps and Games]]) |
| Round/state machines | Stuck servers | Jest-Lua with a fake clock |
| UI layout, tweens, VFX | Looks wrong | Playtest on PC and phone; screenshots |

## Design modules so they can be tested

Most Roblox code can't be tested because it grabs services at the top of the file. Inject them instead:

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Economy.lua — pure, no services: testable anywhere (Lune or Jest-Lua)
local Economy = {}

export type Config = { basePrice: number, growth: number, maxLevel: number }

function Economy.upgradeCost(config: Config, level: number): number
	assert(level >= 0 and level <= config.maxLevel, "level out of range")
	return math.floor(config.basePrice * config.growth ^ level)
end

function Economy.canAfford(coins: number, cost: number): boolean
	return coins >= cost
end

return Economy
```

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/PlayerDataService.lua — takes its DataStore as a dependency
local PlayerDataService = {}
PlayerDataService.__index = PlayerDataService

export type Store = {
	GetAsync: (self: any, key: string) -> any,
	UpdateAsync: (self: any, key: string, fn: (any) -> any) -> any,
}

local DEFAULT = { version = 2, coins = 0, level = 0 }

function PlayerDataService.new(store: Store, maxRetries: number?)
	return setmetatable({ store = store, maxRetries = maxRetries or 3 }, PlayerDataService)
end

local function migrate(data: any)
	if data == nil then return table.clone(DEFAULT) end
	if data.version == 1 then
		data.level = data.lvl or 0   -- v1 used "lvl"
		data.lvl = nil
		data.version = 2
	end
	return data
end

function PlayerDataService:load(userId: number)
	local key = "player_" .. userId
	for attempt = 1, self.maxRetries do
		local ok, result = pcall(function() return self.store:GetAsync(key) end)
		if ok then return migrate(result) end
		if attempt == self.maxRetries then error("load failed: " .. tostring(result)) end
		task.wait(2 ^ attempt * 0.1)  -- backoff; tests can inject a faster wait if needed
	end
	return nil
end

return PlayerDataService
```

In production, `ServerMain` passes `DataStoreService:GetDataStore("PlayerData_v2")`. In tests, a fake. Real games should use ProfileStore or equivalent session locking ([[DataStores, Session Locking and ProfileStore]]); the same injection idea applies to its wrapper.

## A fake DataStore with failure injection

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/DevOnly/FakeDataStore.lua (not shipped to live places)
local FakeDataStore = {}
FakeDataStore.__index = FakeDataStore

function FakeDataStore.new()
	return setmetatable({ data = {}, failNext = 0, calls = 0 }, FakeDataStore)
end

function FakeDataStore:_maybeFail()
	self.calls += 1
	if self.failNext > 0 then
		self.failNext -= 1
		error("502: API Services rejected request")  -- shape of a real DataStore error message (approximate)
	end
end

function FakeDataStore:GetAsync(key: string)
	self:_maybeFail()
	local v = self.data[key]
	return if v then table.clone(v) else nil
end

function FakeDataStore:UpdateAsync(key: string, fn: (any) -> any)
	self:_maybeFail()
	local new = fn(self.data[key] and table.clone(self.data[key]))
	if new ~= nil then self.data[key] = table.clone(new) end
	return new
end

return FakeDataStore
```

`table.clone` is shallow; deep-copy if your data has nested tables, or the test can mutate "stored" data by accident (a real DataStore always returns a fresh copy).

## Jest-Lua specs

Install as a Wally dev dependency (from the jest-lua README):

Not run — check before use.
```toml
# wally.toml
[dev-dependencies]
Jest = "jsdotlua/jest@3.10.0"          # package name unverified; README shows JestGlobals
JestGlobals = "jsdotlua/jest-globals@3.10.0"
```

`jest.config.lua` at the root of the folder you test (Jest 3 style, from Roblox's upgrade guide):

Not run — check before use.
```lua
return {
	testMatch = { "**/*.spec" },
}
```

A spec for the data service:

Not run — check before use.
```lua
-- ServerScriptService/Server/PlayerDataService.spec.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local JestGlobals = require(ReplicatedStorage.DevPackages.JestGlobals)
local describe, it, expect = JestGlobals.describe, JestGlobals.it, JestGlobals.expect

local FakeDataStore = require(ReplicatedStorage.DevOnly.FakeDataStore)
local PlayerDataService = require(script.Parent.PlayerDataService)

describe("PlayerDataService:load", function()
	it("gives defaults to a new player", function()
		local svc = PlayerDataService.new(FakeDataStore.new())
		local data = svc:load(1)
		expect(data.coins).toBe(0)
		expect(data.version).toBe(2)
	end)

	it("migrates v1 'lvl' to 'level'", function()
		local store = FakeDataStore.new()
		store.data["player_2"] = { version = 1, coins = 50, lvl = 7 }
		local data = PlayerDataService.new(store):load(2)
		expect(data.level).toBe(7)
		expect(data.lvl).toBeNil()
		expect(data.coins).toBe(50)
	end)

	it("retries a transient failure", function()
		local store = FakeDataStore.new()
		store.failNext = 1
		store.data["player_3"] = { version = 2, coins = 10, level = 1 }
		local data = PlayerDataService.new(store):load(3)
		expect(data.coins).toBe(10)
		expect(store.calls).toBe(2)
	end)

	it("errors after max retries instead of returning defaults", function()
		local store = FakeDataStore.new()
		store.failNext = 99
		expect(function()
			PlayerDataService.new(store, 2):load(4)
		end).toThrow("load failed")
	end)
end)
```

The last test is the one that saves you: if load fails, the game must **not** hand the player fresh defaults that later overwrite their real save.

### ProcessReceipt: test the decision, not the callback

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/Receipts.lua
local Receipts = {}

export type Deps = {
	alreadyGranted: (purchaseId: string) -> boolean,
	grant: (userId: number, productId: number) -> boolean,   -- returns true when saved
	markGranted: (purchaseId: string) -> (),
	isPlayerInGame: (userId: number) -> boolean,
}

-- returns "granted" | "retry"; the caller maps to Enum.ProductPurchaseDecision
function Receipts.handle(info: { PlayerId: number, ProductId: number, PurchaseId: string }, deps: Deps): string
	if deps.alreadyGranted(info.PurchaseId) then return "granted" end
	if not deps.isPlayerInGame(info.PlayerId) then return "retry" end
	local ok, saved = pcall(deps.grant, info.PlayerId, info.ProductId)
	if not ok or not saved then return "retry" end
	deps.markGranted(info.PurchaseId)
	return "granted"
end

return Receipts
```

Not run — check before use.
```lua
-- Receipts.spec.lua
local JestGlobals = require(game:GetService("ReplicatedStorage").DevPackages.JestGlobals)
local describe, it, expect = JestGlobals.describe, JestGlobals.it, JestGlobals.expect
local Receipts = require(script.Parent.Receipts)

local function deps(overrides)
	local granted, marked = {}, {}
	local d = {
		alreadyGranted = function(id) return marked[id] == true end,
		grant = function(userId, productId) table.insert(granted, { userId, productId }); return true end,
		markGranted = function(id) marked[id] = true end,
		isPlayerInGame = function() return true end,
	}
	for k, v in overrides or {} do d[k] = v end
	return d, granted
end

describe("Receipts.handle", function()
	local info = { PlayerId = 10, ProductId = 123, PurchaseId = "P1" }

	it("grants once even if Roblox calls twice", function()
		local d, granted = deps()
		expect(Receipts.handle(info, d)).toBe("granted")
		expect(Receipts.handle(info, d)).toBe("granted")
		expect(#granted).toBe(1)
	end)

	it("asks to retry when the save fails", function()
		local d = deps({ grant = function() error("DataStore down") end })
		expect(Receipts.handle(info, d)).toBe("retry")
	end)

	it("asks to retry when the player left", function()
		local d = deps({ isPlayerInGame = function() return false end })
		expect(Receipts.handle(info, d)).toBe("retry")
	end)
end)
```

The real callback is three lines that call `Receipts.handle` with real dependencies and return `Enum.ProductPurchaseDecision.PurchaseGranted` or `NotProcessedYet`. Where `alreadyGranted` stores purchase IDs (inside the player's profile is the usual approach) is a design decision covered in [[Monetisation]].

### Remote validation with hostile input

Not run — check before use.
```lua
-- ShopValidator.spec.lua
local JestGlobals = require(game:GetService("ReplicatedStorage").DevPackages.JestGlobals)
local describe, it, expect = JestGlobals.describe, JestGlobals.it, JestGlobals.expect
local ShopValidator = require(script.Parent.ShopValidator)

describe("ShopValidator.validateBuy", function()
	local catalog = { sword = { price = 100 } }
	local hostile = {
		{ "nil item", nil, 1 },
		{ "unknown item", "admin_sword", 1 },
		{ "negative qty", "sword", -5 },
		{ "zero qty", "sword", 0 },
		{ "fractional qty", "sword", 1.5 },
		{ "NaN qty", "sword", 0 / 0 },
		{ "huge qty", "sword", math.huge },
		{ "table as item", { "sword" }, 1 },
		{ "string qty", "sword", "1" },
	}
	for _, case in hostile do
		it("rejects " .. case[1], function()
			local ok = ShopValidator.validateBuy(catalog, case[2], case[3])
			expect(ok).toBe(false)
		end)
	end

	it("accepts a normal purchase", function()
		expect(ShopValidator.validateBuy(catalog, "sword", 2)).toBe(true)
	end)
end)
```

NaN is the classic: `qty > 0` is false for NaN but `qty < 1` is also false, so a check written as "reject if qty < 1" lets NaN through. More in [[Client-Server Architecture and Remote Security]].

## Running the tests

### In Studio

A runner script in a dev-only place or folder (never in the live place's `ServerScriptService` without a guard):

Not run — check before use.
```lua
-- ServerScriptService/RunTests.server.lua — dev only
local RunService = game:GetService("RunService")
if not RunService:IsStudio() then return end

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")
local runCLI = require(ReplicatedStorage.DevPackages.Jest).runCLI

local status, result = runCLI(ServerScriptService.Server, {
	verbose = false,
	ci = false,
}, { ServerScriptService.Server }):awaitStatus()

if status == "Rejected" then print(result) end
```

The `runCLI(root, options, projects):awaitStatus()` shape is from Roblox's Jest 3 upgrade guide as last read (**unverified**). Tests that touch real services (DataStores) should not run against the live experience: test DataStores need "Enable Studio Access to API Services", and they hit the real store for that place. Use fakes.

### From an AI agent

With the built-in **Studio MCP server** ([[Studio Workflow, Tooling and Testing]]), an agent can run the runner code with its Luau execution tool, start/stop play mode and read console output. Give it the same rules as other test code: fakes for DataStores, no publishing, no real purchases.

### Lune for pure logic

Lune runs `.luau` files outside Roblox, so pure modules like `Economy` can be tested in CI without Roblox. Jest-Lua itself **does not run in Lune** (its README says it can currently only run inside Roblox), so Lune tests use a tiny assert helper or a Lune-compatible test library:

Not run — check before use.
```lua
-- tests/economy.luau — run with: lune run tests/economy
local Economy = require("../src/shared/Economy")

local config = { basePrice = 10, growth = 1.15, maxLevel = 100 }
local failures = 0
local function check(name: string, cond: boolean)
	if not cond then failures += 1; print("FAIL " .. name) end
end

-- property-style: costs never decrease and never overflow to inf/NaN
local prev = 0
for level = 0, config.maxLevel do
	local c = Economy.upgradeCost(config, level)
	check(`cost non-decreasing at {level}`, c >= prev)
	check(`cost finite at {level}`, c == c and c < math.huge)
	prev = c
end

if failures > 0 then error(`{failures} checks failed`) end
print("economy: ok")
```

Require paths in Lune are relative to the file; adjust to your Rojo layout (**unverified** exact syntax for your Lune version).

### In CI: Open Cloud Luau Execution

Roblox's **Open Cloud Luau Execution API** runs a Luau script against a place version on Roblox servers. Community tools use it to run Jest-Lua in CI:
- **`jest-roblox` CLI** (npm `@isentinel/jest-roblox`, 0.2.3 seen): builds a place with Rojo, uploads it, runs Jest, parses the JSON output. Needs `ROBLOX_OPEN_CLOUD_API_KEY` and `ROBLOX_UNIVERSE_ID`.
- **`jest-rodeo`**: has a cloud target using the same API; needs universe ID, place ID, place version and API key.

Both are **third-party**; check their READMEs and maintenance before relying on them. Use a **separate test experience** and an API key scoped only to it, stored as a CI secret. A workflow sketch:

Not run — check before use.
```yaml
# .github/workflows/roblox-tests.yml — shape only; tool flags unverified
name: roblox-tests
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7                 # major version unverified
      - uses: CompeyDev/setup-rokit@v0.1.2        # action name/version unverified; installs pinned tools from rokit.toml
      - run: wally install
      - run: selene src && stylua --check src
      - run: lune run tests                       # pure logic, no Roblox needed
      - run: npx @isentinel/jest-roblox --backend open-cloud   # flags unverified
        env:
          ROBLOX_OPEN_CLOUD_API_KEY: ${{ secrets.ROBLOX_TEST_API_KEY }}
          ROBLOX_UNIVERSE_ID: ${{ vars.ROBLOX_TEST_UNIVERSE_ID }}
```

If that's too much setup, run Lune + Selene + StyLua in CI and Jest-Lua in Studio before each publish. That's a reasonable solo-dev baseline.

## Playtests before publishing

**Multi-client test in Studio** (Test tab > Clients and Servers, 2–4 players):
- [ ] Two players join; leaderboards and shared events update for both
- [ ] Trading between the two; try to trade the same item twice quickly
- [ ] One player leaves mid-trade, mid-round, mid-purchase
- [ ] Server shutdown (stop the server) saves both players (`BindToClose`)

**Test place with separate data:**
- [ ] Publish to a test place (separate DataStores or key prefix); never test new data shapes on the live place first
- [ ] Load a copy of a test account's old-format data; it migrates
- [ ] Rejoin keeps everything

**Purchases (Studio test purchases):**
- [ ] Each developer product grants once; the receipt is processed after a rejoin if the first grant failed
- [ ] Game pass perks apply on join and after buying in-game
- [ ] Prices and odds shown match the config; paid random items follow current policy ([[Monetisation Policy, Safety and Age Rules]])

**Devices:**
- [ ] Studio device emulator: small phone, tablet, 1080p PC, console if supported
- [ ] A real phone: touch targets, text size, frame rate ([[Performance, Streaming and Mobile]])

**Exploit pass** (think like an exploiter; you can do this from the client command bar in Studio):
- [ ] Fire every RemoteEvent with nonsense: nil, negative, NaN, huge, wrong types, other players' IDs
- [ ] Spam a remote 100 times a second: rate limiting holds, server doesn't lag
- [ ] Teleport/speed: server-side checks catch impossible movement if your game depends on it
- [ ] Client-side values (coins shown in UI) can't be used to buy anything

## Agent-friendly test output

When an AI agent runs tests through the Studio MCP server (or a human pastes the console), free-form `print` output is easy to misread. Make the runner print **one machine-readable summary line** at the end, and make failures impossible to miss:

Not run — check before use.
```lua
-- ServerScriptService/TestRunner.server.luau (only in the test place, or behind a RunTests attribute)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")
local runCLI = require(ReplicatedStorage.DevPackages.Jest).runCLI

local ok, result = pcall(function()
	return runCLI(script.Parent, { verbose = false, ci = true }, { ReplicatedStorage.Shared }):awaitStatus()
end)

local summary
if not ok then
	summary = { status = "error", message = tostring(result) }
else
	local status, res = result, nil
	-- Shape of the resolved value differs between Jest-Lua versions; read it defensively.
	if typeof(status) == "table" then res = status.results end
	summary = {
		status = (res and res.success) and "pass" or "fail",
		passed = res and res.numPassedTests,
		failed = res and res.numFailedTests,
		total = res and res.numTotalTests,
	}
end
print("TEST_SUMMARY " .. HttpService:JSONEncode(summary))
if summary.status ~= "pass" then
	warn("TESTS DID NOT PASS")
end
```

The agent then reports the `TEST_SUMMARY` line verbatim. The `runCLI(...):awaitStatus()` return shape and result field names come from Jest's JavaScript API that Jest-Lua mirrors (**unverified** for 3.10.0; print `result` once and adjust). Evidence an agent should attach for a Roblox change:

| Claim | Evidence |
|---|---|
| Logic change works | `TEST_SUMMARY {"status":"pass",...}` line and the Lune output for pure modules |
| Play mode is clean | Console output from a play session (`get_console_output`) with no red errors, after exercising the feature |
| UI looks right on phone | A screen capture in the device emulator at a phone resolution |
| Remote is safe | Validator specs for hostile input passing, plus the list of inputs tried |
| Purchase flow works | Specs for `Receipts.handle`; the real prompt tested by a human in a test place |

## Testing odds and random rewards

Eggs, crates, spins and loot tables are both a money feature and a compliance one: Roblox requires paid random items to disclose odds (see [[Monetisation Policy, Safety and Age Rules]]), so the disclosed numbers must match the code. Test three things:

1. **The table is valid:** weights positive, total > 0, every reward ID exists in the item registry.
2. **The displayed odds come from the same table** the roll uses (one source of truth, a spec compares them).
3. **The roll honours the weights:** with an injected seeded RNG, a large sample lands within a tolerance of each expected share.

## Decision guide

| Code | Test with |
|---|---|
| Pure maths, config, formatting | Lune (CI) or Jest-Lua |
| Services using DataStore/Marketplace | Jest-Lua with injected fakes |
| Remote handlers | Validator unit tests + exploit pass |
| Multiplayer interactions | Multi-client Studio test |
| Data shape changes | Migration spec + test place |
| UI, VFX, feel | Playtest on PC and phone |

## Worked example

**Target: a `ClaimDailyReward` RemoteFunction** in a simulator game. The client asks to claim; the server checks the streak and cooldown, grants coins, and returns the new streak. It's a favourite exploit target: fire it 50 times a second, send a fake `streakDay`, or claim just before and after midnight UTC to double up.

**Step 1 — split the remote into three testable parts:** a pure rules module (`DailyRewards.claim(state, now)` returns the new state and the reward), a rate limiter that takes a clock, and a three-line handler that wires them to the real player data. The client sends **no arguments** that matter: the server computes everything from its own state and its own clock.

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/DailyRewards.lua — pure: testable in Lune and Jest-Lua
local DailyRewards = {}

export type State = { lastClaimDay: number?, streak: number }
local REWARDS = { 100, 150, 200, 300, 500, 750, 1000 }   -- day 1..7, then loops

local function dayIndex(unixSeconds: number): number
	return unixSeconds // 86400          -- UTC day number; server clock only
end

function DailyRewards.claim(state: State, now: number): (boolean, State, number)
	local today = dayIndex(now)
	if state.lastClaimDay == today then
		return false, state, 0                              -- already claimed today
	end
	local streak = if state.lastClaimDay == today - 1 then state.streak + 1 else 1
	local reward = REWARDS[((streak - 1) % #REWARDS) + 1]
	return true, { lastClaimDay = today, streak = streak }, reward
end

return DailyRewards
```

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Server/RateLimiter.lua — token bucket with an injected clock
local RateLimiter = {}
RateLimiter.__index = RateLimiter

function RateLimiter.new(perSecond: number, burst: number, clock: () -> number)
	return setmetatable({ rate = perSecond, burst = burst, clock = clock, buckets = {} }, RateLimiter)
end

function RateLimiter:allow(userId: number): boolean
	local now = self.clock()
	local b = self.buckets[userId] or { tokens = self.burst, at = now }
	b.tokens = math.min(self.burst, b.tokens + (now - b.at) * self.rate)
	b.at = now
	local ok = b.tokens >= 1
	if ok then b.tokens -= 1 end
	self.buckets[userId] = b
	return ok
end

function RateLimiter:forget(userId: number) self.buckets[userId] = nil end   -- call on PlayerRemoving

return RateLimiter
```

**Step 2 — Jest-Lua specs for the rules and the limiter**, including the midnight edge and the exploit spam:

Not run — check before use.
```lua
-- ServerScriptService/Server/DailyRewards.spec.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local JestGlobals = require(ReplicatedStorage.DevPackages.JestGlobals)
local describe, it, expect = JestGlobals.describe, JestGlobals.it, JestGlobals.expect
local DailyRewards = require(ReplicatedStorage.Shared.DailyRewards)
local RateLimiter = require(script.Parent.RateLimiter)

local DAY = 86400
local T0 = 20_000 * DAY + 12 * 3600          -- noon UTC on some day

describe("DailyRewards.claim", function()
	it("first claim gives day-1 reward", function()
		local ok, state, reward = DailyRewards.claim({ streak = 0 }, T0)
		expect(ok).toBe(true); expect(state.streak).toBe(1); expect(reward).toBe(100)
	end)

	it("second claim the same day is refused", function()
		local _, s1 = DailyRewards.claim({ streak = 0 }, T0)
		local ok, s2, reward = DailyRewards.claim(s1, T0 + 3600)
		expect(ok).toBe(false); expect(reward).toBe(0); expect(s2).toBe(s1)
	end)

	it("claims at 23:59:59 and 00:00:00 count as consecutive days, not a double claim", function()
		local endOfDay = (T0 // DAY) * DAY + DAY - 1
		local _, s1 = DailyRewards.claim({ streak = 0 }, endOfDay)
		local ok, s2 = DailyRewards.claim(s1, endOfDay + 1)
		expect(ok).toBe(true); expect(s2.streak).toBe(2)
		local again = DailyRewards.claim(s2, endOfDay + 2)
		expect(again).toBe(false)
	end)

	it("missing a day resets the streak", function()
		local _, s1 = DailyRewards.claim({ streak = 0 }, T0)
		local _, s2 = DailyRewards.claim(s1, T0 + 2 * DAY)
		expect(s2.streak).toBe(1)
	end)

	it("day 8 loops back to the day-1 reward", function()
		local state = { streak = 0 }
		local reward = 0
		for d = 0, 7 do
			_, state, reward = DailyRewards.claim(state, T0 + d * DAY)
		end
		expect(state.streak).toBe(8); expect(reward).toBe(100)
	end)
end)

describe("RateLimiter", function()
	it("allows a burst then blocks spam until tokens refill", function()
		local now = 0
		local limiter = RateLimiter.new(1, 3, function() return now end)
		local allowed = 0
		for _ = 1, 50 do if limiter:allow(42) then allowed += 1 end end
		expect(allowed).toBe(3)
		now = 1.0
		expect(limiter:allow(42)).toBe(true)
		expect(limiter:allow(42)).toBe(false)
	end)

	it("limits players independently", function()
		local limiter = RateLimiter.new(1, 1, function() return 0 end)
		expect(limiter:allow(1)).toBe(true)
		expect(limiter:allow(2)).toBe(true)
	end)
end)
```

**Step 3 — the thin handler** (not unit-tested; covered by the playtest):

Not run — check before use.
```lua
-- ServerScriptService/Server/DailyRewardRemote.server.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DailyRewards = require(ReplicatedStorage.Shared.DailyRewards)
local RateLimiter = require(script.Parent.RateLimiter)
local PlayerData = require(script.Parent.PlayerData)          -- your ProfileStore wrapper

local limiter = RateLimiter.new(0.5, 2, os.clock)
Players.PlayerRemoving:Connect(function(p) limiter:forget(p.UserId) end)

ReplicatedStorage.Remotes.ClaimDailyReward.OnServerInvoke = function(player: Player)
	if not limiter:allow(player.UserId) then return { ok = false, reason = "slow down" } end
	local profile = PlayerData.get(player)
	if not profile then return { ok = false, reason = "loading" } end      -- never grant before data loaded
	local ok, newState, reward = DailyRewards.claim(profile.Data.daily, os.time())
	if ok then
		profile.Data.daily = newState
		profile.Data.coins += reward
	end
	return { ok = ok, streak = newState.streak, reward = reward }
end
```

Note what the handler **ignores**: any arguments the client sends. A RemoteFunction handler receives `player` first and then client values; this one takes none, so a fake `streakDay` can't do anything.

**Step 4 — run it.** Jest-Lua in Studio through the guarded runner (or via the Studio MCP from an agent); `DailyRewards` also runs under Lune in CI because it's pure. Then the manual exploit pass from the client command bar in a test place:

Not run — check before use.
```lua
-- client command bar, test place only
local rf = game:GetService("ReplicatedStorage").Remotes.ClaimDailyReward
for i = 1, 50 do task.spawn(function() print(i, rf:InvokeServer(999, "streak", math.huge)) end) end
```

Expected: at most two `ok = true`-shaped answers in the first second (only one of which can actually grant, because the second is the same day), the rest `slow down`, and the coin total in the profile up by exactly one reward.

**Step 5 — keep the bug classes covered.** The midnight test pins down the classic double-claim; the "loading" branch pins down "granted before data loaded, then overwritten by the late load". Both bugs are invisible in a single-player Studio playtest, which is why they're specs.

### Second worked example: egg hatch odds that match what the shop shows

**Target:** a pet simulator's "Forest Egg" with four rarities. The shop UI shows percentages; the server rolls the pet. Risk: someone edits the weights for a balance change and the shop keeps showing the old odds.

Not run — check before use.
```lua
-- ReplicatedStorage/Shared/Eggs.luau
--!strict
export type Entry = { pet: string, weight: number }
export type Egg = { id: string, price: number, entries: { Entry } }

local Eggs = {}

Eggs.Forest = {
	id = "Forest",
	price = 250,
	entries = {
		{ pet = "Bunny", weight = 60 },
		{ pet = "Fox", weight = 30 },
		{ pet = "Owl", weight = 9 },
		{ pet = "Golden Stag", weight = 1 },
	},
} :: Egg

function Eggs.total(egg: Egg): number
	local t = 0
	for _, e in egg.entries do t += e.weight end
	return t
end

-- What the shop displays: percentages rounded to 2 decimals, computed from the same table.
function Eggs.displayOdds(egg: Egg): { [string]: number }
	local t = Eggs.total(egg)
	local out = {}
	for _, e in egg.entries do
		out[e.pet] = math.round(e.weight / t * 10000) / 100
	end
	return out
end

-- rng(): number in [0, 1). Injected so specs can seed it; the server passes a Random object's NextNumber.
function Eggs.roll(egg: Egg, rng: () -> number): string
	local pick = rng() * Eggs.total(egg)
	for _, e in egg.entries do
		pick -= e.weight
		if pick < 0 then return e.pet end
	end
	return egg.entries[#egg.entries].pet          -- floating-point safety net
end

return Eggs
```

Not run — check before use.
```lua
-- ReplicatedStorage/Shared/Eggs.spec.luau
local JestGlobals = require(game:GetService("ReplicatedStorage").DevPackages.JestGlobals)
local describe, it, expect = JestGlobals.describe, JestGlobals.it, JestGlobals.expect
local Eggs = require(script.Parent.Eggs)
local PetRegistry = require(script.Parent.PetRegistry)

describe("Forest egg", function()
	it("has only positive weights and known pets", function()
		for _, e in Eggs.Forest.entries do
			expect(e.weight > 0).toBe(true)
			expect(PetRegistry[e.pet]).never.toBeNil()
		end
	end)

	it("displays odds that add up to 100%", function()
		local sum = 0
		for _, pct in Eggs.displayOdds(Eggs.Forest) do sum += pct end
		expect(math.abs(sum - 100) < 0.05).toBe(true)
	end)

	it("shows the rarest pet at exactly 1%", function()
		expect(Eggs.displayOdds(Eggs.Forest)["Golden Stag"]).toBe(1)
	end)

	it("rolls each pet close to its weight over 100,000 seeded hatches", function()
		local r = Random.new(20261201)
		local rng = function() return r:NextNumber() end
		local counts = {}
		local N = 100000
		for _ = 1, N do
			local pet = Eggs.roll(Eggs.Forest, rng)
			counts[pet] = (counts[pet] or 0) + 1
		end
		local total = Eggs.total(Eggs.Forest)
		for _, e in Eggs.Forest.entries do
			local expected = e.weight / total
			local actual = (counts[e.pet] or 0) / N
			-- 4 standard deviations of a binomial proportion: fails by chance ~1 in 15,000 seeds
			local tolerance = 4 * math.sqrt(expected * (1 - expected) / N)
			expect(math.abs(actual - expected) <= tolerance).toBe(true)
		end
	end)

	it("returns the first pet for rng() = 0 and the last for rng() just below 1", function()
		expect(Eggs.roll(Eggs.Forest, function() return 0 end)).toBe("Bunny")
		expect(Eggs.roll(Eggs.Forest, function() return 0.999999 end)).toBe("Golden Stag")
	end)
end)
```

**Why these specs:** the display-odds spec catches the "edited weights, stale shop" bug; the boundary spec catches off-by-one errors in the cumulative loop (`<` vs `<=`); the seeded statistical spec catches a broken roll (for example a weight accidentally ignored) without being flaky, because the seed is fixed and the tolerance is wide. The shop UI must call `Eggs.displayOdds`, never hard-code percentages. The server rolls with its own `Random.new()` (unseeded) and never trusts a client-sent result. Pity timers and luck boosts change the effective odds; if you have them, the displayed odds must reflect them and need their own specs ([[Monetisation Policy, Safety and Age Rules]], [[Dark Patterns and Ethical Monetization]]).

## Pitfalls

- **Services fetched at the top of every module.** Untestable. Fix: inject them; only the bootstrap script calls `GetService` for real dependencies.
- **Testing against real DataStores from Studio.** Can damage data and hits limits. Fix: fakes; test place for end-to-end.
- **Returning defaults when load fails.** Wipes progress on the next save. Fix: error/kick and a test for it.
- **ProcessReceipt that grants before saving.** Double grants or lost grants. Fix: idempotent handler with purchase IDs, tested.
- **Trusting TestEZ tutorials.** Legacy API. Fix: Jest-Lua with explicit `JestGlobals` imports.
- **Expecting Jest-Lua in Lune.** It only runs inside Roblox. Fix: Lune for pure logic only.
- **Open Cloud keys with wide scope in CI.** Fix: separate test experience, minimal key permissions, CI secret.

- **Odds shown in the UI typed by hand.** They drift from the code. Fix: compute display odds from the roll table and spec it.
- **Unseeded statistical specs.** Fail at random. Fix: fixed seed, wide tolerance (4σ), large N.
- **Agent reports "tests passed" from scrolling console output.** Fix: a single `TEST_SUMMARY` JSON line the agent quotes.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Writing TestEZ-style specs (`return function() describe(...) end`) in a Jest-Lua project | Import `describe`/`it`/`expect` from `JestGlobals` |
| Calling `DataStoreService` directly inside a module under test | Inject the store; use the fake with failure injection |
| Trusting values sent by the client in a remote handler spec | Specs must send hostile values and expect rejection |
| Using `math.random` in rules that need repeatable tests | Inject an RNG function; seed `Random.new(seed)` in specs |
| Running specs against the live place's DataStores | Test place with separate data; Studio API access only there |

## Checklist

- [ ] Data, receipt and validator modules take dependencies as arguments
- [ ] Jest-Lua specs for load/migrate/retry/failure, receipts and validators
- [ ] Lune tests for pure economy logic in CI, plus Selene and StyLua
- [ ] Runner script guarded by `RunService:IsStudio()`
- [ ] Test place with separate data for every data-shape change
- [ ] Multi-client, purchase, device and exploit passes before publishing
- [ ] Every remote has a rate limiter with an injected clock and a spam test

- [ ] Test runner prints one `TEST_SUMMARY` JSON line; agents quote it
- [ ] Every paid random reward has table, display-odds and seeded-distribution specs

### What great looks like

- Data, purchases and remotes have specs that include failure and hostile-input cases.
- Pure modules also run under Lune in CI; Jest-Lua runs before every publish (Studio, MCP or Open Cloud).
- Odds shown to players are computed from the same table the server rolls with.
- Every publish has a multi-client playtest note in the QA log with zero console errors.

## FAQ

**TestEZ or Jest-Lua?** Jest-Lua. TestEZ is legacy; new specs should import `describe`, `it` and `expect` from `JestGlobals` explicitly.

**Can I run Jest-Lua outside Roblox?** No — its README says it only runs inside Roblox (as of 2026-11). Run pure modules under Lune in CI and Jest-Lua in Studio or through Open Cloud runners.

**How do I test DataStore code without touching real data?** Inject the store and use a fake with failure injection; use a test place with its own data for end-to-end checks ([[DataStores, Session Locking and ProfileStore]]).

**What's the single most important data test?** "Load fails after retries → error, never defaults", because returning defaults wipes the real save on the next write.

**How do I test `ProcessReceipt`?** Test a pure `Receipts.handle(info, deps)` decision for idempotency, save failure and player-left cases; the real callback just maps the result to `Enum.ProductPurchaseDecision`.

**How do I test a remote against exploiters?** Validator specs with hostile inputs (nil, NaN, huge, wrong types), a rate-limiter spam spec, and a manual command-bar pass in a test place ([[Client-Server Architecture and Remote Security]]).

**Can an AI agent run my Roblox tests?** Yes, through the Studio MCP server's Luau execution and play controls; keep it on fakes and a test place ([[Studio Workflow, Tooling and Testing]]).

**Where should time come from in game rules?** The server clock (`os.time()` / `os.clock()`), passed in as an argument so specs can control it — never from the client.

**What should CI run for a Roblox repo with no Open Cloud setup?** Selene, StyLua, Lune tests for pure logic; Jest-Lua in Studio before each publish.

**How do I test egg or crate odds?** Validate the table, compute displayed odds from it, and run a seeded 100,000-roll spec with a 4σ tolerance; keep a boundary spec for rng = 0 and rng ≈ 1.

**How should an AI agent report Roblox test results?** Quote the runner's single `TEST_SUMMARY` JSON line, attach console output from a play session, and list anything (real purchases, phones) it couldn't check.

## Unverified / changes fast

- Jest package names on Wally (`jsdotlua/jest`), `runCLI` signature, Jest 3 config shape.
- Whether Jest-Lua runs in Lune by now (README said no as of 2026-11).
- `jest-roblox` CLI and `jest-rodeo` flags and maintenance; `setup-rokit` action name.
- Open Cloud Luau Execution limits, pricing and whether it's still beta.
- DataStore error message shape used in the fake.
- The worked example's Luau (DailyRewards, RateLimiter, handler, specs) was not run in Studio on 2026-11-28.

- Lune v0.11.2 and Jest-Lua v3.10.0 were the latest GitHub releases on 2026-12-01.
- Jest-Lua `runCLI(...):awaitStatus()` resolved-value shape; current Roblox odds-disclosure wording.

## Real-world references

- [[Template - Roblox Rojo Project]] — Rojo/Wally/Rokit layout with a `DevPackages` folder for Jest-Lua.
- [[Cookbook - Luau and Roblox Recipes]] — remotes, DataStores and receipts recipes to test with the patterns above.
- [[Errors and Fixes - Roblox and Luau]] — common Luau/Studio errors you'll hit wiring specs.
- [[Reference Repos - Roblox and Luau]] — open-source Roblox projects with Jest-Lua or TestEZ suites.
- [[Architecture Case Studies - Games and Roblox]] — how bigger games structure services for testability.
- Jest-Lua — https://github.com/jsdotlua/jest-lua
- Lune — https://lune-org.github.io/docs
- Roblox remote security guidance — https://create.roblox.com/docs/scripting/security/security-tactics

## Sources

- https://github.com/jsdotlua/jest-lua — Jest Lua: Jest 27.4.7-aligned, JestGlobals 3.10.0 via Wally, runs only inside Roblox (checked 2026-11)
- https://jsdotlua.github.io/jest-lua — docs
- https://www.github.com/Roblox/jest-roblox — runs in Roblox and roblox-cli for CI
- https://roblox.github.io/jest-roblox-internal/upgrading-to-jest3 — `jest.config.lua`, `runCLI` (from the linked Roblox tooling note)
- https://socket.dev/npm/package/%40isentinel%2Fjest-roblox — jest-roblox CLI 0.2.3, Open Cloud env vars (checked 2026-11)
- https://gh.r-mj.com/revvy02/jest-rodeo — jest-rodeo cloud target (third-party mirror, checked 2026-11)
- https://devforum.roblox.com/t/beta-open-cloud-engine-api-for-executing-luau/3172185 — Open Cloud Luau Execution (beta thread)
- https://devforum.roblox.com/t/run-roblox-code-without-studio-for-unit-and-other-testing/3215695
- https://github.com/Roblox/TestEZ — legacy

- https://api.github.com/repos/lune-org/lune/releases/latest — v0.11.2 (checked 2026-12-01)
- https://api.github.com/repos/jsdotlua/jest-lua/releases/latest — v3.10.0 (checked 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Studio Workflow, Tooling and Testing]] · [[Roblox Dev Tooling]]
- [[Testing in Game Engines]] — the Unity and Godot equivalents (deterministic logic tests, input simulation, headless CI)
- [[DataStores, Session Locking and ProfileStore]] · [[Client-Server Architecture and Remote Security]]
- [[Monetisation]] · [[Monetisation Policy, Safety and Age Rules]] · [[Luau Strict Typing and the New Type Solver]]
- [[Performance, Streaming and Mobile]] · [[Beta Testing and Manual QA]] · [[Roblox Development MOC]]

- [[Trading System Walkthrough]] · [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]]
