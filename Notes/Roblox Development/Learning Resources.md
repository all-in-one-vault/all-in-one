---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, learning, resources]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "Where to learn Roblox development in late 2026: the official docs pages that matter, Luau sites, DevForum channels, YouTube creators, Discord communities, open-source code to read, how to spot outdated tutorials, and an 8-week learning path with a project ladder."
use-when: ["starting Roblox development from scratch", "finding the authoritative doc page for a Roblox API or policy", "checking whether a tutorial is outdated", "planning what to build next to level up", "pointing an AI assistant at the right Roblox sources"]
stack: [roblox, luau]
level: beginner
---

# Learning Resources

> [!summary] TL;DR
> - **Official Creator Docs** (create.roblox.com/docs) and **DevForum announcements** are the up-to-date sources; most doc pages have a `.md` version (append `.md`) that AI tools read well.
> - Use YouTube for basics (AlvinBlox, PeasFactory, TheDevKing; GnomeCode and Suphi Kaner for advanced), then cross-check with docs — videos age fast (`wait()`, old APIs).
> - Read real open-source code: Sleitnick/RbxUtil, loleris ProfileStore, Fusion, React-Lua, jecs, Blink.
> - Communities: **HiddenDevs** (~280K) and **RoDevs** (~155K) Discords, r/robloxgamedev.
> - Learn by shipping a ladder of small games: obby → clicker → tycoon → combat arena → full simulator.

## Use this note when
- You're new, or you're sending an AI to look things up.
- You found a tutorial and want to know if it's still right.
- Read instead: [[Learning Hubs & Communities]] for non-Roblox communities; [[Roblox Development MOC]] for this vault's own learning order.

## Official

| Resource | Why |
|---|---|
| **Creator Docs** — create.roblox.com/docs | Tutorials, engine API reference, design guides; most pages have a `.md` version handy for AI tools |
| Docs: Performance (`/performance-optimization/improve`), Security (`/scripting/security/security-tactics`), Data stores best practices, Discovery + Discovery FAQ, Paid random items | The pages behind most notes in this folder |
| **luau.org** | Language reference, type checking (`/typecheck`), news/recaps; **rfcs.luau.org** for upcoming features |
| **DevForum** — devforum.roblox.com | Announcements, Weekly Recaps, release notes, Community Resources (libraries) |
| **Release notes / Weekly recap** | Track breaking changes (e.g. type solver, DataStore limits) |
| **Roblox newsroom** — about.roblox.com/newsroom | Policy, payouts, RDC announcements |
| **Creator Analytics** (Creator Hub) | Home Recommendations dashboard, performance monitoring |
| **Creator Roadmap** (Creator Hub) | What Roblox is building next (**verify** current URL) |

### Doc pages worth bookmarking

| Topic | Path under create.roblox.com/docs |
|---|---|
| Security tactics | `/scripting/security/security-tactics` |
| Server Authority | `/projects/server-authority` |
| Data store limits | `/cloud-services/data-stores/error-codes-and-limits` |
| Memory stores | `/cloud-services/memory-stores` |
| Cross-server messaging | `/cloud-services/cross-server-messaging` |
| Paid random items | `/production/monetization/paid-random-items` |
| DevEx | `/production/monetization/developer-exchange` |
| Discovery / FAQ | `/production/promotion/discovery`, `/discovery-faq` |
| Analytics events | `/production/analytics/custom-events`, `/economy-events`, `/funnel-events` |
| Input Action System | `/input/input-action-system` |
| Pathfinding | `/characters/pathfinding` |
| Streaming | `/workspace/streaming` |
| Studio MCP | `/studio/mcp` |
| Script Sync | `/scripting/sync` |
| Third-party tools (Rojo etc.) | `/projects/external-tools` |

The built-in Studio MCP server also has an `http_get` tool that fetches allowed Roblox docs pages ([[Studio Workflow, Tooling and Testing]]).

