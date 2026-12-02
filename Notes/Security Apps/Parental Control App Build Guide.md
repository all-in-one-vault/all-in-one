---
created: 2026-12-01
updated: 2026-12-01
tags: [security, privacy, parental-control, screen-time, mobile, android, ios, windows]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to build a parental-control or screen-time app that is transparent, legal and store-approved: platform capabilities (Apple Screen Time API, Android usage stats + VpnService + device policy, Windows standard accounts), the policy model, pairing, tamper handling, data minimisation, the line between parental control and stalkerware, and UK/EU/US law."
use-when: ["building a screen-time, bedtime or app-limit app for families", "adding parental controls to a game, launcher or kids' app", "deciding what a child-monitoring app may collect and show", "getting a monitoring app through Google Play or App Store review", "building a family PC session timer on Windows"]
stack: [swift, familycontrols, kotlin, android, csharp, dotnet, windows, typescript]
level: advanced
verified: 2026-12-01
---

# Parental Control App Build Guide

A parental-control app lets a parent set limits (time, apps, websites, bedtime) on a child's device and see a small amount of activity. It sits right next to stalkerware in technique, so the design rules, store policies and laws are strict. This note covers what each platform lets you do in late 2026, how to model and enforce policy, how to pair devices, how to handle tampering without becoming malware, and how to stay on the right side of UK, EU and US law.

> [!summary] TL;DR
> - **Use the platform's own family APIs first.** iOS/iPadOS: Apple's Screen Time API (`FamilyControls`, `ManagedSettings`, `DeviceActivity`), which needs the **Family Controls (Distribution) entitlement** approved by Apple before App Store builds work. Android: `UsageStatsManager` for usage, a visible foreground service, `VpnService` or Private DNS for web filtering, and the **`isMonitoringTool` manifest flag (`child_monitoring`)** that Google Play requires. Windows: standard (non-admin) child accounts plus a session timer service; leave deep filtering to Microsoft Family Safety or DNS.
> - **Transparency is a hard requirement, not a nice-to-have.** Google Play requires a persistent notification and unique icon while monitoring runs, disclosure in the store listing, and forbids hiding the app or monitoring anyone except a child or an employee (not a spouse, even with consent). Build the child-facing "what is shared" screen first.
> - **Collect the minimum.** Time-per-app totals and blocked-category counts, not message content, keystrokes, screenshots or full browsing history. On iOS you physically cannot read app names or URLs from a Screen Time token outside Apple's sandboxed report extension; design for that.
> - **Policy lives on the server, enforcement lives on the device, and the device must keep enforcing offline.** Ship a signed, versioned policy document; evaluate it with a pure function that both parent preview and child enforcement use.
> - **Tamper handling = detect and tell the parent, not fight the child.** No root exploits, no hiding, no disabling Settings. Report "protection off since 14:02" and let parents talk to their child.
> - **Law (2026-12):** UK Children's Code (under-18s, high-privacy defaults) and Online Safety Act; EU GDPR Art. 8 + DSA Art. 28; US COPPA with the amended rule fully in force from **2026-04-22**. Covertly monitoring an adult is a crime in all three regions.

## Use this note when

- You are building a screen-time, bedtime, app-limit or safe-browsing app for families (mobile or desktop).
- You are adding parent-managed limits to another product: a kids' game, a launcher, a learning app, a Roblox-style platform with parental settings, a Discord-style community with teen accounts.
- You need to know what data a child-monitoring feature may collect, and what the stores will reject.
- **Read instead:** for the DNS filter engine itself, [[DNS Tracker and Ad Blocker Build Guide]]; for child-friendly UX and age bands, [[Designing for Children and Teens - Developmental Psychology]]; for the regulation timeline, [[Dark Patterns and the Law - Regulation Tracker]]; for keystores and device integrity, [[Mobile and macOS Client Hardening]].

## 1. Parental control vs stalkerware: the line

The same API calls (usage stats, location, VPN, accessibility) power both. What separates a legitimate product is who is monitored, whether they can see it, and what is collected.

| Question | Parental control (acceptable) | Stalkerware (reject the feature) |
|---|---|---|
| Who is monitored | A minor child, by a parent or guardian; an employee on a work device by an employer (separate product) | A partner, ex-partner, adult family member, anyone without their knowledge |
| Visibility on the monitored device | App icon visible, persistent notification, "what is shared" screen the child can open | Hidden icon, disguised name ("System Service"), no notification |
| Data | Aggregates: minutes per app category, blocked attempts, optional location with a visible indicator | Message content, call audio, keystrokes, screenshots, camera/mic activation, passwords |
| Install | Parent installs with the child present, or the child's account is enrolled from the parent's family group | Installed covertly, sideloaded APK, "install in 2 minutes while they sleep" marketing |
| Removal | Possible; the parent is told it happened | Resists removal, re-installs itself, uses device-admin to block uninstall |
| Marketing | "Set healthy limits together" | "Catch a cheating partner", "100% invisible" |

Google Play's Stalkerware rules (checked 2026-12-01) say monitoring apps must be "exclusively designed and marketed" for parents monitoring children or enterprise management of employees, must not present themselves as "a spying or secret surveillance solution", must show a persistent notification and a unique icon while running, must disclose monitoring in the store description, and may not track a spouse "even with their knowledge and permission". Treat those as the minimum for every platform, including sideloaded Windows and Mac builds where no store forces you.

### Age-appropriate design

Monitoring that fits a 7-year-old is disproportionate for a 16-year-old. Build the product so controls loosen with age by default:

