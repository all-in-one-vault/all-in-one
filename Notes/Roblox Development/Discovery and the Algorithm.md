---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, discovery, analytics, marketing]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How Roblox recommends games in late 2026 (Home RFY optimising 28-day retention since 15 Jun 2026): the ranking signals, what doesn't matter, thumbnails/icons/titles, a launch plan for a new game, a metric-drop diagnosis table, ads and update cadence."
use-when: ["planning the launch of a new Roblox game", "a game's impressions or plays suddenly dropped", "designing thumbnails, icon, title and description", "deciding whether to run Roblox ads", "choosing what to improve first using analytics"]
stack: [roblox]
level: intermediate
---

# Discovery and the Algorithm

> [!summary] TL;DR
> - Most organic traffic comes from **Home → Recommended For You (RFY)**. Since **15 Jun 2026** it optimises for **28-day retention**, not short-term clicks.
> - Top signals (per-user averages of players arriving organically via RFY): **play-through rate**, **first-play bounce rate** (negative), **play days per user D1 / D2–7 / D8–28**, **playtime per user** (capped at 60 min/user/game/day). Then co-play days, qualified sessions, spend days, Robux per user.
> - A **custom thumbnail is required** for Home impressions; it must be accurate and distinct. Misleading art raises bounce and hurts you.
> - **Ads don't hurt RFY** — ad-acquired users are excluded from RFY signals. New games get signals from the first session; no 28-day wait.
> - Fix in this order: first-session bounce → play-through → D1 return → D2–7 / D8–28 habits → session length → monetisation.

## Use this note when
- You're about to launch, or traffic changed and you need to know why.
- You're making the game page (thumbnails, icon, title, description).
- Read instead: [[Analytics, Live Ops and Events]] for instrumenting the game; [[Roblox Audience and Virality]] for social/viral growth; [[Marketing an Indie Game]] for off-platform marketing.

## Surfaces
- **Home**: RFY (personalised), Continue Playing, Friends, Sponsored, curated sorts, Standout Games, Live Events.
- **Discover**: top charts and trending sorts (Top Playing Now, Top Trending, genre charts).
- **Search**: semantic ("food games") — titles and descriptions should say what the game *is*.
- **Game details page**, **experience notifications** (bring back lapsed players), and per RDC 2026: push notifications for async turn-based play, Play on the Web via Chrome link (late 2026).
- Off-platform: TikTok/YouTube clips, Roblox Group, friends joining friends (co-play).

## How RFY works
1. **Retrieval** picks candidate games for a user.
2. **Ranking** orders them.

Signals (per-user averages, only from players who arrived organically via RFY):

| Weight | Signal |
|---|---|
| Most important | **Play-through rate**, **first-play bounce rate** (negative), **play days per user D1 / D2–7 / D8–28**, **playtime per user** (capped at 60 min/user/game/day) |
| Important | Intentional co-play days, qualified play sessions, spend days, Robux spent per user |

- **15 Jun 2026** change: from 7-day proxies to a direct 28-day view; old "qualified play-through" split into play-through, session quality and spend signals. Roblox says eye-catching-thumbnail clicks were previously over-weighted.
- RDC 2026: ranking now optimises differently for **younger vs older player segments**.
- Because signals are **per-user averages**, a small game with great retention can outrank a big game with poor retention for the right users.