## YouTube (community-recommended)
- **AlvinBlox** — most frequently recommended beginner scripting channel.
- **PeasFactory** — free multi-hour beginner course.
- **TheDevKing** — beginner/intermediate series.
- **GnomeCode** — advanced scripting and system design.
- **Suphi Kaner** — advanced topics.
- **BrawlDev** — often mentioned by the community; not found in the sources searched on 2026-11-28 or 2026-12-01 (*unverified*).
- **Roblox's own YouTube channel** — an official scripting playlist ("Intro to Scripting" first) is linked from the Roblox newsroom.
- Caveat from DevForum users: videos age quickly (deprecated `wait()`, old APIs) — cross-check with the docs.

### Is this tutorial outdated?

| Sign | Means |
|---|---|
| `wait()`, `spawn()`, `delay()` | Pre-`task` library (before ~2021) |
| `Humanoid:LoadAnimation` | Deprecated — use `Animator` |
| `BodyVelocity`, `BodyGyro` | Legacy movers |
| DataStore2 / "berezaa method" / ProfileService | Legacy data libraries — use ProfileStore |
| Knit | Archived 31 Jul 2024 |
| `UserInputService` for all input | Still valid, but new projects should consider the Input Action System (full release Jun 2026) |
| Custom chat via `TextBox` + remotes | Not allowed — TextChatService only |
| No mention of odds disclosure for eggs | Pre-policy; add odds UI |
| `FilteringEnabled = false` | Ancient; FE is always on |

Full deprecated list: [[Luau Language Essentials]].

## Communities
- **HiddenDevs** (Discord, ~280K members) — dev social hub, hiring.
- **RoDevs** (Discord, ~155K members) — hiring, freelancing, help.
- **r/robloxgamedev** — subreddit for feedback and help (*not verified in this research session*).
- Roblox OSS / library-specific Discords exist (Rojo, Fusion, etc.) — *names/links unverified*.
- DevForum **Community Resources** and **Code Review** categories for libraries and feedback.

Note the 2026 rule: Discord/X links can't be shown inside your game ([[Monetisation Policy, Safety and Age Rules]]), but you can still use these communities as a developer.

## Open-source code to study
- Sleitnick/RbxUtil (clean, small modules), loleris ProfileStore, Fusion, React-Lua, jecs, Blink — see [[Frameworks and Libraries]].
- Tooling: Rojo, Wally, Rokit, Lune, luau-lsp — see [[Studio Workflow, Tooling and Testing]].
- What to look for when reading: how they type public APIs, how they clean up connections, how they handle errors and retries.

## Using AI to learn (2026)
- Studio **Assistant** and the built-in **MCP server** let Claude Code / Cursor / Codex read your place and run playtests — good for "explain this script" and "why does this error".
- Give the AI the docs `.md` page for the API you're using, and this vault's notes (start at [[Roblox Development MOC]]).
- Always ask it to follow the rules in [[Client-Server Architecture and Remote Security]] (validate remotes, server authority) — AI code often trusts the client.
- More: [[AI Tools for Devs & Artists]], [[Working with AI Coding Assistants]].

## Suggested path (8 weeks, part-time)

| Week | Learn | Build | Vault notes |
|---|---|---|---|
| 1 | Studio basics, parts, Explorer/Properties, Luau syntax | An obby with checkpoints | [[Luau Language Essentials]] |
| 2 | Client vs server, RemoteEvents, validation | Clicker with a server-side coin counter | [[Client-Server Architecture and Remote Security]] |
| 3 | Saving data | Add ProfileStore saving + leaderstats | [[DataStores, Session Locking and ProfileStore]] |
| 4 | UI: Scale, constraints, tweens | Shop menu + HUD that works on phone | [[UI Development]] |
| 5 | Strict typing, external editor | Move to Rojo or Script Sync + `--!strict` | [[Luau Strict Typing and the New Type Solver]], [[Studio Workflow, Tooling and Testing]] |
| 6 | Economy design, eggs/odds | Full simulator loop | [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] |
| 7 | Monetisation + policy | Game pass, dev product, odds UI | [[Monetisation]], [[Monetisation Policy, Safety and Age Rules]] |
| 8 | Analytics, launch | Publish, funnel events, first update | [[Analytics, Live Ops and Events]], [[Discovery and the Algorithm]] |

