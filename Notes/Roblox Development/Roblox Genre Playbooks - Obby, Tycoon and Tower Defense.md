---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, game-design, genre, obby, tycoon, tower-defense]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Build playbooks for three proven Roblox genres — obby, tycoon and tower defense — each with the core loop, systems list, map and progression design, monetisation that fits, retention hooks, common mistakes, games to study and a build order, plus strict-Luau server code for validated tower placement."
use-when: ["choosing between an obby, tycoon or tower defense game", "planning the systems and build order for one of these genres", "deciding what to sell in an obby, tycoon or tower defense game", "designing tower placement or tycoon purchase buttons that exploiters can't abuse", "reviewing why a game in these genres has poor retention"]
stack: [roblox, luau]
level: intermediate
---

# Roblox Genre Playbooks - Obby, Tycoon and Tower Defense

> [!summary] TL;DR
> - **Obby**: cheapest to build, hardest to stand out. Win with a twist (difficulty chart, random tower, story, co-op ropes) and great stage pacing. Sell skips, trails and gravity/speed coils.
> - **Tycoon**: buy droppers → earn → expand → rebirth. Needs clean plot ownership, offline or idle income and a rebirth layer or it dies after day 1. Sell 2× cash, auto-collect and VIP areas.
> - **Tower defense**: place units → survive waves → summon/unlock units. Deepest retention (collections, modes, co-op) but the heaviest build (many NPCs, balance, odds rules on summons).
> - In every genre the server owns money, placement and progress. The client only says "I want to buy/place X here"; the server checks cost, ownership, position and limits.
> - Build order is always: **core loop playable in a day → save data → first 20 minutes polished → monetisation → content cadence.**

## Use this note when
- You've picked (or are choosing) one of these three genres.
- You need a systems list and a build order you can hand to a team or an AI assistant.
- Read instead: [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]] for the other big genres; [[Trending Genres and Top Games 2025-2026]] for chart data and the genre overview table; [[Making a Roblox Trend Game Fast]] for steal/grow trend games; [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] for simulators.

## How to read each playbook

Every section uses the same template so you can compare:
1. **Core loop** — the 30-second and 30-minute loop.
2. **Systems** — what you must build.
3. **Map and progression** — how the world and difficulty grow.
4. **Monetisation that fits** — and what to avoid.
5. **Retention hooks** — why players come back tomorrow and next week.
6. **Common mistakes.**
7. **Games to study.**
8. **Build order.**

Monetisation prices are community bands, not Roblox guidance; see [[Pricing Robux Products and DevEx Maths]]. All paid random items (summons, crates) must show odds and respect PolicyService ([[Monetisation Policy, Safety and Age Rules]]).

---

## Obby

### Core loop
- **30 seconds:** jump → fail → respawn at checkpoint → try again → clear stage.
- **30 minutes:** clear stages → see your stage number climb on the leaderboard → finish → get a badge/trail → try a harder mode.

### Systems
| System | Notes |
|---|---|
| Checkpoints | Saved highest stage; only accept `stage + 1` to stop skipping |
| Kill bricks / hazards | Tags + one server script ([[Your First Roblox Game in a Weekend]]) |
| Stage counter UI | Big, always visible; "Stage 42 / 100" |
| Saving | Stage, completions, owned trails/coils |
| Skip stage | Developer product; server moves the checkpoint and character |
| Leaderboard | Stage or total completions (OrderedDataStore — [[DataStores, Session Locking and ProfileStore]]) |
| Timer / speedrun | Optional; makes replay worth it |
| Moving obstacles | Prefer constraints or server-tweened `CFrame`s with `AlignPosition`; client-side visual movement for many decorations |

