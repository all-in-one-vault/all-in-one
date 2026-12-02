---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, performance]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "What to measure (cold start, jank, ANRs, memory, size, Web Vitals), budgets, tools per platform, and concrete fixes with code for React Native/Expo (Hermes, FlashList, expo-image, deferred init, bundle analysis), Flutter, native iOS/Android (Baseline Profiles, R8) and Next.js, plus where app megabytes come from and a pre-release checklist."
use-when: ["an app feels slow to start or janky when scrolling", "setting performance budgets before launch", "Play Console shows high ANR or crash rates", "the app download size is growing", "profiling a release build on a cheap phone"]
stack: [react-native, expo, hermes, flutter, swiftui, jetpack-compose, nextjs, tauri, electron]
level: intermediate
verified: 2026-11-28
---

# Performance and App Size

> [!summary] TL;DR
> - **Measure in release builds on a cheap Android phone and an older iPhone.** Debug builds and flagships hide real problems.
> - **Track per release:** cold start, frame drops on long lists, ANR and crash rates, peak memory, download size.
> - **Most wins are boring:** fewer SDKs, smaller images, virtualised lists (FlashList, `LazyColumn`, `List`), deferred startup work, App Bundles + R8, Baseline Profiles.
> - **Expo SDK 58:** Hermes V1 default (since RN 0.84), R8 on by default for Android release builds; test release builds because reflection-heavy libraries can break.
> - **Play Android vitals** affect visibility; keep user-perceived crash and ANR rates well below the bad-behaviour thresholds (about 1.09% and 0.47%, **unverified**).

## Use this note when
- Users or vitals say the app is slow, heavy or crashy, or you're setting budgets before launch.
- **Read instead:** [[Profiling CPU and Memory]] and [[Benchmarks and Performance Tests]] for Windows/.NET; [[Performance and Profiling in Engines]] and [[Performance, Streaming and Mobile]] for games and Roblox; [[Caching and Scaling Just Enough]] for backend speed; [[Performance Tweaks - Real vs Placebo]] for PC "optimiser" claims.

## What to measure

| Metric | What it is | Why it matters |
|---|---|---|
| **Cold start** | Tap icon → first useful screen | First impression; long starts hurt Day-0 retention |
| **Time to interactive** | Until the first screen responds to input | Users tap before you're ready |
| **Frame rate / jank** | Dropped frames while scrolling and animating | "Feels cheap" |
| **ANR / hangs** | Android "App Not Responding", iOS hangs | Play vitals and store ranking |
| **Crash-free sessions** | % of sessions without a crash | Store vitals, reviews |
| **Memory** | Peak and steady-state | iOS kills memory-heavy apps in the background |
| **Download / install size** | What the store shows | Install conversion on slow connections |
| **Battery / network** | Background wakeups, data used | Uninstalls, OS restrictions |
| **Web: Core Web Vitals** | LCP, INP, CLS | SEO and conversion |

## Suggested budgets (rules of thumb, not platform rules)

| Item | Target |
|---|---|
| Cold start on a mid-range Android phone | Under ~2 s to a useful screen |
| Warm start | Under ~1 s |
| Scrolling | No visible jank on long lists (60 fps; 120 on ProMotion where possible) |
| Crash-free sessions | 99.5%+ |
| JS bundle (RN) | Watch growth per release; investigate any big jump |
| Download size | As small as you can; investigate every new SDK's cost |
| Web LCP | Under ~2.5 s on mobile; INP under ~200 ms |

Measure on a **cheap Android phone** in a **release build**. Debug builds and flagship phones hide real problems.

## Tools

| Platform | Tools |
|---|---|
| iOS | Xcode Instruments (Time Profiler, Allocations, Hangs), MetricKit, Xcode Organizer (launch time, hangs, disk writes) |
| Android | Android Studio Profiler, Macrobenchmark + Baseline Profiles, Play Console Android vitals (ANR/crash rates), Perfetto traces |
| React Native | React Native DevTools, Hermes profiler, Sentry performance/profiling, Expo Atlas (bundle contents) |
| Flutter | Flutter DevTools (performance, memory, app size tool), `flutter build ... --analyze-size` |
| Web | Lighthouse, Chrome DevTools Performance, Next.js Bundle Analyzer (and the `next-bundle-optimizer` agent skill Next.js announced in 2026-10) |
| Desktop | Tauri: `cargo` profiling + webview devtools; Electron: Chromium devtools + `process.getProcessMemoryInfo` |