### Project ladder after that
1. **Tycoon** — plots, ownership, purchase buttons.
2. **Combat arena** — melee with server hitboxes, cooldowns ([[Combat, Hitboxes and Server Authority]]).
3. **Wave survival** — NPC manager and pathfinding ([[NPCs, Pathfinding and AI Behaviour]]).
4. **Cross-server feature** — weekly leaderboard or matchmaking ([[MemoryStore and MessagingService]]).
5. **Your own trend twist** — [[Trending Genres and Top Games 2025-2026]].

## Glossary for beginners

| Term | Meaning |
|---|---|
| Experience / place / universe | A "game" is an experience (universe) containing one or more places |
| DataModel / `game` | The tree of everything in a running place |
| Script / LocalScript / ModuleScript | Server code / client code / reusable code returned by `require` |
| Remote | `RemoteEvent`/`RemoteFunction` that crosses client ↔ server |
| FilteringEnabled (FE) | Client changes don't replicate — always on |
| Replication | Server changes copied to clients |
| Network ownership | Which machine simulates an unanchored part's physics |
| Streaming | Clients only load nearby parts of `Workspace` |
| CCU | Concurrent users (players online now) |
| DAU / D1 / D7 | Daily active users; share of new players returning on day 1 / day 7 |
| RFY | Recommended For You — the Home page algorithm |
| DevEx | Developer Exchange: cash out earned Robux |
| Game pass / developer product | One-time perk / repeatable purchase |
| ProcessReceipt | Server callback that grants developer products |
| Session lock | Only one server may save a player's data at a time |
| Profile | One player's saved data (ProfileStore term) |
| Rojo / Wally / Rokit | File sync / package manager / tool version manager |
| Luau | Roblox's language (Lua 5.1 + types and more) |
| `--!strict` | Full type checking for a script |
| MCP | Model Context Protocol — how AI agents connect to Studio |
| Server Authority | Opt-in mode where the server simulates and clients predict |
| Creator Store | Roblox's marketplace for models, plugins, audio (free models may contain backdoors) |

## How to read the Engine API reference

Every class page under `create.roblox.com/docs/reference/engine/classes/` has the same parts. Knowing them saves hours:
- **Properties / Methods / Events / Callbacks** — callbacks (like `MarketplaceService.ProcessReceipt`) are *assigned*, not connected, and only one can exist.
- **Tags**: `Yields` (wrap in `pcall` and never call in tight loops), `Deprecated` (find the replacement linked on the page), `Not Replicated`, `Read Only`, `Not Browsable`, `Hidden`.
- **Security**: `None` (any script), `PluginSecurity` (plugins and command bar only), `RobloxScriptSecurity` (core scripts — you can't call it). If the API errors with "lacking capability", that's why.
- **Thread safety**: `Safe`, `Read Safe`, `Unsafe` — this is what decides whether you can call it after `task.desynchronize()` in Parallel Luau ([[Performance, Streaming and Mobile]]).
- **Code samples** at the bottom are often old (non-strict, sometimes `wait()`): read them for the API shape, then rewrite with `--!strict` and `task.*`.
- Append `.md` to most docs URLs for a plain-Markdown version that AI tools read cleanly.

## Luau-specific learning

| Topic | Where | Why it matters for strict games |
|---|---|---|
| Syntax, generics, type functions | luau.org (Getting Started, Type checking) | `--!strict` everywhere, `export type`, `typeof`, casts with `::` |
| New type solver | luau.org news + DevForum release notes | Changed inference and error messages in 2025–2026 ([[Luau Strict Typing and the New Type Solver]]) |
| Performance guide | luau.org (performance) | Table creation, upvalues, `table.create`, why `ipairs` is fine |
| RFCs | rfcs.luau.org | What's coming (and what AI tools may hallucinate as already shipped) |
| Standalone Luau | Lune docs | Scripts, tests and tooling outside Roblox ([[Luau Beyond Roblox - Lune and Standalone Tooling]]) |

## A 12-week study plan that ends with the simulator

The 8-week path above is the short version. This one is for a part-timer (about 6–8 hours a week) who wants to finish with the full strict, server-authoritative simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]. Each week has a "done when" so you know you can move on.

