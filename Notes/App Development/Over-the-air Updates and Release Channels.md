---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, ota, eas-update, shorebird, release, rollout, ci]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to ship JavaScript or Dart fixes to installed mobile apps without a store review, safely: what over-the-air updates may and may not change under Apple and Google rules, EAS Update runtime versions, channels, rollouts and rollback, Shorebird patches for Flutter, CodePush's retirement, a release-channel layout, CI workflows, and when to use remote config or a store release instead."
use-when: ["shipping an urgent bug fix to an Expo or React Native app without waiting for App Review", "setting up preview, staging and production channels for a mobile app", "deciding between an OTA update, a remote config flag and a full store release", "adding patch updates to a Flutter app with Shorebird", "migrating off App Center CodePush", "rolling back a bad update that is crashing users"]
stack: [expo, react-native, expo-updates, eas-update, flutter, shorebird, github-actions]
level: intermediate
verified: 2026-12-01
---

# Over-the-air Updates and Release Channels

> [!summary] TL;DR
> - **OTA updates replace the JS bundle (Expo/React Native) or patch Dart code (Flutter + Shorebird) inside an installed app.** They cannot change native code, permissions, the SDK version or anything that needs a new binary. Both stores allow this only for interpreted/VM code that **doesn't change the app's primary purpose**; new features still deserve review.
> - **EAS Update (Expo SDK 58):** builds carry a `runtimeVersion` and a `channel`; updates publish to a *branch*; channels point at branches. Use the **`fingerprint`** runtime policy so an update can never land on an incompatible native build. Roll out by percentage, roll back by republishing a known-good update.
> - **Pricing (expo.dev, checked 2026-12-01):** Free 1,000 update MAUs; Starter $19/month with 3,000; Production $199/month with 50,000; overage from $0.005 per MAU. A "MAU" is a unique install that downloads at least one update that month.
> - **Flutter:** Shorebird (`shorebird release` then `shorebird patch`) — Hobby free with 5,000 patch installs/month, Pro $20/month with 50,000, Business $400/month with 1,000,000 (checked 2026-12-01).
> - **CodePush is gone:** Visual Studio App Center retired on **2025-03-31**. Use EAS Update (works in bare React Native too) or a self-hosted server speaking the Expo Updates protocol.
> - **Most "urgent changes" should be remote config, not code.** Flags and kill switches change behaviour in seconds without any bundle download; OTA is for bugs in code.

## Use this note when
- You've shipped an Expo/React Native or Flutter app and need a faster path than store review for fixes.
- You want testers to try a branch build without a new TestFlight/Play upload.
- A release is crashing and you need a rollback plan *before* it happens.
- **Read instead:**
  - Store submission, phased rollouts and review notes → [[Shipping to the App Stores]].
  - Feature flags and remote config design → [[Configuration and Feature Flags]] and [[Analytics Crash Reporting and Experiments]].
  - Forcing users onto a new native build (minimum version gate) → [[Backend Services and Auth]] ("force-update gate").
  - Desktop app updates → [[Auto-Update Options]].

## What OTA can and can't change

| Change | OTA (EAS Update / Shorebird) | Remote config / flag | Store release |
|---|---|---|---|
| Fix a JS/Dart logic bug | Yes | — | Yes (slow) |
| Copy, translations, styles, layouts | Yes | Text via config possible | Yes |
| Images and fonts bundled as assets | Yes (Expo assets) | Remote URLs | Yes |
| Turn a feature off quickly | Possible but slow | **Best** (seconds) | — |
| New native module, SDK upgrade, new permission | **No** | No | **Yes** |
| `app.json` native config (icons, plugins, Info.plist) | **No** | No | Yes |
| Change in-app purchase products | Code yes; product setup is in the store consoles | — | Sometimes |
| A big new feature | Technically yes, **policy says review** | — | **Yes** |
| Change the app's primary purpose | **Never** | Never | Yes, with review |

