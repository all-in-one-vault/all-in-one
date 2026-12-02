---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, admin, moderation, security, chat, bans]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Running moderation in your own Roblox game: secure admin commands with TextChatService TextChatCommand and server-side permission checks, the Ban API (Players:BanAsync/UnbanAsync/GetBanHistoryAsync with exact field limits), text filtering for any player text, an in-game report flow, audit logs, appeals, and how this fits with Roblox's own Report Abuse system."
use-when: ["adding admin or moderator commands to a Roblox game", "banning exploiters or rule-breakers across servers", "filtering pet names, signs, team names or any player-typed text", "building an in-game report button and review queue", "choosing between HD Admin/Adonis and a custom admin system"]
stack: [roblox, luau]
level: intermediate
---

# Admin, Moderation and Reporting Tools

> [!summary] TL;DR
> - **Permissions live on the server**: a table of UserIds or a group-rank check, looked up on every command. Never trust a client flag, a GUI, or a RemoteEvent that says "I'm admin".
> - Use **`TextChatCommand`** (TextChatService) for chat commands; its `Triggered` event runs where the command lives. Put commands in a server-created folder and check permission inside the handler.
> - Bans: **`Players:BanAsync(config)`** — `UserIds` (max 50), `Duration` in seconds (`-1` = permanent), `DisplayReason` (≤ 400 chars, filtered, shown to the user), `PrivateReason` (≤ 1000 chars, never shown), `ApplyToUniverse` (default true), `ExcludeAltAccounts` (default false), `ApplyDeviceBlock` (default false; 24 h). Needs `Players.BanningEnabled`. Server only; doesn't apply to production from Studio.
> - **Filter every piece of player text** others will see with `TextService:FilterStringAsync` (chat via TextChatService is filtered for you).
> - Players appeal **your** bans to **you** — Roblox doesn't handle appeals for custom experience rules. Publish an appeal route and keep a log with evidence.

## Use this note when
- You're adding mod tools, a ban system, or a report button.
- Exploiters keep coming back, or you need bans to cover all servers and alts.
- Players can name things, write on signs or send any text.
- Read instead: [[Client-Server Architecture and Remote Security]] for anti-exploit design; [[Monetisation Policy, Safety and Age Rules]] for chat age bands and safety rules; [[MemoryStore and MessagingService]] for cross-server announcements.

## Admin system options

| Option | Good | Watch out |
|---|---|---|
| HD Admin, Adonis, Kohl's Admin, Basic Admin Essentials | Huge command lists, UI, ready today | Third-party code with full server access; keep them updated; pick from the official creator, not re-uploads (backdoors) |
| Cmdr (dev console framework) | Typed commands, autocomplete, great for devs | Needs wiring for permissions; setup time |
| Custom (`TextChatCommand` + server module) | Exactly what you need, small attack surface | You must build logging, UI, permissions |

Rule for free models: **never** insert an admin model from the toolbox that isn't from the original author. Backdoored "admin" models are a classic way games get hijacked (they `require()` a remote module by ID). Search your place for `require(` with a number.

## Permission design

| Level | Who | Can |
|---|---|---|
| 0 Player | Everyone | `/report`, `/help` |
| 1 Moderator | Trusted players or group rank ≥ X | Kick, mute, teleport to, view reports |
| 2 Admin | Staff | Temp bans, server announcements, spectate |
| 3 Owner | You | Permanent bans, unbans, give items (logged), shutdown |

- Resolve level on the server at join (`Player:GetRankInGroup(groupId)` in `pcall`; cache the result) plus a hard-coded owner UserId list.
- Re-check level inside **every** command handler.
- Commands that create value (give currency/items) are the most abused; log them, and prefer giving through your normal economy code.

## Chat commands with TextChatService

`TextChatCommand` properties: `PrimaryAlias` (e.g. `"/kick"`), `SecondaryAlias`, `AutocompleteVisible`, `Enabled`. Event: `Triggered(originTextSource: TextSource, unfilteredText: string)`.

- Create commands **on the server** inside `TextChatService` (e.g. a folder `TextChatService.AdminCommands`). The server's `Triggered` fires with the sender's `TextSource`; get the player with `Players:GetPlayerByUserId(textSource.UserId)`.
- `unfilteredText` is raw; parse it but never broadcast it without filtering.
- Set `AutocompleteVisible = false` for staff commands so players don't see them (it's cosmetic; the permission check is the real gate).

