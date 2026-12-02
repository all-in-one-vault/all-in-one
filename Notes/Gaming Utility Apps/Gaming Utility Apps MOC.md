---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, moc]
source: claude-chat
cssclasses: [sec-gaming]
type: moc
summary: "Map of the Gaming Utility Apps section: notes on building and selling PC gaming tools of every kind (FPS counters, overlays, hardware monitors, network ping monitors, input testers, controller remappers, game-event (GSI) integrations, crash and stutter diagnostics, deals and wishlist notifiers, per-game profiles, launchers, storage managers, driver checkers, capture helpers, display colour and HDR, Game Bar widgets), with reading order and build paths."
use-when: ["starting any gaming utility, overlay, monitor or companion tool", "finding the right note for an FPS, overlay, telemetry, profile, display or anti-cheat question", "planning a build order for a gaming tool"]
stack: [csharp, dotnet, win32, cpp]
level: beginner
verified: 2026-11-28
---

# Gaming Utility Apps MOC

> [!summary] TL;DR
> - This section is the reference for **PC gaming utilities**: FPS counters and frametime capture, overlays and crosshairs, GPU/hardware monitors, per-game profiles (audio device, power plan, display, keybinds), game launchers and library tools, clip/recording helpers, display colour and HDR tools, and Steam/Xbox widgets, plus how to sell them.
> - Three non-negotiables run through every note: **never touch game processes** (query/synchronize only, no injection, no drivers), **always journal and restore** what you change, and **route per device** (hybrid laptops, several monitors and several audio devices are normal).
> - Start with [[Gaming Utility Teardowns]] → [[Anti-Cheat Compatibility Checklist]] → the build path for your tool type below.
> - Facts were checked in 2026-11 and the main notes expanded 2026-12-01 (acceptance bars, second worked examples in other project types, common AI mistakes); vendor APIs (NVAPI especially), PresentMon versions and anti-cheat behaviour change without notice — read each note's "Unverified / changes fast".

## Use this note when
- You're about to build or extend a gaming utility (overlay, FPS counter, hardware monitor, profile switcher, launcher companion, capture helper, display tool) and need the right notes in the right order.

## What kinds of tool this section covers
| Tool type | Examples of what people build | Start with |
|---|---|---|
| FPS counter / frametime | Benchmark logger, 1 % low readout | [[FPS Counter and Frametime Capture with PresentMon]] |
| Overlays and crosshairs | Click-through HUD, crosshair, profile badge | [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| Hardware / GPU monitor | Temps, clocks, power, tray readout | [[GPU Telemetry - Temps, Clocks and Power]] |
| Per-game profiles | Switch audio device, power plan, display mode, keybinds when a game starts | [[Game Detection and Per-Game Profiles]] |
| Launchers and library tools | Library scanner, launcher companion, playtime tracker | [[Launchers, Capture and Integrations]] |
| Clip and recording helpers | Instant-replay trigger, screenshot organiser | [[Launchers, Capture and Integrations]] |
| Display colour and HDR | Saturation/vibrance, HDR toggle, monitor brightness | [[Display Colour and Vibrance APIs]] |
| Steam / Xbox widgets | Win+G widget, Steam Deck plugin | [[Xbox Game Bar Widget Build Guide]] |
| Session boosters | Honest "game mode" (power plan, overlays off) | [[Performance Tweaks - Real vs Placebo]] |
| Network / ping monitors | Ping, jitter and loss badge, "why am I lagging" diagnosis, bufferbloat test | [[Network Ping, Jitter and Packet Loss Monitor for Games]] |
| Input testers | Mouse polling rate, key chatter and rollover, controller drift and deadzones | [[Input Testers - Mouse Polling Rate, Keyboard and Controller]] |
| Storage managers | Game sizes across launchers, NVMe placement, safe moves, shader cache cleaning | [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]] |
| Driver checkers | GPU/driver inventory, update and known-issue notices, driver-gated features | [[GPU Driver Version Detection and Update Notifier]] |
| Game-event integrations | RGB/OBS/smart-light reactions, second-screen stats, match-summary bots from official data | [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]] |
| Controller tools | Desktop controller mode, remapping guidance, virtual pads (and when not to) | [[Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat]] |
| Crash and stutter doctors | "Why did my game crash", stutter correlation, support triage | [[Game Crash and Stutter Diagnostics for Players - Event Logs, TDRs and WHEA]] |
| Deals and wishlist tools | Price alerts, historical lows, free-game feeds | [[Game Deals, Wishlist and Free-Game Notifier]] |