### Store rules in plain words
- **Apple:** the Developer Program License Agreement allows interpreted code to be downloaded only if it doesn't change the app's primary purpose by providing features inconsistent with its intended and advertised purpose as submitted, doesn't create a store for other code, and doesn't bypass signing or OS security. App Review Guidelines 2.5.2 says apps may not download code that introduces or changes features. In practice: bug fixes and small adjustments via OTA are widely accepted; shipping new features OTA to dodge review risks removal. (Clause numbers in the DPLA change between versions; check the current text.)
- **Google Play:** the Device and Network Abuse policy says apps may not update themselves by any method other than Google Play's update mechanism and may not download executable code (dex, JAR, .so) from outside Play; code running in a virtual machine or interpreter with indirect access to Android APIs (JavaScript in a JS engine, for example) is excepted. Shorebird argues its Dart patches fit this exception; that is the vendor's position (**unverified** independently).
- **Both:** what you change must still match your privacy labels, Data safety form and listing. An OTA that starts collecting new data needs those updated first.

## EAS Update concepts

| Term | Meaning |
|---|---|
| **Build** | A native binary made by EAS Build (or locally). It has a `runtimeVersion` and a `channel` baked in |
| **runtimeVersion** | A compatibility label. An update only installs on builds with the same runtime version |
| **Channel** | Set on the build (`eas.json` build profile). Names the *track* a build listens to: `production`, `preview`, `staging` |
| **Branch** | Where updates are published. Like a git branch of updates |
| **Channel → branch mapping** | Channel `production` points at branch `production` by default; you can repoint (e.g. to roll out a branch) |
| **Rollout** | A channel can serve a new branch to a percentage of users, or an update can roll out by percentage on a branch |
| **Rollback** | Republish an earlier update (or roll back to the embedded bundle) so clients download it as the newest |

### Runtime version policies

| Policy | Changes when | Use |
|---|---|---|
| `fingerprint` | Anything that may affect native code changes (native deps, config plugins, native files) | **Default for most apps.** Safest; more builds |
| `appVersion` | `version` in app config changes | Simple, but you must remember to bump `version` whenever native code changes — a common way to crash users |
| `nativeVersion` | `version` + build number change | Bare workflows with manual control (check current docs) |
| Manual string | You change it | Advanced only |

Not run — check before use.
```json
{
  "expo": {
    "version": "2.4.0",
    "runtimeVersion": { "policy": "fingerprint" },
    "updates": {
      "url": "https://u.expo.dev/YOUR_PROJECT_ID",
      "checkAutomatically": "ON_LOAD",
      "fallbackToCacheTimeout": 0
    }
  }
}
```

`fallbackToCacheTimeout: 0` means the app starts immediately with what it has and applies a downloaded update on the **next** cold start. That is the right default: users never wait on a network call at launch.

### `eas.json` build profiles with channels

Not run — check before use.
```json
{
  "cli": { "version": ">= 16.0.0", "appVersionSource": "remote" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "channel": "development" },
    "preview":     { "distribution": "internal", "channel": "preview" },
    "production":  { "autoIncrement": true, "channel": "production" }
  },
  "submit": { "production": {} }
}
```

The CLI version floor is an example; set it to the version your team uses.

### Publishing, rollouts and rollback (EAS CLI)

Not run — check before use.
```bash
# One-time setup
npx expo install expo-updates
eas update:configure

# Publish to a branch (channel 'production' points at branch 'production' by default)
eas update --branch production --message "Fix crash when saving empty recipe"

# Or publish via channel name
eas update --channel production --message "Fix login button alignment"

# See what's live
eas update:list --branch production
eas channel:view production

# Roll out a new branch to 10% of a channel, then increase or end it
eas channel:rollout production --action create --branch hotfix-2-4-1 --percent 10
eas channel:rollout production --action edit --percent 50
eas channel:rollout production --action end --outcome republish-and-revert   # check current flags

# Roll back: republish a known-good update group as the newest
eas update:republish --group <GOOD_GROUP_ID>
# Or roll back to the binary's embedded bundle
eas update:roll-back-to-embedded --branch production
```

