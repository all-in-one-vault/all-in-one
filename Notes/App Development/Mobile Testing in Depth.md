---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-dev, mobile, testing, e2e, ci]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "A solo-dev mobile test strategy: what to unit, widget and E2E test, Maestro vs Detox vs Flutter integration_test vs Patrol, stable test IDs, flake control, device farms (Firebase Test Lab, BrowserStack, EAS Workflows, Maestro Cloud) and complete CI workflows for Expo and Flutter."
use-when: ["choosing an end-to-end test tool for an Expo or Flutter app", "writing Maestro flows or Flutter integration tests", "running tests on real devices in a device farm", "setting up CI that runs emulator tests on every pull request", "fixing flaky mobile UI tests", "deciding what needs manual testing on real phones before release"]
stack: [maestro, detox, flutter, integration_test, patrol, jest-expo, firebase-test-lab, browserstack, eas-workflows, github-actions]
level: intermediate
---

# Mobile Testing in Depth

> [!summary] TL;DR
> - **Shape for a solo dev:** many fast unit tests on logic (sync, entitlements, parsing), a handful of component/widget tests on tricky screens, and **3–8 E2E flows** on the money paths (onboarding → aha, create/edit offline, paywall open/close, sign-in). Manual real-device passes cover purchases, push, deep links and biometrics.
> - **Default E2E tool: Maestro** (YAML, black-box, works the same for Expo, Flutter and native; CLI 2.6.0 released 2026-05-25 with an MCP server since 2.5). Use **Detox** only for RN apps that need gray-box sync, and check it supports your RN version (its README lists RN 0.77–0.83 with New Architecture; the current RN 0.88 may be ahead of it).
> - **Flutter:** `flutter test` for unit/widget, `integration_test` for in-app flows, **Patrol 4.x** when a flow touches native UI (permission dialogs, notifications, WebViews). Maestro also works on Flutter through the semantics tree.
> - **Device farms:** Firebase Test Lab (Spark: 5 physical + 10 virtual runs/day; Blaze: 30 free physical minutes/day, then about $5/device-hour) for Android and Flutter; BrowserStack App Automate for Maestro, Flutter and Appium on real iPhones; EAS Workflows `maestro` jobs for Expo.
> - **Flake killers:** stable IDs (`testID` / `Semantics(identifier:)`), seeded state via deep link or launch argument, animations off, no real network in E2E, one retry max, and fail on the second flake.

## Use this note when
- You are adding UI tests to a mobile app, or your E2E suite is slow and flaky.
- **Read instead:** [[Solo Developer Testing Strategy]] for the cross-stack testing philosophy; [[Beta Testing and Manual QA]] for testers and manual scripts; [[Testing TypeScript, Python and Rust Code]] for Jest/Vitest detail; [[End-to-End Web Testing with Playwright]] for the web app; [[Offline-first and Sync]] for sync-specific test cases; [[In-app Purchases and Subscriptions]] for sandbox purchase testing.

## The mobile test pyramid (solo edition)

| Layer | Expo / RN | Flutter | Native | What to put here | Budget |
|---|---|---|---|---|---|
| Unit | Jest (`jest-expo`) | `flutter test` | XCTest / JUnit | Sync merge, entitlement rules, parsers, formatters, reducers | Hundreds, < 30 s total |
| Component / widget | React Native Testing Library | `testWidgets`, golden tests | SwiftUI previews + ViewInspector / Compose UI test | Forms, paywall states, empty/error states | Dozens, < 2 min |
| Integration (in-process) | – | `integration_test`, Patrol | XCUITest / Espresso | Flows that need the real app but not native dialogs | 5–15 |
| E2E (black-box) | Maestro, Detox | Maestro, Patrol | Maestro, XCUITest | Money paths across screens and app restarts | 3–8 flows |
| Manual on real devices | All | All | All | Purchases, push, deep links, biometrics, camera, low-end Android, accessibility pass | Each release |

Rules:
1. **Test logic below the UI.** If a bug can be caught by a unit test of `mergeRemote()`, don't write an E2E flow for it.
2. **E2E only what costs money when it breaks:** first-run onboarding, the core loop, sign-in, paywall reachable and dismissible, restore purchases visible.
3. **Every bug that reached users gets a test at the lowest layer that would have caught it.**

## Choosing an E2E tool

