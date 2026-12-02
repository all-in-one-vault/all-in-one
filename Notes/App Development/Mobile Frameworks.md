---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, mobile]
source: claude-chat
cssclasses: [sec-appdev]
type: reference
summary: "Version snapshot (as of 2026-11-27) and hello-world-to-production paths for SwiftUI, Jetpack Compose, Expo/React Native, Flutter, Kotlin Multiplatform, .NET MAUI and Tauri 2 mobile, with project layouts, state, navigation, tests and CI files."
use-when: ["checking the current version of a mobile framework", "setting up a new SwiftUI, Compose, Expo, Flutter, KMP or MAUI project", "copying a CI workflow or eas.json for a mobile app", "comparing cross-platform frameworks feature by feature", "planning an Expo or Flutter upgrade"]
stack: [swiftui, jetpack-compose, react-native, expo, flutter, kotlin-multiplatform, dotnet-maui, tauri]
level: intermediate
verified: 2026-11-28
---

# Mobile Frameworks

> [!summary] TL;DR
> - **Current versions (2026-11-27):** React Native **0.88** (2026-10-19), Expo SDK **58** (2026-10-15), Flutter **3.50** / Dart 3.14 (2026-11-11), iOS 27 / Xcode 27 (WWDC26), Kotlin **2.4.20** (2026-09), Compose Multiplatform **1.11** (2026-05), **.NET 11** with MAUI (GA 2026-11, likely 2026-11-10), Tauri **2.12** (2026-09-26).
> - **Default for a TypeScript solo dev:** Expo SDK 58 with Expo Router, TanStack Query + Zustand, EAS Build/Update. It is New Architecture only.
> - **Flutter 3.50** deprecates the bundled Material and Cupertino libraries in favour of `material_ui` / `cupertino_ui` packages. Migrate in one go with `dart fix`.
> - **Native:** `@Observable` + `NavigationStack` (SwiftUI) and ViewModel + `StateFlow` + Navigation 3 (Compose) are the 2026 defaults.
> - **KMP** shares logic with native UI; Compose Multiplatform for iOS is stable since 1.8.0; **Swift Export is still Alpha** in Kotlin 2.4.x. **.NET MAUI 11** moves mobile apps to CoreCLR. **Tauri 2 mobile** works but its plugin coverage is thinner than desktop.
> - Whatever you pick: development build, tests, crash reporting and a CI build on day one.

## Use this note when
- You need the facts and setup steps for one framework.
- **Read instead:** [[Choosing an App Stack]] to decide which framework; [[Mobile App Build Walkthrough with Expo]] for a full Expo build in order; [[Full-stack Starter Template for a Solo Dev]] for the monorepo; [[Web and Desktop Frameworks]] for Next.js, Tauri desktop and Electron; [[Mobile Companion Apps Build Guide]] for phone companions to PC apps.

## Version snapshot (checked 2026-11-27)

