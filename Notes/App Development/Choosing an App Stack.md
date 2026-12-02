---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, stack]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to pick a mobile, web or desktop stack from platforms, skills and how native it must feel: a decision flow, picks per app type (gaming utility, Windows tray tool, security app, productivity, AI app, companion), a trade-offs table covering Expo, Flutter, KMP, .NET MAUI, Tauri, Electron and native, and a weighted scoring sheet with worked examples."
use-when: ["starting a new app and choosing the framework", "deciding between Expo, Flutter, native, KMP or .NET MAUI", "deciding whether an idea should be a web app, a mobile app or a desktop app", "adding a phone companion to a Windows utility", "explaining a stack choice to a collaborator or an AI assistant"]
stack: [expo, react-native, flutter, swiftui, jetpack-compose, kotlin-multiplatform, dotnet-maui, nextjs, tauri, electron]
level: beginner
verified: 2026-11-28
---

# Choosing an App Stack

> [!summary] TL;DR
> - Choose from **target platforms × your skills × how native it must feel × time to first paying user**. Popularity comes last.
> - **Solo TypeScript default:** Next.js (web) + Expo SDK 58 (mobile) + Tauri 2 or Electron (desktop) + Supabase, sharing one TS package. See [[Full-stack Starter Template for a Solo Dev]].
> - **Go native** (SwiftUI / Compose) when the product *is* a platform feature: widgets, Live Activities, watch, autofill, day-one OS APIs.
> - **Flutter** for identical custom UI everywhere; **KMP** for native UI with shared Kotlin logic; **.NET MAUI** if you live in C# (as many Windows utility developers do) and accept a smaller mobile ecosystem.
> - **Validate on the web first** when no store is needed: no review, instant deploys.
> - For Windows desktop utilities: they usually stay native .NET ([[Windows Desktop Stack Picks]]); their phone companions are best as **Expo** apps sharing a protocol schema.

## Use this note when
- You have an idea and must pick a framework before writing code.
- An AI assistant needs a justified stack recommendation for a brief.
- **Read instead:** [[Mobile Frameworks]] for versions and setup steps; [[Web and Desktop Frameworks]] for Next.js, Tauri and Electron details; [[Windows Desktop Stack Picks]] for WinUI/WPF/.NET decisions; [[Language Picker for App Makers]] for language-level choices; [[Game Engine Picker]] for games; [[Choosing a Backend as a Solo Dev]] for backend-only decisions.

## Decision flow

```mermaid
flowchart TD
    A[New app idea] --> B{Needs an app store?}
    B -- No --> W[Web / PWA<br/>Next.js or Vite]
    B -- Yes --> C{Depends on platform-only features?<br/>widgets, Live Activities, watch, autofill, day-one OS APIs}
    C -- Yes, one platform --> N[Native<br/>SwiftUI or Compose]
    C -- No --> D{Your main language?}
    D -- TypeScript --> E[Expo / React Native]
    D -- Dart, or pixel-identical custom UI --> F[Flutter]
    D -- Kotlin, native UI wanted --> K[Kotlin Multiplatform]
    D -- C# / .NET --> M[.NET MAUI]
    A --> G{Also a desktop app?}
    G -- Small utility --> T[Tauri 2]
    G -- Needs Chromium/Node everywhere --> L[Electron]
    G -- Windows-only, deep OS integration --> X[WinUI 3 / WPF<br/>see Windows Desktop Stack Picks]
```

## Decision shortcuts

- **One platform, best possible feel (widgets, Live Activities, watch, new OS APIs on day one):** go native. Use SwiftUI on Apple and Jetpack Compose on Android.
- **iOS + Android, small team, JS/TS skills:** use React Native with Expo.
- **iOS + Android, pixel-identical custom UI, or you like Dart:** use Flutter.
- **Native UI on each platform with one shared business-logic layer (often an existing Kotlin team):** use Kotlin Multiplatform, optionally with Compose Multiplatform for shared UI.
- **C# developer, line-of-business or a Windows + mobile app sharing .NET models:** .NET MAUI (on CoreCLR from .NET 11).
- **No app store needed, or SEO and links matter:** build a web app or PWA (Next.js, SvelteKit, Astro, or Vite + React).
- **Desktop app:** use Tauri for small, light installers if you can test across OS webviews. Use Electron for identical Chromium everywhere and the most mature ecosystem. For Windows-only utilities that touch drivers, displays or the tray, use native .NET.
- **Solo or indie default:** one codebase language (TypeScript) across web (Next.js), mobile (Expo) and desktop (Tauri or Electron), with a hosted backend (see [[Backend Services and Auth]]).