| Week | Focus | Done when | Read |
|---|---|---|---|
| 1 | Studio, Explorer/Properties, parts, Luau basics | You can explain Script vs LocalScript vs ModuleScript and where each runs | [[Luau Language Essentials]] |
| 2 | `task` library, events, tables, modules | No `wait`/`spawn`/`delay` in your code; one module returns a table of functions | [[Luau Language Essentials]] |
| 3 | `--!strict` and types | A module with `export type`s and zero type errors | [[Luau Strict Typing and the New Type Solver]] |
| 4 | Client vs server, remotes | A Click remote that the server rate-limits; a client spamming it gets nothing extra | [[Client-Server Architecture and Remote Security]], [[Remotes and Networking Patterns]] |
| 5 | Data | ProfileStore saving coins with session locking; rejoin keeps coins | [[DataStores, Session Locking and ProfileStore]] |
| 6 | Tooling | Project in Rojo (or Script Sync), Git, StyLua, selene, luau-lsp working | [[Studio Workflow, Tooling and Testing]], [[Template - Roblox Rojo Project]] |
| 7 | Pure logic + tests | `Economy.luau` with Lune specs that pass | [[Studio Workflow, Tooling and Testing]] |
| 8 | UI | HUD + shop that works on a phone and with a gamepad | [[UI Development]] |
| 9 | Eggs, odds, policy | Weighted rolls on the server, odds shown before purchase, `PolicyService` fail-closed | [[Monetisation Policy, Safety and Age Rules]] |
| 10 | Performance + mobile | MicroProfiler capture on a phone; pets animated client-side | [[Performance, Streaming and Mobile]] |
| 11 | Monetisation + localisation | One game pass, one dev product with idempotent `ProcessReceipt`; shop text uses keys | [[Monetisation]], [[Localisation of Roblox Games]] |
| 12 | Launch | Analytics funnel, exploit pass, publish, first update planned | [[Analytics, Live Ops and Events]], [[Discovery and the Algorithm]] |

After week 12 you have the whole simulator loop: click → coins → upgrades → rebirth → eggs/pets, with validated, rate-limited remotes and session-locked data.

## Worked example

A small exercise from week 4 of the plan: write the **token-bucket rate limiter** the simulator uses (`shared/Net/RateLimit.luau`) and the **`BuyUpgrade` server handler** that uses it, in strict Luau, without looking at the walkthrough. Then compare. It practises the three habits every Roblox system needs: types, never trusting the client, and cleaning up per-player state.

### Step 1 — Read the brief

- `RateLimit.new(rate: number, burst: number)` returns `{ allow: (player: Player) -> boolean }`.
- Each player has a bucket of up to `burst` tokens that refills at `rate` tokens per second. `allow` spends one token or returns `false`.
- Buckets are removed when the player leaves (no leak).
- `BuyUpgrade(id)` must: rate-limit, check `id` is a known upgrade, check max level, compute the cost **on the server**, spend coins, then raise the level.

### Step 2 — Try it yourself first

Give yourself 30–45 minutes. Write it in a new place or a Rojo project with `--!strict` on. Only then read the solution below.

### Step 3 — Solution: the rate limiter

