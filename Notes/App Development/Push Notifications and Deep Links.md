---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, push, deep-links, notifications]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "End-to-end push notifications (APNs, FCM HTTP v1, Expo push service) and deep links (Universal Links, Android App Links, custom schemes, deferred links after Firebase Dynamic Links shut down) with server and client code."
use-when: ["sending push notifications from your own server", "setting up Expo push with FCM v1 credentials", "making https links open the app on iOS and Android", "routing a notification tap to the right screen", "replacing Firebase Dynamic Links"]
stack: [expo, react-native, apns, fcm, ios, android, typescript]
level: intermediate
verified: 2026-11-27
---

# Push Notifications and Deep Links

> [!summary] TL;DR
> - **Expo apps:** use `expo-notifications` + the **Expo push service**. Upload an **FCM v1 service-account key** (not the old server key) and an APNs key to EAS. One HTTPS call sends to both platforms.
> - **Own pipeline:** APNs over HTTP/2 with a token-based `.p8` key, and FCM **HTTP v1** (`/v1/projects/{id}/messages:send`) with an OAuth service account. The FCM legacy API was shut down in 2024.
> - **Permission:** required on iOS and on Android 13+ (`POST_NOTIFICATIONS`). Ask after a value moment, with your own primer screen first (see [[Retention Onboarding and Push]]).
> - **Deep links:** prefer **Universal Links** (iOS, `apple-app-site-association`) and **Android App Links** (`assetlinks.json`, `autoVerify`) over custom schemes. Expo Router maps URL paths to routes automatically.
> - **Firebase Dynamic Links shut down on 2025-08-25.** Use native links for routing; for *deferred* links (install, then land on content) use Branch, AppsFlyer, Adjust, Airbridge, or a simple "claim code" flow.
> - **Every push or link is untrusted input.** Validate the route and parameters before navigating or acting.

## Use this note when
- You are adding reminders, alerts or re-engagement messages to a mobile app.
- You want links in emails, QR codes or a website to open the right screen in the app.
- **Read instead:** [[Retention Onboarding and Push]] for *when and what* to send and priming UX; [[Notifications Settings Logging and System Integration]] for Windows desktop toasts; [[Cross-platform Companion Apps]] for desktop-to-phone pairing.

## How push works

```mermaid
sequenceDiagram
    participant App
    participant OS as iOS / Android
    participant S as Your server
    participant X as Expo push service (optional)
    participant P as APNs / FCM
    App->>OS: request permission
    OS-->>App: granted
    App->>OS: register
    OS-->>App: device token (APNs) / registration token (FCM)
    App->>S: save token (+ user id, platform, app version)
    S->>X: send {to, title, body, data}
    X->>P: forward per platform
    P->>OS: deliver
    OS-->>App: show, or wake app (data message)
    App->>App: on tap: validate data.url, navigate
```

| Piece | iOS | Android |
|---|---|---|
| Provider | APNs | FCM (Firebase Cloud Messaging) |
| Credentials | APNs auth key `.p8` (Key ID + Team ID), works for all your apps | Firebase project + service-account JSON |
| Permission | Always (alert, sound, badge). **Provisional** authorisation delivers quietly to Notification Centre without a prompt | Android 13+ runtime permission `POST_NOTIFICATIONS`; earlier versions on by default |
| Categories | Notification categories + interruption levels (`passive`, `active`, `time-sensitive`, `critical` with entitlement) | **Notification channels** (Android 8+); user can mute each |
| Payload limit | 4 KB | 4 KB data |
| Silent/background | `content-available: 1`, throttled by the OS | Data-only message, subject to Doze and app standby |
| Rich media | Notification Service Extension | `BigPictureStyle` etc. |

## Expo setup (recommended for Expo apps)

1. `npx expo install expo-notifications expo-device expo-constants`.
2. Add the config plugin in `app.config.ts` (icon, colour, default channel). Development build required for full behaviour.
3. **Android credentials:** create a Firebase project, add the Android app (same package name), download `google-services.json`, set `android.googleServicesFile`. In Firebase → Project settings → Service accounts, generate a key and upload it with `eas credentials` (Android → FCM V1 service account key). Expo's docs (updated 2026-07-28) describe this flow.
4. **iOS credentials:** `eas credentials` creates or uploads an APNs key and enables the Push Notifications capability.
5. Get the Expo push token with `getExpoPushTokenAsync({ projectId })` and send it to your server.

