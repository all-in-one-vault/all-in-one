---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, beginner, studio, publishing, obby]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "A true-beginner path from zero to a public Roblox game in one weekend using only Roblox Studio: install, templates, parts, a first strict-Luau script, coins and leaderstats, a kill-brick obby with checkpoints, testing, publishing under the May 2026 audience rules, and getting the first 100 players."
use-when: ["you have never made a Roblox game and want one finished this weekend", "teaching a child or friend Roblox Studio from scratch", "you published a game but nobody under 16 can find it", "you want a minimal obby with coins, checkpoints and saving as a first project", "an AI assistant needs a beginner-safe order of steps for Roblox Studio"]
stack: [roblox, luau]
level: beginner
---

# Your First Roblox Game in a Weekend

> [!summary] TL;DR
> - Build a **short obby** (obstacle course) first: parts, kill bricks, checkpoints, coins and a leaderboard. It teaches 80% of Studio in two days and is small enough to finish.
> - Everything that matters runs in **server Scripts** in `ServerScriptService`. Touches are detected on the server, so this first game needs **no RemoteEvents at all** — nothing for exploiters to abuse.
> - Since **19 May 2026** a new game is first only visible to **age-checked 16+ players**. Reaching all ages (Roblox Kids 5–8 and Select 9–15) needs ID verification, 2-Step Verification, Roblox Plus/Premium (2+ months) **or** a refundable 1,000 Robux per-game fee, and passing an evaluation of **100 unique plays from highly engaged, age-checked players within 60 days**.
> - Before you press Publish: custom icon (512 × 512), at least one 1920 × 1080 thumbnail, a clear title and description, and the maturity questionnaire filled in.
> - Your first 100 players come from friends, a Roblox community (group), short clips and a tiny Ads Manager test — not from the algorithm. Retention decides what happens after that.

## Use this note when
- You have never opened Roblox Studio, or opened it and got lost.
- You want a "finished" game, not a half-built dream project.
- You want the shortest safe route from empty baseplate to public game page.
- Read instead: [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] once you want a real simulator with modules, data and remotes; [[Learning Resources]] for a 12-week path; [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] to turn this obby into a proper obby game.

## The weekend plan

| When | Goal | Done when |
|---|---|---|
| Saturday morning | Install, tour Studio, pick a template | You can move, scale and colour parts and press Play |
| Saturday afternoon | Build 10 obby stages | You can jump start to finish |
| Saturday evening | Kill bricks, checkpoints, first script | Falling sends you to your last checkpoint |
| Sunday morning | Coins, leaderstats, saving | Coins show on the leaderboard and survive a rejoin |
| Sunday afternoon | Test on phone size, fix, polish | A friend finishes it without asking you anything |
| Sunday evening | Icon, thumbnail, publish, share | The game page is live and you have a link |

Rule for the weekend: **no new features after Sunday lunch.** Only fixes and polish.

## Step 1 — Install Studio and learn five windows

1. Go to **create.roblox.com**, sign in, and download **Roblox Studio** (Windows or macOS). It is free.
2. Turn on **2-Step Verification** on your account now; you will need it later to publish to all ages.
3. Open Studio → **New** → pick a template. For this note pick **Baseplate** (an empty flat world) or the obby-style template if your Studio version offers one. Template names change between Studio versions, so don't worry if the list looks different.

The five windows you need (open them from the **View** tab / window menu if they are missing):

| Window | What it is for |
|---|---|
| **Explorer** | Tree of everything in the game: `Workspace` (the 3D world), `ServerScriptService` (server code), `StarterGui` (UI), `ReplicatedStorage` (shared things) |
| **Properties** | Settings of whatever you select: size, colour, material, `Anchored`, `CanCollide` |
| **Toolbox** | Free models, images, audio from the Creator Store. Use with care (see Pitfalls) |
| **Output** | Errors and `print` messages. Keep it open always |
| **Viewport** | The 3D view. Right mouse to look, WASD to fly, F to focus the selected part |

