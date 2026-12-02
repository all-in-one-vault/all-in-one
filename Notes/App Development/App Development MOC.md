---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, moc]
source: claude-chat
cssclasses: [sec-appdev]
type: moc
summary: "Map of the App Development section: every note on mobile, cross-platform, backend, purchases, push, store rules, analytics and growth, with a start-here order and build paths for common app types."
use-when: ["starting any mobile or cross-platform app", "finding which app-dev note answers a question", "planning the reading order for a new build", "checking what the section doesn't cover yet"]
stack: [expo, react-native, flutter, swiftui, jetpack-compose, kotlin-multiplatform, dotnet-maui, nextjs, tauri, supabase, revenuecat]
level: beginner
verified: 2026-11-28
---

# App Development MOC

> [!summary] TL;DR
> - This section covers building and selling **mobile and cross-platform apps** as of 2026-11: choosing a stack, building (Expo, Flutter, native, KMP, MAUI, Tauri, plus watch and TV targets), backend and sync, testing, accessibility and localisation, security, purchases and ads, push and deep links, store rules and fees, ASO, analytics, retention and indie business.
> - **Start here:** [[Choosing an App Stack]] → [[Full-stack Starter Template for a Solo Dev]] → [[Mobile App Build Walkthrough with Expo]].
> - **Fast-changing facts** (versions, fees, policies) live mainly in [[Mobile Frameworks]], [[Shipping to the App Stores]] and [[Store Fees and Alternative Distribution 2026]]; each note has an "Unverified / changes fast" section.
> - Windows desktop specifics live in [[Desktop App Engineering MOC]]; desktop selling in [[Selling Apps MOC]]; security products in [[Security Apps MOC]]; AI features in depth in [[AI-Powered Apps MOC]].
> - **Since 2026-11-28** every note has a worked example (rotating across habit and workout trackers, a recipe app, Windows tray-tool companions, a loadout planner, a Discord bot and a 2FA app), an FAQ and a Real-world references list; see "Worked examples and FAQs" below.
> - **Since 2026-12-01** every note also has a **"What great looks like"** acceptance bar an AI can check its output against, a **second worked example** in a different kind of project (mobile games, Discord bots, B2B/SaaS, TV, Roblox companion), and a **"Common AI mistakes"** table. Visual polish bar: [[Sleek Mobile App UI References]].

## Use this note when
- You (or an AI assistant) are about to build an app and need the reading order.
- **Read instead:** [[App Building Hub]] for the vault-wide build entry point and [[Feature Ideas Bank]] for features to borrow; [[App Types Playbook MOC]] for per-app-type build guides; [[Game Engines & Gamedev MOC]] and [[Roblox Development MOC]] for games.

Work through the notes roughly in this order: choose → build → test → secure → ship → earn → grow.

```mermaid
flowchart LR
    C[Choose] --> B[Build] --> T[Test] --> S[Secure] --> SH[Ship] --> E[Earn] --> G[Grow]
    G -. learnings .-> C
```

## Start here
1. [[Choosing an App Stack]]: decision flow, picks by app type, trade-offs and a scoring sheet with worked examples.
2. [[Full-stack Starter Template for a Solo Dev]]: the default TypeScript-everywhere monorepo, env vars, migration template and CI.
3. [[Mobile App Build Walkthrough with Expo]]: the exact build order from empty folder to TestFlight and Play closed testing (or [[Mobile App Build Walkthrough with Flutter]] if you picked Flutter).

## All notes

### Choose a stack
- [[Choosing an App Stack]]: platforms × skills × native feel; Expo vs Flutter vs native vs KMP vs MAUI vs web vs Tauri/Electron, hidden costs, scoring sheet, default architecture per stack (navigation, state, DB, tests), polish ceiling per stack.
- [[Mobile Frameworks]]: version snapshot (RN 0.88, Expo SDK 58, Flutter 3.50, Kotlin 2.4.20, .NET 11 MAUI, Tauri 2.12), hello-world-to-production paths with layouts, tests and CI files, and the Expo SDK 58 breaking-change table.
- [[Web and Desktop Frameworks]]: the web half of an app product (Next.js 16.4, PWAs, `.well-known` files), Tauri 2.12 vs Electron 45 with capabilities, preload, updater, tray/single-instance/autostart and fuses code, desktop store options.

