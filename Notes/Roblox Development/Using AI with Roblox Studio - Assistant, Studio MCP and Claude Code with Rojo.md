---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, luau, ai, tooling, mcp, rojo]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to use AI for Roblox development in late 2026: Roblox's built-in Assistant (Planning Mode, generation tools and limits), the built-in Studio MCP server for Claude Code, Cursor and others, a file-first Claude Code + Rojo workflow with a project instructions file, what AI gets right and wrong in Luau, prompts that work, and a review pass that catches AI-written exploits."
use-when: ["deciding between Roblox Assistant, the Studio MCP server and an external coding agent", "setting up Claude Code or Cursor on a Rojo project", "writing prompts for Roblox systems", "reviewing AI-generated Luau before it ships", "letting an AI agent playtest and check its own work in Studio"]
stack: [roblox, luau]
level: beginner
---

# Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo

> [!summary] TL;DR
> - **Three ways in:** (1) **Roblox Assistant** inside Studio — best for in-place edits, building, mesh/procedural generation and quick questions; (2) the **built-in Studio MCP server** — lets Claude Code, Cursor, Codex, Gemini CLI, VS Code and other MCP clients read and edit the open place, run Luau and playtest; (3) a **file-first Rojo project** edited by an external agent, with MCP used only for playtests and checks.
> - For anything bigger than a script or two, use **Rojo + Git + an external agent**: you get diffs, reviews, CI and type checks. Never edit the same scripts both through MCP and through files.
> - AI is good at boilerplate, UI layout code, pure maths, refactors and explaining errors. It is bad at **trust boundaries** (it trusts the client), **current APIs** (it writes `wait()`, `BodyVelocity`, deprecated chat), DataStore safety and Roblox policy rules.
> - Give it rules up front: `--!strict`, server-authoritative, validated + rate-limited remotes, `pcall` + backoff on DataStores, `task` library, odds disclosure. Put those in the project instructions file.
> - **Review every remote handler an AI writes** with the checklist below, then fuzz it. Most AI-written exploits are "the server did what the client said".

## Use this note when
- You're starting a Roblox project with an AI assistant and want the setup right.
- You've got AI-written Luau and need to know if it's safe to ship.
- Read instead: [[Studio Workflow, Tooling and Testing]] for the full Studio MCP tool list, Rojo/Wally/Rokit config and CI; [[Template - Roblox Rojo Project]] for a ready project; [[Reviewing AI-Generated Code Checklist]] for language-neutral review; [[Giving AI the Right Context]] for context strategy in general.

## The options side by side

| | Roblox Assistant | Studio MCP + external agent | Rojo files + external agent |
|---|---|---|---|
| Where it runs | Inside Studio (Assistant button, right of the mezzanine bar) | Your agent (Claude Code, Cursor…) talks to Studio | Agent edits files on disk; Rojo syncs into Studio |
| Sees | Selection, current chat, viewport capture, data model | The open place via MCP tools | Your repo; Studio only through MCP if also enabled |
| Edits | Scripts and instances directly | Scripts (`multi_edit`) and instances (`execute_luau`) | Files; Git diff for every change |
| Builds/generates | Materials, `/generate_mesh`, `/generate_procedural_model`, `/segment_mesh`, Creator Store inserts | Same generation tools exposed over MCP | No (use MCP or Assistant for assets) |
| Playtests itself | Yes (Planning Mode playtest tools) | Yes (`start_stop_play`, `get_console_output`, `screen_capture`, input simulation) | Through MCP |
| Review/undo | Studio undo, place version history | Studio undo; no diff | Git diff, PR review, CI |
| Best for | Beginners, building, small scripts, quick fixes | Mixed Studio/agent work, playtest loops | Real projects, teams, anything with data or money |