Studio also has an **Assistant** (AI helper) that can write scripts and build things from prompts. It is useful, but read what it writes — you still need to know what server and client mean ([[Studio Workflow, Tooling and Testing]]).

## Step 2 — Parts: the building blocks

- **Home → Part** inserts a block. Use **Move (Ctrl+2)**, **Scale (Ctrl+3)** and **Rotate (Ctrl+4)**. Hold Shift/Ctrl for finer snapping or set **Snap** to 1 stud in the Model tab.
- Set every obby part to **`Anchored = true`**. An unanchored part falls or gets pushed around — the classic first bug.
- Colour and material in Properties. Pick a small palette, for example `#4CAF50` for safe platforms, `#F44336` for danger, `#FFC107` for coins. Consistent colours teach players what is safe without text.
- Group parts of one stage into a **Model** (select, Ctrl+G) and name it `Stage01`, `Stage02`… Names matter later.

### Obby stage ideas that work for beginners
1. Straight jumps with gaps that grow (2 → 4 → 6 studs).
2. Thin beams (1 stud wide).
3. Red "lava" floor with stepping stones.
4. A moving platform (use a `PrismaticConstraint` later; skip on day one).
5. A wall jump or truss climb.
6. A spinning bar (`HingeConstraint` with a motor — or just a rotating part from a script).
7. A "fake" platform with `CanCollide = false` (use sparingly; players hate unfair tricks).
8. A long jump onto a big finish pad with confetti.

Default character jump is about 7.2 studs high with default settings; test every gap yourself instead of trusting numbers.

## Step 3 — Server, client and your first script

- A **Script** in `ServerScriptService` runs on Roblox's server. Players can't change it. Put all rules here: who gets coins, who dies, where you respawn.
- A **LocalScript** runs on each player's device. It is for UI, camera and input. Exploiters can change anything on their own device, so a LocalScript must never decide rewards ([[Client-Server Architecture and Remote Security]]).
- A **ModuleScript** is shared code other scripts `require`.

Put `--!strict` at the top of every script. It turns on Luau's type checker, which catches typos and nil mistakes before you press Play ([[Luau Strict Typing and the New Type Solver]]).

Use **tags** to mark parts instead of putting a script inside every part: select a part → Properties → **Tags** → add `KillBrick` or `Coin`. One server script then handles every tagged part, which is faster and easier to fix.

## Step 4 — The whole game in one server script

Create a **Script** in `ServerScriptService` named `ObbyServer`. It does four jobs:
1. Makes a `leaderstats` folder so Coins and Stage show on the player list.
2. Kills players who touch a `KillBrick`.
3. Saves the highest checkpoint reached and respawns players there.
4. Gives a coin when a player touches a `Coin`, then hides the coin for 10 seconds — **for that player's count only once per respawn of the coin**.

Set up the map first:
- Tag lava/danger parts `KillBrick`.
- Put checkpoint pads in a folder `Workspace.Checkpoints`, named `1`, `2`, `3`… in order. Each is an anchored part.
- Tag coin parts `Coin` (a small yellow cylinder, `CanCollide = false`).
- Under Game Settings → Security, turn on **Enable Studio Access to API Services** so DataStores work in Studio testing (the game must be published once first — you can publish privately).

Not run — check before use.

