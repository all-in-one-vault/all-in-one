---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, tooling, testing]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Roblox dev workflow in late 2026: Studio-first with Script Sync vs file-first with Rojo/Wally/Rokit, the built-in Studio MCP server (setup and full tool list) for AI agents, Studio CLI, lint/format/type CI, and testing with Jest Lua, Lune and multi-client playtests, with config files you can copy."
use-when: ["setting up a new Roblox project with Git and an external editor", "connecting Claude Code, Cursor or another AI agent to Roblox Studio", "adding linting, formatting and type checks to CI", "writing unit tests for Roblox game logic", "testing replication and multiplayer bugs"]
stack: [roblox, luau, rojo, wally, rokit, lune, jest-lua, luau-lsp]
level: intermediate
---

# Studio Workflow, Tooling and Testing

> [!summary] TL;DR
> - Two valid workflows: **Studio-first** (edit in Studio; optional built-in **Script Sync** to disk) and **file-first** (**Rojo**: files are the source of truth, Studio is a live view). Rojo + Wally + Rokit is still the answer for Git, packages and CI.
> - **Built-in Studio MCP server** (Assistant → Manage MCP Servers → *Enable Studio as MCP server*) lets Claude Code, Codex CLI, Cursor, Gemini CLI, VS Code and others read/edit scripts, run Luau, insert assets and playtest.
> - CI basics: `selene` (lint), `stylua --check` (format), `luau-lsp analyze` (types), plus unit tests in **Lune** (pure logic) or **Jest Lua** (inside Roblox).
> - Keep rules (economy, damage, odds) in **pure modules** with no Instances so they're testable anywhere.
> - Always test multiplayer with *Test → Clients and Servers* (2+ clients) — single-player Play hides replication bugs.

## Use this note when
- You're starting a project and choosing how code lives on disk.
- You want an AI agent to work inside Studio.
- You're adding tests or CI.
- Read instead: [[Roblox Dev Tooling]] (Tools & Assets section) for a broader tool list; [[Luau Strict Typing and the New Type Solver]] for luau-lsp typing details.

## Choosing a workflow

| Need | Use |
|---|---|
| Solo/small team, mostly building in Studio, want VS Code for scripts | **Script Sync** (built in) |
| Whole codebase in Git, packages, CI, code review | **Rojo** + Wally |
| AI agents (Claude Code, Cursor, Codex) editing the place | **Built-in Studio MCP server** (works with either) |
| Builders + scripters together | Team Create + Rojo for scripts, Studio for the world |

### Script Sync (first-party)
- Right-click a folder in Explorer → *Script Sync → Sync with Directory…*.
- Syncs only Script/LocalScript/ModuleScript/Folder. Naming: `name.luau` (Module), `name.server.luau`, `name.client.luau`, `name.local.luau`, `init.*.luau` for scripts with children.
- Limits: 10,000 scripts per top-level synced instance, 128 top-level instances. **Scripts that carry attributes or tags are ignored (possible data loss).** Models/parts never go to Git.
- Works with Team Create, but don't have two people sync-editing the same script.

### Rojo file-first toolchain (as recommended in Roblox's "Third-party tools" docs)

| Tool | Role |
|---|---|
| **Rokit** | Toolchain manager; `rokit.toml` pins tool versions, `rokit install` |
| **Rojo** | Syncs files ↔ Studio via local server + plugin (7.7.0 published on docs.rs) |
| **Wally** | Package manager: `wally init`, edit `wally.toml`, `wally install` → `Packages/` |
| **Lune** | Standalone Luau runtime for build/deploy scripts and pure-logic tests |
| **luau-lsp** | Language server (autocomplete, types) — use with a Rojo sourcemap |
| **StyLua / Selene** | Formatter / linter |
| **Git** | Version control |

```toml
# rokit.toml (example from Roblox docs; versions may be outdated — run `rokit add` for latest)
[tools]
rojo = "rojo-rbx/rojo@7.6.1"
wally = "upliftgames/wally@0.3.2"
lune = "lune-org/lune@0.10.4"
```

