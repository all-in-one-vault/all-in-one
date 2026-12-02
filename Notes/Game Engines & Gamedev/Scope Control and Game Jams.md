---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, scope, game-jams]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Finishing games: jams as practice (GMTK, Ludum Dare, Global Game Jam, itch jams), a jam kit and plans, project sizing, a content-maths calculator, find-the-fun prototype tests with numbers, vertical slice definition, feature cost matrix, milestones, kill/pivot criteria, feature flags in GDScript, a two-week Roblox scope plan, a quality bar and the scope mistakes AI assistants make."
use-when: ["entering a game jam such as GMTK, Ludum Dare or an itch.io jam", "preparing a reusable jam template", "sizing a first commercial game", "deciding what to cut when a game is late", "deciding whether to kill or pivot a prototype"]
stack: [godot, unity, itch-io]
level: beginner
verified: 2026-11-28
---

# Scope Control and Game Jams

The number one reason solo games never ship is scope. Game jams are the cheapest way to practise finishing, and the same habits keep a commercial project under control. What to build in the first place: [[What to Build - Small Dev Takeaways]] and [[Core Loops, Progression and Rewards]]. General product scoping: [[MVP Scoping and Estimation]] and [[Finishing, Shipping and Killing Projects]].

> [!summary] TL;DR
> - **Jams teach finishing.** Start with a 48–72 h itch.io jam (GMTK, Ludum Dare-style, genre jams), ship a **web build**, put controls on the first screen, and rate others' games to get plays back.
> - **Prepare a jam kit** (menu, pause, settings, scene transitions, audio manager, web export preset) and reuse it for every prototype.
> - First commercial game: **3–6 months planned**, then multiply by 2–3×. Write a **one-sentence pitch**, build a **vertical slice first**, keep a MoSCoW list.
> - **Cut scope, not dates.** Every feature that needs art + UI + save data + balance + tutorial + localisation multiplies cost.
> - **Kill or pivot** a prototype that isn't fun after 2–4 weeks of iteration. Avoid multiplayer, open worlds and custom engines on game one.

## Use this note when
- You are joining a jam or practising finishing.
- A project keeps growing and the release date keeps moving.
- You need a rough size estimate before committing months.
- Read instead: [[Build a Small Game Start to Finish in Godot]] (a concrete small project), [[Solo Planning and Task Management]], [[Prioritisation Frameworks]], [[Focus, Time and Burnout for Part-Time Devs]].

## Part 1: Game jams as practice

### Why jam
- You **finish** something (title screen → gameplay → end) in days, which most hobby projects never do.
- You practise the whole pipeline: idea, prototype, polish, build, upload, page, feedback.
- You learn a new engine under pressure ([[Godot 4 Crash Course]], [[Unity 6 Crash Course]]).
- Jam games become prototypes: several commercial hits started as jam entries.
- Ratings and comments are free playtesting from hundreds of strangers.

### Jams worth knowing

| Jam | Format | Notes |
|---|---|---|
| **GMTK Game Jam** | ~4 days (2025 ran 30 Jul–3 Aug), on itch.io, theme announced at start | Huge: the 2025 results page counted about 9,500 entries; a gamedev.net item says 2026 drew over 10,500 (**secondary source**) |
| **Ludum Dare** | Compo: solo, 48 h, all content made in the window, source included. Jam: 72 h, teams allowed, looser rules | Old rules page says check /rules for current details; schedule and future of the event **unverified** for 2027 |
| **Global Game Jam** | In-person/online sites, weekend, usually late January | Good for meeting people (dates/format **unverified** for 2027) |
| **Brackeys Game Jam** | Community jam on itch.io (**unverified** current schedule) | Beginner friendly |
| itch.io jams | Hundreds per month: genre jams, 1-bit jams, micro jams (48 h), month-long jams | Filter by length and ranking |
| Roblox-adjacent | Roblox's own game jams/events | See [[Roblox Development MOC]] |

### A 48–96 hour jam plan