### Build
- [[Mobile App Build Walkthrough with Expo]]: phase-by-phase build of a paid Expo app (SQLite, Supabase sync, RevenueCat, push, Sentry/PostHog, EAS, stores), app-shell and entitlement-hook code, SDK 58 impact table.
- [[Mobile App Build Walkthrough with Flutter]]: the same paid app in Flutter 3.50 (flavors, Riverpod, go_router `StatefulShellRoute`, drift outbox + full Dart `SyncService`, supabase_flutter, RevenueCat, FCM, Sentry symbols, fastlane/Codemagic, Shorebird) with an Expo ↔ Flutter equivalents table.
- [[Wearables and TV Apps]]: when a watch or TV app is worth it; watchOS SwiftUI + WatchConnectivity + complications, Wear OS 7 Data Layer, tvOS and Android/Google TV rules, adding them to Expo/Flutter, RFC 8628 TV sign-in server code, a TV party-game example.
- [[Mobile Accessibility and Localisation for Expo and Flutter]]: screen-reader props and Semantics (plus SwiftUI/Compose equivalents), dynamic type, reduce motion/transparency, `meetsGuideline` tests, i18next + expo-localization, gen-l10n ARB plurals, RTL (SDK 58 change), accessible games, EAA.
- [[Full-stack Starter Template for a Solo Dev]]: folder layout, scripts, `.env.example`, RLS migration template, entitlements table + idempotent RevenueCat webhook, `.well-known` routes, `eas.json` environments, Discord-bot variant, CI.
- [[Backend Services and Auth]]: Supabase/Firebase/Convex compared; RLS and storage policies, native Sign in with Apple, pgTAP tests, Firebase rules, Convex functions, idempotent webhooks, account deletion, mobile-friendly API design and a force-update gate.
- [[Offline-first and Sync]]: five offline levels, conflict strategies, SQLite + outbox + pull-cursor code (Expo, drift, Room + WorkManager), reactive SQLite reads, sync UX states, game cloud saves.
- [[Cross-platform Companion Apps]]: desktop + phone architectures, safe QR pairing, connection state machine, Supabase Realtime relay, LAN link code, widgets/Live Activities/controls, a Roblox game companion example.
- [[Push Notifications and Deep Links]]: Expo push with FCM v1, APNs/FCM directly, channels, Universal Links and App Links files, auth-gated deep links, Flutter/SwiftUI/Compose routing, rich notifications, SaaS invite links.
- [[Building with AI]]: on-device vs cloud; a complete safe Claude proxy; streaming into an Expo screen; structured extraction; cost, rate limits, injection defences; AI coding workflow; a Discord-bot summary example.
- [[Location, Maps and Geofencing in Mobile Apps]] *(new 2026-12-01)*: location levels, iOS/Android permission flows, Play background-location declaration, map SDK and tile choice with 2026 pricing, Expo/Flutter/Swift/Kotlin tracking and geofence code, privacy law per region, a run tracker and a spoof-resistant location game.
- [[Background Work on iOS and Android]] *(new 2026-12-01)*: what each OS really guarantees, job-to-mechanism decision table, BGTaskScheduler, background URLSession, WorkManager, foreground service types, exact alarms, `expo-background-task` and Flutter `workmanager` code, testing commands, habit-app reminders and game energy refills without background code.
- [[Camera, Photos and Media Uploads in Mobile Apps]] *(new 2026-12-01)*: system picker vs camera vs full library (Play photo policy since 2025-05-28), resize and EXIF stripping, presigned/resumable uploads to S3, R2 and Supabase Storage, server validation and moderation, QR scanning, a recipe-photo outbox and a receipt-scanning SaaS.
- [[In-app Chat and Real-time Messaging in Mobile Apps]] *(new 2026-12-01)*: build vs buy (Stream, Sendbird, Supabase, own WebSocket), `client_id` + per-conversation `seq` data model with RLS and an idempotent `send_message` RPC, catch-up on reconnect, Expo and Flutter chat code, typing/presence, push rules, report/block for store UGC rules, UK/EU/US safety law, E2EE options.
- [[Mobile Forms, Keyboard Handling and Autofill]] *(new 2026-12-01)*: react-native-keyboard-controller, keyboard type and return key per field, password/OTP autofill and associated domains, react-hook-form + zod sign-up, Flutter/SwiftUI/Compose equivalents, validation timing, multi-step drafts, WCAG 2.2 paste rules.
- [[Home-screen Widgets and Live Activities]] *(new 2026-12-01)*: surfaces (home, lock screen, Control Center, Live Activities, Android widgets), App Group data path, refresh budgets, SwiftUI timeline + App Intent button, Live Activity push payloads, Glance 1.2 widget, expo-widgets (SDK 58) and home_widget 0.10.
- [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]] *(new 2026-12-01)*: system share sheet (expo-sharing, share_plus, ShareLink, FileProvider), OG link previews, invite links, receiving shares (expo-share-intent 9, receive_sharing_intent, native share extension), security checks on received content.
- [[Performance and App Size]]: budgets, perceived performance, animation on the UI thread, SwiftUI/Compose re-render traps, FlashList/expo-image/deferred init, Baseline Profiles and R8, CI performance guards.