## React Native / Expo

- **Engine:** Hermes V1 is the default since RN 0.84. Keep it; JSC isn't the path forward.
- **Lists:** FlashList v4 (New Architecture) instead of `FlatList` for long lists. Give items stable keys and fixed or estimated sizes.
- **Re-renders:** keep state local; select narrowly from Zustand (`useStore(s => s.one)`); memoise expensive rows; React Compiler (opt-in in new Next.js projects, available for RN too) can remove much manual memoisation.
- **Animations:** Reanimated v4 runs on the UI thread; avoid JS-driven animations for gestures.
- **Images:** `expo-image` with caching and correctly sized sources. Huge images are the most common memory problem.
- **Startup:** lazy-load heavy screens; defer analytics/AI SDK init until after the first frame; avoid large synchronous storage reads at launch (`SecureStore` sync calls block the JS thread).
- **Release builds:** Expo SDK 58 turns on **R8** by default for Android release builds (smaller, faster), but reflection-heavy libraries may need keep rules. Test the release build.
- **Updates:** EAS Update uses Hermes bytecode diffing (on by default since SDK 56), so OTA downloads stay small.

A virtualised list with FlashList and `expo-image`:

Not run — check before use.
```tsx
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { memo } from "react";
import { Text, View } from "react-native";

type Row = { id: string; name: string; thumbUrl: string };

const LoadoutRow = memo(function LoadoutRow({ item }: { item: Row }) {
  return (
    <View style={{ flexDirection: "row", height: 72, alignItems: "center", gap: 12 }}>
      <Image source={{ uri: item.thumbUrl }} style={{ width: 56, height: 56 }}
             contentFit="cover" cachePolicy="memory-disk" recyclingKey={item.id} transition={100} />
      <Text numberOfLines={1}>{item.name}</Text>
    </View>
  );
});

export function LoadoutList({ data }: { data: Row[] }) {
  return (
    <FlashList
      data={data}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => <LoadoutRow item={item} />}
      // FlashList v2+ measures items itself; older versions needed estimatedItemSize={72}
    />
  );
}
```

Deferring non-critical startup work:

Not run — check before use.
```tsx
// app/_layout.tsx (fragment)
import { useEffect } from "react";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const ready = useAppReady();                       // only what the first screen needs: local DB open, session read
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    // after first frame: heavier, non-critical init
    requestAnimationFrame(() => {
      setTimeout(() => { initPurchases(); startSync(); prefetchImages(); }, 0);
    });
  }, [ready]);
  if (!ready) return null;
  return <Stack />;
}
```

`InteractionManager` was removed from React Native's root exports in 0.87/0.88, so use `requestAnimationFrame` / `setTimeout` or an idle-callback helper instead.

Finding what's in the JS bundle:

Not run — check before use.
```sh
# Expo Atlas (bundle visualiser) during export
EXPO_UNSTABLE_ATLAS=true npx expo export --platform android
npx expo-atlas                       # opens the report (check the command name for your SDK)
# or source-map-explorer
npx expo export --platform android --source-maps --output-dir dist
npx source-map-explorer dist/_expo/static/js/android/*.hbc.map
```

## Flutter

- Profile in `--profile` mode, never debug.
- Use `const` widgets, `ListView.builder` for long lists, and `RepaintBoundary` around expensive animated parts.
- Impeller is the default renderer on iOS and Android API 29+; check shader-heavy screens on older devices.
- Size: `--split-debug-info` + `--obfuscate`, icon tree-shaking (on by default in release), deferred components on Android for rarely used features. Use the DevTools app-size tool to see what's large.
- Web: Flutter 3.50 added `--web-content-hash` for cache-busting; WebAssembly builds improve speed on supporting browsers.

Not run — check before use.
```sh
flutter run --profile                          # real performance numbers
flutter build appbundle --analyze-size         # size breakdown, open in DevTools
flutter build apk --target-platform android-arm64 --analyze-size
```

## Native

- **iOS:** move work off the main thread (`Task`, actors); `LazyVStack`/`List` for long content; check launch time in Organizer; App Thinning delivers only the assets each device needs. Use MetricKit to collect launch, hang and memory reports from real users.
- **Android:** ship an **App Bundle** (`.aab`) so Play delivers per-device splits; enable R8 shrinking and resource shrinking; add **Baseline Profiles** to speed up startup and first-run scrolling; use `LazyColumn` with keys.

