---
created: 2026-12-01
updated: 2026-12-01
tags: [app-dev, mobile, location, maps, geofencing, gps, privacy]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to add location, maps and geofences to an Expo, Flutter, SwiftUI or Compose app without draining batteries or failing review: picking the lowest location level that works, iOS and Android permission flows, Google Play's background-location declaration, map SDK and tile choices with 2026 pricing, tracking and geofence code, and privacy rules for location data."
use-when: ["adding a map, nearby search or store finder to a mobile app", "tracking a run, walk, ride or delivery route", "triggering something when a user enters or leaves a place (geofence)", "requesting background ('Always') location and getting through Play or App Review", "choosing between Google Maps, Apple MapKit, Mapbox and MapLibre", "storing or sending location data in a privacy-safe way"]
stack: [expo, react-native, flutter, swiftui, jetpack-compose, kotlin, expo-location, mapkit, google-maps, maplibre]
level: intermediate
verified: 2026-12-01
---

# Location, Maps and Geofencing in Mobile Apps

> [!summary] TL;DR
> - **Pick the lowest location level that works**: approximate once → precise once → foreground watch → geofences → background tracking. Each step up costs battery, a scarier permission prompt and more store review. Most "nearby" features need only an approximate fix taken once.
> - **Background location is a store-review event, not a code change.** Google Play needs a declaration form in Play Console, an in-app prominent disclosure with the word "location" and a phrase like "when the app is closed", and a video of 30 seconds or less. iOS needs an "Always" purpose string and the `location` background mode, and App Review checks you really need it.
> - **Expo:** `expo-location` (SDK 58, `~58.0.23`) covers one-shot fixes, foreground watching, background updates through `expo-task-manager`, and geofencing (iOS up to 20 regions, Android up to 100). Background features need a development build, not Expo Go.
> - **Maps:** Apple MapKit is free on iOS. Google's Maps SDK for Android and iOS is **unlimited free** in the Essentials tier (per Google's pricing page, checked 2026-12-01); web maps, geocoding and Places are metered with free monthly caps (10,000 / 5,000 / 1,000 by tier). MapLibre is open source but you need a tile host.
> - **Treat location as sensitive personal data**: round it before it leaves the phone unless precision is the feature, keep raw tracks on device by default, set a retention period, and say all of it in the privacy policy and store labels.

## Use this note when
- You are adding a map screen, a store/venue finder, nearby search, a run or ride tracker, delivery tracking, check-ins, or "remind me when I get home".
- You are about to add `ACCESS_BACKGROUND_LOCATION` or the iOS "Always" permission and want to know what review will ask for.
- You need to choose a map SDK and are worried about the bill.
- **Read instead:**
  - Location-triggered *notifications* and deep links from them → [[Push Notifications and Deep Links]].
  - Generic background scheduling (sync, refresh, uploads) → [[Background Work on iOS and Android]].
  - Offline storage of tracks and sync to a server → [[Offline-first and Sync]].
  - Privacy labels, Data safety and policy wording → [[Shipping to the App Stores]] and [[GDPR and Data Protection for Small Apps]].
  - Map and location features inside a game engine (Unity, Godot) → [[Game Engines & Gamedev MOC]].

## Step 1: choose the location level

| Level | What you get | Permission | Battery | Typical features | Review risk |
|---|---|---|---|---|---|
| 0. No device location | User types a city or postcode, or IP-based region on the server | None | None | Weather by city, shipping estimates, regional pricing | None |
| 1. Approximate, once | ~1–3 km fix | iOS "When In Use" with reduced accuracy; Android `ACCESS_COARSE_LOCATION` | Tiny | "Stores near you", local news, timezone | Low |
| 2. Precise, once | ~5–50 m fix | iOS "When In Use" + full accuracy; Android `ACCESS_FINE_LOCATION` | Small | Drop a pin, tag a photo, check-in | Low |
| 3. Foreground watch | Stream of fixes while the screen is open | Same as level 2 | Medium–high while open | Live map, turn-by-turn while open, "follow me" | Low |
| 4. Geofences / visits | OS wakes the app when entering/leaving a region | iOS "Always"; Android background location | Low (OS-managed) | "Remind me at the gym", arrival check-ins | **High** |
| 5. Background tracking | Continuous fixes with the app closed or screen off | iOS "Always" + `location` background mode; Android background location + foreground service (type `location`) | High | Run/ride trackers, driver apps, family safety | **Highest** |

**Rule of thumb:** a run tracker that only records *while a workout is running* can use level 3 plus a foreground service on Android and the background mode on iOS, started by a user tap. That is easier to justify than "always" access, because it is user-initiated and ends when the workout ends. Google's policy text says foreground-service location may be approved when it "starts from a user-initiated action and ends immediately after that action is complete".

### Decision guide

| If the feature is… | Use | Not |
|---|---|---|
| Show nearby things once when a screen opens | Level 1, `Accuracy.Balanced` or `Low`, `getLastKnownPositionAsync` first | Continuous watch |
| Let a user pick a place | A map with a draggable pin, or place search; device location only to centre the map | Background permission |
| Record a workout the user started | Foreground watch + Android foreground service + iOS background mode, stopped when the workout stops | "Always" permission on first launch |
| Remind at a place | Geofence (level 4), requested **after** the user creates the first reminder | Polling GPS in a background task |
| Share live location with family | Level 5, with a persistent indicator and easy pause | Hidden tracking |
| Region for content or prices | Server-side IP region or user setting | Device GPS |
| A location-based game | Foreground watch while playing; server-side plausibility checks | Background tracking for "passive" rewards unless it is core |

