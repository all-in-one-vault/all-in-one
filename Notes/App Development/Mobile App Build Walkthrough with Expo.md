---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, mobile, expo, walkthrough]
source: claude-chat
cssclasses: [sec-appdev]
type: walkthrough
summary: "A step-by-step build of a small paid Expo SDK 58 app (a gaming loadout planner) from empty folder to TestFlight and Play closed testing: project setup, routes, local SQLite, Supabase sync, RevenueCat paywall, push, Sentry/PostHog, EAS builds and store submission."
use-when: ["starting a new Expo app and wanting the exact order of steps", "an AI assistant needs a concrete build plan for a mobile app", "checking you haven't skipped a launch requirement", "turning a personal tool into a store-ready app"]
stack: [expo, react-native, typescript, expo-router, expo-sqlite, supabase, revenuecat, sentry, posthog, eas]
level: intermediate
verified: 2026-11-28
---

# Mobile App Build Walkthrough with Expo

> [!summary] TL;DR
> - **Stack:** Expo SDK 58 (React Native 0.88, New Architecture only), Expo Router, TypeScript, `expo-sqlite` locally, Supabase for auth and sync, RevenueCat for purchases, Sentry + PostHog, EAS Build/Submit/Update.
> - **Order matters:** IDs and accounts → dev build → core loop offline → auth + sync → paywall → push → monitoring → store builds. Each phase ends with something you can run on your phone.
> - **Node 22.13+, 24.3+ or 26+** for SDK 58 (no odd-numbered Node). Expo Go only runs SDK 58 and has no native purchase SDKs, so make a **development build** on day 1.
> - **Start Google's 14-day closed test** (new personal accounts, 12 testers) as soon as the first build works; it is the longest fixed wait.
> - Realistic solo timeline: 4–8 weeks part-time for a focused MVP.

## Use this note when
- You (or an AI assistant) are about to start a new Expo app and want a concrete sequence.
- **Read instead:** [[Mobile Frameworks]] for framework comparisons and Flutter/SwiftUI/Compose paths, [[Full-stack Starter Template for a Solo Dev]] for the monorepo with web and desktop, [[Mobile Companion Apps Build Guide]] for a phone companion to a PC app, [[Choosing an App Stack]] if you haven't picked Expo yet.

## The example app

**"LoadoutPal"**: plan game loadouts, save them offline, sync across devices, Pro unlocks unlimited loadouts and cloud sync, optional reminder when a game event starts.

| Requirement | Where it's built |
|---|---|
| Works offline | Phase 2 (SQLite) |
| Sign in, sync | Phase 3 (Supabase) |
| Pro subscription + lifetime | Phase 4 (RevenueCat) |
| Event reminders | Phase 5 (push) |
| Crash + funnel data | Phase 6 |
| Store release | Phases 7–8 |

## Phase 0: decisions and accounts (day 1)

- [ ] **Bundle ID / application ID**: `com.yourname.loadoutpal`. Permanent on both stores.
- [ ] **App name** ≤ 30 characters; check both stores for clashes and trademarks (see [[App Store Optimisation]]).
- [ ] Apple Developer Program (yearly fee) and Google Play Console (one-time fee) accounts opened. Organisations need a D-U-N-S number.
- [ ] Apple: accept the Paid Apps agreement, enrol in the **Small Business Program**.
- [ ] Expo account; `npm i -g eas-cli`; `eas login`.
- [ ] Supabase project (Pro plan before launch: free projects pause after a week idle).
- [ ] RevenueCat, Sentry, PostHog projects.
- [ ] A domain for the privacy policy, terms, support page, web account-deletion page and deep links.

## Phase 1: project and development build (days 1–2)

Not run — check before use.
```sh
npx create-expo-app@latest loadoutpal      # default template: Expo Router + TypeScript
cd loadoutpal
npx expo install expo-dev-client expo-sqlite expo-secure-store expo-crypto
npx expo install @tanstack/react-query zustand zod
eas init                                    # links the project, writes projectId
eas build:configure                         # creates eas.json
```

Set the dynamic config so each build profile gets its own environment:

Not run — check before use.
```ts
// app.config.ts
import type { ExpoConfig } from "expo/config";

const env = process.env.APP_ENV ?? "development";
const suffix = env === "production" ? "" : `.${env}`;   // install dev and prod side by side

const config: ExpoConfig = {
  name: env === "production" ? "LoadoutPal" : `LoadoutPal (${env})`,
  slug: "loadoutpal",
  scheme: "loadoutpal",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: `com.yourname.loadoutpal${suffix}`,
    associatedDomains: ["applinks:loadoutpal.app"],
    infoPlist: { ITSAppUsesNonExemptEncryption: false },   // only if you truly use no non-exempt crypto
  },
  android: {
    package: `com.yourname.loadoutpal${suffix}`,
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#101418" },
  },
  plugins: ["expo-router", "expo-sqlite", "expo-secure-store"],
  runtimeVersion: { policy: "fingerprint" },
  extra: { eas: { projectId: "YOUR_EAS_PROJECT_ID" } },
};
export default config;
```

`eas.json`: copy the development / preview / e2e-test / production profiles from [[Mobile Frameworks]]. Then:

Not run — check before use.
```sh
eas build --profile development --platform android   # installable APK
eas build --profile development --platform ios       # registers your device with ad-hoc provisioning
npx expo start --dev-client
```

**Done when:** the app opens on your own phone from a dev build and hot-reloads.

## Phase 2: core loop, offline (days 3–10)

Routes:

```text
app/
├─ _layout.tsx            # providers: QueryClient, theme, Sentry, PostHog
├─ (tabs)/_layout.tsx     # Loadouts | Events | Settings
├─ (tabs)/index.tsx       # list of loadouts
├─ (tabs)/events.tsx
├─ (tabs)/settings.tsx
├─ loadout/[id].tsx       # editor
├─ paywall.tsx            # modal
└─ sign-in.tsx            # modal
```

Local data with `expo-sqlite` and client-generated UUIDs (so offline rows never collide):

Not run — check before use.
```ts
// src/data/db.ts
import * as SQLite from "expo-sqlite";
import { randomUUID } from "expo-crypto";

let db: SQLite.SQLiteDatabase | null = null;
const MIGRATIONS = [
  `CREATE TABLE loadouts (
     id TEXT PRIMARY KEY, game TEXT NOT NULL, name TEXT NOT NULL,
     items TEXT NOT NULL DEFAULT '[]', updated_at TEXT, deleted_at TEXT, dirty INTEGER DEFAULT 1);
   CREATE TABLE outbox (seq INTEGER PRIMARY KEY AUTOINCREMENT, op TEXT, payload TEXT, attempts INTEGER DEFAULT 0);
   CREATE TABLE sync_state (key TEXT PRIMARY KEY, value TEXT);`,
  // add new migrations at the end; never edit old ones
];

export async function getDb() {
  if (db) return db;
  const d = await SQLite.openDatabaseAsync("loadoutpal.db");
  await d.execAsync("PRAGMA journal_mode = WAL;");
  const row = await d.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  let v = row?.user_version ?? 0;
  while (v < MIGRATIONS.length) {
    await d.withTransactionAsync(async () => {
      await d.execAsync(MIGRATIONS[v]);
      await d.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
    v++;
  }
  db = d;
  return d;
}

export async function createLoadout(game: string, name: string) {
  const d = await getDb();
  const id = randomUUID();
  await d.withTransactionAsync(async () => {
    await d.runAsync("INSERT INTO loadouts (id, game, name) VALUES (?, ?, ?)", [id, game, name]);
    await d.runAsync("INSERT INTO outbox (op, payload) VALUES ('upsert', ?)",
      [JSON.stringify({ id, game, name, items: "[]" })]);
  });
  return id;
}
```

The full outbox push + pull-cursor sync is in [[Offline-first and Sync]].

**Done when:** you can create, edit and delete loadouts in airplane mode, and they survive an app restart. Define your **"aha" moment** now (for example "saved a first loadout") because analytics and onboarding hang off it.

## Phase 3: sign-in and sync (days 11–15)

1. Supabase migration with `loadouts` table, `user_id uuid not null default auth.uid()`, RLS policies `to authenticated` using `(select auth.uid()) = user_id`, a `touch_updated_at` trigger, and soft deletes (all in [[Backend Services and Auth]] and [[Offline-first and Sync]]).
2. Supabase client with `expo-secure-store` session storage (code in [[Backend Services and Auth]]).
3. Sign-in options: **Sign in with Apple** + Google + email magic link. If you offer Google, Apple guideline 4.8 requires an equivalent privacy-preserving option; Sign in with Apple is the easy answer.
4. Run `syncOnce()` on foreground, reconnect and after writes.
5. **Account deletion** inside Settings, calling a `delete-account` Edge Function that removes storage, the auth user and revokes Sign in with Apple tokens. Add the web deletion page for Google Play.
6. On sign-out: wipe the local DB and outbox.

