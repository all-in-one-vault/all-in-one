---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, luau, leaderboards, datastores]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to build all-time, weekly and monthly global leaderboards on Roblox with OrderedDataStore: key and store naming, write and read cadence that stays inside the documented request budgets, big-number encoding, in-world display boards, name and thumbnail lookup, and keeping cheaters off the board."
use-when: ["adding a global top-100 board to a Roblox game", "adding weekly or monthly resetting leaderboards", "fixing DataStore throttling warnings caused by leaderboards", "storing scores larger than an integer can hold on a board", "removing banned players from a leaderboard"]
stack: [roblox, luau]
level: intermediate
---

# Global Leaderboards with OrderedDataStore

> [!summary] TL;DR
> - Use **one OrderedDataStore per board per period**: `Coins_AllTime_v1`, `Coins_W2948` (week index), `Coins_M2026_11`. Key = `tostring(userId)`, value = an **integer** score.
> - **Write** each player's score at most once every 60–120 s and on leave, only if it changed. **Read** the top 100 (`GetSortedAsync(false, 100)`, max page size 100) once every 60–120 s per board per server, cache it, and push it to clients.
> - Budget: per server, ordered **List** requests are `5 + 2 × players` per minute and ordered **Write** requests `30 + 5 × players`; per experience, List is `300 + 2 × CCU`. Three boards read once a minute is fine; reading on every player join is not.
> - Scores above `2^53` (simulator numbers) don't fit — store `floor(log10(score) × 10^13)` and decode for display.
> - Board values come only from server state. Remove banned players with `RemoveAsync` and filter them on read.
> - For a live, fast-changing board ("top this hour") use a MemoryStore sorted map instead — see [[MemoryStore and MessagingService]].

## Use this note when
- You want a top-N board that spans every server.
- You're getting "DataStore request was added to queue" warnings and the leaderboard is the cause.
- Read instead: [[DataStores, Session Locking and ProfileStore]] for player profiles (boards never belong in the profile); [[MemoryStore and MessagingService]] for sub-minute live boards; [[Analytics, Live Ops and Events]] for event design around weekly boards.

## What OrderedDataStore is (and isn't)

`DataStoreService:GetOrderedDataStore(name, scope?)` returns a store whose values are **integers** and which can be **listed in sorted order** with `GetSortedAsync(ascending, pageSize, minValue?, maxValue?)`. That's the only thing it does better than a normal DataStore.

| Feature | Ordered | Standard |
|---|---|---|
| Value type | integer | any JSON-able value |
| Sorted listing | yes, `GetSortedAsync` | no |
| Versioning / metadata | no (`DataStoreKeyInfo` always nil) | yes |
| Page size | 1–100 | n/a |
| Key name | 50 chars max | 50 chars max |
| Good for | boards, rankings | profiles, config |

`GetSortedAsync` returns a `DataStorePages`; `GetCurrentPage()` gives `{ { key: string, value: number } }`, and `AdvanceToNextPageAsync()` costs another List request. `MinValue`/`MaxValue` must be integers with `MaxValue >= MinValue`.

## Budgets (documented, checked 2026-11-28)

**Per server, ordered stores, requests per minute** (`n` = players in that server):

| Request | Formula | 20-player server |
|---|---|---|
| Read (`GetAsync`, `BatchGetAsync`, `UpdateAsync` read) | 60 + 40n | 860 |
| Write (`SetAsync`, `IncrementAsync`, `UpdateAsync` write) | 30 + 5n | 130 |
| List (`GetSortedAsync`, `AdvanceToNextPageAsync`) | 5 + 2n | 45 |
| Remove (`RemoveAsync`) | 30 + 5n | 130 |

**Per experience, shared across all servers and Open Cloud** (`CCU` = concurrent users): Read `300 + 40 × CCU`, Write `300 + 20 × CCU`, List `300 + 2 × CCU`, Remove `300 + 40 × CCU`. Servers also get a one-time startup burst.

