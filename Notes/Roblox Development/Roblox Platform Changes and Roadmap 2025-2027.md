---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, roadmap, news]
source: claude-chat
cssclasses: [sec-roblox]
type: reference
summary: "Dated timeline of Roblox platform, engine, policy and payout changes from 2025 to the RDC 2026 roadmap for 2027, with what each change means for a game you are building now and a watchlist of things to re-check."
use-when: ["checking whether a Roblox feature or rule is live yet", "planning a game that ships in 2027", "updating an older game for 2026 rule and engine changes", "explaining to an AI which Roblox changes happened when"]
stack: [roblox]
level: beginner
---

# Roblox Platform Changes and Roadmap 2025-2027

> [!summary] TL;DR
> - 2025: Creator Rewards replaced Premium Payouts (24 Jul), DevEx to $0.0038/Robux (from 5 Sep), record 47M concurrent, new Luau type solver (20 Nov).
> - 2026 big shifts: **age-checked chat** (7 Jan), **per-experience DataStore limits** (Apr) then unified with Open Cloud + 500 MB storage (29 Jul), **Input Action System** full release (Jun), **Server Authority** full release (9 Jul), **28-day retention discovery** (15 Jun), **+42% DevEx** for US 18+ spend (8 Jun), built-in **Studio MCP**.
> - RDC 2026 (11 Sep) roadmap: late 2026 2D/UI features, auto collision, Roblox Wallet; 2027 Branch and Merge, creation persistence, offline solo play, motion-matching movement, Roblox Card.
> - Roadmap dates slip; build on what is live and keep a fallback.

## Use this note when
- You need to know if something is live, beta or only announced.
- You're bringing an older game up to date.
- Read instead: the topic notes linked in each row for details.

## Timeline

| Date | Change | Note |
|---|---|---|
| Apr 2025 | Regional pricing for passes; rewarded video ads launch | [[Monetisation]] |
| Jun 2025 | Regional pricing for avatar items | |
| 24 Jul 2025 | **Creator Rewards** replaces Engagement-Based (Premium) Payouts | [[Monetisation]] |
| Aug 2025 | Input Action System client beta (publishable) | [[UI Development]] |
| Aug–Oct 2025 | Grow a Garden ~22M CCU, Steal a Brainrot ~25M CCU; platform 47M | [[Trending Genres and Top Games 2025-2026]] |
| 5 Sep 2025 | New DevEx rate applies to Robux earned from this date ($0.0038) | |
| Sep 2025 (RDC 25) | DevEx +8.5% → $380 per 100k R$ announced | |
| 20 Nov 2025 | New Luau type solver general release; nonstrict default | [[Luau Strict Typing and the New Type Solver]] |
| Late 2025 | Server Authority Studio Beta; Script Sync beta | [[Combat, Hitboxes and Server Authority]] |
| 7 Jan 2026 | Age check required for chat globally; type solver Beta toggle removed | [[Monetisation Policy, Safety and Age Rules]] |
| 23 Feb 2026 | Social links only for age-checked 13+; no in-game external links | |
| Feb–Apr 2026 | Built-in Studio MCP server; Assistant "goes agentic" | [[Studio Workflow, Tooling and Testing]] |
| Mar 2026 | Age check needed for Team Create | |
| Apr 2026 | Per-experience DataStore limits enforced | [[DataStores, Session Locking and ProfileStore]] |
| 13 Apr 2026 | New publishing requirements and evaluation process announced (personal / 16+ / all ages tiers) | [[Your First Roblox Game in a Weekend]] |
| 30 Apr 2026 | **Roblox Plus** subscriptions available (replacing Premium over time); +42% US 18+ DevEx announced | [[Pricing Robux Products and DevEx Maths]] |
| 11 May 2026 | Refundable **1,000 Robux per-game fee** added as an alternative to Plus/Premium for all-ages publishing | |
| 19 May 2026 | Publishing tiers live: all-ages needs ID verification, 2-Step Verification, Plus/Premium or the fee, and passing an evaluation with age-checked 16+ players first; ~100,000 existing creators got 6 months of Plus | [[Monetisation Policy, Safety and Age Rules]] |
| 30 May 2026 | Cross-game developer product sales disabled | [[Monetisation]] |
| 8 Jun 2026 | +42% DevEx for US 18+ spend in eligible (R15) games | |
| 15 Jun 2026 | Discovery moves to 28-day retention signals | [[Discovery and the Algorithm]] |
| 29 Jun 2026 | Input Action System full release (+ converted player scripts) | [[Performance, Streaming and Mobile]] |
| 9 Jul 2026 | **Server Authority** full release (opt-in via `Workspace.AuthorityMode`) | [[Combat, Hitboxes and Server Authority]] |
| 14 Jul 2026 | UGC upload fee 80 R$ per item | |
| Jul 2026 | Animation Graphs live; Studio CLI docs; CPU-time-by-category performance graph | |
| 29 Jul 2026 | DataStore unified game + Open Cloud budget live; baseline storage 500 MB | [[DataStores, Session Locking and ProfileStore]] |
| Aug 2026 | Type solver error-message and inference fixes | |
| 11 Sep 2026 (RDC 26) | See below | |
| 24 Sep 2026 | Roblox Plus: one free private server per game | |
| ~12 Oct 2026 | Guided publishing flow (age questions cut from up to 30 to one for most games) and **Invite Early Testers** (up to 10 age-checked friends or group members before release) — reported by secondary sources; matches the RDC 2026 roadmap | [[Your First Roblox Game in a Weekend]] |
| 29 Oct 2026 | Input Action Manager editor full release (DevForum announcement, confirmed 2026-11-28) | [[Studio Workflow, Tooling and Testing]] |
| Nov 2026 | `ClipsDescendantsSupportsRotation` property removed (behaviour default); Highly Engaged Player threshold 250 → 100 (announced for November) | [[UI Development]] |