| Age band | Sensible default | Avoid |
|---|---|---|
| Under 9 | Allow-list of apps and sites, daily time limit, bedtime | Location history trails |
| 9-12 | Category blocks, time limits per category, request-more-time flow, purchase approval | Reading messages |
| 13-15 | Bedtime and school-time focus, weekly summary shared with the teen, location only on request | Real-time location by default, per-site history |
| 16-17 | Opt-in only, mostly the teen's own tool (focus modes), "check in" location sharing they control | Anything the teen cannot see or switch off without the parent being told |

The UK Children's Code (ICO) explicitly expects a child to be told when parental monitoring is on, in language they understand. Design the child-side screen from that rule.

## 2. What each platform lets you do (2026-12)

| Capability | iOS / iPadOS | Android | Windows | macOS | Browser / ChromeOS |
|---|---|---|---|---|---|
| Official family system | Screen Time + Family Sharing; third-party via Screen Time API | Google Family Link (Google's own app); third parties use public APIs | Microsoft Family Safety | Screen Time (Screen Time API on macOS is **unverified** for third parties beyond what Apple documents) | Family Link for ChromeOS; extensions for browsers |
| Block apps | `ManagedSettingsStore.shield.applications` with opaque `ApplicationToken`s chosen in `FamilyActivityPicker` | No public "block app" API for consumer apps; options are an overlay when a blocked app is foreground (needs AccessibilityService or usage polling, both policy-sensitive) or device-owner `setPackagesSuspended` (needs device owner, i.e. a factory-reset enrolment) | Standard account + AppLocker is not on Home edition; practical route is Family Safety or closing processes from a service (weak) | As iOS where available | Extension can block URLs via `declarativeNetRequest` |
| Time limits | `DeviceActivityCenter.startMonitoring` with schedule + `DeviceActivityEvent` thresholds; shield applied in the monitor extension | `UsageStatsManager` / `UsageEvents` to count, then enforce with overlay or suspension | Session timer via WTS notifications, lock or log off | As iOS | Extension `alarms` + tab blocking |
| Web filtering | `ManagedSettingsStore.webContent.blockedByFilter` (Apple's adult filter or your domain list); or a DNS/content filter network extension (separate entitlement) | `VpnService` local DNS filter, or setting Private DNS on device-owner devices | DNS filter on the router or a local resolver; Family Safety for Edge | NE content filter (entitlement) | `declarativeNetRequest` rules |
| Usage reporting | `DeviceActivityReport` extension renders the report inside a sandbox; your app cannot read raw app names or usage numbers out of it | `UsageStatsManager` (needs the user to grant Usage Access in Settings) | Process start/stop events; foreground window polling | As iOS | `tabs`, `history` permissions (heavy review) |
| Location | Core Location with "Always" permission, visible indicators | Fused location, background location policy and declaration | Windows location API (rarely useful) | Core Location | Not appropriate |
| Store gate | Family Controls (Distribution) entitlement request, App Review 5.x | `isMonitoringTool` flag, Permissions Declaration for sensitive permissions, Accessibility and VPN policies | None (sideload) or Microsoft Store policies | Entitlement as iOS | Chrome Web Store review of broad permissions |

### iOS: the Screen Time API shape

- **FamilyControls** — authorization. On a child's device in a Family Sharing group the app calls `AuthorizationCenter.shared.requestAuthorization(for: .child)` and a parent must approve with their Apple account. Since iOS 16 there is also `.individual` for self-control apps (focus apps on your own phone).
- **FamilyActivityPicker** — a system SwiftUI picker; you get back a `FamilyActivitySelection` holding opaque tokens (`applicationTokens`, `categoryTokens`, `webDomainTokens`). You cannot turn a token into a bundle ID or app name. Store the selection (it is `Codable`) and pass it back to Apple's APIs.
- **ManagedSettings** — `ManagedSettingsStore` applies restrictions: shields on apps and categories, web content filters, preventing app removal, and more. Shields can be customised with a `ShieldConfigurationDataSource` extension and their buttons handled by a `ShieldActionDelegate` extension.
- **DeviceActivity** — schedules (`DeviceActivitySchedule`) and usage thresholds (`DeviceActivityEvent`). A `DeviceActivityMonitor` app extension gets `intervalDidStart`, `intervalDidEnd` and `eventDidReachThreshold` callbacks even when your app is not running, and applies or clears shields there.
- **DeviceActivityReport** — an extension that renders usage charts. It runs in a sandbox that cannot send data off the device, which is Apple's privacy design: your parent dashboard on another device cannot show per-app minutes from the child's iPhone unless the parent views it on a device in the same family via Apple's own flows. Plan the product around this. (Exactly which aggregates may leave the sandbox is **unverified**; assume none.)
- **Entitlement:** Development builds work with the Family Controls (Development) capability. App Store and TestFlight builds need the **Family Controls (Distribution)** entitlement, requested through Apple's form. Apple developer-forum threads from 2026 report waits of days to more than a month, and a DTS answer that approval is now scoped to the whole team rather than per bundle ID; every extension (monitor, shield, report) still needs the capability in its profile. Request it on day one of the project.

### Android: what a consumer app can do

Android has no public equivalent of Apple's shield API for normal apps. Consumer parental apps combine:

1. **Usage Access** (`PACKAGE_USAGE_STATS`, granted by the user in Settings > Usage access) to read `UsageStatsManager.queryEvents` and compute per-app foreground time.
2. **A foreground service** with a persistent, clearly labelled notification (Play requires it for monitoring apps) to evaluate policy every few seconds when the screen is on.
3. **Enforcement** by one of:
   - Launching a full-screen "time's up" activity when a blocked package is foreground (needs `SYSTEM_ALERT_WINDOW` or starting an activity from a foreground service, which background-activity-start limits make unreliable on Android 14+), or
   - An **AccessibilityService** that sees window changes. Play's AccessibilityService policy restricts this to tools that help people with disabilities, with narrow exceptions; parental-control use requires the Permissions Declaration and prominent disclosure, and approval is not guaranteed (current exact wording **unverified**). Avoid it unless you have no alternative.
   - **Device owner** mode (`DevicePolicyManager.setPackagesSuspended`, `setUninstallBlocked`, `addUserRestriction`) — strong and clean, but requires provisioning on a factory-reset device (QR or `adb shell dpm set-device-owner`), which few families will do. Good for a dedicated "kid tablet" product.
4. **Web filtering** with `VpnService` running a local DNS filter (see [[DNS Tracker and Ad Blocker Build Guide]]). Only one VPN can run at a time; the child can see the key icon; that is fine and honest.
5. **Manifest flag** — Play requires `<meta-data android:name="isMonitoringTool" android:value="child_monitoring" />` in every version code on every track (values: `child_monitoring`, `enterprise_management`, `other`; checked 2026-12-01). Play Protect warns users about monitoring apps on their device; tell parents to expect that.

### Windows: keep it simple

On a family PC the strongest control is account type: the child uses a **standard** account and the parent holds the only administrator account. Then:

- Session limits: a Windows service (runs as LocalSystem) subscribes to session notifications and logs the child's session off or locks it at the limit. Worked example B builds this.
- Web filtering: DNS on the router, a local resolver, or Family Safety for Edge. Do not ship a kernel driver for this.
- Do not try to block Task Manager, registry tools or Safe Mode with hacks. A standard account already can't stop a LocalSystem service.

## 3. Architecture

```mermaid
flowchart LR
    P[Parent app] -- edits policy --> API[(Backend: policy + pairing + events)]
    API -- signed policy v42 --> C[Child agent]
    C -- usage aggregates, tamper events --> API
    API -- push --> P
    C -. offline .-> C
```

| Component | Responsibility | Notes |
|---|---|---|
| Parent app | Create family, pair children, edit policy, approve requests, read summaries | Same codebase as the child app is fine (role chosen at pairing) |
| Child agent | Enforce policy offline, count usage, send aggregates, show "what is shared", request more time | The only component that must be bulletproof |
| Backend | Family accounts, pairing, policy versions, event inbox, push | Holds the least data you can; consider E2EE (§6) |
| Policy evaluator | Pure function `(policy, now, usage) -> decisions` | Shared by parent preview and child enforcement; unit-tested to death |

### Policy document

Keep it declarative and versioned. Sign it on the server (Ed25519) so a tampered local copy is detected; store the public key in the child app.

```json
{
  "schema": 1,
  "policyId": "pol_7Q2",
  "version": 42,
  "childId": "ch_3",
  "timeZone": "Europe/London",
  "dailyLimits": [
    { "category": "games", "minutes": 60, "days": ["mon","tue","wed","thu","fri"] },
    { "category": "games", "minutes": 120, "days": ["sat","sun"] }
  ],
  "downtime": [
    { "start": "20:30", "end": "07:00", "days": ["sun","mon","tue","wed","thu"], "allow": ["phone","messages","education"] },
    { "start": "22:00", "end": "08:00", "days": ["fri","sat"], "allow": ["phone","messages"] }
  ],
  "alwaysAllowed": ["phone", "messages", "maps"],
  "blockedCategories": ["adult", "gambling"],
  "bonusMinutes": [ { "date": "2026-12-01", "category": "games", "minutes": 15, "grantedBy": "parent_1" } ],
  "issuedAt": "2026-12-01T09:12:00Z",
  "expiresAt": "2026-12-15T09:12:00Z"
}
```

Rules:

- **Time zone travels with the policy** but enforcement uses the device's current zone for "what time is it here" — a child flying to New York should get bedtime at 20:30 local, not London time. Make that an explicit option (`"zoneMode": "device" | "fixed"`).
- **Overnight windows** (20:30-07:00) cross midnight; the evaluator must handle "end < start".
- **Expiry** forces the child agent to keep the last policy but report "policy stale" after N days offline, instead of failing open or locking the device forever.
- **Categories** on Android come from `ApplicationInfo.category` (coarse, often `UNDEFINED`) plus your own mapping; on iOS they are Apple's opaque category tokens chosen in the picker. Do not promise identical categories across platforms.

### Pairing

Pair a child device to a family with a short-lived code shown on the parent device and typed or scanned on the child device:

1. Parent app calls `POST /pairings` → server returns `{ code: "K7M-4QX", expiresAt: +10 min }` (random, 8+ chars from an unambiguous alphabet, single use, rate limited per IP and per family).
2. Child app calls `POST /pairings/{code}/claim` with a freshly generated device public key; server binds the device to the family and child profile and returns the current policy.
3. Parent sees "Ana's iPhone wants to join. Approve?" and approves (prevents someone else racing the code).
4. Device authenticates afterwards with a device credential (key pair in Keychain/Keystore, see [[Mobile and macOS Client Hardening]]), not with the parent's password.

The pattern is the same as device approval in [[Server Sync Design for End-to-End Encrypted Apps]]; reuse that note's anti-grinding advice (no 6-digit codes for anything long-lived).

## 4. The evaluator (Kotlin, shared logic)

Not run — check before use. Pure Kotlin, no Android imports, so it runs in JVM unit tests and can be ported to Swift/TypeScript for the parent preview.

```kotlin
package family.policy

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime

enum class Decision { ALLOW, BLOCK_DOWNTIME, BLOCK_LIMIT, BLOCK_CATEGORY }

data class Window(val start: LocalTime, val end: LocalTime, val days: Set<DayOfWeek>, val allow: Set<String>)
data class Limit(val category: String, val minutes: Int, val days: Set<DayOfWeek>)
data class Bonus(val date: LocalDate, val category: String, val minutes: Int)

data class Policy(
    val version: Long,
    val limits: List<Limit>,
    val downtime: List<Window>,
    val alwaysAllowed: Set<String>,
    val blockedCategories: Set<String>,
    val bonuses: List<Bonus>,
)

/** usedMinutesToday: minutes already used today per category, from the usage counter. */
fun evaluate(policy: Policy, now: ZonedDateTime, category: String, usedMinutesToday: Map<String, Int>): Decision {
    if (category in policy.alwaysAllowed) return Decision.ALLOW
    if (category in policy.blockedCategories) return Decision.BLOCK_CATEGORY

    if (policy.downtime.any { inWindow(it, now) && category !in it.allow }) return Decision.BLOCK_DOWNTIME

    val today = now.toLocalDate()
    val limit = policy.limits.firstOrNull { it.category == category && now.dayOfWeek in it.days }
        ?: return Decision.ALLOW
    val bonus = policy.bonuses.filter { it.date == today && it.category == category }.sumOf { it.minutes }
    val used = usedMinutesToday[category] ?: 0
    return if (used >= limit.minutes + bonus) Decision.BLOCK_LIMIT else Decision.ALLOW
}

/** Handles windows that cross midnight: 20:30-07:00 belongs to the day it starts on. */
internal fun inWindow(w: Window, now: ZonedDateTime): Boolean {
    val t = now.toLocalTime()
    return if (w.start <= w.end) {
        now.dayOfWeek in w.days && t >= w.start && t < w.end
    } else {
        val startedToday = now.dayOfWeek in w.days && t >= w.start
        val startedYesterday = now.dayOfWeek.minus(1) in w.days && t < w.end
        startedToday || startedYesterday
    }
}

/** Minutes left today, for the child's countdown UI. Null means no limit applies. */
fun minutesLeft(policy: Policy, now: ZonedDateTime, category: String, used: Map<String, Int>): Int? {
    val limit = policy.limits.firstOrNull { it.category == category && now.dayOfWeek in it.days } ?: return null
    val bonus = policy.bonuses.filter { it.date == now.toLocalDate() && it.category == category }.sumOf { it.minutes }
    return (limit.minutes + bonus - (used[category] ?: 0)).coerceAtLeast(0)
}
```

Tests to write first (JUnit 5, not run): 23:59 Sunday inside a Sunday 20:30-07:00 window; 06:59 Monday inside it (started yesterday); 07:00 Monday outside; Friday window does not leak into Saturday morning when Friday is not in `days`; DST spring-forward night (`Europe/London` 2027-03-28) where 01:30 does not exist; bonus only counts on its date; always-allowed beats downtime.

## 5. Counting usage on Android

Not run — check before use. Reads foreground transitions from `UsageEvents` and sums foreground time per package since local midnight. Needs Usage Access granted by the user.

```kotlin
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import java.time.ZoneId
import java.time.ZonedDateTime

class UsageCounter(private val context: Context) {
    private val usm = context.getSystemService(UsageStatsManager::class.java)

    /** Foreground milliseconds per package from local midnight until now. */
    fun foregroundMsToday(zone: ZoneId = ZoneId.systemDefault()): Map<String, Long> {
        val now = ZonedDateTime.now(zone)
        val start = now.toLocalDate().atStartOfDay(zone).toInstant().toEpochMilli()
        val end = now.toInstant().toEpochMilli()

        val events = usm.queryEvents(start, end)
        val e = UsageEvents.Event()
        val openSince = HashMap<String, Long>()
        val totals = HashMap<String, Long>()

        while (events.hasNextEvent()) {
            events.getNextEvent(e)
            when (e.eventType) {
                UsageEvents.Event.ACTIVITY_RESUMED -> openSince[e.packageName] = e.timeStamp
                UsageEvents.Event.ACTIVITY_PAUSED, UsageEvents.Event.ACTIVITY_STOPPED -> {
                    val s = openSince.remove(e.packageName) ?: continue
                    totals.merge(e.packageName, e.timeStamp - s, Long::plus)
                }
                UsageEvents.Event.DEVICE_SHUTDOWN, UsageEvents.Event.SCREEN_NON_INTERACTIVE -> {
                    for ((pkg, s) in openSince) totals.merge(pkg, e.timeStamp - s, Long::plus)
                    openSince.clear()
                }
            }
        }
        // App still in foreground right now
        for ((pkg, s) in openSince) totals.merge(pkg, end - s, Long::plus)
        return totals
    }
}
```

Known traps: an app resumed before midnight has no RESUMED event in today's window (query from midnight minus a few hours and clip); multi-window and picture-in-picture produce overlapping RESUMED events (count wall time per category, not per package sum, or you double count); some OEMs drop events under battery savers — reconcile with `queryUsageStats(INTERVAL_DAILY, ...)` as a cross-check.

### Manifest essentials

Not run — check before use.

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.PACKAGE_USAGE_STATS"
        xmlns:tools="http://schemas.android.com/tools" tools:ignore="ProtectedPermissions" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application android:label="FamilyTime" android:icon="@mipmap/ic_launcher">
        <!-- Required by Google Play for monitoring apps, in every version code on every track -->
        <meta-data android:name="isMonitoringTool" android:value="child_monitoring" />

        <service
            android:name=".EnforcementService"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Parental screen-time limits chosen by the parent, shown in a persistent notification" />
        </service>
    </application>
</manifest>
```

The foreground-service type for this use case is a judgement call; `specialUse` needs a Play Console justification. Check the current foreground-service type guidance before submitting (**unverified** for parental-control apps).

## 6. Data minimisation and encryption

| Data | Collect? | Retention | Who sees it |
|---|---|---|---|
| Minutes per category per day | Yes | 90 days rolling | Parent; child sees the same numbers |
| Per-app minutes | Optional, off by default for 13+ | 30 days | Parent and child |
| Blocked attempts (category, count) | Yes | 30 days | Parent and child |
| URLs visited | No (domains of blocked attempts at most, aggregated) | — | — |
| Messages, contacts, photos, keystrokes, screenshots | **Never** | — | — |
| Location | Only if parent enables and child is shown an indicator; prefer "check in" on request | Latest point only, or 24 h | Parent; child sees when it was shared |
| Tamper events | Yes | 90 days | Parent; child sees "your parent was told" |

Because the backend holds children's data, consider end-to-end encryption: the family has a key pair, events are sealed to the parents' devices, and the server stores ciphertext plus coarse metadata (time, device ID). The design is the same as [[Server Sync Design for End-to-End Encrypted Apps]] and [[Secure Sharing and Emergency Access]] (sealing to members). Policy documents can stay server-readable (they contain no child activity) and signed.

## 7. Tamper handling without becoming malware

Children will try: changing the clock, force-stopping the app, revoking Usage Access, uninstalling, booting to safe mode, factory reset, using a second device. Respond by detecting and reporting, not by escalating.

| Bypass | Detection | Response |
|---|---|---|
| Clock changed | Compare wall clock with monotonic clock (`SystemClock.elapsedRealtime`) and server time at each sync | Use monotonic time for limits; report "clock changed" |
| Usage Access revoked | `AppOpsManager.unsafeCheckOpNoThrow(OPSTR_GET_USAGE_STATS, ...)` on each tick | Persistent notification changes to "Protection paused: usage access off"; event to parent |
| App force-stopped / uninstalled | Heartbeat missing on the server for > N minutes while device was seen online | Parent push: "Ana's phone has not checked in since 14:02" |
| VPN switched off | `VpnService.onRevoke()` | Event to parent; optional reconnect prompt |
| iOS Screen Time passcode bypass | Out of your control (Apple's system) | Rely on Apple's `denyAppRemoval` restriction in `ManagedSettingsStore.application` |
| Second device | Not detectable | Product copy: "Controls apply to devices you pair" |

Never: request device-admin just to block uninstall on a non-device-owner device (Play treats uninstall-prevention tricks harshly), hide the launcher icon, auto-reinstall, exploit root, or lock the device in a way that blocks emergency calls. Always keep emergency calling and the system dialler outside every block.

## 8. Law and store rules side by side (2026-12)

| Topic | UK | EU | US |
|---|---|---|---|
| Children's data | UK GDPR; ICO **Age Appropriate Design Code** (under-18s): high-privacy defaults, tell the child when monitored, no nudges | GDPR Art. 8 (digital consent age 13-16 by member state); **DSA Art. 28** guidelines (July 2025) on high privacy and safety for minors on platforms | **COPPA**: verifiable parental consent before collecting personal information from under-13s; amended rule effective 2025-06-23, full compliance by **2026-04-22** (separate consent for third-party disclosure, written data-retention policy) |
| Monitoring adults covertly | Offences under the Computer Misuse Act 1990 and interception/stalking law | National computer-misuse, interception and stalking laws; GDPR | Federal Wiretap Act, Computer Fraud and Abuse Act, state stalking and stalkerware laws |
| Platform-level safety laws | Online Safety Act (if you add user-to-user features such as chat) | DSA | State app-store age-verification laws (Texas App Store Accountability Act enjoined by a federal court 2025-12-23; status of others **unverified**) |
| Store | Same as other regions | Same | Same |

Store rules (checked 2026-12-01 unless marked):

- **Google Play:** Stalkerware/Monitoring policy (persistent notification, unique icon, disclosure in listing, `isMonitoringTool`), User Data policy prominent disclosure, Permissions Declaration for sensitive permissions, AccessibilityService and VpnService policies. Families policy if the app also targets children as users.
- **Apple:** Family Controls entitlement; App Review Guidelines on Kids category and MDM-based parental controls (guideline numbers and wording **unverified** for 2026; read the current guidelines before submission). Apple has historically rejected parental apps that used MDM profiles to control consumer devices; the Screen Time API is the supported route.
- **Microsoft Store:** no specific parental-control rule known; general privacy policy and disclosure rules apply.

This is not legal advice. For a commercial product, get a children's-privacy review before launch, and write a data protection impact assessment (DPIA) — the ICO expects one for services likely to be accessed by children.

## 9. Swift: authorization, picker, shields and schedules

Not run — check before use. Minimal pieces for iOS 16+; the monitor extension and the app share settings through an App Group.

```swift
// App target: request authorization on the CHILD's device (a parent approves).
import FamilyControls
import ManagedSettings
import DeviceActivity
import SwiftUI

@MainActor
final class ScreenTimeModel: ObservableObject {
    @Published var selection = FamilyActivitySelection()
    @Published var authorized = false

    func requestAuthorization() async {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .child)
            authorized = AuthorizationCenter.shared.authorizationStatus == .approved
        } catch {
            authorized = false   // Parent declined, or device not in a Family Sharing group
        }
    }

    func saveSelection() throws {
        let data = try JSONEncoder().encode(selection)
        UserDefaults(suiteName: "group.example.familytime")!.set(data, forKey: "limitedApps")
    }

    /// Weekday games limit: 60 minutes of the selected apps, every day 00:00-23:59.
    func startDailyLimit(minutes: Int) throws {
        let schedule = DeviceActivitySchedule(
            intervalStart: DateComponents(hour: 0, minute: 0),
            intervalEnd: DateComponents(hour: 23, minute: 59),
            repeats: true)
        let event = DeviceActivityEvent(
            applications: selection.applicationTokens,
            categories: selection.categoryTokens,
            webDomains: selection.webDomainTokens,
            threshold: DateComponents(minute: minutes))
        try DeviceActivityCenter().startMonitoring(
            DeviceActivityName("daily"),
            during: schedule,
            events: [DeviceActivityEvent.Name("limit"): event])
    }
}