## Permissions per platform

### iOS (Core Location)

| Item | Detail |
|---|---|
| Purpose strings | `NSLocationWhenInUseUsageDescription` (always needed), `NSLocationAlwaysAndWhenInUseUsageDescription` (if you ever ask for Always) |
| Request order | Ask When In Use first. Ask for Always later, at the moment a feature needs it. iOS may show the Always upgrade prompt later rather than immediately ("provisional always") |
| Accuracy | Since iOS 14 users can turn off "Precise Location". Check accuracy authorisation and, if a feature needs precision once, request temporary full accuracy with a purpose key in `NSLocationTemporaryUsageDescriptionDictionary` |
| Background | `UIBackgroundModes` contains `location`. While tracking, set `allowsBackgroundLocationUpdates = true` and show the blue status indicator (`showsBackgroundLocationIndicator`) |
| Modern APIs | `CLLocationUpdate.liveUpdates()` (async sequence) and `CLMonitor` for conditions/geofences, both iOS 17+; `CLBackgroundActivitySession` keeps background updates alive |
| Region limit | 20 monitored regions per app |

### Android

| Item | Detail |
|---|---|
| Foreground | `ACCESS_COARSE_LOCATION` and/or `ACCESS_FINE_LOCATION`. Since Android 12 the user can grant approximate only even if you asked for fine, so request both and handle coarse |
| Background | `ACCESS_BACKGROUND_LOCATION`, requested **separately and after** foreground is granted. On Android 11+ the system sends the user to Settings ("Allow all the time"); you cannot get it from an in-app dialog |
| Foreground service | Tracking with the screen off uses a foreground service with `android:foregroundServiceType="location"` and, on Android 14+, the `FOREGROUND_SERVICE_LOCATION` permission. A persistent notification is required |
| Geofences | Google Play services `GeofencingClient`, up to 100 active geofences per app. Needs background location to fire while the app is closed |
| Killed apps | A terminated app is not restarted for location or geofence events through `expo-location` (per Expo docs). OEM battery savers can kill services; see [[Background Work on iOS and Android]] |

### Google Play background-location policy (checked 2026-12-01)
- Background location must be essential to the app's **core** functionality and give clear user benefit (safety, health/fitness are named). Never for ads or analytics.
- **Declaration form:** Play Console → App content → Sensitive app permissions → Location permissions. One location feature per declaration; approval covers the app.
- **Prominent disclosure** before the runtime prompt, in normal app flow: must include the word "location", a background phrase such as "when the app is closed" or "when the app is not in use", list every feature using it, and describe use and sharing. It must also appear in the store description.
- **Video:** about 30 seconds or less, showing the disclosure, the runtime prompt and the feature working in the background. YouTube links preferred.
- **Likely rejections** (Google lists these as features that can usually use foreground access): nearby friends only when closed, personalising content, region DRM, delivery tracking for *customers*, turn-by-turn unless it runs passively while closed, aggregate traffic maps.
- Google's page also mentions that apps targeting **Android 17+** must meet "location button" requirements for foreground access. Details were not on that page; treat as **unverified** and check the Android 17 behaviour changes before targeting it.

### App Store
- Guideline 5.1.1 (data collection and storage) and 5.1.5 (location services) require that location use is relevant to the features and explained. Background location for features that don't need it is a common rejection.
- Guideline 2.5.4: background modes only for their intended purpose (navigation, fitness tracking and similar for `location`).
- Reviewers often ask for a demo account and instructions to trigger the location feature; put them in review notes ([[Shipping to the App Stores]] has a template).

## Map SDKs and tiles

| Option | Platforms | Cost model (2026-12) | Strengths | Watch-outs |
|---|---|---|---|---|
| **Apple MapKit** (SwiftUI `Map`) | iOS, macOS; MapKit JS on web | Free in apps; MapKit JS has a free daily allowance (**unverified** current figure) | Native look, no key on iOS, Look Around | iOS only in native apps |
| **Google Maps SDK** for Android/iOS | Android, iOS | Maps SDK SKU **unlimited** free (Essentials). Geocoding 10,000 free/month, Dynamic Maps (web) 10,000, Places by tier 10,000/5,000/1,000 | Best POI data, Street View | Key restrictions essential; Places and Routes bills add up; caching limits in the terms |
| **Mapbox** (Maps SDK v11) | Android, iOS, web | Free monthly allowance by MAU, then per-MAU (**unverified** current numbers) | Styling, offline packs, navigation SDK | Proprietary licence since v2; MAU billing |
| **MapLibre Native** | Android, iOS, web (MapLibre GL JS) | Free library (BSD). You pay a tile host or self-host | Open source, vector styles, offline | You need tiles: MapTiler, Stadia Maps, or self-hosted PMTiles (Protomaps) |
| **OpenStreetMap raster tiles** (`tile.openstreetmap.org`) | Any | Free but limited by the OSM tile usage policy | Easy to start | **Not for production apps with real traffic.** Heavy use gets blocked; use a commercial host |

