---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, teardowns]
source: claude-chat
cssclasses: [sec-gaming]
type: teardown
summary: "What 13 popular Windows gaming utilities (NVIDIA App, Adrenalin, Afterburner/RTSS, Lossless Scaling, Process Lasso, Cortex, Medal, Overwolf, OpenRGB, f.lux, Playnite, Wallpaper Engine, vibranceGUI) plus monitor/frametime tools do, their hook features, UI styles, prices, the patterns behind the winners and the gaps a new vibrance app can fill."
use-when: ["deciding what a new gaming utility should do differently from incumbents", "picking a price point and storefront for a paid gaming tool", "copying proven hook features and UI patterns", "writing an honest comparison page", "finding gaps (injection-free overlays, laptop/Intel support, HDR awareness, crash safety, honest boost claims)"]
stack: [windows, desktop]
level: beginner
verified: 2026-11-28
---

# Gaming Utility Teardowns

> [!summary] TL;DR
> - Winners **automate one job** and sit quietly in the tray (vibranceGUI, Process Lasso, f.lux, Wallpaper Engine's auto-pause).
> - Each has **one hero action**: F8 (Medal), Boost (Cortex), Scale (Lossless Scaling), HYPR-RX (AMD).
> - **Cheap one-time Steam pricing works** for utilities (Lossless Scaling, Wallpaper Engine, both around £5–6 / $5–7 with huge review counts).
> - Incumbent gaps: dated UIs (RTSS, vibranceGUI), injected overlays, heavy vendor suites, no Intel/laptop support in colour tools, no HDR awareness, no crash-safe reset, vague "boost" claims.
> - Injecting tools (RTSS, ReShade, Special K) carry anti-cheat caveats; an external-only tool can make that its trust signal.

## Use this note when
- You're positioning, pricing or scoping a gaming utility.
- You want a feature or UI pattern with a proven audience.

Read instead: [[Gaming Companion and Creator Economy Teardowns]] for clip/creator platforms; [[Paid Utility Teardowns]] for non-gaming paid utilities; [[Feature Ideas Bank]] for the vault-wide idea list.

What popular gaming utilities do, the "hook" features users love, and how their UIs feel.

**How to read this note:**
- Feature, price and review facts come from the sources at the bottom (checked November 2026).
- **UI style lines are from general familiarity and screenshots, so verify them against the current build** before copying. Process Lasso's and Medal's UI notes come from their own sites.
- See also [[UI Review Checklist]].

## Summary table

| App | Category | Price model | One-line hook |
|---|---|---|---|
| NVIDIA App | GPU suite | Free with the driver | Drivers + overlay + Instant Replay + AI filters in one |
| AMD Adrenalin | GPU suite | Free with the driver | One-click HYPR-RX bundle and driver frame gen (AFMF) |
| MSI Afterburner + RTSS | Tuning + OSD | Freeware | The universal OSD and V/F curve editor |
| Lossless Scaling | Frame gen / upscaling | Paid (£5.89 UK / about $6.99 US on Steam; regional pricing) | Frame gen for *any* windowed game |
| Process Lasso | Process automation | Free + Pro lifetime licence | Set-and-forget per-process rules, ProBalance |
| Razer Cortex | Booster + launcher | Free (rewards ecosystem) | "Boost" button, deals, Razer Silver rewards |
| Medal.tv | Clipping / social | Free + Premium | F8 saves the last 30 s, instant share link |
| Overwolf apps | In-game app platform | Free apps, ad / subscription funded (details unverified) | Game-aware overlays (stats, builds, clips) |
| OpenRGB | RGB control | Free, GPL-2.0 | One app replaces every vendor's RGB bloat |
| f.lux | Colour temperature | Free for personal use on Windows | Screen warms automatically at sunset |
| Playnite | Library / launcher | Free, MIT | Every store in one library, fully themeable |
| Wallpaper Engine | Live wallpapers | Paid (£4.49 UK / about $4.99 US on Steam; regional pricing) | Workshop of animated wallpapers, auto-pause in games |
| vibranceGUI | Display (vibrance) | Free, open source | Auto vibrance per game, auto revert on alt-tab |

## Per-app teardown

### NVIDIA App
- **Does:**
  - Game Ready/Studio driver updates and a "unified GPU control center."
  - One-click optimal settings and auto-tuning.
  - DLSS Override and Smooth Motion on RTX 40/50.
  - Overlay with FPS, 1% lows, latency and Reflex Analyzer.
  - Instant Replay of the last 30 s, recording up to 8K HDR or 4K120 HDR, AV1 on RTX 40, and Highlights.
  - Freestyle filters, including **RTX Dynamic Vibrance** and RTX HDR, in 1,200+ games.
  - **G-Assist**, a local AI assistant.
- **Hooks:** it all comes with the driver, and the AI filters are per game.
- **UI style:** dark, modern, sidebar navigation. Overlay opened by a hotkey, Alt+Z by default (hotkey not stated on the page I read).

### AMD Software: Adrenalin Edition
- **Does:**
  - **HYPR-RX** one-click profile that enables Fluid Motion Frames 2.x, Radeon Super Resolution, Anti-Lag, Boost and Chill (Eco variant).
  - **AFMF 2** frame generation, which needs exclusive or borderless fullscreen with V-Sync off.
  - **Anti-Lag 2**, which needs developer integration in the game.
  - Recording, metrics overlay and tuning.
  - Display colour controls (custom colour/saturation exist, as ADLX exposes them; the page wasn't readable).
- **Hooks:** the HYPR-RX "one button" bundle, and frame gen in the driver.
- **UI style:** tabbed dark UI (Home, Gaming, Record & Stream, Performance), big tiles and toggles (verify).

### MSI Afterburner + RivaTuner Statistics Server
- **Does:**
  - GPU overclocking and undervolting, an advanced voltage/frequency curve editor (import/export), custom fan profiles.
  - Real-time monitoring with plugins.
  - On-screen display and benchmarking through RTSS integration.
  - Freeware. 4.6.7 Beta 3 updated June 2026; 4.6.5 is the latest final.
  - RTSS adds the OSD hook engine and frame limiter.
- **Hooks:** the de facto FPS/temps OSD everyone screenshots, the undervolt curve, and a free frame limiter.
- **Anti-cheat note:** RTSS injects into games, and some anti-cheat titles restrict it (see [[Overlays, FPS Counters and Anti-Cheat Safety]]).
- **UI style:** skinnable, dense "hardware dashboard" skins with gauges. The RTSS settings window is very old-school (verify).

### Lossless Scaling
- **Does:**
  - **LSFG 3** frame generation, Fixed (multiplier) or Adaptive (target FPS).
  - Scalers: LS1, FSR, NIS, Integer, XBR, Anime4K.
  - Dual-GPU offload and per-game profiles.
  - Windowed or borderless only.
  - Needs Windows 10 2004+.
- **Reception:** 93% of 17,129 English reviews positive on Steam (Very Positive).
- **Hooks:** "more FPS in *any* game" for about £6 / $7, and works with old or pixel-art games.
- **Mechanics:** works externally on the game's window, with a choice of capture API. A community FAQ recommends WGC over DXGI and suggests running as admin so the overlay and hotkey work over games.
- **UI style:** compact dark window with a profile list on the left and a settings column, plus a big "Scale" button (verify).

### Process Lasso (Bitsum)
- **Does:**
  - ProBalance (temporarily lowers background hogs).
  - Persistent priorities and affinities, CPU Sets.
  - Per-app power plan switching, IdleSaver, Keep Awake.
  - Performance Mode (Bitsum Highest Performance plan while chosen apps run).
  - Watchdog rules, CPU limiter, instance balancer, per-process SMT disable.
- **Price:** free with most features; Pro is a one-time lifetime licence (price not on the page).
- **Hooks:** "set once, applied every launch," and an independent dev since 2002.
- **UI style (from site screenshots):** Windows desktop app with a live CPU, responsiveness, memory and GPU graph on top, a process list with rules underneath, an actions log, and dark-theme screenshots.

### Razer Cortex
- **Does:**
  - Game Booster ("higher framerates and faster load times") and Booster Prime (AI per-game settings).
  - System Booster (junk file cleanup).
  - Game deals price comparison, giveaways.
  - Razer Silver play-to-earn rewards.
  - Game launcher with Handheld Mode and Remote Play.
  - Game Clips of the last 30 s. Windows 10/11 64-bit.
- **Hooks:** one big "Boost" button and getting rewarded for playing.
- **UI style:** Razer black with neon green accents, large game tiles (verify).
- **Lesson:** the rewards and deals ecosystem drives retention more than the boost itself, which the page describes only vaguely.

### Medal.tv
- **Does:**
  - F8 saves the last 30 s, and auto-clips highlights in Fortnite, Valorant, LoL, Apex, CS and others.
  - Editor: trim, per-app audio tracks, captions, stickers, montages.
  - Instant share links, Medal Cloud, library by game, tag or person.
  - Up to 4K144 with H.264, HEVC and AV1. Free, with optional Premium.
- **Hooks:** one key and a link, social virality.
- **UI style (from their site):** clean card-based design, dark mockups, playful lowercase captions.

### Overwolf apps
- **Does:** a platform for in-game apps and overlays built with **HTML/JS**. It claims 1,500+ games, 178K creators and 113M MAU. Related: CurseForge (mods), Tebex and Nitropay for creator monetisation. Its site cites a Forbes headline on $240M paid to creators in 2024.
- **Hooks:** game-aware companion apps (stats, builds, timers) without writing your own overlay tech.
- **For you:** an alternative distribution channel if you build in web tech, but it's a platform dependency (developer terms unverified).
- **UI style:** varies per app. Typically dark, game-themed docked panels (verify).

### OpenRGB
- **Does:** cross-vendor RGB control. GPL-2.0, Windows, Linux and macOS, ARM included. Plugins (effects engine, E1.31, visual layout editor) and a network SDK (port 6742).
- **Hooks:** removes several bloated vendor apps, no accounts, low RAM/CPU.
- **UI style:** plain Qt tabs per device with a colour wheel and LED list. Function over form (verify).

### f.lux
- **Does:** warms display colour at night based on location and sunset, with lighting-type settings and Philips Hue sync. Free for personal use on Windows; corporate licences are paid.
- **Hooks:** automatic, "set your location and forget."
- **Context:** Windows Night Light now covers the basics, and Microsoft points blue-light use cases there rather than at gamma ramps.
- **UI style:** a small window with a daylight curve or timeline and a colour-temperature slider. Tray-first (verify).

### Playnite
- **Does:**
  - Unified library for Steam, Epic, GOG, Battle.net, Ubisoft, EA and more via add-ons, plus emulators.
  - IGDB metadata.
  - Fullscreen controller mode.
  - Themes and extensions.
  - MIT, free, no paywalled features, data stored locally.
- **Hooks:** one library for everything, deep theming, privacy.
- **UI style:** desktop grid, list or details views with cover art. The fullscreen mode looks like a console (verify).
- **For you:** its library plugins are the best reference for reading launchers ([[Launchers, Capture and Integrations]]).

### Wallpaper Engine
- **Does:**
  - Animated 2D/3D, video and web wallpapers.
  - Steam Workshop and an editor.
  - **Auto-pause when a fullscreen or borderless game is active.**
  - Performance and quality settings, multi-monitor, Android companion.
- **Price and reception:** £4.49 UK (about $4.99 US, **unverified**); 97% of 235,926 English reviews positive (Overwhelmingly Positive).
- **Hooks:** user-generated content (the Workshop) is a huge moat, and it is cheap.
- **UI style:** a browser-like grid of wallpaper thumbnails, a right-side properties panel and a Workshop tab (verify).

### vibranceGUI
- **Does:** sets NVIDIA Digital Vibrance or AMD saturation to an in-game level when a listed game is in front, and reverts on alt-tab or close. Can optionally change resolution per game. C#/.NET Framework 4 with a native NVAPI helper DLL.
- **Hooks:** zero-friction automation, "VAC safe" positioning, tray-resident, autostart (HKCU Run key), add any process from a running-process picker.
- **Gaps (= opportunities):** no laptop NVIDIA, no Intel iGPU, dated WinForms look, no HDR awareness, no profile sharing. Intel's IGCL colour sample now shows saturation via a 3×3 matrix block, so the Intel/laptop gap is closable ([[GPU Vendor Wrapper Design]]).
- **Internals worth copying:** read-compare-write (`equalsDVCLevel` before `setDVCLevel`), the 0–63 NVIDIA range with 0 as default, "affect primary monitor only" with a same-screen check before reverting, and optional per-game resolution with restore.
- **UI style:** small, utilitarian WinForms window. Sliders for the Windows and in-game levels, a list of programs, checkboxes (unverified details).
- Detailed internals: [[Display Colour and Vibrance APIs]], [[Game Detection and Per-Game Profiles]].

## More tools worth knowing (short teardowns, from general familiarity — **verify** before quoting)

| Tool | What it does | Hook | Mechanism / caveat | Lesson for you |
|---|---|---|---|---|
| **Twinkle Tray** | Tray brightness sliders for every monitor (DDC/CI) + laptop panel, hotkeys, time-of-day schedules | Windows-11-style flyout that feels native | DDC/CI + WMI; open source (licence **unverified**, believed MIT) | Native-looking flyouts win; DDC brightness is a proven want ([[DDC-CI Monitor Control from CSharp]]) |
| **Monitorian** | Minimal multi-monitor brightness tray app | Simplicity | DDC/CI; open source (MIT, **unverified**); on the Microsoft Store | Store distribution works for small tray tools |
| **ControlMyMonitor** (NirSoft) | Reads/writes every VCP code, command line | Power users and scripts | DDC/CI; freeware | Expose a CLI for automation |
| **CapFrameX** | Frametime capture/analysis with rich charts and comparisons | Benchmarks to share | Built on PresentMon (ETW) | Frame-time analysis is a niche with loyal users ([[FPS Counter and Frametime Capture with PresentMon]]) |
| **Intel PresentMon** (app) | Overlay + capture with Intel's metrics (GPU busy, latency, frame gen) | Free, vendor-neutral | ETW; MIT; v2.6.0 latest (2026-09) | You can bundle the same engine |
| **NVIDIA Profile Inspector** | Edits hidden driver profile settings per game | Deep tweaks | Driver profile DB (NVAPI DRS); community tool | Per-game driver settings are wanted; risky UX |
| **CRU (Custom Resolution Utility)** | Edits EDID overrides for custom modes/refresh | Overclocking monitors | Registry EDID overrides; needs restart | Don't go here in a consumer app |
| **FanControl** | Custom fan curves across sensors | Clean UI, plugins | Its optional `inpoutx64.sys` driver got blocked by Vanguard → made opt-in | Bundled drivers are a liability |
| **ReShade / Special K** | Post-processing shaders / game enhancements | Visual mods | **Inject into games** (proxy DLLs); blocked or risky with many anti-cheats | Exactly what an external tool must not do; your differentiator |
| **Xbox Game Bar** | Built-in overlay, widgets, capture, performance panel | Already installed | Win+G; widget SDK (UWP) | A widget is a distribution option for HUDs |
| **Windows Night Light / HDR Calibration** | Built-in colour temperature / HDR profile | Free and built in | OS features | Don't compete; integrate and respect them |

## More tool types: crosshairs, handhelds, Steam utilities, diagnostics

Short teardowns from general familiarity — **verify** prices, licences and current features before quoting any of them.

| Tool | Type | Hook | Mechanism / risk | Lesson |
|---|---|---|---|---|
| **Crosshair X** (Steam) | Crosshair overlay | Huge preset library, designer, per-game | External overlay window (as marketed); competitive-rule questions per title | Presets and a designer sell more than the overlay itself; ship a competitive-titles warning |
| **HudSight** | Crosshair overlay | Long-running, simple | External overlay | Keep it tiny and fast; FAQ about exclusive fullscreen is half the support load |
| **Handheld Companion** (open source) | Handheld control centre (Windows handhelds) | Controller remapping, TDP, per-game profiles, overlay | Uses virtual controller drivers (ViGEm/HidHide-style) for remapping | Powerful, but drivers + input emulation are exactly what anti-cheats dislike; keep such features separable |
| **Armoury Crate SE / Legion Space** | OEM handheld suites | Pre-installed, game library + performance modes | Vendor services and drivers | Users want one panel for TDP, refresh, fan, library; speed and stability matter more than features |
| **Steam Achievement Manager** | Steam utility | Unlocks achievements | Uses the Steamworks client API on behalf of the user; changes the user's account data | Anything that writes account state is not a "utility" feature; avoid in a paid tool |
| **SteamDB browser extension** | Steam store companion | Price history and data on store pages | Browser extension + public data | Companion extensions are a cheap, loved distribution channel |
| **Playnite / GOG Galaxy 2.0** | Unified library | All stores in one place | Library plugins reading launchers' local data and public APIs | Import must be fast and never break when a launcher changes format |
| **HWiNFO** | Diagnostics / sensors | Every sensor, logging, shared memory | Kernel driver; free and Pro editions | Users trust it as ground truth; match its labels and units |
| **GPU-Z** | GPU info | One-window GPU facts + sensor tab | Kernel driver for some reads | Small, single-purpose tools win word-of-mouth |
| **NVIDIA FrameView** | Benchmark capture | Power + frame times for reviewers | PresentMon-based | Reviewers want CSV and per-watt metrics |
| **ISLC (Intelligent Standby List Cleaner)** | "Booster" | Clears standby memory | Placebo for most systems | Popular ≠ effective; your A/B harness is a differentiator |
| **Bloxstrap** | Roblox bootstrapper | Presence, launch options, client config | Edits client config files; limited by Roblox's 2025 Fast Flag allowlist | Platform rules can remove a headline feature overnight; don't build on undocumented knobs |
| **Discord / Steam overlays** | Platform overlays | Already installed | **Injected** into games by the platform | Users already have injected overlays; your external one should explain why it's different |

## How to run a teardown (method an AI can follow)

1. **Install and time the first 60 seconds:** what does the user see, how many clicks to the core value, any account wall?
2. **Inventory the mechanisms:** services installed (`sc query`), drivers (`driverquery /v` diff), startup entries, processes during a game, network endpoints (Resource Monitor). Note anything that loads into games (Process Explorer → game process → DLLs: look for the tool's DLL names).
3. **Map features to user jobs:** "see FPS", "stop stutter", "save the clip", "same settings on every game".
4. **Read the reviews:** sort Steam/Store reviews by most helpful negative; cluster complaints (bloat, crashes, ads, ban fear, false claims).
5. **Price and packaging:** free/paid/subscription, what's gated, refund policy.
6. **Write lessons as requirements:** each lesson becomes a testable line in your spec ("first value in under 60 s", "no service installed", "uninstall leaves nothing").

Never decompile or redistribute a commercial tool's code to "learn" from it; observe behaviour from outside, read open-source projects within their licences.

## What great looks like for a teardown

- [ ] Covers at least one tool per type the product touches (overlay, telemetry, profiles, capture, library, booster), not just the market leader.
- [ ] Each row names the mechanism (external window, ETW, driver, injection) because that decides anti-cheat risk.
- [ ] Prices and licences dated and labelled with region (UK / US / EU) or marked unverified.
- [ ] Ends in a requirements list, not just observations.
- [ ] Includes at least one "what users hate" item per competitor from real reviews, paraphrased.

## Second worked example: teardown-driven spec for a handheld companion

Context: a team plans a lightweight Windows handheld companion (ROG Ally / Legion Go class). Teardown of OEM suites and the open-source Handheld Companion produces this spec:

| Finding | Requirement |
|---|---|
| OEM suites are slow to open from the controller button | Panel opens in < 300 ms from a hotkey; controller-only navigation |
| Users want TDP, refresh rate, FPS cap and brightness in one place | Four controls on the first screen; everything else one level down |
| Controller remapping needs virtual-device drivers | Out of scope for v1 (driver + anti-cheat risk); link to the OEM tool instead |
| Per-game performance profiles are loved | Per-game profiles using [[Per-Game Profile Data Model and UI]] |
| Users fear bans | No injection, no drivers, published compatibility table ([[Anti-Cheat Compatibility Checklist]]) |
| Game Bar compact mode is used on handhelds | Optional Game Bar widget ([[Xbox Game Bar Widget Build Guide]]) |
| Battery anxiety | Battery-time estimate from discharge rate; "on battery" presets |

TDP on Windows handhelds usually needs vendor interfaces or tools such as `ryzenadj` (driver/admin access); treat it as an opt-in, separately documented feature and check each device's support. Refresh rate and FPS caps can use documented display and driver APIs ([[Windows Display Settings Cookbook]], [[Performance Tweaks - Real vs Placebo]]).

## Common AI mistakes when writing teardowns

| Mistake | Fix |
|---|---|
| Quoting prices from memory as fact | Date, region, or "unverified" |
| Listing features without mechanisms | Add the mechanism column; it decides risk |
| Copying a competitor's "boost" claims into your spec | Re-test with the A/B harness |
| Treating injected overlays (RTSS, Discord) as a model to copy | Learn their UX, not their mechanism |
| Ending with observations | End with requirements |

## Patterns across the winners
1. **Automation beats sliders.** vibranceGUI, Process Lasso, f.lux and Wallpaper Engine's auto-pause all "set once, forget."
2. **A single hero action:** F8 (Medal), Boost (Cortex), Scale (Lossless Scaling), HYPR-RX (AMD).
3. **Cheap, one-time price** works on Steam: Lossless Scaling and Wallpaper Engine both cost around £5–6 / $5–7 with huge review counts. See [[Monetisation and Payments]].
4. **UGC and sharing loops:** Workshop, Medal links, Playnite themes.
5. **Trust signals:** "VAC safe," local-only data (Playnite), no accounts (OpenRGB).
6. **Bloat is the enemy:** OpenRGB and vibranceGUI win partly because vendor suites are heavy.

## Feature matrix: where a new gaming utility can win

Rows cover several tool types; pick the rows that match yours.

| Capability | Afterburner + RTSS | NVIDIA App | AMD Adrenalin | vibranceGUI | New tool (target) |
|---|---|---|---|---|---|
| FPS / frametime overlay | Yes, injected OSD | Yes, vendor overlay | Yes, metrics overlay | No | External click-through overlay fed by PresentMon ([[Overlays, FPS Counters and Anti-Cheat Safety]]) |
| Per-game audio device / power plan | No | No (unverified) | No (unverified) | No | Yes ([[Per-Game Profile Data Model and UI]]) |
| Per-game colour, auto revert | No | Per-game filter (RTX Dynamic Vibrance), different mechanism | Per-game display colour (unverified) | Yes | Optional module, all vendors |
| Works on every GPU vendor | Mostly (monitoring) | NVIDIA only | AMD only | NVIDIA + AMD, no Intel | NVIDIA, AMD and Intel |
| HDR awareness | n/a | Yes (RTX HDR) | Partial (unverified) | No | Detect + separate HDR values |
| Crash-safe reset of changed settings | n/a | n/a | n/a | Revert on exit (no watchdog seen) | Journal + watchdog + launch recovery |
| Profile sharing | No | No | No | No | Export/import + gallery |
| Footprint | Small | Large suite | Large suite | Tiny | Tiny tray app |
| Per-game resolution / refresh | No | No (unverified) | No (unverified) | Yes (optional) | Yes ([[Windows Display Settings Cookbook]]) |

## Turning the patterns into requirements

| Pattern | Concrete requirement for a new gaming utility | Note |
|---|---|---|
| Automation beats sliders | Auto-import Steam/Epic games, pre-made profiles | [[Launchers, Capture and Integrations]] |
| Single hero action | One "panic reset" hotkey + one "toggle" hotkey (or one "save clip" key for a capture tool) | [[Hotkeys, Audio, Input and RGB]] |
| Cheap one-time price | About £3–6 / $3–7 / €3–7 one-off, Steam + direct | [[Monetisation and Payments]] |
| UGC loops | Shareable profile files keyed by Steam app ID | [[Per-Game Profile Data Model and UI]] |
| Trust signals | "External only, no drivers, no injection" page + compatibility table | [[Anti-Cheat Compatibility Checklist]] |
| Bloat is the enemy | < 60 MB RAM, 0 % idle CPU, EcoQoS helpers | [[Project Walkthrough - Gaming Tray Utility]] |

## Pricing and positioning decision guide

```mermaid
flowchart TD
  A[Core feature set ready] --> B{Unique vs the free incumbent in your category?}
  B -- "No: same features" --> F["Free or open source, build reputation"]
  B -- "Yes: external-only, multi-vendor, crash-safe, modern UI" --> C{Where are your buyers?}
  C -- Steam players --> S["Steam, about 4-6 GBP / 5-7 USD, one-time, reviews drive discovery"]
  C -- Enthusiasts / forums --> D[Direct sale with licence key, about the same price]
  S --> T[Free demo or generous refund policy]
  D --> T
```

Price points are anchored on Lossless Scaling and Wallpaper Engine (UK prices checked on Steam in November 2026; US prices from memory, **unverified**; Steam sets regional prices per country); the decision itself is a suggestion, not sourced.

## UI patterns to copy (and to avoid)

| Pattern | Seen in | Copy? |
|---|---|---|
| Tray flyout with per-device sliders, Windows 11 styling | Twinkle Tray, EarTrumpet | Yes — the main surface of a tray utility (audio, brightness, profiles) |
| Left profile list + right settings column | Lossless Scaling, Process Lasso | Yes — the settings window |
| One big hero button | Lossless Scaling (Scale), Cortex (Boost) | Yes — "Test 10 s" or "Apply now" |
| Live graph header | Process Lasso, Afterburner | Only if you show live data (frametime tool) |
| Dense skinnable gauges | Afterburner | No — niche taste, high cost |
| Ads/rewards/deals feed | Cortex, Overwolf apps | No for a paid utility; erodes trust |
| Card grid with art | Playnite, Wallpaper Engine | Yes for "Import games" with Steam art |

## Worked example

**Goal:** turn this teardown into code. Rebuild the hook several winners share — f.lux's "disable for this app", Wallpaper Engine's auto-pause, vibranceGUI's per-game switch: *when a listed game is in front, change one setting; undo it when focus leaves*. The example setting is a per-monitor colour temperature (an f.lux-style night tint that turns off on the game's monitor); the same class takes any per-monitor value (DDC brightness, a GPU colour level). Then close three common gaps: per-monitor revert on multi-monitor desks, flicker-free alt-tab, and a comparison page that stays honest.

**Licence first.** f.lux is closed source and vibranceGUI's repository has **no licence file** (all rights reserved): you may study behaviour, but you may not copy code ([[Reference Repos - Gaming Utilities and Hardware Tools]]). The code below is written from the *behaviour* described in this note (foreground check, read-compare-write, same-screen revert), not from any tool's source.

**Step 1 — listen for foreground changes without polling or injecting.** `SetWinEventHook(EVENT_SYSTEM_FOREGROUND, …, WINEVENT_OUTOFCONTEXT)` delivers events to your own thread's message loop. Out-of-context means no DLL goes into any other process; that is the difference from the injecting tools in the table above.

**Step 2 — identify the process with a query-only handle.** `OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION)` plus `QueryFullProcessImageNameW` gives the exe path even for elevated games, and asks for no read or write rights. If anti-cheat strips even that, fall back to the window class or title and log it.

**Step 3 — debounce.** Alt-tab through three windows fires three events in about 100 ms. Wait 250 ms of quiet before acting, so the monitor doesn't flash.

**Step 4 — per-monitor apply and revert.** Find the game's monitor with `MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST)`. Apply only there, remember which monitor you changed, and revert only that one when focus leaves. This generalises the "primary monitor only" options seen in older tools to any number of displays.

**Step 5 — read-compare-write.** Read the current value, skip the write if it already matches. Fewer driver calls, no visible flicker, and a quieter log for support.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Text;

public interface IMonitorSetting              // e.g. colour temperature in kelvin via a gamma ramp, DDC brightness, a GPU colour level
{
    int Get(IntPtr hMonitor);
    void Set(IntPtr hMonitor, int level);
    int DesktopLevel(IntPtr hMonitor);
}

public sealed class ForegroundSettingSwitcher : IDisposable
{
    delegate void WinEventProc(IntPtr hook, uint evt, IntPtr hwnd, int idObject, int idChild, uint thread, uint time);
    [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint min, uint max, IntPtr hmod, WinEventProc cb, uint pid, uint tid, uint flags);
    [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr hook);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
    [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern bool QueryFullProcessImageNameW(IntPtr h, uint flags, StringBuilder name, ref uint size);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);

    const uint EVENT_SYSTEM_FOREGROUND = 0x0003, WINEVENT_OUTOFCONTEXT = 0x0000, WINEVENT_SKIPOWNPROCESS = 0x0002;
    const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000, MONITOR_DEFAULTTONEAREST = 0x2;

    private readonly WinEventProc _proc;                    // keep a reference or the GC collects it -> crash
    private readonly IntPtr _hook;
    private readonly IMonitorSetting _setting;
    private readonly Func<string, int?> _levelForExe;     // profile lookup: exe file name -> level (e.g. 6500 K = no tint), or null
    private readonly System.Windows.Forms.Timer _debounce = new() { Interval = 250 };
    private IntPtr _pendingHwnd, _changedMonitor;

    public ForegroundSettingSwitcher(IMonitorSetting setting, Func<string, int?> levelForExe)
    {
        _setting = setting; _levelForExe = levelForExe;
        _proc = OnEvent;
        _hook = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero, _proc, 0, 0,
                                WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS);   // call on the UI thread (has a message loop)
        _debounce.Tick += (_, _) => { _debounce.Stop(); Evaluate(_pendingHwnd); };
    }

    private void OnEvent(IntPtr hook, uint evt, IntPtr hwnd, int idObject, int idChild, uint thread, uint time)
    {
        _pendingHwnd = hwnd;
        _debounce.Stop(); _debounce.Start();                // restart the 250 ms quiet window
    }

    private void Evaluate(IntPtr hwnd)
    {
        var exe = ExeName(hwnd);
        int? level = exe is null ? null : _levelForExe(exe);
        var monitor = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);

        // Leaving a game, or the game moved to another monitor: revert the monitor we changed.
        if (_changedMonitor != IntPtr.Zero && (level is null || monitor != _changedMonitor))
        {
            WriteIfDifferent(_changedMonitor, _setting.DesktopLevel(_changedMonitor));
            _changedMonitor = IntPtr.Zero;
        }
        if (level is int l)
        {
            WriteIfDifferent(monitor, l);
            _changedMonitor = monitor;
        }
    }

    private void WriteIfDifferent(IntPtr monitor, int level)
    {
        if (_setting.Get(monitor) != level) _setting.Set(monitor, level);   // read-compare-write
    }

    private static string? ExeName(IntPtr hwnd)
    {
        GetWindowThreadProcessId(hwnd, out uint pid);
        if (pid == 0) return null;
        IntPtr h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);   // query only: no read/write rights
        if (h == IntPtr.Zero) return null;
        try
        {
            var sb = new StringBuilder(1024); uint size = (uint)sb.Capacity;
            return QueryFullProcessImageNameW(h, 0, sb, ref size) ? Path.GetFileName(sb.ToString()) : null;
        }
        finally { CloseHandle(h); }
    }

    public void Dispose()
    {
        _debounce.Dispose();
        if (_hook != IntPtr.Zero) UnhookWinEvent(_hook);
        if (_changedMonitor != IntPtr.Zero) WriteIfDifferent(_changedMonitor, _setting.DesktopLevel(_changedMonitor));
    }
}
```

`HMONITOR` handles can change when displays are plugged in or out, so on `WM_DISPLAYCHANGE` revert everything and clear `_changedMonitor`; for long-lived storage use the stable monitor IDs from [[HDR, Monitors and Multi-Monitor]].

**Step 6 — the comparison page.** Build it from the feature matrix above, one row per capability, and add a "checked on" date to each competitor column. Rules that keep it fair: compare only things a buyer can verify, link to each competitor's own page, write "not found" instead of "doesn't have" when you couldn't confirm, and re-check before every sale or major update. Comparative advertising must be accurate and verifiable in most markets: in the UK under the CAP Code (ASA), in the EU under the Misleading and Comparative Advertising Directive, in the US under the FTC Act's rules on deceptive claims (summary from knowledge, **unverified** wording).

**Step 7 — measure the gap you claim.** Before writing "tiny footprint", measure: private bytes after 10 minutes idle (target under 60 MB), CPU over a 5-minute idle window (target 0.0 % average in Task Manager), and time from alt-tab to the setting change (target under 300 ms including the debounce). Put the numbers and the test machine on the page.

## Pitfalls
- **Copying the feature list, not the hook.** Fix: pick one hero job and nail it.
- **Racing free vendor suites on breadth.** NVIDIA App/Adrenalin are free. Fix: win on one job done well, multi-vendor support, a tiny footprint, external-only design and crash safety.
- **Vague boost claims.** Reviews punish placebo. Fix: measured "Prove it" results ([[Performance Tweaks - Real vs Placebo]]).
- **Quoting stale prices/reviews.** Steam numbers move. Fix: re-check before publishing a comparison page.
- **Implying anti-cheat guarantees.** Fix: Lossless Scaling's "community found it safe, cannot be guaranteed" tone.

## FAQ

**Can I reuse an open-source tool's code in a paid app?**
Only if its licence allows it. MIT (Playnite, PresentMon) allows it with the notice; GPL-2.0 (OpenRGB) means your app must be GPL too if you link or copy; no licence (vibranceGUI) means all rights reserved. Read code to understand the approach, then write your own from documented APIs, as in the worked example.

**Is vibranceGUI's "VAC safe" claim something I can copy?**
Copy the idea, not the claim. Write what your app does ("uses Windows and driver APIs from outside the game, no injection") and that compatibility is tested, not guaranteed. Valve and other anti-cheat vendors don't certify third-party tools ([[Anti-Cheat Compatibility Checklist]]).

**Do the free GPU suites (NVIDIA App, Adrenalin) make a small utility pointless?**
No. They are vendor-locked and heavy, and their features often work differently from what a focused tool does (for example, NVIDIA's RTX Dynamic Vibrance is a per-game Freestyle filter, not display-engine Digital Vibrance; how it is applied inside games is **unverified**). A small tool can win on all-vendor support, a tiny footprint, multi-monitor control and doing one job well.

**How do I compete with free tools?**
Charge a small one-time price (about £3–6 / $3–7 / €3–7) for things free tools lack: all three GPU vendors, an injection-free overlay, crash-safe reset, per-monitor or per-device profiles and a modern UI. Keep a free trial or demo so people can check their hardware first ([[Pricing Models for Desktop Utilities]]).

**Which gap is the most valuable to close first?**
It depends on the category. Overlays and FPS tools: an external, injection-free overlay. Boosters: measured "prove it" results. Colour tools: laptop and Intel support, which vibranceGUI and the vendor suites leave out ([[Intel Arc Colour Control with IGCL]]). Profile switchers: crash-safe restore of everything changed.

**Should a utility have an overlay like RTSS?**
Only an external one. RTSS-style OSDs inject into the game, which is the trust risk you are selling against. A click-through window is enough for a small status badge ([[Crosshair Overlay Without Injection]]).

**What about HDR? None of the classic tools handle it.**
Detect HDR per monitor and keep separate SDR and HDR values for anything that looks different in HDR (overlay brightness, colour, crosshair colour). Default the HDR value to "don't change" ([[HDR, Monitors and Multi-Monitor]]).

**Can I name competitors on a comparison page?**
Yes, if the comparison is accurate, current and verifiable, and you don't use their logos or imply endorsement. Date every claim and remove ones you can no longer check.

**Where do teardowns of the hardware suites live?**
Razer Synapse, Logitech G HUB, Corsair iCUE and similar are in [[Peripheral and Hardware Suite Teardowns]]; creator and clip apps are in [[Gaming Companion and Creator Economy Teardowns]].

## Unverified / changes fast
- All prices, review counts and version numbers (checked 2026-11; Steam figures change weekly).
- UI-style lines marked "(verify)".
- Licences of Twinkle Tray, Monitorian, CapFrameX.
- Overwolf's developer terms and revenue claims.
- NVIDIA App: the page (checked 2026-11-27) lists RTX Dynamic Vibrance, RTX HDR, Smooth Motion, DLSS Override, G-Assist and Instant Replay, but doesn't say whether classic Digital Vibrance has moved over from the Control Panel.

- Crosshair X, HudSight, Handheld Companion, Armoury Crate SE and Legion Space feature sets and mechanisms (from general familiarity, 2026-12).

## Key takeaways
- The best-loved tools automate one job well and stay out of the way in the tray.
- Steam is a proven storefront for paid Windows gaming utilities priced around £5 / $5.
- The weak spots of incumbents are dated UIs (RTSS, vibranceGUI), injected overlays, heavy vendor suites, missing Intel or laptop support, no HDR awareness, and vague "boost" claims.

## Feature ideas to reuse
- One hero hotkey or button per app.
- Auto-pause or auto-revert whenever a fullscreen game is active.
- A profile/preset sharing gallery (a lightweight Workshop).
- A "No account, local only" trust statement.
- Per-game profiles that auto-import from installed libraries.
- Optional rewards or achievements for streaks, Cortex-style, only if it fits.
- A public comparison page against the incumbents in your category (for example "vs RTSS / NVIDIA App / Adrenalin") built from the feature matrix above, kept honest with "unverified" marks.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — vibranceGUI (no licence: study only), PresentMon, CapFrameX, OpenRGB (read only), Playnite, FanControl and the injection-based tools to avoid.
- [[Reference Repos - Windows Desktop Apps]] — Twinkle Tray and EarTrumpet, the flyout UIs worth copying.
- [[Peripheral and Hardware Suite Teardowns]] — vendor suites (Synapse, G HUB, iCUE) and their bloat complaints.
- [[Postmortems - Supply Chain and Update Failures]] — ASUS Live Update "ShadowHammer": why a hardware utility's updater must be signed and boring.
- [[Template - WPF Tray Utility]] — the shell the `ForegroundSettingSwitcher` above plugs into.
- `SetWinEventHook` reference (out-of-context foreground events): https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook
- NVIDIA NVAPI SDK headers: https://github.com/NVIDIA/nvapi
- AMD ADLX SDK: https://gpuopen.com/adlx/

- Handheld Companion (open source): https://github.com/Valkirie/HandheldCompanion
- [[Peripheral and Hardware Suite Teardowns]] — OEM peripheral suites in depth.

## Sources
- https://github.com/juv/vibranceGUI
- https://vibrancegui.com/
- https://www.nvidia.com/en-us/software/nvidia-app/
- https://www.amd.com/en/products/software/adrenalin/hypr-rx.html
- https://amd.com/en/products/software/adrenalin/afmf.html
- https://www.amd.com/antilag
- https://www.guru3d.com/download/msi-afterburner-beta-download/
- https://www.guru3d.com/download/rtss-rivatuner-statistics-server-download
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://sageinfinity.github.io/docs/FAQ/dxgiwgc
- https://bitsum.com/
- https://www.razer.com/cortex
- https://medal.tv/
- https://www.overwolf.com/
- https://openrgb.org/
- https://justgetflux.com/
- https://playnite.link/
- https://store.steampowered.com/app/431960/Wallpaper_Engine/
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/nf-wingdi-setdevicegammaramp
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://raw.githubusercontent.com/intel/drivers.gpu.control-library/master/Samples/Color_Samples/Color_Sample_App.cpp
- https://github.com/GameTechDev/PresentMon/releases — rechecked 2026-11 (v2.6.0 latest)
- https://github.com/Rem0o/FanControl.Releases/issues/1694 — Vanguard blocking `inpoutx64.sys`

## Related
- [[Blueprint - Build a Display Colour Utility]] — turning the display-colour gaps into a plan
- [[Project Walkthrough - Gaming Tray Utility]] — a per-game profile tray utility built end to end
- [[Gaming Companion and Creator Economy Teardowns]] — Medal, Overwolf, creator economics
- [[Paid Utility Teardowns]] — non-gaming paid utilities
- [[Feature Ideas Bank]] and [[UI Patterns That Keep Users]]
- [[Pricing Models for Desktop Utilities]], [[Where to Sell Desktop Software]], [[Marketing a PC Utility]]
- [[Store Listing and Screenshots for a Gaming Utility]] — Steam and Microsoft Store pages for your own utility
- [[DDC-CI Monitor Control from CSharp]], [[FPS Counter and Frametime Capture with PresentMon]], [[Crosshair Overlay Without Injection]]