Not run — check before use. (API shape from the Expo docs; check `expo-notifications` for your SDK.)
```tsx
// src/lib/push.ts
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

// How to show notifications that arrive while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
  }),
});

export async function setupChannels() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("reminders", {
    name: "Reminders you set", importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Notifications.setNotificationChannelAsync("events", {
    name: "Game events you follow", importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function registerForPush(saveToken: (t: string) => Promise<void>) {
  if (!Device.isDevice) return null;                          // simulators can't get real tokens on all setups
  await setupChannels();                                      // Android 13: create a channel before asking
  const { status } = await Notifications.getPermissionsAsync();
  const final = status === "granted" ? status : (await Notifications.requestPermissionsAsync()).status;
  if (final !== "granted") return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await saveToken(token);                                     // e.g. "ExponentPushToken[xxxx]"
  return token;
}
```

### Sending from your server (Expo push API)

Not run — check before use.
```ts
// server/push.ts  (Node 20+, uses global fetch)
type ExpoMessage = {
  to: string; title?: string; body?: string; data?: Record<string, string>;
  channelId?: string; sound?: "default" | null; ttl?: number;
};

export async function sendExpoPush(messages: ExpoMessage[]) {
  const chunks: ExpoMessage[][] = [];
  for (let i = 0; i < messages.length; i += 100) chunks.push(messages.slice(i, i + 100)); // 100 per request
  const tickets: any[] = [];
  for (const chunk of chunks) {
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}`,  // only if "enhanced push security" is on
      },
      body: JSON.stringify(chunk),
    });
    const json = await res.json();
    tickets.push(...json.data);
  }
  return tickets; // each: { status: "ok", id } or { status: "error", details: { error: "DeviceNotRegistered" } }
}

// Later (e.g. 15 min), fetch receipts and delete tokens that report DeviceNotRegistered.
export async function checkReceipts(ids: string[]) {
  const res = await fetch("https://exp.host/--/api/v2/push/getReceipts", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }),
  });
  return (await res.json()).data as Record<string, { status: string; details?: { error?: string } }>;
}
```

The official `expo-server-sdk` package wraps chunking, retries and receipts if you prefer a library.

## Without Expo: APNs and FCM directly

**APNs (token-based auth):**
- Endpoint `https://api.push.apple.com/3/device/<deviceToken>` (sandbox: `api.sandbox.push.apple.com`), HTTP/2 only.
- Headers: `authorization: bearer <JWT signed ES256 with the .p8 key>`, `apns-topic: <bundle id>`, `apns-push-type: alert | background | liveactivity`, `apns-priority: 10` (immediate) or `5`.
- Refresh the JWT at most once every 20 minutes and at least once an hour.
- Body: `{"aps": {"alert": {"title": "...", "body": "..."}, "sound": "default"}, "url": "/raid/42"}`.
- A `410` response means the token is no longer valid: delete it.

**FCM HTTP v1:**
- Endpoint `POST https://fcm.googleapis.com/v1/projects/<project-id>/messages:send` with an OAuth 2 access token from the service account (scope `https://www.googleapis.com/auth/firebase.messaging`). The Firebase Admin SDK (`firebase-admin`, `messaging().send()`) handles this.
- Body: `{"message": {"token": "...", "notification": {"title": "...", "body": "..."}, "data": {"url": "/raid/42"}, "android": {"notification": {"channel_id": "events"}}}}`.
- `UNREGISTERED` / `404` → delete the token.

## Live Activities and widgets (iOS)
- Live Activities show ongoing state (a match timer, a download) on the Lock Screen and Dynamic Island; update them with `apns-push-type: liveactivity` pushes.
- App Review **4.5.3** (2026-06) bans using Live Activities for spam, phishing or unsolicited messages.
- Expo SDK 58 added `expo-widgets` on Android and alpha `expo-app-intents`; Live Activities in Expo apps still need a native target or a config plugin (**unverified** whether an official Expo module exists as of 2026-11).

## Deep links

### Link types

| Type | Example | Opens app when installed? | If not installed | Verified? |
|---|---|---|---|---|
| Custom scheme | `buildpal://raid/42` | Yes | Error / nothing | No: any app can claim the scheme |
| **Universal Link** (iOS) | `https://buildpal.app/raid/42` | Yes | Opens the website | Yes (AASA file on your domain) |
| **Android App Link** | `https://buildpal.app/raid/42` | Yes, without a chooser | Opens the website | Yes (`assetlinks.json`) |
| Deferred deep link | Link → store → install → lands on `/raid/42` | n/a | Store, then content after first launch | Needs a vendor or your own matching |

Use custom schemes only for development and OAuth redirects. Use https links for anything users share.

### iOS: apple-app-site-association

