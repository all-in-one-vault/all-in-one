---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-dev, wearables, watchos, wear-os, tvos, android-tv, companion]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "When a watch or TV app is worth building, the native stacks (SwiftUI on watchOS/tvOS, Compose for Wear OS, Compose for TV), how Expo and Flutter apps add them, phone-to-watch data patterns, TV sign-in, and the store rules for each."
use-when: ["deciding whether to add an Apple Watch or Wear OS app to a phone app", "adding a watch complication or widget that shows glanceable data", "building an Apple TV, Android TV or Google TV app", "adding a watch target to an Expo or Flutter project", "designing sign-in on a TV without a keyboard", "making a wrist remote for a desktop utility"]
stack: [swiftui, watchos, widgetkit, watchconnectivity, wear-os, compose-for-wear-os, tvos, android-tv, compose-for-tv, react-native-tvos, expo, flutter]
level: intermediate
---

# Wearables and TV Apps

> [!summary] TL;DR
> - **Build a watch app only for glanceable or wrist-first jobs**: a complication/widget showing one number, a quick action (start timer, toggle a profile), workouts, or notifications with actions. Most phone apps get 80% of the value from **rich notifications plus one widget**, with no watch app at all.
> - **Watch UIs are native only.** watchOS = SwiftUI + WidgetKit; Wear OS = Compose for Wear OS + Tiles/Wear Widgets. Expo and Flutter apps add a **native watch target** next to the cross-platform phone app and talk to it over WatchConnectivity / the Wear Data Layer.
> - **TV is a different product, not a bigger phone**: D-pad/remote focus, 10-foot type, no touch, sign-in by QR or device code. Worth it for media, fitness, casual multiplayer and dashboards. React Native has a real TV path (`react-native-tvos`); Flutter has Android TV only (no official tvOS).
> - **Wear OS 7** (announced 2026-05-19, based on Android 17) adds Wear Widgets on Jetpack Glance/RemoteCompose and Compose for Wear OS 1.6 with Navigation 3. **Android TV / Google TV need 64-bit native code from 2026-08-01.**
> - For an example PC tray tool such as a focus timer: a **watch complication + action** ("Focus mode on/off") relayed through the phone is a cheap, demo-friendly Pro feature; a TV app is not worth it.

## Use this note when
- You have a phone app and wonder if a watch or TV version would add users or revenue.
- You are adding a watch target to an Expo, Flutter or native project, or starting a TV app.
- **Read instead:** [[Cross-platform Companion Apps]] for desktop ↔ phone relays (the watch usually sits behind the phone in that chain); [[Push Notifications and Deep Links]] for notification actions, which show on watches for free; [[Retention Onboarding and Push]] for widgets as a retention tool; [[Mobile Frameworks]] for the phone stacks themselves.

## When it's worth it

| Idea | Watch? | TV? | Why |
|---|---|---|---|
| Habit / streak tracker | Yes: complication + "done" button | No | One tap from the wrist is the whole product |
| Workout, run, swim, timer | Yes, often watch-first | Maybe (guided workouts) | Sensors live on the wrist |
| 2FA authenticator / password manager | Small: TOTP codes view | No | 2FA codes on the wrist are popular; editing stored items is not (see [[TOTP Authenticator Build Guide]]) |
| Gaming companion / loadout planner | Notifications only | No | Nobody plans loadouts on a watch |
| PC utility remote (focus timer, audio switcher, macros) | Yes: one action + status | No | A "toggle" is the perfect watch interaction |
| Video, music, podcasts, courses | Controls only | **Yes** | TV is where long-form viewing happens |
| Casual party / quiz game | No | Yes, phones as controllers | Shared screen is the hook |
| Home / server / stock dashboard | Complication | Yes (always-on screen) | Glanceable, rarely touched |

Rules of thumb:
- **Revenue:** watch and TV apps almost never earn on their own. They raise retention and justify a Pro tier. Price them inside the existing subscription.
- **Cost:** each form factor is a second UI codebase in a native language, a second review surface and a second set of devices to test. Budget 1–3 weeks for a focused watch target, 4–8 weeks for a decent TV app.
- **Install base (unverified, varies by source):** Apple Watch is by far the largest smartwatch platform in the UK and US; Wear OS is second (Samsung Galaxy Watch and Pixel Watch). Google TV / Android TV ship on many TVs and streaming sticks; Apple TV is a small but high-spending audience; Amazon Fire TV is big in the UK and US.

## Apple Watch (watchOS)

### The stack
- **UI:** SwiftUI only for new apps. WatchKit storyboards are legacy.
- **Project shape:** since Xcode 14 a watch app is a **single target** (no separate extension). It can be **companion** (ships inside the iOS app) or **watch-only** (own App Store record, installable without an iPhone app).
- **Glanceable surfaces:** WidgetKit widgets in the **Smart Stack** and as **complications** on watch faces (ClockKit complications are deprecated since watchOS 9). Accessory families: `.accessoryCircular`, `.accessoryRectangular`, `.accessoryInline`, `.accessoryCorner`.
- **Live Activities** started on iPhone appear in the watch Smart Stack automatically (watchOS 11+), often the cheapest "watch feature" you can ship.
- **Phone ↔ watch data:** the `WatchConnectivity` framework (`WCSession`).
- **Health and workouts:** HealthKit + `HKWorkoutSession` keeps a workout app running in the background.
- **watchOS 27 (WWDC26, 2026-06):** Apple engineers highlighted **updating widgets over Watch Connectivity** plus widget performance and reliability work; the **Foundation Models** framework is available on the watch but needs a network connection (no on-watch model). Details beyond the WWDC Q&A page are **unverified**.