## Start here
1. [[Gaming Utility Teardowns]] — what users already love and where the gaps are, across FPS, overlay, monitor, launcher and display tools.
2. [[Anti-Cheat Compatibility Checklist]] — the rules every feature must pass.
3. [[Project Walkthrough - Gaming Tray Utility]] — a full C# per-game profile tray utility (power plan, audio device, FPS overlay, optional display colour) to copy patterns from.
4. Then follow a build path below.

## All notes

### Plan and position
- [[Gaming Utility Teardowns]] — 13 popular utilities plus monitor/frametime tools, hook features, UI styles, prices, patterns and gaps; extra rows for crosshairs, handheld suites, Steam utilities and diagnostics, a teardown method and a handheld-companion spec.

### Detection and profiles
- [[Game Detection and Per-Game Profiles]] — foreground hook, polling vs WMI vs ETW, exclusive vs borderless fullscreen, profile engine rules for any per-game setting (audio, power plan, overlay, display); auto-detecting unprofiled games, what protected processes allow, presence-based detection in a Discord bot.
- [[Per-Game Profile Data Model and UI]] — record model (audio, power, overlay, display fields) with Default inheritance, scored explainable matcher, atomic JSON storage, import/export, UI states; share codes, cross-PC sync, Discord profile cards.

### Overlays and measurement
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — injected vs external overlays, click-through window styles, anti-cheat families (now incl. FACEIT's TPM/Secure Boot/VBS rules), presentation-latency caveat; low-overhead rendering (DirectComposition) and a secure OBS browser-source stream overlay.
- [[FPS Counter and Frametime Capture with PresentMon]] — PresentMon 2.x versions, integration options, columns, FPS/1% low maths, PresentMode values; direct-ETW minimal counter, service API flow, community benchmark board.
- [[Crosshair Overlay Without Injection]] — tiny layered click-through crosshair window, DPI-correct centring, presets, fairness rules; capture exclusion and its anti-cheat nuance, rendering-path choice, Electron variant.
- [[GPU Telemetry - Temps, Clocks and Power]] — NVML, ADLX, IGCL, D3DKMT perf data, PDH, PresentMon service; one `ITelemetrySource`/`TelemetryHub` with per-field fallback; no-driver rule; driver-free CPU/RAM/VRAM, LibreHardwareMonitor's PawnIO switch, phone companion.
- [[Xbox Game Bar Widget Build Guide]] — SDK still active (7.3.2607010, 2026-07); UWP widget manifest, activation, AppService bridge to a desktop companion app, publishing, when to skip it; widget UI rules and a web-backed widget with no tray app.

### Extras and integrations
- [[Hotkeys, Audio, Input and RGB]] — RegisterHotKey, Core Audio scenes, session-only mouse tweaks, OpenRGB SDK and Windows Dynamic Lighting; level meters, process loopback, ducking, controller input, banned input patterns, Tauri shortcuts.
- [[Launchers, Capture and Integrations]] — Steam/Epic/other library scans, WGC capture, OBS websocket clips, Discord presence; replay-buffer design and a clip-sharing web service.
- [[Network Ping, Jitter and Packet Loss Monitor for Games]] — RTT/jitter/loss/percentile maths, finding the game's server via TCP tables and ETW (never memory), ICMP vs TCP probes, MTR-style hops, Wi-Fi health, bufferbloat grading, network "booster" myths; a tray ping overlay and a Roblox in-game ping indicator. *(new 2026-12-01)*
- [[Input Testers - Mouse Polling Rate, Keyboard and Controller]] — Raw Input polling-rate measurement incl. 8 kHz via `GetRawInputBuffer`, scan-code keyboard rollover/chatter, XInput/GameInput/SDL3 drift and deadzones, what software cannot measure; a tray "check my gear" page and a browser tester with `pointerrawupdate`. *(new 2026-12-01)*
- [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]] — Steam/Epic/GOG/Xbox scanning, size on disk, NVMe detection, launcher-native moves with a journaled junction fallback, allowlisted shader/launcher cache cleaning; a storage tab and shader-cache handling in an indie game. *(new 2026-12-01)*
- [[GPU Driver Version Detection and Update Notifier]] — registry + DXGI inventory, NVIDIA/AMD/Intel version names, curated update feed, driver gating, Linux/macOS equivalents; a drivers card and crash triage by driver for an indie game backend. *(new 2026-12-01)*
- [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]] — the data ladder (GSI, local APIs, logs, web APIs, Overwolf), CS2/Dota 2 GSI config + loopback C# listener with token and deltas, League Live Client Data API with pinned cert, Riot web API key/policy rules, log tailing; CS2 lights/OBS reactions and a League match-summary Discord bot. *(new 2026-12-01)*
- [[Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat]] — five remapping routes, XInput/GameInput/SDL3, ViGEmBus retired (v1.22.0, 2023), HidHide/uinput, what counts as cheating (turbo, macros, KBM-to-pad); a desktop-only XInput mouse mode and a rebinding screen for a browser game. *(new 2026-12-01)*
- [[Game Crash and Stutter Diagnostics for Players - Event Logs, TDRs and WHEA]] — crash buckets, event IDs (Display 4101, LiveKernelEvent 141/117, WHEA 18/19, Kernel-Power 41, App Error 1000, 2004, disk 129/153), no-admin `EventLogReader` collector, rules engine, stutter correlation, redacted reports; tray panel and a Discord triage bot. *(new 2026-12-01)*
- [[Game Deals, Wishlist and Free-Game Notifier]] — ITAD/CheapShark/Steam/Epic data sources and terms, price model with region and tax, historical-low and alert rules, affiliate disclosure (UK/US/EU), key-shop warning; C# wishlist watcher and an MV3 historical-low badge with a caching backend. *(new 2026-12-01)*
- [[Performance Tweaks - Real vs Placebo]] — which boosters are real, power plan/overlay and priority done honestly, Game Mode, A/B proof harness; per-app GPU preference, tweaks to refuse (VBS/HVCI, Secure Boot), in-game performance mode.