**Done when:** a loadout made on phone A appears on phone B; a second test user can't read the first user's rows.

## Phase 4: paywall and purchases (days 16–20)

1. Products in both stores: `pro_monthly`, `pro_annual` (subscription group "Pro"), `pro_lifetime` (non-consumable). See [[In-app Purchases and Subscriptions]].
2. RevenueCat: entitlement `pro`, offering `default`, packages monthly/annual/lifetime.
3. `npx expo install react-native-purchases react-native-purchases-ui`, then **rebuild** the dev client.
4. `initPurchases(userId)` after sign-in (code in [[Monetisation and Payments]]); `useIsPro()` hook for the UI.
5. Webhook → `entitlements` table, so the server can enforce "free users sync at most 3 loadouts".
6. Paywall modal: outcome headline, 3 benefits, Free vs Pro table, plan picker, trial line, Restore, Terms, Privacy, visible close button.
7. Placement: after the aha moment in onboarding, and when the free limit is hit (`placement: "feature_gate"`).

**Done when:** a sandbox purchase unlocks Pro on both devices, Restore works on a fresh install, and the server's `entitlements` row updates.

## Phase 5: push and deep links (days 21–23)

- `expo-notifications`, Android channels ("Event reminders"), primer screen shown when the user taps "Remind me" on an event.
- FCM v1 key and APNs key in `eas credentials`.
- Server cron sends reminders via the Expo push API; receipts prune dead tokens.
- Universal Links / App Links for `https://loadoutpal.app/loadout/<id>` so shared loadouts open in the app.

Full code: [[Push Notifications and Deep Links]].

## Phase 6: monitoring (day 24)

Not run — check before use.
```sh
npx @sentry/wizard@latest -i reactNative
npx expo install posthog-react-native expo-file-system expo-application expo-device expo-localization
```

- Sentry with `sendDefaultPii: false`, source maps uploaded by the Expo plugin; EAS Update bundles need their own upload.
- PostHog typed `track()` wrapper and the event schema in [[Analytics Crash Reporting and Experiments]].
- Minimum funnel: `app_opened` → `onboarding_completed` → `aha_reached` → `paywall_viewed` → `trial_started`.

## Phase 7: polish, tests and CI (days 25–30)

- [ ] `jest-expo` + React Native Testing Library for the data layer and paywall logic.
- [ ] Two Maestro flows: "create a loadout offline" and "open paywall and close it".
- [ ] GitHub Actions: lint, typecheck, Jest; EAS build on `main` with `--no-wait` (workflow in [[Mobile Frameworks]]).
- [ ] Release build tested on a cheap Android phone (R8 is on by default in SDK 58 release builds).
- [ ] Accessibility: dynamic type, screen-reader labels on icon buttons, 44pt touch targets (see [[Accessibility Checklist]]).
- [ ] Empty states, error states, offline banner.

## Phase 8: store release (days 30–45)

Not run — check before use.
```sh
eas build --profile production --platform all
eas submit --profile production --platform ios       # to TestFlight
eas submit --profile production --platform android   # to the internal track (set in eas.json)
```

iOS:
1. TestFlight internal → external group (Beta App Review).
2. Listing: name, subtitle, keywords, screenshots (no prices in creatives, guideline 2.3.14), privacy policy URL.
3. App Privacy label: Supabase (account data), RevenueCat (purchases), Sentry (diagnostics), PostHog (usage data).
4. Review notes with a demo account and how to reach Pro.
5. Manual release; phased release for later updates.

Android:
1. Internal track → **closed track with 12+ testers for 14 continuous days** (new personal accounts) → apply for production.
2. Data safety form, including the web deletion link; content rating; target audience.
3. Target API 36 (required for new apps and updates from 2026-08-31).
4. Staged rollout 10% → 50% → 100%.

After launch, ship JS-only fixes with `eas update --channel production`; anything touching native modules needs a new store build (the fingerprint runtime version keeps updates away from incompatible binaries).

