---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, badges, achievements, collections, progression, retention, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "A complete achievement layer for Roblox games in strict Luau: when to use platform badges (BadgeService, 5 free per day then 100 Robux, 512×512 circle-cropped icons) vs free in-game achievements, data-driven achievement definitions with counters, tiers and hidden entries, a server AchievementService that records progress in the profile first and awards badges through a retrying queue with AwardBadgeAsync, batch ownership checks, legacy-badge rewards, a collection log (index) UI, and the analytics to tune it."
use-when: ["adding badges or achievements to a Roblox game", "awarding BadgeService badges reliably without losing or duplicating awards", "building a pet/item index or collection log with rewards", "rewarding players who earned an old badge before a data reset", "designing achievement lists that support retention without badge spam"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Badges, Achievements and Collection Logs in Roblox

> [!summary] TL;DR
> - **Two layers.** *Badges* (BadgeService) are platform objects shown on the game page and player profiles; each experience gets **5 free badges per 24 hours (GMT), then 100 Robux each**, with a **512×512 icon cropped to a circle**. *Achievements* are your own data in the player profile: free, unlimited, can have progress bars, tiers and rewards. Use badges for 10–40 meaningful milestones; use achievements for everything.
> - **Profile first, badge second.** Record the achievement in the session-locked profile, then award the badge through a **retrying queue** using `BadgeService:AwardBadgeAsync(userId, badgeId)` in `pcall`. The profile is the source of truth; the badge is a mirror that can lag.
> - Deprecated: `AwardBadge`, `UserHasBadge`, `IsDisabled`, `IsLegal`. Current: `AwardBadgeAsync`, `UserHasBadgeAsync`, `CheckUserBadgesAsync` / `GetUserBadgesAsync` (batch; the latter also returns `AwardedDate`), `GetBadgeInfoAsync` (`IsEnabled`, `Name`, `Description`, `IconImageId`). Checked 2026-12-01.
> - **Data-driven definitions**: one table lists every achievement (`id`, stat it watches, thresholds, reward, badge id, hidden flag). Gameplay code only calls `Achievements.increment(player, "OrbsCollected", n)`; it never knows about badges.
> - A **collection log** (pet index, fish book, recipe book) is an achievement set with per-entry discovery and completion rewards; it is one of the strongest long-term goals in simulators.
> - Avoid "Welcome" badges and other free badges for joining; they add nothing and clutter profiles. Badges should mean something.

## Use this note when
- You want badges, achievements, titles, an index or a collection log in a Roblox game.
- Badges sometimes don't get awarded, or players report "I did it but have no badge".
- You reset data or moved to a new DataStore and want to honour old badges.
- You need to decide what deserves a platform badge vs an in-game achievement.
- Read first: [[DataStores, Session Locking and ProfileStore]] (profile is the source of truth) and [[Client-Server Architecture and Remote Security]].
- Read instead: [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] for quests and daily rewards; [[Core Loops, Progression and Rewards]] for reward design theory; [[Global Leaderboards with OrderedDataStore]] for competitive ranking.

## Badges vs achievements vs collections

| | Platform badge | In-game achievement | Collection log entry |
|---|---|---|---|
| Lives in | Roblox (player inventory, profile) | Your profile data | Your profile data |
| Cost | 5 free per 24 h per experience, then 100 Robux | Free | Free |
| Visible | Game page Badges section, player profile, rarity % | Your UI only | Your UI only |
| Progress bar | No (owned or not) | Yes | Yes (found/total) |
| Can be revoked | Players can delete badges from their inventory; you can't remove them | Yes | Yes |
| Rewards | None by itself; you grant in-game rewards | Coins, titles, cosmetics | Per-entry and completion rewards |
| Best for | Big milestones, rare feats, event participation, "beat the game" | Every step of progression, grind goals, tiers | Pets, fish, items, recipes, enemies, areas |
| Count | 10–40 per game is typical | 50–300 | As many as items |

### What deserves a badge
Good badges are **memorable and checkable**: "Beat the final boss", "Hatched a Secret pet", "Played during the Halloween 2026 event", "Reached Rebirth 10", "Completed the index for World 1". Bad badges: "Welcome!", "Played 1 minute", "Clicked 10 times". Badge rarity percentages are visible on the game page, and many players hunt badges, so a list of 20 real feats with a spread of rarities (from ~80% to under 1%) is attractive.

### Creating badges
1. Creator Dashboard → your experience thumbnail → **⋯ → Create Badge**.
2. Name, description, enabled toggle, image (design on a **512×512** template; it is cropped to a **circle**, so keep text and key art inside).
3. Copy the badge ID into your config.
4. 5 free per 24-hour period (GMT); additional badges in the same period cost 100 Robux each. Plan badge batches over several days if Robux is tight.
5. Disabled badges don't show and can't be earned. `GetBadgeInfoAsync(id).IsEnabled` tells you at runtime.
6. Badge order on the game page can be rearranged on the dashboard (up to 50 at a time by drag-and-drop).

## BadgeService API (current, 2026-12-01)

| Method | Use | Notes |
|---|---|---|
| `AwardBadgeAsync(userId, badgeId): boolean` | Award | Yields; server Script; wrap in `pcall`; returns success |
| `UserHasBadgeAsync(userId, badgeId): boolean` | Single check | Yields |
| `CheckUserBadgesAsync(userId, badgeIds): {number}` | Batch ownership | Returns owned IDs; max IDs per call **unverified** (commonly cited as 10) |
| `GetUserBadgesAsync(userId, badgeIds): {{BadgeId, AwardedDate}}` | Batch with award date | Newer method; limits **unverified** |
| `GetBadgeInfoAsync(badgeId): Dictionary` | Name, description, `IconImageId`, `IsEnabled` | Cache per server; badge info rarely changes |
| `AwardBadge`, `UserHasBadge`, `IsDisabled`, `IsLegal` | — | **Deprecated**; don't use |

No rate limits are documented on the class page or the badges guide (checked 2026-12-01). Treat the API like any web call: batch where possible, retry with backoff, and don't call it in tight loops.

## Architecture

```text
gameplay code ──increment(stat)──► AchievementService ──► profile.Achievements (source of truth)
                                         │
                                         ├─► reward grant (coins, title, cosmetic) — same server step
                                         ├─► BadgeQueue.enqueue(userId, badgeId) ──► AwardBadgeAsync with retry
                                         └─► client toast + collection log update (remote)
```

Key choices:
- **Stats, not events.** Achievements watch counters (`OrbsCollected`, `EggsHatched`, `BossesKilled`). One counter can drive several tiers (100 / 1,000 / 10,000).
- **Unlocked set in the profile**: `Achievements.Unlocked[id] = os.time()`. Once set, never re-granted.
- **Badges mirror the profile.** On join, any unlocked achievement with a badge id the player doesn't own is re-queued. That heals failed awards and also re-awards badges players deleted (decide if you want that; most games skip re-awarding deleted badges by recording `BadgeSent[id] = true` after success).

## Data model

Not run — check before use.

```lua
--!strict
-- shared/AchievementDefs.luau  (public: the client shows names, progress and hidden "???" entries)
export type Reward = { coins: number?, title: string?, cosmetic: string? }

export type Def = {
	id: string,          -- stable forever; never rename
	name: string,
	description: string,
	stat: string,        -- counter it watches
	goal: number,        -- unlock when stat >= goal
	badgeId: number?,    -- platform badge mirror, optional
	hidden: boolean?,    -- shown as "???" until unlocked
	reward: Reward?,
	category: string,    -- "Progress" | "Pets" | "Events" | "Secrets"
}

local Defs: { Def } = {
	{ id = "orbs_100", name = "Orb Grabber", description = "Collect 100 orbs", stat = "OrbsCollected", goal = 100, category = "Progress", reward = { coins = 500 } },
	{ id = "orbs_10k", name = "Orb Hoarder", description = "Collect 10,000 orbs", stat = "OrbsCollected", goal = 10000, category = "Progress", reward = { coins = 25000, title = "Hoarder" }, badgeId = 0 },
	{ id = "hatch_1", name = "First Friend", description = "Hatch your first pet", stat = "EggsHatched", goal = 1, category = "Pets", reward = { coins = 100 } },
	{ id = "hatch_500", name = "Hatchery", description = "Hatch 500 pets", stat = "EggsHatched", goal = 500, category = "Pets", reward = { title = "Breeder" }, badgeId = 0 },
	{ id = "rebirth_10", name = "Born Again (x10)", description = "Rebirth 10 times", stat = "Rebirths", goal = 10, category = "Progress", badgeId = 0 },
	{ id = "secret_pet", name = "???", description = "Hatch a Secret pet", stat = "SecretPetsHatched", goal = 1, hidden = true, category = "Secrets", badgeId = 0, reward = { cosmetic = "GoldenAura" } },
	{ id = "halloween_2026", name = "Spooky Season 2026", description = "Play during Halloween 2026", stat = "Event_Halloween2026", goal = 1, category = "Events", badgeId = 0 },
}

local byId: { [string]: Def } = {}
local byStat: { [string]: { Def } } = {}
for _, d in Defs do
	assert(byId[d.id] == nil, "duplicate achievement id " .. d.id)
	byId[d.id] = d
	local list = byStat[d.stat] or {}
	table.insert(list, d)
	byStat[d.stat] = list
end
for _, list in byStat do
	table.sort(list, function(a, b)
		return a.goal < b.goal
	end)
end

return {
	list = Defs,
	byId = byId,
	byStat = byStat,
}
```

`badgeId = 0` means "badge not created yet"; the service skips zero. Replace with real IDs as you create badges.

Profile fields (add to the template and a migration, see [[DataStores, Session Locking and ProfileStore]]):

```lua
-- Not run — check before use. Profile template additions.
Stats = {} :: { [string]: number },          -- "OrbsCollected" = 1234
Unlocked = {} :: { [string]: number },       -- achievement id -> unix time unlocked
BadgeSent = {} :: { [string]: boolean },     -- achievement id -> badge confirmed awarded
Titles = {} :: { [string]: boolean },
EquippedTitle = "" :: string,
Collection = {} :: { [string]: number },     -- entry id -> first found unix time
CollectionClaimed = {} :: { [string]: boolean }, -- set id -> completion reward claimed
```

## Code

### BadgeQueue: reliable awards

Not run — check before use.

```lua
--!strict
-- server/Services/BadgeQueue.luau
local BadgeService = game:GetService("BadgeService")
local Players = game:GetService("Players")

type Job = { userId: number, badgeId: number, achievementId: string, attempts: number, nextAt: number }

local BadgeQueue = {}
local jobs: { Job } = {}
local onConfirmed: ((player: Player, achievementId: string) -> ())? = nil
local MAX_ATTEMPTS = 6

local infoCache: { [number]: { enabled: boolean, at: number } } = {}

local function isEnabled(badgeId: number): boolean
	local cached = infoCache[badgeId]
	if cached and os.clock() - cached.at < 600 then
		return cached.enabled
	end
	local ok, info = pcall(function()
		return BadgeService:GetBadgeInfoAsync(badgeId)
	end)
	local enabled = ok and typeof(info) == "table" and (info :: any).IsEnabled == true
	if ok then
		infoCache[badgeId] = { enabled = enabled, at = os.clock() }
	end
	return enabled
end

function BadgeQueue.setOnConfirmed(fn: (player: Player, achievementId: string) -> ())
	onConfirmed = fn
end

function BadgeQueue.enqueue(player: Player, badgeId: number, achievementId: string)
	if badgeId <= 0 then
		return
	end
	for _, j in jobs do
		if j.userId == player.UserId and j.badgeId == badgeId then
			return -- already queued
		end
	end
	table.insert(jobs, { userId = player.UserId, badgeId = badgeId, achievementId = achievementId, attempts = 0, nextAt = 0 })
end

local function process(job: Job): boolean -- true = remove from queue
	local player = Players:GetPlayerByUserId(job.userId)
	if not player then
		return true -- player left; the join-time heal re-queues next session
	end
	if not isEnabled(job.badgeId) then
		return true -- badge disabled: skip silently, the achievement still counts
	end
	local okHas, has = pcall(function()
		return BadgeService:UserHasBadgeAsync(job.userId, job.badgeId)
	end)
	if okHas and has == true then
		if onConfirmed then
			onConfirmed(player, job.achievementId)
		end
		return true
	end
	local ok, awarded = pcall(function()
		return BadgeService:AwardBadgeAsync(job.userId, job.badgeId)
	end)
	if ok and awarded == true then
		if onConfirmed then
			onConfirmed(player, job.achievementId)
		end
		return true
	end
	job.attempts += 1
	if job.attempts >= MAX_ATTEMPTS then
		warn(("Badge %d for %d failed %d times"):format(job.badgeId, job.userId, job.attempts))
		return true
	end
	job.nextAt = os.clock() + 2 ^ job.attempts -- 2, 4, 8, 16, 32 s
	return false
end

task.spawn(function()
	while true do
		task.wait(1)
		local now = os.clock()
		local i = 1
		local budget = 5 -- at most 5 badge web calls per second from this server
		while i <= #jobs and budget > 0 do
			local job = jobs[i]
			if job.nextAt <= now then
				budget -= 1
				if process(job) then
					table.remove(jobs, i)
					continue
				end
			end
			i += 1
		end
	end
end)

return BadgeQueue
```

### AchievementService

Not run — check before use. `PlayerDataService.get/changed/addCoins` are from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].

