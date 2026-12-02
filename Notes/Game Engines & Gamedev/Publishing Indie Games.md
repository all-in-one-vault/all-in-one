---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, publishing, steam]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Releasing a standalone game in 2026: Steam Direct fees and timing, Steamworks setup, SteamPipe uploads, store page and review requirements, Next Fest (Feb and June 2027 dates), Steam Deck Verified criteria, itch.io, Epic (0% on the first $1M per app per year), GOG, consoles and mobile, EU/UK/US compliance items, a non-game tool on Steam, a quality bar and common AI mistakes."
use-when: ["preparing a Steam store page and first release", "uploading builds with SteamCMD or butler from CI", "planning a Next Fest entry and launch date", "pricing a game and planning discounts", "understanding what console porting involves"]
stack: [steam, steamworks, itch-io, xbox, nintendo, playstation]
level: intermediate
verified: 2026-11-28
---

# Publishing Indie Games

Where and how to release a standalone game: Steam (the main PC store), itch.io, Epic, consoles, and mobile. Fees were checked against official pages in November 2026 where possible. Marketing is in [[Marketing an Indie Game]]; general software storefront notes in [[Where to Sell Desktop Software]] and tax in [[VAT and Sales Tax for Software Sellers]]; Steam tooling for apps in [[Steam Tools Build Guide]].

> [!summary] TL;DR
> - **Steam Direct**: $100 per game (recouped at $1,000 adjusted gross revenue), **21-day** wait after paying, **Coming Soon page visible 2+ weeks** before release, Valve cut **30% / 25% over $10M / 20% over $50M**.
> - **Put the store page up 6–12 months before launch** to collect wishlists; tags and capsule art decide where Steam shows you.
> - **Next Fest**: Oct 2026 ran **19–26 Oct**; **Feb 2027 runs 22 Feb–1 Mar** (registration deadline **10 Jan 2027**); **June 2027 runs 14–21 June** (registration by **25 Apr 2027**). **One Next Fest per title**: use the one just before launch.
> - **itch.io**: you choose the cut (default 10%); best for jams, web builds and demos.
> - **Consoles** come after PC success, usually via a porting partner; Godot needs third-party console ports. **Mobile** has 15% small-business rates but a very different business model.

## Use this note when
- You are about to pay the Steam Direct fee or build a store page.
- You need to automate build uploads.
- You are choosing a launch date relative to Next Fest and seasonal sales.
- You are considering consoles or mobile.
- Read instead: [[Marketing an Indie Game]] (wishlists, trailers), [[Legal and Ops for Indie Software]] (company, contracts), [[Launch Plan Template]] (general launch plan).

## 1. Steam

### Fees and timing (Steam Direct)

| Item | Detail |
|---|---|
| App fee | **$100 per product**, non-refundable |
| Recoup | Paid back once the product reaches **$1,000 Adjusted Gross Revenue** (store + in-app) |
| Waiting period | **21 days** between paying the fee and releasing (applies to your first few titles) |
| Coming Soon page | Store page must be publicly visible as "coming soon" for **at least 2 weeks** before release |
| Review | Store page and build are each reviewed by Valve before release (allow several business days, **unverified** current turnaround) |
| Revenue share | Valve takes **30%**; **25%** on revenue above $10M; **20%** above $50M (tiers since Oct 2018) |

You also complete identity, bank, and tax forms (W-8BEN for non-US individuals) in Steamworks before you can sell. Valve handles VAT/sales tax on Steam sales in most regions.

### Steamworks pieces you will touch

| Feature | Why |
|---|---|
| Depots + SteamPipe | Upload builds (SteamCMD/`steamcmd +run_app_build` from CI) |
| Branches | `beta`, `playtest`, password-protected test builds |
| Steam Playtest | Separate free "playtest" app for open/closed tests |
| Achievements, Stats, Leaderboards | Engagement; Steam Deck players expect them |
| Steam Cloud | Sync your save folder ([[Save Systems and Settings Menus]]) |
| Steam Input | Controller remapping, Steam Deck |
| Rich Presence, Overlay, Workshop | Social and modding |
| Networking / lobbies | [[Multiplayer Netcode]] |
| Demo app | A separate app ID linked to the base game (needed for Next Fest) |
| Keys | Request keys for press/streamers (limits apply; never sell keys on grey-market sites) |