```toml
# wally.toml
[package]
name = "yourname/yourgame"
version = "0.1.0"
registry = "https://github.com/UpliftGames/wally-index"
realm = "shared"

[dependencies]
Trove = "sleitnick/trove@1.8.0"
Signal = "sleitnick/signal@2.0.3"

[server-dependencies]
# ProfileStore and other server-only packages go here
```
Note: server-only packages go under `[server-dependencies]`; Wally rejects them under `[dependencies]`. Check the exact ProfileStore Wally name/version on its DevForum page.

### `default.project.json` (Rojo)

```json
{
  "name": "YourGame",
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "Shared": { "$path": "src/shared" },
      "Packages": { "$path": "Packages" }
    },
    "ServerScriptService": {
      "Server": { "$path": "src/server" },
      "Packages": { "$path": "ServerPackages" }
    },
    "StarterPlayer": {
      "StarterPlayerScripts": {
        "Client": { "$path": "src/client" }
      }
    }
  }
}
```

Run `rojo serve` and connect from the Rojo Studio plugin; `rojo sourcemap --watch -o sourcemap.json` keeps luau-lsp types in sync; `rojo build -o game.rbxl` for CI artifacts.

### Lint and format configs

```toml
# selene.toml
std = "roblox"
```

```toml
# stylua.toml
column_width = 120
indent_type = "Tabs"
quote_style = "AutoPreferDouble"
```

## AI and automation in Studio (2026)

### Built-in Studio MCP server
- **Enable:** Studio → Assistant → `…` → *Manage MCP Servers* → turn on *Enable Studio as MCP server*. A green indicator shows connected clients.
- **Quick connect** supports Antigravity, Codex CLI, Claude Code, Claude Desktop, Cursor, Gemini CLI and VS Code; any stdio MCP client works with config:
  - Windows: command `cmd.exe`, args `["/c", "%LOCALAPPDATA%\\Roblox\\mcp.bat"]`
  - macOS: command `/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP`
- Roblox (Apr 2026) said 44% of the top 1,000 creators use Assistant or third-party AI via MCP. The old community MCP repo is no longer actively updated.

| Tool group | Tools |
|---|---|
| Scripts | `script_read`, `multi_edit`, `script_search` (fuzzy, 10 results), `script_grep` (50 matches) |
| Generation | `generate_animation`, `generate_mesh`, `generate_material`, `generate_procedural_model` + `wait_job_finished`, `generate_avatar` |
| Assets | `search_asset` (Creator Store + inventory), `insert_asset`, `upload_image`, `store_image` |
| Data model | `search_game_tree`, `inspect_instance`, `subagent` (explore/playtest) |
| Execution | `execute_luau` (Edit, Client or Server context) |
| Playtest | `get_studio_state`, `start_stop_play`, `get_console_output`, `screen_capture` |
| Input simulation | `character_navigation`, `user_keyboard_input`, `user_mouse_input` |
| Docs/skills | `http_get` (Roblox docs), `skill` |
| Place | `save_place` (never publishes) |
| Session | `list_roblox_studios` (every call needs a `studio_id`) |
| Feedback | `submit_feedback` |

Safety: MCP clients can read and modify your open places — connect only trusted clients; review AI-written code against [[Client-Server Architecture and Remote Security]]; `save_place` doesn't publish (a never-saved place must be saved manually once).

