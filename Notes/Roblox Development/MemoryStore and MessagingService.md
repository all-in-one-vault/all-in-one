---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, memorystore, messaging, cross-server]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Cross-server tools on Roblox: MemoryStore sorted maps, queues and hash maps (APIs, quotas, TTLs) and MessagingService pub/sub (limits, delivery), with strict-Luau code for live leaderboards, matchmaking into reserved servers, global announcements and a server browser."
use-when: ["building a weekly or live global leaderboard", "matchmaking players across servers into a reserved server", "announcing something to every server (rare drop, admin event)", "building a server browser or party system", "caching shared data that changes fast and can expire"]
stack: [roblox, luau, memorystoreservice, messagingservice, teleportservice]
level: advanced
---

# MemoryStore and MessagingService

> [!summary] TL;DR
> - **MemoryStore** = fast, shared, **temporary** data (max TTL 45 days). Sorted map → leaderboards/server lists; queue → matchmaking; hash map → shared state/caches.
> - MemoryStore quota per experience: memory **64 KB + 1.2 KB × users**, requests **1000 + 120 × CCU** request units per minute; **32 KB** max per value.
> - **MessagingService** = pub/sub to all live servers. Message ≤ **1 KiB**, topic ≤ **80 chars**. Current docs list publish **600 + 240 × players**/min per server and **20 + 8 × players** subscriptions per server. Treat delivery as **best-effort**.
> - Never use either for currency or purchases — those go in DataStores ([[DataStores, Session Locking and ProfileStore]]).
> - Test at scale on a live test place: Studio has isolated data but the *same formulas*, so with one player your quota is tiny.

## Use this note when
- You need data shared between servers within seconds, or a message to every server.
- You're building matchmaking, parties, global events, or a weekly leaderboard.
- Read instead: [[DataStores, Session Locking and ProfileStore]] for anything permanent; [[Analytics, Live Ops and Events]] for timed events that don't need messaging.

## MemoryStoreService

Low-latency in-memory storage shared by all servers of an experience. Everything expires (max TTL **45 days** = 3,888,000 s).

| Structure | Get it | Best for |
|---|---|---|
| **Sorted map** | `MemoryStoreService:GetSortedMap(name)` | Global/live leaderboards, auction prices, server lists |
| **Queue** | `MemoryStoreService:GetQueue(name, invisibilityTimeout?)` | Matchmaking (FIFO, optional priority), job queues processed by lobby servers |
| **Hash map** | `MemoryStoreService:GetHashMap(name)` | Shared inventories, caching DataStore values, high-throughput key access |

### API cheat sheet

| Structure | Methods |
|---|---|
| Sorted map | `GetAsync(key)`, `SetAsync(key, value, ttl, sortKey?)`, `UpdateAsync(key, fn, ttl)`, `RemoveAsync(key)`, `GetRangeAsync(direction, count, lowerBound?, upperBound?)`, `GetSizeAsync()` |
| Queue | `AddAsync(value, ttl, priority?)`, `ReadAsync(count, allOrNothing, waitTimeout)` → `(items, readId)`, `RemoveAsync(readId)`, `GetSizeAsync()` |
| Hash map | `GetAsync`, `SetAsync(key, value, ttl)`, `UpdateAsync(key, fn, ttl)`, `RemoveAsync`, `ListItemsAsync(count)` |

Queue reads are **invisible** to other readers for the invisibility timeout (default 30 s); if you don't call `RemoveAsync(readId)` in time the items reappear — that's how a crashed lobby server doesn't lose players. Sorted map `sortKey` (number or string) lets you sort by something other than the key. Signatures are from memory of the reference — check optional parameter order before use.

### Quotas (per experience)
- Memory: **64 KB + 1.2 KB × number of users** (freed memory takes up to 8 days to re-evaluate).
- Requests: **1000 + 120 × concurrent users** request units (RU) per minute.
- Most calls 1 RU; `GetRangeAsync` 1 RU per item returned; hash map `UpdateAsync` ≥ 2 RU.
- Per sorted map/queue: 1,000,000 items, 100 MB; **32 KB max per value**.
- Per partition throttling starts ~30,000 RU/min (estimate); per hash-map key ~5,000 write / 15,000 read RU/min.
- Above quota: **Extended Services** (paid).