### Display colour, HDR and monitors (one tool type among several)
- [[Blueprint - Build a Display Colour Utility]] — requirements, architecture, stack choice (.NET 10), MVP vs Pro, milestones, crash-safe reset and risks for a display colour utility.
- [[Display Colour and Vibrance APIs]] — every colour route (NVAPI DVC, ADLX, IGCL, gamma ramp, ICC/MHC2, DDC/CI), pipeline order, ACM, IDs and status codes.
- [[GPU Vendor Wrapper Design]] — one `IColorBackend` over NVAPI (pure C# by function ID), ADLX and IGCL shims; per-display router; error mapping.
- [[Intel Arc Colour Control with IGCL]] — Intel Arc/iGPU saturation via the 3×3 pixel-transform block; shim + C# backend; the laptop-panel answer; also IGCL's non-colour areas (per-app frame limit, low latency, telemetry).
- [[HDR, Monitors and Multi-Monitor]] — HDR/ACM/WCG detection and toggle, SDR white level, stable monitor identity, multi-monitor rules.
- [[Windows Display Settings Cookbook]] — P/Invoke recipes: modes, resolution/refresh switching, exact Hz, revert, identity, adapter vendor, HDR, error codes.
- [[DDC-CI Monitor Control from CSharp]] — monitor brightness/contrast/gains/input/power over DDC/CI, VCP codes, caps parsing, worker, laptop WMI; Linux/macOS routes and an input-switch CLI.
- [[Linux and Steam Deck Display and Colour Control]] — X11 vs Wayland, `nvidia-settings`/nvibrant DVC, KWin colour, Gamescope saturation property, vkBasalt caveat, Decky plugin + C# Linux backend code; non-colour Linux/Deck blocks (MangoHud logs, GameMode, hwmon, TDP) and a per-game TDP Decky plugin.

### Build and ship
- [[Project Walkthrough - Gaming Tray Utility]] — the full C# build of a per-game profile tray utility in 13 steps: tray, watcher, engine, modules (power plan, audio device, FPS overlay, display colour), journal, watchdog, hotkeys, auto-start, packaging, tests.
- [[Anti-Cheat Compatibility Checklist]] — allowed vs forbidden APIs, process-access gate, CI and binary scans, handle audit, test protocol, first-party BattlEye/EAC/Ricochet statements, FACEIT requirements, behaviour patterns that get tools flagged, signing, release evidence pack, Roblox player-tool example, support playbook.
- [[Store Listing and Screenshots for a Gaming Utility]] — Steam Player Tools rules, every capsule/library size, screenshots and trailer for a utility, Microsoft Store specs and MSI/EXE rules, copy templates; direct distribution (website, winget, GitHub, itch.io), signing, companion browser-extension listing.

## Build paths

**If you are building an FPS counter / benchmark tool:**
[[FPS Counter and Frametime Capture with PresentMon]] → [[Overlays, FPS Counters and Anti-Cheat Safety]] → [[Game Detection and Per-Game Profiles]] → [[Performance Tweaks - Real vs Placebo]] (A/B harness) → [[Anti-Cheat Compatibility Checklist]].

**If you are building a crosshair or HUD overlay:**
[[Overlays, FPS Counters and Anti-Cheat Safety]] → [[Crosshair Overlay Without Injection]] → [[Hotkeys, Audio, Input and RGB]] → [[Game Detection and Per-Game Profiles]] → [[Anti-Cheat Compatibility Checklist]].

**If you are building a GPU / hardware monitor or a Win+G widget:**
[[GPU Telemetry - Temps, Clocks and Power]] → [[Overlays, FPS Counters and Anti-Cheat Safety]] → [[Xbox Game Bar Widget Build Guide]] → [[Anti-Cheat Compatibility Checklist]].

**If you are building a per-game profile switcher (audio device, power plan, keybinds, display):**
[[Gaming Utility Teardowns]] → [[Game Detection and Per-Game Profiles]] → [[Per-Game Profile Data Model and UI]] → [[Hotkeys, Audio, Input and RGB]] → [[Performance Tweaks - Real vs Placebo]] (power plan done honestly) → [[Project Walkthrough - Gaming Tray Utility]] → [[Anti-Cheat Compatibility Checklist]].

**If you are building a game library / launcher companion or a clip helper:**
[[Launchers, Capture and Integrations]] → [[Per-Game Profile Data Model and UI]] → [[Game Detection and Per-Game Profiles]] → [[Hotkeys, Audio, Input and RGB]] (capture hotkeys).

**If you are building a "game mode" / session booster:**
[[Performance Tweaks - Real vs Placebo]] → [[Game Detection and Per-Game Profiles]] → [[Hotkeys, Audio, Input and RGB]] (audio scenes) → [[FPS Counter and Frametime Capture with PresentMon]] (proof) → [[Anti-Cheat Compatibility Checklist]].

**If you are building a display colour / HDR tool:**
[[Blueprint - Build a Display Colour Utility]] → [[Display Colour and Vibrance APIs]] → [[GPU Vendor Wrapper Design]] (+ [[Intel Arc Colour Control with IGCL]]) → [[Windows Display Settings Cookbook]] → [[HDR, Monitors and Multi-Monitor]] → [[Game Detection and Per-Game Profiles]] → [[Anti-Cheat Compatibility Checklist]].

**If you are building a monitor brightness / multi-monitor tray tool:**
[[DDC-CI Monitor Control from CSharp]] → [[HDR, Monitors and Multi-Monitor]] → [[Windows Display Settings Cookbook]] → [[Project Walkthrough - Gaming Tray Utility]] (tray, hotkeys, auto-start patterns).

**If Linux or Steam Deck users ask for your tool:**
[[Linux and Steam Deck Display and Colour Control]] (Decky plugins, Gamescope) → [[GPU Vendor Wrapper Design]] (backend pattern) → [[Per-Game Profile Data Model and UI]].

**If you are building a network / ping monitor:**
[[Network Ping, Jitter and Packet Loss Monitor for Games]] → [[Game Detection and Per-Game Profiles]] → [[Overlays, FPS Counters and Anti-Cheat Safety]] → [[Performance Tweaks - Real vs Placebo]] (honest claims) → [[Anti-Cheat Compatibility Checklist]].

**If you are building an input tester or a peripheral companion:**
[[Input Testers - Mouse Polling Rate, Keyboard and Controller]] → [[Hotkeys, Audio, Input and RGB]] → [[Anti-Cheat Compatibility Checklist]] → [[Peripheral and Hardware Suite Teardowns]].

**If you are building a storage manager or library cleaner:**
[[Launchers, Capture and Integrations]] → [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]] → [[Game-Adjacent Tools Build Guide]] (save snapshots) → [[Project Walkthrough - Gaming Tray Utility]] (journal pattern).