## RDC 2026 roadmap (announced 11 Sep 2026)

**Late 2026**
- 2D features: orthographic camera, animated image containers, sprite-sheet import, UI blur, text shadows, better gradients.
- Auto-generated collision with debug overlay; new primitives (Cone, Capsule, Disc) + rounded parts.
- Min draw distance 500 studs even on low-end.
- Scene Generation, NPC Dynamic Behavior (AI), instant Asset Moderation feedback, Observability Platform, Player Support tool.
- Pre-roll video ads (coming soon), **Roblox Wallet** daily USD payouts (US 18+), Play on the Web (Chrome), push notifications, pre-set Quick Words.
- Early testing: invite up to 10 age-checked friends before publishing; simplified maturity question for 16+ reach.

**2027**
- Early: in-game creation persistence (save player-built assets), **Branch and Merge** for places, Test Teleports, silhouette-preserving layered clothing, new default movement (motion matching).
- Mid: material layering & response, terrain scattering/splines/decals, Animation Graph state machines + Luau expressions, **offline solo play**.
- Roblox Card (2027).

Platform stats quoted at RDC 2026: 123M daily users (+10% YoY), ~$1.7B creator DevEx earnings over 12 months.

## What it means for a game you build now

| Change | Action today |
|---|---|
| Age-checked chat | Design social loops that work without text (quick chat, emotes, trade UIs) |
| 28-day retention discovery | Build return hooks (offline progress, daily rewards) before launch |
| DataStore unified budget | Count Open Cloud tools against your budget; use ProfileStore; watch the dashboard |
| Server Authority | Consider for competitive PvP; keep classic validation for simulators |
| Input Action System | New input code uses `InputAction`s with keyboard/gamepad/touch bindings |
| Type solver | `--!strict` + try `UseNewLuauTypeSolver` on new projects |
| Studio MCP | Let an AI agent explore, edit and playtest; review its code |
| +42% DevEx (US 18+) | Mature, high-fidelity (R15) games for older players earn more per Robux |
| Late-2026 UI features | Don't depend on UI blur/text shadows until they're in release notes |
| 2027 offline play / creation persistence | Keep game rules in pure modules so they can run without a server later (speculative) |

## Deprecations and removals to act on

