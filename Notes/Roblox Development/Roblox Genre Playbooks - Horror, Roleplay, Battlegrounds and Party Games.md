---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, game-design, genre, horror, roleplay, battlegrounds, party-games]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Build playbooks for four big Roblox genres — horror, roleplay/hangout, battlegrounds/fighting and party/minigame games — each with core loop, systems list, map and progression design, monetisation that fits, retention hooks, mistakes, games to study and build order, plus a strict-Luau server round manager for round-based games."
use-when: ["choosing between a horror, roleplay, battlegrounds or party game", "planning systems and build order for one of these genres", "deciding what to sell without breaking fairness or 2026 chat and age rules", "building an intermission → round → results loop", "diagnosing why a game in these genres loses players"]
stack: [roblox, luau]
level: intermediate
---

# Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games

> [!summary] TL;DR
> - **Horror**: tension → scare → escape, with friends. Finite story content is fine — Roblox doesn't penalise finite games — but plan chapters or replayable modes. Sell revives, cosmetics and chapter-style content; never sell immunity from the monster in co-op.
> - **Roleplay / hangout**: self-expression and social play. Houses, vehicles, jobs, avatar editing. After the 2026 age checks many players can't text chat with each other, so design **non-text social tools** (emotes, quick actions, shared activities).
> - **Battlegrounds / fighting**: learn characters and combos → fight → rank. Needs server-validated combat and ragdolls; balance and hit registration decide retention. Sell characters and cosmetics, not raw damage.
> - **Party / minigames**: short rounds, random minigames, everyone gets a turn to win. A clean **intermission → round → results** server loop is the core system (code below).
> - All four live or die on **co-play** — friends playing together — which is one of the discovery signals ([[Discovery and the Algorithm]]).

## Use this note when
- You're building one of these four genres or a hybrid.
- You need systems, monetisation and build order on one page.
- Read instead: [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] for those genres; [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] for co-op survival; [[Combat, Hitboxes and Server Authority]] for the combat code; [[Monetisation Policy, Safety and Age Rules]] for chat bands and maturity labels.

The same template is used for each genre: core loop → systems → map/progression → monetisation → retention → mistakes → games to study → build order.

---

## Horror

### Core loop
- **30 seconds:** explore a dark space → hear something → hide or run → find a key item.
- **30 minutes:** survive a chapter or a run → escape (or die and retry) → unlock the next chapter, a new monster, or a new mode.

### Systems
| System | Notes |
|---|---|
| Monster AI | State machine: patrol → investigate (sound) → chase → lose target. Server-side ([[NPCs, Pathfinding and AI Behaviour]]) |
| Hiding spots | Closets/beds; server tracks who is hidden; monster ignores hidden players unless it saw them enter |
| Scripted scares | Triggers on the server, effects on the client (camera shake, sound, lights) |
| Lighting and audio | The real "graphics" of horror — Atmosphere, darkness, spatial sound ([[Audio and Sound Design on Roblox]]) |
| Lobby + elevator | Group players into runs (reserved servers or a separate place) |
| Revives / spectating | Dead players spectate; a revive product returns them |
| Procedural rooms (optional) | Random room order keeps runs fresh (Doors-style) |
| Progress saving | Chapters reached, achievements, cosmetics, currency |

### Map and progression design
- **Rhythm**: calm → build-up → scare → release. Constant scares stop being scary.
- Teach the monster's rule early with a safe demonstration ("it can't see you in closets").
- Short runs (10–25 minutes) for phones; checkpoints between floors/chapters.
- Replay value: random room order, random monster spawns, harder modes, hidden achievements.
- **Maturity**: blood, gore and intense fear affect your content label. Fill in the questionnaire honestly — it changes who can see the game (Kids sees only Minimal/Mild; Select up to Moderate) ([[Monetisation Policy, Safety and Age Rules]]).

### Monetisation that fits
| Item | Type | Typical band (Robux) |
|---|---|---|
| Revive | Developer product | 25–75 |
| Flashlight skins, cosmetics | Product / pass | 49–199 |
| Extra lives per run (capped) | Product | 25–99 |
| Paid access to a premium chapter | Paid access / pass | 100–400 |
| Private server | Private server price | Friends-only runs |

Avoid: selling "monster can't hurt you" in co-op — it ruins the run for everyone.

