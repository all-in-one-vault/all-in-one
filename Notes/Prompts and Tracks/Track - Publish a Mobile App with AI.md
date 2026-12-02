---
created: 2026-12-02
updated: 2026-12-02
tags: [track, mobile, expo, flutter, app-store, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "A phase-by-phase track for building and publishing a small iOS and Android app with an AI coding agent: seven phases from setup to store submission, each with a copy-paste session prompt, a realistic agent time estimate, the human-only steps (developer accounts, real-device testing, store listings, privacy forms, submission), a check gate and stuck tips; about 1–2 weeks including store review."
use-when: ["building a mobile app with Claude Code, Cursor or Copilot", "you want one agent session per phase with proof before moving on", "you need to know which App Store and Google Play steps only a human can do"]
stack: [expo, react-native, typescript, flutter, dart, eas]
level: beginner
verified: 2026-12-02
---

# Track — Publish a Mobile App with AI

> [!summary] TL;DR
> - **Realistic total:** about **1–2 weeks including store review** (7 phases, roughly 12–18 hours of agent work and 6–10 hours of yours; account approval and review can add days).
> - **Who:** builders who want a small app in both stores and will test on real phones while the agent writes the code.
> - **Stack:** Expo (React Native) + TypeScript + EAS Build/Submit, from `Starters/expo-mobile-app` / [[Template - Expo Mobile App]]. **Alternative:** Flutter from `Starters/flutter-app` / [[Template - Flutter App]]. Both starters have a `SETUP.md`: run the scaffold, then copy the files over.
> - **Open developer accounts before phase 1**; get a store test build out by phase 6 so review surprises come early.
> - Before phase 1, connect the vault's MCP tools with [[AI Tools Setup]].

> [!info] A helping hand, not a script
> This track is one good route, not the only one. Skip, merge, reorder or change phases to fit the project; the session prompts are starting points to edit, not rules. The agent should still use its own judgement, read whatever other notes the work needs (search the vault or [[AI Index]]), and say when a different approach is better.

## Use this note when
- You want a phone app built by an agent in checkable steps. Companion to a desktop app? Also read [[Mobile Companion Apps Build Guide]].
- For the reference reading path, see the Mobile section of [[AI Reference Guide]].

## Who it's for and prerequisites
- **For:** web developers moving to mobile; beginners with a focused app (tracker, tool, companion, habit app).
- **AI tool:** Claude Code, Cursor or Copilot agent mode with the vault's MCP tools ([[AI Tools Setup]]).
- **Installed:** Node LTS (or the Flutter SDK), Git, the Expo Go app or a development build on your phone. EAS builds iOS in the cloud; local iOS builds need a Mac.
- **Accounts:** Apple Developer Program (yearly fee) and Google Play Console (one-off fee), an Expo account; payout tax forms per [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]].
- **Devices:** at least one real phone; ideally a small iPhone and a small Android.

## Stack and alternatives

| Part | Assumed | Alternatives |
|---|---|---|
| Framework | Expo + TypeScript (`Starters/expo-mobile-app`) | Flutter (`Starters/flutter-app`), native ([[Kotlin and Swift for Companion Apps]]) |
| Local data | SQLite / key-value storage | Sync backend ([[Offline-first and Sync]]) |
| Money | Store in-app purchases ([[In-app Purchases and Subscriptions]]) | Free, or ads ([[Mobile Ad Monetisation]]) |
| Builds | EAS Build and Submit | Local builds or CI ([[Shipping to the App Stores]]) |

> [!tip] How to run a phase
> 1. **One phase per agent session**; start fresh each time.
> 2. **Paste the phase prompt first**, approve the plan, then let it build.
> 3. **Require the proof** (expo-doctor, tsc, lint, tests, screenshots from a device or simulator).
> 4. **Do the "You do this" steps** yourself, especially real-device checks.
> 5. **Tick the gate**; fails get fixed in the same session.
> 6. **Commit after each phase.**

