---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, mobile, expo, react-native, flutter, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Checked open-source mobile app repos to learn from (expo/examples, Expo Router in expo/expo, Bluesky social-app, Ignite, Obytes template, flutter/samples incl. Compass, Immich mobile, AppFlowy, Signal Android/iOS, Nextcloud Android/iOS, plus Now in Android, Compose samples, Expensify, Mattermost, Rainbow, TCA/isowords and Thunderbird added 2026-12-01) with licence traps (AGPL, GPL), stack versions read from their manifests, activity as of 2026-11 and the exact folders to study."
use-when: ["looking for a real Expo/React Native or Flutter codebase to copy a pattern from", "checking whether code from an open-source app can go into a paid closed-source mobile app", "studying app architecture (state, navigation, offline sync, background upload, i18n) in production code", "finding a security reference for a mobile app (Signal)", "picking a starter or boilerplate for a new Expo app"]
stack: [expo, react-native, typescript, flutter, dart, kotlin, swift]
level: intermediate
---

# Reference Repos - Mobile Apps

> [!summary] TL;DR
> - **Copy freely (keep the notice):** expo/examples and expo/expo (MIT), Bluesky social-app (MIT code — not its brand), Ignite (MIT), Obytes template (MIT), flutter/samples (BSD-3-Clause).
> - **Study only — never paste into a closed-source paid app:** Immich, AppFlowy, Signal Android and Signal iOS (all **AGPL-3.0**), Nextcloud Android (GPL-2.0 per GitHub) and Nextcloud iOS (GPL-3.0-or-later with an App Store exception).
> - **Best single repo per question:** "how should a big Expo app be laid out" → Bluesky `src/` (`state/queries`, `alf/`, `screens/`, `modules/`); starter → Ignite `boilerplate/app`; Flutter architecture → `flutter/samples/compass_app` (MVVM + repositories); offline photo sync and background upload → Immich `mobile/lib`; Flutter + Rust core → AppFlowy `frontend/`; security → Signal + `signalapp/libsignal`.
> - **Deprecated:** `expo/router` repo is **archived (2025-03-17)** — Expo Router now lives in `expo/expo` under `packages/expo-router`, with example apps in `apps/router-e2e`. The `expo/examples` repo has `with-router*` examples.
> - Versions read from manifests on 2026-11-28: Bluesky on Expo 58 / React Native 0.88 with TanStack Query 5, Lingui 5, MMKV and React Navigation 7; Ignite boilerplate on Expo 55 / React Native 0.83 with React Navigation 7, MMKV, apisauce, i18next.

## Use this note when

- You are about to build an **Expo** or **Flutter** app and want a real production codebase to copy structure from.
- An AI agent needs "how does a shipped app do X" with an exact folder to open.
- You want to know whether a file from an open-source app may go into a **paid** app.

Read something else when:
- You need the build steps → [[Mobile App Build Walkthrough with Expo]], [[Mobile App Build Walkthrough with Flutter]], [[Template - Expo Mobile App]], [[Template - Flutter App]].
- You are still choosing a stack → [[Mobile Frameworks]], [[Choosing an App Stack]].
- Web apps → [[Reference Repos - Websites and Web Apps]]. Games → [[Reference Repos - Godot, Unity and Indie Games]] and [[Reference Repos - Roblox and Luau]].

## How an AI should use this note

- **Open it before starting a mobile companion app** (Expo or Flutter) or adding offline sync, background upload, secure storage or app structure to one.
- **Use the TL;DR's "best single repo per question"** to pick one reference, then the copy workflow in "How an AI should use these repos" below.
- **Licence split is sharp here:** Expo, Bluesky (code, not brand), Ignite, Obytes (MIT) and flutter/samples (BSD-3) may be copied with notices. Immich, AppFlowy and Signal are AGPL-3.0 and Nextcloud is GPL, so read only.
- **Match framework versions.** The versions in the TL;DR were read from manifests on 2026-11-28 (for example Bluesky on Expo 58). Copy patterns, then check the APIs against the project's Expo SDK or Flutter version.
- **Check moved repos:** `expo/router` was archived on 2025-03-17; Expo Router lives in `expo/expo` `packages/expo-router` now.
- **Cite like this:** "Query layer after Bluesky `src/state/queries` (MIT, checked 2026-11-28)".

## Quick-pick table

Activity = latest commit on the default branch, checked 2026-11-28.

### Starters and examples

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `expo/examples` | 70+ small "with-X" apps (auth, payments, SQLite, Sentry, router) | MIT | Expo, TS/JS | 2026-11-16 |
| `expo/expo` → `packages/expo-router`, `apps/router-e2e`, `templates/` | Expo Router source, test apps, official templates | MIT | Expo monorepo | 2026-11-28 |
| `expo/router` | **Archived 2025-03-17** — moved into `expo/expo` | — | — | 2024-02-07 |
| `infinitered/ignite` | Battle-tested boilerplate + CLI generators | MIT | Expo 55, RN 0.83 | 2026-11-11 |
| `obytes/react-native-template-obytes` | Expo + TypeScript + Tailwind-style starter | MIT | Expo, pnpm | 2026-06-02 |
| `flutter/samples` | Official Flutter samples incl. architecture case study | BSD-3-Clause | Flutter/Dart | 2026-11-17 |

