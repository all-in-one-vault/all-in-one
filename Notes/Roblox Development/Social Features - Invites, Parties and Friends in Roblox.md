---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, social, invites, parties, friends, referrals, retention, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Build the social layer of a Roblox game in strict Luau: invite prompts with ExperienceInviteOptions and custom notification strings, share links with LaunchData, abuse-resistant referral rewards, the Party API (Player.PartyId, GetPlayersByPartyId, GetPartyAsync) to keep parties together through spawns, teams and teleports, friends-in-server bonuses, join-a-friend buttons, and experience events with RSVP."
use-when: ["adding an Invite Friends button or referral reward to a Roblox game", "keeping Roblox parties together on teams, spawns or when teleporting to a match", "giving a bonus for playing with friends without making it farmable", "reading LaunchData from invites or share links when a player joins", "adding join-a-friend or follow features to a lobby"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Social Features - Invites, Parties and Friends in Roblox

> [!summary] TL;DR
> - **Invites:** check `SocialService:CanSendGameInviteAsync(player)` in `pcall`, then `SocialService:PromptGameInvite(player, options)` with an `ExperienceInviteOptions` (`PromptMessage`, `InviteUser`, `InviteMessageId`, `LaunchData`). Both are called **on the client** for the local player; the server never trusts the client's claim that an invite was sent.
> - **LaunchData is capped at 200 characters** and arrives in `Player:GetJoinData().LaunchData` a few seconds after join (retry up to ~10 s). Put only an inviter `UserId` and a short tag in it (`{"r":123,"t":"inv"}`), never a reward amount.
> - **Referral rewards are paid on proof, not on prompt:** reward the inviter when the invitee actually joins with matching LaunchData, is new to the game, and stays N minutes. Cap per day, one reward per invitee for life, and store the "already referred" flag in the invitee's profile.
> - **Party API (June 2025):** `Player.PartyId` (empty string if none), `SocialService:GetPlayersByPartyId(id)` (players in this server) and `SocialService:GetPartyAsync(id)` (all members across servers with `UserId`, `PlaceId`, `JobId`, `PrivateServerId`, `ReservedServerAccessCode`). It does **not** work in Studio playtests without the Party Simulator beta; publish and test in the app.
> - Keep parties together in three places: **team assignment, spawn location, and match teleports** (one `TeleportAsync` call with all party members in the list).
> - "Friends" was renamed "Connections" in July 2025 and back to "Friends" in April 2026 with **no API changes**. Use "Friends" in UI text.

## Use this note when
- You want an Invite button, share link, referral reward or "play with friends" bonus.
- Party members end up on different teams, different spawns or different match servers.
- You are building a lobby that matches players into reserved servers and want parties to stay together.
- You want "join a friend" or "friends playing" panels in a hub.
- Read first: [[Client-Server Architecture and Remote Security]] (never trust the client) and [[Places, Teleports and Server Management]] (reserved servers, teleport retries).
- Read instead: [[Building a Roblox Community - Groups, Discord and Update Cadence]] for groups, Discord and Experience Notifications; [[Retention Mechanics That Work]] and [[Roblox Audience and Virality]] for the psychology of social hooks; [[MemoryStore and MessagingService]] for cross-server queues.

## The social toolkit at a glance

| Feature | API | Runs on | Notes |
|---|---|---|---|
| Invite friends prompt | `SocialService:PromptGameInvite(player, options?)` | Client (local player) | Default: list of friends; `InviteUser` targets one friend |
| Can the player invite? | `SocialService:CanSendGameInviteAsync(player, recipientId?)` | Client | Yields, can fail; varies by platform and account |
| Invite prompt closed | `SocialService.GameInvitePromptClosed(player, recipientIds)` | Client | `recipientIds` = who the player sent to (self-reported, do not reward on it) |
| Share link | `SocialService:PromptLinkSharingAsync(player, options)` | Client | Options include `ExpirationSeconds`, `PreviewTitle`, `PreviewDescription`, `LaunchData`; result `Enum.PromptLinkSharingResult` |
| Read invite/link data | `Player:GetJoinData().LaunchData` | Server | String, ≤ 200 characters for invites |
| Party ID | `Player.PartyId` | Server or client | Empty string if not in a party |
| Party members here | `SocialService:GetPlayersByPartyId(partyId)` | Server | Does not yield |
| Whole party, all servers | `SocialService:GetPartyAsync(partyId)` | Server | Yields; errors on an invalid GUID |
| Friends list | `Players:GetFriendsAsync(userId)` → `FriendPages` | Server | Paged; `IsOnline` field deprecated (2025) |
| Are two users friends? | `Player:IsFriendsWith(userId)` | Server | Yields (web call); cache the result |
| Friends online | `Player:GetFriendsOnline(maxFriends?)` | Client | Returns location info (place, `GameId`, `LocationType`) |
| Followed someone in | `Player.FollowUserId` | Server | UserId of the person they followed into the server, or 0 |
| Where is a user? | `TeleportService:GetPlayerPlaceInstanceAsync(userId)` | Server | Only works for friends who allow joins; respects privacy |
| Experience events | `SocialService:GetUpcomingExperienceEventsAsync()`, `PromptRsvpToEventAsync(eventId)`, `GetEventRsvpStatusAsync(eventId)` | Client | Events are created on the Creator Dashboard |
| Feedback form | `SocialService:PromptFeedbackSubmissionAsync({ FeedbackType = ... })` | Client | Native feedback prompt |
| Deprecated | `PromptPhoneBook`, `CanSendCallInviteAsync`, `CallInviteStateChanged`, `OnCallInviteInvoked`, `PromptLinkSharing` (non-Async) | — | Don't use in new code |

API list checked against the `SocialService` class page on 2026-12-01; `GetFriendsOnline` and `GetPlayerPlaceInstanceAsync` details are from knowledge (see Unverified).

## Invites done properly

### Where to put the Invite button
Players invite at moments of **pride or need**, not at random:

| Moment | Prompt text idea | Why it works |
|---|---|---|
| Just beat a hard stage | "Think your friends can beat stage 6?" | Pride, challenge |
| Co-op content needs more people | "This boss needs 3 players. Invite a friend?" | Real need |
| Lobby waiting for a match | "Fill your squad" | Natural pause |
| After first rare drop | "Show off your Shiny Dragon" | Social proof |
| Never | On join, on every death, every 5 minutes | Spammy; players close it and stop trusting the button |

Rules of thumb: at most one **automatic** invite prompt per session, always after a success moment, and a permanent Invite button in the menu. Never block progress behind inviting.

### Custom notification strings
The friend's notification text is an asset you create in the Creator Dashboard: experience → **Engagement → Notifications → Create a Notification String**. The text must include `{experienceName}` and may include `{displayName}`. Copy the asset ID and set it as `InviteMessageId`. Make 2–4 strings for different moments (challenge, co-op need, show-off). Strings belong to one experience.

### Client invite module

Not run — check before use.

```lua
--!strict
-- client/Controllers/InviteController.luau
local Players = game:GetService("Players")
local SocialService = game:GetService("SocialService")
local HttpService = game:GetService("HttpService")

local player = Players.LocalPlayer

export type InviteKind = "challenge" | "coop" | "showoff" | "menu"

-- Notification string asset IDs from the Creator Dashboard (placeholders).
local MESSAGE_IDS: { [InviteKind]: string } = {
	challenge = "YOUR_NOTIFICATION_ASSET_ID_1",
	coop = "YOUR_NOTIFICATION_ASSET_ID_2",
	showoff = "YOUR_NOTIFICATION_ASSET_ID_3",
	menu = "",
}

local PROMPTS: { [InviteKind]: string } = {
	challenge = "Think your friends can beat this?",
	coop = "This boss needs a team. Invite friends!",
	showoff = "Show your friends what you found!",
	menu = "Invite friends to play together!",
}

local InviteController = {}
local lastAutoPrompt = 0
local AUTO_PROMPT_COOLDOWN = 15 * 60 -- one automatic prompt per 15 minutes at most

local function canInvite(): boolean
	local ok, result = pcall(function()
		return SocialService:CanSendGameInviteAsync(player)
	end)
	return ok and result == true
end

-- tag: short string the server can recognise ("inv", "boss", ...). Keep LaunchData < 200 chars.
function InviteController.prompt(kind: InviteKind, tag: string, isAutomatic: boolean?): boolean
	if isAutomatic then
		if os.clock() - lastAutoPrompt < AUTO_PROMPT_COOLDOWN then
			return false
		end
		lastAutoPrompt = os.clock()
	end
	if not canInvite() then
		return false
	end
	local options = Instance.new("ExperienceInviteOptions")
	options.PromptMessage = PROMPTS[kind]
	local messageId = MESSAGE_IDS[kind]
	if messageId ~= "" and not string.find(messageId, "YOUR_", 1, true) then
		options.InviteMessageId = messageId
	end
	local launch = HttpService:JSONEncode({ r = player.UserId, t = string.sub(tag, 1, 12) })
	options.LaunchData = launch -- about 30 characters, far under 200
	local ok = pcall(function()
		SocialService:PromptGameInvite(player, options)
	end)
	return ok
end

-- Invite one specific friend (e.g. from a "Friends not here" list).
function InviteController.promptUser(userId: number, tag: string): boolean
	if not canInvite() then
		return false
	end
	local options = Instance.new("ExperienceInviteOptions")
	options.InviteUser = userId
	options.LaunchData = HttpService:JSONEncode({ r = player.UserId, t = string.sub(tag, 1, 12) })
	return (pcall(function()
		SocialService:PromptGameInvite(player, options)
	end))
end

-- Analytics only: how many people the player says they invited. Never reward on this.
SocialService.GameInvitePromptClosed:Connect(function(_who: Instance, recipientIds: { any })
	-- Send a count to the server for a funnel event (rate-limited remote), if wanted.
	local _count = #recipientIds
end)

return InviteController
```

### Share links
`PromptLinkSharingAsync` opens the native share sheet with a link that carries `LaunchData`. Use it for "share this build" or "share my island" features on mobile, where players send links in other apps. The same server code reads `GetJoinData().LaunchData`. Give links an expiry (`ExpirationSeconds`) when the data points at something temporary, like a party code. Confirm the exact options table on the class page before shipping (option names are from the official code sample, checked 2026-12-01).

## Reading LaunchData on the server

LaunchData can take a few seconds to show up. The official sample retries up to 10 times with a 1-second wait. Treat it as **untrusted input**: anyone can craft a link with any LaunchData.

Not run — check before use.

```lua
--!strict
-- server/Services/JoinDataService.luau
local Players = game:GetService("Players")
local HttpService = game:GetService("HttpService")

export type LaunchInfo = { referrer: number?, tag: string? }

local JoinDataService = {}
local cache: { [Player]: LaunchInfo } = {}

local function parse(raw: unknown): LaunchInfo
	if typeof(raw) ~= "string" or #raw == 0 or #raw > 200 then
		return {}
	end
	local ok, decoded = pcall(function()
		return HttpService:JSONDecode(raw)
	end)
	if not ok or typeof(decoded) ~= "table" then
		return {}
	end
	local info: LaunchInfo = {}
	local r = (decoded :: any).r
	if typeof(r) == "number" and r > 0 and r == math.floor(r) and r < 2 ^ 53 then
		info.referrer = r
	end
	local t = (decoded :: any).t
	if typeof(t) == "string" and #t <= 12 and string.match(t, "^[%w_]+$") then
		info.tag = t
	end
	return info
end

-- Yields up to ~10 s. Call from a task.spawn in PlayerAdded.
function JoinDataService.resolve(player: Player): LaunchInfo
	if cache[player] then
		return cache[player]
	end
	local info: LaunchInfo = {}
	for _ = 1, 10 do
		if not player.Parent then
			break
		end
		local joinData = player:GetJoinData()
		local raw = joinData.LaunchData
		if raw ~= nil and raw ~= "" then
			info = parse(raw)
			break
		end
		task.wait(1)
	end
	if player.Parent then
		cache[player] = info
	end
	return info
end

Players.PlayerRemoving:Connect(function(player)
	cache[player] = nil
end)

return JoinDataService
```

Note: `GetJoinData()` also carries `TeleportData` and `SourcePlaceId` for teleports; see [[Places, Teleports and Server Management]]. Teleport data from the client is equally untrusted.

## Referral rewards that can't be farmed

### Threat model
- Alt accounts: a player makes 50 alts and "invites" them all.
- Crafted links: someone posts a link with `r = their UserId` on a big Discord and gets paid for strangers. (This is arguably fine — that is real marketing — but it must be capped.)
- Returning players: an old player rejoins via an invite and the inviter gets paid for no new player.
- Self-referral: LaunchData with your own UserId.

### Rules that hold up

| Rule | How |
|---|---|
| Invitee must be **new** | Invitee profile has no `FirstJoin` before this session (fresh template) |
| Invitee must **stay** | Pay after 10 minutes of active play in the session (not AFK: some input or progress in the last 2 minutes) |
| **Once per invitee, ever** | Invitee profile stores `ReferredBy`; set once, never changed |
| **Cap per inviter** | Max 5 paid referrals per UTC day, 50 lifetime for big rewards; small cosmetic after that |
| No self-referral | `referrer ~= invitee.UserId` |
| Inviter may be offline | Write a pending reward to the inviter's **mailbox** (DataStore key per inviter, `UpdateAsync`), claim on their next join |
| Reward both sides | Invitee gets a small starter gift on join (no wait); inviter gets the bigger reward after the stay check |
| Rewards are soft currency or cosmetics | Never Robux-purchasable items with real value that create a farming incentive for alts |

Roblox also ships a **Friend Invite Reward System** (mentioned on the invite prompts docs page) that tracks and rewards inviters and invitees; check whether it fits before writing your own (its details are **unverified** here).

### ReferralService

Not run — check before use. Uses the simulator's `PlayerDataService` from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]; adapt `get`/`addCoins` to your data layer.

```lua
--!strict
-- server/Services/ReferralService.luau
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local ServerScriptService = game:GetService("ServerScriptService")

local PlayerDataService = require(ServerScriptService.Server.Services.PlayerDataService)
local JoinDataService = require(ServerScriptService.Server.Services.JoinDataService)

local MAILBOX = DataStoreService:GetDataStore("ReferralMailbox_v1")
local STAY_SECONDS = 10 * 60
local DAILY_CAP = 5
local INVITER_REWARD = 2500
local INVITEE_GIFT = 500

type Mail = { pending: number, day: number, paidToday: number, lifetime: number }

local function today(): number
	return math.floor(os.time() / 86400)
end

local function withRetry<T>(fn: () -> T): (boolean, T?)
	local delay = 1
	for attempt = 1, 5 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		if attempt < 5 then
			task.wait(delay)
			delay *= 2
		end
	end
	return false, nil
end

-- Atomically add one referral to the inviter's mailbox, respecting caps.
local function credit(inviterId: number): boolean
	local accepted = false
	local ok = withRetry(function()
		return MAILBOX:UpdateAsync(tostring(inviterId), function(old: Mail?): Mail?
			local mail: Mail = old or { pending = 0, day = today(), paidToday = 0, lifetime = 0 }
			if mail.day ~= today() then
				mail.day = today()
				mail.paidToday = 0
			end
			if mail.paidToday >= DAILY_CAP or mail.lifetime >= 50 then
				accepted = false
				return nil -- cancel the write
			end
			mail.paidToday += 1
			mail.lifetime += 1
			mail.pending += INVITER_REWARD
			accepted = true
			return mail
		end)
	end)
	return ok and accepted
end

-- Called when a player joins: claim any pending mailbox rewards.
local function claimMailbox(player: Player)
	local claimed = 0
	local ok = withRetry(function()
		return MAILBOX:UpdateAsync(tostring(player.UserId), function(old: Mail?): Mail?
			if not old or old.pending <= 0 then
				claimed = 0
				return nil
			end
			claimed = old.pending
			old.pending = 0
			return old
		end)
	end)
	-- If the profile save later fails, the coins are lost but never duplicated.
	-- For high-value rewards, write a claim id into the profile first (see Trading note's idempotency pattern).
	if ok and claimed > 0 and player.Parent then
		PlayerDataService.addCoins(player, claimed)
	end
end

local function handleInvitee(player: Player)
	local data = PlayerDataService.get(player)
	if not data then
		return
	end
	local info = JoinDataService.resolve(player)
	local referrer = info.referrer
	if not referrer or referrer == player.UserId then
		return
	end
	local anyData = data :: any
	-- New players only: the profile was created this session, and never referred before.
	if anyData.ReferredBy ~= nil or anyData.SessionsPlayed ~= 1 then
		return
	end
	anyData.ReferredBy = referrer -- set once; blocks double payment even if the server crashes later
	PlayerDataService.addCoins(player, INVITEE_GIFT)

	-- Stay check: must still be here and active after STAY_SECONDS.
	task.delay(STAY_SECONDS, function()
		if not player.Parent then
			return
		end
		local lastActive = player:GetAttribute("LastActiveAt")
		if typeof(lastActive) ~= "number" or os.time() - lastActive > 120 then
			return
		end
		if credit(referrer) then
			local inviter = Players:GetPlayerByUserId(referrer)
			if inviter then
				claimMailbox(inviter) -- inviter is in this server: pay now
			end
		end
	end)
end

Players.PlayerAdded:Connect(function(player)
	task.spawn(claimMailbox, player)
	task.spawn(handleInvitee, player)
end)

return {}
```

Notes on this code:
- `SessionsPlayed` and `LastActiveAt` are fields you add: increment `SessionsPlayed` when the profile loads; set the `LastActiveAt` attribute whenever the server processes a meaningful action (click, quest step) for that player.
- A single mailbox key per inviter means a popular inviter receives many `UpdateAsync` calls; at 5 per day that is fine. For creator campaigns with thousands of joins, aggregate in MemoryStore first ([[MemoryStore and MessagingService]]).
- For a cross-server "you got a referral!" toast, publish to MessagingService after a successful `credit`.

## Parties

### What the Party API gives you
Roblox's native **Party** feature lets friends group up in the app and join together. The **Party API** (announced on the DevForum on 2025-06-03) lets your game read that:

- `Player.PartyId: string` — empty when not in a party. A GUID otherwise.
- `SocialService:GetPlayersByPartyId(partyId): { Player }` — party members **in this server**. Empty table if none or invalid.
- `SocialService:GetPartyAsync(partyId): { PartyMemberData }` — all members across **all active servers of the experience**, ordered by when they accepted the invite. Each entry has `UserId`, `PlaceId`, `JobId`, and optional `PrivateServerId`, `ReservedServerAccessCode`. Errors if `partyId` is not a valid GUID, so check for `""` first and wrap in `pcall`.

It does **not** let you create parties, invite into them or kick from them; the party belongs to the platform. Max party size is not stated in the announcement (**unverified**). Testing: the API does not work in normal Studio playtests; a later **Party Simulator** Studio beta lets you fake parties (check its current status).

### Where to use parties

| Place | What to do |
|---|---|
| Team games | Put a party on the same team; balance teams by total party sizes |
| Spawning | Spawn party members near each other (same spawn pad) |
| Lobby → match | Queue a party as one unit; teleport them in one call to the same reserved server |
| Round-based games | Don't split a party between "playing" and "waiting" |
| Co-op bonuses | Small party bonus (e.g. +10% XP with 2+ party members present) |
| Matchmaking | Prefer filling a match with whole parties; never exceed team size |

### PartyService (server)

Not run — check before use.

```lua
--!strict
-- server/Services/PartyService.luau
local Players = game:GetService("Players")
local SocialService = game:GetService("SocialService")

export type Group = { id: string, members: { Player } }

local PartyService = {}

-- Group the players in this server into parties (solo players become groups of 1).
function PartyService.groups(players: { Player }?): { Group }
	local list = players or Players:GetPlayers()
	local byId: { [string]: Group } = {}
	local out: { Group } = {}
	for _, p in list do
		local id = p.PartyId
		if id == "" then
			table.insert(out, { id = "solo:" .. p.UserId, members = { p } })
		else
			local g = byId[id]
			if not g then
				g = { id = id, members = {} }
				byId[id] = g
				table.insert(out, g)
			end
			table.insert(g.members, p)
		end
	end
	-- Biggest groups first: makes greedy team filling work.
	table.sort(out, function(a, b)
		return #a.members > #b.members
	end)
	return out
end

-- Greedy balance: put each group on the team with the fewest players that still has room.
function PartyService.assignTeams(teams: { Team }, maxPerTeam: number)
	local counts: { [Team]: number } = {}
	for _, t in teams do
		counts[t] = 0
	end
	for _, g in PartyService.groups() do
		local best: Team? = nil
		for _, t in teams do
			if counts[t] + #g.members <= maxPerTeam and (best == nil or counts[t] < counts[best :: Team]) then
				best = t
			end
		end
		if best then
			for _, p in g.members do
				p.Team = best
			end
			counts[best] += #g.members
		else
			-- Group too big for any team: split, but keep as many together as possible.
			for _, p in g.members do
				local smallest = teams[1]
				for _, t in teams do
					if counts[t] < counts[smallest] then
						smallest = t
					end
				end
				p.Team = smallest
				counts[smallest] += 1
			end
		end
	end
end

-- Members of the party who are still in other servers (e.g. still loading in the lobby).
function PartyService.missingMembers(player: Player): { number }
	local id = player.PartyId
	if id == "" then
		return {}
	end
	local ok, members = pcall(function()
		return SocialService:GetPartyAsync(id)
	end)
	if not ok or typeof(members) ~= "table" then
		return {}
	end
	local missing = {}
	for _, m in members :: { any } do
		if m.JobId ~= game.JobId then
			table.insert(missing, m.UserId)
		end
	end
	return missing
end

return PartyService
```

### Teleporting a party together
In a lobby → match flow ([[Places, Teleports and Server Management]]), pass all party members **in one** `TeleportService:TeleportAsync(placeId, players, options)` call with the same `TeleportOptions.ReservedServerAccessCode`. Before teleporting, wait up to ~10 seconds for missing party members (from `missingMembers`) to arrive in the lobby, then go without them and let them follow: when they arrive in the lobby later, `GetPartyAsync` shows their friends' `ReservedServerAccessCode`, and you can send them to the same match if it still has room. Never trust a client-sent access code.

## Friends features

### "Playing with friends" bonus
A small bonus for friends in the same server is a proven retention hook (many simulators use +10% per friend, capped). Make it unfarmable:
- Count only **friends** (`IsFriendsWith`), not any player.
- Cap at 3–5 friends (e.g. +10% each, max +30%).
- Cache `IsFriendsWith` results per pair for the session; it is a web call.
- Recompute on `PlayerAdded`/`PlayerRemoving`, not every frame.

Not run — check before use.

```lua
--!strict
-- server/Services/FriendBonusService.luau
local Players = game:GetService("Players")

local PER_FRIEND = 0.10
local MAX_FRIENDS = 3

local FriendBonusService = {}
local pairCache: { [string]: boolean } = {}

local function key(a: number, b: number): string
	return if a < b then a .. ":" .. b else b .. ":" .. a
end

local function areFriends(a: Player, b: Player): boolean
	local k = key(a.UserId, b.UserId)
	local cached = pairCache[k]
	if cached ~= nil then
		return cached
	end
	local ok, result = pcall(function()
		return a:IsFriendsWith(b.UserId)
	end)
	local value = ok and result == true
	if ok then
		pairCache[k] = value -- only cache successful answers
	end
	return value
end

local function recompute(player: Player)
	if not player.Parent then
		return
	end
	local count = 0
	for _, other in Players:GetPlayers() do
		if other ~= player and areFriends(player, other) then
			count += 1
			if count >= MAX_FRIENDS then
				break
			end
		end
	end
	player:SetAttribute("FriendsHere", count)
	player:SetAttribute("FriendMultiplier", 1 + count * PER_FRIEND)
end

local function recomputeAll()
	for _, p in Players:GetPlayers() do
		task.spawn(recompute, p)
	end
end

function FriendBonusService.multiplier(player: Player): number
	local m = player:GetAttribute("FriendMultiplier")
	return if typeof(m) == "number" then m else 1
end

Players.PlayerAdded:Connect(recomputeAll)
Players.PlayerRemoving:Connect(function(leaving)
	for k in pairCache do
		local a, b = string.match(k, "^(%d+):(%d+)$")
		if tonumber(a) == leaving.UserId or tonumber(b) == leaving.UserId then
			pairCache[k] = nil
		end
	end
	task.defer(recomputeAll)
end)

return FriendBonusService
```

The client reads `FriendsHere` to show "+20% (2 friends here)" in the HUD. Attributes replicate; the client can't change the server's value.

### Join a friend / friends panel
A hub or lobby can show "Friends playing" with a Join button:
1. Client: `Players.LocalPlayer:GetFriendsOnline(50)` returns online friends with location info. Filter to entries in **this experience** (`GameId == game.GameId`) and to place instances.
2. Client sends "join userId X" to the server (rate-limited remote).
3. Server: `TeleportService:GetPlayerPlaceInstanceAsync(X)` in `pcall`; if it returns a place and instance in this experience, teleport with `TeleportOptions.ServerInstanceId`. The call respects the target's join privacy settings.
4. If the friend is in a **reserved** server (a match), refuse ("Your friend is in a match") or queue for the next match.

`Player.FollowUserId` tells you who a player followed into the server; use it to spawn them next to that friend and to show "You joined Alex!" for a warm welcome.

### Experience events and RSVP
Events (created in the Creator Dashboard under the experience's engagement tools) can be read in-game with `GetUpcomingExperienceEventsAsync()` and RSVP'd with `PromptRsvpToEventAsync(eventId)`. Show a "Notify me" button on an in-game event board; RSVPs get platform reminders. Pair this with timed events from [[Analytics, Live Ops and Events]].

## Safety and policy

| Topic | Rule |
|---|---|
| Who can invite | `CanSendGameInviteAsync` decides; it varies by platform and account. Hide the button when it returns false |
| Chat and age | Party and friend features don't bypass chat age bands; see [[Monetisation Policy, Safety and Age Rules]] |
| Incentives | Reward joins, not prompts. Don't put paid-currency rewards behind inviting; keep rewards modest and non-essential |
| Off-platform links | Share links go through Roblox's share sheet; don't ask players to post links elsewhere for rewards |
| Display names | Show `DisplayName` with `@Name` in social UI to reduce impersonation |
| Data | LaunchData and TeleportData are visible to and craftable by players; never put secrets or prices in them |

Roblox's terms and community standards on incentivised sharing change; read the current Creator Docs and community rules before launching a referral campaign (**unverified** whether specific invite-reward limits exist in policy as of 2026-12-01).

## Decision guide

| If... | Then |
|---|---|
| Your game is co-op or team-based | Party-aware teams and spawns first; invites second |
| Your game is solo with social flex | Share links and "show off" invites after rare drops |
| You run a lobby + matches | Queue parties as units; teleport in one call; wait ≤ 10 s for stragglers |
| You want viral growth | Referral rewards with new-player + stay checks, daily caps, mailbox for offline inviters |
| You have a hub world | Friends-playing panel with Join, `FollowUserId` welcome |
| Players complain parties split | Log `PartyId` per team per match in analytics; check the greedy assignment and the teleport list |
| You need to test parties | Publish to a test place and test in the app with real accounts, or use the Party Simulator beta |

## What great looks like

| Area | Quality bar |
|---|---|
| Invite UX | Invite button always in the menu; at most one automatic prompt per 15 minutes, only after a success or need moment; button hidden when `CanSendGameInviteAsync` is false |
| Messages | 2–4 custom notification strings that mention the game and the moment; prompt text fits on a phone |
| LaunchData | ≤ 50 characters, JSON with short keys, validated on the server as untrusted input |
| Referrals | Paid only for new players who stay 10 minutes; once per invitee; daily and lifetime caps; offline inviters paid via mailbox; zero duplicates under server crash tests |
| Parties | Same team and spawn for parties in 100% of test runs; match teleports carry whole parties; stragglers routed to the same reserved server when possible |
| Friends | Friend bonus is capped, cached, and shown clearly in the HUD; join-a-friend refuses matches politely |
| Analytics | Funnel events: invite prompt shown → sent count → invitee joined → invitee stayed → inviter rewarded ([[Analytics, Live Ops and Events]]) |

## Worked example: "Bring a friend" in the simulator

The simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] adds a social layer in one evening:

1. **Schema.** Add `ReferredBy: number?`, `SessionsPlayed: number` and `ReferralCount: number` to `Types.Data` and the template (`ReferredBy = nil`, `SessionsPlayed = 0`). Bump `Version` and add a migration step that sets missing fields ([[DataStores, Session Locking and ProfileStore]]).
2. **Session count.** In `PlayerDataService`'s loaded hook, `data.SessionsPlayed += 1`.
3. **Activity.** `ClickService` sets `player:SetAttribute("LastActiveAt", os.time())` on each accepted click (throttled to once per 10 s).
4. **Invite moments.** The client calls `InviteController.prompt("showoff", "egg", true)` after hatching a Legendary pet, and `InviteController.prompt("menu", "menu")` from a permanent Invite button on the side rail.
5. **Rewards.** `ReferralService` gives the invitee 500 coins at once and the inviter 2,500 coins after 10 active minutes, max 5 per day. Inviter sees a toast via `Remotes.event("Toast")`.
6. **Friend bonus.** `ClickService` multiplies income by `FriendBonusService.multiplier(player)` (max +30%). The HUD shows "Friends here: 2 (+20%)".
7. **Party spawns.** On `CharacterAdded`, if the player has party members here, move them to the first member's pet pen spawn instead of a random one.
8. **Tests.** (a) Publish to a test place; join account B from account A's invite; confirm `GetJoinData` shows `{"r":A,"t":"egg"}`. (b) Rejoin B from another invite: no second reward. (c) Leave B after 5 minutes: no inviter reward. (d) Craft a link with `r = B` while logged in as B: rejected.
9. **Analytics.** Log custom events `InvitePromptShown`, `InviteSent` (count), `ReferralJoin`, `ReferralPaid` so you can see conversion.

## Second worked example: referral links for a web SaaS (TypeScript)

The same rules — reward on proof, once per invitee, caps, untrusted link data — apply to a web app's "invite a teammate" or referral programme.

Not run — check before use.

```ts
// referrals.ts — Node 22 + a SQL database (pseudo-repository functions shown as interfaces)
import { randomBytes, createHmac, timingSafeEqual } from "node:crypto";

const SECRET = process.env.REFERRAL_HMAC_SECRET ?? ""; // set in the environment, never in code
if (SECRET.length < 32) throw new Error("REFERRAL_HMAC_SECRET missing or too short");

export interface Repo {
  getUser(id: string): Promise<{ id: string; createdAt: Date; referredBy: string | null } | null>;
  setReferredByIfNull(userId: string, referrerId: string): Promise<boolean>; // UPDATE ... WHERE referred_by IS NULL
  countPaidReferralsSince(referrerId: string, since: Date): Promise<number>;
  insertPendingReward(referrerId: string, refereeId: string): Promise<void>; // unique(referee_id)
  markRewardPayable(refereeId: string): Promise<void>;
}

// Link code = referrerId + nonce + HMAC, so codes can't be guessed or altered.
export function makeCode(referrerId: string): string {
  const nonce = randomBytes(6).toString("base64url");
  const body = `${referrerId}.${nonce}`;
  const sig = createHmac("sha256", SECRET).update(body).digest("base64url").slice(0, 16);
  return `${body}.${sig}`;
}

export function readCode(code: unknown): string | null {
  if (typeof code !== "string" || code.length > 120) return null;
  const parts = code.split(".");
  if (parts.length !== 3) return null;
  const [referrerId, nonce, sig] = parts;
  const expected = createHmac("sha256", SECRET).update(`${referrerId}.${nonce}`).digest("base64url").slice(0, 16);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return referrerId;
}

const DAILY_CAP = 5;

// Called right after sign-up with the code from the landing URL (stored in a cookie).
export async function attachReferral(repo: Repo, newUserId: string, code: unknown): Promise<void> {
  const referrerId = readCode(code);
  if (!referrerId || referrerId === newUserId) return;
  const user = await repo.getUser(newUserId);
  if (!user || Date.now() - user.createdAt.getTime() > 60 * 60 * 1000) return; // only brand-new accounts
  if (!(await repo.setReferredByIfNull(newUserId, referrerId))) return; // once per referee, atomically
  await repo.insertPendingReward(referrerId, newUserId);
}

// Called when the referee does the "stay" action (e.g. first paid invoice, or 7 active days).
export async function qualify(repo: Repo, refereeId: string): Promise<void> {
  const user = await repo.getUser(refereeId);
  if (!user?.referredBy) return;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if ((await repo.countPaidReferralsSince(user.referredBy, since)) >= DAILY_CAP) return;
  await repo.markRewardPayable(refereeId);
}
```

Mapping: the HMAC code plays the role of LaunchData (but signed, because a web link can be forged more easily and rewards are often money); `setReferredByIfNull` is the `ReferredBy` profile flag; "first paid invoice" is the "stays 10 minutes" check; the daily cap is the same. Money rewards add tax and fraud rules (US/UK/EU consumer and tax rules for referral credits differ; treat referral credit as a discount where possible and check local guidance).

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Rewarding when `GameInvitePromptClosed` returns recipients | Self-reported by the client; farmable with no one joining | Reward when the invitee joins with LaunchData and passes the stay check |
| Calling `PromptGameInvite` from the server | It's a client prompt for the local player | Client calls it; server only reads join data |
| Skipping `CanSendGameInviteAsync` | Errors or an empty prompt on platforms/accounts that can't invite | Check in `pcall`; hide the button on false |
| Putting a reward amount or item in LaunchData | Anyone can craft LaunchData | Only an inviter id + short tag; server decides rewards |
| Reading `GetJoinData()` once on join | LaunchData can arrive seconds later | Retry for up to ~10 s |
| `GetPartyAsync("")` | Errors on invalid GUID | Check `PartyId ~= ""` and `pcall` |
| Testing party code only in Studio | API doesn't work in plain playtests | Publish and test in the app, or use the Party Simulator beta |
| Teleporting party members one by one | They can land in different servers | One `TeleportAsync` with all members and the same access code |
| `IsFriendsWith` in a loop every heartbeat | Web call per pair; throttling and lag | Cache per pair for the session; recompute on join/leave |
| Friend bonus counts any player | Turns into a "join big servers" bonus, not social | Count friends only, with a cap |
| Renaming UI to "Connections" | Roblox reverted to "Friends" in April 2026 | Use "Friends" and "Trusted Friends" |
| Using deprecated `PromptPhoneBook` / call invites | Deprecated, may stop working | Use `PromptGameInvite` and `PromptLinkSharingAsync` |

## FAQ

**Q: Can I know whether an invited friend accepted?**
Only by them joining. The invitee's server reads LaunchData with the inviter's id; tell the inviter via MessagingService if they are in another server.

**Q: Can the game create a party or add someone to it?**
No. Parties are a platform feature; the API is read-only. Use your own "squad" system (MemoryStore hash map keyed by a squad code) if you need in-game parties, and prefer platform parties when present.

**Q: Do party members always land in the same server when they join from the app?**
The platform tries to keep them together, but full servers, reserved servers and teleports can split them. Your code is responsible inside the game: same team, same spawn, same match.

**Q: How big should a friend bonus be?**
10% per friend capped at 30% is common in simulators. Bigger bonuses push players to beg strangers to friend them, which is bad for safety and annoying.

**Q: Should invite rewards be exclusive items?**
A small cosmetic (badge, title, trail) for "Brought 1 / 5 / 25 friends" works well and is less farmable than currency. Pair with [[Badges, Achievements and Collection Logs in Roblox]].

**Q: Where do I see invite performance?**
Your own analytics events (shown → sent → joined → stayed). The Creator Dashboard also has engagement analytics; check what it reports for invites in your experience (**unverified** which invite metrics are shown as of 2026-12-01).

**Q: Can I invite players who are not friends?**
Invites go to friends. For strangers, use share links (`PromptLinkSharingAsync`) or community channels ([[Building a Roblox Community - Groups, Discord and Update Cadence]]).

## Pitfalls
- **Profile not loaded yet** when `handleInvitee` runs → it returns early and the referral is lost. Call it from the data layer's "loaded" hook, not raw `PlayerAdded`.
- **Mailbox claim before profile load** → coins added to a nil profile. Same fix.
- **Party code runs before `PartyId` is set**: read it after `PlayerAdded` and again before team assignment; don't cache it at join forever (players can leave a party mid-session).
- **Teams locked too early**: assign teams after a short lobby wait so party members who load slower are counted.
- **Join-a-friend into a full server**: `TeleportAsync` fails; show "Server full" and offer "Join a server with space" instead of retrying forever.
- **Invite spam in UI tests**: automated UI tests that click Invite will open real prompts; guard with a test flag.

## Unverified / changes fast
- Max party size and any Party API rate limits — not stated in the 2025-06-03 announcement.
- Party Simulator Studio beta: release state as of 2026-12-01 **unverified**.
- `Player:GetFriendsOnline` return fields and the 200 cap, and `TeleportService:GetPlayerPlaceInstanceAsync` privacy behaviour — from knowledge, not re-checked 2026-12-01.
- `FriendPages.IsOnline` deprecation (announced January 2025 with an October rollout) — whether fully removed is **unverified**.
- `PromptLinkSharingAsync` option names beyond those in the official sample, and the link lifetime limits — **unverified**.
- Friend Invite Reward System details (mentioned on the invite prompts docs page) — **unverified**.
- Any policy limits on invite incentives — **unverified**; check current community standards.

## Real-world references
- Simulators commonly show "+X% friend boost" on the HUD; the cap-and-cache pattern here matches that design.
- Team shooters and party games on Roblox keep parties together on teams; the greedy party assignment here is the standard approach.
- The psychology behind social hooks: [[Roblox Audience and Virality]], [[Retention Mechanics That Work]], [[Competition, Leaderboards and Social Comparison]].
- Lobby → reserved server flow: [[Places, Teleports and Server Management]].

## Sources
- SocialService class reference (methods, events, deprecations, Party API members): https://create.roblox.com/docs/reference/engine/classes/SocialService (checked 2026-12-01)
- Player invite prompts guide (ExperienceInviteOptions fields, notification strings, LaunchData 200-character cap, retry sample): https://create.roblox.com/docs/production/promotion/invite-prompts (checked 2026-12-01)
- ExperienceInviteOptions class (four properties): https://create.roblox.com/docs/reference/engine/classes/ExperienceInviteOptions (checked 2026-12-01)
- "Party API Is Here!" DevForum announcement, 2025-06-03 (PartyId, GetPlayersByPartyId, GetPartyAsync, Studio limitation): https://devforum.roblox.com/t/party-api-is-here-enable-connected-player-experiences-and-drive-deeper-engagement/3676068 (checked 2026-12-01)
- Party Simulator Studio beta thread: https://devforum.roblox.com/t/beta-studio-party-simulator-play-test-your-party-based-logic/4037049 (seen in search 2026-12-01, not opened)
- Friends → Connections (July 2025) and back to Friends (April 2026), no API changes: https://about.roblox.com/newsroom/2026/04/expanding-trusted-friends and https://devforum.roblox.com/t/friends-are-back-expanding-trusted-friends-for-a-new-way-to-chat-and-play/4554217 (search summaries, 2026-12-01)
- GetFriendsAsync `IsOnline` deprecation: https://devforum.roblox.com/t/updating-friends-api-deprecating-isonline-property-from-getfriendsasync/3171177 (search summary, 2026-12-01)

## Related
- [[Places, Teleports and Server Management]] · [[MemoryStore and MessagingService]] · [[DataStores, Session Locking and ProfileStore]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]] · [[Analytics, Live Ops and Events]] · [[Discovery and the Algorithm]]
- [[Badges, Achievements and Collection Logs in Roblox]] · [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]
- [[Roblox Audience and Virality]] · [[Retention Mechanics That Work]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Roblox Development MOC]]