| Phase | Time (of 72 h) | Do |
|---|---|---|
| Theme → idea | First 1–2 h | Brainstorm 10 ideas, pick the one with the simplest *verb* (jump, swap, push, grow) that fits the theme |
| Core prototype | Until ~25% | Grey boxes. The core verb must be fun with no art. If not, change the idea now |
| Content | 25–60% | 3–5 short levels or a 3-minute loop; one twist |
| Juice + audio | 60–80% | Screenshake, particles, SFX (jsfxr), music loop ([[Game Feel and Juice]], [[Audio in Games]]) |
| Ship | 80–100% | **Web build first** (players rate what they can open instantly), itch page, GIF, controls on screen; upload at least 2 h before deadline |

Hour-by-hour for a 48 h jam (solo):

| Hours | Goal | Done when |
|---|---|---|
| 0–1 | Idea | One sentence written; first 10 ideas discarded |
| 1–6 | Core verb | Playable grey box, fun for 30 s |
| 6–8 | Sleep/break | — |
| 8–20 | Loop | Start → play → win/lose → restart works |
| 20–28 | Sleep + content | 3+ levels or difficulty ramp |
| 28–38 | Art pass + audio | Consistent palette, 10+ SFX, music |
| 38–44 | Juice + bug fix | Shake, particles, feedback on every action |
| 44–46 | Build + upload | Web build live on itch (draft), tested in a browser |
| 46–48 | Page + buffer | Cover image, GIF, controls, submit |

### Turning a theme into ideas
- **Literal → mechanic**: theme "Built to scale" → you grow/shrink to solve puzzles.
- **Opposite**: play as the thing usually controlled (the dungeon, the boss, the NPC).
- **Combine with a genre**: theme × (platformer, tower defence, roguelite, puzzle, rhythm).
- **Constraint**: one button, one screen, no jumping.
- Pick the idea you can *explain with one GIF*.

### Jam rules of thumb
- **Web build** (Godot with GDScript, Unity Web, Phaser) gets far more plays than a download.
- Show controls on the first screen; make the first 30 seconds teach the game.
- One mechanic done well beats five half-done.
- Short is good: 5–10 minutes of play; raters play dozens of games.
- Add a restart key and no-fail-state or checkpoints; frustrated raters quit.
- Rate and comment on others' games: it's how you get plays back.
- Afterwards, write a short postmortem: what took longer than planned?

### Prepare a jam kit (before the jam, allowed by most rules: check each jam)
- Empty project template: main menu, pause, settings (volume buses), scene transitions, web export preset.
- Reusable scripts: state machine, pool, tween helpers, screenshake ([[Game Programming Patterns]]).
- Free asset bookmarks (CC0): [[Free Game Assets & Licences]].
- An itch.io page template (cover 630×500, screenshot sizes, controls text).

Godot jam-kit autoload (screen shake + hit-stop + quick restart):

Not run — check before use.

```gdscript
# juice.gd  (autoload "Juice") — drop into any jam project
extends Node

var camera: Camera2D                       # set by the level: Juice.camera = $Camera2D
var _trauma := 0.0

func shake(amount := 0.4) -> void:
	_trauma = minf(_trauma + amount, 1.0)

func hit_stop(seconds := 0.06, scale := 0.05) -> void:
	Engine.time_scale = scale
	await get_tree().create_timer(seconds, true, false, true).timeout   # ignores time scale
	Engine.time_scale = 1.0

func _process(delta: float) -> void:
	if camera == null: return
	_trauma = maxf(_trauma - 1.8 * delta, 0.0)
	var s := _trauma * _trauma
	camera.offset = Vector2(randf_range(-1, 1), randf_range(-1, 1)) * 14.0 * s

func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("restart"):        # map R in the Input Map
		Engine.time_scale = 1.0
		get_tree().reload_current_scene()
```

(The 4th argument of `create_timer` is `ignore_time_scale`; check the signature for your Godot version.)

### Submission checklist
- [ ] Web build tested in Chrome and Firefox (audio starts after a click; browsers block autoplay).
- [ ] Downloadable Windows build as a backup.
- [ ] Cover image, 3+ screenshots, a GIF.
- [ ] Controls and goal in the description and on the first screen.
- [ ] Credits for every asset and tool, with licences.
- [ ] Submitted with 1–2 hours to spare (itch.io slows down near deadlines).

### After the jam
- Read every comment; note repeated confusion and repeated delight.
- If ratings or comments are unusually strong ("I'd buy this"), consider a post-jam version and a Steam page ([[Marketing an Indie Game]]).
- Write the postmortem: estimate vs actual per phase. This is how your estimates get better.