### Test
- [[Mobile Testing in Depth]]: solo test pyramid, Maestro vs Detox vs `integration_test` vs Patrol, RNTL paywall-state tests, Swift Testing/XCUITest/Compose snippets, visual regression, device farms, CI workflows, testing a Flutter game.

### Secure
- [[App Security Basics]]: which keys can ship, token storage per platform, OAuth/PKCE and Sign in with Apple nonce, attestation server flow, purchase and score validation, screen/clipboard protection, MASVS checklist, bundle secret scan.

### Ship
- [[Shipping to the App Stores]]: 2025–26 Apple and Play policy changes, late-2026 deadlines (age-rating descriptors, US state age laws, Billing Library 8), privacy manifests, beta tracks, rollouts, release CI, UGC apps, reviewer-notes template, rejection fixes.
- [[Over-the-air Updates and Release Channels]] *(new 2026-12-01)*: what OTA may change under store rules, EAS Update runtime versions (fingerprint), channels, rollouts and rollback, Shorebird for Flutter, CodePush retirement, pricing, CI workflows, a staged hotfix and a game balance patch.
- [[App Store Optimisation]]: metadata limits and screenshot sizes (incl. iPhone Duo), asset specs for both stores, automated screenshots, storyboard and listing templates, keyword research, review replies, a mobile-game listing example.
- [[Store Fees and Alternative Distribution 2026]]: Apple 15%/30%, Google 10% + 5% billing fee, US link-out ruling status, EU DMA 5% CTC, Japan MSCA, guideline 3.1.x map, refund/tax responsibilities per route, which payment route to use.

### Earn
- [[Monetisation and Payments]]: models, SOSA/Adapty benchmarks, paywall template and code, RevenueCat setup, Stripe Checkout, experiment plan template, country pricing, AI-subscription economics, LTV maths.
- [[In-app Purchases and Subscriptions]]: product types, RevenueCat vs raw, StoreKit 2 (incl. `SubscriptionStoreView`), Play Billing 8/9 and Flutter code, consumable credit ledger, offers and price changes, server notifications, subscription states, testing.
- [[Mobile Ad Monetisation]]: when ads beat subscriptions, formats and placement, mediation, UMP → ATT → init order, TCF v2.3, app-ads.txt, interstitial pacing, rewarded SSV verification, Expo and Flutter code.

### Grow
- [[Analytics Crash Reporting and Experiments]]: PostHog + Sentry setup (Expo and Flutter), typed event schemas (TS and Dart), consent by region, privacy manifests, native crash setup, rollout gating, dashboards, A/B sample sizes.
- [[Retention Onboarding and Push]]: benchmarks, onboarding blueprint, account-less start, push priming (Expo, Flutter, SwiftUI provisional), notification copywriting, in-app messages, a casual-game D1 fix.
- [[Indie Dev Playbook]]: personal tool → product, validation, MVP scope, 12-week plan, launch-ready bar and polish budget, platform risk register, launch channels, weekly numbers, keep/pivot/kill, an iOS-only journaling example.

### Learn
- [[App Dev Learning Resources]]: official courses per stack, a topic-by-topic doc map for store-ready quality, news feeds, a 12-week learning path, a Discord-bot developer's path to mobile.

## Worked examples and FAQs (added 2026-11-28)

Every note in this section now has a `## Worked example` (applied to a concrete example project), a `## FAQ` and a `## Real-world references` list. Use this table to jump straight to the example you need.

