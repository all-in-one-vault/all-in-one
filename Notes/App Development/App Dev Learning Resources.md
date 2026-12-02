---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, learning]
source: claude-chat
cssclasses: [sec-appdev]
type: reference
summary: "Curated, mostly free starting points for app development in 2026: official courses per stack (SwiftUI, Compose, Expo, Flutter, KMP, .NET MAUI, Next.js, Tauri), docs for purchases, push, deep links, backend, AI and security, business reports, news feeds to follow, and a 12-week learning path mapped to this vault's notes."
use-when: ["learning a new mobile or web stack from zero", "finding the official docs for purchases, push or deep links", "planning a part-time learning path toward shipping a paid app", "knowing which release-note feeds to follow"]
stack: [swiftui, jetpack-compose, expo, flutter, kotlin-multiplatform, dotnet-maui, nextjs, tauri]
level: beginner
verified: 2026-11-28
---

# App Dev Learning Resources

> [!summary] TL;DR
> - **Official free courses exist for every major stack:** 100 Days of SwiftUI, Android Basics with Compose, the Expo tutorial, Flutter codelabs, Next.js Learn. Start there before paid courses.
> - **Learn by shipping one small app end to end** (the 12-week path below), not by finishing courses.
> - **Read release notes before every upgrade:** expo.dev/changelog, reactnative.dev/blog, flutter.dev/blog, nextjs.org/blog, developer.apple.com/news, Android Developers Blog.
> - **Business side:** RevenueCat's yearly State of Subscription Apps and Adapty's State of Paywalls are the most-cited (vendor) benchmarks.
> - Use AI coding agents as tutors: ask them to explain, then rebuild small pieces yourself.