Not run — check before use.

```lua
--!strict
-- shared/Net/RateLimit.luau
local Players = game:GetService("Players")

export type Limiter = {
	allow: (player: Player) -> boolean,
}

type Bucket = { tokens: number, last: number }

local RateLimit = {}

function RateLimit.new(rate: number, burst: number): Limiter
	assert(rate > 0 and burst >= 1, "rate must be > 0 and burst >= 1")
	local buckets: { [Player]: Bucket } = {}

	Players.PlayerRemoving:Connect(function(player: Player)
		buckets[player] = nil -- no per-player leak
	end)

	local function allow(player: Player): boolean
		local now = os.clock()
		local b = buckets[player]
		if not b then
			b = { tokens = burst, last = now }
			buckets[player] = b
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

### Step 4 — Solution: the server handler

Not run — check before use.

```lua
--!strict
-- server/Services/UpgradeService.luau (exercise version)
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Remotes = require(Shared.Net.Remotes)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local UpgradeService = {}

function UpgradeService:Start()
	local buy = Remotes.event("BuyUpgrade")
	local limiter = RateLimit.new(5, 8)

	buy.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		-- validate type and length before using it as a table key
		if typeof(rawId) ~= "string" or #rawId > 32 then
			return
		end
		local upgrade = Config.Upgrades[rawId]
		if not upgrade then
			return
		end
		local data = PlayerData.get(player)
		if not data then
			return -- profile not loaded (or already released)
		end
		local level = data.Upgrades[upgrade.id] or 0
		if level >= upgrade.maxLevel then
			return
		end
		local cost = Economy.upgradeCost(upgrade, level) -- server price, never the client's
		if not PlayerData.spendCoins(player, cost) then
			return
		end
		data.Upgrades[upgrade.id] = level + 1
		PlayerData.changed(player, "Upgrades")
	end)
end