| Note | Worked example | Best for |
|---|---|---|
| [[Choosing an App Stack]] | Scoring a paid habit tracker (Expo vs Flutter vs native vs MAUI) + sharing a JSON Schema protocol between C# and TypeScript | Stack decisions for a C# dev |
| [[Mobile Frameworks]] | A focus-timer phone remote as a .NET MAUI app (MVVM Toolkit, SecureStorage) and what's missing vs Expo | C# developers weighing MAUI |
| [[Web and Desktop Frameworks]] | The web half of a screenshot-tool product: Next.js pages, Stripe webhook issuing an ECDSA-signed licence, .NET offline verification | Licence portal + store-required pages |
| [[Mobile App Build Walkthrough with Expo]] | Adapting the walkthrough to a mobile TOTP authenticator (secure store, biometrics, no accounts); EAS error table; SDK upgrade steps | Security-flavoured Expo apps |
| [[Mobile App Build Walkthrough with Flutter]] | An audio-switcher phone remote in Flutter (QR pairing, WebSocket LAN client) | Flutter companion apps |
| [[Wearables and TV Apps]] | Apple Watch "focus mode" wrist toggle added to an Expo app (`@bacons/apple-targets`, local Expo module bridging `WCSession`) | Watch targets for Expo |
| [[Mobile Accessibility and Localisation for Expo and Flutter]] | Workout app: accessible intensity slider (`adjustable` role), colour-independent cards, German localisation | Custom controls and first translation |
| [[Full-stack Starter Template for a Solo Dev]] | .NET clipboard tray app + Expo companion repo layout with a protocol drift check in CI | Mixed C#/TS repos |
| [[Backend Services and Auth]] | One entitlement for a .NET desktop app and its phone companion (ASP.NET Core minimal API) | Cross-device Pro unlocks |
| [[Offline-first and Sync]] | Focus-timer presets synced phone ↔ PC via Supabase with per-field LWW and a C# PostgREST pull | Desktop + mobile sync |
| [[Cross-platform Companion Apps]] | .NET `LanHost` WebSocket server + connection troubleshooting table | LAN remote control |
| [[Push Notifications and Deep Links]] | "New PC app version" push for a clipboard tool + `/release/<version>` deep link, token table, FCM from C# | Release notifications |
| [[Building with AI]] | Habit app "Describe a goal" → bounded habit JSON with Haiku 5.5 structured outputs, consent, evals, kill switch | A first small AI feature |
| [[Performance and App Size]] | Recipe app: cold start 3.4 s → 1.7 s and smooth 200-row list on a budget Android phone | Performance passes |
| [[Mobile Testing in Depth]] | Fake desktop server for Maestro flows + xUnit contract test on shared fixtures | Testing apps that need a PC |
| [[App Security Basics]] | Security pass on the LAN companion API (hashed pairing tokens, constant-time compare, replay protection) | LAN APIs and pairing |
| [[Shipping to the App Stores]] | First Play (personal account) + iOS release timeline for a companion, reviewer notes with demo mode, Data safety table | First release of a companion |
| [[App Store Optimisation]] | Full listing for an example workout logger: keywords, fields, first three screenshots, trademark cautions | Writing a listing |
| [[Store Fees and Alternative Distribution 2026]] | 1.99 phone unlock vs 9.99 web licence in the UK, US and EU: net per sale by route, with a C# calculator | Pricing by payment route |
| [[Monetisation and Payments]] | Pricing a workout logger (lifetime first, annual when backup ships), US and UK tax maths | Model and price choice |
| [[In-app Purchases and Subscriptions]] | "Remote Pro" non-consumable that also unlocks via desktop Pro; test matrix; MAUI purchase options | One-off unlocks |
| [[Mobile Ad Monetisation]] | Should a free loadout planner add rewarded ads? Numbers, A/B test with guardrails | Ads vs Pro decisions |
| [[Analytics Crash Reporting and Experiments]] | Privacy-first telemetry for a private journal app (opt-in Sentry with scrubbing, SDK-free counts) | Privacy-sensitive apps |
| [[Retention Onboarding and Push]] | Fixing pairing drop-off and week-2 churn for a clipboard-tool companion (widgets, desktop-side nudge) | Companion retention |
| [[Indie Dev Playbook]] | Validating and launching a focus-timer phone remote through the desktop app's existing users; unit economics | Launch planning |
| [[App Dev Learning Resources]] | A C# developer's 6-week path to a TestFlight/Play companion, with a WPF → React concept map | Learning plan |

## Second worked examples, quality bars and AI-mistake tables (added 2026-12-01)

