---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, luau, teleport, servers, matchmaking, live-ops]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Multi-place Roblox games: how a universe shares data, TeleportService:TeleportAsync with the current TeleportOptions fields (ReservedServerId, VipServerId, ServerInstanceId), retry and TeleportInitFailed handling, reserved servers for matches, lobby and party matchmaking, server size and fill settings, and update rollouts with Server management restarts and the ServerRestartScheduled event."
use-when: ["splitting a game into a lobby and match places", "teleporting groups of players to a private match server", "handling failed teleports", "building a lobby queue or party system", "choosing max players and server fill", "shipping an update without kicking everyone"]
stack: [roblox, luau]
level: intermediate
---

# Places, Teleports and Server Management

> [!summary] TL;DR
> - One **experience (universe)** can hold many **places**. They share DataStores, MemoryStores, MessagingService, products and passes. Use extra places for lobbies, matches, worlds that are too big for one place, or test copies.
> - Teleport from the **server** with `TeleportService:TeleportAsync(placeId, players, options)` in `pcall`, retry on `Flooded`/`Failure`, and listen to `TeleportInitFailed`. The client `Teleport()` and `ReserveServer()` are deprecated.
> - **Reserved (private match) servers:** set `TeleportOptions.ReservedServerId` to a GUID you generate (`HttpService:GenerateGUID(false)`); the first teleport with that id creates the server, later ones join it. `ShouldReserveServer` and `ReservedServerAccessCode` are now marked deprecated.
> - **Teleport data** (`SetTeleportData`) is visible to and changeable by the client. Never put currency, items or "won match" in it — use DataStores or MemoryStore.
> - **Updates:** Creator Hub → *Configurations → Server management* → *Restart Servers* with "Restart only servers with outdated versions" and "Delay server restart" (1–60 min). Servers receive `DataModel.ServerRestartScheduled`; players are moved automatically, grouped by old server.

## Use this note when
- Your game needs a lobby + matches, several worlds, or private servers.
- Teleports fail, lose parties, or players arrive without their data.
- You're planning how to ship updates without wrecking sessions.
- Read instead: [[MemoryStore and MessagingService]] for cross-server matchmaking queues and announcements; [[DataStores, Session Locking and ProfileStore]] for data across teleports (session lock release timing); [[Analytics, Live Ops and Events]] for update and event planning.

## Universes and places

| Concept | What it is |
|---|---|
| Experience (universe) | The game players see; has one **start place** and optional extra places |
| Place | A separate DataModel/map with its own servers and version |
| Shared across places | DataStores, OrderedDataStores, MemoryStores, MessagingService topics, developer products, game passes, badges, Open Cloud access |
| Not shared | Instances, scripts (unless you use packages), server memory, place settings like max players |

When to add a place:
- **Lobby → match**: matches need fixed teams, a clean map, and no late joiners.
- **Separate worlds** in a big simulator or RPG, when one place would be too heavy even with streaming.
- **Event places** that you can update without touching the main place.
- **Staging/test place** in the same universe so tests use the same DataStore names (use a test scope or prefix).

Share code across places with **packages** or a Rojo project per place that reuses the same `src/shared` ([[Studio Workflow, Tooling and Testing]]). Keep data schemas identical across places — a match place that saves an old schema can corrupt profiles.

**Access control** (place setting): Fully open / Limited to same universe / Secure within universe only. For match places that must only be reached by your teleports, use the most restrictive option that works. The *Allow Third Party Teleports* setting controls teleports **to other creators' games**.

## TeleportService essentials