### Architecture and state

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `bluesky-social/social-app` | Large real Expo app: queries, design system, i18n, web + native | MIT | Expo 58, RN 0.88, TS | 2026-11-26 |
| `flutter/samples` → `compass_app` | Flutter MVVM + repository + service layers, flavours | BSD-3-Clause | Flutter, provider, go_router | 2026-11-17 |
| `AppFlowy-IO/AppFlowy` | Flutter UI over a Rust core (FFI), BLoC | AGPL-3.0 | Flutter + Rust | 2026-10-28 |

### Offline, sync and background work

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `immich-app/immich` → `mobile/` | Photo backup, background upload, local DB, native bridges | AGPL-3.0 | Flutter, Riverpod, Drift, Pigeon | 2026-11-28 |
| `nextcloud/android` | File sync, WebDAV, background upload | GPL-2.0 (GitHub detection; REUSE per-file) | Kotlin/Java | 2026-11-28 |
| `nextcloud/ios` | File sync on iOS, share and file-provider extensions | GPL-3.0-or-later + App Store exception | Swift | 2026-11-28 |

### Security and privacy

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `signalapp/Signal-Android` | Hardened messaging app, modular Gradle, reproducible builds | AGPL-3.0 | Kotlin/Java | 2026-11-23 |
| `signalapp/Signal-iOS` | Notification and share extensions, encrypted storage | AGPL-3.0 | Swift | 2026-11-19 |
| `signalapp/libsignal` | The Signal Protocol library | AGPL-3.0 (`LICENSE` read 2026-12-01) | Rust + bindings | exists (checked) |

### Tooling and testing

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `expo/examples` → `with-maestro`, `with-e2e`, `with-sentry` | E2E tests and crash reporting | MIT | Expo | 2026-11-16 |
| `infinitered/ignite` → `boilerplate/.maestro` | Maestro flows in a starter | MIT | Expo | 2026-11-11 |
| `flutter/samples` → `testing_app` | Unit, widget and integration tests | BSD-3-Clause | Flutter | 2026-11-17 |

## Licences for a paid mobile app

General guidance, not legal advice. App Store and Play Store releases count as distribution.

| Licence | Copy code into a closed paid app? | What you must do |
|---|---|---|
| MIT (Expo, Bluesky, Ignite, Obytes) | Yes | Keep the copyright and licence text in an "Open-source licences" screen or bundled notices file. |
| BSD-3-Clause (flutter/samples) | Yes | Keep the notice; don't use "Flutter"/"Google" names to endorse your app. |
| GPL-2.0 / GPL-3.0 (Nextcloud) | **No** | Your whole app would have to be GPL with source. Nextcloud iOS adds an exception so GPL builds can ship through Apple — that helps forks that stay GPL, not closed apps. |
| **AGPL-3.0** (Immich, AppFlowy, Signal) | **No** | Like GPL, plus network use triggers source sharing for server parts. Study architecture; write your own code. |
| Brand assets (logos, names, icons) | **No** for any licence | Bluesky's MIT covers code; the Bluesky name and butterfly are trademarks. Same for Signal, Immich, Nextcloud. |
| No licence | No | All rights reserved by default. |

Patterns, folder layouts and architecture ideas are fine to reuse from any of these. Translating an AGPL file line by line into another language is still copying.

---

## Starters and examples

### Expo examples — `expo/examples`
- **URL:** https://github.com/expo/examples
- **Licence:** MIT. **Activity:** 2026-11-16. Start one with `npx create-expo-app --example with-router` (any folder name works as the example name).
- **What to study** (folders checked 2026-11-28):
  - Navigation: `with-router`, `with-router-menus` (native menus), `with-router-tv`, `with-router-ai`, `with-router-uniwind`, `with-react-navigation`, `with-drawer-navigation`.
  - Data and backends: `with-sqlite`, `with-libsql`, `with-tinybase`, `with-legend-state-supabase` (offline-first sync — see [[Offline-first and Sync]]), `with-convex`, `with-graphql`, `with-apollo`, `with-zustand`.
  - Auth: `with-clerk`, `with-better-auth`, `with-auth0`, `with-firebase-saml-login`, `with-magic`.
  - Payments and integrity: `with-stripe`, `with-app-integrity` (Play Integrity / App Attest).
  - Quality: `with-sentry`, `with-maestro`, `with-e2e`, `with-storybook`, `with-react-compiler`.
  - UI and graphics: `with-reanimated`, `with-moti`, `with-skia`, `with-three`, `with-react-three-fiber`, `with-webgpu`, `with-tailwindcss`, `with-shadcn`, `with-splash-screen`, `with-custom-font`, `with-icons`.
  - Platform: `with-widgets` (home-screen widgets), `with-camera`, `with-maps`, `with-webrtc`, `with-socket-io`, `with-video-background`.
  - `stickersmash` — the app built in Expo's official tutorial.
- **Pattern:** each example is a minimal app proving one integration. Perfect for an AI: copy the config plugin lines and the one screen that matters.
- **Don't copy:** example API keys or placeholder secrets into production; and don't keep old SDK versions — run `npx expo install --fix` after copying.

### Expo monorepo — `expo/expo`
- **URL:** https://github.com/expo/expo
- **Licence:** MIT. **Activity:** 2026-11-28 (daily).
- **What to study** (checked): `packages/expo-router/` (the router source — read it when file-based routing behaves oddly), `apps/router-e2e/` (dozens of tiny router fixture apps: layouts, groups, modals, protected routes, API routes), `apps/router-tester/`, `apps/native-component-list/` (a demo screen for nearly every Expo module), `apps/bare-expo/`, `templates/` (what `create-expo-app` generates). The repo also has `AGENTS.md` and `.claude/` folders — Expo's own instructions for coding agents.
- **Deprecation:** the old `expo/router` repo was archived 2025-03-17; links to it in tutorials are stale.