### Request-unit costs (re-checked on the memory stores page 2026-11-28)

| Call | Cost |
|---|---|
| Most calls (`GetAsync`, `SetAsync`, `RemoveAsync`, `AddAsync`, sorted-map `UpdateAsync`) | 1 RU |
| `MemoryStoreSortedMap:GetRangeAsync` | 1 RU per item returned; 1 RU if empty |
| `MemoryStoreQueue:ReadAsync` | 1 RU per item returned, **plus 1 RU every 2 s while it waits** (`waitTimeout`) |
| `MemoryStoreHashMap:UpdateAsync` | ≥ 2 RU; counts against both the per-key read and write limits |
| `MemoryStoreHashMap:ListItemsAsync` | partitions scanned + items returned |

Other limits from the same page:
- **Per data structure: 100,000 RU per minute** (sorted map or queue). This is the ceiling a single global leaderboard hits first in a big game, long before the experience-wide quota.
- Values over 32 KB fail with `ItemValueSizeTooLarge`.
- Expiration must be 0–3,888,000 s; the default for `Queue:AddAsync` and `SortedMap:SetAsync` is the 45-day maximum — so always pass an explicit, short TTL.
- Hash-map per-key limits apply to single-key calls only, not `ListItemsAsync`.
- Studio uses the production formulas, so with one user your quota is ~1,120 RU/min and 65 KB.

### Budget maths for a growing simulator

| CCU | Experience RU quota/min | Weekly-board writes (1 per player per min) | Board reads (top 50 per server per min, 30 players/server) | Load on one sorted map |
|---|---|---|---|---|
| 300 | 37,000 | 300 | 10 servers × 50 = 500 | 800/min — nothing |
| 3,000 | 361,000 | 3,000 | 100 × 50 = 5,000 | 8,000/min — fine |
| 30,000 | 3,601,000 | 30,000 | 1,000 × 50 = 50,000 | 80,000/min — **near the 100,000/structure cap** |

At the last row, shard writes across 4–8 maps (`Weekly_Coins_{week}_{userId % 8}`) and have **one** elected server (or a dedicated job) merge the shards' top N into a small `Weekly_Coins_{week}_Top` value every 60 s that every other server reads with a single `GetAsync`. Or simply read the board less often (every 120 s) — players don't notice.

### Errors and retry behaviour

Every MemoryStore call can throw on throttling, conflicts or service hiccups. The class references describe errors as strings rather than codes, so don't parse messages; treat any failure as retryable **a few times** with backoff (0.5 s, 1 s, 2 s + jitter) and then drop the update — memory data is by definition allowed to be lossy. `UpdateAsync` transforms can run **more than once** on contention: keep them pure (no side effects, no remote fires inside).

### Best practices
- Delete items after processing; still set short TTLs as a safety net.
- Store minimal values (e.g. only the top bid), compress if large.
- Shard hot structures/keys (`Leaderboard_1`…`_8` by `userId % 8`); exponential backoff on throttling/conflicts; cache locally and batch.
- Watch the MemoryStore observability dashboard in Creator Hub for quota usage and errors.

## Code: weekly leaderboard (sorted map)

Not run — check before use. (Original vault example, typed and with a weekly key.)