struct PickLimitedAppsView: View {
    @StateObject var model = ScreenTimeModel()
    @State private var showPicker = false
    var body: some View {
        VStack(spacing: 16) {
            Button("Choose apps to limit") { showPicker = true }
                .familyActivityPicker(isPresented: $showPicker, selection: $model.selection)
            Button("Start 60-minute daily limit") {
                try? model.saveSelection()
                try? model.startDailyLimit(minutes: 60)
            }
        }
        .task { await model.requestAuthorization() }
    }
}
```

```swift
// DeviceActivityMonitor extension target: runs even when the app is not running.
import DeviceActivity
import FamilyControls
import ManagedSettings
import Foundation

final class Monitor: DeviceActivityMonitor {
    private let store = ManagedSettingsStore()

    private func limitedSelection() -> FamilyActivitySelection? {
        guard let data = UserDefaults(suiteName: "group.example.familytime")?.data(forKey: "limitedApps") else { return nil }
        return try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
    }

    override func intervalDidStart(for activity: DeviceActivityName) {
        store.clearAllSettings()                       // new day: lift yesterday's shield
    }

    override func eventDidReachThreshold(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
        guard let sel = limitedSelection() else { return }
        store.shield.applications = sel.applicationTokens.isEmpty ? nil : sel.applicationTokens
        store.shield.applicationCategories = .specific(sel.categoryTokens)
        store.shield.webDomains = sel.webDomainTokens.isEmpty ? nil : sel.webDomainTokens
    }

