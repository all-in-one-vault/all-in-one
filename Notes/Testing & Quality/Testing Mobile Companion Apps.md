---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, mobile, maui, react-native, expo, flutter, e2e]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How a solo dev tests a phone companion app in .NET MAUI, Expo/React Native or Flutter: unit and component tests, Maestro/Detox/Appium/Patrol end-to-end flows, emulators vs real devices, device farms and GitHub Actions or EAS CI files."
use-when: ["adding tests to a .NET MAUI, Expo/React Native or Flutter companion app", "choosing between Maestro, Detox, Appium and Patrol for mobile E2E", "running Android emulators or iOS simulators in CI", "deciding when to pay for a device farm", "testing pairing, sync or deep links between a desktop app and its phone companion"]
stack: [dotnet-maui, csharp, react-native, expo, typescript, flutter, dart, maestro, detox, appium, github-actions]
level: intermediate
verified: 2026-11-28
---

# Testing Mobile Companion Apps

> [!summary] TL;DR
> - Put **all logic in a plain library** (a `net11.0` class library for MAUI, plain TS modules for Expo, pure Dart for Flutter) and unit test it on the PC with no emulator. That is 80% of your safety net.
> - Component level: **React Native Testing Library + `jest-expo`** for Expo; **`flutter_test` widget tests** for Flutter; **view-model tests** for MAUI (the MAUI views themselves are thin).
> - E2E default: **Maestro** (YAML flows, works for all three stacks, runs on EAS Workflows). Use **Detox** only for a bare React Native app that needs grey-box sync; **Appium 3** when you need one WebDriver suite across MAUI/native; **Patrol** or `integration_test` for Flutter-only.
> - Keep **3–6 E2E flows**: first launch/onboarding, pair with the desktop app, the core job, offline then reconnect, paywall open/close, deep link.
> - Emulators in CI for every PR (Android on Linux with KVM; iOS needs a macOS runner). **Real devices before every store release**: one cheap Android, one older iPhone, minimum. Device farms only when crash reports point at hardware you don't own.

## Use this note when

- You are building a phone app that talks to your desktop app or your own API (remote control, stats viewer, notifications, licence view) and need tests.
- You are picking a mobile E2E tool or wiring emulators into CI.
- **Read instead:** framework choice and versions → [[Mobile Frameworks]]; the build itself → [[Mobile Companion Apps Build Guide]] and [[Mobile App Build Walkthrough with Expo]]; pairing and sync design → [[Cross-platform Companion Apps]] and [[Offline-first and Sync]]; the API contract between phone and server → [[Contract Testing Between App and Your Own API]]; store submission → [[Shipping to the App Stores]]; general E2E rules → [[End-to-End Web Testing with Playwright]].

## The shape of a mobile test suite

Mobile E2E is slow (30–120 s per flow), flaky on shared CI hardware, and needs a built binary. So the pyramid matters more here than anywhere else in this section ([[Solo Developer Testing Strategy]]).

| Layer | What it covers | Runs on | Speed | Count for a companion app |
|---|---|---|---|---|
| Unit | Parsing, protocol messages, pairing codes, sync merge, settings rules, formatting | PC, no device | ms | 100s |
| Component / widget | One screen renders the right states (loading, empty, error, offline), buttons call the right thing | PC, simulated renderer | 10s of ms | 20–60 |
| Integration | Real HTTP client against a local fake server, real SQLite, real secure-storage wrapper | PC or emulator | seconds | 10–20 |
| E2E | Built app on emulator/device, user taps through | Emulator, device, farm | 30–120 s each | 3–6 |
| Manual on real devices | Notch, keyboard, haptics, push, camera/QR, background kill, battery saver | Your phones | minutes | A checklist per release |

### What companion apps break on (test these on purpose)

| Risk | Where to test it |
|---|---|
| Pairing code/QR parse and expiry | Unit (pure function with a fake clock) |
| Desktop app offline, wrong version, LAN blocked | Unit for the state machine ([[State Machines for Apps and Games]]) + one E2E flow against a fake server |
| API shape drift between phone and server | Contract tests ([[Contract Testing Between App and Your Own API]]) |
| Token storage and logout wipe | Integration on an emulator (Keychain/Keystore are real there) |
| App killed in background, resumed hours later | Manual + one Maestro flow using `stopApp`/`launchApp` |
| Deep link opens the right screen | E2E (`openLink` in Maestro) |
| Small screen, large font, dark mode | Component tests with size/font variants + manual pass |
| Push notification tap | Manual on device (simulators are unreliable for push) |

## Unit and component tests per stack

### .NET MAUI

MAUI views are hard to unit test, so make them dumb. Put view models and services in a **separate `net11.0` class library** (no `-android`/`-ios` TFM) and test that with xUnit v3 like any desktop app ([[Unit Testing in .NET]], [[Testing MVVM View Models]]).

Not run — check before use.
```text
MyCompanion.sln
├─ src/MyCompanion.Core/        net11.0        view models, protocol, sync, no MAUI refs
├─ src/MyCompanion.App/         net11.0-android;net11.0-ios   MAUI views, platform services
├─ tests/MyCompanion.Core.Tests/ net11.0       xUnit v3, runs on Windows in seconds
└─ tests/MyCompanion.UiTests/    net11.0       Appium (optional)
```