| Note | Second worked example |
|---|---|
| [[Choosing an App Stack]] | Offline B2B field-inspection app (Expo + PowerSync + Entra SSO + MDM distribution) |
| [[Mobile Frameworks]] | (quality bar + SDK 58 breaking changes added; note already over 6,000 words) |
| [[Web and Desktop Frameworks]] | Cross-platform game mod manager in Tauri 2 with path guards |
| [[Mobile App Build Walkthrough with Expo]] | (app shell, offline banner, entitlement hook; TOTP example kept) |
| [[Mobile App Build Walkthrough with Flutter]] | (Dart `SyncService`, theme + `StatefulShellRoute`; audio-switcher example kept) |
| [[Wearables and TV Apps]] | Living-room quiz game: TV host + phone controllers |
| [[Mobile Accessibility and Localisation for Expo and Flutter]] | Accessible Flutter puzzle game (colour-blind modes, semantics grid, relaxed timing) |
| [[Full-stack Starter Template for a Solo Dev]] | Adding a Discord bot to the monorepo with shared entitlements |
| [[Backend Services and Auth]] | Mobile game accounts, cloud saves and leaderboard backend |
| [[Offline-first and Sync]] | Cloud saves for a mobile RPG with a player-chosen conflict screen |
| [[Cross-platform Companion Apps]] | Roblox experience player companion via Open Cloud and your own backend |
| [[Push Notifications and Deep Links]] | SaaS team-checklist invites that survive sign-in and install |
| [[Building with AI]] | `/summarise` AI command for a Discord bot |
| [[Performance and App Size]] | Compose habit tracker: recomposition and startup fixes + Baseline Profile |
| [[Mobile Testing in Depth]] | Testing a Flutter puzzle game (seeded generators, goldens, Patrol) |
| [[App Security Basics]] | Anti-cheat for a mobile game leaderboard |
| [[Shipping to the App Stores]] | Flutter community app with user-generated content (moderation requirements) |
| [[App Store Optimisation]] | Listing for an indie puzzle game (video-first creatives) |
| [[Store Fees and Alternative Distribution 2026]] | F2P mobile game gem packs across US/UK/EU/Japan |
| [[Monetisation and Payments]] | AI study-tutor subscription with usage caps |
| [[In-app Purchases and Subscriptions]] | AI photo app: subscription + consumable credits ledger |
| [[Mobile Ad Monetisation]] | Free Flutter converter with a banner and "Remove ads" |
| [[Analytics Crash Reporting and Experiments]] | Flutter puzzle game difficulty tuning with Firebase Remote Config |
| [[Retention Onboarding and Push]] | Casual game with weak D1: tutorial-as-levels |
| [[Indie Dev Playbook]] | Premium iOS-only SwiftUI journaling app with no backend |
| [[App Dev Learning Resources]] | A Discord-bot developer adds a mobile app |

## New notes added 2026-12-01

| Note | Worked example | Second worked example |
|---|---|---|
| [[Location, Maps and Geofencing in Mobile Apps]] | Walking/running tracker in Expo without background-location permission | Flutter location game with server-side spoofing checks |
| [[Background Work on iOS and Android]] | Habit tracker: outbox sync, daily reminders and streak nudges | Casual game energy refills and offline progress with zero background code |
| [[Camera, Photos and Media Uploads in Mobile Apps]] | Recipe app photos with an offline upload queue | Receipt capture for a B2B expense SaaS (document scanner, retention) |
| [[Over-the-air Updates and Release Channels]] | Staged OTA hotfix for a crashing Expo habit app | Flutter puzzle game: remote level data vs Shorebird patch vs store release |
| [[In-app Chat and Real-time Messaging in Mobile Apps]] | Buyer–seller chat in an Expo + Supabase marketplace | Flutter mobile-game guild chat with quick-chat phrases and strong safety defaults |
| [[Mobile Forms, Keyboard Handling and Autofill]] | Country-aware checkout address form in an Expo shop app | Offline 40-question inspection form in a Flutter B2B field app |
| [[Home-screen Widgets and Live Activities]] | Habit tracker widget with "Mark done" via expo-widgets | Parcel tracker: push-updated Live Activity + Glance widget (native) |
| [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]] | "Save to list" from Safari/Chrome/Photos in an Expo list app | Shareable run-summary image and challenge links in a Flutter fitness game |

## Real-world references

Each note now ends with a `## Real-world references` list (just above `## Sources`) pointing to the matching [[Reference Library MOC]] notes and primary external docs. The most useful Reference Library notes for this section:
- [[Reference Repos - Mobile Apps]] — open-source mobile apps per framework.
- [[Official Documentation Directory]] — official docs for every SDK and store.
- [[Platform Policies and Guidelines Directory]] — App Review, Play policies, DMA/CMA pages.
- [[Reference Repos - Backends and APIs]] and [[Architecture Case Studies - Web, Backend and SaaS]] — backends and product architecture.
- [[Postmortems - Security Breaches in Password Managers and Auth]], [[Postmortems - Outages, Data Loss and Bad Deploys]] and [[Postmortems - Supply Chain and Update Failures]] — what goes wrong.
- [[Standards, RFCs and Specs Every App Developer Meets]] — OAuth, JWT, WebSocket, TOTP, WCAG.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — backoff, cursors and sync.

## Build paths

**If you are building a mobile companion for a Windows utility (for example a clipboard, audio or focus-timer tray tool):**
[[Choosing an App Stack]] → [[Cross-platform Companion Apps]] → [[Mobile App Build Walkthrough with Expo]] → [[Wearables and TV Apps]] (watch toggle + complication) → [[App Security Basics]] → [[In-app Purchases and Subscriptions]] → [[Shipping to the App Stores]]. Also: [[Mobile Companion Apps Build Guide]].