**If you need GPU/driver info, update notices or driver-gated features:**
[[GPU Driver Version Detection and Update Notifier]] → [[GPU Vendor Wrapper Design]] → [[GPU Telemetry - Temps, Clocks and Power]].

**If your tool reacts to what happens in a game (lights, OBS, stats, match bots):**
[[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]] → [[Game Detection and Per-Game Profiles]] → [[Hotkeys, Audio, Input and RGB]] → [[Launchers, Capture and Integrations]] → [[Anti-Cheat Compatibility Checklist]].

**If you are building a controller companion or remapper:**
[[Input Testers - Mouse Polling Rate, Keyboard and Controller]] → [[Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat]] → [[Game Detection and Per-Game Profiles]] → [[Anti-Cheat Compatibility Checklist]].

**If you are building a crash/stutter diagnostic or support tool:**
[[Game Crash and Stutter Diagnostics for Players - Event Logs, TDRs and WHEA]] → [[GPU Driver Version Detection and Update Notifier]] → [[FPS Counter and Frametime Capture with PresentMon]] → [[GPU Telemetry - Temps, Clocks and Power]].

**If you are building a deals tracker, wishlist alert or free-games bot:**
[[Steam Tools Build Guide]] → [[Game Deals, Wishlist and Free-Game Notifier]] → [[Launchers, Capture and Integrations]] → [[Notification System Backend - Inbox, Preferences and Fan-out]].