## What great looks like (acceptance bar for the finished app)

Check every line on a **release build** (not the dev client) on one recent iPhone and one mid-range Android phone.

| Area | Pass when |
|---|---|
| Launch | Cold start to first interactive screen ≤ 2 s on the Android phone; splash hides only when fonts and the first query are ready (no white flash) |
| Navigation | Android back closes modals before leaving tabs; a cold-start link to `/loadout/<id>` opens the editor with a working back button to the list |
| Offline | Create/edit/delete in airplane mode; a banner says "Offline — changes will sync"; no spinner waits forever |
| Feel | Lists scroll at 60 fps (no blank cells on a 500-row list); press feedback on every tappable item; haptics on save and purchase success; respects reduced motion |
| Layout | Safe areas respected on notch, Dynamic Island, Android gesture bar and edge-to-edge; landscape either supported or locked deliberately; works at the largest text size |
| Accessibility | VoiceOver and TalkBack can create a loadout and reach the paywall close button; every icon button has a label; contrast ≥ 4.5:1 for text |
| Purchases | Buy, restore, cancel, refund and an expired trial all lead to the right UI state, on both stores, from a fresh install |
| Push | Permission asked only after a user action; tapping a notification from a killed app opens the right screen |
| Errors | Every network call has a visible retry path; Sentry shows symbolicated stacks for a forced test crash |
| Store | Privacy labels and Data safety match the SDK list; screenshots come from this build; review notes include a demo account |

The visual bar comes from [[Sleek Mobile App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]]: one accent colour, an 8-pt spacing scale, system fonts or one licensed family, platform-native sheets and tabs.

## SDK 58 changes that affect this walkthrough

From the SDK 58 changelog (2026-10-15, checked 2026-12-01). Re-read the changelog for the SDK you actually use.

| Change | Impact here | What to do |
|---|---|---|
| Expo Go for SDK 58 shipped weeks after the SDK | Expo Go could not run SDK 58 projects at launch | Use a development build (Phase 1) — you need one for RevenueCat anyway |
| iOS scene-based lifecycle; prebuild generates `SceneDelegate.swift` | Hand-edited `ios/` folders and some older native libraries break | Stay on Continuous Native Generation; update libraries that hook `AppDelegate` |
| `expo-notifications`: foreground notifications **show by default** unless a handler says otherwise | Duplicate banners if your in-app UI also shows the reminder | Set `Notifications.setNotificationHandler` explicitly (code in [[Push Notifications and Deep Links]]) |
| `expo-file-system`: `File.write()` is now async | Silent race if you assumed it was sync | `await file.write(...)` or use `File.writeSync()` |
| `expo-sqlite`: libSQL support removed | Only matters if you used the libSQL path | Use the outbox sync in [[Offline-first and Sync]] |
| Android R8 on by default for release builds | Release-only crashes from stripped classes | Test the release build in Phase 7; keep rules via `expo-build-properties` |
| React Native 0.87 strict TypeScript API is default | Deep imports from `react-native/Libraries/*` fail typecheck | Import only from `react-native` |
| Expo Router: native tabs and data loaders stable | Native tab bar (Liquid Glass on iOS 26+) without extra libraries | Prefer native tabs for the root tab bar unless you need a custom design |
| `NODE_ENV` set by command | Different `.env` file loads than you expect | Use EAS environment variables per profile, not local `.env` for secrets |

## Phase 2b: app shell code (providers, theme, offline banner)

Not run — check before use. Package names are from the SDK 58 era; confirm with `npx expo install`.