### Good AI-agent loop
1. `search_game_tree` / `script_search` to orient.
2. Edit with `multi_edit` (or Rojo files on disk if file-first — don't do both on the same scripts).
3. `start_stop_play` → `get_console_output` → `screen_capture` to verify.
4. `execute_luau` in Server context for quick assertions (e.g. fire a remote with bad args and check no state changed).
5. `save_place`; publish yourself.

### Studio CLI and other items
- **Studio CLI** (docs live July 2026): `--task RunScript` runs Luau from the command line — useful for CI scripts (exact flags: check the docs).
- Coming per RDC 2026: **Branch and Merge** for places (early 2027), Test Teleports, Observability Platform (late 2026).
- Other 2026 Studio items: Animation Graphs full release (July 2026), Input Action System full release (June 2026) and Input Action Manager full release (29 Oct 2026, DevForum announcement).

## Version control without Rojo
- Studio keeps place version history (revert in Creator Hub) and **Packages** for shared, versioned models (auto-update across places). Script Sync + Git covers code only.
- Collaborative editing in Team Create with script **drafts** (commit your changes) avoids overwrites.

## Testing

| Tool | Status |
|---|---|
| **TestEZ** (Roblox) | Legacy BDD framework (`describe/it/expect`); community reports Roblox internally moved to Jest — treat TestEZ as legacy |
| **Jest Lua** (jsdotlua) | Luau port of Jest; runs inside Roblox, CLI via run-in-roblox |
| **Jest Roblox v3** | Requires `jest.config.lua`, explicit imports of globals, `Jest.runCLI` replaces TestEZ bootstrap |
| **Lune** | Run pure-Luau logic tests outside Roblox (no engine APIs) |

Practical approach:
- Keep game rules (damage maths, economy, reward tables) in **pure ModuleScripts** with no Instance access → unit-testable anywhere.
- Spec files next to code (`Economy.spec.luau`).
- Playtest multi-client in Studio (Test → Clients and Servers) for replication bugs; use the MCP playtest tools or Studio CLI for automation.

### A Jest Lua spec

Not run — check before use. Jest Lua imports its globals explicitly.

```lua
--!strict
-- src/shared/Economy.spec.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local JestGlobals = require(ReplicatedStorage.DevPackages.JestGlobals)
local describe, it, expect = JestGlobals.describe, JestGlobals.it, JestGlobals.expect

local Economy = require(script.Parent.Economy)
local Config = require(script.Parent.Config)

describe("Economy", function()
	it("upgrade cost grows with level", function()
		local u = Config.Upgrades.ClickPower
		expect(Economy.upgradeCost(u, 1)).toBeGreaterThan(Economy.upgradeCost(u, 0))
	end)

	it("egg odds match weights within 0.5%", function()
		local egg = Config.Eggs.Starter
		local rng = Random.new(42)
		local counts: { [string]: number } = {}
		local N = 100_000
		for _ = 1, N do
			local id = Economy.rollEgg(egg, rng)
			counts[id] = (counts[id] or 0) + 1
		end
		for _, entry in egg.odds do
			local observed = (counts[entry.petId] or 0) / N * 100
			expect(math.abs(observed - entry.weight)).toBeLessThan(0.5)
		end
	end)
end)
```

The `DevPackages.JestGlobals` path assumes Jest is installed as a Wally dev dependency — adjust to your layout. Economy/Config are from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].

### Lune for pure logic
Lune runs `.luau` files outside Roblox (`lune run tests/economy`). It has no `game`, Instances or Roblox `Random`/`Vector3` by default (Lune has a `@lune/roblox` library for some types — **verify** coverage), so keep pure modules free of Roblox globals or inject them.

### Multiplayer and exploit testing
- *Test → Clients and Servers*, 2–4 players; switch between server and client views.
- From a client's command bar, fire every remote with garbage (`nil`, `0/0`, huge strings, other players' instances) and loops of 1,000 calls; watch the server output.
- Test fast rejoin and teleports on a **published test place** (DataStore, teleport and analytics behaviour differs in Studio).

## CI example (GitHub Actions)

Not run — check before use.

```yaml
name: ci
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2
      - run: rokit install --no-trust-check
      - run: wally install
      - run: stylua --check src
      - run: selene src
      - run: rojo sourcemap default.project.json -o sourcemap.json
      - run: luau-lsp analyze --sourcemap=sourcemap.json --defs=globalTypes.d.luau src
      - run: lune run tests
```