## Part 2: Scope control for a solo dev

### Size your project honestly

| Project | Typical solo time (rule of thumb, varies hugely) | Example shape |
|---|---|---|
| Jam game | 2–4 days | One mechanic, 5 minutes of play |
| Micro commercial game | 1–3 months | One mechanic, 1–2 hours, $3–5 |
| Small commercial game | 6–12 months | Core loop + progression, 3–10 hours |
| Medium indie | 2–4 years solo | Many systems, content-heavy |
| "My dream RPG/MMO/open world" | Years, usually never | Don't, yet |

Commonly given advice: make your first commercial game **small enough to finish in 3–6 months**, then multiply your estimate by 2–3x because polish, menus, bugs, store page, and ports always take longer.

What people forget to estimate (each often days to weeks): main menu and settings, save/load, controller support, tutorial/onboarding, audio pass, achievements, localisation, store page and trailer, bug fixing, Steam Deck testing, accessibility options, credits, crash logging.

### The tools

1. **One-sentence pitch.** "A [genre] where you [verb] to [goal], but [twist]." If a feature doesn't serve the sentence, cut it.
2. **Vertical slice first.** One level/run at final quality. It shows the real cost per level and tests the hook ([[Marketing an Indie Game]]).
3. **MoSCoW list.** Must / Should / Could / Won't. Launch with Musts + a few Shoulds. Coulds go to updates.
4. **Feature cost check.** Before adding anything ask: does it need art, UI, save data, balancing, tutorials, localisation, *and* multiplayer sync? Each yes multiplies cost.
5. **Timebox.** Fixed dates for milestones: prototype (2–4 weeks), vertical slice, content complete, beta, launch. When a date slips, cut scope, not the date.
6. **Avoid known scope bombs on the first game:** multiplayer ([[Multiplayer Netcode]]), procedural open worlds, crafting + building + survival together, branching narrative, custom engines, many characters with unique animations, online economies.
7. **Reuse.** Systemic design (few rules, many combinations) gives more content per hour than handcrafted content. Procedural generation can multiply content but has its own cost ([[Procedural Generation Recipes]]).
8. **Kill or pivot fast.** If the prototype isn't fun after 2–4 weeks of iteration, shelve it and start the next one. Prototypes are cheap; years on an unfun game are not.

### Feature cost matrix (score before you build)

| Feature | Code | Art | UI | Save | Balance | Tutorial | Loc | Net | Total |
|---|---|---|---|---|---|---|---|---|---|
| Dash ability | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 4 |
| Crafting system | 3 | 3 | 3 | 2 | 3 | 2 | 2 | 0 | 18 |
| Online co-op | 3 | 0 | 2 | 2 | 2 | 1 | 1 | 3 | 14+ testing |

Score 0–3 per column. Anything over ~8 needs a strong reason to be in version 1.0 (rule of thumb).

### Milestones with "done" definitions

| Milestone | Done means |
|---|---|
| Prototype | Core verb fun in grey boxes; 3 strangers played it |
| Vertical slice | One level/run at final quality; trailer-worthy footage; Steam page possible |
| Alpha (feature complete) | Every Must feature in; placeholder content allowed |
| Content complete | All levels/items in; no new features |
| Beta | Only bug fixes and polish; external playtest |
| Release candidate | No known crash or progression blocker |
| Launch | Shipped; day-one patch branch ready |

### Weekly solo routine

Not run — check before use (plain text schedule, not code).

```text
Mon: plan the week (max 3 goals, each <1 day if possible)
Tue-Thu: build; capture clips as you go
Fri: playtest build (friends / Discord), bug triage, 1 marketing post
Sun: 15-minute review: what slipped and why? Cut or move one thing.
```

Track tasks in one place (Trello, GitHub Projects, Obsidian kanban). Keep a **"later" list** so new ideas don't derail the current milestone.

### Kill / pivot / continue criteria

| Signal after 2–4 weeks of prototype iteration | Decision |
|---|---|
| Playtesters ask to keep playing, or come back unprompted | Continue to vertical slice |
| Fun appears only in one moment of the loop | Pivot: rebuild around that moment |
| Nobody reacts to the hook GIF; you're bored too | Kill (archive it; harvest code) |
| Fun but scope is 3× what you can do | Shrink: cut to the smallest version that keeps the fun |