| API | Notes |
|---|---|
| `TeleportService:TeleportAsync(placeId, {Player}, TeleportOptions?)` | Server only. Yields. Returns a `TeleportAsyncResult`. Wrap in `pcall` |
| `TeleportOptions.ReservedServerId` | Your GUID → a reserved server (created on first use) |
| `TeleportOptions.VipServerId` | A private (VIP) server's id (`game.PrivateServerId` in that server) |
| `TeleportOptions.ServerInstanceId` | Join a specific public server (`game.JobId` of the target) |
| `TeleportOptions.ForcePublicServer` | Force a public server |
| `TeleportOptions:SetTeleportData(data)` | Small, non-secret, client-visible data |
| `TeleportService.TeleportInitFailed` | Fires when a teleport fails late without an error from `TeleportAsync` |
| `TeleportService:GetPlayerPlaceInstanceAsync(userId)` | Find which place/server a user is in (for "join friend") |
| `TeleportService:SetTeleportGui(gui)` (client) | Loading screen shown during teleport; read with `GetArrivingTeleportGui` on arrival |
| `Player:GetJoinData()` (server) | `TeleportData`, `SourcePlaceId`, `SourceGameId`, etc. on arrival |
| Deprecated | `Teleport`, `TeleportPartyAsync`, `TeleportToPlaceInstance`, `TeleportToPrivateServer`, `TeleportToSpawnByName`, `ReserveServer`, `ReserveServerAsync`, `ShouldReserveServer`, `ReservedServerAccessCode` |

The `ReservedServerId` approach and the deprecation of `ReserveServer` are from the TeleportService/TeleportOptions reference pages checked 2026-11-28; the date of that change is **unverified**. Older tutorials use `ReserveServer` → access code → `ReservedServerAccessCode`; migrate.

In Studio you can only teleport between places of the same universe; many teleport behaviours need a live test.

## Code: safe teleport with retries

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Teleport/SafeTeleport.luau
local TeleportService = game:GetService("TeleportService")
local Players = game:GetService("Players")

local MAX_ATTEMPTS = 5
local RETRY_DELAY = 1
local FLOOD_DELAY = 15

local SafeTeleport = {}

-- In-flight teleports, so TeleportInitFailed can retry with the same options.
type Pending = { placeId: number, options: TeleportOptions?, attempts: number }
local pending: { [Player]: Pending } = {}

local function attempt(placeId: number, players: { Player }, options: TeleportOptions?): boolean
	for i = 1, MAX_ATTEMPTS do
		local ok, result = pcall(function()
			return TeleportService:TeleportAsync(placeId, players, options)
		end)
		if ok then return true end
		warn(("[Teleport] attempt %d failed: %s"):format(i, tostring(result)))
		task.wait(RETRY_DELAY * i)
	end
	return false
end

function SafeTeleport.go(placeId: number, players: { Player }, options: TeleportOptions?): boolean
	-- Drop players who left or are already teleporting.
	local list = {}
	for _, p in players do
		if p.Parent == Players and not pending[p] then
			pending[p] = { placeId = placeId, options = options, attempts = 0 }
			table.insert(list, p)
		end
	end
	if #list == 0 then return false end
	local ok = attempt(placeId, list, options)
	if not ok then
		for _, p in list do pending[p] = nil end
	end
	return ok
end

TeleportService.TeleportInitFailed:Connect(function(player: Player, result: Enum.TeleportResult, message: string, placeId: number, options: TeleportOptions?)
	local p = pending[player]
	if not p then return end
	p.attempts += 1
	if p.attempts > MAX_ATTEMPTS then
		pending[player] = nil
		warn(("[Teleport] giving up on %d: %s"):format(player.UserId, message))
		return
	end
	if result == Enum.TeleportResult.Flooded then
		task.wait(FLOOD_DELAY)
	elseif result == Enum.TeleportResult.Failure then
		task.wait(RETRY_DELAY)
	else
		-- e.g. GameNotFound, Unauthorized: not retryable
		pending[player] = nil
		warn(("[Teleport] not retrying %s for %d"):format(result.Name, player.UserId))
		return
	end
	attempt(placeId, { player }, options)
end)

Players.PlayerRemoving:Connect(function(p) pending[p] = nil end)