**React Native / Expo bindings:** `react-native-maps` (Apple Maps on iOS by default, Google on Android; works with Expo via config plugin and a dev build), `@rnmapbox/maps`, `@maplibre/maplibre-react-native`. `expo-maps` exists as Expo's own wrapper (SwiftUI `Map` on iOS, Google Maps Compose on Android); check its stability label for SDK 58 before relying on it (**unverified**).

**Flutter bindings:** `google_maps_flutter`, `apple_maps_flutter` (community), `flutter_map` (pure Dart, any raster/vector tiles), `maplibre_gl`.

**Key hygiene:** a Maps API key ships inside the app, so it is public. Restrict it in Google Cloud Console to your Android package + SHA-1 and your iOS bundle ID, and restrict which APIs it may call. Put Places and Geocoding calls behind your own backend when you can, so you can rate-limit and cache what the terms allow. See [[App Security Basics]] for "which keys can ship".

## Code: Expo (SDK 58)

### Install and config

Not run — check before use.
```bash
npx expo install expo-location expo-task-manager react-native-maps
```

Not run — check before use.
```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "Shows shops near you and centres the map on your position.",
          "locationAlwaysAndWhenInUsePermission": "Records your run route while the screen is off, only while a run is active.",
          "isIosBackgroundLocationEnabled": true,
          "isAndroidBackgroundLocationEnabled": false,
          "isAndroidForegroundServiceEnabled": true
        }
      ]
    ],
    "android": {
      "config": { "googleMaps": { "apiKey": "YOUR_ANDROID_MAPS_KEY" } }
    }
  }
}
```

- `isAndroidBackgroundLocationEnabled: false` keeps `ACCESS_BACKGROUND_LOCATION` out of the manifest. A user-started tracker with a foreground service does not need it; adding it triggers the Play declaration.
- Load the Maps key from EAS environment variables in `app.config.ts` rather than committing it (it is still public in the binary, but this keeps it out of git history and lets you rotate per environment).

### A permission hook that asks at the right moment

Not run — check before use.
```tsx
// src/location/useLocationPermission.ts
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';

export type LocState = 'unknown' | 'granted' | 'approximate' | 'denied' | 'blocked';

export function useLocationPermission() {
  const [state, setState] = useState<LocState>('unknown');

  const read = useCallback(async () => {
    const p = await Location.getForegroundPermissionsAsync();
    if (p.granted) {
      // Android 12+ and iOS 14+ can grant approximate only.
      const accuracy = p.android?.accuracy ?? p.ios?.accuracy;
      setState(accuracy === 'coarse' || accuracy === 'reduced' ? 'approximate' : 'granted');
    } else {
      setState(p.canAskAgain ? 'unknown' : 'blocked');
    }
  }, []);

  useEffect(() => { read(); }, [read]);

  const request = useCallback(async () => {
    const p = await Location.requestForegroundPermissionsAsync();
    await read();
    return p.granted;
  }, [read]);

  const openSettings = useCallback(() => Linking.openSettings(), []);

  return { state, request, openSettings, refresh: read };
}
```

Field names for accuracy (`android.accuracy`, `ios.accuracy`) are from memory and **unverified** for SDK 58; check the `LocationPermissionResponse` type.

UX rules for this hook:
- Show your own one-line explainer *before* calling `request()`, tied to the action ("Find shops near me").
- If `blocked`, show a "Turn on in Settings" button that calls `openSettings()`. Never loop prompts.
- If `approximate`, keep working with a wider search radius and a small note, rather than demanding precise.

### One fix, fast

Not run — check before use.
```ts
// src/location/getFix.ts
import * as Location from 'expo-location';

export async function getFix(maxAgeMs = 5 * 60_000) {
  // Cheap: cached OS fix if recent and good enough.
  const last = await Location.getLastKnownPositionAsync({ maxAge: maxAgeMs, requiredAccuracy: 500 });
  if (last) return last.coords;

  // Otherwise ask for a fresh fix with a timeout so the UI never hangs.
  const fresh = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    new Promise<null>((r) => setTimeout(() => r(null), 8_000)),
  ]);
  return fresh ? fresh.coords : null; // null → show "Couldn't get your location" + manual search
}
```

### Foreground watch with filtering

GPS jitters, especially indoors and near tall buildings. Drop fixes that are too inaccurate or too close to the last one.

Not run — check before use.
```ts
// src/location/useWatch.ts
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';

const R = 6_371_000;
export function haversine(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function useWatch(enabled: boolean) {
  const [points, setPoints] = useState<Location.LocationObjectCoords[]>([]);
  const last = useRef<Location.LocationObjectCoords | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let sub: Location.LocationSubscription | undefined;
    (async () => {
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 2_000 },
        ({ coords }) => {
          if ((coords.accuracy ?? 999) > 30) return; // too noisy
          if (last.current && haversine(last.current, coords) < 3) return; // jitter
          last.current = coords;
          setPoints((p) => [...p, coords]);
        },
      );
    })();
    return () => sub?.remove();
  }, [enabled]);

  return points;
}
```

### Background tracking for a user-started session