### Ignite — `infinitered/ignite`
- **URL:** https://github.com/infinitered/ignite · docs https://docs.infinite.red/ignite-cli/
- **Licence:** MIT. **Activity:** 2026-11-11.
- **Stack (from `boilerplate/package.json`, 2026-11-28):** Expo 55.0.5, React Native 0.83.2, React Navigation 7, `react-native-mmkv` 3.3.3 (fast storage), `apisauce` 3.1.1 (API client), `i18next` 23, Reanimated 4.2.
- **What to study** (`boilerplate/app/`, checked): `components/` (themed primitives: Text, Button, Screen with safe-area handling), `theme/` (colours, spacing, typography tokens — compare [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]), `navigators/` (typed navigation params), `screens/`, `services/api/` (one API client with typed responses and problem mapping), `i18n/`, `context/` (state via React context), `devtools/`, `utils/`, and `boilerplate/.maestro/` (E2E flows). The CLI's generators (`npx ignite-cli generate screen`) show how to keep a consistent file layout.
- **Note:** the current boilerplate has `context/` and no `models/` folder — Ignite has moved away from its old MobX-State-Tree default (**check** the changelog for details). Old tutorials using MST describe an older Ignite.
- **Don't copy:** the whole boilerplate into a tiny app if you don't need i18n, API layer and devtools — strip what you won't use on day one.

### Obytes template — `obytes/react-native-template-obytes`
- **URL:** https://github.com/obytes/react-native-template-obytes
- **Licence:** MIT. **Activity:** 2026-06-02.
- **What to study:** an Expo starter with pnpm, TypeScript, Tailwind-style styling, Husky hooks and CI already wired. Compare with Ignite and pick the one whose choices you agree with. **Unverified:** current router and state library choices — read its README.

### Flutter samples — `flutter/samples`
- **URL:** https://github.com/flutter/samples
- **Licence:** BSD-3-Clause (Chromium Authors header). **Activity:** 2026-11-17.
- **What to study** (folders checked):
  - `compass_app/` — **the official architecture case study** behind the Flutter docs' app-architecture guide. `app/lib/` is split into `config/`, `data/` (repositories and services), `domain/` (models), `ui/` (views + view models), `routing/`, `utils/`; with `main_development.dart` and `main_staging.dart` flavours and a small `server/`. Dependencies: `provider`, `go_router` 16, `freezed_annotation`, `json_annotation`, `shared_preferences`, `logging`. Copy this layout for any serious Flutter app — it matches [[Template - Flutter App]].
  - `veggieseasons/` — polished Cupertino-style app. `material_3_demo/` — every Material 3 component. `navigation_and_routing/`. `platform_channels/`, `background_isolate_channels/` (heavy work off the UI thread), `add_to_app/`. `testing_app/`. `animations/`, `animation_gallery/`. `form_app/`. `simple_shader/`, `simple_sdf/` (fragment shaders). `dynamic_theme/`, `desktop_photo_search/`, `google_maps/`, `ios_app_clip/`, `web_embedding/`.
- **Don't copy:** sample-level shortcuts (no error reporting, hard-coded strings) into production. Add i18n and accessibility ([[Mobile Accessibility and Localisation for Expo and Flutter]]).

---

## Architecture and state

### Bluesky — `bluesky-social/social-app`
- **URL:** https://github.com/bluesky-social/social-app
- **Licence:** MIT (plus a `NOTICE.md` and `licenses/` folder for third-party code). Brand assets are not yours to reuse.
- **Stack (from `package.json`, 2026-11-28):** Expo 58.0.23, React Native 0.88.1, TypeScript, `@tanstack/react-query` 5, `@lingui/core` 5 (i18n), `react-native-mmkv` 3, `@react-navigation/native` 7 (not Expo Router), `react-native-reanimated` 4.7, `@sentry/react-native` 8, `zod` 3. One codebase ships iOS, Android and the web app at bsky.app; a small Go service in `bskyweb/` serves the web build. **Activity:** 2026-11-26.
- **What to study** (`src/`, checked):
  - `state/queries/` — server state with TanStack Query: one file per resource (feeds, profiles, posts), optimistic updates for likes and follows, infinite feeds. The model for API-driven apps.
  - `state/persisted/` and `storage/` — what is saved on device and how it is versioned and migrated.
  - `state/session/` — multi-account sessions, token refresh.
  - `state/shell/`, `state/preferences/`, `state/dialogs/`, `state/messages/` — UI shell state separated from server state.
  - `alf/` — Bluesky's in-house design system ("ALF"): tokens, themes, atoms. Read it before writing your own theme system.
  - `components/`, `screens/`, `view/` — component library vs. screens vs. older view code (shows a migration in progress).
  - `locale/` + `lingui.config.ts` — message extraction and translations via Crowdin (`crowdin.yml`).
  - `lib/`, `platform/` (`.web.tsx` / `.native.tsx` splits), `logger/`, `analytics/`, `ageAssurance/` (age checks — relevant to [[Dark Patterns and the Law - Regulation Tracker]]).
  - Repo root: `modules/` (custom Expo native modules), `patches/` (patched dependencies), `eas.json`, `app.config.js`, `__e2e__/` (Maestro flows), `lint-rules/`, `CLAUDE.md` and `AGENTS.md` (how they brief coding agents — compare [[CLAUDE.md and AGENTS.md Templates per Project Type]]).
