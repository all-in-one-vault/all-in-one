---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, widgets, widgetkit, live-activities, glance, app-intents, expo, flutter]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Building home-screen and lock-screen widgets, interactive widgets, Control Center controls and Live Activities in 2026: what each surface is for, how data reaches a widget (App Groups, timelines, Glance state), refresh budgets, push-updated Live Activities, and working code for SwiftUI WidgetKit, Jetpack Glance 1.2, Expo SDK 58 (expo-widgets) and Flutter (home_widget 0.10)."
use-when: ["adding a home-screen or lock-screen widget to an iOS or Android app", "showing live progress (delivery, workout, match score, timer) on the lock screen or Dynamic Island", "making widget buttons that act without opening the app", "sharing data between the app and its widget extension", "adding widgets to an Expo or Flutter app", "debugging a widget that never updates"]
stack: [swiftui, widgetkit, activitykit, app-intents, jetpack-glance, kotlin, expo, expo-widgets, flutter, home_widget]
level: intermediate
verified: 2026-12-01
---

# Home-screen Widgets and Live Activities

> [!summary] TL;DR
> - **Widgets are snapshots, not mini apps.** iOS renders a SwiftUI view from a **timeline** of entries you provide; Android renders **RemoteViews** (built with Jetpack **Glance** 1.2.0, stable 2026-08-26). Neither runs your code continuously; both limit how often you refresh. Design for "glanceable, slightly stale, tap to open".
> - **Data path:** the app writes a small JSON/state into shared storage (iOS **App Group** `UserDefaults` or file; Android Glance state / DataStore), then asks the system to reload (`WidgetCenter.shared.reloadTimelines`, `GlanceAppWidget.update`). Fetching from the network inside the widget is allowed but budgeted.
> - **Interactivity:** iOS 17+ widgets can run **App Intents** from `Button`/`Toggle` without opening the app; iOS 18+ adds **Control Center / Lock Screen controls**. Glance supports `actionRunCallback` and lambdas. Keep actions small and idempotent.
> - **Live Activities** (ActivityKit) show a single ongoing event on the Lock Screen and Dynamic Island, updated from the app or by **APNs push** (`liveactivity` push type). They end after at most 8 hours active (plus up to 4 hours on the Lock Screen) per Apple's long-standing guidance (**verify** for iOS 26). Android's nearest equivalents are ongoing notifications and Android 16 **progress-centric notifications** (**verify**).
> - **Expo SDK 58:** `expo-widgets` (~58.0.30) builds iOS widgets and Live Activities, and opt-in Android widgets, from Expo UI components in a development build; Live Activities, timelines and configurable widgets are iOS-only. **Flutter:** `home_widget` 0.10.0 (2026-09-17) bridges data and updates, but the widget UI is still written natively (SwiftUI / Glance or XML).
> - **Worth it when** the user checks one number or one action several times a day (streak, next bus, battery, delivery ETA, today's tasks). Not worth it as a logo with a "Open app" button: those get removed and hurt nothing but your time.

## Use this note when
- Product asks for "a widget" and you need to choose the surface (home screen, lock screen, StandBy, Control Center, Live Activity, Android ongoing notification).
- You are adding widgets to an Expo or Flutter app and need the native pieces.
- A widget shows stale data, shows placeholder forever, or its buttons do nothing.
- **Read instead:**
  - Watch complications and Wear OS tiles → [[Wearables and TV Apps]].
  - Background refresh that also feeds widgets → [[Background Work on iOS and Android]].
  - Push setup (APNs, FCM, tokens) → [[Push Notifications and Deep Links]].
  - Desktop widgets and overlays on Windows → [[Overlays, Widgets and Desktop Skins Build Guide]].
  - Companion-app architecture and pairing → [[Cross-platform Companion Apps]].

## Surfaces at a glance (2026-12)

| Surface | Platform | Good for | Updates | Interactive |
|---|---|---|---|---|
| Home-screen widget (small/medium/large/extra large) | iOS 14+, iPadOS | Today's status, next item, quick actions | Timeline entries; reloads budgeted | Buttons/toggles via App Intents (iOS 17+) |
| Lock-screen widgets (accessory circular/rectangular/inline) | iOS 16+ | One number or line | Same as above | Limited (iOS 17+) |
| StandBy | iOS 17+ | Widgets shown large while charging in landscape | Same | Same |
| Control Center / Lock Screen controls / Action button | iOS 18+ | One toggle or one action ("Start focus") | On demand | Yes (`ControlWidget` + App Intent) |
| Live Activity (Lock Screen + Dynamic Island) | iOS 16.1+ | One ongoing event with an end: delivery, ride, match, timer, workout | From app or APNs push | Buttons via App Intents (iOS 17+) |
| App widget (resizable) | Android | Same as iOS home widgets, more layout freedom | `updatePeriodMillis` (min 30 min), WorkManager, app-triggered | Click actions, callbacks, checkboxes, lists |
| Ongoing / live-update notification | Android | Live progress (timer, delivery) | App or FCM | Notification actions |
| Quick Settings tile | Android | One toggle | On demand | Yes (`TileService`) |
| Widgets on macOS desktop / iPhone widgets on Mac | macOS 14+ | Same iOS widget code via WidgetKit | Same | Same |

## How data reaches a widget

```mermaid
flowchart LR
    App[Main app] -- writes JSON --> Shared[(App Group / Glance state)]
    App -- reloadTimelines / update --> OS[Widget host]
    Push[Server push] -- background or Live Activity push --> OS
    OS -- asks for timeline / composes --> Ext[Widget extension / GlanceAppWidget]
    Ext -- reads --> Shared
    Ext -- optional network fetch --> API[(Your API)]
    Ext -- tap / App Intent --> App
```

Rules:
1. **Keep the payload tiny:** a few KB of display-ready values (strings already formatted, image file paths, not base64 blobs).
2. **Write first, then request a reload.** Reloading before the write lands shows old data.
3. **The widget must render without the app ever having run** (fresh install, after a reboot): ship a sensible placeholder and an "Open the app to set up" state.
4. **Never put secrets or full tokens in shared storage readable by extensions** unless they need them; if the widget fetches from your API, use a scoped, short-lived token in the shared Keychain access group.

## iOS: WidgetKit with SwiftUI

### Setup

1. Xcode → File → New → Target → **Widget Extension**. Tick "Include Live Activity" and "Include Control" if needed.
2. Add the **App Groups** capability to both the app and the extension with the same group, for example `group.com.example.habits`.
3. Share model code via a Swift package or target membership; keep the extension's memory small (extensions have tight memory limits, roughly tens of MB; **unverified** exact figure).

### A timeline widget with an interactive button

Not run — check before use. iOS 17+ for `AppIntent` buttons; iOS 26 SDK.

```swift
// Shared/WidgetStore.swift (app + extension)
import Foundation

struct HabitSnapshot: Codable {
    var title: String
    var doneToday: Bool
    var streak: Int
    var updatedAt: Date
}

enum WidgetStore {
    static let suite = UserDefaults(suiteName: "group.com.example.habits")!
    static let key = "habitSnapshot"

    static func load() -> HabitSnapshot? {
        guard let data = suite.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(HabitSnapshot.self, from: data)
    }
    static func save(_ s: HabitSnapshot) {
        suite.set(try? JSONEncoder().encode(s), forKey: key)
    }
}
```

```swift
// HabitWidget/HabitWidget.swift
import WidgetKit
import SwiftUI
import AppIntents

struct HabitEntry: TimelineEntry {
    let date: Date
    let snapshot: HabitSnapshot?
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> HabitEntry {
        HabitEntry(date: .now, snapshot: HabitSnapshot(title: "Drink water", doneToday: false, streak: 3, updatedAt: .now))
    }
    func getSnapshot(in context: Context, completion: @escaping (HabitEntry) -> Void) {
        completion(HabitEntry(date: .now, snapshot: WidgetStore.load() ?? placeholder(in: context).snapshot))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<HabitEntry>) -> Void) {
        let entry = HabitEntry(date: .now, snapshot: WidgetStore.load())
        // one entry now; refresh just after midnight so "done today" resets
        let midnight = Calendar.current.startOfDay(for: .now.addingTimeInterval(86_400)).addingTimeInterval(60)
        completion(Timeline(entries: [entry], policy: .after(midnight)))
    }
}

struct MarkDoneIntent: AppIntent {
    static var title: LocalizedStringResource = "Mark habit done"
    func perform() async throws -> some IntentResult {
        guard var s = WidgetStore.load(), !s.doneToday else { return .result() }
        s.doneToday = true
        s.streak += 1
        s.updatedAt = .now
        WidgetStore.save(s)
        // also queue the change for the app to sync (shared outbox file or App Group DB)
        return .result() // WidgetKit reloads the widget after the intent runs
    }
}

struct HabitWidgetView: View {
    let entry: HabitEntry
    @Environment(\.widgetFamily) var family

    var body: some View {
        if let s = entry.snapshot {
            VStack(alignment: .leading, spacing: 6) {
                Text(s.title).font(.headline).lineLimit(2)
                Text("\(s.streak)-day streak").font(.subheadline).foregroundStyle(.secondary)
                Spacer(minLength: 0)
                if s.doneToday {
                    Label("Done today", systemImage: "checkmark.circle.fill").foregroundStyle(.green)
                } else {
                    Button(intent: MarkDoneIntent()) {
                        Label("Mark done", systemImage: "circle")
                    }
                    .buttonStyle(.borderedProminent)
                }
            }
            .containerBackground(.fill.tertiary, for: .widget)
            .widgetURL(URL(string: "habits://today"))
        } else {
            Text("Open the app to choose a habit")
                .font(.footnote)
                .containerBackground(.fill.tertiary, for: .widget)
        }
    }
}

@main
struct HabitWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HabitWidget", provider: Provider()) { entry in
            HabitWidgetView(entry: entry)
        }
        .configurationDisplayName("Today's habit")
        .description("See your streak and mark today's habit done.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}
```

In the app, after any change:

```swift
WidgetStore.save(snapshot)
WidgetCenter.shared.reloadTimelines(ofKind: "HabitWidget")
```

### Refresh budget (iOS)

- WidgetKit gives each widget a daily reload budget; Apple's docs describe frequently viewed widgets getting roughly **40–70 refreshes per day** (about every 15–60 minutes) (**verify**; Apple's wording is "dynamic budget").
- Reloads triggered while the **app is in the foreground**, or right after an App Intent from the widget, don't count against the budget in the same way (**unverified** detail).
- Use **timeline entries in advance** for anything predictable (countdowns, schedules): a timetable widget can provide 20 entries for the next 5 hours in one reload.
- For live countdowns, use `Text(date, style: .timer)` or `.relative`: the system animates it without reloads.