## Text filtering (anything players type that others see)

| Text | API |
|---|---|
| Chat in `TextChannel`s | Filtered automatically by TextChatService |
| Pet/house/team names, signs, bios, guild names | `TextService:FilterStringAsync(text, fromUserId, Enum.TextFilterContext.PublicChat)` → `TextFilterResult` |
| Shown to everyone | `result:GetNonChatStringForBroadcastAsync()` |
| Shown to one specific user | `result:GetNonChatStringForUserAsync(toUserId)` |
| Private message style | `result:GetChatForUserAsync(toUserId)` |

Rules: filter on the **server**, in `pcall`; if filtering fails, **don't show** the text (fail closed); re-filter stored text when shown later in a new context (filtering rules change); never filter on the client.

## The Ban API

| Method | Notes (class reference, checked 2026-11-28) |
|---|---|
| `Players:BanAsync(config)` | Server only. `UserIds` (required, max 50), `Duration` (required, seconds; `-1` permanent; 0/other negatives invalid), `DisplayReason` (required, ≤ 400, text-filtered), `PrivateReason` (required, ≤ 1000, not filtered, never sent to clients), `ApplyToUniverse` (default `true`), `ExcludeAltAccounts` (default `false`), `ApplyDeviceBlock` (default `false`; blocks the device for 24 h; lifted by `UnbanAsync`) |
| `Players:UnbanAsync(config)` | `UserIds` (max 50), `ApplyToUniverse`. Universe and place bans are separate scopes |
| `Players:GetBanHistoryAsync(userId)` | Returns `BanHistoryPages`; **production servers only** (not Studio) |
| `Players.BanningEnabled` | Must be enabled in Studio for these to work |
| Throttling | Backend HTTP calls can be throttled and fail; errors are aggregated. Retry with backoff |
| Studio | Calls validate but **don't apply to production** |

Also available: Creator Hub → experience → Moderation (bans UI) and the **Open Cloud User Restrictions API** for bans from external tools or a staff web panel (needs an API key with the right scope; never put keys in the place).

Kick vs ban: `Player:Kick(message)` removes from this server only. Use kick for spam/AFK; ban for cheating and harassment.

## Reporting

Roblox's own **Report Abuse** (in the Roblox menu) goes to Roblox for platform-rule violations (harassment, scams, inappropriate content). **Custom experience rules** (teaming, glitch abuse, game-specific cheating) can't be reported through Roblox's Report Abuse and Roblox won't handle appeals for them (help article "custom experience rules"). So you need:

1. An in-game **report button** that captures: reporter, target, category, short filtered note, server JobId, place version, timestamp, and **server-side evidence** (recent positions, recent damage events, speed samples) — not a client screenshot.
2. A **review queue** your mods can read (DataStore or MemoryStore queue; or an external panel via `HttpService` to your own backend).
3. Clear **rules** shown in-game and on the game page, and an **appeal route** (a group wall, a form on your website, or a Discord with an appeal channel — check your audience's age and Roblox's off-platform link rules in [[Monetisation Policy, Safety and Age Rules]]).
4. A **log** of every mod action: who, what, target, reason, duration, evidence id.

Also point players to Roblox's own tools for platform issues (block, mute, Report Abuse). Don't try to replace them.

## Code

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/Permissions.luau
local Players = game:GetService("Players")

export type Level = number -- 0 player, 1 mod, 2 admin, 3 owner
local OWNER_IDS: { [number]: true } = { [0000001] = true } -- your UserId(s)
local GROUP_ID = 0 -- your group, or 0 to skip
local RANK_TO_LEVEL: { { rank: number, level: Level } } = {
	{ rank = 250, level = 2 },
	{ rank = 200, level = 1 },
}

local cache: { [number]: Level } = {}
local Permissions = {}

function Permissions.levelOf(player: Player): Level
	local cached = cache[player.UserId]
	if cached then return cached end
	local level: Level = 0
	if OWNER_IDS[player.UserId] then
		level = 3
	elseif GROUP_ID ~= 0 then
		local ok, rank = pcall(function() return player:GetRankInGroup(GROUP_ID) end)
		if ok then
			for _, row in RANK_TO_LEVEL do
				if rank >= row.rank then level = row.level break end
			end
		end -- on failure: level 0 (fail closed), retry next lookup
		if not ok then return 0 end
	end
	cache[player.UserId] = level
	return level