return SafeTeleport
```

Before teleporting, **save and release** the player's profile (ProfileStore does this on leave). The destination server must wait for the session lock to free; ProfileStore handles the wait. Hand-rolled locks need a retry loop on load ([[DataStores, Session Locking and ProfileStore]]).

## Reserved servers for matches

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Match/StartMatch.luau  (lobby place)
local HttpService = game:GetService("HttpService")
local SafeTeleport = require(script.Parent.Parent.Teleport.SafeTeleport)

local ARENA_PLACE_ID = 0 -- your arena place id

local function startMatch(players: { Player }, mode: string): string?
	local matchId = HttpService:GenerateGUID(false)
	local options = Instance.new("TeleportOptions")
	options.ReservedServerId = matchId
	-- Non-secret hints only. The arena re-checks everything.
	options:SetTeleportData({ mode = mode, matchId = matchId, teamSize = #players // 2 })
	if SafeTeleport.go(ARENA_PLACE_ID, players, options) then
		return matchId
	end
	return nil
end

return startMatch
```

In the arena place:

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Match/Arrival.server.luau  (arena place)
local Players = game:GetService("Players")

local VALID_MODES = { Duos = true, Squads = true }
local LOBBY_PLACE_ID = 0 -- your lobby place id
local expectedMode: string? = nil

local function onJoin(player: Player)
	local data = player:GetJoinData()
	local td = data.TeleportData
	-- Trust the source place id (set by Roblox), not the teleport data contents.
	if data.SourcePlaceId ~= LOBBY_PLACE_ID then
		player:Kick("Please join from the lobby.")
		return
	end
	local mode = if typeof(td) == "table" then (td :: any).mode else nil
	if typeof(mode) ~= "string" or not VALID_MODES[mode] then mode = "Duos" end
	expectedMode = expectedMode or mode -- first arrival decides; others must match
end

Players.PlayerAdded:Connect(onJoin)
```

`game.PrivateServerId ~= ""` and `game.PrivateServerOwnerId == 0` together indicate a reserved server (as opposed to a player-owned private server, which has an owner id). A reserved server shuts down when empty like any other.

Kicking players whose `SourcePlaceId` isn't the lobby is optional — the access-control setting already restricts who can join; the kick is a fallback. Studio test joins have no source place; skip the check with `RunService:IsStudio()`.

## Matchmaking and lobbies

| Approach | Good for | How |
|---|---|---|
| **In-server queue pads** | Small games, party-friendly | Players stand on a pad; when N are on it (or a timer ends), teleport them together to a new reserved server |
| **Cross-server queue** | Bigger games, skill brackets | MemoryStore queue/sorted map; a matcher in one server pops groups and teleports them — [[MemoryStore and MessagingService]] |
| **Public match servers** | Casual drop-in | Just teleport to the match place; Roblox fills public servers |
| **Join friend / party** | Social | `GetPlayerPlaceInstanceAsync` + `ServerInstanceId` |

Queue-pad sketch (in-server):

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Lobby/QueuePad.luau
local Players = game:GetService("Players")
local startMatch = require(script.Parent.Parent.Match.StartMatch)

local SIZE = 4
local COUNTDOWN = 10

return function(pad: BasePart, mode: string)
	local queued: { [Player]: boolean } = {}
	local countdownEnds: number? = nil

	local function list(): { Player }
		local out = {}
		for p in queued do
			if p.Parent == Players then table.insert(out, p) end
		end
		return out
	end

	pad.Touched:Connect(function(hit)
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		if player and not queued[player] then
			queued[player] = true
			pad:SetAttribute("Queued", #list())
		end
	end)

	task.spawn(function()
		while pad.Parent do
			task.wait(0.5)
			-- remove players who walked off the pad (server-side distance check)
			for p in queued do
				local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				if not root or (root.Position - pad.Position).Magnitude > pad.Size.Magnitude then
					queued[p] = nil
				end
			end
			local players = list()
			pad:SetAttribute("Queued", #players)
			if #players >= 2 and not countdownEnds then
				countdownEnds = os.clock() + COUNTDOWN
			elseif #players < 2 then
				countdownEnds = nil
			end
			if countdownEnds and (os.clock() >= countdownEnds or #players >= SIZE) then
				local group = table.move(players, 1, math.min(SIZE, #players), 1, {})
				for _, p in group do queued[p] = nil end
				countdownEnds = nil
				task.spawn(startMatch, group, mode)
			end
		end
	end)
end
```

The UI reads the `Queued` attribute for "2/4 — starting in 7". Parties: keep a server-side party table and only queue the party leader; teleport all members together.