### Roblox Assistant (2026)
From the Assistant guide and the April 2026 "Studio going agentic" announcement:
- **Planning Mode:** for complex requests it analyses code and the data model, asks clarifying questions, and writes a **plan as editable Markdown**. It only runs the plan when you click **Build**. Plans are private to you.
- After building, it can **playtest**: read output logs, capture screenshots, send keyboard/mouse input, and feed bugs back into the plan.
- **Generation:** materials, textured meshes (`/generate_mesh`, text *or* image prompt, default 10,000 triangles), procedural models (`/generate_procedural_model`, up to **50 per rolling 24 hours**, up to 8 parts each), and `/segment_mesh` (early preview, up to 5 parts per run).
- **Context:** select a part first and Assistant uses its size and position (e.g. as the bounding box for a generated mesh). Each chat has its own context window; chats are scoped to one place and sync across devices; deleted chats can't be recovered.
- Tip from the docs: start a **new chat per task** so old context doesn't crowd the window.

### Built-in Studio MCP server
Enable in Studio → Assistant → `…` → *Manage MCP Servers* → *Enable Studio as MCP server*. Quick-connect covers Claude Code, Claude Desktop, Cursor, Codex CLI, Gemini CLI, VS Code and Antigravity; any stdio client can use the launcher (`%LOCALAPPDATA%\Roblox\mcp.bat` on Windows). Full tool list and config: [[Studio Workflow, Tooling and Testing]].

Key safety facts:
- Any connected client can **read and change everything in the open places**. Connect only clients you trust.
- `save_place` saves; it **never publishes**. Keep publishing a human step.
- Every call targets a `studio_id` from `list_roblox_studios`; with two Studios open, make sure the agent picked the right one.

### Claude Code / Cursor with Rojo (file-first)
1. Project from [[Template - Roblox Rojo Project]] (Rokit pins `rojo`, `wally`, `selene`, `stylua`, `luau-lsp`).
2. `rojo serve` + the Rojo Studio plugin connected. The agent edits `src/`; Rojo pushes into Studio.
3. Agent runs `selene src`, `stylua --check src`, `luau-lsp analyze` after each change. Type errors are the cheapest bug catcher you have for AI code.
4. Enable the Studio MCP server too, but tell the agent: **edit files only; use MCP for playtest, console output and `execute_luau` checks.**
5. Commit small. Review the diff of any file under `src/server` by hand.

## Project instructions file (CLAUDE.md / AGENTS.md)

Agents read a root instructions file every session. A Roblox one that prevents the common mistakes — adapt the paths. More templates in [[CLAUDE.md and AGENTS.md Templates per Project Type]].

```markdown
# Project rules (Roblox, Rojo)
- Luau only. Every file starts with --!strict. No `any` unless commented why.
- Server-authoritative. Clients send intent only. Never trust prices, rewards,
  positions, damage or "I won" from a remote.
- Every RemoteEvent/RemoteFunction handler, in order: rate limit (Net/Limiter) ->
  validate every arg typed as `unknown` (Shared/Guard) -> check server state -> act.
  No yields between the state check and the write.
- Remotes are created by the server in Net/Remotes.luau. Never Instance.new a remote elsewhere.
- Data: only through Data/PlayerData (ProfileStore). Any DataStore call is in pcall with
  exponential backoff. Never SetAsync a profile.
- Use task.wait/spawn/defer/delay. Never wait(), spawn(), delay().
- No deprecated APIs: no BodyVelocity/BodyGyro (use LinearVelocity/AlignOrientation),
  no legacy Chat service (TextChatService), no Humanoid:LoadAnimation (Animator:LoadAnimation).
- Paid random items: odds come from the server roll table; PolicyService check fails closed.
- Secrets/config the client must not see live in ServerStorage.
- Edit files in src/ only. Use Studio MCP only for playtests, console output and execute_luau checks.
- After changes run: selene src; stylua --check src; luau-lsp analyze --definitions=globalTypes.d.luau src
- Never publish. Never add free models or require(assetId).
```

## What AI is good and bad at in Luau