end

Players.PlayerRemoving:Connect(function(p) cache[p.UserId] = nil end)
return Permissions
```

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/ModLog.luau
-- Append-only audit log in a DataStore, keyed by date; pcall + backoff.
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local store = DataStoreService:GetDataStore("ModLog_v1")

export type Entry = { at: number, by: number, action: string, target: number, reason: string, extra: { [string]: any }? }
local ModLog = {}

local function withRetry<T>(fn: () -> T): (boolean, T?)
	for attempt = 1, 4 do
		local ok, result = pcall(fn)
		if ok then return true, result end
		task.wait(2 ^ attempt * 0.5)
	end
	return false, nil
end

function ModLog.write(entry: Entry)
	task.spawn(function()
		local key = `{os.date("!%Y-%m-%d", entry.at)}/{HttpService:GenerateGUID(false)}`
		local ok = withRetry(function()
			store:SetAsync(key, entry)
			return true
		end)
		if not ok then warn("[ModLog] failed to write", entry.action, entry.target) end
	end)
end

return ModLog
```

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/AdminCommands.server.luau
local Players = game:GetService("Players")
local TextChatService = game:GetService("TextChatService")
local Permissions = require(script.Parent.Permissions)
local ModLog = require(script.Parent.ModLog)

local MAX_REASON = 200
local COOLDOWN = 1.0
local lastUse: { [number]: number } = {}

type Handler = (actor: Player, args: { string }) -> ()
type Command = { alias: string, level: number, run: Handler }

local function findPlayer(name: string): Player?
	local lower = name:lower()
	for _, p in Players:GetPlayers() do
		if p.Name:lower() == lower or p.DisplayName:lower() == lower then return p end
	end
	return nil
end

local function reasonFrom(args: { string }, from: number): string
	return table.concat(args, " ", from):sub(1, MAX_REASON)
end

local function banWithRetry(config: { [string]: any }): boolean
	for attempt = 1, 3 do
		local ok, err = pcall(function() Players:BanAsync(config) end)
		if ok then return true end
		warn(`[Ban] attempt {attempt} failed: {err}`)
		task.wait(attempt * 2)
	end
	return false
end

local COMMANDS: { Command } = {
	{ alias = "/kick", level = 1, run = function(actor, args)
		local target = args[2] and findPlayer(args[2])
		if not target or Permissions.levelOf(target) >= Permissions.levelOf(actor) then return end
		local reason = reasonFrom(args, 3)
		ModLog.write({ at = os.time(), by = actor.UserId, action = "kick", target = target.UserId, reason = reason })
		target:Kick("You were removed by a moderator.")
	end },
	{ alias = "/ban", level = 2, run = function(actor, args)
		-- /ban <name> <hours or perm> <reason...>
		local target = args[2] and findPlayer(args[2])
		local durationArg = args[3]
		if not target or not durationArg or Permissions.levelOf(target) >= Permissions.levelOf(actor) then return end
		local duration: number
		if durationArg == "perm" then
			if Permissions.levelOf(actor) < 3 then return end
			duration = -1
		else
			local hours = tonumber(durationArg)
			if not hours or hours <= 0 or hours > 24 * 90 then return end
			duration = math.floor(hours * 3600)
		end
		local reason = reasonFrom(args, 4)
		local ok = banWithRetry({
			UserIds = { target.UserId },
			Duration = duration,
			DisplayReason = "Banned for breaking the game rules. Appeal via our group page.",
			PrivateReason = `{reason} | by {actor.UserId}`:sub(1, 1000),
			ExcludeAltAccounts = false,
			ApplyToUniverse = true,
		})
		ModLog.write({ at = os.time(), by = actor.UserId, action = if ok then "ban" else "ban_failed",
			target = target.UserId, reason = reason, extra = { duration = duration } })
	end },
	{ alias = "/unban", level = 3, run = function(actor, args)
		local userId = tonumber(args[2] or "")
		if not userId then return end
		local ok = pcall(function() Players:UnbanAsync({ UserIds = { userId }, ApplyToUniverse = true }) end)
		ModLog.write({ at = os.time(), by = actor.UserId, action = if ok then "unban" else "unban_failed", target = userId, reason = "" })
	end },
}