Serve at `https://buildpal.app/.well-known/apple-app-site-association`, `Content-Type: application/json`, no redirects, no `.json` extension:

Not run — check before use.
```json
{
  "applinks": {
    "details": [
      {
        "appIDs": ["ABCDE12345.com.yourname.buildpal"],
        "components": [
          { "/": "/raid/*", "comment": "raid pages" },
          { "/": "/invite/*" },
          { "/": "/account/*", "exclude": true }
        ]
      }
    ]
  },
  "webcredentials": { "apps": ["ABCDE12345.com.yourname.buildpal"] }
}
```

Add the Associated Domains entitlement `applinks:buildpal.app` (in Expo: `ios.associatedDomains: ["applinks:buildpal.app"]`). Apple fetches the file through its CDN, so changes can take a while to apply.

### Android: assetlinks.json

Serve at `https://buildpal.app/.well-known/assetlinks.json`:

Not run — check before use.
```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.yourname.buildpal",
    "sha256_cert_fingerprints": ["AA:BB:CC:...:FF"]
  }
}]
```

Use the **Play App Signing** certificate's SHA-256 (Play Console → App integrity), not only your upload key, or links fail in store builds. In Expo, add `android.intentFilters` with `autoVerify: true`, `scheme: "https"`, `host: "buildpal.app"`, `pathPrefix: "/raid"`.

### Routing in Expo Router

Expo Router turns every file in `app/` into a URL, so `https://buildpal.app/raid/42` opens `app/raid/[id].tsx` once the domains are verified. Set `scheme: "buildpal"` in the app config for the custom scheme.

Routing a notification tap to a screen, with validation:

Not run — check before use.
```tsx
// app/_layout.tsx (fragment)
import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";

const ALLOWED = [/^\/raid\/[A-Za-z0-9_-]{1,40}$/, /^\/settings$/, /^\/paywall$/];

function safeNavigate(url: unknown) {
  if (typeof url !== "string") return;
  if (!ALLOWED.some((r) => r.test(url))) return;   // ignore anything unexpected
  router.push(url as any);
}

export function useNotificationRouting() {
  useEffect(() => {
    // App opened from a killed state by tapping a notification
    const last = Notifications.getLastNotificationResponse();
    if (last) safeNavigate(last.notification.request.content.data?.url);
    // Tapped while running / backgrounded
    const sub = Notifications.addNotificationResponseReceivedListener((r) =>
      safeNavigate(r.notification.request.content.data?.url));
    return () => sub.remove();
  }, []);
}
```

Check whether `getLastNotificationResponse` is sync or async (`getLastNotificationResponseAsync`) in your SDK's docs.

### Deferred deep links after Firebase Dynamic Links

| Option | How | Trade-off |
|---|---|---|
| Branch, AppsFlyer OneLink, Adjust, Airbridge, Singular | SDK + hosted links; match click to install deterministically (login, clipboard on some setups) or probabilistically | Cost, privacy disclosures, one more SDK; matching claims are vendor claims |
| Claim code | Landing page shows a short code; new user types or pastes it after install | Zero SDKs, honest, slightly more friction |
| Account-based | User signs in on the web first; content is waiting in their account in the app | Best for invites into shared data |
| Play Install Referrer (Android only) | `referrer` param on the Play link, read with the Install Referrer API | Android only, reliable |

For a solo dev, start with Universal Links + App Links + a claim code. Add a vendor only when paid acquisition makes attribution worth it.

## Storing tokens on the server

One row per device, not per user. A user with a phone and a tablet has two tokens.

Not run — check before use.

```sql
-- Postgres / Supabase
create table push_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  token        text not null unique,          -- ExponentPushToken[...] or native token
  provider     text not null check (provider in ('expo','apns','fcm')),
  platform     text not null check (platform in ('ios','android')),
  app_version  text,
  categories   text[] not null default '{releases}',  -- what the user opted into
  quiet_start  smallint, quiet_end smallint,  -- local hours, e.g. 22 and 8
  tz           text,                          -- IANA zone, e.g. Europe/London
  last_seen_at timestamptz not null default now(),
  created_at   timestamptz not null default now()
);
alter table push_tokens enable row level security;
create policy "own tokens" on push_tokens for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```

Update `last_seen_at` on every app foreground; delete tokens not seen for ~60–90 days in a nightly job, as well as on error receipts.

## Sending FCM from C# (.NET)

If your backend is ASP.NET Core (natural for a .NET developer), the `FirebaseAdmin` NuGet package handles OAuth for FCM HTTP v1.

Not run — check before use.