Task definitions must be at module top level (imported from the app entry), not inside a component, so the OS can run them when it wakes the app.

Not run — check before use.
```ts
// src/location/trackingTask.ts  (import this file from app/_layout.tsx)
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { appendPoints } from '../db/track'; // writes to SQLite; see Offline-first and Sync

export const TRACK_TASK = 'track-session';

TaskManager.defineTask(TRACK_TASK, async ({ data, error }) => {
  if (error) return;
  const { locations } = data as { locations: Location.LocationObject[] };
  const good = locations.filter((l) => (l.coords.accuracy ?? 999) <= 40);
  if (good.length) await appendPoints(good.map((l) => ({
    lat: l.coords.latitude, lon: l.coords.longitude, t: l.timestamp, acc: l.coords.accuracy ?? null,
  })));
});

export async function startTracking() {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) throw new Error('foreground-denied');
  // iOS: the "location" background mode + When In Use is enough for a session the
  // user started while the app was open; the blue indicator shows while it runs.
  await Location.startLocationUpdatesAsync(TRACK_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: 5,
    deferredUpdatesInterval: 10_000, // batch delivery to save battery
    pausesUpdatesAutomatically: false,
    activityType: Location.ActivityType.Fitness,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Run in progress',
      notificationBody: 'Recording your route. Tap to open.',
      killServiceOnDestroy: false,
    },
  });
}

export async function stopTracking() {
  if (await Location.hasStartedLocationUpdatesAsync(TRACK_TASK)) {
    await Location.stopLocationUpdatesAsync(TRACK_TASK);
  }
}
```

Whether iOS keeps a When-In-Use session alive in the background without "Always" depends on starting it while in the foreground with the background mode enabled; that is Apple's documented behaviour for background location sessions, but test it on a device for your SDK version (**unverified** for `expo-location` internals).

### Geofences

Not run — check before use.
```ts
// src/location/geofenceTask.ts
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';

export const FENCE_TASK = 'place-reminders';

TaskManager.defineTask(FENCE_TASK, async ({ data, error }) => {
  if (error) return;
  const { eventType, region } = data as { eventType: Location.GeofencingEventType; region: Location.LocationRegion };
  if (eventType !== Location.GeofencingEventType.Enter) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'You arrived', body: `Reminder for ${region.identifier}`, data: { url: `/reminders/${region.identifier}` } },
    trigger: null,
  });
});

export async function syncFences(reminders: { id: string; lat: number; lon: number }[]) {
  const bg = await Location.requestBackgroundPermissionsAsync(); // after foreground, after an explainer
  if (!bg.granted) return false;
  // iOS allows 20 regions: keep the nearest ones and refresh when the user moves far.
  const regions = reminders.slice(0, 18).map((r) => ({
    identifier: r.id, latitude: r.lat, longitude: r.lon, radius: 150, notifyOnEnter: true, notifyOnExit: false,
  }));
  await Location.startGeofencingAsync(FENCE_TASK, regions);
  return true;
}
```

Geofence rules that save support tickets:
- Radius **100–200 m minimum**. Smaller fences fire late or not at all; Wi-Fi/cell positioning is coarse.
- Expect delays of a minute or more, especially on Android in Doze. Do not promise "the instant you arrive".
- Keep 2 slots spare on iOS for a "you moved far, refresh fences" region around the user.
- Re-register fences after reboot and app update on Android (Play services clears them in some cases; `expo-location` restores registered tasks on app start).

## Code: Flutter

Not run — check before use.
```yaml
# pubspec.yaml (versions: run `flutter pub add` to get current ones)
dependencies:
  geolocator: any
  flutter_map: any
  latlong2: any
```

Not run — check before use.
```dart
// lib/location/location_service.dart
import 'package:geolocator/geolocator.dart';

class LocationService {
  Future<Position?> fixOnce() async {
    if (!await Geolocator.isLocationServiceEnabled()) return null;
    var p = await Geolocator.checkPermission();
    if (p == LocationPermission.denied) p = await Geolocator.requestPermission();
    if (p == LocationPermission.denied || p == LocationPermission.deniedForever) return null;
    final last = await Geolocator.getLastKnownPosition();
    if (last != null && DateTime.now().difference(last.timestamp).inMinutes < 5) return last;
    return Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium, timeLimit: Duration(seconds: 8)),
    );
  }

  Stream<Position> watch() => Geolocator.getPositionStream(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, distanceFilter: 5),
      ).where((p) => p.accuracy <= 30);
}
```

Not run — check before use.
```dart
// lib/map/route_map.dart — flutter_map with a commercial tile host
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

class RouteMap extends StatelessWidget {
  const RouteMap({super.key, required this.points});
  final List<LatLng> points;

  @override
  Widget build(BuildContext context) => FlutterMap(
        options: MapOptions(initialCenter: points.isEmpty ? const LatLng(51.5, -0.12) : points.last, initialZoom: 15),
        children: [
          TileLayer(
            // Use your tile provider's URL and key (MapTiler, Stadia, self-hosted). Not the OSM demo server.
            urlTemplate: 'https://tiles.example.com/{z}/{x}/{y}.png?key={key}',
            additionalOptions: const {'key': String.fromEnvironment('TILE_KEY')},
            userAgentPackageName: 'com.example.app',
          ),
          PolylineLayer(polylines: [Polyline(points: points, strokeWidth: 4, color: Colors.blue)]),
          const RichAttributionWidget(attributions: [TextSourceAttribution('© OpenStreetMap contributors')]),
        ],
      );
}
```