```tsx
// app/_layout.tsx — root providers; splash stays until fonts + DB are ready
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { QueryClient, QueryClientProvider, focusManager, onlineManager } from "@tanstack/react-query";
import NetInfo from "@react-native-community/netinfo";
import { AppState, Platform, useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { getDb } from "@/data/db";
import { OfflineBanner } from "@/ui/OfflineBanner";
import { ThemeProvider, darkTheme, lightTheme } from "@/ui/theme";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 2 }, mutations: { retry: 0 } },
});

// Tell TanStack Query about connectivity and app focus (RN has no window events)
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((s) => setOnline(!!s.isConnected)),
);
AppState.addEventListener("change", (s) => {
  if (Platform.OS !== "web") focusManager.setFocused(s === "active");
});

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const scheme = useColorScheme();

  useEffect(() => {
    getDb().finally(() => setReady(true));   // migrations run before first screen
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={scheme === "dark" ? darkTheme : lightTheme}>
          <QueryClientProvider client={queryClient}>
            <OfflineBanner />
            <Stack screenOptions={{ headerLargeTitle: Platform.OS === "ios" }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="paywall" options={{ presentation: "modal", title: "" }} />
              <Stack.Screen name="sign-in" options={{ presentation: "formSheet" }} />
            </Stack>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

Not run — check before use.

```tsx
// src/ui/OfflineBanner.tsx — announced to screen readers, never blocks input
import { useEffect, useState } from "react";
import { AccessibilityInfo, Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => NetInfo.addEventListener((s) => {
    const next = s.isConnected === false;
    setOffline((prev) => {
      if (prev !== next) {
        AccessibilityInfo.announceForAccessibility(
          next ? "You are offline. Changes will sync later." : "Back online.",
        );
      }
      return next;
    });
  }), []);

  if (!offline) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{ paddingTop: insets.top, backgroundColor: "#3A2E00", paddingHorizontal: 16, paddingBottom: 8 }}
    >
      <Text style={{ color: "#FFE58A", fontWeight: "600" }}>Offline — changes will sync</Text>
    </View>
  );
}
```

## Phase 4b: entitlement hook and paywall gate

Not run — check before use. API names are from `react-native-purchases` v9-era docs; check the current RevenueCat docs.

```ts
// src/purchases/useIsPro.ts — one source of truth for "is this user Pro?"
import { useEffect, useState } from "react";
import Purchases, { type CustomerInfo } from "react-native-purchases";

const ENTITLEMENT = "pro";

export function useIsPro() {
  const [isPro, setIsPro] = useState<boolean | null>(null); // null = unknown, don't flash the paywall

  useEffect(() => {
    let mounted = true;
    const apply = (info: CustomerInfo) => {
      if (mounted) setIsPro(info.entitlements.active[ENTITLEMENT] !== undefined);
    };
    Purchases.getCustomerInfo().then(apply).catch(() => mounted && setIsPro(false));
    Purchases.addCustomerInfoUpdateListener(apply);
    return () => {
      mounted = false;
      Purchases.removeCustomerInfoUpdateListener(apply);
    };
  }, []);

  return isPro;
}
```

Not run — check before use.

```tsx
// src/purchases/requirePro.ts — gate a feature, open the paywall with a placement
import { router } from "expo-router";