`setup-rokit` action name/version, the `luau-lsp analyze` flags and where to get `globalTypes.d.luau` (luau-lsp repo) are **unverified** — check each tool's README. Add `stylua`, `selene` and `luau-lsp` to `rokit.toml` so CI uses pinned versions.

## Tool versions and status (late 2026)

| Tool | State as of 2026-11-28 | Notes |
|---|---|---|
| **Studio Script Sync** | Public **Beta** (DevForum "Studio Script Sync now in Beta"); no full-release post found in a 2026-11-28 search | Plain file sync only — no sourcemap, no packages; community still pairs it with Rojo for luau-lsp |
| **Rojo** | 7.x (7.7.0 on docs.rs) | `rojo serve`, `rojo build`, `rojo sourcemap`, `rojo init`; Studio plugin from the Creator Store or `rojo plugin install` |
| **Rokit** | Replaced Aftman/Foreman as the common toolchain manager | `rokit init`, `rokit add rojo-rbx/rojo`, `rokit install`, `rokit self-update` |
| **Wally** | 0.3.x | `[dependencies]`, `[server-dependencies]`, `[dev-dependencies]` (for Jest) |
| **Lune** | 0.10.x | Standalone Luau runtime: `@lune/fs`, `@lune/process`, `@lune/net`, `@lune/roblox` (read/write place files), `@lune/serde` |
| **Jest-Lua** | Maintained (jsdotlua) | Replaces archived TestEZ for in-engine tests |
| **selene / StyLua / luau-lsp** | Active | Pin all three in `rokit.toml` |
| **TestEZ, Roact, Knit** | Archived | Don't start new projects on them ([[Reference Repos - Roblox and Luau]]) |

### luau-lsp and `.luaurc`

Not run — check before use.

```json
{
  "languageMode": "strict",
  "lint": { "*": true, "LocalShadow": false },
  "lintErrors": false,
  "aliases": {
    "Shared": "src/shared",
    "Packages": "Packages"
  }
}
```

- `languageMode: strict` makes every file strict unless it says `--!nonstrict`. Keep `--!strict` at the top anyway — Studio's own checker reads the header.
- In VS Code, the **Luau Language Server** extension (JohnnyMorganz) reads the Rojo sourcemap (`rojo sourcemap --watch`) so `script.Parent.Config` resolves to the right file. Enable its Studio companion plugin to get Instance autocomplete for things not in files.
- `aliases` power require-by-string (`require("@Shared/Config")`). Roblox's own support for string requires and aliases in Studio is **unverified** for your build — test before switching the whole codebase.

### selene for Roblox

- `std = "roblox"` uses a bundled Roblox standard library. If it complains about newer APIs, run `selene generate-roblox-std` to rebuild `roblox.yml` from the current API dump.
- Useful lints: `shadowing`, `unused_variable`, `incorrect_standard_library_use`, `deprecated` (flags `wait`, `spawn`, `delay` as deprecated globals in recent std files).

### Open Cloud Luau Execution (run tests on real Roblox servers from CI)

- Open Cloud has a **Luau Execution** API: you POST a script to a place version, Roblox runs it in a headless server, and you poll the task for its output and logs. That lets CI run Jest-Lua specs against real engine APIs without opening Studio.
- Needs an Open Cloud API key with Luau execution permission for that universe/place. Store it as a CI secret (`ROBLOX_API_KEY`), never in the repo.
- Exact endpoint paths, limits (script size, timeout, task rate) and permission names: **unverified** — read the Open Cloud reference before building on it.
- Lighter alternatives: Lune for pure modules (seconds, no network), or Studio CLI `--task RunScript` on a Windows/macOS runner with Studio installed.

### Studio test tools worth knowing