return UpgradeService
```

### Step 5 — Check your version against this list

- [ ] `--!strict` at the top; no type errors; the remote argument is typed `unknown`, not `string`.
- [ ] Rate limit checked **first**, before any work.
- [ ] The id is type- and length-checked, then looked up in the server's `Config`.
- [ ] Cost comes from `Economy.upgradeCost`, never from a client argument.
- [ ] Spending and levelling happen only after every check passes.
- [ ] Buckets are cleared on `PlayerRemoving`.
- [ ] No `wait`, `spawn` or `delay`; `os.clock()` for timing.

### Step 6 — Break it on purpose

In *Test → Clients and Servers*, from a client command bar: fire `BuyUpgrade` with `nil`, `123`, `"ClickPower"` 100 times in one frame and a 1 MB string. Coins must drop only for the purchases the server allowed (about 8 at once, then 5 per second). If anything else happens, find out why before moving to week 5. More exercises like this: [[Cookbook - Luau and Roblox Recipes]], [[Errors and Fixes - Roblox and Luau]].

## What great looks like (skill levels you can check)

Use these as "can I actually do it" tests rather than "have I watched it". Each line is a task you finish without help in under an hour.

| Level | You can… |
|---|---|
| Beginner | Build an obby with checkpoints saved on the server; explain Script vs LocalScript vs ModuleScript; use `task.wait`; read an error in Output and find the line |
| Junior | Write a validated, rate-limited RemoteEvent handler; save data with ProfileStore; build a phone-friendly shop UI with `UIScale` and tweens; use `--!strict` with zero errors |
| Intermediate | Set up Rojo + Git + selene + StyLua + luau-lsp; write idempotent `ProcessReceipt`; build an egg system with server odds and an odds UI; profile a lag spike with the MicroProfiler |
| Advanced | Design a cross-server feature (MemoryStore queue + reserved servers); write a two-phase trade that can't dupe; tune streaming for a 100-player map; run Luau tests in CI; review someone else's remotes for exploits |
| Shipping | Publish with the right audience tier, analytics funnels, a weekly update cadence, and a clean exploit test plan |

## Fast track for experienced programmers

If you already code in JavaScript/TypeScript, Python or C#, skip the beginner videos and map concepts directly.

| You know | Luau / Roblox equivalent | Watch out |
|---|---|---|
| `const`/`let` | `local` (no block-scoped `const`; `table.freeze` for immutable tables) | Globals are a bug; always `local` |
| Arrays (0-based) | Tables used as arrays, **1-based**; `#t` length | `nil` in the middle breaks `#` |
| Objects / dicts | Tables with string keys | No `.length` for dicts; count manually |
| Classes | Metatables with `__index`, or plain modules of functions | Prefer modules + typed tables; avoid deep inheritance |
| `async`/`await`, Promises | Yielding functions (`*Async` methods yield the thread); `task.spawn`/`task.defer`; optional Promise library | Never yield inside an `UpdateAsync` transform |
| Events (EventEmitter, C# events) | `RBXScriptSignal` `:Connect`, `:Once`, `:Wait`; a Signal library for your own | Disconnect or destroy to avoid leaks |
| `try/catch` | `pcall` / `xpcall` | Wrap every network/DataStore/Marketplace call |
| TypeScript types | `--!strict`, `export type`, generics, `typeof`, `::` casts | The new type solver changes some inference ([[Luau Strict Typing and the New Type Solver]]) |
| npm / pip | Wally packages, pinned in `wally.toml` | Review updates like any dependency |
| Unit tests | Jest Lua or Lune-based tests | Keep game rules in pure modules so they're testable |
| Server API + client app | Server Scripts + LocalScripts over Remotes | The client is hostile — server authority always ([[Client-Server Architecture and Remote Security]]) |

Week 1: Luau syntax + the client/server model + remotes. Week 2: data and purchases. Week 3: Rojo, types and tests. Week 4: ship a small game.

## Code: practise Luau outside Studio with Lune

Lune runs Luau scripts from the terminal — good for practising language features, writing tests, and building small tools ([[Luau Beyond Roblox - Lune and Standalone Tooling]]). This one simulates an economy curve and prints how long each upgrade takes, a useful design check.

Not run — check before use. Lune's standard library names (`@lune/process`) are as recorded in the Lune docs; check your installed version.

```lua
--!strict
-- tools/economy_sim.luau   run with: lune run tools/economy_sim
local process = require("@lune/process")

type Upgrade = { name: string, baseCost: number, growth: number, incomeBonus: number }

local UPGRADES: { Upgrade } = {
	{ name = "Click Power", baseCost = 25, growth = 1.15, incomeBonus = 1 },
	{ name = "Auto Collector", baseCost = 250, growth = 1.2, incomeBonus = 8 },
}

local function cost(u: Upgrade, level: number): number
	return math.floor(u.baseCost * u.growth ^ level)
end

local targetLevel = tonumber(process.args[1]) or 20
local income = 1 -- coins per second at start
local coins, t = 0, 0
local levels: { [string]: number } = {}

while true do
	-- buy the cheapest available upgrade when affordable
	local best: Upgrade? = nil
	for _, u in UPGRADES do
		local lvl = levels[u.name] or 0
		if lvl < targetLevel and (best == nil or cost(u, lvl) < cost(best, levels[best.name] or 0)) then
			best = u
		end
	end
	if not best then
		break
	end
	local b = best :: Upgrade
	local price = cost(b, levels[b.name] or 0)
	local waitSec = math.max(0, (price - coins) / income)
	t += waitSec
	coins = coins + waitSec * income - price
	levels[b.name] = (levels[b.name] or 0) + 1
	income += b.incomeBonus
	print(("%7.1f min  %-15s -> L%-3d  income %d/s"):format(t / 60, b.name, levels[b.name], income))
end
print(("All upgrades to level %d after %.1f hours"):format(targetLevel, t / 3600))
```

Exercise: change `growth` to 1.25 and see how much longer the late game takes. This is the same maths as [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]], tested in seconds instead of hours of playtesting.