export function requirePro(isPro: boolean | null, placement: string, action: () => void) {
  if (isPro) return action();
  if (isPro === null) return;            // still loading: do nothing rather than nag
  router.push({ pathname: "/paywall", params: { placement } });
}
```

Server rules still decide what syncs; the hook only shapes the UI ([[In-app Purchases and Subscriptions]]).

## Common AI mistakes on this walkthrough

| Mistake | Symptom | Fix |
|---|---|---|
| Tells you to test purchases in Expo Go | "Native module RNPurchases not found" | Development build |
| Stores the Supabase session in AsyncStorage | Token readable from backups / rooted devices | `expo-secure-store` adapter |
| Uses `Date.now()` integers as row IDs | Collisions across devices after sync | `randomUUID()` from `expo-crypto` |
| Puts RevenueCat or Supabase **secret** keys in `EXPO_PUBLIC_*` | Keys extracted from the bundle | Only public SDK keys in the app; secret keys in Edge Functions |
| Calls `Notifications.requestPermissionsAsync()` on first launch | Low opt-in, permanent denial on iOS | Primer after "Remind me" |
| Writes `FlatList` with inline `renderItem` and no `keyExtractor` on long lists | Jank, wrong rows re-rendered | Memoised item component, stable keys, or FlashList |
| Ignores Android back and edge-to-edge | Content under the gesture bar, back exits the app from a modal | Safe-area insets; Router stack handles back; test on Android 15/16 |
| Ships `console.log` of tokens and user data | Leaks into device logs and Sentry breadcrumbs | Remove logs in release (`babel-plugin-transform-remove-console` or a logger) |
| Hard-codes colours and font sizes per screen | Inconsistent look, broken dark mode | Theme tokens from [[Design Systems and Tokens]] |

## Time and cost summary

| Phase | Part-time days | Main risk |
|---|---|---|
| 0–1 Setup | 2 | Wrong bundle ID |
| 2 Core loop | 8 | Over-scoping |
| 3 Auth + sync | 5 | RLS mistakes |
| 4 Purchases | 5 | Store agreements not signed |
| 5 Push + links | 3 | Wrong credentials |
| 6 Monitoring | 1 | PII in events |
| 7 Polish + CI | 6 | Release-only bugs (R8) |
| 8 Store | 7–15 | Play 14-day test, review rejections |

## Common EAS and build errors

| Error / symptom | Usual cause | Fix |
|---|---|---|
| `Invariant Violation: "main" has not been registered` | Running a dev build against the wrong Metro server or a JS error at import time | `npx expo start --dev-client --clear`; check the first red error in the logs |
| iOS build fails on provisioning | Device not registered for ad-hoc dev builds | `eas device:create`, then rebuild |
| App Store Connect rejects upload for SDK version | Build made with an Xcode older than 26 | Apple has required Xcode 26 / iOS 26 SDK since 2026-04-28; EAS images for SDK 58 already use it, so check you didn't pin an old image in `eas.json` |
| Play rejects upload: target API too low | `targetSdkVersion` below 36 | Expo SDK 58 targets API 36 by default; check any `expo-build-properties` override |
| Release build crashes, dev build works | R8 removed a reflected class, or env var missing | Add keep rules via `expo-build-properties`; check `eas env:list` for the profile |
| `eas update` installed but nothing changes | Channel/branch mismatch or runtime version mismatch | `eas channel:view production`; confirm the build's runtime version matches |
| Native module "not found" after adding a package | Package has native code; dev client not rebuilt | Rebuild the dev client after any `npx expo install` of a native package |

## Upgrading to the next SDK

Expo ships about three SDKs a year (56 on 2026-05-21, 57 on 2026-06-30, 58 on 2026-10-15). To upgrade:

Not run — check before use.

```sh
git switch -c upgrade-sdk-59           # always on a branch
npx expo install expo@^59.0.0 --fix    # bumps expo and aligns every Expo package
npx expo-doctor                        # flags mismatched or deprecated packages
npx expo prebuild --clean              # only if you commit native folders
eas build --profile development --platform all
```

Then read the SDK changelog's "breaking changes" and "deprecations" sections (SDK 58 removed libSQL support from `expo-sqlite` and several React Native APIs such as `InteractionManager`), run the Maestro flows, and only then ship a production build. Never send an OTA update across an SDK upgrade; the fingerprint runtime version stops it anyway.

## Worked example

**Adapting the walkthrough to a security-flavoured app: a mobile TOTP (2FA) authenticator.** Same Expo SDK 58 base, but the requirements change several phases.

| Phase | LoadoutPal | Authenticator change |
|---|---|---|
| 2 Core loop | SQLite rows | Secrets stored only in `expo-secure-store` (Keychain / Keystore), labels and order in SQLite |
| 3 Sign-in + sync | Supabase | **No account at all in v1.** Encrypted export/import file instead of cloud sync |
| 4 Purchases | Subscription + lifetime | One lifetime "Pro" (icons, backup reminders, widgets) |
| 5 Push | Event reminders | None (privacy selling point) |
| 6 Monitoring | Sentry + PostHog | Sentry only, `sendDefaultPii: false`, scrub breadcrumbs; no product analytics |
| New | — | Biometric app lock with `expo-local-authentication` |

**Step 1 — add the packages and rebuild the dev client.**

Not run — check before use.

```sh
npx expo install expo-secure-store expo-local-authentication expo-camera expo-crypto
eas build --profile development --platform all
```

**Step 2 — store each secret behind biometrics.**

Not run — check before use.

```ts
// src/vault/secrets.ts
import * as SecureStore from "expo-secure-store";

const OPTS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY, // never in iCloud backups
  requireAuthentication: true,                                     // Face ID / fingerprint per read
};

export async function saveSecret(id: string, base32: string) {
  await SecureStore.setItemAsync(`totp_${id}`, base32, OPTS);
}