| Old thing | Status | Replace with |
|---|---|---|
| Engagement-Based (Premium) Payouts | Replaced 24 Jul 2025 | Creator Rewards (engagement + Active Spender) |
| Cross-game developer product sales | Disabled 30 May 2026 | Products owned by the selling experience; Robux transfers |
| Studio "New Type Solver" Beta toggle | Removed 7 Jan 2026 | `UseNewLuauTypeSolver` place property (strict projects) |
| In-game Discord/X links | Hidden from 23 Feb 2026 (`GetExternalLinkReference` returns empty) | Roblox Group, game description |
| `StarterGui.ClipsDescendantsSupportsRotation` | Property removed Nov 2026 (behaviour is default) | Nothing — delete references |
| Old camera `InputAction` under Server Authority | Broke at full release (9 Jul 2026) | `Player:GetCameraState()` |
| Separate Open Cloud DataStore limits | Merged 29 Jul 2026 | One per-experience budget |
| Knit framework | Archived 31 Jul 2024 | Light loader + RbxUtil ([[Frameworks and Libraries]]) |
| TestEZ | Legacy | Jest Lua ([[Studio Workflow, Tooling and Testing]]) |
| DataStore2 / berezaa method | Legacy (migration packages offered) | ProfileStore |

### More migrations to know (added 2026-11-28)

| Old thing | Status as of 2026-11 | Replace with |
|---|---|---|
| Legacy chat (`Chat` service, Lua chat modules, `Chat:Chat`) | Removal announced in 2024 with a 30 Apr 2025 target; experiences auto-migrated to **TextChatService** | `TextChatService`, `TextChannel:DisplaySystemMessage`, `TextChatService.OnIncomingMessage` |
| Custom chat UIs that read message text | A 2026-10-22 DevForum post (reported by GameBusiness.jp 2026-10-23) introduces a **"platform-integrated chat"** model, mandatory from **May 2027**, where games can't read chat content directly — **unverified** | Built-in chat window, TextChatCommands, bubble customisation via `BubbleChatConfiguration` |
| `Sound` objects for everything | Still supported; the **new audio API** (`AudioPlayer`, `AudioEmitter`, `AudioListener`, `AudioDeviceOutput`, `Wire`, effects) is the path for spatial voice, effects chains and mixing. Deprecation of `Sound` — **not announced** as far as checked | New audio API for new systems ([[Audio and Sound Design on Roblox]]) |
| `MarketplaceService:GetProductInfo` | Some 2026 docs show `GetProductInfoAsync`; the game passes guide's sample still used `GetProductInfo` on 2026-12-01 — check which one Studio flags as deprecated | Whichever the current reference marks as non-deprecated |
| `AnalyticsService:Fire*` methods (`FireCustomEvent`, `FireEvent`, `FireLogEvent`…) | Deprecated (reference checked 2026-12-01) | `LogCustomEvent`, `LogFunnelStepEvent`, `LogEconomyEvent`, `LogProgressionEvent`, `LogOnboardingFunnelStepEvent` |
| `AdService:ShowVideoAd` / `VideoAdClosed` | Deprecated | Rewarded video via `AdService:ShowRewardedVideoAdAsync` ([[Monetisation]]) |
| Hard-coded Robux prices in UI | Wrong under regional pricing / price optimisation | `GetProductInfoAsync` + Managed Pricing |
| `UserInputService`/`ContextActionService` bindings | Still work | Input Action System (`InputContext`, `InputAction`, `InputBinding`) for new input |
| Old type solver | Still default for non-strict scripts | `UseNewLuauTypeSolver` ([[Luau Strict Typing and the New Type Solver]]) |

## How to keep up
- **DevForum → Announcements** and the **Weekly Recap** posts: everything in this table first appeared there. Look for "[Studio Beta]", "[Client Beta]" and "[Full Release]" tags — only Full Release is safe to build a launch on.
- **Release notes** (create.roblox.com/docs/release-notes and `/docs/updates/<date>`): per-version engine changes, including type solver fixes.
- **Roblox newsroom** (about.roblox.com/newsroom): payouts, safety and policy — usually with a dated effective day.
- **RDC** (September each year): the next 12–18 months of roadmap. Treat dates as targets.
- When you update a note in this vault after a change, also update `verified:` in its frontmatter and this timeline.