## Use this note when
- You're learning a stack, or need the canonical doc for a mobile topic.
- **Read instead:** [[Learning Resources]] and [[Learning Hubs & Communities]] for the vault-wide list; [[Languages & Tooling MOC]] for language learning (TypeScript, C#, Rust, Luau); [[Game Engines & Gamedev MOC]] for engines.

## By stack

| Stack | Start here | Why |
|---|---|---|
| **SwiftUI / iOS** | **100 Days of SwiftUI**: hackingwithswift.com/100/swiftui | Free, project-based: 15 days of Swift basics, then 85 days of SwiftUI projects. Follow the schedule in order |
| | Apple "What's new in SwiftUI" (WWDC26 guide) | Latest APIs (iOS 27, Xcode 27) |
| | Apple Foundation Models docs + code-along | On-device LLM features (see [[Building with AI]]) |
| | Apple's "Develop in Swift" tutorials and SwiftUI tutorials (developer.apple.com/tutorials) | Official step-by-step (general knowledge) |
| **Android / Compose** | **Android Basics with Compose** (developer.android.com) | Free and self-paced. No programming experience needed, teaches Kotlin |
| | Android Basics with Compose **and Firebase** | Adds Firestore and Firebase Auth |
| | Navigation 3 guide + the `nav3-recipes` repo | Current Compose navigation |
| | "Now in Android" sample app (GitHub) | Google's reference architecture (general knowledge) |
| **React Native / Expo** | **Expo tutorial**: docs.expo.dev/tutorial/introduction | Build an app for Android, iOS and web in about 2 h |
| | docs.expo.dev/learn | Also has a "Build with AI" path for beginners |
| | Expo SDK changelogs (expo.dev/changelog) | Read before every SDK upgrade |
| | reactnative.dev docs ("The Basics") | Core components and the New Architecture |
| **Flutter** | **"Write your first Flutter app"** codelab: docs.flutter.dev/get-started/codelab | About 1.5 h. Some codelabs run in DartPad with no install |
| | Flutter codelabs index: docs.flutter.dev/codelabs | Guided, hands-on |
| | docs.flutter.dev/release/whats-new | What changed in 3.50 (Material/Cupertino package migration) |
| | riverpod.dev | State management (Riverpod 3) |
| **KMP** | kotlinlang.org Multiplatform docs | Official setup, Compose Multiplatform guides, Swift export (Alpha) docs |
| | KMP wizard at kmp.jetbrains.com (general knowledge) | Generates a starter project |
| **.NET MAUI** | learn.microsoft.com/dotnet/maui ("What's new in .NET 11") | Official docs; CoreCLR change for mobile |
| | Microsoft Learn ".NET MAUI" learning paths | Free modules (general knowledge) |
| **Next.js / web** | **Next.js Learn**: nextjs.org/learn/dashboard-app | Free, 16 chapters: a full-stack dashboard with auth and CRUD. Do React Foundations first if you're new to React |
| | react.dev/learn | Modern React fundamentals |
| **Tauri** | v2.tauri.app docs | Official guides, including Linux graphics troubleshooting and mobile plugin development |
| **Electron** | electronjs.org docs ("Tutorial" and "Security" checklist) | Security checklist is a must-read |

## Mobile platform topics

| Topic | Start here |
|---|---|
| In-app purchases (Apple) | developer.apple.com/storekit, "Meet StoreKit 2" WWDC sessions, App Store Server Notifications docs |
| In-app purchases (Google) | developer.android.com/google/play/billing, deprecation FAQ, RTDN reference |
| RevenueCat | revenuecat.com/docs (Expo, Flutter, native quickstarts; clearest store setup guides) |
| Push | docs.expo.dev/push-notifications/overview; Apple "Sending notification requests to APNs"; Firebase Cloud Messaging docs |
| Deep links | Apple "Supporting associated domains"; developer.android.com/training/app-links; Expo Router linking docs |
| App Review / policy | developer.apple.com/app-store/review/guidelines; Play Console Policy Center |
| Accessibility | Apple HIG Accessibility; Android accessibility docs; see [[Accessibility Checklist]] |
| Design | Apple Human Interface Guidelines, Material Design 3 (m3.material.io); see [[Platform Design Languages]] |

In-vault walkthroughs: [[Mobile App Build Walkthrough with Expo]], [[In-app Purchases and Subscriptions]], [[Push Notifications and Deep Links]].

## Backend, AI and security

| Topic | Start here |
|---|---|
| Supabase RLS | supabase.com/docs/guides/database/postgres/row-level-security (read the performance section) |
| Firebase rules | firebase.google.com/docs/rules/basics |
| Convex | docs.convex.dev (functions, auth, schemas) |
| Claude API | platform.claude.com/docs: models overview, streaming, rate limits, and "Mitigate jailbreaks and prompt injections" |
| Vercel AI SDK | ai-sdk.dev (v7 migration guide if you're on v6) |
| Mobile security | OWASP MAS: the MASVS (requirements) and MASTG (testing guide) at mas.owasp.org (see [[App Security Basics]]) |
| Web security | OWASP Top 10, MDN Web Security docs |

## Business, growth and monetisation

- **RevenueCat State of Subscription Apps** (yearly) and the RevenueCat blog: benchmarks on paywalls, trials, churn and pricing. RevenueCat's docs also have the clearest step-by-step store setup guides.
- **Adapty State of Paywalls 2026:** paywall test data.
- **AppTweak / AppFollow / Appfigures blogs:** ASO and screenshot guides (vendor views).
- **Indie Hackers:** founder revenue stories and launch post-mortems. Some are paywalled.
- **Sub Club podcast** (RevenueCat) for subscription app interviews (general knowledge, **unverified** still running).

## Staying current

- **developer.apple.com/news:** App Review Guideline changes. There were several in 2026.
- **Android Developers Blog / Play Console policy updates:** target API levels, fees, developer verification, Billing Library deadlines.
- **expo.dev/changelog, reactnative.dev/blog, nextjs.org/blog, flutter.dev/blog, blog.jetbrains.com/kotlin, devblogs.microsoft.com/dotnet, v2.tauri.app/blog, releases.electronjs.org:** release notes.
- **nextjs.org/blog** also announces the monthly Next.js security releases.
- **Stack Overflow Developer Survey** (yearly, results around October) and **State of JS** (results around February).
- **This vault:** [[Store Fees and Alternative Distribution 2026]] and [[Shipping to the App Stores]] track the fast-changing rules.

## A suggested learning path (about 3 months, part-time)

1. **Weeks 1–3:** Expo tutorial → build a tiny personal tool with Expo Router and TanStack Query ([[Mobile Frameworks]], [[Mobile App Build Walkthrough with Expo]]).
2. **Weeks 4–5:** Supabase auth + RLS from the worked example in [[Backend Services and Auth]]. Test policies as a second user.
3. **Week 6:** add one AI feature through a server proxy ([[Building with AI]]).
4. **Week 7:** offline cache and sync basics ([[Offline-first and Sync]]).
5. **Week 8:** security pass with the MASVS checklist ([[App Security Basics]]).
6. **Weeks 9–10:** RevenueCat + paywall, PostHog events, Sentry ([[Monetisation and Payments]], [[In-app Purchases and Subscriptions]], [[Analytics Crash Reporting and Experiments]]).
7. **Weeks 11–12:** push and deep links, TestFlight + Play closed test, listing and screenshots ([[Push Notifications and Deep Links]], [[Shipping to the App Stores]], [[App Store Optimisation]]).

**Alternative path for a C# developer** (for example someone who already ships .NET Windows apps): .NET MAUI learning path → share models with the Windows app → companion pairing ([[Cross-platform Companion Apps]]) → MAUI purchases plugin or RevenueCat bindings (check support first).

## AI-assisted learning

- Addy Osmani's posts on AI coding workflows and writing specs for agents (addyosmani.com).
- **To learn with an agent:** use it as a tutor. Ask it to explain the code it writes, then rebuild small pieces yourself (see [[Building with AI]] and [[Working with AI Coding Assistants]]).
- New Next.js projects include an `AGENTS.md`, and Next.js ships version-matched docs in `node_modules/next/dist/docs/`, so agents can work from the version you actually have.
- Point agents at versioned docs (for example docs.expo.dev/versions/v58.0.0/) so they don't use removed APIs.

## Decision guide: which resource first

| If you are… | Start with | Then | Skip for now |
|---|---|---|---|
| A C# developer who wants one phone companion for a Windows app | Expo tutorial (2 h) + react.dev/learn "Thinking in React" | [[Mobile App Build Walkthrough with Expo]], [[Cross-platform Companion Apps]] | Native Swift and Kotlin courses |
| A C# developer who refuses to leave .NET | Microsoft Learn ".NET MAUI" path + "What's new in .NET 11" | [[Mobile Frameworks]] MAUI section | Xamarin-era blog posts (pre-2023) |
| Building an iPhone-only paid app | 100 Days of SwiftUI (days 1–35 at minimum) | StoreKit 2 WWDC sessions | Android Basics |
| Building an Android-only tool (widgets, Quick Settings tile) | Android Basics with Compose units 1–4 | Navigation 3 guide, "Now in Android" | iOS courses |
| Wanting one codebase with a native look and heavy custom UI | Flutter "Write your first app" codelab | Riverpod 3 docs, [[Mobile App Build Walkthrough with Flutter]] | React Native |
| A Roblox/Luau dev moving to apps | Expo tutorial (TypeScript reads close to typed Luau) | TypeScript handbook "Everyday Types" | Native courses |
| Shipping a web dashboard or licence portal first | Next.js Learn dashboard course | [[Full-stack Starter Template for a Solo Dev]] | Mobile entirely |

## How long each free course really takes

Times below are typical for a part-time learner (evenings and weekends). They are estimates from the course outlines plus general experience, not official numbers (**unverified** where the course gives no time).

| Course | Official length | Realistic part-time | Output you end with |
|---|---|---|---|
| 100 Days of SwiftUI | 100 days, ~1 h/day | 4–5 months if you keep the schedule | ~20 small SwiftUI apps |
| Android Basics with Compose | 8 units, self-paced | 6–10 weeks | Several small Compose apps |
| Expo tutorial | ~2 h | One evening | An image-sticker app on 3 platforms |
| Flutter first-app codelab | ~1.5 h | One evening | A word-pair generator app |
| Next.js Learn dashboard | 16 chapters | 2–3 weekends | A deployed dashboard with auth and Postgres |
| react.dev/learn | No fixed length | 1–2 weekends | Solid React mental model |
| OWASP MASVS read-through | ~25 controls | One afternoon | A checklist to audit your own app |

## Version-pinned docs (as of 2026-11-28)

Agents and old tutorials drift. When you learn or ask an AI, name the version you're on:

| Tool | Current at 2026-11-28 | Versioned docs |
|---|---|---|
| Expo SDK | 58 (released 2026-10-15, React Native 0.88) | docs.expo.dev/versions/v58.0.0/ |
| React Native | 0.88 (blog post 2026-10-19; React 19.3, no user-facing breaking changes) | reactnative.dev/docs (version picker) |
| Flutter / Dart | 3.50 / 3.14 (2026-11-11) | docs.flutter.dev/release/whats-new |
| .NET / MAUI | .NET 11 STS (2026-11-10); .NET 10 is the LTS; .NET 8 and 9 reached end of support 2026-11-10 | learn.microsoft.com/dotnet/maui/whats-new/dotnet-11 |
| Xcode | Apps must be built with Xcode 26+ / iOS 26 SDK since 2026-04-28; Xcode 27 is current | developer.apple.com/news/upcoming-requirements |
| Android target API | API 36 for new apps and updates from 2026-08-31 | developer.android.com/google/play/requirements/target-sdk |

**Rule of thumb:** if a tutorial is older than the current major version of its tool, use it for concepts only and copy no setup commands from it.

## A weekly learning routine that actually ships

1. **Monday (30 min):** skim the release-note feeds in "Staying current". Write one line in your project note if anything affects you.
2. **Two weeknights (1 h each):** one course chapter or doc page, then apply it to *your* app the same night.
3. **Weekend (3–4 h):** build one vertical slice (screen + API + test). Commit it.
4. **End of week:** write three bullets in `Daily/` of what you learned and what broke. This vault is the memory, so the next AI session starts where you left off.

## Worked example

**Goal:** a C#/.NET developer who builds WPF tray apps wants a phone companion for an example desktop utility (here, a focus-timer tray app), shipped to TestFlight and a Play closed test in 6 weeks, learning only what is needed.

**Week 1 — pick the stack and learn the minimum.**
- Read [[Choosing an App Stack]] and decide: Expo (TypeScript) because the companion is mostly forms, toggles and a list of timer presets, and one codebase covers both stores.
- Do the Expo tutorial in one evening. Then react.dev/learn sections "Describing the UI" and "Adding Interactivity" only.
- Translate concepts to what you know from WPF:

| WPF / .NET idea | React / Expo equivalent |
|---|---|
| `INotifyPropertyChanged` view model | `useState` / Zustand store |
| `ICommand` | an `onPress` handler |
| `ObservableCollection<T>` + `ItemsControl` | an array in state + `FlatList` |
| `HttpClient` + `async/await` | `fetch` + `async/await` (or TanStack Query) |
| `appsettings.json` | `app.config.ts` + `expo-constants` |
| DPAPI / Credential Manager | `expo-secure-store` (Keychain / Keystore) |

**Week 2 — one screen against a fake API.** Build the "Presets" list with hard-coded JSON, then swap to a local HTTP endpoint the desktop app exposes on the LAN. Learn TanStack Query from its "Quick Start" only.

Not run — check before use.

```ts
// app/(tabs)/presets.tsx — Expo Router screen that lists focus-timer presets
import { FlatList, Pressable, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";

type Preset = { id: string; name: string; minutes: number };

async function fetchPresets(host: string): Promise<Preset[]> {
  const res = await fetch(`http://${host}:5730/api/presets`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export default function Presets() {
  const host = "192.168.1.20"; // from pairing, see Cross-platform Companion Apps
  const { data, isLoading, error } = useQuery({
    queryKey: ["presets", host],
    queryFn: () => fetchPresets(host),
  });
  if (isLoading) return <Text>Loading…</Text>;
  if (error) return <Text>Can't reach the PC. Is the app running?</Text>;
  return (
    <FlatList
      data={data}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button">
          <Text>{item.name} — {item.minutes} min</Text>
        </Pressable>
      )}
    />
  );
}
```

**Week 3 — pairing and security.** Read [[Cross-platform Companion Apps]] (pairing) and the MASVS "Network" and "Storage" sections only. Store the pairing token with `expo-secure-store`, never AsyncStorage.

**Week 4 — tests and crash reporting.** Read [[Mobile Testing in Depth]] up to the Maestro section; add one Maestro flow ("open app → see presets"). Add Sentry from [[Analytics Crash Reporting and Experiments]].

**Week 5 — store setup.** Follow [[Shipping to the App Stores]]: Apple Developer Program, Play Console, EAS Build, TestFlight internal group, Play closed test (remember the closed-test rule for new personal accounts in that note).

**Week 6 — listing and feedback.** Screenshots and short description from [[App Store Optimisation]]. Ten testers, one feedback form, fix the top three issues.

**What was deliberately skipped:** native Swift/Kotlin courses, Redux, GraphQL, animations libraries, and any paid course. Each can wait until a real feature needs it.

## What great looks like (learning that ends in a store-ready app)

A learning plan is "done" when the learner, or an AI following this note, can show every item below for one real app. Courses finished do not count.

- [ ] One app installed from **TestFlight** and a **Play closed/internal test** on real phones, built by CI (EAS Build or Codemagic/Fastlane), not by hand.
- [ ] The app passes the store upload gates of the day: Xcode 26+ / iOS 26 SDK, Android target API 36, Play Billing Library 8+ if it sells anything (see [[Shipping to the App Stores]]).
- [ ] Navigation handles a cold-start deep link and Android back correctly ([[Push Notifications and Deep Links]]).
- [ ] One screen works offline and recovers when the network returns ([[Offline-first and Sync]]).
- [ ] VoiceOver and TalkBack can complete the main flow; text scales to the largest accessibility size without clipping ([[Mobile Accessibility and Localisation for Expo and Flutter]]).
- [ ] Crash reporting with uploaded source maps / dSYMs, and 5–10 named analytics events ([[Analytics Crash Reporting and Experiments]]).
- [ ] Cold start under ~2 s on a mid-range Android phone, measured, not guessed ([[Performance and App Size]]).
- [ ] If paid: a sandbox purchase, a restore, and a cancel all tested on both stores ([[In-app Purchases and Subscriptions]]).
- [ ] A store listing with real screenshots, a privacy policy URL and filled privacy labels / Data safety form ([[App Store Optimisation]]).
- [ ] A short write-up in the vault: what broke, how it was fixed, which doc page solved it.

## Topic-by-topic doc map for store-ready quality

The "By stack" table teaches the framework. These are the doc pages that separate a hobby app from a polished one. Open the official page for each topic at the moment you build that feature.

| Quality area | Expo / React Native | Flutter | Native iOS | Native Android |
|---|---|---|---|---|
| Navigation | Expo Router docs (typed routes, native tabs, stable in SDK 58) | `go_router` package docs | SwiftUI `NavigationStack` | Navigation 3 guide |
| State and data | TanStack Query docs, Zustand README | Riverpod 3 docs | Observation (`@Observable`) docs | ViewModel + `StateFlow` guide |
| Local storage | `expo-sqlite`, `expo-secure-store` docs | `drift`, `flutter_secure_storage` | SwiftData docs, Keychain Services | Room, DataStore, Keystore |
| Push | Expo push notifications setup | `firebase_messaging` | UserNotifications, APNs | FCM, notification runtime permission |
| Deep links | Expo Router linking, `apple-app-site-association` guide | Flutter deep linking guide | Associated Domains | App Links verification |
| Purchases | RevenueCat Expo guide | RevenueCat Flutter / `in_app_purchase` | StoreKit 2 | Play Billing Library |
| Accessibility | RN accessibility guide | Flutter accessibility guide | Apple HIG Accessibility, Accessibility Inspector | Android accessibility, Accessibility Scanner |
| Performance | RN performance overview, Hermes, React DevTools profiler | DevTools performance view | Instruments | Android Studio profilers, Baseline Profiles |
| Testing | Jest + React Native Testing Library, Maestro | `flutter_test`, `integration_test`, Patrol | XCTest, Swift Testing | JUnit, Compose UI test |
| Store assets | App Store Connect "Screenshot specifications"; Play Console "Preview assets" | same | same | same |
| Look and feel | [[Sleek Mobile App UI References]], [[Mobile App UI References]] | same | Apple HIG (Liquid Glass) | Material 3 Expressive |

## Second worked example — a Discord bot developer adds a mobile app

**Goal:** a TypeScript developer who runs a community Discord bot (see [[Discord Bots Build Guide]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]) wants a small mobile app where members check their server rank, get a push when an event starts, and open an event straight from a link. Four weeks, part-time, both stores.

**What transfers and what does not.**

| Already known from bot work | New for mobile |
|---|---|
| TypeScript, `async/await`, zod validation | React components, hooks, layout with Flexbox |
| A Postgres or SQLite backend and REST endpoints | Offline cache, app lifecycle (background/foreground) |
| Discord OAuth2 on the web dashboard | OAuth in an app: system browser + PKCE, never an embedded WebView |
| Rate limits and retries | Push token lifecycle, notification permission timing |
| Deploying a Node process | Signing, store review, staged rollouts, irreversible version numbers |

**Learning order (only what the app needs).**
1. **Week 1:** Expo tutorial, then Expo Router "Create pages" and "Authentication" docs. Build the rank screen against the bot's existing API with TanStack Query.
2. **Week 2:** sign-in with Discord via `expo-auth-session` (PKCE, system browser). Read the OAuth section of [[App Security Basics]] first. Store the session token in `expo-secure-store`.
3. **Week 3:** push. Read [[Push Notifications and Deep Links]] fully. The bot's scheduler calls the Expo Push API when an event starts; the payload carries a URL such as `/events/123` so tapping opens the right screen. Ask for notification permission only after the member taps "Remind me".
4. **Week 4:** store prep from [[Shipping to the App Stores]]: privacy labels (the app collects a user ID and a push token), a demo account for App Review (the reviewer cannot join your Discord server, so give them a test login that already has data), screenshots from [[App Store Optimisation]].

**Watch-outs specific to this path.**
- Apple guideline 4.2 (minimum functionality): an app that is only a wrapper for a website or bot dashboard risks rejection. Add native value: push, offline rank card, widgets.
- Do not sell Discord perks inside the iOS app with an external link unless the storefront rules allow it; digital perks used in the app go through IAP in most regions ([[Store Fees and Alternative Distribution 2026]], [[Discord Bot Monetisation and Growth]]).
- Discord's developer terms apply to any data the app shows; keep the same data-retention rules as the bot ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## Common AI mistakes when an AI plans someone's learning or writes beginner code

| Mistake | Why it is wrong | Do this instead |
|---|---|---|
| Recommends `expo-av`, `react-native-push-notification` or `AsyncStorage` for tokens | Removed, unmaintained or insecure | Name the SDK version; use `expo-audio`/`expo-video`, `expo-notifications`, `expo-secure-store` |
| Writes Flutter code with `Navigator 1.0` pushes everywhere and `setState` for app state | Works in a demo, breaks deep links and testing | `go_router` + Riverpod 3 from day one |
| Starts a React Native app with `npx react-native init` | The CLI recommends a framework; Expo is the default path in the React Native docs | `npx create-expo-app@latest` |
| Teaches StoreKit 1 (`SKPaymentQueue`) | StoreKit 2 (`Product`, `Transaction`) is the current API | StoreKit 2 or RevenueCat |
| Plans "learn Swift, Kotlin, Flutter and React Native, then decide" | Months of courses, no app | Pick one stack with [[Choosing an App Stack]], ship, then branch |
| Skips accessibility and store rules "for later" | They change layouts and data flows, so retrofitting costs more | Include them in week 1 checklists |
| Suggests a WebView wrapper as a "quick app" | Guideline 4.2 rejection risk, poor feel | Native screens for the core flow |

## A study plan for each "polish" skill (one evening each)

| Evening | Read | Then do |
|---|---|---|
| 1. Platform feel | Apple HIG "Designing for iOS", Material 3 "Get started"; [[Sleek Mobile App UI References]] | Redo one screen with platform spacing, typography and haptics |
| 2. Motion | Reanimated docs "Fundamentals" / Flutter implicit animations | Add one shared-element or layout transition with reduced-motion support |
| 3. Accessibility | [[Mobile Accessibility and Localisation for Expo and Flutter]] | Run VoiceOver/TalkBack through the main flow and fix 3 issues |
| 4. Performance | [[Performance and App Size]] | Profile cold start and the longest list; fix the worst issue |
| 5. Store assets | [[App Store Optimisation]] | Make 3 screenshots with captions; write the subtitle and short description |
| 6. Release | [[Shipping to the App Stores]] | Set up a staged rollout and a release checklist |

## Pitfalls
- **Tutorial hell.** After the first course, build your own small app; courses stop teaching once you can read the docs.
- **Learning from old videos.** Expo, RN and Flutter changed a lot in 2025–2026 (New Architecture only, Material packages). Check the date and SDK version.
- **Paying for courses before trying the free official ones.**
- **Learning three stacks at once.** Pick one mobile stack and one backend for the first app.
- **Copying setup commands from blog posts.** `npx create-expo-app`, `flutter create` and `dotnet new maui` change flags between versions. Use the official getting-started page for the version you're on.
- **Trusting an AI's memory of an API.** Agents often suggest removed APIs (for example `expo-av`, React Native `InteractionManager`, removed in RN 0.88 per the Expo SDK 58 notes). Paste the versioned doc page into the chat.
- **Skipping the platform rules.** Store rules (target API 36, Xcode 26 SDK, privacy manifests) block uploads, not code. Read [[Shipping to the App Stores]] before week 5, not the night before launch.
- **Learning in private.** Without notes you relearn the same fix twice. Log fixes in this vault.

## FAQ

**Which single course should I do first if I only have one weekend?**
The Expo tutorial plus react.dev/learn "Describing the UI". Together they take about 5 hours and get you to a running app on your own phone. See [[Mobile App Build Walkthrough with Expo]].

**Should a C# developer learn .NET MAUI or React Native?**
For a small companion app, Expo/React Native has more learning material, more libraries and faster iteration; MAUI lets you share C# models with the Windows app. [[Choosing an App Stack]] has the full table; .NET 11 (2026-11-10) made CoreCLR the MAUI default, so check library support first.

**Are paid courses worth it?**
Only after the free official course, and only if it targets the current major version (Expo SDK 58, Flutter 3.50, .NET 11). Prefer courses that end with a shipped store app.

**How do I stop an AI agent using outdated APIs?**
Name the exact version in the prompt, paste the versioned doc URL (docs.expo.dev/versions/v58.0.0/), and keep an `AGENTS.md` in the repo that lists versions. See [[Building with AI]].

**Where do I learn in-app purchases without getting lost?**
RevenueCat's docs quickstart for your stack, then Apple's StoreKit 2 and Google Play Billing docs for the details. The vault version is [[In-app Purchases and Subscriptions]].

**What should I read to stay current without drowning?**
Apple developer news, the Android Developers Blog, and the changelog for the one framework you use. Fifteen minutes on Monday is enough.

**Do I need to learn Swift or Kotlin at all?**
Not for a first cross-platform app. You'll need a little of one when you write a widget, a watch app or a native module; [[Kotlin and Swift for Companion Apps]] covers the minimum.

**Is the 12-week path realistic part-time?**
Yes for one small app with auth, one paid tier and push, at about 8–10 hours a week. Cut AI and offline sync if you fall behind; they are optional for v1.

**Do I need a Mac?**
For native iOS work and for local iOS simulators, yes. Expo with EAS Build (cloud) and Flutter with Codemagic can build and submit iOS apps without owning a Mac, but debugging iOS-only bugs is much slower without one. A second-hand Apple-silicon Mac mini is the usual cheapest path (general knowledge).

**How do I practise App Review without risking my real app?**
Ship a tiny free utility first (a unit converter, a timer). It teaches signing, privacy labels, screenshots and review replies with nothing at stake.

**Which design resource helps most for a polished look?**
Platform guidelines first (Apple HIG, Material 3), then a reference gallery: [[Sleek Mobile App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]]. Copy patterns, not pixels.

**What is the fastest way to learn a stack's testing story?**
Write one end-to-end Maestro flow for the main path before writing unit tests; it catches the bugs users actually hit. See [[Mobile Testing in Depth]].

## Unverified / changes fast
- Items marked "general knowledge" weren't re-fetched (Apple tutorials, Now in Android, KMP wizard URL, MAUI learning paths, Sub Club).
- Course content and URLs move; search the official site if a link breaks.
- The course-length table's "realistic part-time" column is an estimate, not an official figure.
- Version table (Expo 58, RN 0.88, Flutter 3.50, .NET 11) was checked 2026-11-28; these move every few months. React Native 0.89 was listed for 2026-12-07 on the RN releases page (checked 2026-12-01).
- Play Billing Library: Google's deprecation FAQ lists 2026-08-31 (extension 2026-11-01) as the cut-off for v7, so v8+ is the floor for new uploads (checked 2026-12-01 via search snippets).
- Apple revised the App Review Guidelines on 2026-06-08 and 2026-10-16, and new age-rating content descriptors were announced with a completion deadline of 2027-01-12 (search snippets only, 2026-12-01; **unverified** against the full Apple text).
- "Do I need a Mac?" answer is general knowledge.

## Real-world references
- [[Official Documentation Directory]] — vault-wide list of the official docs for every platform and framework.
- [[Talks, Courses and Channels Worth Your Time]] — talks and video channels that complement the courses here.
- [[Blogs, Newsletters and Communities]] — feeds and communities for staying current.
- [[Reading List - Books for App and Game Developers]] — longer-form books.
- [[Reference Repos - Mobile Apps]] — open-source apps to read after the courses.
- Expo SDK reference (versioned): https://docs.expo.dev/versions/latest/
- React Native releases overview: https://reactnative.dev/releases/overview
- Flutter "What's new": https://docs.flutter.dev/release/whats-new

## Sources
- https://hackingwithswift.com/100/swiftui (checked 2026-11)
- https://hackingwithswift.com/articles/201/start-the-100-days-of-swiftui (2026-11)
- https://developer.apple.com/wwdc26/guides/swiftui/ (2026-11)
- https://developer.apple.com/events/resources/code-along-205 (2026-11)
- https://android-developers.googleblog.com/2022/05/new-android-basics-with-compose-course.html (2026-11)
- https://developer.android.com/courses/android-basics-compose-firebase/course (2026-11)
- https://developer.android.com/guide/navigation/navigation-3 (2026-11)
- https://docs.expo.dev/tutorial/introduction/ (2026-11)
- https://docs.expo.dev/learn (2026-11)
- https://expo.dev/changelog (2026-11)
- https://docs.flutter.dev/get-started/codelab (2026-11)
- https://docs.flutter.dev/codelabs (2026-11)
- https://docs.flutter.dev/release/whats-new (2026-11)
- https://riverpod.dev/docs/introduction/getting_started (2026-11)
- https://kotlinlang.org/docs/multiplatform/kotlin-multiplatform-react-native.html (2026-11)
- https://kotlinlang.org/docs/native-swift-export.html (2026-11)
- https://learn.microsoft.com/en-us/dotnet/maui/whats-new/dotnet-11 (2026-11)
- https://nextjs.org/learn/dashboard-app (2026-11)
- https://nextjs.org/learn (2026-11)
- https://nextjs.org/docs/app/getting-started/installation (2026-11)
- https://v2.tauri.app/develop/debug/linux-graphics/ (2026-11)
- https://supabase.com/docs/guides/database/postgres/row-level-security (2026-11)
- https://firebase.google.com/docs/rules/basics (2026-11)
- https://platform.claude.com/docs/en/about-claude/models/overview.md (2026-11)
- https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks.md (2026-11)
- https://mas.owasp.org/MASVS/ (2026-11)
- https://www.revenuecat.com/state-of-subscription-apps-2026/ (2026-11)
- https://adapty.io/state-of-paywalls/report/ (2026-11)
- https://developer.apple.com/news/ (2026-11)
- https://developer.android.com/google/play/billing/deprecation-faq (2026-11)
- https://docs.expo.dev/push-notifications/push-notifications-setup/ (2026-11)
- https://addyosmani.com/blog/ai-coding-workflow/ (2026-11)
- https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/ (2026-11)
- https://expo.dev/changelog/sdk-58 — SDK 58 released 2026-10-15, RN 0.88, removed RN APIs (checked 2026-11-28)
- https://reactnative.dev/blog/2026/10/19/react-native-0.88 — RN 0.88, React 19.3 (2026-11-28)
- https://developer.apple.com/news/upcoming-requirements/ — Xcode 26 SDK required from 2026-04-28 (2026-11-28)
- https://developer.android.com/google/play/requirements/target-sdk — API 36 from 2026-08-31 (2026-11-28)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 STS on 2026-11-10, .NET 8/9 end of support (2026-11-28)
- https://reactnative.dev/releases/overview — 0.89 scheduled 2026-12-07 (2026-12-01)
- https://developer.android.com/google/play/billing/deprecation-faq — Billing Library version deadlines (2026-12-01)
- https://developer.apple.com/news/?id=ey6d8onl — updated App Review Guidelines (2026-12-01, headline only)

## Related
- [[Sleek Mobile App UI References]] · [[Discord Bots Build Guide]] · [[Template - Expo Mobile App]] · [[Template - Flutter App]] · [[Definition of Done Checklists per App Type]]
- [[Choosing an App Stack]] · [[Mobile Frameworks]] · [[Mobile App Build Walkthrough with Expo]] · [[Web and Desktop Frameworks]] · [[Building with AI]] · [[Full-stack Starter Template for a Solo Dev]] · [[Indie Dev Playbook]] · [[Learning Resources]] · [[Learning Hubs & Communities]] · [[App Development MOC]]