**If you are about to list the app for sale:**
[[Store Listing and Screenshots for a Gaming Utility]] → [[Where to Sell Desktop Software]] → [[Marketing a PC Utility]].

```mermaid
flowchart LR
  T[Teardowns] --> A[Anti-Cheat Checklist]
  T --> G[Game Detection]
  G --> P[Profile Data Model]
  P --> PW[Project Walkthrough]
  HK[Hotkeys Audio RGB] --> PW
  L[Launchers and Capture] --> P
  O[Overlays] --> PM[PresentMon]
  O --> X[Crosshair]
  PM --> PT[Performance Tweaks]
  PM --> TEL[GPU Telemetry]
  TEL --> GB[Game Bar Widget]
  B[Display Colour Blueprint] --> D[Display Colour APIs]
  D --> W[GPU Vendor Wrapper]
  W --> I[Intel IGCL]
  D --> H[HDR and Multi-Monitor]
  H --> C[Display Settings Cookbook]
  H --> DDC[DDC-CI Monitor Control]
  D --> LX[Linux and Steam Deck]
  PW --> A
  X --> A
  A --> SL[Store Listing]
  G --> NET[Network Ping Monitor]
  NET --> O
  HK --> IT[Input Testers]
  L --> SM[Storage Manager]
  W --> DRV[Driver Checker]
  TEL --> DRV
  G --> GSI[Game State Integration]
  GSI --> HK
  IT --> CTL[Controller Remapping]
  DRV --> CR[Crash and Stutter Diagnostics]
  PM --> CR
  L --> DEAL[Deals and Wishlist]
```

## How every note in this section is laid out
Since 2026-11-28 every non-MOC note here carries three extra sections on top of the [[Note Standard - AI Reference Format]] layout, so an AI can jump straight to them:
- `## Worked example` (just before Pitfalls): one concrete, step-by-step C# task applied to an example tool that fits the note (an FPS overlay, a per-game profile switcher, a GPU monitor, a launcher companion, a display colour tool and so on). New code there is marked "Not run — check before use."
- `## FAQ` (after Pitfalls/Checklist): 6–10 short answers to the questions that keep coming up: anti-cheat, multi-monitor, HDR, vendor APIs, selling.
- `## Real-world references` (just before Sources): the matching Reference Library and AI Build Kit notes, plus primary docs (learn.microsoft.com, NVIDIA/AMD/Intel SDK pages).