| Good | Bad (watch for) |
|---|---|
| UI layout code, tweens, button juice | Trusting client values in remote handlers |
| Pure maths (economy curves, odds, formatting) | Deprecated APIs from old tutorials (`wait`, `spawn`, `BodyVelocity`, `Humanoid:LoadAnimation`, legacy chat) |
| Refactors: split a 2,000-line script into modules | Inventing APIs or properties that don't exist (verify on create.roblox.com) |
| Explaining errors and stack traces | DataStore safety: no session lock, `SetAsync` overwrites, no retry, no `BindToClose` |
| Writing types for existing code | Policy rules (odds disclosure, PolicyService, age-banded chat) |
| Test cases for pure modules | Network ownership and physics exploits |
| Boilerplate (service loader, remotes folder) | Performance: per-frame `Instance.new`, `while true do wait()` loops, `FindFirstChild` in hot loops |
| Translating JS/Python logic into Luau | Strict-mode casts that silence errors (`:: any` everywhere) |

Typical tell-tale signs you should re-check a block:
- `game.Players.LocalPlayer` inside a server script.
- `RemoteEvent.OnServerEvent:Connect(function(player, amount) leaderstats.Coins.Value += amount end)`.
- `loadstring`, `getfenv`, `require(1234567)` — never acceptable in AI output (see [[Free Models, Plugins and Backdoors - Staying Safe]]).
- `pcall` around something that can't fail, and *no* `pcall` around DataStore or `MarketplaceService` calls.
- Hard-coded `UserId` admin checks spread across files.

## Prompts that work

Specific beats clever. Name the file, the rule, the shape and the test.

**New system**
> Write `src/server/Services/CodeService.luau` (`--!strict`). Players redeem promo codes via the existing `Remotes.RedeemCode` RemoteEvent. Use `Net/Limiter.allow(player, "RedeemCode", 0.5, 3)` and `Shared/Guard`. Codes live in `ServerStorage/Config/Codes.luau` as `{[string]: {Expires: number, Reward: {...}}}`. Normalise input (trim, upper-case, alphanumeric only, max 32 chars). Mark used in `profile.RedeemedCodes` only after the reward is granted. Reply on `Remotes.CodeResult`. Don't touch other files. Then list three abuse cases and how the code handles each.

**Review**
> Review `src/server/Services/EggService.luau` as an exploiter. For each remote handler list: what arguments a malicious client can send, what happens with `nil`, NaN, negative numbers, huge strings, tables, and 100 calls per second. Point to exact lines. Don't rewrite the file.

**Debug**
> Here is the output log and the script. The error is on line 84. Explain the cause in two sentences, then give the smallest fix. Don't refactor.

**Migrate**
> Replace every deprecated API in `src/` (`wait`, `spawn`, `delay`, `BodyVelocity`, `BodyGyro`, `Humanoid:LoadAnimation`) with current equivalents. One commit per API. Run selene after each.

**Assistant / Planning Mode**
> Plan: add a lobby with three portals that teleport groups of up to 8 players to the Arena place using reserved servers. Ask me questions before building. Don't write any DataStore code.

Prompts that go wrong: "make a simulator game", "add anti-cheat", "make it secure". They produce big unreviewable blobs and fake security (client-side checks).

## Reviewing AI code for exploits

Run this on every AI change that touches `src/server` or any remote:

1. **List remotes** the change adds or uses (`grep -rn "OnServerEvent\|OnServerInvoke" src/server`).
2. For each handler check, in order: limiter call → every argument validated as `unknown` → ownership / state checks → no yield between check and write → outcome computed on the server.
3. **Search for red flags:** `loadstring`, `getfenv`, `setfenv`, `require(%d`, `HttpService:PostAsync` to unknown hosts, `:Kick(` with client-supplied reason, `MarketplaceService` grants outside `ProcessReceipt`.
4. **Data:** any `SetAsync` on a profile key, missing `pcall`, retries without backoff.
5. **Client code:** does it decide anything? (damage, rewards, prices, cooldowns). Move it.
6. **Fuzz it** (below) and playtest with 2 clients.

### Fuzz harness

Write handlers as exported functions (`Service.handleHatch(player, ...)`) and connect them in one place. Then a server-side harness can call them directly with junk — through `execute_luau` from an agent, or the server command bar in a *Clients and Servers* test.

Not run — check before use.