```lua
--!strict
local MemoryStoreService = game:GetService("MemoryStoreService")

local WEEK = 7 * 24 * 3600
local function weekKey(): string
	return `Weekly_Coins_{os.time() // WEEK}` -- new map each week
end

local function addScore(userId: number, amount: number)
	local board = MemoryStoreService:GetSortedMap(weekKey())
	local ok, err = pcall(function()
		board:UpdateAsync(tostring(userId), function(old: number?, _oldSortKey: any)
			local new = (old or 0) + amount
			return new, new -- value, sortKey: the map orders by sortKey
		end, WEEK + 24 * 3600) -- expire a day after the week ends
	end)
	if not ok then
		warn("Leaderboard update failed:", err)
	end
end

local function top10(): { { key: string, value: number } }
	local board = MemoryStoreService:GetSortedMap(weekKey())
	local ok, items = pcall(function()
		return board:GetRangeAsync(Enum.SortDirection.Descending, 10)
	end)
	return if ok then items :: any else {}
end
```

Note: a sorted map orders by **sort key, then key** — it never sorts by value. Without a sort key, a "leaderboard" comes back ordered by user ID (the earlier version of this example had that bug). The transform above returns the score as the sort key; `SetAsync(key, value, ttl, sortKey)` does the same for plain writes. The two-value transform return is per the sort-key update — **verify** on the `MemoryStoreSortedMap` reference. Batch: accumulate a player's gains locally and call `addScore` once per minute, not per coin.

## Code: matchmaking queue → reserved server

Lobby servers add players; one lobby at a time (whichever reads first) pops groups and teleports them.

Not run — check before use.

```lua
--!strict
local MemoryStoreService = game:GetService("MemoryStoreService")
local TeleportService = game:GetService("TeleportService")
local Players = game:GetService("Players")

local MATCH_PLACE_ID = 0 -- YOUR_MATCH_PLACE_ID
local TEAM_SIZE = 4
local queue = MemoryStoreService:GetQueue("Ranked_v1", 30)

local function enqueue(player: Player)
	pcall(function()
		queue:AddAsync({ userId = player.UserId, joinedAt = os.time() }, 300)
	end)
end

local function tryMakeMatch()
	local ok, items, readId = pcall(function()
		return queue:ReadAsync(TEAM_SIZE, true, 0) -- all-or-nothing, don't wait
	end)
	if not ok or not items or #items < TEAM_SIZE then
		return
	end
	-- Only players on THIS server can be teleported by this server.
	local local_: { Player } = {}
	for _, entry in items do
		local p = Players:GetPlayerByUserId((entry :: any).userId)
		if p then
			table.insert(local_, p)
		end
	end
	if #local_ < TEAM_SIZE then
		return -- let invisibility timeout return items to the queue
	end
	local reserved, code = pcall(function()
		return TeleportService:ReserveServer(MATCH_PLACE_ID)
	end)
	if not reserved then
		return
	end
	local options = Instance.new("TeleportOptions")
	options.ReservedServerAccessCode = code :: string
	local sent = pcall(function()
		TeleportService:TeleportAsync(MATCH_PLACE_ID, local_, options)
	end)
	if sent then
		pcall(function()
			queue:RemoveAsync(readId)
		end)
	end
end

task.spawn(function()
	while true do
		task.wait(2)
		tryMakeMatch()
	end
end)

return { enqueue = enqueue }
```

Cross-server groups need the lobby that made the match to tell the other lobbies (MessagingService with the access code) to teleport their players. `TeleportAsync` works only in published games (not Studio); handle `TeleportService.TeleportInitFailed` and retry. Test Teleports in Studio were announced for early 2027 (RDC 2026).

## MessagingService

Publish/subscribe on **topics** across all live servers of an experience.

- `MessagingService:SubscribeAsync(topic, callback)` → returns a connection; `message.Data` holds the payload, `message.Sent` the timestamp.
- `MessagingService:PublishAsync(topic, data)`; wrap both in `pcall`. Both yield.
- Use cases from the docs: global announcements ("X found a legendary!"), friend-server events, real-time server browser (servers publish their `JobId` + player list about once a minute).
- ProfileStore uses MessagingService internally to speed up session-lock hand-off.

### Limits (MessagingService class reference, confirmed 2026-11-28; "subject to change")

| Limit | Value |
|---|---|
| Message size | 1 kB |
| Topic name | 1–80 characters |
| Messages sent per game server | 600 + 240 × players in that server, per minute |
| Messages received per topic | 40 + 80 × number of servers, per minute |
| Messages received for the entire game | 400 + 200 × number of servers, per minute |
| Subscriptions per game server | 20 + 8 × players in that server |
| Subscribe requests per game server | 240 per minute |

These were raised from older values (1 KB, 150 + 60 × players, 5 + 2 × players) in the "Enhanced MessagingService Limits" update. Delivery is **best-effort** with no ordering guarantee — don't use it for anything that must not be lost (currency, purchases). Make handlers idempotent (include an `id` in the payload and ignore repeats).

## Code: global announcement

Not run — check before use.

```lua
--!strict
local MessagingService = game:GetService("MessagingService")
local HttpService = game:GetService("HttpService")
local TextChatService = game:GetService("TextChatService")

local TOPIC = "GlobalAnnounce"
local seen: { [string]: boolean } = {}

local function announceLegendary(playerName: string, petName: string)
	local payload = { id = HttpService:GenerateGUID(false), text = `{playerName} hatched a {petName}!` }
	pcall(function()
		MessagingService:PublishAsync(TOPIC, payload)
	end)
end

local ok, err = pcall(function()
	MessagingService:SubscribeAsync(TOPIC, function(message)
		local data = message.Data
		if typeof(data) ~= "table" or typeof(data.id) ~= "string" or typeof(data.text) ~= "string" then
			return
		end
		if seen[data.id] then
			return
		end
		seen[data.id] = true
		-- Show to everyone on this server via a system message (client-side
		-- TextChannel:DisplaySystemMessage). Here we just fire to clients:
		-- Remotes.event("Announcement"):FireAllClients(data.text)
		print("[Announce]", data.text)
	end)
end)
if not ok then
	warn("Subscribe failed:", err)
end

return { announceLegendary = announceLegendary }
```

`TextChatService` is referenced because system messages are displayed client-side with `TextChannel:DisplaySystemMessage` — see [[Monetisation Policy, Safety and Age Rules]] for chat rules. Clear `seen` periodically (it grows forever otherwise).

## Choosing

| Need | Tool |
|---|---|
| Must survive forever | DataStore |
| Shared, changes often, OK to expire | MemoryStore |
| Tell other servers "something happened now" | MessagingService |
| All-time leaderboard | OrderedDataStore (periodic) + MemoryStore cache |
| Weekly/daily leaderboard | MemoryStore sorted map with a dated name |
| Matchmaking | MemoryStore queue + `TeleportService:ReserveServer` |
| Server browser | MemoryStore sorted map (key = JobId, TTL 90 s, refresh every 30 s) — more reliable than messages |
| Event at a fixed time | No cross-server tool needed: shared schedule + `GetServerTimeNow()` ([[Analytics, Live Ops and Events]]) |

### MessagingService delivery details that bite

- **Latency** is typically well under a second but not guaranteed; never schedule a timed event from the arrival time — put the start time **in the payload** (`startsAt = workspace:GetServerTimeNow() + 10`).
- **The publishing server also receives** its own message if it subscribes to the topic. Use the `id` dedupe, or skip messages whose `origin == game.JobId`.
- **Reserved and private servers** are part of the same experience and receive messages too; filter by `game.PrivateServerId ~= ""` if an announcement shouldn't show there.
- **Subscriptions are per server**, so a server that starts after a message was published never sees it. Anything late joiners must see (current event, current global boost) belongs in a MemoryStore hash map with a TTL, and MessagingService is just the "go look now" nudge.
- **Payload** must be JSON-compatible (no Instances, no `Vector3`) and ≤ 1 kB after encoding — send IDs, not names plus descriptions.

## Worked example

Wire two cross-server features into the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: a **weekly Top Coins board** (sorted map) and a **"legendary hatched" announcement** to every server (MessagingService). Nothing here touches currency — the board only *displays* numbers that already live in the session-locked profile.

### Step 1 — A shared retry helper

Not run — check before use.

```lua
--!strict
-- server/Util/Retry.luau
local Retry = {}

-- Runs fn up to `attempts` times with exponential backoff + jitter.
function Retry.run<T>(label: string, attempts: number, fn: () -> T): (boolean, T?)
	local delay = 0.5
	for attempt = 1, attempts do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		if attempt == attempts then
			warn(`[{label}] gave up: {result}`)
		else
			task.wait(delay + math.random() * delay)
			delay = math.min(delay * 2, 8)
		end
	end
	return false, nil
end

return Retry
```

### Step 2 — Batch each player's gains and flush once a minute

Don't hook every `addCoins` call. Sample `TotalCoins` once a minute and submit the **difference** since the last flush. `TotalCoins` only ever grows, so the weekly score can't be gamed by spending.

Not run — check before use.

```lua
--!strict
-- server/Services/LeaderboardService.luau
local MemoryStoreService = game:GetService("MemoryStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local PlayerData = require(script.Parent.PlayerDataService)
local Retry = require(script.Parent.Parent.Util.Retry)

local WEEK = 7 * 24 * 3600
local TTL = WEEK + 2 * 24 * 3600 -- keep 2 days after the week ends for the results screen
local FLUSH_EVERY = 60
local TOP_N = 50
local MAX_GAIN_PER_MIN = 1e12 -- sanity cap; anything above is a bug or an exploit

export type Entry = { userId: number, score: number }

local lastSubmitted: { [Player]: number } = {}
local cachedTop: { Entry } = {}

local function weekMap(): MemoryStoreSortedMap
	return MemoryStoreService:GetSortedMap(`Weekly_Coins_{os.time() // WEEK}`)
end

local function flushPlayer(player: Player)
	local data = PlayerData.get(player)
	if not data then
		return
	end
	local base = lastSubmitted[player] or data.TotalCoins
	local gain = data.TotalCoins - base
	lastSubmitted[player] = data.TotalCoins
	if gain <= 0 then
		return
	end
	gain = math.min(gain, MAX_GAIN_PER_MIN)
	local map = weekMap()
	Retry.run("WeeklyBoard", 3, function()
		map:UpdateAsync(tostring(player.UserId), function(old: any, _oldSort: any)
			local score = (if typeof(old) == "number" then old else 0) + gain
			return score, score -- value, sortKey (pure: may run more than once)
		end, TTL)
		return true
	end)
end
```

`lastSubmitted` starts at the player's current `TotalCoins` on the first flush, so coins earned in earlier weeks never count. A player who leaves mid-minute gets a final flush (Step 3).

### Step 3 — Read the top 50 once a minute and push to clients

Not run — check before use.

```lua
--!strict
-- server/Services/LeaderboardService.luau (continued)
local function refreshTop()
	local ok, items = Retry.run("WeeklyTop", 2, function()
		return weekMap():GetRangeAsync(Enum.SortDirection.Descending, TOP_N)
	end)
	if not ok or typeof(items) ~= "table" then
		return -- keep showing the old cache
	end
	local fresh: { Entry } = {}
	for _, item in items :: { any } do
		local userId = tonumber(item.key)
		if userId and typeof(item.value) == "number" then
			table.insert(fresh, { userId = userId, score = item.value })
		end
	end
	cachedTop = fresh
end

local LeaderboardService = {}

function LeaderboardService.top(): { Entry }
	return cachedTop
end

function LeaderboardService:Start()
	local boardRemote = Remotes.event("WeeklyBoard")
	Players.PlayerRemoving:Connect(function(player: Player)
		-- Signal connection order is NOT guaranteed. If the profile is already gone, the last
		-- minute is simply skipped; for exactness have PlayerDataService call a
		-- "beforeRelease" hook just before EndSession and flush from there.
		flushPlayer(player)
		lastSubmitted[player] = nil
	end)
	task.spawn(function()
		task.wait(math.random() * FLUSH_EVERY) -- stagger servers so they don't all hit the map at :00
		while true do
			for _, player in Players:GetPlayers() do
				task.spawn(flushPlayer, player)
			end
			refreshTop()
			boardRemote:FireAllClients(cachedTop) -- ~50 × 2 numbers, a few hundred bytes
			task.wait(FLUSH_EVERY)
		end
	end)
end

return LeaderboardService
```

Clients turn UserIds into names with `Players:GetNameFromUserIdAsync` (client-side, cached) or the server can include names — either way, never trust a client-sent score.

### Step 4 — Announce legendary hatches to every server

Call `Announce.legendary(player, petId)` from `EggService` right after the roll when the pet's odds weight is ≤ 1. A per-server publish cooldown keeps a lucky streak (or a bug) from flooding the topic.

Not run — check before use.

```lua
--!strict
-- server/Services/Announce.luau
local HttpService = game:GetService("HttpService")
local MessagingService = game:GetService("MessagingService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local Retry = require(script.Parent.Parent.Util.Retry)

local TOPIC = "LegendaryHatch_v1"
local PUBLISH_COOLDOWN = 5
local SEEN_TTL = 120

local lastPublish = 0
local seen: { [string]: number } = {}
local announceRemote = Remotes.event("Announcement")

local Announce = {}

function Announce.legendary(player: Player, petId: string)
	if Config.Pets[petId] == nil then
		return
	end
	local now = os.clock()
	if now - lastPublish < PUBLISH_COOLDOWN then
		return
	end
	lastPublish = now
	local payload = { id = HttpService:GenerateGUID(false), userId = player.UserId, name = player.DisplayName, petId = petId }
	task.spawn(Retry.run, "Announce", 2, function()
		MessagingService:PublishAsync(TOPIC, payload)
		return true
	end)
end

function Announce:Start()
	Retry.run("AnnounceSubscribe", 5, function()
		return MessagingService:SubscribeAsync(TOPIC, function(message: any)
			local d = message.Data
			if typeof(d) ~= "table" or typeof(d.id) ~= "string" or typeof(d.name) ~= "string"
				or typeof(d.petId) ~= "string" or Config.Pets[d.petId] == nil then
				return
			end
			if seen[d.id] then
				return
			end
			seen[d.id] = os.clock()
			announceRemote:FireAllClients(`{string.sub(d.name, 1, 20)} hatched a {Config.Pets[d.petId].name}!`)
		end)
	end)
	-- Prune the dedupe table so it doesn't grow forever.
	task.spawn(function()
		while true do
			task.wait(60)
			local now = os.clock()
			for id, at in seen do
				if now - at > SEEN_TTL then
					seen[id] = nil
				end
			end
		end
	end)
end

return Announce
```

Display names are already moderated by Roblox, so they don't need `TextService` filtering; anything a player **typed in your game** (a pet nickname) would ([[Admin, Moderation and Reporting Tools]]).

### Step 5 — Test at scale

1. Studio: the code runs, but with one user the quota is ~1,120 RU/min — enough for this, not for load tests.
2. Publish to a test place, open 3–4 servers (friends or alt accounts on separate servers), hatch with Dragon weight temporarily set to 100 → every server shows the announcement exactly once.
3. Watch the **MemoryStore observability dashboard** for RU usage per structure during a 30-minute session; multiply by expected CCU using the budget table above.
4. Week rollover: temporarily set `WEEK = 300` in the test place and confirm a new map starts and the old one is still readable until its TTL.

## Pitfalls
- **No TTL thinking** — items expire; a "permanent" leaderboard in MemoryStore disappears.
- **Writing per coin** → quota burn. Batch per player per minute.
- **Trusting message payloads blindly** — they come from your servers, but validate shape anyway (old server versions can send old formats during an update).
- **Subscribing per player** → hits the subscription cap. Subscribe once per server per topic.
- **Testing matchmaking in Studio** — teleports don't work; use a published test universe.
- **Forgetting `RemoveAsync(readId)`** → players get matched twice when items reappear.

## Checklist
- [ ] Every MemoryStore/Messaging call in `pcall` with backoff on failure.
- [ ] TTLs set; dated keys for periodic boards.
- [ ] Payloads ≤ 1 KiB (messages) / 32 KB (MemoryStore values).
- [ ] Idempotent message handlers.
- [ ] Load-tested on a live test place with real player counts.
- [ ] Hot structures checked against the 100,000 RU/min per-structure cap at target CCU; sharded or cached if close.
- [ ] Explicit short TTL on every write (the default is 45 days).

## FAQ

**Q: Can I keep an all-time leaderboard in a MemoryStore sorted map?**
No — everything expires within 45 days. Keep all-time scores in an OrderedDataStore and use a sorted map only for weekly/daily boards or as a cache of the ordered store's top 100 ([[DataStores, Session Locking and ProfileStore]]).

**Q: Is MemoryStore safe for trading or currency?**
No. It's not session-locked, can be throttled and data can expire or be evicted by TTL. Currency and items live only in the player's profile; see [[Trading System Walkthrough]] for why trades stay on one server.

**Q: How many sorted-map writes can a 10,000-CCU game afford?**
The experience quota is `1000 + 120 × 10,000` = 1,201,000 RU/min, but one sorted map caps at 100,000 RU/min. One batched write per player per minute (10,000) plus reads is fine; per-coin writes are not.

**Q: Why does my "leaderboard" come back in user-ID order?**
Sorted maps order by sort key, then key — never by value. Return the score as the sort key from `UpdateAsync` or pass it as `sortKey` to `SetAsync`.

**Q: Is MessagingService guaranteed to deliver?**
No — it's best-effort with no ordering guarantee. Make handlers idempotent with an `id`, and keep anything late joiners need in a MemoryStore hash map.

**Q: Can I test MessagingService and MemoryStore in Studio?**
Both run in Studio with API access enabled, against data isolated from production, and with quotas computed from your single user. Cross-server behaviour needs a published test place with several servers.

**Q: What does a live server browser cost?**
Each server writes one sorted-map entry (key `JobId`, TTL 90 s) every 30 s: 2 RU/min per server. Clients read via one server-side `GetRangeAsync` of 50 every 30 s — about 100 RU/min per server. Cheap at any size.

**Q: Should I use MessagingService for "shutdown this server" admin commands?**
Yes, that's a good fit (low volume, every server listens). Validate that the message came from your own code path (include a shared action name and check sender permissions *before* publishing), and log it ([[Admin, Moderation and Reporting Tools]]).

## Unverified / changes fast
- MemoryStore quotas, RU costs and the 100,000 RU/min per-structure limit re-checked 2026-11-28 on the memory stores page; partition and per-key figures are Roblox estimates that can change.
- Error strings for MemoryStore throttling are not documented as stable codes — don't parse them (**unverified** exact text).
- MessagingService limits confirmed on the class reference 2026-11-28 (table above); Roblox says they are subject to change, so re-check before tuning.
- Sorted map sort-by-value behaviour and exact `GetRangeAsync`/`SetAsync` optional parameters — **verify** on the reference.
- Partition throttling figures are Roblox estimates.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — how large Roblox games split permanent vs live state; the 2021-10 73-hour outage shows why cross-server features must degrade gracefully.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — token buckets, backoff and cache patterns used above.
- [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]] — snippets and common error fixes.
- [[Template - Roblox Rojo Project]] — where `Util/Retry.luau` and the services sit.
- Memory stores docs: https://create.roblox.com/docs/cloud-services/memory-stores
- Cross-server messaging docs: https://create.roblox.com/docs/cloud-services/cross-server-messaging
- ProfileStore (uses MessagingService for lock hand-off): https://github.com/MadStudioRoblox/ProfileStore

## Sources
- https://create.roblox.com/docs/cloud-services/memory-stores — structures, quotas, best practices; RU costs, 100,000 RU/min per structure, TTL range (re-checked 2026-11-28)
- https://create.roblox.com/docs/cloud-services/cross-server-messaging — use cases, code shape (checked 2026-11)
- https://create.roblox.com/docs/reference/engine/classes/MessagingService — full limits table incl. 400 + 200 × servers game-wide receive (checked 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/MessagingService/PublishAsync — send/receive limits
- https://create.roblox.com/docs/en-us/cloud/guides/usage-messaging — 1 KiB message, 80-char topic, subscription limits
- https://devforum.roblox.com/t/enhanced-messagingservice-limits/2835576 — before/after limits
- https://devforum.roblox.com/t/extended-services-update/4070634
- https://devforum.roblox.com/t/profilestore/3190543

## Related
- [[DataStores, Session Locking and ProfileStore]] · [[Analytics, Live Ops and Events]]
- [[Remotes and Networking Patterns]] — getting results to clients
- [[Roblox Platform Changes and Roadmap 2025-2027]] — Test Teleports (2027)
- [[Roblox Development MOC]]