Exact flags for `channel:rollout`, `update:republish` and `update:roll-back-to-embedded` change between EAS CLI versions; run `eas <command> --help` (**verify**).

### Controlling update UX in the app

Not run — check before use.
```tsx
// src/updates/UpdateBanner.tsx — show "Update ready, restart" instead of surprising the user
import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';

export function UpdateBanner() {
  const { isUpdateAvailable, isUpdatePending, isDownloading } = Updates.useUpdates();

  useEffect(() => {
    if (isUpdateAvailable && !isDownloading && !isUpdatePending) {
      Updates.fetchUpdateAsync().catch(() => {}); // download in background
    }
  }, [isUpdateAvailable, isDownloading, isUpdatePending]);

  if (!isUpdatePending) return null;
  return (
    <Pressable onPress={() => Updates.reloadAsync()} accessibilityRole="button">
      <Text>An update is ready. Tap to restart.</Text>
    </Pressable>
  );
}
```

Not run — check before use.
```ts
// src/updates/criticalCheck.ts — for a known-bad release, check on foreground and apply immediately
import * as Updates from 'expo-updates';
import { AppState } from 'react-native';

export function watchForCriticalUpdates() {
  return AppState.addEventListener('change', async (s) => {
    if (s !== 'active' || __DEV__) return;
    try {
      const r = await Updates.checkForUpdateAsync();
      if (!r.isAvailable) return;
      const manifest = r.manifest as { extra?: { expoClient?: { extra?: { critical?: boolean } } } } | undefined;
      await Updates.fetchUpdateAsync();
      // Mark critical updates via `eas update` with extra metadata, or from your own config endpoint.
      if (manifest?.extra?.expoClient?.extra?.critical) await Updates.reloadAsync();
    } catch { /* offline: ignore */ }
  });
}
```

Reading a "critical" flag from the update manifest depends on manifest shape and is **unverified**; a simpler reliable route is a remote config key `minUpdateId` or `forceReloadBefore` from your backend.

### Code signing updates
EAS Update supports end-to-end code signing: the build embeds a certificate, updates are signed with your private key, and clients reject unsigned or tampered updates. Use it for apps where a compromised update account would be dangerous (finance, security, health). Keep the private key in CI secrets, never in the repo. See Expo's "End-to-end code signing" docs (availability by plan: **verify**).

### Bare React Native
`expo-updates` works in bare React Native projects with `npx install-expo-modules` and the native setup steps from Expo's docs. This is the standard migration path for teams leaving CodePush. A self-hosted alternative is a server implementing the **Expo Updates protocol** (Expo publishes the spec and a reference server); you then own hosting, signing and rollouts.

## Shorebird for Flutter

| Step | Command | Notes |
|---|---|---|
| Install CLI | See shorebird.dev docs | Shorebird ships its own Flutter engine fork |
| Initialise | `shorebird init` | Adds `shorebird.yaml` with an app ID |
| Release (store build) | `shorebird release android` / `shorebird release ios` | Produces the AAB/IPA you upload to the stores |
| Patch | `shorebird patch android` / `shorebird patch ios` | Dart-only changes; ships to installed releases with the same version |
| Preview | `shorebird preview` | Run a release/patch on a device |
| Rollback | Shorebird console or CLI | Patches can be rolled back |

Rules:
- Patches apply to the **exact release version** they were made for. Changing native code or plugins with native parts needs a new release.
- On iOS, patched Dart code runs in an interpreter (Apple doesn't allow downloaded machine code), so patched functions can be slower than AOT code. Keep hot paths unchanged in patches where possible (vendor's explanation; check current docs).
- Shorebird plans (checked 2026-12-01): Hobby $0 / 5,000 patch installs per month; Pro $20/month or $240/year / 50,000, overage $1 per 2,500 installs; Business $400/month or $4,800/year / 1,000,000; Enterprise custom with protected tracks and approvals.
- Shorebird's pricing page lists signed patches and patch rollbacks as features.

Not run — check before use.
```yaml
# shorebird.yaml (created by `shorebird init`)
app_id: YOUR_SHOREBIRD_APP_ID
auto_update: true   # set false to control check/download with the shorebird_code_push package
```