```lua
--!strict
-- ServerScriptService/ObbyServer (Script)
-- Server-authoritative obby: kill bricks, checkpoints, coins, saving.
-- No RemoteEvents are used: every touch is detected and judged on the server.

local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local DataStoreService = game:GetService("DataStoreService")

local store = DataStoreService:GetDataStore("ObbyProgress_v1")
local checkpoints = workspace:WaitForChild("Checkpoints") :: Folder

local COIN_VALUE = 1
local COIN_RESPAWN_SECONDS = 10
local SAVE_RETRIES = 3

type Progress = { stage: number, coins: number }

local loaded: { [Player]: boolean } = {}

-- Helpers ------------------------------------------------------------------

local function getPlayerFromPart(hit: BasePart): (Player?, Humanoid?)
	local model = hit:FindFirstAncestorOfClass("Model")
	if not model then
		return nil, nil
	end
	local humanoid = model:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return nil, nil
	end
	return Players:GetPlayerFromCharacter(model), humanoid
end

local function getStat(player: Player, name: string): IntValue?
	local stats = player:FindFirstChild("leaderstats")
	local value = if stats then stats:FindFirstChild(name) else nil
	if value and value:IsA("IntValue") then
		return value
	end
	return nil
end

local function sanitise(raw: unknown): Progress
	-- Never trust stored data blindly either: old versions or bugs can save junk.
	local result: Progress = { stage = 1, coins = 0 }
	if typeof(raw) == "table" then
		local t = raw :: { [string]: unknown }
		if typeof(t.stage) == "number" then
			result.stage = math.clamp(math.floor(t.stage :: number), 1, #checkpoints:GetChildren())
		end
		if typeof(t.coins) == "number" then
			result.coins = math.max(0, math.floor(t.coins :: number))
		end
	end
	return result
end

local function load(player: Player): Progress?
	for attempt = 1, SAVE_RETRIES do
		local ok, result = pcall(function()
			return store:GetAsync(tostring(player.UserId))
		end)
		if ok then
			return sanitise(result)
		end
		warn(`Load failed for {player.UserId} (attempt {attempt}): {result}`)
		task.wait(2 ^ attempt)
	end
	return nil
end

local function save(player: Player)
	if not loaded[player] then
		return -- never overwrite good data with defaults after a failed load
	end
	local stage = getStat(player, "Stage")
	local coins = getStat(player, "Coins")
	if not stage or not coins then
		return
	end
	local data: Progress = { stage = stage.Value, coins = coins.Value }
	for attempt = 1, SAVE_RETRIES do
		local ok, err = pcall(function()
			store:UpdateAsync(tostring(player.UserId), function()
				return data
			end)
		end)
		if ok then
			return
		end
		warn(`Save failed for {player.UserId} (attempt {attempt}): {err}`)
		task.wait(2 ^ attempt)
	end
end

local function spawnAtCheckpoint(player: Player, character: Model)
	local stage = getStat(player, "Stage")
	local pad = if stage then checkpoints:FindFirstChild(tostring(stage.Value)) else nil
	if pad and pad:IsA("BasePart") then
		-- Wait one frame so the default spawn finishes first.
		task.defer(function()
			character:PivotTo(pad.CFrame + Vector3.new(0, 4, 0))
		end)
	end
end

-- Players ------------------------------------------------------------------

local function onPlayerAdded(player: Player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"

	local stage = Instance.new("IntValue")
	stage.Name = "Stage"
	stage.Value = 1
	stage.Parent = leaderstats

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = 0
	coins.Parent = leaderstats

	leaderstats.Parent = player

	local progress = load(player)
	if progress then
		stage.Value = progress.stage
		coins.Value = progress.coins
		loaded[player] = true
	else
		warn(`Could not load {player.Name}; progress will not save this session.`)
	end

	player.CharacterAdded:Connect(function(character)
		spawnAtCheckpoint(player, character)
	end)
	if player.Character then
		spawnAtCheckpoint(player, player.Character)
	end
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

Players.PlayerRemoving:Connect(function(player)
	save(player)
	loaded[player] = nil
end)

game:BindToClose(function()
	for _, player in Players:GetPlayers() do
		task.spawn(save, player)
	end
	task.wait(3)
end)

-- Kill bricks --------------------------------------------------------------

local function setupKillBrick(instance: Instance)
	if not instance:IsA("BasePart") then
		return
	end
	local part = instance :: BasePart
	part.Touched:Connect(function(hit)
		local _, humanoid = getPlayerFromPart(hit)
		if humanoid then
			humanoid.Health = 0
		end
	end)
end

-- Checkpoints --------------------------------------------------------------

for _, pad in checkpoints:GetChildren() do
	local index = tonumber(pad.Name)
	if pad:IsA("BasePart") and index then
		pad.Touched:Connect(function(hit)
			local player = getPlayerFromPart(hit)
			local stage = if player then getStat(player, "Stage") else nil
			-- Only move forward by exactly one stage: stops skipping by
			-- touching a far checkpoint through a wall or with a flung part.
			if stage and index == stage.Value + 1 then
				stage.Value = index
			end
		end)
	end
end

-- Coins --------------------------------------------------------------------

local function setupCoin(instance: Instance)
	if not instance:IsA("BasePart") then
		return
	end
	local coin = instance :: BasePart
	local available = true
	coin.Touched:Connect(function(hit)
		if not available then
			return
		end
		local player = getPlayerFromPart(hit)
		local coins = if player then getStat(player, "Coins") else nil
		if not coins then
			return
		end
		available = false
		coins.Value += COIN_VALUE
		coin.Transparency = 1
		coin.CanTouch = false
		task.delay(COIN_RESPAWN_SECONDS, function()
			coin.Transparency = 0
			coin.CanTouch = true
			available = true
		end)
	end)
end

for _, part in CollectionService:GetTagged("KillBrick") do
	setupKillBrick(part)
end
CollectionService:GetInstanceAddedSignal("KillBrick"):Connect(setupKillBrick)

for _, part in CollectionService:GetTagged("Coin") do
	setupCoin(part)
end
CollectionService:GetInstanceAddedSignal("Coin"):Connect(setupCoin)
```