### Configurable widgets

Use `AppIntentConfiguration` with a `WidgetConfigurationIntent` so users pick which habit/stop/account the widget shows. Parameters can be dynamic (`EntityQuery`) loaded from the App Group store.

### Control Center control (iOS 18+)

Not run — check before use.

```swift
import WidgetKit
import SwiftUI
import AppIntents

struct FocusControl: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "com.example.focus.toggle") {
            ControlWidgetToggle("Focus", isOn: FocusState.isRunning, action: ToggleFocusIntent()) { on in
                Label(on ? "Focusing" : "Focus", systemImage: on ? "timer.circle.fill" : "timer")
            }
        }
        .displayName("Focus timer")
    }
}

struct ToggleFocusIntent: SetValueIntent {
    static var title: LocalizedStringResource = "Toggle focus timer"
    @Parameter(title: "Running") var value: Bool
    func perform() async throws -> some IntentResult {
        FocusState.isRunning = value   // stored in the App Group
        return .result()
    }
}

enum FocusState {
    static var isRunning: Bool {
        get { UserDefaults(suiteName: "group.com.example.focus")!.bool(forKey: "running") }
        set { UserDefaults(suiteName: "group.com.example.focus")!.set(newValue, forKey: "running") }
    }
}
```

## Live Activities (ActivityKit)