Not run — check before use.
```kotlin
// app/build.gradle.kts (fragment)
android {
    buildTypes {
        release {
            isMinifyEnabled = true          // R8 code shrinking + optimisation
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}
dependencies {
    implementation("androidx.profileinstaller:profileinstaller:1.4.1")   // installs Baseline Profiles (version unverified)
    "baselineProfile"(project(":baselineprofile"))                        // module generated by the Baseline Profile wizard
}
```

Generate the profile with Android Studio's Baseline Profile generator module and a Macrobenchmark that walks startup and the main list.

## Web (Next.js)

- Default to Server Components; ship client components only where you need interactivity.
- Use `next/image` and `next/font`; lazy-load below-the-fold widgets.
- Check the bundle analyzer on every dependency addition. Charting, date and icon libraries are common culprits.
- Cache Components (`"use cache"`) for shared data; never cache per-user responses without keying them per user.
- Next.js 16.3 added Instant Navigations and 16.4 added lazy compilation and smaller Turbopack output; upgrading is often the cheapest speed-up.

## App size: where the megabytes come from

| Source | Fix |
|---|---|
| Unused native SDKs (ads, analytics, social) | Remove what you don't use; each SDK adds size and startup work |
| Images and fonts in the bundle | Compress, use vector icons, subset fonts, load large media on demand |
| Multiple architectures/densities | App Bundle (Android) and App Thinning (iOS) handle it; don't ship a universal APK to Play |
| Debug symbols | Strip from the shipped binary; upload separately to Sentry/Crashlytics |
| JS bundle | Avoid huge libraries (moment, full lodash); check with a bundle visualiser |
| On-device ML models | Download on demand (Play Asset Delivery, On-Demand Resources) instead of bundling |
| Electron | Chromium itself (~80 MB+ installers); consider Tauri for small utilities (see [[Web and Desktop Frameworks]]) |

Store size limits to know (from general knowledge, **unverified** for 2026): Play's compressed download limit for the base module of an App Bundle is around 200 MB (use Play Asset Delivery beyond that); Apple shows a cellular-download prompt above a size threshold the user controls in Settings.

## Decision guide

| Symptom | First suspect | Tool |
|---|---|---|
| Slow cold start | Synchronous init, big JS bundle, many SDKs | Sentry app-start, Perfetto/Instruments, Atlas |
| Jank on scroll | Non-virtualised list, big images, re-renders | Perf monitor, React DevTools profiler, FlashList |
| Gets slower over time | Leaked listeners/intervals, unbounded caches | Memory profiler, heap snapshots |
| ANRs (Android) | Work on the main thread: disk, crypto, JSON parsing | Play vitals ANR clusters, StrictMode |
| Killed in background (iOS) | High memory | Instruments Allocations, image sizes |
| Release-only crash | R8/minification, missing env vars | Test release build, keep rules |
| Big download | Bundled media, unused SDKs, universal APK | Play size report, App Store Connect size report |

## Performance checklist before release

- [ ] Release build profiled on a low-end Android phone and an older iPhone.
- [ ] Cold start measured and recorded per release (track the trend).
- [ ] Long lists scroll smoothly; images sized and cached.
- [ ] No synchronous heavy work at startup; SDK init deferred where possible.
- [ ] Android: `.aab`, R8 on, Baseline Profile (native) or tested release build (Expo).
- [ ] Crash-free sessions and ANR rate visible in Sentry/Play vitals.
- [ ] Bundle analysed after adding any dependency.
- [ ] Web: Lighthouse mobile run on the landing page; LCP image optimised.

## Measuring cold start by hand

You don't need a paid tool to get a first number. Run each measurement 5 times, throw away the first, and record the median.

| Platform | Command / place | What it reports |
|---|---|---|
| Android | `adb shell am force-stop com.example.app` then `adb shell am start -W -n com.example.app/.MainActivity` | `TotalTime` (ms) to first frame drawn |
| Android | Logcat filter `Displayed com.example.app` | Same "time to initial display" the system logs |
| Android | `reportFullyDrawn()` (native) or a Sentry app-start span | Time to *full* display, after your data loads |
| iOS | Xcode → Product → Profile → App Launch template | Pre-main, post-main, first frame |
| iOS | Xcode Organizer → Launch Time (real users, release builds only) | Percentiles from opted-in users |
| Expo / RN | Sentry `appStartTime` measurement, or `performance.now()` logged at first render | JS-side start time |
| Flutter | `flutter run --profile --trace-startup` | Writes `start_up_info.json` with time to first frame |