## Status vocabulary

| Label | Meaning for you |
|---|---|
| Studio Beta | Only you see it in Studio (opt in under Beta Features); can't publish |
| Client Beta | Can publish; players get it; APIs may still change |
| Full Release | Stable API; safe for launches |
| Announced / roadmap | Not usable; plan only |
| Deprecated | Still works; will be removed; migrate |

## Watchlist (re-check before relying on)
- Whether strict projects default to the new type solver and when the old solver is removed.
- Roblox Wallet eligibility and DevEx changes in 2027 (rumour of US DevEx ending — **unverified**).
- Late-2026 2D/UI features actual release.
- Branch and Merge, Test Teleports dates.
- Paid random items and maturity policies (pages update without dates).

## Worked example

A **2026-11 migration pass** on the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: find deprecated APIs, move hatch announcements to TextChatService, play the hatch sound through the new audio API, add a server-side feature-flag module so risky changes can be switched off without a republish, remove hard-coded prices for price optimisation, and record the Server Authority decision. Do it on a branch; one commit per step.

### Step 1 — Audit with a grep list

Run from the repo root (Rojo layout, `src/`):

Not run — check before use.

```bash
# Deprecated or risky patterns -> fix list
rg -n --glob '*.luau' -e 'game:GetService\("Chat"\)' -e ':Chat\(' -e 'ChatService' src/
rg -n --glob '*.luau' -e 'GetProductInfo\(' -e 'ShowVideoAd' -e 'VideoAdClosed' src/
rg -n --glob '*.luau' -e 'R\$ ?[0-9]' -e '"[0-9]+ Robux"' src/          # hard-coded prices
rg -n --glob '*.luau' -e 'ClipsDescendantsSupportsRotation' -e 'wait\(' -e 'spawn\(' -e 'delay\(' src/
rg -n --glob '*.luau' -e 'PromptProductPurchaseFinished' src/            # must not grant
rg -n --glob '*.luau' -L -e '^--!strict' src/                             # files missing --!strict
```

Replace bare `wait`/`spawn`/`delay` with `task.wait`/`task.spawn`/`task.delay` while you're there.

### Step 2 — Rare-hatch announcements through TextChatService

The server decides what happened; the client displays it as a **system message** (no player text, so nothing to filter).

Not run — check before use.

```lua
--!strict
-- server/Services/EggService.luau (after a successful rare roll)
local announce = Remotes.event("RareHatch")
local RARE = { Dragon = true }
local lastAnnounce = 0

local function maybeAnnounce(player: Player, petId: string)
	if not RARE[petId] or os.clock() - lastAnnounce < 5 then
		return -- server-wide throttle: at most one announcement per 5 s
	end
	lastAnnounce = os.clock()
	announce:FireAllClients(player.DisplayName, petId) -- names only; no user-typed text
end
```

Not run — check before use.

```lua
--!strict
-- client/Controllers/ChatAnnounceController.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TextChatService = game:GetService("TextChatService")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local Config = require(ReplicatedStorage.Shared.Config)

local ChatAnnounceController = {}

function ChatAnnounceController:Start()
	local channels = TextChatService:WaitForChild("TextChannels")
	local general = channels:WaitForChild("RBXGeneral") :: TextChannel
	Remotes.event("RareHatch").OnClientEvent:Connect(function(name: unknown, petId: unknown)
		if typeof(name) ~= "string" or typeof(petId) ~= "string" then
			return
		end
		local def = Config.Pets[petId]
		if not def then
			return
		end
		-- Escape rich text in display names before inserting.
		local safe = string.gsub(name, "[<>&]", "")
		general:DisplaySystemMessage(`<font color="#FFD54A">{safe} hatched a {def.name}!</font>`)
	end)
end

return ChatAnnounceController
```

Players who can't chat (age-check rules) still see system messages in the chat window if it's visible to them — **unverified** for every age band; also show a short toast in your own UI.