| Tool | Where | Use |
|---|---|---|
| *Test → Clients and Servers* | Studio | 1–8 local clients + server; replication bugs |
| *Test → Device emulator* | Studio | Phone/tablet/console screen sizes and touch |
| *Test → Player emulator* | Studio | Locale, region and policy flags (see [[Localisation of Roblox Games]]) |
| Network simulation | Studio settings (**unverified** location) | Add latency to see remote timing bugs |
| Command bar | Studio | One-off checks; runs as the context you pick |
| MCP `execute_luau` | Studio MCP | Scripted checks from an AI agent |
| Team Test | Team Create | Playtest with collaborators on a temporary server |

## Worked example

Set up the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] as a file-first project with **Rokit + Rojo + Wally + Lune + CI**, then replace the archived TestEZ with two test paths: a **Lune** spec for `Economy.luau` that runs in seconds anywhere, and the **Jest-Lua** spec above for in-engine checks.

### Step 1 — Pin the toolchain

Not run — check before use.

```powershell
mkdir simulator; cd simulator
git init
rokit init
rokit add rojo-rbx/rojo
rokit add UpliftGames/wally
rokit add lune-org/lune
rokit add JohnnyMorganz/StyLua
rokit add Kampfkarren/selene
rokit add JohnnyMorganz/luau-lsp
rokit install
rojo init --kind place
```

Commit `rokit.toml`. The tool names are the GitHub `owner/repo` of each release; `rokit add` writes the latest version so CI and your PC run the same binaries.

### Step 2 — Packages, including dev-only test packages

Not run — check before use.

```toml
# wally.toml
[package]
name = "yourname/simulator"
version = "0.1.0"
registry = "https://github.com/UpliftGames/wally-index"
realm = "shared"

[dependencies]
Trove = "sleitnick/trove@1.8.0"

[server-dependencies]
# ProfileStore: check its DevForum page for the current Wally name/version

[dev-dependencies]
Jest = "jsdotlua/jest@3.10.0"
JestGlobals = "jsdotlua/jest-globals@3.10.0"
```

Wally installs these into `Packages/`, `ServerPackages/` and `DevPackages/`. Git-ignore all three. Jest versions above are examples — **verify** current versions on the wally index.

### Step 3 — A test project file

Keep the real game in `default.project.json` and add a second Rojo project that also mounts `DevPackages` and the spec files, so test-only code never ships.

Not run — check before use.

```json
{
  "name": "Simulator-Tests",
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "Shared": { "$path": "src/shared" },
      "Packages": { "$path": "Packages" },
      "DevPackages": { "$path": "DevPackages" }
    },
    "ServerScriptService": {
      "Server": { "$path": "src/server" },
      "Packages": { "$path": "ServerPackages" },
      "RunTests": { "$path": "tests/RunTests.server.luau" }
    }
  }
}
```

### Step 4 — A TestEZ-style mini harness in Lune for pure modules

TestEZ is archived, and Jest needs the engine. For pure modules, a 40-line `describe`/`it`/`expect` harness in Lune runs in under a second on any machine. It assumes `Economy.luau` and `Config.luau` use **string requires** (`require("./Config")`) so the same files load in Lune and in Roblox — if your Roblox build doesn't support string requires yet, keep `script.Parent` requires and test through Jest instead.

Not run — check before use.

```lua
--!strict
-- tests/harness.luau  (Lune)
local process = require("@lune/process")

local failures = 0
local passes = 0
local prefix = ""

local Harness = {}

function Harness.describe(name: string, body: () -> ())
	local old = prefix
	prefix = prefix .. name .. " > "
	body()
	prefix = old
end

function Harness.it(name: string, body: () -> ())
	local ok, err = pcall(body)
	if ok then
		passes += 1
	else
		failures += 1
		print(`FAIL {prefix}{name}\n    {err}`)
	end
end

function Harness.expect(actual: any)
	return {
		toBe = function(expected: any)
			if actual ~= expected then
				error(`expected {tostring(expected)}, got {tostring(actual)}`, 2)
			end
		end,
		toBeGreaterThan = function(n: number)
			if not (actual > n) then
				error(`expected > {n}, got {tostring(actual)}`, 2)
			end
		end,
		toBeLessThan = function(n: number)
			if not (actual < n) then
				error(`expected < {n}, got {tostring(actual)}`, 2)
			end
		end,
	}
end

function Harness.finish()
	print(`{passes} passed, {failures} failed`)
	process.exit(if failures > 0 then 1 else 0)
end

return Harness
```