### Map and progression design
- **Difficulty curve:** easy wins in the first 2 minutes (stages 1–10 almost can't fail), then a sawtooth — hard stage, easy stage, hard stage. Flat difficulty is boring; vertical walls make people quit.
- **Variety every 5 stages:** new mechanic (conveyor, ice, spinning bar, wall hop, low gravity zone).
- **Visual theme per section** (lava, ice, candy, space) so screenshots show progress.
- **Short sections with a mini-reward** (coin pile, a new colour of trail) to keep the "one more stage" feeling.
- **Difficulty chart obbies** colour-code stages (Effortless → Impossible) — the colour tells players their progress.
- **Phone-first:** test every jump with touch controls; most players are on phones.

### Monetisation that fits
| Item | Type | Typical band (Robux) |
|---|---|---|
| Skip stage | Developer product | 15–49 |
| Skip section / "skip 10" | Developer product | 99–199 |
| Gravity coil / speed coil | Game pass | 49–149 |
| Trails, auras, rainbow name | Game pass / product | 25–149 |
| VIP (chat tag, VIP lounge, 2× coins) | Game pass | 149–399 |
| Radio / boombox | Game pass (audio rules apply) | 99–199 |

Avoid: selling skips that end the game in 3 purchases (no reason to stay), pop-ups after every death (feels like a trap), and "pay to remove obstacles" that make the free path impossible ([[Dark Patterns and Ethical Monetization]]).

### Retention hooks
- **Length + checkpoints saved** (players come back to continue).
- Weekly new section ("Stages 101–110 out now!").
- Speedrun leaderboards and timed weekly challenge towers.
- Unlockable trails per section — collection.
- Co-op obbies (two players tied together) create co-play days, which the algorithm values ([[Discovery and the Algorithm]]).

### Common mistakes
- 100 stages of the same jump in different colours.
- Unfair hidden kill bricks and invisible walls.
- Every part as its own script → lag.
- No mid-checkpoints in long stages.
- Stage numbers that skip when players are flung by physics (validate checkpoint order).

### Games to study
Tower of Hell (random tower each round, timer, no checkpoints — short rounds create a social loop); difficulty-chart obbies; long "mega" obbies with hundreds of stages; story obbies ("escape the …") that mix obby with narrative. Study the first 3 minutes of each: how fast is the first win?

### Build order
1. Stages 1–20 + checkpoint + kill script (day 1).
2. Saving stage; skip-stage product with correct `ProcessReceipt` ([[Monetisation]]).
3. Stage counter UI, sounds, finish reward.
4. Stages 21–50 with section themes; mobile pass.
5. Trails/coils passes; leaderboard.
6. Weekly section updates.

---

## Tycoon

### Core loop
- **30 seconds:** collect cash → buy the next button → see a new machine/wall/floor appear → cash rate goes up.
- **30 minutes:** fill the plot → unlock floor 2 / a new area → rebirth for a multiplier → rebuild faster.

### Systems
| System | Notes |
|---|---|
| Plot claiming | One plot per player; server sets `Owner` attribute; release on leave |
| Purchase buttons | Server checks owner, cash, prerequisite, not already bought |
| Droppers / conveyors / collector | Visual drops can be client-side; **income is computed on the server** from what the player owns, not from counting physical parts |
| Cash and saving | Owned buttons list (IDs, not instances), cash, rebirths |
| Rebirth | Reset owned buttons and cash for a permanent multiplier |
| Offline income | Optional; capped hours (e.g. max 8 h) using server `os.time()` |
| Leaderboards | Cash, rebirths |
| Gamepass perks | 2× cash, auto-collect, extra floor |

**Performance tip:** thousands of physical dropped parts are the main tycoon lag source. Drop a few visual parts per second per plot on the client, or none at all, and pay income on a server tick ([[Performance, Streaming and Mobile]]).

### Map and progression design
- Plots in a ring or grid around a central social area (shop, leaderboard, event zone).
- Button chains: each button reveals the next 1–3 buttons, so the player always has a cheap next goal and a big goal.
- **Pacing rule of thumb:** next purchase in 10–30 seconds early, 1–3 minutes mid-game, longer goals (5–10 minutes) for big upgrades. Tune with analytics ([[Analytics, Live Ops and Events]]).
- Visual payoff: each purchase must visibly change the plot (walls, floors, neon, a new machine). Invisible stat upgrades feel bad.
- Rebirth around 30–60 minutes for the first time; each rebirth unlocks something new (a theme, a new machine type), not just a bigger number.

### Monetisation that fits
| Item | Type | Typical band (Robux) |
|---|---|---|
| 2× cash | Game pass | 149–399 |
| Auto-collect | Game pass | 99–249 |
| Extra floor / VIP area | Game pass | 199–499 |
| Cash packs scaled to progress | Developer product | 25–499 |
| Instant rebirth skip | Developer product | 99–299 |
| Cosmetic plot themes | Game pass | 99–299 |

Scale cash packs to the player's current income ("1 hour of income") so they stay useful; fixed packs become worthless after rebirth. Show prices with `GetProductInfo` so price tests work ([[Pricing Robux Products and DevEx Maths]]).

### Retention hooks
- Offline income waiting when you return (cap it so it is a reason to return daily, not a reason to stay away).
- Rebirth tiers with new unlocks.
- Daily reward chest on the plot.
- Weekly new machine sets or a new map biome.
- Social: visit friends' plots, rob/raid variants (that becomes a "steal-a" game — see [[Making a Roblox Trend Game Fast]]).

### Common mistakes
- Income computed from physical drops (lag + exploitable by moving parts).
- Purchase button `Touched` on the client firing a remote with the button name and **no server check**.
- No rebirth → content is done in 40 minutes.
- Plot not released when owner leaves → empty server.
- Saving instance references or the plot index instead of button IDs.

### Games to study
Classic "Tycoon" games (Lumber Tycoon 2 for depth, Restaurant Tycoon-style games for theme), and modern hybrids that mix tycoon with steal-a or simulator loops. Note how they pace the first 10 purchases.

### Build order
1. Plot claim + 10 buttons + cash tick on server.
2. Saving owned button IDs + cash; reload rebuilds the plot.
3. 40–60 buttons with visual payoff; first rebirth.
4. Passes (2× cash, auto-collect) and scaled cash packs.
5. Offline income, daily chest, leaderboards.
6. New biomes and machine sets on a weekly or bi-weekly cadence.

---

## Tower defense

### Core loop
- **30 seconds:** place/upgrade towers → watch a wave → earn in-match cash → place more.
- **30 minutes:** finish a map → earn persistent currency/XP → summon or unlock units → try harder modes with friends.

### Systems
| System | Notes |
|---|---|
| Lobby + matchmaking | Elevators/queues to reserved servers or a match place ([[MemoryStore and MessagingService]]) |
| Enemy path + waves | Waypoints along a path; don't use full pathfinding for every enemy |
| Enemy simulation | Server simulates enemy positions as data (distance along path); clients render. Hundreds of enemies with Humanoids kill performance |
| Tower placement | Client previews; **server validates** position, cost, limit, ownership |
| Targeting | First/last/strongest/closest on the server tick |
| Upgrades and selling | Server-side cost and refund rules |
| Unit inventory | Saved unit IDs, levels, equipped loadout |
| Summons (gacha) | Paid random items → odds shown, PolicyService gating, pity optional |
| Modes | Easy/Normal/Hard, endless, raids, events |
| Co-op | Shared cash rules, vote skip, difficulty scaling with players |

The scaling trick: store each enemy as `{ id, typeId, distance, health }`, advance `distance += speed * dt` on the server and send compact snapshots or let clients interpolate along the same path. See [[NPCs, Pathfinding and AI Behaviour]] and [[Remotes and Networking Patterns]].

### Map and progression design
- Each map teaches one idea: long path (good for slow-firing towers), many corners (splash), flying enemies (anti-air), stealth (detection).
- Difficulty through enemy traits, not only more health.
- Persistent progression: account level unlocks unit slots; units have levels/evolutions; maps unlock in order.
- Short matches (10–20 minutes) on phone; long endless modes for veterans.

### Monetisation that fits
| Item | Type | Notes |
|---|---|---|
| Summon currency / summons | Developer product | **Paid random items**: odds shown before purchase, PolicyService fail-closed ([[Monetisation Policy, Safety and Age Rules]]) |
| Exclusive (non-random) units | Game pass / product | Safer than gacha-only; don't make them overpowered in co-op |
| Extra unit slot / loadout | Game pass | Convenience |
| 2× XP / 2× currency | Game pass | Common |
| Battle pass / season pass | Product or subscription | Pairs well with weekly modes |
| Skins | Product | Pure cosmetic |

Avoid: power so strong that free players are carried or kicked from lobbies; luck boosts without numeric odds disclosure.

### Retention hooks
- Collection (unit index), evolutions, limited-time units.
- Weekly event maps and raid bosses.
- Co-op with friends (co-play days).
- Daily quests ("Win 3 Normal matches").
- Trading units (if you add it, read [[Trading System Walkthrough]] and the trading gates in the policy note).

### Common mistakes
- Humanoid per enemy and `MoveTo` on hundreds of enemies → server lag.
- Trusting the client's placement position (towers placed on the path or inside walls, through-wall range).
- Balance by spreadsheet only — playtest every unit.
- Summons without visible odds (policy violation).
- One map at launch with no endgame.

### Games to study
Tower Defense Simulator (co-op, towers and skins), Anime-themed tower defense games (gacha units, evolutions), Toilet Tower Defense-style meme TD games (meme IP + summons). Study their first match: how quickly do you place your first unit and see enemies die?

### Build order
1. One map, one enemy, one tower, waves, win/lose — playable on day 2.
2. Server enemy simulation + client rendering; 3 tower types; upgrades.
3. Lobby, match place, rewards, saving units.
4. 5–6 maps/difficulties, unit index, daily quests.
5. Summons with odds UI + PolicyService gating; passes.
6. Weekly event maps, raids, seasonal units.

---

## Decision guide

| If you… | Pick | Because |
|---|---|---|
| Are new to Studio | Obby | Smallest systems list |
| Like economies and numbers | Tycoon | Pacing and rebirth maths are the game |
| Can program NPCs and networking well | Tower defense | Deepest retention, hardest build |
| Want co-play days fast | Co-op obby or TD | Friends play together |
| Have 2 weeks | Obby or small tycoon | TD needs 6–12+ weeks for a good version |
| Want a trend hybrid | Tycoon + steal or TD + meme units | See [[Making a Roblox Trend Game Fast]] |

## Worked example

**Validated tower placement for a tower defense game.** The client shows a ghost tower and sends `PlaceTower(towerId, position)`. The server checks everything: rate limit, argument types, the tower exists and is in the player's loadout, the player is in this match, they have enough match cash, they are under the tower limit, the position is inside a placement zone, not on the path, and not overlapping another tower.

Setup:
- `ReplicatedStorage.Remotes.PlaceTower` (RemoteEvent) — create it on the server at runtime or in Studio.
- `workspace.Map.PlacementZones` — anchored, invisible parts where towers may go.
- `workspace.Map.Path` — parts along the enemy path (no placement within 3 studs).
- `ServerStorage.Towers` — tower models with a `PrimaryPart`.
- Match cash and loadouts live in server-side tables (in a real game: a MatchService module).

Not run — check before use.

```lua
--!strict
-- ServerScriptService/TowerPlacement (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

type TowerDef = { cost: number, footprint: number }

local TOWERS: { [string]: TowerDef } = {
	Archer = { cost = 200, footprint = 2 },
	Cannon = { cost = 450, footprint = 3 },
	Frost = { cost = 350, footprint = 2 },
}
local MAX_TOWERS_PER_PLAYER = 12
local PATH_CLEARANCE = 3
local RATE_LIMIT_PER_SECOND = 4

local remotes = ReplicatedStorage:WaitForChild("Remotes") :: Folder
local placeRemote = remotes:WaitForChild("PlaceTower") :: RemoteEvent
local map = workspace:WaitForChild("Map") :: Model
local zones = map:WaitForChild("PlacementZones") :: Folder
local path = map:WaitForChild("Path") :: Folder
local towerFolder = ServerStorage:WaitForChild("Towers") :: Folder

local placed = Instance.new("Folder")
placed.Name = "PlacedTowers"
placed.Parent = workspace

-- Server-owned state (in a real game this lives in a MatchService).
local matchCash: { [Player]: number } = {}
local loadout: { [Player]: { [string]: boolean } } = {}
local towerCount: { [Player]: number } = {}
local lastCalls: { [Player]: { number } } = {}

local function allowCall(player: Player): boolean
	local now = os.clock()
	local calls = lastCalls[player] or {}
	local recent = {}
	for _, t in calls do
		if now - t < 1 then
			table.insert(recent, t)
		end
	end
	if #recent >= RATE_LIMIT_PER_SECOND then
		lastCalls[player] = recent
		return false
	end
	table.insert(recent, now)
	lastCalls[player] = recent
	return true
end

local function isFiniteVector(v: Vector3): boolean
	return v.X == v.X and v.Y == v.Y and v.Z == v.Z -- NaN check
		and math.abs(v.X) < 1e5 and math.abs(v.Y) < 1e5 and math.abs(v.Z) < 1e5
end

local function insidePart(part: BasePart, point: Vector3): boolean
	local localPoint = part.CFrame:PointToObjectSpace(point)
	local half = part.Size / 2
	return math.abs(localPoint.X) <= half.X
		and math.abs(localPoint.Z) <= half.Z
		and math.abs(localPoint.Y) <= half.Y + 3
end

local function inPlacementZone(point: Vector3): boolean
	for _, zone in zones:GetChildren() do
		if zone:IsA("BasePart") and insidePart(zone, point) then
			return true
		end
	end
	return false
end

local function nearPath(point: Vector3): boolean
	for _, segment in path:GetChildren() do
		if segment:IsA("BasePart") then
			local localPoint = segment.CFrame:PointToObjectSpace(point)
			local half = segment.Size / 2 + Vector3.new(PATH_CLEARANCE, 0, PATH_CLEARANCE)
			if math.abs(localPoint.X) <= half.X and math.abs(localPoint.Z) <= half.Z then
				return true
			end
		end
	end
	return false
end

local function overlapsTower(point: Vector3, footprint: number): boolean
	for _, tower in placed:GetChildren() do
		if tower:IsA("Model") then
			local other = tower:GetAttribute("Footprint")
			local otherSize = if typeof(other) == "number" then other else 2
			local pos = tower:GetPivot().Position
			local flat = Vector3.new(pos.X - point.X, 0, pos.Z - point.Z)
			if flat.Magnitude < footprint + otherSize then
				return true
			end
		end
	end
	return false
end

placeRemote.OnServerEvent:Connect(function(player: Player, rawId: unknown, rawPos: unknown)
	-- 1. Rate limit
	if not allowCall(player) then
		return
	end
	-- 2. Validate argument types (treat everything as unknown)
	if typeof(rawId) ~= "string" or typeof(rawPos) ~= "Vector3" then
		return
	end
	local towerId = rawId :: string
	local position = rawPos :: Vector3
	if #towerId > 32 or not isFiniteVector(position) then
		return
	end
	-- 3. Check server state
	local def = TOWERS[towerId]
	local owned = loadout[player]
	if not def or not owned or not owned[towerId] then
		return
	end
	local cash = matchCash[player] or 0
	if cash < def.cost then
		return
	end
	if (towerCount[player] or 0) >= MAX_TOWERS_PER_PLAYER then
		return
	end
	if not inPlacementZone(position) or nearPath(position) or overlapsTower(position, def.footprint) then
		return
	end
	local template = towerFolder:FindFirstChild(towerId)
	if not template or not template:IsA("Model") then
		return
	end
	-- 4. Act: charge first, then spawn
	matchCash[player] = cash - def.cost
	towerCount[player] = (towerCount[player] or 0) + 1
	local tower = template:Clone()
	tower:SetAttribute("OwnerUserId", player.UserId)
	tower:SetAttribute("Footprint", def.footprint)
	tower:PivotTo(CFrame.new(position))
	tower.Parent = placed
end)

Players.PlayerAdded:Connect(function(player)
	-- Placeholder: a MatchService would set these from saved data and match rules.
	matchCash[player] = 600
	loadout[player] = { Archer = true, Cannon = true }
	towerCount[player] = 0
end)

Players.PlayerRemoving:Connect(function(player)
	matchCash[player] = nil
	loadout[player] = nil
	towerCount[player] = nil
	lastCalls[player] = nil
	for _, tower in placed:GetChildren() do
		if tower:GetAttribute("OwnerUserId") == player.UserId then
			tower:Destroy()
		end
	end
end)
```

What to note:
- The pattern is **rate limit → validate types as `unknown` → check server state → act** ([[Remotes and Networking Patterns]]).
- Money is charged on the server before the tower appears; the client never sends a price.
- The same pattern fits **tycoon buttons** (`Buy(buttonId)` → owner? cash? prerequisite owned? not already bought?) and **obby skip-stage** grants (done inside `ProcessReceipt`, never from a client remote).
- Tower targeting and damage also run on the server tick; clients only draw projectiles.

## Checklist
- [ ] Core loop playable within the first build day
- [ ] All money, placement, purchases and progress decided on the server
- [ ] Remotes rate-limited and every argument validated
- [ ] Save IDs (stage numbers, button IDs, unit IDs), never instance references
- [ ] First 2 minutes give a win; first 10 minutes give a visible upgrade
- [ ] Phone test of every jump/button/placement
- [ ] Paid random items (summons, crates) show odds; PolicyService gating fail-closed
- [ ] A rebirth/prestige or new-content plan for week 2+
- [ ] Analytics funnel for the first 10 minutes ([[Analytics, Live Ops and Events]])

## Pitfalls

| Pitfall | Genre | Fix |
|---|---|---|
| Client-side button purchase | Tycoon | Remote with button ID only; server checks everything |
| Physics drops as income | Tycoon | Income on server tick from owned items |
| Humanoid enemies at scale | TD | Data-driven enemies along a path |
| Trusting tower position | TD | Zone, path and overlap checks on server |
| Flat or wall-like difficulty | Obby | Sawtooth curve; mid-checkpoints |
| Skips that end the game | Obby | Price skips per stage; keep sections fun |
| Content wall after day 1 | All | Rebirth, new sections/maps, events |
| Gacha without odds | TD | Odds UI + PolicyService ([[Monetisation Policy, Safety and Age Rules]]) |

## FAQ

**Which genre makes the most money?**
Tower defense and tycoon hybrids usually earn more per player than obbies because they have more to sell and longer retention, but they cost far more to build. A well-made obby with good passes can still earn steadily. Revenue maths: [[Pricing Robux Products and DevEx Maths]].

**Are obbies too saturated?**
Plain obbies, yes. Obbies with a twist (random towers, co-op, difficulty charts, story, physics comedy) still break out. Use the thumbnail test: can you show the twist in one image?

**Should tycoon drops be physical parts?**
Only as decoration, and few of them. Pay income on the server from what the player owns.

**How many towers/enemies can a Roblox server handle?**
It depends on your code. Data-driven enemies (no Humanoids) scale to hundreds; Humanoid-based enemies struggle much earlier. Profile on a real server with the MicroProfiler ([[Performance, Streaming and Mobile]]).

**Do summons count as loot boxes?**
Yes, if bought with Robux or with currency that can be bought with Robux. Odds must be shown and some players (by policy/region) must get a non-random alternative or be blocked ([[Monetisation Policy, Safety and Age Rules]]).

**How often should I update?**
Weekly is the norm for top games; for a solo dev, a meaningful update every 1–2 weeks beats daily tiny patches. See [[Building a Roblox Community - Groups, Discord and Update Cadence]].

**Can I mix genres?**
Yes — most 2025–2026 hits are hybrids (tycoon + steal, TD + meme gacha, obby + escape). Keep one clear core loop and add one twist.

**What should my first paid item be?**
Obby: skip stage. Tycoon: 2× cash. TD: an extra loadout slot or a non-random starter unit pack.

## Unverified / changes fast
- Price bands are community practice, not Roblox guidance — let price optimisation adjust.
- Pacing numbers (purchase every 10–30 s early, first rebirth at 30–60 minutes) are rules of thumb.
- Specific example games' current player counts and features change monthly; check charts.
- Match/lobby architecture details (reserved servers vs. separate match places) depend on your design; see the MemoryStore note.

## Real-world references
- [[Trending Genres and Top Games 2025-2026]] — genre share and the full genre table
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — the shared simulator codebase
- [[NPCs, Pathfinding and AI Behaviour]] — enemy scaling
- [[Core Loops, Progression and Rewards]] — loop design theory
- Games to study (play 20 minutes each, take notes on the first session): Tower of Hell, Tower Defense Simulator, Lumber Tycoon 2, and current top meme TD games on the Charts page.

## Sources
- https://create.roblox.com/docs/production/monetization/price-optimization — prices must be scripted via MarketplaceService for tests (checked 2026-11)
- https://create.roblox.com/docs/production/publishing/kids-and-select — audience rules that affect which players see new games (checked 2026-11)
- Genre data and examples: [[Trending Genres and Top Games 2025-2026]] (its own sources, checked 2026-11-28)

## Related
- [[Building and Placement Systems in Roblox]] — server-validated grid placement and plot saves
- [[Character Movement Abilities in Roblox]] — sprint, dash, double/wall jump with server checks
- [[Roblox Development MOC]]
- [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]
- [[Your First Roblox Game in a Weekend]]
- [[Making a Roblox Trend Game Fast]]
- [[Pricing Robux Products and DevEx Maths]]
- [[Remotes and Networking Patterns]]
- [[Monetisation]]