**If you are building with Flutter:**
[[Choosing an App Stack]] → [[Mobile Frameworks]] (Flutter section) → [[Mobile App Build Walkthrough with Flutter]] → [[Offline-first and Sync]] → [[Mobile Testing in Depth]] → [[Mobile Accessibility and Localisation for Expo and Flutter]] → [[Shipping to the App Stores]].

**If you are building a free, ad-supported app or casual game:**
[[Monetisation and Payments]] (model check) → [[Mobile Ad Monetisation]] → [[In-app Purchases and Subscriptions]] ("Remove ads") → [[Analytics Crash Reporting and Experiments]] (ad revenue in LTV) → [[Dark Patterns and Ethical Monetization]] → [[Shipping to the App Stores]] (privacy label, Data safety).

**If you are going international or need accessibility sign-off:**
[[Mobile Accessibility and Localisation for Expo and Flutter]] → [[App Store Optimisation]] (localised listings) → [[Mobile Testing in Depth]] (RTL and screen-reader passes) → [[Accessibility Checklist]].

**If you are building a security app's mobile client (password manager, 2FA, file encryptor):**
[[App Security Basics]] → [[Password Manager Architecture]] (for credential stores) → [[Choosing an App Stack]] (worked example 2) → [[Offline-first and Sync]] (keep-both conflicts for encrypted items) → [[Backend Services and Auth]] → [[Cross-platform Companion Apps]] → [[Shipping to the App Stores]] (export compliance). Also: [[Security Apps MOC]].

**If you are building a paid productivity or habit app:**
[[Full-stack Starter Template for a Solo Dev]] → [[Mobile App Build Walkthrough with Expo]] → [[Offline-first and Sync]] → [[Monetisation and Payments]] → [[Retention Onboarding and Push]] → [[Push Notifications and Deep Links]] → [[App Store Optimisation]].

**If you are building an AI-powered consumer app:**
[[Building with AI]] → [[App Security Basics]] → [[Backend Services and Auth]] → [[Monetisation and Payments]] (AI credits) → [[Analytics Crash Reporting and Experiments]] (cost per user) → [[Shipping to the App Stores]] (5.1.2(i)). Also: [[AI-Powered Apps MOC]].

**If you are building a gaming companion / loadout planner:**
[[Indie Dev Playbook]] (validate in the game's community) → [[Choosing an App Stack]] → [[Mobile App Build Walkthrough with Expo]] → [[Offline-first and Sync]] → [[Retention Onboarding and Push]] (event reminders) → [[App Store Optimisation]]. Also: [[Anti-Cheat Compatibility Checklist]], [[Gaming Utility Apps MOC]].

**If you are going native iOS (SwiftUI) only:**
[[Mobile Frameworks]] (SwiftUI path) → [[In-app Purchases and Subscriptions]] (StoreKit 2) → [[Push Notifications and Deep Links]] → [[Shipping to the App Stores]] → [[App Store Optimisation]].

**If you are a C# developer adding mobile:**
[[Choosing an App Stack]] (MAUI row) → [[Mobile Frameworks]] (.NET MAUI) → [[Cross-platform Companion Apps]] (shared C# protocol) → [[Backend Services and Auth]] → [[Shipping to the App Stores]].

**If you are building a mobile game's app-side systems (accounts, saves, purchases, ads, store listing):**
[[Backend Services and Auth]] (game backend example) → [[Offline-first and Sync]] (cloud saves) → [[In-app Purchases and Subscriptions]] (consumable ledger) → [[Mobile Ad Monetisation]] → [[App Security Basics]] (leaderboard anti-cheat) → [[Mobile Testing in Depth]] (Flutter game) → [[App Store Optimisation]] (game listing). Also: [[Game Engines & Gamedev MOC]], [[Mobile Game UI References]].

**If your product is a Discord community with an app:**
[[Full-stack Starter Template for a Solo Dev]] (bot in the monorepo) → [[Push Notifications and Deep Links]] → [[Shipping to the App Stores]] (UGC rules) → [[Building with AI]] (bot summaries) → [[Store Fees and Alternative Distribution 2026]] (perks sold outside the app). Also: [[Discord Bots Build Guide]], [[Discord Bot Monetisation and Growth]].

**If you want the app to look and feel premium:**
[[Sleek Mobile App UI References]] → [[Choosing an App Stack]] (polish ceiling) → [[Performance and App Size]] (perceived performance, animation) → [[Mobile Accessibility and Localisation for Expo and Flutter]] → [[App Store Optimisation]] (screenshots that show it).

**If your app uses location, the camera or works while closed (trackers, field apps, photo apps):**
[[Location, Maps and Geofencing in Mobile Apps]] → [[Camera, Photos and Media Uploads in Mobile Apps]] → [[Background Work on iOS and Android]] → [[Offline-first and Sync]] → [[App Security Basics]] → [[Shipping to the App Stores]] (privacy labels, background-mode review).

**If your app is social or community-driven (messaging, marketplaces, groups, invites):**
[[In-app Chat and Real-time Messaging in Mobile Apps]] → [[Push Notifications and Deep Links]] → [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]] (invite links, previews) → [[Camera, Photos and Media Uploads in Mobile Apps]] (attachments) → [[App Security Basics]] → [[Shipping to the App Stores]] (UGC rules). Also: [[API Styles and Realtime]], [[Notification System Backend - Inbox, Preferences and Fan-out]].

**If you are polishing everyday interactions (sign-up, checkout, widgets, sharing):**
[[Mobile Forms, Keyboard Handling and Autofill]] → [[Home-screen Widgets and Live Activities]] → [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]] → [[Mobile Accessibility and Localisation for Expo and Flutter]] → [[Retention Onboarding and Push]].