```lua
--!strict
-- server/Services/AchievementService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local Defs = require(ReplicatedStorage.Shared.AchievementDefs)
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local PlayerDataService = require(ServerScriptService.Server.Services.PlayerDataService)
local BadgeQueue = require(ServerScriptService.Server.Services.BadgeQueue)

local unlockedRemote = Remotes.event("AchievementUnlocked") -- server -> client toast

local AchievementService = {}

local function data(player: Player): any?
	return PlayerDataService.get(player) :: any
end

local function grantReward(player: Player, d: any, reward: any?)
	if not reward then
		return
	end
	if typeof(reward.coins) == "number" and reward.coins > 0 then
		PlayerDataService.addCoins(player, reward.coins)
	end
	if typeof(reward.title) == "string" then
		d.Titles[reward.title] = true
	end
	if typeof(reward.cosmetic) == "string" then
		d.Cosmetics = d.Cosmetics or {}
		d.Cosmetics[reward.cosmetic] = true
	end
end

local function unlock(player: Player, def: any)
	local d = data(player)
	if not d or d.Unlocked[def.id] then
		return
	end
	-- 1) Source of truth first (no yield between check and set).
	d.Unlocked[def.id] = os.time()
	grantReward(player, d, def.reward)
	PlayerDataService.changed(player, "Unlocked")
	-- 2) Tell the client.
	unlockedRemote:FireClient(player, def.id)
	-- 3) Mirror to a platform badge, eventually.
	if def.badgeId and def.badgeId > 0 then
		BadgeQueue.enqueue(player, def.badgeId, def.id)
	end
end

-- The only call gameplay code makes. amount must be a positive integer.
function AchievementService.increment(player: Player, stat: string, amount: number)
	if amount <= 0 or amount ~= math.floor(amount) then
		return
	end
	local d = data(player)
	if not d then
		return
	end
	local value = (d.Stats[stat] or 0) + amount
	d.Stats[stat] = value
	local list = Defs.byStat[stat]
	if not list then
		return
	end
	for _, def in list do
		if value < def.goal then
			break -- list is sorted by goal
		end
		if not d.Unlocked[def.id] then
			unlock(player, def)
		end
	end
end

-- For "max" stats like Rebirths, where the value is set, not added.
function AchievementService.setAtLeast(player: Player, stat: string, value: number)
	local d = data(player)
	if not d then
		return
	end
	local current = d.Stats[stat] or 0
	if value > current then
		AchievementService.increment(player, stat, value - current)
	end
end

function AchievementService.equipTitle(player: Player, title: unknown): boolean
	local d = data(player)
	if not d or typeof(title) ~= "string" or #title > 40 then
		return false
	end
	if title ~= "" and not d.Titles[title] then
		return false
	end
	d.EquippedTitle = title
	player:SetAttribute("Title", title)
	return true
end

-- Join-time heal: re-queue badges for unlocked achievements not yet confirmed.
local function heal(player: Player)
	local d = data(player)
	if not d then
		return
	end
	for id in d.Unlocked do
		local def = Defs.byId[id]
		if def and def.badgeId and def.badgeId > 0 and not d.BadgeSent[id] then
			BadgeQueue.enqueue(player, def.badgeId, id)
		end
	end
	player:SetAttribute("Title", d.EquippedTitle)
end

BadgeQueue.setOnConfirmed(function(player, achievementId)
	local d = data(player)
	if d then
		d.BadgeSent[achievementId] = true
	end
end)

-- Call from PlayerDataService's "loaded" hook rather than PlayerAdded.
AchievementService.onProfileLoaded = heal

return AchievementService
```