- **Don't copy:** the AT Protocol-specific parts (`lexicons/`, `@atproto/api` usage) unless you build on atproto; the heavy custom-native-module setup unless you need it.

### AppFlowy — `AppFlowy-IO/AppFlowy`
- **URL:** https://github.com/AppFlowy-IO/AppFlowy
- **Licence:** **AGPL-3.0** — study only for a closed app.
- **Stack:** `frontend/appflowy_flutter/` (Flutter UI) + `frontend/rust-lib/` (Rust core, called over FFI). Dependencies seen in `pubspec.yaml`: `flutter_bloc` 9 / `bloc` 9, `get_it` 8 (service locator), `go_router` 14, `freezed`, `provider`, `appflowy_editor`. **Activity:** 2026-10-28.
- **What to study:** BLoC per feature with events and states generated by `freezed`; how a Rust core owns data and sync while Flutter only renders; desktop + mobile from one Flutter codebase; the block-based rich-text editor (`appflowy_editor`, a separate package — check its own licence).
- **Lesson:** "UI in Flutter, logic and storage in Rust" is a solid pattern for apps that also need a desktop version and strong performance. See [[Cross-platform Companion Apps]].

---

## Offline, sync and background work

### Immich mobile — `immich-app/immich` (`mobile/`)
- **URL:** https://github.com/immich-app/immich/tree/main/mobile
- **Licence:** **AGPL-3.0** (whole monorepo).
- **Stack (from `mobile/pubspec.yaml`, 2026-11-28):** Flutter with `hooks_riverpod` 2.6, `drift` 2.34 (SQLite ORM with schema files in `mobile/drift_schemas/`), `auto_route` 11, `background_downloader` 9, `photo_manager` 3.9, `pigeon` 27 (typed native bridges, definitions in `mobile/pigeon/`), `easy_localization`, an OpenAPI-generated client (`open-api/`). **Activity:** 2026-11-28 (very active). Has its own `mobile/AGENTS.md`.
- **What to study** (`mobile/lib/`, checked): `domain/` + `infrastructure/` + `repositories/` (a newer clean-architecture layer next to older `services/` and `providers/` — another migration in progress), `presentation/` and `pages/`, `routing/`, `providers/` (Riverpod). Key systems: **background backup** of the camera roll (iOS and Android limits differ), **local-first media index** in Drift synced with the server, **Pigeon** for type-safe calls into Kotlin/Swift instead of hand-written method channels, generated API client from the server's OpenAPI spec.
- **Lesson:** keep a local database as the source of truth for the UI and sync it in the background — see [[Offline-first and Sync]] and [[Push Notifications and Deep Links]] for background limits.

### Nextcloud Android — `nextcloud/android`
- **URL:** https://github.com/nextcloud/android
- **Licence:** GitHub detects GPL-2.0; the repo uses REUSE (`REUSE.toml`, `LICENSES/`) with per-file licence headers. Study only. **Activity:** 2026-11-28.
- **What to study:** long-running upload/download with WorkManager-style jobs, WebDAV client, account management, auto-upload of photos, document provider integration. Also has `CLAUDE.md`, `AGENTS.md` and `.claude/skills/` — another real example of agent briefings in a production repo.

### Nextcloud iOS — `nextcloud/ios`
- **URL:** https://github.com/nextcloud/ios
- **Licence:** GPL-3.0-or-later with an explicit App Store distribution exception (`COPYING.iOS`). Study only for closed apps. **Activity:** 2026-11-28.
- **What to study:** File Provider extension (files appear in the iOS Files app), share extension, background transfer sessions, E2E-encrypted folders.

---

## Security and privacy references

### Signal Android — `signalapp/Signal-Android`
- **URL:** https://github.com/signalapp/Signal-Android
- **Licence:** **AGPL-3.0.** Study only; Signal's name and logo are trademarks.
- **Activity:** 2026-11-23.
- **What to study** (top-level modules, checked): `app/` (the app), `core/`, `feature/` and `lib/` (modularised Gradle build), `build-logic/` (convention plugins), `reproducible-builds/` (instructions and tooling so anyone can verify the Play Store APK matches the source — a strong supply-chain practice), `baseline-profile/`, `benchmark/`, `microbenchmark/` (startup and scroll performance), `lintchecks/` (custom lint rules), `screener/`.
- **Security patterns to learn:** encrypted local database, screen-security flag to block screenshots in the app switcher, no analytics SDKs, careful notification content, registration lock. Map these to [[App Security Basics]] and [[Mobile and macOS Client Hardening]].

### Signal iOS — `signalapp/Signal-iOS`
- **URL:** https://github.com/signalapp/Signal-iOS
- **Licence:** **AGPL-3.0.** **Activity:** 2026-11-19.
- **What to study** (checked): `SignalServiceKit/` (networking, storage, crypto glue — shared with extensions), `SignalUI/` (shared UI), `SignalNSE/` (Notification Service Extension: decrypting push payloads on device so the server never sees content), `SignalShareExtension/`, `SignalTests/` and `SignalUITests/`, `BUILDING.md`, `SECURITY.md`.
- **Lesson:** split shared code into frameworks that both the app and its extensions can use; extensions have tight memory limits.