## Server size and fill

- **Max players** per place (Creator Hub → place → settings). Bigger servers mean more social energy but more network, physics and memory per server. Simulators commonly use 8–16; social hangouts 20–50; battle royales 50–100. Limits above 100 are **unverified** for general availability.
- **Server fill**: *Roblox optimised* (lets Roblox leave room so friends can join) vs *Maximum* (fill to capacity) vs *Customised* (reserve N slots for friends/invites). Names as commonly shown; **unverified** exact current wording.
- Performance checks at max size: run a load test with the most expensive scenario (everyone in one area using abilities) — [[Performance, Streaming and Mobile]].
- Lower max players for a match place than the lobby; matches don't want strangers joining mid-game (reserved servers solve that anyway).

## Updates and restarts

From the "Release game updates" docs and the Server Management announcement (Sep 2025):

| Option | Effect |
|---|---|
| **Don't restart** | Old servers keep running old code until they empty; players can be on different versions for a while. Only safe when data formats didn't change |
| **Restart Servers** + *Restart only servers with outdated versions* | Restarts servers not on the latest published place version. Docs recommend always ticking it unless your workflow doesn't depend on place version |
| + *Delay server restart* (1–60 min) | Stops matchmaking to marked servers; players can finish and leave ("bleed-off"); then remaining players are teleported automatically to updated servers, grouped by their old server |
| Stop the game entirely | Revoke access through the public audience setting |

The Server management page lists places with running servers (excluding Team Create), server/player counts, outdated counts, and refreshes every 5 s; there's no limit on in-progress restarts, and you can't shut down a single server from there. Existing soft-shutdown scripts keep working.

### React to a scheduled restart

`DataModel.ServerRestartScheduled` fires with `restartTime` (DateTime), `source` (`Enum.CloseReason.DeveloperUpdate` or `RobloxMaintenance`) and `attributes` (your custom JSON or an empty dictionary).

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Ops/RestartNotice.server.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Notice = ReplicatedStorage.Remotes.ServerNotice :: RemoteEvent