What this teaches you:
- **Tags + one script** instead of 200 copied scripts.
- **Server decides everything.** A cheater can teleport, but the checkpoint rule only accepts the next stage, and coins are counted on the server.
- **Saving safely:** `pcall` around every DataStore call, retries with growing waits, no save if the load failed, and `BindToClose` so shutdowns save. For a bigger game, move to ProfileStore ([[DataStores, Session Locking and ProfileStore]]).
- **`task.delay` / `task.defer` / `task.spawn`**, never the old `wait`/`delay`/`spawn` ([[Luau Language Essentials]]).

## Step 5 — Make it feel good (one hour)

Small touches that new players notice:
- A **start pad** with a big sign: "Reach the top! 10 stages."
- A **stage number** on each checkpoint (a `SurfaceGui` with a `TextLabel`).
- A **sound** when you get a coin and a different one on checkpoint (Creator Store audio that is free to use; see [[Audio and Sound Design on Roblox]]).
- A **finish pad** with particles and a badge (Creator Hub → your game → Badges; creating badges may cost Robux beyond a free daily allowance — check the current rule in Creator Hub).
- Lighting: open **Lighting** and try `Atmosphere` and a `Sky` ([[Building, Terrain and Lighting Workflow]]).

Do **not** add a shop, pets or trading this weekend. Juice and clarity beat features ([[Game Feel and Juice]]).

## Step 6 — Test like a player

| Test | How | Looking for |
|---|---|---|
| Solo play | **Play (F5)** | Can you finish? Do kill bricks and checkpoints work? |
| Server vs client view | During Play, switch **Current: Client / Server** | Coins change on the server, not just your screen |
| Multiplayer | **Test → Clients and Servers → 2 players → Start** | Two players can't steal each other's checkpoint; coins respawn properly |
| Phone | **Device emulator** (Test tab) at a small phone size | Buttons reachable with thumbs, text readable, jumps fair on touch |
| Fresh player | Watch a friend play without talking | Where they get stuck or confused — fix that first |
| Output | Read the Output window after each test | No red errors |

Most Roblox players are on phones ([[Performance, Streaming and Mobile]]). If a jump is only possible with a keyboard, redesign it.