What this means:
- **List is the tight one.** A 6-player server has `5 + 12 = 17` List requests per minute. Three boards × one read per minute = 3. Fine. Reading the board every time someone opens the UI (or joins) can burn it.
- **Writes**: 20 players × 3 boards ÷ 2 minutes = 30 writes/min against 130. Fine. Writing every coin pickup is not.
- **Open Cloud shares the budget.** A Discord bot polling your board every second eats into game servers' List quota. Rate-limit external tools (see [[Open Cloud and External Tools for Roblox]]).
- Per-key throughput: 4 MB/min write, 25 MB/min read across all servers — irrelevant for integer scores.

## Periods: all-time, weekly, monthly

Use **a new store name per period**. Nothing needs "resetting"; next week simply writes to a new store.

| Period | Store name | Period id formula (UTC) |
|---|---|---|
| All-time | `Coins_AllTime_v1` | none |
| Weekly (Monday start) | `Coins_W<week>` | `week = (os.time() // 86400 + 3) // 7` (1970-01-01 was a Thursday; +3 shifts the boundary to Monday 00:00 UTC) |
| Monthly | `Coins_M<yyyy>_<mm>` | `os.date("!%Y_%m")` |
| Daily | `Coins_D<day>` | `os.time() // 86400` |

- **Weekly/monthly boards track gains in that period**, not total coins. Keep a `PeriodStart` snapshot per player (server memory, re-created on join from the board's current value via `GetAsync`) or store per-period progress in the profile: `Weekly = { Week = 2948, Gained = 12345 }`.
- Show "resets in 2d 4h" from the same UTC formula.
- Old stores keep their data. Whether ordered stores count toward the 2025+ DataStore storage quota is **unverified**; cleaning old rows one key at a time doesn't scale, so either accept the leftover rows or move short-period boards to MemoryStore sorted maps, which expire on their own (45-day default TTL).
- Rewards for last week's top 10: a single server (any) reads last week's store once after the reset and writes reward grants into a standard DataStore "mailbox" keyed by UserId; the player's server applies it on next join. Make it idempotent with a `ClaimedWeek` field.

## Big numbers

Simulator scores pass `2^53` (about 9 × 10^15) quickly, and OrderedDataStore needs integers. Encode logarithmically:

```
stored = floor(log10(score + 1) × 10^13)      -- fits up to score ≈ 1e308
display = 10 ^ (stored / 10^13) - 1           -- approximate, fine for ranking
```

Order is preserved, precision is ~13 significant digits — far more than any "1.23Qd" display needs. Pick one encoding per store name and never mix (bump `_v2` if you change it).

## Code

### Board module (server)

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Leaderboards/BoardService.luau
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

export type Period = "AllTime" | "Weekly" | "Monthly"
export type Row = { Rank: number, UserId: number, Score: number }

local SCALE = 1e13
local WRITE_EVERY = 90   -- seconds per player per board
local READ_EVERY = 90    -- seconds per board per server
local TOP_N = 100

local BoardUpdated = ReplicatedStorage.Remotes.BoardUpdated :: RemoteEvent

local BoardService = {}

local function weekId(): number
	return (os.time() // 86400 + 3) // 7
end

local function storeName(stat: string, period: Period): string
	if period == "AllTime" then return stat .. "_AllTime_v1" end
	if period == "Weekly" then return ("%s_W%d"):format(stat, weekId()) end
	return ("%s_M%s"):format(stat, os.date("!%Y_%m"))
end

function BoardService.encode(score: number): number
	if score <= 0 then return 0 end
	return math.floor(math.log10(score + 1) * SCALE)
end

function BoardService.decode(stored: number): number
	return 10 ^ (stored / SCALE) - 1
end

-- Retry with exponential backoff + jitter. Returns ok, result.
local function withRetry<T>(label: string, fn: () -> T): (boolean, T?)
	local delay = 1
	for attempt = 1, 4 do
		local ok, result = pcall(fn)
		if ok then return true, result end
		warn(("[Board] %s failed (attempt %d): %s"):format(label, attempt, tostring(result)))
		if attempt < 4 then
			task.wait(delay + math.random())
			delay *= 2
		end
	end
	return false, nil
end

-- ===== Writes =====
type Pending = { score: number, lastSent: number, lastWritten: number? }
local pending: { [string]: { [number]: Pending } } = {} -- [stat..period][userId]
local banned: { [number]: boolean } = {}

function BoardService.markBanned(userId: number)
	banned[userId] = true
end

-- Call this from your economy whenever the stat changes. Cheap: only updates memory.
function BoardService.report(player: Player, stat: string, period: Period, score: number)
	if banned[player.UserId] or score ~= score or score < 0 then return end
	local key = stat .. "|" .. period
	local t = pending[key]
	if not t then t = {}; pending[key] = t end
	local p = t[player.UserId]
	if not p then
		t[player.UserId] = { score = score, lastSent = 0 }
	else
		p.score = score
	end
end

local function flush(userId: number, key: string, force: boolean)
	local p = pending[key] and pending[key][userId]
	if not p then return end
	local now = os.clock()
	if not force and now - p.lastSent < WRITE_EVERY then return end
	local encoded = BoardService.encode(p.score)
	if p.lastWritten == encoded then return end -- unchanged, skip the write
	p.lastSent = now
	local stat, period = string.match(key, "^(.-)|(.+)$")
	local store = DataStoreService:GetOrderedDataStore(storeName(stat :: string, period :: Period))
	local ok = withRetry("SetAsync " .. key, function()
		store:SetAsync(tostring(userId), encoded)
		return true
	end)
	if ok then p.lastWritten = encoded end
end

-- Stagger: each loop tick handles everyone whose timer is due.
task.spawn(function()
	while true do
		task.wait(5)
		for key, t in pending do
			for userId in t do
				flush(userId, key, false)
			end
		end
	end
end)

Players.PlayerRemoving:Connect(function(player)
	for key, t in pending do
		if t[player.UserId] then
			task.spawn(flush, player.UserId, key, true)
			-- drop memory after the forced flush is queued
			task.delay(30, function() t[player.UserId] = nil end)
		end
	end
end)

-- ===== Reads =====
local cache: { [string]: { rows: { Row }, at: number } } = {}

function BoardService.top(stat: string, period: Period): { Row }
	local key = stat .. "|" .. period
	local c = cache[key]
	return if c then c.rows else {}
end

local function refresh(stat: string, period: Period)
	local store = DataStoreService:GetOrderedDataStore(storeName(stat, period))
	local ok, pages = withRetry("GetSortedAsync " .. stat .. period, function()
		return store:GetSortedAsync(false, TOP_N)
	end)
	if not ok or not pages then return end
	local rows: { Row } = {}
	for _, entry in (pages :: DataStorePages):GetCurrentPage() do
		local userId = tonumber(entry.key)
		if userId and not banned[userId] then
			table.insert(rows, { Rank = #rows + 1, UserId = userId, Score = BoardService.decode(entry.value) })
		end
	end
	cache[stat .. "|" .. period] = { rows = rows, at = os.clock() }
	BoardUpdated:FireAllClients(stat, period, rows)
end

function BoardService.track(stat: string, periods: { Period })
	task.spawn(function()
		task.wait(math.random() * 10) -- desync servers so they don't all read at :00
		while true do
			for _, period in periods do
				refresh(stat, period)
				task.wait(2)
			end
			task.wait(READ_EVERY)
		end
	end)
end

Players.PlayerAdded:Connect(function(player)
	-- Late joiners get the cached board, no extra List request.
	for key, c in cache do
		local stat, period = string.match(key, "^(.-)|(.+)$")
		BoardUpdated:FireClient(player, stat, period, c.rows)
	end
end)

return BoardService
```

Use it:

```lua
--!strict
-- ServerScriptService/Leaderboards/init.server.luau
local BoardService = require(script.Parent.BoardService)
BoardService.track("Coins", { "AllTime", "Weekly" })
BoardService.track("Rebirths", { "AllTime" })
-- in the economy: BoardService.report(player, "Coins", "AllTime", profile.TotalCoinsEarned)
--                 BoardService.report(player, "Coins", "Weekly", profile.Weekly.Gained)
```

Budget check for a 12-player server: List = `5 + 24 = 29`/min; this uses 3 boards per 90 s = 2/min. Write = `30 + 60 = 90`/min; worst case 12 players × 3 boards per 90 s = 24/min. Plenty of room left for other data.

### Names and thumbnails (server, batched and cached)

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Leaderboards/Names.luau
local UserService = game:GetService("UserService")

local cache: { [number]: string } = {}
local Names = {}

function Names.resolve(userIds: { number }): { [number]: string }
	local missing = {}
	for _, id in userIds do
		if not cache[id] then table.insert(missing, id) end
	end
	-- GetUserInfosByUserIdsAsync takes a list; chunk to stay polite.
	for i = 1, #missing, 100 do
		local chunk = table.move(missing, i, math.min(i + 99, #missing), 1, {})
		local ok, infos = pcall(function()
			return UserService:GetUserInfosByUserIdsAsync(chunk)
		end)
		if ok and infos then
			for _, info in infos :: { any } do
				cache[info.Id] = info.DisplayName
			end
		end
	end
	local out = {}
	for _, id in userIds do out[id] = cache[id] or ("Player " .. id) end
	return out
end

return Names
```

Thumbnails can be loaded on the **client** with a content id string, which costs no server calls:
`rbxthumb://type=AvatarHeadShot&id=<userId>&w=150&h=150`.

The chunk size of 100 for `GetUserInfosByUserIdsAsync` is a safe choice, not a documented maximum — **unverified**.

## Display boards

**In-world board** (a part with a `SurfaceGui`):
- Build the rows on the **client** from `BoardUpdated` — every client renders its own copy, the server sends one small table.
- `SurfaceGui.SizingMode = PixelsPerStud` (around 50) keeps text crisp; `LightInfluence = 0` so it's readable at night.
- Show top 10–25 on the in-world board, full 100 in a scrolling UI.
- Highlight the local player's row, and show the player's own score below. An exact "You: 1,234th" is not cheap: OrderedDataStore has no "rank of key" call. Options: show "Not in top 100" with their score, or keep a coarse rank estimate from a MemoryStore sorted map (`GetRangeAsync` around their value) — **unverified** cost at scale.

**Leaderstats** (the player list on the top right) is per-server, not global — it's not a leaderboard, but players expect it; keep both.

## Keeping cheaters off

- The board is written from **server state** only. There is no remote involved. If a cheater appears on the board, the bug is in your economy, not the board — see [[Common Roblox Exploits and How to Stop Them]].
- Add a **sanity cap** in `report`: reject a weekly gain more than X × the theoretical max rate for the time played. Log it to your audit trail ([[Admin, Moderation and Reporting Tools]]).
- On ban: `BoardService.markBanned(userId)` in every server (send via MessagingService) and `RemoveAsync(tostring(userId))` from every current-period store once.
- Hide test/admin accounts with the same filter.

## Decision guide

| Need | Use |
|---|---|
| Top 100 all-time, refresh every minute or two | OrderedDataStore (this note) |
| Weekly/monthly with rewards | OrderedDataStore with period store names, or MemoryStore sorted map with TTL |
| Live top-10 during an event, updating every few seconds | MemoryStore sorted map ([[MemoryStore and MessagingService]]) |
| Rank of any player among millions | Not built in; approximate or skip |
| Board shown on a website or Discord | Open Cloud ordered data stores read, cached server-side ([[Open Cloud and External Tools for Roblox]]) |

## Worked example

Add a weekly "Most Eggs Hatched" board to the simulator from [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]].

1. **Profile field:** `WeeklyHatch = { Week = 0, Count = 0 }`. On load, if `Week ~= weekId()`, set `{ Week = weekId(), Count = 0 }`.
2. **Report:** in `EggService` after a successful hatch:
   `profile.WeeklyHatch.Count += 1; BoardService.report(player, "Hatches", "Weekly", profile.WeeklyHatch.Count)`.
3. **Track:** `BoardService.track("Hatches", { "Weekly" })`.
4. **Encoding:** hatch counts are small integers, but the module always log-encodes. Either keep that (fine) or add a per-stat `raw = true` flag. Don't mix in one store.
5. **Display:** a board by the egg area, top 10, with a "resets in" timer computed from `(weekId() + 1) * 7 - 3` days × 86400.
6. **Rewards:** a scheduled job — the first server to see a new `weekId()` attempts a lock with `UpdateAsync` on key `WeeklyRewards_<lastWeek>` in a standard store; if it wins, it reads last week's top 10 and writes mailbox entries. Losers skip.
7. **Test:** use a separate place or `DataStoreService` scope `"test"` so test writes don't pollute the live board. In Studio, enable *Studio Access to API Services* only on a test place.

## What great looks like

| Area | Quality bar |
|---|---|
| Budget | Leaderboard traffic under 20% of the List and Write budgets at the smallest server size you allow (check with the formulas above) |
| Freshness | Board visibly updates within ~2 minutes of a score change; "updated 40s ago" label so players trust it |
| Integrity | No remote writes a score; sanity caps reject impossible gains; banned and staff accounts never appear |
| Periods | Weekly/monthly boards track gains in the period, reset on a UTC boundary, show a countdown, and pay rewards exactly once |
| Display | Top 10 in-world, top 100 in UI; local player's row highlighted; own score shown even when off-board; headshots load lazily; readable on a phone |
| Polish | Rows animate in on refresh (short stagger), rank 1–3 get distinct colours/medals, numbers use the same abbreviation as the HUD (1.2M, 3.4B) |
| Erasure | A player-data deletion request removes the user from every board store you have (all periods), not just the profile |

## Code: weekly reward mailbox (exactly-once)

Implements step 6 of the worked example. The first server to notice a new week claims the payout job with `UpdateAsync` on a standard store; every player's own server applies the mailbox on join.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Leaderboards/WeeklyRewards.luau
local DataStoreService = game:GetService("DataStoreService")

local jobs = DataStoreService:GetDataStore("BoardJobs_v1")
local mailbox = DataStoreService:GetDataStore("Mailbox_v1")

local REWARDS = { 5000, 3000, 2000, 1000, 1000, 500, 500, 500, 500, 500 } -- gems for ranks 1-10

local WeeklyRewards = {}

local function weekId(): number
	return (os.time() // 86400 + 3) // 7
end

-- Returns true if this server won the job for `week`.
local function claimJob(week: number): boolean
	local won = false
	local ok = pcall(function()
		jobs:UpdateAsync("WeeklyHatches_" .. week, function(old: any)
			if old ~= nil then
				won = false
				return nil -- someone else already claimed; cancel the write
			end
			won = true
			return { claimedAt = os.time(), by = game.JobId }
		end)
	end)
	return ok and won
end

function WeeklyRewards.runIfDue(statStore: string)
	local lastWeek = weekId() - 1
	if not claimJob(lastWeek) then
		return
	end
	local store = DataStoreService:GetOrderedDataStore(("%s_W%d"):format(statStore, lastWeek))
	local ok, pages = pcall(function()
		return store:GetSortedAsync(false, #REWARDS)
	end)
	if not ok or not pages then
		warn("[WeeklyRewards] read failed; job is claimed, retry manually via Open Cloud")
		return
	end
	for rank, entry in (pages :: DataStorePages):GetCurrentPage() do
		local reward = REWARDS[rank]
		if reward then
			pcall(function()
				mailbox:UpdateAsync(entry.key, function(old: any)
					local box: { any } = if typeof(old) == "table" then old else {}
					local id = ("weekly_%d_%s"):format(lastWeek, statStore)
					for _, item in box do
						if item.id == id then
							return nil -- already delivered
						end
					end
					table.insert(box, { id = id, kind = "Gems", amount = reward, rank = rank })
					return box
				end)
			end)
		end
	end
end

-- On join (after the profile loads): move mailbox items into the profile, then clear them.
function WeeklyRewards.deliver(userId: number, grant: (kind: string, amount: number, id: string) -> boolean)
	pcall(function()
		mailbox:UpdateAsync(tostring(userId), function(old: any)
			if typeof(old) ~= "table" then
				return nil
			end
			local remaining = {}
			for _, item in old do
				-- grant must be idempotent on item.id (store claimed ids in the profile)
				if not grant(item.kind, item.amount, item.id) then
					table.insert(remaining, item)
				end
			end
			return remaining
		end)
	end)
end

return WeeklyRewards
```

`grant` must not yield (it runs inside an `UpdateAsync` transform) and must record `item.id` in the profile so a retried transform doesn't pay twice. If the job is claimed but the read failed, the warning tells you to pay out manually — rare, and safer than paying twice.

## Code: live event board with MemoryStore

For a 30-minute event where the board should update every few seconds, use a MemoryStore sorted map. Entries expire on their own.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Leaderboards/LiveBoard.luau
local MemoryStoreService = game:GetService("MemoryStoreService")

local LiveBoard = {}
LiveBoard.__index = LiveBoard

export type LiveBoard = typeof(setmetatable({} :: { map: MemoryStoreSortedMap, ttl: number }, LiveBoard))

function LiveBoard.new(eventId: string, ttlSeconds: number): LiveBoard
	return setmetatable({ map = MemoryStoreService:GetSortedMap("Live_" .. eventId), ttl = ttlSeconds }, LiveBoard)
end

-- Server-only; call when the score changes (throttle to every few seconds per player).
function LiveBoard.set(self: LiveBoard, userId: number, score: number)
	pcall(function()
		-- sortKey orders entries; value can hold display data.
		self.map:SetAsync(tostring(userId), score, self.ttl, score)
	end)
end

function LiveBoard.top(self: LiveBoard, n: number): { { userId: number, score: number } }
	local ok, items = pcall(function()
		return self.map:GetRangeAsync(Enum.SortDirection.Descending, n)
	end)
	local out = {}
	if ok and items then
		for _, item in items :: { any } do
			table.insert(out, { userId = tonumber(item.key) or 0, score = item.value })
		end
	end
	return out
end

return LiveBoard
```

Read the top 10 every 5 seconds from **one** place per server and broadcast; MemoryStore quotas scale with players but are shared by the whole experience ([[MemoryStore and MessagingService]]). At the end of the event, copy the final top N into an OrderedDataStore "hall of fame" if you want it permanent.

## Code: client board with polish

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/BoardView.client.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local BoardUpdated = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("BoardUpdated") :: RemoteEvent
local board = workspace:WaitForChild("Boards"):WaitForChild("CoinsAllTime") :: BasePart
local list = (board:WaitForChild("SurfaceGui") :: SurfaceGui):WaitForChild("List") :: ScrollingFrame
local template = list:WaitForChild("RowTemplate") :: Frame
template.Visible = false

local MEDALS = { Color3.fromRGB(255, 205, 60), Color3.fromRGB(200, 210, 220), Color3.fromRGB(215, 140, 80) }
local SUFFIXES = { "", "K", "M", "B", "T", "Qd", "Qn" }

local function abbreviate(n: number): string
	local i = 1
	while n >= 1000 and i < #SUFFIXES do
		n /= 1000
		i += 1
	end
	return (if i == 1 then ("%d"):format(n) else ("%.1f%s"):format(n, SUFFIXES[i]))
end

BoardUpdated.OnClientEvent:Connect(function(stat: unknown, period: unknown, rows: unknown)
	if stat ~= "Coins" or period ~= "AllTime" or typeof(rows) ~= "table" then
		return
	end
	for _, child in list:GetChildren() do
		if child:IsA("Frame") and child ~= template then
			child:Destroy()
		end
	end
	for i, row in rows :: { any } do
		if i > 25 then
			break
		end
		local frame = template:Clone()
		frame.Name = "Row" .. i
		frame.LayoutOrder = i
		frame.Visible = true
		;(frame:FindFirstChild("Rank") :: TextLabel).Text = "#" .. i
		;(frame:FindFirstChild("Score") :: TextLabel).Text = abbreviate(row.Score)
		;(frame:FindFirstChild("Head") :: ImageLabel).Image =
			("rbxthumb://type=AvatarHeadShot&id=%d&w=48&h=48"):format(row.UserId)
		if MEDALS[i] then
			(frame:FindFirstChild("Rank") :: TextLabel).TextColor3 = MEDALS[i]
		end
		if row.UserId == Players.LocalPlayer.UserId then
			frame.BackgroundColor3 = Color3.fromRGB(60, 120, 255)
		end
		frame.BackgroundTransparency = 1
		frame.Parent = list
		task.delay(i * 0.03, function()
			TweenService:Create(frame, TweenInfo.new(0.25, Enum.EasingStyle.Quad), { BackgroundTransparency = 0.2 }):Play()
		end)
	end
end)
```

Names come from the server (`Names.resolve`) in the row table if you want them; the example shows headshot, rank and score only. Use a `UIListLayout` sorted by `LayoutOrder` in `List`.

## Second worked example: speedrun obby times (ascending)

A 50-stage obby wants a global "fastest completion" board.

1. **Server timer:** start time is set on the server when the player touches stage 1's start pad (server `Touched` with a distance check); finish time when they touch the end pad. Never accept a time from the client.
2. **Plausibility:** reject runs faster than a tested minimum (e.g. 80% of the developer's best), runs where stage checkpoints were skipped (server tracks the checkpoint sequence), and runs with a teleport-sized position jump ([[Common Roblox Exploits and How to Stop Them]]).
3. **Store:** `Speedrun_AllTime_v1`, value = milliseconds as an integer, only written when it beats the player's personal best (read once on join with `GetAsync`).
4. **Read:** `GetSortedAsync(true, 100)` (ascending = fastest first).
5. **Display:** `mm:ss.mmm` format; personal best and "your best is 2.3 s off #100".
6. **Seasons:** new store name each season (`Speedrun_S3`) so new players have a chance.

## Common AI mistakes
- **Calling `GetSortedAsync` in `PlayerAdded`** or on every UI open. Cache and broadcast.
- **Writing the score through a RemoteEvent** from the client. Boards read server state only.
- **Storing decimals or huge numbers** without encoding. Integers only; log-encode above 2^53.
- **Using `IncrementAsync` per coin.** Batch in memory, flush on a timer.
- **Resetting weekly boards by deleting keys.** Use a new store name per period.
- **Fetching names with `GetNameFromUserIdAsync` in a loop.** Batch with `GetUserInfosByUserIdsAsync` and cache.
- **Paying weekly rewards from every server.** Claim the job once with `UpdateAsync`; mailbox entries keyed by reward id.

## Checklist
- [ ] One store per board per period; names include a version suffix.
- [ ] Integer values only; big numbers log-encoded; one encoding per store.
- [ ] Writes throttled per player (60–120 s) and skipped when unchanged; forced flush on leave.
- [ ] Reads cached; one refresh per board per server per 60–120 s, desynced with random start.
- [ ] Every DataStore call in `pcall` with backoff.
- [ ] Banned and test accounts filtered on read and removed on ban.
- [ ] Names resolved in batches and cached; thumbnails via `rbxthumb://` on the client.
- [ ] External tools reading the board are rate-limited (shared budget).

## Pitfalls
- **`GetSortedAsync` per player join** → List budget gone in a busy server; queue warnings. Cache.
- **`IncrementAsync` on every coin** → write budget gone. Report to memory; flush on a timer.
- **Non-integer values** (`12.5`) → error or truncation. `math.floor` or encode.
- **Using the profile key as the board** → you can't sort profiles. Separate store.
- **All servers refreshing at the same second** → bursty load. Random initial delay.
- **Weekly board with total coins** → same top players every week. Track period gains.
- **Week starting at local midnight** → different servers disagree. UTC formula only.
- **Forgetting Open Cloud shares the budget** → bot polling throttles games.
- **`GetNameFromUserIdAsync` for 100 rows each refresh** → 100 web calls. Batch + cache.

## FAQ

**Q: Can I get a player's exact global rank?**
Not from OrderedDataStore without paging through everyone (100 per page). Show their score and "not in top 100", or estimate.

**Q: How do I reset the all-time board?**
Change the store name (`_v2`). The old one stays readable if you want a "Season 1" hall of fame.

**Q: Why does my board show stale data in Studio?**
Studio writes to the real stores if API access is on, and reads are cached by your module. Use a test scope.

**Q: Is `SetAsync` or `UpdateAsync` better here?**
`SetAsync` — the server owns the score, so last write wins is correct. `UpdateAsync` doubles cost (read + write).

**Q: Can I store negative scores (e.g. fastest time)?**
Store the time in milliseconds and sort ascending (`GetSortedAsync(true, 100)`), or store `-time` and sort descending. Keep it integer.

**Q: How many boards can I have?**
No documented cap on store count; the budget is the limit. Each refreshed board costs List requests in every server.

**Q: Should one server read and broadcast to the others?**
Possible with MessagingService (1 kB message limit — a top-100 table won't fit in one message), so usually not worth it. Per-server reads every 90 s are cheap.

**Q: Do I need to filter display names?**
Display names are already moderated by Roblox. Custom names (pet names, clan names) on a board must be filtered — see [[Admin, Moderation and Reporting Tools]].

**Q: A player asked for their data to be deleted. What about leaderboards?**
Remove their key from every board store (all periods you still keep) and the mailbox, as well as the profile. Keep a list of store names so this is one loop.

**Q: My weekly board briefly shows last week's leaders after the reset.**
Clients still hold the cached table. Clear the cache when `weekId()` changes and push an empty board with "new week started".

**Q: What if a player's last flush happens just after the week changes?**
The store name is computed at flush time, so last week's gains can land in the new week. Store the week id alongside the pending score and flush to that week's store.

## Unverified / changes fast
- `GetUserInfosByUserIdsAsync` maximum ids per call: not stated on the UserService page (checked 2026-12-01).
- Whether ordered stores count toward the DataStore storage quota: **unverified**.
- Maximum list size for `UserService:GetUserInfosByUserIdsAsync`: **unverified**; 100 used as a safe chunk.
- Exact Open Cloud ordered data store v2 paths are marked Beta in the docs (checked 2026-11-28).
- Budget formulas are documented as subject to change; re-check the limits page.

## Real-world references
- Simulator and obby games commonly show a "Top Coins" in-world board near spawn with a weekly variant — the pattern above.
- Speedrun-style obbies sort ascending by time in milliseconds.
- Many games log-encode huge numbers for ranking; community resources describe the same `log10` trick.

## Sources
- https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits — ordered per-server and per-experience formulas, page size 1–100, integer Min/Max, shared Open Cloud budget, 50-char keys (checked 2026-11-28).
- https://create.roblox.com/docs/cloud-services/data-stores — ordered stores have no versioning/metadata, `BatchGetAsync` counts each key (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/OrderedDataStore — `GetSortedAsync` signature.
- https://create.roblox.com/docs/reference/engine/classes/UserService — `GetUserInfosByUserIdsAsync` returns `Id`, `Username`, `DisplayName`; yields; no documented max per call (checked 2026-12-01).

## Related
- [[Badges, Achievements and Collection Logs in Roblox]]
- [[DataStores, Session Locking and ProfileStore]]
- [[MemoryStore and MessagingService]]
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[Open Cloud and External Tools for Roblox]]
- [[Analytics, Live Ops and Events]]
- [[Common Roblox Exploits and How to Stop Them]]
- [[Performance, Streaming and Mobile]]
- [[UI Development]]
- [[Roblox Development MOC]]