## Second worked example: learn by rebuilding one mechanic from a hit

Pick one mechanic from a game you like, and rebuild it safely in a blank place. Example: **Grow a Garden-style rotating seed shop** ([[Making a Roblox Trend Game Fast]]).

1. **Observe** (30 min): play the original, write down what the player sees — refresh timer, rarity, per-item limits, same stock in every server.
2. **Specify** (15 min): "Stock changes every 5 minutes, same in all servers, rarer items less often, max N per player per window, prices in coins."
3. **Build** (2 h): server module with a seeded `Random` per time window, a validated `Buy` remote, a client countdown.
4. **Break** (30 min): fire `Buy` for an out-of-stock item, spam it, change the client clock — nothing should work that shouldn't.
5. **Compare** with the vault's version and note differences in a learning log.
6. **Never copy assets or names** from the original — mechanics are fine to learn from; art, names and code are not yours.

Repeat with a different mechanic each week: a steal-and-carry system, a night cycle with a monster, a hatch reveal ([[Animation and VFX in Roblox]]), a weekly leaderboard ([[Global Leaderboards with OrderedDataStore]]).

## Common AI mistakes when teaching Roblox
- **Recommending archived libraries** (Knit, Roact, TestEZ, DataStore2) as the way to start.
- **Writing beginner examples with `wait()`** or `game.Players.LocalPlayer` in server scripts.
- **Explaining remotes without validation** — every beginner example should show rate limit → validate → act.
- **Inventing APIs** or treating Luau RFCs as shipped. Point to the engine reference page instead.
- **Suggesting free models** as a learning shortcut without warning about backdoors ([[Free Models, Plugins and Backdoors - Staying Safe]]).
- **Skipping multiplayer testing** in tutorials. Always show *Clients and Servers* testing.

## Pitfalls
- **Tutorial hell** — watching without building. Build each week's project even if ugly.
- **Learning from free models** — many contain backdoors (`require(assetId)` to unknown modules, `loadstring`). Inspect every script before using Creator Store models.
- **Copy-pasting AI code** that trusts the client. Validate.
- **Skipping multiplayer testing** — use Test → Clients and Servers from week 2.
- **Learning archived libraries first** — Knit, Roact and TestEZ tutorials are everywhere but the projects are archived; learn plain modules, then React-Lua/Fusion/Vide and Jest-Lua ([[Reference Repos - Roblox and Luau]]).
- **Trusting AI answers about "new" APIs** — check the API reference page; models invent properties and mix in RFCs that haven't shipped.
- **Copying docs code samples as-is** — many are non-strict and older; rewrite with `--!strict` and `task.*`.

## FAQ

**Q: What's the single best place to start?**
The Creator Docs tutorials and the Engine API reference, alongside this vault's [[Roblox Development MOC]] reading order. Use videos to see things done, docs to confirm they're still right.

**Q: How do I know a tutorial is too old?**
Look for `wait()`, `spawn()`, `Humanoid:LoadAnimation`, `BodyVelocity`, Knit or DataStore2 — see the table above. Anything before about 2022 needs checking line by line.

**Q: Do I need to learn Lua 5.1 first?**
No. Learn Luau directly: it's a superset with types, `continue`, compound assignment, string interpolation and generalised iteration, and the Roblox docs assume Luau.

**Q: Should a beginner use `--!strict` straight away?**
Yes, from week 3 of the plan. The errors teach you where nil and wrong types sneak in, and the example projects are strict-only.

**Q: Is it worth learning Rojo as a beginner?**
After you're comfortable in Studio (about week 6). Rojo plus Git is how you'll keep code safe, use packages and run tests; Script Sync is the lighter first step.