game.ServerRestartScheduled:Connect(function(restartTime: DateTime, source: Enum.CloseReason, attributes: { [string]: any })
	local secondsLeft = math.max(0, restartTime.UnixTimestamp - DateTime.now().UnixTimestamp)
	local text = if source == Enum.CloseReason.DeveloperUpdate
		then "New update! This server restarts soon — your progress is saved."
		else "Roblox maintenance: this server restarts soon."
	Notice:FireAllClients(text, secondsLeft)
	-- Don't start new rounds that can't finish in time.
	workspace:SetAttribute("NoNewRounds", secondsLeft < 300)
end)
```

Check the exact event signature against the DataModel reference before shipping; the field names above are from the update docs (checked 2026-11-28). Always keep `BindToClose` saving data — the final shutdown still runs it ([[DataStores, Session Locking and ProfileStore]]).

### Safer releases
- Ship content **hidden behind a config flag** ahead of time, then flip the flag (DataStore/MemoryStore config read every minute, or set via Open Cloud — [[Open Cloud and External Tools for Roblox]]). Timed events then start everywhere at once, no restart needed.
- **Schema changes**: make new code read old data (migrations), deploy, restart outdated servers; never let old servers write new-format data they don't understand.
- Multiple places: publish all affected places, then restart them together, so a lobby on v2 doesn't send players to an arena on v1 with a different teleport-data shape. Version your teleport data (`{ v = 2, ... }`).

## Worked example

Add a "Boss Raid" mode to the simulator: a lobby pad that sends up to 4 players to a raid place, then returns them with rewards.

1. **Places:** add `BossRaid` place to the universe. Access control: Secure within universe only. Max players: 4.
2. **Lobby:** a `QueuePad(pad, "Raid")` near the boss portal. `startMatch` creates a `ReservedServerId`.
3. **Raid arrival:** `Arrival.server.luau` checks `SourcePlaceId`, loads profiles via ProfileStore (waits for the lobby to release the lock).
4. **Rewards:** granted **in the raid place** directly into the profile (shared universe DataStore) when the boss dies — not via teleport data.
5. **Return:** after the victory screen, `SafeTeleport.go(LOBBY_PLACE_ID, players)` with no options → public lobby server. If you want the group to stay together, use a new `ReservedServerId` for a lobby copy (usually not needed).
6. **Failures:** if the raid teleport fails after retries, unqueue and show "Couldn't start raid — try again".
7. **Update day:** publish both places; Server management → select both → Restart Servers, outdated only, delay 10 minutes. `RestartNotice` stops new raids in the last 5 minutes.

## What great looks like

| Area | Quality bar |
|---|---|
| Reliability | Under 1% of players stuck after a teleport attempt (log failures with `AnalyticsService` custom events); every failure shows a friendly message and puts the player back in the queue UI |
| Security | Arrival trusts only Roblox-set fields (`SourcePlaceId`, `PrivateServerId`) and a **server-written roster** (MemoryStore), never teleport data contents |
| Data | Profile released before teleport; destination waits for the lock; rewards written in the place where they were earned |
| Feel | Loading screen set with `SetTeleportGui` that matches the destination; arrival screen in `ReplicatedFirst` hides the world until it streams in; party stays together |
| Match lifecycle | Arena has clear states (Waiting → Countdown → Playing → Results → Return) with timeouts for every state, so a match with leavers still ends |
| Releases | All places published together; restarts use "outdated only" + delay; teleport data carries a version number |

## Code: server-written match roster (anti-spoofing)

Teleport data can be edited by the client, and `SourcePlaceId` alone doesn't stop a player teleporting into someone else's match by id. The lobby writes the roster to MemoryStore **before** teleporting; the arena only accepts players on the roster.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Match/Roster.luau  (shared by lobby and arena places via a package or Rojo)
local MemoryStoreService = game:GetService("MemoryStoreService")
local map = MemoryStoreService:GetSortedMap("MatchRosters_v1")

local ROSTER_TTL = 15 * 60 -- seconds; longer than any match

export type Roster = { mode: string, userIds: { number }, createdAt: number }

local Roster = {}

local function retry<T>(fn: () -> T): (boolean, T?)
	for i = 1, 4 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		task.wait(0.5 * 2 ^ (i - 1))
	end
	return false, nil
end

function Roster.write(matchId: string, mode: string, players: { Player }): boolean
	local ids = {}
	for _, p in players do
		table.insert(ids, p.UserId)
	end
	local value: Roster = { mode = mode, userIds = ids, createdAt = os.time() }
	local ok = retry(function()
		return map:SetAsync(matchId, value, ROSTER_TTL)
	end)
	return ok
end

function Roster.read(matchId: string): Roster?
	local ok, value = retry(function()
		return map:GetAsync(matchId)
	end)
	if ok and typeof(value) == "table" then
		return value :: Roster
	end
	return nil
end

return Roster
```

Lobby: generate `matchId`, call `Roster.write(matchId, mode, group)`, put only `matchId` (and a version) in teleport data, then teleport with `ReservedServerId = matchId`.

Arena: the reserved server can't read its own `ReservedServerId`, so read the `matchId` from the **first** arrival's teleport data, load the roster, and check that `game.PrivateServerId` is set (reserved) and every arriving `UserId` is on it. A spoofed `matchId` points to a roster the attacker isn't on, so they're kicked.