### When to use one

| Use | Don't use |
|---|---|
| Food or parcel delivery ETA, ride arriving, flight gate | Marketing ("Sale ends in 3 hours") |
| Sports score during a match | Something lasting days (use a widget) |
| Workout, timer, recording in progress | Content the user didn't start or follow |
| Auction ending, queue position | More than one at a time per app without a good reason |

### Building blocks

1. `Info.plist` of the app: `NSSupportsLiveActivities = YES` (and `NSSupportsLiveActivitiesFrequentUpdates` if you need frequent pushes; the user can still limit them).
2. An `ActivityAttributes` type with static fields plus a `ContentState` for changing values. Keep `ContentState` small: push payloads are limited to about 4 KB.
3. An `ActivityConfiguration` in the widget extension with Lock Screen view and Dynamic Island regions (compact leading/trailing, minimal, expanded).
4. Start from the app (`Activity.request`) while in the foreground, or remotely with **push-to-start** (iOS 17.2+).
5. Update from the app or via APNs with `apns-push-type: liveactivity` and topic `<bundle-id>.push-type.liveactivity`, using the per-activity push token.
6. End with a final state and a dismissal policy.

Not run — check before use.

```swift
// Shared/DeliveryAttributes.swift (app + extension)
import ActivityKit
import Foundation

struct DeliveryAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var status: String          // "Preparing", "On the way", "Delivered"
        var eta: Date
        var stopsAway: Int
    }
    var orderNumber: String
    var storeName: String
}
```

```swift
// DeliveryWidget/DeliveryLiveActivity.swift
import ActivityKit
import WidgetKit
import SwiftUI

struct DeliveryLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DeliveryAttributes.self) { context in
            // Lock Screen / banner
            HStack {
                VStack(alignment: .leading) {
                    Text(context.attributes.storeName).font(.headline)
                    Text(context.state.status).font(.subheadline)
                }
                Spacer()
                Text(timerInterval: Date.now...max(context.state.eta, .now), countsDown: true)
                    .monospacedDigit().font(.title2.bold())
            }
            .padding()
            .activityBackgroundTint(Color(.systemBackground))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Text(context.attributes.storeName) }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.eta, style: .timer).monospacedDigit()
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text("\(context.state.status) · \(context.state.stopsAway) stops away")
                }
            } compactLeading: {
                Image(systemName: "bag.fill")
            } compactTrailing: {
                Text(context.state.eta, style: .timer).monospacedDigit().frame(maxWidth: 44)
            } minimal: {
                Image(systemName: "bag.fill")
            }
            .widgetURL(URL(string: "shop://orders/\(context.attributes.orderNumber)"))
        }
    }
}
```