```lua
--!strict
-- src/server/Dev/Fuzz.luau  (Studio only — guard with RunService:IsStudio())
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")

local Fuzz = {}

-- No nil inside the table (it would break #JUNK); nil is produced separately below.
local JUNK: { unknown } = {
	true, false, 0, -1, 1e308, -1e308, 0 / 0, math.huge, 0.5,
	"", string.rep("A", 100_000), "\255\254", "Basic", "../", {}, { 1, 2, 3 },
	{ __index = 1 }, Vector3.new(1e9, 1e9, 1e9), CFrame.new(), workspace, Instance.new("Part"),
}

export type Handler = (player: Player, ...unknown) -> ()

-- snapshot returns a comparable summary of the player's state (e.g. coins, pet count)
function Fuzz.run(name: string, handler: Handler, player: Player, snapshot: (Player) -> string, arity: number)
	assert(RunService:IsStudio(), "Fuzz is Studio-only")
	local before = snapshot(player)
	local errors = 0
	for _ = 1, 500 do
		local args = table.create(arity)
		for i = 1, arity do
			local pick = math.random(0, #JUNK)
			args[i] = if pick == 0 then nil else JUNK[pick]
		end
		local ok = pcall(handler, player, table.unpack(args, 1, arity))
		if not ok then errors += 1 end
	end
	local after = snapshot(player)
	print(("[Fuzz] %s: %d/500 calls errored; state %s"):format(
		name, errors, if before == after then "UNCHANGED (good)" else "CHANGED: " .. before .. " -> " .. after))
end

-- Example
-- Fuzz.run("Hatch", EggService.handleHatch, Players:GetPlayers()[1],
--   function(p) local d = PlayerData.get(p) return d and ("%d/%d"):format(d.Coins, PetService.count(d)) or "?" end, 1)

return Fuzz
```

Errors are acceptable (a handler that throws on junk does no harm if it throws before writing), but **state must not change** for junk input, and the second test — 100 valid calls in one frame — must be limited by the rate limiter.

## Worked example

Goal: an agent adds a daily reward system to an existing Rojo simulator, safely.

1. **Context:** the repo has the instructions file above, `Shared/Guard.luau`, `Net/Limiter.luau` and `Data/PlayerData.luau`.
2. **Prompt:** "Add `DailyRewardService` per [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] shape: UTC day `os.time() // 86400`, 7-day cycle, streak resets after a missed day, `ClaimDaily` remote, `DailyState` push on join and after claim. Add `Daily = {LastDay = 0, Streak = 0}` to the profile template with a migration. Export `handleClaim` for the fuzzer."
3. **Agent loop:** edits files → runs selene/stylua/luau-lsp → via MCP: `start_stop_play` (Server + 1 client) → `execute_luau` (Server) calling `Fuzz.run("Daily", DailyRewardService.handleClaim, …)` → `get_console_output` → stops play.
4. **Human review:** check the migration (old profiles get `Daily`), the limiter call, and that `LastDay` is written before rewards are added. Check that nothing reads a client clock.
5. **Commit** with the fuzz output in the PR description. CI re-runs type and lint checks ([[Studio Workflow, Tooling and Testing]]).
6. **Publish** yourself, then restart outdated servers with a delay ([[Places, Teleports and Server Management]]).

## What great looks like

AI-assisted Roblox work is "done" only when all of these hold — give this table to the agent as its definition of done:

| Area | Quality bar |
|---|---|
| Types | Every file `--!strict`; `luau-lsp analyze` clean; no new `:: any` without a comment saying why |
| Security | Every remote handler follows limit → validate → state check → act; fuzz run shows state unchanged on junk; 100 valid calls in one frame are throttled |
| Data | All persistence through the data module (ProfileStore or equivalent); schema change has a migration and a default for old profiles |
| APIs | No deprecated APIs (`wait`, `spawn`, `delay`, `BodyVelocity`, `Humanoid:LoadAnimation`, legacy `Chat`); every new API name exists in the Roblox engine reference |
| Playtest | Server + 2 clients started; no errors or warnings in output from the new code; screenshot or video capture of the feature attached to the PR |
| Feel | UI responds within one frame of input (optimistic visual, server confirms); tweens 0.1–0.3 s; sounds on key actions; works at phone size |
| Scope | Diff only touches the files the task named; no free models or `insert_asset` results kept without a scan |

## Studio MCP tools seen in a live connection (2026-12-01)