| Stack | Latest stable | Released | Notes |
|---|---|---|---|
| React Native | **0.88** | 2026-10-19 | Web-style event dispatching by default, variable fonts, iOS SceneDelegate. React 19.3. No user-facing breaking changes |
| Expo SDK | **58** | 2026-10-15 | Ships RN 0.88. Built for the iOS 27 SDK. SDK 59 not announced as of 2026-11-27 |
| Flutter | **3.50** (Dart 3.14) | 2026-11-11 | Material and Cupertino in the core SDK are now deprecated in favour of the `material_ui` / `cupertino_ui` packages |
| Riverpod (Flutter state) | 3.x | – | Codegen packages are on their own 4.x line |
| go_router | 18.x | – | The Flutter team calls it feature-complete (bug fixes only) |
| SwiftUI / Xcode | iOS 27 / Xcode 27 | WWDC26 (2026-06) | Xcode 27 is Apple-silicon only |
| Compose navigation | Navigation 3 | – | You own the back stack as a list. Navigation 2 (`NavHost`) still exists |
| Kotlin | **2.4.20** | 2026-09 | 2.4.0 (2026-06): stable context parameters, Java 26 support, Swift export updates |
| Compose Multiplatform | **1.11.0** | 2026-05 | iOS stable since 1.8.0 (2025-05); opt-in native-feel text input on iOS, minimum iOS 14 |
| .NET MAUI | **.NET 11** | **2026-11-10** (confirmed 2026-11-28: Microsoft's "Announcing .NET 11" post and InfoQ, released with .NET Conf 2026-11-10 to 13) | CoreCLR replaces Mono for mobile apps; quality focus. **STS** (2 years of support); .NET 10 is the LTS; .NET 8 and 9 reached end of support on 2026-11-10 |
| Tauri | **2.12.x** | 2026-09-26 | iOS + Android official since 2.0 (2024-10) |

Earlier versions of this note said "Flutter 3.47 and RN 0.88, unverified". Both were later confirmed from official pages: Flutter 3.47 shipped on 2026-08-12 and has since been replaced by 3.50.

**Release pace in 2026:** React Native shipped five minor versions (0.84 to 0.88), Expo three SDKs (56, 57, 58) and Flutter at least four stable releases. Budget upgrade time every quarter whichever stack you choose.

## Native

### SwiftUI (Apple)
- **WWDC26 (iOS 27, Xcode 27):** Apple's "What's new in SwiftUI" guide lists a new Document API, more toolbar controls (for example `toolbarMinimizeBehavior`), lazy `@State` initialisation of classes, and `ViewBuilder` exposed as `ContentBuilder` for faster builds.
- **Resizable apps:** apps become resizable on iOS 27, and Live Previews gain resize handles. Test layouts at arbitrary sizes.
- **Xcode 27:** Apple-silicon only, and Apple says it is about 30% smaller. It adds agent skills and plugins.
- **Upgrade warning:** Apple publishes a note on source incompatibilities around `State` and `ContentBuilder`. Read it before bumping.
- **iPhone Duo:** App Store Connect now lists screenshot sizes for a new "iPhone Duo" (outer and inner screens). They become required from 2027-04 for apps built with the iOS 27.1 SDK or later (see [[App Store Optimisation]]). Plan for a two-screen layout.
- **Platform extras SwiftUI gets first:** WidgetKit, Live Activities, App Intents (Siri, Shortcuts, Spotlight), StoreKit views (`SubscriptionStoreView`), Foundation Models (on-device LLM, see [[Building with AI]]).

#### Hello world to production (SwiftUI)
1. **Create:** Xcode → New Project → App → SwiftUI, with Swift Testing. Set the bundle ID now (`com.yourname.app`), because changing it later is painful.
2. **Structure:** group by feature, not by type (template below).
3. **State:** use the Observation framework: `@Observable` classes, `@State` to own them, `@Environment` to pass them down. Avoid `ObservableObject` in new code.
4. **Navigation:** `NavigationStack` with a typed path, so deep links and "pop to root" are just array edits.
5. **Persistence:** SwiftData for local data, Keychain for tokens (see [[App Security Basics]]).
6. **Purchases:** StoreKit 2 (`Product`, `Transaction.currentEntitlements`) or RevenueCat (see [[In-app Purchases and Subscriptions]]).
7. **Tests:** Swift Testing (`@Test`, `#expect`) for logic, and XCUITest for one or two smoke flows.
8. **Ship:** Archive → TestFlight internal → external (Beta App Review) → App Store (see [[Shipping to the App Stores]]).
9. **CI:** Xcode Cloud needs the least setup for a solo dev. GitHub Actions on a macOS runner also works (example below).

```text
MyApp/
├─ App/            MyApp.swift (entry), AppModel.swift, Routes.swift
├─ Features/
│  ├─ Home/        HomeView.swift, HomeModel.swift
│  └─ Settings/    SettingsView.swift
├─ Services/       APIClient.swift, AuthService.swift, Purchases.swift
├─ Models/         SwiftData @Model types
├─ Resources/      Assets.xcassets, Localizable.xcstrings
└─ Tests/          MyAppTests (Swift Testing), MyAppUITests
```

Not run — check before use.
```swift
import SwiftUI
import Observation

enum Route: Hashable { case detail(id: UUID), settings }

@Observable final class AppModel {
    var path: [Route] = []
    var items: [Item] = []
    func open(_ item: Item) { path.append(.detail(id: item.id)) }
}

@main struct MyApp: App {
    @State private var model = AppModel()
    var body: some Scene {
        WindowGroup {
            NavigationStack(path: $model.path) {
                HomeView()
                    .navigationDestination(for: Route.self) { route in
                        switch route {
                        case .detail(let id): DetailView(id: id)
                        case .settings:       SettingsView()
                        }
                    }
            }
            .environment(model)
            .onOpenURL { url in                       // Universal Links / custom scheme
                if url.pathComponents.count == 3, url.pathComponents[1] == "item",
                   let id = UUID(uuidString: url.pathComponents[2]) {
                    model.path = [.detail(id: id)]
                }
            }
        }
    }
}
```

A Swift Testing example:

Not run — check before use.
```swift
import Testing
@testable import MyApp

@Test func openingAnItemPushesDetail() {
    let model = AppModel()
    let item = Item(id: UUID(), title: "Raid build")
    model.open(item)
    #expect(model.path == [.detail(id: item.id)])
}
```

Not run — check before use.
```yaml
# .github/workflows/ios.yml (sketch: pick a simulator your runner image actually has)
name: ios
on: [pull_request]
jobs:
  test:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v7
      - run: xcodebuild test -scheme MyApp -destination 'platform=iOS Simulator,name=iPhone 17'
```

### Jetpack Compose (Android)
- Google's recommended UI toolkit. The free *Android Basics with Compose* course teaches it from zero (see [[App Dev Learning Resources]]).
- **Navigation 3** is the Compose-first navigation library. Your back stack is a snapshot-state list of keys, and a `NavDisplay` renders the top entry. Navigating forward is `backStack.add(...)`; going back is `removeLastOrNull()`. It can also show several destinations at once for adaptive layouts.
- **Play requirements:** new apps and updates must target Android 16 (API 36) from 2026-08-31, and use Play Billing Library 8+ for updates (see [[Shipping to the App Stores]] and [[In-app Purchases and Subscriptions]]).

#### Hello world to production (Compose)
1. **Create:** Android Studio → New Project → Empty Activity (Compose). Pick the application ID carefully: it's permanent on Play.
2. **Architecture:** one `ViewModel` per screen exposing `StateFlow<UiState>`. The UI collects it with `collectAsStateWithLifecycle()`. A repository layer sits between ViewModels and Room or the network.
3. **Navigation:** Navigation 3 (example below).
4. **DI:** Hilt or Koin. Manual constructor injection is fine for a small app.
5. **Persistence:** Room for structured data, DataStore for preferences, Android Keystore for secrets.
6. **Tests:** JUnit for ViewModels and repositories. Compose UI tests (`createComposeRule`) for key screens.
7. **Release:** create an upload key, enable Play App Signing and build an `.aab` (`./gradlew bundleRelease`) with R8 shrinking on (see [[Performance and App Size]]). Add a Baseline Profile for startup.
8. **Ship:** internal track → closed test (12 testers for 14 days on new personal accounts) → production.

Not run — check before use.
```kotlin
// Navigation 3: you own the back stack
data object Home
data class Detail(val id: String)

@Composable
fun AppNav() {
    val backStack = remember { mutableStateListOf<Any>(Home) }
    NavDisplay(
        backStack = backStack,
        onBack = { backStack.removeLastOrNull() },
        entryProvider = entryProvider {
            entry<Home> { HomeScreen(onOpen = { id -> backStack.add(Detail(id)) }) }
            entry<Detail> { key -> DetailScreen(key.id) }
        }
    )
}

// Screen state
class HomeViewModel(private val repo: ItemRepository) : ViewModel() {
    val state: StateFlow<HomeUiState> = repo.items()
        .map { HomeUiState(items = it) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), HomeUiState())
}

@Composable
fun HomeScreen(vm: HomeViewModel = viewModel(), onOpen: (String) -> Unit) {
    val state by vm.state.collectAsStateWithLifecycle()
    LazyColumn {
        items(state.items, key = { it.id }) { item ->
            ListItem(headlineContent = { Text(item.title) }, modifier = Modifier.clickable { onOpen(item.id) })
        }
    }
}
```

The Android docs use `remember { mutableStateListOf(...) }` in their basic example, and that list is lost on process death. To survive it, make the keys serializable and use the saveable back stack described in the Navigation 3 "save state" guide.

Not run — check before use.
```yaml
# .github/workflows/android.yml (sketch)
name: android
on: [pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: '21' }
      - run: ./gradlew testDebugUnitTest lintDebug bundleRelease
```

## Cross-platform

### React Native + Expo
- **Versions:** RN 0.88 (2026-10-19) is current. Expo SDK 58 (2026-10-15) ships it. Before that: SDK 57 (2026-06-30) and SDK 56 (2026-05-21).
- **New Architecture only:** Expo SDK 55 removed the Legacy Architecture. Libraries such as Reanimated v4 and FlashList v4 require the New Architecture. RN 0.84 made Hermes V1 the default.
- **Strict TypeScript API by default** from RN 0.87. Several old exports are gone in 0.87/0.88, for example `InteractionManager`, the `Touchable` root export, the `Modal` `animated` prop and some `StatusBar` props.
- **SDK 58 highlights:**
  - built for the iOS 27 SDK: UIKit scene life cycle (prebuild now generates `SceneDelegate.swift`) and iPhone Duo support;
  - Expo Router data loaders, native tabs and SSR are stable, on a reworked navigation core;
  - `expo-widgets` on Android, and `expo-app-intents` (alpha) for Siri, Shortcuts and Spotlight;
  - R8 enabled by default for Android release builds;
  - a PostHog integration and an experimental `@expo/agent-cli`.
- **SDK 58 gotchas:**
  - Node must be 22.13+, 24.3+ or 26+. Odd-numbered Node releases (23, 25) aren't supported.
  - Expo CLI now sets `NODE_ENV` itself, which changes which `.env` files load. Re-check env handling after upgrading.
  - `expo-file-system` `File.write()` became async.
  - The store version of Expo Go supports **only SDK 58**. Use development builds for anything real.
  - macOS isn't supported in SDK 58.
  - SDK 58 removed libSQL support from `expo-sqlite` (`syncLibSQL()`).
- **Upgrade advice:** upgrade one SDK at a time and read each changelog. Never combine an architecture change with an SDK bump. `npx expo install --fix` aligns package versions; `npx expo-doctor` finds mismatches.
- **Earlier releases:** SDK 56 removed `expo-av` (use `expo-audio` / `expo-video`) and had a Hermes V1 memory regression affecting Reanimated, which SDK 57 fixed. SDK 56 made Hermes bytecode diffing for EAS Update the default.
- **Expo support window:** SDK 54 received critical fixes until the next SDK release (2026-09/10), per Expo's SDK 57 notes; Expo has said it may change its three-per-year cadence (**unverified** what the new cadence is).

#### Hello world to production (Expo)
1. **Create:** `npx create-expo-app@latest my-app` (the default template uses Expo Router and TypeScript). Run it with `npx expo start`.
2. **Development build early:** `npx expo install expo-dev-client`, then `eas build --profile development`. Native SDKs like RevenueCat need one anyway.
3. **Structure:** routes in `app/`, everything else in `src/` (template below).
4. **State:** TanStack Query for server data, Zustand for small client state. Add a sync engine only if you need offline-first (see [[Offline-first and Sync]]).
5. **Navigation:** Expo Router (file-based). `app/_layout.tsx` defines the root stack, and `(tabs)/_layout.tsx` defines the tabs. Deep links map to routes automatically (see [[Push Notifications and Deep Links]]).
6. **Tests:** `jest-expo` + React Native Testing Library for unit tests, Maestro for E2E (it runs on EAS Workflows).
7. **Monitoring:** Sentry (`@sentry/react-native` with its Expo plugin) and PostHog (see [[Analytics Crash Reporting and Experiments]]).
8. **Release:** `eas build --profile production --platform all`, then `eas submit`. Ship JS-only fixes with `eas update` on a channel.

The whole sequence with code is in [[Mobile App Build Walkthrough with Expo]].

```text
my-app/
├─ app/                     # Expo Router: every file is a route
│  ├─ _layout.tsx           # root Stack + providers (Query, PostHog, Sentry)
│  ├─ (tabs)/_layout.tsx    # Tabs
│  ├─ (tabs)/index.tsx
│  ├─ (tabs)/settings.tsx
│  ├─ paywall.tsx           # modal route
│  └─ item/[id].tsx         # dynamic route
├─ src/
│  ├─ api/                  # fetchers, Supabase client, AI proxy client
│  ├─ components/
│  ├─ features/             # feature folders: hooks + components + tests
│  ├─ stores/               # Zustand stores
│  └─ lib/                  # analytics.ts, purchases.ts, secure-storage.ts
├─ __tests__/
├─ .maestro/                # E2E flows
├─ .eas/workflows/          # EAS Workflows YAML
├─ app.config.ts            # dynamic config (env per profile)
└─ eas.json
```

Not run — check before use.
```tsx
// app/_layout.tsx
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="paywall" options={{ presentation: "modal" }} />
      </Stack>
    </QueryClientProvider>
  );
}

// src/stores/settings.ts (Zustand: small client-only state)
import { create } from "zustand";
type Settings = { haptics: boolean; toggleHaptics: () => void };
export const useSettings = create<Settings>()((set) => ({
  haptics: true,
  toggleHaptics: () => set((s) => ({ haptics: !s.haptics })),
}));

// src/features/items/useItems.ts (TanStack Query: server state)
import { useQuery } from "@tanstack/react-query";
export const useItems = () =>
  useQuery({ queryKey: ["items"], queryFn: () => api.listItems() });
```

A unit test with `jest-expo` and React Native Testing Library:

Not run — check before use.
```tsx
// __tests__/settings.test.tsx
import { render, screen, fireEvent } from "@testing-library/react-native";
import { Text, Pressable } from "react-native";
import { useSettings } from "@/stores/settings";

function HapticsToggle() {
  const { haptics, toggleHaptics } = useSettings();
  return <Pressable onPress={toggleHaptics}><Text>{haptics ? "Haptics on" : "Haptics off"}</Text></Pressable>;
}

test("toggles haptics", () => {
  render(<HapticsToggle />);
  fireEvent.press(screen.getByText("Haptics on"));
  expect(screen.getByText("Haptics off")).toBeTruthy();
});
```

An `eas.json` with development, preview, E2E and production profiles (field names checked against the EAS schema docs):

Not run — check before use.
```json
{
  "cli": { "version": ">= 16.0.0", "appVersionSource": "remote" },
  "build": {
    "base": { "env": { "APP_ENV": "development" } },
    "development": { "extends": "base", "developmentClient": true, "distribution": "internal" },
    "preview": {
      "extends": "base",
      "distribution": "internal",
      "channel": "preview",
      "env": { "APP_ENV": "preview" },
      "android": { "buildType": "apk" }
    },
    "e2e-test": { "extends": "base", "ios": { "simulator": true }, "android": { "buildType": "apk" } },
    "production": { "channel": "production", "autoIncrement": true, "env": { "APP_ENV": "production" } }
  },
  "submit": {
    "production": {
      "ios": { "ascAppId": "1234567890" },
      "android": { "track": "internal", "serviceAccountKeyPath": "./secrets/play-service-account.json" }
    }
  }
}
```

- `appVersionSource: "remote"` lets EAS own build numbers, so `autoIncrement` works without commits.
- `env` in `eas.json` is **not** for secrets. Use EAS environment variables instead.
- `channel` only matters for EAS Update, and it's ignored on development-client builds.
- Keep the Play service-account JSON out of git.

A GitHub Actions trigger for EAS Build (Expo's documented pattern). It needs `EXPO_TOKEN` as a repo secret and one local `eas build` first:

Not run — check before use.
```yaml
# .github/workflows/eas-build.yml
name: eas-build
on:
  workflow_dispatch:
  push:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - uses: expo/expo-github-action@v8
        with: { eas-version: latest, token: "${{ secrets.EXPO_TOKEN }}" }
      - run: npm ci
      - run: npx jest --ci
      - run: eas build --platform all --profile production --non-interactive --no-wait
```

`--no-wait` ends the job once the build is queued, so you don't pay CI minutes while EAS builds. EAS Workflows (YAML in `.eas/workflows/`) can do the same on Expo's side and chain a `build` job into a `maestro` E2E job. Expo added concurrency groups and hooks to Workflows in 2026-11.

Not run — check before use.
```yaml
# .eas/workflows/e2e-ios.yml (shape from Expo's E2E example)
jobs:
  build_ios_for_e2e:
    type: build
    params: { platform: ios, profile: e2e-test }
  maestro_test:
    needs: [build_ios_for_e2e]
    type: maestro
    params:
      build_id: ${{ needs.build_ios_for_e2e.outputs.build_id }}
      flow_path: ['.maestro/home.yml']
```

A Maestro flow:

Not run — check before use.
```yaml
# .maestro/home.yml
appId: com.yourname.myapp
---
- launchApp
- tapOn: "New loadout"
- inputText: "Raid build"
- tapOn: "Save"
- assertVisible: "Raid build"
```

### Flutter
- **Versions:** Flutter 3.50 with Dart 3.14 (2026-11-11). Before that: 3.47 (2026-08-12) and 3.44 (2026-05-18).
- **3.50 changes worth knowing:**
  - the bundled Material and Cupertino libraries are **deprecated**. Migrate to the standalone `material_ui` and `cupertino_ui` packages; `dart fix` and a compatibility bridge are provided;
  - a new native-interop docs section (Pigeon, FFIgen, JNIgen, build hooks);
  - `--web-content-hash` for cache-busting web builds, and more WebAssembly deployment guidance;
  - guidance for iOS 27 / Xcode 27 and Swift Package Manager migration;
  - desktop flavor guides.
- **2026 roadmap (official):** finish the Impeller migration on Android and remove the legacy Skia backend on Android 10+. Google planned at least 4 stable releases in 2026 and calls the roadmap "aspirational".
- **Rendering:** Impeller is the default on iOS and Android API 29+. Impeller on desktop during 2026 is still **unverified** (secondary source only).
- **Purchases:** `purchases_flutter` (RevenueCat) or the official `in_app_purchase` plugin.

#### Hello world to production (Flutter)
1. **Create:** `flutter create --org com.yourname my_app`. Run `flutter doctor` until it's clean.
2. **Structure:** feature-first `lib/` (template below).
3. **State:** Riverpod 3 is the common default. Bloc suits teams that want strict event/state separation.
4. **Navigation:** go_router, for URL-style routes that also work on the web and with deep links.
5. **Tests:** `flutter test` for unit and widget tests, `integration_test` for on-device flows.
6. **Flavors:** dev and prod flavors with separate bundle IDs and API keys.
7. **Release:** `flutter build appbundle` and `flutter build ipa --obfuscate --split-debug-info=build/symbols`. Upload the symbols to your crash reporter.
8. **CI:** GitHub Actions with the community `subosito/flutter-action`, or Codemagic.

```text
lib/
├─ main.dart              # ProviderScope + MaterialApp.router
├─ app/router.dart        # GoRouter config
├─ features/
│  ├─ home/  home_screen.dart, home_controller.dart
│  └─ settings/
├─ data/                  # repositories, API clients, local DB (drift/sqflite)
└─ shared/                # widgets, theme, utils
test/                     # unit + widget tests
integration_test/
```

Not run — check before use. (Imports omitted; after the 3.50 migration, Material widgets come from the `material_ui` package.)
```dart
// main.dart
void main() => runApp(const ProviderScope(child: App()));

final counterProvider = NotifierProvider<Counter, int>(Counter.new);
class Counter extends Notifier<int> {
  @override
  int build() => 0;
  void increment() => state++;
}

final router = GoRouter(routes: [
  GoRoute(path: '/', builder: (_, __) => const HomeScreen()),
  GoRoute(path: '/item/:id', builder: (_, s) => ItemScreen(id: s.pathParameters['id']!)),
]);

class App extends StatelessWidget {
  const App({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp.router(routerConfig: router);
}

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(counterProvider);
    return Scaffold(
      body: Center(child: Text('$count')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => ref.read(counterProvider.notifier).increment(),
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

A widget test:

Not run — check before use.
```dart
// test/home_test.dart
void main() {
  testWidgets('increments the counter', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: App()));
    expect(find.text('0'), findsOneWidget);
    await tester.tap(find.byType(FloatingActionButton));
    await tester.pump();
    expect(find.text('1'), findsOneWidget);
  });
}
```

Not run — check before use.
```yaml
# .github/workflows/flutter.yml (sketch; subosito/flutter-action is a community action)
name: flutter
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: subosito/flutter-action@v2
        with: { channel: stable, cache: true }
      - run: flutter pub get
      - run: flutter analyze
      - run: flutter test