```lua
--!strict
-- ServerScriptService/Match/ArenaGate.server.luau  (arena place)
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Roster = require(script.Parent.Roster)

local LOBBY_PLACE_ID = 0
local roster: Roster.Roster? = nil
local matchId: string? = nil
local allowed: { [number]: boolean } = {}

local function reject(player: Player, why: string)
	warn(("[ArenaGate] %d rejected: %s"):format(player.UserId, why))
	player:Kick("This match couldn't be joined. Returning you to the lobby is safe — try again.")
end

local function onJoin(player: Player)
	if RunService:IsStudio() then
		return
	end
	if game.PrivateServerId == "" or game.PrivateServerOwnerId ~= 0 then
		return reject(player, "not a reserved server")
	end
	local join = player:GetJoinData()
	if join.SourcePlaceId ~= LOBBY_PLACE_ID then
		return reject(player, "wrong source place")
	end
	if not roster then
		local td = join.TeleportData
		local id = if typeof(td) == "table" then (td :: any).matchId else nil
		if typeof(id) ~= "string" or #id > 64 then
			return reject(player, "no match id")
		end
		local loaded = Roster.read(id)
		if not loaded then
			return reject(player, "roster missing")
		end
		-- Only cache the roster once a player on it has arrived, so a spoofed id can't poison the server.
		if not table.find(loaded.userIds, player.UserId) then
			return reject(player, "not on roster")
		end
		roster, matchId = loaded, id
		for _, uid in loaded.userIds do
			allowed[uid] = true
		end
	end
	if not allowed[player.UserId] then
		return reject(player, "not on roster")
	end
end

Players.PlayerAdded:Connect(onJoin)
```

The roster is cached only after an arriving player is confirmed on it, so an attacker who arrives first with a fake or someone else's `matchId` is kicked without changing the server's state. Reserved servers also stay unreachable without the id, so this is defence in depth.

## Code: match lifecycle with timeouts

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Match/MatchLoop.server.luau  (arena place)
local Players = game:GetService("Players")
local SafeTeleport = require(game.ServerScriptService.Teleport.SafeTeleport)

local LOBBY_PLACE_ID = 0
local WAIT_FOR_ROSTER = 30   -- seconds to wait for everyone to arrive
local COUNTDOWN = 5
local MATCH_LENGTH = 180
local RESULTS = 8

type State = "Waiting" | "Countdown" | "Playing" | "Results" | "Return"
local function setState(s: State)
	workspace:SetAttribute("MatchState", s)
end

local function alive(): number
	return #Players:GetPlayers()
end

setState("Waiting")
local deadline = os.clock() + WAIT_FOR_ROSTER
local expected = 4 -- or #roster.userIds from ArenaGate
while os.clock() < deadline and alive() < expected do
	task.wait(0.25)
end
if alive() == 0 then
	return -- server closes when empty
end

setState("Countdown")
workspace:SetAttribute("Countdown", COUNTDOWN)
for i = COUNTDOWN, 1, -1 do
	workspace:SetAttribute("Countdown", i)
	task.wait(1)
end

setState("Playing")
local endsAt = os.clock() + MATCH_LENGTH
while os.clock() < endsAt and alive() > 0 and workspace:GetAttribute("Winner") == nil do
	task.wait(0.2)
end

setState("Results")
-- Rewards are granted here, server-side, into each profile (not via teleport data).
task.wait(RESULTS)

setState("Return")
SafeTeleport.go(LOBBY_PLACE_ID, Players:GetPlayers(), nil)
```

The UI reads `MatchState`, `Countdown` and `Winner` attributes; no remotes are needed for display. If `ServerRestartScheduled` fires mid-match, end the match early with a "draw" and still grant participation rewards.

## Code: teleport loading screen that matches the destination

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/TeleportScreen.client.luau (lobby place)
local TeleportService = game:GetService("TeleportService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local template = ReplicatedStorage:WaitForChild("UI"):WaitForChild("TeleportScreen") :: ScreenGui
-- Set once; Roblox shows it while the teleport runs and passes it to the destination.
TeleportService:SetTeleportGui(template:Clone())
```

```lua
--!strict
-- ReplicatedFirst/Arrival.client.luau (arena place) — keep the loading look until the map streams in
local TeleportService = game:GetService("TeleportService")
local Players = game:GetService("Players")
local ReplicatedFirst = game:GetService("ReplicatedFirst")

local gui = TeleportService:GetArrivingTeleportGui()
if gui then
	ReplicatedFirst:RemoveDefaultLoadingScreen()
	gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")
	if not game:IsLoaded() then
		game.Loaded:Wait()
	end
	task.wait(0.5) -- small buffer so the first frame isn't empty terrain
	gui:Destroy()
end
```

With streaming enabled, also wait for the player's spawn area (`Player:RequestStreamAroundAsync` on the server, or wait for a known model client-side) before removing the screen ([[Performance, Streaming and Mobile]]).