| Tool | How it works | Strengths | Weaknesses | Use when |
|---|---|---|---|---|
| **Maestro** | Black-box YAML flows via accessibility tree; built-in waits and retries | Same flows for RN, Flutter, native, web; quick to write; Maestro Studio recorder; MCP server so AI agents can drive a device (2.5+) | No access to app internals; complex logic needs JS scripts in flows | Default for almost everyone |
| **Detox** (Wix) | Gray-box: syncs with RN's JS thread, timers and network | Fewer explicit waits; very stable for RN; Jest runner | RN only; New Architecture support listed for RN 0.77–0.83 in the README; setup heavier | Large RN app with complex async UI, after confirming RN version support |
| **Flutter `integration_test`** | Runs tests inside the app process with `WidgetTester` | Official; full access to providers, fakes and keys; runs on Firebase Test Lab | Can't tap native permission dialogs, notifications or system settings | Flutter flows that stay inside Flutter UI |
| **Patrol** (LeanCode) | Extends `integration_test` with native automation (`$.platform.mobile`, `$.platform.android`, `$.platform.ios` in 4.x) | Handles permission dialogs, notifications, WebViews; test isolation per test; works with device farms | Extra CLI (`patrol_cli`) and native setup | Flutter flows that hit native UI |
| **Appium** | WebDriver protocol over XCUITest/UiAutomator2 | Any app, many languages, every device farm | Slow, verbose, flaky without care | Only if a farm or client requires it |
| **XCUITest / Espresso / Compose UI test** | Platform-native | Fastest and most reliable on their platform | One platform each; native languages | Native apps, or native modules inside cross-platform apps |

## Stable selectors

Text selectors break when you change copy or add a language (see [[Mobile Accessibility and Localisation for Expo and Flutter]]). Use IDs for anything a test taps.

Not run — check before use.
```tsx
// Expo / RN: testID becomes accessibilityIdentifier (iOS) and resource-id (Android)
<Pressable testID="loadout-save" accessibilityRole="button" accessibilityLabel="Save loadout" onPress={save}>
  <Text>Save</Text>
</Pressable>
```

Not run — check before use.
```dart
// Flutter: Semantics.identifier is exposed to Maestro/Appium as an ID; Key is for widget/integration tests
Semantics(
  identifier: 'loadout-save',
  button: true,
  label: 'Save loadout',
  child: FilledButton(key: const Key('loadout-save'), onPressed: save, child: const Text('Save')),
)
```

Keep IDs kebab-case and screen-prefixed (`paywall-close`, `paywall-plan-annual`). Never put user data in IDs.

## Maestro in practice

Project layout:

Not run — check before use.
```text
.maestro/
├─ config.yaml
├─ flows/
│  ├─ 01-onboarding.yaml
│  ├─ 02-create-loadout-offline.yaml
│  ├─ 03-paywall-open-close.yaml
│  └─ 04-sign-in-email.yaml
└─ subflows/
   ├─ fresh-launch.yaml
   └─ skip-onboarding.yaml
```

Not run — check before use.
```yaml
# .maestro/config.yaml
flows:
  - "flows/*"
executionOrder:
  continueOnFailure: false
```

Not run — check before use.
```yaml
# .maestro/subflows/fresh-launch.yaml
appId: ${APP_ID}
---
- launchApp:
    clearState: true          # wipes app data between flows
    permissions:
      notifications: deny     # deterministic: never shows the system prompt
- waitForAnimationToEnd
```

Not run — check before use.
```yaml
# .maestro/flows/02-create-loadout-offline.yaml
appId: ${APP_ID}
tags: [smoke, offline]
---
- runFlow: ../subflows/fresh-launch.yaml
- runFlow: ../subflows/skip-onboarding.yaml
- setAirplaneMode: enabled          # Android only; on iOS stub the network instead
- tapOn:
    id: "loadouts-new"
- tapOn:
    id: "loadout-name"
- inputText: "Raid build"
- tapOn:
    id: "loadout-save"
- assertVisible: "Raid build"
- stopApp
- launchApp                          # survives a restart
- assertVisible: "Raid build"
- setAirplaneMode: disabled
- takeScreenshot: offline-loadout
```

Not run — check before use.
```yaml
# .maestro/flows/03-paywall-open-close.yaml
appId: ${APP_ID}
tags: [smoke, revenue]
---
- runFlow: ../subflows/fresh-launch.yaml
- openLink: "loadoutpal://paywall?placement=test"    # deep link straight to the screen
- assertVisible:
    id: "paywall-plan-annual"
- assertVisible: "Restore purchases"
- assertVisible: "Terms"
- tapOn:
    id: "paywall-close"
- assertNotVisible:
    id: "paywall-plan-annual"
```

Run locally: `maestro test -e APP_ID=com.yourname.loadoutpal.e2e .maestro/` (an emulator or simulator must be running with the app installed). `maestro test --include-tags smoke` runs a subset. `maestro studio` opens the recorder.

**Flutter note:** Maestro reads Flutter's semantics tree, so `Semantics(identifier:)` or a visible label is required. Widgets without semantics are invisible to it.

## Detox (RN), if you choose it