### Step 3 — Hatch sound on the new audio API

Not run — check before use.

```lua
--!strict
-- client/Controllers/HatchAudioController.luau  (2D UI sound: player -> wire -> device output)
local SoundService = game:GetService("SoundService")

local HatchAudioController = {}

local player: AudioPlayer
function HatchAudioController:Start()
	player = Instance.new("AudioPlayer")
	player.Asset = "rbxassetid://0" -- YOUR_AUDIO_ID (licensed / your own upload)
	player.Volume = 0.8
	player.Parent = SoundService

	local output = Instance.new("AudioDeviceOutput")
	output.Parent = SoundService

	local wire = Instance.new("Wire")
	wire.SourceInstance = player
	wire.TargetInstance = output
	wire.Parent = player
end

function HatchAudioController.play()
	if player.IsPlaying then
		player.TimePosition = 0
	end
	player:Play()
end

return HatchAudioController
```

For in-world (3D) sound, wire the `AudioPlayer` to an `AudioEmitter` under the egg part; the default `AudioListener` on the camera hears it. Property and class names are per the 2025–2026 audio API docs — **check** against the reference before shipping. Keep the old `Sound` path if you rely on `SoundGroup` mixing that you haven't rebuilt.

### Step 4 — Server-side feature flags

A tiny module so a broken new egg or event can be turned off by editing one value. Roblox's live **Configs** feature is in the engine reference (checked 2026-12-01): `ConfigService:GetConfigAsync()` and `GetConfigForPlayerAsync(player)` return a `ConfigSnapshot` with `GetValue(key)`, `GetValueChangedSignal(key)`, `Refresh()`, an `UpdateAvailable` event and an `Outdated` property; `SetTestingValue`/`ClearTestingValue` help in Studio. The module below falls back to defaults if the call fails. A cleaner version keeps one snapshot, listens to `UpdateAvailable`, then calls `Refresh()` instead of polling.

Not run — check before use.

```lua
--!strict
-- server/Flags.luau
export type FlagName = "NewEggEnabled" | "WinterEvent" | "RareHatchAnnounce"

local DEFAULTS: { [FlagName]: boolean } = {
	NewEggEnabled = false,
	WinterEvent = false,
	RareHatchAnnounce = true,
}

local values: { [string]: boolean } = table.clone(DEFAULTS) :: any

local Flags = {}

function Flags.on(name: FlagName): boolean
	return values[name] == true
end

-- Optional live source. Wrapped so a missing service/API never breaks the game.
function Flags.refresh()
	local okService, service = pcall(function()
		return game:GetService("ConfigService" :: any)
	end)
	if not okService or not service then
		return
	end
	local ok, config = pcall(function()
		return (service :: any):GetConfigAsync()
	end)
	if not ok or config == nil then
		return
	end
	for name in DEFAULTS do
		local okGet, v = pcall(function()
			return (config :: any):GetValue(name)
		end)
		if okGet and typeof(v) == "boolean" then
			values[name] = v
		end
	end
end

function Flags.start()
	task.spawn(function()
		while true do
			Flags.refresh()
			task.wait(60)
		end
	end)
end

return Flags
```

Use it at the edges: `if not Flags.on("NewEggEnabled") then return end` in the hatch handler for the new egg, and hide its UI from the client via a replicated attribute (`workspace:SetAttribute("Flag_NewEggEnabled", ...)`). Flags are server truth; the client never decides.

### Step 5 — Price optimisation readiness

1. Delete every hard-coded price found in Step 1; the shop uses `GetPrices` from [[Monetisation]]'s ShopService.
2. Creator Hub → Monetization → **Managed Pricing**: opt in for passes and products (covers regional pricing and price tests).
3. Log `receipt.CurrencySpent` (not your list price) in revenue analytics.
4. If you add trading or gifting later, use the User Price Level API to prevent regional-price arbitrage ([[Monetisation Policy, Safety and Age Rules]]).

### Step 6 — Record the Server Authority and type-solver decisions