Not run — check before use.
```csharp
// tests/MyCompanion.Core.Tests/PairingViewModelTests.cs
using Microsoft.Extensions.Time.Testing;
using NSubstitute;
using Shouldly;
using Xunit;

public sealed class PairingViewModelTests
{
    private readonly IDesktopLink _link = Substitute.For<IDesktopLink>();
    private readonly FakeTimeProvider _time = new(DateTimeOffset.Parse("2026-11-28T10:00:00Z"));

    [Fact]
    public async Task Expired_code_is_rejected_without_calling_the_desktop()
    {
        var vm = new PairingViewModel(_link, _time);
        vm.Code = PairingCode.Create("ABC123", issuedAt: _time.GetUtcNow()).ToString();

        _time.Advance(TimeSpan.FromMinutes(6)); // codes live 5 minutes
        await vm.PairCommand.ExecuteAsync(null);

        vm.Error.ShouldBe("That code has expired. Show a new one on your PC.");
        await _link.DidNotReceiveWithAnyArgs().PairAsync(default!, default);
    }

    [Fact]
    public async Task Desktop_offline_shows_retry_state()
    {
        _link.PairAsync(Arg.Any<string>(), Arg.Any<CancellationToken>())
             .Returns(Task.FromException<PairResult>(new DesktopUnreachableException()));
        var vm = new PairingViewModel(_link, _time) { Code = "ABC123" };

        await vm.PairCommand.ExecuteAsync(null);

        vm.State.ShouldBe(PairingState.DesktopUnreachable);
        vm.RetryCommand.CanExecute(null).ShouldBeTrue();
    }
}
```

Platform services (secure storage, connectivity, notifications) go behind interfaces: `ISecureStore` wraps `SecureStorage.Default`, `INetworkStatus` wraps `Connectivity.Current`. Fakes in tests; real ones only on device ([[Test Doubles Mocking and OS Seams]]).

### Expo / React Native

Use **`jest-expo`** (preset that mocks native modules) with **React Native Testing Library** (`@testing-library/react-native`). Expo's docs still show Jest, not Vitest, for app components (**unverified** whether Vitest support has improved by 2026-11). Plain logic modules can use Vitest ([[Testing TypeScript, Python and Rust Code]]).

Not run — check before use.
```json
// package.json (fragment)
{
  "scripts": { "test": "jest", "test:ci": "jest --ci --coverage" },
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)"
    ]
  }
}
```

Not run — check before use.
```tsx
// src/features/stats/__tests__/StatsScreen.test.tsx
import { render, screen, userEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatsScreen } from "../StatsScreen";
import * as api from "../../../api/client";

jest.mock("../../../api/client");

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

test("shows offline banner and retry when the desktop is unreachable", async () => {
  jest.mocked(api.getStats).mockRejectedValueOnce(new api.DesktopUnreachableError());
  jest.mocked(api.getStats).mockResolvedValueOnce({ fps: 144, gpuTempC: 61 });

  renderWithQuery(<StatsScreen />);

  expect(await screen.findByText(/can't reach your PC/i)).toBeOnTheScreen();
  await userEvent.press(screen.getByRole("button", { name: /retry/i }));
  expect(await screen.findByText("144 FPS")).toBeOnTheScreen();
});
```

Rules: query by role and text (same idea as Playwright), never by test IDs unless there's no accessible name; give every tappable element an `accessibilityLabel` anyway, because Maestro and screen readers both use it.

### Flutter

`flutter_test` ships with the SDK. **Widget tests** pump a widget into a fake renderer, are fast, and are where most Flutter UI tests should live. Golden (screenshot) tests use `matchesGoldenFile`; generate goldens on one OS only (fonts render differently per OS).

Not run — check before use.
```dart
// test/stats_screen_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:my_companion/stats/stats_screen.dart';
import 'package:my_companion/api/desktop_client.dart';

class MockDesktopClient extends Mock implements DesktopClient {}

void main() {
  testWidgets('offline banner then retry shows stats', (tester) async {
    final client = MockDesktopClient();
    var calls = 0;
    when(() => client.getStats()).thenAnswer((_) async {
      calls++;
      if (calls == 1) throw DesktopUnreachable();
      return const Stats(fps: 144, gpuTempC: 61);
    });

    await tester.pumpWidget(MaterialApp(home: StatsScreen(client: client)));
    await tester.pumpAndSettle();

    expect(find.textContaining("can't reach your PC"), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, 'Retry'));
    await tester.pumpAndSettle();
    expect(find.text('144 FPS'), findsOneWidget);
  });
}
```

Flutter 3.50 deprecated the bundled Material library in favour of the `material_ui` package ([[Mobile Frameworks]]); imports in tests may need `dart fix` after upgrading (**unverified** exact import paths).

## End-to-end: choosing the tool