A Studio MCP connection observed on 2026-12-01 exposed these tools (names change between Studio releases — always read the live list):

| Group | Tools |
|---|---|
| Find Studio / state | `list_roblox_studios`, `get_studio_state` |
| Read code and tree | `script_read`, `script_grep`, `script_search`, `search_game_tree`, `inspect_instance` |
| Edit | `multi_edit` (scripts), `execute_luau` (run Luau in edit or play context) |
| Playtest | `start_stop_play`, `get_console_output`, `screen_capture`, `video_capture`, `user_keyboard_input`, `user_mouse_input`, `character_navigation` |
| Generate | `generate_mesh`, `generate_procedural_model`, `generate_material`, `generate_texture`, `generate_scene`, `generate_animation`, `generate_avatar`, `auto_setup_avatar`, `segment_mesh`, `wait_job_finished` |
| Assets | `search_asset`, `insert_asset`, `upload_image`, `store_image` |
| Cloud / web | `open_cloud_invoke`, `http_get` |
| Agent features | `list_skills`, `skill`, `create_skill`, `edit_skill`, `subagent` |
| Save | `save_place` (saves; does not publish) |

What this means for workflow:
- `generate_scene` and `generate_animation` match the RDC 2026 roadmap items (Scene Generation, prompt-driven NPC behaviour) — treat output as a **blockout**, then replace or optimise.
- `open_cloud_invoke` lets an agent call Open Cloud through Studio. Treat it like handing over a key: only allow it on a test universe and never for DataStore writes on live data.
- `video_capture` plus input simulation lets an agent record proof that a feature works — ask for a short capture in every PR.
- **Skills** are reusable instruction packs stored for the Assistant/agent. Put your project rules (the instructions file above) into a skill so in-Studio Assistant sessions follow the same rules as the external agent. Exact storage and sharing behaviour is **unverified**.

## The agent loop that works

```text
1. Read: instructions file + the 2-4 files the task touches (not the whole repo)
2. Plan: list files to change, remotes added, data fields added, tests to run
3. Edit files (Rojo) -> selene / stylua --check / luau-lsp analyze
4. MCP: start_stop_play (Server + 2 clients if multiplayer)
5. MCP: execute_luau on the server -> run unit checks + Fuzz.run for each new handler
6. MCP: get_console_output -> fix anything red or yellow from new code
7. MCP: screen_capture / video_capture of the feature at phone and desktop size
8. Stop play. Summarise: diff, test output, capture, open risks
9. Human: review server diff + remote handlers, then commit; human publishes
```

Stop conditions to give the agent: "If the same error appears 3 times, stop and report." "Never change files outside the task list." "Never run `save_place` on the live place."

## Code: red-flag scanner for the open place

Scans every script in the place (including models AI or teammates inserted) for backdoor and anti-pattern markers. Run from the command bar or via `execute_luau` in edit mode. Reading `Source` needs plugin/command-bar security.

Not run — check before use.

```lua
--!strict
-- Command bar / execute_luau (edit mode). Prints suspicious lines with paths.
local PATTERNS: { { pattern: string, why: string } } = {
	{ pattern = "loadstring", why = "runs code from strings (backdoor marker)" },
	{ pattern = "getfenv", why = "environment tampering, often obfuscation" },
	{ pattern = "setfenv", why = "environment tampering" },
	{ pattern = "require%s*%(%s*%d+", why = "requires a module by asset id (remote code)" },
	{ pattern = "MarketplaceService.-PromptPurchase", why = "check purchase prompts are expected" },
	{ pattern = "HttpService.-PostAsync", why = "sends data out of the game" },
	{ pattern = "string%.reverse", why = "common obfuscation" },
	{ pattern = "\\%d%d%d\\%d%d%d", why = "escaped byte strings (obfuscation)" },
	{ pattern = "[^%w%.:_]wait%s*%(", why = "deprecated wait(); use task.wait" },
	{ pattern = "BodyVelocity", why = "deprecated mover" },
	{ pattern = "Humanoid:LoadAnimation", why = "deprecated; use Animator" },
}

local roots: { Instance } = {
	workspace, game:GetService("ReplicatedStorage"), game:GetService("ServerScriptService"),
	game:GetService("ServerStorage"), game:GetService("StarterGui"), game:GetService("StarterPlayer"),
	game:GetService("ReplicatedFirst"), game:GetService("Lighting"),
}

local hits = 0
for _, root in roots do
	for _, inst in root:GetDescendants() do
		if inst:IsA("LuaSourceContainer") then
			local ok, source = pcall(function()
				return (inst :: any).Source :: string
			end)
			if ok and source then
				local lineNo = 0
				for line in string.gmatch(source .. "\n", "(.-)\n") do
					lineNo += 1
					for _, rule in PATTERNS do
						if string.find(line, rule.pattern) then
							hits += 1
							print(("[Scan] %s:%d  %s  -- %s"):format(inst:GetFullName(), lineNo, rule.why, string.sub(line, 1, 120)))
						end
					end
				end
			end
		end
	end
end
print(("[Scan] done, %d hit(s). Review each; deprecated-API hits are warnings, the rest are red flags."):format(hits))
```