## By the kind of app you build

| App type | Recommended stack | Why | Watch out for |
|---|---|---|---|
| **Gaming utility** (overlay helper, build planner, loadout tracker, server status) | Desktop: Tauri 2 (or a native Windows stack, see [[Windows Desktop Stack Picks]]). Mobile companion: Expo | Small installers, low RAM while a game runs. Companion shares TS types | Anti-cheat: never read game memory or inject. Many games ban overlays that do (see [[Anti-Cheat Compatibility Checklist]]) |
| **Windows tray utility** (clipboard history, audio switcher, screenshot tool, display tweaks) | Native Windows (.NET). Optional Expo companion for remote control | Needs Win32/WinRT APIs (audio devices, screen capture, hotkeys, display settings) a webview can't reach | Mobile can't change PC settings directly; it sends commands over LAN (see [[Cross-platform Companion Apps]]) |
| **Security app** (password manager, 2FA authenticator, file encryptor) | Native, or Expo with native crypto modules. Desktop: Tauri (Rust crypto) or .NET | You need Keychain/Keystore, biometrics, autofill extensions and audited crypto | Never roll your own crypto. See [[Password Manager Architecture]] and [[App Security Basics]]. Autofill extensions are native targets in every stack |
| **Productivity / habit / notes** | Expo + Supabase (or a sync engine), Next.js for the web app | One TS codebase, offline sync, web sign-up funnel | Offline conflicts. See [[Offline-first and Sync]] |
| **"Cool" consumer app with AI** | Expo + a server-side AI proxy | Fast iteration, OTA fixes, easy paywall with RevenueCat | Token costs, Apple 5.1.2(i) AI disclosure. See [[Building with AI]] |
| **Widget-heavy / Apple-ecosystem app** | SwiftUI | WidgetKit, App Intents and Live Activities are first-class | Apple only |
| **Brand-heavy custom UI or a game-like UI** | Flutter (or a game engine) | Same pixels everywhere | Doesn't look native by default |
| **Internal / business tool** | Web (Next.js) or .NET MAUI if the team is C# | No store friction, SSO | MAUI third-party SDK gaps |
| **Roblox game** | Roblox Studio + Luau | Platform, audience and payments built in | Not an app-store app; see [[Roblox Development MOC]] |
| **Indie game** | Godot, Unity or Unreal | Engines solve rendering, input, audio | See [[Game Engine Picker]] |

## Trade-offs table

| Option | Language | UI approach | Strengths | Weaknesses | Best for |
|---|---|---|---|---|---|
| **SwiftUI** (native) | Swift | Apple-native views | New Apple APIs on day one, best feel, Xcode tooling, StoreKit views | Apple only, needs a Mac | iOS-first apps, Apple ecosystem extras |
| **Jetpack Compose** (native) | Kotlin | Android-native | Best Android integration, Google's recommended UI toolkit | Android only | Android-first apps |
| **React Native + Expo** | TS/JS | Real platform views | Huge JS ecosystem, OTA updates, EAS cloud builds, can share code with the web | Native modules sometimes needed, frequent upgrades (5 RN minors in 2026) | JS/TS developers, startups, solo devs |
| **Flutter** | Dart | Draws every pixel (Impeller) | Consistent UI on all platforms, strong tooling, mobile + web + desktop | Doesn't look native by default, Dart is niche, web output weaker for SEO, 2026 Material package migration | Branded or custom UI, multi-platform from one codebase |
| **Kotlin Multiplatform** | Kotlin | Native UI, or shared Compose Multiplatform | Shares logic without giving up native UI, adopt step by step | iOS side must accept Kotlin; Swift Export still Alpha; smaller ecosystem | Existing Android teams, apps that must feel native |
| **.NET MAUI** | C# | Native controls via handlers; Blazor Hybrid option | One language with .NET backends and Windows apps, strong tooling in Visual Studio | Smaller mobile ecosystem, fewer SDK bindings, history of quality complaints (Microsoft's .NET 11 focus) | C# shops, LOB apps, Windows + mobile |
| **Web / PWA** (Next.js, SvelteKit, Astro, Vite) | TS/JS | DOM | No store review, instant deploys, SEO, cheapest to ship | Limited device APIs and push on iOS, harder to discover in stores | SaaS, content, tools, validating ideas |
| **Tauri 2** | Rust + web UI | OS webview | Very small installers, low memory, also targets mobile | Webviews differ by OS (WebKitGTK on Linux is the main pain), Rust for native parts, thin mobile plugin set | Lightweight desktop utilities |
| **Electron** | JS/TS + Chromium | Bundled Chromium | Same rendering everywhere, mature (VS Code, Slack), Node APIs | Large installers (often 80–200 MB+), high RAM use | Complex desktop apps that need Chromium |
| **WinUI 3 / WPF** (.NET) | C# | Native Windows | Full Win32/WinRT access, tray, drivers, display APIs | Windows only | Windows utilities (see [[Desktop App Engineering MOC]]) |