| Decision | Simulator choice (2026-11) | Why |
|---|---|---|
| `Workspace.AuthorityMode` | Leave classic | No physics PvP; remotes are already intent-only and validated |
| Revisit when | Adding PvP stealing/obby races | Server Authority stops movement exploits there ([[Combat, Hitboxes and Server Authority]]) |
| `UseNewLuauTypeSolver` | On for this project | All files `--!strict`; fix new errors before publishing |
| Input | Click button + `InputAction` "Collect" bound to mouse, gamepad ButtonR2, touch | Input Action System is full release (29 Jun 2026) |

### Step 7 — Verify

Run the multi-client exploit pass from the walkthrough again, hatch a Dragon in a 2-player test (announcement appears once, sound plays), flip `NewEggEnabled` default to `false` and confirm the new egg's remote refuses, and check the shop shows fetched prices. Update this note's timeline and `verified:` date if anything you relied on changed.

## What great looks like (a game that is "current" as of 2026-12)

| Area | Check |
|---|---|
| Publishing | Audience tier chosen deliberately (16+ or all ages); owner meets the tier's requirements; maturity answers honest; early testers used before public release |
| Social | Every social feature works without text chat; chat customisation uses TextChatService only; no off-platform links in the experience |
| Data | ProfileStore or an equivalent session lock; DataStore budget dashboard checked; Open Cloud tools rate-limited against the shared budget |
| Monetisation | Prices fetched at runtime; Managed Pricing considered; `ProcessReceipt` idempotent; odds shown for paid random items; no cross-game product sales |
| Input | New input on the Input Action System; touch, gamepad and keyboard bindings tested |
| Code | `--!strict` everywhere; new type solver on for strict projects; no `wait`/`spawn`/`delay`, legacy chat, `BodyVelocity`, `Humanoid:LoadAnimation`, `AnalyticsService:Fire*` |
| Ops | Server management restarts with delay; live config via `ConfigService` or a DataStore key; analytics funnels and economy events live |
| Re-engagement | Experience events and opt-in notifications used for real events only |

## Code: migration checker for a Rojo repo (CI)

Extends the Step 1 grep list into a script that fails CI when deprecated APIs come back (AI assistants trained on old tutorials reintroduce them).

Not run — check before use. Python 3.10+.

```python
#!/usr/bin/env python3
"""ci/deprecations.py — fail on deprecated Roblox APIs in src/."""
import re, sys, pathlib

RULES = [
    (r"(?<![\w.:])wait\s*\(", "use task.wait"),
    (r"(?<![\w.:])spawn\s*\(", "use task.spawn"),
    (r"(?<![\w.:])delay\s*\(", "use task.delay"),
    (r"GetService\(\s*[\"']Chat[\"']\s*\)", "legacy Chat service; use TextChatService"),
    (r"\bBody(Velocity|Gyro|Position|AngularVelocity)\b", "use LinearVelocity / AlignOrientation / AlignPosition / AngularVelocity"),
    (r"Humanoid\s*:\s*LoadAnimation|\bhum\w*\s*:\s*LoadAnimation", "use Animator:LoadAnimation"),
    (r"AnalyticsService\s*:\s*Fire\w+", "use AnalyticsService:Log* methods"),
    (r"ShowVideoAd\b|VideoAdClosed\b", "use rewarded video ads API"),
    (r"ClipsDescendantsSupportsRotation", "property removed Nov 2026"),
    (r"ReserveServer\b|ReservedServerAccessCode", "use TeleportOptions.ReservedServerId"),
]
bad = 0
for path in pathlib.Path("src").rglob("*.luau"):
    text = path.read_text(encoding="utf-8")
    if not text.lstrip().startswith("--!strict"):
        print(f"{path}:1: missing --!strict"); bad += 1
    for n, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith("--"):
            continue
        for rx, fix in RULES:
            if re.search(rx, line):
                print(f"{path}:{n}: {fix}"); bad += 1
print(f"{bad} issue(s)")
sys.exit(1 if bad else 0)
```