### WatchConnectivity: pick the right channel

| API | Delivery | Use for |
|---|---|---|
| `sendMessage(_:replyHandler:)` | Immediate, both apps must be reachable | "Toggle now" commands while the user looks at the watch |
| `updateApplicationContext(_:)` | Latest value only, delivered when possible | Current state snapshot (active profile, today's streak) |
| `transferUserInfo(_:)` | Queued, every item delivered in order | Logs, completed habits made offline on the watch |
| `transferCurrentComplicationUserInfo(_:)` | Queued, limited daily budget | Pushing a fresh value for the complication |
| `transferFile(_:metadata:)` | Background file transfer | Images, cached datasets |

The watch can also make its own network calls (URLSession over the phone's connection, Wi-Fi or cellular). For signed-in data, **the phone owns the auth**; give the watch a short-lived token or just state snapshots, never the refresh token if you can avoid it (see [[App Security Basics]]).

### Code: a watch toggle that talks to the phone

Not run — check before use.
```swift
// Watch target: ProfileToggleApp.swift
import SwiftUI
import WatchConnectivity

@Observable
final class PhoneLink: NSObject, WCSessionDelegate {
    var activeProfile: String = "—"
    var lastError: String?

    override init() {
        super.init()
        if WCSession.isSupported() {
            WCSession.default.delegate = self
            WCSession.default.activate()
        }
    }

    func toggleFocusMode() {
        let session = WCSession.default
        guard session.activationState == .activated, session.isReachable else {
            // Phone not reachable: queue it; the phone applies it when it wakes.
            session.transferUserInfo(["cmd": "toggleFocusMode", "at": Date().timeIntervalSince1970])
            return
        }
        session.sendMessage(["cmd": "toggleFocusMode"], replyHandler: { reply in
            Task { @MainActor in self.activeProfile = reply["profile"] as? String ?? "—" }
        }, errorHandler: { error in
            Task { @MainActor in self.lastError = error.localizedDescription }
        })
    }

    // Latest state pushed by the phone
    func session(_ session: WCSession, didReceiveApplicationContext ctx: [String: Any]) {
        Task { @MainActor in self.activeProfile = ctx["profile"] as? String ?? "—" }
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        if let ctx = session.receivedApplicationContext["profile"] as? String {
            Task { @MainActor in self.activeProfile = ctx }
        }
    }
}

@main
struct ProfileToggleApp: App {
    @State private var link = PhoneLink()
    var body: some Scene {
        WindowGroup {
            VStack(spacing: 8) {
                Text(link.activeProfile).font(.headline)
                Button("Focus mode") { link.toggleFocusMode() }
                    .buttonStyle(.borderedProminent)
                if let e = link.lastError { Text(e).font(.footnote).foregroundStyle(.red) }
            }
        }
    }
}
```

Phone side (native Swift, or an Expo/Flutter native module that wraps this):

Not run — check before use.
```swift
// iOS app: WatchBridge.swift
import WatchConnectivity

final class WatchBridge: NSObject, WCSessionDelegate {
    static let shared = WatchBridge()
    var onCommand: ((String) async -> String)?   // returns the new profile name

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func publish(profile: String) {
        guard WCSession.default.activationState == .activated,
              WCSession.default.isWatchAppInstalled else { return }
        try? WCSession.default.updateApplicationContext(["profile": profile])
    }

    func session(_ s: WCSession, didReceiveMessage msg: [String: Any],
                 replyHandler: @escaping ([String: Any]) -> Void) {
        guard let cmd = msg["cmd"] as? String else { return replyHandler([:]) }
        Task {
            let profile = await onCommand?(cmd) ?? "—"   // e.g. relay to the PC via Supabase Realtime
            replyHandler(["profile": profile])
        }
    }

    func session(_ s: WCSession, didReceiveUserInfo info: [String: Any] = [:]) {
        if let cmd = info["cmd"] as? String { Task { _ = await onCommand?(cmd) } }
    }

    func session(_ s: WCSession, activationDidCompleteWith st: WCSessionActivationState, error: Error?) {}
    func sessionDidBecomeInactive(_ s: WCSession) {}
    func sessionDidDeactivate(_ s: WCSession) { WCSession.default.activate() }  // watch switching
}
```

A complication showing the active profile:

Not run — check before use.
```swift
// Widget extension target (watchOS): ProfileComplication.swift
import WidgetKit
import SwiftUI

struct ProfileEntry: TimelineEntry { let date: Date; let profile: String }

struct ProfileProvider: TimelineProvider {
    func placeholder(in: Context) -> ProfileEntry { .init(date: .now, profile: "Focus") }
    func getSnapshot(in: Context, completion: @escaping (ProfileEntry) -> Void) { completion(current()) }
    func getTimeline(in: Context, completion: @escaping (Timeline<ProfileEntry>) -> Void) {
        completion(Timeline(entries: [current()], policy: .never))  // app calls reloadAllTimelines() on change
    }
    private func current() -> ProfileEntry {
        let d = UserDefaults(suiteName: "group.com.yourname.focustimer")   // App Group shared with the watch app
        return .init(date: .now, profile: d?.string(forKey: "profile") ?? "—")
    }
}

@main
struct ProfileComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "profile", provider: ProfileProvider()) { e in
            Text(e.profile).widgetAccentable().containerBackground(.clear, for: .widget)
        }
        .configurationDisplayName("Timer mode")
        .supportedFamilies([.accessoryInline, .accessoryRectangular, .accessoryCircular])
    }
}
```

Complications have a **refresh budget** (Apple has long guided roughly 50 reloads a day; whether watchOS 27 changes this is **unverified**). Reload on real changes only.

## Wear OS

### The stack
- **UI:** Compose for Wear OS (`androidx.wear.compose:compose-material3`). Use `ScalingLazyColumn` / `TransformingLazyColumn`, round-screen padding, rotary input.
- **Wear OS 7 (Google blog, 2026-05-19):** based on Android 17; **Wear Widgets** (built on Jetpack Glance and RemoteCompose, small and large cards matching phone 2×1 and 2×2) are positioned as the next step after Tiles; Compose for Wear OS 1.6 brings Navigation 3, `TransformingLazyColumn` improvements and `LocalAmbientModeManager`; **Live Updates replace the Ongoing Activities API** for local publishing; up to 10% better battery on upgraded watches.
- **Glanceable surfaces:** Tiles (ProtoLayout) on Wear OS 6 and older, Wear Widgets on 7, complications via `SuspendingComplicationDataSourceService`.
- **Watch faces:** must use the declarative **Watch Face Format (WFF)**; Google has been retiring the legacy Jetpack watch face APIs on Play (exact cut-off dates **unverified**, check before you build a face).
- **Phone ↔ watch data:** the **Wearable Data Layer API** (Google Play services): `MessageClient` (fire-and-forget), `DataClient` (synced key-value `DataItem`s), `CapabilityClient` (find which node has your app), `ChannelClient` (streams).
- **Standalone flag:** declare whether the watch app works without a phone with `<meta-data android:name="com.google.android.wearable.standalone" android:value="true" />`. iPhone users with a Wear OS watch can't use a phone companion at all, so standalone is the safer default.
- **Same package name** for phone and watch APKs, same signing key, or the Data Layer won't connect them.

### Code: send a command from the watch to the phone

Not run — check before use.
```kotlin
// wear/src/main/java/.../PhoneLink.kt
import android.content.Context
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.tasks.await

class PhoneLink(private val ctx: Context) {
    private val capability = "focus_phone_app"   // declared in the phone app's res/values/wear.xml

    suspend fun toggleFocusMode(): Boolean {
        val info = Wearable.getCapabilityClient(ctx)
            .getCapability(capability, CapabilityClient.FILTER_REACHABLE).await()
        val node = info.nodes.firstOrNull { it.isNearby } ?: info.nodes.firstOrNull() ?: return false
        Wearable.getMessageClient(ctx)
            .sendMessage(node.id, "/cmd/toggle-focus-mode", ByteArray(0)).await()
        return true
    }
}
```

Not run — check before use.
```kotlin
// phone/src/main/java/.../WearCommandService.kt  (register in the phone manifest with a
// com.google.android.gms.wearable.MESSAGE_RECEIVED intent filter for path prefix /cmd)
class WearCommandService : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        when (event.path) {
            "/cmd/toggle-focus-mode" -> CommandRelay.send("toggleFocusMode") // your relay to the PC
        }
    }
}
```

Not run — check before use.
```xml
<!-- phone/src/main/res/values/wear.xml -->
<resources>
    <string-array name="android_wear_capabilities">
        <item>focus_phone_app</item>
    </string-array>
</resources>
```

## TV apps

### What changes on TV
- **Input:** D-pad, select, back, play/pause. Every control must be **focusable**, with an obvious focus state (scale + glow, not just a thin outline). No hover, no long text entry.
- **Layout:** 10-foot UI. Body text around 24–28 px at 1080p, keep content inside the overscan-safe area (roughly 5% margins), rows of cards that scroll horizontally.
- **Sign-in:** never ask for a password with an on-screen keyboard. Use a **QR code / device code** (OAuth 2.0 Device Authorization Grant, RFC 8628): the TV shows a short code and a URL, the user approves on their phone. Sign in with Apple also has a TV flow on tvOS.
- **Background:** the TV app is closed often; resume quickly and remember the last row.

### Apple TV (tvOS)
- SwiftUI with the focus engine (`.focusable()`, `@FocusState`, `.focusSection()`), or UIKit.
- **Top Shelf** extension for the home screen row.
- **No WKWebView** on tvOS, so no embedded web UI.
- **Storage is not guaranteed:** the system can purge local caches; keep state in iCloud/CloudKit or your backend; `UserDefaults` is limited to about 500 KB on tvOS (long-standing limit, **unverified** for tvOS 27).
- Can ship inside the same App Store record as the iOS app (universal purchase).

### Android TV and Google TV
- Google TV is Google's UI on top of Android TV OS; **one APK/AAB** serves both.
- **UI:** Compose for TV (`androidx.tv:tv-material`) replaces Leanback for new apps. Check its current stable/alpha status before relying on it (**unverified** for 2026-11).
- **Manifest musts:** `LEANBACK_LAUNCHER` intent category, a 320×180 `android:banner`, and `touchscreen` declared **not required**, otherwise Play won't offer the app on TVs.
- **64-bit:** from **2026-08-01** Google TV and Android TV require 64-bit support for apps with native code. Keep shipping 32-bit too (ABI splits in the App Bundle). React Native and Flutter apps always have native code, so this applies to them.
- Play reviews TV apps separately against the **TV app quality** guidelines; plan for a rejection round.
- **Fire TV:** Android-based Fire OS takes the same APK with small changes. Amazon has also announced a new Linux-based **Vega OS** with a React Native SDK; its scope in the UK in 2026 is **unverified**.

Not run — check before use.
```xml
<!-- AndroidManifest.xml (TV-relevant parts) -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-feature android:name="android.software.leanback" android:required="false" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
    <application android:banner="@drawable/tv_banner">  <!-- 320x180 -->
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
```

Not run — check before use.
```kotlin
// A focusable TV card row with Compose for TV (tv-material); APIs may differ by version
@Composable
fun ProfileRow(profiles: List<Profile>, onPick: (Profile) -> Unit) {
    LazyRow(contentPadding = PaddingValues(horizontal = 48.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        items(profiles) { p ->
            Card(onClick = { onPick(p) }, modifier = Modifier.size(width = 240.dp, height = 135.dp)) {
                Text(p.name, style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(16.dp))
            }
        }
    }
}
```

## Adding watch/TV to Expo and Flutter apps

| Phone stack | Apple Watch | Wear OS | Apple TV | Android TV |
|---|---|---|---|---|
| **Expo / RN** | Native SwiftUI target added by a config plugin (for example the community `@bacons/apple-targets`, which generates targets during prebuild) + a small native module wrapping `WCSession` | Separate Android Gradle module in Kotlin/Compose (prebuild + config plugin, or a bare `android/` folder) | `react-native-tvos` fork + `@react-native-tvos/config-tv` plugin (`EXPO_TV=1`) | Same fork and plugin |
| **Flutter** | Add a watchOS target in Xcode under `ios/`; bridge with a method channel or a community `watch_connectivity` plugin | Separate Wear module, or a Flutter Wear app with community plugins (round screens, ambient) — rough edges | **Not officially supported** (community forks only) | Supported; handle focus with `Focus`, `Shortcuts`, `FocusTraversalGroup`; add the TV manifest entries |
| **Native** | First-class | First-class | First-class | First-class |

Expo TV notes (from Expo's "Building for TV" guide and the `config-tv` README):
- The `react-native-tvos` version must **match your Expo SDK's React Native version** (Expo's example pairs SDK 54 with `react-native-tvos@0.81-stable`). Check that a fork release exists for SDK 58 / RN 0.88 before committing (**unverified**; the newest fork build seen in search was 0.83.1-0).
- The `config-tv` README lists **`expo-dev-client` and `expo-router` as not supported** on TV, although the fork publishes an `ExpoRouterTV` example; test the modules you need one by one.
- Most core Expo modules work; anything touch- or camera-based won't.

Keep watch/TV code in its own folder and its own CI job. A broken watch target must not block a phone hotfix.

## Companion patterns

Not run — check before use.
```mermaid
flowchart LR
    W[Watch] -- command / snapshot --> P[Phone app]
    P -- auth + sync --> B[(Backend)]
    B -- realtime --> D[Desktop utility]
    T[TV app] -- device code sign-in --> B
```

1. **Phone is the hub** (most common): watch shows snapshots and sends commands; phone owns sign-in, purchases and network. Simple, but fails when the phone is away.
2. **Watch talks to the backend directly** with a scoped token: works on LTE watches and when the phone is off. More auth work; needed for Wear OS + iPhone users.
3. **TV as a shared screen, phones as controllers:** TV hosts a room code; phones join over your realtime backend (Supabase Realtime, WebSockets). Latency 50–150 ms is fine for quizzes, not for action games.
4. **Cast instead of a TV app:** Google Cast or AirPlay from the phone app gets content onto a TV for a fraction of the effort. Try this first for media apps.
5. **Desktop utility → wrist:** PC agent ↔ backend relay ↔ phone ↔ watch, as in [[Cross-platform Companion Apps]]. Keep commands idempotent and show "sent / applied" states, because each hop can drop.

## Store and review rules
- **Apple:** a companion watch app ships in the iOS app's build; the watch has its own screenshots in App Store Connect. A watch-only app needs its own record. tvOS can share the record (universal purchase) and needs tvOS screenshots (1920×1080 or 3840×2160) and a layered app icon.
- **Google Play:** Wear OS and TV are form factors on the same listing; each needs its own screenshots and passes a **separate quality review**. Opt in per form factor in Play Console (Advanced settings → Form factors).
- **Purchases:** a watch or TV app can rely on the entitlement bought on the phone (check it through your backend or RevenueCat); in-app purchase UI on the watch is possible but rarely worth it.
- **Google Play target API (from 2026-08-31, checked 2026-11-28):** phone apps target API 36, but **Wear OS** (and Android Automotive) apps must target **API 35**, and **Android TV** (and Android XR) apps **API 34**, for new apps and updates. Existing apps that fall behind become invisible to new users on newer devices.
- **Apple build SDK:** since 2026-04-28 uploads must be built with Xcode 26+ using the watchOS 26 / tvOS 26 SDKs, which covers the watch and TV targets in the same archive.

## Decision guide

| If… | Then… |
|---|---|
| You want "something on the watch" this month | Ship actionable notifications + a Live Activity (iOS) before any watch app |
| One number or one action matters on the wrist | Watch app with one screen + a complication/widget |
| Users have Wear OS watches with iPhones | Make the Wear app standalone with its own backend sign-in |
| You're on Expo and need a watch | Native SwiftUI/Compose target via config plugin + tiny native bridge module |
| You're on Flutter and need tvOS | Go native SwiftUI for tvOS or skip it; Flutter doesn't support it officially |
| Media app wanting the big screen | Add Cast/AirPlay first; build a TV app only if engagement proves it |
| Party / quiz game | TV host app + phone controllers over a realtime backend |
| Desktop utility (focus timer, audio switcher) | Watch complication + toggle via phone relay; no TV app |

## Worked example

**Feature:** "Wrist toggle" for the Expo phone companion of an example Windows focus-timer tray tool. Apple Watch first (assume most of this example's audience is on iPhone), Wear OS later. Pro-only. The watch shows the active timer mode and one button: "Focus mode on/off".

**Step 1 — prove the value without a watch app.** Ship an actionable notification first ("Focus mode is on — Turn off") from the phone app. If users tap it, the watch app is worth building; notification actions already appear on the wrist.

**Step 2 — add the watch target to the Expo project.** Use a config plugin that generates native targets at prebuild (for example `@bacons/apple-targets`; check it supports SDK 58).

Not run — check before use.

```sh
npx expo install @bacons/apple-targets
npx create-target watch            # scaffolds targets/watch/ with an expo-target.config.js (command per the plugin README)
npx expo prebuild -p ios --clean
```

Put the `ProfileToggleApp.swift` and `ProfileComplication.swift` code from above in `targets/watch/` (complication as a widget target if the plugin needs a separate one), and add the App Group `group.com.yourname.focustimer` to both the app and the watch target.

**Step 3 — bridge `WCSession` into JavaScript.** A small Expo Module (`npx create-expo-module --local watch-bridge`) wraps the `WatchBridge.swift` class above and exposes:

Not run — check before use.

```ts
// modules/watch-bridge/index.ts (JS side of a local Expo module)
import { EventEmitter, requireNativeModule } from "expo-modules-core";

const Native = requireNativeModule("WatchBridge");
const emitter = new EventEmitter(Native);

export function publishProfile(name: string): void {
  Native.publishProfile(name);                     // updateApplicationContext on iOS
}

export function onWatchCommand(handler: (cmd: string) => Promise<string>) {
  return emitter.addListener("onCommand", async ({ cmd, replyId }: { cmd: string; replyId: string }) => {
    const profile = await handler(cmd);            // e.g. call the PC over the LAN link
    Native.reply(replyId, profile);                // completes the watch's replyHandler
  });
}
```

In the app: `onWatchCommand(async (cmd) => cmd === "toggleFocusMode" ? toggleOnPc() : current())` and call `publishProfile` whenever the PC reports a change.

**Step 4 — handle the chain breaking.** Watch → phone → PC has two hops that can fail. Show three states on the watch: "Sent", "Applied", "PC offline". Commands carry a `requestId` so a queued `transferUserInfo` that arrives late doesn't toggle twice.

**Step 5 — gate on Pro.** The phone checks the entitlement before relaying; the watch shows "Pro feature — open the iPhone app" if not entitled. No purchase UI on the watch.

**Step 6 — Wear OS version later.** Separate Gradle module in Kotlin with the `PhoneLink` / `WearCommandService` code above, same package name and signing key, `targetSdk = 35` for the Wear module. iPhone users with Wear OS watches can't use it, so state "Requires an Android phone" in the listing.

**Step 7 — review assets.** Watch screenshots in App Store Connect; describe in review notes that the watch toggle needs a paired PC and include the demo mode from [[Shipping to the App Stores]].

## What great looks like

**Watch:**
- [ ] The main job takes **≤ 2 seconds and ≤ 2 taps** from raising the wrist (complication tap → action).
- [ ] The complication/widget shows **one value** readable at a glance in every accessory family you support, with tinted/monochrome rendering handled.
- [ ] Every command shows **Sent → Applied / Failed** within 3 seconds, and works (queued) when the phone is unreachable.
- [ ] Text uses system styles so Dynamic Type works; VoiceOver labels on every control; haptics confirm actions (`WKInterfaceDevice.current().play(.success)` / Wear `HapticFeedback`).
- [ ] Battery-friendly: no polling; refresh budgets respected; workout sessions end when the activity ends.

**TV:**
- [ ] Every interactive element is reachable with the D-pad in a predictable order, with a **strong focus state** (scale ≥ 1.05 + shadow/outline) and focus restored when returning to a screen.
- [ ] Text ≥ ~24 px at 1080p for body; safe-area margins (~5%); no information only in small text.
- [ ] Back always goes back one level and eventually exits; no traps.
- [ ] Sign-in via **QR / device code** in under a minute; no password typing.
- [ ] Cold start to content < 3 s; last row and position remembered.
- [ ] Separate screenshots and quality review passed for each TV platform.

Visual direction for both: [[Sleek Mobile App UI References]] for the phone side and [[Mobile Game UI References]] for 10-foot, focus-driven layouts.

## TV sign-in with the device authorization grant (server sketch)

RFC 8628 in practice: the TV asks your server for a code, shows it as text and a QR code, and polls until the user approves on their phone.

Not run — check before use.

```ts
// server/device-auth.ts — minimal RFC 8628-style flow on your own backend (Node + any KV/DB)
import { randomBytes, randomInt } from "node:crypto";

type Pending = { userCode: string; deviceCode: string; expiresAt: number; userId?: string; lastPoll?: number };
const store = new Map<string, Pending>(); // use Redis/Postgres in production

const ALPHABET = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels → no accidental words; no 0/O, 1/I confusion
const userCode = () =>
  Array.from({ length: 8 }, (_, i) => (i === 4 ? "-" : "") + ALPHABET[randomInt(ALPHABET.length)]).join("");

// 1. TV: POST /device/code
export function startDeviceFlow() {
  const p: Pending = {
    userCode: userCode(),
    deviceCode: randomBytes(32).toString("base64url"),
    expiresAt: Date.now() + 10 * 60_000,
  };
  store.set(p.deviceCode, p);
  return {
    device_code: p.deviceCode,
    user_code: p.userCode,
    verification_uri: "https://example.app/tv",
    verification_uri_complete: `https://example.app/tv?code=${p.userCode}`, // encode this in the QR
    expires_in: 600,
    interval: 5,
  };
}

// 2. Phone/web (signed in): POST /device/approve { user_code }
export function approve(userCodeInput: string, userId: string) {
  for (const p of store.values()) {
    if (p.userCode === userCodeInput.toUpperCase() && Date.now() < p.expiresAt) { p.userId = userId; return true; }
  }
  return false;
}

// 3. TV: POST /device/token { device_code } every `interval` seconds
export function poll(deviceCode: string) {
  const p = store.get(deviceCode);
  if (!p || Date.now() > p.expiresAt) return { error: "expired_token" };
  if (p.lastPoll && Date.now() - p.lastPoll < 5_000) return { error: "slow_down" };
  p.lastPoll = Date.now();
  if (!p.userId) return { error: "authorization_pending" };
  store.delete(deviceCode);                      // single use
  return { access_token: issueTvSession(p.userId), token_type: "Bearer" }; // short-lived + refresh, TV-scoped
}
declare function issueTvSession(userId: string): string;
```

If your auth provider supports the device grant natively (several hosted identity providers do), use theirs instead. Rate-limit approval attempts per IP and per user, and show the device name on the phone's approval screen so users don't approve a stranger's TV.

## Watch design rules that make it feel native

- **Glance first:** design the complication and Smart Stack widget before the app screen; many users never open the app.
- **Relevance:** on watchOS, provide relevance hints for Smart Stack widgets so they surface at the right time (e.g. before a scheduled focus block); on Wear OS, keep Tiles/Widgets to one primary action.
- **System materials:** recent watchOS versions use translucent, glass-like backgrounds; use system backgrounds and SF Symbols rather than custom chrome so the app updates with the OS (**unverified** specifics for watchOS 27).
- **Round screens (Wear OS):** use `ScalingLazyColumn`/curved text, keep content inside the round safe area, and test on small (40 mm) and large devices.
- **Always-on / ambient:** reduce colour and update frequency; hide sensitive data.

## Second worked example — a living-room quiz game (TV host + phone controllers)

**Game:** an example party quiz where a TV shows questions and players answer on their phones. Targets: Android TV/Google TV and Apple TV, plus iOS/Android phone controllers. Stack: React Native for all four via `react-native-tvos` for TV builds (check a fork release matches your RN version) and Expo for phones, sharing a TS game-state package.

| Concern | Decision |
|---|---|
| Room join | TV creates a room on the realtime backend and shows a QR + 4-letter code; phones scan or type it, no accounts needed for players |
| Transport | Supabase Realtime / WebSocket server; TV is authoritative for game state and timers; phones send answers with a `questionId` |
| Latency | Answer windows ≥ 10 s so 50–150 ms latency doesn't matter; server timestamps decide order of answers |
| TV UI | Large cards, high-contrast colours per player, animated scoreboard; focus only needed for the host menu (D-pad) |
| Phone UI | Four huge answer buttons with shapes as well as colours (colour-blind safe), haptic on submit |
| Accessibility | Questions read aloud with TTS option on the TV; adjustable timer; captions for audio questions |
| Monetisation | Free base pack; question packs as IAP bought on the **host's** device (TV or phone) and unlocked for the room session |
| Review | TV app quality review on Play; tvOS screenshots at 1920×1080; demo room in review notes |

See [[Game Menus Inventory Shop and Onboarding]] for menu patterns and [[Game Feel and Juice]] for the scoreboard moments.

## Common AI mistakes with watch and TV apps

| Mistake | Fix |
|---|---|
| Tries to render the RN/Flutter phone UI on the watch | Native SwiftUI / Compose for Wear OS target |
| Uses `sendMessage` for everything | Pick the WCSession channel per message type |
| Puts the refresh token on the watch | Short-lived scoped token or state snapshots |
| Builds a TV login form with an on-screen keyboard | Device code / QR |
| Leaves default thin focus outlines on TV | Strong, animated focus state |
| Ships Android TV without banner / `touchscreen required=false` | Manifest checklist |
| Forgets per-form-factor target APIs (Wear 35, TV 34) | Separate module settings |
| Reloads complications on every data change | Coalesce updates |

## Pitfalls
- **Porting the phone UI to the watch.** Watch sessions last seconds. One screen, one primary action, one glanceable value.
- **Assuming `sendMessage` works in the background.** It needs the counterpart reachable. Fall back to `transferUserInfo` and show a "queued" state.
- **Reloading complications on every change.** You burn the budget and it stops updating. Coalesce and reload on meaningful changes.
- **Different package names or signing keys** between phone and Wear apps: the Data Layer silently finds no nodes.
- **Forgetting `touchscreen required="false"`** or the banner: the app never appears on TVs in Play.
- **32-bit only native libraries** on Android TV after 2026-08-01.
- **TV password fields.** Users abandon. QR or device code only.
- **Letting a watch/TV target block releases.** Separate CI job; feature-flag the integration.
- **Mismatched `react-native-tvos` and Expo SDK versions.** Build failures that look unrelated. Pin the matching fork.

## Checklist
- [ ] The watch/TV feature answers a job that's better on that device (write it in one sentence).
- [ ] Notifications with actions and (iOS) Live Activities checked first.
- [ ] Phone ↔ watch channel chosen per message type (immediate vs latest state vs queued).
- [ ] Watch works when the phone is unreachable (queued, or direct backend).
- [ ] Complication/widget refresh only on real changes.
- [ ] Wear app standalone flag set deliberately; same package name and key as phone.
- [ ] TV: focus states, overscan margins, device-code/QR sign-in, banner, leanback launcher, touchscreen not required, 64-bit.
- [ ] Separate screenshots and quality review planned for each form factor.
- [ ] Entitlement check works on the new device without a purchase UI.

## Quick reference

| Thing | Name |
|---|---|
| watchOS UI | SwiftUI; WidgetKit accessory families for complications |
| watchOS data link | `WCSession` (`sendMessage`, `updateApplicationContext`, `transferUserInfo`) |
| Wear OS UI | `androidx.wear.compose` (Compose for Wear OS 1.6 with Wear OS 7) |
| Wear glanceables | Tiles (ProtoLayout) → Wear Widgets (Glance + RemoteCompose) on Wear OS 7 |
| Wear data link | `MessageClient`, `DataClient`, `CapabilityClient`, `ChannelClient` |
| Wear watch faces | Watch Face Format (WFF) |
| tvOS UI | SwiftUI focus APIs, Top Shelf extension |
| Android TV UI | Compose for TV `androidx.tv:tv-material` (Leanback is legacy) |
| RN on TV | `react-native-tvos` + `@react-native-tvos/config-tv` |
| TV sign-in | OAuth 2.0 Device Authorization Grant (RFC 8628) or QR to a web page |
| Play target API (2026-08-31) | Phone 36, Wear OS 35, Android TV 34 |

## FAQ

**Should my app have an Apple Watch app?**
Only if one value or one action is genuinely better on the wrist. Try actionable notifications and a Live Activity first; they show on the watch for free.

**Can I write the watch app in React Native or Flutter?**
No. Watch UIs are native (SwiftUI on watchOS, Compose for Wear OS). Add a native target alongside the cross-platform phone app and bridge data.

**How does the watch get data from my phone app?**
`WCSession` on Apple (`sendMessage` for immediate, `updateApplicationContext` for latest state, `transferUserInfo` for queued) and the Wear Data Layer on Android.

**Does a Wear OS watch work with an iPhone?**
It can't talk to an iPhone companion app, so make the Wear app standalone with its own sign-in if you want those users.

**Is a TV app worth it for a utility?**
Rarely. TV suits media, fitness, dashboards and party games; for a PC utility, skip TV.

**How do users sign in on a TV?**
With a QR code or a device code (OAuth 2.0 Device Authorization Grant, RFC 8628), approved on their phone. Never a password on an on-screen keyboard.

**What API level do Wear OS and TV apps need on Play?**
From 2026-08-31: Wear OS API 35 and Android TV API 34 for new apps and updates (phones need 36). TV apps with native code also need 64-bit support from 2026-08-01.

**Can Expo build a TV app?**
Yes, through the `react-native-tvos` fork and `@react-native-tvos/config-tv`, but the fork version must match your Expo SDK's React Native version, and some Expo modules don't work on TV.

**Should a watch or TV app have its own paywall?**
Rarely. Let the phone or web sell the entitlement and check it on the watch/TV through your backend or RevenueCat; show "Unlock in the iPhone app" with a clear explanation.

**What about cars (CarPlay / Android Auto)?**
Same principle as watches: templates provided by the platform, only for specific categories (audio, navigation, messaging, EV charging, some others), and a separate review. Most utilities shouldn't target cars.

**How do I test a TV app's focus behaviour automatically?**
Android TV: Compose UI tests with key events (`performKeyInput { pressKey(Key.DirectionRight) }`) or Maestro `pressKey`. tvOS: XCUITest `XCUIRemote.shared.press(.right)`. Assert which element has focus after each move.

## Unverified / changes fast
- watchOS 27 widget/complication changes beyond the WWDC26 Q&A summary, and whether the ~50 reloads/day budget changed.
- Compose for TV (`tv-material`) stability status in 2026-11.
- Watch Face Format enforcement dates on Play.
- A `react-native-tvos` release matching Expo SDK 58 / RN 0.88; `expo-router` support on TV.
- Smartwatch and TV platform market shares (no official figures).
- Amazon Vega OS availability in the UK.
- tvOS `UserDefaults` 500 KB limit still applying in tvOS 27.
- `@bacons/apple-targets` commands and SDK 58 support; Expo Modules `EventEmitter` import path for SDK 58.
- watchOS visual-material specifics, Smart Stack relevance APIs, CarPlay/Android Auto category lists and TV focus test APIs are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source apps with watch and TV targets.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 8628 device authorization grant.
- [[Platform Policies and Guidelines Directory]] — Wear OS and TV app quality guidelines.
- [[Official Documentation Directory]] — watchOS, Wear OS and TV docs.
- Apple WatchConnectivity: https://developer.apple.com/documentation/watchconnectivity
- Wear OS Data Layer: https://developer.android.com/training/wearables/data/data-layer
- Google Play target API requirements: https://developer.android.com/google/play/requirements/target-sdk
- Expo "Building for TV": https://docs.expo.dev/guides/building-for-tv

## Sources
- https://android-developers.googleblog.com/2026/05/whats-new-wear-os-7.html — Wear OS 7 on Android 17, Wear Widgets on Glance/RemoteCompose, Compose for Wear OS 1.6, Live Updates (checked 2026-11)
- https://android-developers.googleblog.com/2025/08/64-bit-app-compatibility-for-google-tv-android-tv.html — 64-bit required from 2026-08 for TV apps with native code; keep 32-bit (checked 2026-11)
- https://developer.apple.com/videos/play/wwdc2026/8014/ — watchOS Q&A: widget updates over Watch Connectivity, Foundation Models on watch need network (checked 2026-11)
- https://docs.expo.dev/guides/building-for-tv — Expo TV support via react-native-tvos, matching SDK versions (checked 2026-11)
- https://github.com/react-native-tvos/react-native-tvos/ — fork README, Expo SDK 50+ requirement (checked 2026-11)
- https://npmjs.com/package/@react-native-tvos/config-tv — `EXPO_TV`, unsupported modules (checked 2026-11)
- https://developer.apple.com/documentation/watchconnectivity — WCSession channels (from knowledge, not re-fetched)
- https://developer.android.com/training/wearables/data/data-layer — Wear Data Layer (from knowledge, not re-fetched)
- https://www.rfc-editor.org/rfc/rfc8628 — device authorization grant (from knowledge)
- https://developer.android.com/google/play/requirements/target-sdk — Wear OS API 35, Android TV API 34 from 2026-08-31 (checked 2026-11-28)
- https://developer.apple.com/news/upcoming-requirements/ — Xcode 26 SDKs for watchOS/tvOS uploads since 2026-04-28 (2026-11-28)

## Related
- [[Sleek Mobile App UI References]] · [[Mobile Game UI References]] · [[Game Menus Inventory Shop and Onboarding]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[Cross-platform Companion Apps]] · [[Mobile Companion Apps Build Guide]] · [[Push Notifications and Deep Links]] · [[Retention Onboarding and Push]] · [[Mobile Frameworks]] · [[App Security Basics]] · [[TOTP Authenticator Build Guide]] · [[App Development MOC]]