Engine integration: **Steamworks.NET** or **Facepunch.Steamworks** (Unity/C#), **GodotSteam** (Godot, community), built-in Online Subsystem Steam (Unreal).

Not run — check before use.

```csharp
// Facepunch.Steamworks style: init, unlock an achievement (shape of the API)
try { Steamworks.SteamClient.Init(480); }          // 480 = Spacewar test app id
catch (System.Exception e) { Debug.LogWarning($"Steam not running: {e.Message}"); }

void OnBossKilled()
{
    var ach = new Steamworks.Data.Achievement("ACH_BOSS_1");
    ach.Trigger();
}
void OnApplicationQuit() => Steamworks.SteamClient.Shutdown();
```

Godot (GodotSteam addon) shape:

Not run — check before use.

```gdscript
# steam_service.gd  (autoload) — requires the GodotSteam GDExtension/addon
extends Node
const APP_ID := 480        # replace with your app id; Spacewar only for testing
var ready_ok := false

func _ready() -> void:
	OS.set_environment("SteamAppId", str(APP_ID))
	OS.set_environment("SteamGameId", str(APP_ID))
	var res: Dictionary = Steam.steamInitEx()
	ready_ok = res.get("status", 1) == 0
	if not ready_ok:
		push_warning("Steam init failed: %s" % res)

func _process(_d: float) -> void:
	if ready_ok:
		Steam.run_callbacks()

func unlock(ach: String) -> void:
	if ready_ok:
		Steam.setAchievement(ach)
		Steam.storeStats()
```

(Function names follow GodotSteam 4.x conventions; check the docs for your version.)

### Uploading builds with SteamCMD

Not run — check before use.

```text
// scripts/app_build_1234560.vdf   (app id and depot id are placeholders)
"AppBuild"
{
  "AppID" "1234560"
  "Desc" "CI build"
  "SetLive" "beta"
  "ContentRoot" "../build/windows/"
  "BuildOutput" "../steam_output/"
  "Depots"
  {
    "1234561"
    {
      "FileMapping" { "LocalPath" "*" "DepotPath" "." "recursive" "1" }
      "FileExclusion" "*.pdb"
    }
  }
}
```

Not run — check before use.

```bash
steamcmd +login "$STEAM_BUILD_USER" +run_app_build "$(pwd)/scripts/app_build_1234560.vdf" +quit
```

Use a dedicated Steam account with only build permissions; store its credentials as CI secrets (Steam Guard makes first login interactive; cache the `config.vdf` as a secret per Valve's guidance, **unverified** current best practice). Never set `SetLive` to `default` from CI; promote builds manually in Steamworks.

### Store page

Required capsule art (Steamworks "Store Graphical Assets"):

| Asset | Size |
|---|---|
| Header capsule | 920 × 430 |
| Small capsule | 462 × 174 |
| Main capsule | 1232 × 706 |
| Vertical capsule | 748 × 896 |
| Page background (optional) | 1438 × 810 |

Rules: no text on capsules except the game's title (no quotes/awards on the main capsules); the logo must stand out; on the small capsule the logo should nearly fill it so it reads at tiny sizes. Library assets have separate sizes (see the Steamworks library assets page).

Store page checklist:
- Capsule that says the **genre at a glance** (players see it at thumbnail size).
- Trailer first, gameplay in the first 5 seconds ([[Marketing an Indie Game]]).
- 5+ screenshots of actual gameplay, not menus.
- Short description that names genre + hook + what you do.
- Accurate **tags** (Steam uses them for recommendations and Next Fest placement). Put your 5 most important tags first.
- **AI content disclosure** form if you used generative AI for content (Steam asks on the content survey).
- Put the page up **early** (6–12 months pre-launch is common advice) to collect wishlists.
- Supported languages list matches what you actually ship (and "full audio" only where true).
- System requirements honest; mark Steam Deck compatibility once tested.

### Wishlists
Wishlists are the main pre-launch signal. Wishlisters get an email at launch and when discounted. Benchmarks and tactics are in [[Marketing an Indie Game]].

### Steam Next Fest
- Runs **three times a year: February, June, October**; 7 days long.
  - **October 2026**: 19–26 October (registration closed 31 August).
  - **February 2027**: 22 February 10:00 PST → 1 March 10:00 PST; registration deadline **10 January 2027, 23:59 PST**.
  - **June 2027**: planned (dates on the Steamworks events page).
- Eligibility: game must be **unreleased**, have a **public store page**, and a **publicly playable demo** by the start. Prologues/short versions of released games don't count.
- **A title can join only one Next Fest.** Pick the one right before launch.
- Register via the base game (not the demo). Submit the demo for review **5 weeks** before (if in the press preview) or **3 weeks** before.
- Press preview starts 11 days before; the Next Fest trailer launches 4 days before.
- Tips from Valve: release the demo before the fest, keep tags accurate, keep the demo up after, and don't run a Steam Playtest at the same time.

### Steam release timeline (solo, typical)

| When | Do |
|---|---|
| T-12 to T-6 months | Pay Steam Direct fee, store page live (Coming Soon), start posting |
| T-6 to T-3 months | Demo on its own Steam page, festivals ([[Marketing an Indie Game]]) |
| T-1 to T-4 months | Next Fest with the demo |
| T-2 weeks min | Page visible as Coming Soon (rule) |
| T-0 | Launch (often with a launch discount of 10–20%, **convention, not a rule**) |
| T+1 week onward | Patch fast, reply to reviews, plan the first seasonal sale |

Avoid launching in the same week as a giant release in your genre or during a major Steam seasonal sale's first days (your launch gets buried); check Valve's published sale calendar.

### Pricing, discounts and refunds
- Price by genre and length comparisons, not hours of your work. Common indie bands: $4.99–$9.99 (short), $14.99–$19.99 (5–15 h), $24.99+ (deep/replayable) (rule of thumb).
- Use Valve's **regional pricing** recommendations as a starting point.
- Discounts have cooldown rules (a gap required between discounts, and restrictions after price increases; **unverified** current day counts, check the Steamworks discounting page).
- Steam refunds: generally within **14 days of purchase and under 2 hours played** (Valve policy, long-standing). A short game must still feel worth keeping after 2 hours.
- Respond to negative reviews politely with fixes; never argue.

### Early Access
Good when the game is fun now and players can shape it (roguelites, sims, survival). Bad for story games. Rules: state honestly what's missing, update visibly and often, and don't treat Early Access as a funding round for an unfinished prototype.

### Steam Deck
- Valve tests and labels games Verified / Playable / Unsupported. Checklist: controller support including menus, default controller config, readable text at 1280×800, no launcher that needs a mouse, good default graphics settings, Proton compatibility (or a native Linux build).
- Godot, Unity and Unreal games usually run under Proton; test anti-cheat and video codecs.

## 2. itch.io

- **Open revenue sharing**: you choose itch.io's cut. Default is **10%**; you can set anything, including 0%.
- Payment processing fees (Stripe/PayPal) are passed through on top, and US withholding tax can apply until you complete the tax interview.
- Payout modes: direct to your PayPal/Stripe per purchase, or collected by itch.io and paid out later (itch.io then handles EU VAT).
- Best for: jam games, web (HTML5) builds, prototypes, pay-what-you-want demos, building a small following, bundles. Weak for: discovery at scale compared with Steam.
- Upload with **butler** (itch's CLI) from CI: `butler push build/win yourname/yourgame:windows`.

Not run — check before use.

```bash
# BUTLER_API_KEY comes from a CI secret (itch.io → Settings → API keys); never commit it
butler push build/windows yourname/yourgame:windows --userversion "$GAME_VERSION"
butler push build/web     yourname/yourgame:html5   --userversion "$GAME_VERSION"
butler status yourname/yourgame
```

For web builds on itch: tick "SharedArrayBuffer support" if your Godot web export uses threads; set the embed size to your base resolution; add a fullscreen button.

## 3. Epic Games Store and others

- Epic Games Store: since June 2025, **0% store fee on the first $1M of revenue per app per year** (resets each 1 January from 2026; recoupable obligations are recouped first), then the standard **88/12** split (checked via Epic's revenue-share page and news coverage, 2026-12-01). Relevant to Unreal's royalty rules: Unreal games' EGS revenue is royalty-free and *Launch Everywhere with Epic* drops the royalty to 3.5% ([[Unreal Engine 5 Overview]]). Self-publishing via the Epic Developer Portal has a per-app fee (**unverified** amount).
- GOG: curated, DRM-free; pitch with a build.
- Microsoft Store / PC Game Pass: via ID@Xbox.
- Humble, Fanatical: bundles and key sales later in the life cycle.
- Web portals (Poki, CrazyGames): ad revenue share for HTML5 games ([[Game Engine Picker]] web engines). Steam remains where most indie PC revenue happens.

## 4. Consoles overview

| Platform | Program | Getting in |
|---|---|---|
| Xbox | **ID@Xbox** | Register with Partner Center (a modest one-time fee may apply for dev access), apply from the Xbox Partner Dashboard, submit at least one **game concept for approval**, then sign the Title Licensing Agreement and GDK licence. No fees to apply, certify, publish, or update. Dev kits after concept approval. |
| Nintendo Switch / Switch 2 | **Nintendo Developer Portal** | Register (must be 18+ / age of majority). Portal is open to anyone; dev-kit and Switch 2 access needs approval. Reports in 2026 say Nintendo still filters low-quality submissions. |
| PlayStation 4/5 | **PlayStation Partners** | Register with studio info and a short project plan; after approval and signing the developer/publisher agreement you get tools and docs. Sony has offered free PS5 dev hardware to newly registered partners (may be dated). |

Engine reality: Unity, Unreal, GameMaker (Enterprise), MonoGame/FNA, and Defold support consoles for approved developers. **Godot** console builds are usually done via third-party porting companies because console SDKs are under NDA. Budget for certification (TRC/XR/lotcheck rules), age ratings (IARC for digital on some stores), and platform-specific UI rules. Many solo devs ship on PC first, then port with a publisher or porting partner once the game proves itself.

### Console porting basics
- **Certification** checks: correct handling of suspend/resume, user sign-out, storage full, controller disconnect, platform-specific button names, save data rules, network errors, trophies/achievements, accessibility and age-rating metadata. Fail → resubmit (time, not money, on Xbox).
- **Performance**: Switch (original) is much weaker than a PC; budget for texture downsizing, lower resolution, and fixing GC hitches. Switch 2 is stronger (**unverified** exact specs relative to Steam Deck).
- **Porting partners** charge a fixed fee, a revenue share, or both (ranges vary widely, **unverified**); they often also handle cert and submission.
- **Ratings**: IARC covers digital stores on several platforms; physical releases need ESRB/PEGI directly.
- **Code hygiene that makes ports cheaper**: no Windows-only APIs in gameplay code, abstract file I/O and saves behind an interface, abstract input and platform services (achievements, presence), no hard-coded paths, deterministic memory budgets.

## 5. Mobile

| Store | Fee |
|---|---|
| Apple App Store | 30% standard; **15%** via the App Store Small Business Program for developers earning up to **$1M/year** (must enrol) |
| Google Play | From 2026-06-30 in the US, UK and EEA: **10% service fee** on the first $1M of annual earnings and on auto-renewing subscriptions, plus a **5% billing fee** only when Play Billing is used (so 15% via Play Billing, 10% via alternative billing or web links); one-time purchases above $1M follow Google's rate card (reported 20% on new installs). Other regions roll out later (Android Developers Blog 2026-06-24, via search 2026-12-01; details in [[Store Fees and Alternative Distribution 2026]]) |

Mobile realities: free-to-play with ads/IAP dominates; user acquisition is expensive; you need privacy labels, ATT consent on iOS, Data safety on Android, and a Mac for iOS builds. Ethics and monetisation psychology: [[Dark Patterns and Ethical Monetization]], [[Mobile Game Trends 2025-2026]]. Store submission details: [[Shipping to the App Stores]].

## 6. Pre-release checklist

- [ ] Builds for Windows (and Linux/Steam Deck if possible); test on a clean machine.
- [ ] Code sign the Windows exe if distributing outside Steam ([[Code Signing and SmartScreen]]).
- [ ] Settings: resolution, fullscreen/windowed, vsync, volume buses, key rebinding, controller support ([[Save Systems and Settings Menus]]).
- [ ] Save system tested for corruption and migration.
- [ ] Crash logging (write a log file; Sentry/Backtrace optional) ([[Bug Triage Repro and Crash Dumps]]).
- [ ] Credits and third-party licences (engine notices, fonts, audio, middleware logos).
- [ ] Age rating questionnaire, privacy policy if you collect any data.
- [ ] Press kit page (presskit() or a simple page) with trailer, screenshots, GIFs, fact sheet.
- [ ] Achievements tested on a fresh Steam account; Steam Cloud paths correct.
- [ ] Day-one patch branch ready; changelog template ([[Versioning, Changelogs and Release Notes]]).
- [ ] Demo kept available after launch (or converted per Valve guidance).

## Decision guide

| Situation | Do |
|---|---|
| First small game, want feedback | itch.io (free/PWYW) + jam, then Steam for the next |
| Commercial PC game | Steam page 6–12 months early; Next Fest before launch |
| Unreal game | Consider Launch Everywhere with Epic (3.5% royalty) |
| Web game | itch.io + web portals |
| Proven PC hit | Console port via partner or publisher |
| F2P with ads | Mobile (budget for UA), not your first project |

## 7. Discount rules update (cross-checked 2026-11-28)

The cooldown counts marked unverified in section 1 were confirmed for [[Monetisation for Premium PC Games]] against the Steamworks discounting docs: launch discount **7–14 days, max 40%**; **30 days** after release and after the launch discount before another discount; **30 days** between discounts except seasonal sales; a price increase blocks discounts for **30 days**; products in a release or price-increase cooldown can't join seasonal sales. The older 28-day rule seen in some guides is outdated. The full calendar and rule table live in that note.

## Worked example

**Goal:** a one-command release pipeline for a small game like Orb Rush ([[Build a Small Game Start to Finish in Godot]]): on a version tag, CI exports **Windows, Linux and Web**, uploads Windows + Linux to a Steam **beta** branch with SteamCMD and all three to itch.io with butler, and the game reports three **achievements** through GodotSteam. You then promote the beta build to `default` by hand in Steamworks, as section 1 recommends.

### 1. Steam app layout (Steamworks)

| ID (placeholders) | What |
|---|---|
| App 1234560 | Orb Rush (base game) |
| Depot 1234561 | Windows 64-bit files |
| Depot 1234562 | Linux 64-bit files (Steam Deck can run it natively) |
| App 1234570 | Orb Rush Demo (separate app, its own depots) |

Branches: `default` (public), `beta` (CI uploads here), `playtest` (password-protected for testers).

### 2. SteamPipe build script

Not run — check before use (VDF data, not code).

```text
// steam/app_build_1234560.vdf
"AppBuild"
{
  "AppID" "1234560"
  "Desc" "CI build"                       // overwritten per run with the version tag
  "ContentRoot" "../build/"
  "BuildOutput" "../build/steam_output/"
  "SetLive" "beta"                         // never "default" from CI
  "Depots"
  {
    "1234561" { "FileMapping" { "LocalPath" "win/*"   "DepotPath" "." "recursive" "1" } "FileExclusion" "*.pdb" }
    "1234562" { "FileMapping" { "LocalPath" "linux/*" "DepotPath" "." "recursive" "1" } }
  }
}
```

### 3. CI workflow on a version tag

Not run — check before use.

```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    tags: ["v*"]
jobs:
  build-and-upload:
    runs-on: ubuntu-latest
    container: barichello/godot-ci:4.7.2          # community image; confirm the tag
    steps:
      - uses: actions/checkout@v7
      - name: Export
        run: |
          mkdir -p build/win build/linux build/web
          godot --headless --import || true
          godot --headless --export-release "Windows Desktop" build/win/OrbRush.exe
          godot --headless --export-release "Linux" build/linux/OrbRush.x86_64
          godot --headless --export-release "Web" build/web/index.html
      - name: Upload to itch.io
        env:
          BUTLER_API_KEY: ${{ secrets.BUTLER_API_KEY }}
        run: |
          V="${GITHUB_REF_NAME#v}"
          butler push build/win   yourname/orb-rush:windows --userversion "$V"
          butler push build/linux yourname/orb-rush:linux   --userversion "$V"
          butler push build/web   yourname/orb-rush:html5   --userversion "$V"
      - name: Upload to Steam beta branch
        env:
          STEAM_USER: ${{ secrets.STEAM_BUILD_USER }}
          STEAM_CONFIG_VDF: ${{ secrets.STEAM_CONFIG_VDF }}   # base64 of a logged-in config.vdf (Steam Guard), see note
        run: |
          mkdir -p ~/Steam/config && echo "$STEAM_CONFIG_VDF" | base64 -d > ~/Steam/config/config.vdf
          sed -i "s/\"Desc\" \"CI build\"/\"Desc\" \"$GITHUB_REF_NAME\"/" steam/app_build_1234560.vdf
          steamcmd +login "$STEAM_USER" +run_app_build "$(pwd)/steam/app_build_1234560.vdf" +quit
```

Notes: the `barichello/godot-ci` image ships butler but not SteamCMD on every tag (**unverified**); if missing, add a step that installs SteamCMD or use a community SteamCMD upload action such as `game-ci/steam-deploy` (**unverified** current name and inputs). The `config.vdf` trick avoids an interactive Steam Guard prompt but is effectively a login token: give the build account only the "Edit App Metadata / Publish" rights it needs, and rotate it if leaked. The Steam Direct and Steamworks setup must be complete before any of this works (section 1).

### 4. Achievements (GodotSteam)

Create the achievements in Steamworks (API names `FIRST_ORB`, `COMBO_10`, `SURVIVE_120`) and publish the changes; then:

Not run — check before use.

```gdscript
# scripts/autoload/achievements.gd  -> "Achievements"  (GodotSteam addon)
extends Node
var _steam = null

func _ready() -> void:
	if Engine.has_singleton("Steam"):
		_steam = Engine.get_singleton("Steam")
		if not _steam.isSteamRunning(): _steam = null
	Events.orb_collected.connect(func(_p, _pts, c: int):
		unlock("FIRST_ORB")
		if c >= 10: unlock("COMBO_10"))

func _process(_d: float) -> void:
	if Game.state == Game.State.PLAYING and Game.survived >= 120.0:
		unlock("SURVIVE_120")

var _done := {}
func unlock(api_name: String) -> void:
	if _done.has(api_name) or _steam == null: return
	_done[api_name] = true                       # avoid calling Steam every frame
	_steam.setAchievement(api_name)
	_steam.storeStats()                          # pushes to Steam; the overlay toast appears
```

Initialisation (`steamInitEx`, `steam_appid.txt` during development, running callbacks each frame) follows the GodotSteam autoload in section 1; on itch.io and web builds `_steam` stays `null` and achievements silently do nothing.

**Check it works:** push tag `v1.0.1`: the itch.io page shows 1.0.1 on all three channels, Steamworks → Builds lists a new build on `beta` with the description "v1.0.1". Opt into the beta branch on a test account, get a 10-orb combo, and the overlay shows "COMBO_10". Then set the build live on `default` by hand.


## What great looks like (release-readiness bar)

- [ ] **Store page passes Valve review first time**: all required graphical assets uploaded at the exact sizes Steamworks asks for, at least 5 gameplay screenshots, a trailer, accurate system requirements, supported languages per feature (interface/audio/subtitles), content survey and AI disclosure complete.
- [ ] **Build passes Valve review**: the default branch launches from a clean install, the store page matches the build, no placeholder content or broken links, launch options correct for each OS.
- [ ] **Coming Soon page public for 2+ weeks** (Valve's minimum) — in practice 6–12 months.
- [ ] **Steam Deck**: tested against the Verified criteria below; default controller config published.
- [ ] **Steamworks features tested on a fresh account**: achievements unlock and show icons, Steam Cloud syncs on two machines, overlay works (Shift+Tab), rich presence if used.
- [ ] **Legal and tax**: tax interview and bank info done; EU trader declaration for the Digital Services Act; privacy policy if any data leaves the device; licences and credits shipped ([[Legal and Ops for Indie Software]]).
- [ ] **Crash and support path**: log file location documented, a "Report a bug" link in the menu, a support email or Discord, and a hotfix pipeline that can ship within 24 hours.
- [ ] **Release timing**: not inside a major Steam sale's first days or the same week as a giant release in your genre; checked against Valve's published sale calendar.

## Steam review: what Valve checks (public level)

| Stage | When | Typical turnaround | What fails it |
|---|---|---|---|
| Store page review | Before "Coming Soon" goes public | A few business days (**unverified**, varies) | Missing or wrongly sized capsules, screenshots of concept art instead of gameplay, misleading claims, missing content descriptors, prices not set before release review |
| Build review | Before release | A few business days (**unverified**) | Crash on launch, build doesn't match the page, launch options wrong, missing executable, requires an external launcher login without disclosure |
| Content survey | With the store page | — | Undisclosed mature content; **AI-generated content** not described (pre-generated vs live-generated, plus guardrails for live generation) |

Plan **at least two weeks** of slack before your release date for both reviews and fixes. Submit the store page as soon as it's ready; it starts the "Coming Soon" clock.

## Steam Deck compatibility: the criteria to design for

Valve's review sorts games into **Verified**, **Playable**, **Unsupported** or **Unknown**. The public criteria cluster into four areas (checked from Valve's documentation summary; exact wording and thresholds may change):

| Area | What Verified needs | How to meet it in Godot/Unity/Unreal |
|---|---|---|
| Input | Full controller support in game *and* menus, default controller configuration, on-screen glyphs that match Deck buttons, the on-screen keyboard appears when text entry is needed | Steam Input or engine gamepad APIs; device-aware glyph switching; call Steam's `ShowGamepadTextInput` / floating keyboard when a text field gains focus |
| Display | Supports 1280×800 (16:10) or 1280×720 by default, and text is legible (Valve has cited a minimum character height around **9 px at 1280×800**, 12 px recommended, **unverified** current values) | Test UI at 1280×800; UI scale option; no 16:9-only letterbox UI unless it's still readable |
| Seamlessness | No unsupported launcher, no compatibility warnings, works offline if the game is single-player | Skip launchers; don't block start on network |
| System support | Runs under Proton (or native Linux), anti-cheat and video codecs work | Avoid Windows-only codecs for cutscenes (use VP9/AV1/Theora or engine video formats that work under Proton); test the actual Deck |

Beyond Verified, Deck players love: a **40 fps cap option**, battery-friendly defaults, quick resume (game survives sleep), and saves that sync with Steam Cloud. Performance budgets: [[Performance and Profiling in Engines]].

## Compliance items by region (non-exhaustive, not legal advice)

| Topic | EU | UK | US |
|---|---|---|---|
| Who you are | Digital Services Act: Steam and other stores ask whether you're a **trader** and publish trader contact details if so | Consumer law requires clear seller identity for business sales | No equivalent store-page disclosure law, but stores ask for tax identity (W-9/W-8) |
| Sales tax / VAT | Stores act as marketplace and handle VAT on sales to consumers | Same (stores collect VAT) | Steam/itch handle state sales tax as marketplace facilitators in most states ([[US Sales Tax Deep Dive for Selling Direct]]) |
| Privacy | GDPR: privacy policy and lawful basis for any analytics or crash data with personal data; consent for non-essential tracking | UK GDPR, same idea | State laws (e.g. California CCPA/CPRA); COPPA if aimed at under-13s |
| Children | GDPR age of digital consent (13–16 by country) | Age Appropriate Design Code | COPPA |
| Loot boxes / paid random items | Rules vary by country (e.g. Belgium treats some as gambling) | Industry principles; disclosure of odds expected | Platform rules; odds disclosure on some stores |
| Accessibility | European Accessibility Act (applies since 2025-06-28) mainly covers e-commerce and communication services; how far it reaches into game features such as in-game stores or voice chat is debated (**unverified**) | — | CVAA covers communication features in games (in-game text/voice chat) |

Tax background for sellers in all three: [[VAT and Sales Tax for Software Sellers]], [[UK Tax and Business Basics for Selling Software]].

## Second worked example: publishing a desktop tool (non-game) on Steam and itch.io

**Goal:** sell a small pixel-art animation tool (a desktop app built with Godot 4.7, which works well for tools, or with a .NET/Tauri stack) on Steam's **Software** category and itch.io's **Tools** category. The same storefront mechanics apply, with differences that trip people up. Tool-specific build guidance: [[Steam Tools Build Guide]].

| Topic | Games | Tools on Steam |
|---|---|---|
| Fee and cut | $100 Steam Direct fee, 30/25/20% | Same fee and cut |
| Store page | Trailer of gameplay | Trailer of a workflow: input → result in 30 s; screenshots of real projects made with the tool |
| Updates | Content patches | Frequent small updates; use a **beta branch** for testers and keep the default branch stable |
| Licences | Single purchase | Commercial-use licence terms in the EULA (who owns exported art: the user) |
| Steam features | Achievements, Cloud, Deck | Steam Cloud for preferences, Workshop for templates/brushes (optional), no achievements needed |
| Deck | Verified matters | Usually "Unsupported" or "Playable" if mouse-heavy; say so honestly |
| itch.io | Game page | Tools category, pay-what-you-want with a minimum, offer a free trial build |

**Steps**

1. Pay Steam Direct, create the app, choose **Software** as the type; fill in the content survey (mostly "none").
2. Build pipeline: CI builds Windows/macOS/Linux; SteamPipe uploads to a `beta` branch on every tag and to `default` on releases (section "Worked example" above has the SteamPipe script); `butler push` for itch.
3. Code-sign the Windows build anyway: users download the itch version outside Steam ([[Code Signing and SmartScreen]]); notarise the macOS build.
4. Store page: GIFs of real workflows, a feature comparison table against free alternatives, file formats supported, and a clear refund-friendly free demo or trial on itch.
5. Support: a changelog visible in-app and as Steam events; crash logs written to the user data folder with a "copy log" button.

**Edge cases:** Steam refunds (2 hours / 14 days) apply to tools too, so a tool that's "done" in 30 minutes gets refunded; give a reason to keep it (projects, updates). Licence keys for the itch version need a separate activation path or none at all ([[In-App Licensing Engineering]]). **Check it works:** install from both stores on a clean Windows VM; opening a project saved by the Steam build in the itch build works.

## Common AI mistakes with publishing

| Mistake | Fix |
|---|---|
| States old Steam fees or rules from memory ("$100 recouped at $1,000 gross") | The threshold is **adjusted gross revenue**; check the Steamworks docs before quoting numbers |
| Plans the Steam page 2 weeks before launch | Coming Soon at least 2 weeks is a minimum; 6–12 months for wishlists |
| Uses Next Fest with an old demo, or twice per title | One Next Fest per title; a polished, recent demo |
| Ignores Steam Deck until reviews arrive | Test at 1280×800 with a controller from the first playable build |
| Claims Godot exports to consoles out of the box | Console builds need licensed porting partners or third-party SDK ports |
| Treats itch.io web uploads like Steam builds | Web builds need SharedArrayBuffer settings (if threaded), size limits, a first-click audio start |
| Uploads builds by hand | SteamPipe/butler from CI with versioned build descriptions |
| Forgets AI disclosure, DSA trader status or tax interview | Add them to the release checklist |
| Releases on Friday evening | Release early in the week, mid-morning in your main market's time zone, when you can hotfix for 48 hours |

## Pitfalls
- Paying the Steam fee the week before you want to launch (21-day wait + 2-week Coming Soon rule).
- Using your one Next Fest too early (a year before launch) with an unpolished demo.
- Capsule art that reads as the wrong genre at thumbnail size.
- Leaving the default Spacewar (480) App ID in a shipped build.
- Uploading builds from your personal account with full admin rights.
- Ignoring Steam Deck: a big audience that rewards controller support.
- Signing a publisher or porting deal without reading recoupment, rights and term length ([[Legal and Ops for Indie Software]]).

## FAQ

**How long before launch should I pay the Steam Direct fee?** At least 5–6 weeks for the 21-day wait plus the 2-week Coming Soon rule and reviews, but realistically 6–12 months so the store page can collect wishlists.

**Do I need a company to sell on Steam?** No; individuals can sign up, complete identity, bank and tax forms (W-8BEN for non-US individuals) and sell. Many solo devs set up a company later for liability and tax reasons ([[Legal and Ops for Indie Software]]).

**Should my first game go on Steam or itch.io?** A tiny or jam game: itch.io first for feedback. A game you plan to sell properly: Steam, with a free itch.io build or demo as a funnel.

**When should I enter Steam Next Fest?** The one right before launch, with a polished demo released a few weeks before the fest; a title can only enter once (section 1).

**How do I support Steam Deck?** Controller support in every menu, readable text at 1280×800, sensible default graphics, no mouse-only launcher, and ideally a native Linux build (section 1).

**Can I upload builds from CI safely?** Yes: a dedicated build account with limited rights, credentials in CI secrets, uploads to a beta branch, and manual promotion to `default` (worked example).

**Can a Godot game go on consoles?** Yes, via third-party porting companies, because console SDKs are under NDA and not part of open source Godot ([[Console Porting Deep Dive]]).

**What happens to my demo after launch?** Keep it available or convert per Valve's guidance; it keeps converting curious players.

**How much does Epic take now?** 0% on the first $1M of revenue per app per calendar year (since June 2025; threshold resets 1 January from 2026), then 12%. Unreal games also pay no engine royalty on EGS revenue.

**Is my game "Steam Deck Verified" automatically?** No. Valve tests titles and assigns a rating; you can request a review in Steamworks once the build is ready (process details in Steamworks docs). Design for the criteria from the first playable build.

**Do I need an age rating for Steam?** Steam uses its own content survey; console stores, Epic and mobile stores use IARC or regional boards (PEGI, ESRB, USK and others). Physical releases need full ratings.

**Can I release on a Friday?** You can, but you'll spend the weekend fixing launch bugs with less support from platforms. Most indies launch Monday–Thursday.

## Unverified / changes fast
- Steam discount cooldown day counts; review turnaround times.
- Epic Developer Portal fee. (Epic split confirmed 2026-12-01; Google Play's 2026 service/billing fee split confirmed 2026-12-01 for the US/UK/EEA; above-$1M one-time-purchase rate card and other regions still unverified.)
- Console dev-kit programmes, porting costs, Switch 2 specs.
- SteamCMD CI login best practice with Steam Guard.

- Valve's review turnaround times and Steam Deck text-size thresholds (9 px minimum / 12 px recommended at 1280×800 is the commonly cited value).
- How far the European Accessibility Act applies to game features.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — Steam, Epic, console and mobile store policies in one place.
- [[Blogs, Newsletters and Communities]] — How To Market A Game and GameDiscoverCo for launch data.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the general release-pipeline template this worked example adapts.
- [[Reference Repos - Godot, Unity and Indie Games]] — open games with release automation to compare.
- Steamworks documentation home — https://partner.steamgames.com/doc/home
- SteamPipe uploading docs — https://partner.steamgames.com/doc/sdk/uploading
- itch.io butler docs — https://itch.io/docs/butler/
- GodotSteam docs — https://godotsteam.com/

- Epic Games Store revenue share — https://store.epicgames.com/distribution/revenue-programs/revenue-share
- Steam Deck compatibility review process (Steamworks docs) — https://partner.steamgames.com/doc/steamdeck/compat

## Sources
- https://partner.steamgames.com/steamdirect (fee, recoup, waiting period)
- https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest (rules)
- https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/2026october?language=english (Oct 2026: 19–26 Oct, checked 2026-11 via search)
- https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/feb_2027 (Feb 2027: 22 Feb–1 Mar, deadline 10 Jan; checked 2026-11 via search)
- https://partner.steamgames.com/doc/store/assets/standard (capsule sizes)
- https://partner.steamgames.com/doc/features/multiplayer/networking
- https://fortune.com/2018/12/01/steam-valve-developer-revenue-agreement/ and https://www.pcgamer.com/uk/valves-new-revenue-sharing-favours-big-budget-games-and-indie-devs-arent-happy (revenue tiers)
- https://itch.io/docs/creators/faq, https://itch.io/blog/2/running-an-indie-game-store-2015, https://itch.io/t/2604718/any-worked-examples-of-end-to-end-payout-fees (itch.io cut and payouts)
- https://developer.microsoft.com/en-us/games/publish and https://devdocs.xbox.com/publishing/game-publishing/onboarding/onboarding-join-id-at-xbox (ID@Xbox)
- https://developer.nintendo.com/register, https://developer.nintendo.com/faq, https://www.notebookcheck.net/Indie-game-studio-says-Switch-2-dev-kits-are-more-accessible-but-Nintendo-fears-shovelware-slop.1244947.0.html
- https://sonyinteractive.com/en/news/blog/showing-your-game-to-playstation/, https://sonyinteractive.com/en/news/blog/complimentary-development-hardware/
- https://developer.apple.com/app-store/small-business-program/, https://apple.com/newsroom/2020/11/apple-announces-app-store-small-business-program, https://www.macrumors.com/2021/03/16/app-store-fee-reduction-apple-cost, https://www.revenuecat.com/blog/engineering/app-store-fees

- https://store.epicgames.com/news/new-epic-games-store-webshops-and-revenue-share-update and https://www.techspot.com/news/107797-epic-challenges-steam-zero-percent-fee-first-1.html (Epic 0% on first $1M per app per year from June 2025, then 88/12; via search 2026-12-01)
- https://partner.steamgames.com/doc/marketing/upcoming_events (Next Fest Feb/June 2027; via search 2026-12-01)

## Related
- [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]
- [[Modding Support and Steam Workshop in Your Own Game]] — mod levels, manifests, packs and Steam Workshop upload/install
- [[Game Localisation Pipeline in Godot, Unity and Unreal]] — string keys, plurals, fonts, pseudo-loc and LQA per engine
- [[Marketing an Indie Game]] · [[Scope Control and Game Jams]] · [[Launch Plan Template]]
- [[Steam Tools Build Guide]] · [[Where to Sell Desktop Software]] · [[VAT and Sales Tax for Software Sellers]]
- [[Unreal Engine 5 Overview]] · [[Multiplayer Netcode]] · [[Save Systems and Settings Menus]]
- [[Monetisation for Premium PC Games]] (discount rules, sale calendar, DLC) · [[Console Porting Deep Dive]] · [[Game Testing and QA]]
- [[Game Engines & Gamedev MOC]]