### Step 5 — The Economy spec (no Roblox globals)

`Economy.rollEgg` takes an injected `rng`, so the test passes a seeded pseudo-random object with a `NextNumber` method instead of Roblox's `Random`.

Not run — check before use.

```lua
--!strict
-- tests/economy.spec.luau  (Lune: `lune run tests/economy.spec`)
local T = require("./harness")
local Economy = require("../src/shared/Economy")
local Config = require("../src/shared/Config")

-- Small deterministic generator standing in for Random.new(seed)
local function seeded(seed: number)
	local state = seed
	return {
		NextNumber = function(_self: any): number
			state = (state * 1103515245 + 12345) % 2147483648
			return state / 2147483648
		end,
	}
end

local function blankData(): any
	return { Version = 1, Coins = 0, TotalCoins = 0, Rebirths = 0, Upgrades = {}, Pets = {}, Equipped = {}, Receipts = {} }
end

T.describe("Economy", function()
	T.it("upgrade cost grows with level and is never negative", function()
		local u = Config.Upgrades.ClickPower
		for level = 0, u.maxLevel - 1 do
			local now, nextCost = Economy.upgradeCost(u, level), Economy.upgradeCost(u, level + 1)
			T.expect(now >= 0).toBe(true)
			T.expect(nextCost).toBeGreaterThan(now - 1)
		end
	end)

	T.it("rebirth adds 50% to click value", function()
		local data = blankData()
		local base = Economy.clickValue(data)
		data.Rebirths = 1
		T.expect(Economy.clickValue(data)).toBe(math.floor(base * 1.5))
	end)

	T.it("unknown equipped pet ids are ignored, not crashing", function()
		local data = blankData()
		data.Pets["x"] = { id = "DoesNotExist" }
		data.Equipped = { "x", "missing-uuid" }
		T.expect(Economy.petMultiplier(data)).toBe(1)
	end)

	T.it("egg odds match weights within 0.5% over 100k rolls", function()
		local egg = Config.Eggs.Starter
		local rng = seeded(42)
		local counts: { [string]: number } = {}
		local N = 100_000
		for _ = 1, N do
			local id = Economy.rollEgg(egg, rng :: any)
			counts[id] = (counts[id] or 0) + 1
		end
		for _, entry in egg.odds do
			local observed = (counts[entry.petId] or 0) / N * 100
			T.expect(math.abs(observed - entry.weight)).toBeLessThan(0.5)
		end
	end)
end)

T.finish()
```

The "rebirth adds 50%" assertion matches `Config.RebirthMultiplier = 0.5`; if you change the config, the test should fail — that's the point.

### Step 6 — The in-engine runner for Jest-Lua

Not run — check before use.

```lua
--!strict
-- tests/RunTests.server.luau  (only in the test project)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Jest = require(ReplicatedStorage.DevPackages.Jest)

local ok, result = pcall(function()
	return Jest.runCLI(ReplicatedStorage.Shared, {
		verbose = false,
		ci = true,
	}, { ReplicatedStorage.Shared }):awaitStatus()
end)

if not ok then
	warn("[tests] runner crashed: " .. tostring(result))
end
-- Jest prints results; a CI wrapper (Studio CLI or Open Cloud Luau execution) reads the log.
```

Jest-Lua also needs a `jest.config.luau` in the test root (for example `return { testMatch = { "**/*.spec" } }`). Check the exact `runCLI` signature in the Jest-Lua docs — it has changed between versions (**unverified** for 3.10).

### Step 7 — CI that blocks bad merges

