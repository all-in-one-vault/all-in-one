---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [definition-of-done, checklist, release, quality, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: checklist
summary: "Copy-paste Definition of Done checklists at three levels (task, feature, release) for ten app types (desktop utility, web app, API, browser extension, bot, Roblox game, indie game, mobile app, CLI, editor plugin) plus an AI-feature add-on and a UI polish lens, covering functional, quality, security, accessibility, performance, packaging, docs and release, with how to make an AI agent check them."
use-when: ["deciding whether an AI-built task or feature is really finished", "preparing a release of a desktop app, website, API, extension, bot, Roblox game, indie game or mobile app", "writing the definition of done section of CLAUDE.md or a task brief", "building a /done-check skill or Stop hook gate"]
stack: [csharp, dotnet, wpf, winui, typescript, nextjs, astro, aspnetcore, chrome-extension, discord, luau, roblox, godot, unity, expo]
level: intermediate
---

# Definition of Done Checklists per App Type

> [!summary] TL;DR
> - "Done" has **three levels**: **task** (one slice: tests, lint, diff reviewed), **feature** (the user-facing thing works end to end, all states, docs), **release** (signed, packaged, store-ready, rollback plan). Don't let an agent call a task "release-ready".
> - Every level has the same eight lenses: **functional, quality, security, accessibility, performance, packaging, docs, release**. Skip a lens on purpose, never by accident.
> - The universal task DoD (below) goes in every `CLAUDE.md`. The per-app feature and release lists go in a `/done-check` skill or your release checklist.
> - Agents can verify the automatable lines (build, tests, lint, scans, sizes, Lighthouse). **You** verify feel, visuals on real hardware, store listings and anything irreversible.
> - Ask for evidence per line ("output pasted", "screenshot", "measured value"), not ticks.

## Use this note when

- An agent says "done" and you need a yardstick.
- You're about to ship and want a list that matches the app type.
- You're writing the "Definition of done" block for [[CLAUDE.md and AGENTS.md Templates per Project Type]] or a brief from [[AI Task Brief and Acceptance Criteria Templates]].
- **Read instead:** [[Desktop App Release Checklist]] for the full Windows release procedure; [[Shipping to the App Stores]] for store submission steps; [[Publishing Indie Games]] for Steam/itch; [[Monetisation Policy, Safety and Age Rules]] for Roblox policy detail; [[Finishing, Shipping and Killing Projects]] for deciding whether to ship at all.

## The three levels

| Level | Scope | Who checks | Evidence |
|---|---|---|---|
| **Task** | One slice / one PR | Agent runs, you review | Command output, `git diff --stat`, test names |
| **Feature** | A user-visible capability across slices | You, with agent help | Screenshots per state, manual run notes, docs updated |
| **Release** | A version shipped to users | You (agent prepares) | Signed artefacts, hashes, store pages, changelog, rollback plan |

## Universal task DoD (paste into every CLAUDE.md)

```markdown
## Definition of done (every task)
- [ ] Acceptance criteria for this task met; each has a test or an exact manual check
- [ ] New tests seen failing first, then passing
- [ ] Build, lint/format and fast tests pass — commands and last lines of output pasted
- [ ] No tests deleted, skipped or loosened; no new warning suppressions
- [ ] `git diff --stat` shows only files the task named; no unrelated reformatting
- [ ] No new dependencies (or approved: name, version, licence, reason)
- [ ] No secrets, tokens or personal data in code, tests, logs or fixtures
- [ ] Errors handled (no empty catch); cancellation passed through for I/O
- [ ] CHANGELOG "Unreleased" line for user-visible changes
- [ ] "Not verified" list given (what I must check by hand)
```

The review behind several of these lines: [[Reviewing AI-Generated Code Checklist]].

## 1. Desktop utility (WPF / WinUI / tray tool)

Context: [[Desktop App Release Checklist]], [[Packaging and Installers]], [[Code Signing and SmartScreen]], [[Auto-Update Options]], [[Accessibility for Desktop Apps]].

```markdown
## DoD — desktop utility: feature
Functional
- [ ] Feature works from tray, main window and hotkey (whichever apply)
- [ ] Every setting the feature changes is restored on exit, crash and uninstall (undo log)
- [ ] Settings persist across restart; old settings files migrate (schemaVersion bumped)
- [ ] Single instance respected; second launch focuses the first
Quality
- [ ] Unit tests for logic in Core; view models tested where they hold logic
- [ ] No UI-thread blocking (> 100 ms) during the feature (checked with logging or a profiler)
- [ ] Works after sleep/resume and monitor plug/unplug (if display-related)
Security
- [ ] No admin rights needed (or documented why)
- [ ] No secrets on disk in plain text; credentials in Credential Manager / DPAPI
- [ ] Gaming tools: no injection, memory reads, kernel drivers or low-level hooks
Accessibility
- [ ] Keyboard path to every control; visible focus; AutomationProperties.Name set
- [ ] Works at 100%, 150%, 200% DPI and with text scaling; high contrast readable
Performance
- [ ] Idle CPU < 1%; memory steady over 30 minutes; startup to tray < 2 s warm
Docs
- [ ] Help text / tooltip for new options; CHANGELOG entry

## DoD — desktop utility: release
Packaging
- [ ] `dotnet publish -c Release -r win-x64` (and arm64 if supported) from a clean checkout
- [ ] Every exe/dll signed and timestamped; signature verified on a clean machine
- [ ] Installer/MSIX installs, upgrades from the previous version, and uninstalls cleanly (no leftovers except user data you documented)
- [ ] Auto-update tested from N-1 to N; update package signed; rollback path known
- [ ] VirusTotal / Defender scan of the installer; false positives reported if any
Release
- [ ] Version bumped (SemVer) in one place; tag matches
- [ ] Release notes written for users; SHA-256 hashes published
- [ ] Tested on Windows 10 22H2 and Windows 11 current, clean VM
- [ ] Crash reporting / logs reachable; support email in About
- [ ] Licence check works offline and with a revoked key (if paid)
```

## 2. Web app (Next.js / SvelteKit / SaaS dashboard)

Context: [[End-to-End Web Testing with Playwright]], [[Web Security - OWASP Top 10 2025, CSP and Headers]], [[Web Accessibility WCAG 2.2 AA]], [[Web Performance and Core Web Vitals]], [[Hosting and Deploying Websites]].

```markdown
## DoD — web app: feature
Functional
- [ ] Happy path, empty state, loading state, error state, and no-permission state all built
- [ ] Works signed out / signed in / different roles as the feature requires
- [ ] Forms: client and server validation; errors shown next to fields; double-submit safe
- [ ] Back button, refresh and deep links land on the right state
Quality
- [ ] Unit tests for logic; Playwright spec for the main flow
- [ ] tsc strict, lint, build clean; no hydration warnings or console errors
Security
- [ ] Every mutation re-checks session and ownership on the server
- [ ] Inputs validated server-side (Zod or equivalent); output escaped; no dangerouslySetInnerHTML with user data
- [ ] No secrets in client bundles (NEXT_PUBLIC_ etc.); CSP and headers not loosened
- [ ] Rate limits on auth and expensive endpoints
Accessibility (WCAG 2.2 AA)
- [ ] Keyboard only: reachable, operable, visible focus, no traps
- [ ] Labels on inputs; headings in order; contrast 4.5:1 text, 3:1 UI
- [ ] Target size ≥ 24×24 CSS px; works at 200% zoom and 320 px width
- [ ] axe (or Playwright + axe) shows no serious/critical issues on changed pages
Performance
- [ ] Core Web Vitals on changed pages: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (lab or field)
- [ ] No new large client dependency; images sized and lazy-loaded
Docs
- [ ] Changelog; help page or tooltip for new behaviour

## DoD — web app: release
- [ ] Database migrations applied to staging first; backward-compatible with the running version
- [ ] Backups verified (restore tested recently)
- [ ] Environment variables set in production; secrets rotated if they were ever exposed
- [ ] Error monitoring and uptime check on; alerts reach you
- [ ] Privacy policy and cookie consent match what the app actually collects
- [ ] Rollback: previous deployment can be promoted in one step
- [ ] Smoke test on production after deploy (sign in, main flow, payment test mode off)
```

## 3. API / backend (ASP.NET Core, Hono, licence server)

Context: [[ASP.NET Core Minimal API Zero to Deployed]], [[API Security Hardening Checklist]], [[Observability Logs Metrics Traces and Uptime]], [[Backups and Disaster Recovery]], [[Licence Server and Activation Backend]].

```markdown
## DoD — API: feature
Functional
- [ ] Endpoint contract documented in OpenAPI: request, responses, status codes, examples
- [ ] Happy path, 400 (validation), 401, 403 (not owner), 404, 409 (conflict) where relevant
- [ ] Idempotent where clients may retry (payments, activations, webhooks): idempotency key or natural key
Quality
- [ ] Unit tests for handlers; integration tests against a real database (Testcontainers/SQLite)
- [ ] Contract tests if a client app depends on it
Security
- [ ] AuthN on by default; AuthZ checks resource ownership
- [ ] Parameterised queries only; no string-built SQL
- [ ] Webhook signatures verified before parsing; replay window enforced
- [ ] Rate limiting on auth, activation and public endpoints
- [ ] No secrets, tokens, licence keys or full bodies in logs
- [ ] CORS restricted to known origins
Performance
- [ ] p95 latency for the endpoint measured under expected load; indexes for new queries
- [ ] No N+1 queries (checked with logging of SQL)
Docs
- [ ] Changelog; API docs regenerated; breaking changes versioned (/v2) not silently changed

## DoD — API: release
- [ ] Migration script reviewed (destructive steps called out), tested on a copy of production data shape
- [ ] Health endpoint, structured logs, metrics and traces wired
- [ ] Container image built from a pinned base; vulnerability scan clean or triaged
- [ ] Secrets from the platform's secret store; none in images or appsettings
- [ ] Backups and restore drill done; RPO/RTO written down
- [ ] Rollback plan: previous image tag, migration down or forward-fix plan
- [ ] GDPR: data map updated; deletion/export path works for new data
```

## 4. Browser extension (Chrome MV3, Firefox, Edge)

Context: [[Browser Extensions Build Guide]], [[Browser Extension Autofill and Pitfalls]], [[Browser Extension End-to-End Testing]].

```markdown
## DoD — browser extension: feature
Functional
- [ ] Works after the service worker is stopped and restarted (state in chrome.storage)
- [ ] Works on the target sites and fails gracefully on sites where it shouldn't run
- [ ] Popup, options and content script all handle "not signed in" and "offline"
Quality
- [ ] Unit tests for logic; Playwright e2e with the unpacked build
- [ ] Message types are a typed union; every handler validates sender and shape
Security
- [ ] No new permissions/host_permissions unless justified in the PR; prefer activeTab and optional permissions
- [ ] No remote code, eval or CDN scripts; CSP default kept
- [ ] Page content treated as hostile; DOM writes via textContent
- [ ] Sensitive data never in storage.sync; short-lived secrets in storage.session
Accessibility
- [ ] Popup keyboard operable, focus visible, labels set; works with browser zoom
Performance
- [ ] Content script does no heavy work on every page load; runs only on matching URLs
Docs
- [ ] Changelog; privacy policy updated if data use changed

## DoD — browser extension: release
- [ ] Version bumped in the manifest; zip built from a clean checkout
- [ ] Store listing: single-purpose description, screenshots, privacy practices form matches reality
- [ ] Permission justification text written for each permission
- [ ] Tested on the minimum supported browser version and the current one
- [ ] Previous version's stored data migrates (storage schema version)
- [ ] Staged/percentage rollout if the store offers it
```

## 5. Bot (Discord, Telegram, Slack, Twitch)

Context: [[Discord Bots Build Guide]], [[Telegram and Slack Bots Build Guide]], [[Deploying Backends Docker PaaS and VPS]].

```markdown
## DoD — bot: feature
Functional
- [ ] Command works in the test server/guild; responds within the platform's deadline (defer if slow)
- [ ] Handles missing permissions, deleted channels, DMs disabled, and rate limits without crashing
- [ ] Restart-safe: no state only in memory; scheduled jobs resume after restart
Quality
- [ ] Logic in services with unit tests; platform client mocked
- [ ] One failing handler doesn't take down the process (top-level error handling + logging)
Security
- [ ] Token from environment variable/secret store only; never logged
- [ ] Admin commands check member permissions server-side
- [ ] User text escaped; mentions disabled by default (no @everyone abuse)
- [ ] Minimum gateway intents and OAuth scopes; privileged intents justified
Accessibility
- [ ] Messages readable without colour (embeds have text, not just colour bars); alt text on images where supported
Performance
- [ ] No per-message database round trips that could be cached; no loops sending to many users
Docs
- [ ] /help text updated; changelog

## DoD — bot: release
- [ ] Commands registered globally only after test-guild sign-off
- [ ] Docker image builds from a clean checkout; health check and auto-restart configured
- [ ] Logs and an uptime alert; error rate visible
- [ ] Privacy policy and terms linked (required for verified/public bots on some platforms)
- [ ] Backup of the bot database; restore tested
- [ ] Rollback: previous image tag kept
```

## 6. Roblox game

Context: [[Client-Server Architecture and Remote Security]], [[DataStores, Session Locking and ProfileStore]], [[Testing Roblox Games]], [[Monetisation Policy, Safety and Age Rules]], [[Performance, Streaming and Mobile]], [[Analytics, Live Ops and Events]].

```markdown
## DoD — Roblox: feature
Functional
- [ ] Works in a Studio play test with 2+ clients (Test > Clients and Servers)
- [ ] Works on join, respawn, leave and rejoin; data saves on leave and on server shutdown (BindToClose)
- [ ] UI works on phone, tablet, desktop and console (safe areas, touch and gamepad input)
Quality
- [ ] --!strict modules; selene, StyLua and luau-lsp clean
- [ ] Pure logic in modules with specs (TestEZ/Jest-Lua); specs pass
- [ ] No yields between check and write on currency/inventory
Security (exploit check)
- [ ] Every new remote: argument types and ranges validated, rate-limited per player, ownership/distance checked
- [ ] Client sends intent only; server computes prices, damage, rewards
- [ ] Fired with garbage args and spam from a client: no errors, no gain, warning logged
- [ ] No loadstring, no require by asset id, no secrets in client-visible scripts
Monetisation and policy
- [ ] Purchases via ProcessReceipt, idempotent, granted only after save
- [ ] Paid random items show odds and follow the current age/region rules
- [ ] Experience questionnaire / maturity label still accurate
Accessibility
- [ ] Text readable on phone (scaled), not colour-only; important audio has a visual cue
Performance
- [ ] Server heartbeat and memory steady with 2+ players; no per-frame work that scales with players unbounded
- [ ] Works with StreamingEnabled (parts may not exist on the client yet)
- [ ] Mobile frame rate acceptable on a low-end device or emulator
Docs
- [ ] Update log / patch notes line; config values documented

## DoD — Roblox: release
- [ ] Published to a test place first; play-tested by at least one other person
- [ ] DataStore schema migration tested on a copy of real profile shapes
- [ ] Analytics events for the new feature fire (funnels, economy sources/sinks)
- [ ] Thumbnails/icon/description updated if the feature is a selling point
- [ ] Shutdown/migrate servers plan for the update (soft shutdown if needed)
- [ ] Rollback: previous place version noted (Version History) and data changes are backward-compatible
```

## 7. Indie game (Godot / Unity / Unreal)

Context: [[Game Testing and QA]], [[Save Systems and Settings Menus]], [[Publishing Indie Games]], [[Performance and Profiling in Engines]], [[Testing in Game Engines]].

```markdown
## DoD — indie game: feature
Functional
- [ ] Playable start to finish for the feature; described trigger steps
- [ ] Keyboard/mouse and controller both work (if supported); rebinding respected
- [ ] Save/load includes the new state; old saves still load (version field + migration)
- [ ] Pause, alt-tab, window resize and resolution change don't break it
Quality
- [ ] No new errors/warnings in the engine output; static typing on new scripts
- [ ] Unit tests for pure logic (GUT/gdUnit4, Unity Test Framework); headless test run passes
Security
- [ ] Save files validated on load; no object deserialisation from untrusted data
- [ ] Mod/script loading (if any) sandboxed or documented as trusted-only
Accessibility
- [ ] Subtitles/captions for new dialogue; colourblind-safe indicators; screen shake/flash can be reduced
- [ ] UI readable at 720p and on Steam Deck-sized screens
Performance
- [ ] Frame time within budget on the minimum-spec target (profiler capture)
- [ ] No per-frame allocations in hot paths; loading time measured
Docs
- [ ] Patch notes; in-game tutorial/tooltips for new mechanics

## DoD — indie game: release
- [ ] Export from a clean checkout for every platform; builds launch on a clean machine
- [ ] Achievements/cloud saves (if any) tested on the store build
- [ ] Store page: capsule art, trailer, screenshots, system requirements, content descriptors
- [ ] Age rating questionnaire (IARC) done where the store needs it
- [ ] Crash logs location documented; feedback/bug report link in the menu
- [ ] Previous build kept on a branch for rollback
- [ ] Third-party assets' licences allow commercial use; credits screen updated
```

## 8. Mobile app (Expo / Flutter)

Context: [[Mobile App Build Walkthrough with Expo]], [[Shipping to the App Stores]], [[Mobile Testing in Depth]], [[Mobile Accessibility and Localisation for Expo and Flutter]], [[Push Notifications and Deep Links]].

```markdown
## DoD — mobile app: feature
Functional
- [ ] Works on Android and iOS dev builds (say which one wasn't checked)
- [ ] Offline, slow network, app backgrounded/killed mid-action, permission denied all handled
- [ ] Deep links and push taps open the right screen with validated params
Quality
- [ ] tsc, lint, unit tests pass; expo-doctor (or flutter analyze) clean
- [ ] E2E flow (Maestro/Detox/integration_test) for the main path
Security
- [ ] Tokens in secure storage (Keychain/Keystore via expo-secure-store); nothing sensitive in AsyncStorage/logs
- [ ] No API keys in the bundle or EXPO_PUBLIC_ vars
- [ ] New permissions have usage strings and are requested in context, not at launch
Accessibility
- [ ] Screen reader labels and roles (VoiceOver and TalkBack tried)
- [ ] Works with largest system font size; touch targets ≥ 44×44 pt / 48×48 dp
- [ ] Dark mode; reduced motion respected
Performance
- [ ] Lists virtualised; no jank on scroll on a mid-range Android
- [ ] Cold start time measured; bundle size change noted
Docs
- [ ] Changelog; in-app "what's new" if user-facing

## DoD — mobile app: release
- [ ] Version and build numbers bumped; EAS (or CI) build from a clean checkout
- [ ] Store metadata: screenshots per device size, description, privacy labels / data safety form match reality
- [ ] Account deletion available in-app if the app has accounts (store requirement)
- [ ] Subscriptions/IAP tested in sandbox; restore purchases works
- [ ] Phased/staged rollout on; crash reporting on
- [ ] OTA update policy decided (what can ship via updates vs needs a store build)
```

## 9. CLI tool (.NET, Node, Python, Go, Rust)

Templates: [[Template - .NET CLI Tool]], [[Cookbook - Python Automation Recipes]]. Guide: [[CLI Tools Build Guide]].

```markdown
## DoD — CLI: feature
- [ ] `--help` for the command shows description, arguments, options with defaults and one example
- [ ] Exit codes: 0 success, documented non-zero codes per failure; tested
- [ ] `--json` output (if offered) is stable, documented and has a snapshot test
- [ ] Errors go to stderr with a fix hint; no stack traces unless `--verbose`
- [ ] Ctrl+C cancels within ~1 s and leaves no partial files
- [ ] Works when stdout is piped (no colour, no spinner) and with `NO_COLOR`
- [ ] Paths with spaces and Unicode, and Windows + one Unix shell, tested

## DoD — CLI: release
- [ ] Version from the tag; `--version` prints it
- [ ] Signed binaries (Windows) / checksums for every artifact
- [ ] Install paths tested: package manager (winget, Homebrew, dotnet tool, pipx/uv tool, npm) and direct download
- [ ] README quick start runs as written on a clean machine
```

## 10. Editor and app plugins (VS Code, Obsidian, Figma, Stream Deck)

Templates and guides: [[Template - VS Code Extension]], [[VS Code and Obsidian Plugins Build Guide]], [[Stream Deck and OBS Plugins Build Guide]].

```markdown
## DoD — plugin: feature
- [ ] Activates lazily (activation events / on demand); host startup time not measurably worse
- [ ] Every command appears in the host's command palette with a clear title
- [ ] Settings documented with defaults; changing them applies without reload where the host allows
- [ ] Disposes every listener, timer and watcher on deactivate
- [ ] Works in the host's light, dark and high-contrast themes
- [ ] Untrusted workspace / restricted mode behaviour defined (VS Code)

## DoD — plugin: release
- [ ] Marketplace listing: icon, screenshots or GIF, changelog, licence, repository link
- [ ] Minimum host version declared and tested on it and on current
- [ ] Bundle size checked; no dev dependencies shipped
- [ ] Publishing token scoped and stored as a CI secret only
```

## 11. AI-powered feature (any app type)

Applies when a feature calls an LLM or other model. Guide: [[AI Agents and MCP Servers as an App Type Build Guide]].

```markdown
## DoD — AI feature: feature
- [ ] Provider key only on a server; clients call your backend ([[Template - Python FastAPI Service]] worked example)
- [ ] Inputs bounded (length, file size); outputs validated against a schema before use
- [ ] Untrusted content (web pages, user files) treated as data; tools the model can call are least-privilege
- [ ] Timeouts, retries with backoff, and a useful fallback when the model is down or slow
- [ ] Per-user rate limit and a spend cap; usage logged without storing prompts unless the user agreed
- [ ] An evaluation set of 20+ real cases with expected outcomes; pass rate recorded before and after changes
- [ ] UI shows streaming or progress, lets the user stop, and marks AI output as such where users could be misled

## DoD — AI feature: release
- [ ] Privacy policy names the provider and what is sent; data retention settings chosen (UK/EU GDPR and US state privacy laws considered)
- [ ] Abuse cases tested (prompt injection, jailbreak attempts relevant to the feature)
- [ ] Model and prompt versions pinned and recorded with each release
```

## The UI polish lens (all app types)

The "quality" lens is not only code. Before the feature DoD is ticked for anything with a UI, run the platform section of [[Premium UI Polish Pass - Checklist per Platform]] and attach before/after captures. Minimum lines to add to any feature DoD:

```markdown
- [ ] All states designed: loading, empty, error (with retry), partial, long text, offline
- [ ] Hover/pressed/focus-visible/disabled on every control; keyboard or gamepad path works
- [ ] Spacing, type, colour and radius from tokens only
- [ ] Motion 100–250 ms and reduced-motion respected
- [ ] Screenshots at the platform's required sizes and both themes attached
```

## Making the agent check the DoD

### A `/done-check` skill

Skill fields confirmed in the skills docs (2026-11-28): `description`, `disable-model-invocation`, `argument-hint`, `$ARGUMENTS`, and `` !`command` `` injection.

```markdown
---
name: done-check
description: Checks the current change against the project's Definition of Done. Use when I say "done check", "is this done?", "check DoD" or before a commit or release.
argument-hint: "[task|feature|release]"
disable-model-invocation: true
---
Level: $ARGUMENTS (default: task)

Current change:
!`git status --short`
!`git diff --stat`

1. Read the "Definition of done" section of CLAUDE.md and, for feature/release, docs/DOD.md
   (copied from the vault note for this app type).
2. For each line: mark PASS / FAIL / NEEDS HUMAN, with evidence (command + last lines of output,
   file:line, or what I must check by hand). Run every automatable check yourself.
3. Never mark a line PASS without evidence. Never tick store, signing or release lines; list them as NEEDS HUMAN.
4. End with: blockers (FAIL), human checks (NEEDS HUMAN), and nothing else.
```

### Automatable vs human lines

| Usually automatable (agent or hook) | Usually human |
|---|---|
| Build, lint, typecheck, tests, format | Feel, game juice, "does this look right" |
| Secret scan, dependency audit, licence list | Real-device checks (phone, controller, monitor setup) |
| Lighthouse/axe scores, bundle size | Screen reader walkthrough quality |
| Signature verification of built files | Store listings and questionnaires |
| Migration dry run on test data | Production deploys, tagging, publishing |
| Spec/e2e runs, Studio play test logs via Studio MCP | Anything irreversible or that spends money |

Put the automatable task-level lines behind a `Stop` hook (fast tests) and CI. Keep the release list as a human-run checklist with the agent preparing evidence. See [[Agentic Coding Workflow - Plan, Build, Verify]].

## Worked example

**Situation:** an agent says it has finished "offline mode for the habit list" in an example Expo mobile app. Use the mobile feature DoD to decide whether it's actually done.

1. **Ask for evidence per line**, not a "done". The reply must quote command output or say NEEDS HUMAN:
   Not run — check before use.
   ```text
   Go through "DoD — mobile app: feature" line by line. For each line write PASS with evidence
   (command + last lines of output, file:line, or screenshot path), FAIL with the reason, or NEEDS HUMAN.
   Don't change code while doing this.
   ```
2. **Typical answer and what to do with it:**

   | DoD line | Agent's evidence | Verdict |
   |---|---|---|
   | tsc, lint, unit tests pass; expo-doctor clean | `pnpm tsc --noEmit` 0 errors; 41 tests pass; `npx expo-doctor` "No issues detected" | PASS |
   | Offline, slow network, app killed mid-action | Unit test for the sync queue; no device test | NEEDS HUMAN → airplane mode on a real phone, add a habit, kill the app, reopen, go online |
   | Works on Android and iOS dev builds | Android emulator only | NEEDS HUMAN → iOS dev build on a device or simulator |
   | Nothing sensitive in AsyncStorage/logs | Queue stores habit names only | PASS (check the code yourself) |
   | Screen reader labels | New "pending sync" badge has no `accessibilityLabel` | FAIL → fix before merge |
   | Lists virtualised | Uses `FlashList` | PASS |
   | Changelog | Not updated | FAIL → one line under "Unreleased" |
3. **Fix the FAILs** in the same session (small), do the NEEDS HUMAN checks yourself, then re-run the DoD.
4. **Only then** mark the feature done and move to the next slice; the release DoD is checked separately before the store build.

## Second worked example: Roblox shop feature

**Situation:** an agent reports "gamepass shop done" in a Roblox simulator built from [[Template - Roblox Rojo Project]].

1. **Evidence per Roblox feature line.** The agent pastes `selene`/`luau-lsp` output (clean), and a test run of the purchase handler module with fake receipts (duplicate receipt → granted once).
2. **Server authority check:** the client sends only `productId`; the server looks up the price and reward. The agent shows the remote handler: argument type checked, unknown ids rejected, per-player rate limit.
3. **Data check:** `ProcessReceipt` records the purchase id in the profile, saves, then returns `PurchaseGranted`; a forced shutdown test shows no double grant and no lost purchase.
4. **UI lines (human):** tested in Studio's device emulator on phone, tablet and console; close button reachable; gamepad selection works; owned items show "Owned". Two lines fail: the price label overlaps on the smallest phone, and there is no purchase-success feedback.
5. **Policy line (human):** no paid random items in this shop, so no odds disclosure needed; check [[Monetisation Policy, Safety and Age Rules]] before adding crates.
6. **Verdict:** not done. The agent fixes the two UI lines (constraint on the price label; a 0.25 s pop + sound after the receipt is confirmed) and re-submits screenshots. Then it is done at feature level, not release level (release needs the live-server soak and analytics events).

## What great looks like
- [ ] The level is named every time ("task done", "feature done", "release done"), and the matching list is used.
- [ ] Every ticked line has evidence: command output, test name, screenshot, measured number, or "NEEDS HUMAN" with who checks it.
- [ ] Automatable lines run in CI, so "done" cannot be claimed while CI is red.
- [ ] Lines that do not apply are struck through with a reason, not silently removed.
- [ ] The UI polish lens is applied to any feature with a screen.
- [ ] Escaped bugs add a new line to the list within the same week.
- [ ] Release DoD includes a rollback plan and is checked by a human.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Declaring "done" after the build passes | Untested behaviour, missing states | Feature DoD with evidence per line |
| Ticking every box without evidence | False confidence | Require output, screenshots or "NEEDS HUMAN" |
| Skipping or loosening tests to get green | Regressions ship | Universal task DoD forbids it; review the diff for skipped tests |
| Treating "works on my machine" as release-ready | Packaging, signing and clean-machine bugs | Release DoD on a clean VM/device |
| Applying the web list to a game or bot | Wrong lenses checked | Pick the app-type section; combine two when the product has two parts |
| Ignoring accessibility because "it's a game" | Excludes players; store and platform rules | Game accessibility lines (text size, remapping, colour cues) |
| Leaving AI features without evals | Quality drifts silently with model or prompt changes | Eval set with recorded pass rate |
| Marking UI done without screenshots at real sizes | Overlaps and clipping on small screens | Attach captures at the required sizes |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Agent ticks every box without evidence | Require evidence per line; "NEEDS HUMAN" is allowed and expected |
| One giant DoD for every task | Three levels; task DoD stays short |
| DoD copied but never adjusted to the app | Delete lines that don't apply; add the app's own risks (e.g. undo log, anti-cheat) |
| Accessibility left to "later" | It's on the feature DoD; later means never ([[Accessibility as a Product Requirement]]) |
| Release from a dirty working tree | "From a clean checkout" is a release line for every type |
| No rollback plan | Every release list ends with rollback |
| Store rules checked once, years ago | Store and Roblox policies change; re-read before each major release |
| Performance "felt fine" on a dev machine | Measure on the minimum-spec target |
| "NEEDS HUMAN" items quietly skipped | Keep them in the PR description until a person ticks them |

## FAQ

**Task, feature or release DoD — which applies?** Task DoD after every slice an agent finishes; feature DoD before merging a user-visible feature; release DoD before shipping a build to users.

**Isn't this too heavy for a small project?** Delete lines that don't apply, but keep the shape: tests and types pass, the change runs for real, errors are handled, nothing secret leaks, and someone can see what changed.

**How do I make an AI agent follow the DoD?** Paste the universal task DoD into `CLAUDE.md`, ask for evidence per line, and enforce the mechanical parts (tests, lint) with a Stop hook. See [[#Making the agent check the DoD]].

**What counts as evidence?** Command output, a test name, a file and line, a screenshot or a short screen recording. "I checked it" is not evidence.

**Which app type fits a Discord bot with a web dashboard?** Use both blocks: "Bot" for the bot process and "Web app" for the dashboard; the release block of each applies to its own deploy.

**Where does accessibility fit if the app is a game?** In the indie game and Roblox blocks: readable text sizes, colour-blind-safe cues, remappable controls and subtitles where audio matters. See [[Accessibility as a Product Requirement]].

**How often should these lists change?** Whenever a bug escapes to users: add the line that would have caught it. Re-read store and platform rules before each major release.
**Is there a DoD for CLI tools and plugins?** Yes: sections 9 and 10. For AI-powered features add section 11 to the app's own lists.

**Where does UI polish fit?** As a lens on every feature with a screen; see "The UI polish lens" above and [[Premium UI Polish Pass - Checklist per Platform]].

## Unverified / changes fast

- Web thresholds (LCP 2.5 s, INP 200 ms, CLS 0.1) and WCAG 2.2 AA target size (24×24 CSS px) are from general knowledge and the linked web notes; re-check [[Web Performance and Core Web Vitals]] and [[Web Accessibility WCAG 2.2 AA]].
- Store requirements (in-app account deletion, privacy labels, data safety forms, Chrome Web Store permission justifications, IARC) change; check [[Shipping to the App Stores]] and each store's current policy (**unverified** here).
- Roblox paid random item and age rules: see [[Monetisation Policy, Safety and Age Rules]] (rules updated in 2026; re-check before release).
- Touch target sizes (44 pt iOS, 48 dp Android) are platform guideline values from general knowledge.
- AI-feature privacy and disclosure expectations are evolving (EU AI Act transparency duties phase in during 2025–2027; UK and US guidance differ); re-check before release.
- Marketplace listing requirements for VS Code, Obsidian and Stream Deck change; check each store's current rules.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — store and platform rules behind the release lines.
- [[Screen Blueprints - Common App and Web Screens]] — what "complete" looks like for common screens (empty, error, loading states).
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — releases that skipped a DoD line.
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/
- Apple App Store Review Guidelines — https://developer.apple.com/app-store/review/guidelines/
- Google Play policy centre — https://play.google.com/about/developer-content-policy/
- Scrum Guide definition of "Done" — https://scrumguides.org/scrum-guide.html

## Sources

- https://code.claude.com/docs/en/skills — skill frontmatter, arguments, command injection (checked 2026-11-28)
- https://web.dev/articles/vitals — Core Web Vitals thresholds (not re-checked 2026-11-28)
- https://www.w3.org/TR/WCAG22/ — WCAG 2.2 success criteria including target size minimum (not re-checked 2026-11-28)
- Vault notes linked in each section (checked by their own authors 2026-11-27 to 2026-11-28)
- [[Premium UI Polish Pass - Checklist per Platform]] (2026-12-01) for the UI lens lines.
- [[Template - .NET CLI Tool]] and [[CLI Tools Build Guide]] for CLI exit-code and output conventions.

## Related

- [[CLAUDE.md and AGENTS.md Templates per Project Type]] · [[AI Task Brief and Acceptance Criteria Templates]] · [[Reviewing AI-Generated Code Checklist]] · [[Agentic Coding Workflow - Plan, Build, Verify]] · [[Giving AI the Right Context]]
- [[Desktop App Release Checklist]] · [[Shipping to the App Stores]] · [[Publishing Indie Games]] · [[Versioning, Changelogs and Release Notes]] · [[Beta Testing and Manual QA]]
- [[Solo Developer Testing Strategy]] · [[Accessibility Checklist]] · [[Secure Coding Quick Checks by Stack]] · [[AI Reference Guide]]