Placeholders: `<vault path>`, `<project name>`, `<one-sentence idea>`, `<audience>`.

---

## Phase 1 — Setup and plan
**Goal:** the app running on your phone with navigation skeleton, plus an approved spec and plan.
**Time:** ~1–1.5 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Apply for the Apple and Google developer accounts (approval can take days).
> - Copy `Starters/expo-mobile-app` out of the vault and follow its `SETUP.md` scaffold step, or let the agent do it while you watch.
> - Install the development build or Expo Go on your phone and scan the QR code.

```text
Project: <project name>, a mobile app with Expo. Idea: <one-sentence idea>. Audience: <audience>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Use the all-in-one-vault MCP tools (get_reading_path, get_note, search_notes) if connected; otherwise open the files. Read frontmatter and TL;DR first. Project notes go in this repo's CLAUDE.md and docs/. No API keys in the app bundle.

Read: "AI Reference Guide" (Mobile path), "Choosing an App Stack", "Mobile App Build Walkthrough with Expo", "Mobile Layout and Navigation", "One-Page Spec Template", "MVP Scoping and Estimation".
Start from: Starters/expo-mobile-app (follow its SETUP.md; see "Template - Expo Mobile App"). Create CLAUDE.md from the Expo section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Build: docs/spec.md (3–5 v1 features, screen list, permissions needed and when, "not in v1"); docs/plan.md for phases 2–7 of "Track - Publish a Mobile App with AI"; navigation with placeholder screens; dev and prod variants with different bundle ids.
Proof before stopping: `npx expo-doctor`, `tsc --noEmit`, lint and Jest output; a screenshot of the app on a simulator or my description of what I should see on my phone.
```

**Check gate**
- [ ] App runs on a real phone; back gesture works
- [ ] expo-doctor clean; tsc, lint and tests pass
- [ ] Dev and prod variants install side by side
- [ ] Spec lists each permission and the moment it is asked
- [ ] Committed

**If the agent gets stuck:** setup errors → [[Errors and Fixes - TypeScript, Node and Web Builds]], [[Mobile App Build Walkthrough with Expo]].

---

## Phase 2 — Look and main screen
**Goal:** design tokens, light and dark themes, and the main screen working with real data shapes.
**Time:** ~2–3 h of agent work + ~30 min of yours.

> [!todo] You do this
> - Check the main screen on your phone in light and dark mode and with the largest system font.

```text
Phase 2 of "Track - Publish a Mobile App with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Sleek Mobile App UI References", "Mobile App UI References", "Platform Design Languages", "Design Tokens Starter Kit - CSS, Tailwind and XAML", "Component State Matrix". Use prompts A1–A3 from "Prompt Library - Build, Review and Fix Prompts".

Build: tokens for colour, type and spacing with light and dark themes; the main screen with loading skeleton, empty, error-with-retry and pull-to-refresh.
Constraints: safe areas respected; touch targets at least 44x44 pt / 48x48 dp; no hard-coded colours outside tokens.
Proof before stopping: tests; screenshots (simulator) of each state in light and dark.
```

**Check gate**
- [ ] Safe areas respected on notch and gesture-bar phones
- [ ] Skeleton, empty, error-with-retry and pull-to-refresh on lists
- [ ] Light and dark both look finished
- [ ] Committed

**If the agent gets stuck:** layout off on Android → [[Mobile Layout and Navigation]].

---

## Phase 3 — Features and data
**Goal:** every v1 feature working, data saved locally (or synced), onboarding in place.
**Time:** ~3–5 h of agent work + ~1 h of yours.

> [!todo] You do this
> - If the app needs a backend: create the backend project and put its keys into server-side secrets, not the app.
> - Give the app to one other person without explaining it; note where they get stuck.