## Build Kit pointers (templates and cookbooks to build with)
| Need | Go to |
|---|---|
| Project skeleton for a tray app (single instance, NotifyIcon, auto-start, settings, logging) | [[Template - WPF Tray Utility]] |
| P/Invoke signatures, window styles, hooks, `RegisterHotKey`, display APIs | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| WPF/WinUI UI recipes (settings pages, sliders, theming, tray flyouts) | [[Cookbook - WPF and WinUI UI Recipes]] |
| Everyday C# (JSON, files, async, logging) | [[Cookbook - CSharp Everyday Tasks]] |
| Solution layout and naming | [[Template - .NET Solution Conventions]], [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Signed release build and installer in CI | [[Template - GitHub Actions Release Pipeline for a Windows App]] |
| Build and runtime errors | [[Errors and Fixes - .NET Build and Runtime]], [[Errors and Fixes - WPF and WinUI]], [[Errors and Fixes - Git, CI and Windows Packaging]] |
| Before shipping | [[Definition of Done Checklists per App Type]], [[Release Readiness Checklist - Any App]] |
| Everything else in the kit | [[AI Build Kit MOC]] |

## Reference Library pointers (real code and real failures to learn from)
| Need | Go to |
|---|---|
| Gaming and hardware repos: LibreHardwareMonitor, nvidiaProfileInspector, NVIDIA/nvapi, PresentMon, CapFrameX, MangoHud, gamescope, Playnite, OpenRGB; injection tools listed as what *not* to do. Check every licence; repos with **no licence** (vibranceGUI is one) are study only, never copy | [[Reference Repos - Gaming Utilities and Hardware Tools]] |
| Windows tray and desktop repos: PowerToys, Twinkle Tray (DDC/CI), EarTrumpet, H.NotifyIcon, WPF UI, Velopack | [[Reference Repos - Windows Desktop Apps]] |
| How desktop apps are structured | [[Architecture Case Studies - Desktop, Editors and Security Apps]] |
| Update channels that shipped malware or broke machines (CCleaner, ASUS Live Update, CrowdStrike) | [[Postmortems - Supply Chain and Update Failures]] |
| Store and platform rules | [[Platform Policies and Guidelines Directory]] |
| Official doc entry points (Win32, .NET, vendor SDKs) | [[Official Documentation Directory]] |
| Neighbouring teardowns and playbooks | [[Peripheral and Hardware Suite Teardowns]], [[System Monitors and Hardware Tools Build Guide]], [[Tray Utilities and Background Helpers Build Guide]], [[AI Features for Gaming Utilities]] |
| Everything else in the library | [[Reference Library MOC]] |

## Remaining gaps (not yet written)
- A tested, compiled reference repo for the walkthrough (all code here is marked "Not compiled").
- Confirmed struct layouts for `GET_ADVANCED_COLOR_INFO_2` / `SET_HDR_STATE` (Windows 11 24H2+): Learn still has no pages (rechecked 2026-11-28). [[HDR, Monitors and Multi-Monitor]] now has the layouts from SDK-header memory with a runtime probe, still marked unverified; check `wingdi.h` from SDK 10.0.26100.
- No CS2-specific Valve GSI page was found (2026-12-01); the CS2 note relies on the CS:GO-era wiki and 2025–2026 libraries. IsThereAnyDeal's docs refused automated fetches, so its endpoint versions in the deals note are unverified.
- EAC first-party pages read directly (easy.ac and Epic help/EOS pages refused automated fetches 2026-11-28; current rows come from search summaries).

## Related vault notes
- [[App Building Hub]] — vault-wide build checklist
- [[Choosing an App Stack]], [[Windows Desktop Stack Picks]]
- [[Tray Startup Single Instance and Hotkeys]], [[Packaging and Installers]], [[Code Signing and SmartScreen]]
- [[Monetisation and Payments]], [[Pricing Models for Desktop Utilities]], [[Marketing a PC Utility]]
- [[Game-Adjacent Tools Build Guide]], [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[UI Review Checklist]], [[Feature Ideas Bank]]