local folder = Instance.new("Folder")
folder.Name = "AdminCommands"
folder.Parent = TextChatService

for _, command in COMMANDS do
	local tcc = Instance.new("TextChatCommand")
	tcc.Name = command.alias:sub(2)
	tcc.PrimaryAlias = command.alias
	tcc.AutocompleteVisible = false
	tcc.Parent = folder
	tcc.Triggered:Connect(function(source: TextSource, unfilteredText: string)
		local actor = Players:GetPlayerByUserId(source.UserId)
		if not actor then return end
		local now = os.clock()
		if now - (lastUse[actor.UserId] or 0) < COOLDOWN then return end
		lastUse[actor.UserId] = now
		if Permissions.levelOf(actor) < command.level then return end -- silent for non-staff
		local args = string.split(unfilteredText:sub(1, 300), " ")
		task.spawn(command.run, actor, args)
	end)
end

Players.PlayerRemoving:Connect(function(p) lastUse[p.UserId] = nil end)
```

Report remote (rate-limited, validated, filtered, evidence from the server):

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/Reports.server.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TextService = game:GetService("TextService")
local ModLog = require(script.Parent.ModLog)

local CATEGORIES: { [string]: true } = { Cheating = true, Harassment = true, Scamming = true, Other = true }
local REPORTS_PER_10_MIN = 3
local history: { [number]: { number } } = {}

local remote = Instance.new("RemoteEvent")
remote.Name = "ReportPlayer"
remote.Parent = ReplicatedStorage

local function allowed(userId: number): boolean
	local now = os.clock()
	local list = history[userId] or {}
	local fresh = {}
	for _, t in list do if now - t < 600 then table.insert(fresh, t) end end
	if #fresh >= REPORTS_PER_10_MIN then history[userId] = fresh return false end
	table.insert(fresh, now)
	history[userId] = fresh
	return true
end

remote.OnServerEvent:Connect(function(reporter: Player, targetId: unknown, category: unknown, note: unknown)
	if not allowed(reporter.UserId) then return end
	if typeof(targetId) ~= "number" or typeof(category) ~= "string" or not CATEGORIES[category] then return end
	local target = Players:GetPlayerByUserId(targetId)
	if not target or target == reporter then return end
	local rawNote = if typeof(note) == "string" then note:sub(1, 200) else ""
	local filtered = ""
	if rawNote ~= "" then
		local ok, result = pcall(function()
			return TextService:FilterStringAsync(rawNote, reporter.UserId, Enum.TextFilterContext.PublicChat)
				:GetNonChatStringForBroadcastAsync()
		end)
		filtered = if ok then result else "[filter failed]"
	end
	local root = target.Character and target.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	ModLog.write({
		at = os.time(), by = reporter.UserId, action = "report", target = target.UserId, reason = category,
		extra = {
			note = filtered, jobId = game.JobId, placeVersion = game.PlaceVersion,
			pos = if root then tostring(root.Position) else "n/a",
			speed = if root then root.AssemblyLinearVelocity.Magnitude else 0,
		},
	})
end)

Players.PlayerRemoving:Connect(function(p) history[p.UserId] = nil end)
```

## Decision guide

| If… | Then |
|---|---|
| Small game, no staff | Owner-only commands + Ban API + report log |
| Growing game with volunteer mods | Group ranks → levels; mods kick/mute, admins ban; every action logged |
| You need a web panel | Open Cloud User Restrictions API + your backend; never expose keys to the place |
| An exploiter is detected automatically | Log and flag; auto-kick on strong signals; human-reviewed bans for weaker ones |
| A creator-tool admin model is tempting | Only from the original source, kept updated, audited for `require(<id>)` |

## Checklist
- [ ] Permission resolved on the server and re-checked in every handler; fail closed.
- [ ] Mods can't act on equal or higher levels.
- [ ] Every command rate-limited and argument-validated.
- [ ] Ban API enabled (`BanningEnabled`), wrapped with retries; reasons within limits.
- [ ] All player-visible custom text filtered server-side; fail closed.
- [ ] Report button with server evidence, rate limit and review queue.
- [ ] Audit log for every mod action; rules and appeal route published.
- [ ] No third-party admin script with unknown `require(id)` calls.