Not run — check before use.

```yaml
name: simulator-ci
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2
      - run: rokit install --no-trust-check
      - run: wally install
      - run: stylua --check src tests
      - run: selene src
      - run: rojo sourcemap default.project.json -o sourcemap.json
      - run: luau-lsp analyze --sourcemap=sourcemap.json --defs=globalTypes.d.luau src
      - run: lune run tests/economy.spec
      - run: rojo build test.project.json -o tests.rbxl
      # optional: upload tests.rbxl to a private test place and run RunTests via Open Cloud Luau execution
```

Same caveats as the CI block above: action name/version and `luau-lsp analyze` flags are **unverified**. The Lune step is the one that matters every push: it's fast, has no secrets and catches economy mistakes.

### Step 8 — Exploit checks before every release

With the Studio MCP server on, an agent (or you, in the server command bar) runs a scripted abuse pass in *Clients and Servers*:
1. Fire `BuyUpgrade` with `"Nope"`, `0/0`, `math.huge`, a 10 KB string and a table → coins and levels unchanged.
2. Fire `Click` 1,000 times in a loop → coins rise at ≤ 15 clicks/s.
3. Fire `Hatch("Starter")` with 0 coins → `CannotAfford`, no pet.
4. Leave and rejoin fast → no duplicated pets (ProfileStore session lock).

Record results in the release checklist ([[Testing Roblox Games]], [[Game Testing and QA]]).

## Pitfalls
- **Editing the same scripts in Studio and on disk with Rojo** → Rojo overwrites Studio edits. Pick one source of truth per folder.
- **Script Sync on scripts with attributes/tags** → ignored; possible data loss.
- **Testing only in single-player Play** → misses replication, ownership and remote bugs.
- **AI agent publishing without review** → MCP saves but doesn't publish; keep it that way.
- **Tests that need DataStores in Studio** → use ProfileStore `Mock` or an in-memory fake.
- **Unpinned tool versions** → CI breaks randomly. Pin in `rokit.toml`.
- **Test-only packages in the shipped place** → put Jest under `[dev-dependencies]` and mount `DevPackages` only in `test.project.json`.
- **Pure modules that secretly touch `game` or `workspace`** → Lune tests crash; inject services or move that code to a service.
- **Using `math.random` in rules you want to test** → inject a `Random`/`rng` argument so specs can seed it.
- **Open Cloud API key committed to the repo** → anyone can run code in your place; keep it in CI secrets with the narrowest scope.
- **Mixing Script Sync and Rojo on the same folder** → two tools fighting over the same files; pick one per folder.

## Checklist
- [ ] Source of truth decided (Studio or Rojo) per folder.
- [ ] Tools pinned in `rokit.toml`; `wally.toml` committed; `Packages/` git-ignored.
- [ ] luau-lsp + sourcemap working in the editor.
- [ ] Pure logic modules with specs; CI runs format, lint, types, tests.
- [ ] Multi-client playtest + garbage-remote test before each release.
- [ ] Test place separate from the live place.
- [ ] `test.project.json` builds; `DevPackages` never in the shipped project.
- [ ] `lune run tests/economy.spec` passes locally and in CI.

## FAQ

**Q: Rojo or Script Sync for a solo strict-Luau project?**
Rojo, if you want Git, Wally packages, luau-lsp with a sourcemap and CI. Script Sync (still Beta as of 2026-11-28) is fine for editing scripts in VS Code while building mostly in Studio.

**Q: Is TestEZ still OK to use?**
It works but is archived and unmaintained; start new tests in Jest-Lua (in engine) and Lune (pure logic). The `describe`/`it`/`expect` shape carries over, so migration is mostly imports.

**Q: Can CI run tests that need real Roblox APIs?**
Yes, either with Open Cloud Luau Execution against a private test place or the Studio CLI on a runner with Studio installed. Both are slower and need secrets, so keep most logic pure and test it with Lune.