Gameplay hooks look like this:

```lua
-- Not run — check before use.
AchievementService.increment(player, "OrbsCollected", 1)          -- ClickService / orb pickup
AchievementService.increment(player, "EggsHatched", 1)            -- EggService after a hatch
AchievementService.setAtLeast(player, "Rebirths", data.Rebirths)  -- RebirthService
```

### Event badges
Time-boxed badges ("Played during Halloween 2026") use a stat set by the event code: on join during the event window (server time from `os.time()` and a live config window, see [[Analytics, Live Ops and Events]]), call `AchievementService.increment(player, "Event_Halloween2026", 1)`. After the event, leave the definition in place (players who have it still see it) but nothing increments the stat.

### Honouring old badges (legacy rewards)
After a data wipe, a move to a new game, or when you add rewards to badges that existed before the achievement system:

Not run — check before use.

```lua
--!strict
-- server/Services/LegacyBadges.luau — run once per player per legacy set
local BadgeService = game:GetService("BadgeService")

local LEGACY: { { badgeId: number, achievementId: string } } = {
	-- { badgeId = 123456, achievementId = "beta_tester" },
}

local function chunks<T>(list: { T }, size: number): { { T } }
	local out = {}
	for i = 1, #list, size do
		table.insert(out, table.move(list, i, math.min(i + size - 1, #list), 1, {}))
	end
	return out
end

return function(player: Player, d: any, unlockFn: (Player, string) -> ())
	if d.LegacyChecked then
		return
	end
	local ids = {}
	for _, l in LEGACY do
		table.insert(ids, l.badgeId)
	end
	local owned: { [number]: boolean } = {}
	for _, group in chunks(ids, 10) do -- conservative batch size; limit unverified
		local ok, result = pcall(function()
			return BadgeService:CheckUserBadgesAsync(player.UserId, group)
		end)
		if not ok then
			return -- try again next session; don't set LegacyChecked
		end
		for _, id in result :: { number } do
			owned[id] = true
		end
	end
	for _, l in LEGACY do
		if owned[l.badgeId] then
			unlockFn(player, l.achievementId)
		end
	end
	d.LegacyChecked = true
end
```