    override func intervalDidEnd(for activity: DeviceActivityName) {
        store.clearAllSettings()
    }
}
```

Points that commonly break: the selection must be shared via App Group (the extension is a separate process); `DeviceActivitySchedule` intervals have a minimum length (reported as 15 minutes; **unverified**); extensions have tight memory limits, so no networking or heavy JSON there; you cannot read which app hit the threshold by name.

## What great looks like

- [ ] The child device shows the app icon, a persistent notice while enforcing, and a "What your parent can see" screen reachable in two taps.
- [ ] Policy evaluation is a pure function with tests for overnight windows, DST, bonuses, always-allowed and time-zone travel.
- [ ] Enforcement keeps working offline with the last signed policy, and reports "stale policy" instead of failing open or locking forever.
- [ ] Emergency calls and the dialler are never blocked; there is no way to lock a child out of calling for help.
- [ ] Collected data matches the minimisation table; no message content, keystrokes, screenshots or full browsing history.
- [ ] Tampering is detected and reported to the parent (and the child is told the parent was told); no anti-uninstall tricks.
- [ ] Store gates are done before beta: Family Controls (Distribution) entitlement approved; `isMonitoringTool` in every Android build; listing discloses monitoring.
- [ ] DPIA written; privacy notice in child-readable language; COPPA verifiable parental consent flow for US under-13 accounts.
- [ ] The marketing site, ads and keywords contain no "spy", "secret", "invisible" or partner-tracking language.
- [ ] Controls loosen with age by default, and a teen-mode summary is visible to the teen.

## Worked example A: mobile bedtime and games limit (Android + iOS family app)

**Goal:** A parent sets "games 60 minutes on school days, 120 at weekends; downtime 20:30-07:00 on school nights" for a 10-year-old with an Android phone, and the same for a sibling with an iPad.

1. **Pairing.** Parent installs the app, creates a family, adds two child profiles. On the Android phone, the parent and child install the app together, choose "This is Maya's phone", type the code `K7M-4QX` shown on the parent's phone, and the parent approves. The Android app walks through Usage Access and notification permission with plain-language screens ("Your parent will see how long you play games each day. They will not see your messages.").
2. **iPad.** The iPad's Apple account is in the parent's Family Sharing group. The child app calls `requestAuthorization(for: .child)`; the parent approves with their Apple account on the iPad prompt. The parent then opens the picker on the iPad (picker tokens are per device and opaque) and chooses the Games category.
3. **Policy.** The parent edits the limit in the parent app. The backend issues policy v42 signed with Ed25519. The Android agent verifies and stores it. For iOS, the app maps the policy to `DeviceActivity` schedules: one schedule per downtime window (`20:30` to `07:00`, `repeats: true`) whose `intervalDidStart` applies `shield.applicationCategories = .all(except: alwaysAllowedTokens)` and whose `intervalDidEnd` clears it; plus the daily threshold event from §9 (60 or 120 minutes; switch on weekdays by restarting monitoring at midnight from the schedule callback).
4. **Android enforcement loop.** `EnforcementService` runs while the screen is on, every 5 seconds: read the foreground package (latest RESUMED event), map it to a category, call `evaluate(...)`. On `BLOCK_LIMIT` it shows a full-screen "Games time is used up for today. Ask for more time?" activity with a button that sends a request to the parent. On `BLOCK_DOWNTIME` the screen says "It's downtime until 07:00" and lists the allowed apps (phone, messages, education). The persistent notification reads "FamilyTime: games 12 min left today".
5. **Request more time.** The child taps "Ask for 15 more minutes". The parent gets a push; tapping Approve appends a `bonusMinutes` entry and issues v43. The child's countdown updates within a sync cycle (push-triggered sync).
6. **Tamper.** Maya revokes Usage Access. On the next tick the app notices, changes the notification to "Protection paused", and posts a `usage_access_revoked` event. The parent sees "Maya's phone: limits paused at 18:41 (usage access turned off)". There is no lock-out; the family talks about it.
7. **Data shown.** Parent sees: per-day minutes per category for 7 days, blocked-attempt counts, last check-in. The child's "What is shared" screen shows exactly the same numbers.
8. **Tests.** Evaluator unit tests (JVM), usage-counter tests with recorded `UsageEvents` sequences, an instrumented test that revoking the AppOp flips the notification text, and a manual QA charter on a real iPad for Screen Time shields (shields cannot be exercised in the simulator reliably; **unverified**).

## Worked example B: family PC session timer (Windows desktop tool, C#)

**Goal:** Two children share a Windows 11 Home PC with standard accounts. Each gets 2 hours per day, warnings at 10 and 2 minutes, logout at zero, nothing between 21:00 and 07:00. Parent account is the only administrator.

Design: a Windows service running as LocalSystem tracks interactive session time per user via session-change notifications, shows warnings through a small per-user tray helper (services cannot show UI in user sessions), and logs off with `WTSLogoffSession`. State is stored in `%ProgramData%\FamilyTimer\state.json` with an ACL that only SYSTEM and Administrators can write.

Not run — check before use. .NET 10 worker service (`Microsoft.Extensions.Hosting.WindowsServices`).

```csharp
using System.Runtime.InteropServices;
using System.Text.Json;
using Microsoft.Extensions.Hosting;