### Retention hooks
- New chapter or monster every few weeks (story games can be finite; RFY doesn't punish finite games).
- Achievements and a collection of found lore items.
- Hard mode / nightmare mode unlocked after first clear.
- Friend runs: "can we beat it together" is the main co-play driver.
- Seasonal events (Halloween is a spike — survival and horror share rose in Oct 2026, per [[Trending Genres and Top Games 2025-2026]]).

### Common mistakes
- Darkness that is just "can't see anything" on a phone screen.
- Monster pathfinding computed every frame for every player → lag.
- Jumpscares with loud audio and no warning in the description.
- Content that pushes the maturity label higher than the audience you want.

### Games to study
Doors (procedural rooms, entity variety, revives), Piggy (chapters, simple monster rule, community skins), Pressure-style deep-sea horror, Apeirophobia-style backrooms games, and 99 Nights in the Forest for survival-horror co-op ([[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]).

### Build order
1. One room + one monster + hide + escape (week 1).
2. Lobby → run → results; spectate on death.
3. 10–20 rooms or a full chapter; lighting and audio pass on phone.
4. Revive product, cosmetics, achievements.
5. Random room order / hard mode.
6. Chapters or monsters on a regular cadence; seasonal event.

---

## Roleplay / hangout

### Core loop
- **30 seconds:** pick a role or outfit → go somewhere → interact (drive, cook, sit, emote).
- **30 minutes:** own and decorate a house, try jobs, hang out with friends, show off vehicles and outfits.

### Systems
| System | Notes |
|---|---|
| Avatar editor / outfits | HumanoidDescription on the server ([[Avatars, Character Customisation and Layered Clothing]]) |
| Houses / plots | Claim, lock, decorate (furniture placement validated on server) |
| Vehicles | Spawn limits, ownership, seats ([[Vehicles and Physics Constraints]]) |
| Jobs / roles | Light tasks with small rewards (deliver, cook, police/fire) |
| Tools and props | Phones, food, pets — cosmetic actions |
| Social tools | Emotes, quick actions, invite to house, shared activities |
| Moderation | Report flow, kick from house, admin tools ([[Admin, Moderation and Reporting Tools]]) |
| Day/night, weather | Make the world feel alive |

### Designing for 2026 chat rules
- Since January 2026 an age check is required to chat, and players chat only with their age band and adjacent bands ([[Monetisation Policy, Safety and Age Rules]]).
- Many roleplay players can't text each other. Build **social without text**: emote wheel, "wave/follow/sit with" actions, shared minigames inside the hangout, house invites through the friends list, item gifting through UI slots (with policy gates).
- Never build your own unfiltered text (custom sign text, pet names) — filter with `TextService` and keep it in TextChatService rules.
- Avoid content that is not allowed (romance/dating features, private bedroom/bathroom "private space" scenes).

### Map and progression design
- A compact town with clear landmarks: houses, school, hospital, shops, police, park. Players should find each other.
- Server size: larger servers make towns feel alive, but test performance on phones.
- Progression is mostly **cosmetic and ownership** (houses, cars, furniture, pets), not levels.
- Fresh content: new houses, vehicles, a new area every few weeks.

### Monetisation that fits
| Item | Type | Typical band (Robux) |
|---|---|---|
| Premium houses | Game pass | 199–799 |
| Vehicles | Game pass / product | 99–499 |
| Extra furniture / decor packs | Pass / product | 49–299 |
| Premium jobs or areas | Pass | 99–299 |
| Pets / accessories | Product / pass | 49–199 |
| In-game avatar shop items | UGC / avatar items ([[UGC Item Creation and Selling]]) | Catalog prices |

### Retention hooks
- Ownership and decoration (players come back to "their" house).
- New vehicles/houses on a cadence.
- Seasonal town decorations and events.
- Friends: the game is where their friends are.

### Common mistakes
- Huge empty map where players never meet.
- Free models with unread scripts (backdoors) — common in roleplay builds.
- Unfiltered custom text features.
- Monetising basic expression so free players feel like second-class citizens.

### Games to study
Brookhaven RP (top roleplay for years — compact town, houses, vehicles), Bloxburg (building and jobs), Adopt Me! (roleplay + pets + trading), Dress to Impress (fashion + rounds — a roleplay/party hybrid).

### Build order
1. Town blockout + 3 houses + spawn vehicles.
2. Outfits/avatar editing, emotes, jobs.
3. House claiming + lock + basic furniture.
4. Passes for houses/vehicles; moderation tools.
5. Phone performance pass; streaming ([[Performance, Streaming and Mobile]]).
6. Content cadence: new house/vehicle/area every 2–4 weeks.

---

## Battlegrounds / fighting

### Core loop
- **30 seconds:** pick a character → combo → dodge/block → knock out an opponent.
- **30 minutes:** learn a character's moves, unlock new characters/moves, climb kills or rank, show off cosmetics.

### Systems
| System | Notes |
|---|---|
| Combat core | Server-validated hits (spatial queries / raycasts), cooldowns on the server, combo windows ([[Combat, Hitboxes and Server Authority]]) |
| Characters / move sets | Data-driven move definitions (damage, startup, recovery, hitbox) |
| Ragdolls and knockback | Physics comedy is shareable; keep it server-controlled for fairness |
| Block / dodge / counter | The skill layer |
| Animation | Animation events for hit frames; client predicts visuals |
| VFX | Client-side, triggered by server events |
| Kill feed, streaks, leaderboards | Status and bragging |
| Anti-exploit | Rate limits on attacks, distance checks, cooldown checks |
| Ranked / matchmaking (optional) | Separate ranked place or queue |

### Map and progression design
- One or two arenas with height and cover; small enough to find fights fast.
- Free starter character that is fun on its own.
- Unlocks via kills/currency or passes; new characters every few weeks.
- "Ultimate" or awakening meter for dramatic moments (clip material).

### Monetisation that fits
| Item | Type | Typical band (Robux) |
|---|---|---|
| Characters / move sets | Game pass | 149–499 |
| Emotes and kill effects | Product / pass | 49–199 |
| Cosmetic skins / auras | Product | 49–249 |
| Private servers | Private server price | Practise with friends |
| Battle pass | Product / subscription | Seasonal |

Avoid: paid characters that are clearly stronger (players leave PvP games that feel pay-to-win). Balance paid characters at or slightly below free ones on launch, then tune with data.

### Retention hooks
- Mastery (combos, tech), new characters, balance patches.
- Ranked seasons and leaderboards.
- Clips: ragdoll physics and big ultimates spread on TikTok ([[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]).
- Late-2026 charts show **ragdoll-physics** games as a rising share of new hits ([[Trending Genres and Top Games 2025-2026]]).

### Common mistakes
- Client-decided hits (exploiters kill everyone).
- No hit feedback (hitstop, sound, VFX) → feels weightless ([[Game Feel and Juice]]).
- Stun-lock combos with no escape.
- Releasing characters without balancing; ignoring hit-registration complaints on high ping.

### Games to study
The Strongest Battlegrounds (anime-inspired move sets, easy-to-learn combos), Jujutsu Shenanigans (fast character releases), RIVALS (for PvP polish and weapon skins), and current ragdoll-physics games on Top Trending.

### Build order
1. One character, 4 moves, server hit validation, ragdoll knockback.
2. Block/dodge, cooldowns, kill feed.
3. 3–4 characters, VFX/animation polish, phone controls.
4. Cosmetics, emotes, character passes.
5. Leaderboards, streaks, maybe ranked.
6. New character + balance patch every 2–3 weeks.

---

## Party / minigame games

### Core loop
- **30 seconds:** intermission → a random minigame starts → survive or score → winners celebrate.
- **30 minutes:** play 8–15 rounds, earn coins, buy cosmetics or new minigame variants, climb wins.

### Systems
| System | Notes |
|---|---|
| Round manager | Intermission → map load → round → results → cleanup (server state machine; code below) |
| Minigame modules | Each minigame is a module with `setup`, `run`, `cleanup` and a winner rule |
| Map loading | Clone from ServerStorage; stream in; destroy after |
| Spectating | Dead or late players watch |
| Rewards | Coins/wins per round; first-round-of-day bonus |
| Voting (optional) | Players vote next minigame or map |
| Shop | Cosmetics, emotes, win effects |

### Map and progression design
- **Short rounds** (60–180 s) and **short intermissions** (10–20 s). Long waits kill party games.
- 8–12 minigames at launch with different skills: reaction, memory, platforming, luck, teamwork.
- Comeback mechanics: everyone has a chance; luck-based games let new players win.
- A rotation that avoids repeats for at least 3 rounds.
- Works with 2 players and with 20 (scale map size and goals).

### Monetisation that fits
| Item | Type | Typical band (Robux) |
|---|---|---|
| Cosmetic trails, win effects, emotes | Product / pass | 25–199 |
| VIP (vote twice, chat tag, 2× coins) | Pass | 149–399 |
| "Pick the next minigame" | Product (once per round, server-checked) | 25–75 |
| Private server | Private server price | Friends parties |

Avoid: paid power inside minigames (speed, extra lives) — it breaks fairness, and new players leave.

### Retention hooks
- New minigames weekly or bi-weekly (each is small to build).
- Daily first-win bonus, win streaks.
- Seasonal minigame variants.
- Friends: party games are made for co-play days.

### Common mistakes
- One broken minigame that soft-locks the whole server (always time out and clean up).
- Minigames that only one skill wins → same winner every round.
- Long intermission with nothing to do (add a lobby toy, an obby, or a shop).
- Map pieces left behind after a round (memory leak + lag).

### Games to study
Epic Minigames (many short minigames, constant rotation), Ripull Minigames-style games, Dress to Impress (round-based theme + voting), Murder Mystery 2 (round-based social deduction — top 2 by average players in Oct 2026).

### Build order
1. Round manager + 2 minigames (week 1).
2. Spectating, rewards, saving wins/coins.
3. 8–10 minigames, voting, phone pass.
4. Cosmetics and VIP.
5. Leaderboards, daily bonus.
6. New minigame every 1–2 weeks.

---

## Decision guide

| If you… | Pick | Because |
|---|---|---|
| Are strong at lighting, sound and pacing | Horror | Atmosphere beats systems count |
| Like building worlds and social spaces | Roleplay | Content is houses, cars, places |
| Love combat feel and balance | Battlegrounds | Skill + clips |
| Want many small builds and fast updates | Party games | Each minigame is a mini-project |
| Want the lowest exploit risk | Horror / party | Fewer player-vs-player stakes |
| Want the strongest co-play | Any of the four | All are friend games |

## Worked example

**A server round manager for party games (also fits horror runs and battleground events).** Each minigame is a module returning a table with `name`, `duration`, `setup(players)`, `getWinners()` and `cleanup()`. The manager runs a loop, picks a minigame not played in the last 3 rounds, times out every round, rewards winners on the server and always cleans up — even if a minigame errors.

Setup: put minigame ModuleScripts in `ServerScriptService.Minigames`. Rewards go to a `leaderstats.Wins` IntValue here; in a real game call your data/economy service. State is shown to clients through attributes on `ReplicatedStorage` (read-only to clients; no remote needed).

Not run — check before use.

```lua
--!strict
-- ServerScriptService/RoundManager (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

export type Minigame = {
	name: string,
	duration: number,
	setup: (players: { Player }) -> (),
	getWinners: () -> { Player },
	cleanup: () -> (),
}

local INTERMISSION = 15
local MIN_PLAYERS = 2
local NO_REPEAT = 3
local WIN_REWARD = 1

local minigameFolder = ServerScriptService:WaitForChild("Minigames") :: Folder
local minigames: { Minigame } = {}
for _, module in minigameFolder:GetChildren() do
	if module:IsA("ModuleScript") then
		local ok, result = pcall(require, module)
		if ok and typeof(result) == "table" then
			table.insert(minigames, result :: Minigame)
		else
			warn(`Minigame {module.Name} failed to load: {result}`)
		end
	end
end
assert(#minigames > 0, "No minigames found")

local recent: { string } = {}
local rng = Random.new()

local function setState(state: string, info: string, endsAt: number)
	ReplicatedStorage:SetAttribute("RoundState", state)
	ReplicatedStorage:SetAttribute("RoundInfo", info)
	ReplicatedStorage:SetAttribute("RoundEndsAt", endsAt) -- clients count down from this
end

local function pickMinigame(): Minigame
	local options = {}
	for _, mg in minigames do
		if not table.find(recent, mg.name) then
			table.insert(options, mg)
		end
	end
	if #options == 0 then
		options = minigames
	end
	local chosen = options[rng:NextInteger(1, #options)]
	table.insert(recent, chosen.name)
	if #recent > math.min(NO_REPEAT, #minigames - 1) then
		table.remove(recent, 1)
	end
	return chosen
end

local function reward(winners: { Player })
	for _, player in winners do
		if player.Parent == Players then -- still in the server
			local stats = player:FindFirstChild("leaderstats")
			local wins = if stats then stats:FindFirstChild("Wins") else nil
			if wins and wins:IsA("IntValue") then
				wins.Value += WIN_REWARD
			end
		end
	end
end

local function eligiblePlayers(): { Player }
	local list = {}
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local humanoid = if character then character:FindFirstChildOfClass("Humanoid") else nil
		if humanoid and humanoid.Health > 0 then
			table.insert(list, player)
		end
	end
	return list
end

Players.PlayerAdded:Connect(function(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	local wins = Instance.new("IntValue")
	wins.Name = "Wins"
	wins.Parent = leaderstats
	leaderstats.Parent = player
end)

while true do
	-- Intermission
	setState("Intermission", "Next round soon", workspace:GetServerTimeNow() + INTERMISSION)
	task.wait(INTERMISSION)

	local players = eligiblePlayers()
	if #players < MIN_PLAYERS then
		setState("Waiting", `Need {MIN_PLAYERS} players`, 0)
		task.wait(5)
		continue
	end

	local minigame = pickMinigame()
	setState("Playing", minigame.name, workspace:GetServerTimeNow() + minigame.duration)

	local setupOk, setupErr = pcall(minigame.setup, players)
	if setupOk then
		-- Hard time limit: a buggy minigame can never soft-lock the server.
		task.wait(minigame.duration)
		local ok, winners = pcall(minigame.getWinners)
		if ok and typeof(winners) == "table" then
			reward(winners)
			local names = {}
			for _, p in winners do
				table.insert(names, p.DisplayName)
			end
			setState("Results", if #names > 0 then table.concat(names, ", ") else "Nobody won!", 0)
		else
			warn(`{minigame.name} getWinners failed: {winners}`)
		end
	else
		warn(`{minigame.name} setup failed: {setupErr}`)
	end

	-- Always clean up, even after errors.
	local cleanOk, cleanErr = pcall(minigame.cleanup)
	if not cleanOk then
		warn(`{minigame.name} cleanup failed: {cleanErr}`)
	end
	for _, player in Players:GetPlayers() do
		task.spawn(function()
			player:LoadCharacter() -- back to the lobby spawn
		end)
	end
	task.wait(5)
end
```

How to extend it:
- A **horror run** is one long "minigame" whose `getWinners` returns players who reached the exit.
- A **battlegrounds event** (king of the hill, last one standing) is a timed minigame layered on normal combat.
- If you add **voting**, send votes through a RemoteEvent with a rate limit, validate the vote is one of the offered names, and count one vote per player on the server ([[Remotes and Networking Patterns]]).
- For "pick the next minigame" as a developer product, grant it inside `ProcessReceipt` and store it as a pending server choice ([[Monetisation]]).

## What great looks like (per genre)

| Genre | Launch quality bar |
|---|---|
| Horror | First scare within 2 minutes; monster rule taught safely; readable darkness on a phone at default brightness; 3D audio cues tell you where the threat is; a run fits in 10–25 minutes; spectate + revive work; "reduce flashes" setting |
| Roleplay | Players meet each other within 30 seconds of spawning; every social action works without typing; house lock and kick-from-house work; vehicles despawn when owners leave; no unfiltered custom text; town runs at 30+ FPS on a mid phone with a full server |
| Battlegrounds | Input → own animation in 1 frame; hits validated on the server; hit feedback (hitstop, sound, VFX) on every connect; stun has a cap and an escape (dodge/burst); free starter character is fun; phone controls have 4–6 big buttons |
| Party | Intermission ≤ 20 s with something to do; round ≤ 3 min with a hard timeout; no minigame repeats within 3 rounds; new players can win luck-based rounds; map fully cleaned after each round (instance count returns to baseline) |

## Code: data-driven battlegrounds move (server)

The client sends only `UseMove(moveId)`. The server checks ownership, cooldown and stun, waits the startup time, then queries a hitbox in front of the attacker's **server** position.

Not run — check before use. Pair with the combat note's hit validation and lag compensation ([[Combat, Hitboxes and Server Authority]]).

```lua
--!strict
-- ServerScriptService/Combat/Moves.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

export type Move = {
	Id: string, Damage: number, Startup: number, Cooldown: number,
	HitboxSize: Vector3, HitboxOffset: number, Knockback: number, Stun: number,
}

local MOVES: { [string]: Move } = {
	Jab = { Id = "Jab", Damage = 6, Startup = 0.12, Cooldown = 0.35, HitboxSize = Vector3.new(5, 5, 5), HitboxOffset = 3, Knockback = 8, Stun = 0.25 },
	Uppercut = { Id = "Uppercut", Damage = 14, Startup = 0.3, Cooldown = 4, HitboxSize = Vector3.new(6, 7, 6), HitboxOffset = 3.5, Knockback = 45, Stun = 0.6 },
}
local MAX_STUN_CHAIN = 1.5 -- seconds; after this, the target gets a free escape window

local UseMove = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("UseMove") :: RemoteEvent
local PlayVFX = ReplicatedStorage.Remotes:WaitForChild("PlayVFX") :: UnreliableRemoteEvent

local nextReady: { [Player]: { [string]: number } } = {}
local busyUntil: { [Player]: number } = {}

local function rootAndHum(model: Model?): (BasePart?, Humanoid?)
	if not model then
		return nil, nil
	end
	return model:FindFirstChild("HumanoidRootPart") :: BasePart?, model:FindFirstChildOfClass("Humanoid")
end

local function applyStun(hum: Humanoid, seconds: number)
	local now = os.clock()
	local chainStart = (hum:GetAttribute("StunChainStart") :: number?) or now
	if now - chainStart > MAX_STUN_CHAIN then
		hum:SetAttribute("StunImmuneUntil", now + 1) -- escape window
		hum:SetAttribute("StunChainStart", nil)
		return
	end
	if ((hum:GetAttribute("StunImmuneUntil") :: number?) or 0) > now then
		return
	end
	hum:SetAttribute("StunChainStart", chainStart)
	hum:SetAttribute("StunnedUntil", math.max((hum:GetAttribute("StunnedUntil") :: number?) or 0, now + seconds))
end

UseMove.OnServerEvent:Connect(function(player: Player, rawId: unknown)
	if typeof(rawId) ~= "string" then
		return
	end
	local move = MOVES[rawId :: string]
	if not move then
		return
	end
	-- ownership: if moves are unlockable, check the profile here
	local now = os.clock()
	local root, hum = rootAndHum(player.Character)
	if not root or not hum or hum.Health <= 0 then
		return
	end
	if ((hum:GetAttribute("StunnedUntil") :: number?) or 0) > now or (busyUntil[player] or 0) > now then
		return
	end
	local ready = nextReady[player] or {}
	nextReady[player] = ready
	if (ready[move.Id] or 0) > now then
		return
	end
	ready[move.Id] = now + move.Cooldown
	busyUntil[player] = now + move.Startup + 0.05

	task.wait(move.Startup)
	root, hum = rootAndHum(player.Character)
	if not root or not hum or hum.Health <= 0 then
		return
	end
	local cf = root.CFrame * CFrame.new(0, 0, -move.HitboxOffset)
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { player.Character :: Model }
	local hitModels: { [Model]: boolean } = {}
	for _, part in workspace:GetPartBoundsInBox(cf, move.HitboxSize, params) do
		local model = part:FindFirstAncestorOfClass("Model")
		if model and not hitModels[model] then
			local tRoot, tHum = rootAndHum(model)
			if tRoot and tHum and tHum.Health > 0 then
				hitModels[model] = true
				tHum:TakeDamage(move.Damage)
				applyStun(tHum, move.Stun)
				tRoot:ApplyImpulse(root.CFrame.LookVector * move.Knockback * tRoot.AssemblyMass)
				PlayVFX:FireAllClients("HitSpark", tRoot.CFrame, 1)
			end
		end
	end
end)

Players.PlayerRemoving:Connect(function(p)
	nextReady[p] = nil
	busyUntil[p] = nil
end)
```

Knockback with `ApplyImpulse` on another player's character only works reliably if the server owns that assembly at that moment, because clients simulate their own characters; many battlegrounds games briefly set the target into a ragdoll/physics state on the server or tell the target's client to apply the velocity. Test both with two clients.

## Code: horror monster state machine (server, throttled)

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Horror/Monster.luau
local Players = game:GetService("Players")
local PathfindingService = game:GetService("PathfindingService")

type State = "Patrol" | "Investigate" | "Chase"

return function(monster: Model, patrolPoints: { Vector3 })
	local hum = monster:FindFirstChildOfClass("Humanoid") :: Humanoid
	local root = monster:FindFirstChild("HumanoidRootPart") :: BasePart
	local state: State = "Patrol"
	local target: Player? = nil
	local noiseAt: Vector3? = nil
	local patrolIndex = 1
	local SIGHT, LOSE = 60, 90

	local function canSee(player: Player): boolean
		if player:GetAttribute("Hidden") == true then
			return false
		end
		local pRoot = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not pRoot or (pRoot.Position - root.Position).Magnitude > SIGHT then
			return false
		end
		local params = RaycastParams.new()
		params.FilterDescendantsInstances = { monster }
		local hit = workspace:Raycast(root.Position, pRoot.Position - root.Position, params)
		return hit ~= nil and hit.Instance:IsDescendantOf(player.Character :: Model)
	end

	local function moveTo(pos: Vector3)
		local path = PathfindingService:CreatePath({ AgentRadius = 2.5, AgentHeight = 6 })
		local ok = pcall(function()
			path:ComputeAsync(root.Position, pos)
		end)
		if ok and path.Status == Enum.PathStatus.Success then
			local wps = path:GetWaypoints()
			local step = wps[math.min(3, #wps)] -- head for a near waypoint; recompute next tick
			hum:MoveTo(step.Position)
		else
			hum:MoveTo(pos)
		end
	end

	-- Public hook: call from server-side noise sources (doors, dropped items).
	monster:SetAttribute("Active", true)
	local noise = Instance.new("BindableEvent")
	noise.Name = "Noise"
	noise.Parent = monster
	noise.Event:Connect(function(pos: Vector3)
		if state ~= "Chase" then
			state, noiseAt = "Investigate", pos
		end
	end)

	while monster.Parent and hum.Health > 0 do
		-- 1. look for players (cheap checks a few times a second, not every frame)
		if state ~= "Chase" then
			for _, p in Players:GetPlayers() do
				if canSee(p) then
					state, target = "Chase", p
					monster:SetAttribute("Hunting", true) -- clients fade in heartbeat audio
					break
				end
			end
		end
		-- 2. act
		if state == "Chase" and target then
			local tRoot = target.Character and target.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
			if not tRoot or target:GetAttribute("Hidden") == true or (tRoot.Position - root.Position).Magnitude > LOSE then
				state, target = "Patrol", nil
				monster:SetAttribute("Hunting", false)
			else
				hum.WalkSpeed = 20
				moveTo(tRoot.Position)
			end
		elseif state == "Investigate" and noiseAt then
			hum.WalkSpeed = 12
			moveTo(noiseAt)
			if (root.Position - noiseAt).Magnitude < 6 then
				state, noiseAt = "Patrol", nil
			end
		else
			hum.WalkSpeed = 8
			local goal = patrolPoints[patrolIndex]
			moveTo(goal)
			if (root.Position - goal).Magnitude < 6 then
				patrolIndex = patrolIndex % #patrolPoints + 1
			end
		end
		task.wait(if state == "Chase" then 0.25 else 0.6)
	end
end
```

`Hidden` is set by the server when a player enters a hiding spot (server `ProximityPrompt`), never by the client. Damage on catch is a server distance check, then the client gets a "caught" event for the jumpscare ([[Animation and VFX in Roblox]], [[NPCs, Pathfinding and AI Behaviour]]).

## Code: non-text social quick actions (roleplay)

Players who can't text chat still need to say "follow me", "wave", "sit here". A fixed list of actions, validated on the server, played as emotes and short icons over heads.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Social/QuickActions.server.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ACTIONS: { [string]: { anim: string, icon: string, cooldown: number } } = {
	Wave = { anim = "rbxassetid://0", icon = "rbxassetid://0", cooldown = 2 },
	FollowMe = { anim = "rbxassetid://0", icon = "rbxassetid://0", cooldown = 3 },
	ThumbsUp = { anim = "rbxassetid://0", icon = "rbxassetid://0", cooldown = 2 },
	Help = { anim = "rbxassetid://0", icon = "rbxassetid://0", cooldown = 5 },
}

local remote = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("QuickAction") :: RemoteEvent
local show = ReplicatedStorage.Remotes:WaitForChild("ShowQuickAction") :: UnreliableRemoteEvent
local last: { [Player]: { [string]: number } } = {}

remote.OnServerEvent:Connect(function(player: Player, rawName: unknown)
	if typeof(rawName) ~= "string" then
		return
	end
	local def = ACTIONS[rawName :: string]
	if not def then
		return
	end
	local now = os.clock()
	local mine = last[player] or {}
	last[player] = mine
	if (mine[rawName :: string] or 0) + def.cooldown > now then
		return
	end
	mine[rawName :: string] = now
	-- Clients play the emote on that character and show the icon bubble for 3 s.
	show:FireAllClients(player.UserId, rawName)
end)

game:GetService("Players").PlayerRemoving:Connect(function(p)
	last[p] = nil
end)
```

RDC 2026 announced **pre-set Quick Words** (late 2026): policy-reviewed preset chat words for coordinating play across age groups (checked 2026-12-01). When available, prefer the platform feature for words and keep your quick actions for gestures and game-specific signals.

## Second worked example: a "Hot Potato" minigame module

Plugs into the round manager above. Shows the module contract, server-only state and guaranteed cleanup.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Minigames/HotPotato.luau
local Players = game:GetService("Players")
local ServerStorage = game:GetService("ServerStorage")

local HotPotato = { name = "Hot Potato", duration = 60 }

local map: Model? = nil
local alive: { [Player]: boolean } = {}
local holder: Player? = nil
local loopThread: thread? = nil
local PASS_RANGE = 6
local FUSE = 12

local function aliveList(): { Player }
	local out = {}
	for p in alive do
		if p.Parent == Players then
			table.insert(out, p)
		end
	end
	return out
end

local function giveTo(p: Player)
	if holder then
		holder:SetAttribute("HasPotato", false)
	end
	holder = p
	p:SetAttribute("HasPotato", true)
	p:SetAttribute("PotatoPassedAt", os.clock())
end

function HotPotato.setup(players: { Player })
	map = (ServerStorage.Maps:FindFirstChild("PotatoArena") :: Model):Clone()
	;(map :: Model).Parent = workspace
	local spawns = (map :: Model):FindFirstChild("Spawns") :: Folder
	for i, p in players do
		alive[p] = true
		local spawn = spawns:GetChildren()[(i - 1) % #spawns:GetChildren() + 1] :: BasePart
		if p.Character then
			p.Character:PivotTo(spawn.CFrame + Vector3.new(0, 3, 0))
		end
	end
	giveTo(players[math.random(1, #players)])

	-- Pass when close: the server checks both are alive and near each other.
	loopThread = task.spawn(function()
		local fuseEnds = os.clock() + FUSE
		while map and #aliveList() > 1 do
			task.wait(0.1)
			local h = holder
			local hRoot = h and h.Character and h.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
			if h and hRoot and os.clock() - ((h:GetAttribute("PotatoPassedAt") :: number?) or 0) > 0.5 then
				for _, other in aliveList() do
					local oRoot = other ~= h and other.Character and other.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
					if oRoot and (oRoot.Position - hRoot.Position).Magnitude < PASS_RANGE then
						giveTo(other)
						break
					end
				end
			end
			if os.clock() >= fuseEnds and holder then
				alive[holder] = nil -- boom: holder is out
				holder:SetAttribute("HasPotato", false)
				local rest = aliveList()
				if #rest > 0 then
					giveTo(rest[math.random(1, #rest)])
				end
				fuseEnds = os.clock() + FUSE
			end
		end
	end)
end

function HotPotato.getWinners(): { Player }
	local rest = aliveList()
	return if #rest <= 2 then rest else {} -- last one or two standing win
end

function HotPotato.cleanup()
	if loopThread and coroutine.status(loopThread) ~= "dead" then
		task.cancel(loopThread)
	end
	loopThread = nil
	for p in alive do
		p:SetAttribute("HasPotato", nil)
		p:SetAttribute("PotatoPassedAt", nil)
	end
	table.clear(alive)
	holder = nil
	if map then
		map:Destroy()
		map = nil
	end
end

return HotPotato
```

`loopThread` is kept so `cleanup` can stop it with `task.cancel` even if the round manager times out first. For minigames with many connections and instances, use a Janitor/Trove-style cleaner ([[Frameworks and Libraries]]). A potato holder who leaves the server is dropped by `aliveList()`; the next fuse tick passes the potato on.

## Common AI mistakes
- **Client-side hit detection** in battlegrounds ("if the client's hitbox touched, deal damage").
- **Monster `ComputeAsync` every frame for every player** — throttle and compute toward the current target only.
- **Pure black horror lighting** that is unreadable on phones.
- **Roleplay features built on text chat** (custom sign text, name tags typed by players) without `TextService` filtering — or at all, when many players can't chat.
- **Minigames without a hard timeout or cleanup** — one bug soft-locks the server.
- **Paid characters stronger than free ones** at launch.
- **Leaving `Hidden`, `Stunned` or `HasPotato` flags settable by the client** — the server owns state attributes.

## Checklist
- [ ] Combat, rewards, round results and ownership decided on the server
- [ ] Every round has a hard timeout and guaranteed cleanup
- [ ] Social features work without text chat (emotes, quick actions, invites)
- [ ] No custom unfiltered text; TextService filtering for anything players type that others see
- [ ] Maturity questionnaire matches the content (horror especially)
- [ ] Paid items don't give PvP or minigame power that ruins fairness
- [ ] Phone controls tested for combat and minigames
- [ ] Free models audited for hidden scripts (roleplay builds especially)
- [ ] Analytics funnel on the first session ([[Analytics, Live Ops and Events]])

## Pitfalls

| Pitfall | Genre | Fix |
|---|---|---|
| Client-side hit detection | Battlegrounds | Server validation, rate limits ([[Combat, Hitboxes and Server Authority]]) |
| Monster AI per frame per player | Horror | Throttled state machine, few path computations |
| Unreadable darkness on phones | Horror | Test brightness on a phone; use fog and contrast, not pure black |
| Text-based social design | Roleplay | Non-text tools; chat bands limit who can talk |
| Romance/dating features | Roleplay | Not allowed — don't build |
| Soft-locked rounds | Party | Timeout + `pcall` + cleanup |
| Paid power in PvP | Battlegrounds/party | Cosmetics and convenience only |
| Same winner every round | Party | Mix skill, luck and team minigames |

## FAQ

**Are horror games allowed for young players?**
Depends on intensity. The maturity questionnaire sets the label; Roblox Kids (5–8) sees only Minimal/Mild, Select (9–15) up to Moderate. Gore or intense content can push you to a higher label and a smaller audience.

**How do I make roleplay social when players can't chat?**
Emotes, quick actions, pointing, house invites, shared activities and friend-based joining. Design every social feature so it works without typing.

**How do I stop exploiters in a battlegrounds game?**
Never let the client decide hits. The client says "I used move X facing Y"; the server checks cooldowns, distance and the hitbox at server time. Detect, log and ban repeat offenders ([[Client-Server Architecture and Remote Security]]).

**How many minigames do I need at launch?**
8–12 feels varied; 5 is the bare minimum. Then add one every 1–2 weeks.

**Can a finite horror game rank well?**
Yes. Roblox's discovery FAQ says finite/story games aren't penalised for lower long-term retention ([[Discovery and the Algorithm]]). Make the first session excellent and add chapters.

**What sells best in roleplay?**
Houses and vehicles as game passes. Keep basic expression free.

**Should I make a ranked mode for my fighting game?**
Only after casual play is fun and balanced. Ranked amplifies balance problems.

**How big should servers be?**
Roleplay: large (the town should feel alive, test performance). Battlegrounds: medium (fights everywhere, not chaos). Party: 8–20. Horror: small groups of friends (4–8) per run.

**How do I stop stun-lock in a fighting game?**
Cap a stun chain (e.g. 1.5 s), then give the target a short stun-immunity window or a burst/escape move — enforced on the server (see the move code).

**Does my horror game need a reduced-flash option?**
It's strongly recommended: flashing and sudden full-screen effects can affect photosensitive players. Keep the sound and fade; skip the strobe.

## Unverified / changes fast
- Pre-set Quick Words (RDC 2026, late 2026) — rollout and developer controls **unverified**.
- Roblox said in May 2026 it will move to the IARC content-rating framework; how the maturity questionnaire maps to IARC ratings is **unverified** (details "to come").
- Price bands are community practice, not Roblox guidance.
- Example games' current features and player counts change monthly.
- Exact 2026 chat-band behaviour and Quick Words / quick chat features — check [[Monetisation Policy, Safety and Age Rules]] and the DevForum.
- Server size recommendations are rules of thumb — test on phones.

## Real-world references
- [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] — survival/horror co-op teardowns
- [[Combat, Hitboxes and Server Authority]] — server-validated melee and hitscan
- [[Trending Genres and Top Games 2025-2026]] — Oct–Nov 2026 charts (MM2, Brookhaven, RIVALS, ragdoll games)
- [[Admin, Moderation and Reporting Tools]] — moderation for social games
- Games to study: Doors, Piggy, Brookhaven RP, Bloxburg, The Strongest Battlegrounds, Jujutsu Shenanigans, Epic Minigames, Murder Mystery 2, Dress to Impress.

## Sources
- https://create.roblox.com/docs/production/publishing/kids-and-select — content ratings per audience tier (Kids: Minimal/Mild; Select: up to Moderate) (checked 2026-11)
- Chat bands, maturity labels, policy: [[Monetisation Policy, Safety and Age Rules]] (its own sources, checked 2026-11-28)
- Chart data: [[Trending Genres and Top Games 2025-2026]] (its own sources, checked 2026-11-28)
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — pre-set Quick Words, NPC Dynamic Behavior (checked 2026-12-01)
- https://devforum.roblox.com/t/new-publishing-requirements-evaluation-process-for-games/4573166 — IARC transition mentioned, publishing tiers (checked 2026-12-01)
- https://create.roblox.com/docs/reference/engine/classes/WorldRoot — `GetPartBoundsInBox`, `OverlapParams` (general knowledge; re-check)

## Related
- [[Roblox Development MOC]]
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]
- [[Making a Roblox Trend Game Fast]]
- [[Combat, Hitboxes and Server Authority]]
- [[NPCs, Pathfinding and AI Behaviour]]
- [[Avatars, Character Customisation and Layered Clothing]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- [[Animation and VFX in Roblox]]
- [[Common Roblox Exploits and How to Stop Them]]
- [[Places, Teleports and Server Management]]
- [[Frameworks and Libraries]]