## What does NOT matter (Discovery FAQ)
- Genre tags (behaviour is learned; tags just set expectations), benchmark games, total game size (it's per-user averages), creation date.
- Finite/story games aren't penalised for lower long-term retention.
- **Ads don't hurt RFY**; ad-acquired users are excluded from RFY signals.

## Practical levers
- **Custom thumbnail is required** to get Home impressions (default thumbnails ineligible).
- Thumbnails/icons must be **accurate and distinct** — copycat art reduces discoverability and misleading art raises bounce rate. Re-using your older thumbnails is fine.
- First 60 seconds: clear goal, instant reward, no long loading → lowers bounce, raises play-through.
- Daily return hooks (timers, daily rewards, offline growth) drive D2–7 and D8–28 play days.
- Social features (invite, co-op, trading) drive co-play days.
- **New games**: signals start from the first session; no 28-day wait. Older games can re-enter retrieval with very few plays — the algorithm tests games daily.
- After an impressions jump, a temporary play-through dip is normal.
- Check **Analytics → Acquisition → Home Recommendations** dashboard; diagnose drops via play-through → play days → playtime → bounce.

## Game page checklist

| Element | Guidance |
|---|---|
| **Icon** | Square, at least 512 × 512, shown as small as ~150 × 150; one clear subject, distinct colours from rivals (specs confirmed in [[Thumbnails, Icons and the Game Page]]) |
| **Thumbnails** | 16:9, ideally 1920 × 1080, under 3 MB, up to 10 images/videos; activate 2–5 for Roblox's thumbnail personalisation; show real gameplay moments |
| **Title** | Says the fantasy/verb ("Grow a Garden", "Steal a Brainrot"); avoid keyword stuffing and fake "[UPDATE]" tags that don't match content |
| **Description** | First 2 lines = what you do and why it's fun; then update notes, codes, group link (on-platform) |
| **Maturity label** | Correct label from the questionnaire ([[Monetisation Policy, Safety and Age Rules]]) |
| **Genre** | Set accurately; it sets expectations but doesn't rank you |
| **Server size** | Social games: bigger servers make the world feel alive; competitive: smaller |

Thumbnail tips: big readable subject, the core verb visible (stealing, growing, fighting), avatars in action, high contrast. Roblox's built-in **thumbnail personalisation** (a multi-armed bandit, not a 50/50 A/B test) shows each player the thumbnail most likely to work for them and reports play-through and playtime per thumbnail; there is no official icon test (as of 2026-11-28). Full workflow in [[Thumbnails, Icons and the Game Page]].

## Launch plan for a new game

| Phase | What | Goal |
|---|---|---|
| 1. Private test | Up to **10 age-checked friends of similar age** can play before publishing (late 2026 feature) plus private servers | Find crashes, confusion in the first 5 minutes |
| 2. Soft launch | Publish publicly with custom thumbnail; small ad budget to get real users | Funnel data: where do players drop? ([[Analytics, Live Ops and Events]]) |
| 3. Fix loop | Daily fixes to bounce/onboarding for 1–2 weeks | Play-through and D1 up |
| 4. Content cadence | Weekly updates, first event, codes | D2–7 and D8–28 play days |
| 5. Scale | More ads only when retention holds; social clips | Growth that the algorithm sustains |

## Diagnosing a drop

| Metric dropped | Likely cause | First fix |
|---|---|---|
| Impressions | Retention signals fell; competition; thumbnail ineligible | Check thumbnail status; look at retention trend first |
| Play-through rate | Thumbnail/title mismatch; seasonal; impressions jumped to new audiences | Test new thumbnail; make art match gameplay |
| First-play bounce up | Load time, confusing start, crash on mobile | Profile load on phone; simplify first 60 s |
| D1 play days down | No reason to come back tomorrow | Daily reward, offline progress, unfinished goal |
| D8–28 down | Content runs out; economy inflation | Weekly content, prestige/rebirth layer, events |
| Playtime per user down | Session ends early; grind wall | Tune pacing; add mid-session goals |
| Spend days down | Shop hidden or offers poor | Better starter pack; contextual offers (ethically — [[Dark Patterns and Ethical Monetization]]) |

## Ads
- **Sponsored / Ads Manager** campaigns buy Home/search placements; ad-acquired players don't count toward RFY signals, so ads won't hurt you — but they only help long-term if the players you buy retain and bring friends.
- RDC 2026 Ads Manager recap mentioned ROAS reporting and incrementality measurement.
- Use ads at soft launch to get funnel data fast, then scale only when D1/D7 hold.

## Update cadence
- Top teams ship **weekly** live-ops updates (Grow a Garden's co-developer says weekly updates are their standard practice). Updates help only if they lift per-user retention/engagement relative to competitors.
- RDC 2026 stat: in Aug 2026, **28% of the top-100 games by hours were launched in the prior 90 days** — the charts turn over fast. See [[Trending Genres and Top Games 2025-2026]].
- Announce updates in-game (a "What's new" popup once per version) — off-platform links are not allowed in game.

## Metrics: definitions and benchmarks

The Creator Hub analytics docs define **Day 1 retention** as the percentage of new users who played again after their first session ended (on day 1); D7 and D30 measure whether new users keep returning. RFY uses its own *play days per user* windows (D1, D2–7, D8–28) — related but not identical to the dashboard's D1/D7/D30, so don't compare the numbers directly.

| Metric | Roblox median | Top 1% | Where |
|---|---|---|---|
| D1 retention | 10.3% | 22.2% | GameAnalytics, 500+ games, Aug 2025–Jul 2026 ([[Engagement Metrics and Benchmarks]]) |
| D7 retention | 1.6% | 9.1% | same |
| D30 retention | 0.5% | 4.7% | same |
| Session length | ~9.8 min median | — | same |
| Payer share | ~3.8% of players per year | — | same |

Small games: with 200 new users a day, D7 of 2% is 4 people — use **D2–7 any-return** and pooled weeks, and the Wilson interval method in [[Engagement Metrics and Benchmarks]].

### AnalyticsService facts (as of 2026-11-28)

| API | What it powers | Limits / notes |
|---|---|---|
| `AnalyticsService:LogOnboardingFunnelStepEvent(player, step, stepName?, customFields?)` | Onboarding funnel dashboard | Steps are integers from 1, logged once per player |
| `AnalyticsService:LogFunnelStepEvent(player, funnelName, funnelSessionId?, step, stepName?, customFields?)` | Recurring funnels (shop, egg purchase) | Use a session ID per attempt (`HttpService:GenerateGUID(false)`) |
| `AnalyticsService:LogEconomyEvent(player, flowType, currencyType, amount, endingBalance, transactionType, itemSku?, customFields?)` | Economy dashboard (sources/sinks) | `Enum.AnalyticsEconomyFlowType.Source` / `.Sink` |
| `AnalyticsService:LogProgressionEvent(player, progressionPathName, status, level, levelName?, customFields?)` | Progression dashboard | `status` is `Enum.AnalyticsProgressionType` (signature checked 2026-12-01) |
| `AnalyticsService:LogCustomEvent(player, eventName, value?, customFields?)` | Custom dashboard / Explore page | Signature checked 2026-12-01. Docs (search 2026-11-28): up to **100 custom events** per experience, **3 custom fields** (`Enum.AnalyticsCustomFieldKeys.CustomField01`–`03`), charts aggregate daily (up to **24 h** delay), events roll off **90 days** after last data |

All are **server-side**. Custom field values should be low-cardinality (a level band like "1-10", not a UserId) or dashboards become useless. The docs also mention a `/rbx-instrument-analytics` skill for Studio MCP/Assistant that can add events for you.

## Worked example

Instruments the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] for launch week: onboarding funnel, session length, D1/D7 return tracking per **build version**, and a shop funnel — then applies the game-page checklist. Roblox's own dashboards already compute retention; the custom events below add what they can't: retention **split by the build a player first saw**, so you can tell if Tuesday's update helped.

### Step 1 — A safe analytics wrapper

Analytics must never break gameplay, so every call is in `pcall` and failures are counted, not thrown.

Not run — check before use.

```lua
--!strict
-- server/Services/Telemetry.luau
local AnalyticsService = game:GetService("AnalyticsService")

local BUILD = "2026.11.28a" -- bump on every publish; also show it in the settings menu

local Telemetry = {}
Telemetry.BUILD = BUILD
local failures = 0

local function safe(fn: () -> ())
	local ok = pcall(fn)
	if not ok then
		failures += 1
		if failures % 50 == 1 then
			warn(`[Telemetry] {failures} analytics calls failed`)
		end
	end
end

function Telemetry.onboarding(player: Player, step: number, name: string)
	safe(function()
		AnalyticsService:LogOnboardingFunnelStepEvent(player, step, name)
	end)
end

function Telemetry.funnel(player: Player, funnel: string, sessionId: string, step: number, name: string)
	safe(function()
		AnalyticsService:LogFunnelStepEvent(player, funnel, sessionId, step, name)
	end)
end

function Telemetry.custom(player: Player, eventName: string, value: number, fields: { [string]: string }?)
	safe(function()
		local cf = {}
		if fields then
			-- Map to the three allowed custom field keys.
			cf[Enum.AnalyticsCustomFieldKeys.CustomField01.Name] = fields.a
			cf[Enum.AnalyticsCustomFieldKeys.CustomField02.Name] = fields.b
			cf[Enum.AnalyticsCustomFieldKeys.CustomField03.Name] = fields.c
		end
		AnalyticsService:LogCustomEvent(player, eventName, value, cf)
	end)
end

return Telemetry
```

### Step 2 — Onboarding funnel from server facts

Log steps where the **server** sees them happen, not when the client says so. Keep a per-player set so each step logs once per player (the profile stores it across sessions).

Not run — check before use.

```lua
--!strict
-- server/Services/OnboardingService.luau
local Telemetry = require(script.Parent.Telemetry)
local PlayerData = require(script.Parent.PlayerDataService)

local STEPS = { "Joined", "FirstClick", "FirstUpgrade", "FirstHatch", "FirstRebirth" }

local OnboardingService = {}

-- Call from ClickService / UpgradeService / EggService / RebirthService after the action succeeds.
function OnboardingService.reach(player: Player, stepName: string)
	local data = PlayerData.get(player) :: any
	if not data then
		return
	end
	data.Onboarding = data.Onboarding or {}
	if data.Onboarding[stepName] then
		return
	end
	local index = table.find(STEPS, stepName)
	if not index then
		return
	end
	data.Onboarding[stepName] = os.time()
	Telemetry.onboarding(player, index, stepName)
end

return OnboardingService
```

Targets for a simulator's first session (from [[First-Time User Experience]] practice): FirstClick ~95%, FirstUpgrade ≥70%, FirstHatch ≥50%, FirstRebirth 15–25% (within 10–20 min). The biggest drop between two steps is your next fix.

### Step 3 — Session length and D1/D7 returns by first build

Store `FirstJoin`, `FirstBuild` and `LastDay` in the profile (add to the template; `Reconcile` fills old profiles).

Not run — check before use.

```lua
--!strict
-- server/Services/RetentionService.luau
local Players = game:GetService("Players")
local Telemetry = require(script.Parent.Telemetry)
local PlayerData = require(script.Parent.PlayerDataService)

local DAY = 86_400
local sessionStart: { [Player]: number } = {}

local function dayIndex(t: number): number
	return t // DAY -- UTC day number
end

local function onLoaded(player: Player)
	local data = PlayerData.get(player) :: any
	if not data then
		return
	end
	local now = os.time()
	sessionStart[player] = now
	if not data.FirstJoin or data.FirstJoin == 0 then
		data.FirstJoin = now
		data.FirstBuild = Telemetry.BUILD
	end
	local today = dayIndex(now)
	if data.LastDay ~= today then
		data.LastDay = today
		local sinceFirst = today - dayIndex(data.FirstJoin)
		if sinceFirst == 1 or sinceFirst == 7 or sinceFirst == 28 then
			-- One event per milestone return, split by the build they first played.
			Telemetry.custom(player, `ReturnD{sinceFirst}`, 1, { a = data.FirstBuild })
		end
		Telemetry.custom(player, "PlayDay", sinceFirst, { a = data.FirstBuild })
	end
end

local function onLeaving(player: Player)
	local start = sessionStart[player]
	sessionStart[player] = nil
	if not start then
		return
	end
	local minutes = math.min((os.time() - start) / 60, 240) -- cap AFK outliers
	local data = PlayerData.get(player) :: any
	local isNew = data and data.FirstJoin and os.time() - data.FirstJoin < DAY
	Telemetry.custom(player, "SessionMinutes", math.floor(minutes), {
		a = if data then data.FirstBuild or "?" else "?",
		b = if isNew then "new" else "returning",
	})
end

local RetentionService = {}

function RetentionService:Start()
	-- PlayerDataService should call RetentionService.loaded(player) after the profile loads;
	-- polling here keeps the example self-contained.
	Players.PlayerAdded:Connect(function(player: Player)
		task.spawn(function()
			for _ = 1, 40 do
				if PlayerData.get(player) then
					onLoaded(player)
					return
				end
				task.wait(0.25)
			end
		end)
	end)
	Players.PlayerRemoving:Connect(onLeaving) -- runs before PlayerDataService ends the session if connected first
end

return RetentionService
```

Read it as: (count of `ReturnD1` with field `a = build`) ÷ (new players who first joined on that build) = D1 for that build. New-player counts per build come from the `PlayDay` event with value 0. Use UTC days consistently — the dashboards may use a different day boundary (**unverified**), so compare builds with each other, not with the Creator Hub number.

### Step 4 — Launch-week shop funnel

Not run — check before use.

```lua
--!strict
-- in ShopService (see [[Monetisation]] worked example)
local HttpService = game:GetService("HttpService")
local Telemetry = require(script.Parent.Telemetry)

local shopSession: { [Player]: string } = {}

local function shopOpened(player: Player) -- fired by a rate-limited "ShopOpened" remote
	local id = HttpService:GenerateGUID(false)
	shopSession[player] = id
	Telemetry.funnel(player, "Shop", id, 1, "Opened")
end

local function productPrompted(player: Player)
	local id = shopSession[player]
	if id then
		Telemetry.funnel(player, "Shop", id, 2, "Prompted")
	end
end

local function productGranted(player: Player) -- call from ProcessReceipt after PurchaseGranted
	local id = shopSession[player]
	if id then
		Telemetry.funnel(player, "Shop", id, 3, "Purchased")
		shopSession[player] = nil
	end
end
```

The `ShopOpened` remote takes no arguments and is rate-limited (`RateLimit.new(1, 2)`); a spammed open only creates junk funnel sessions, never Coins. Launch-week review each morning: onboarding funnel drop-offs, D1 by build, median `SessionMinutes` for "new", shop Opened→Purchased.

### Step 5 — Game-page checklist applied to the simulator

| Element | Simulator decision |
|---|---|
| Title | "Click & Hatch Simulator" — states the verbs; no "[UPDATE]" unless an update shipped that day |
| Icon | One glowing Dragon pet on a bright, uncluttered background; contrast-checked at 50 × 50 px |
| Thumbnail 1 | Avatar mid-hatch with the egg cracking and "+1,000" coin burst — the real moment, real UI |
| Thumbnails 2–3 | Pet lineup; rebirth screen. No art the game doesn't contain |
| Description, lines 1–2 | "Click to earn coins, upgrade, rebirth for permanent boosts and hatch rare pets. New eggs every week!" |
| Description, rest | Update log with dates (2026-11-28), how codes work, Roblox Group mention — no off-platform links |
| Maturity | Questionnaire answered: likely Minimal; re-answer if you add anything violent |
| Genre | Simulation |
| Server size | 12–16: enough to see others' pets, small enough for mobile |
| First 60 s | Spawn next to the click pad; first upgrade affordable within 30 s; egg visible from spawn |
| Odds | Every egg shows odds before the buy button ([[Monetisation Policy, Safety and Age Rules]]) |

### Step 6 — The launch-week plan

Day 0 publish + small ad budget for funnel data → Days 1–3 fix the largest onboarding drop daily (bump `BUILD` each time) → Day 4 compare D1 by build → Day 7 first content drop (new egg) and read D7 for day-0 players. Only scale ads when organic D1 holds at ~15%+ (well above the 10.3% median; 12%+ is a good start, 20%+ top tier, under ~8% fix onboarding; GameAnalytics data via [[Engagement Metrics and Benchmarks]]) and onboarding FirstHatch ≥ 50%.

## What great looks like (launch-ready discovery)

| Area | Quality bar |
|---|---|
| Page | Custom icon + 3–5 custom thumbnails active under personalisation; title with the verb; first two description lines explain the fun; maturity answered honestly |
| First minute | World visible within ~5 s of joining on a mid phone; first action obvious without reading; first reward under 30–60 s; no shop popup in the first minute |
| Return reason | Something growing, a timer or an unfinished goal exists before the first session ends; a "welcome back" moment on return |
| Co-play | Friends land in the same server; something is better with two players (co-op, trading, visiting, racing) |
| Measurement | Onboarding funnel + D1/D7 by build + shop funnel live from day 0; build id shown in settings; daily review in launch week |
| Targets (soft launch) | First-play bounce falling build over build; D1 ≥ ~15%; FirstHatch/first core action ≥ 50% of new players |
| Audience | Publishing tier understood: new games reach age-checked 16+ players first and need the all-ages requirements plus the evaluation to reach younger players |

## Publishing tiers and discovery (2026)

Since **19 May 2026**, the audience you can be recommended to depends on your publishing tier ([[Your First Roblox Game in a Weekend]], [[Roblox Platform Changes and Roadmap 2025-2027]]):

| Tier | Requirements (owner) | Who can find the game |
|---|---|---|
| Personal | Anyone | Private use |
| 16+ and Trusted Friends | Age check, good standing, account 2+ days old | Age-checked users 16+ (and trusted friends) |
| All ages | Above + ID verification, 2-Step Verification, Roblox Plus/Premium **or** a refundable 1,000 Robux fee per game, **and** passing the evaluation | Also Roblox Kids (under 9) and Select (9–15), subject to maturity label and parental settings |

The evaluation trials the game with age-checked 16+ players and checks engagement is genuine (account age, play history, spend), plus moderation signals. Implications: a kid-focused game must plan for the evaluation before its marketing push; the Ads Manager objective "Qualify for Kids and Select" exists to reach the required engaged players faster ([[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]). RDC 2026 said the Highly Engaged Player threshold would drop from 250 to 100 in November 2026; how it relates to the evaluation numbers quoted elsewhere is not fully clear (see [[Monetisation Policy, Safety and Age Rules]]).

## Code: first-minute guide (server-driven, client-rendered)

Lowers first-play bounce: a beam and a bobbing arrow point at the next onboarding goal. The **server** decides the current goal (from the onboarding steps it has seen); the client only draws it.

Not run — check before use.

```lua
--!strict
-- Server: after OnboardingService.reach(...), set the next target
-- player:SetAttribute("GuideTarget", "ClickPad")   -- name of a part tagged "GuideTarget"
-- player:SetAttribute("GuideTarget", nil)          -- when onboarding is done

-- StarterPlayerScripts/Guide.client.luau
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local beam: Beam? = nil
local a0: Attachment? = nil
local arrow: BillboardGui? = nil

local function clear()
	if beam then beam:Destroy() end
	if a0 then a0:Destroy() end
	if arrow then arrow:Destroy() end
	beam, a0, arrow = nil, nil, nil
end

local function findTarget(name: string): BasePart?
	for _, inst in CollectionService:GetTagged("GuideTarget") do
		if inst.Name == name and inst:IsA("BasePart") then
			return inst
		end
	end
	return nil
end

local function show()
	clear()
	local name = player:GetAttribute("GuideTarget")
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if typeof(name) ~= "string" or not root then
		return
	end
	local target = findTarget(name)
	if not target then
		return -- may not be streamed in yet; retried on the next attribute change or respawn
	end
	a0 = Instance.new("Attachment")
	;(a0 :: Attachment).Parent = root
	local a1 = target:FindFirstChild("GuideAttachment") :: Attachment? or Instance.new("Attachment", target)
	beam = Instance.new("Beam")
	local b = beam :: Beam
	b.Attachment0, b.Attachment1 = a0, a1
	b.Width0, b.Width1 = 0.6, 0.6
	b.FaceCamera = true
	b.TextureSpeed = 1.5
	b.Texture = "rbxassetid://0" -- YOUR_ARROW_STRIP_TEXTURE
	b.LightEmission = 1
	b.Parent = root

	arrow = Instance.new("BillboardGui")
	local g = arrow :: BillboardGui
	g.Size = UDim2.fromOffset(64, 64)
	g.AlwaysOnTop = true
	g.StudsOffset = Vector3.new(0, 5, 0)
	g.Adornee = target
	local img = Instance.new("ImageLabel")
	img.Size = UDim2.fromScale(1, 1)
	img.BackgroundTransparency = 1
	img.Image = "rbxassetid://0" -- YOUR_ARROW_ICON
	img.Parent = g
	g.Parent = player:WaitForChild("PlayerGui")
end

player:GetAttributeChangedSignal("GuideTarget"):Connect(show)
player.CharacterAdded:Connect(function()
	task.wait(1)
	show()
end)
RunService.RenderStepped:Connect(function()
	if arrow then
		(arrow :: BillboardGui).StudsOffset = Vector3.new(0, 5 + math.sin(os.clock() * 4) * 0.4, 0)
	end
end)
show()
```

Add a "Hide guide" toggle in settings for returning players, and never block the screen with text walls — one arrow and one short label is enough ([[First-Time User Experience]]).

## Second worked example: diagnosing a drop in a party game

"Minigame Mayhem" lost 40% of Home impressions in a week.

1. **Thumbnail status:** all active thumbnails approved; the newest one (a big "NEW MAP" text over a dark scene) had the lowest play-through in the personalisation table. Retired it.
2. **Retention trend:** first-play bounce rose from 22% to 31% after the latest build. Onboarding funnel showed "FirstRoundStarted" fell — intermission had been raised to 45 s for a new voting screen.
3. **Fix:** intermission back to 15 s with voting during the last round's results; bump `BUILD`.
4. **Check by build:** D1 for the new build recovered to the previous level in 3 days; impressions recovered over the following week as per-user signals improved.
5. **Lesson:** the "update" itself wasn't the problem; a longer wait in the first minute was. Compare builds with each other, not with a single day's plays.

## Common AI mistakes
- **Saying ads hurt ranking.** Ad-acquired users are excluded from RFY signals.
- **Recommending keyword-stuffed titles** or other games' names. Search is semantic; describe the game.
- **Treating total visits, game age or genre tags as ranking factors.** Ranking uses per-user averages from organic players.
- **Optimising for clicks** with misleading thumbnails. Bounce and play days matter more since 15 Jun 2026.
- **Ignoring the publishing tier** when planning a kid-focused launch.
- **Logging analytics from the client** or with UserIds as custom fields.

## Pitfalls
- **Clickbait thumbnails** → more clicks, higher bounce, lower ranking.
- **Copying a hit's icon** → "copycat" art reduces discoverability.
- **Long loading screens** → bounce. Show the world within seconds.
- **Judging an update by day-one plays** → compare cohorts' D1/D7.
- **Turning off ads because "they hurt the algorithm"** → they don't; judge ads on ROAS and retention of acquired users.
- **Monetising in the first minute** → bounce and lower play days.
- **Logging onboarding steps from the client** → exploiters and retries pollute the funnel. Log from the server after the action succeeds.
- **High-cardinality custom fields** (UserIds, exact coin amounts) → useless charts. Use bands and build IDs.
- **Comparing your custom D1 with the dashboard's D1** → different day boundaries and definitions; compare builds with each other.

## FAQ

**Q: How long until a new game gets recommended?**
There's no waiting period: RFY starts using signals from the first sessions, and Roblox tests games in retrieval daily. You still need a custom thumbnail to be eligible for Home impressions.

**Q: Does running ads hurt my organic ranking?**
No — ad-acquired users are excluded from RFY signals (Discovery FAQ). Judge ads on ROAS and on whether bought players retain.

**Q: My impressions fell overnight — what first?**
Check thumbnail status (eligible?), then the retention trend (play-through → play days → playtime → bounce) in *Analytics → Acquisition → Home Recommendations*. See the "Diagnosing a drop" table above.

**Q: Do genre tags, game age or total visits matter?**
No: ranking uses per-user averages from organic RFY players, not totals, tags or creation date. Tags only set player expectations.

**Q: What D1 should I aim for?**
Roblox median D1 is about 10.3% and the top 1% about 22% (GameAnalytics, Aug 2025–Jul 2026). Above ~15% on a soft launch is a good sign; under 8% means fix onboarding before spending on ads ([[Engagement Metrics and Benchmarks]]).

**Q: How many custom analytics events can I log?**
Up to 100 distinct custom events per experience, with 3 custom fields each; charts take up to 24 h and data rolls off after 90 days (docs, searched 2026-11-28). Volume per event is less of a concern than distinct event names.

**Q: Will a weekly update boost me in the algorithm?**
Only through its effect on retention and engagement — the update itself isn't a signal. A big update that brings lapsed players back lifts play days; an "[UPDATE]" title with no content raises bounce.

**Q: Can I use experience notifications to bring players back?**
Yes — experience notifications (opt-in, rate-limited by Roblox) remind lapsed players about new content; use them for real events, not spam. RDC 2026 added push notifications for async turn-based play. Details in [[Analytics, Live Ops and Events]].

**Q: Is there a best day to launch?**
Weekends average ~50% more players than weekdays ([[Trending Genres and Top Games 2025-2026]]), so a Thursday or Friday soft launch gives you a weekday to fix bugs before the weekend wave. School holidays lift traffic too; they differ by country (for example UK, US, EU and Brazil calendars), so check where your players are in Creator Hub audience data.

## Real-world references
- [[Official Documentation Directory]] — Creator Hub discovery and analytics docs
- [[Platform Policies and Guidelines Directory]] — thumbnail, title and misleading-content rules
- [[Architecture Case Studies - Games and Roblox]] — how big games structure onboarding and live ops
- [[Cookbook - Luau and Roblox Recipes]] — AnalyticsService wrappers and funnel recipes
- https://create.roblox.com/docs/discovery — how Roblox discovery works (signals, surfaces)
- https://create.roblox.com/docs/production/analytics/custom-events — custom event limits and dashboards
- https://devforum.roblox.com/c/updates/announcements/36 — discovery and analytics announcements

## Unverified / changes fast
- Icon/thumbnail specs and thumbnail personalisation — confirmed in [[Thumbnails, Icons and the Game Page]] (2026-11-28); no official icon test found.
- How the Nov 2026 Highly Engaged Player threshold (250 → 100) relates to the all-ages evaluation — **unclear**.
- Segment-specific ranking details (younger vs older) beyond the RDC statement.
- The day boundary the retention dashboard uses — **unverified** (method signatures confirmed 2026-12-01).
- Custom-event limits (100 events, 3 fields, 24 h, 90 days) — from a docs search on 2026-11-28; re-check, they have changed before.
- Onboarding targets (FirstUpgrade ≥70% etc.) are rules of thumb, not Roblox guidance.

## Sources
- https://about.roblox.com/newsroom/2026/06/optimizing-discovery-great-games-reach-millions-players-roblox — 28-day retention change, signals
- https://create.roblox.com/docs/production/promotion/discovery
- https://create.roblox.com/docs/en-us/discovery-faq — what doesn't matter, ads exclusion
- https://devforum.roblox.com/t/roblox’s-2025-discovery-roadmap-and-ways-to-reach-and-engage-your-audience/3557533
- https://www.tubefilter.com/2025/03/20/roblox-discovery-roadmap-2025/
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — segments, early testing, 28% stat
- https://devforum.roblox.com/t/ads-manager-rdc-recap-earnings-roas-reporting-incrementality/4909790
- https://www.tubefilter.com/2026/09/11/roblox-developers-conference-2026-game-apps-creator-payouts-roblox-wallet-roblox-card/amp/
- https://gamesbeat.com/janzen-madsen-interview/
- https://create.roblox.com/docs/en-us/production/analytics/custom-events — 100 events, 3 custom fields, 24 h aggregation (search snippet, 2026-11-28)
- https://create.roblox.com/docs/en-us/production/analytics/event-types — dashboards unlocked by AnalyticsService, 90-day roll-off (search snippet, 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/AnalyticsService — `Log*` signatures (checked 2026-12-01)
- https://devforum.roblox.com/t/new-publishing-requirements-evaluation-process-for-games/4573166 — publishing tiers and evaluation (checked 2026-12-01)

## Related
- [[Analytics, Live Ops and Events]] · [[Trending Genres and Top Games 2025-2026]] · [[Monetisation]]
- [[Roblox Audience and Virality]] · [[Retention Mechanics That Work]] · [[First-Time User Experience]]
- [[Marketing an Indie Game]] · [[Engagement Metrics and Benchmarks]]
- [[Thumbnails, Icons and the Game Page]] · [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] · [[Your First Roblox Game in a Weekend]]
- [[Roblox Development MOC]]
