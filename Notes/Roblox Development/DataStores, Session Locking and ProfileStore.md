---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-27
tags: [roblox, datastores, data]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Safe player data on Roblox: 2026 DataStore limits, UpdateAsync + backoff, session locking (ProfileStore or hand-rolled), BindToClose, schema versioning/migrations, receipts, leaderboards and recovery."
use-when: ["adding saving to a Roblox game", "choosing between ProfileStore and raw DataStoreService", "fixing data loss, rollbacks or item duplication", "designing or migrating the player data schema", "checking DataStore quotas and error codes", "building an all-time leaderboard"]
stack: [roblox, luau, datastoreservice, profilestore]
level: intermediate
---

# DataStores, Session Locking and ProfileStore

> [!summary] TL;DR
> - **Use ProfileStore** (loleris) for player data unless you have a strong reason not to. It gives session locking, auto-save, `Reconcile`, receipts-safe saving and offline messages.
> - One key per player built from `UserId` (`"Player_123456"`), one value up to **4,194,304 characters**. Keep the schema in a typed template with a `Version` field and write migrations.
> - Raw API rules: `UpdateAsync` over `SetAsync`, every call in `pcall` with capped exponential backoff + jitter, save on leave, on `BindToClose`, after purchases, and periodically.
> - 2026 limits: per-experience budget shared by game servers **and Open Cloud** (reads `300 + 40 × CCU`/min, writes `300 + 20 × CCU`/min); storage `500 MB + 1 MB × lifetime users` (raised from 100 MB on 29 Jul 2026); per-key throughput 25 MB/min read, 4 MB/min write.
> - Session locking stops the two game-killers: **data regression** on fast rejoin and **item duplication** via trading.
> - Leaderboards and cross-server live state do **not** belong in profiles — use OrderedDataStore and [[MemoryStore and MessagingService]].

## Use this note when
- You are adding save/load, a currency, inventory, or trading.
- Players report "my data reset", "I lost my pets", or you suspect dupes.
- You need to change the data shape of a live game without breaking old saves.
- Read instead: [[MemoryStore and MessagingService]] for temporary cross-server data; [[Monetisation]] for receipt handling details; [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] to see data wired into a full game.

## Core rules (Roblox best-practices page)