```csharp
// dotnet add package FirebaseAdmin
using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Google.Apis.Auth.OAuth2;

FirebaseApp.Create(new AppOptions
{
    // Path from configuration / secret store, never committed to the repo
    Credential = GoogleCredential.FromFile(Environment.GetEnvironmentVariable("FCM_SERVICE_ACCOUNT_PATH"))
});

public static async Task<bool> SendReleaseNoticeAsync(string token, string version)
{
    var msg = new Message
    {
        Token = token,
        Notification = new Notification { Title = "Update ready", Body = $"ClipStack {version} is out." },
        Data = new Dictionary<string, string> { ["url"] = $"/release/{version}" },
        Android = new AndroidConfig { Notification = new AndroidNotification { ChannelId = "releases" } },
    };
    try
    {
        await FirebaseMessaging.DefaultInstance.SendAsync(msg);
        return true;
    }
    catch (FirebaseMessagingException ex) when (ex.MessagingErrorCode == MessagingErrorCode.Unregistered)
    {
        return false; // caller deletes the token
    }
}
```

For iOS from .NET, either send through FCM (add the APNs key to Firebase) or use the Expo push API over plain `HttpClient` if the app is an Expo app.

## Worked example

**Goal:** the phone companion (Expo SDK 58) of an example clipboard-history tray tool, "ClipStack", should (a) get a push when a new desktop version ships, and (b) open straight to that release's notes when tapped or when a link `https://clipstack.example/release/1.4.0` is shared on Discord.

**Step 1 — channel and category.** Android channel `releases` named "New versions of the PC app" (default importance). In the in-app settings screen, a toggle "Tell me about new PC app versions" that writes `categories` on the token row.

**Step 2 — permission at the right moment.** No prompt on first launch. After the first successful pairing, show a primer: "Want a heads-up when the PC app updates? About once a month." → "Yes" triggers `registerForPush` from the code above; "Not now" sets a flag to ask again after 14 days, once.

**Step 3 — route file.** Create `app/release/[version].tsx`. Add `/^\/release\/\d+\.\d+\.\d+$/` to the `ALLOWED` list in `safeNavigate`.

**Step 4 — domain files.** Host `apple-app-site-association` with component `{ "/": "/release/*" }` and `assetlinks.json` with the **Play App Signing** SHA-256. Add `ios.associatedDomains: ["applinks:clipstack.example"]` and an Android intent filter with `autoVerify: true`, `pathPrefix: "/release"`. The same URL works on the website for people without the app.

**Step 5 — send when the release pipeline publishes.** The GitHub Actions release workflow for the desktop app ([[Template - GitHub Actions Release Pipeline for a Windows App]]) calls a small server endpoint after the installer is signed and uploaded:

Not run — check before use.

```ts
// server/release-notify.ts — called once per desktop release
import { sendExpoPush, checkReceipts } from "./push";

export async function notifyRelease(version: string, tokens: { token: string; tz: string }[]) {
  const now = new Date();
  const awake = tokens.filter(({ tz }) => {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz }).format(now));
    return hour >= 9 && hour < 21;                     // simple quiet hours; queue the rest
  });
  const tickets = await sendExpoPush(awake.map(({ token }) => ({
    to: token,
    title: "Update ready",
    body: `ClipStack ${version} is out. Tap for what's new.`,
    data: { url: `/release/${version}` },
    channelId: "releases",
  })));
  return tickets.filter((t) => t.status === "ok").map((t) => t.id); // store ids, check receipts in 15 min
}
```

**Same plumbing, other apps:** a habit tracker sends one user-scheduled reminder per day on a `reminders` channel and deep links to `/today`; an indie game's companion app links `/match/<id>` so friends' shared match links open the right screen. The token table, `safeNavigate` allow-list and quiet-hours check don't change.

**Step 6 — test matrix.**

| Case | Expected |
|---|---|
| App killed, tap notification | Opens to `/release/1.4.0` |
| App in background, tap | Navigates to the release screen |
| App open | Banner shown (handler), no auto-navigation |
| Link tapped in Discord (Android, app installed) | Opens app without a chooser |
| Link tapped in Notes (iOS, app installed) | Opens app |
| Link with `/release/../admin` or `/release/abc` | Ignored by `safeNavigate` |
| User switched the toggle off | No push sent (server checks `categories`) |

## What great looks like (push and links acceptance bar)

- [ ] **Every notification has a destination:** tapping opens the exact screen it mentions, from killed, background and foreground states, with a sensible back stack (back goes to the list, not out of the app).
- [ ] **Every shared https link works three ways:** app installed (opens in app), app not installed (useful web page with store badges), and auth required (link survives sign-in and lands on the content afterwards).
- [ ] **Foreground behaviour is chosen, not default:** an in-app toast or banner for messages related to the current screen, a system banner otherwise (Expo SDK 58 now shows foreground notifications by default unless your handler says otherwise).
- [ ] **Categories map 1:1** to Android channels and to toggles in the in-app settings screen; the server respects them.
- [ ] **Tokens are fresh:** refreshed on every foreground, deleted on sign-out, account deletion and error receipts.
- [ ] **No lock-screen leaks:** sensitive apps send generic text and fetch details after unlock.
- [ ] **Links and payloads are validated** against an allow-list; no action (purchase, delete, send) runs directly from a link.
- [ ] **Tested on store-signed builds** on both platforms (AASA and assetlinks issues only show there).

## Handling links that need sign-in

The most common deep-link bug: a signed-out user taps `https://app.example/invite/abc`, sees the sign-in screen, signs in, and lands on the home tab. The invite is lost.