**If you want to ship fixes without waiting for review:**
[[Over-the-air Updates and Release Channels]] → [[Analytics Crash Reporting and Experiments]] (crash-free gate, remote config) → [[Mobile Testing in Depth]] → [[Shipping to the App Stores]] (staged rollouts).

**If you are launching and growth is slow:**
[[Indie Dev Playbook]] (weekly numbers, keep/pivot/kill) → [[Retention Onboarding and Push]] (symptom table) → [[App Store Optimisation]] (decision guide) → [[Monetisation and Payments]] (experiments).

**If you are building a paid mobile authenticator (TOTP):**
[[Choosing an App Stack]] (security-app row) → [[Mobile App Build Walkthrough with Expo]] (worked example: authenticator) → [[App Security Basics]] → [[Analytics Crash Reporting and Experiments]] (worked example: privacy-first telemetry) → [[Monetisation and Payments]] (worked example: lifetime pricing) → [[Shipping to the App Stores]] (export compliance, privacy label). Also: [[TOTP Authenticator Build Guide]].

**If you are adding a phone companion to an existing .NET Windows app (step by step, 2026-11-28 examples):**
[[App Dev Learning Resources]] (C# dev's 6-week path) → [[Full-stack Starter Template for a Solo Dev]] (.NET + Expo repo, protocol drift check) → [[Cross-platform Companion Apps]] (.NET `LanHost`) → [[App Security Basics]] (pairing tokens, replay protection) → [[Mobile Testing in Depth]] (fake desktop + contract test) → [[In-app Purchases and Subscriptions]] ("Remote Pro" unlock) → [[Store Fees and Alternative Distribution 2026]] (net per route) → [[Shipping to the App Stores]] (demo mode for reviewers) → [[Retention Onboarding and Push]] (pairing funnel). Optional: [[Wearables and TV Apps]] (wrist toggle), [[Offline-first and Sync]] (cloud-synced presets), [[Building with AI]] (bounded structured suggestions).

**If you are selling the desktop licence on the web alongside the phone app:**
[[Web and Desktop Frameworks]] (Next.js licence portal, signed licences) → [[Backend Services and Auth]] (one entitlement for desktop + phone) → [[Monetisation and Payments]] (regional pricing and tax) → [[Store Fees and Alternative Distribution 2026]] (link-out and steering rules by region). Also: [[Selling Apps MOC]], [[In-App Licensing Engineering]].

## Resolved in the 2026-11 updates
- **Flutter / React Native / Electron versions:** Flutter 3.50 (2026-11-11), React Native 0.88 (2026-10-19), Expo SDK 58 (2026-10-15), Electron 45 (2026-10-20; Electron 44 went stable 2026-08-24, not 2026-08-25).
- **Apple Small Business Program:** still 15% under $1M of proceeds, with enrolment required; Apple's page also lists 10% for subscriptions after year one and for EU alternative terms, plus free Private Cloud Compute Foundation Models for enrolled developers under 2M downloads.
- **Sign in with Apple / account deletion:** guideline 4.8 now requires an *equivalent privacy-preserving login option* (no longer naming Sign in with Apple); 5.1.1(v) requires in-app account deletion; Google Play requires in-app plus web deletion.
- **ML Kit GenAI Prompt API (Gemini Nano):** beta, not GA.
- **Vercel AI SDK:** v7 released 2026-06-25 (current 7.0.x).
- **App Store name length:** 30 characters confirmed.
- **Google Play fees for alternative billing and external links (2026-06):** 10% service fee on all routes for the first $1M and subscriptions; the 5% billing fee applies only to Play Billing.
- **Swift Export in KMP:** still Alpha as of Kotlin 2.4.20 (2026-09).
- **.NET MAUI:** .NET 11 (2026-11) moves mobile apps to CoreCLR.
- **Play Billing Library:** v8+ required for updates after 2026-08-31; v9 current.
- **RevenueCat pricing:** free to $2,500 MTR, then 1%.
- **(2026-11-28) .NET 11:** released 2026-11-10 as STS (2 years); .NET 10 is the LTS; .NET 8 and 9 reached end of support the same day; MAUI defaults to CoreCLR. See [[Mobile Frameworks]] and [[Choosing an App Stack]].
- **(2026-11-28) Apple build SDK:** App Store Connect uploads need Xcode 26+ / iOS 26 SDK since 2026-04-28; minimum deployment target iOS 13+ from 2026-09-09. See [[Shipping to the App Stores]].
- **(2026-11-28) Play target API by form factor:** phone 36, Wear OS 35, Android TV 34 from 2026-08-31 (extension to 2026-11-01). See [[Shipping to the App Stores]] and [[Wearables and TV Apps]].
- **(2026-11-28) Apple EU terms (2026-08):** locale copies of Apple's newsroom post list IAP 26%/15%, alternative payments 20%/10%, link-out 15%/10%, 5% CTC outside the App Store (effective date still unconfirmed). See [[Store Fees and Alternative Distribution 2026]].
- **(2026-11-28) UK CMA:** Apple/Google commitments in force from 2026-04-01; steering consultation closed 2026-07-28; no final decision found. See [[Store Fees and Alternative Distribution 2026]].
- **(2026-11-28) PocketBase:** GitHub repo archived 2026-10-26 (README points to a new home). See [[Backend Services and Auth]].
- **(2026-12-01) Expo SDK 58 breaking changes** (scene lifecycle, foreground notifications shown by default, async `File.write()`, `supportsRTL` no longer forcing RTL, R8 default, Expo Go lag) recorded in [[Mobile Frameworks]] and applied in the Expo, push and localisation notes.
- **(2026-12-01) Play Billing Library deadlines:** v7 cut-off 2026-08-31 (extension 2026-11-01); v8 until 2027-08-31; v9 until 2028-08-31.
- **(2026-12-01) US link-out fee:** Ninth Circuit (2025-12) allows a reasonable fee; amount back with the district court; no final rate found.
- **(2026-12-01) Age assurance:** Texas SB 2420 back in effect per Apple/Google notices; Declared Age Range API (iOS 26+) and Play Age Signals API (beta). Apple age-rating descriptors reportedly due by 2027-01-12. See [[Shipping to the App Stores]].

## Open questions / to verify
- The commission the district court will set for Apple US external purchase links (Apple proposed 15% in 2026-08).
- Apple's EU rates other than the 5% CTC (press reports conflict).
- Google's rate card above $1M and programme rates (published as images).
- Impeller on Flutter desktop in 2026.
- PostHog pricing at high volume; "Supabase is 30–50% cheaper" claims.
- Vendor claims on push-priming lift (2–3×).
- Exact .NET 11 GA date and RevenueCat's .NET MAUI support. *(GA date resolved 2026-11-28: 2026-11-10. RevenueCat MAUI support still open.)*
- The CMA's UK steering decision for Apple and Google.
- Effective date of Apple's 2026-08 EU business terms.
- PocketBase's activity at its new home after the GitHub archive.
- Whether Google's legacy 15% tiers coexist with the 2026 fee model above $1M.

## Gaps (not yet covered in this section)
- None listed. The 2026-12-01 update added location/maps, background work, camera and media uploads, and OTA updates, then a second batch the same day: in-app chat and real-time messaging, mobile forms/keyboard/autofill, home-screen widgets and Live Activities, and sharing in and out. Possible next notes: audio and video playback (expo-video, expo-audio, just_audio, background audio and media sessions), biometrics and app lock UX, in-app review prompts and feedback, tablet/foldable layouts. The 2026-11-28 update filled wearables/TV, mobile testing, mobile a11y/l10n, ad monetisation and the Flutter walkthrough. Open items from those notes: Detox support for RN 0.88, a `react-native-tvos` build for Expo SDK 58, and official (non-vendor) eCPM benchmarks.

## Related
- [[Sleek Mobile App UI References]] · [[Mobile App UI References]] · [[Definition of Done Checklists per App Type]]
- [[App Building Hub]] · [[Feature Ideas Bank]] · [[Desktop App Engineering MOC]] · [[Selling Apps MOC]] · [[Security Apps MOC]] · [[AI-Powered Apps MOC]] · [[App Types Playbook MOC]] · [[Backend & Data MOC]] · [[UI Design MOC]] · [[Home]]