Not run — check before use.
```js
// .detoxrc.js (shape; paths depend on your prebuild output)
module.exports = {
  testRunner: { args: { $0: "jest", config: "e2e/jest.config.js" }, jest: { setupTimeout: 120000 } },
  apps: {
    "android.release": {
      type: "android.apk",
      binaryPath: "android/app/build/outputs/apk/release/app-release.apk",
      testBinaryPath: "android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk",
      build: "cd android && ./gradlew assembleRelease assembleAndroidTest -DtestBuildType=release",
    },
  },
  devices: { emulator: { type: "android.emulator", device: { avdName: "Pixel_8_API_36" } } },
  configurations: { "android.emu.release": { device: "emulator", app: "android.release" } },
};
```

Not run — check before use.
```ts
// e2e/loadout.test.ts
describe("loadouts", () => {
  beforeAll(async () => { await device.launchApp({ newInstance: true, delete: true }); });
  it("creates a loadout", async () => {
    await element(by.id("loadouts-new")).tap();
    await element(by.id("loadout-name")).typeText("Raid build");
    await element(by.id("loadout-save")).tap();
    await expect(element(by.text("Raid build"))).toBeVisible();
  });
});
```

With Expo you need `npx expo prebuild` (or Expo's Detox config plugin) because Detox adds native test code. That's one reason Maestro is easier on Expo.

## Flutter integration tests and Patrol

Not run — check before use.
```dart
// integration_test/create_loadout_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:loadoutpal/app.dart';
import 'package:loadoutpal/data/providers.dart';
import '../test/fakes.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('create a loadout and see it in the list', (tester) async {
    await tester.pumpWidget(ProviderScope(
      overrides: [
        syncServiceProvider.overrideWithValue(FakeSyncService()),     // no real network
        purchasesProvider.overrideWithValue(FakePurchases(isPro: false)),
      ],
      child: const App(),
    ));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('loadouts-new')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('loadout-name')), 'Raid build');
    await tester.tap(find.byKey(const Key('loadout-save')));
    await tester.pumpAndSettle();

    expect(find.text('Raid build'), findsOneWidget);
  });
}
```

Run: `flutter test integration_test/ -d <device-id>` (add `--flavor e2e` if you use flavors).

Patrol for a flow with a native permission dialog:

Not run — check before use.
```dart
// patrol_test/reminder_permission_test.dart (Patrol 4.x API; check names against your version)
import 'package:patrol/patrol.dart';
import 'package:loadoutpal/main.dart' as app;

void main() {
  patrolTest('enabling event reminders grants notification permission', ($) async {
    await app.main();
    await $.pumpAndSettle();
    await $(#events_tab).tap();
    await $(#remind_me).tap();
    if (await $.platform.mobile.isPermissionDialogVisible()) {
      await $.platform.mobile.grantPermissionWhenInUse();
    }
    await $('Reminder set').waitUntilVisible();
  });
}
```

Run with `patrol test -t patrol_test/reminder_permission_test.dart`. Patrol 4.0 replaced the old `$.native` / `$.native2` entry points with `$.platform`; older tutorials use the deprecated names.

**Golden (screenshot) tests** in Flutter: `await expectLater(find.byType(PaywallScreen), matchesGoldenFile('goldens/paywall.png'));`. Generate on one OS (Linux in CI) with bundled fonts, otherwise text rendering differs between machines and every run fails.

## Making flows deterministic

| Cause of flake | Fix |
|---|---|
| Real network, real backend data | Point the `e2e` build at a stub server or in-app fakes; seed data through a deep link (`app://debug/seed?fixture=two-loadouts`) compiled only into e2e builds |
| Animations and transitions | Android: `adb shell settings put global window_animation_scale 0` (also `transition_animation_scale`, `animator_duration_scale`); RN: honour reduce-motion; Flutter: `timeDilation` in tests |
| System dialogs (notifications, tracking, location) | Pre-grant or deny via Maestro `permissions:` or Patrol; never rely on timing |
| Leftover state from a previous flow | `clearState: true` / `device.launchApp({ delete: true })` |
| Time-dependent UI ("ends in 3 days") | Inject a clock; set a fixed date in e2e builds |
| Purchases | Don't buy in CI. Fake the purchases layer in e2e builds; test real sandbox purchases manually |
| Slow CI emulators | Use x86_64 images with KVM, a warm AVD snapshot, and longer timeouts in CI only |
| Keyboard covering buttons | `hideKeyboard` before tapping; scroll into view |

Never add `sleep`/fixed waits as the fix. Wait for a visible condition instead.

## Device farms

| Service | Platforms | Frameworks | Free / price signal | Best for |
|---|---|---|---|---|
| **Firebase Test Lab** | Android physical + virtual; iOS physical | Robo (no code), Espresso/UiAutomator instrumentation, Flutter `integration_test`, XCTest; Game Loop | Spark: up to 15 runs/day (5 physical, 10 virtual). Blaze: 30 min/day physical and 60 min/day virtual free, then about $5/hour physical, $1/hour virtual | Android coverage on many models; Flutter integration tests |
| **BrowserStack App Automate** | Real iOS + Android | Maestro, Flutter integration tests (Android and iOS endpoints), Appium, Espresso, XCUITest, Detox (Android) | Paid plans; free trial minutes | Real iPhones for Maestro flows |
| **EAS Workflows** | iOS simulator, Android emulator | `maestro` job type chained after a `build` job | Usage-based on Expo plans | Expo apps, zero infra |
| **Maestro Cloud** | iOS simulator, Android emulator | Maestro | Paid | Parallel Maestro runs with dashboards |
| **AWS Device Farm** | Real devices | Appium, Espresso, XCUITest, Flutter via Appium | Per device-minute (**unverified** current rate) | Teams already on AWS |
| **Your own drawer of phones** | Whatever you own | Everything | Free | A cheap Android (2–3 GB RAM), a recent iPhone, an old iPhone on the minimum iOS |

**Robo test** is a free smoke test: upload the APK/AAB, Test Lab clicks around and reports crashes, with screenshots and a video. Run it on every release candidate.

## CI workflows

### Expo: Maestro on an Android emulator in GitHub Actions

Not run — check before use.
```yaml
# .github/workflows/e2e-android.yml
name: e2e-android
on:
  pull_request:
    paths: ["app/**", "src/**", ".maestro/**", "package.json"]
jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - run: npm ci
      - name: Enable KVM
        run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
      - name: Build release APK for e2e (local, no EAS)
        env: { APP_ENV: e2e }
        run: |
          npx expo prebuild --platform android --no-install
          cd android && ./gradlew assembleRelease --no-daemon
      - name: Install Maestro
        run: |
          curl -fsSL "https://get.maestro.mobile.dev" | bash
          echo "$HOME/.maestro/bin" >> "$GITHUB_PATH"
      - name: Run flows on emulator
        uses: reactivecircus/android-emulator-runner@v2     # community action
        with:
          api-level: 34
          arch: x86_64
          disable-animations: true
          script: |
            adb install android/app/build/outputs/apk/release/app-release.apk
            maestro test -e APP_ID=com.yourname.loadoutpal.e2e --include-tags smoke --format junit --output report.xml .maestro/
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: maestro-report, path: "report.xml" }
```

Installing tools with `curl | bash` runs remote code in CI; pin a Maestro version (`MAESTRO_VERSION` env var supported by the installer, **unverified**) or use a checksum-verified download (see [[Secure Auto-Update and Supply-Chain Safety]]).

For iOS, prefer the EAS Workflows file in [[Mobile Frameworks]] (build `e2e-test` profile → `maestro` job) so you don't pay for macOS runner minutes.

### Flutter: unit + widget on every PR, integration tests on Firebase Test Lab nightly

Not run — check before use.
```yaml
# .github/workflows/flutter-test-lab.yml
name: flutter-test-lab
on:
  schedule: [{ cron: "0 2 * * *" }]
  workflow_dispatch:
jobs:
  ftl:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - uses: subosito/flutter-action@v2          # community action
        with: { channel: stable, cache: true }
      - run: flutter pub get
      - name: Build app + test APKs
        run: |
          pushd android
          flutter build apk --flavor e2e --debug
          ./gradlew app:assembleE2eDebugAndroidTest app:assembleE2eDebug -Ptarget=`pwd`/../integration_test/create_loadout_test.dart
          popd
      - uses: google-github-actions/auth@v2
        with: { credentials_json: "${{ secrets.GCP_TEST_LAB_SA_KEY }}" }   # service account with Test Lab roles
      - uses: google-github-actions/setup-gcloud@v2
      - name: Run on Test Lab
        run: |
          gcloud firebase test android run --type instrumentation \
            --app build/app/outputs/apk/e2e/debug/app-e2e-debug.apk \
            --test build/app/outputs/apk/androidTest/e2e/debug/app-e2e-debug-androidTest.apk \
            --device model=MediumPhone.arm,version=34 \
            --timeout 10m --use-orchestrator
```

The Android side needs the `integration_test` instrumentation runner set up in `android/app/build.gradle.kts` and a small `MainActivityTest.java` as described in the `integration_test` README; Patrol's setup replaces that with its own runner. Device model IDs change; list them with `gcloud firebase test android models list`.

## What must be tested by hand on real devices

- [ ] **Purchases:** buy, cancel, restore on a fresh install, upgrade monthly → annual, refund (Apple sandbox / StoreKit config file; Play licence testers). See [[In-app Purchases and Subscriptions]].
- [ ] **Push:** permission prompt timing, foreground vs background vs killed, tapping a notification opens the right screen.
- [ ] **Deep links / Universal Links / App Links** from Notes, Messages and a browser, with the app installed and not installed.
- [ ] **Biometric lock**, app switcher privacy screen, screenshot blocking if used (see [[App Security Basics]]).
- [ ] **Low-end Android:** cold start, list scrolling, memory pressure (open the camera, come back), R8 release build.
- [ ] **Offline transitions:** airplane mode mid-sync, slow 3G (Android emulator network throttling, iOS Network Link Conditioner).
- [ ] **Accessibility:** VoiceOver and TalkBack pass, largest text size, dark mode, RTL pseudo-locale.
- [ ] **Upgrade path:** install the previous store version, add data, upgrade to the RC, data still there (catches migration bugs).

## Decision guide

| If… | Then… |
|---|---|
| Expo app, first E2E tests | Maestro + EAS Workflows (`maestro` job) |
| RN app with heavy async UI and a supported RN version | Detox for those screens, Maestro for the rest is fine |
| Flutter, flows stay inside Flutter | `integration_test` with provider overrides |
| Flutter, flows hit permissions/notifications | Patrol |
| Need many Android models | Firebase Test Lab (Robo + instrumentation) |
| Need real iPhones for Maestro | BrowserStack App Automate (or your own devices) |
| Budget is zero | Unit + widget tests in CI, Maestro locally before each release, Test Lab Spark Robo runs |
| A flow flakes twice in a week | Quarantine it (tag `flaky`, exclude from PR runs), fix the root cause within the week |

## Worked example

**App:** an Expo phone remote for an example Windows audio-switcher tray tool (it switches the PC's audio profile: output device + volume). The hard part to test is that it talks to a Windows PC. Goal: a CI suite that runs without a PC, plus a contract test that keeps the phone and the C# desktop app in agreement.

**Step 1 — split what needs the PC.** Unit tests (pairing QR parser, protocol parsing, access rules) need nothing. E2E flows need *something* that answers like the desktop app. Real-PC checks (firewall prompt, sleep, real audio-device switch) stay manual.

**Step 2 — a fake desktop for E2E.** A tiny Node server in the repo that answers the LAN API from fixture files. The `e2e` build points at it via a seeded pairing (deep link `audioremote://debug/pair?host=10.0.2.2&port=5730&token=e2e`, compiled only into e2e builds; `10.0.2.2` is the Android emulator's alias for the host machine).

Not run — check before use.

```ts
// e2e/fake-desktop.ts — run with: npx tsx e2e/fake-desktop.ts
import { createServer } from "node:http";
import profiles from "../protocol/fixtures/profiles.json" with { type: "json" };

const TOKEN = "e2e";
let applied: string | null = null;

createServer((req, res) => {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) { res.writeHead(401).end(); return; }
  if (req.method === "GET" && req.url === "/api/profiles") {
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(profiles));
    return;
  }
  if (req.method === "POST" && req.url === "/api/profiles/apply") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      applied = JSON.parse(body).profileId;
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: true, applied }));
    });
    return;
  }
  res.writeHead(404).end();
}).listen(5730, "0.0.0.0", () => console.log("fake desktop on :5730"));
```

**Step 3 — the Maestro flow.**

Not run — check before use.

```yaml
# .maestro/flows/05-apply-profile.yaml
appId: ${APP_ID}
tags: [smoke, companion]
---
- runFlow: ../subflows/fresh-launch.yaml
- openLink: "audioremote://debug/pair?host=10.0.2.2&port=5730&token=e2e"
- assertVisible:
    id: "profiles-status-connected"
- tapOn:
    id: "profile-apply-headset"
- assertVisible: "Applied on PC"
```

In the CI workflow above, start the fake server before the emulator step (`npx tsx e2e/fake-desktop.ts &`).

**Step 4 — contract test against the real desktop code.** The fixture `protocol/fixtures/profiles.json` is also used by an xUnit test in the desktop solution, so both sides parse the same bytes:

Not run — check before use.

```csharp
// desktop/tests/AudioSwitch.Protocol.Tests/FixtureTests.cs
using System.Text.Json;
using AudioSwitch.Protocol;
using Xunit;

public class FixtureTests
{
    [Fact]
    public void Profiles_fixture_deserialises_and_validates()
    {
        var json = File.ReadAllText(Path.Combine("..", "..", "..", "..", "..", "..", "protocol", "fixtures", "profiles.json"));
        var list = JsonSerializer.Deserialize<List<ProfileDto>>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        Assert.NotNull(list);
        Assert.All(list!, p => Assert.InRange(p.Volume, 0, 100));
    }
}
```

If someone changes the C# DTO or the TS types without updating the fixture, one side's tests fail. See [[Contract Testing Between App and Your Own API]] for the general pattern.

**Step 5 — manual real-PC checklist (per release).** First-run Windows Firewall prompt (Private allowed), PC asleep → phone shows "PC asleep or offline", guest Wi-Fi → clear message, two phones paired at once, revoke one from the desktop, real output switch audible on the chosen device.

## What great looks like (test suite acceptance bar)

- [ ] **PR feedback in < 10 minutes:** lint, typecheck, unit and component tests on every PR; E2E smoke on PRs that touch app code (or nightly if CI minutes are tight).
- [ ] **Money paths covered end to end:** onboarding → aha, core create/edit (including offline + restart), sign-in, paywall open/close with Restore visible, deep link to a detail screen.
- [ ] **Every screen state has a component test:** loading, empty, error, offline, success, and Pro vs free ([[Component State Matrix]]).
- [ ] **Accessibility asserted in tests:** queries by role and accessible name (RNTL) or `meetsGuideline` matchers (Flutter) on key screens.
- [ ] **Flake rate < 2%** over the last 50 runs; any flaky test is quarantined within a day and fixed within a week.
- [ ] **Release-like builds tested:** E2E runs on a release-configured build (R8, Hermes bytecode / Dart AOT).
- [ ] **Upgrade test** from the previous store version on each release candidate.
- [ ] **Manual device pass** recorded (date, devices, OS versions) for purchases, push, links, biometrics, accessibility.

## Component tests for paywall states (React Native Testing Library)

Not run — check before use.

```tsx
// src/purchases/__tests__/Paywall.test.tsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { Paywall } from "../Paywall";

jest.mock("react-native-purchases", () => ({
  __esModule: true,
  default: {
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(),
  },
}));
import Purchases from "react-native-purchases";

const annual = { identifier: "$rc_annual", product: { priceString: "£24.99", title: "Pro Annual" } };

test("shows store prices, restore and close", async () => {
  (Purchases.getOfferings as jest.Mock).mockResolvedValue({ current: { availablePackages: [annual] } });
  render(<Paywall onClose={jest.fn()} />);
  expect(await screen.findByRole("button", { name: /Pro Annual.*£24\.99/ })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Restore purchases" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Close" })).toBeOnTheScreen();
});

test("store unavailable shows retry, not an empty paywall", async () => {
  (Purchases.getOfferings as jest.Mock).mockRejectedValue(new Error("network"));
  render(<Paywall onClose={jest.fn()} />);
  expect(await screen.findByText(/Couldn't load prices/)).toBeOnTheScreen();
  fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(Purchases.getOfferings).toHaveBeenCalledTimes(2));
});

test("cancelling a purchase shows no error", async () => {
  (Purchases.getOfferings as jest.Mock).mockResolvedValue({ current: { availablePackages: [annual] } });
  (Purchases.purchasePackage as jest.Mock).mockRejectedValue({ userCancelled: true });
  render(<Paywall onClose={jest.fn()} />);
  fireEvent.press(await screen.findByRole("button", { name: /Pro Annual/ }));
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
});
```

Querying by role and name doubles as an accessibility check: if the test can't find "Restore purchases" as a button, VoiceOver users can't either.

## Native test snippets

Not run — check before use.

```swift
// Swift Testing (unit) — Xcode 16+
import Testing
@testable import LoadoutPal

@Test("Streak survives a daylight-saving change")
func streakAcrossDST() throws {
    let tz = TimeZone(identifier: "Europe/London")!
    let days = try ["2026-03-28", "2026-03-29", "2026-03-30"].map { try Day($0, tz: tz) }
    #expect(Streak.current(days: days, today: days.last!) == 3)
}

// XCUITest — launch arguments put the app in a deterministic state
final class PaywallUITests: XCTestCase {
    func testPaywallCloses() {
        let app = XCUIApplication()
        app.launchArguments += ["-uiTesting", "-seed", "free-user"]
        app.launch()
        app.buttons["upgrade"].tap()
        XCTAssertTrue(app.buttons["Restore Purchases"].waitForExistence(timeout: 5))
        app.buttons["paywall-close"].tap()
        XCTAssertFalse(app.buttons["Restore Purchases"].exists)
    }
}
```

```kotlin
// Compose UI test
@get:Rule val rule = createAndroidComposeRule<MainActivity>()

@Test fun paywall_showsRestoreAndCloses() {
    rule.onNodeWithTag("upgrade").performClick()
    rule.onNodeWithText("Restore purchases").assertIsDisplayed()
    rule.onNodeWithContentDescription("Close").performClick()
    rule.onNodeWithText("Restore purchases").assertDoesNotExist()
}
```

## Visual regression for mobile UI

| Stack | Tool | Notes |
|---|---|---|
| Flutter | Golden tests (`matchesGoldenFile`), `alchemist` package for multi-theme goldens | Generate on Linux CI with bundled fonts |
| React Native | Maestro `takeScreenshot` + an image-diff step in CI; Storybook for RN with screenshot addons | Keep device, OS image and font scale fixed |
| SwiftUI | Point-Free `swift-snapshot-testing` | Record per device size and dark mode |
| Compose | Roborazzi or Paparazzi (JVM screenshot tests) | Fast, no emulator |

Capture at least: light and dark, the largest text size, and one RTL pseudo-locale for each key screen. Screenshot tests protect the polish established against [[Sleek Mobile App UI References]] from regressions.

## Second worked example — testing a Flutter puzzle game

**Game:** an example Flutter puzzle game with seeded level generation, a hint economy (rewarded ads + IAP) and a daily puzzle.

| Layer | What | How |
|---|---|---|
| Unit | Board generator is deterministic per seed; solver confirms every generated level is solvable; scoring rules | `flutter test` with 1,000 seeds per run (property-style) |
| Unit | Daily puzzle rotates at local midnight across time zones and DST | Injected clock |
| Widget | Board renders 5 tile types with distinct shapes (colour-blind mode); semantics labels on cells | `testWidgets` + `meetsGuideline` |
| Golden | Level-complete screen in light/dark and largest text | `matchesGoldenFile` on Linux CI |
| Integration | Play level 1 to completion with scripted moves | `integration_test`, fake ads and purchases providers |
| Patrol | Notification permission for the daily puzzle reminder | Patrol `$.platform.mobile.grantPermissionWhenInUse()` |
| Manual | Rewarded ad shows and grants hints (test ad units), restore "remove ads", performance on a cheap Android | Device checklist |

Determinism matters more in games than in apps: seed every random generator from a value the test controls, and never call `DateTime.now()` directly in game logic. See [[Testing in Game Engines]] for engine-based games.

## Common AI mistakes when writing mobile tests

| Mistake | Fix |
|---|---|
| Selects elements by visible English text | `testID` / `Semantics(identifier:)` / test tags |
| Adds `sleep 5` or `await Future.delayed` to fix flakes | Wait for a condition; disable animations |
| Mocks so much that the test checks the mock | Mock the boundary (network, purchases), not your own logic |
| Writes E2E tests that hit the production backend | e2e build variant with stubs/fixtures |
| Tests only in debug | Release-like builds for E2E |
| Snapshot tests of whole screens for every PR without fixed fonts/devices | Fix environment; snapshot a few key screens |
| Ignores the purchase-cancel and offline paths | Add explicit cases |
| Suggests Detox for an RN version it doesn't support | Check the README support range first |

## Pitfalls
- **E2E for everything.** Slow, flaky suites get switched off. Keep E2E to the money paths.
- **Text selectors.** Break on copy changes and translation. Use IDs.
- **Testing debug builds only.** R8/ProGuard, Hermes bytecode and release config bugs only show in release. Run E2E on release-like builds.
- **Real backend in CI.** Shared test data drifts and rate limits hit. Fake or stub.
- **Retrying until green.** Hides real race conditions. One retry, then fail and investigate.
- **Ignoring the upgrade path.** Fresh-install tests never catch a broken SQLite migration.
- **Unpinned tool installs** (`curl | bash`) in CI. Pin versions.
- **Forgetting secrets hygiene:** Test Lab service-account keys belong in CI secrets, never in the repo (prefer Workload Identity Federation over JSON keys).
- **Detox on an unsupported RN version.** Check the README's supported range before upgrading RN.

## Checklist
- [ ] Unit tests on sync, entitlements and parsing run on every PR in under a minute.
- [ ] Widget/component tests for paywall, empty and error states.
- [ ] 3–8 E2E flows tagged `smoke`, using IDs, running on PRs or nightly.
- [ ] An `e2e` build variant with fakes, fixed clock and seed deep links (not shipped to stores).
- [ ] Robo test or farm run on each release candidate.
- [ ] Manual real-device checklist above done for each store release.
- [ ] Previous-version upgrade test done.

## Quick reference

| Task | Command |
|---|---|
| Run Maestro flows | `maestro test -e APP_ID=... .maestro/` |
| Only smoke flows | `maestro test --include-tags smoke .maestro/` |
| Record a flow | `maestro studio` |
| Flutter unit/widget | `flutter test` |
| Flutter integration | `flutter test integration_test/ -d <id>` |
| Update goldens | `flutter test --update-goldens` |
| Patrol | `patrol test -t patrol_test/x_test.dart` |
| Detox | `detox build -c android.emu.release && detox test -c android.emu.release` |
| Test Lab Robo | `gcloud firebase test android run --type robo --app app.apk` |
| Turn off animations | `adb shell settings put global animator_duration_scale 0` |

## FAQ

**Which E2E tool should I start with?**
Maestro: YAML flows that work the same on Expo, Flutter and native, with EAS Workflows and BrowserStack support. Add Detox or Patrol only for specific needs.

**How many E2E tests do I need?**
Three to eight flows on the paths that cost money when they break: onboarding, the core loop, sign-in, paywall open/close. Everything else belongs in unit and widget tests.

**Can I test in-app purchases in CI?**
Not real ones. Fake the purchases layer in e2e builds and test sandbox purchases by hand on real devices before each release.

**Why do my tests pass locally and fail in CI?**
Usually animations, slower emulators, leftover state or real network calls. Disable animations, clear state per flow, stub the network and wait on visible conditions, not sleeps.

**Does Detox support React Native 0.88?**
Its README listed New Architecture support for RN 0.77–0.83 when checked; confirm before relying on it for an RN 0.88 / Expo SDK 58 app.

**How do I test an app that needs my PC app running?**
Use a fake server that answers the LAN API from shared fixtures, plus a contract test on the desktop side; keep real-PC checks manual (worked example above).

**Is Firebase Test Lab free?**
The Spark plan allows a small number of runs per day; Blaze includes free daily minutes, then about $5 per physical device-hour. Robo tests need no test code.

**Should I run E2E on debug or release builds?**
Release-like builds: R8, Hermes bytecode and release config bugs only show there.

**Can an AI agent run my Maestro flows?**
Yes: Maestro's MCP server (since 2.5) lets agents drive a simulator or emulator. Keep flows in the repo so the agent runs the same checks you do, and review any flow it writes ([[Agentic Coding Workflow - Plan, Build, Verify]]).

**How do I test the UI at large text sizes automatically?**
Android: `adb shell settings put system font_scale 2.0` before a Maestro run. iOS simulator: set the content size category with `xcrun simctl ui booted content_size extra-extra-extra-large` (or accessibility sizes). Flutter widget tests: wrap with `MediaQuery(data: ...copyWith(textScaler: TextScaler.linear(2)))`.

**What about testing Expo OTA updates?**
Publish to a `preview` channel, install a preview build pointing at it, and run the smoke flows before promoting the update to `production`.

## Unverified / changes fast
- Maestro CLI current version after 2.6.0 (2026-05-25); Maven artifacts use a separate version line.
- Detox latest version (a listing says 20.51.3, 2026-05-30) and support for RN 0.84+ / 0.88.
- Patrol latest 4.x (docs exist for 4.11.0) and exact API names.
- Firebase Test Lab quotas and prices (official page is clear for Blaze; Spark wording varies between translations).
- AWS Device Farm and BrowserStack prices.
- Maestro installer version-pinning variable.
- Node's `import ... with { type: "json" }` syntax needs a recent Node (22+) and `tsx`; the fixture path depth in the xUnit test depends on your output folder layout.
- `simctl ui ... content_size` command, Roborazzi/Paparazzi/alchemist status and RNTL `toBeOnTheScreen` matcher are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Contract Testing Between App and Your Own API]] — keeping two clients and an API in agreement.
- [[Testing Mobile Companion Apps]] — companion-specific testing notes.
- [[Reference Repos - Mobile Apps]] — apps with real Maestro, Detox and Flutter test suites.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — the kinds of failures tests should catch.
- Maestro docs: https://docs.maestro.dev/
- Flutter integration tests: https://docs.flutter.dev/testing/integration-tests
- Firebase Test Lab pricing and quotas: https://firebase.google.com/docs/test-lab/usage-quotas-pricing

## Sources
- https://maestro.dev/blog/maestro-cli-v2-6-0 — Maestro 2.6.0 (2026-05-25), Maestro Viewer (checked 2026-11)
- https://maestro.dev/blog/changelog — Maestro release history, MCP server in 2.5 (checked 2026-11)
- https://github.com/wix/Detox — README: New Architecture support for RN 0.77–0.83 (checked 2026-11)
- https://pub.dev/documentation/patrol/4.11.0/ and https://patrol.leancode.co/v4 — Patrol 4 `$.platform` API replacing `$.native` (checked 2026-11)
- https://firebase.google.com/docs/test-lab/usage-quotas-pricing — Spark run quotas, Blaze free minutes and hourly prices (checked 2026-11)
- https://www.browserstack.com/docs/app-automate/maestro/get-started/execute-tests — Maestro on BrowserStack (checked 2026-11)
- https://www.browserstack.com/docs/app-automate/flutter/execute-tests — Flutter integration tests on BrowserStack (checked 2026-11)
- https://docs.flutter.dev/testing/integration-tests — `integration_test` setup (from knowledge, not re-fetched)

- https://callstack.github.io/react-native-testing-library/ (general knowledge, not re-fetched)
- https://github.com/pointfreeco/swift-snapshot-testing (general knowledge, not re-fetched)

## Related
- [[Component State Matrix]] · [[Testing in Game Engines]] · [[Sleek Mobile App UI References]] · [[Agentic Coding Workflow - Plan, Build, Verify]]
- [[Solo Developer Testing Strategy]] · [[Beta Testing and Manual QA]] · [[Testing TypeScript, Python and Rust Code]] · [[End-to-End Web Testing with Playwright]] · [[Mobile Frameworks]] · [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]] · [[Offline-first and Sync]] · [[In-app Purchases and Subscriptions]] · [[Testing & Quality MOC]] · [[App Development MOC]]
