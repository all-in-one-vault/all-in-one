---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, background, workmanager, bgtaskscheduler, foreground-service, alarms]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Which background mechanism to use for each job on iOS and Android (BGTaskScheduler, background URLSession, silent push, WorkManager, foreground services, exact alarms, local notifications), what the OS really guarantees, and working Expo SDK 58, Flutter, Swift and Kotlin code for periodic sync, uploads and long user-started tasks."
use-when: ["syncing data or refreshing content while the app is closed", "uploading or downloading large files that must survive the app going to the background", "running a long task the user started (export, backup, processing)", "scheduling reminders or timers that must fire at an exact time", "debugging 'my background task never runs' on iOS or on a specific Android brand", "choosing between silent push, periodic tasks and a foreground service"]
stack: [expo, react-native, flutter, swift, kotlin, expo-background-task, expo-task-manager, workmanager, bgtaskscheduler]
level: intermediate
verified: 2026-12-01
---

# Background Work on iOS and Android

> [!summary] TL;DR
> - **Mobile OSes do not run your code on a timer.** Periodic background tasks are *hints*: iOS decides when (based on battery, network and how often the user opens the app), Android's WorkManager runs no more often than every **15 minutes**, and both skip runs when conditions aren't met. Design every feature to work if a background run never happens.
> - **Pick by job, not by habit:** reminders at a time → local notifications (no background code). Data changed on the server → push (visible, or silent as a hint). Periodic catch-up sync → `expo-background-task` / BGTaskScheduler / WorkManager. Big transfers → background `URLSession` / WorkManager with constraints. Long user-started work → iOS 26 `BGContinuedProcessingTask` or an Android foreground service.
> - **Expo SDK 58:** `expo-background-task` (`~58.0.13`) wraps BGTaskScheduler and WorkManager. Default interval 12 hours, minimum 15 minutes, tasks run only with enough battery and network, and it does not work in the iOS Simulator. Define tasks at module top level with `expo-task-manager`.
> - **Android rules that bite:** foreground services need a declared **type** (Android 14+); some types have time limits on newer versions; exact alarms need special permission and are for alarm/calendar-style apps; OEM battery savers kill background work on some brands.
> - **Test on real devices** with dev triggers (`triggerTaskWorkerForTestingAsync`, Xcode's `_simulateLaunchForTaskWithIdentifier`, `adb shell cmd jobscheduler run`), then with the app closed overnight.

## Use this note when
- Data must be fresh when the user opens the app, or a widget must update while the app is closed.
- You upload photos, backups or recordings and the user may switch apps mid-upload.
- A user-started task takes longer than a few seconds (export a video, encrypt a backup, sync a large library).
- You need something to happen at an exact time (alarm, medication reminder, game energy refill).
- **Read instead:**
  - Location in the background → [[Location, Maps and Geofencing in Mobile Apps]].
  - Push setup (tokens, FCM v1, APNs) → [[Push Notifications and Deep Links]].
  - The sync algorithm itself (outbox, cursors, conflicts) → [[Offline-first and Sync]].
  - Server-side jobs and queues → [[Background Jobs and Queues]].
  - Desktop background workers and services → [[IPC and Background Workers]].

## What the OS actually guarantees

| Mechanism | Platform | Starts when | Runtime budget | Guaranteed? |
|---|---|---|---|---|
| Local notification | Both | At the scheduled time | No code runs (just shows) | Yes, within OS limits (iOS: 64 pending) |
| Visible push | Both | When sent | Notification service extension ~30 s (iOS) for rich content | Delivery is best effort but high |
| Silent / data push | iOS `content-available: 1`; Android FCM data message | When the OS decides (iOS throttles heavily) | ~30 s (iOS) | **No** — iOS may drop or delay; Android high-priority data messages are more reliable but quotas apply |
| `BGAppRefreshTask` | iOS | OS-chosen, learns from usage | ~30 s | **No** |
| `BGProcessingTask` | iOS | OS-chosen, often overnight while charging | Minutes | **No** |
| `BGContinuedProcessingTask` | iOS 26+ | User-initiated, continues after backgrounding with system progress UI | Until done or user cancels (system may stop) | Started by the user; see Apple docs |
| Background `URLSession` | iOS | Transfer handed to the system | Transfer runs out-of-process | Yes, transfers continue even if the app is suspended or killed by the system |
| `beginBackgroundTask` | iOS | When app moves to background | ~30 s to finish current work | Yes, short |
| WorkManager periodic | Android | ≥ 15 min, when constraints met | ~10 min per run | **No** exact timing; deferred in Doze |
| WorkManager one-time / expedited | Android | Soon (expedited: ASAP within quota) | ~10 min | Mostly; expedited has quotas |
| Foreground service | Android | Started by the app while visible (with exceptions) | Until stopped (some types time-limited) | Yes, with a persistent notification |
| Exact alarm (`AlarmManager.setExactAndAllowWhileIdle`) | Android | Exact time | Short (start a service/notification) | Yes, if permitted |

The budget figures (~30 s, ~10 min) are Apple's and Google's long-standing documented limits; check current docs before designing around the edge.

## Decision guide

| Job | iOS | Android | Expo / Flutter |
|---|---|---|---|
| Reminder at 08:00 daily | `UNCalendarNotificationTrigger` | `NotificationManager` + WorkManager or alarm for scheduling | `expo-notifications` daily trigger; `flutter_local_notifications` |
| Alarm clock / medication at an exact minute | Local notification (time-sensitive interruption level with entitlement where justified) | Exact alarm (`USE_EXACT_ALARM` only for alarm/calendar apps; else `SCHEDULE_EXACT_ALARM` which users can deny) | Native module or plugin; test Doze |
| "New message" on the server | Visible push | FCM notification message | Push service ([[Push Notifications and Deep Links]]) |
| Keep cache fresh "if possible" | `BGAppRefreshTask` + silent push as a nudge | WorkManager periodic with network constraint | `expo-background-task`; Flutter `workmanager` |
| Nightly heavy maintenance (DB vacuum, ML index) | `BGProcessingTask` with `requiresExternalPower` | WorkManager with `setRequiresCharging(true)`, `setRequiresDeviceIdle(true)` | Native or plugin |
| Upload 200 photos | Background `URLSession` upload tasks from files | WorkManager unique work chain, network constraint, `setForeground` for long runs | Native module or plugin; see [[Camera, Photos and Media Uploads in Mobile Apps]] |
| User taps "Export video" (minutes) | `BGContinuedProcessingTask` (iOS 26+), else finish in foreground with `beginBackgroundTask` + resume on next open | Foreground service (type `dataSync` or `mediaProcessing`) or WorkManager long-running worker with `setForeground` | Native module |
| Music / podcast playback | `audio` background mode | Media playback foreground service (type `mediaPlayback`) | `expo-audio` background options; `just_audio` + `audio_service` |
| Ongoing call / navigation / workout | Matching background mode (`voip`, `location`) | Matching FGS type (`phoneCall`, `location`, `health`) | Specific libraries |
| Widget refresh | WidgetKit timeline (system-budgeted) + app writes shared data | `GlanceAppWidget` / WorkManager | Write to shared storage; native widget code |

**Golden rule:** if the user would be upset when it *doesn't* run, don't rely on a periodic background task. Use a notification, push, or do the work when the app opens.

## Android specifics

### Doze, App Standby buckets and quotas
- **Doze** defers jobs, alarms (except exact-while-idle) and network while the device is idle and unplugged. Work runs in maintenance windows.
- **App Standby buckets** (active, working set, frequent, rare, restricted) limit how often jobs run based on how recently the user used the app. Apps used rarely may get one job window per day or less.
- **Restricted bucket / battery "Restricted" setting**: background work may barely run at all.
- Check your bucket: `adb shell am get-standby-bucket com.example.app`.

### Foreground services (Android 14+)
- Every foreground service declares `android:foregroundServiceType` in the manifest and holds the matching `FOREGROUND_SERVICE_<TYPE>` permission. Types include `camera`, `connectedDevice`, `dataSync`, `health`, `location`, `mediaPlayback`, `mediaProjection`, `microphone`, `phoneCall`, `remoteMessaging`, `shortService`, `specialUse`, `systemExempted`, and `mediaProcessing` (added in Android 15).
- Starting a foreground service from the background is blocked except for listed exemptions. Start it while your activity is visible, from a user action.
- Android 15 added time limits for some types (`dataSync` and `mediaProcessing` were given a cumulative limit of about 6 hours per 24 hours, with a timeout callback). Check the current behaviour changes page for your `targetSdk` (**verify** before relying on exact limits).
- Google Play requires a **foreground service declaration** in Play Console for apps targeting Android 14+, describing each type's use, often with a video.
- `shortService` gives a few minutes for finishing a short critical task without a long-lived notification.

### Exact alarms
- `SCHEDULE_EXACT_ALARM` is **not granted by default** for most new installs on Android 14+; users can grant it in Settings ("Alarms & reminders"). Check `AlarmManager.canScheduleExactAlarms()`.
- `USE_EXACT_ALARM` is auto-granted but Google Play restricts it to apps whose core function is alarms, timers or calendars.
- Most "reminder" apps should use inexact scheduling (a few minutes' slack) or WorkManager, and only fall back to exact when the user explicitly wants it.

### OEM battery killers
Some manufacturers add aggressive task killers on top of AOSP (the community site dontkillmyapp.com tracks brands and workarounds). Practical response:
- Detect missed runs (store "last successful background sync" time) and, if runs are clearly missing, show a one-time help card with steps for that brand.
- Ask for `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` only if your app's core function qualifies under Play policy (most don't).

### WorkManager (current stable listed as 2.12.0 on the getting-started page, checked 2026-12-01)

Not run — check before use.
```kotlin
// app/build.gradle.kts
dependencies { implementation("androidx.work:work-runtime-ktx:2.12.0") }
```

Not run — check before use.
```kotlin
// SyncWorker.kt
class SyncWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        return try {
            val changed = SyncRepository.from(applicationContext).pushOutboxThenPull()
            if (changed > 0) WidgetUpdater.refresh(applicationContext)
            Result.success()
        } catch (e: java.io.IOException) {
            if (runAttemptCount < 5) Result.retry() else Result.failure()
        }
    }
}

// Schedule once (e.g. in Application.onCreate) — KEEP so we don't reset the period every launch.
fun schedulePeriodicSync(context: Context) {
    val request = PeriodicWorkRequestBuilder<SyncWorker>(6, TimeUnit.HOURS, 1, TimeUnit.HOURS) // flex window
        .setConstraints(
            Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .setRequiresBatteryNotLow(true)
                .build()
        )
        .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
        .build()
    WorkManager.getInstance(context)
        .enqueueUniquePeriodicWork("periodic-sync", ExistingPeriodicWorkPolicy.KEEP, request)
}

// Run soon after the user makes a change (expedited if quota allows).
fun syncSoon(context: Context) {
    val request = OneTimeWorkRequestBuilder<SyncWorker>()
        .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
        .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
        .build()
    WorkManager.getInstance(context)
        .enqueueUniqueWork("sync-soon", ExistingWorkPolicy.REPLACE, request)
}
```

Expedited work on Android 11 and lower runs as a foreground service and needs `getForegroundInfo()` implemented in the worker; forgetting it crashes on old devices.

## iOS specifics

### BGTaskScheduler setup
1. Capability **Background Modes** → "Background fetch" (for refresh) and/or "Background processing".
2. `Info.plist` → `BGTaskSchedulerPermittedIdentifiers` lists every task identifier.
3. Register handlers **before** the app finishes launching.
4. Submit requests whenever you want the next run (each request is one-shot; reschedule inside the handler).

Not run — check before use.
```swift
// AppDelegate.swift (or an @main App with UIApplicationDelegateAdaptor)
import BackgroundTasks

let refreshID = "com.example.app.refresh"
let cleanupID = "com.example.app.cleanup"

func application(_ app: UIApplication, didFinishLaunchingWithOptions opts: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    BGTaskScheduler.shared.register(forTaskWithIdentifier: refreshID, using: nil) { task in
        handleRefresh(task as! BGAppRefreshTask)
    }
    BGTaskScheduler.shared.register(forTaskWithIdentifier: cleanupID, using: nil) { task in
        handleCleanup(task as! BGProcessingTask)
    }
    return true
}

func scheduleRefresh() {
    let req = BGAppRefreshTaskRequest(identifier: refreshID)
    req.earliestBeginDate = Date(timeIntervalSinceNow: 2 * 60 * 60) // "not before", not "at"
    try? BGTaskScheduler.shared.submit(req)
}

func handleRefresh(_ task: BGAppRefreshTask) {
    scheduleRefresh() // always reschedule first
    let work = Task {
        let ok = await SyncService.shared.pullChanges(timeout: 20)
        task.setTaskCompleted(success: ok)
    }
    task.expirationHandler = { work.cancel() } // must stop quickly when time runs out
}

func handleCleanup(_ task: BGProcessingTask) {
    let work = Task {
        await Database.shared.vacuumAndReindex()
        task.setTaskCompleted(success: true)
    }
    task.expirationHandler = { work.cancel() }
}

// Schedule the processing task to prefer charging + network:
func scheduleCleanup() {
    let req = BGProcessingTaskRequest(identifier: cleanupID)
    req.requiresExternalPower = true
    req.requiresNetworkConnectivity = false
    try? BGTaskScheduler.shared.submit(req)
}
```

**Debugging in Xcode:** pause the app in the debugger after submitting a request, then in LLDB run:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.example.app.refresh"]
```

This private debug command is long-standing but undocumented; use it only for local testing.

### Silent push as a nudge
Send `aps.content-available = 1` with header `apns-push-type: background` and `apns-priority: 5`. iOS throttles these (Apple suggests no more than a few per hour) and does not deliver them if the user force-quit the app. Use them to *hint* "there is new data", never as the only delivery path.

### Background URLSession for transfers

Not run — check before use.
```swift
final class Uploader: NSObject, URLSessionDelegate, URLSessionTaskDelegate {
    static let shared = Uploader()
    lazy var session: URLSession = {
        let cfg = URLSessionConfiguration.background(withIdentifier: "com.example.app.uploads")
        cfg.isDiscretionary = false          // true = let iOS wait for Wi-Fi/charging
        cfg.sessionSendsLaunchEvents = true
        return URLSession(configuration: cfg, delegate: self, delegateQueue: nil)
    }()

    func upload(fileURL: URL, to signedURL: URL) {
        var req = URLRequest(url: signedURL)
        req.httpMethod = "PUT"
        req.setValue("image/jpeg", forHTTPHeaderField: "Content-Type")
        session.uploadTask(with: req, fromFile: fileURL).resume() // must be fromFile for background sessions
    }

    func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        // Mark the outbox row done or schedule a retry; runs even if the app was relaunched for this event.
    }
}
// In AppDelegate: application(_:handleEventsForBackgroundURLSession:completionHandler:) — store the handler,
// call it from urlSessionDidFinishEvents(forBackgroundURLSession:).
```

### Long user-started work (iOS 26+)
`BGContinuedProcessingTask` lets a task the user started in the foreground keep running after they leave the app, with system-shown progress the user can cancel. You submit a `BGContinuedProcessingTaskRequest` with an identifier, title and subtitle and update the task's `progress`. Exact requirements (identifier patterns, which work qualifies) should be read from Apple's documentation page before building (**unverified** in this note; the doc page didn't render when fetched on 2026-12-01). On iOS versions before 26, finish what you can with `beginBackgroundTask` and resume on next open.

## Expo (SDK 58)

### Periodic task with expo-background-task

Not run — check before use.
```bash
npx expo install expo-background-task expo-task-manager
```

Not run — check before use.
```ts
// src/background/syncTask.ts — import this file from app/_layout.tsx so it is defined at startup
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { pushOutboxThenPull } from '../sync/engine';
import { setLastBackgroundRun } from '../sync/health';