```

### Kotlin Multiplatform (KMP) + Compose Multiplatform
- **What it shares:** KMP shares Kotlin business logic (networking with Ktor, storage with SQLDelight or Room KMP, view models). Compose Multiplatform can also share the UI.
- **iOS status:** Compose Multiplatform for iOS has been **stable since 1.8.0 (2025-05)**. 1.11.0 (2026-05) adds an opt-in native-feel text input on iOS, with a minimum of iOS 14.
- **Kotlin 2.4.0 (2026-06):** stable context parameters, Java 26 support, a UUID API and Swift export updates. **Kotlin 2.4.20 (2026-09):** Swift export gains sealed classes and interfaces, cross-language inheritance and generated `Package.swift` files for SwiftPM; Gradle 9.7 support.
- **Swift Export is still Alpha** (official docs, 2026-11): `suspend` functions export as Swift `async`, `Flow` as `AsyncSequence`, but incompatible changes are expected and it works only with direct Xcode integration, not CocoaPods. The default bridge is still the Objective-C header.
- **Fit:** good for Android-first teams that want native-feeling iOS without rewriting logic, and for adding shared logic to an existing native app one module at a time.

Not run — check before use.
```kotlin
// shared/src/commonMain/kotlin/LoadoutRepository.kt
class LoadoutRepository(private val api: LoadoutApi, private val db: LoadoutDb) {
    fun observe(): Flow<List<Loadout>> = db.loadouts()            // exported to Swift as AsyncSequence via Swift export
    suspend fun refresh() { db.upsertAll(api.fetchChangedSince(db.cursor())) }  // exported as async
}

