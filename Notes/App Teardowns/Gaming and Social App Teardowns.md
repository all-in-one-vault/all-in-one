---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, teardown, gaming]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of the apps gamers keep open all day — Discord, Steam, Medal.tv, Wallpaper Engine, Rainmeter, Lively Wallpaper — plus compact teardowns of games and Roblox experiences that hold players (Grow a Garden, Steal a Brainrot, Adopt Me!, Pet Simulator 99, Fortnite, Balatro, Wordle, Among Us) with Luau/JS build snippets, and a Discord-bot cross-reference."
use-when: ["building a gaming utility, wallpaper or desktop-customisation app", "adding cosmetics, an earn-only currency or a recap to a gaming tool", "building a replay buffer or clip sharing", "planning a Steam release and its refund window", "designing a community content gallery"]
level: intermediate
stack: [windows, steamworks, directx, webview2, winui3]
---

# Gaming and Social App Teardowns

> [!summary] TL;DR
> - Gamers pay for **identity** (profiles, frames, themes, badges) far more readily than for function — Discord Nitro, Steam Points Shop and Medal Premium all sell looks.
> - **Community content** (Steam Workshop, Rainmeter skins) is the strongest long-term retention engine — but only with a **content filter that defaults to safe** (Wallpaper Engine's top complaint is NSFW content).
> - **Performance trust is table stakes** for anything always running: auto-pause in fullscreen, GPU encoding, clean uninstall. Medal's worst reviews are all CPU load and uninstall.
> - **One key to capture** (Medal F8) and **auto-highlights** are the clipping hooks; a **watermark on free exports** is the upsell.
> - Steam's **14-day / under-2-hours refund rule** means a Steam utility must deliver its "wow" in the first session.
> - Cheap one-time pricing on Steam works: Wallpaper Engine **$4.99**, 97% positive of ~236k reviews.
> - Games that hold players share a handful of moves: **time that passes while away**, **shared scheduled moments**, **a visible rarity ladder**, **spectacle in the maths** and **cosmetics, not power, for money** (new section).

## Use this note when
- You are building a gaming utility (display, performance, capture, wallpaper, overlay) or a desktop customisation tool.
- You want to add cosmetics, earn-only points, a yearly recap or a share loop to a gaming app.
- You are planning to sell on Steam and need to know what its platform gives you.
- **Read instead:** [[Gaming Companion and Creator Economy Teardowns]] for NVIDIA App, Xbox Game Bar, Steam Deck/Decky and creator payouts; [[Peripheral and Hardware Suite Teardowns]] for Razer Synapse, G HUB, iCUE and Afterburner; [[Creator and Streaming Tool Teardowns]] for OBS, Streamlabs and Stream Deck; [[Gaming Utility Teardowns]] for vibranceGUI, AMD Adrenalin, Process Lasso, Playnite.

**Block order for every app:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What users say · What to steal · What to avoid. Marks: (v) verified on an official page, (gk) general knowledge, (3p) third-party only, **unverified**. Effort S/M/L as in [[Feature Ideas Bank]].

---

## Comparison table

| App | Category | Price (2026-11) | Top hook | Main psychology | Paid line | Biggest complaint |
|---|---|---|---|---|---|---|
| Discord | Voice/chat community | Free; Nitro Basic $2.99/mo, Nitro $9.99/mo (v) | Friends are in voice right now | Relatedness; social presence | Cosmetics, uploads, HD stream | Age verification, monetisation push (3p) |
| Steam | Store/library/community | Free client; 30% store cut (gk) | Achievements, Workshop, Replay | Collection; mastery | Games; Points as loyalty | — (platform) |
| Medal.tv | Game clipping | Free; Premium price not shown (v) | F8 saves the last 30 s | Peak moments; social proof | No watermark, any length | CPU/GPU load, uninstall (3p) |
| Wallpaper Engine | Animated wallpaper | $4.99 one-time (v) | Endless Workshop content | Variable reward; collection | The app itself | NSFW content filter (v) |
| Rainmeter | Desktop skins | Free, GPL (v) | Rice your desktop | Identity; IKEA effect | None (donations) | Learning curve (gk) |
| Lively Wallpaper | Animated wallpaper | Free, GPL-3.0 (v) | "No features behind a paywall" | Reciprocity; trust | None (donations) | Smaller library (gk) |

---

## Discord

**What it is.** Voice, video and text hangouts for communities and friend groups, centred on gaming.

**Who uses it.** Gamers first, then study groups, creators' communities, open-source projects and Roblox/Minecraft players (a large teen audience — gk).

**Business model & price (2026-11, discord.com/nitro — v).** Nitro Basic **$2.99/month** (custom emoji anywhere, 50 MB uploads, custom app icons). Nitro **$9.99/month** (1 GB uploads, HD streaming, colour themes, custom profiles, 2 Server Boosts + 30% off extra Boosts, 20% more Orbs, Xbox Game Pass Starter Edition in some regions). Prices vary by country; no US list-price change through Oct 2026 per trackers (3p). A Black Friday offer gave 10,000 Orbs for joining Nitro by 30 Nov 2026. Other revenue: the Shop (decorations, effects, nameplates), sponsored **Quests**, and **Nitro Rewards** partner perks (launched May 2026).

**Core loop.** *Trigger:* a friend pings, goes live, or a badge appears → *Action:* open and drop into voice → *Reward:* social presence, jokes, unpredictable chat → *Investment:* servers joined, roles, custom profile, emoji, Orbs balance.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Voice channels you can drop into; Go Live screen share | Your friends are *there*; leaving means leaving them | Relatedness (SDT); social presence |
| Profile customisation — per-server profiles, themes, banners, animated avatars, decorations, nameplates, profile effects, entrance sounds, display-name styles | Users spend money to look a certain way to friends | Identity / self-expression; signalling |
| **Orbs** from **Quests** (accept, meet the watch/play requirement, Claim Reward), spent in "Orbs Exclusives"; Orbs don't expire; Nitro gets 20% more | Turns ads into rewards | Variable reward; endowed progress |
| Server Boosts | Status and community investment | Reciprocity; status |
| Custom emoji everywhere, Super Reactions | Inside jokes travel between servers | Belonging |
| Nitro Rewards (May 2026) | Makes the sub feel like a bundle | Perceived value (bundling) |

**Onboarding (gk).** Most users arrive through an **invite link** — join a friend's server first, create an account second. The server's own welcome screen and rules channel onboard you; Discord's job is to get you into voice. Invite-first onboarding is why Discord barely needs marketing.

**UI look.**
- *Layout:* three columns — server icon rail (left, 72 px — gk), channel list, chat; member list on the right.
- *Colours:* **Blurple `#5865F2`**, Light Blurple `#E0E3FF` (v, discord.com/branding). Dark theme default; dark surfaces around `#313338` / `#2B2D31` (gk — **unverified**). Colour app themes and custom app icons are Nitro perks.
- *Type:* "gg sans" for UI (gk); Ginto for marketing (gk).
- *Motion:* animated emoji, profile effects, entrance sounds — lots of small motion.

**Tech stack (gk).** Electron desktop app with React; Elixir backend for real-time; Rust and C++ for voice/video; WebRTC-based media.

**What users say.** 2026 backlash centred on **global age-verification** plans (users urged Nitro cancellations) and a sense of a growing monetisation push (shop, ads-as-Quests) (3p). Regional price rises (e.g. Turkey) drew support-forum complaints. Praise remains for voice quality and "where my friends are" (gk).

**What to steal**
- **Cosmetic identity sold separately from function** — keep the tool free, sell frames and themes.
- Earn-only currency without a server — **S**: a local HMAC-signed ledger of points earned from in-app achievements, spent only on local cosmetics (fine while nothing is tradeable).
- Cosmetic store with accounts — **M–L**: `items(id, type, rarity, price_orbs, price_cash, asset_url)`, `entitlements(user, item, source)`, and a renderer that applies frames/themes.
- Invite links — **S** if you have a share page: `app://join/<code>` + a web fallback.

**What to avoid.** Letting the shop and sponsored quests crowd the core experience; surprising users with identity checks — announce policy changes early and explain them.

---

## Steam (client + community)

**What it is.** The PC game store, library and community — the default home of PC gaming, and a sales channel for utilities.

**Who uses it.** Almost every PC gamer; utility makers (Wallpaper Engine, Lossless Scaling) who want built-in payment, updates and reviews.

**Business model & price (2026-11).** Free client; Valve takes a revenue share on sales (30%, dropping at revenue tiers — gk). Steam Points are a loyalty reward on purchases. Workshop supports paid content for some games only (Valve's 2015 paid-mod attempt for Skyrim drew backlash and was reversed — gk). Refunds: any game or software within **14 days of purchase and under 2 hours played** (v).

**Core loop.** *Trigger:* sale notification, friend activity, wishlist discount → *Action:* buy and launch → *Reward:* the game, achievements popping, points → *Investment:* library size, achievements, profile level, Workshop subscriptions.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Achievements** with global unlock percentages | Rare ones are bragging rights | Collection; competence; scarcity |
| **Steam Workshop** — subscribe and Steam downloads and auto-updates; Collections; dependencies auto-subscribed (v) | Community content keeps games alive for years | Variable reward; social proof |
| **Points Shop** — animated avatars, frames, backgrounds, stickers, startup animations; non-tradable, never expire (v) | Spending money earns cosmetics | Endowed progress; identity |
| **Steam Replay** — yearly recap: games, most-played, genres, achievements, comparison; shareable image/link with visibility (public/friends/private) and a **profile badge** for viewing (3p) | A reason to open and share once a year | Identity; peak-end rule |
| Profile showcases, levels and badges | Your profile is a trophy case | Collection; signalling |
| 2-hour refund window | Lowers purchase risk → impulse buys | Risk reversal |
| Seasonal sales (Summer, Winter, Next Fest) | Shared events with countdowns | Scarcity; FOMO |

**Onboarding (gk).** Create account → install client → library is empty until you buy or claim a free game; the store front page is the onboarding.

**UI look.**
- *Layout:* store with big capsule art and carousels; library with a "recent games" shelf, collections and a game page with activity feed.
- *Colours:* dark blue-grey store background around `#1b2838` and a blue accent around `#66c0f4` (gk — **unverified**).
- *Type:* "Motiva Sans" in the client (gk).
- *Motion:* subtle; overlay (Shift+Tab) slides in over the game.

**Tech stack (gk).** Client UI is web-based (Chromium Embedded Framework, React since the 2023 redesign); Steamworks SDK in C++ for achievements, cloud saves, overlay, Workshop.

**What to steal**
- If you sell on Steam, achievements, cloud saves, Workshop and overlay come almost free via Steamworks (**S–M** each).
- Achievements in a non-Steam app — **S**: JSON definitions + local unlock timestamps; show "% of users" only with opt-in telemetry.
- **Year-in-review with a badge for opening it** and a share image with privacy controls.
- Design onboarding to prove value well inside **2 hours** (see [[Onboarding Patterns That Work]]).

**What to avoid.** Paid mods without community buy-in (2015); a utility whose value takes longer than the refund window to appear.

---

## Medal.tv

**What it is.** Always-on game clipping: press a key to save what just happened and share it instantly.

**Who uses it.** Competitive and casual players (Fortnite, Valorant, LoL, Apex, CS, Roblox — gk) who want clips without learning OBS.

**Business model & price (2026-11, medal.tv/premium — v).** Free on PC and mobile with ads and limits. **Premium has a 14-day free trial**; the page shows no price (third-party listings say ~$9.99/month or ~$7.99/month yearly — **unverified**). Free: uploads up to **20 minutes** and **1080p**, watermark on downloads, ads. Premium: no watermark, any length, original quality, unlimited cloud storage, links that never expire, no ads, auto subtitles, GIF avatars/banners, custom clip notification sounds, animated profile background, an "evolving" premium badge.

**Core loop.** *Trigger:* something great or funny happens in a match → *Action:* F8 → *Reward:* a clip waits; friends react in the feed → *Investment:* clip library, followers, profile cosmetics.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Background recording of the last ~30 s; **F8 to clip** | One key captures a memory | Peak moments; reduced effort |
| **Auto-clipping** of highlights in dozens of games | Clips appear you didn't ask for | Variable reward; delight |
| Built-in editor: trim, mute apps, stickers, captions, montages | Keeps users in the app | Convenience |
| Instant share link; feed with comments | Clip → share → reactions → clip more | Social proof; reciprocity |
| Quests with reward backgrounds (Premium claims for 30 days after) | A reason to open between sessions | Goal-setting; FOMO |

**Onboarding (gk).** Install → sign in (Google/Discord) → pick games → recording starts in the background; a toast teaches F8 on first game launch.

**UI look (gk).** Dark gaming UI with a clip gallery and social feed; accent colours vary; in-game toast notifications (overlay look **unverified**).

**Tech stack (gk — unverified).** Electron app with a native capture/encode service.

**What users say (Trustpilot, mixed).** Praise for the free tier and support. Complaints: **CPU/GPU load** (lag and input delay), **more ads lately** (Medal says sponsored placements keep it free), difficulty **uninstalling** (some say it reinstalled itself), occasional corrupted clips and crashes in some UE5 games.

**What to steal**
- **Watermark on free exports** — free users advertise you; paying removes it.
- Replay buffer — **L**: Windows.Graphics.Capture or DXGI Desktop Duplication → hardware encoder (NVENC/AMF/QuickSync via FFmpeg or Media Foundation) into a ring buffer of ~30 s of encoded packets; on hotkey, mux to MP4. Keep encoding on the GPU. See [[Launchers, Capture and Integrations]] and [[Screen Capture and Recording Tools Build Guide]].
- Auto-highlights per game — **L** (per-game event detection).

**What to avoid.** An uninstall that doesn't fully uninstall — it poisons reviews. Ads inside a performance-sensitive tool.

---

## Wallpaper Engine

**What it is.** Animated wallpapers for Windows with a giant Steam Workshop library and a built-in editor.

**Who uses it.** PC gamers and anime/aesthetic fans customising their setups; creators who make wallpapers.

**Business model & price (2026-11, Steam — v).** One-time **$4.99 US / £4.49 UK**, install on any number of PCs. **Overwhelmingly Positive: 97% of 235,926 English reviews; 96% of 6,487 in the last 30 days.** Released 16 Nov 2018. Free Android companion app.

**Core loop.** *Trigger:* boredom with your desktop, a new anime season, a friend's setup → *Action:* browse Workshop, subscribe → *Reward:* instant new look (you never know what's trending) → *Investment:* subscriptions, playlists, your own creations and their subscriber counts.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Steam Workshop with "hundreds of thousands" of free wallpapers (v) | Always something new | Variable reward; collection |
| Built-in editor; types Scene (editor), Web (HTML/CSS/JS), Video (.mp4) (v) | Creators become a content engine | IKEA effect; status via subscribers |
| Auto-pause while gaming / maximised apps / on battery; per-app rules | Removes the main reason to uninstall | Trust; reduced risk |
| Mouse-reactive wallpapers, multi-monitor, Razer Chroma / Corsair iCUE | Fits gamer setups | Delight |
| Android companion app | Identity across devices | Consistency |

**Onboarding (gk).** First run asks quality preset (performance vs quality), then shows a curated starter set; Workshop is one tab away.

**UI look (gk).** Browser-style grid of thumbnails with filters, preview on hover, properties panel on the right with sliders and colour pickers; dark blue-grey theme.

**Tech stack (gk).** Native C++ with its own renderer (DirectX 11); web wallpapers via Chromium (CEF); video via Media Foundation/mpv.

**What users say (Steam negatives, recent).** Most common complaint: **NSFW-heavy Workshop content** and an inadequate filter (embarrassing in shared spaces); then crashes/overheating, "boring", no Linux support. Positives centre on price-to-joy ratio and library size.

**What to steal**
- **"Pause when a game is fullscreen" on by default** — any always-running gaming utility needs it.
- Wallpaper host — **M**: find the `WorkerW` window behind desktop icons (send `0x052C` to `Progman`) and parent a borderless render window to it; render video with Media Foundation/libmpv or web with WebView2.
- Pause rules — **S**: watch the foreground window (`SetWinEventHook(EVENT_SYSTEM_FOREGROUND)` or ~1 s poll); pause if it covers the monitor or matches a rule; also on battery via `GetSystemPowerStatus`.
- **Default-safe content rating** (**S** but essential): "Everyone" by default; Mature hidden unless opted in.
- Creator economy details: [[Gaming Companion and Creator Economy Teardowns]].

**What to avoid.** Hosting community content without mandatory ratings and a report button; GPU-heavy defaults on laptops.

---

## Rainmeter

**What it is.** A free desktop customisation engine: skins for clocks, meters, visualisers and full desktop themes.

**Who uses it.** "Desktop ricers", streamers and people who like glanceable stats; skin authors on DeviantArt and r/Rainmeter.

**Business model & price (2026-11).** Free, GPL v2, since 2001 (v). Latest 4.5.28 (Oct 2026), 5.0 RC in progress (v). Creators earn via donations/Patreon (gk).

**Core loop.** *Trigger:* seeing someone's setup on r/Rainmeter or DeviantArt (gk) → *Action:* download a `.rmskin`, tweak → *Reward:* a desktop that's "yours" → *Investment:* hours of tweaking, your own published skins.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Community skins (mnml UI, Cleartext, Cloudy, VisBubble…) | Endless looks | Collection; identity |
| Simple INI skin language; Lua scripting | Users become creators | IKEA effect; competence |
| Hardware meters (CPU, RAM, network) on the desktop | Ambient, glanceable value | Mere-exposure |
| `.rmskin` packages from the built-in Skin Packager; double-click install, optional load-after-install (v) | One-file sharing that feels official | Trust; reduced effort |
| Showcase of user desktops; forum; Discord | Inspiration loops | Social proof |

**Onboarding (gk).** Installs with the default "illustro" skins so the desktop changes immediately; the Manage window is the learning space.

**UI look.** No real app UI — the desktop *is* the UI; a tray icon and a Manage window (with "Create .rmskin package…").

**Tech stack (gk).** Native C++/Win32 with GDI+/Direct2D rendering; INI configs; Lua; C/C# plugins.

**What to steal.** A **widget/skin format users can write themselves** — **M**: JSON manifest (name, version, author, licence, size, refresh_ms, data sources) + HTML/CSS or XAML template; package as a renamed zip with metadata your app validates (a plain renamed zip won't install, which stops broken uploads). **One-file package with a licence field.**

**What to avoid.** A text-file-only skin language scares newcomers; offer a visual editor or templates for v1 users (inference).

---

## Lively Wallpaper

**What it is.** A free, open-source animated wallpaper and screensaver app for Windows.

**Who uses it.** People who want Wallpaper Engine-style desktops for free; developers who script their setup.

**Business model & price (2026-11).** Free (GPL-3.0); Microsoft Store (Windows 10 1809+) and installer; donations. ~20.2k GitHub stars (v). "No features behind paywall" (v).

**Core loop.** *Trigger:* want a fresh desktop → *Action:* pick from library, drop a video/URL/shader → *Reward:* live desktop → *Investment:* library, per-app rules, screensaver setup.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Video/GIF, web pages, Shadertoy, Unity/Godot games as wallpaper; ML-based dynamic wallpapers (v) | Variety and delight | Novelty |
| Pause on fullscreen app, battery, remote desktop; rules per foreground app (v) | Trust on performance | Risk reduction |
| Any wallpaper as a screensaver, multi-monitor (v) | More value from the same library | Perceived value |
| CLI and API (scripts/AutoHotkey; hardware and audio data for devs) (v) | Power users extend it | Autonomy |
| No paywall | Goodwill; word of mouth | Reciprocity |

**Onboarding (gk).** Library pre-filled with sample wallpapers; set one with a click.

**UI look.** WinUI 3 (Fluent) app with library grid, customise panel, Mica background (WinUI 3 confirmed on GitHub; layout gk).

**Tech stack.** C#/.NET with WinUI 3 (v); web wallpapers via WebView2/CEF (gk); mpv for video (gk).

**What to steal.** A **CLI/automation hook** — **S**: parse args in your single-instance app and forward them to the running instance over a named pipe (see [[Tray Startup Single Instance and Hotkeys]]).

**What to avoid.** Competing on library size against a paid Workshop — compete on openness and automation instead.

---

## Games and Roblox experiences that hold players (new, 2026-12-01)

The apps above are where gamers *hang out*; the games below are what they *come back to*. Each gets a compact teardown: loop, hooks, monetisation, UI details, what to steal and how to build it. Marks as above; player counts are from third-party trackers unless marked.

### At a glance

| Game | Platform | Loop in one line | Top hook | Paid line | Steal this |
|---|---|---|---|---|---|
| Grow a Garden | Roblox | plant → wait (even offline) → harvest → sell → better seeds | real-time growth + rotating shop + weather mutations | skip timers, restock seeds, pets (gk) | **timers that run while away** + **shared scheduled events** |
| Steal a Brainrot | Roblox | buy units off a conveyor → they earn in your base → steal or defend | other players can take your stuff | lock time, luck, units (gk) | **loss you can prevent** + base defence windows |
| Adopt Me! | Roblox | care for a pet → it ages → trade and combine | pets grow through care tasks; neon/mega upgrades (gk) | eggs, pets, vehicles (gk) | **nurture progression** + combine-to-upgrade |
| Pet Simulator 99 | Roblox | break coins → hatch eggs → stronger pets → new zones | huge/exclusive pets with real trading value (gk) | exclusive eggs, boosts (gk) | **collection with visible rarity tiers** |
| Blox Fruits | Roblox | grind levels → find/buy fruits → new seas | random fruit spawns + powerful abilities (gk) | permanent fruits, passes (gk) | **world spawns that create stories** |
| Dress to Impress | Roblox | themed round → dress → runway → vote | social judging every few minutes (gk) | VIP items, passes (gk) | **short rounds with a public verdict** |
| Brookhaven RP | Roblox | free-form roleplay in a town | houses, cars, jobs as props for play (gk) | premium houses/vehicles passes (gk) | **toys, not rules** — props that create play |
| Fortnite | PC/console/mobile | drop → loot → last one standing; plus Creative | seasons, rotating Item Shop, cosmetics only (gk) | V-Bucks, Battle Pass, Crew sub (gk) | **season cadence** + **cosmetics-only economy** |
| Clash Royale | Mobile | 3-minute duel → trophies → unlock cards | short matches, deck building (gk) | Pass Royale, gems (gk) | **session length fits a queue** |
| Balatro | PC/console/mobile | build a poker deck → beat blinds → break the numbers | joker synergies; score counting as spectacle (gk) | premium one-time (gk) | **juicy score tally** + "one more run" |
| Vampire Survivors | PC/console/mobile | survive 30 min → level up → evolve weapons | auto-attack, screen fills with power (gk) | cheap premium + DLC (gk) | **power fantasy ramp** + unlock grid |
| Wordle | Web | one puzzle a day → share result | daily scarcity + spoiler-free emoji grid (gk) | NYT Games sub (gk) | **one-a-day + share card that shows effort, not answer** |
| Among Us | All | tasks → body found → meeting → vote | social deduction; talking *is* the gameplay (gk) | cosmetics (gk) | **meetings as a mechanic** |

### Grow a Garden (Roblox)

**What it is.** A farming idle game: buy seeds, plant them on your plot, wait for them to grow in real time, harvest and sell, buy rarer seeds, gear and pets.

**Scale.** Peaked around **21–22 million concurrent players in June 2025** per third-party trackers (RoMonitorStats/Rolimon's via PocketGamer.biz and PC Gamer); sources differ on the exact figure (3p). Roblox's whole-platform peak of ~47.3 million in 2025 was driven largely by it and Steal a Brainrot (3p).

**Hooks (gk unless marked).**

| Hook | How it works | Psychology |
|---|---|---|
| Real-time growth that continues offline | plants keep growing when you leave | appointment mechanic; endowed progress |
| Rotating seed and gear shop | stock refreshes on a short timer; rare seeds appear rarely | variable reward; scarcity |
| Weather and mutations | server-wide events multiply crop value | shared anticipation; "be online when it happens" |
| Scheduled live events with the developers | weekly events with exclusive spawns drive peaks | event FOMO; community ritual |
| Pets that boost the garden | collection + optimisation | competence; collection |
| Visiting other gardens | showing off and comparing | social comparison |

**UI details worth copying.** Big chunky buttons with dark outlines, a shop countdown always visible, colour-coded rarity text, simple HUD (currency top, actions bottom), stock that visibly "sells out".

**What to steal and how to build it.**
- **Server-time timers that run while away (S).** Store `plantedAt` (server `os.time()`) and `growSeconds`; compute progress on join. Never tick a counter in a loop.
- **Global restock rotation (S).** Every N minutes, all servers show the same stock by seeding the RNG with the time window (code below) — players compare shops across servers, which creates talk.
- **Scheduled events (M).** Weekly timed events announced in-game and on the group/Discord; see [[Analytics, Live Ops and Events]] and [[MemoryStore and MessagingService]].

**What to avoid.** Selling skips for timers you made punishing; unclear odds on paid randomness ([[Monetisation Policy, Safety and Age Rules]]); real-money trading of in-game items (against Roblox terms — gk).

```lua
--!strict
-- ServerScriptService/ShopRotation.lua — same stock on every server for each 5-minute window.
-- Not run — check before use.
local ShopRotation = {}

local WINDOW = 5 * 60
type Item = { id: string, weight: number }

local POOL: { Item } = {
	{ id = "Carrot", weight = 60 }, { id = "Tomato", weight = 25 },
	{ id = "Mango", weight = 10 }, { id = "Dragonfruit", weight = 4 }, { id = "Moonmelon", weight = 1 },
}

local function pick(rng: Random): string
	local total = 0
	for _, it in POOL do total += it.weight end
	local roll = rng:NextNumber() * total
	for _, it in POOL do
		roll -= it.weight
		if roll <= 0 then return it.id end
	end
	return POOL[1].id
end

-- Returns the stock list and seconds until the next restock.
function ShopRotation.current(slots: number): ({ string }, number)
	local now = os.time()                      -- UTC seconds, identical across servers (within clock skew)
	local window = now // WINDOW
	local rng = Random.new(window * 7919)      -- deterministic seed per window
	local stock = {}
	for i = 1, slots do stock[i] = pick(rng) end
	return stock, WINDOW - (now % WINDOW)
end

return ShopRotation
```

```lua
--!strict
-- Offline growth: progress is computed from timestamps, so nothing runs while the player is away.
local function growthProgress(plantedAt: number, growSeconds: number, now: number?): number
	local t = (now or os.time()) - plantedAt
	return math.clamp(t / growSeconds, 0, 1)   -- 1 = ready to harvest
end
```

### Steal a Brainrot (Roblox)

**What it is.** Buy characters as they pass on a conveyor; they generate money in your base; other players can run in and carry yours away while you defend or lock your base for a short time.

**Scale.** Reported as the second Roblox game to pass **20 million concurrent players** in 2025 (3p, PocketGamer.biz).

**Hooks (gk).** Loss aversion (your earners can be stolen), short base-lock windows that create tension, meme characters that spread on TikTok, constant small decisions (buy now or wait for a rarer one on the belt).

**What to steal (M).** A **protectable asset** with a visible lock timer, and an earnings ticker in the base. **Build notes:** server owns every unit and position; stealing is a server-validated carry state; locks are server timestamps; rate-limit remotes ([[Client-Server Architecture and Remote Security]], [[Common Roblox Exploits and How to Stop Them]]).

**What to avoid.** Griefing with no recovery — give new players a protected start and catch-up income; younger audiences need clear, non-predatory paid items ([[Dark Patterns and Ethical Monetization]]).

### Adopt Me! and Pet Simulator 99 (Roblox) — two ways to do pets

| | Adopt Me! (gk) | Pet Simulator 99 (gk) |
|---|---|---|
| Progression | nurture: pets age through care tasks | power: pets raise damage/earnings to open zones |
| Upgrade | combine several fully-grown pets into a glowing variant | golden/rainbow variants; huge pets as chase items |
| Social | trading is the end-game; houses for showing off | trading plaza; leaderboards; exclusives as status |
| Feel | cosy, roleplay | number-go-up, fast |
| Steal | **care tasks as daily reasons to return** | **clear rarity ladder + chase item** |

**Build it (M–L):** [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] for eggs and pets, [[Trading System Walkthrough]] for safe trades, [[DataStores, Session Locking and ProfileStore]] so pets are never duplicated or lost.

### Fortnite — the season machine

**Hooks (gk).** Seasons that change the map and loot; a Battle Pass you can partly pay for by playing; an Item Shop that rotates daily so "it's in the shop today" becomes news; cosmetics only (no pay-to-win); Creative/UEFN islands bring user content.

**Steal.** A **season calendar** (8–12 weeks) with a visible end date, a free track and a paid track, and a rotating shop. For small teams: one **mini-season every 4–6 weeks** with 10 tiers is enough. Rules: never sell power, show the end date, and let earned premium currency partly pay for the next pass (reciprocity). See [[Core Loops, Progression and Rewards]].

### Balatro and Vampire Survivors — premium indie lessons

- **Score as spectacle (S):** Balatro's tally counts up chip by chip with rising pitch and shaking numbers (gk). Copy: animate the *calculation*, not just the result — each multiplier pops in turn with a 60–120 ms stagger and a pitch step. Recipe in [[Delight and Polish Details]] (11.3) and [[Game Feel and Juice]].
- **Power ramp (M):** Vampire Survivors starts weak and ends with a screen full of effects (gk). Copy: plan the last 20% of a run to feel absurd; unlocks are a grid of silhouettes so players see what's left.
- **Short runs, permanent unlocks:** both give "one more run" sessions of 20–30 minutes and a reason to start another.
- **Price:** both launched cheap (single-digit or low-teens USD/GBP/EUR — gk); see [[Monetisation for Premium PC Games]].

### Wordle — the share loop in its purest form

**Hooks (gk).** One puzzle a day for everyone (scarcity + shared conversation), a **spoiler-free emoji grid** that shows *how* you did without the answer, and a streak.

**Steal (S).** A daily seed shared by all users (`dayIndex = floor((utcNow - epoch) / 86400)`), a share string built from emoji, and copy-to-clipboard with a toast. Works in Discord bots (`/daily-puzzle`), Roblox (daily obby seed) and web apps alike.

```js
// Spoiler-free share text, Wordle-style. Not run — check before use.
export function shareText(gameName, dayIndex, rows) {
  // rows: array of arrays with 'hit' | 'near' | 'miss'
  const map = { hit: '🟩', near: '🟨', miss: '⬛' };
  const grid = rows.map(r => r.map(c => map[c]).join('')).join('\n');
  return `${gameName} #${dayIndex} ${rows.length}/6\n\n${grid}`;
}
```

### Among Us and social deduction — the meeting mechanic

**Steal (M).** A short, timed group discussion phase that pauses play and ends in a vote. It turns chat into gameplay and gives quiet players a moment. Works in Roblox party games ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]) and Discord Activities ([[Discord Activities, User Apps and the Embedded App SDK]]).

### Discord bots that people keep (cross-reference)

Full teardowns live in [[Discord Bot Teardowns - What the Top Bots Do Right]]. The one thing to steal from each well-known bot:

| Bot | Steal |
|---|---|
| MEE6 | levels + leaderboard as a server-wide habit — but don't paywall basics that used to be free |
| Carl-bot | reaction/button roles as infrastructure admins never remove |
| Dank Memer | personality in every reply; currency with many small sinks |
| Pokétwo | the spawn → race → collect loop in chat |
| Ticket Tool / Tickets | one panel, one button, a private thread — boring and essential |
| Statbot | a daily dashboard that makes admins come back |

Monetisation and growth patterns: [[Discord Bot Monetisation and Growth]].

### What repeats across the games that hold players

| Pattern | Seen in | Build note |
|---|---|---|
| **Time that passes while away** | Grow a Garden, Adopt Me! | store timestamps, compute on load |
| **Shared moments on a schedule** | Grow a Garden events, Fortnite seasons, Wordle daily | one clock (UTC) and seed for everyone |
| **Something to lose or protect** | Steal a Brainrot | protect new players; make loss recoverable |
| **Visible rarity ladder + chase item** | Pet Sim 99, Blox Fruits | 5–7 tiers, colour-coded, odds shown |
| **Spectacle in the maths** | Balatro, simulators | animate the calculation |
| **Short sessions that chain** | Clash Royale, Balatro, Dress to Impress | 3–30 min rounds, "again" button |
| **Talk is the game** | Among Us, Dress to Impress, Brookhaven | voting, meetings, props |
| **Cosmetics, not power, for money** | Fortnite, Discord | identity sells; power purchases poison fairness |

## Patterns across this group

| Pattern | Who | Cheapest version for a solo dev |
|---|---|---|
| Identity is the paid product | Discord, Steam Points, Medal Premium | Paid themes/badges in a free tool |
| Community content engine | Steam Workshop, Wallpaper Engine, Rainmeter | Versioned JSON presets + import/export |
| Performance trust | Wallpaper Engine, Lively | Pause in fullscreen ON by default |
| One-key capture | Medal | Hotkey that saves current state/profile |
| Year-in-review | Steam Replay | Local stats → share card |
| Earn-only currency | Discord Orbs, Steam Points | Local signed points ledger for cosmetics |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to an indie game, a desktop-widget tool and a Discord bot

**Hook 1 — Steam Workshop / Wallpaper Engine → level gallery (v2), starting as share codes (v1), in a Godot/Unity puzzle-platformer.**
- v1 (S): every player-made level has *Share* → copies a code like `LVL1-7A3F9C-K2` (Base32 of a compressed JSON `{v:1, tiles:[…], par:42, seed:1337}` + 4-char checksum). *Import code* on the level-select screen accepts paste; a preview shows the thumbnail, par time and author before Play.
- v2 (L): an in-game gallery (top 20 by plays, sort *Top this week / Newest*), each card 280×160 with thumbnail, level name, author handle, play count and a 5-star rating. **Ratings and a difficulty tag are mandatory on upload**; reported items hidden after 3 reports pending review — the Wallpaper Engine content-filter lesson applied to user levels (spam, offensive names, impossible levels).
- If on Steam: use **Steam Workshop** itself (`ISteamUGC`) instead of a custom server — free hosting, moderation tools and Steam login.

**Hook 2 — Wallpaper Engine/Lively "pause in fullscreen" → explicit performance-trust rules (desktop-widget tool: clock, weather, system meters).**
- Settings → Performance: `Pause when a game is fullscreen` (on), `Pause on battery` (on), `Pause in these apps` list. For a widget tool, "pause" means: stop animations and data polling, keep the last values on screen, and hide entirely over exclusive-fullscreen games.
- Status line at the bottom of the main window (12 px): "Idle · 0.0% CPU · 38 MB" refreshed every 5 s while the window is open, never while closed.

**Hook 3 — Steam Replay / Discord Orbs → earn-only cosmetics without money (Discord community bot).**
- Ledger in the bot's database: `PointsEvent { GuildId, UserId, Kind: "message"|"eventJoined"|"weekStreak", Points, AtUtc }`, with per-user rate limits so spam doesn't pay.
- Earn: 1 point per minute-spaced message (max 50 a day), 50 for joining a server event, 100 for 4 weeks in a row. Spend: role colours (6), profile-card backgrounds (4), and a "supporter" badge for servers on premium. **Cosmetics only; nothing that affects permissions or moderation.**
- Shop UI: `/shop` replies with a 3-column embed grid of items, price in points, and an `Equipped` marker; the web dashboard mirrors it as 160×120 cards.

**Security-tool note:** of these, only share codes translate — and only for *non-secret* settings (e.g. a file encryptor's compression and naming presets). Never share secrets or keys by code.

## Pitfalls
- **Always-on app with no pause rules** → "it lags my games" reviews. Ship pause-in-fullscreen and on-battery rules ON.
- **Uninstall that leaves services or reinstalls** → the angriest reviews (Medal). Test uninstall on a clean VM.
- **Community content with no rating gate** → NSFW complaints (Wallpaper Engine). Make ratings mandatory on upload.
- **Ads in a performance tool** → users blame the free tier for lag.
- **Cosmetics that touch function** → pay-to-win accusations. Keep paid items visual only.
- **Steam refund window ignored** → refunds before users find the value. Put a health check and demo in the first five minutes.
- **Hotkey clashes** with F8 (Medal), Alt+Z (NVIDIA), Win+G (Game Bar), Shift+Tab (Steam).

## FAQ

**Should a gaming utility launch on Steam?** Yes if the effect is visible in-game and the price is $4.99–$9.99; Steam gives discovery, payment, updates and Workshop. Plan for the 14-day/2-hour refund rule. See [[Steam Tools Build Guide]] and [[Where to Sell Desktop Software]].

**What do gamers actually pay for?** Identity and convenience: cosmetics (Nitro, Points Shop), no watermark and longer clips (Medal Premium), or a cheap one-time tool that clearly works (Wallpaper Engine).

**Do I need Steam Workshop or my own gallery?** On Steam, use Workshop — it's free and handles moderation and hosting. Off Steam, start with share codes and JSON import/export; a gallery server is L effort.

**How do I stop community content becoming a moderation problem?** Mandatory ratings/tags on upload, safe default filters, report-to-hide thresholds and an owner review queue. Wallpaper Engine's top complaint shows what happens otherwise.

**Is an earn-only currency a dark pattern?** Not if it buys only cosmetics, can't be bought with money and has no expiry pressure. Check [[Dark Patterns and Ethical Monetization]].

**Why do clipping tools get bad reviews?** CPU/GPU load, ads and leftover processes after uninstall (Medal). Use hardware encoders and test uninstall on a clean VM.

**Which Discord features can an app reuse?** Rich Presence (show "Using Competitive profile in CS2") through the Discord Game SDK/RPC, and a community server for support. Keep presence opt-in.

**How fast must the "wow" be?** Inside the first session, and well inside Steam's 2-hour refund window — aim for under 5 minutes, with a demo scene if no game is running.

**Which game teardown should a Roblox developer read first?** Grow a Garden for timers and live events, Steal a Brainrot for tension, Adopt Me!/Pet Simulator 99 for pets and trading. Then build from [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] and check [[Trending Genres and Top Games 2025-2026]].

**Can a small team copy a "season" model?** Yes, at a smaller scale: a 4–6 week mini-season, 10 tiers, one free and one paid track, a visible end date, cosmetics only.

**How do I make every server show the same shop or daily puzzle?** Seed the random generator with the time window (`os.time() // 300` for a 5-minute shop, the day index for a daily puzzle). No cross-server messaging needed.

**Is "other players can steal your stuff" safe for a young audience?** Only with a protected start, recoverable losses, server-validated stealing and no paid item that only protects against griefing you designed in. See [[Dark Patterns and Ethical Monetization]].

## Unverified / changes fast
- Grow a Garden and Steal a Brainrot player peaks come from third-party trackers reported by PocketGamer.biz and PC Gamer (searched 2026-12-01); sources disagree by a few hundred thousand. Ownership and team details of both games are not covered here — check current news.
- Mechanics of the games in "Games and Roblox experiences" are general knowledge (gk) and change with updates; prices of Balatro, Vampire Survivors and Fortnite passes are not re-checked.
- Medal Premium price (page shows none).
- Discord dark surface hexes and fonts; Steam colours and font names.
- Tech stacks marked (gk), especially Medal and Wallpaper Engine.
- Discord age-verification policy details change through 2026 — check current terms.
- Steam revenue-share tiers.
- Review counts and percentages move daily.
- Worked-example point values, card sizes and share-code format are recommendations (spec).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — open-source gaming tools to read before building.
- [[Reference Repos - Windows Desktop Apps]] — includes desktop customisation apps in the Lively/Rainmeter family.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — plugin and content-pipeline architecture.
- Lively Wallpaper source (WinUI 3, GPL-3.0): https://github.com/lively-community/lively
- Rainmeter source: https://github.com/rainmeter/rainmeter
- Steam Workshop docs: https://partner.steamgames.com/doc/features/workshop
- Discord Developer Portal (Rich Presence, Social SDK): https://discord.com/developers/docs/intro

## Sources
- https://discord.com/nitro — Nitro tiers and perks (checked 2026-11)
- https://discord.com/branding — Blurple hex (2026-11)
- https://discord.com/blog/discord-orbs — Orbs and Quests (2026-11)
- https://discord.com/press-releases/discord-launches-nitro-rewards — Nitro Rewards
- https://support.discord.com/hc/en-us/articles/30593690165783 — Quests help
- https://www.engadget.com/apps/discords-virtual-orbs-currency-is-now-available-for-everyone-to-earn-130043599.html — Orbs rollout (3p)
- https://pricingsaas.com/companies/discord/diffs/2026W32 — price tracking (3p)
- https://global.techradar.com/sv-se/computing/social-media/discord-forsoker-fortydliga-sina-planer-pa-aldersverifiering-men-det-hjalper-inte — age-verification backlash (3p)
- https://gaminghq.eu/2026/05/07/discord-users-slam-growing-monetization-nitro-push/ — monetisation criticism (3p)
- https://beebom.com/how-to-get-steam-replay-2025/, https://esports.gg/news/gaming/steam-replay-2025/, https://www.windowscentral.com/gaming/pc-gaming/how-to-see-steam-replay-2025 — Steam Replay (3p)
- https://partner.steamgames.com/doc/marketing/pointsshopitems and https://www.pcgamer.com/steam-launches-a-permanent-points-shop — Points Shop
- https://partner.steamgames.com/doc/features/workshop — Workshop behaviour
- https://store.steampowered.com/steam_refunds/ — refund rule (2026-11)
- https://store.steampowered.com/oldnews/16509 — Steam news
- https://medal.tv/ and https://medal.tv/premium — Medal features, Premium (2026-11)
- https://toolradar.com/tools/medal-tv/pricing — Medal price (3p)
- https://www.trustpilot.com/review/medal.tv — reviews (3p)
- https://www.wallpaperengine.io/en and https://docs.wallpaperengine.io/en/workshop/guidelines.html — features, Workshop rules
- https://store.steampowered.com/app/431960/Wallpaper_Engine/ — price, reviews (2026-11)
- https://steamcommunity.com/app/431960/negativereviews/ — complaint themes (2026-11)
- https://www.rainmeter.net/ and https://docs.rainmeter.net/manual/distributing-skins/ — versions, .rmskin
- https://github.com/lively-community/lively — Lively features, stars, WinUI 3
- https://www.pocketgamer.biz/robloxs-grow-a-garden-hits-industry-record-213m-concurrent-users-surpassing-pubg-fortnite-and-more — Grow a Garden peak (3p, searched 2026-12-01)
- https://www.pocketgamer.biz/robloxs-peak-concurrent-user-count-hits-record-474m-as-steal-a-brainrot-and-grow-a-garden-compete — Roblox platform peak and Steal a Brainrot (3p)
- https://www.pcgamer.com/games/survival-crafting/a-roblox-farming-game-made-by-a-teenager-in-like-three-days-had-8-9-million-players-online-at-the-same-time-steam-peaked-at-11-5-million-across-all-games-on-the-same-day — early Grow a Garden growth (3p)

## Related
- [[App Teardowns MOC]]
- [[Gaming Companion and Creator Economy Teardowns]] · [[Peripheral and Hardware Suite Teardowns]] · [[Creator and Streaming Tool Teardowns]]
- [[Gaming Utility Teardowns]] · [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Game Detection and Per-Game Profiles]]
- [[Overlays, Widgets and Desktop Skins Build Guide]] · [[Steam Tools Build Guide]] · [[Screen Capture and Recording Tools Build Guide]]
- [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Dark Patterns and Ethical Monetization]]
- [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot Monetisation and Growth]] · [[Sleek Game and Roblox UI References]]
- [[Trending Genres and Top Games 2025-2026]] · [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] · [[Game Feel and Juice]]
- [[Mobile Game Teardowns]] · [[Messaging and Community Platform Teardowns]]
- [[Marketplace and E-commerce Teardowns]] (player markets) · [[Learning and Education App Teardowns]] (quiz games)