Not run — check before use.

```sh
# Android: five cold starts, print TotalTime only
for i in 1 2 3 4 5; do
  adb shell am force-stop com.example.recipebox
  adb shell am start -W -n com.example.recipebox/.MainActivity | grep TotalTime
  sleep 2
done
```

**Cold vs warm vs hot:** cold = process not running (what users get after a reboot or after the OS killed you); warm = process alive, activity recreated; hot = app just backgrounded. Budget and report cold.

## Size budget per feature

Before adding an SDK, look up its cost. Rough, general-knowledge ranges (**unverified**; measure your own build):

| Addition | Typical download cost | Startup cost | Alternative |
|---|---|---|---|
| Ads SDK + mediation adapters | Several MB per network | High (init, consent) | One network, lazy init after consent |
| Firebase Analytics + Crashlytics | ~1–3 MB | Low–medium | Sentry only, or PostHog lite |
| Session replay | ~1 MB+ | Medium (recording) | Sample 1–5% of sessions |
| Maps SDK | Several MB | Medium | Static map image for a single location |
| On-device ML model | Size of the model (often 10–500 MB) | Load time | Download on demand, or server inference |
| Lottie animation library | ~0.5–1 MB + JSON files | Low | Reanimated / CSS-like animations |
| Full icon font (e.g. all of an icon set) | 0.5–2 MB | Low | Subset or individual SVGs |

Track the store-reported size in a table in the project note each release, so a 6 MB jump is noticed the day it happens.

## Memory: the iOS background-kill problem