### Signs you're over scope
- The "done" date has moved twice.
- You're building systems for content you don't have yet.
- You're refactoring instead of adding playable content.
- You can't describe the game in one sentence.
- You've changed engines mid-project (stop: [[Game Engine Picker]] once, then commit).
- Your task list grows faster than it shrinks for a month.

### Calibrate your estimates with a ratio log

Estimates only improve if you compare them with reality. Keep a tiny log per task and compute your personal multiplier:

| Task | Estimate (h) | Actual (h) | Ratio |
|---|---|---|---|
| Pause menu with controller focus | 2 | 5 | 2.5 |
| Spawner difficulty curve | 3 | 3 | 1.0 |
| Web export + itch page | 1 | 4 | 4.0 |
| **Median after 20+ tasks** | | | **≈ your multiplier** |

Use the **median** ratio (one disaster shouldn't dominate) and multiply new estimates by it. Typical patterns: core gameplay code is often close to estimate; anything touching platforms, exports, UI focus, saves or third-party SDKs runs 2–4× over. That is exactly the "what people forget" list above.

### Using an AI coding assistant without blowing scope

AI assistants make adding features cheap, which makes scope creep cheaper too. Guard rails that help:
- Give the assistant the **one-sentence pitch and the MoSCoW list** at the start of every session, and ask it to refuse or flag work that isn't on the Must/Should list ([[Giving AI the Right Context]]).
- Ask for **the smallest change that makes the feature playable**, then playtest before asking for more.
- Generated code still needs UI, saves, balance and testing: score AI-written features in the cost matrix like any other.
- Keep a "parking lot" file in the repo for ideas the assistant suggests; review it only at milestone boundaries.

## Worked example

**Goal:** apply this note's tools to Orb Rush ([[Build a Small Game Start to Finish in Godot]]) and its many possible extensions in other notes of this section, producing two scopes from the same idea: a **48-hour jam version** and a **3-month small commercial version**, with every candidate feature scored in the cost matrix and cut features switched off by data rather than deleted.

### 1. One-sentence pitch
"A top-down arcade game where you **grab orbs** to score while the arena **fills with hunters**, but every orb makes your **combo greedier and riskier**." Anything that doesn't serve grab / hunters / greedy combo is a candidate for cutting.

### 2. Candidate features, scored (0–3 per column, section "Feature cost matrix")

| Feature (note with the worked example) | Code | Art | UI | Save | Balance | Tutorial | Loc | Net | Total | Jam | 3-month |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Core loop: move, orbs, chaser, combo, restart | 2 | 1 | 1 | 0 | 2 | 1 | 0 | 0 | 7 | Must | Must |
| High score save | 1 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 3 | Should | Must |
| Juice: shake, particles, pitch ladder | 1 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 3 | Must | Must |
| Dash with i-frames ([[Animation in Engines]]) | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 4 | Could | Must |
| Dasher enemy ([[Godot 4 Crash Course]]) | 1 | 1 | 0 | 0 | 2 | 0 | 0 | 0 | 4 | Could | Must |
| Herder utility-AI enemy ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]) | 2 | 1 | 0 | 0 | 3 | 0 | 0 | 0 | 6 | Won't | Should |
| Daily Run seeded mode ([[Build a Small Game Start to Finish in Godot]]) | 2 | 0 | 1 | 1 | 1 | 0 | 1 | 0 | 6 | Won't | Should |
| Arena Pack, 5 hand-made arenas ([[Tilemaps and Level Design Workflow]]) | 1 | 2 | 1 | 1 | 2 | 1 | 1 | 0 | 9 | Won't | Should (3 arenas) |
| Procedural pillars ([[Procedural Generation Recipes]]) | 2 | 1 | 0 | 0 | 2 | 0 | 0 | 0 | 5 | Won't | Could |
| Adaptive music stems ([[Audio in Games]]) | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | Won't | Should |
| Settings: volume, shake, rebinding ([[Save Systems and Settings Menus]]) | 2 | 0 | 2 | 1 | 0 | 0 | 1 | 0 | 6 | Could (volume only) | Must |
| Announcer barks ([[Dialogue and Narrative Tools]]) | 1 | 0 | 1 | 1 | 1 | 0 | 2 | 0 | 6 | Won't | Could |
| Steam achievements ([[Publishing Indie Games]]) | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 3 | Won't | Should |
| Online co-op ([[Multiplayer Netcode]]) | 3 | 0 | 2 | 1 | 2 | 1 | 1 | 3 | 13 + testing | Won't | Won't |
| Online leaderboard | 2 | 0 | 2 | 1 | 0 | 0 | 1 | 3 | 9 + backend | Won't | Won't (Steam leaderboards later) |