## Hidden costs per stack

| Stack | Hidden cost | How to budget |
|---|---|---|
| Expo / RN | Quarterly SDK upgrades; native modules for some features | Half a day per SDK bump; read changelogs |
| Flutter | Plugin quality varies; 2026 Material/Cupertino package migration | One migration day; prefer verified publishers on pub.dev |
| Native ×2 | Two codebases, two sets of bugs | Roughly 1.7–2× the build time of one cross-platform app (rule of thumb, **unverified**) |
| KMP | Gradle and Xcode build integration; iOS developers learning Kotlin | Spike the iOS integration first |
| .NET MAUI | Missing third-party SDKs (analytics, purchases) | Check every SDK you need has a binding before starting |
| Tauri | Cross-OS webview testing; Rust learning curve | Test matrix: Windows WebView2, macOS WKWebView, Linux WebKitGTK |
| Electron | Upgrades every few months (3 majors supported), installer size | Keep Electron current; budget signing and updater setup |
| Web | iOS web push only for Home Screen web apps; no store discovery | Accept or plan an Expo wrapper later |

## Scoring sheet (copy per idea)

Score 1–5 for each option, multiply by the weight, and pick the highest total.

| Criterion | Weight | Expo | Flutter | Native | Web/PWA | Tauri | MAUI |
|---|---|---|---|---|---|---|---|
| I already know the language | 3 | | | | | | |
| Needs platform-only features | 2 | | | | | | |
| Offline + sync needed | 2 | | | | | | |
| Must sell in an app store | 2 | | | | | | |
| Desktop version needed | 1 | | | | | | |
| Time to first paying user | 3 | | | | | | |

### Worked example 1: phone companion for a Windows audio-switcher tray tool

The developer knows C# and some TypeScript; the companion switches audio profiles (output device + volume) on the PC over LAN, shows the current output, sells a Pro unlock.

| Criterion | Weight | Expo | Flutter | Native | Web/PWA | MAUI |
|---|---|---|---|---|---|---|
| Know the language | 3 | 4 (12) | 1 (3) | 2 (6) | 4 (12) | 5 (15) |
| Platform-only features | 2 | 4 (8) | 4 (8) | 5 (10) | 2 (4) | 4 (8) |
| Offline + sync | 2 | 4 (8) | 4 (8) | 4 (8) | 3 (6) | 4 (8) |
| Sell in a store | 2 | 5 (10) | 5 (10) | 5 (10) | 1 (2) | 3 (6) |
| Desktop version | 1 | 2 (2) | 3 (3) | 1 (1) | 4 (4) | 4 (4) |
| Time to first paying user | 3 | 5 (15) | 3 (9) | 2 (6) | 4 (12) | 3 (9) |
| **Total** | | **55** | 41 | 41 | 40 | 50 |

Expo wins narrowly over MAUI because RevenueCat, push and EAS are more mature; MAUI is a reasonable second if shared C# protocol code matters more.

### Worked example 2: a security app's mobile client (password manager or 2FA app)

Crypto must be audited libraries, autofill extension required on both platforms, biometrics. Native scores highest on platform features; Expo works with native targets for the autofill extension but adds complexity. A common answer: **native on iOS (SwiftUI + AutoFill Credential Provider) and Compose on Android**, or Expo for the main app plus native extension targets. See [[Password Manager Architecture]].

## Ecosystem signals (late 2026)