## Decision guide

| Need | Use |
|---|---|
| Short rounds, everyone in one map, drop-in fine | One place, round system in-server (no teleports) |
| Fixed teams, no late joiners, clean map each time | Lobby + match place with reserved servers |
| Skill or region matching across many servers | MemoryStore queue + reserved servers ([[MemoryStore and MessagingService]]) |
| Big world, memory over budget even with streaming | Split into world places, teleport with a world-unlock check on the server |
| Friends must land together | Reserved server for the party, or `ServerInstanceId` with a fallback |
| Player-paid private servers | Private (VIP) servers — `VipServerId`; check `PrivateServerOwnerId` for owner perks |
| Testing teleports | Test universe, live; Studio **Test Teleports** is on the RDC 2026 roadmap for early 2027 (checked 2026-12-01) |

## Second worked example: a three-world simulator

"Gem Valley" has Meadow (start place), Caverns and Volcano worlds as separate places, unlocked with gems.

1. **Unlocks are server data:** `profile.Worlds = { Meadow = true }`. Buying Volcano deducts gems and sets `Worlds.Volcano = true` in one server function.
2. **Portal:** client fires `RequestWorld("Volcano")`. Server: rate limit → validate the string is a known world → check `profile.Worlds.Volcano` → `SafeTeleport.go(WORLD_PLACE[world], { player })`. No teleport data needed.
3. **Arrival in Volcano:** the world place loads the profile and checks `Worlds.Volcano`; if false (spoofed teleport via a friend-follow, say), it teleports the player back to Meadow instead of kicking.
4. **Friends:** "Join friend" button uses `GetPlayerPlaceInstanceAsync(friendId)`; the server checks the joiner has that world unlocked before teleporting with `ServerInstanceId`.
5. **Updates:** all three places published together; restart outdated with a 10-minute delay.

## Common AI mistakes
- **Calling `TeleportService:Teleport` from a LocalScript** (old tutorials). Server `TeleportAsync` only.
- **Using `ReserveServer` + access codes** in new code. Use `ReservedServerId`.
- **Trusting `TeleportData` for rewards, rank or team.** Client-visible and editable; use DataStores/MemoryStore.
- **Not handling `TeleportInitFailed`** — the call "succeeds" but the player never leaves.
- **Teleporting without waiting for the save** — the destination loads stale data or waits on the lock.
- **Forgetting the arena needs its own data scripts** — each place runs its own server code; shared modules must be published to every place.
- **Expecting teleports to work in Studio across universes.** They don't; test live.

## Checklist
- [ ] Teleports only from the server, in `pcall`, with retries and `TeleportInitFailed` handling.
- [ ] Reserved servers via `ReservedServerId` (GUID); no deprecated `ReserveServer` in new code.
- [ ] Teleport data contains no secrets or rewards; versioned; validated on arrival.
- [ ] Profiles saved/released before teleport; destination waits for the lock.
- [ ] Match places access-restricted; source place checked as a fallback.
- [ ] Max players tested under load at the worst case.
- [ ] `ServerRestartScheduled` handled; `BindToClose` saves.
- [ ] Multi-place updates published and restarted together; teleport data versioned.

## Pitfalls
- **Teleporting from a LocalScript** with the old `Teleport()` → deprecated and unvalidated. Server `TeleportAsync`.
- **Rewards in teleport data** → client edits it. Put rewards in the profile.
- **No retry** → a few percent of teleports fail on busy days; players get stuck in the lobby. Retry.
- **Teleporting before save** → destination loads old data, or the session lock stalls. Save/release first.
- **Restarting all servers without delay** mid-match → players lose rounds. Delay + outdated only.
- **Different code versions across places** → teleport data shape mismatch. Publish together.
- **Huge max players** to look "popular" → lag and poor retention. Pick the size the design needs.
- **Using `ServerInstanceId` for parties** → target server may be full. Use a reserved server for groups that must stay together.

## FAQ

**Q: Are DataStores shared between places?**
Yes, within the same universe. Not across different universes.