Background tracking in Flutter needs either `geolocator`'s Android foreground-notification settings plus the iOS background mode, or a dedicated plugin (`flutter_background_geolocation` is commercial for Android release builds — check its licence). Geofencing plugins in Flutter are community-maintained; check activity before choosing (**unverified** which is best-maintained in 2026-12).

## Code: native snippets

Not run — check before use.
```swift
// iOS 17+: live updates as an async sequence, with a background session while tracking.
import CoreLocation

@MainActor final class Tracker: ObservableObject {
  @Published var points: [CLLocation] = []
  private var task: Task<Void, Never>?
  private var session: CLBackgroundActivitySession?

  func start() {
    session = CLBackgroundActivitySession()       // keeps updates flowing in background (needs the location background mode)
    task = Task {
      do {
        for try await update in CLLocationUpdate.liveUpdates(.fitness) {
          guard let loc = update.location, loc.horizontalAccuracy > 0, loc.horizontalAccuracy <= 30 else { continue }
          points.append(loc)
        }
      } catch { /* surface to UI */ }
    }
  }

  func stop() { task?.cancel(); session?.invalidate(); session = nil }
}
```

Not run — check before use.
```kotlin
// Android: one geofence with GeofencingClient (Play services). Requires background location to fire when closed.
val fence = Geofence.Builder()
    .setRequestId(reminderId)
    .setCircularRegion(lat, lon, 150f)
    .setExpirationDuration(Geofence.NEVER_EXPIRE)
    .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER)
    .build()

val request = GeofencingRequest.Builder()
    .setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER)
    .addGeofence(fence)
    .build()

val pending = PendingIntent.getBroadcast(
    context, 0, Intent(context, GeofenceReceiver::class.java),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE, // geofence intents must be mutable
)
LocationServices.getGeofencingClient(context).addGeofences(request, pending)
```

## Battery budget

| Setting | Rough cost | Use for |
|---|---|---|
| `Accuracy.Lowest/Low` one-shot | Negligible | Region, nearby lists |
| `Balanced` one-shot | Small | Pin drop, check-in |
| `High` watch, 5 m distance filter, screen on | High (GPS + screen) | Live map while open |
| `BestForNavigation` in background with deferred batches | High, but less than unbatched | Workouts, rides |
| Geofences (OS-managed) | Low | Arrival reminders |
| Significant-change / visits (iOS) | Very low | "Places you've been" diaries |

Practical rules:
- **Stop what you start.** Every watch or background session needs a clear stop: user tap, timeout, or workout end. Leaked sessions are the top cause of "your app drains my battery" reviews.
- Use `distanceInterval`/`distanceFilter` rather than tight time intervals.
- Batch uploads: write points to SQLite and upload every few minutes or at session end, not per fix.
- Pause when the user is still (iOS `pausesUpdatesAutomatically` for some activity types; on Android detect stillness from speed and slow down).

## Geocoding, places and caching

| Service | Free usage (2026-12) | Caching | Notes |
|---|---|---|---|
| Apple `CLGeocoder` / MapKit search | Free, rate-limited per device | Short-term | iOS only; good enough for reverse geocoding a pin |
| Android `Geocoder` | Free, device-dependent | — | Not available on all devices; check `Geocoder.isPresent()` |
| Google Geocoding | 10,000/month free (Essentials), then metered | Terms restrict caching; place IDs may be stored (**verify** current terms) | Server-side call recommended |
| Google Places (New) | 10,000/5,000/1,000 free by SKU tier | Restricted | Field masks control which SKU you pay for: request only the fields you show |
| Nominatim (OSM) public server | Free under a strict usage policy (about 1 request/second, no bulk, identify your app) | Allowed | Not for app-scale traffic; self-host or use a paid OSM-based geocoder |

**Field masks matter.** With Places (New), asking for `rating` or `reviews` can move a request into a pricier SKU. Ask only for the fields the screen shows.

## Privacy and law

Location is personal data everywhere, and *precise* location is treated as sensitive in several regimes.

| Region | What applies | Practical effect |
|---|---|---|
| EU / EEA | GDPR; ePrivacy rules on terminal equipment | Lawful basis (usually contract for the core feature, consent for anything extra), minimisation, retention limits, access/deletion rights |
| UK | UK GDPR + Data Protection Act 2018; PECR | Same shape as EU; ICO guidance on location data |
| US (California) | CCPA/CPRA treat **precise geolocation** (within a 1,850 ft radius) as sensitive personal information | Disclose; honour "limit use of sensitive PI"; no sale/sharing without the right notices |
| US (other states) | Several state privacy laws (e.g. Virginia, Colorado, Connecticut, Texas) need **opt-in consent** for precise geolocation as sensitive data | Treat precise location as opt-in for anything beyond the core feature |
| US (health) | Washington's My Health My Data Act covers location that reveals health care visits | Geofencing around clinics is high-risk; avoid |
| Stores | App Privacy labels ("Precise/Coarse Location"), Play Data safety | Must match what the app and SDKs actually collect |