`unlockFn` should unlock without re-enqueueing a badge (the player already has it); mark `BadgeSent` true at the same time.

## Collection logs (index)

A collection log lists every collectable in a set (all pets in World 1, all fish, all enemies) with "found" state, and gives rewards at milestones (25% / 50% / 100%) and for completing a set. In simulators the **pet index** is one of the main long-term goals.

Rules:
- Record **first discovery** at the moment the item is obtained on the server (`Collection[entryId] = os.time()` if nil). Trading or deleting the item later doesn't remove the entry.
- Show undiscovered entries as silhouettes with the source ("Found in: Forest Egg") so players know where to go.
- Rarity of each entry should be visible (with the egg's odds if it comes from a paid random item; see [[Monetisation Policy, Safety and Age Rules]]).
- Completion rewards are claimable (button), not automatic, so players feel the moment.
- Set completion can mirror to a badge ("Completed the World 1 index").

Not run — check before use.

```lua
--!strict
-- server/Services/CollectionService2.luau  (named to avoid clashing with Roblox's CollectionService)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local RateLimit = require(ReplicatedStorage.Shared.Net.RateLimit)
local PlayerDataService = require(ServerScriptService.Server.Services.PlayerDataService)
local AchievementService = require(ServerScriptService.Server.Services.AchievementService)

export type SetDef = { id: string, entries: { string }, milestones: { { pct: number, coins: number } }, completeTitle: string? }

local SETS: { SetDef } = {
	{ id = "world1_pets", entries = { "Dog", "Cat", "Bunny", "Fox", "Owl", "Dragon" }, milestones = { { pct = 50, coins = 2000 }, { pct = 100, coins = 10000 } }, completeTitle = "Collector I" },
}
local setById: { [string]: SetDef } = {}
for _, s in SETS do
	setById[s.id] = s
end

local discovered = Remotes.event("CollectionDiscovered")
local claimRemote = Remotes.func("CollectionClaim")
local limiter = RateLimit.new(5, 1) -- 5 requests per second per player

local Collection = {}

function Collection.discover(player: Player, entryId: string)
	local d = PlayerDataService.get(player) :: any
	if not d or d.Collection[entryId] then
		return
	end
	d.Collection[entryId] = os.time()
	discovered:FireClient(player, entryId)
	AchievementService.increment(player, "IndexEntries", 1)
end

local function foundCount(d: any, set: SetDef): number
	local n = 0
	for _, e in set.entries do
		if d.Collection[e] then
			n += 1
		end
	end
	return n
end

claimRemote.OnServerInvoke = function(player: Player, setId: unknown, pct: unknown)
	if not limiter:check(player) then
		return false, "slow down"
	end
	if typeof(setId) ~= "string" or typeof(pct) ~= "number" then
		return false, "bad args"
	end
	local set = setById[setId]
	local d = PlayerDataService.get(player) :: any
	if not set or not d then
		return false, "unknown set"
	end
	local milestone = nil
	for _, m in set.milestones do
		if m.pct == pct then
			milestone = m
		end
	end
	if not milestone then
		return false, "unknown milestone"
	end
	local key = setId .. ":" .. tostring(pct)
	if d.CollectionClaimed[key] then
		return false, "already claimed"
	end
	if foundCount(d, set) * 100 < pct * #set.entries then
		return false, "not yet"
	end
	d.CollectionClaimed[key] = true -- set before granting; no yield in between
	PlayerDataService.addCoins(player, milestone.coins)
	if pct == 100 and set.completeTitle then
		d.Titles[set.completeTitle] = true
		AchievementService.increment(player, "SetsCompleted", 1)
	end
	return true, "claimed"
end

return Collection
```

`RateLimit.new(capacity, refillPerSecond)` and `Remotes.func` follow the shapes in [[Remotes and Networking Patterns]]; adjust to your module.

## Client UI

| Screen | Contents |
|---|---|
| Toast | Icon, name, reward, 3 s, slide in from top; queue multiple toasts; sound + small confetti ([[Animation and VFX in Roblox]]) |
| Achievements page | Categories as tabs; each row: icon, name, description, progress bar (`Stats[stat] / goal`), reward; hidden entries show "???" and a hint |
| Index / collection | Grid of silhouettes; found entries in colour; set progress bar; milestone Claim buttons glowing when ready |
| Titles | List of owned titles; equip; shown above the head (BillboardGui) or in chat tags |
| Badges | Optional "View badges" button that lists platform badges with owned state (via a server-side `CheckUserBadgesAsync` snapshot) |

The client gets `Stats`, `Unlocked`, `Collection` in the data snapshot and updates on deltas ([[Remotes and Networking Patterns]]). It never decides unlocks.

## Design numbers

| Thing | Starting point |
|---|---|
| Platform badges at launch | 10–20, with 5 more per major update |
| Badge rarity spread | ~3 badges > 50% of players, ~5 between 5–50%, ~5 between 0.5–5%, 2–3 under 0.5% |
| Achievement tiers per stat | 4–6 tiers, ×5–×10 per step (100 → 1k → 10k → 100k) |
| First achievement | Within the first 60 seconds of play |
| Achievements unlocked in session 1 | 3–6 |
| Hidden achievements | 5–10% of the list; always with a hint |
| Reward size | Tier rewards ≈ 5–15 minutes of income at the expected progress level; titles/cosmetics for top tiers |
| Collection milestones | 25 / 50 / 75 / 100% per set |

## Decision guide

| If... | Then |
|---|---|
| It's a rare feat or a story milestone | Platform badge + achievement |
| It's a grind tier | Achievement only (badge only for the top tier) |
| It's event participation | Badge (players love dated event badges) + cosmetic |
| You have more than ~40 badge ideas | Make most of them achievements; badges stay meaningful |
| Players can trade items | Collection discovery stays after trading away; never let trading re-trigger discovery rewards |
| You are wiping data | Keep badges; grant legacy rewards from badge ownership |
| A badge was created by mistake | Disable it on the dashboard; remove its `badgeId` from defs |

## What great looks like

| Area | Quality bar |
|---|---|
| Reliability | Killing the server between unlock and badge award still ends with the badge awarded next session; no achievement reward is ever granted twice |
| Authority | Every stat increment happens in server code paths that already validated the action; no remote takes a stat name or amount from the client |
| Badge list | 10–40 meaningful badges, no join/welcome badges, icons readable at 150×150 inside the circle crop |
| UX | First achievement in under 60 s; toast for every unlock; progress bars everywhere; hidden entries have hints |
| Collections | Silhouettes with sources; milestone claims with feedback; set completion grants a visible title or cosmetic |
| Data | Definitions are data-driven and validated at startup (unique IDs, positive goals, known stats) |
| Analytics | Unlock rate per achievement and time-to-unlock tracked; achievements nobody gets in 30 days are reviewed |

## Worked example: achievements and the pet index in the simulator

The simulator ([[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]) gains an achievement layer:

1. **Defs.** 30 achievements across four stats (`OrbsCollected`, `EggsHatched`, `Rebirths`, `IndexEntries`), 12 badges (top tiers + Secret pet + each world's index completion + the Halloween 2026 event).
2. **Hooks.** `ClickService` → `increment("OrbsCollected", 1)`; `EggService` → `increment("EggsHatched", 1)` and `Collection.discover(player, petName)`; if the hatched pet's rarity is Secret, `increment("SecretPetsHatched", 1)`; `RebirthService` → `setAtLeast("Rebirths", data.Rebirths)`.
3. **Rebirth.** `Stats`, `Unlocked`, `Collection`, `Titles` survive rebirth (write this in the rebirth reset comment).
4. **Index UI.** A book button on the side rail opens a grid per world. Undiscovered pets show a silhouette and "Found in: Forest Egg (2.5%)" using the same odds table as the egg UI ([[Monetisation Policy, Safety and Age Rules]]).
5. **Titles.** "Hoarder", "Breeder", "Collector I" appear above the head via a BillboardGui reading the `Title` attribute.
6. **Badges.** Created over three days (5 free per day). Their IDs replace the zeros in `AchievementDefs`.
7. **Tests.** Command bar on a test server: give 10,000 orbs via `increment` → three tiers unlock in order with three toasts; leave and rejoin → nothing re-awards; disable one badge on the dashboard → achievement still unlocks and the queue skips the badge; kill the server right after an unlock (Shutdown in Studio test server) → next join heals the badge.
8. **Analytics.** Custom event `AchievementUnlocked` with the id and minutes played; a dashboard of unlock rates per achievement ([[Analytics, Live Ops and Events]]).

## Second worked example: achievements for a Discord bot (TypeScript)

A Discord levelling or game bot can use the same model: definitions keyed by stat, source of truth in the database, a mirror (here a Discord role instead of a badge) applied through a retrying queue.

Not run — check before use.

```ts
// achievements.ts — discord.js v14 + better-sqlite3 (Node 22)
import Database from "better-sqlite3";
import type { Client, Guild } from "discord.js";

type Def = { id: string; stat: string; goal: number; name: string; roleId?: string };
export const DEFS: Def[] = [
  { id: "msg_100", stat: "messages", goal: 100, name: "Chatterbox" },
  { id: "msg_5k", stat: "messages", goal: 5000, name: "Regular", roleId: "ROLE_ID_REGULAR" },
  { id: "quiz_10", stat: "quizWins", goal: 10, name: "Quiz Champ", roleId: "ROLE_ID_QUIZ" },
];
const byStat = new Map<string, Def[]>();
for (const d of DEFS) byStat.set(d.stat, [...(byStat.get(d.stat) ?? []), d].sort((a, b) => a.goal - b.goal));

const db = new Database("bot.db");
db.exec(`
CREATE TABLE IF NOT EXISTS stats(guild TEXT, user TEXT, stat TEXT, value INTEGER, PRIMARY KEY(guild,user,stat));
CREATE TABLE IF NOT EXISTS unlocked(guild TEXT, user TEXT, id TEXT, at INTEGER, role_done INTEGER DEFAULT 0, PRIMARY KEY(guild,user,id));
`);

const bump = db.prepare(`INSERT INTO stats VALUES(?,?,?,?) ON CONFLICT(guild,user,stat) DO UPDATE SET value = value + excluded.value RETURNING value`);
const insertUnlock = db.prepare(`INSERT OR IGNORE INTO unlocked(guild,user,id,at) VALUES(?,?,?,?)`);

// Returns newly unlocked defs. Runs in one transaction: stat and unlocks commit together.
export const increment = db.transaction((guild: string, user: string, stat: string, amount: number): Def[] => {
  if (!Number.isInteger(amount) || amount <= 0) return [];
  const { value } = bump.get(guild, user, stat, amount) as { value: number };
  const fresh: Def[] = [];
  for (const d of byStat.get(stat) ?? []) {
    if (value < d.goal) break;
    if (insertUnlock.run(guild, user, d.id, Date.now()).changes === 1) fresh.push(d);
  }
  return fresh;
});

// Mirror queue: apply roles for unlocked achievements; safe to run every minute.
export async function syncRoles(client: Client): Promise<void> {
  const rows = db.prepare(`SELECT guild,user,id FROM unlocked WHERE role_done = 0 LIMIT 50`).all() as { guild: string; user: string; id: string }[];
  for (const r of rows) {
    const def = DEFS.find((d) => d.id === r.id);
    const done = db.prepare(`UPDATE unlocked SET role_done = 1 WHERE guild=? AND user=? AND id=?`);
    if (!def?.roleId) { done.run(r.guild, r.user, r.id); continue; }
    try {
      const guild: Guild = await client.guilds.fetch(r.guild);
      const member = await guild.members.fetch(r.user);
      await member.roles.add(def.roleId, `Achievement ${def.id}`);
      done.run(r.guild, r.user, r.id);
    } catch (err) {
      console.warn("role sync failed, will retry", r, err); // member left, missing permission, rate limit
    }
  }
}
```

Mapping: `unlocked` is the profile's `Unlocked`; `role_done` is `BadgeSent`; `syncRoles` is `BadgeQueue` plus the join-time heal. Anti-farming: count messages with a per-user cooldown (e.g. one per 60 s) so spam doesn't level anyone, the same way the Roblox version only increments after validated actions.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Using deprecated `BadgeService:AwardBadge` / `UserHasBadge` | Deprecated APIs | `AwardBadgeAsync`, `UserHasBadgeAsync` |
| Awarding a badge from a LocalScript | Badges are awarded by the server; client calls fail or can be spoofed | Server-only award, triggered by server-validated actions |
| A remote like `AwardAchievement(id)` | Exploiters unlock everything | Server increments stats inside existing validated handlers |
| Badge award without `pcall` or retry | Web failures lose badges forever | Queue with backoff + join-time heal |
| Checking `UserHasBadgeAsync` every frame or every click | Web calls in a hot loop; throttling | Check once on join or when needed; cache |
| Badge as the source of truth for rewards | Players can delete badges; awards can lag | Profile `Unlocked` is the truth; badge mirrors |
| "Welcome" badge on join | Meaningless, clutters profiles, signals low quality | Badges for real feats only |
| Renaming achievement IDs | Old saves lose unlocks | IDs are permanent; change display names only |
| Rewards granted again after rebirth or data migration | `Unlocked` reset by mistake | Keep achievement data outside the rebirth reset |
| Hidden achievements with no hint | Players never find them; feels unfair | Show "???" plus a hint |
| Index discovery on trade receipt | Trading two accounts back and forth farms discovery rewards | Discovery rewards once per entry, ever; consider "obtained by hatching" only for rewards |

## FAQ

**Q: How many badges can a game have?**
No hard maximum is documented in the guide checked 2026-12-01; the limit in practice is the 5 free per day then 100 Robux each. Keep the list meaningful anyway.

**Q: Can I take a badge away?**
No API removes a badge from a player. Disable the badge if it was a mistake; it stops being earnable and disappears from the game page.

**Q: Do badges help discovery?**
Badge hunters exist and badge pages link back to the game, but there is no evidence that badges affect recommendations. Treat them as a retention and status feature (**unverified** whether badges influence discovery).

**Q: Can badges be awarded in Studio playtests?**
Calls in Studio may not award real badges; test awarding in a published test place with test accounts (behaviour in Studio **unverified** as of 2026-12-01).

**Q: Should achievement rewards be big?**
Small and frequent early (coins), then titles and cosmetics later. Big currency rewards on grind tiers inflate the economy; check them with your economy maths ([[Core Loops, Progression and Rewards]]).

**Q: How do I show other players' titles?**
Replicate the title as a Player attribute set by the server (`Title`), and render it in a BillboardGui above the head or as a chat tag through `TextChatService.OnIncomingMessage` (see [[Admin, Moderation and Reporting Tools]] for chat tag handling).

## Pitfalls
- **Profile not loaded** when an early action increments a stat → lost progress. `increment` returns early on nil; make sure gameplay can't happen before the profile loads (spawn after load).
- **Huge stat numbers**: `OrbsCollected` passing 2^53 in long-lived simulators; store big counters as tiers or use the big-number pattern from the walkthrough.
- **Many tiers unlocked at once** (after a migration) → 20 toasts. Collapse into "You unlocked 20 achievements!".
- **Disabled badge IDs** left in defs → wasted web calls each join. The queue caches `IsEnabled` for 10 minutes; remove disabled IDs from defs.
- **Badge icons with text near the edge** get cropped by the circle mask.
- **Time-limited event badges** checked against the client clock → server `os.time()` only.

## Unverified / changes fast
- Max badge IDs per `CheckUserBadgesAsync` / `GetUserBadgesAsync` call (10 is commonly cited; not on the class page 2026-12-01).
- BadgeService rate limits — not documented on the pages checked 2026-12-01.
- Whether `AwardBadgeAsync` works in Studio playtests.
- Accepted badge image formats (not listed on the guide page).
- Whether badges affect discovery or recommendations.
- Badge creation price and free daily count (5 free / 100 Robux, checked 2026-12-01) can change; re-check before budgeting.

## Real-world references
- Badge-hunting communities and "badge walk" games show how players value rare, dated badges; event badges in large games (seasonal events) are the standard example.
- Pet indexes in simulators (for example index boosts in popular pet simulators) as long-term goals; the design reasoning is in [[Core Loops, Progression and Rewards]] and [[Retention Mechanics That Work]].
- Platform achievements outside Roblox: Steam achievements and stats are covered in [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]] — the same profile-first, mirror-second pattern.

## Sources
- BadgeService class reference (current and deprecated methods, `GetUserBadgesAsync` return fields): https://create.roblox.com/docs/reference/engine/classes/BadgeService (checked 2026-12-01)
- Badges guide (5 free per 24 h GMT then 100 Robux; 512×512 circle crop; enabling; reordering up to 50): https://create.roblox.com/docs/production/publishing/badges (checked 2026-12-01)

## Related
- [[DataStores, Session Locking and ProfileStore]] · [[Remotes and Networking Patterns]] · [[Client-Server Architecture and Remote Security]]
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] · [[Analytics, Live Ops and Events]] · [[Global Leaderboards with OrderedDataStore]]
- [[Social Features - Invites, Parties and Friends in Roblox]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Core Loops, Progression and Rewards]] · [[Retention Mechanics That Work]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Roblox Development MOC]]