// shared/src/commonMain/kotlin/Platform.kt
expect fun platformName(): String
// iosMain:     actual fun platformName() = UIDevice.currentDevice.systemName
// androidMain: actual fun platformName() = "Android ${android.os.Build.VERSION.SDK_INT}"
```

### .NET MAUI
- **.NET 11** (GA 2026-11; one listing says 2026-11-10, another 2026-10-19, so **unverified** exact date). Microsoft says the MAUI focus for .NET 11 is product quality.
  - **Update 2026-11-28:** the GA date is confirmed as **2026-11-10** (Microsoft's announcement post; InfoQ). InfoQ reports CoreCLR as the default MAUI runtime with Mono still available and Native AOT opt-in. .NET 11 is STS (2 years); pick .NET 10 (LTS) if you want the longer support window. The optional `Microsoft.Maui.Controls.Compatibility` package is no longer built or shipped from Preview 6, so move Xamarin.Forms-era code off it first.
- **Runtime change:** MAUI mobile apps move from Mono to **CoreCLR**; as of .NET 11 Preview 6, CoreCLR is the only runtime for MAUI mobile, with a Mono opt-out through .NET 11 servicing. Blazor WebAssembly keeps Mono.
- **Dropped targets under CoreCLR:** Android x86 and Android API 23 and lower. Android arm32 was under review.
- **New controls in the preview cycle:** a built-in `LongPressGestureRecognizer` and a `Map` control with pin clustering.
- **Fit:** C# developers who already have WPF/WinUI or ASP.NET skills (for example developers of Windows desktop utilities), line-of-business apps, and apps that share C# models with a .NET backend. UI is native controls via handlers; Blazor Hybrid lets you reuse Razor components.
- **Watch out:** smaller mobile ecosystem than RN/Flutter, fewer third-party SDK bindings, and purchases need a plugin or RevenueCat's .NET bindings (**unverified** current status).

Not run — check before use.
```csharp
// MauiProgram.cs
public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder.UseMauiApp<App>();
        builder.Services.AddSingleton<ILoadoutStore, SqliteLoadoutStore>();
        builder.Services.AddTransient<MainViewModel>();   // CommunityToolkit.Mvvm view model
        builder.Services.AddTransient<MainPage>();
        return builder.Build();
    }
}
```

See [[MVVM and Dependency Injection]] and [[Modern CSharp Cheat Sheet]] for the C# patterns.

### Tauri 2 mobile
- **Status:** iOS and Android official since Tauri 2.0 (2024-10); current line 2.12.x (2026-09). The web front-end runs in WKWebView (iOS) and Android System WebView; Rust runs natively.
- **Plugins:** mobile plugins are written in **Kotlin (or Java)** and **Swift**; iOS plugins extend the `Plugin` class from the Tauri package, and Rust reaches them via JNI (Android) and FFI (iOS). Official plugins (deep-link, notification, barcode-scanner, biometric, etc.) have a per-platform support table in the plugins-workspace README; check it for each plugin you need. The repo requires Rust 1.90+.
- **Fit:** a phone companion for an existing Tauri desktop utility, sharing the same front-end and Rust core (see [[Cross-platform Companion Apps]]).
- **Weak spots:** no first-party purchase plugin (**unverified**: a community plugin or your own Swift/Kotlin plugin is needed for IAP), fewer mobile examples, iOS builds need a Mac with Xcode.

Not run — check before use.
```sh
npm create tauri-app@latest my-app        # pick Vite + React/TS
cd my-app
npm run tauri android init
npm run tauri ios init                     # macOS only
npm run tauri android dev                  # runs on an emulator or a USB device
npm run tauri ios dev
npm run tauri android build -- --aab       # Play upload
```

## Comparison quick-look

| | React Native/Expo | Flutter | KMP | .NET MAUI | Tauri 2 mobile | Native (SwiftUI/Compose) |
|---|---|---|---|---|---|---|
| Code shared | Most (UI + logic) | Most (UI + logic) | Logic always, UI optional | Most (UI + logic) | Most (web UI + Rust) | None |
| UI | Platform views | Own renderer (Impeller) | Native, or Compose MP | Native controls via handlers | System webview | Native |
| Language | TypeScript | Dart | Kotlin | C# | TS + Rust | Swift / Kotlin |
| Default state choice | TanStack Query + Zustand | Riverpod 3 | ViewModel + StateFlow | CommunityToolkit.Mvvm | Zustand / TanStack Query | `@Observable` / ViewModel |
| Navigation | Expo Router | go_router | Compose navigation or native | Shell | Your web router | NavigationStack / Navigation 3 |
| Web target | Yes (Expo Router; SSR stable in SDK 58) | Yes (weaker SEO) | Limited (Wasm, beta) | Blazor (separate) | It's a web app already | No |
| OTA updates | Yes (EAS Update, JS only) | Not built in (Shorebird, third-party) | No | No | No built-in mobile OTA | No |
| Cloud builds | EAS Build | Codemagic or your CI | Your CI | Your CI / Azure DevOps | Your CI | Xcode Cloud or your CI |
| Purchases | RevenueCat, mature | RevenueCat, mature | Native per platform / RevenueCat KMP | Plugins | DIY plugin | StoreKit 2 / Play Billing |
| Ecosystem size | Very large | Large | Growing | Medium | Small (mobile) | Platform-wide |

## Decision guide

| If you… | Pick |
|---|---|
| Know TypeScript, want both stores fast, OTA fixes | Expo |
| Want identical custom UI everywhere or a game-like look | Flutter |
| Have an Android team and want native iOS feel | KMP (+ Compose MP if you accept shared UI) |
| Live in C#/.NET and target line-of-business or Windows + mobile | .NET MAUI |
| Already ship a Tauri desktop utility and want a small companion | Tauri 2 mobile, or Expo sharing a TS package |
| Need widgets, Live Activities, watch apps or new OS APIs on day one | Native |

## Worked example

**An example phone remote for a Windows focus-timer tray tool, as a .NET MAUI app**, to see what the C# path really involves before choosing it over Expo (see [[Choosing an App Stack]] for the scoring).

**Step 1 — create and target.**

Not run — check before use.

```sh
dotnet new install Microsoft.Maui.Templates       # usually present with the maui workload
dotnet workload install maui
dotnet new maui -n FocusRemote -f net10.0         # LTS; use net11.0 for the newest runtime (STS)
cd FocusRemote
dotnet add package CommunityToolkit.Mvvm
dotnet build -t:Run -f net10.0-android            # needs an emulator or a USB device
```

Mac needed for the iOS head (or a paired Mac from Windows via Visual Studio's remote build); iOS uploads need Xcode 26+ since 2026-04-28.

**Step 2 — share the protocol, not the app.** Reference the desktop solution's `FocusTimer.Protocol` class library (generated from JSON Schema, see [[Full-stack Starter Template for a Solo Dev]]). This is the one real advantage over Expo: the same C# types on both sides.

**Step 3 — view model with the MVVM Toolkit.**

Not run — check before use.

```csharp
// ViewModels/PresetsViewModel.cs
using System.Collections.ObjectModel;
using System.Net.Http.Json;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FocusTimer.Protocol;