Engineering defaults that keep you safe:
- **Round before upload** when precision isn't the feature: 2 decimal places ≈ 1.1 km, 3 ≈ 110 m.
- **Keep raw tracks on device**; upload summaries (distance, duration) unless the user turns on cloud backup.
- **Strip GPS EXIF** from photos users share publicly ([[Camera, Photos and Media Uploads in Mobile Apps]]).
- **Audit SDKs**: ad and analytics SDKs that read location count as your collection.
- **Retention:** delete raw points after N days unless saved by the user; document it.
- **Spoofing is easy** (mock location apps, jailbreak tools). Never trust device location for anything with money or competitive stakes without server-side plausibility checks.

## Testing location features

| Tool | How |
|---|---|
| iOS Simulator | Features → Location → Custom / City Run / Freeway Drive; or a GPX file in Xcode scheme |
| Android Emulator | Extended controls → Location → single point or GPX/KML route playback |
| Maestro | `setLocation` command in a flow (check syntax in Maestro docs) |
| Unit tests | Pure functions: haversine, jitter filter, track simplification, fence selection |
| Real device walk | Mandatory before release for background tracking and geofences. Test screen off, low battery mode, airplane mode mid-run, and permission downgrade in Settings mid-session |

See [[Mobile Testing in Depth]] for the CI side.

## Checklist
- [ ] Lowest workable location level chosen and written down in the design doc.
- [ ] Purpose strings say *what* and *why* in plain words; no "for a better experience".
- [ ] Permission asked at the moment of need, with an in-app explainer first.
- [ ] Approximate-only grant handled gracefully.
- [ ] Blocked state shows a Settings button, not a prompt loop.
- [ ] Every watch/session/foreground service has a stop path and a timeout.
- [ ] Points written to local storage first; uploads batched.
- [ ] Background location: Play declaration, prominent disclosure, video and store description updated; iOS review notes explain how to trigger it.
- [ ] Map key restricted by package/bundle and API; Places/Geocoding behind your backend or field-masked.
- [ ] Tile provider is a production service with attribution shown.
- [ ] Privacy label, Data safety form and privacy policy list location type, purpose and retention.
- [ ] Tested on real devices with screen off, battery saver on, and after reboot (geofences).

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Permission UX | Explainer tied to an action; works with approximate; Settings path when blocked | Prompt on first launch; app unusable if denied |
| Accuracy | Jitter filtered; tracks look smooth; distance within a few % of a reference device | Zig-zag tracks, inflated distance indoors |
| Battery | One-hour run costs a reasonable share of battery comparable to leading trackers; nothing runs after the session ends | Location icon stays on after closing |
| Geofences | Fire reliably within a minute or two at 150 m+ radius; survive reboot | 30 m fences that never fire |
| Maps | Smooth pan/zoom, attribution present, offline fallback message | Blank grey tiles, OSM demo tiles in production |
| Privacy | Raw points local by default; rounding; retention; matching store labels | Exact coordinates in analytics events |
| Review | First submission passes with clear notes and video | Rejected for background location twice |

## Worked example: a walking and running tracker (Expo)

**Goal:** a paid walking/running tracker. Free tier records routes and shows distance and pace; Pro adds cloud backup and route history maps. Stack from [[Mobile App Build Walkthrough with Expo]]: Expo SDK 58, expo-router, expo-sqlite, Supabase for backup, RevenueCat.