export async function readSecret(id: string): Promise<string | null> {
  return SecureStore.getItemAsync(`totp_${id}`, OPTS);
}
```

`requireAuthentication: true` means every read prompts; for a list of 20 codes that's annoying, so the usual design is one app-lock prompt (`LocalAuthentication.authenticateAsync`) and secrets stored without per-read auth but with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. Decide and write the threat model down (see [[TOTP Authenticator Build Guide]]).

**Step 3 — generate codes.** Use RFC 6238 (30-second step, SHA-1, 6 digits by default) via a vetted library rather than hand-rolled HMAC code; see [[Crypto Libraries - Don't Roll Your Own]].

**Step 4 — QR scanning.** `expo-camera`'s barcode scanning reads `otpauth://totp/...` URIs. Parse with `new URL()` and validate `secret`, `issuer`, `algorithm`, `digits`, `period`; reject anything else.

**Step 5 — store listing differences.**
- iOS export compliance: TOTP uses HMAC for authentication, which is generally exempt, but **check** before setting `ITSAppUsesNonExemptEncryption: false` (**unverified** for your exact use).
- Privacy label: "Data Not Collected" is possible if Sentry is removed or configured not to link data to the user. Be accurate; reviewers and users check.
- Android: set `android:allowBackup="false"` behaviour via config plugin, or exclude secure data from Auto Backup, so secrets don't leave the device.

**Step 6 — tests.** Unit-test code generation against the RFC 6238 test vectors; one Maestro flow "add account by manual entry → code shown → app lock on resume".

## Pitfalls
- **Building in Expo Go for weeks.** You discover native-module problems late. Dev build on day 1.
- **Changing the bundle ID after creating store records.** You start over on both stores.
- **Skipping migrations for SQLite.** The first schema change after launch breaks every installed app.
- **Paywall before value.** Show it after the aha moment; measure both placements.
- **Forgetting the sign-out wipe.** The next person on a shared device sees the previous user's loadouts.
- **Using `EXPO_PUBLIC_` for secrets.** They ship in the bundle (see [[App Security Basics]]).
- **OTA update that needs a new native module.** Crashes old binaries; the fingerprint policy prevents it only if you keep it.
- **Waiting to recruit Play testers.** Start the 14-day clock in week 3–4, not week 8.

## Checklist
- [ ] Dev build on both phones; CI green.
- [ ] Core loop works offline; migrations in place.
- [ ] RLS tested with a second user; account deletion works end to end.
- [ ] Purchases: buy, restore, refund, renewal tested in sandbox.
- [ ] Push primer, settings screen, channels, token pruning.
- [ ] Sentry receiving crashes with readable stacks; PostHog funnel visible.
- [ ] Privacy policy, terms, support page, web deletion page live.
- [ ] Listing, screenshots, privacy label, Data safety form done.
- [ ] Play closed test running with 12+ testers.

## FAQ

**Can I build this whole app in Expo Go?**
No. Expo Go runs only the current SDK and doesn't include RevenueCat or other custom native code, so make a development build on day 1.

**Which Node version do I need for SDK 58?**
Node 22.13+, 24.3+ or 26+, even-numbered releases only. Pin it in `.nvmrc` and in `eas.json` (`"node": "24.x"` style field).

**Do I need a Mac to ship to iOS?**
No for building: EAS Build compiles on Expo's macOS machines. You still need an iPhone to test and an Apple Developer account; a Mac helps for Instruments profiling.

**Supabase or no backend?**
Only add a backend when you need accounts, sync or server-side entitlement checks. Many small utilities ship v1 with local storage only; see [[Backend Services and Auth]].

**How do I ship a quick bug fix without store review?**
`eas update --channel production` for JS-only changes. Anything that adds or changes native code needs a new store build.

**What's the minimum to pass App Review first time?**
A working demo account, Restore Purchases, in-app account deletion if you have accounts, accurate privacy label, and no placeholder content. See [[Shipping to the App Stores]].

**How do I upgrade when SDK 59 lands?**
Follow "Upgrading to the next SDK" above on a branch, run `npx expo-doctor`, rebuild dev clients and rerun the Maestro flows before shipping.

**Should I commit the `ios/` and `android/` folders?**
Not with Continuous Native Generation; config plugins and `app.config.ts` regenerate them. Commit them only if you hand-edit native code, then you own those changes on every upgrade.

**Should I use Expo UI (SwiftUI / Jetpack Compose components) or plain React Native views?**
Expo UI's SwiftUI and Compose APIs were marked stable in SDK 56 and gained virtualized lists in SDK 58. Use them for screens that should feel exactly native (settings forms, pickers, sheets); keep cross-platform RN views for custom branded screens. Mixing both is normal.