## Step 7 — The game page

Do these in Creator Hub (create.roblox.com → Creations → your game) before going public. Details in [[Thumbnails, Icons and the Game Page]].

| Item | Minimum for a first game |
|---|---|
| Name | Says what it is: "Lava Tower Obby", not "My Game 1" |
| Description | Two lines: what you do, how many stages, then "Updated 2026-11-29" |
| Icon | 512 × 512, one big readable subject, check it at ~150 × 150 |
| Thumbnails | At least one 16:9 image, 1920 × 1080, real gameplay. Two to five lets Roblox personalise which one each player sees |
| Genre | Obby & Platformer (or nearest) |
| Maturity questionnaire | Fill it honestly; a simple obby should land on Minimal |
| Devices | Phone, tablet, computer, console as tested |
| Server size | 10–20 for an obby so it feels alive but not crowded |

## Step 8 — Publishing and who can see your game (2026 rules)

**File → Publish to Roblox** uploads the place. A published game starts **private**. To make it public: Creator Hub → your game → set it **Public** (the exact menu is in the game's settings / Publish Settings → Manage Audience).

Since **19 May 2026** the audience depends on what your account has done:

| Audience | Creator needs | Game needs |
|---|---|---|
| Just you / private testing | Nothing | Nothing |
| **16+ and Trusted Friends** (age-checked users 16+) | Age check (facial age estimation or ID), account in good standing, account at least 2 days old | Content questionnaire (answering just one question gives "Content May Vary" and 16+ only) |
| **All ages** (Roblox Kids 5–8, Roblox Select 9–15) | Everything above **plus** ID-verified account (facial age estimation if under 18, government ID if 18+), **2-Step Verification**, and either an active Roblox Plus/Premium subscription for **2+ consecutive months** or a **one-time refundable fee of 1,000 Robux per game** | Full maturity questionnaire, content rated Minimal/Mild (Kids) or up to Moderate (Select), and pass **evaluation**: **100 unique plays from highly engaged, age-checked players within 60 days**, tracked hourly in Publish Settings → Manage Audience |

Key facts from the docs (checked 2026-11-28):
- The publishing fee is refunded **90 days** after the game becomes eligible (or 90 days after payment if it never does), unless the game is removed for severe violations.
- An **expired subscription does not unpublish** the game; the requirement only applies when publishing or updating for all ages.
- Studios with a timed launch can pay a refundable **50,000 Robux** expedited review fee — not something a first game needs.
- For a group-owned game, the **group owner** must meet the requirements.

What this means for you: a first game will usually launch to **16+ players only**. That is fine. Use that window to fix the game; the evaluation counts real engaged plays, so a good game earns its way to the younger audience. If you are under 16 yourself, read the current Creator Hub page carefully — the age-check rules for creators are still changing.

## Step 9 — Your first 100 players

The recommendation system needs some players to learn who likes your game ([[Discovery and the Algorithm]]). Get the first ones yourself:

1. **Friends and family** — send the game link; ask them to play to the end and tell you where they got stuck.
2. **A Roblox community (group)** — create one, own the game under it later if you plan a team ([[Building a Roblox Community - Groups, Discord and Update Cadence]]).
3. **Short video** — a 15-second clip of the hardest jump or a funny fall, posted on TikTok/YouTube Shorts with the game name visible ([[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]).
4. **Ads Manager test** — even a few ad credits on a "Plays" campaign gives you real strangers and funnel data. Ad-acquired players don't count toward recommendation signals, so ads can't hurt you.
5. **Update and repeat** — fix the stage where most players quit (Creator Hub analytics shows retention and session length).

Realistic expectations: most first games get tens to hundreds of visits. The goal of a first game is **finishing and learning**, not money. Your second and third games are where things start working.

## Worked example

**"Lava Tower Obby" built in one weekend by a beginner.**

Saturday:
- 09:00 Install Studio, Baseplate template, 2-Step Verification on.
- 10:00 Build a tower of 12 stages around a central pillar, every part anchored, palette safe `#4CAF50` / lava `#F44336` / coins `#FFC107`.
- 14:00 Add `Checkpoints` folder with pads `1`–`12`, tag 40 lava parts `KillBrick`, place 30 `Coin` parts on harder side paths (risk vs reward).
- 17:00 Paste `ObbyServer`, publish privately once, enable Studio API access, test. Bug found: the pad on stage 7 was named `07`, so `tonumber` worked but players skipped stage 6 → renamed to `7`. Second bug: a lava part was unanchored and fell — anchored it.

Sunday:
- 10:00 Two-player test: confirmed coins respawn for both, checkpoints don't jump ahead.
- 11:00 Phone emulator: stage 9 needed a precise jump that felt impossible on touch — widened the platform by 2 studs.
- 12:00 Stop adding features. Add stage number signs, sounds, a finish badge.
- 14:00 Friend test: friend quit on stage 4 (a 1-stud beam after a long jump). Made the beam 2 studs wide.
- 16:00 Icon: avatar mid-jump over glowing lava, tower behind. Two thumbnails: the tower from below, and a close-up of the lava jump. Description: "Climb 12 stages of lava parkour. Grab bonus coins on the risky side paths! Updated 2026-11-29."
- 17:00 Questionnaire done (Minimal), set Public → audience 16+ (creator age-checked). Shared to 6 friends and a community of 12 members.

Week after: 140 visits, average session 7 minutes, most players quit at stage 8. Stage 8 got a mid-checkpoint. That one fix is a better use of time than any new feature.

## Checklist
- [ ] Every obby part `Anchored = true`
- [ ] `--!strict` at the top of every script
- [ ] All rules in server `Script`s in `ServerScriptService`, none in LocalScripts
- [ ] Kill bricks and coins use tags and one script
- [ ] Checkpoints only advance one stage at a time
- [ ] DataStore calls in `pcall` with retries; no save after a failed load; `BindToClose`
- [ ] Tested with 2 players and on a phone-sized emulator
- [ ] No Toolbox model with scripts you haven't read
- [ ] Custom icon and at least one real-gameplay thumbnail
- [ ] Maturity questionnaire filled in honestly
- [ ] 2-Step Verification on the account
- [ ] Link shared with at least 10 real people who will tell you where they quit

## Pitfalls

| Mistake | Fix |
|---|---|
| Parts fall when you press Play | Set `Anchored = true` |
| Coins given in a LocalScript (exploiters give themselves millions) | Count coins only in a server Script |
| Free Toolbox model contains a hidden "backdoor" script | Search the Explorer for `Script` after inserting; delete scripts you didn't write; prefer verified creators |
| Script inside every lava part | Use one script and the `KillBrick` tag |
| `wait()` everywhere | Use `task.wait()` |
| DataStore errors in Studio | Publish once and enable "Studio Access to API Services" |
| Saving default data after a failed load wipes a player's progress | Track `loaded[player]` and skip saves if load failed |
| Checkpoint skipping by touching a far pad | Only accept `stage + 1` |
| Game is public but "nobody can find it" | Under the 2026 rules a new game reaches 16+ only until it passes evaluation; also check you uploaded a custom thumbnail |
| Spending the weekend on a shop and pets | Finish the obby first; monetise later with [[Pricing Robux Products and DevEx Maths]] |
| Copying a famous game's name or art | Use your own; misleading or copied art is moderated and hurts discovery |

## FAQ

**Do I need to know how to code?**
No, but you should read and understand the one script above. Change a number, press Play, see what happens. That loop is how everyone learns Luau.

**Is Roblox Studio free?**
Yes. Publishing to 16+ is free. Reaching all ages needs Roblox Plus/Premium for 2+ months or a refundable 1,000 Robux fee per game, plus ID verification and 2-Step Verification (as of 2026-11-28).

**Can I use the Studio AI Assistant to build it?**
Yes, for parts and scripts. Check that its scripts run on the server, use `--!strict` and `task.wait`, and never trust the client. The Assistant is a helper, not a replacement for understanding.

**How long until my game shows up in recommendations?**
Roblox starts using signals from the first session; there is no fixed waiting period. But with very few players there is little to learn from, so bring the first players yourself ([[Discovery and the Algorithm]]).

**Why can't my younger friends play it?**
New games are limited to age-checked 16+ players until the creator meets the all-ages requirements and the game passes evaluation. Friends can also be invited as Trusted Friends.

**Should my first game be a simulator or a tycoon instead?**
Only if you already know Studio. Those need data, economies and UI. An obby is the best first finished game; see [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] for the next step.

**Can I make money from my first game?**
Possibly a little (game passes like "skip stage" or a trail). Cashing out needs 30,000 earned Robux and a DevEx account; see [[Pricing Robux Products and DevEx Maths]]. Treat the first game as learning.

**What age do I have to be?**
Roblox accounts can make games, but age checks are now needed for chat, Team Create collaboration and publishing beyond private. DevEx (cash-out) needs you to be 13+. Read the current Creator Hub rules for your age.

**Where do I learn next?**
[[Learning Resources]] for courses and channels, then [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].

## Unverified / changes fast
- Template names and the exact location of the Publish/Manage Audience menus change with Studio updates.
- Default jump height (~7.2 studs) depends on `JumpPower`/`JumpHeight` settings — test instead of trusting.
- Badge creation cost/free allowance — **unverified** for late 2026.
- The highly-engaged-player threshold: the Kids and Select docs say **100 unique plays within 60 days** (checked 2026-11-28); another vault note cites a July 2026 recap lowering a threshold to 25. Check Manage Audience for your game's actual target.
- Plus/Premium naming: Roblox Plus launched 30 Apr 2026 and is replacing Premium; the docs still accept either for the all-ages requirement.
- Creator age-check rules for under-16 creators — changing; **unverified** in detail.

## Real-world references
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — the next, bigger project
- [[Studio Workflow, Tooling and Testing]] — Studio, Assistant, MCP, multiplayer testing
- [[DataStores, Session Locking and ProfileStore]] — saving properly
- [[Monetisation Policy, Safety and Age Rules]] — maturity labels and age bands
- Classic obbies worth playing for 20 minutes each to study stage pacing: Tower of Hell (random tower, no checkpoints, short rounds), Mega Easy Obby-style long obbies with many checkpoints, and "difficulty chart" obbies that colour stages by difficulty.

## Sources
- https://create.roblox.com/docs/production/publishing/kids-and-select — audience tiers, all-ages requirements, 100 plays in 60 days, fee refund rules, 50,000 Robux expedited review (checked 2026-11)
- https://devforum.roblox.com/t/new-publishing-requirements-evaluation-process-for-games/4573166 — 13 Apr 2026 announcement, 19 May 2026 start, 1,000 Robux fee added 11 May 2026 (checked 2026-11)
- https://create.roblox.com/docs/production/publishing/thumbnails — 16:9, 1920 × 1080, up to 10 thumbnails, personalisation with 2+ (checked 2026-11)
- https://create.roblox.com/docs/production/publishing/experience-icons — 512 × 512, shown down to ~150 × 150 (checked 2026-11)
- https://create.roblox.com/docs/production/promotion/ads-manager — 13+ with verified email, ad credits (checked 2026-11)
- https://devforum.roblox.com/t/introducing-roblox-plus/4567894 — Roblox Plus launch (search result, 2026-11)

## Related
- [[Roblox Development MOC]]
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]
- [[Thumbnails, Icons and the Game Page]]
- [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- [[Pricing Robux Products and DevEx Maths]]
- [[Learning Resources]]
- [[Client-Server Architecture and Remote Security]]