- **One key per player** (e.g. `Player_123456`) if it fits the size limit; build keys from `UserId`, never names (names change).
- **`UpdateAsync` over `SetAsync`** whenever the write depends on the old value or several servers could touch the key. `UpdateAsync` gives you the current stored value and lets you refuse to write (return `nil`).
- **Cache in memory, save periodically** (Roblox's sample uses 180 s; ProfileStore uses 300 s), on leave, on shutdown (`game:BindToClose`) and at critical moments (after a Robux purchase, after a trade).
- **`pcall` + capped exponential backoff with jitter**, a max attempt count; don't retry invalid requests (size/key errors); keep retries ordered per key so a stale retry can't overwrite newer data.
- Stagger recurring saves with random offsets to avoid spikes.
- Use DataStore **versions** (every write keeps a version for 30 days) rather than new keys per revision; deleted stores can be restored within **30 days**.
- Configure **right-to-be-forgotten** (automated RTBF or the erasure webhook) — Roblox sends deletion requests and you must remove that user's keys. Attaching `UserIds` to keys (`profile:AddUserId`) makes this automatic.
- DataStore2 / "berezaa method" (one key per save, ordered store pointer) are legacy — Roblox offers migration packages.

## Limits (as documented, checked 2026-11)

### Per-experience budget (requests per minute; game servers + Open Cloud share it)

| Request type | Standard store | Ordered store |
|---|---|---|
| Read | 300 + 40 × CCU | 300 + 40 × CCU |
| Write | 300 + 20 × CCU | 300 + 20 × CCU |
| List | 300 + 2 × CCU | 300 + 2 × CCU |
| Remove | 300 + 40 × CCU | 300 + 40 × CCU |

### Per-server defaults (requests per minute; `n` = players in that server)

| Request type | Standard | Ordered |
|---|---|---|
| Read | 60 + 40n | 60 + 40n |
| Write | 60 + 40n | 30 + 5n |
| List | 5 + 2n | 5 + 2n |
| Remove | 60 + 40n | 30 + 5n |

### Other limits

| Limit | Value |
|---|---|
| Value size | 4,194,304 characters per key (JSON-encoded) |
| Key, store name, scope | 50 characters each |
| Metadata | key 50 chars, value 250 chars, all pairs 300 chars total |
| Per-key throughput | read 25 MB/min, write 4 MB/min (rounded up per KB) |
| Storage | 500 MB + 1 MB × lifetime users (compressed latest versions) |
| Request queue | 30 queued requests per type per server, then errors 301–306 |
| Same-key write cooldown | ~6 s between writes to one key (long-standing rule; **unverified** in the 2026 docs) |

### 2026 changes timeline

| When | Change |
|---|---|
| Apr 2026 | Per-experience storage + access limits enforced (storage was 100 MB + 1 MB × lifetime users) |
| 29 Jul 2026 | In-game and Open Cloud limits **unified** into one budget; baseline storage **100 MB → 500 MB** |
| 2026 | **Extended Services** — pay for capacity above platform limits |

Watch usage in **Data Stores Observability** (Creator Hub dashboard) and Data Stores Manager. Open Cloud scripts (admin tools, web dashboards) now count against the same budget as live servers, so a heavy external job can throttle your game.

## Session locking — why

Without a lock, server A can still be saving old data while server B loads it after a fast rejoin or teleport → **data regression**. With trading, a player can hand an item to a friend on server A, rejoin on B before A saved, and keep the item → **duplication**.

A session lock writes "owned by JobId X at time T" into the key. Another server that loads the key sees the lock and either waits, asks the owner to release (ProfileStore uses MessagingService for fast hand-off), or steals it after the lock is stale (owner crashed). Only the lock owner may save.

## ProfileStore (loleris) — the default choice

- Successor to ProfileService; profiles are backwards-compatible (but ProfileService may choke after `MessageAsync` has been used on a key).
- Auto-save every **300 s**; MessagingService speeds up lock hand-off; `MessageAsync` replaces GlobalUpdates (gifts to offline players); `Profile.LastSavedData`; signals `OnSave`, `OnLastSave`, `OnAfterSave`, `OnSessionEnd`.
- `ProfileStore.New(name, template)` returns a store; in Studio without API access use `Store.Mock` for a throwaway in-memory store.
- **Not for leaderboards or global state** — use OrderedDataStore / MemoryStore instead.

Not run — check before use. (This is the original template from this vault, with types added.)

```lua
--!strict
local Players = game:GetService("Players")
local ServerScriptService = game:GetService("ServerScriptService")
local ProfileStore = require(ServerScriptService.Packages.ProfileStore)

local TEMPLATE = {
	Version = 3,
	Coins = 0,
	Gems = 0,
	Inventory = {} :: { [string]: number },
	Receipts = {} :: { [string]: number }, -- PurchaseId -> os.time()
	Settings = { Music = true, Sfx = true },
	Stats = { Rebirths = 0, PlayTime = 0 },
}
export type Data = typeof(TEMPLATE)

local Store = ProfileStore.New("PlayerData_v1", TEMPLATE)
local Profiles: { [Player]: any } = {}

local function onPlayerAdded(player: Player)
	local profile = Store:StartSessionAsync(`Player_{player.UserId}`, {
		Cancel = function()
			return player.Parent ~= Players
		end,
	})
	if not profile then
		player:Kick("Data failed to load, please rejoin.")
		return
	end
	profile:AddUserId(player.UserId) -- GDPR / RTBF
	profile:Reconcile()              -- fill fields added to TEMPLATE since last save
	profile.OnSessionEnd:Connect(function()
		Profiles[player] = nil
		player:Kick("Session ended on another server, please rejoin.")
	end)
	if player.Parent == Players then
		Profiles[player] = profile
	else
		profile:EndSession()
	end
end

for _, p in Players:GetPlayers() do
	task.spawn(onPlayerAdded, p)
end
Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(function(player: Player)
	local profile = Profiles[player]
	if profile then
		profile:EndSession()
	end
end)
```

ProfileStore handles `BindToClose` itself (it ends sessions and saves on shutdown). Don't add your own `BindToClose` that also saves the same keys.

### ProfileStore quick reference

| Member | What it does |
|---|---|
| `ProfileStore.New(name, template)` | Create a store |
| `Store:StartSessionAsync(key, { Cancel = fn, Steal = bool? })` | Load + lock; returns `Profile?` |
| `Store:GetAsync(key, version?)` | Read without locking (admin view) |
| `Store:VersionQuery(key, ...)` | Walk old versions (rollback tool) |
| `Store:RemoveAsync(key)` | Delete (RTBF) |
| `Store:MessageAsync(key, message)` | Send to a profile even if offline (gifts) |
| `Store.Mock` | In-memory twin for Studio tests |
| `profile.Data` | The live table you edit |
| `profile:Reconcile()` | Add missing template keys |
| `profile:EndSession()` | Final save + release lock |
| `profile:Save()` | Request an early save (after purchases) |
| `profile:IsActive()` | Still locked by this server? |
| `profile:MessageHandler(fn)` | Receive `MessageAsync` payloads |
| `profile:AddUserId(id)` | Tag key for RTBF |
| `profile.OnSave`, `OnLastSave`, `OnAfterSave`, `OnSessionEnd` | Signals |

Exact parameter names drift between releases — open the module's header comments after installing.

## Hand-rolled session lock (when you can't use ProfileStore)

Use this only if you need custom behaviour. It shows the moving parts: a lock inside the saved value, `UpdateAsync` to take/refresh/release it, retries with backoff.

Not run — check before use.

```lua
--!strict
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")

local store = DataStoreService:GetDataStore("PlayerData_v1")
local LOCK_TIMEOUT = 30 * 60 -- a lock older than 30 min is treated as dead
local JOB = if game.JobId ~= "" then game.JobId else "studio-" .. HttpService:GenerateGUID(false)

export type Lock = { job: string, time: number }
export type Saved = { lock: Lock?, data: { [string]: any } }

local function withRetry<T>(label: string, fn: () -> T): (boolean, T?)
	local delay = 1
	for attempt = 1, 5 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		warn(`[Data] {label} failed (attempt {attempt}): {result}`)
		if attempt < 5 then
			task.wait(delay + math.random()) -- jitter
			delay = math.min(delay * 2, 16)
		end
	end
	return false, nil
end

-- Returns the data if we got the lock, nil if someone else holds a fresh lock.
local function acquire(key: string, template: { [string]: any }): { [string]: any }?
	local loaded: { [string]: any }? = nil
	local ok = withRetry("acquire " .. key, function()
		store:UpdateAsync(key, function(old: Saved?)
			local now = os.time()
			if old and old.lock and old.lock.job ~= JOB and now - old.lock.time < LOCK_TIMEOUT then
				loaded = nil
				return nil -- don't write; another server owns it
			end
			local value: Saved = old or { data = table.clone(template) }
			value.lock = { job = JOB, time = now }
			loaded = value.data
			return value
		end)
		return true
	end)
	return if ok then loaded else nil
end

-- Save; release = true on leave/shutdown.
local function save(key: string, data: { [string]: any }, release: boolean): boolean
	local ok = withRetry("save " .. key, function()
		store:UpdateAsync(key, function(old: Saved?)
			if old and old.lock and old.lock.job ~= JOB then
				return nil -- we lost the lock; never overwrite another server
			end
			return {
				lock = if release then nil else { job = JOB, time = os.time() },
				data = data,
			}
		end)
		return true
	end)
	return ok
end

return { acquire = acquire, save = save }
```

If `acquire` returns `nil`, wait a few seconds and retry a few times (the other server is probably saving on leave), then kick with a friendly message. Add a `game:BindToClose` that calls `save(key, data, true)` for every loaded player in parallel (`task.spawn` each, then wait until all finish or ~25 s pass — Roblox gives `BindToClose` about 30 s).

## Schema design and migrations

Treat the saved table like a database schema.

| Rule | Why |
|---|---|
| Typed template in one module (`export type Data = typeof(TEMPLATE)`) | Every system sees the same shape; strict mode catches typos |
| `Version: number` at the top | Migrations know where to start |
| Dictionaries keyed by **stable IDs** (`"pet_dragon_01"`), not display names | Renaming an item in UI must not lose it |
| Store counts and IDs, not instances or derived values | Smaller, can rebalance later |
| Unique items (pets with levels) as `{ [uuid]: { id, level, xp } }` | Trading and deleting by UUID is dupe-safe |
| Never delete a field with player value; deprecate and migrate | Old servers may still be running during an update |
| Keep the value well under the 4 MB cap; aim < 100 KB | Faster saves, lower per-key throughput use |

### Migration pattern

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Data/Migrations.luau
type AnyData = { [string]: any }

local CURRENT = 3

local steps: { [number]: (AnyData) -> () } = {
	-- v1 -> v2: "Money" renamed to "Coins"
	[1] = function(d)
		d.Coins = (d.Coins or 0) + (d.Money or 0)
		d.Money = nil
	end,
	-- v2 -> v3: inventory changed from list of names to id -> count
	[2] = function(d)
		local old = d.Inventory
		if typeof(old) == "table" and #old > 0 then
			local counts: { [string]: number } = {}
			for _, id in old do
				if typeof(id) == "string" then
					counts[id] = (counts[id] or 0) + 1
				end
			end
			d.Inventory = counts
		end
	end,
}

local function migrate(d: AnyData)
	local v = if typeof(d.Version) == "number" then d.Version else 1
	while v < CURRENT do
		local step = steps[v]
		if step then
			step(d)
		end
		v += 1
	end
	d.Version = CURRENT
end

return { migrate = migrate, CURRENT = CURRENT }
```

Call `migrate(profile.Data)` right after `Reconcile()`. **Never let an old server save newer data**: if `profile.Data.Version > CURRENT` (a newer server already migrated it), end the session and kick with "Update in progress, please rejoin" instead of saving.

## Developer product receipts

Grant developer-product rewards **inside the profile and only once per `PurchaseId`**, then save soon after. Store receipt IDs in `Data.Receipts` and prune to the last ~50. Full handler in [[Monetisation]].

## All-time leaderboards (OrderedDataStore)

Not run — check before use.

```lua
--!strict
local DataStoreService = game:GetService("DataStoreService")
local board = DataStoreService:GetOrderedDataStore("AllTime_Coins_v1")

local function submit(userId: number, value: number)
	-- integers only; ordered stores reject non-integers
	pcall(function()
		board:SetAsync(tostring(userId), math.floor(value))
	end)
end

local function top(n: number): { { key: string, value: number } }
	local ok, pages = pcall(function()
		return board:GetSortedAsync(false, n)
	end)
	if not ok or not pages then
		return {}
	end
	return (pages :: DataStorePages):GetCurrentPage() :: any
end
```

Submit on leave and every few minutes, not on every coin change (ordered writes are `30 + 5n`/min per server). Refresh the displayed board every 60–120 s and cache it. Weekly/live boards: [[MemoryStore and MessagingService]].

## Recovery and admin tools
- `DataStore:ListVersionsAsync(key)` + `GetVersionAsync(key, version)` → restore a player to before a bad update. ProfileStore exposes `VersionQuery`.
- Keep an **admin-only** command (checked against a server-side user ID list) that reads a profile with `GetAsync` for support tickets.
- Open Cloud DataStore API lets a web tool or script read/write keys — it shares the per-experience budget; use a scoped API key stored as `YOUR_API_KEY` in your secrets manager, never in the place.

## Common errors

| Code / message | Meaning | Fix |
|---|---|---|
| 101 / 102 | Key empty / too long | Build keys from `UserId`, ≤ 50 chars |
| 103 / 104 | Value not allowed / can't store | You saved an Instance, function, Vector3 or mixed table. Serialise to plain tables |
| 105 | Value too large | Shrink schema, compress, split rarely used data into a second key |
| 301–306 | Request queue full (throttled) | Fewer calls; batch; stagger auto-saves |
| 403 | Studio can't write | Game Settings → Security → *Enable Studio Access to API Services* (use a test place!) |
| 502 / 5xx | Service error | Retry with backoff |

The code list above is from long-standing docs; check the current "Error codes and limits" page for exact wording.

## Budget maths and useful raw APIs

Work the numbers before launch instead of discovering throttling from player complaints.

| Scenario | Per-server write budget (`60 + 40n`) | What this game uses |
|---|---|---|
| 1 player in Studio | 100/min | Enough for testing; batch-heavy tools will throttle |
| 12-player server | 540/min | ProfileStore autosave: 12 writes per 5 min ≈ 2.4/min |
| 50-player server | 2,060/min | Autosave ≈ 10/min + leaves + post-purchase saves; leaderboard submits are the real cost (ordered writes `30 + 5n` = 280/min) |

Rule of thumb: if steady-state writes are under **10%** of the per-server budget you have room for bursts (mass leave on shutdown, a trade event).

Raw DataStoreService members worth knowing even if ProfileStore does the saving:

| Member | Use |
|---|---|
| `DataStoreService:GetRequestBudgetForRequestType(Enum.DataStoreRequestType.UpdateAsync)` | Current remaining budget on this server — check before a bulk job, back off if low |
| `GlobalDataStore:UpdateAsync(key, function(old, keyInfo: DataStoreKeyInfo) ... end)` | The transform's second argument gives `Version`, `CreatedTime`, `UpdatedTime`, `:GetUserIds()`, `:GetMetadata()` |
| `DataStoreSetOptions` + `:SetMetadata({...})` | Attach small metadata (≤ 300 chars total) to a write — e.g. `schema = 3` for tooling |
| `DataStore:ListKeysAsync(prefix?, pageSize?)` | Enumerate keys for a migration or audit job (costs **List** budget, `5 + 2n`/min per server) |
| `DataStore:ListVersionsAsync(key, sortDirection?, minDate?, maxDate?, pageSize?)` | Find the version from before a bad update |
| `DataStore:GetVersionAsync(key, version)` | Read that old version |
| `DataStore:RemoveAsync(key)` | Marks the key deleted but keeps versions for 30 days — it is not instant erasure |
| `DataStoreService:ListDataStoresAsync(prefix?)` | Find old `_v1`/`_v2` stores you forgot about |

Parameter orders above are from the engine reference as remembered; confirm optional parameters before using them in a tool (**unverified** order).

### Shutdown timing

`game:BindToClose` callbacks get about **30 seconds** total. A 50-player server ending all sessions in parallel normally finishes in 1–5 s, but under throttling each retry adds seconds. ProfileStore spreads its own shutdown saves; a hand-rolled system should `task.spawn` one save per player, not loop sequentially, and stop retrying after ~25 s. Saves still pending when the server dies are lost — the session lock then goes stale and the next server steals it after the timeout, loading the last successful save (a few minutes of progress lost, not the whole profile).

### When data loss is reported

1. Get the UserId and an approximate time. Don't ask the player for anything else.
2. Read the live key (`Store:GetAsync` / `GetAsync`) and list versions around the reported time.
3. Compare: was it a regression (older data loaded), a wipe (template data saved over real data), or a bug in game logic (items removed by code)? A template overwrite almost always means **saving after a failed load**.
4. Restore by writing the old version's data into the **live session** (or with the player offline via `UpdateAsync`), log the restore in your mod log ([[Admin, Moderation and Reporting Tools]]), and fix the root cause before restoring anyone else.
5. Write a short postmortem — the patterns in [[Postmortems - Outages, Data Loss and Bad Deploys]] repeat.

## Worked example

Add **Robux coin packs** to the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]], granted through the session-locked profile so a player is never charged without receiving coins and never receives them twice. This is the highest-stakes write in the whole game: Roblox retries `ProcessReceipt` until you return `PurchaseGranted`, and Roblox support refunds are your problem if you get it wrong.

### Step 1 — Products in server config

Prices and rewards live on the server. The client only calls `MarketplaceService:PromptProductPurchase(player, productId)`; it never says how many coins it wants.

Not run — check before use.

```lua
--!strict
-- server/Config/Products.luau
export type Product = { coins: number, sku: string }

local Products: { [number]: Product } = {
	[0] = { coins = 5_000, sku = "CoinPack_Small" },   -- YOUR_PRODUCT_ID
	[1] = { coins = 30_000, sku = "CoinPack_Medium" }, -- YOUR_PRODUCT_ID
}

return Products
```

### Step 2 — Expose a "wait for profile" helper

`ProcessReceipt` can fire before the profile has loaded (the player bought something, crashed and rejoined). Add this to `PlayerDataService`; it returns the profile object (not just `Data`) because the receipt handler needs `Save` and `LastSavedData`.

Not run — check before use.

```lua
--!strict
-- server/Services/PlayerDataService.luau (addition)
function PlayerDataService.waitForProfile(player: Player, timeout: number): any?
	local started = os.clock()
	while player.Parent ~= nil and os.clock() - started < timeout do
		local profile = profiles[player]
		if profile and profile:IsActive() then
			return profile
		end
		task.wait(0.25)
	end
	return nil
end
```

### Step 3 — Idempotent ProcessReceipt

The pattern: if this `PurchaseId` is already in `Receipts`, it was granted — just confirm the save. Otherwise grant **and** record the receipt in the same no-yield block, request a save, and return `PurchaseGranted` only once a save containing the receipt has completed. If anything is uncertain, return `NotProcessedYet` and Roblox will retry later (on next join).

Not run — check before use.

```lua
--!strict
-- server/Services/ReceiptService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ServerScriptService = game:GetService("ServerScriptService")

local Products = require(ServerScriptService.Server.Config.Products)
local PlayerData = require(script.Parent.PlayerDataService)

local MAX_RECEIPTS = 50
local SAVE_WAIT = 15 -- seconds to wait for the confirming save

local function pruneReceipts(receipts: { [string]: number })
	local list: { { id: string, at: number } } = {}
	for id, at in receipts do
		table.insert(list, { id = id, at = at })
	end
	if #list <= MAX_RECEIPTS then
		return
	end
	table.sort(list, function(a, b)
		return a.at > b.at
	end)
	for i = MAX_RECEIPTS + 1, #list do
		receipts[list[i].id] = nil
	end
end

local function savedWith(profile: any, purchaseId: string): boolean
	local saved = profile.LastSavedData
	return saved ~= nil and saved.Receipts ~= nil and saved.Receipts[purchaseId] ~= nil
end

local function processReceipt(info: { [string]: any }): Enum.ProductPurchaseDecision
	local player = Players:GetPlayerByUserId(info.PlayerId)
	local product = Products[info.ProductId]
	if not player or not product then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local profile = PlayerData.waitForProfile(player, 20)
	if not profile then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local purchaseId = tostring(info.PurchaseId)
	local data = profile.Data

	if data.Receipts[purchaseId] == nil then
		-- Grant + record together; nothing yields in between.
		data.Receipts[purchaseId] = os.time()
		PlayerData.addCoins(player, product.coins)
		pruneReceipts(data.Receipts)
	end

	profile:Save()
	local started = os.clock()
	while not savedWith(profile, purchaseId) do
		if not profile:IsActive() or os.clock() - started > SAVE_WAIT then
			return Enum.ProductPurchaseDecision.NotProcessedYet -- retried later; the receipt guard stops a double grant
		end
		task.wait(0.5)
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end

local ReceiptService = {}

function ReceiptService:Start()
	MarketplaceService.ProcessReceipt = processReceipt -- exactly ONE assignment in the whole game
end

return ReceiptService
```

Why this is safe:
- **Double grant** is impossible: the `Receipts[purchaseId]` check and the grant happen in the same frame on the only server that holds the session lock.
- **Paid but not granted** can't stick: `NotProcessedYet` makes Roblox retry, and on the retry the coins are already in `Receipts` (if they were saved) or are granted again exactly once (if they weren't).
- **Pruning to 50** is safe because Roblox only retries recent unacknowledged purchases; very old receipt IDs never come back.

### Step 4 — Gift coins to an offline player (support refunds)

When support needs to compensate someone who isn't online, don't write their key directly — that fights the session lock. Use ProfileStore's message queue; the gift lands next time they join, on whichever server loads them.

Not run — check before use.

```lua
--!strict
-- Admin tool (server): queue a gift
local function giftCoins(store: any, userId: number, coins: number, reason: string): boolean
	if coins <= 0 or coins > 1_000_000 then
		return false
	end
	local ok = pcall(function()
		store:MessageAsync(`Player_{userId}`, { kind = "Gift", coins = coins, reason = reason })
	end)
	return ok
end

-- In onPlayerAdded, after profiles[player] = profile:
--	profile:MessageHandler(function(message: any, processed: () -> ())
--		if typeof(message) == "table" and message.kind == "Gift" and typeof(message.coins) == "number" then
--			PlayerDataService.addCoins(player, message.coins)
--			processed() -- only mark processed after the grant
--		end
--	end)
```

Validate message shape in the handler even though only your servers send it — an old server version may send an old format during an update.

### Step 5 — Test it

1. Studio test purchases are free and still call `ProcessReceipt` — use them, on the **test place**.
2. Buy a pack, then immediately stop the test before the save completes; restart → Roblox retries the receipt and coins arrive once.
3. Temporarily make `savedWith` return false → handler returns `NotProcessedYet`; after reverting, the retry grants nothing extra.
4. Log each grant as an economy `Source` with transaction type `IAP` and the product SKU ([[Analytics, Live Ops and Events]]).

## Pitfalls
- **Testing on the live place in Studio** with API access → you corrupt real players' data. Publish a separate test place.
- **Saving `Vector3`, `Color3`, `CFrame` directly** → error 104. Store `{x, y, z}` or a hex/number.
- **Saving every change** → throttling. Mutate the cached table; save on the schedule.
- **No `BindToClose`** (raw API) → everyone in a shutting-down server loses minutes of progress.
- **Using `GetAsync` then `SetAsync`** → race between servers. Use `UpdateAsync`.
- **Kicking a player when load fails but saving anyway** → you overwrite good data with a template. Never save a profile that failed to load.
- **Mixing leaderboards into profiles** → you can't query across players. Use ordered stores.
- **Changing the store name** (`PlayerData_v2`) to "reset" data — players lose everything. Migrate instead.

## Checklist
- [ ] ProfileStore (or tested session lock) in place; load failure kicks without saving.
- [ ] Template typed, `Version` field, migrations tested on a copy of real data.
- [ ] Receipts idempotent and saved quickly ([[Monetisation]]).
- [ ] RTBF: `AddUserId` on every profile.
- [ ] Separate test place with API access; live place never written from Studio.
- [ ] Data Stores Observability checked after launch for throttling.

## FAQ

**Q: ProfileStore or ProfileService for a new game in 2026?**
ProfileStore. It's loleris's maintained successor, uses MessagingService for faster lock hand-off and replaces GlobalUpdates with `MessageAsync`. ProfileService still works but isn't where fixes land.

**Q: How big can one player's save be?**
4,194,304 characters of JSON per key, but aim for under 100 KB so saves stay fast and the 4 MB/min per-key write throughput is never close. If you need more, split rarely used data (logs, cosmetics history) into a second key.

**Q: Does Open Cloud (my web dashboard or Discord bot) share the game's DataStore budget?**
Yes — since the 29 Jul 2026 unification, in-game and Open Cloud requests draw from one per-experience budget. Run heavy external jobs off-peak and throttle them yourself.

**Q: Can I store `Vector3`, `CFrame` or `Color3`?**
No — DataStores accept only JSON-compatible values (strings, numbers, booleans, plain tables). Serialise to `{x, y, z}` or a hex string and convert back on load.

**Q: How long do I have to restore a player after a bad update?**
Every write keeps a version for 30 days, and deleted stores can be restored within 30 days. After that the data is gone, so keep your own trade/mod logs for longer-term disputes.

**Q: Will saving more often prevent data loss?**
Only up to a point. ProfileStore's 300 s autosave plus saves on leave, on shutdown and after purchases/trades is the standard; saving on every change just burns budget and risks throttling (errors 301–306), which causes more loss.

**Q: Do I have to handle right-to-be-forgotten requests?**
Yes. Roblox forwards erasure requests and you must delete that user's data. Tagging keys with `profile:AddUserId(userId)` lets the automated RTBF tooling find them; otherwise handle the webhook and call `RemoveAsync` yourself.

**Q: Is it safe to rename a store (`PlayerData_v2`) to fix a bug?**
No — every player loses their data. Keep the store name and migrate the schema with `Version` steps.

**Q: How do I stop item duplication through trading?**
Session-locked profiles, items with UUIDs that move between tables, and a commit with no yields. Full system: [[Trading System Walkthrough]].

## Unverified / changes fast
- Optional parameter order for `ListVersionsAsync` / `ListKeysAsync` — **unverified**; check the `DataStore` reference.
- ProfileStore `MessageAsync` / `MessageHandler(fn(message, processed))` and `LastSavedData` shape — confirm in the installed module's header comments.
- Whether the ~6 s same-key write cooldown is still enforced in 2026 — **unverified**.
- ProfileStore method names/params can change between versions; check the module.
- Extended Services pricing and limits change; check the Extended Services page.
- Error-code table is from older docs — confirm against the live page.

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — real data-loss and bad-deploy stories, and the patterns behind them.
- [[Architecture Case Studies - Games and Roblox]] — incl. the Roblox 73-hour outage (2021-10), a reminder that DataStores can be fully unavailable and your load path must fail safe (kick, don't save).
- [[Template - Roblox Rojo Project]] — where `ServerPackages/ProfileStore` sits in the project.
- [[Errors and Fixes - Roblox and Luau]] — DataStore error codes and Studio API-access errors with fixes.
- [[Reference Repos - Roblox and Luau]] — ProfileStore and other maintained data libraries.
- ProfileStore: https://github.com/MadStudioRoblox/ProfileStore
- Data stores overview: https://create.roblox.com/docs/cloud-services/data-stores
- DevForum announcements and discussion: https://devforum.roblox.com/

## Sources
- https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits — all limits tables above (checked 2026-11)
- https://create.roblox.com/docs/cloud/guides/data-stores/throttling — shared Open Cloud/game budget (checked 2026-11)
- https://devforum.roblox.com/t/unifying-data-stores-open-cloud-and-game-apis-and-increasing-storage-limits/4739240 — unified limits + 500 MB live 29 Jul 2026
- https://create.roblox.com/docs/cloud-services/data-stores/best-practices
- https://devforum.roblox.com/t/datastores-access-and-storage-updates/3597255
- https://devforum.roblox.com/t/weekly-recap-april-6-10-2026/4568634
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286
- https://devforum.roblox.com/t/extended-services-for-data-stores-is-now-available/4504347
- https://devforum.roblox.com/t/datastores-migration-packages-for-the-berezaa-method-and-datastore2-module-public-beta/3631514
- https://devforum.roblox.com/t/profilestore/3190543
- https://devforum.roblox.com/t/session-locking-explained-datastore/846799/1

## Related
- [[MemoryStore and MessagingService]] — live leaderboards, matchmaking, cross-server messages
- [[Monetisation]] — ProcessReceipt with profiles
- [[Client-Server Architecture and Remote Security]] — why data lives only on the server
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — data service in a full game
- [[Analytics, Live Ops and Events]] — economy logging next to data writes
- [[Trading System Walkthrough]] — dupe-resistant trading over session-locked profiles
- [[Roblox Development MOC]]