**1. Location level.** Level 3 + user-started background session. No geofences, no "Always". Android manifest has `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, but **not** `ACCESS_BACKGROUND_LOCATION`, so no Play background-location declaration is needed. This is the single biggest decision; it removes weeks of review risk. (Whether Play reviewers still ask questions about a location foreground service: Google's policy says FGS location from a user action that ends when the action ends may be approved; fill in the foreground service declaration in Play Console accurately.)

**2. Screens.**
- *Start screen:* big Start button. First tap shows a sheet: "To record your route we need your location while a walk or run is active. Recording stops when you press Stop." → `requestForegroundPermissionsAsync()`.
- *Active screen:* live map (react-native-maps), distance, time, pace; Pause and Stop.
- *Summary:* route polyline, splits, Save.

**3. Data model (SQLite).**

Not run — check before use.
```sql
CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, ended_at INTEGER,
  distance_m REAL NOT NULL DEFAULT 0, synced INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS point (
  session_id TEXT NOT NULL REFERENCES session(id) ON DELETE CASCADE,
  t INTEGER NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL, acc REAL,
  PRIMARY KEY (session_id, t)
);
```

The background task appends to `point`; the active screen reads the latest rows with a reactive query (see [[Offline-first and Sync]]). The primary key `(session_id, t)` makes duplicate deliveries harmless.

**4. Distance.** Sum haversine between consecutive accepted points; skip segments where implied speed exceeds 12 m/s for running (GPS jumps). Simplify the polyline for display with Douglas–Peucker at ~3 m tolerance so 3,000 points render smoothly.

**5. Edge cases tested on devices.**

| Case | Expected |
|---|---|
| Screen locked for 40 minutes | Route continuous; Android notification visible; iOS blue indicator |
| User revokes permission in Settings mid-run | Task stops delivering; app shows "Location turned off" on return; session saved up to that point |
| Phone in battery saver | Fewer points; distance still within ~3% of a reference watch on a known 5 km loop |
| App killed by user from recents | Session ends; on next open, offer to save the partial session |
| Tunnel / no GPS for 2 minutes | Gap drawn as dashed line; distance uses straight line only if under a threshold |

**6. Pro backup.** Uploads happen at session end: one row per session plus a compressed polyline (Google's encoded polyline format) rather than thousands of point rows. Row-level security restricts rows to the owner ([[Backend Services and Auth]]). Raw points never go to analytics; the event `run_saved` carries distance bucket and duration bucket only.

**7. Store listing and privacy.** App Privacy: Precise Location, linked to the user only if backup is on, used for App Functionality. Data safety: location collected, optional (backup), not shared. Review notes: "Tap Start, walk around; use the Simulator's City Run to see tracking."

## Worked example 2: a location-based mobile game with spoofing defences (Flutter)

**Goal:** a casual Flutter game where players collect items at real-world points of interest. Location is core, so the game needs foreground location while playing. Fairness matters because there is a leaderboard.

**1. Level.** Level 3 while the map screen is open. No background location; "passive" rewards are skipped because they would need level 5 and a strong review case. Approximate-only players get a "low accuracy mode" with bigger interaction radii and no leaderboard eligibility.

**2. Points of interest.** Generated server-side from an OSM-derived dataset (licence: ODbL, attribution required, share-alike applies to derived *databases* you publish — check with the ODbL text before redistributing), filtered to public places. Avoid private homes, schools and clinics; give a "report this point" button. Points are served by map tile (e.g. a geohash cell of ~1.2 km), so the client never downloads the global list.

**3. Server-side plausibility check.** The client sends `{ lat, lon, accuracy, timestamp, poiId }` on each collect. The server rejects or flags:

Not run — check before use.
```ts
// Edge function (TypeScript) — plausibility checks before granting a collect
type Fix = { lat: number; lon: number; acc: number; t: number };
const MAX_SPEED_MS = 50;          // faster than any car on normal roads → suspicious
const MAX_ACCURACY_M = 60;
const COLLECT_RADIUS_M = 40;

export function checkCollect(prev: Fix | null, now: Fix, poi: { lat: number; lon: number }, serverNow: number) {
  if (now.acc > MAX_ACCURACY_M) return { ok: false, reason: 'low-accuracy' };
  if (Math.abs(serverNow - now.t) > 60_000) return { ok: false, reason: 'clock-skew' };
  if (distance(now, poi) > COLLECT_RADIUS_M + now.acc) return { ok: false, reason: 'too-far' };
  if (prev) {
    const dt = (now.t - prev.t) / 1000;
    if (dt > 0 && distance(prev, now) / dt > MAX_SPEED_MS) return { ok: false, reason: 'teleport', flag: true };
  }
  return { ok: true };
}