Reading the table: the jam version is the 7-point core plus 3-point juice; everything above ~8 (Arena Pack, co-op, online leaderboard) needs a strong reason. The Arena Pack survives in the commercial scope only as **3 arenas**, because hand-made content is the one thing that makes a paid version feel bigger than the free jam build. Co-op stays out despite being the most requested feature in comments: it is the classic first-game scope bomb.

### 3. Switch features off with data, not deletes

Cut features keep their code on a branch or behind flags, so a post-launch update can turn them on without archaeology.

Not run — check before use.

```gdscript
# scripts/autoload/features.gd  -> "Features"
extends Node
# The single place that defines this build's scope. Jam build: only the first three are true.
const JAM := {"juice": true, "high_score": true, "dash": false, "dasher": false, "herder": false,
	"daily": false, "arenas": false, "pillars": false, "adaptive_music": false, "barks": false, "achievements": false}
const RELEASE := {"juice": true, "high_score": true, "dash": true, "dasher": true, "herder": true,
	"daily": true, "arenas": true, "pillars": false, "adaptive_music": true, "barks": false, "achievements": true}
var flags: Dictionary

func _ready() -> void:
	flags = JAM if OS.has_feature("jam") else RELEASE      # "jam" = custom feature tag on the jam export preset

func on(name: String) -> bool:
	assert(flags.has(name), "unknown feature flag: %s" % name)
	return flags[name]
```

Usage: `if Features.on("dash") and Input.is_action_just_pressed("dash"): ...`, the spawner only adds the dasher type when `Features.on("dasher")`, the menu hides the Daily button unless `Features.on("daily")`. Add `jam` as a **custom feature tag** in the jam export preset (Export → Features → Custom). The assert catches typos during development; in release builds asserts are stripped, so keep flag names in this one file.

### 4. The two plans

| | 48-hour jam | 3-month commercial |
|---|---|---|
| Hours 0–6 / weeks 1–2 | Core loop in grey boxes | Vertical slice: core + dash + dasher at final quality |
| Hours 6–28 / weeks 3–6 | Difficulty curve, restart, score | Settings, saves, 3 arenas, Daily Run |
| Hours 28–44 / weeks 7–10 | Juice, 5 SFX, music loop | Herder, adaptive music, achievements, Steam page and demo |
| Hours 44–48 / weeks 11–13 | Web build, itch page, submit | Polish, Steam Deck test, QA matrix, launch |
| Kill criterion | — (jams always ship) | After week 2: if 3 of 5 testers don't restart without being asked, rework the core before adding anything |

With a personal estimate multiplier of, say, 2× (from the ratio log above), "3 months" of planned work should be scheduled as 6 calendar months part-time, which is why the plan leaves pillars and barks as Coulds that can drop without touching the release date.

**Check it works:** export the jam preset and confirm the menu shows only Play and Options (volume), there is no dash, and only chasers spawn; export the release preset and every Must and Should feature is present. Count: if the release flag list gains a new `true` after the vertical slice, something else must turn `false` in the same commit.


## What great looks like (scope checklist)

A well-scoped project can answer every line with a yes:

- [ ] **One-sentence pitch** with a verb the player does ("Dodge-dash through bullet waves to steal enemy colours"), written before any code.
- [ ] **Core loop playable and fun in greybox within 2 weeks** (jam: within 25% of the time), judged by the find-the-fun tests below, not by the developer.
- [ ] **Content maths done** (calculator below) and the total fits the calendar with a 2× buffer.
- [ ] **Vertical slice** finished before full production: one level/run at final quality, including menus, audio and juice.
- [ ] **Feature list in MoSCoW** with every "Could" behind a feature flag, and a written cut line.
- [ ] **Milestones with dates and "done" definitions** (section "Milestones"), reviewed weekly with the ratio log.
- [ ] **Release-only work budgeted**: store page, trailer, settings, controller support, Deck testing, localisation, achievements, bug fixing (often 25–35% of total time).
- [ ] **No game-one traps**: no online multiplayer, no open world, no custom engine, no MMO-style persistence, no 40-hour RPG.

## Content maths: turn "how long is the game" into hours of work

Most scope disasters are content, not code. Estimate content before committing.

| Input | Example (small action game) |
|---|---|
| Target playtime for a typical player | 3 hours |
| Average minutes per level/encounter, including retries | 6 min |
| Levels needed | 3 h × 60 ÷ 6 = **30 levels** |
| Hours per level (design, greybox, art pass, playtest, fix) | 8 h |
| Level work | 30 × 8 = **240 h** |
| Enemies (types × hours each: design, art, animation, sound, balance) | 8 × 12 h = **96 h** |
| Systems (movement, combat, UI, save, settings, audio, progression) | **200 h** |
| Release work (store page, trailer, ports, achievements, bugs) | ~30% of the above = **160 h** |
| **Total** | ~**700 h** ≈ 35 weeks at 20 h/week, so plan **12–18 months** with the 2× buffer |

Levers when the total is too big: fewer, replayable levels (roguelite runs, procedural arrangement from hand-made rooms: [[Procedural Generation Recipes]]); systemic mechanics that combine (8 enemy types × 4 modifiers feels like 32); shorter game at a lower price ([[Monetisation for Premium PC Games]]); reuse one environment art set.

## Find the fun: prototype tests with numbers

Run these on the greybox, with no art, before any content production.

| Test | Pass signal | Fail signal |
|---|---|---|
| **5-minute stranger test**: hand a controller to someone who has never seen the game, say nothing | They understand the goal within 60 s and ask to play "one more" | They ask "what am I supposed to do?" after 60 s, or stop before 5 min |
| **Toy test**: is the core verb fun with no goal? (jumping, dashing, shooting in an empty room) | People play with it for 1–2 minutes unprompted | Only fun when attached to rewards |
| **Retry test**: after failing, how fast do they restart? | Restart within ~3 s, voluntarily, ≥ 3 times | Put down the controller after one fail |
| **Decision test**: count meaningful choices per minute | At least one real choice every 10–30 s in action games (where to move, what to pick) | Long stretches of no decisions |
| **Clip test**: does a 6-second recording look interesting with sound off? | Strangers react to the GIF (marketing hook test in [[Marketing an Indie Game]]) | No reaction even from friends |

Two to four weeks of iteration with no passes is the kill/pivot signal from section "Kill / pivot / continue criteria".

## Vertical slice: the definition that stops "almost done" forever

A vertical slice is **10–20 minutes of the game at shippable quality**: one level or one full run, with title screen, settings, pause, save, final-ish art and audio, juice, a tutorial moment, and the end-of-level/run screen. It proves the art pipeline and tells you how long one unit of content really takes (feed that into the content maths). It is not a demo of every feature. If the slice takes 3× longer than planned, your whole estimate is 3× too small; re-scope immediately.

## Feature flags so cuts are cheap (Godot 4.6/4.7)

Keep optional features behind flags so cutting one is a config change, not a refactor. The worked example in this note uses the same idea.

Not run — check before use.

```gdscript
# features.gd - autoload "Features"
extends Node

# Defaults for release builds. "Could" features start false until they earn their place.
const DEFAULTS := {
	"daily_seed": true,
	"ghost_replays": false,
	"skins_shop": false,
	"endless_mode": true,
	"online_leaderboard": false,   # needs a backend: last to be switched on
}

var _flags := DEFAULTS.duplicate()

func _ready() -> void:
	# Debug builds can override flags from a local file without touching code.
	if OS.is_debug_build() and FileAccess.file_exists("user://features.cfg"):
		var cfg := ConfigFile.new()
		if cfg.load("user://features.cfg") == OK:
			for key in cfg.get_section_keys("features"):
				if _flags.has(key):
					_flags[key] = cfg.get_value("features", key)

func on(name: String) -> bool:
	assert(_flags.has(name), "Unknown feature flag: " + name)
	return _flags.get(name, false)
```