## Muting, alts and ban history — details

- **Server-side mute:** every `TextChannel` holds a `TextSource` per member; set `textSource.CanSend = false` on the server to mute that player in that channel (e.g. `TextChatService.TextChannels.RBXGeneral`). It lasts until you set it back or the player leaves, so store timed mutes in the profile (`MutedUntil`) and re-apply on join.
- **Alt accounts:** `ExcludeAltAccounts = false` (the default) means Roblox also applies the ban to accounts it links to the same person. Roblox does not tell you which accounts those are. Set it to `true` only for a ban you deliberately want to keep narrow (e.g. a shared family device).
- **Device block:** `ApplyDeviceBlock = true` blocks the device for 24 h; use it for repeat ban evaders, not first offences.
- **Ban history:** `Players:GetBanHistoryAsync(userId)` returns `BanHistoryPages` with one entry per ban/unban action (fields such as whether it was a ban, duration, reasons, start time and place — exact field names **unverified**; print an entry on a production server before building UI on it). Production servers only.
- **Durations:** `Duration` is seconds; useful presets: 1 h = 3,600, 1 day = 86,400, 7 days = 604,800, 30 days = 2,592,000, permanent = `-1`.
- **Escalation ladder** (suggested, not a Roblox rule): warning → kick → 1-day ban → 7-day ban → permanent. Cheating with clear server evidence can skip straight to 7 days or permanent.
- **Open Cloud:** bans are exposed as user-restriction resources on the Open Cloud v2 API (per universe and per place), so a staff web panel can ban/unban and list restrictions with a scoped key. Endpoint paths and scope names — **unverified**; read the Open Cloud reference before building.

### What Roblox handles vs what you handle

| Situation | Who acts |
|---|---|
| Slurs, harassment, sexual content, scams, real-world threats | Roblox (Report Abuse); you may also mute/kick/ban in your game |
| Exploiting, glitch abuse, teaming against your rules | You (your rules, your bans, your appeals) |
| Inappropriate player-made text in your game | You must filter it; Roblox moderates accounts that type it |
| Real-money trading / selling items off-platform | Against Roblox Terms of Use — report to Roblox, and ban in your game if your rules say so |
| Appeals of your bans | You |
| Appeals of Roblox account moderation | Roblox support |

## Worked example

Give the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] its staff tools: a logged `/givecoins` that goes through the economy, a timed `/mute`, **automatic exploit flags** fed by the click rate limiter, filtered **pet nicknames**, and a cross-server `/announce`. Everything reuses `Permissions`, `ModLog` and the command loop from the Code section above.

### Step 1 — Value-creating commands go through the economy

`/givecoins` is the most-abused admin command in any game, so it's owner-only, capped, uses `PlayerDataService.addCoins` (so analytics and replication stay correct) and is logged before it runs.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/SimCommands.luau
-- Extra entries appended to COMMANDS in AdminCommands.server.luau.
local Players = game:GetService("Players")
local TextChatService = game:GetService("TextChatService")
local ServerScriptService = game:GetService("ServerScriptService")

local PlayerData = require(ServerScriptService.Server.Services.PlayerDataService)
local Permissions = require(script.Parent.Permissions)
local ModLog = require(script.Parent.ModLog)

local MAX_GIFT = 1_000_000
local MAX_MUTE_MIN = 24 * 60

type Handler = (actor: Player, args: { string }) -> ()
type Command = { alias: string, level: number, run: Handler }

local function findPlayer(name: string?): Player?
	if not name then
		return nil
	end
	local lower = string.lower(name)
	for _, p in Players:GetPlayers() do
		if string.lower(p.Name) == lower then
			return p
		end
	end
	return nil
end

local function setMuted(player: Player, muted: boolean)
	local channels = TextChatService:FindFirstChild("TextChannels")
	if not channels then
		return
	end
	for _, channel in channels:GetChildren() do
		if channel:IsA("TextChannel") then
			for _, source in channel:GetChildren() do
				if source:IsA("TextSource") and source.UserId == player.UserId then
					source.CanSend = not muted
				end
			end
		end
	end
end