Not run — check before use.

```tsx
// app/_layout.tsx (fragment) — stash protected deep links until the user is signed in
import { useEffect, useRef } from "react";
import { router, useSegments } from "expo-router";
import { useSession } from "@/auth/useSession";

const PROTECTED = /^\/(invite|n|settings)\//;

export function useAuthGate(initialUrlPath: string | null) {
  const { session, loading } = useSession();
  const segments = useSegments();
  const pending = useRef<string | null>(initialUrlPath);

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === "sign-in";
    if (!session && !inAuth) {
      router.replace("/sign-in");
      return;
    }
    if (session && pending.current && PROTECTED.test(pending.current)) {
      const target = pending.current;
      pending.current = null;
      router.replace(target as any);   // already validated by the allow-list before being stored
    }
  }, [session, loading, segments]);
}
```

Expo Router also supports an `app/+native-intent.tsx` file to rewrite or reject incoming native URLs before routing (for example mapping old link formats to new routes); check the Router docs for its current signature (**unverified**).

## Flutter: push and deep links

Push with `firebase_messaging` (FCM delivers to both platforms when the APNs key is added to Firebase) and routing with `go_router`:

Not run — check before use.

```dart
// lib/push/push_routing.dart
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:go_router/go_router.dart';

final _allowed = [RegExp(r'^/raid/[A-Za-z0-9_-]{1,40}$'), RegExp(r'^/settings$')];

void _safeGo(GoRouter router, Object? url) {
  if (url is! String || !_allowed.any((r) => r.hasMatch(url))) return;
  router.push(url);
}

Future<void> wirePushRouting(GoRouter router) async {
  // App launched from terminated state by tapping a notification
  final initial = await FirebaseMessaging.instance.getInitialMessage();
  if (initial != null) _safeGo(router, initial.data['url']);
  // Tapped while in background
  FirebaseMessaging.onMessageOpenedApp.listen((m) => _safeGo(router, m.data['url']));
  // Token refresh: send to your server
  FirebaseMessaging.instance.onTokenRefresh.listen((t) => api.saveToken(t));
}
```