| Tool | Stacks | How it works | Strengths | Weak spots |
|---|---|---|---|---|
| **Maestro** (CLI 2.x) | Any: MAUI, RN/Expo, Flutter, native | Black-box, drives the accessibility tree; YAML flows | Easiest to write, built-in waiting, runs on EAS Workflows and Maestro Cloud, Maestro Studio for recording | Black-box only; no app internals; iOS needs macOS |
| **Detox** 20.x | React Native (bare or Expo prebuild) | Grey-box: waits for RN bridge, timers and network to go idle | Least flaky for RN when set up; JS tests | Setup is heavy (native build config); RN only |
| **Appium 3** | Anything, via drivers (UiAutomator2, XCUITest, Espresso) | WebDriver protocol, write tests in C#/TS/Python | One suite across stacks; C# client for a .NET dev; device farms all support it | Slowest, most setup; Appium 3 needs Node 20.19+ and matching driver majors |
| **Patrol** / `integration_test` | Flutter | Runs Dart tests inside the app; Patrol adds native permission dialogs, notifications | Same language as app, finds widgets by key | Flutter only |

**Default:** Maestro for all three stacks. Add Detox only if a bare RN app's Maestro flows are flaky around animations. Use Appium only if you want C# E2E tests for a MAUI app or a farm requires it.

### Maestro flows

Install: `curl -fsSL "https://get.maestro.mobile.dev" | bash` (macOS/Linux/WSL; on Windows, Maestro runs Android flows natively per its docs, **unverified** for 2.x). Put flows in `.maestro/`.

Not run — check before use.
```yaml
# .maestro/01_pair_with_desktop.yaml
appId: com.yourname.companion
env:
  PAIR_CODE: ${PAIR_CODE || "TEST01"}   # fake desktop server accepts TEST01
tags: [smoke]
---
- clearState
- launchApp
- assertVisible: "Pair with your PC"
- tapOn: "Enter code"
- inputText: ${PAIR_CODE}
- tapOn: "Pair"
- extendedWaitUntil:
    visible: "Connected to TEST-PC"
    timeout: 15000
- takeScreenshot: paired
```

Not run — check before use.
```yaml
# .maestro/02_offline_then_reconnect.yaml
appId: com.yourname.companion
tags: [smoke]
---
- launchApp
- runFlow: subflows/ensure_paired.yaml
- setAirplaneMode: enabled        # Android only
- assertVisible: "Can't reach your PC"
- setAirplaneMode: disabled
- tapOn: "Retry"
- assertVisible:
    text: ".*FPS"
- stopApp
- launchApp                       # cold start keeps the pairing
- assertNotVisible: "Pair with your PC"
```

Not run — check before use.
```yaml
# .maestro/03_deep_link.yaml
appId: com.yourname.companion
---
- launchApp
- openLink: "companion://profile/raid-build"
- assertVisible: "Raid build"
```

Run: `maestro test .maestro/ --include-tags smoke --format junit --output report.xml`.

### Detox (bare React Native)

Not run — check before use.
```ts
// e2e/pairing.test.ts  (Detox 20, Jest runner)
import { by, device, element, expect } from "detox";

describe("pairing", () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true, delete: true, launchArgs: { apiBase: "http://10.0.2.2:5099" } });
  });

  it("pairs with a valid code", async () => {
    await element(by.label("Enter code")).typeText("TEST01");
    await element(by.label("Pair")).tap();
    await waitFor(element(by.text("Connected to TEST-PC"))).toBeVisible().withTimeout(15000);
  });
});
```

`10.0.2.2` is the Android emulator's alias for the host machine; iOS simulators use `localhost`.

### Appium 3 from C# (MAUI)

Not run — check before use.
```csharp
// tests/MyCompanion.UiTests/PairingFlow.cs  — Appium.WebDriver 8.x (unverified version)
using OpenQA.Selenium.Appium;
using OpenQA.Selenium.Appium.Android;
using Xunit;

public sealed class PairingFlow : IDisposable
{
    private readonly AndroidDriver _driver;

    public PairingFlow()
    {
        var o = new AppiumOptions { PlatformName = "Android", AutomationName = "UiAutomator2" };
        o.App = Path.GetFullPath("artifacts/com.yourname.companion-Signed.apk");
        o.AddAdditionalAppiumOption("appium:newCommandTimeout", 120);
        _driver = new AndroidDriver(new Uri("http://127.0.0.1:4723"), o, TimeSpan.FromSeconds(120));
        _driver.Manage().Timeouts().ImplicitWait = TimeSpan.FromSeconds(10);
    }

    [Fact]
    public void Pairs_with_test_code()
    {
        // MAUI: AutomationId="PairCodeEntry" becomes the resource-id / accessibility id
        _driver.FindElement(MobileBy.AccessibilityId("PairCodeEntry")).SendKeys("TEST01");
        _driver.FindElement(MobileBy.AccessibilityId("PairButton")).Click();
        Assert.NotNull(_driver.FindElement(MobileBy.AccessibilityId("ConnectedLabel")));
    }

    public void Dispose() => _driver.Quit();
}
```

Set `AutomationId` on every MAUI control a test touches (same rule as WPF AutomationIds in [[UI Automation for Desktop and Web]]).

## Testing the desktop link without the desktop