function distance(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6_371_000, toRad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
```

**4. Device signals (supporting, not decisive).** Android: `Location.isMock()` (API 31+) / `isFromMockProvider()`; Play Integrity verdict for device integrity. iOS: App Attest for app integrity; iOS 15+ `CLLocationSourceInformation.isSimulatedBySoftware`. Flag, don't auto-ban: shadow-exclude flagged players from the leaderboard and review patterns. See [[App Security Basics]] for attestation flows.

**5. Safety UX.** A "stay aware of your surroundings" note on first map open, no collecting while speed suggests driving (> 8 m/s shows "Looks like you're moving fast; collecting paused"), and no points on roads.

**6. Result.** Review passes as a foreground-only location app; leaderboard abuse is reduced to a reviewable flagged list rather than silent cheating.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Requesting background ("Always") location on first launch | Ask for foreground at the moment of need; background only after the user creates a feature that needs it, with a prominent disclosure |
| Adding `ACCESS_BACKGROUND_LOCATION` for a tracker the user starts and stops | Use a foreground service of type `location` without background permission |
| Defining `TaskManager.defineTask` inside a React component | Define at module top level, imported from the app entry |
| Using `tile.openstreetmap.org` in a production app | Use a commercial or self-hosted tile service and show attribution |
| Shipping an unrestricted Google Maps key | Restrict by package/SHA-1, bundle ID and API list |
| 20–50 m geofence radius | 100–200 m minimum; document delays |
| Registering more than 20 regions on iOS | Keep the nearest ~18 and refresh around the user |
| Sending raw coordinates in analytics events | Send buckets or nothing; keep raw tracks local |
| Trusting client location for rewards | Server-side plausibility checks; device signals as hints |
| Ignoring the approximate-only grant | Handle coarse location with wider radii and a gentle upgrade prompt |
| Testing only in the simulator | Real-device walks with screen off and battery saver |

## FAQ

**Do I need background location for a run tracker?** Usually not on Android: a foreground service of type `location`, started by the user, is enough. On iOS, enable the `location` background mode and start the session while in the foreground. "Always" is for features that must start without the user, like geofences.

**Why does my geofence fire late?** The OS batches and uses Wi-Fi/cell data to save power. Use bigger radii, expect a minute or more, and don't use geofences for anything time-critical.

**Can I use Google Maps in an Expo app?** Yes, through `react-native-maps` with the Google provider on Android (and optionally iOS), in a development build. The mobile Maps SDK is unlimited free in Essentials per the pricing page checked 2026-12-01; Places and Geocoding calls are not.

**Is MapLibre really free?** The library is. Tiles, hosting and geocoding are not, unless you self-host PMTiles and run your own geocoder.

**How do I show the user's location dot without asking for permission?** You can't. Show the map centred on a default region or a typed location until permission is granted.

**What accuracy should I ask for?** The lowest that works. `Balanced` (~100 m) for nearby lists; `High` for pins and tracks; `BestForNavigation` only while actively tracking.

**Do I need consent under GDPR for a core location feature?** Often the lawful basis is contract (the user asked for the feature), but anything beyond it (analytics, marketing, sharing) needs a separate basis, often consent. ePrivacy rules can also apply to reading device data. Get advice for your case; [[GDPR and Data Protection for Small Apps]] covers the basics.

## Pitfalls
- **Location keeps running after the screen closes**: missing cleanup in `useEffect`, or a background session never stopped. Fix: one owner object for sessions with an explicit `stop()` and a watchdog timeout.
- **Android 14 crash when starting the tracking service**: missing `FOREGROUND_SERVICE_LOCATION` permission or service type. Fix: config plugin option or manifest entry, and start the service only while the app is in the foreground.
- **Play rejection for background location** with a fitness app that only tracks during workouts: remove `ACCESS_BACKGROUND_LOCATION` from the merged manifest (a library may add it; check the merged manifest in the build output).
- **iOS rejection: purpose string too vague.** Name the feature in the string.
- **Map shows grey tiles in release only**: Android key restricted to the debug SHA-1; add the Play App Signing SHA-1 from Play Console.
- **Distance far too high**: GPS jitter while standing still. Filter by accuracy, minimum movement and speed.
- **Time zones and timestamps**: store UTC milliseconds from the fix, not device local time.
- **Geocoder results cached forever** against the provider's terms: check what the terms allow and expire caches.

## Unverified / changes fast
- Google Maps Platform free caps were read from the pricing page on 2026-12-01: Maps SDK unlimited (Essentials), most Essentials SKUs 10,000/month, Pro 5,000, Enterprise 1,000. The page did not state when the old $200 monthly credit ended (reported as 2025-03-01; **unverified** here).
- Mapbox and MapTiler free allowances and per-MAU prices: **unverified**; check their pricing pages.
- Apple MapKit JS free allowance: **unverified**.
- "Location button" requirements for apps targeting Android 17: mentioned on Google's policy page, details **unverified**.
- `expo-maps` stability status in SDK 58 and `expo-location` permission response field names: **unverified**.
- Flutter background location and geofencing plugin maintenance status: **unverified**.
- State privacy-law details change frequently; check each state's current text.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source mobile apps per framework (look for fitness/route trackers such as OpenTracks on Android).
- [[Official Documentation Directory]] — Core Location, Android location, Expo and Flutter docs.
- [[Platform Policies and Guidelines Directory]] — App Review Guidelines and Play policy centre.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — backoff and batching for uploads.
- expo-location docs: https://docs.expo.dev/versions/latest/sdk/location/
- Google Play location permissions policy: https://support.google.com/googleplay/android-developer/answer/9799150
- Apple Core Location: https://developer.apple.com/documentation/corelocation
- Android location guides: https://developer.android.com/develop/sensors-and-location/location
- OSM tile usage policy: https://operations.osmfoundation.org/policies/tiles/

## Sources
- https://docs.expo.dev/versions/latest/sdk/location/ — SDK 58 reference, `~58.0.23`, accuracy enum, config plugin options, iOS 20 / Android 100 geofence limits, Android 14 `FOREGROUND_SERVICE_LOCATION`, no restart of terminated apps (checked 2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/9799150 — background location policy, declaration path, disclosure wording, video, FGS rule, Android 17 location button mention (checked 2026-12-01)
- https://developers.google.com/maps/billing-and-pricing/pricing — Essentials/Pro/Enterprise free caps, Maps SDK unlimited (checked 2026-12-01)
- https://developer.apple.com/documentation/corelocation — `CLLocationUpdate`, `CLMonitor`, `CLBackgroundActivitySession` (general knowledge; not re-fetched 2026-12)
- https://developer.android.com/develop/sensors-and-location/location/geofencing — geofencing limits and mutable `PendingIntent` (general knowledge; not re-fetched 2026-12)
- https://cppa.ca.gov/ — CPRA "precise geolocation" definition (general knowledge; not re-fetched 2026-12)

## Related
- [[App Development MOC]]
- [[Background Work on iOS and Android]] · [[Push Notifications and Deep Links]] · [[Offline-first and Sync]]
- [[Camera, Photos and Media Uploads in Mobile Apps]] — stripping GPS EXIF from shared photos
- [[App Security Basics]] — key restrictions and attestation
- [[Shipping to the App Stores]] — privacy labels, review notes, background-mode rejections
- [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]]
- [[Performance and App Size]] — battery and rendering budgets
- [[GDPR and Data Protection for Small Apps]] · [[Mobile Layout and Navigation]]