local SimCommands: { Command } = {
	{ alias = "/givecoins", level = 3, run = function(actor, args)
		-- /givecoins <name> <amount> <reason...>
		local target = findPlayer(args[2])
		local amount = tonumber(args[3] or "")
		if not target or not amount or amount ~= amount or amount % 1 ~= 0 or amount <= 0 or amount > MAX_GIFT then
			return
		end
		local reason = string.sub(table.concat(args, " ", 4), 1, 200)
		ModLog.write({ at = os.time(), by = actor.UserId, action = "givecoins", target = target.UserId,
			reason = reason, extra = { amount = amount } })
		PlayerData.addCoins(target, amount)
	end },
	{ alias = "/mute", level = 1, run = function(actor, args)
		-- /mute <name> <minutes>
		local target = findPlayer(args[2])
		local minutes = tonumber(args[3] or "")
		if not target or not minutes or minutes <= 0 or minutes > MAX_MUTE_MIN then
			return
		end
		if Permissions.levelOf(target) >= Permissions.levelOf(actor) then
			return
		end
		setMuted(target, true)
		target:SetAttribute("MutedUntil", os.time() + math.floor(minutes * 60)) -- also persist in the profile
		ModLog.write({ at = os.time(), by = actor.UserId, action = "mute", target = target.UserId,
			reason = "", extra = { minutes = minutes } })
		task.delay(minutes * 60, function()
			if target.Parent then
				setMuted(target, false)
			end
		end)
	end },
}