## Common AI mistakes
- **Citing pre-2025 tutorials** (legacy chat, `wait()`, Knit, DataStore2) as current practice.
- **Treating RDC roadmap items as live** (Branch and Merge, offline play, Roblox Card).
- **Saying "Premium payouts"** — replaced by Creator Rewards on 24 Jul 2025.
- **Ignoring publishing tiers** — a new game reaches age-checked 16+ players first; all ages needs the requirements and evaluation.
- **Forgetting the shared DataStore budget** when building Open Cloud dashboards.
- **Stating DevEx as $0.0035** (pre-5 Sep 2025 rate) or forgetting the US 18+ rate.

## Pitfalls
- **Treating RDC announcements as shipped** → check release notes and DevForum "[Full Release]" posts.
- **Old tutorials** (pre-2025) miss most of this table; prefer docs and recent DevForum posts ([[Learning Resources]]).
- **Migrating everything at once** → one change per commit and per publish, so a regression points at one cause.
- **Client-decided feature flags** → exploiters flip them; flags live on the server.
- **Building a custom chat that reads message text** → likely to break under the announced 2027 platform-integrated chat (**unverified** date); prefer built-in chat customisation.
- **Assuming roadmap dates** ("Branch and Merge early 2027") in a launch plan → keep a fallback that works with today's tools.

## FAQ

**Q: Is legacy chat still usable in 2026?**
No — Roblox moved experiences to TextChatService after the 2025 removal deadline. Use `TextChatService` APIs for system messages, commands and bubble styling.

**Q: Do I have to rewrite all `Sound` objects for the new audio API?**
Not as of 2026-11-28: no `Sound` deprecation was found. Use the new API for new systems that need effects chains, voice or advanced spatial audio ([[Audio and Sound Design on Roblox]]).

**Q: Should a simulator turn on Server Authority?**
Usually not — it's aimed at physics/movement-heavy competitive games. Simulators get more from intent-only, validated remotes; revisit if you add PvP movement.

**Q: Did the DevEx rate change after June 2026?**
A 2026-11-28 search found no change after the +42% US 18+ boost (8 Jun 2026); the standard rate is $0.0038 per earned Robux ([[Monetisation]]).

**Q: When is the new type solver the default for everything?**
Not announced as a firm date as of 2026-11 — it's general release (20 Nov 2025) and opt-in via `UseNewLuauTypeSolver` for strict projects ([[Luau Strict Typing and the New Type Solver]]).

**Q: What's the fastest way to hear about breaking changes?**
Follow DevForum **Announcements** and the weekly recap; check release notes before each publish; read RDC recaps every September.

**Q: Will offline solo play (2027) affect how I write server code?**
Speculative — keeping rules in pure modules (like `Economy.luau`) is cheap insurance either way. Don't design around it until there's a Studio Beta.

**Q: Does the DataStore budget change affect ProfileStore?**
Yes in the sense that ProfileStore's reads/writes and any Open Cloud tools share one per-experience budget since 29 Jul 2026; ProfileStore's batching keeps a simulator well inside it ([[DataStores, Session Locking and ProfileStore]]).

## Real-world references
- [[Official Documentation Directory]] — release notes, engine reference, Creator Hub docs
- [[Platform Policies and Guidelines Directory]] — policy pages that change without dates
- [[Errors and Fixes - Roblox and Luau]] — errors that appear after migrations (type solver, IAS)
- [[Template - Roblox Rojo Project]] — project layout and lint setup used by the migration grep
- [[Reference Repos - Roblox and Luau]] — up-to-date open-source code to compare migrations against
- https://devforum.roblox.com/c/updates/announcements/36 — official announcements category
- https://devforum.roblox.com/t/update-on-legacy-chat-deprecation-and-textchatservice-migration/3376880 — legacy chat migration update
- https://create.roblox.com/docs/production/monetization — current monetisation docs