The companion's E2E tests should not need your real Windows app running. Ship a **fake desktop server**: a tiny ASP.NET Core minimal API (or Node script) that implements the same endpoints/WebSocket messages with canned data and accepts code `TEST01`. Point the app at it with a build-time variable (`EXPO_PUBLIC_API_BASE`, a MAUI `appsettings.e2e.json`, a Flutter `--dart-define=API_BASE=`). Keep the fake honest with a contract test against the real desktop host ([[Contract Testing Between App and Your Own API]]). Never ship the `e2e` profile to stores: guard it with a build flag and check it in the release checklist.

## Emulators vs real devices vs farms

| Option | Good for | Misses | Cost |
|---|---|---|---|
| Android emulator (API 34–36 image) | PR CI, most flows, airplane mode, deep links | OEM skins, real GPU, battery savers killing your app, Bluetooth | Free; needs KVM (Linux runner) or HAXM/WHPX on Windows |
| iOS simulator | PR CI on macOS | Push (partially), camera, real Keychain behaviour on restore, performance | Free locally on a Mac; macOS CI minutes cost ~10x Linux on GitHub (**unverified** multiplier) |
| Your own devices | Release sign-off, push, QR camera, background kill | Breadth | One-off hardware |
| Device farm (Firebase Test Lab, AWS Device Farm, BrowserStack App Automate, Maestro Cloud) | Crash on a model you don't own, OS-version spread | Your fake server must be reachable from the farm | Free quotas to monthly plans; check current prices (**changes fast**) |

Minimum real-device set for a solo dev: one low-end Android (Samsung A-series class, aggressive battery saver), one iPhone two generations old on the oldest iOS you support. Borrowing beta testers' phones counts ([[Beta Testing and Manual QA]]).

Farm tip: farms run your binary somewhere else, so `10.0.2.2` and LAN IPs won't work. Deploy the fake server to a staging URL, or use the farm's tunnel feature.

## CI

### Android emulator on GitHub Actions (Maestro, any stack)

Not run — check before use.
```yaml
# .github/workflows/mobile-e2e-android.yml
name: mobile-e2e-android
on: [pull_request]
jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v7
      - name: Enable KVM
        run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
      - uses: actions/setup-java@v5
        with: { distribution: temurin, java-version: "17" }
      # Build step: pick ONE for your stack
      - name: Build APK (Expo prebuild)
        run: |
          npm ci
          npx expo prebuild --platform android --no-install
          cd android && ./gradlew assembleRelease
      - name: Start fake desktop server
        run: |
          dotnet run --project tools/FakeDesktop --urls http://0.0.0.0:5099 &
      - name: Install Maestro
        run: |
          curl -fsSL "https://get.maestro.mobile.dev" | bash
          echo "$HOME/.maestro/bin" >> "$GITHUB_PATH"
      - name: Run flows on emulator
        uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 34
          arch: x86_64
          target: google_apis
          disable-animations: true
          script: |
            adb install android/app/build/outputs/apk/release/app-release.apk
            maestro test .maestro/ --include-tags smoke --format junit --output maestro-report.xml
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: maestro-results
          path: |
            maestro-report.xml
            ~/.maestro/tests/**
```

### Unit tests for all three stacks

Not run — check before use.
```yaml
# .github/workflows/mobile-unit.yml
name: mobile-unit
on: [push, pull_request]
jobs:
  maui-core:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { dotnet-version: "11.0.x" }
      - run: dotnet test tests/MyCompanion.Core.Tests -c Release   # no MAUI workload needed
  expo:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci && npm run test:ci
  flutter:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: subosito/flutter-action@v2
        with: { channel: stable, cache: true }
      - run: flutter pub get && flutter test --coverage
```

### Expo: E2E on EAS Workflows

Expo's EAS Workflows can chain a build into a `maestro` job (shape in [[Mobile Frameworks]]). That avoids macOS runner costs for iOS simulator flows, at the price of EAS build credits. Use a dedicated `e2e-test` build profile with `"android": { "buildType": "apk" }` and `"ios": { "simulator": true }`.

## Making an AI agent prove a mobile change

Mobile work is easy to claim and hard to see. Ask for artefacts, not adjectives:

| Claim | Evidence |
|---|---|
| "Logic works" | Unit test summary (`flutter test`, `jest`, `dotnet test`) pasted verbatim |
| "Screen works" | Widget/component test output, plus a Maestro flow run with `takeScreenshot` images saved under `artifacts/` |
| "Works on Android" | Maestro or Detox run on an emulator with the API level stated (for example API 35), plus `adb logcat` excerpt with no `FATAL EXCEPTION` |
| "Works on iOS" | Simulator run with device and iOS version stated; a real-device check is a human task |
| "Accessible" | Guideline tests ([[Accessibility Testing for Windows Apps]] has Flutter `meetsGuideline` code) plus a human TalkBack/VoiceOver pass |
| "Purchases work" | Tests against a fake store layer, plus a sandbox purchase done by a human (worked example below) |

Maestro can save screenshots during a flow:

Not run — check before use.
```yaml
# .maestro/05_paywall_screens.yaml
appId: com.example.habits
---
- launchApp:
    clearState: true
- tapOn: "Go Premium"
- assertVisible: "Unlock all habits"
- takeScreenshot: artifacts/paywall-light
- tapOn:
    id: "close-paywall"
- assertVisible: "Today"
```