public partial class PresetsViewModel(HttpClient http) : ObservableObject
{
    public ObservableCollection<PresetDto> Presets { get; } = [];

    [ObservableProperty] private string status = "Not connected";

    [RelayCommand]
    private async Task LoadAsync()
    {
        var token = await SecureStorage.Default.GetAsync("pairing_token");   // Keychain / Keystore
        if (token is null) { Status = "Pair with your PC first"; return; }
        http.DefaultRequestHeaders.Authorization = new("Bearer", token);
        try
        {
            var list = await http.GetFromJsonAsync<List<PresetDto>>("api/presets") ?? [];
            Presets.Clear();
            foreach (var p in list) Presets.Add(p);
            Status = $"Connected — {list.Count} presets";
        }
        catch (HttpRequestException) { Status = "Can't reach the PC. Is the focus timer running?"; }
    }

    [RelayCommand]
    private Task StartAsync(PresetDto p) =>
        http.PostAsJsonAsync("api/sessions/start", new StartSessionRequest { PresetId = p.Id, RequestId = Guid.NewGuid() });
}
```

**Step 4 — what's missing compared with Expo.**

| Need | MAUI status | Effort |
|---|---|---|
| QR scanning | Community barcode libraries (check .NET 10/11 support) | Low–medium |
| In-app purchase | No first-party API; community plugin or platform code (see [[In-app Purchases and Subscriptions]]) | Medium–high |
| Crash reporting | Sentry .NET supports MAUI | Low |
| Cloud builds | Your CI (GitHub Actions macOS runner) or Azure DevOps; no EAS equivalent | Medium |
| OTA fixes | None | — |
| iOS Local Network permission | `NSLocalNetworkUsageDescription` in `Platforms/iOS/Info.plist` | Low |

**Step 5 — decide.** If purchases and cloud builds are the hard parts (they are for most solo devs), Expo wins; if the companion is free and mostly reuses C# protocol and validation code, MAUI is a reasonable choice. Either way, the desktop side doesn't change.

## What great looks like (any framework, before the first store build)

- [ ] **Native navigation feel:** platform back gestures, large titles or top app bars as the platform expects, tabs that keep their state, sheets for secondary tasks.
- [ ] **One theme source** (design tokens: colour roles, type scale, spacing, radii) applied everywhere, with light and dark modes and Dynamic Type / font scaling working ([[Design Systems and Tokens]]).
- [ ] **Every screen has all states:** loading (skeletons), empty, error with retry, offline, and populated ([[Component State Matrix]]).
- [ ] **Performance budget met in a release build** on a mid-range Android phone ([[Performance and App Size]]).
- [ ] **Accessibility pass** with VoiceOver and TalkBack ([[Mobile Accessibility and Localisation for Expo and Flutter]]).
- [ ] **Visual polish compared against** [[Sleek Mobile App UI References]]: consistent spacing, purposeful motion, haptics on success, real content in screenshots.
- [ ] **Upgrade path documented:** framework version, minimum OS versions, and the date of the next planned upgrade.

## Expo SDK 58 breaking changes to know (checked 2026-12-01)

From the SDK 58 changelog (2026-10-15):

| Area | Change |
|---|---|
| iOS lifecycle | Scene-based lifecycle; prebuild generates `SceneDelegate.swift` (affects hand-edited `ios/` folders and libraries hooking `AppDelegate`) |
| TypeScript | RN 0.87 strict TypeScript API on by default; deep imports from `react-native/Libraries/*` are type errors |
| RN removals | `InteractionManager`, the `Touchable` root export, `NativeMethods` types, the `Modal` `animated` prop and several `StatusBar` props removed |
| Android | R8 on by default in release builds |
| Notifications | Foreground notifications show by default unless a handler says otherwise |
| File system | `File.write()` is async (`File.writeSync()` for the old behaviour) |
| SQLite | libSQL support removed |
| Localization | `supportsRTL` no longer forces RTL from the device locale |
| Router | Data loaders, SSR, middleware and native tabs stable; navigation core reworked; server output default |
| Expo Go | The SDK 58 Expo Go build followed weeks after the SDK; development builds unaffected |
| Node | 22.13+, 24.3+ or 26+ (no odd-numbered Node) |
| New | `expo-widgets` (Android), `expo-app-intents` (alpha), Expo Modules 2.0 (beta), Expo UI virtualised lists |

React Native 0.89 was scheduled for 2026-12-07 on the RN releases page (checked 2026-12-01); expect the next Expo SDK to adopt it.

## Common AI mistakes with mobile frameworks

| Mistake | Fix |
|---|---|
| Writes code against an older SDK from memory (e.g. `expo-av`, `InteractionManager`, `textScaleFactor`, StoreKit 1) | Name the version; read the versioned docs and changelog first |
| Mixes navigation libraries (React Navigation config + Expo Router files) | One navigation system per app |
| Adds native packages and keeps testing in Expo Go | Rebuild the development client |
| Edits generated `ios/`/`android/` folders in a CNG project | Config plugins or commit native folders deliberately |
| Upgrades Flutter mid-release with the `material_ui` migration pending | Upgrade at the start of a cycle, `dart fix` in one go |
| Uses Navigation 2 patterns in a new Compose app without reason | Navigation 3 (you own the back stack) or type-safe Navigation 2.8+ |

## Pitfalls
- **OTA updates can't change native code.** An `eas update` that needs a new native module crashes old binaries. Use runtime versions or fingerprints (SDK 58 defaults to the `balanced` fingerprint) so updates only reach compatible builds.
- **Expo Go isn't your app.** Anything with native SDKs (purchases, Sentry, biometrics) needs a development build.
- **Flutter Material migration:** mixing old and new Material imports produces confusing duplicate-type errors. Migrate in one go with `dart fix`.
- **R8 is now on by default in Expo SDK 58.** Reflection-heavy libraries can break in release builds only. Test a release build before you ship.
- **Bundle and application IDs are permanent** on both stores. Decide them before the first upload.
- **Swift Export is Alpha.** Don't make it the only bridge for a production KMP app yet.
- **MAUI on CoreCLR drops old Android.** Check your minimum API (24+) and device mix before upgrading to .NET 11.
- **Tauri mobile plugin gaps.** Prototype every native feature you need (purchases, push, biometrics) before committing.
- **Upgrading two things at once.** Framework version + architecture + a big library change in one PR makes bugs untraceable.

## Checklist (any stack, day one)
- [ ] Bundle ID / application ID decided.
- [ ] Development build on a real iPhone and a real Android phone.
- [ ] Tests run in CI on every PR.
- [ ] Crash reporting receiving a test crash with a readable stack.
- [ ] Release build profile tested once (minification, env vars).
- [ ] Upgrade plan: subscribe to the framework's release notes feed.

## Quick reference

| Task | Expo | Flutter | Native iOS | Native Android |
|---|---|---|---|---|
| New project | `npx create-expo-app@latest` | `flutter create --org com.x app` | Xcode → New → App | Android Studio → Empty Activity |
| Run | `npx expo start --dev-client` | `flutter run` | ⌘R | ▶ Run |
| Doctor | `npx expo-doctor` | `flutter doctor` | – | – |
| Release build | `eas build -p all --profile production` | `flutter build appbundle` / `ipa` | Product → Archive | `./gradlew bundleRelease` |
| Submit | `eas submit` | Transporter / Play Console | Organizer / Xcode Cloud | Play Console / Gradle Play Publisher |
| OTA | `eas update --channel production` | – | – | – |

## FAQ

**Which framework should a TypeScript solo dev pick?**
Expo SDK 58 with Expo Router: cloud builds, OTA updates and mature purchase/push libraries. See [[Mobile App Build Walkthrough with Expo]].

**Which should a C# developer pick?**
Expo for a small paid companion (purchases and builds are easier); .NET MAUI if sharing C# code matters most and you accept a smaller ecosystem. Target .NET 10 (LTS) or 11 (STS); .NET 8/9 are out of support.

**Is React Native's New Architecture optional now?**
No. Expo SDK 55 removed the Legacy Architecture, and libraries like Reanimated v4 and FlashList v4 require the New Architecture.

**What changed in Flutter 3.50?**
The bundled Material and Cupertino libraries are deprecated in favour of `material_ui` / `cupertino_ui` packages; migrate in one go with `dart fix`.

**Is Compose Multiplatform ready for iOS?**
Stable since 1.8.0 (2025-05); 1.11 is current. Swift Export is still Alpha, so keep the Objective-C bridge for production.

**Can Tauri 2 build my mobile app too?**
Yes, but mobile plugin coverage is thinner than desktop and there's no first-party purchase plugin. Prototype every native feature first.

**How often do I need to upgrade?**
Plan for each Expo SDK (about three a year), each Flutter stable (at least four a year) and a yearly Apple/Google SDK requirement. Budget half a day to a day per upgrade.

**Do I need a Mac?**
For native iOS, Flutter iOS, MAUI iOS and Tauri iOS builds, yes (or a cloud Mac). Expo's EAS Build is the exception.

## Unverified / changes fast
- .NET 11 GA date (2026-11-10 vs 2026-10-19 listings) and RevenueCat's .NET MAUI support. *(GA date confirmed 2026-11-10 on 2026-11-28; RevenueCat MAUI support still unverified.)*
- `dotnet new maui -f net10.0` template flags and the MAUI workload install steps for .NET 11 SDKs.
- Impeller on Flutter desktop in 2026.
- Swift Export leaving Alpha (not as of Kotlin 2.4.20).
- Tauri mobile purchase plugin options.
- Expo's post-SDK-58 release cadence.
- Expo `setNotificationHandler` and other API details change between SDKs; check the versioned docs.
- RN 0.89 date (2026-12-07) is a schedule entry seen 2026-12-01, not a release.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source apps per framework.
- [[Official Documentation Directory]] — official docs for every framework here.
- [[Talks, Courses and Channels Worth Your Time]] — framework talks and channels.
- Expo SDK reference: https://docs.expo.dev/versions/latest/
- Flutter docs: https://docs.flutter.dev/
- .NET MAUI docs: https://learn.microsoft.com/en-us/dotnet/maui/
- Kotlin Multiplatform docs: https://kotlinlang.org/docs/multiplatform.html

## Sources
- https://developer.apple.com/wwdc26/guides/swiftui/ — SwiftUI WWDC26 changes (checked 2026-11)
- https://dev.to/arshtechpro/wwdc26-whats-new-in-swiftui-a-developers-breakdown-1333 — secondary summary (2026-11)
- https://expo.dev/changelog/sdk-55 — Legacy Architecture removed (2026-11)
- https://expo.dev/blog/upgrading-to-sdk-55 (2026-11)
- https://docs.expo.dev/guides/new-architecture (2026-11)
- https://expo.dev/changelog/sdk-56 — expo-av removed, bytecode diffing (2026-11)
- https://expo.dev/changelog/sdk-57 — cadence notes (2026-11)
- https://expo.dev/changelog/sdk-58 — SDK 58 features and gotchas (2026-11)
- https://expo.dev/blog/how-to-upgrade-to-sdk-58 (2026-11)
- https://expo.dev/changelog (2026-11)
- https://docs.expo.dev/build/eas-json/ and https://docs.expo.dev/eas/json/ — eas.json schema (2026-11)
- https://docs.expo.dev/build/building-on-ci/ — GitHub Actions pattern (2026-11)
- https://docs.expo.dev/eas/workflows/examples/e2e-tests/ — Maestro on EAS (2026-11)
- https://docs.expo.dev/develop/unit-testing/ — jest-expo (2026-11)
- https://reactnative.dev/versions and https://reactnative.dev/blog — RN versions (2026-11)
- https://reactnative.dev/blog/2026/04/07/react-native-0.85 (2026-11)
- https://alternativeto.net/news/2026/5/expo-sdk-56-brings-stable-expo-ui-faster-builds-and-react-native-0-85/ (2026-11)
- https://docs.flutter.dev/release/release-notes and https://docs.flutter.dev/release/whats-new — Flutter 3.50 (2026-11)
- https://flutter.dev/blog/flutter-darts-2026-roadmap — roadmap (2026-11)
- https://devnewsletter.com/p/state-of-flutter-2026/ (2026-11)
- https://riverpod.dev/docs/introduction/getting_started (2026-11)
- https://pub.dev/packages/go_router (2026-11)
- https://developer.android.com/guide/navigation/navigation-3 and https://developer.android.com/guide/navigation/navigation-3/basics (2026-11)
- https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications — iPhone Duo sizes (2026-11)
- https://blog.jetbrains.com/kotlin/2025/05/compose-multiplatform-1-8-0-released-compose-multiplatform-for-ios-is-stable-and-production-ready/ (2026-11)
- https://blog.jetbrains.com/kotlin/2026/05/compose-multiplatform-1-11-0 (2026-11)
- https://kotlinlang.org/docs/multiplatform/compose-compatibility-and-versioning.html (2026-11)
- https://blog.jetbrains.com/kotlin/2026/06/kotlin-2-4-0-released/ — Kotlin 2.4.0 (2026-11)
- https://blog.jetbrains.com/kotlin/2026/09/kotlin-2-4-20-released/ — Kotlin 2.4.20, Swift export features (2026-11)
- https://kotlinlang.org/docs/native-swift-export.html — Swift export Alpha (2026-11)
- https://learn.microsoft.com/en-us/dotnet/maui/whats-new/dotnet-11 — MAUI in .NET 11 (2026-11)
- https://devblogs.microsoft.com/dotnet/dotnet-maui-moves-to-coreclr-in-dotnet-11/ — CoreCLR move (2026-11)
- https://v2.tauri.app/develop/plugins/develop-mobile/ — Tauri mobile plugins (2026-11)
- https://tauri.app/release/core/ — Tauri 2.12 releases (2026-11)
- https://tech-insider.org/kotlin-multiplatform-vs-flutter-vs-react-native-2026/ — comparison (opinion, 2026-11)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 released 2026-11-10, STS, CoreCLR default for MAUI, .NET 8/9 end of support (checked 2026-11-28)
- https://reactnative.dev/blog/2026/10/19/react-native-0.88 — RN 0.88 (2026-11-28)
- https://developer.apple.com/news/upcoming-requirements/ — Xcode 26 SDK requirement since 2026-04-28 (2026-11-28)

## Related
- [[Sleek Mobile App UI References]] · [[Component State Matrix]] · [[Design Systems and Tokens]]
- [[Choosing an App Stack]] · [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]] · [[Mobile Testing in Depth]] · [[Web and Desktop Frameworks]] · [[Full-stack Starter Template for a Solo Dev]] · [[Performance and App Size]] · [[Shipping to the App Stores]] · [[In-app Purchases and Subscriptions]] · [[Push Notifications and Deep Links]] · [[Mobile Layout and Navigation]] · [[Platform Design Languages]] · [[App Development MOC]]