```text
Phase 3 of "Track - Publish a Mobile App with AI" for <project name>. Read docs/spec.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Offline-first and Sync", "Mobile Forms, Keyboard Handling and Autofill", "Onboarding and First-Run Experience Design", "Retention Onboarding and Push"; if there are accounts, "Backend Services and Auth" and "Choosing a Backend as a Solo Dev".

Build: each remaining v1 feature as its own slice (plan, build, test); local storage that survives restart; first-run flow to the first useful result in under a minute.
Constraints: tokens only in expo-secure-store; protected routes unreachable by deep link when signed out; sign-out clears caches and secure store; mutations optimistic with rollback.
Proof before stopping: test output per feature; screenshots of each new screen; a restart test description.
```

**Check gate**
- [ ] Every v1 feature works on both platforms
- [ ] Data survives app restart
- [ ] Keyboard never covers the focused input; "Next" moves between fields
- [ ] No secrets in the bundle or `app.config.ts` extra
- [ ] Committed

**If the agent gets stuck:** keyboard issues → [[Mobile Forms, Keyboard Handling and Autofill]]. Sync conflicts → [[Offline-first and Sync]].

---

## Phase 4 — Platform features
**Goal:** notifications, deep links and purchases (only what v1 needs).
**Time:** ~2–3 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Create in-app products in App Store Connect and Google Play Console; set up sandbox / licence testers.
> - Test notifications and purchases **on a real device** (they do not fully work in simulators).

```text
Phase 4 of "Track - Publish a Mobile App with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Push Notifications and Deep Links", "In-app Purchases and Subscriptions", "Store Fees and Alternative Distribution 2026", "Dark Patterns and the Law - Regulation Tracker".

Build: notifications (permission asked in context, tap opens the right screen, in-app off switch); deep links; purchases with restore purchases and a fair paywall.
Constraints: no permission prompts on first launch; restore purchases visible; no fake urgency.
Proof before stopping: tests for entitlement logic; the exact device test steps for me; a screenshot of the paywall.
```

**Check gate**
- [ ] Notification permission asked in context; tap opens the right screen
- [ ] Sandbox purchase unlocks the feature; restore works
- [ ] Paywall shows price and terms clearly
- [ ] Committed

**If the agent gets stuck:** notifications not arriving → [[Push Notifications and Deep Links]]. Purchases not restoring → [[In-app Purchases and Subscriptions]].

---

## Phase 5 — Polish, accessibility, performance
**Goal:** feels native, accessible and smooth on a mid-range phone.
**Time:** ~2–3 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Turn on VoiceOver and TalkBack and use the main flow.
> - Scroll the longest list on the oldest phone you can borrow.

```text
Phase 5 of "Track - Publish a Mobile App with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Premium UI Polish Pass - Checklist per Platform" (universal 12 and Mobile list), "Mobile Accessibility and Localisation for Expo and Flutter", "Performance and App Size", "UI Sound Design and Haptic Feedback", "Analytics Crash Reporting and Experiments". Run prompts B3, B4 and B5 from "Prompt Library - Build, Review and Fix Prompts".

Build: fixes from the three passes; crash reporting; a few key analytics events that match what the privacy labels will declare.
Proof before stopping: Mobile polish and accessibility tables as pass/fail; cold start time and app size before and after; a test crash visible in the crash reporter.
```

**Check gate** (Mobile polish list and template What great looks like)
- [ ] Font scale to 200% does not truncate key text
- [ ] VoiceOver and TalkBack read every control
- [ ] 60 fps scrolling on a mid-range Android; images sized and cached
- [ ] Splash to first screen without a white flash; icon and splash fine in dark mode
- [ ] Haptics only on meaningful confirmations
- [ ] Committed

**If the agent gets stuck:** jank → [[Performance and App Size]]. Screen reader labels → [[Mobile Accessibility and Localisation for Expo and Flutter]].

---

## Phase 6 — Tests, security and store test builds
**Goal:** tested build in TestFlight and Google Play internal testing.
**Time:** ~2 h of agent work + ~1.5 h of yours.

> [!todo] You do this
> - Log in to EAS and the stores; approve the first submission; add testers.
> - Install from TestFlight and the Play internal track on real phones.
> - Check whether your Google Play account needs a closed test period before production (see [[Shipping to the App Stores]]).