The `wait(` rule skips `task.wait(` and method calls like `:Wait(`, but misses a bare `wait(` at the very start of a script; check hits by eye. Obfuscated backdoors can dodge simple patterns, so treat a clean scan as "no obvious markers", not "safe". Pair it with [[Free Models, Plugins and Backdoors - Staying Safe]].

## Code: tiny test runner for pure modules

No framework needed for maths, odds and economy modules. Agents can run it through `execute_luau`.

Not run — check before use.

```lua
--!strict
-- src/server/Dev/MiniTest.luau
export type Case = { name: string, fn: () -> () }
local MiniTest = {}

function MiniTest.eq<T>(actual: T, expected: T, label: string?)
	if actual ~= expected then
		error(("%s: expected %s, got %s"):format(label or "eq", tostring(expected), tostring(actual)), 2)
	end
end

function MiniTest.run(suite: string, cases: { Case }): boolean
	local failed = 0
	for _, case in cases do
		local ok, err = pcall(case.fn)
		if not ok then
			failed += 1
			warn(("[%s] FAIL %s: %s"):format(suite, case.name, tostring(err)))
		end
	end
	print(("[%s] %d/%d passed"):format(suite, #cases - failed, #cases))
	return failed == 0
end

return MiniTest

--[[ Example (src/server/Dev/Tests/Economy.spec.luau):
local MiniTest = require(script.Parent.Parent.MiniTest)
local Economy = require(game.ServerScriptService.Server.Economy)
return MiniTest.run("Economy", {
	{ name = "rebirth cost grows", fn = function()
		assert(Economy.rebirthCost(2) > Economy.rebirthCost(1))
	end },
	{ name = "odds sum to 1", fn = function()
		local total = 0
		for _, w in Economy.eggOdds("Starter") do total += w end
		MiniTest.eq(math.round(total * 1e6), 1e6, "odds sum")
	end },
})
]]
```

## Prompt pack: polish and game feel

Security prompts are covered above. These get the "feels professional" layer that AI often skips:

- **Button juice:** "Add hover/press feedback to every `TextButton` and `ImageButton` under `ShopGui`: scale 1 → 1.06 on hover, 0.94 on press via `UIScale`, `TweenInfo.new(0.12, Enum.EasingStyle.Quad)`, a click sound from `SoundService.UI.Click`, disabled state at 50% transparency. Don't change layout."
- **Reward moment:** "When `CoinsChanged` arrives with a positive delta, show a floating `+N` that tweens up 40 px and fades over 0.6 s, scale-pop the coin counter, play a pitch-varied pickup sound (0.95–1.1). Respect a `ReducedMotion` setting by skipping the float."
- **Mobile pass:** "Check every ScreenGui at 360×640 and 1920×1080 with `screen_capture`. Fix text below 14 px, buttons smaller than 44×44 px, and anything under the top-left Roblox buttons (use `GuiInset`/safe area)."
- **Onboarding:** "Add a first-session arrow and highlight that guides the player to the first three actions; hide it forever once done (stored in profile)."