**Q: How many players can I teleport at once?**
The docs page doesn't state a per-call limit (checked 2026-11-28). Teleport groups of a match's size; for whole-server moves, Roblox's restart flow handles it.

**Q: How long does a reserved server live?**
Until it's empty and shuts down, like any server. Reusing the same `ReservedServerId` later creates a new one if it's gone (behaviour as described for "first teleport creates the server").

**Q: Can players join a reserved server from the website?**
No — only by teleport with the id (or friends following, **unverified** for reserved servers).

**Q: What's the difference between private (VIP) servers and reserved servers?**
Private servers are bought by players (you set the price); reserved servers are created by your code. Detect with `game.PrivateServerOwnerId`.

**Q: Do I still need a soft-shutdown script?**
Mostly no: delayed restarts plus automatic teleport to updated servers cover it. Keep custom logic only for special needs (e.g. saving a round state).

**Q: How do I test teleports?**
Publish a test copy universe and test live with two accounts; Studio support is limited to same-universe places.

**Q: Can I move players to another creator's game?**
Only if the target allows it and you enable *Allow Third Party Teleports*. Keep it off unless needed.

**Q: How do I stop someone joining a match they weren't queued for?**
Write the roster to MemoryStore in the lobby before teleporting and check it on arrival (code above). Access control "Secure within universe" plus reserved servers already block most cases.

**Q: What should happen if a teammate never arrives?**
Wait a fixed time (e.g. 30 s), then start with whoever arrived or end the match with a refund of any entry cost. Every state needs a timeout.

**Q: Can I show a custom loading screen during teleports?**
Yes: `SetTeleportGui` on the client before the server teleports, then `GetArrivingTeleportGui` in `ReplicatedFirst` at the destination.

## Unverified / changes fast
- Studio Test Teleports (RDC 2026 roadmap, early 2027) — delivery **unverified**.
- MemoryStore sorted-map TTL limits and quotas — check [[MemoryStore and MessagingService]] before sizing rosters.
- When `ReserveServer`/`ShouldReserveServer`/`ReservedServerAccessCode` were deprecated in favour of `ReservedServerId`: **unverified** date (deprecation seen on reference pages 2026-11-28).
- Server fill option names and >100-player limits: **unverified**.
- `ServerRestartScheduled` exact parameter types: from the update docs; check the class reference.
- Whether friends can follow into reserved servers: **unverified**.

## Real-world references
- Round-based games (BedWars-style, horror co-op, raid games) use lobby pads that teleport groups to reserved servers.
- Large simulators split worlds into separate places and teleport between them, sharing one profile store.
- Roblox's own update flow moved from "Migrate to latest update" to "Restart servers for updates" and then to the Server management page (announced 2025-09-18).

## Sources
- https://create.roblox.com/docs/projects/teleport — TeleportAsync usage, `ReservedServerId` via GUID, `VipServerId`, `ServerInstanceId`, teleport data visible to clients, retry example (Flooded 15 s, Failure retry, 5 attempts), access control options (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/TeleportOptions — properties incl. `ForcePublicServer`; `ShouldReserveServer` and `ReservedServerAccessCode` marked deprecated (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/TeleportService — current vs deprecated members (checked 2026-11-28).
- https://create.roblox.com/docs/projects/update-games — Restart Servers options, 1–60 min delay, automatic teleport, `ServerRestartScheduled` fields, config-flag release tip (checked 2026-11-28).
- https://devforum.roblox.com/t/introducing-server-management/3941907 — Server management page details, 5 s refresh, soft-shutdown scripts unaffected (announced 2025-09-18; checked 2026-11-28).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — Test Teleports in Studio, early 2027 (checked 2026-12-01).

## Related
- [[Social Features - Invites, Parties and Friends in Roblox]]
- [[MemoryStore and MessagingService]]
- [[DataStores, Session Locking and ProfileStore]]
- [[Analytics, Live Ops and Events]]
- [[Performance, Streaming and Mobile]]
- [[Open Cloud and External Tools for Roblox]]
- [[Combat, Hitboxes and Server Authority]]
- [[Studio Workflow, Tooling and Testing]]
- [[Roblox Development MOC]]