Upload `artifacts/` from CI so the screenshots are part of the PR evidence. Maestro CLI 2.13.0 was the newest release on 2026-12-01.

## Pre-launch automated checks from the stores

- **Google Play pre-launch report:** when you upload to a testing track, Play can run the build on real devices with an automated crawler and report crashes, accessibility suggestions and screenshots (**unverified** current device counts and opt-in settings). Read it before promoting to production.
- **Firebase Test Lab:** Robo tests (crawler) and instrumented tests on real and virtual devices; free daily quota on the Spark plan as last read (**unverified**).
- **Apple:** no automated crawler; TestFlight builds plus Xcode Organizer crash and energy reports.

These find "crashes on launch on a Samsung with Android 13" problems that emulators miss, at no setup cost.

## Permission flows

Every runtime permission (notifications, camera, location, exact alarms, Bluetooth for a desktop pairing feature) has three states to test: granted, denied, and "denied permanently / don't ask again". Unit-test the logic behind a permission seam (`PermissionService.status()`), and cover "denied" in one Maestro flow on Android (run `adb shell pm revoke <package> <permission>` in the CI step before starting the flow) and a manual check on iOS, where the simulator can be reset with `xcrun simctl privacy <device> reset all <bundle-id>` (**unverified** exact syntax).

## Decision guide

| If… | Then… |
|---|---|
| Logic lives in views | Move it to a view model / hook / Dart class first; test that |
| Expo app, first E2E | Maestro, 3 flows, on EAS Workflows or the Android emulator job above |
| Bare RN app with lots of animation and flaky Maestro runs | Try Detox (grey-box sync) |
| MAUI app and you want tests in C# | Appium 3 + UiAutomator2/XCUITest drivers; otherwise Maestro |
| Flutter-only and you need system dialogs | Patrol; otherwise `integration_test` or Maestro |
| No Mac | Android E2E in CI; iOS covered by EAS Workflows, a cloud Mac, or manual on a borrowed iPhone |
| Crash only on one phone model | One-off device-farm run on that model |
| Desktop app changes its API | Contract test, not more E2E |

## Checklist

- [ ] Core logic in a stack-neutral library with fast unit tests
- [ ] Every screen tested for loading, empty, error, offline states
- [ ] Every tappable control has an accessibility label / `AutomationId` / widget `Key`
- [ ] Fake desktop server + build profile pointing at it; e2e profile can't ship
- [ ] 3–6 Maestro (or chosen tool) flows tagged `smoke`, run on every PR (Android at least)
- [ ] Animations disabled on CI emulators
- [ ] Real-device pass before each store release: low-end Android + older iPhone, large font, dark mode, kill-and-resume, push tap, QR scan
- [ ] Contract test between companion and desktop/API
- [ ] Test reports and screenshots uploaded as CI artifacts

- [ ] Every purchase outcome (success, pending, cancelled, failed, unavailable, restore, refund) has a unit test
- [ ] Store pre-launch report (Play) read before promotion; sandbox purchases recorded in the QA log
- [ ] Maestro flows save screenshots to uploaded CI artefacts

### What great looks like

- 80% of the safety net runs on a PC in seconds; 3–6 Maestro flows run on an emulator per PR.
- Each release is checked on at least one low-end Android and one older iPhone, recorded in the QA log.
- Purchases, permissions and offline sync have tests for their failure states, not only success.
- Crash-free users per release are tracked from Play vitals / Organizer / your crash SDK.

## Quick reference

| Task | Command |
|---|---|
| Maestro, one flow | `maestro test .maestro/01_pair_with_desktop.yaml` |
| Maestro, record a flow | `maestro studio` |
| Maestro, by tag | `maestro test .maestro/ --include-tags smoke` |
| Detox build + test | `detox build -c android.emu.release && detox test -c android.emu.release` |
| Appium 3 server + driver | `npm i -g appium && appium driver install uiautomator2 && appium` |
| Flutter widget tests | `flutter test` |
| Flutter on device | `flutter test integration_test/` |
| Expo unit tests | `npx jest --watch` |
| Emulator list | `emulator -list-avds` · `adb devices` |
| Host from Android emulator | `10.0.2.2` |

## Worked example

**Target: offline logging in an Expo workout-tracker app.** Not every mobile app is a companion: this one stands alone and syncs to its own API. Users log sets in a gym basement with no signal; the app queues writes and syncs later. Bugs here lose data silently: a set logged offline vanishes, or appears twice after a flaky reconnect.

**Step 1 — the queue is a plain TypeScript module** (no React, no Expo imports), so it runs under Jest with `jest-expo` or under Vitest.