## Unverified / changes fast
- Script Sync and Server Authority beta months — approximate. (Input Action Manager full release confirmed 29 Oct 2026.)
- All 2027 items are roadmap only.
- "Platform-integrated chat" mandatory from May 2027 — one secondary source (GameBusiness.jp, 2026-10-23) reporting a 2026-10-22 DevForum post; **unverified**.
- `ConfigService` / `ConfigSnapshot` members confirmed in the engine reference (2026-12-01); member descriptions were not on the page, so behaviour of `Refresh`/`UpdateAvailable` is inferred from names.
- Guided publishing and Invite Early Testers (~12 Oct 2026) — from secondary sources (GameBusiness.jp, 2026-10-13); the DevForum post itself was not read.
- DevForum index titles seen on 2026-12-01 for November 2026 ("Making Publishing Easier", "Update on Account Bans, Alt Detection, and Appeals", "Creators Can Test Games on the Web") — bodies not read; check them.
- New audio API class/property names used in the worked example — from memory of the 2024–2026 docs; **check**.
- No DevEx rate change found after 8 Jun 2026 (search 2026-11-28).

## Sources
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880
- https://about.roblox.com/newsroom/2026/09/rdc-2026-the-world-needs-more-play
- https://www.pocketgamer.biz/roblox-unveils-new-play-creation-and-monetisation-tools-at-rdc-2026/
- https://gamesbeat.com/roblox-dives-into-the-details-on-its-rdc-engine-updates-roblox-wallet-and-offline-play-press-briefing/
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286
- https://devforum.roblox.com/t/general-release-luau%E2%80%99s-new-type-solver/4084991
- https://devforum.roblox.com/t/age-check-requirement-to-chat-now-live-globally/4226101
- https://about.roblox.com/newsroom/2026/06/optimizing-discovery-great-games-reach-millions-players-roblox
- https://about.roblox.com/newsroom/2026/04/roblox-fuels-high-fidelity-games-over-18-players-increases-qualifying-devex-rate-42
- https://about.roblox.com/newsroom/2025/09/roblox-rdc-2025
- https://create.roblox.com/docs/production/monetization/developer-products
- https://create.roblox.com/docs/en-us/production/monetization/developer-exchange — 5 Sep 2025 rate boundary (checked 2026-11)
- https://devforum.roblox.com/t/full-release-ship-fair-and-competitive-games-with-server-authority/4727993 — 9 Jul 2026 (checked 2026-11)
- https://devforum.roblox.com/t/client-beta-input-action-system-is-now-available-to-publish-in-experiences/3890979
- https://devforum.roblox.com/t/full-release-input-action-system-ias-newly-converted-player-scripts/4678416 — 29 Jun 2026
- https://devforum.roblox.com/t/full-release-input-action-manager/4965021/1
- https://devforum.roblox.com/t/unifying-data-stores-open-cloud-and-game-apis-and-increasing-storage-limits/4739240 — 29 Jul 2026
- https://devforum.roblox.com/t/migrate-to-textchatservice-removing-support-for-legacy-chat-and-custom-chat-systems/3237100 — legacy chat removal plan, 30 Apr 2025 target (search 2026-11-28)
- https://www.gamebusiness.jp/article/2026/10/23/28425.html — report of TextChatService "platform-integrated chat", mandatory May 2027 (search snippet 2026-11-28; secondary source)
- https://www.ggrecon.com/articles/roblox-top-games-didnt-exist-before-october/ — 30 of 99 Top Playing Now games created Oct–Nov 2026 (search 2026-11-28)
- https://devforum.roblox.com/t/new-publishing-requirements-evaluation-process-for-games/4573166 — tiers, 19 May 2026, 1,000 Robux fee (11 May), free Plus for ~100k creators, IARC mention (checked 2026-12-01)
- https://www.gamebusiness.jp/article/2026/10/13/28297.html — guided publishing, one age question, invite up to 10 early testers (search result, 2026-12-01; secondary)
- https://create.roblox.com/docs/reference/engine/classes/ConfigService and .../ConfigSnapshot — Configs API members (checked 2026-12-01)
- https://create.roblox.com/docs/reference/engine/classes/AnalyticsService — `Fire*` deprecated, `Log*` current (checked 2026-12-01)

## Related
- [[Roblox Development MOC]] · [[Monetisation]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Combat, Hitboxes and Server Authority]] · [[Studio Workflow, Tooling and Testing]] · [[Discovery and the Algorithm]]
- [[Trending Genres and Top Games 2025-2026]]