**Q: Should an AI agent edit through the Studio MCP server or through Rojo files?**
In a file-first project, let the agent edit files on disk and use MCP only for playtests, `execute_luau` checks and console output. Editing the same scripts both ways loses changes.

**Q: Is it safe to give Claude Code or Cursor MCP access to Studio?**
Only to trusted clients and only with your places — the MCP server can read and change anything open. It saves but never publishes; review every remote handler it writes against [[Client-Server Architecture and Remote Security]].

**Q: Where does ProfileStore go in Wally?**
Under `[server-dependencies]`, because it must never replicate to clients. Check its DevForum page for the exact package name and version.

**Q: How do I test DataStore code without corrupting real data?**
Use a separate test place/universe, ProfileStore's mock mode in Studio, and never point tests at the live universe's stores ([[DataStores, Session Locking and ProfileStore]]).

**Q: Why does luau-lsp say a module is `any` when Studio types it fine?**
The sourcemap is stale or missing. Run `rojo sourcemap --watch -o sourcemap.json` and point the extension at it.

## Unverified / changes fast
- Script Sync release stage: Beta per the DevForum thread; a 2026-11-28 web search found no full-release announcement — **unverified** whether it has left Beta.
- Open Cloud Luau Execution endpoint paths, limits and permission names — **unverified**.
- Jest-Lua 3.10 version numbers and exact `runCLI` signature — **unverified**.
- Roblox support for string requires and `.luaurc` aliases in Studio — **unverified** for your build.
- Studio CLI flags beyond `--task RunScript` — **unverified**.
- CI action names/flags — **unverified**.
- Input Action Manager full release confirmed 29 Oct 2026 (DevForum, checked 2026-11-28).
- MCP tool list changes often; re-check the Studio MCP docs page.

## Real-world references
- [[Template - Roblox Rojo Project]] — the full project skeleton these configs match.
- [[Testing Roblox Games]] and [[Luau Beyond Roblox - Lune and Standalone Tooling]] — deeper testing and Lune notes.
- [[Errors and Fixes - Roblox and Luau]] — Rojo sync, sourcemap and Wally errors.
- [[Reference Repos - Roblox and Luau]] — which libraries are maintained (Rojo, Wally, Lune, Jest-Lua) or archived (TestEZ, Roact, Knit).
- Rojo — https://rojo.space
- Lune — https://github.com/lune-org/lune
- Jest-Lua — https://github.com/jsdotlua/jest-lua
- Roblox Creator Docs, Script Sync — https://create.roblox.com/docs/scripting/sync

## Sources
- https://create.roblox.com/docs/en-us/studio/mcp — enable steps, clients, config, full tool list (checked 2026-11)
- https://create.roblox.com/docs/projects/external-tools.md
- https://create.roblox.com/docs/en-us/scripting/sync
- https://devforum.roblox.com/t/studio-script-sync-now-in-beta/4065468 — still the latest status post found (search 2026-11-28)
- https://docs.rs/crate/rojo/7.7.0
- https://devforum.roblox.com/t/studio-mcp-server-updates-and-external-llm-support-for-assistant/4415631
- https://about.roblox.com/en-au/newsroom/2026/04/roblox-studio-going-agentic
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880
- https://devforum.roblox.com/t/full-release-input-action-manager/4965021/1
- https://github.com/Roblox/TestEZ
- https://jsdotlua.github.io/jest-lua
- https://roblox.github.io/jest-roblox-internal/upgrading-to-jest3
- https://devforum.roblox.com/t/you-yes-you-need-more-tests/3622442

## Related
- [[Luau Strict Typing and the New Type Solver]] · [[Frameworks and Libraries]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — the layout these configs match
- [[Roblox Dev Tooling]] · [[AI Tools for Devs & Artists]] · [[Working with AI Coding Assistants]]
- [[Solo Developer Testing Strategy]] · [[Git and GitHub Workflow for a Solo Dev]]
- [[Roblox Development MOC]]