Not run — check before use.
```ts
// src/sync/outbox.ts
export type Op = { id: string; kind: "logSet"; payload: { exercise: string; reps: number; kg: number }; at: number };
export interface Storage { load(): Promise<Op[]>; save(ops: Op[]): Promise<void> }
export interface Api { push(ops: Op[]): Promise<{ accepted: string[] }> }

export class Outbox {
  constructor(private storage: Storage, private api: Api) {}

  async add(op: Op) {
    const ops = await this.storage.load();
    if (!ops.some((o) => o.id === op.id)) ops.push(op);      // idempotent add
    await this.storage.save(ops);
  }

  // Sends queued ops; removes only those the server confirmed. Safe to call repeatedly.
  async flush(): Promise<number> {
    const ops = await this.storage.load();
    if (ops.length === 0) return 0;
    const { accepted } = await this.api.push(ops);            // throws when offline
    const left = ops.filter((o) => !accepted.includes(o.id));
    await this.storage.save(left);
    return accepted.length;
  }
}
```

Not run — check before use.
```ts
// src/sync/outbox.test.ts  (Jest via jest-expo, or Vitest — same API with vi.fn)
import { Outbox, type Op } from "./outbox";

function memory() { let ops: Op[] = []; return { load: async () => structuredClone(ops), save: async (o: Op[]) => { ops = structuredClone(o); }, peek: () => ops }; }
const set = (id: string): Op => ({ id, kind: "logSet", payload: { exercise: "squat", reps: 5, kg: 100 }, at: 1 });

test("offline flush keeps everything queued", async () => {
  const store = memory();
  const box = new Outbox(store, { push: async () => { throw new Error("Network request failed"); } });
  await box.add(set("a")); await box.add(set("b"));
  await expect(box.flush()).rejects.toThrow();
  expect(store.peek().map((o) => o.id)).toEqual(["a", "b"]);
});

test("partial acceptance removes only confirmed ops", async () => {
  const store = memory();
  const box = new Outbox(store, { push: async () => ({ accepted: ["a"] }) });
  await box.add(set("a")); await box.add(set("b"));
  expect(await box.flush()).toBe(1);
  expect(store.peek().map((o) => o.id)).toEqual(["b"]);
});

test("adding the same op twice (double tap) queues it once", async () => {
  const store = memory();
  const box = new Outbox(store, { push: async () => ({ accepted: [] }) });
  await box.add(set("a")); await box.add(set("a"));
  expect(store.peek()).toHaveLength(1);
});
```

The server must also be idempotent on `id` — the response to a push can be lost after the server stored it, and the retry resends the same ops. That's a server integration test ([[Integration Tests with SQLite and Testcontainers]]) plus a contract test for the push shape ([[Contract Testing Between App and Your Own API]]).

**Step 2 — component test the states the user sees** with React Native Testing Library: "3 sets waiting to sync" badge when the outbox has items, "All synced" after a successful flush, and an accessible label on the badge so Maestro and screen readers can find it.

**Step 3 — one Maestro flow for the real thing** (Android emulator in CI, airplane mode is Android-only):

Not run — check before use.
```yaml
# .maestro/04_offline_logging.yaml
appId: com.example.workouts
tags: [smoke]
---
- launchApp: { clearState: true }
- runFlow: subflows/sign_in_test_user.yaml
- setAirplaneMode: enabled
- tapOn: "Log set"
- inputText: "5"
- tapOn: "Save"
- assertVisible: "1 set waiting to sync"
- stopApp                        # app killed while offline
- launchApp
- assertVisible: "1 set waiting to sync"
- setAirplaneMode: disabled
- extendedWaitUntil:
    visible: "All synced"
    timeout: 20000
```

**Step 4 — the manual device pass** covers what emulators fake badly: a Samsung phone with default battery saver (does the background sync ever run?), iOS backgrounding, and a slow 3G network profile where the push succeeds but the response is lost (the duplicate case).

**Step 5 — where storage lives:** `Storage` is backed by `expo-sqlite` or MMKV in the app; test the real adapter once in an integration test on the emulator, and keep the logic tests on the in-memory fake.

### Second worked example: in-app purchases in a Flutter habit tracker

**Target:** a Flutter app with a "Premium" subscription through the `in_app_purchase` plugin (or RevenueCat). Risks: paying users not unlocked, unlocked users who didn't pay, restore not working on a new phone, and a crash when the store is unavailable.

**1. Put a seam around the store.** The UI talks to an `Entitlements` class; the class talks to a `StoreGateway` interface. Production uses the plugin; tests use a fake that can succeed, fail, cancel, be pending, or be unavailable.

Not run — check before use.
```dart
// lib/billing/entitlements.dart
abstract class StoreGateway {
  Future<bool> isAvailable();
  Future<PurchaseOutcome> buy(String productId);
  Future<List<String>> restore();                 // product IDs the account owns
}

enum PurchaseOutcome { success, cancelled, pending, failed }

class Entitlements {
  Entitlements(this._store, this._storage);
  final StoreGateway _store;
  final KeyValueStorage _storage;

  bool get isPremium => _storage.getBool('premium') ?? false;

  Future<String?> upgrade() async {
    if (!await _store.isAvailable()) return 'The store is unavailable. Try again later.';
    switch (await _store.buy('premium_yearly')) {
      case PurchaseOutcome.success:
        await _storage.setBool('premium', true);
        return null;
      case PurchaseOutcome.pending:
        return 'Payment pending. Premium unlocks when it completes.';
      case PurchaseOutcome.cancelled:
        return null;                                  // user changed their mind: no error message
      case PurchaseOutcome.failed:
        return 'The purchase did not complete. You have not been charged.';
    }
  }

  Future<void> restore() async {
    final owned = await _store.restore();
    await _storage.setBool('premium', owned.contains('premium_yearly'));
  }
}
```