See [[UI Development]], [[Animation and VFX in Roblox]] and [[Sleek Game and Roblox UI References]] for the patterns these prompts assume.

## Second worked example: AI-assisted obby in a day (Assistant only, no Rojo)

A beginner with no repo wants a 30-stage obby.

1. **Assistant, Planning Mode:** "Plan a 30-stage obby: checkpoints saved per player, stage counter UI, a skip-stage developer product, kill bricks, moving platforms with `PrismaticConstraint`. Ask questions first." Review the Markdown plan: delete anything about client-side checkpoint saving.
2. **Build** with the plan. Then ask Assistant to playtest stages 1–5 and report errors.
3. **Generation:** `/generate_procedural_model` for decorative props only (rocks, signs); stages stay simple parts so collision is predictable.
4. **Review by hand** using the checklist: is the checkpoint stored on the **server** when the player touches it (`Touched` handled on the server, with a distance check)? Is the skip product granted only in `ProcessReceipt` with idempotency ([[Monetisation]])? Is data saved with `pcall` + retries?
5. **Scan** the place with the red-flag scanner above before publishing.
6. **Graduate** to Rojo when adding a second system (pets, trails). See [[Your First Roblox Game in a Weekend]] and [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]].

## Common AI mistakes (beyond the table above)
- **Writing a `LocalScript` in `ServerScriptService`** or a server `Script` in `StarterPlayerScripts` — check the script type matches the folder.
- **Using `RemoteFunction:InvokeClient`** — a client can hang the server thread forever. Use RemoteEvents server→client.
- **Firing a remote every `RenderStepped`** — batch and send at most 10–20 times per second ([[Remotes and Networking Patterns]]).
- **Assuming `Players.PlayerAdded` fires for players already in game** when the script loads late — loop `Players:GetPlayers()` too.
- **Generating meshes with default 10,000 triangles for small props** — ask for a lower budget or decimate; check collision fidelity (Box/Hull for props).
- **Mixing up `Attributes` and `Value` objects** across files — pick one convention in the instructions file.
- **Claiming "tested"** when it only ran lint. Ask for console output and a capture as proof.

## Checklist
- [ ] Instructions file in the repo root with the Roblox rules.
- [ ] One editing path per script (files *or* MCP), never both.
- [ ] Agent runs lint, format and type checks after every change.
- [ ] Every new/changed remote handler reviewed by a human against the order: limit → validate → state → act.
- [ ] Fuzz harness run on every handler; state unchanged by junk.
- [ ] Red-flag grep clean (`loadstring`, `getfenv`, `require(<number>)`).
- [ ] AI never publishes; MCP connected only to trusted clients.
- [ ] Generated meshes checked for triangle count and collision fidelity before use ([[Performance, Streaming and Mobile]]).

## Pitfalls
- **Asking for "anti-cheat"** → a LocalScript that kicks on high WalkSpeed. Exploiters delete it. Ask for server-side checks with a named threat ([[Common Roblox Exploits and How to Stop Them]]).
- **Letting the agent edit through MCP in a Rojo project** → Rojo overwrites the change on next sync, or the agent's file edit overwrites Studio work.
- **Long single chat** for many tasks → context fills, quality drops. New chat per task (Assistant docs say the same).
- **Accepting invented APIs** → strict mode and luau-lsp with Roblox definitions flag most; check the docs for the rest.
- **AI-inserted free models** via `search_asset`/`insert_asset` → can contain backdoor scripts. Scan before keeping ([[Free Models, Plugins and Backdoors - Staying Safe]]).
- **Skipping types** (`:: any` to make errors go away) → you lose the main safety net. Reject those diffs.
- **Pasting secrets into prompts** (Open Cloud keys, webhook URLs) → they end up in chat logs and sometimes in code. Use placeholders.

## FAQ

**Q: Which should a beginner use first?**
Assistant, for small scripts and building, and to learn what's possible. Move to Rojo + an external agent when the game has saving or purchases.

**Q: Is the Studio MCP server the same as the old community MCP plugin?**
No. Roblox ships its own server built into Studio; the old community repo isn't actively updated ([[Studio Workflow, Tooling and Testing]]).