Not run — check before use.
```dart
// Manual update control with package:shorebird_code_push (API names: verify for the current major version)
import 'package:shorebird_code_push/shorebird_code_push.dart';

final updater = ShorebirdUpdater();

Future<void> checkForPatch() async {
  final status = await updater.checkForUpdate();
  if (status == UpdateStatus.outdated) {
    await updater.update(); // downloads; applied on next app restart
  }
}
```

## Release channel layout (works for Expo and Flutter)

```mermaid
flowchart LR
  PR[Pull request] -->|eas update --branch pr-123| PV[preview channel builds<br/>internal testers]
  main[main branch] -->|eas update --branch staging| ST[staging channel<br/>team dogfood]
  tag[release tag] -->|EAS Build + submit| STORE[Store review]
  STORE --> PROD[production channel]
  hotfix[hotfix branch] -->|rollout 10% → 50% → 100%| PROD
```

| Channel | Who | What publishes to it | Gate |
|---|---|---|---|
| `development` | Developers | Nothing (dev client loads from Metro) | — |
| `preview` | Testers, reviewers, product | One update branch per PR | CI tests pass |
| `staging` | Whole team daily | Every merge to `main` | CI + smoke test |
| `production` | Users | Store builds; hotfix OTAs | Release checklist, staged rollout, crash-free gate |

**Version every OTA.** Keep a `CHANGELOG` entry per OTA with the update group ID, the runtime version and what changed. Put the update ID in Sentry's release/dist so crashes map to the exact bundle (`Updates.updateId`).

## CI workflows

### PR previews with EAS Update (GitHub Actions)

Not run — check before use.
```yaml
# .github/workflows/preview-update.yml
name: Preview update
on: pull_request
permissions: { contents: read, pull-requests: write }
jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - uses: expo/expo-github-action@v8
        with: { eas-version: latest, token: '${{ secrets.EXPO_TOKEN }}' }
      - run: npm ci
      - run: npm test -- --ci
      - run: eas update --branch pr-${{ github.event.number }} --message "${{ github.event.pull_request.title }}" --non-interactive
```

Action major versions are examples; pin to current releases and their commit SHAs ([[Dependency and Supply-Chain Hygiene]]). Preview builds must be on the `preview` channel and you point testers to the branch (via the dev client, Expo Orbit, or by repointing the channel).

### Production hotfix workflow

Not run — check before use.
```yaml
# .github/workflows/hotfix-update.yml — manual trigger with a rollout percentage
name: Production hotfix OTA
on:
  workflow_dispatch:
    inputs:
      message: { description: 'What does this fix?', required: true }
jobs:
  ota:
    runs-on: ubuntu-latest
    environment: production        # requires a reviewer approval in GitHub environments
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - uses: expo/expo-github-action@v8
        with: { eas-version: latest, token: '${{ secrets.EXPO_TOKEN }}' }
      - run: npm ci && npm test -- --ci
      - name: Check native fingerprint matches production build
        run: npx expo-updates fingerprint:generate --platform ios > fp-ios.json   # compare with the live build's fingerprint (command: verify)
      - run: eas update --branch production --message "${{ inputs.message }}" --non-interactive
```