Not run — check before use.
```dart
// test/entitlements_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:habits/billing/entitlements.dart';
import 'fakes.dart';   // FakeStore(outcome:, available:, owned:), InMemoryStorage

void main() {
  test('success unlocks premium', () async {
    final e = Entitlements(FakeStore(outcome: PurchaseOutcome.success), InMemoryStorage());
    expect(await e.upgrade(), isNull);
    expect(e.isPremium, isTrue);
  });

  test('pending does not unlock yet and explains why', () async {
    final e = Entitlements(FakeStore(outcome: PurchaseOutcome.pending), InMemoryStorage());
    expect(await e.upgrade(), contains('pending'));
    expect(e.isPremium, isFalse);
  });

  test('cancel shows no error and does not unlock', () async {
    final e = Entitlements(FakeStore(outcome: PurchaseOutcome.cancelled), InMemoryStorage());
    expect(await e.upgrade(), isNull);
    expect(e.isPremium, isFalse);
  });

  test('store unavailable is a message, not a crash', () async {
    final e = Entitlements(FakeStore(available: false), InMemoryStorage());
    expect(await e.upgrade(), contains('unavailable'));
  });

  test('restore on a new phone unlocks, and a refunded purchase locks again', () async {
    final storage = InMemoryStorage();
    await Entitlements(FakeStore(owned: ['premium_yearly']), storage).restore();
    expect(storage.getBool('premium'), isTrue);
    await Entitlements(FakeStore(owned: []), storage).restore();
    expect(storage.getBool('premium'), isFalse);
  });
}
```

**2. Store sandboxes, by a human.** Automated tests can't complete real store purchases. Before each release that touches billing: on iOS, a StoreKit Configuration file in Xcode for local testing plus one TestFlight sandbox purchase; on Android, a license-tester account on a testing track making a test purchase, a cancel, and a restore on a second device. Record each in the QA log ([[Beta Testing and Manual QA]]).

**3. Server truth.** If a backend grants premium, verify receipts server-side (App Store Server API, Google Play Developer API) and trust the server, not the local flag; the local flag is a cache. Contract tests keep the app and that endpoint agreeing ([[Contract Testing Between App and Your Own API]]).