export const SYNC_TASK = 'periodic-sync';

TaskManager.defineTask(SYNC_TASK, async () => {
  try {
    await pushOutboxThenPull({ timeoutMs: 20_000 }); // stay well under iOS's ~30 s refresh budget
    await setLastBackgroundRun(Date.now());
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function ensureSyncTaskRegistered() {
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false;
  const registered = await TaskManager.isTaskRegisteredAsync(SYNC_TASK);
  if (!registered) {
    await BackgroundTask.registerTaskAsync(SYNC_TASK, { minimumInterval: 60 * 6 }); // minutes; min 15
  }
  return true;
}
```

Not run — check before use.
```tsx
// A dev-only button to force a run while testing (works in development builds only)
import * as BackgroundTask from 'expo-background-task';
import { Button } from 'react-native';

export function DebugRunBackground() {
  if (!__DEV__) return null;
  return <Button title="Run background task now" onPress={() => BackgroundTask.triggerTaskWorkerForTestingAsync()} />;
}
```

iOS config (CNG adds these on prebuild): `UIBackgroundModes` includes `processing`, and `BGTaskSchedulerPermittedIdentifiers` includes `com.expo.modules.backgroundtask.processing`. On iOS, `addExpirationListener` tells you when the system is ending execution so you can save state.

**Migrating from `expo-background-fetch`:** older projects used `expo-background-fetch` (deprecated in favour of `expo-background-task` around SDK 53; **verify** your SDK's changelog). The task body stays the same; replace `BackgroundFetch.registerTaskAsync` with `BackgroundTask.registerTaskAsync` and return `BackgroundTaskResult` values.

### JS task constraints
- The JS runtime is started headless for the task. Do not touch React state or navigation; use storage, network and native modules only.
- Keep imports in the task file light; heavy module graphs slow cold background starts and eat the time budget.
- Log runs to a small local table (`started_at`, `finished_at`, `result`) so you can show "last synced" and debug missed runs from user reports.

## Flutter

`workmanager` (community plugin) wraps WorkManager and BGTaskScheduler. Its callback runs in a background isolate, so it must be a top-level or static function annotated for AOT entry.

Not run — check before use.
```dart
// lib/background/background.dart
import 'package:workmanager/workmanager.dart';

const syncTask = 'periodic-sync';

@pragma('vm:entry-point')
void callbackDispatcher() {
  Workmanager().executeTask((task, input) async {
    // New isolate: re-initialise what you need (database, HTTP client); no widgets, no Riverpod container from main.
    final db = await AppDatabase.openForBackground();
    try {
      await SyncService(db: db).pushThenPull(timeout: const Duration(seconds: 20));
      return true;
    } catch (_) {
      return false; // Android: retried with backoff
    } finally {
      await db.close();
    }
  });
}

Future<void> initBackground() async {
  await Workmanager().initialize(callbackDispatcher);
  await Workmanager().registerPeriodicTask(
    syncTask, syncTask,
    frequency: const Duration(hours: 6),
    constraints: Constraints(networkType: NetworkType.connected, requiresBatteryNotLow: true),
    existingWorkPolicy: ExistingPeriodicWorkPolicy.keep,
  );
}
```

API names (`existingWorkPolicy`, `ExistingPeriodicWorkPolicy`) vary between `workmanager` major versions; check the version you install (**unverified** for the latest release). iOS needs the identifiers in `BGTaskSchedulerPermittedIdentifiers` and registration in `AppDelegate.swift` per the plugin README.

For Drift/SQLite in a background isolate, open a separate connection; SQLite in WAL mode handles a second connection from the same app safely.

## Make background work safe

| Concern | Rule |
|---|---|
| Idempotency | Every background operation can run twice or be cut off half-way. Use outbox rows with IDs and server-side idempotency keys ([[Webhooks Receiving and Sending Reliably]] has the pattern) |
| Time limits | Set your own timeout below the OS budget (20 s for iOS refresh). Save progress and resume next time |
| Concurrency | The foreground app and a background run can overlap. Use a DB-level lock row or a mutex around sync |
| Auth | Tokens may expire while the app is closed. Refresh in the task; if refresh needs user interaction, stop and flag "sign in again" for next open |
| Battery | Constrain to network and battery-not-low; heavy work requires charging |
| Observability | Record each run's result locally; send aggregate counts (runs/day, failures) to analytics, not per-run events |
| Privacy | Background runs must not collect more than the foreground app does; store labels apply |

## Testing

| Platform | Command / tool |
|---|---|
| Expo | `BackgroundTask.triggerTaskWorkerForTestingAsync()` in a development build |
| iOS | LLDB `_simulateLaunchForTaskWithIdentifier` and `_simulateExpirationForTaskWithIdentifier`; real device only (Simulator lacks BGTaskScheduler) |
| Android jobs | `adb shell cmd jobscheduler run -f com.example.app <JOB_ID>`; WorkManager diagnostics via `adb shell am broadcast -a "androidx.work.diagnostics.REQUEST_DIAGNOSTICS" -p com.example.app` |
| Android Doze | `adb shell dumpsys deviceidle force-idle`, then `adb shell dumpsys deviceidle unforce` |
| Standby bucket | `adb shell am set-standby-bucket com.example.app rare` |
| Real world | Install release build, use normally for a day, leave closed overnight, compare "last background run" timestamps across a few devices including one aggressive-OEM phone |

## Checklist
- [ ] Each background job is listed with its trigger, mechanism, budget and what happens if it never runs.
- [ ] Reminders use local notifications, not background code.
- [ ] Periodic tasks registered once with KEEP/`isTaskRegisteredAsync`, not reset every launch.
- [ ] Task code defined at module top level / `@pragma('vm:entry-point')`.
- [ ] Own timeout below the OS budget; expiration handler cancels work.
- [ ] Operations idempotent; outbox IDs; server idempotency keys.
- [ ] Android: foreground service types and Play declaration done; exact alarms only if justified.
- [ ] iOS: background modes and permitted identifiers match code; no unused background modes (review rejects them).
- [ ] "Last synced" visible to users; sync on app open as the reliable path.
- [ ] Tested with forced runs, Doze, rare bucket, and overnight on real devices.

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Freshness | Data is current on open within a second or two (sync-on-open), background runs make it instant most days | Stale until the user pulls to refresh, or spinner on every open |
| Reliability | Features don't depend on a periodic run; reminders always fire | "Reminder didn't fire" reviews from one OEM |
| Battery | App absent from the battery usage top list | Background CPU every 15 minutes |
| Transfers | Uploads continue after switching apps; resume after network loss | Upload restarts from zero |
| Honesty | Persistent notification text says exactly what's happening, with a Stop action | Vague "App is running" notification |
| Diagnostics | Local run log, aggregate counts, help card for killed-background OEMs | No way to tell if tasks ever ran |

## Worked example: habit tracker with outbox sync and daily reminders (Expo)

**App:** a paid habit tracker (the stack of [[Mobile App Build Walkthrough with Expo]]). Users tick habits offline; Pro syncs across devices via Supabase; everyone gets a daily reminder.

**Jobs and mechanisms**

| Job | Mechanism | If it never runs |
|---|---|---|
| Daily reminder at the user's chosen time | `expo-notifications` repeating daily trigger, rescheduled when the time or timezone changes | N/A — it is a local notification |
| Push ticks made on this phone | Sync on app open + on change (debounced 2 s while foreground) | Next open pushes |
| Pull ticks from the other device (Pro) | `expo-background-task` every 6 h + silent push when the other device writes | Next open pulls; widget shows "updated 3 h ago" |
| Streak-at-risk nudge at 20:00 if today's habit isn't done | Local notification scheduled each day for 20:00, **cancelled** when the habit is ticked | N/A |

**Key decision:** the streak nudge is *not* a background task checking the database at 20:00. It is a local notification scheduled in advance and cancelled when the user ticks the habit. That runs on every device, every time.

Not run — check before use.
```ts
// src/reminders/streakNudge.ts
import * as Notifications from 'expo-notifications';

const id = (habitId: string, day: string) => `nudge:${habitId}:${day}`;

export async function scheduleTonightNudge(habitId: string, habitName: string, day: string /* YYYY-MM-DD local */) {
  const [y, m, d] = day.split('-').map(Number);
  const at = new Date(y, m - 1, d, 20, 0, 0);
  if (at.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: id(habitId, day),
    content: { title: 'Keep your streak', body: `${habitName} isn't done yet today.`, data: { url: `/habit/${habitId}` } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
  });
}

export async function cancelTonightNudge(habitId: string, day: string) {
  await Notifications.cancelScheduledNotificationAsync(id(habitId, day));
}
```

iOS allows 64 pending local notifications per app; with 10 habits, schedule only today's and tomorrow's nudges and top up on each open and in the background task.

**Sync health card.** If Pro is on and the last background run is older than 48 hours on Android, show a one-time card: "Background sync seems blocked by your phone's battery settings. Your data still syncs when you open the app. [How to fix]". The help page lists steps per brand.

**Result:** reminders are 100% reliable because they don't depend on background execution; cross-device freshness is "usually instant, always correct on open".

## Worked example 2: energy refills and offline progress in a casual mobile game

**Game:** a Flutter (or Unity) casual game with lives that refill one every 30 minutes, an idle "workshop" that produces coins while the player is away, and a daily login reward.

**Wrong design (common in AI output):** a background task every 30 minutes that adds a life and posts a notification. It won't run reliably (15-minute minimum on Android, OS-chosen on iOS), it wastes battery, and the count drifts.

**Right design:**
1. **Compute, don't tick.** Store `lastLivesUpdate` (server time) and `lives`. On open, `lives = min(max, lives + floor((now - lastLivesUpdate) / 30 min))`. Idle coins use the same idea: `coins += rate × elapsed`, capped at, say, 8 hours to keep players coming back.
2. **Use server time** for anything that matters (leaderboards, purchases). Players change device clocks to skip timers; fetch time from your backend on open, fall back to device time offline but re-validate when online. See [[App Security Basics]] for score/time validation.
3. **Local notifications for the moment that matters:** when the player leaves with fewer than max lives, schedule "Your lives are full" at the computed time; cancel and reschedule on every open. Same for "Workshop storage full".
4. **No background tasks at all.** The game has zero background code, so battery and review risk are nil.
5. **Respect notification permission:** ask after the first time lives run out ("Want a ping when your lives are back?"), not on first launch ([[Retention Onboarding and Push]]).

Not run — check before use.
```dart
// Offline progress computed on resume (Flutter)
class EnergyState {
  EnergyState(this.lives, this.lastUpdate);
  int lives;
  DateTime lastUpdate; // server-validated UTC
  static const max = 5;
  static const refill = Duration(minutes: 30);

  void catchUp(DateTime nowUtc) {
    if (lives >= max) { lastUpdate = nowUtc; return; }
    final gained = nowUtc.difference(lastUpdate).inSeconds ~/ refill.inSeconds;
    if (gained <= 0) return;
    lives = (lives + gained).clamp(0, max);
    lastUpdate = lives >= max ? nowUtc : lastUpdate.add(refill * gained);
  }

  DateTime? fullAt() => lives >= max ? null : lastUpdate.add(refill * (max - lives));
}
```

`fullAt()` feeds the local notification scheduler (`flutter_local_notifications` `zonedSchedule`).

## Common AI mistakes

| Mistake | Fix |
|---|---|
| "Run every 5 minutes in the background" | Impossible on both OSes. Redesign: push, local notifications, or compute on open |
| Relying on a periodic task for reminders | Schedule local notifications in advance |
| Defining the task inside a component or after app launch | Define at module top level (Expo) / register before launch completes (iOS) / `@pragma('vm:entry-point')` (Flutter) |
| Re-registering periodic work with REPLACE on every launch | Use KEEP / check `isTaskRegisteredAsync` so the period isn't reset forever |
| Forgetting `setTaskCompleted` / expiration handler on iOS | Always complete; cancel on expiration, or iOS lowers future priority |
| Testing background tasks in the iOS Simulator | Use a real device; BGTaskScheduler isn't available in the Simulator |
| Starting a foreground service from the background on Android 12+ | Start from a visible activity after a user action |
| Missing FGS type or Play declaration on Android 14+ | Declare `foregroundServiceType` + permission; fill in the Play Console declaration |
| Asking for `SCHEDULE_EXACT_ALARM` / battery-optimisation exemption by default | Only for alarm/calendar apps or policy-approved cases |
| Using device clock for timers in games | Server time on open; compute elapsed |
| Non-idempotent uploads in background | Outbox IDs + idempotency keys |

## FAQ

**How often will my iOS background refresh actually run?** It depends on how often the user opens the app and on battery and network. Frequently used apps may get several runs a day; rarely used apps may get none. Treat it as a bonus.

**Is the 15-minute minimum on Android a guarantee?** No. It's the minimum interval. Doze and standby buckets can stretch it to hours.

**Can I keep a WebSocket open in the background?** Not on iOS (except specific modes like VoIP with PushKit, which has strict rules). On Android only inside a foreground service with a fitting type. Use push instead.

**Do silent pushes work if the user force-quits the app on iOS?** No. iOS won't launch a force-quit app for background pushes.

**Should I use `react-native-background-fetch` or `expo-background-task`?** In an Expo app on SDK 58, `expo-background-task` is the first-party option. Third-party libraries (for example Transistor Software's) offer more knobs; check licence and maintenance.

**My task runs in development but never in production.** Usual causes: identifier missing from `BGTaskSchedulerPermittedIdentifiers`, task defined too late, the app was force-quit, low battery or Low Power Mode, or an Android standby bucket of rare/restricted.

## Pitfalls
- **Task runs but data is stale**: the task finished but didn't call the widget/UI refresh path. Write to shared storage and ask WidgetKit/Glance to reload.
- **Duplicate syncs**: foreground sync and background sync overlap. Use a lock row with an expiry.
- **iOS 64-notification cap** silently drops the furthest notifications. Schedule a rolling window.
- **DST and timezone changes** move "daily at 08:00" reminders if you schedule absolute timestamps. Use calendar triggers (hour/minute) and reschedule on timezone change.
- **Large uploads in a WorkManager worker** hit the ~10-minute limit. Use `setForeground` (long-running worker) or chunked/resumable uploads.
- **Unused background modes** in Info.plist (e.g. `audio` left from a template) get apps rejected.

## Unverified / changes fast
- WorkManager version 2.12.0 is from the Android getting-started page on 2026-12-01; the releases page may list newer.
- Android 15/16 foreground service time limits for `dataSync`/`mediaProcessing` (about 6 hours per 24 hours) and any Android 16 job quota changes: **verify** on the behaviour-changes pages for your `targetSdk`.
- `BGContinuedProcessingTask` details (iOS 26): Apple's page did not render for this check; requirements are **unverified**.
- `expo-background-fetch` deprecation timing: **unverified** (believed SDK 53).
- Flutter `workmanager` API names in its latest major: **unverified**.
- Apple's silent-push throttling guidance ("a few per hour"): long-standing guidance, not re-checked.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source apps with sync and background work.
- [[Official Documentation Directory]] — Apple BackgroundTasks, Android background work, Expo.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — backoff, jitter and scheduling.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — what happens when retries aren't idempotent.
- Expo BackgroundTask: https://docs.expo.dev/versions/latest/sdk/background-task/
- Android background work overview: https://developer.android.com/develop/background-work
- Apple BackgroundTasks: https://developer.apple.com/documentation/backgroundtasks
- Don't kill my app (OEM behaviour): https://dontkillmyapp.com/

## Sources
- https://docs.expo.dev/versions/latest/sdk/background-task/ — SDK 58, `~58.0.13`, 12 h default / 15 min minimum, WorkManager + BGTaskScheduler, no Simulator support, `triggerTaskWorkerForTestingAsync`, `addExpirationListener`, Info.plist keys (checked 2026-12-01)
- https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started — WorkManager 2.12.0, Worker/Result API (checked 2026-12-01)
- https://developer.android.com/develop/background-work/services/fgs/service-types — foreground service types (general knowledge; not re-fetched 2026-12)
- https://developer.android.com/develop/background-work/services/alarms/schedule — exact alarm permissions (general knowledge; not re-fetched 2026-12)
- https://developer.apple.com/documentation/backgroundtasks — BGTaskScheduler, refresh and processing tasks (general knowledge)
- https://developer.apple.com/documentation/backgroundtasks/bgcontinuedprocessingtask — page title only rendered on 2026-12-01

## Related
- [[App Development MOC]]
- [[Offline-first and Sync]] · [[Push Notifications and Deep Links]] · [[Retention Onboarding and Push]]
- [[Location, Maps and Geofencing in Mobile Apps]] · [[Camera, Photos and Media Uploads in Mobile Apps]]
- [[Over-the-air Updates and Release Channels]] — background update downloads
- [[Performance and App Size]] — battery and startup budgets
- [[Background Jobs and Queues]] — the server side
- [[IPC and Background Workers]] — the desktop equivalent