```text
Phase 6 of "Track - Publish a Mobile App with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Mobile Testing in Depth", "App Security Basics", "Shipping to the App Stores", "Definition of Done Checklists per App Type" (section 8, Mobile app). Run prompts D1 (tests) and B2 (security) from "Prompt Library - Build, Review and Fix Prompts".

Build: unit tests for logic and one end-to-end happy path (Maestro or Detox); security fixes; eas.json profiles; version and build numbers; CI running tsc, lint, tests and EAS builds.
Proof before stopping: test and CI output; security table; the eas build and eas submit commands I need to run, numbered; the Mobile DoD as pass/fail.
```

**Check gate**
- [ ] CI green; e2e happy path passes
- [ ] No secrets in the bundle; tokens in secure storage
- [ ] In-app account deletion if accounts exist
- [ ] Testers install from both store test channels
- [ ] Committed

**If the agent gets stuck:** build failures → [[Shipping to the App Stores]], [[Errors and Fixes - TypeScript, Node and Web Builds]].

---

## Phase 7 — Listing and submission
**Goal:** both builds submitted with complete listings and accurate privacy declarations.
**Time:** ~1–1.5 h of agent work + ~2 h of yours.

> [!todo] You do this
> - Fill Apple's privacy details and Google's Data safety form; publish the privacy policy URL.
> - Upload screenshots, icon and text; set age rating, price and countries.
> - Submit for review with review notes and a demo account if login is needed; release when approved.

```text
Phase 7 of "Track - Publish a Mobile App with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "App Store Optimisation", "Mockup, Screenshot and Trailer Tools", "GDPR and Data Protection for Small Apps", "Release Readiness Checklist - Any App" (core and Mobile add-on). Use prompts A1, B1, C2 and C3 from "Prompt Library - Launch, Grow and Sell Prompts".

Build: listing text for both stores; screenshot captions; a table of every SDK and the data it collects (to fill the privacy forms); privacy policy draft; review notes; launch plan; support macros; changelog; Release Readiness as pass/fail.
Constraints: declarations must match what the app and its SDKs collect; mark store limits [CHECK].
Proof before stopping: the filled checklist and the SDK data table; drafts in docs/.
```

**Check gate (final launch checklist)**
- [ ] Release Readiness core list and Mobile add-on pass; Mobile release-level DoD passes
- [ ] Privacy labels and Data safety match the SDK table
- [ ] Privacy policy URL live
- [ ] Purchases and restore tested; review notes include a demo account if needed
- [ ] Screenshots for required sizes; listing complete
- [ ] Both builds in review or live

**If the agent gets stuck:** rejection → [[Shipping to the App Stores]], [[Platform Risk - Surviving API, Policy and Store Changes]].

---

## Doing it without an AI?
Follow the same seven phases, using each phase prompt as a task list and producing the same proof before each gate. Expect 4–6 weeks part-time.

## Matching kickoff prompt
Phase 1's prompt is the short form. The full one is **"6. Mobile app (Expo or Flutter)"** in [[Prompt Library - Kickoff Prompts per Project Type]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Opening developer accounts late | Before phase 1. |
| Testing only in simulators | Notifications, purchases and performance need real devices. |
| Permissions on first launch | Ask at the moment of use, with a reason. |
| Privacy forms that miss an SDK | Build the SDK table in phase 7 first. |
| No restore purchases | Required on iOS for non-consumables and subscriptions. |

## Unverified / changes fast
- Store fees, account prices, Google's testing requirements and privacy form fields change; check [[Shipping to the App Stores]] and [[Store Fees and Alternative Distribution 2026]].

## Sources
- Vault notes linked above and `Starters/expo-mobile-app`, `Starters/flutter-app` (read 2026-12-02).

## Related
- [[Prompts and Tracks MOC]] · [[Prompt Library - Kickoff Prompts per Project Type]]
- [[App Development MOC]] · [[Starters Index]] · [[Reference Repos - Mobile Apps]]