return SimCommands
```

Note `findPlayer` matches the exact username only — display names aren't unique, so a moderator could kick the wrong person by display name. In `AdminCommands.server.luau`, `table.move(SimCommands, 1, #SimCommands, #COMMANDS + 1, COMMANDS)` before the loop that creates the `TextChatCommand`s.

### Step 2 — Automatic exploit flags from the rate limiter

The click limiter already rejects autoclickers; count the rejections and act on strong signals only. Humans with a laggy connection can trip a limiter briefly, so use a rolling window and flag before kicking.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/ExploitFlags.luau
local ModLog = require(script.Parent.ModLog)

local WINDOW = 60          -- seconds
local FLAG_AT = 200        -- rejected clicks per window -> log a flag
local KICK_AT = 1_000      -- rejected clicks per window -> kick (never auto-ban)

type Counter = { start: number, count: number, flagged: boolean }
local counters: { [Player]: Counter } = {}

local ExploitFlags = {}

function ExploitFlags.rejected(player: Player, kind: string)
	local now = os.clock()
	local c = counters[player]
	if not c or now - c.start > WINDOW then
		c = { start = now, count = 0, flagged = false }
		counters[player] = c
	end
	c.count += 1
	if c.count >= FLAG_AT and not c.flagged then
		c.flagged = true
		ModLog.write({ at = os.time(), by = 0, action = "flag", target = player.UserId, reason = kind,
			extra = { rejected = c.count, window = WINDOW, jobId = game.JobId } })
	end
	if c.count >= KICK_AT then
		counters[player] = nil
		ModLog.write({ at = os.time(), by = 0, action = "autokick", target = player.UserId, reason = kind })
		player:Kick("Unusual activity detected.")
	end
end

function ExploitFlags.forget(player: Player)
	counters[player] = nil
end

return ExploitFlags
```

In `ClickService`: `if not limiter.allow(player) then ExploitFlags.rejected(player, "ClickRate") return end`. 15 clicks/s accepted means a human never reaches 200 rejections a minute; an autoclicker at 60/s produces ~2,700. Bans for flagged players stay a **human decision** using the flag log.

### Step 3 — Filtered pet nicknames

Pet names are seen by other players, so they must be filtered with the owner's UserId. Store the raw name in the profile (private) and filter when broadcasting; if the filter fails, show the pet's default name.

Not run — check before use.

```lua
--!strict
-- server/Services/PetNameService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TextService = game:GetService("TextService")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local PetNameService = {}

function PetNameService.displayName(ownerId: number, petId: string, raw: string?): string
	local fallback = Config.Pets[petId] and Config.Pets[petId].name or "Pet"
	if not raw or raw == "" then
		return fallback
	end
	local ok, text = pcall(function()
		local result = TextService:FilterStringAsync(raw, ownerId, Enum.TextFilterContext.PublicChat)
		return result:GetNonChatStringForBroadcastAsync()
	end)
	return if ok and typeof(text) == "string" and text ~= "" then text else fallback -- fail closed
end

function PetNameService:Start()
	local rename = Remotes.event("RenamePet")
	local renamed = Remotes.event("PetRenamed")
	local limiter = RateLimit.new(0.2, 2) -- one rename per 5 s
	local checkName = Guard.string(20, "^[%w ]+$") -- letters, digits, spaces
	local checkUuid = Guard.string(64)

	rename.OnServerEvent:Connect(function(player: Player, rawUuid: unknown, rawName: unknown)
		if not limiter.allow(player) then
			return
		end
		local okU, uuid = checkUuid(rawUuid)
		local okN, name = checkName(rawName)
		local data = PlayerData.get(player) :: any
		if not okU or not uuid or not okN or not name or not data then
			return
		end
		local pet = data.Pets[uuid]
		if not pet then
			return -- not this player's pet
		end
		pet.Nickname = name -- raw, private
		local shown = PetNameService.displayName(player.UserId, pet.id, name)
		renamed:FireAllClients(player.UserId, uuid, shown)
	end)
end

return PetNameService
```

Because filtering yields, check ownership **again** if you do anything else with the pet after `displayName` returns — the pet may have been traded in between.

### Step 4 — Cross-server announcements and shutdown

Check permission on the server that receives the command, **then** publish. Receiving servers trust only the topic and validate shape; they never take an actor or level from the payload as proof.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Moderation/GlobalCommands.luau
local MessagingService = game:GetService("MessagingService")
local TextService = game:GetService("TextService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local ModLog = require(script.Parent.ModLog)

local TOPIC = "StaffBroadcast_v1"
local announce = Remotes.event("Announcement")

local GlobalCommands = {}

-- Called from a /announce handler AFTER Permissions.levelOf(actor) >= 2.
function GlobalCommands.announce(actor: Player, raw: string)
	local ok, text = pcall(function()
		return TextService:FilterStringAsync(string.sub(raw, 1, 200), actor.UserId, Enum.TextFilterContext.PublicChat)
			:GetNonChatStringForBroadcastAsync()
	end)
	if not ok or typeof(text) ~= "string" then
		return
	end
	ModLog.write({ at = os.time(), by = actor.UserId, action = "announce", target = 0, reason = text })
	pcall(function()
		MessagingService:PublishAsync(TOPIC, { kind = "announce", text = text })
	end)
end

function GlobalCommands:Start()
	pcall(function()
		MessagingService:SubscribeAsync(TOPIC, function(message: any)
			local d = message.Data
			if typeof(d) ~= "table" then
				return
			end
			if d.kind == "announce" and typeof(d.text) == "string" then
				announce:FireAllClients(string.sub(d.text, 1, 200))
			elseif d.kind == "shutdown" then
				for _, p in Players:GetPlayers() do
					p:Kick("The game is updating, please rejoin in a minute.")
				end
			end
		end)
	end)
end

return GlobalCommands
```

The text is filtered once on the sending server for broadcast; that's correct because every receiver shows it to everyone. A `/shutdownall` (level 3) publishes `{ kind = "shutdown" }`; kicking triggers `PlayerRemoving`, so ProfileStore still saves each player.

### Step 5 — Test the tools

1. Two-player Studio test with your UserId in `OWNER_IDS` and a second test account at level 0: every command from the level-0 account does nothing and logs nothing.
2. `/givecoins` with `-5`, `1e99`, `0/0` and a missing amount → refused; a valid gift appears in `ModLog_v1` with the reason.
3. Fire `Click` 60 times a second from the command bar for a minute → one `flag` entry, then an `autokick`.
4. Rename a pet to a filtered word on a **published** test place (filtering in Studio is limited) → others see hashes or the default name.
5. Ban a test alt for 1 hour on the published test place, rejoin to see the `DisplayReason`, then `/unban` it.

## Pitfalls
- **Client-side admin checks.** A GUI that hides admin buttons is not security; exploiters fire the remotes.
- **Admin remotes taking a target and an action from the client with no server check.** Instant "ban everyone" exploit.
- **`DisplayReason` with private info or slurs quoted from the offence.** It's shown to the user and filtered; keep it generic.
- **Banning from evidence a client sent.** Clients can fake reports and "evidence". Use server-side data.
- **No appeal path.** Wrong bans happen; with no appeal, players review-bomb and Roblox can't help them.
- **Logging with `print`.** Lost when the server closes. Persist.
- **Filtering once and storing the result forever.** Store raw text privately and filter at display, or re-filter.
- **Auto-banning from a single heuristic.** Lag spikes and new devices trip detectors; auto-kick at most, and let a human ban from the flag log.
- **Matching command targets by display name.** Display names aren't unique; match `Name` (username) or UserId.

## FAQ

**Q: Does `BanAsync` work from Studio?**
The call validates in Studio but doesn't apply to production, and `GetBanHistoryAsync` only works on production servers. Test bans on a published test place with an alt account.

**Q: How many players can one `BanAsync` call ban?**
Up to 50 UserIds per call. `DisplayReason` max 400 characters (filtered, shown to the user), `PrivateReason` max 1,000 (never shown).

**Q: Do bans cover every place in my experience?**
Yes by default (`ApplyToUniverse = true`). Set it to `false` for a place-only ban (e.g. banned from the ranked place but not the lobby); universe and place bans are separate scopes when unbanning.

**Q: Is HD Admin or Adonis safe to use?**
Generally yes from the official source and kept updated, but it's third-party code with full server access. Never take a re-upload, and search your place for `require(` with a numeric ID after inserting any model ([[Reference Repos - Roblox and Luau]] lists maintained tools).

**Q: Do I need to filter text in custom signs or pet names if chat is filtered?**
Yes. TextChatService only filters chat messages; anything else players type that others see goes through `TextService:FilterStringAsync` on the server, failing closed.

**Q: Can I give admins free items or currency?**
Yes, but it's the most abused permission. Make it owner-only, cap amounts, log every use before it runs, and route it through your normal economy code so analytics and saves stay correct.

**Q: Where should reports go — a DataStore or Discord?**
Store the report (with server evidence) in a DataStore or your own backend first; a Discord webhook is a notification, not storage, and Discord blocks Roblox's servers from some webhook use (**unverified** current state — use a proxy you control).

**Q: Should anti-exploit kicks happen on the client?**
No — exploiters control the client. Detect on the server from data you own (rate limiter rejections, impossible movement, impossible economy gains) and act from the server ([[Client-Server Architecture and Remote Security]]).

## Unverified / changes fast
- `BanHistoryPages` entry field names — **unverified**; print one on a production server first.
- Whether Discord still blocks direct webhook calls from Roblox game servers — **unverified**.
- Ban API rate limits are not published (docs say calls are throttled) — tune retries conservatively.
- Open Cloud User Restrictions API scopes and endpoints — check the Open Cloud reference before building a panel.
- Whether Roblox added an in-experience reporting hook for creators in 2026 — none found 2026-11-28 (**unverified**).
- `TextChatCommand` behaviour when created on the server vs client in late-2026 builds — test.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — Community Standards, Terms of Use and text-filtering policy pages.
- [[Architecture Case Studies - Games and Roblox]] — how larger Roblox games run moderation and anti-exploit.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — incident patterns, incl. bad admin actions and backdoors.
- [[Reference Repos - Roblox and Luau]] — admin frameworks (Cmdr and others) and their maintenance status.
- [[Errors and Fixes - Roblox and Luau]] and [[Cookbook - Luau and Roblox Recipes]] — strict-mode fixes and helpers for the command code.
- Players class reference (Ban API): https://create.roblox.com/docs/reference/engine/classes/Players
- TextService reference (filtering): https://create.roblox.com/docs/reference/engine/classes/TextService
- DevForum (Ban API announcements and discussion): https://devforum.roblox.com/

## Sources
- https://create.roblox.com/docs/reference/engine/classes/Players — BanAsync/UnbanAsync/GetBanHistoryAsync fields, limits, Studio behaviour, `BanningEnabled` (checked 2026-11-28)
- https://en.help.roblox.com/hc/articles/203312500 — custom experience rules: appeals go to creators; not reportable through Report Abuse (search snippet, 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/TextChatCommand — chat commands (from knowledge; not fetched)
- https://create.roblox.com/docs/reference/engine/classes/TextService — FilterStringAsync (from knowledge; not fetched)

## Related
- [[Client-Server Architecture and Remote Security]]
- [[Remotes and Networking Patterns]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[MemoryStore and MessagingService]]
- [[Trading System Walkthrough]]
- [[Roblox Development MOC]]