iOS terminates apps in the background under memory pressure without a crash report (it's a "jetsam" event). Symptoms: users say "the app restarts every time I switch back". Fixes:

1. Decode images at display size (`expo-image` and `Image.network(cacheWidth:)` in Flutter do this when you set sizes).
2. Clear in-memory caches on `AppState` → `background` (RN) or `didReceiveMemoryWarning` / `UIApplication.didReceiveMemoryWarningNotification` (native).
3. Keep large lists virtualised; never hold every row's image in state.
4. Check Xcode Organizer → Terminations for "memory limit" counts after a release.

## Worked example

**App:** an example recipe app (Expo SDK 58). It shows saved recipes with a photo thumbnail, syncs them with Supabase, and has a paid "Pro" tier via RevenueCat. A tester on a budget Android phone says it takes "ages" to open and stutters when scrolling 200 saved recipes.

**Step 1 — get numbers on the slow device, in release.**
`eas build --profile preview --platform android` (an internal APK with release settings), install, then run the `am start -W` loop above. Baseline: median `TotalTime` 3,400 ms. Scrolling 200 rows: visible stutter; React Native perf monitor shows the JS thread dropping to ~30 fps.

**Step 2 — look at what runs at startup.**
`app/_layout.tsx` initialises RevenueCat, PostHog, Sentry and the sync service before hiding the splash screen, and reads the recipe cache with a synchronous `SecureStore.getItem`.

**Step 3 — fix startup.**
- Move the recipe cache from SecureStore to `expo-sqlite` (SecureStore is for secrets like the session token, not 200 rows of JSON).
- Keep only Sentry before first frame (so startup crashes are still caught). Defer RevenueCat, PostHog and the sync service with the deferred-init pattern above.
- Result: 3,400 ms → 1,700 ms median.

**Step 4 — fix the list.**
- Swap `FlatList` for `FlashList` using the `LoadoutRow` pattern above.
- Thumbnails were full-size 1024×1024 photos from storage; ask the image CDN / storage transform for 112×112 WebP thumbnails (2× the 56 pt display size) instead.
- Wrap the row in `memo`, and select only `recipes` from the Zustand store, not the whole store.

Not run — check before use.

```ts
// store.ts — narrow selectors so rows don't re-render on unrelated changes
import { create } from "zustand";

type Recipe = { id: string; name: string; thumbUrl: string; minutes: number };
type State = {
  recipes: Recipe[];
  connection: "idle" | "connecting" | "online" | "offline";
  setRecipes: (r: Recipe[]) => void;
};

export const useStore = create<State>((set) => ({
  recipes: [],
  connection: "idle",
  setRecipes: (recipes) => set({ recipes }),
}));

// In the list screen: re-renders only when recipes change, not on connection-status updates
export const useRecipes = () => useStore((s) => s.recipes);
```

- Result: no dropped frames visible; JS thread stays near 60 fps.

**Step 5 — check size.**
Expo Atlas shows a full date library (only used to format one "last synced" label) and an icon font with 3,000 glyphs. Replace with `Intl.RelativeTimeFormat` and individual SVG icons. Play's size report drops by about 2 MB (example figure).

**Same method on a website:** for a marketing site or web app, the equivalent pass is a Lighthouse mobile run, the Next.js bundle analyzer, replacing an unsized hero image with `next/image`, and moving a chat widget's script to load after interaction; record LCP and INP per deploy the way cold start is recorded here.

**Step 6 — guard it.**
Add to the release checklist: cold start median under 2,000 ms on the budget phone; Sentry alert if p75 app start rises by more than 20% release-over-release.

## What great looks like (performance acceptance bar)

A build passes when all of these hold on a **release build** on a **mid-range Android phone (3–4 GB RAM, 2–4 years old)** and the **oldest iPhone the app supports**:

- [ ] Cold start median of 5 runs ≤ 2,000 ms to a useful screen; recorded in the project note with the build number.
- [ ] No frame drops visible when flinging the longest list (500+ rows) top to bottom; frame timing in the profiler shows < 5% janky frames.
- [ ] Every tap gives feedback within ~100 ms (pressed state, haptic or navigation start) even if data loads later.
- [ ] Screens that load data show a skeleton or cached content, never a blank screen with a centred spinner for > 300 ms.
- [ ] Memory after 10 minutes of normal use is within ~20% of memory after 1 minute (no steady growth).
- [ ] No main-thread disk, crypto or JSON parse > 16 ms (Android StrictMode clean in debug; no Hangs in Instruments).
- [ ] Download size known and within the budget set at project start; no single release grows it > 10% without a written reason.
- [ ] Crash-free sessions ≥ 99.5% and user-perceived ANR rate well under Play's threshold in the first week.
- [ ] Battery: no background work more often than the OS-scheduled minimum; no location or wake locks left running after the feature ends.

## Perceived performance: feeling fast without being faster

Users judge speed by feedback, not by milliseconds. These patterns often matter more than raw optimisation:

| Pattern | What it does | How |
|---|---|---|
| **Instant press feedback** | Shows the tap registered | `Pressable` pressed style / Flutter `InkWell` / native ripple + light haptic on commit |
| **Optimistic updates** | UI changes before the server answers; rolls back on error | TanStack Query `onMutate` + rollback; Riverpod state update before `await` |
| **Cached-first screens** | Show last known data, refresh in the background | `staleTime` + persisted query cache; SQLite as the source of truth ([[Offline-first and Sync]]) |
| **Skeletons that match the layout** | No layout shift when data arrives | Same heights as final rows; shimmer off when reduced motion is on |
| **Prefetch on intent** | Data ready before navigation | Prefetch detail on row press-in, or for the first 3 visible rows |
| **Progressive images** | Something shows immediately | `expo-image` `placeholder` (blurhash/thumbhash), Flutter `FadeInImage` |
| **Navigation first, data second** | Screen transition starts at once | Never `await` a fetch before `router.push` |

Optimistic mutation with rollback (TanStack Query v5 style):

Not run — check before use.

```ts
// src/data/useToggleFavourite.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Recipe = { id: string; name: string; favourite: boolean };

export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (r: Recipe) => api.setFavourite(r.id, !r.favourite),
    onMutate: async (r) => {
      await qc.cancelQueries({ queryKey: ["recipes"] });
      const previous = qc.getQueryData<Recipe[]>(["recipes"]);
      qc.setQueryData<Recipe[]>(["recipes"], (list = []) =>
        list.map((x) => (x.id === r.id ? { ...x, favourite: !x.favourite } : x)),
      );
      return { previous };
    },
    onError: (_err, _r, ctx) => ctx?.previous && qc.setQueryData(["recipes"], ctx.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: ["recipes"] }),
  });
}
declare const api: { setFavourite(id: string, value: boolean): Promise<void> };
```

## Animation performance (60/120 fps)

- **React Native:** gesture-driven animation must run on the UI thread: Reanimated `useSharedValue` + `useAnimatedStyle`, Gesture Handler v2+ gestures. Animate `transform` and `opacity`, not `width`/`height`/`top`, which trigger layout every frame.
- **Flutter:** prefer implicit animations (`AnimatedContainer`, `AnimatedOpacity`) and `RepaintBoundary` around animated parts; avoid `Opacity` widgets wrapping large subtrees (use `FadeTransition`).
- **SwiftUI:** animate value changes with `withAnimation`; keep heavy views out of the animated subtree; use `drawingGroup()` only for many small shapes.
- **Compose:** read animated state in the draw or layout phase (`Modifier.graphicsLayer { alpha = a.value }`) instead of in composition, so only drawing reruns.
- **Respect reduced motion** everywhere (`AccessibilityInfo.isReduceMotionEnabled`, `MediaQuery.disableAnimations`, `@Environment(\.accessibilityReduceMotion)`); see [[Motion and Micro-interactions]].

Not run — check before use.

```tsx
// Press-scale button on the UI thread (Reanimated v4-era API)
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Pressable } from "react-native";
import * as Haptics from "expo-haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ScaleButton({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPressIn={() => { scale.value = withSpring(0.96, { damping: 20, stiffness: 400 }); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      onPress={() => { Haptics.selectionAsync(); onPress(); }}
      style={style}
    >
      {children}
    </AnimatedPressable>
  );
}
```

## SwiftUI and Compose: the re-render traps

| Stack | Trap | Fix |
|---|---|---|
| SwiftUI | Using `ObservableObject` with many `@Published` properties; every change redraws every observing view | Use the Observation framework (`@Observable`, iOS 17+): views only update for properties they read |
| SwiftUI | Unstable identity in `ForEach` (indices, `UUID()` created in body) | Stable `id` from the model |
| SwiftUI | Heavy work in `body` or in `init` of a view | Move to `.task {}` or the model; `body` should be cheap and pure |
| Compose | Unstable parameters (plain `List<T>`, classes from other modules) make composables non-skippable | Immutable collections, `@Immutable`/`@Stable`, and strong skipping mode (default in recent Compose compilers, **unverified** version) |
| Compose | Reading fast-changing state high in the tree (scroll offset) | `derivedStateOf`, read in a lambda modifier (`Modifier.offset { }`) |
| Compose | `LazyColumn` without `key` and `contentType` | Pass both so items are reused correctly |
| Flutter | Rebuilding the whole screen from a top-level provider watch | `ref.watch(provider.select((s) => s.field))`, split widgets, `const` constructors |

Not run — check before use.

```kotlin
// Compose: stable list item and keyed LazyColumn
@Immutable
data class HabitRow(val id: String, val title: String, val doneToday: Boolean)

@Composable
fun HabitList(rows: List<HabitRow>, onToggle: (String) -> Unit) {
    LazyColumn {
        items(rows, key = { it.id }, contentType = { "habit" }) { row ->
            HabitItem(row = row, onToggle = onToggle)
        }
    }
}
```

## Network and battery

- **Payloads:** paginate (cursor, 20–50 items); request only needed fields; gzip/brotli on the server; image transforms to display size and WebP/AVIF.
- **HTTP caching:** send `ETag`/`Cache-Control` from your API; RN `fetch` and Flutter `http` don't cache by default, so let TanStack Query / Riverpod caches or a SQLite cache do it.
- **Batch background work:** Android WorkManager with constraints (unmetered, charging) for uploads; iOS `BGAppRefreshTask` / `BGProcessingTask`; `expo-background-task` in Expo. The OS decides timing; never rely on exact intervals.
- **Location and sensors:** lowest accuracy that works, stop updates when the screen goes away; background location needs strong justification at review on both stores.
- **Websockets:** close on background, reconnect with backoff on foreground; use push for wake-ups instead of a socket held open.

## Guarding performance in CI

| Stack | Tool | What it catches |
|---|---|---|
| React Native | Reassure (Callstack) component render-time tests | Render count/time regressions in key components (**unverified** current maintenance) |
| React Native | Maestro flow timed in CI + Sentry app-start alert | Startup regressions on real builds |
| Android native | Macrobenchmark `StartupTimingMetric`, `FrameTimingMetric` on a Firebase Test Lab or physical device | Startup and scroll jank |
| iOS native | XCTest `measure(metrics: [XCTApplicationLaunchMetric()])` | Launch time regressions |
| Flutter | `integration_test` with `traceAction` + timeline summary | Frame build/raster times |
| All | Size check: fail the build if the `.aab`/`.ipa` grows > X MB vs `main` | Silent SDK bloat |

## Second worked example — a Compose habit tracker that stutters

**App:** an example Android-only habit tracker in Jetpack Compose with a home-screen widget. Users report the main list stutters when ticking a habit, and the app takes 2.8 s to open on budget phones.

1. **Measure:** Macrobenchmark `StartupTimingMetric` (cold, 5 iterations) → median 2.8 s. Layout Inspector's recomposition counts show every row recomposes when one habit is ticked.
2. **Cause 1 (recomposition):** the screen passes `List<Habit>` where `Habit` lives in a data module without Compose's stability inference, and the row reads a `LocalDate.now()` call in composition. Fix: map to an `@Immutable HabitRow` UI model in the ViewModel, compute "done today" in the ViewModel, add `key = { it.id }`.
3. **Cause 2 (startup):** the `Application` class initialises the analytics SDK, the widget updater and a Room migration on the main thread. Fix: App Startup library for lazy init, run the migration in a coroutine before the first query, and move widget updates to WorkManager.
4. **Baseline Profile:** generate one covering startup and scrolling the list; ship with `profileinstaller`.
5. **Result (illustrative):** cold start 2.8 s → 1.4 s; recompositions on tick: all rows → 1 row. Add the Macrobenchmark to CI with a 1.8 s fail threshold.

## Common AI mistakes on performance tasks

| Mistake | Fix |
|---|---|
| "Optimises" by wrapping every component in `memo`/`useCallback` without profiling | Profile first; memoise hot rows and stable callbacks only |
| Suggests `InteractionManager.runAfterInteractions` | Removed in RN 0.87/0.88 exports; use `requestAnimationFrame` + `setTimeout` or an idle helper |
| Measures in Expo Go / debug / simulator and reports numbers | Release build, real low-end device |
| Adds a heavy library (moment, lodash, chart kit) for one function | `Intl` APIs, small focused packages |
| Uses `ScrollView` + `map` for long lists | FlashList / `ListView.builder` / `LazyColumn` / `List` |
| Loads full-resolution images into thumbnails | Server-side resize, `expo-image` / `cacheWidth` |
| Animates layout properties from JS | UI-thread transforms/opacity |
| Turns off R8 to "fix" a release crash | Add keep rules for the specific library |

## Pitfalls
- **Debug builds lie.** RN dev mode and Flutter debug mode are much slower than release; never judge performance there.
- **Analytics and replay SDKs cost startup time.** Sample session replay and defer init.
- **Fonts and icon packs** quietly add megabytes. Subset them.
- **Memory leaks from listeners** (subscriptions, intervals, websockets) show up as slowdowns after long sessions. Clean up in effect teardown.
- **Over-memoising.** `memo` everywhere adds cost; profile first, then memoise the hot rows.
- **Optimising the wrong device.** Your users' median phone is slower than yours; check Play Console device catalogue.
- **Putting bulk data in secure storage.** Keychain/Keystore reads are slow and SecureStore sync calls block the JS thread. Store secrets there, data in SQLite/MMKV.
- **Measuring once.** A single cold-start run varies by hundreds of ms. Take the median of 5.
- **Forgetting R8 keep rules.** If a release build crashes with `ClassNotFoundException` or a JSON field comes back null, a reflection-based library lost classes to R8; add keep rules or use code generation.

## FAQ

**What is a good cold-start time for a small app?**
Aim for under about 2 s to a useful screen on a mid-range Android phone and under 1 s warm. These are rules of thumb, not store rules.

**Does Hermes need any setup in Expo SDK 58?**
No. Hermes V1 is the default engine; keep it and don't switch back to JSC.

**Why does my release build crash when debug works?**
Most often R8 shrinking (on by default for Expo SDK 58 Android release builds) removed a class a library loads by reflection, or a build-time env var is missing. Test a release build before every submission; see [[Shipping to the App Stores]].

**FlashList or FlatList?**
FlashList for any list that can exceed a screen or two; FlatList is fine for a dozen rows. Give rows stable keys either way.

**How do I see what makes my JS bundle big?**
Run Expo Atlas or `source-map-explorer` on an exported bundle (commands above), and look for date, chart and icon libraries first.

**Do Android vitals really affect visibility?**
Google says apps above the bad-behaviour thresholds can get less visibility and warnings on the listing. Check Play Console → Android vitals weekly after launch.

**Is Tauri really smaller than Electron for a desktop companion?**
Usually yes, because Tauri uses the system webview instead of bundling Chromium; see [[Web and Desktop Frameworks]] for the trade-offs.

**How do I keep performance from slipping later?**
Record cold start and size per release in the project note and add Sentry alerts on app-start regressions. [[Performance Budgets and Measurement Recipes]] has more recipes.

**My app is fast but users still call it slow. Why?**
Usually missing feedback: a spinner on every navigation, no pressed states, content that jumps when it loads. Apply the perceived-performance patterns above before profiling deeper.

**Is the New Architecture automatically faster?**
It removes the old bridge and enables synchronous native calls and concurrent rendering, but a slow list or a heavy startup is still slow. It has been the only architecture since RN 0.82, so there is nothing to switch on; fix the app-level issues.

**Should a sleek UI with blur and glass effects worry me?**
Yes on low-end Android: large live blurs are expensive. Use them on small surfaces (tab bar, sheet header), fall back to a solid translucent colour on weak devices, and test. See [[Dark Mode, Glass and Neon Styles Done Right]] and [[Sleek Mobile App UI References]].

**What's the quickest win for a Compose or SwiftUI app?**
Compose: Baseline Profile + stable UI models + keyed lazy lists. SwiftUI: migrate to `@Observable` and move work out of `body`.

## Unverified / changes fast
- Android vitals bad-behaviour thresholds (about 1.09% user-perceived crash rate, 0.47% user-perceived ANR rate, from general knowledge).
- Store size limits (Play ~200 MB base module, Apple cellular prompt).
- Expo Atlas command names; FlashList v2+/v4 sizing behaviour; `profileinstaller` version.
- SDK size ranges in "Size budget per feature" and the worked example's figures are illustrative, not measured.
- `flutter run --trace-startup` output file name may differ by Flutter version.
- Compose strong skipping default and Reassure maintenance status are general knowledge (not re-checked 2026-12-01).
- The Compose worked example's numbers are illustrative.

## Real-world references
- [[Performance Budgets and Measurement Recipes]] — vault recipes for budgets and measuring.
- [[Reference Repos - Mobile Apps]] — open-source mobile apps to compare startup and list patterns.
- [[Official Documentation Directory]] — links to platform performance docs.
- Android "App startup time": https://developer.android.com/topic/performance/vitals/launch-time
- Android Baseline Profiles overview: https://developer.android.com/topic/performance/baselineprofiles/overview
- Flutter performance best practices: https://docs.flutter.dev/perf/best-practices
- web.dev Core Web Vitals: https://web.dev/articles/vitals

## Sources
- https://reactnative.dev/blog — Hermes V1 default, removed exports (checked 2026-11)
- https://expo.dev/changelog/sdk-56 — bytecode diffing (2026-11)
- https://expo.dev/changelog/sdk-58 — R8 default (2026-11)
- https://docs.flutter.dev/release/whats-new — `--web-content-hash` (2026-11)
- https://flutter.dev/blog/flutter-darts-2026-roadmap — Impeller migration (2026-11)
- https://nextjs.org/blog (2026-11)
- https://nextjs.org/blog/next-16-4 (2026-11)
- https://nextjs.org/docs/app/getting-started/installation (2026-11)
- https://docs.expo.dev/versions/latest/sdk/securestore/ — sync calls block JS (2026-11)
- https://dev.to/gethopp/tauri-vs-electron-performance-bundle-size-and-the-real-trade-offs-1el4 (2026-11)
- https://developer.android.com/topic/performance/baselineprofiles/overview (general knowledge, not re-fetched)
- https://developer.android.com/topic/performance/vitals (general knowledge, not re-fetched)

- https://developer.android.com/develop/ui/compose/performance/stability (general knowledge, not re-fetched)
- https://developer.apple.com/documentation/observation (general knowledge, not re-fetched)
- https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates (general knowledge, not re-fetched)

## Related
- [[Motion and Micro-interactions]] · [[Sleek Mobile App UI References]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[Offline-first and Sync]]
- [[Mobile Frameworks]] · [[Web and Desktop Frameworks]] · [[Analytics Crash Reporting and Experiments]] · [[Shipping to the App Stores]] · [[Mobile App Build Walkthrough with Expo]] · [[Profiling CPU and Memory]] · [[Desktop App Engineering MOC]] · [[App Development MOC]]