### libsignal — `signalapp/libsignal`
- **URL:** https://github.com/signalapp/libsignal (repo confirmed to exist 2026-11-28; licence and folders **not checked** — read before relying on it).
- **Use:** to understand the Signal Protocol (X3DH/PQXDH key agreement, Double Ratchet). Do **not** implement your own messaging crypto; use a vetted library. See [[Crypto Libraries - Don't Roll Your Own]].

---

## How an AI should use these repos

1. Match the **stack** first: Expo → Bluesky + Ignite + expo/examples; Flutter → compass_app + Immich + AppFlowy.
2. Open the **feature folder**, not the root: e.g. Bluesky `src/state/queries/` for "how do I cache API data", Immich `mobile/lib/repositories/` for "how do I wrap a local DB".
3. Check the **licence** before suggesting a copy. AGPL/GPL → describe the pattern and write fresh code.
4. **Pin versions** to the ones in the template you are using ([[Template - Expo Mobile App]], [[Template - Flutter App]]), not the ones in the reference repo — Bluesky runs ahead of the stable SDK others use.
5. Copy their **quality setup** (Maestro flows, Sentry, lint rules, reproducible builds) as much as their code. See [[Mobile Testing in Depth]] and [[Analytics Crash Reporting and Experiments]].

## Worked example

**Task:** a small Expo habit-tracker app: sign in, see today's habits, tick them off (also offline), and sync across the user's devices.

1. **Starter:** Ignite `boilerplate/app` (MIT) or the Obytes template for folder layout, navigation and MMKV storage. Or start from [[Template - Expo Mobile App]] and borrow only the parts that are missing.
2. **App structure at scale:** Bluesky `src/` as the reference for splitting `state/queries` (TanStack Query hooks), `screens/` and shared UI. Copy the pattern of one query hook per server resource. Do not copy the Bluesky brand.
3. **Offline and sync:** the phone stores habits and check-ins locally and queues check-ins made offline, then syncs them when the network returns. Immich `mobile/lib` shows how a big app handles background work, but it is AGPL, so read it and write your own ([[Offline-first and Sync]]).
4. **Security:** store the session token in secure storage, not plain MMKV. Signal's repos show how seriously key storage is treated (AGPL, read only); for the practical rules use [[Mobile and macOS Client Hardening]].
5. **Reminders and streaks:** schedule local notifications for reminders, and follow [[Habit and Streak Design]] so a missed day does not wipe out a long streak.
6. **Record:** MIT notices for Ignite or Obytes snippets in the app's licences screen.

---

## How to use these references (quality bar)

A reference repo is only useful if what an AI takes from it is current, legal and fits the target app. Before any pattern from this note goes into a build, check each line:

- [ ] **Repo health checked today**, not from memory: exists, not archived, not moved, last push within ~6 months for a framework you track (12 months is fine for a finished sample). Use the `repo_health.py` script in [[Reference Repos - Backends and APIs]] or open the repo page.
- [ ] **Licence read from the `LICENSE` file**, not only GitHub's badge. GitHub shows `NOASSERTION` for custom licences (isowords below is one) and for dual-licensed repos.
- [ ] **Same platform generation**: React Native New Architecture, Expo SDK, Jetpack Compose BOM, SwiftUI minimum iOS, Flutter major. A pattern from an older generation is a hint, not a template.
- [ ] **The pattern is named and cited** in the code comment or PR ("offline-first repository after Now in Android `core/data`, Apache-2.0, checked 2026-12-01").
- [ ] **The copied part is small and understood.** Copy a pattern (a module boundary, a sync worker shape, a theme token set), not a screen tree. If the AI cannot explain why the reference does it, it should not copy it.
- [ ] **Quality setup copied too**: lint rules, screenshot tests, baseline profiles, Maestro or Detox flows. These are what make big reference apps good.
- [ ] **Brand left behind**: names, icons, colours that identify the original product.

What great looks like: an app whose module layout, data layer and test setup can each be traced to one named, permissive reference, with every copied file carrying its notice, and with no API older than the project's minimum SDK.

## More references (added 2026-12-01)

All checked on 2026-12-01 via the GitHub API (licence, archived flag, last push) or, where the API was rate-limited, the repo page, commits feed and `LICENSE` file. Several of these repos now ship an `AGENTS.md` or `CLAUDE.md` file: read it first, it states the repo's own rules for AI contributors.

| Repo | Best for | Licence | Stack | Last push |
|---|---|---|---|---|
| `android/nowinandroid` | Google's reference for modern Android: modular Gradle, offline-first data, Compose | Apache-2.0 | Kotlin, Compose, Hilt, Room | 2026-12-01 |
| `android/compose-samples` | Six polished Compose apps (Jetsnack, Reply, Jetchat, JetNews, Jetcaster, JetLagged) | Apache-2.0 | Kotlin, Compose | 2026-11-30 |
| `Expensify/App` | Huge cross-platform React Native app (iOS, Android, web, desktop) with its own offline store, Onyx | MIT | React Native, TypeScript | 2026-12-01 |
| `mattermost/mattermost-mobile` | Chat client: WatermelonDB local DB, websocket sync, share extension | Apache-2.0 | React Native, TypeScript | 2026-12-01 |
| `rainbow-me/rainbow` | Highly animated, sleek wallet UI; Reanimated worklets, design system | **GPL-3.0** (read only) | React Native, TypeScript | 2026-12-01 |
| `pointfreeco/swift-composable-architecture` | The Composable Architecture (TCA) library and case studies | MIT | Swift, SwiftUI | 2026-11-05 |
| `pointfreeco/isowords` | Full shipped SwiftUI game built with TCA, plus its Swift server | **Custom educational licence** (see below) | Swift | 2026-11-05 |
| `thunderbird/thunderbird-android` | Long-lived email app (formerly K-9 Mail) mid-migration from legacy code to modules | Apache-2.0 | Kotlin | 2026-12-01 |

### Now in Android — `android/nowinandroid`

- **Folders:** `core/` (`data`, `database`, `datastore`, `network`, `designsystem`, `ui`, `domain`, `model`, `navigation`, `notifications`, `screenshot-testing`, `testing`), `feature/` (`foryou`, `interests`, `bookmarks`, `search`, `settings`, `topic`), `sync/`, `build-logic/`, `benchmarks/`, `lint/`, `app-nia-catalog/` (design-system catalogue app). Read on 2026-12-01.
- **Learn:** the offline-first repository (Room is the source of truth, network fills it, UI observes a `Flow`); WorkManager sync in `sync/`; Gradle convention plugins in `build-logic/` so 20+ modules share one config; baseline profiles in `benchmarks/`; screenshot tests; a design-system module with its own catalogue app.
- **Why it matters:** this is the closest thing to an official "how Google wants an Android app built" and it is Apache-2.0, so copying with notice is allowed.
- **Watch for:** it deliberately over-modularises to demonstrate the pattern. A small app needs `app`, `core/data`, `core/designsystem` and one or two features, not 25 modules.

### Compose samples — `android/compose-samples`

- **Learn:** Jetsnack for custom design systems and animation; Reply for adaptive layouts (phone, foldable, tablet with list-detail); Jetchat for a chat screen with keyboard and insets handled; JetLagged for custom layouts and graphics.
- **Use as a sleek-UI reference:** these are the official examples of Material 3 theming done well. See [[Sleek Mobile App UI References]].

### Expensify — `Expensify/App`

- **Folders:** `src/` (`components`, `hooks`, `libs`, `pages`, `selectors`, `styles`, `languages`), `ONYXKEYS.ts`, `ROUTES.ts`, `SCREENS.ts`, `NAVIGATORS.ts`; `contributingGuides/`, `patches/`, `tests/`.
- **Learn:** one codebase across four platforms; every key the offline store uses is declared in one file (`ONYXKEYS.ts`); every route in one file; optimistic updates with server reconciliation; a public contributor process with very detailed guides.
- **Watch for:** Onyx is Expensify's own library — learn the "declare all storage keys centrally" idea even if you use TanStack Query and MMKV instead.

### Mattermost mobile — `mattermost/mattermost-mobile`

- **Folders:** `app/` (`actions`, `client`, `database`, `queries`, `managers`, `screens`, `store`, `i18n`), `share_extension/`, `detox/`.
- **Learn:** WatermelonDB as a reactive local DB for thousands of messages; websocket reconnect and catch-up; a share extension; Detox end-to-end tests. A good model for any chat-heavy companion app, including a Discord-bot dashboard.

### Rainbow — `rainbow-me/rainbow` (read only)

- **Licence:** GPL-3.0, so study only.
- **Learn by reading:** the animation craft. `src/design-system/`, `src/worklets/`, `src/react-native-animated-charts/` show how a top-tier React Native UI keeps 60/120 fps with Reanimated worklets running on the UI thread.
- **Never:** copy components, the wallet logic or the brand into a closed app.

### The Composable Architecture and isowords

- `swift-composable-architecture` (MIT) is the library plus `Examples/` case studies (navigation, effects, testing). Copy freely with notice.
- `isowords` is a real shipped game whose `Sources/` holds about 90 small modules (`AppFeature`, `GameCore`, `LeaderboardFeature`, `ComposableStoreKit`, `ComposableGameCenter`, `ApiClient`, `DatabaseLive`, plus a Swift `server`). **Licence trap:** its `LICENSE.md` is a custom licence that allows educational use and using *less than the entirety* in a commercial project that does not replicate or compete with it, and forbids shipping the whole thing or replicas through an app store. GitHub reports it as `NOASSERTION`. Treat it as "read and borrow small ideas", not as MIT.

### Thunderbird for Android — `thunderbird/thunderbird-android`

- **Folders:** `app-k9mail/`, `app-thunderbird/` (two branded apps from one codebase), `core/`, `feature/`, `legacy/`, `backend/`, `quality/`.
- **Learn:** how a 15-year-old app is moved, module by module, from a `legacy/` tree into a modern `core/` + `feature/` layout while still shipping. Useful for any "rewrite without stopping releases" plan.

### Sleek mobile UI codebases to study

| Want | Look at | Licence |
|---|---|---|
| Fluid motion, gestures, charts in React Native | Rainbow `src/worklets`, `src/design-system` | GPL-3.0 (read only) |
| A big app's design tokens done in React Native | Bluesky `src/alf/`, Expensify `src/styles/` | MIT |
| Material 3 theming and adaptive layouts | compose-samples `Jetsnack`, `Reply` | Apache-2.0 |
| Polished SwiftUI game UI and haptics | isowords `Sources/` (`HapticsCore`, `CubePreview`, `Styleguide`) | Custom (read only for whole-app copying) |
| Flutter custom UI | flutter/samples `compass_app`, AppFlowy `frontend/` | BSD-3 / AGPL-3.0 |

## Common AI mistakes when copying from reference code

| Mistake | Why it happens | Fix |
|---|---|---|
| Pasting a GPL/AGPL file (Rainbow, Signal, Immich) into a paid app | The badge is not checked, or "it's open source" is read as "free to use" | Read `LICENSE`; for copyleft, write fresh code from the described pattern |
| Treating `NOASSERTION` as "no licence" or as MIT | GitHub cannot classify custom or dual licences | Open the file. isowords, Medusa and others need a human read |
| Storing tokens in AsyncStorage or MMKV | Old tutorials and sample apps did it | Use `expo-secure-store`, Android Keystore-backed storage or the iOS Keychain |
| Using old Android APIs (`AsyncTask`, `startActivityForResult`, `onBackPressed`) | Training data from pre-2022 apps | `kotlinx.coroutines`, Activity Result API, `OnBackPressedDispatcher` / predictive back |
| Flutter `WillPopScope`, `RaisedButton`, `FlatButton` | Removed or deprecated widgets in old samples | `PopScope`, `ElevatedButton`, `TextButton` |
| SwiftUI `ObservableObject` + `@Published` in new iOS 17+ code | Older SwiftUI examples | The `@Observable` macro when the minimum target allows it |
| `react-native link`, manual native linking, the old bridge | Pre-autolinking guides | Autolinking, Expo config plugins and the New Architecture |
| Copying versions from the reference `package.json` | The reference tracks bleeding-edge SDKs with `patches/` | `npx expo install` and the template's pinned versions |
| Copying a 25-module layout into a 3-screen app | The reference over-modularises to teach | Start with 2–4 modules and split when build times or ownership demand it |
| Ignoring the repo's `AGENTS.md` / `CLAUDE.md` | Agents read code before docs | Read them first: they list the repo's own conventions and traps |

## Code: fail CI when a copyleft dependency sneaks in

Not run — check before use. For an Expo or React Native app; `license-checker-rseidelsohn` was version 5.0.1 on npm on 2026-12-01.

```jsonc
// package.json (scripts section)
{
  "scripts": {
    "licences:check": "license-checker-rseidelsohn --production --excludePrivatePackages --failOn \"GPL-2.0;GPL-3.0;AGPL-3.0;LGPL-3.0;SSPL-1.0\"",
    "licences:notices": "license-checker-rseidelsohn --production --excludePrivatePackages --plainVertical --out THIRD_PARTY_NOTICES.txt"
  }
}
```

Run `licences:check` in CI and `licences:notices` before each release, then show `THIRD_PARTY_NOTICES.txt` on an "Open-source licences" screen. LGPL is listed because static bundling in a mobile app makes its relinking duty hard to meet; remove it from the list only after reading the specific licence. Flutter apps get a licence page for free with `showLicensePage(context: context)`; Android apps can use the `com.google.android.gms.oss-licenses-plugin` Gradle plugin.

## Second worked example: a moderation companion app for a Discord bot

**Task:** a phone app for server moderators of a self-built Discord bot: a live feed of flagged messages, one-tap actions (warn, timeout, dismiss), and push alerts. The bot and its API already exist ([[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]).

1. **Stack:** Expo with TypeScript, because the bot dashboard is already web TypeScript. Start from [[Template - Expo Mobile App]].
2. **Feed and local cache:** Mattermost mobile shows a reactive local DB for a long message list with websocket catch-up (Apache-2.0, copying allowed with notice). For a smaller app, TanStack Query with persisted cache, following Bluesky `src/state/queries`, is enough.
3. **List performance:** `@shopify/flash-list` (2.3.3 on 2026-12-01) for the feed.
4. **Optimistic actions:** follow Expensify's idea — the row shows "timed out" instantly, the request is queued, and a failed request rolls the row back with a visible error.
5. **Auth:** Discord OAuth2 in the browser (`expo-auth-session`), the API session token in `expo-secure-store`. Never put the bot token in the app — the app talks only to the bot's own API ([[Discord Bot Security, Permissions and Abuse Prevention]]).
6. **Push:** the bot's API sends a push when a high-severity flag arrives; deep link straight to that item ([[Push Notifications and Deep Links]]).
7. **Quality bar:** licence gate in CI, Maestro flow for "open flag → timeout → undo", a notices screen listing Mattermost-derived files.

## Pitfalls

- **Pasting AGPL code from Immich, AppFlowy or Signal into a paid app** → licence breach. Rewrite from the idea.
- **Following `expo/router` repo links** → archived; use `expo/expo/packages/expo-router` and the docs.
- **Copying Bluesky's SDK versions into a new project** → it tracks very new Expo/RN releases with patches (`patches/`). Use `create-expo-app` defaults and `npx expo install`.
- **Copying Ignite tutorials that mention MobX-State-Tree** → the current boilerplate uses context; follow the current docs.
- **Treating sample apps as production-ready** → flutter/samples and expo/examples skip error handling, analytics, accessibility and i18n on purpose.
- **Reusing brand assets** (Bluesky butterfly, Signal blue bubble icon, Immich logo) → trademark problems regardless of code licence.
- **Copying security features without the threat model** → read [[Security Mistakes, Incidents and Threat Model]] first; Signal's choices fit a messaging app, not every app.
- **Background work assumptions** → Immich and Nextcloud show how different iOS and Android background limits are; test on real devices.

## FAQ

**Expo or Flutter for a companion app?**
Both have strong references here. Expo suits a TypeScript web dev; Flutter suits a single codebase with heavy custom UI. Decide with [[Mobile Frameworks]], then use the matching repos.

**Can I copy Bluesky's code?**
Yes, the code is MIT. The name, logo and brand are not covered.

**Can I learn background upload from Immich?**
Yes, by reading. Immich is AGPL-3.0, so do not paste its code into a closed paid app.

**Where is Expo Router now?**
In `expo/expo` under `packages/expo-router`. The old `expo/router` repo was archived on 2025-03-17.

**Which Flutter sample shows good architecture?**
`flutter/samples/compass_app`: MVVM with repositories, BSD-3 licensed.

**Is Signal's code usable for an app's encryption?**
Not in a closed app: Signal and libsignal are AGPL. Use them to learn the design, and ship a permissive library (see [[Reference Repos - Security and Password Apps]]).

**What is the best native Android reference?**
`android/nowinandroid` (Apache-2.0): offline-first data, modules, Compose, baseline profiles. Scale its 25 modules down for a small app.

**Is isowords open source?**
Source-available under a custom educational licence. Small parts may go into a commercial project that does not replicate it; the whole app may not be shipped. Not the same as MIT.

**Which repo shows a sleek, animated React Native UI?**
Rainbow, but it is GPL-3.0, so read only. For copyable code use Bluesky (MIT) and Expensify (MIT).

**Should an AI read `AGENTS.md` in a reference repo?**
Yes. Now in Android, Expensify, Mattermost, Rainbow and Thunderbird all had one on 2026-12-01; they state the repo's conventions.

**How old can a mobile reference be?**
Not very. Expo SDKs and React Native change every few months, so check the repo's SDK version against yours before copying.

## Unverified / changes fast

- Activity dates and dependency versions were read on 2026-11-28 and change weekly.
- Ignite's exact change away from MobX-State-Tree (version and date) — inferred from the current folder layout.
- Obytes template's current router and state choices.
- libsignal structure (licence confirmed AGPL-3.0 on 2026-12-01).
- Exact module counts and folder names in the 2026-12-01 additions change with each refactor; re-list before citing.
- Whether `vercel`-style repo moves happen to any repo here (cmdk, next-forge and Lively all moved owners by 2026-12) — re-check owners before linking.
- Nextcloud Android's precise licence (GitHub shows GPL-2.0; the repo uses REUSE per-file headers).
- `appflowy_editor` package licence (separate repo).
- Whether Bluesky will move from React Navigation to Expo Router.

## Sources

Checked 2026-11-28 by loading each GitHub repo page (licence detection, archive banner), its commits feed (latest commit date), folder listings, and the licence or manifest files named:
- https://github.com/expo/examples — MIT; full example folder list.
- https://github.com/expo/expo — MIT; `apps/` list incl. `router-e2e`, `router-tester`, `native-component-list`; `templates/`.
- https://github.com/expo/router — archived 2025-03-17, description says it moved to expo/expo.
- https://github.com/infinitered/ignite — `LICENSE` MIT; `boilerplate/app` folder list; `boilerplate/package.json` versions.
- https://github.com/obytes/react-native-template-obytes — MIT.
- https://github.com/flutter/samples — `LICENSE` BSD-3-Clause; sample list; `compass_app/app/lib` folders and `pubspec.yaml`.
- https://github.com/bluesky-social/social-app — MIT; README (React Native + atproto, Go in `bskyweb/`); `src/` and `src/state/` folder lists; `package.json` versions.
- https://github.com/immich-app/immich — AGPL-3.0; `mobile/lib` folders; `mobile/pubspec.yaml` dependencies.
- https://github.com/AppFlowy-IO/AppFlowy — AGPL-3.0; `frontend/` folders; `appflowy_flutter/pubspec.yaml` dependencies.
- https://github.com/signalapp/Signal-Android — AGPL-3.0; module list. https://github.com/signalapp/Signal-iOS — AGPL-3.0; target list.
- https://github.com/signalapp/libsignal — existence only.
- https://github.com/nextcloud/android — GPL-2.0 (GitHub detection), REUSE files. https://github.com/nextcloud/ios — `COPYING.iOS` App Store exception to GPL-3.0-or-later.

Added 2026-12-01 (GitHub API: licence, archived, last push; folder lists read from repo pages; `LICENSE` files read where named):
- https://github.com/android/nowinandroid — Apache-2.0; `core/`, `feature/`, root folders incl. `AGENTS.md`.
- https://github.com/android/compose-samples — Apache-2.0; sample list.
- https://github.com/Expensify/App — MIT; `src/` and root files (`ONYXKEYS.ts`, `AGENTS.md`, `CLAUDE.md`).
- https://github.com/mattermost/mattermost-mobile — Apache-2.0; `app/` folders.
- https://github.com/rainbow-me/rainbow — GPL-3.0; `src/` folders.
- https://github.com/pointfreeco/swift-composable-architecture — MIT. https://github.com/pointfreeco/isowords — custom licence (`LICENSE.md` read in full); `Sources/` list.
- https://github.com/thunderbird/thunderbird-android — Apache-2.0; root module list.
- https://github.com/signalapp/libsignal — `LICENSE` AGPL-3.0.
- https://www.npmjs.com/package/license-checker-rseidelsohn — version 5.0.1; https://www.npmjs.com/package/@shopify/flash-list — 2.3.3 (registry, 2026-12-01).

## Related

- [[Mobile Frameworks]] · [[Choosing an App Stack]]
- [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]]
- [[Template - Expo Mobile App]] · [[Template - Flutter App]]
- [[Offline-first and Sync]] · [[Push Notifications and Deep Links]] · [[Backend Services and Auth]]
- [[App Security Basics]] · [[Mobile and macOS Client Hardening]] · [[Crypto Libraries - Don't Roll Your Own]]
- [[Mobile Testing in Depth]] · [[Analytics Crash Reporting and Experiments]]
- [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Mobile App UI References]] · [[Sleek Mobile App UI References]]
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] · [[App Development MOC]]
- [[Reference Repos - Websites and Web Apps]] · [[Reference Repos - Roblox and Luau]] · [[Reference Repos - Godot, Unity and Indie Games]]