Use it at the edges (menus, spawners), not deep inside systems: `if Features.on("endless_mode"): menu.add_button(...)`. When a flag has been `true` for a release and nobody wants it off, delete the flag and keep the code; when it has been `false` for two milestones, delete the feature.

## Second worked example: scoping a Roblox game to two weeks

**Goal:** a solo developer's Roblox "obby with a twist" (players paint platforms to change their properties) shipped in 14 days of part-time work (~40 h). Roblox removes store setup and engine work but adds live-service expectations, so scope focuses on the first 10 minutes and the return loop. Platform specifics: [[Making a Roblox Trend Game Fast]], [[Your First Roblox Game in a Weekend]].

**Pitch:** "Paint the course to make your own path: red bounces, blue slides, green sticks."

| Day | Hours | Deliverable | Cut line if behind |
|---|---|---|---|
| 1–2 | 6 | Painting mechanic on one test course (server-validated paint, 3 colours) | — (core) |
| 3–5 | 9 | 3 stages, checkpoints, stage counter, leaderstats | Stage 3 |
| 6–7 | 6 | Juice: paint splats, sounds, camera punch, mobile buttons | Camera punch |
| 8–9 | 6 | Save stage progress (session-locked data: [[DataStores, Session Locking and ProfileStore]]), daily reward | Daily reward |
| 10–11 | 6 | Thumbnail, icon, title, description, 3 private playtests (watch 2 on mobile) | — |
| 12–13 | 5 | Fixes from playtests, analytics events for stage reach | Analytics |
| 14 | 2 | Publish, post a short clip, collect first-day retention | — |

**Feature cost matrix (abridged)**