**Q: Which DevForum categories should I follow?**
Announcements, Release Notes / Weekly Recaps and Community Resources. Turn on email or watch for Announcements so policy changes (odds, age rules, links) don't surprise you.

**Q: Can I learn by reading free models from the Creator Store?**
Carefully. Many contain backdoors (`require(assetId)`, `getfenv`, `loadstring`); read the source before inserting into a real place, and prefer open-source repos on GitHub.

**Q: How can an AI assistant help me learn without doing it all for me?**
Ask it to explain a script, review your exercise solution against [[Client-Server Architecture and Remote Security]], or generate test cases — then write the code yourself, as in the worked example above.

**Q: I already know another language. Where do I start?**
Use the fast-track table above, then go straight to [[Client-Server Architecture and Remote Security]] and [[Remotes and Networking Patterns]] — the client/server trust model is the part that's new, not the syntax.

**Q: How do I practise Luau without opening Studio?**
Lune runs Luau scripts from the terminal (example above). Good for maths, data transforms, tests and tooling.

**Q: How do I know I'm ready for a paid commission or a team?**
When you can do the "Intermediate" row of the skill table without help, and you have one published game with saving and purchases ([[Team Create, Collaboration and Hiring Roblox Devs]]).

## Unverified / changes fast
- Lune standard library module names — check the Lune docs for your version.
- Community member counts and r/robloxgamedev details — snapshots, **unverified** for 2026-11.
- Creator Roadmap URL — **verify**.
- luau.org page names (Getting Started, Type checking, performance) — site layout changes; **verify** paths.

## Real-world references
- [[Official Documentation Directory]] — every official doc hub this vault relies on.
- [[Talks, Courses and Channels Worth Your Time]] — RDC talks, courses and channels beyond the list here.
- [[Blogs, Newsletters and Communities]] — newsletters and communities to follow.
- [[Reference Repos - Roblox and Luau]] — open-source code to read, with archived/maintained status.
- [[Cookbook - Luau and Roblox Recipes]] and [[Template - Roblox Rojo Project]] — copyable patterns once you're building.
- Roblox Creator Docs — https://create.roblox.com/docs
- Luau language site — https://luau.org
- Roblox DevForum — https://devforum.roblox.com

## Sources
- https://create.roblox.com/docs/projects/external-tools.md
- https://create.roblox.com/docs/en-us/studio/mcp — `http_get` docs tool (checked 2026-11)
- https://luau.org/news
- https://devforum.roblox.com/t/any-good-roblox-scripting-youtubers-that-explain-advance-apis-and-stuff/452984
- https://devforum.roblox.com/t/recommended-youtube-channels-for-scripting-beginners/332483
- https://www.creation.dev/tools/youtube-channels
- https://www.classcentral.com/report/?p=91016
- https://devforum.roblox.com/t/what%E2%80%99s-the-best-way-to-learn-lua-scripting/2794280
- https://discord.com/servers/hiddendevs-roblox-211228845771063296
- https://discord.com/servers/rodevs-roblox-developers-601117178896580608
- https://thehiveindex.com/communities/hiddendevs-roblox/
- https://about.roblox.com/newsroom/2016/11/introducing-roblox-studio-tutorials — official YouTube scripting playlist (search result, 2026-12-01)
- https://devforum.roblox.com/t/lua-scripting-starter-guide/394618 — community list of learning sources incl. AlvinBlox, TheDevKing, GnomeCode (search result, 2026-12-01)

## Related
- [[Roblox Development MOC]] · [[Learning Hubs & Communities]] · [[Roblox Dev Tooling]]
- [[Luau Language Essentials]] · [[Studio Workflow, Tooling and Testing]] · [[Frameworks and Libraries]]
- [[AI Tools for Devs & Artists]] · [[Working with AI Coding Assistants]]
- [[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]] · [[Luau Beyond Roblox - Lune and Standalone Tooling]] · [[Making a Roblox Trend Game Fast]]