Per-store rules for subscriptions and pricing: [[Monetisation and Payments]] and [[Platform Policies and Guidelines Directory]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Testing MAUI pages directly and fighting the platform | Thin pages; test view models in a plain `net11.0` project |
| `sleep`/fixed waits in flows | Maestro `extendedWaitUntil`, Detox `waitFor`, Flutter `pumpAndSettle` |
| Flows depend on each other's state | `clearState` / `launchApp: { clearState: true }` at the start; use subflows for setup |
| E2E against the real desktop app or production API | Fake server in CI; staging only for farm runs |
| Golden tests generated on Windows, run on Linux CI | Generate and compare on the same OS (CI), or use a tolerance comparator |
| Expo Go used for E2E | Use a development or release build; Expo Go only supports the current SDK and lacks your native config |
| Animations make taps miss | `disable-animations: true` on emulator; reduce-motion flag in e2e builds |
| iOS never tested because there's no Mac | EAS Workflows or a cloud Mac session before release; never ship iOS untested |
| Testing push only in simulators | Real device, real APNs/FCM sandbox ([[Push Notifications and Deep Links]]) |
| Ignoring battery savers that kill your background sync | Manual test on a Samsung/Xiaomi device with default battery settings |
| Offline queue removes ops before the server confirms them | Remove only confirmed IDs; make the server idempotent on op ID |

- **Testing purchases only on the happy path.** Pending, cancelled, unavailable and refunded states are where support tickets come from. Fix: a fake store with every outcome.
- **Ignoring the store pre-launch report.** Fix: read it before promoting a build.
- **Permission tests only in the granted state.** Fix: denied and permanently-denied paths in unit tests and one flow.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Calling the real store plugin from widget tests | A `StoreGateway` seam with a fake |
| Using `Future.delayed` waits in Flutter tests | `pumpAndSettle`, `fake_async`, or explicit `pump(duration)` |
| Saying "tested on iOS" after running only Android | Name the platform, OS version and device for each run |
| Hard-coding `10.0.2.2` for every environment | Config per environment; farms need a public staging URL |
| Showing an error when the user cancels a purchase | Cancel is a normal outcome, not an error |

## FAQ

**Which E2E tool should a first mobile app use?** Maestro: YAML flows, works for Expo, Flutter, MAUI and native, and runs on EAS Workflows.

**Do I need a Mac to test iOS?** For simulators, yes — locally, a macOS CI runner, or EAS Workflows. Never ship iOS without at least one run on a simulator or a real iPhone.

**Jest or Vitest for an Expo app?** `jest-expo` + React Native Testing Library for components (Expo's documented path); plain logic modules can use either.

**How many E2E flows?** 3–6: first launch, sign-in or pairing, the core job, offline then reconnect, paywall, deep link.

**How do I test offline behaviour?** Unit-test the queue with a failing fake API, then one Maestro flow with `setAirplaneMode` on Android, then a real-device pass.

**Should E2E tests hit my production API?** No. Use a fake server or staging; farms need a public staging URL because `10.0.2.2` won't work there.

**How do I test push notifications?** On real devices with the APNs/FCM sandbox; simulators are unreliable ([[Push Notifications and Deep Links]]).

**What's the minimum real-device set?** One low-end Android with aggressive battery saving and one iPhone a couple of generations old on the oldest iOS you support.

**How do I test in-app purchases?** Unit-test an entitlement layer against a fake store with every outcome; do sandbox purchases by hand (StoreKit configuration / TestFlight sandbox on iOS, license testers on Play) before releases that touch billing.

**How can an AI agent show a mobile change works?** Test summaries plus Maestro screenshots and a logcat excerpt from a named emulator; real-device and purchase checks stay with a human.

**Is the Google Play pre-launch report worth reading?** Yes: free crashes and accessibility findings on real devices before production.

## Unverified / changes fast

- Maestro CLI version (2.x seen; maestro-ios 2.12.1 on 2026-11-03 via mvnrepository) and Windows support details.
- Detox 20.51.x as newest seen; Appium 3.7.0 (2026-08-24 snapshot), Node 20.19 minimum, XCUITest driver 10+ only works with Appium 3.
- `Appium.WebDriver` C# client major version and `MobileBy` API names.
- `jest-expo` + RNTL as Expo's recommended stack on SDK 58; `transformIgnorePatterns` string copied from older Expo docs.
- Flutter 3.50 `material_ui` import changes affecting tests; Patrol current major.
- GitHub Actions versions (`checkout@v5`, `setup-java@v5`, `upload-artifact@v4`, `android-emulator-runner@v2`, `subosito/flutter-action@v2`) and macOS minute multiplier.
- Device-farm prices and free quotas.
- The worked example (Outbox, tests, Maestro flow) was not run on 2026-11-28.

- Maestro CLI 2.13.0 was the newest release on 2026-12-01; Play pre-launch report device coverage; Firebase Test Lab free quota; `simctl privacy` syntax.

## Real-world references

- [[Template - Expo Mobile App]] and [[Template - Flutter App]] — starters with test folders and CI.
- [[Reference Repos - Mobile Apps]] — open-source mobile apps with Maestro, Detox or widget-test suites.
- [[Errors and Fixes - TypeScript, Node and Web Builds]] — Metro/Jest transform errors common in Expo tests.
- [[Platform Policies and Guidelines Directory]] — App Store and Play testing-track rules.
- Maestro docs — https://docs.maestro.dev/
- Expo testing guide — https://docs.expo.dev/develop/unit-testing/
- Flutter testing overview — https://docs.flutter.dev/testing/overview

## Sources

- https://maestro.dev/blog/maestro-cli-v2-6-0 — Maestro CLI 2.6.0 post (2026-05-25), checked via search 2026-11
- https://github.com/mobile-dev-inc/maestro/releases — CLI 2.8.0 seen (2026-07-31), checked 2026-11
- https://mvnrepository.com/artifact/dev.mobile/maestro-ios — 2.12.1 on 2026-11-03, checked 2026-11
- https://github.com/wix/detox/releases — Detox 20.51.3 seen, checked 2026-11
- https://appium.io/docs/en/3.0/blog/2025/08/07/-appium-3/ — Appium 3 announcement and breaking changes, checked 2026-11
- https://docs.expo.dev/eas/workflows/examples/e2e-tests/ — Maestro on EAS Workflows (via [[Mobile Frameworks]], 2026-11)
- https://callstack.github.io/react-native-testing-library/ — RNTL API (from knowledge, **unverified** current version)
- https://docs.flutter.dev/testing/overview — unit, widget, integration tests (from knowledge)
- https://github.com/ReactiveCircus/android-emulator-runner — emulator action and KVM setup (from knowledge)

- https://api.github.com/repos/mobile-dev-inc/maestro/releases/latest — cli-2.13.0 (checked 2026-12-01)
- https://maestro.mobile.dev/api-reference/commands/takescreenshot — `takeScreenshot` (from memory, not re-fetched 2026-12-01)
- https://pub.dev/packages/in_app_purchase — purchase statuses incl. pending (from memory, not re-fetched 2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/9842757 — pre-launch reports (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Solo Developer Testing Strategy]] · [[Testing MVVM View Models]]
- [[Mobile Frameworks]] · [[Mobile Companion Apps Build Guide]] · [[Mobile App Build Walkthrough with Expo]] · [[Cross-platform Companion Apps]]
- [[Contract Testing Between App and Your Own API]] · [[End-to-End Web Testing with Playwright]] · [[UI Automation for Desktop and Web]]
- [[Beta Testing and Manual QA]] · [[Shipping to the App Stores]] · [[Push Notifications and Deep Links]]

- [[Mobile Testing in Depth]] · [[Template - Flutter App]] · [[Monetisation and Payments]]