| Feature | Fun | Retention | Cost (h) | Decision |
|---|---|---|---|---|
| 3 paint colours | 3 | 1 | 6 | Must |
| 10 more stages | 2 | 2 | 15 | Could (post-launch update #1) |
| Trading painted skins | 1 | 2 | 20 | Won't (needs economy + anti-exploit) |
| Game pass: extra colour | 1 | 1 | 3 | Should (simple, server-checked) |

**Edge cases:** the server must own paint state (a client sending "paint platform 47 red" is validated against distance and cooldown); mobile players need the paint button within thumb reach; scope the first update before launch so the game's page shows activity in week 2. **Check it works:** after 14 days, a new player on mobile reaches stage 3 in under 10 minutes and returns the next day for the daily reward (D1 retention measured in the Creator Dashboard).

## Common AI mistakes with scope

| Mistake | Fix |
|---|---|
| Suggests extra systems ("add crafting, a skill tree and online co-op") when asked to improve a prototype | Improve the core verb's feel first; new systems only if the find-the-fun tests pass |
| Builds infrastructure first (save system, inventory, modding API) before the core loop | Greybox the loop in days 1–3; infrastructure when the slice needs it |
| Produces a 50-item feature list with no costs | Feature cost matrix with hours and a cut line |
| Estimates in "days" without the release work | Add the forgotten list (menus, settings, controller, store page…) and ~30% release work |
| Writes generic "fun" content (20 enemy types) | Fewer types × modifiers; content maths before content |
| Keeps a cut feature's half-finished code in the build | Flag it off or delete it; dead code breaks saves and tests |
| Agrees the dream RPG is feasible for game one | Point to the size table and propose a micro version of the same fantasy |
| Starts a jam game with an engine or language the developer doesn't know | Jam with known tools and a prepared jam kit |

## Pitfalls
- Spending the first jam day on menus and the engine instead of the core verb.
- Uploading in the last 10 minutes and hitting an itch.io slowdown.
- Download-only jam builds (far fewer ratings).
- "Just one more system" after alpha.
- Estimating only the gameplay and forgetting menus, saves, store page and ports.
- Never playtesting with strangers until launch.

## FAQ

**Which jam should I start with?** A 48–72 h itch.io jam with a theme and ratings (GMTK is the largest; smaller genre jams give more feedback per entry). Ship a web build (Part 1).

**Can I use code I wrote before the jam?** Most jams allow a personal template or kit (menus, audio manager, helpers) but not game-specific content; read each jam's rules, especially Ludum Dare's Compo.

**How small should my first commercial game be?** Small enough to plan for 3–6 months, knowing it will take 2–3× longer; one core mechanic with depth beats many systems.

**How do I decide what to cut?** Score features in the cost matrix, keep the Musts that serve the one-sentence pitch, and cut scope rather than moving the date (worked example).

**When should I kill a prototype?** After 2–4 weeks of iteration if playtesters don't want to keep playing and the hook gets no reaction; archive it and harvest the code.

**Is multiplayer really that expensive?** Yes for a first game: authority, prediction, lobbies, testing with latency and platform rules multiply work across every feature ([[Multiplayer Netcode]]).

**Should a jam game become a commercial game?** Only if comments are unusually strong ("I'd pay for this"), and only after re-scoping it as a new project with its own pitch and vertical slice.

**How do I stay motivated over months?** Weekly goals under a day each, regular playtests, and visible progress (clips, devlogs); see [[Focus, Time and Burnout for Part-Time Devs]].

**How do I estimate a game I've never made before?** Build the vertical slice, time it, and multiply by the number of content units in the content-maths table; then add 30% release work and a 2× buffer.

**When should I stop prototyping and start production?** When the find-the-fun tests pass with strangers, the vertical slice is done, and the content maths fits your calendar. Before that, production work is likely to be thrown away.

**Should I use an AI assistant to add features faster?** Use it to finish and polish what's planned (menus, settings, tests, bug fixes); don't let it widen the scope. Every new feature still costs art, UI, saves, balance and testing (section "Using an AI coding assistant without blowing scope").

**What jams run in 2027?** GMTK (usually summer, on itch.io), Global Game Jam (usually late January), Ludum Dare (check its site for the current schedule), and hundreds of itch.io jams every month. Exact 2027 dates were not confirmed when this note was updated.

## Unverified / changes fast
- GMTK 2026 entry count (secondary source); Ludum Dare and Global Game Jam 2027 schedules; Brackeys jam schedule.
- Godot `create_timer` argument order across versions.

- 2027 dates for GMTK, Global Game Jam and Ludum Dare.
- Content-maths hours per level/enemy are examples; measure your own with the vertical slice.

## Real-world references
- [[Talks, Courses and Channels Worth Your Time]] — GDC postmortems and game feel talks; GMTK's channel for jam context.
- [[Reading List - Books for App and Game Developers]] — "The Art of Game Design" and business books in the "Product, indie business and selling" section.
- [[Reference Repos - Godot, Unity and Indie Games]] — Godot "first game" demos and small genre kits that show what a finished small scope looks like.
- [[AI Task Brief and Acceptance Criteria Templates]] — brief templates that keep AI-assisted work inside a scoped list.
- GMTK Game Jam on itch.io — https://itch.io/jam/gmtk-2025
- Ludum Dare — https://ludumdare.com/
- Global Game Jam — https://globalgamejam.org/

- [[Making a Roblox Trend Game Fast]] and [[Your First Roblox Game in a Weekend]] — the Roblox side of tight scoping.

## Sources
- https://itch.io/jam/gmtk-2025/entries (2025 entry count)
- https://itch.io/post/13677016/view-in-topic
- https://gamedev.net/news/4303/ (via search result summary; 2026 entry count)
- https://ludumdare.com/resources/archive/rules-2017/ (compo vs jam rules)

- Practitioner rules of thumb collected in this note (content maths, find-the-fun tests) are derived from common indie postmortem advice; no single source, so treat numbers as starting points.

## Related
- [[Build a Small Game Start to Finish in Godot]] · [[Game Engine Picker]] · [[Marketing an Indie Game]]
- [[What to Build - Small Dev Takeaways]] · [[Core Loops, Progression and Rewards]] · [[MVP Scoping and Estimation]]
- [[Finishing, Shipping and Killing Projects]] · [[Solo Planning and Task Management]] · [[Focus, Time and Burnout for Part-Time Devs]]
- [[Game Testing and QA]] (playtest script, smoke tests) · [[Tilemaps and Level Design Workflow]] (greyboxing)
- [[Game Engines & Gamedev MOC]]