Deep links: `go_router` handles Universal Links and App Links once the platform files and entitlements/intent filters are in place (Flutter's deep-linking guide; set `FlutterDeepLinkingEnabled` in `Info.plist` and the `flutter_deeplinking_enabled` meta-data on Android, per the Flutter docs as generally known, **unverified** for 3.50). Foreground messages on iOS show only if you call `setForegroundNotificationPresentationOptions`; on Android you display them yourself with `flutter_local_notifications`.

## Native SwiftUI and Compose routing

Not run — check before use.

```swift
// SwiftUI: one entry point for Universal Links and custom schemes
@main
struct BuildPalApp: App {
    @State private var path = NavigationPath()
    var body: some Scene {
        WindowGroup {
            NavigationStack(path: $path) {
                HomeView()
                    .navigationDestination(for: Raid.ID.self) { RaidView(id: $0) }
            }
            .onOpenURL { url in
                guard url.host == "buildpal.app" || url.scheme == "buildpal",
                      url.pathComponents.count == 3, url.pathComponents[1] == "raid",
                      url.pathComponents[2].range(of: #"^[A-Za-z0-9_-]{1,40}$"#, options: .regularExpression) != nil
                else { return }
                path.append(Raid.ID(url.pathComponents[2]))
            }
        }
    }
}
```

```kotlin
// Compose Navigation: declare the deep link on the destination (Navigation 2.8+ type-safe style)
@Serializable data class RaidRoute(val id: String)

composable<RaidRoute>(
    deepLinks = listOf(navDeepLink<RaidRoute>(basePath = "https://buildpal.app/raid"))
) { entry -> RaidScreen(entry.toRoute<RaidRoute>().id) }
// Manifest: <intent-filter android:autoVerify="true"> with https, host buildpal.app, pathPrefix /raid
```

Navigation 3 handles deep links in app code (parse the intent, push onto your back stack) rather than with `navDeepLink` (general knowledge; see the Navigation 3 recipes repo).

## Rich and actionable notifications

| Feature | iOS | Android | Use for |
|---|---|---|---|
| Image / media | Notification Service Extension downloads the attachment (`mutable-content: 1`) | `BigPictureStyle` | Match result card, product image |
| Action buttons | `UNNotificationCategory` with actions; Expo `setNotificationCategoryAsync` | Notification actions | "Snooze 10 min", "Mark done" |
| Reply inline | Text input action | `RemoteInput` | Chat apps |
| Grouping | `thread-id`, summary argument | Group key + summary notification | Many similar notifications |
| Time-sensitive | Interruption level `time-sensitive` (capability required) | High-importance channel | Truly urgent: "Your ride is here" |
| Ongoing progress | Live Activities (push-to-start from iOS 17.2, general knowledge) | Ongoing notification with progress; Android 16 progress-style live updates (**unverified** API) | Deliveries, long uploads, desktop jobs |

Actions that change data must authenticate: on tap, the app (or a background handler) calls your API with the user's session, never a token embedded in the payload.

## Web push (for the web side of a product)

Web Push (VAPID + service worker) works in Chromium, Firefox and Safari; on iOS/iPadOS it works only for a web app added to the Home Screen (since iOS 16.4, general knowledge). Use it for the web dashboard of a product, not as a substitute for native push in a mobile app. See [[Web Apps and PWAs Build Guide]].

## Second worked example — invites into a shared workspace (web/SaaS with a mobile app)

**Product:** an example team-checklist SaaS with a Next.js web app and an Expo app. An owner invites a teammate by email; the teammate may or may not have the app or an account.

1. **One link format:** `https://checklists.example/invite/<token>` where `<token>` is a random 128-bit value stored hashed on the server, single-use, expiring in 7 days.
2. **Web fallback page** at that path: shows the workspace name, "Open in app" and store badges, and a web sign-up so desktop users can join without the app.
3. **App installed:** Universal Link / App Link opens `app/invite/[token].tsx`. If signed out, `useAuthGate` stashes the path, sends to sign-in, then returns to the invite screen.
4. **App not installed:** the user installs from the badge. Deferred deep linking is optional: because the invite is tied to the **email address**, after sign-up with that email the app calls `GET /api/invites/pending` and shows "You've been invited to Design Team — Join?" (the account-based option from the table above, no attribution SDK needed).
5. **Accept:** `POST /api/invites/<token>/accept` with the session; the server checks the email matches, membership is created, the token is burned.
6. **Push to the owner:** "Sam joined Design Team" on the `team_activity` channel, deep-linking to `/workspace/<id>/members`.
7. **Abuse limits:** rate-limit invite creation per workspace; never reveal whether an email has an account in error messages.

## Common AI mistakes with push and deep links

| Mistake | Fix |
|---|---|
| Uploads the legacy FCM server key or uses `fcm.googleapis.com/fcm/send` | FCM HTTP v1 with a service account |
| Uses `apns-push-type: alert` for silent pushes | `background` with `content-available: 1`, priority 5 |
| Navigates on notification **receipt** rather than **tap** | Navigate only on the response (tap) listener |
| Forgets the killed-app case (`getLastNotificationResponse` / `getInitialMessage`) | Handle cold start explicitly |
| Serves AASA from Next.js `public/` with a `.json` extension or behind a redirect | Exact path, JSON content type, no redirect |
| Uses the upload-key SHA-256 in assetlinks | Play App Signing certificate fingerprint |
| Puts an auth token or one-tap "delete" action in the payload | Payload carries an ID only; the app authenticates |
| Leaves the Expo SDK 58 default (foreground banners) and also shows an in-app toast | Decide per category in `setNotificationHandler` |

## Pitfalls
- **Uploading the legacy FCM server key.** Legacy FCM is gone; Android pushes silently fail without an FCM v1 service-account key in EAS.
- **Asking for permission on first launch.** You burn the one iOS prompt. Prime first.
- **No Android channel before asking on Android 13+.** The prompt may not appear until a channel exists.
- **Keeping dead tokens.** Delete tokens on `DeviceNotRegistered`, `410` or `UNREGISTERED`, on sign-out and on account deletion.
- **Trusting `data.url`.** A spoofed or old payload could open an admin screen or trigger an action. Allow-list routes; never perform purchases, deletes or sends straight from a link.
- **AASA served with a redirect or wrong content type.** Universal Links silently fall back to Safari.
- **Wrong SHA-256 in assetlinks.** Works in debug, breaks in the Play build.
- **Sending marketing via "time-sensitive" interruption level.** Users disable notifications entirely; Apple may reject.
- **Expecting silent pushes to run reliably.** iOS throttles background pushes; sync on foreground instead (see [[Offline-first and Sync]]).
- **Personal data in the payload.** It shows on the lock screen. Send "You have a new message", not the message.

## Checklist
- [ ] APNs key and FCM v1 service-account key in EAS (or your server's secret store).
- [ ] Tokens stored per device with user ID, platform, app version, last seen; deleted on sign-out.
- [ ] Primer screen before the system prompt; in-app notification settings screen with categories.
- [ ] Android channels named in plain language.
- [ ] Receipts checked; dead tokens pruned.
- [ ] Frequency cap and quiet hours on the server.
- [ ] AASA and assetlinks served over https, no redirects, correct IDs and fingerprints.
- [ ] Every link and notification route validated against an allow-list.
- [ ] Links tested from Notes/Messages (iOS) and from Gmail/Chrome (Android) on store builds.

## Quick reference

| Task | Command / API |
|---|---|
| Install | `npx expo install expo-notifications expo-device expo-constants` |
| Credentials | `eas credentials` |
| Expo push token | `Notifications.getExpoPushTokenAsync({ projectId })` |
| Native device token | `Notifications.getDevicePushTokenAsync()` |
| Send (Expo) | `POST https://exp.host/--/api/v2/push/send` (max 100 per request) |
| Receipts | `POST https://exp.host/--/api/v2/push/getReceipts` |
| Send (FCM v1) | `POST https://fcm.googleapis.com/v1/projects/{id}/messages:send` |
| Send (APNs) | `POST https://api.push.apple.com/3/device/{token}` (HTTP/2) |
| Test a Universal Link | Paste the link in Notes, long-press → "Open in app" |
| Test an App Link | `adb shell pm get-app-links com.yourname.buildpal` |
| Re-verify App Links (Android 12+) | `adb shell pm verify-app-links --re-verify com.yourname.buildpal` |
| Open a link from the shell (Android) | `adb shell am start -a android.intent.action.VIEW -d "https://buildpal.app/raid/42"` |
| Open a link in the iOS simulator | `xcrun simctl openurl booted "https://buildpal.app/raid/42"` |

## FAQ

**Do I need Firebase for push in an Expo app?**
For Android, yes: FCM delivers the messages, so you need a Firebase project and an FCM v1 service-account key in EAS. You don't need any other Firebase product.

**Why do pushes work in development but not in the store build?**
Usually the wrong APNs environment (sandbox vs production), a missing FCM v1 key on the production profile, or tokens saved from a dev build being used with production credentials. Re-register on the store build.

**Can I send a push from the desktop app directly to the phone?**
Not without your own server holding the push credentials; never put APNs or FCM keys in a shipped desktop app. On the same LAN, the companion connection in [[Cross-platform Companion Apps]] is simpler.

**Do silent pushes reliably wake my app to sync?**
No. iOS throttles them and Android Doze delays them. Sync on foreground and treat silent push as a hint.

**What replaced Firebase Dynamic Links?**
Universal Links and App Links for routing, plus a vendor (Branch, AppsFlyer, Adjust) or a claim-code flow for deferred links. Dynamic Links shut down on 2025-08-25.

**How many notifications is too many?**
There's no fixed rule; for a utility, a few per month that the user opted into. Track opt-out and uninstall after sends; see [[Retention Onboarding and Push]].

**Is a custom URL scheme safe for OAuth redirects?**
It works but any app can claim the scheme, so use PKCE, and prefer https redirects (Universal/App Links) where the provider allows. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].

**Do I need a privacy disclosure for push tokens?**
Yes: tokens are device identifiers linked to a user. Declare them in Apple's privacy label and Google's Data safety form, and delete them on account deletion.

**Why do foreground notifications suddenly show as banners after upgrading to Expo SDK 58?**
SDK 58 changed `expo-notifications` so foreground notifications show by default unless a handler says otherwise. Set `setNotificationHandler` deliberately.

**How do I keep a deep link when the user has to sign in first?**
Store the validated path before redirecting to sign-in and replay it after the session appears (code above). Never drop it silently.

**Should a deep link ever perform an action directly?**
No. It should open a screen that shows what will happen with a confirm button. Links are shareable and can be forged.

**Flutter: do I need both `firebase_messaging` and `flutter_local_notifications`?**
Usually yes: FCM delivers, and the local-notifications plugin displays foreground messages on Android and creates channels.

## Unverified / changes fast
- Exact `setNotificationHandler` field names (`shouldShowBanner` / `shouldShowList` replaced `shouldShowAlert` in recent SDKs, from memory) and whether `getLastNotificationResponse` is sync in SDK 58.
- Expo push service rate limits (historically about 600 notifications per second per project).
- Whether an official Expo Live Activities module exists in SDK 58.
- Deferred-link matching accuracy claims from vendors.
- APNs JWT refresh window (from Apple's docs as remembered: no more than once per 20 minutes).
- `FirebaseAdmin` .NET `MessagingErrorCode.Unregistered` name and current package version.
- Token-cleanup window of 60–90 days is a rule of thumb, not a platform requirement.
- Expo Router `+native-intent` signature, Flutter deep-linking flags for 3.50, Compose `navDeepLink` type-safe API, Live Activity push-to-start version and Android 16 progress notifications are general knowledge (not re-checked 2026-12-01).
- SDK 58 foreground-notification default change is from the SDK 58 changelog (checked 2026-12-01).

## Real-world references
- [[Standards, RFCs and Specs Every App Developer Meets]] — HTTP/2, JWT and OAuth specs behind APNs and FCM.
- [[Official Documentation Directory]] — Expo, Apple and Firebase docs.
- [[Platform Policies and Guidelines Directory]] — App Review 4.5.3 and Play notification policies.
- Apple "Sending notification requests to APNs": https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns
- Firebase Cloud Messaging HTTP v1 reference: https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages
- Android App Links verification: https://developer.android.com/training/app-links/verify-android-applinks
- Expo push notifications overview: https://docs.expo.dev/push-notifications/overview/

## Sources
- https://docs.expo.dev/push-notifications/push-notifications-setup/ — current setup, FCM v1 on EAS (checked 2026-11; page modified 2026-07-28)
- https://docs.expo.dev/push-notifications/fcm-credentials/ — service-account key upload (2026-11)
- https://docs.expo.dev/versions/v58.0.0/sdk/notifications/ — SDK 58 reference (2026-11)
- https://expo.dev/blog/expo-adds-support-for-fcm-http-v1-api — FCM v1 migration background (2026-11)
- https://docs.expo.dev/push-notifications/sending-notifications-custom/ — sending via APNs/FCM directly (2026-11)
- https://firebase.google.com/support/dynamic-links-faq — Dynamic Links shut down 2025-08-25 (2026-11)
- https://www.branch.io/resources/blog/life-after-firebase-dynamic-links-three-paths-to-a-better-deep-linking-stack/ — replacement paths (vendor view, 2026-11)
- https://www.appsflyer.com/blog/measurement-analytics/firebase-migration/ — migration (vendor view, 2026-11)
- https://developer.apple.com/documentation/xcode/supporting-associated-domains — AASA (general knowledge, not re-fetched)
- https://developer.android.com/training/app-links — App Links verification (general knowledge, not re-fetched)
- https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/ — 4.5.3 Live Activities rule (2026-11)

- https://expo.dev/changelog/sdk-58.md — foreground notifications shown by default; Router changes (2026-12-01)
- https://docs.flutter.dev/ui/navigation/deep-linking (general knowledge, not re-fetched)
- https://firebase.flutter.dev/docs/messaging/usage (general knowledge, not re-fetched)

## Related
- [[Mobile App Build Walkthrough with Flutter]] · [[Web Apps and PWAs Build Guide]] · [[Full-stack Starter Template for a Solo Dev]]
- [[Retention Onboarding and Push]] · [[Mobile App Build Walkthrough with Expo]] · [[App Security Basics]] · [[Offline-first and Sync]] · [[Cross-platform Companion Apps]] · [[Analytics Crash Reporting and Experiments]] · [[Mobile Companion Apps Build Guide]] · [[Wearables and TV Apps]] · [[App Development MOC]]
- [[Location, Maps and Geofencing in Mobile Apps]] — geofence-triggered notifications · [[Background Work on iOS and Android]] — silent push vs background tasks
- [[In-app Chat and Real-time Messaging in Mobile Apps]] — per-conversation push, collapse and mute · [[Sharing In and Out - Share Sheets, Share Extensions and Android Intents]] — share links, OG previews and invite links