**Q: Can the AI publish my game?**
Not through MCP — `save_place` never publishes. Keep it that way.

**Q: Does AI-generated content need special labelling?**
**Unverified** whether Roblox requires disclosure of AI-generated assets in experiences; generated meshes and materials go through normal moderation. Check the Community Standards before relying on generated likenesses or brands.

**Q: How do I stop it using deprecated APIs?**
List them in the instructions file, run selene (it flags many), and ask for a migration pass.

**Q: Can AI write my DataStore code?**
Have it wire ProfileStore (well known, well tested) rather than invent session locking. Review against [[DataStores, Session Locking and ProfileStore]].

**Q: Is it safe to give an agent my Open Cloud key?**
Only a scoped key for a test experience, with IP restriction if possible, stored in an environment variable. See [[Open Cloud and External Tools for Roblox]].

**Q: Do Planning Mode plans get shared with my Team Create collaborators?**
Per the Assistant docs, plans are private to you.

**Q: Should the agent use `generate_scene` for my map?**
For a blockout, yes. Then check part count, collision and streaming, and rebuild hero areas by hand or with kits ([[Building, Terrain and Lighting Workflow]]).

**Q: How do I make in-Studio Assistant follow the same rules as Claude Code?**
Put the rules in a Studio skill (`create_skill`) and in the repo instructions file; keep them identical.

**Q: Can an agent prove a UI change works on phones?**
Yes: playtest with the device emulator, then `screen_capture` at phone resolution. Ask for both phone and desktop captures in the summary.

## Unverified / changes fast
- Tool list above observed in one Studio MCP connection on 2026-12-01; the set varies by Studio version and beta flags. Skills storage/sharing and `subagent` behaviour are **unverified** (web docs could not be re-checked on 2026-12-01).
- Assistant features, generation limits (50 procedural models per 24 h, 8 parts, 5 parts per segment run, 10,000-triangle default) — from the Assistant guide, 2026-11-28; these change often.
- Reported early-access stats in third-party coverage of Planning Mode (e.g. object counts, play-time increases) — **unverified** against Roblox's own materials.
- Roadmap items "Assistant NPC Subagent" and "Open Cloud APIs as agentic tools" (Creator Roadmap 2026 Spring Update) — shipping status **unverified**.
- MCP tool names change between Studio releases; re-check the docs page.

## Real-world references
- Roblox said in April 2026 that creators can use Claude, Cursor, Codex and other tools with Studio through the built-in MCP server.
- Teams shipping large games tend to keep Rojo + Git as the source of truth and use AI for scoped tasks with review — the same split recommended here.

## Sources
- https://create.roblox.com/docs/assistant/guide — Assistant capabilities, Planning Mode Markdown plans and Build button, generation limits, context and chat behaviour (checked 2026-11-28).
- https://about.roblox.com/newsroom/2026/04/roblox-studio-going-agentic — Planning Mode, playtest tools, third-party tools via MCP (April 2026, checked 2026-11-28).
- https://techcrunch.com/2026/04/16/robloxs-ai-assistant-gets-new-agentic-tools-to-plan-build-and-test-games/ — coverage of the same (checked 2026-11-28).
- https://devforum.roblox.com/t/creator-roadmap-2026-spring-update/4625473 — roadmap items (title seen in search; status unverified).
- Studio MCP setup and tool list: as recorded in [[Studio Workflow, Tooling and Testing]] (verified 2026-11-28).
- Live Studio MCP tool listing observed in an MCP client session, 2026-12-01 (tool names only; behaviour not exercised).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — Scene Generation and prompt-driven NPC Dynamic Behavior (late 2026) (checked 2026-12-01).

## Related
- [[Studio Workflow, Tooling and Testing]]
- [[Template - Roblox Rojo Project]]
- [[Reviewing AI-Generated Code Checklist]]
- [[Giving AI the Right Context]]
- [[Agentic Coding Workflow - Plan, Build, Verify]]
- [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Client-Server Architecture and Remote Security]]
- [[Common Roblox Exploits and How to Stop Them]]
- [[Free Models, Plugins and Backdoors - Staying Safe]]
- [[Roblox Development MOC]]