**How do I make the app feel premium rather than "a React Native app"?**
Native navigation (Router stacks and native tabs), large titles on iOS, platform sheets, Reanimated for gesture-driven motion, haptics on success, skeletons instead of spinners, and a real empty state on every list. Compare against [[Sleek Mobile App UI References]].

**What if the app is a phone companion to a desktop tool?**
Phase 3 becomes LAN pairing or a relay instead of Supabase sync. See [[Cross-platform Companion Apps]] and [[Mobile Companion Apps Build Guide]].

**How many EAS builds will this take?**
Expect roughly 10–20 development builds and 5–10 production builds for a first app. The free EAS tier has a monthly build allowance and a queue; a paid plan or local builds (`eas build --local`) help near launch (check current Expo pricing, **unverified**).

## Unverified / changes fast
- Expo SDK cadence after 58 (Expo has shipped three SDKs a year; SDK 59 not found as of 2026-11-27).
- SDK 59 version string in the upgrade commands is a placeholder until it ships.
- Export-compliance status for a TOTP-only app.
- Exact field names in `ExpoConfig` for SDK 58 (check `expo/config` types).
- `react-native-purchases` method names in Phase 4b and the `@react-native-community/netinfo` API are from general knowledge; check current docs.
- EAS free-tier build allowance and pricing.
- Expo Go for SDK 58 was "coming within weeks" in the 2026-10-15 changelog; check whether it has shipped.
- Store fees and Play rules change several times a year; see [[Store Fees and Alternative Distribution 2026]] and [[Shipping to the App Stores]].

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source Expo and React Native apps to read.
- [[Official Documentation Directory]] — Expo, RevenueCat, Supabase docs.
- [[Platform Policies and Guidelines Directory]] — App Review and Play policy pages.
- Expo SDK 58 changelog: https://expo.dev/changelog/sdk-58
- Expo "Create your first build": https://docs.expo.dev/build/setup/
- Apple upcoming requirements: https://developer.apple.com/news/upcoming-requirements/
- RFC 6238 (TOTP): https://www.rfc-editor.org/rfc/rfc6238

## Sources
- https://expo.dev/changelog/sdk-58 — SDK 58 contents, Node versions, R8 default (checked 2026-11)
- https://expo.dev/blog/how-to-upgrade-to-sdk-58 — upgrade notes (2026-11)
- https://docs.expo.dev/eas/json/ — eas.json fields (2026-11)
- https://docs.expo.dev/push-notifications/push-notifications-setup/ — push credentials (2026-11)
- https://www.revenuecat.com/docs/getting-started/installation/expo — RevenueCat in Expo (2026-11)
- https://docs.sentry.io/platforms/react-native/manual-setup/expo/ — Sentry in Expo (2026-11)
- https://posthog.com/docs/libraries/react-native — PostHog RN (2026-11)
- https://support.google.com/googleplay/android-developer/answer/14151465 — 12 testers, 14 days (2026-11)
- https://developer.android.com/google/play/requirements/target-sdk — API 36 requirement (2026-11)
- https://developer.apple.com/news/upcoming-requirements/ — Xcode 26 / iOS 26 SDK since 2026-04-28 (checked 2026-11-28)
- https://expo.dev/sdk — SDK 56 2026-05-21, SDK 57 2026-06-30 (2026-11-28)
- https://expo.dev/changelog/sdk-58.md — scene lifecycle, notification foreground default, File.write async, Router native tabs stable, Expo Go lag (re-checked 2026-12-01)

## Related
- [[Sleek Mobile App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Template - Expo Mobile App]] · [[Design Systems and Tokens]] · [[Cross-platform Companion Apps]]
- [[Mobile Frameworks]] · [[Mobile App Build Walkthrough with Flutter]] · [[Mobile Testing in Depth]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Full-stack Starter Template for a Solo Dev]] · [[Offline-first and Sync]] · [[Backend Services and Auth]] · [[In-app Purchases and Subscriptions]] · [[Push Notifications and Deep Links]] · [[Analytics Crash Reporting and Experiments]] · [[Shipping to the App Stores]] · [[Mobile Companion Apps Build Guide]] · [[App Development MOC]]