The fingerprint check guards against the classic mistake: a "JS-only" fix that bumped a dependency with native code. With the `fingerprint` runtime policy, such an update would simply not reach old builds (safe, but the fix wouldn't ship); you want CI to tell you that before you think the fix is live.

### Flutter + Shorebird in CI
Shorebird provides a GitHub Action (`shorebirdtech/setup-shorebird`) and uses a `SHOREBIRD_TOKEN` secret. `shorebird release` replaces `flutter build` in your release job; `shorebird patch` runs on a hotfix tag. Check current action names and token setup in Shorebird's CI docs.

## Remote config first, OTA second

| Problem | Best tool | Why |
|---|---|---|
| New feature misbehaving | Flag off (remote config) | Seconds, no download, no restart |
| Third-party API down | Kill switch to hide the feature | Same |
| Wrong price text | Remote config string, or OTA | Config if planned |
| Crash in a JS function | **OTA** | Code bug |
| Crash in native code | Store release (expedited review if severe) + flag to avoid the code path | OTA can't fix native code |
| Security bug in native code | Store release + force-update gate | Old binaries must stop being used |
| Server API change | Version the API; keep old clients working; force-update gate as last resort | Old binaries live for months |

Apple offers **expedited review** requests for critical fixes; Google Play reviews are often fast but not guaranteed. Neither replaces having flags.

## Safety rules for OTA

1. **Fingerprint runtime policy** (Expo) or exact release matching (Shorebird) — no update on incompatible native code.
2. **Staged rollout** for anything but trivial fixes: 5–10% for a few hours, watch crash-free sessions and key events, then 50%, 100%.
3. **Crash-free gate:** if the new update's crash-free sessions drop more than ~0.5 percentage points below the previous one, roll back. Sentry release health or Crashlytics with the update ID as `dist`.
4. **Built-in rollback behaviour:** `expo-updates` can fall back to the previous update or embedded bundle if a new update crashes on launch (error recovery). Don't rely on it alone.
5. **Never change data formats in an OTA** without migration code that handles both old and new; users can bounce between updates during rollouts and rollbacks.
6. **Restart politely:** download in the background, apply on next cold start or with a "restart" banner; force reload only for critical fixes, never mid-task.
7. **Two-person rule for production** (GitHub environment approval) and code signing for sensitive apps.
8. **Store compliance:** keep a short log of what each OTA changed; if a change is a feature, ship it through review.

## Checklist
- [ ] `expo-updates` installed, `runtimeVersion.policy = fingerprint`, `fallbackToCacheTimeout: 0`.
- [ ] Build profiles have channels; production builds on `production`.
- [ ] Update ID sent to crash reporting as release/dist.
- [ ] Preview updates per PR; staging per merge.
- [ ] Hotfix workflow behind manual approval; rollout percentages documented.
- [ ] Rollback command tested once in staging (republish + roll back to embedded).
- [ ] Remote config kill switches for every risky feature.
- [ ] Force-update gate in place for native-breaking changes.
- [ ] Code signing for updates if the app handles money, health or credentials.
- [ ] Policy check: no new features or new data collection via OTA without review and updated labels.
- [ ] Flutter: Shorebird releases used for store builds; patches tested with `shorebird preview`.

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Speed | Critical JS fix to 100% of active users in hours, safely staged | Waiting days for review on a one-line JS fix |
| Safety | Zero updates ever delivered to incompatible binaries; rollback rehearsed | "Undefined is not an object" crash storms after a dependency bump |
| UX | Updates download silently; apply on next launch or via a friendly banner | App reloads mid-form |
| Observability | Crashes grouped by update ID; adoption dashboard | Can't tell which bundle a user runs |
| Governance | Approval, code signing, changelog per OTA | Anyone can push to production from a laptop |
| Policy | OTAs are fixes; features go through review | Whole new screens shipped OTA |

## Worked example: hotfixing a crash in a paid habit app (Expo)

**Situation:** version 2.4.0 (runtime fingerprint `abc…`) went live in both stores yesterday. Sentry shows a crash in JS when a user with zero habits opens the Stats tab: 3% of sessions crash.

**Timeline:**
1. **T+0 min — contain:** flip the remote config flag `stats_v2_enabled=false`, which renders the old Stats screen. Crash rate falls within minutes for users whose config refreshes on open.
2. **T+20 min — fix:** guard against an empty array in `computeStreaks()`, add a unit test reproducing the crash, open a PR. CI publishes `pr-412` to the preview channel; QA opens it on a preview build and checks the empty-state screen.
3. **T+60 min — check compatibility:** the fix touches only TypeScript; CI's fingerprint step matches the production build. No native changes.
4. **T+70 min — staged OTA:** run the hotfix workflow (approval by a second person): publish to branch `hotfix-2-4-1` and roll out to 10% of the `production` channel.
5. **T+4 h — watch:** Sentry release health for the new update ID shows crash-free sessions back above 99.8% and no new issue groups. Increase to 50%, then 100% the next morning.
6. **T+1 day — re-enable:** turn `stats_v2_enabled` back on for 10% via remote config, then 100%.
7. **Next store release (2.4.1):** includes the fix in the embedded bundle so fresh installs don't need the OTA.

**What not to do:** publish straight to 100% from a laptop, or bump a native dependency "while we're at it" (the update would not reach 2.4.0 users with the fingerprint policy — or would crash them with a hand-set runtime version).

## Worked example 2: balance patch for a Flutter mobile game (Shorebird vs remote config)

**Game:** a Flutter puzzle game (see [[Mobile Testing in Depth]] for its tests). A new level pack shipped in release 1.8.0. Players report level 42 is impossible, and a scoring bug double-counts combos.

**Split the fix by tool:**

| Issue | Tool | Why |
|---|---|---|
| Level 42 too hard | **Remote data**: levels are JSON downloaded from a CDN with a version; publish `levels-1.8.0-r2.json` | Content, not code. Instant, no patch |
| Combo double-count | **Shorebird patch** for 1.8.0 | Dart logic bug |
| New "daily challenge" mode | **Store release 1.9.0** | New feature; goes through review |

**Steps for the patch:**
1. Fix `ScoreEngine.applyCombo()`; add a seeded test that replays the reported combo sequence.
2. `shorebird patch android` and `shorebird patch ios` from the `release/1.8.0` branch (the patch must be built against that release).
3. Roll out the patch to a staging track, then production; Shorebird's console shows patch install counts.
4. **Leaderboard integrity:** the server recomputes scores from submitted moves ([[App Security Basics]], anti-cheat example) so inflated scores from the bug are corrected server-side regardless of which clients have patched.
5. **Budget check:** with 30,000 daily players, ~60,000 monthly patch installs → Pro plan ($20) plus 10,000 extra installs ≈ $4 overage, at pricing checked on 2026-12-01.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Using `runtimeVersion: { policy: 'appVersion' }` and forgetting to bump `version` after a native change | Use `fingerprint` |
| Recommending CodePush for new apps | Retired with App Center on 2025-03-31; use EAS Update or a self-hosted Expo Updates server |
| Publishing an OTA that adds a native module | Needs a new build; OTA can't add native code |
| Calling `Updates.reloadAsync()` immediately after every download | Apply on next launch or with user consent; force only for critical fixes |
| `fallbackToCacheTimeout` set high, making launches wait on the network | `0` for most apps |
| Shipping big new features via OTA | Store review for features; OTA for fixes |
| No update ID in crash reports | Set Sentry `dist`/release from `Updates.updateId` |
| Treating OTA as the kill switch | Remote config flags for instant off |
| Testing OTA in Expo Go | Use a preview/release build with `expo-updates` |
| Shorebird patch built from `main` instead of the release branch | Patch from the release's commit plus the fix |

## FAQ

**Will Apple reject my app for using EAS Update?** Using OTA for fixes and small changes is common and widely accepted; using it to add features that bypass review risks rejection or removal. Keep changes consistent with what was reviewed.

**Do users need to restart for an update?** By default the update applies on the next cold start. You can prompt a reload, or force it for critical fixes.

**How long until all users have the fix?** Users who open the app get it on that launch (download) and the next (apply). Users who don't open the app keep the old bundle until they do. Store releases are still needed to update the embedded bundle for fresh installs.

**What counts as an EAS Update MAU?** A unique install that downloads at least one update in the billing cycle; reinstalling and downloading again counts as another MAU (per Expo's docs).

**Can I self-host?** Yes: implement the Expo Updates protocol (Expo provides a reference server). You take on hosting, CDN, signing and rollouts.

**Is Shorebird on iOS allowed?** Shorebird states its approach complies with store policies because patches run in an interpreter on iOS. That's the vendor's position; follow the same "fixes, not features" rule.

**Can OTA fix a crash on launch?** Only if the app gets far enough to download the update. `expo-updates` error recovery can fall back to an earlier bundle; for native launch crashes you need a store release.

## Pitfalls
- **Fingerprint mismatch surprise:** a teammate bumped a package with native code; the OTA silently doesn't reach production builds. CI fingerprint check prevents it.
- **Assets missing after update:** assets not included because they weren't referenced via `require`. Check the update's asset list.
- **Environment variables baked at build vs update time:** `EXPO_PUBLIC_*` values are inlined at bundle time, so an OTA uses the CI environment where it was published. Use EAS environments consistently.
- **Rollout mixing data formats:** half your users on the new bundle writing a new schema to the server. Make changes backward compatible.
- **Channel typo:** a production build on `prodution` channel never gets updates. Validate channels in CI.
- **Bandwidth bills** from large bundles: keep bundles lean ([[Performance and App Size]]); EAS includes bandwidth per plan.

## Unverified / changes fast
- EAS Update plan prices and MAU allowances were read from expo.dev/pricing on 2026-12-01; they change.
- Shorebird plan prices were read from shorebird.dev/pricing on 2026-12-01; platform-specific notes (iOS interpreter performance) are from vendor docs, not re-checked.
- Exact EAS CLI flags for rollouts, republish and roll-back-to-embedded, and the fingerprint CLI command: **verify** with `--help`.
- `nativeVersion` policy availability in SDK 58: **verify**.
- Apple DPLA clause numbering and Google Play's exact policy wording: re-read the current documents before relying on them.
- Microsoft extended some App Center features (Analytics and Diagnostics) beyond 2025-03-31 per search results; CodePush was not extended. The standalone CodePush server Microsoft mentioned is available via support, not public (as of the search on 2026-12-01).
- `shorebird_code_push` API names in its current major version: **unverified**.

## Real-world references
- [[Official Documentation Directory]] — Expo, EAS and Flutter docs.
- [[Platform Policies and Guidelines Directory]] — App Review Guidelines 2.5.2, Play Device and Network Abuse policy.
- [[Postmortems - Supply Chain and Update Failures]] — what goes wrong when update pipelines are compromised or push bad builds.
- [[Template - Expo Mobile App]] and [[Template - Flutter App]] — starting templates with update config.
- [[Release Readiness Checklist - Any App]] — the general release gate.
- EAS Update introduction: https://docs.expo.dev/eas-update/introduction/
- Runtime versions: https://docs.expo.dev/eas-update/runtime-versions/
- Shorebird docs: https://docs.shorebird.dev/
- App Center retirement: https://learn.microsoft.com/en-us/appcenter/retirement

## Sources
- https://docs.expo.dev/eas-update/introduction/ — what can be updated, rollouts, rollback by republish, MAU definition, `eas update:configure`, `eas update --channel` (checked 2026-12-01)
- https://docs.expo.dev/eas-update/runtime-versions/ — `appVersion` and `fingerprint` policies, platform-specific overrides (checked 2026-12-01)
- https://expo.dev/pricing — EAS Update plans: Free 1,000 MAU, Starter $19/3,000, Production $199/50,000, overage from $0.005/MAU, bandwidth and storage overage (checked 2026-12-01)
- https://shorebird.dev/pricing — Hobby/Pro/Business/Enterprise prices and patch install allowances (checked 2026-12-01)
- https://learn.microsoft.com/en-us/appcenter/retirement — App Center retirement 2025-03-31; standalone CodePush via support (via search, 2026-12-01)
- https://expo.dev/blog/what-to-do-without-codepush — migration options (via search, 2026-12-01)

## Related
- [[App Development MOC]]
- [[Shipping to the App Stores]] · [[Analytics Crash Reporting and Experiments]] · [[Configuration and Feature Flags]]
- [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]] · [[Mobile Frameworks]]
- [[Mobile Testing in Depth]] · [[Backend Services and Auth]] (force-update gate)
- [[Background Work on iOS and Android]]
- [[Auto-Update Options]] — the desktop equivalent