public sealed record ChildRule(string UserName, int DailyMinutes, TimeOnly BlockFrom, TimeOnly BlockUntil);

public sealed class SessionTimer(TimeProvider clock) : BackgroundService
{
    private static readonly string StatePath =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "FamilyTimer", "state.json");

    private readonly Dictionary<string, ChildRule> _rules = new(StringComparer.OrdinalIgnoreCase)
    {
        ["maya"] = new("maya", 120, new TimeOnly(21, 0), new TimeOnly(7, 0)),
        ["leo"]  = new("leo", 120, new TimeOnly(21, 0), new TimeOnly(7, 0)),
    };

    private Dictionary<string, int> _usedSeconds = new(StringComparer.OrdinalIgnoreCase);
    private DateOnly _day;

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        Load();
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30), clock);
        while (await timer.WaitForNextTickAsync(stop))
        {
            var now = clock.GetLocalNow();
            var today = DateOnly.FromDateTime(now.DateTime);
            if (today != _day) { _day = today; _usedSeconds.Clear(); }

            foreach (var (sessionId, user) in ActiveSessions())
            {
                if (!_rules.TryGetValue(user, out var rule)) continue;   // parents and unknown users untouched

                _usedSeconds[user] = _usedSeconds.GetValueOrDefault(user) + 30;
                var left = rule.DailyMinutes * 60 - _usedSeconds[user];
                var t = TimeOnly.FromDateTime(now.DateTime);
                bool blockedNow = InWindow(t, rule.BlockFrom, rule.BlockUntil);

                if (blockedNow || left <= 0)
                    WTSLogoffSession(IntPtr.Zero, sessionId, bWait: false);
                else if (left is <= 600 and > 570 or <= 120 and > 90)
                    NotifyHelper(sessionId, $"{left / 60} minutes left today");
            }
            Save();
        }
    }

    internal static bool InWindow(TimeOnly t, TimeOnly from, TimeOnly until) =>
        from <= until ? t >= from && t < until : t >= from || t < until;

    private void Load()
    {
        try
        {
            var s = JsonSerializer.Deserialize<State>(File.ReadAllText(StatePath));
            if (s is not null) { _day = s.Day; _usedSeconds = new(s.Used, StringComparer.OrdinalIgnoreCase); }
        }
        catch (FileNotFoundException) { _day = DateOnly.FromDateTime(clock.GetLocalNow().DateTime); }
    }

    private void Save()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(StatePath)!);
        var tmp = StatePath + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(new State(_day, _usedSeconds)));
        File.Move(tmp, StatePath, overwrite: true);      // atomic replace on NTFS
    }

    private sealed record State(DateOnly Day, Dictionary<string, int> Used);

    // Named pipe to the per-user tray helper; omitted for brevity.
    private static void NotifyHelper(int sessionId, string message) { }

    private static IEnumerable<(int SessionId, string User)> ActiveSessions()
    {
        if (!WTSEnumerateSessions(IntPtr.Zero, 0, 1, out var buffer, out var count)) yield break;
        try
        {
            int size = Marshal.SizeOf<WTS_SESSION_INFO>();
            for (int i = 0; i < count; i++)
            {
                var info = Marshal.PtrToStructure<WTS_SESSION_INFO>(buffer + i * size);
                if (info.State != 0 /* WTSActive */) continue;
                if (!WTSQuerySessionInformation(IntPtr.Zero, info.SessionId, 5 /* WTSUserName */, out var p, out _)) continue;
                var user = Marshal.PtrToStringUni(p) ?? "";
                WTSFreeMemory(p);
                if (user.Length > 0) yield return (info.SessionId, user);
            }
        }
        finally { WTSFreeMemory(buffer); }
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct WTS_SESSION_INFO { public int SessionId; public string pWinStationName; public int State; }

    [DllImport("wtsapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool WTSEnumerateSessions(IntPtr server, int reserved, int version, out IntPtr info, out int count);
    [DllImport("wtsapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool WTSQuerySessionInformation(IntPtr server, int sessionId, int infoClass, out IntPtr buffer, out int bytes);
    [DllImport("wtsapi32.dll")] private static extern void WTSFreeMemory(IntPtr memory);
    [DllImport("wtsapi32.dll", SetLastError = true)]
    private static extern bool WTSLogoffSession(IntPtr server, int sessionId, bool bWait);
}
```

Hardening notes for this example: the child cannot stop a LocalSystem service from a standard account; the state file ACL must deny writes to Users (set it in the installer with `icacls`); clock tampering needs admin rights on a standard account, so it is not a concern here; unsaved work is lost on forced logoff, so the 10- and 2-minute warnings matter. Unit tests use `FakeTimeProvider` (see [[Unit Testing in .NET]]) to step through 21:00 and midnight.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Suggesting the app hide its icon or run "silently" | Stalkerware by Play's definition; also unlawful for adults | Visible icon, persistent notification, "what is shared" screen |
| Reading notifications or messages "to detect bullying" | Collects other people's content without consent; Play user-data violations; huge breach risk | Teach safety in-app, offer reporting tools, keep content on device |
| Expecting iOS to give app names or URLs from `FamilyActivitySelection` | Tokens are opaque by design | Store the selection, use Apple's report extension for display |
| Using `AccessibilityService` as the default blocker on Android | Restricted by Play policy; frequent rejection | Usage stats + foreground overlay; device-owner mode for dedicated devices |
| Blocking the dialler during downtime | Child cannot call for help | Always allow phone/emergency |
| Using server time only, failing closed when offline | Locks children out on a plane or when the server is down | Last signed policy, monotonic time, stale-policy report |
| Treating a 16-year-old like a 7-year-old | Disproportionate, breaks trust, conflicts with Children's Code | Age-based defaults that loosen |
| Device-admin tricks to block uninstall | Policy violation and malware-like behaviour | Detect removal via missing heartbeat; tell the parent |
| One giant "monitoring" consent screen | Not informed consent | Separate, specific disclosures per data type |

## FAQ

**Can a third-party app block apps on Android like Family Link does?** Not with a public, policy-safe API on a normal consumer device. Family Link uses Google's privileged integration. Third parties use overlays or device-owner mode.

**Can the parent see the child's iPhone usage on an Android phone?** Not per-app detail from the Screen Time API, because the report extension cannot export data. You can show what your own app knows (schedules, requests, tamper events, check-ins).

**Should we use MDM on iOS?** Not for consumer parental control; Apple's supported route is the Screen Time API. MDM is for supervised school or corporate devices.

**Do we need COPPA consent if only parents create accounts?** If the child's device sends personal information (device identifiers, usage, location) to your servers and the child is under 13 in the US, treat it as collection from a child and get verifiable parental consent from the parent at setup.

**Can we sell this as an "employee monitoring" app too?** Ship a separate product with `enterprise_management`, separate listing and different defaults. Mixing audiences confuses consent and store review.

**What about web filtering with HTTPS?** DNS-level filtering sees domains only and is the honest, low-risk approach. Do not install a root certificate to inspect children's HTTPS traffic; it breaks security for every app on the device.

## Pitfalls

- **Entitlement wait kills the launch.** Request Family Controls (Distribution) the day the project starts.
- **Double-counted time** from split-screen or PiP. Count wall-clock time per category, not per-package sums.
- **DST nights.** A 20:30-07:00 window is 9.5 or 11.5 hours on change nights; use `ZonedDateTime`, not fixed offsets.
- **Battery optimisation kills the service** on some Android OEMs. Ask the parent to exempt the app, explain why, and report gaps as "no data" rather than "0 minutes".
- **Over-collection by analytics SDKs.** A third-party analytics or ads SDK in a children's monitoring app is a COPPA and Children's Code problem. Use first-party, aggregate events only.
- **Lock-outs from bugs.** A policy bug that blocks everything at 3 am generates angry parents. Every block screen needs "Parent override" (parent PIN or approval from the parent device).
- **Marketing copy.** App store reviewers and regulators read your website and ads; "monitor anyone" anywhere sinks the app.

## Unverified / changes fast

- Exact current Apple App Review guideline numbers and text for parental-control and MDM apps; Screen Time API availability and limits on macOS; minimum `DeviceActivitySchedule` length; which data may leave `DeviceActivityReport`.
- Family Controls (Distribution) approval times and team-wide scoping (developer-forum reports, 2026).
- Google Play AccessibilityService policy wording for parental-control apps; best foreground-service type for enforcement services.
- Status of US state app-store age-verification laws other than Texas.
- Kotlin, Swift and C# code in this note was not compiled or run.

## Real-world references

- Apple's own Screen Time and Google Family Link are the products parents compare you to; Microsoft Family Safety on Windows and Xbox.
- Open-source references and licences: see [[Reference Repos - Security and Password Apps]] for privacy-tool repos; check licences before copying.
- Incidents: commercial stalkerware vendors have repeatedly leaked victims' data (photos, messages) from badly secured backends; the lesson for a legitimate app is to never collect that data in the first place. See [[Security Mistakes, Incidents and Threat Model]].

## Sources

- Google Play Console Help, "Stalkerware" section of the Malware policy (persistent notification, unique icon, listing disclosure, no spouse tracking), checked 2026-12-01: https://support.google.com/googleplay/android-developer/answer/9888380
- Google Play Console Help, `isMonitoringTool` declaration and values, checked 2026-12-01: https://support.google.com/googleplay/android-developer/answer/12955211
- Apple Developer Forums threads on the Family Controls (Distribution) entitlement (approval times, team-wide scoping, per-extension provisioning), 2026, checked 2026-12-01: https://developer.apple.com/forums/tags/family-controls
- Apple developer documentation for FamilyControls, ManagedSettings and DeviceActivity (API names from documentation as known; not re-fetched 2026-12-01).
- ICO Age Appropriate Design Code (parental controls standard) and COPPA amended rule dates as recorded in [[Dark Patterns and the Law - Regulation Tracker]].

## Related

- [[Designing for Children and Teens - Developmental Psychology]] · [[Dark Patterns and the Law - Regulation Tracker]] · [[GDPR and Data Protection for Small Apps]]
- [[DNS Tracker and Ad Blocker Build Guide]] (web filtering engine) · [[Mobile and macOS Client Hardening]] (device keys)
- [[Server Sync Design for End-to-End Encrypted Apps]] (pairing, device approval) · [[Secure Sharing and Emergency Access]] (sealing events to parents)
- [[Security Mistakes, Incidents and Threat Model]] · [[Accessibility and UX of Security Apps]] · [[Selling a Security App]] (store rules)
- [[Security Apps MOC]]