- **Stack Overflow 2026 survey:** JavaScript was the most-used language again (62%). SQL, HTML/CSS and Python were each around 58%. 66% of respondents use coding agents, and Claude Code (66%) and GitHub Copilot (59%) were the most-used agents.
- **Stack Overflow 2025 survey (web frameworks):** Node.js (about 49%) and React (about 45–47%) led usage. Figures differ slightly across write-ups, so check the official page.
- **State of JS 2025** (13,002 respondents, published 2026-02): Next.js is still the most-used meta-framework, but its satisfaction is falling. Astro leads satisfaction by a wide margin.
- **Cross-platform comparisons:** most 2026 comparisons call raw speed between Flutter and React Native close to a tie, so pick on skills and UI approach instead. Many of these posts are opinion pieces.
- **Release pace:** React Native shipped five minor versions in 2026 (0.84 to 0.88) and Expo three SDKs (56 to 58). Budget time for upgrades whichever stack you pick.
- **.NET 11 (2026-11):** MAUI's stated focus is quality, with mobile moving to CoreCLR.
- **Kotlin 2.4.x (2026):** Swift Export improving but still Alpha.

## Version snapshot (checked 2026-11-28)

| Stack | Current | Support note |
|---|---|---|
| Expo | SDK 58 (2026-10-15) | About three SDKs a year; SDK 56 was 2026-05-21, 57 was 2026-06-30 |
| React Native | 0.88 (2026-10-19), React 19.3 | No user-facing breaking changes in 0.88; 0.89 in release candidates |
| Flutter / Dart | 3.50 / 3.14 (2026-11-11) | At least four stable releases a year per the 2026 roadmap |
| .NET / MAUI | .NET 11 (2026-11-10), **STS: 2 years of support** | .NET 10 is the LTS; **.NET 8 and .NET 9 reached end of support on 2026-11-10**. MAUI on .NET 11 uses CoreCLR by default (Mono still available, Native AOT opt-in); the `Microsoft.Maui.Controls.Compatibility` package is no longer shipped |
| Apple toolchain | Xcode 26+ / iOS 26 SDK required for uploads since 2026-04-28 | Xcode 27 current |
| Android | Target API 36 for new apps and updates since 2026-08-31 | Wear OS 35, Android TV 34 |

**For a C# developer:** a new MAUI project today should target .NET 10 (LTS) if you want 3 years of support, or .NET 11 if you want the CoreCLR mobile runtime and newest fixes and will upgrade within 2 years. Any desktop app still on .NET 8 needs moving to .NET 10 now.

## Sharing code between a C# desktop app and a TypeScript phone app

You don't need the same framework on both sides. Share the **protocol**, not the code:

1. Define the messages once as JSON Schema (or OpenAPI if it's HTTP).
2. Generate C# types for the desktop app and TypeScript types for the phone app.
3. Validate at runtime on both sides (`System.Text.Json` + checks in C#, `zod` in TS).

Not run — check before use.

```json
// protocol/profile-switch.schema.json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "ProfileSwitchRequest",
  "type": "object",
  "required": ["profileId", "requestId"],
  "properties": {
    "profileId": { "type": "string", "maxLength": 64 },
    "requestId": { "type": "string", "format": "uuid" },
    "volume": { "type": "integer", "minimum": 0, "maximum": 100 }
  },
  "additionalProperties": false
}
```

Not run — check before use.

```sh
# Generate types (quicktype handles both languages from one schema)
npx quicktype -s schema protocol/profile-switch.schema.json -l csharp --namespace AudioSwitch.Protocol -o desktop/Protocol/ProfileSwitch.cs
npx quicktype -s schema protocol/profile-switch.schema.json -l typescript -o mobile/src/protocol/profileSwitch.ts
```

Commit the generated files and regenerate in CI so the two apps can't drift. Bump a `protocolVersion` field when a change isn't backwards compatible, and have the desktop app tell old phone apps to update.

## Worked example

**Brief:** a paid mobile **habit tracker** that can import sessions from an example Windows focus-timer app written in C#/.NET (a finished focus session counts as a habit check-in). Requirements: works offline, daily reminders, home-screen widgets later, an export file the desktop app writes and the phone imports, one-off $3.99 Pro (store-generated local prices elsewhere).

**Step 1 — flow chart.** Needs a store (yes) → platform-only features? *Later* (home-screen widgets, App Intents / Shortcuts, maybe HealthKit / Health Connect) → main language C#, with some TypeScript.

**Step 2 — score it.**

| Criterion | Weight | Expo | Flutter | Native ×2 | MAUI |
|---|---|---|---|---|---|
| Know the language | 3 | 4 (12) | 1 (3) | 2 (6) | 5 (15) |
| Platform-only features | 2 | 3 (6) | 3 (6) | 5 (10) | 3 (6) |
| Offline + sync | 2 | 5 (10) | 5 (10) | 5 (10) | 5 (10) |
| Sell in a store | 2 | 5 (10) | 5 (10) | 5 (10) | 3 (6) |
| Desktop version | 1 | 1 (1) | 2 (2) | 1 (1) | 4 (4) |
| Time to first paying user | 3 | 5 (15) | 3 (9) | 2 (6) | 3 (9) |
| Reminders and widgets well supported | 3 | 3 (9) | 3 (9) | 5 (15) | 2 (6) |
| **Total** | | **63** | 49 | 58 | 56 |

The extra "reminders and widgets" row matters for a habit app (they are the retention loop), so it was added with weight 3.

**Step 3 — check the SDKs before deciding** (the checklist item that kills most stack choices):

| Need | Expo | MAUI |
|---|---|---|
| Local database | `expo-sqlite` | SQLite-net or EF Core SQLite |
| Local reminders | `expo-notifications` | Community local-notification plugin — **check** it supports .NET 11 |
| Home-screen widgets later | Native target via config plugin (`expo-widgets` on Android is new; **check**) | Native target, more manual |
| Purchases | RevenueCat (official) | RevenueCat has no official MAUI SDK (**unverified**; community bindings exist) |
| Crash reporting | Sentry (official) | Sentry .NET (official, supports MAUI) |
| Health data later | Community HealthKit / Health Connect libraries — **check** | Community bindings — **check** |

**Step 4 — decide.** Expo for v1, because purchases and reminders are first-party, and the shared part with the desktop app is a **file format** (the session export), not code. Define the export with a JSON Schema (versioned, with UTC timestamps and the user's time zone) so both the C# and TS sides validate the same thing; see [[Offline-first and Sync]] if it later becomes live sync.

**Step 5 — keep the escape hatch.** Put streak calculation and export parsing in a pure TypeScript package with fixed test cases (including daylight-saving changes and time-zone travel), so a later native rewrite of one platform can be tested against the same cases.

## What great looks like (a stack decision an AI can defend)

A stack choice is "done" when the project note contains:

- [ ] The **filled scoring sheet** with weights chosen *before* scoring, and one sentence of evidence per score.
- [ ] An **SDK check table** (purchases, push, analytics, crash, auth, maps, any device API) with a link to each SDK's official support page for the chosen stack and version.
- [ ] The **default architecture** for the stack (table below) so every later screen follows the same pattern.
- [ ] **Version pins** (SDK/framework, language, minimum OS versions) and the upgrade cadence.
- [ ] The **polish ceiling** accepted: what "native feel" means for this app and which platform features (widgets, Live Activities, glass materials) are in or out for v1.
- [ ] An **escape hatch**: business logic in a portable layer with tests, and a written trigger for revisiting the decision ("if we need an Apple Watch app with complications, revisit").
- [ ] An ADR entry ([[Architecture Decision Records]]).

## Default architecture per stack (2026 conventions)

Picking a framework is half the decision; the other half is the default set of libraries inside it. These are the mainstream, well-maintained choices as of late 2026 (check each project's activity before starting).

| Concern | Expo / React Native | Flutter | SwiftUI | Jetpack Compose | KMP + Compose MP |
|---|---|---|---|---|---|
| Navigation | Expo Router (file-based, native tabs stable in SDK 58) | `go_router` | `NavigationStack` + typed paths | Navigation 3 (or Navigation 2.8+ type-safe) | Compose MP navigation / Decompose |
| Server state | TanStack Query | Riverpod 3 (`AsyncNotifier`) | `@Observable` models + `async/await` | ViewModel + `StateFlow` + coroutines | ViewModel (KMP) + `StateFlow` |
| Client state | Zustand / React state | Riverpod | `@State`, `@Observable` | `remember`, ViewModel | same |
| Local DB | `expo-sqlite` (+ Drizzle) | drift | SwiftData / GRDB | Room | Room KMP / SQLDelight |
| Secure storage | `expo-secure-store` | `flutter_secure_storage` | Keychain | Keystore + DataStore | multiplatform-settings + platform keystores |
| Networking | `fetch` + zod | `dio` / `http` + `freezed` models | `URLSession` + `Codable` | Retrofit / Ktor + kotlinx.serialization | Ktor + kotlinx.serialization |
| DI | Module imports / context | Riverpod | Environment / init injection | Hilt / Koin | Koin |
| Forms | react-hook-form + zod | `reactive_forms` / built-in `Form` | Native controls + validation in model | State holders | same |
| Animation | Reanimated + Gesture Handler | implicit/explicit animations, `flutter_animate` | `withAnimation`, `PhaseAnimator` | `animate*AsState`, `AnimatedContent` | same |
| Tests | Jest + RNTL, Maestro | `flutter_test`, `integration_test`, Patrol | Swift Testing, XCUITest | JUnit, Compose UI test, Macrobenchmark | `kotlin.test` + platform UI tests |
| Purchases | RevenueCat | RevenueCat / `in_app_purchase` | StoreKit 2 | Play Billing / RevenueCat | RevenueCat KMP (check) |
| Build/CI | EAS Build/Submit/Update | Codemagic / fastlane / GitHub Actions | Xcode Cloud / fastlane | Gradle + GitHub Actions | both |

Templates that apply these: [[Template - Expo Mobile App]], [[Template - Flutter App]].

## Polish ceiling per stack

How close each stack gets to a "feels like Apple/Google made it" result, and what it costs. Use [[Sleek Mobile App UI References]] as the visual bar.

| Stack | Native look by default | Effort to reach premium feel | Notes |
|---|---|---|---|
| SwiftUI / Compose | Yes: system controls, transitions, Liquid Glass (iOS 26 SDK) and Material 3 Expressive | Low | New OS visuals arrive automatically when you rebuild with the new SDK |
| Expo / RN | Mostly: native stack/tabs, native sheets; Expo UI renders real SwiftUI/Compose components (stable since SDK 56) | Low–medium | Use native navigation and Expo UI for settings-style screens; Reanimated for custom motion |
| Flutter | No: draws its own widgets; Material 3 and Cupertino widgets imitate the platforms | Medium–high for a native feel; low for a fully custom brand look | Material/Cupertino moved to separate packages in the 2026 migration; platform-adaptive widgets help |
| KMP + Compose MP | Android native; iOS uses Compose-drawn UI unless you write SwiftUI | Medium on iOS | Many teams keep SwiftUI for iOS UI and share only logic |
| .NET MAUI | Native controls via handlers | Medium–high | Fewer polished third-party UI kits for mobile |
| Web / PWA | No | High on mobile | Fine for tools; weak for "premium" consumer feel |

## Second worked example — an offline field-inspection app for a small business (B2B)

**Brief:** inspectors fill checklists with photos at sites with no signal, on company-managed Android phones and some iPads; managers review on the web. Need: offline for days, photo capture, signatures, PDF reports, SSO with the company's Microsoft Entra ID, distribution through MDM rather than public store discovery.

| Criterion | Weight | Expo | Flutter | Native ×2 | PWA |
|---|---|---|---|---|---|
| Know the language (team knows TypeScript) | 3 | 5 (15) | 2 (6) | 2 (6) | 5 (15) |
| Offline for days + large photo queue | 3 | 4 (12) | 4 (12) | 5 (15) | 2 (6) |
| Camera, signatures, file system | 2 | 4 (8) | 4 (8) | 5 (10) | 3 (6) |
| SSO (OIDC) + MDM managed config | 2 | 4 (8) | 4 (8) | 5 (10) | 3 (6) |
| Web dashboard shares code | 2 | 5 (10) | 2 (4) | 1 (2) | 5 (10) |
| Time to first paying customer | 3 | 5 (15) | 3 (9) | 2 (6) | 4 (12) |
| **Total** | | **68** | 47 | 49 | 55 |

**Decision:** Expo app + Next.js dashboard sharing a TS package; level-3 sync engine (PowerSync with Postgres) because data volume and offline duration are high ([[Offline-first and Sync]]); OIDC via `expo-auth-session` with the customer's Entra tenant; distribution via Apple Business Manager custom apps and managed Google Play private apps (no public listing; still store-reviewed); photos uploaded through a separate resumable queue.

**Why not PWA:** iOS storage eviction and background limits make multi-day offline photo queues risky in a browser.

## Common AI mistakes when choosing a stack

| Mistake | Fix |
|---|---|
| Recommends the stack it writes most fluently, not the one the developer knows | Weight "I already know the language" at 3 |
| Picks Flutter for a "native feel" requirement | Native or Expo with native navigation/Expo UI; Flutter for brand-first UI |
| Ignores the SDK check (purchases, push, analytics) | Fill the SDK table before deciding |
| Uses outdated facts (RN "bridge" performance, Expo "can't use native modules") | New Architecture only since RN 0.82; Expo dev builds run any native module |
| Suggests Ionic/Cordova WebView apps for consumer apps | Guideline 4.2 risk and weaker feel; fine for internal tools |
| Recommends two native codebases to a solo part-timer | Cross-platform first unless the product is a platform feature |
| Forgets desktop/web are separate decisions | Companion apps share protocols, not frameworks |

## Pitfalls
- **"Cross-platform" rarely means zero native code.** Purchases, widgets, share extensions and autofill all need native targets or config plugins.
- **Desktop and mobile companions don't need the same framework.** Sharing a TypeScript package of types and API clients, or just a JSON schema, is often enough (see [[Cross-platform Companion Apps]]).
- **Don't pick a stack for a feature you might build in year two.** Pick for the MVP and keep the core logic portable.
- **Choosing by benchmark blog.** Most "X is faster than Y" posts test toy apps. Your bottleneck will be images, lists and network.
- **Choosing the stack you want to learn on a product with a deadline.** Learn on a side project; ship on what you know.
- **Ignoring the store account wait.** Google's 14-day closed test for new personal accounts applies to every stack.

## Checklist
- [ ] Target platforms written down (and which one launches first).
- [ ] Platform-only features listed (widgets, autofill, overlays, watch).
- [ ] Every third-party SDK you need confirmed for the chosen stack (purchases, analytics, crash, push).
- [ ] Scoring sheet filled in and kept in the project note.
- [ ] Upgrade budget agreed (one day per quarter minimum).
- [ ] Support window of the runtime checked (.NET STS vs LTS; Expo SDK support for the current Expo Go).
- [ ] If two stacks talk to each other: shared protocol schema and generated types in the repo.
- [ ] **Pitfall to check:** any .NET 8/9 project still in use? It's out of support since 2026-11-10.

## FAQ

**I'm a C# developer. Should my phone app be .NET MAUI?**
Only if sharing C# code matters more than ecosystem maturity. For a small companion, Expo usually wins on purchases, push and build tooling; share a protocol schema with the C# app instead of code.

**Is React Native or Flutter faster?**
For typical apps the difference is small; images, lists and network matter more. Pick on language skills and whether you want native-looking (RN) or identical custom UI (Flutter).

**When is native (SwiftUI/Compose) worth two codebases?**
When the product is a platform feature: widgets, Live Activities, watch apps, autofill providers, or day-one OS APIs. See [[Kotlin and Swift for Companion Apps]].

**Can I start with a web app and add mobile later?**
Yes, and it's often the cheapest validation. Keep the logic in a shared TS package so an Expo app can reuse it; see [[Full-stack Starter Template for a Solo Dev]].

**Tauri or Electron for a desktop companion?**
Tauri for small, light utilities if you can test each OS webview; Electron when you need identical Chromium and Node APIs. Windows-only utilities that touch displays or drivers should stay native .NET ([[Windows Desktop Stack Picks]]).

**Which .NET version should a new project target?**
.NET 10 (LTS, supported until late 2028) for stability, or .NET 11 (STS, 2 years) for the newest MAUI runtime. .NET 8 and 9 are already out of support.

**How do I stop an AI agent from picking the stack for me?**
Give it this note's scoring sheet with your weights filled in and ask it to justify scores, not to choose. See [[Building with AI]].

**What if I pick wrong?**
Keep business logic portable and the protocol documented; most rewrites then cost the UI layer only. Record the decision in an [[Architecture Decision Records]] entry.

**Which stack makes the most polished app with the least effort?**
Native (SwiftUI/Compose) for one platform; Expo with native navigation and Expo UI for both. Flutter can look stunning but you design the polish yourself.

**Can Expo apps use SwiftUI or Jetpack Compose components?**
Yes: Expo UI exposes SwiftUI (iOS) and Jetpack Compose (Android) components to React, marked production-ready in SDK 56, with virtualised lists added in SDK 58. Native modules can also be written in Swift/Kotlin with Expo Modules.

**Is Kotlin Multiplatform ready for a solo developer?**
For sharing logic in an Android-first team, yes. For a solo developer starting from zero, Expo or Flutter is usually faster to a store-ready app; Swift Export is still Alpha.

## Unverified / changes fast
- Relative build-time multipliers for native ×2 vs cross-platform.
- .NET MAUI third-party SDK coverage (RevenueCat, PostHog, Sentry bindings) as of .NET 11.
- Survey percentages differ between write-ups; check the official survey pages.
- quicktype's C# output options (namespace flag) may differ by version.
- .NET 10 end-of-support date (LTS is normally 3 years from 2025-11).
- The "default architecture per stack" table reflects mainstream choices from general knowledge (late 2026); check each library's maintenance status and the RevenueCat KMP SDK status.
- B2B distribution options (Apple Business Manager custom apps, managed Google Play private apps) are general knowledge.

## Real-world references
- [[Reference Repos - Mobile Apps]] — real apps in each stack to read before choosing.
- [[Reference Repos - Windows Desktop Apps]] — .NET desktop apps, for the C# side of a companion pair.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how shipped apps split desktop and mobile.
- [[Official Documentation Directory]] — official docs per stack.
- .NET support policy: https://dotnet.microsoft.com/platform/support/policy/dotnet-core
- What's new in .NET MAUI for .NET 11: https://learn.microsoft.com/en-us/dotnet/maui/whats-new/dotnet-11
- React Native releases overview: https://reactnative.dev/releases/overview
- Flutter & Dart 2026 roadmap: https://flutter.dev/blog/flutter-darts-2026-roadmap

## Sources
- https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/ — 2026 survey (checked 2026-11)
- https://survey.stackoverflow.co/2025/technology/ — 2025 technology results (2026-11)
- https://enstacked.com/stack-overflow-developer-survey-insights/ (2026-11)
- https://2025.stateofjs.com/en-US/libraries/meta-frameworks/ (2026-11)
- https://strapi.io/blog/state-of-javascript-2025-key-takeaways (2026-11)
- https://www.infoq.com/news/2026/03/state-of-js-survey-2025 (2026-11)
- https://dev.to/syedali_dev/flutter-vs-react-native-vs-kotlin-multiplatform-2026-when-to-choose-each-535b (opinion, 2026-11)
- https://tech-insider.org/react-native-vs-flutter-2026/ (opinion, 2026-11)
- https://kotlinlang.org/docs/multiplatform/kotlin-multiplatform-react-native.html (2026-11)
- https://kotlinlang.org/docs/native-swift-export.html — Swift Export Alpha (2026-11)
- https://learn.microsoft.com/en-us/dotnet/maui/whats-new/dotnet-11 — MAUI .NET 11 (2026-11)
- https://dev.to/devtoolpicks/tauri-vs-electron-for-indie-hackers-in-2026-honest-comparison-o0e (2026-11)
- https://reactnative.dev/blog (2026-11)
- https://expo.dev/changelog (2026-11)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 STS 2026-11-10, CoreCLR default for MAUI, .NET 8/9 end of support (checked 2026-11-28)
- https://reactnative.dev/blog/2026/10/19/react-native-0.88 — RN 0.88 (2026-11-28)
- https://expo.dev/changelog/sdk-58 — SDK 58 on 2026-10-15 (2026-11-28)

- https://expo.dev/changelog/sdk-56 — Expo UI production-ready, SwiftUI/Compose APIs stable (search snippet, 2026-12-01)
- https://expo.dev/changelog/sdk-58.md — native tabs stable, Expo UI lists (2026-12-01)

## Related
- [[Sleek Mobile App UI References]] · [[Template - Expo Mobile App]] · [[Template - Flutter App]] · [[Architecture Decision Records]]
- [[Mobile Frameworks]] · [[Web and Desktop Frameworks]] · [[Full-stack Starter Template for a Solo Dev]] · [[Mobile App Build Walkthrough with Expo]] · [[Backend Services and Auth]] · [[Building with AI]] · [[Cross-platform Companion Apps]] · [[Windows Desktop Stack Picks]] · [[Language Picker for App Makers]] · [[App Building Hub]] · [[App Development MOC]]