```swift
// App: start and forward the push token to your server
import ActivityKit

func startDeliveryActivity(order: String, store: String, eta: Date) async {
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    do {
        let activity = try Activity.request(
            attributes: DeliveryAttributes(orderNumber: order, storeName: store),
            content: .init(state: .init(status: "Preparing", eta: eta, stopsAway: 0), staleDate: eta.addingTimeInterval(1800)),
            pushType: .token)
        for await token in activity.pushTokenUpdates {
            let hex = token.map { String(format: "%02x", $0) }.joined()
            try? await API.registerLiveActivityToken(order: order, token: hex)
        }
    } catch {
        // log: too many activities, disabled by user, etc.
    }
}
```

Server push body for an update (sent to the activity token, `apns-push-type: liveactivity`, priority 5 for routine updates, 10 for important ones):

```json
{
  "aps": {
    "timestamp": 1764590400,
    "event": "update",
    "content-state": { "status": "On the way", "eta": 1764592200, "stopsAway": 3 },
    "stale-date": 1764594000
  }
}
```

`eta` encoding must match how `ContentState` decodes `Date` (by default `JSONDecoder` uses seconds since 2001-01-01 unless you set a strategy; ActivityKit's push decoding expects the default **Date** encoding: **verify** and test with a real push before launch). To end: `"event": "end"` with a final `content-state` and optional `"dismissal-date"`.

## Android: Jetpack Glance 1.2

Dependencies (checked 2026-12-01): `androidx.glance:glance-appwidget:1.2.0` (stable 2026-08-26), `glance-material3:1.2.0`. 1.3.0-alpha02 exists; its Compose `compileSdk` 37 requirement means AGP 9.2+ (**alpha, avoid in production**). Glance 1.2 moved the default `minSdk` to 23.

Not run — check before use.

```kotlin
// HabitWidget.kt
import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.datastore.preferences.core.*
import androidx.glance.*
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.*
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.layout.*
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.*

object HabitKeys {
    val title = stringPreferencesKey("title")
    val streak = intPreferencesKey("streak")
    val doneToday = booleanPreferencesKey("doneToday")
}

class HabitWidget : GlanceAppWidget() {
    override val stateDefinition = PreferencesGlanceStateDefinition
    override val sizeMode = SizeMode.Responsive(setOf(DpSize(110.dp, 110.dp), DpSize(250.dp, 110.dp)))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            GlanceTheme { Content() }
        }
    }

    @Composable
    private fun Content() {
        val prefs = currentState<Preferences>()
        val title = prefs[HabitKeys.title]
        val streak = prefs[HabitKeys.streak] ?: 0
        val done = prefs[HabitKeys.doneToday] ?: false

        Column(
            modifier = GlanceModifier.fillMaxSize().padding(12.dp)
                .background(GlanceTheme.colors.widgetBackground)
                .appWidgetBackground()
                .clickable(actionStartActivity<MainActivity>()),
            verticalAlignment = Alignment.Vertical.Top
        ) {
            if (title == null) {
                Text("Open the app to choose a habit")
                return@Column
            }
            Text(title, style = TextStyle(fontWeight = FontWeight.Bold), maxLines = 2)
            Text("$streak-day streak", style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant))
            Spacer(GlanceModifier.defaultWeight())
            if (done) {
                Text("Done today ✓")
            } else {
                Button(text = "Mark done", onClick = actionRunCallback<MarkDoneAction>())
            }
        }
    }
}

class MarkDoneAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        updateAppWidgetState(context, glanceId) { prefs ->
            if (prefs[HabitKeys.doneToday] != true) {
                prefs[HabitKeys.doneToday] = true
                prefs[HabitKeys.streak] = (prefs[HabitKeys.streak] ?: 0) + 1
            }
        }
        HabitWidget().update(context, glanceId)
        // enqueue a WorkManager job so the app's database and server learn about the change
        HabitSyncWorker.enqueue(context)
    }
}

class HabitWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HabitWidget()
}

// Call from the app whenever the habit changes
suspend fun pushHabitToWidgets(context: Context, title: String, streak: Int, done: Boolean) {
    val manager = GlanceAppWidgetManager(context)
    manager.getGlanceIds(HabitWidget::class.java).forEach { id ->
        updateAppWidgetState(context, id) { p ->
            p[HabitKeys.title] = title; p[HabitKeys.streak] = streak; p[HabitKeys.doneToday] = done
        }
        HabitWidget().update(context, id)
    }
}
```

```xml
<!-- res/xml/habit_widget_info.xml -->
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="110dp" android:minHeight="110dp"
    android:targetCellWidth="2" android:targetCellHeight="2"
    android:resizeMode="horizontal|vertical"
    android:updatePeriodMillis="0"
    android:widgetCategory="home_screen"
    android:description="@string/habit_widget_description"
    android:previewLayout="@layout/habit_widget_preview" />

<!-- AndroidManifest.xml inside <application> -->
<receiver android:name=".HabitWidgetReceiver" android:exported="true">
    <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
    </intent-filter>
    <meta-data android:name="android.appwidget.provider" android:resource="@xml/habit_widget_info" />
</receiver>
```

Android notes:
- `updatePeriodMillis` below 30 minutes is clamped to 30 minutes and wakes the device; set `0` and push updates from the app or a WorkManager job instead ([[Background Work on iOS and Android]]).
- Midnight reset: schedule a WorkManager one-time job for just after midnight that resets `doneToday` and calls `update`.
- **Pin prompt:** `GlanceAppWidgetManager(context).requestPinGlanceAppWidget(HabitWidgetReceiver::class.java)` shows the system "Add widget" sheet (Android 8+ launchers that support it).
- **Generated previews** (Android 15+): override `providePreview` and call `setWidgetPreview` so the widget picker shows real UI (Glance 1.2 APIs).
- Glance uses its **own** composables: don't mix `androidx.compose.material3` components inside a Glance widget.
- Test with `runGlanceAppWidgetUnitTest` (glance-appwidget-testing) for layout logic.

## Expo SDK 58: expo-widgets

`expo-widgets` (~58.0.30, checked 2026-12-01) builds widgets and Live Activities from **Expo UI** components marked with a `'widget'` directive. It needs a development build (not Expo Go). Platform support is uneven: Android widgets are **opt-in** and support a subset of Compose components; **timelines, configurable widgets and Live Activities are iOS-only**.

Config plugin options documented for SDK 58: `bundleIdentifier`, `groupIdentifier` (App Group), `enablePushNotifications`, `frequentUpdates`, `enableAndroid`, and `widgets` (each with `name`, `displayName`, `description`, optional `ios` settings such as `supportedFamilies`, `contentMarginsDisabled`, `configuration`, and `android` size settings, or `null` to skip Android).

Not run — check before use. The API names (`createWidget`, `updateSnapshot`, `updateTimeline`, `reload`, `createLiveActivity`, `start`, `update`, `end`, `getPushToken`) are from the SDK 58 reference page; exact signatures and component imports are **unverified**: copy from the docs' own examples.

```json
// app.json (excerpt)
{
  "expo": {
    "ios": { "bundleIdentifier": "com.example.habits" },
    "android": { "package": "com.example.habits" },
    "plugins": [
      ["expo-widgets", {
        "groupIdentifier": "group.com.example.habits",
        "enableAndroid": true,
        "widgets": [
          {
            "name": "HabitWidget",
            "displayName": "Today's habit",
            "description": "See your streak and mark today's habit done.",
            "ios": { "supportedFamilies": ["systemSmall", "systemMedium", "accessoryRectangular"] },
            "android": { "minWidth": 110, "minHeight": 110 }
          }
        ]
      }]
    ]
  }
}
```

```tsx
// widgets/HabitWidget.tsx (shape only; check imports against the expo-widgets docs)
'widget';
import { createWidget } from 'expo-widgets';
// Expo UI primitives (SwiftUI on iOS, Compose subset on Android)
import { VStack, Text, Button } from '@expo/ui/swift-ui';

type Props = { title?: string; streak: number; doneToday: boolean };

function HabitWidgetView({ title, streak, doneToday }: Props) {
  if (!title) return <Text>Open the app to choose a habit</Text>;
  return (
    <VStack alignment="leading" spacing={6}>
      <Text weight="bold">{title}</Text>
      <Text>{`${streak}-day streak`}</Text>
      {doneToday ? <Text>Done today ✓</Text> : <Button target="markDone">Mark done</Button>}
    </VStack>
  );
}

export const HabitWidget = createWidget('HabitWidget', HabitWidgetView, { streak: 0, doneToday: false });
```

```ts
// src/widgets/sync.ts: call after any habit change in the app
import { HabitWidget } from '../../widgets/HabitWidget';

export async function syncHabitWidget(h: { title: string; streak: number; doneToday: boolean }) {
  await HabitWidget.updateSnapshot(h); // writes props for the next render
  await HabitWidget.reload();
}
```

Handle widget button presses with `addUserInteractionListener` (fires in the app when a widget control is used); keep the handler idempotent.

**Alternatives in Expo:** `@bacons/apple-targets` (write the widget extension in Swift inside the Expo project; full WidgetKit power, iOS only) plus a small native module or `ExtensionStorage` for App Group writes; for Android, a config plugin that adds Glance files. Choose this when you need features `expo-widgets` doesn't support yet. The App Development MOC's Wearables example uses the same approach for a watch target ([[Wearables and TV Apps]]).

## Flutter: home_widget 0.10

`home_widget` 0.10.0 (published 2026-09-17) handles **data and update calls**; the widget UI is native (SwiftUI WidgetKit extension, Glance or XML on Android). Docs live at docs.page/abausg/home_widget.

Not run — check before use.

```dart
// lib/widgets/habit_widget_sync.dart
import 'package:home_widget/home_widget.dart';

const appGroupId = 'group.com.example.habits';
const iOSWidgetKind = 'HabitWidget';
const androidReceiver = 'HabitWidgetReceiver'; // class name of the GlanceAppWidgetReceiver

Future<void> initWidgets() async {
  await HomeWidget.setAppGroupId(appGroupId);
}

Future<void> syncHabitWidget({required String title, required int streak, required bool doneToday}) async {
  await HomeWidget.saveWidgetData<String>('title', title);
  await HomeWidget.saveWidgetData<int>('streak', streak);
  await HomeWidget.saveWidgetData<bool>('doneToday', doneToday);
  await HomeWidget.updateWidget(iOSName: iOSWidgetKind, androidName: androidReceiver);
}
```

On iOS the SwiftUI widget reads `UserDefaults(suiteName: "group.com.example.habits")` keys `title`, `streak`, `doneToday` (home_widget stores values under the keys you pass). On Android with Glance, home_widget provides a state definition so Glance can read the same keys (**verify** class names in the current docs: `HomeWidgetGlanceStateDefinition`). Interactive widgets can call Dart code in the background via a registered callback (`HomeWidget.registerInteractivityCallback`; **verify** name for 0.10).

## Design rules for widgets

| Rule | Why |
|---|---|
| One job per widget; one primary number or action | Glanceable in under a second |
| Show freshness when it matters ("Updated 10:42") | Stale data looks like a bug otherwise |
| Use system fonts, dynamic type and the widget container background | Tinted/clear Home Screen modes (iOS 18+ tinting, iOS 26 clear/"Liquid Glass" looks) recolour your widget; test them |
| Support dark mode and accented/tinted rendering | Use `widgetAccentable()` and avoid hard-coded light backgrounds |
| Deep link every tap to the exact screen | `widgetURL` / `Link` on iOS, `actionStartActivity` with extras on Android |
| Placeholder and "set up" states | Fresh installs and signed-out users |
| No personal data on lock-screen widgets by default | Lock screens are visible to others; consider redaction (`privacySensitive()`) |
| Accessibility labels on icons and numbers | VoiceOver/TalkBack read widgets too |

See [[Retention Onboarding and Push]] for how widgets support retention and [[Sleek Mobile App UI References]] for visual polish.

## Testing and debugging

| Problem | Check |
|---|---|
| Widget shows placeholder forever | Timeline provider throws or returns no entries; App Group ID differs between app and extension; data not written before reload |
| Data stale on iOS | Budget exhausted; call `reloadTimelines` from the app when it's foregrounded; use timeline entries in advance |
| Widget button does nothing (iOS) | Intent not in the extension target; `perform()` throws; App Group write failing |
| Android widget not in picker | Receiver not exported or missing `APPWIDGET_UPDATE` intent filter; `appwidget-provider` XML errors |
| Android widget not updating | `update()` called with stale `GlanceId`s; state written to a different definition; process killed mid-update |
| Live Activity never appears | `NSSupportsLiveActivities` missing; user disabled Live Activities; started from background without push-to-start |
| Live Activity push ignored | Wrong topic suffix (`.push-type.liveactivity`), wrong push type header, stale token, payload over ~4 KB, date decoding mismatch |

Tools: Xcode's widget preview canvas and "WidgetKit Simulator"; `xcrun simctl push` for notification payload tests (Live Activity pushes need real APNs via the Push Notifications Console or your server); Android Studio's widget preview and `adb shell am broadcast` with `ACTION_DEBUG_UPDATE` on emulators/rooted devices (Glance receiver supports it).

## Store review notes
- Apple reviews widgets as part of the app: they must work, deep-link correctly and not be ads.
- Live Activities used for advertising or unrelated content risk rejection (HIG and guidelines describe them as for real-time, user-relevant events; re-read current guidelines).
- Screenshots of widgets in the App Store listing are allowed and often help conversion ([[App Store Optimisation]]).

## Checklist
- [ ] Clear single job for each widget; sizes chosen deliberately.
- [ ] App Group (iOS) or Glance state (Android) shared correctly; write-then-reload order.
- [ ] Placeholder, signed-out and empty states.
- [ ] Refresh strategy: app-triggered reloads + timeline entries; Android `updatePeriodMillis="0"` + WorkManager for scheduled changes.
- [ ] Interactive actions idempotent and synced back to the app/server.
- [ ] Dark, tinted and clear modes tested; dynamic type; VoiceOver/TalkBack labels.
- [ ] Deep links from every tap target.
- [ ] Live Activity: tiny `ContentState`, push token sent to server, stale date set, ended on completion.
- [ ] Widget and Live Activity covered in release QA on a real device.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Freshness | After an in-app change, the widget updates within a few seconds; scheduled changes (midnight reset) happen within a minute |
| Interaction | Tapping a widget button updates the widget immediately and the change appears in the app and on other devices |
| Robustness | Fresh install, signed out, reboot and offline all show a meaningful state |
| Appearance | Looks native in light, dark, tinted and clear modes and on every supported size |
| Live Activity | Starts when the user expects, updates on time from push, ends cleanly with a final state |
| Cost | Widget extension stays within memory limits and doesn't drain battery with network fetches |

## Worked example: habit tracker widget in an Expo app (expo-widgets)

**Context:** an Expo SDK 58 habit tracker (SQLite + Supabase sync) wants a small/medium home widget with "Mark done" and a lock-screen streak counter.

1. **Scope:** one widget kind, three families (`systemSmall`, `systemMedium`, `accessoryRectangular`); Android opt-in with the same content.
2. **Plugin config:** `expo-widgets` with `groupIdentifier` `group.com.example.habits` and `enableAndroid: true` (as above). Rebuild the dev client.
3. **Data:** after every habit change and on app foreground, `syncHabitWidget()` writes `{ title, streak, doneToday }` and reloads.
4. **Interaction:** the widget's "Mark done" fires `addUserInteractionListener` in the app; the handler writes to SQLite (outbox), updates the snapshot, and reloads. If the app isn't running, the event is delivered on next launch (**verify** delivery semantics in the docs); for guaranteed immediate updates without launching the app, the team considers a native App Intent via `@bacons/apple-targets` later.
5. **Midnight reset:** an iOS timeline entry after midnight shows `doneToday: false`; Android uses a WorkManager job scheduled by the app.
6. **QA:** fresh install shows "Open the app to choose a habit"; tinted mode looks right; VoiceOver reads "Drink water, 12-day streak, Mark done, button".
7. **Measure:** percentage of daily check-ins done from the widget, and D30 retention of widget users vs non-widget users ([[Analytics Crash Reporting and Experiments]]).

## Worked example 2: parcel-tracking app with a push-updated Live Activity and a Glance widget (native)

**Context:** a parcel-tracking app built natively (SwiftUI + Kotlin/Compose) with a Node backend that receives carrier webhooks.

1. **iOS Live Activity:** when a parcel goes "Out for delivery", the app (if foregrounded) starts a `DeliveryAttributes` activity; otherwise the server uses **push-to-start** with the push-to-start token registered earlier (iOS 17.2+). Content: status, ETA window, stops away.
2. **Server:** carrier webhook → job → APNs `liveactivity` push to each activity token (priority 5 for routine ETA changes, 10 for "Delivered"); final push with `"event": "end"` and `dismissal-date` 1 hour later. Tokens stored per device per parcel and deleted after end ([[Webhooks Receiving and Sending Reliably]], [[Background Jobs and Queues]]).
3. **Android:** an ongoing notification with progress for "Out for delivery" (FCM data message → update notification), plus a Glance widget listing the next 3 parcels using `LazyColumn`, updated on each FCM data message via `GlanceAppWidget.update`.
4. **Privacy:** lock-screen content shows "Parcel from *Store*" without addresses; a setting hides store names.
5. **Edge cases:** user disabled Live Activities → fall back to normal push; ETA passes without update → `stale-date` makes iOS show the activity as stale; carrier sends events out of order → server ignores updates older than the last `timestamp`.
6. **Result checks:** Live Activity push failure rate (APNs responses), "where is my parcel" support tickets, and app opens during delivery windows.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Treating a widget as a live view that polls every minute | Timeline entries + app-triggered reloads; `Text(.timer)` for countdowns |
| Different App Group IDs in app and extension | Same group on both targets; read/write the same suite |
| Reloading before writing data | Write, then `reloadTimelines` / `update` |
| Using regular Compose components inside Glance | Glance composables only |
| `updatePeriodMillis="60000"` | Minimum is 30 minutes; use 0 and WorkManager/app triggers |
| Putting big images or JSON blobs in Live Activity state | Keep `ContentState` tiny; images bundled in the extension |
| Sending Live Activity pushes as normal alerts | `apns-push-type: liveactivity`, topic `<bundle>.push-type.liveactivity`, per-activity token |
| Assuming expo-widgets gives Live Activities on Android | Live Activities, timelines and configurable widgets are iOS-only |
| Assuming home_widget renders Flutter UI in the widget | It passes data; the widget UI is native (or a rendered image via `renderFlutterWidget`) |
| No placeholder or signed-out state | Always render something useful |

## FAQ

**Can a widget show a Flutter or React Native view?** Not live. Widgets are rendered by the OS from SwiftUI/RemoteViews. Options: native widget code, `expo-widgets` (Expo UI components compiled to native views), or rendering an image of a Flutter widget into the shared container (`home_widget`'s `renderFlutterWidget`).

**How often can my widget update?** iOS: a dynamic daily budget (roughly every 15–60 minutes for frequently viewed widgets) plus app-triggered reloads. Android: whenever your app calls `update`; scheduled updates via `updatePeriodMillis` no more than every 30 minutes, or WorkManager (15-minute minimum for periodic work).

**Can a widget fetch from my API?** Yes, inside `getTimeline` (iOS) or `provideGlance` (Android). Keep it fast, handle failure with the last cached data, and use a scoped token from a shared Keychain group / encrypted storage.

**Do widgets help retention?** Often, for daily-use apps (habits, tasks, weather, transit). Measure it; it varies by category.

**What about iPad and Mac?** The same WidgetKit extension works on iPadOS and on macOS (iPhone widgets on Mac, macOS 14+); check layouts at larger sizes.

**Can I have several Live Activities at once?** Yes, but the system limits how many per app (**unverified** current number); most apps should keep one per tracked event.

## Pitfalls
- **Timezone and midnight bugs:** "done today" must reset at local midnight; travelling users cross timezones.
- **Extension memory limits:** decoding a large JSON or image in the extension crashes it silently, leaving the placeholder.
- **Signed-out data leaks:** clear shared widget data on sign-out and reload.
- **Push tokens per activity:** each Live Activity has its own token that can change; listen to `pushTokenUpdates`.
- **Battery:** widgets that fetch on every reload, or Android widgets using frequent `updatePeriodMillis`, get users to remove them.

## Unverified / changes fast
- `expo-widgets` ~58.0.30 features from the SDK 58 reference page (2026-12-01); exact component imports and function signatures **unverified**.
- `home_widget` 0.10.0 (pub.dev, 2026-09-17); Glance state helper and interactivity callback names **unverified** for 0.10.
- Glance 1.2.0 stable (2026-08-26) and 1.3.0-alpha02 (2026-07-01) from the AndroidX release page (checked 2026-12-01).
- WidgetKit refresh budget figures (40–70/day) and extension memory limits: from memory, **verify**.
- Live Activity limits (8 h active + up to 4 h on Lock Screen, ~4 KB payload): long-standing Apple guidance, **not re-confirmed** for iOS 26 (Apple's page didn't render on 2026-12-01).
- Android 16 progress-centric notifications availability and API names: **verify**.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source apps with widgets.
- [[Official Documentation Directory]] — WidgetKit, ActivityKit, App Intents, Glance docs.
- Apple sample code "Emoji Rangers: Supporting Live Activities, interactivity, and animations in widgets".
- Android user-interface samples, AppWidget: https://github.com/android/user-interface-samples/tree/main/AppWidget
- Expo widgets reference: https://docs.expo.dev/versions/latest/sdk/widgets/
- home_widget docs: https://docs.page/abausg/home_widget

## Sources
- https://docs.expo.dev/versions/latest/sdk/widgets/ — expo-widgets ~58.0.30, platforms, API list, config plugin options (checked 2026-12-01)
- https://developer.android.com/jetpack/androidx/releases/glance — Glance 1.2.0 stable 2026-08-26, 1.3.0-alpha02 2026-07-01, minSdk 23, generated previews, `requestPinGlanceAppWidget`, `ACTION_DEBUG_UPDATE` (checked 2026-12-01)
- https://pub.dev/api/packages/home_widget — 0.10.0 published 2026-09-17 (checked 2026-12-01)
- https://developer.apple.com/documentation/widgetkit — timelines, reload budget, App Intents in widgets (general knowledge; not re-fetched 2026-12)
- https://developer.apple.com/documentation/activitykit — Live Activities, push updates (page did not render 2026-12-01; general knowledge)

## Related
- [[App Development MOC]]
- [[Wearables and TV Apps]] · [[Cross-platform Companion Apps]] · [[Background Work on iOS and Android]]
- [[Push Notifications and Deep Links]] · [[Retention Onboarding and Push]] · [[Mobile App Build Walkthrough with Expo]]
- [[Mobile App Build Walkthrough with Flutter]] · [[Sleek Mobile App UI References]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
