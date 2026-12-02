---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, analytics]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "What to measure in a mobile app and with which tools (PostHog, Mixpanel, Amplitude, Firebase, privacy-first options), crash reporting (Sentry vs Crashlytics), PostHog + Sentry setup for Expo and Flutter, a typed event schema, day-one dashboards, attribution, A/B testing discipline with sample-size maths, and privacy rules."
use-when: ["choosing an analytics or crash-reporting tool for an app", "setting up PostHog and Sentry in an Expo app", "designing an event schema before launch", "running a paywall or onboarding A/B test", "deciding whether you need attribution or ATT"]
stack: [posthog, sentry, firebase, crashlytics, expo, react-native, flutter, revenuecat]
level: intermediate
verified: 2026-11-27
---

# Analytics, Crash Reporting and Experiments

> [!summary] TL;DR
> - **Solo default:** PostHog (analytics, flags, experiments, surveys, replay on one free tier) + **Sentry** (crashes, with source maps). Firebase (Analytics + Crashlytics + Remote Config) if you're already on Google.
> - **Define a typed event schema before launch** and instrument the funnel: `app_opened` → `onboarding_completed` → `aha_reached` → `paywall_viewed` → `trial_started` → `purchase_completed`.
> - **Revenue truth comes from the server** (RevenueCat / store webhooks), not client events that can double-fire.
> - **Sentry without source maps is useless** for React Native; the Expo plugin uploads them for EAS builds, but EAS Update bundles need their own upload.
> - **A/B tests:** one hypothesis, primary metric chosen in advance, at least one full week, judged on LTV/revenue for monetisation tests. Small apps can't detect small lifts; test big changes.
> - **Privacy:** no personal data in event properties, honour an opt-out, disclose every SDK in privacy labels; ATT only if you track across other companies' apps.

## Use this note when
- You're choosing or wiring up analytics, crash reporting or experiments for a mobile app.
- **Read instead:** [[Analytics and Metrics for a Paid Desktop App]] and [[Desktop Testing Crash Reporting and CI]] for Windows apps; [[Observability Logs Metrics Traces and Uptime]] for backend monitoring; [[Engagement Metrics and Benchmarks]] for which numbers matter; [[Configuration and Feature Flags]] for flag design; [[Bug Triage Repro and Crash Dumps]] for fixing what Sentry finds.

Most tool comparisons online are written by the vendors themselves, so check current pricing pages.

## Product analytics

| Tool | Pricing basis | Free tier (as reported, verify) | Strengths |
|---|---|---|---|
| **PostHog** | Events (identified events cost more than anonymous ones) | 1M events/mo across products; mobile session replay ~2.5K recordings | All-in-one: analytics, replay, feature flags, experiments, surveys. Open source; EU or US cloud |
| **Mixpanel** | Monthly tracked users (MTUs) | Sources conflict (10K vs 100K MTUs) | Fast event and funnel analysis. SDKs for iOS, Android, RN, Flutter, Unity |
| **Amplitude** | MTUs | 10K MTUs, ~2M events (sources differ) | Mature mobile SDKs, retention analysis, mobile replay |
| **Firebase Analytics** | Free | Free | Pairs with Crashlytics, Remote Config, A/B Testing, FCM; BigQuery export |
| **Aptabase / TelemetryDeck** | Events | Small free tiers (**unverified**) | Privacy-first, no personal data, simple dashboards; good for privacy-sensitive apps like journals, health trackers and security tools |

- **PostHog:** at very high volume it gets expensive. One teardown estimates about $3.9K/mo at 51M identified events. **Unverified.**
- **Mobile replay:** PostHog's own roundup calls it web-first; Amplitude pitches itself as stronger for mobile. Both are vendor claims.
- **Expo SDK 58** added a PostHog integration, which lowers the setup cost for Expo apps.
- **Sensitive apps (journals, health, security tools):** use privacy-first analytics or none on sensitive screens, and never replay screens that show private entries or secrets (for security apps see [[Accessibility and UX of Security Apps]]).

## Crash reporting

| | Sentry | Firebase Crashlytics |
|---|---|---|
| Cost | Free tier + paid plans | Free for mobile apps |
| React Native | Source maps give readable JS stacks. Supports Hermes and the New Architecture | No RN source maps out of the box, so JS stacks stay minified |
| Flutter | Dart stacks, including obfuscated builds | Supported |
| Native iOS/Android | Yes (dSYM / ProGuard mapping upload) | Yes, the classic choice |
| Extras | Breadcrumbs, session replay, screenshots, performance, suspect commits, release health | Crash-focused: keys, logs, metadata, velocity alerts |
| Self-host | Yes (heavy) | No |

**Rule of thumb:** use Sentry for React Native/Expo and web, Crashlytics for native Firebase apps. Some teams run both. Other options: Bugsnag, Embrace (mobile-focused), Datadog RUM.

## Setup: PostHog + Sentry in Expo

Not run — check before use.
```sh
npx expo install posthog-react-native@4 expo-file-system expo-application expo-device expo-localization
npx @sentry/wizard@latest -i reactNative        # or: npx expo install @sentry/react-native
```

Not run — check before use.
```json
// app.json (Sentry Expo plugin uploads source maps during EAS builds)
{
  "expo": {
    "plugins": [
      ["@sentry/react-native/expo", { "url": "https://sentry.io/", "project": "my-app", "organization": "my-org" }]
    ]
  }
}
```

Not run — check before use.
```js
// metro.config.js
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
module.exports = getSentryExpoConfig(__dirname);
```

Not run — check before use.
```tsx
// app/_layout.tsx
import * as Sentry from "@sentry/react-native";
import { PostHogProvider } from "posthog-react-native";
import { Stack, usePathname, useGlobalSearchParams } from "expo-router";
import { useEffect } from "react";
import { usePostHog } from "posthog-react-native";

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  sendDefaultPii: false,                 // the wizard defaults to true; keep PII off unless you need it
  tracesSampleRate: 0.2,                 // 1.0 in dev, lower in production
  replaysSessionSampleRate: 0.0,
  replaysOnErrorSampleRate: 1.0,
  integrations: [Sentry.mobileReplayIntegration()],
});

function ScreenTracker() {
  const posthog = usePostHog();
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  useEffect(() => { posthog.screen(pathname, params); }, [pathname, params]);
  return null;
}

function RootLayout() {
  return (
    <PostHogProvider
      apiKey={process.env.EXPO_PUBLIC_POSTHOG_KEY!}
      options={{ host: "https://eu.i.posthog.com" }}   // or https://us.i.posthog.com
      autocapture={{ captureScreens: false }}          // screens are tracked manually above
    >
      <ScreenTracker />
      <Stack />
    </PostHogProvider>
  );
}
export default Sentry.wrap(RootLayout);
```

Session replay in PostHog's React Native SDK is off by default (`enableSessionReplay: false`). Turn it on deliberately, and mask text inputs. The `autocapture` prop name is from memory, so check the PostHog docs. Mobile replay in Sentry: mask all text and images by default on sensitive screens.

Tag Sentry events with the same user ID as everything else, and the release:

Not run — check before use.
```ts
Sentry.setUser({ id: supabaseUserId });            // no email
Sentry.setTag("plan", isPro ? "pro" : "free");
Sentry.addBreadcrumb({ category: "sync", message: "pull finished", data: { rows: 12 } });
```

## Setup: Sentry in Flutter (for comparison)

Not run — check before use.
```dart
// main.dart
import 'package:sentry_flutter/sentry_flutter.dart';

Future<void> main() async {
  await SentryFlutter.init(
    (o) {
      o.dsn = const String.fromEnvironment('SENTRY_DSN');
      o.tracesSampleRate = 0.2;
      o.sendDefaultPii = false;
    },
    appRunner: () => runApp(const ProviderScope(child: App())),
  );
}
// Build with --obfuscate --split-debug-info=build/symbols and upload symbols with sentry-dart-plugin.
```

## Event schema (copy and adapt)

Naming: `object_action` in snake_case, past tense, no personal data in properties. Define events in one file so the names can't drift.

| Event | When | Key properties |
|---|---|---|
| `app_opened` | Cold start | `source` (push/deeplink/organic), `app_version` |
| `onboarding_started` | First onboarding screen | `variant` |
| `onboarding_step_completed` | Each step | `step` (int), `step_name` |
| `onboarding_completed` | Last step | `duration_s` |
| `signup_completed` | Account created | `method` (apple/google/email) |
| `aha_reached` | The core value moment (define it!) | `feature` |
| `paywall_viewed` | Paywall shown | `placement` (onboarding/feature_gate/settings), `offering_id` |
| `paywall_closed` | Dismissed without buying | `placement`, `seconds_visible` |
| `trial_started` / `purchase_completed` | From the purchase callback (client) and RevenueCat webhook (server) | `product_id`, `period`, `price_usd`, `is_trial` |
| `subscription_cancelled` / `subscription_expired` | Server-side from webhooks | `product_id`, `reason` |
| `push_prompt_shown` / `push_permission_result` | Pre-prompt and system prompt | `granted` (bool), `os_version` |
| `ai_request_sent` / `ai_request_failed` | Each AI call | `model`, `tokens_in`, `tokens_out`, `cost_usd`, `error` |
| `feature_used` | Key features | `feature`, `count_in_session` |
| `sync_failed` | Sync push/pull error | `stage`, `error_code` |
| `account_deleted` | Deletion completed | – |

Not run — check before use.
```ts
// src/lib/analytics.ts: a typed wrapper so event names and properties can't drift
import type PostHog from "posthog-react-native";

type Events = {
  onboarding_step_completed: { step: number; step_name: string };
  paywall_viewed: { placement: "onboarding" | "feature_gate" | "settings"; offering_id: string };
  purchase_completed: { product_id: string; period: "week" | "month" | "year" | "lifetime"; price_usd: number; is_trial: boolean };
  aha_reached: { feature: string };
  ai_request_sent: { model: string; tokens_in: number; tokens_out: number; cost_usd: number };
};

export function track<E extends keyof Events>(ph: PostHog, event: E, props: Events[E]) {
  ph.capture(event, props);
}

// identify with your backend user id, never with an email as the distinct id
export const identify = (ph: PostHog, userId: string, plan: "free" | "pro") =>
  ph.identify(userId, { plan });
```

Person properties worth setting: `plan`, `signup_method`, `first_seen_version`, `acquisition_source`. Keep emails out of analytics unless you truly need them.

Server-side events (for revenue truth) with the PostHog Node SDK:

Not run — check before use.
```ts
// server/analytics.ts
import { PostHog } from "posthog-node";
const ph = new PostHog(process.env.POSTHOG_KEY!, { host: "https://eu.i.posthog.com" });

export async function trackServer(userId: string, event: string, props: Record<string, unknown>) {
  ph.capture({ distinctId: userId, event, properties: props });
  await ph.flush();                       // serverless: flush before the function returns
}
// In the RevenueCat webhook: trackServer(event.app_user_id, "purchase_completed", { product_id, price_usd, is_trial })
```

## What to track (minimum viable event plan)

1. **Activation:** `onboarding_started` / `onboarding_completed` and the first "aha" action, defined per app.
2. **Monetisation:** `paywall_viewed` (with placement), `trial_started`, `purchase_completed`, cancellations (from RevenueCat webhooks). See [[Monetisation and Payments]].
3. **Retention:** D1/D7/D30 cohorts by acquisition source and app version.
4. **Push:** pre-prompt shown, accepted, system prompt allowed, per OS version (see [[Retention Onboarding and Push]]).
5. **Quality:** crash-free sessions, ANRs, app-start time (see [[Performance and App Size]]).
6. **AI cost per user** if you have AI features (see [[Building with AI]]).

**Privacy:** keep event names stable, never put personal data in event properties, honour an in-app analytics opt-out, and disclose analytics SDKs in privacy labels and the Data safety form (see [[Shipping to the App Stores]]). If you track across other companies' apps or sites on iOS, you need App Tracking Transparency consent. In the EU/UK, analytics that isn't strictly necessary may need consent; see [[GDPR and Data Protection for Small Apps]].

Opt-out toggle:

Not run — check before use.
```tsx
// Settings screen
const posthog = usePostHog();
<Switch value={!optedOut} onValueChange={(on) => { on ? posthog.optIn() : posthog.optOut(); setOptedOut(!on); }} />
```

## Dashboards to build on day one

| Dashboard | Insight type | Question it answers |
|---|---|---|
| Activation funnel | Funnel: `app_opened` → `onboarding_completed` → `aha_reached` → `paywall_viewed` → `trial_started` | Where do new users drop? |
| Retention | Retention: first event `app_opened`, return event `feature_used` | Is the core loop sticky? |
| Paywall by placement | Trend of `paywall_viewed` vs `purchase_completed`, broken down by `placement` | Which paywall placement earns? |
| Release health | Sentry crash-free sessions by release | Did the last build break something? |
| AI spend | Sum of `cost_usd` per day, per plan | Are free users costing too much? |
| Sync health | `sync_failed` by `error_code` and app version | Is offline sync breaking? |

**Alerts:** crash-free sessions below 99% on the latest release; a new issue affecting more than 1% of users; AI spend above a daily threshold; webhook failures.

## Attribution (where installs came from)

- **Organic only?** Skip attribution SDKs. Use App Store Connect's source breakdown, Play Console acquisition reports, and campaign links (`?utm_source=` on your website, Custom Product Pages on iOS).
- **Running paid ads?** Use an MMP (AppsFlyer, Adjust, Branch, Singular) or Apple's **SKAdNetwork / AdAttributionKit** and Google's Install Referrer. These add privacy disclosures and possibly an ATT prompt.
- Firebase Dynamic Links shut down on 2025-08-25 (see [[Push Notifications and Deep Links]]).

## A/B testing and feature flags

| Test type | Tools |
|---|---|
| **Store listing** | iOS Product Page Optimization, Play Store Listing Experiments (see [[App Store Optimisation]]) |
| **Paywall and pricing** | RevenueCat Experiments or Superwall. Pick one owner per test |
| **In-app UX and features** | PostHog experiments and flags, Firebase Remote Config + A/B Testing, Amplitude/Mixpanel experiments |

Not run — check before use.
```tsx
import { useFeatureFlag } from "posthog-react-native";
const variant = useFeatureFlag("onboarding-v2");
if (variant === undefined) return null;          // flags still loading
return variant ? <OnboardingV2 /> : <OnboardingV1 />;
```

**Discipline:**
- one hypothesis and a primary metric chosen in advance;
- run tests long enough for the result to be meaningful (at least one full week, to cover weekday/weekend patterns);
- judge monetisation tests on LTV or revenue, not on raw conversion;
- remove the flag and dead code when the test ends.

### How big a test do you need?

Rough sample size per variant for a two-variant conversion test (95% confidence, 80% power):

```text
n per variant ≈ 16 × p × (1 − p) / (Δ)²
  p = baseline conversion, Δ = absolute lift you want to detect
Example: paywall conversion p = 0.05, detect +1 point (0.05 → 0.06):
  n ≈ 16 × 0.05 × 0.95 / 0.0001 ≈ 7,600 paywall views per variant
```

If you get 200 paywall views a week, you can only detect large effects (several points). Test bold changes (hard vs soft paywall, trial vs no trial), not button colours.

**Firebase Remote Config cost:** fetches above 100K/day are charged from 2026-09-01. Cache configs on the client.

A small calculator so you (or an agent) can check a test plan before starting it:

Not run — check before use.

```ts
// sampleSize.ts — two-proportion test, 95% confidence (z=1.96), 80% power (z=0.84)
export function samplePerVariant(baseline: number, absoluteLift: number): number {
  const p1 = baseline, p2 = baseline + absoluteLift;
  const pBar = (p1 + p2) / 2;
  const zA = 1.96, zB = 0.84;
  const num = (zA * Math.sqrt(2 * pBar * (1 - pBar)) + zB * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2;
  return Math.ceil(num / (absoluteLift ** 2));
}

// samplePerVariant(0.05, 0.01) ≈ 8,150 — close to the rule of thumb above
// weeks needed = samplePerVariant(...) * 2 / weeklyPaywallViews
```

## Choosing a setup by app type

| App | Analytics | Crashes | Replay | Experiments |
|---|---|---|---|---|
| Consumer subscription app (Expo) | PostHog | Sentry | PostHog, 1–5% sampled, inputs masked | RevenueCat Experiments for paywalls, PostHog flags for UX |
| Companion to a desktop tool or game | PostHog (anonymous until pairing) | Sentry | Off | PostHog flags |
| Journal, health tracker or security tool | None, or privacy-first counts (Aptabase/TelemetryDeck) | Sentry with scrubbing, or opt-in only | **Never** | Remote config for kill switches only |
| Native Firebase app | Firebase Analytics | Crashlytics | — | Firebase A/B Testing |
| Kids' or health app | Minimum necessary, no third-party tracking | Sentry, PII off | Off | Avoid |

## Worked example

**App:** a private mood-and-habit journal (Expo). Selling point: "No tracking." Need: know when it crashes, and roughly how many people use backup export, without collecting anything that identifies users or what they wrote.

**Step 1 — decide what not to collect.** No product analytics SDK. No session replay. No entry text, mood scores, habit names or tags anywhere in telemetry. Write this list into the privacy policy and the project note.

**Step 2 — Sentry with scrubbing.** Keep crash reporting but strip everything that could hold user data.

Not run — check before use.

```ts
// src/lib/sentry.ts
import * as Sentry from "@sentry/react-native";

const SENSITIVE = /(entry|journal|mood|note|habit|tag|backup)/i;

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  sendDefaultPii: false,
  tracesSampleRate: 0,              // no performance tracing in a privacy app
  enableAutoSessionTracking: true,  // crash-free rate without user identity
  attachScreenshot: false,
  attachViewHierarchy: false,       // view hierarchy can include on-screen text
  beforeBreadcrumb(crumb) {
    if (crumb.category === "ui.input" || crumb.category === "console") return null;
    if (crumb.message && SENSITIVE.test(crumb.message)) return null;
    return crumb;
  },
  beforeSend(event) {
    delete event.user;              // never send user context
    if (event.request) delete event.request.data;
    for (const ex of event.exception?.values ?? []) {
      if (ex.value && SENSITIVE.test(ex.value)) ex.value = "[scrubbed]";
    }
    return event;
  },
});
```

Also turn on server-side data scrubbing in the Sentry project settings, and choose the EU data region if most users are in the UK/EU.

**Step 3 — opt-in, not opt-out.** For this app, first launch shows "Send anonymous crash reports? (Your entries are never included)" with **Off** as the default, stored locally. Call `Sentry.init` only if the user opted in.

**Step 4 — feature counts without an SDK.** A tiny endpoint on an existing licence or API server you already run that accepts `{ event: "backup_exported", app_version }` with no IDs, rate-limited per IP, and stores only daily counts (no IP logging). That's enough to see whether backup export is used.

**Step 5 — privacy labels.** Apple: "Crash Data — not linked to the user, not used for tracking" (only when opted in). Google Data safety: "Crash logs, optional, not shared". Be exact; reviewers compare with the SDKs in the binary.

**Step 6 — verify.** Trigger `Sentry.captureException(new Error("test journal entry: felt great today"))` from a debug menu in a release build; confirm the event arrives with the message scrubbed and no user block.

## What great looks like (telemetry acceptance bar)

- [ ] **Every event in the schema fires exactly once** per action, verified in the tool's live/debug view (PostHog activity, Firebase DebugView) on both platforms before release.
- [ ] **One user ID everywhere:** analytics `distinct_id`, Sentry `user.id`, RevenueCat `app_user_id` and the backend user ID are the same opaque ID (never an email).
- [ ] **Readable stacks** for JS, Dart and native frames on a forced crash in a release build and in an OTA update.
- [ ] **Release health gates rollouts:** a staged rollout is halted if crash-free sessions on the new version fall below the previous version by > 0.5 points.
- [ ] **No personal or sensitive data** in event names, properties, breadcrumbs, replay or logs; tested with a fake email and a fake secret.
- [ ] **Consent matches the region and the label:** opt-out (or opt-in where required) works and stops network calls; App Privacy labels, Data safety form and privacy manifests list every SDK.
- [ ] **Dashboards answer the five day-one questions** (activation, retention, monetisation, quality, cost) without writing a query.
- [ ] **Each experiment has a written plan** (hypothesis, metric, sample size, end date) before it starts, and a decision note after.
- [ ] **Telemetry fails silently:** offline, blocked or opted-out analytics never slows startup or throws.

## Consent and law side by side (summary, not legal advice)

| Topic | EU / EEA | UK | US |
|---|---|---|---|
| Product analytics on device | ePrivacy: storage/access on the device generally needs consent unless strictly necessary; GDPR lawful basis for the processing | PECR similar; the Data (Use and Access) Act 2025 added some exemptions for analytics cookies/similar tech (**unverified** detail for apps) | No federal consent rule; state privacy laws (California CCPA/CPRA and others) require notice and opt-out of "sale/sharing" |
| Cross-app tracking for ads | Consent (and ATT on iOS) | Consent (and ATT on iOS) | ATT on iOS; opt-out rights under state laws |
| Crash reporting | Usually legitimate interest if minimal and disclosed (**unverified**; get advice for health/finance) | Same | Notice in privacy policy |
| Children | GDPR-K age of consent 13–16 by country | Age Appropriate Design Code | COPPA (under 13); state app-store age laws (Texas SB 2420 and others) |

Practical default for a small app: minimal first-party analytics, no ads SDKs, a clear Settings toggle, and a first-launch consent prompt for EU/UK users if anything beyond strictly necessary telemetry is collected. See [[GDPR and Data Protection for Small Apps]].

## Privacy manifests and SDK disclosures (iOS)

- Apple requires a **privacy manifest** (`PrivacyInfo.xcprivacy`) declaring collected data types and the reasons for using "required reason" APIs (for example `UserDefaults`, file timestamps, system boot time). Commonly used third-party SDKs must ship their own signed manifests (general knowledge from Apple's 2024 rollout; check the current list).
- Expo: declare app-level entries in `app.config.ts` under `ios.privacyManifests`; libraries ship theirs. Flutter: add `ios/Runner/PrivacyInfo.xcprivacy`.
- App Store Connect shows a privacy report built from all manifests; compare it with your App Privacy answers before submitting.

Not run — check before use.

```ts
// app.config.ts fragment — app-level privacy manifest entries (Expo)
ios: {
  privacyManifests: {
    NSPrivacyAccessedAPITypes: [
      {
        NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
        NSPrivacyAccessedAPITypeReasons: ["CA92.1"], // access info from the same app only
      },
    ],
    NSPrivacyCollectedDataTypes: [],              // fill to match your App Privacy answers
    NSPrivacyTracking: false,
  },
},
```

## Flutter setup: typed events with PostHog or Firebase

Not run — check before use.

```dart
// lib/analytics/events.dart — one place for event names and properties
sealed class AppEvent {
  String get name;
  Map<String, Object> get props;
}

class PaywallViewed extends AppEvent {
  PaywallViewed(this.placement, this.offeringId);
  final String placement; // onboarding | feature_gate | settings
  final String offeringId;
  @override String get name => 'paywall_viewed';
  @override Map<String, Object> get props => {'placement': placement, 'offering_id': offeringId};
}

class LevelCompleted extends AppEvent {
  LevelCompleted(this.level, this.seconds, this.hintsUsed);
  final int level, seconds, hintsUsed;
  @override String get name => 'level_completed';
  @override Map<String, Object> get props => {'level': level, 'seconds': seconds, 'hints_used': hintsUsed};
}

// lib/analytics/analytics.dart
import 'package:firebase_analytics/firebase_analytics.dart';

class Analytics {
  Analytics(this._fa);
  final FirebaseAnalytics _fa;
  bool enabled = true;

  Future<void> track(AppEvent e) async {
    if (!enabled) return;
    try {
      await _fa.logEvent(name: e.name, parameters: e.props);
    } catch (_) {/* telemetry must never crash the app */}
  }

  Future<void> setEnabled(bool on) async {
    enabled = on;
    await _fa.setAnalyticsCollectionEnabled(on);
  }
}
```

Firebase event names: ≤ 40 characters, letters/digits/underscores, and reserved prefixes (`firebase_`, `google_`, `ga_`) are not allowed (general knowledge, **unverified** current limits).

## Native crash reporting quick setup

| Platform | Minimal setup | Symbol upload |
|---|---|---|
| iOS (Sentry) | `SentrySDK.start { $0.dsn = ...; $0.sendDefaultPii = false }` in `App.init` | dSYMs via `sentry-cli debug-files upload` in a build phase or Fastlane |
| iOS (Crashlytics) | `FirebaseApp.configure()` | Run-script phase uploads dSYMs |
| iOS (first-party) | **MetricKit** `MXMetricManager` subscriber for crash, hang, launch and disk-write diagnostics from real users | Symbolicated by Xcode Organizer |
| Android (Crashlytics) | Gradle plugin + `firebase-crashlytics` | Mapping file uploaded automatically by the plugin for R8 builds |
| Android (Sentry) | `io.sentry.android.gradle` plugin | ProGuard/R8 mapping uploaded by the plugin |
| Android (Play) | Play Console Android vitals and pre-launch report | Upload `mapping.txt` with the bundle (AGP does this inside the `.aab`) |

## Rollout gating with release health

1. Ship with a **staged rollout** (Play 5–10%; App Store phased release over 7 days).
2. Watch Sentry/Crashlytics **crash-free sessions per release** and Play **user-perceived ANR rate** for 24–48 h.
3. **Halt** if the new version is worse than the last by your threshold (Play: "Halt rollout"; App Store: pause phased release). For JS-only regressions in Expo, roll back with `eas update:rollback` or republish the previous update.
4. Fix, bump the build number, and restart the rollout. Write a one-line note in the project log.

## Second worked example — an indie Flutter puzzle game

**App:** an example Flutter puzzle game with 300 levels, rewarded hints and a remove-ads purchase. Questions: where do players quit, which levels are too hard, and does an easier level 12 improve D7 retention?

1. **Stack:** Firebase Analytics + Crashlytics (free, native Firebase fit) and Remote Config for difficulty parameters; no session replay.
2. **Events:** `level_started {level}`, `level_completed {level, seconds, hints_used}`, `level_failed {level, attempts}`, `hint_used {level, source: rewarded|purchased}`, `iap_purchased {product_id}` (revenue truth from Play/App Store server notifications or RevenueCat).
3. **Difficulty funnel:** a funnel `level_started` (level 10) → `level_completed` (level 15). Find the level with the biggest drop-off and the highest `attempts`.
4. **Remote Config test:** parameter `level12_moves` (default 18, variant 22). Firebase A/B Testing assigns 50/50; primary metric D7 retention, secondary `level_completed` at level 20. Sample size check with the calculator above before starting.
5. **Crash triage:** Crashlytics velocity alert; Dart obfuscation symbols uploaded with `flutterfire` CLI / `firebase crashlytics:symbols:upload` (**unverified** exact command).
6. **Privacy:** if the game targets children, disable ad personalisation and analytics features that are not allowed for child-directed apps, and review [[Mobile Ad Monetisation]] and Play Families policy.

## Common AI mistakes with analytics code

| Mistake | Fix |
|---|---|
| Uses the user's email as `distinct_id` | Opaque backend user ID |
| Tracks `screen_viewed` with the full URL including query params with tokens | Strip params or allow-list them |
| Calls `track` inside render functions | Fires on every render; track in effects or handlers |
| Sends revenue from the client only | Webhook-driven server events |
| Leaves `sendDefaultPii: true` from the wizard | Set it to `false` and disclose any PII you do send |
| Turns on session replay for all users unmasked | Off by default; sampled and masked where justified |
| Invents new event names per feature ("clickedProBtn2") | Add to the typed schema with `object_action` naming |
| Forgets to filter internal/test users | Set a person property `is_internal` and filter it in every insight |

## Pitfalls
- **Source maps must match the release.** Sentry's Expo plugin uploads them in EAS builds, but EAS Update bundles need their own upload step (see Sentry's EAS Update guide).
- **`sendDefaultPii: true`** (the wizard default) sends IP addresses and user context. Turn it off unless you've disclosed it.
- **Anonymous → identified:** call `identify` right after sign-in, or pre-signup events won't join the user's history.
- **Double counting purchases:** client events can fire twice on retries. Treat RevenueCat webhooks as the source of truth for revenue.
- **Feature flags on first launch** load asynchronously. Decide what to show while `undefined`.
- **Test accounts in cohorts.** Filter your own and reviewers' accounts out.
- **Tracking everything.** Autocapture floods you with noise and cost; track the schema and a few extras.
- **Session replay of sensitive screens.** Mask inputs; exclude private-content, payment and account screens entirely.
- **Peeking at experiments daily and stopping when it looks good.** Decide duration up front.

## Checklist
- [ ] Event schema in one typed file; reviewed for personal data.
- [ ] `identify` after sign-in with the backend user ID (same ID in RevenueCat and Sentry).
- [ ] Sentry receives a test crash with a readable stack from a release build.
- [ ] Source maps / dSYMs / mapping files uploaded in CI, including OTA updates.
- [ ] Funnel, retention, paywall, release-health and AI-spend dashboards created.
- [ ] Alerts on crash-free rate and new issues.
- [ ] Analytics opt-out in Settings; privacy label and Data safety updated.
- [ ] Security apps: `beforeSend`/`beforeBreadcrumb` scrubbing tested with a fake secret.

## FAQ

**PostHog or Firebase Analytics for a new Expo app?**
PostHog if you want flags, experiments, surveys and replay in one tool with an EU region; Firebase if you already use Firebase services and want free unlimited analytics. Either is fine for a small app.

**Do I need both Sentry and Crashlytics?**
No. For React Native and Expo, Sentry gives readable JS stacks with source maps; Crashlytics fits native Firebase apps.

**Why are my Sentry stack traces minified?**
Source maps weren't uploaded for that release or OTA update. EAS builds upload via the Expo plugin; `eas update` bundles need a separate upload step.

**Do I need an ATT prompt for PostHog?**
Not for first-party analytics that isn't linked to other companies' data for advertising. You need ATT only when you track users across other companies' apps or websites.

**How long should an A/B test run?**
At least one full week, and until you reach the sample size you calculated in advance. Don't stop early because it looks good.

**What should I measure first after launch?**
The activation funnel, D1/D7 retention, paywall conversion by placement, and crash-free sessions. Everything else can wait; see [[Engagement Metrics and Benchmarks]].

**Can a privacy app use analytics at all?**
Yes, if it's minimal, disclosed and ideally opt-in: anonymous counts and scrubbed crash reports. Never session replay. See [[Privacy, Safety and Prompt Injection Defences]] for related rules.

**Where does revenue data come from?**
RevenueCat or store server notifications via webhooks, sent to analytics from the server. Client purchase events are for funnels only.

**How do I check events before release?**
Use PostHog's live events view or Firebase DebugView (`-FIRDebugEnabled` launch argument on iOS, `adb shell setprop debug.firebase.analytics.app <package>` on Android), walk the main flow, and tick each schema event.

**Do I need a privacy manifest if I use Expo?**
Yes for app-level required-reason API use; libraries ship their own. Check App Store Connect's privacy report after upload.

**When should I halt a rollout?**
When crash-free sessions or ANR rate for the new version are clearly worse than the previous version after 24–48 h at the first stage. Decide the threshold before shipping.

## Unverified / changes fast
- PostHog pricing at high volume and free-tier limits; Mixpanel/Amplitude free tiers (sources conflict).
- PostHog `autocapture` prop name and `optIn`/`optOut` method names (from memory).
- Aptabase/TelemetryDeck free tiers.
- Sample-size rule of thumb (Lehr's approximation; use a calculator for real decisions).
- Sentry React Native option names `attachViewHierarchy` and `enableAutoSessionTracking` for the current SDK major.
- Consent table entries (UK Data (Use and Access) Act exemptions, legitimate interest for crash data) are summaries, not legal advice; check current guidance.
- Firebase event-name limits, Crashlytics Flutter symbol-upload command and privacy-manifest reason codes are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source apps showing analytics and crash wiring.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — what release-health alerts are for.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why apps holding secrets keep telemetry minimal.
- [[Official Documentation Directory]] — PostHog, Sentry and Firebase docs.
- Sentry React Native data scrubbing: https://docs.sentry.io/platforms/react-native/data-management/sensitive-data/
- PostHog React Native docs: https://posthog.com/docs/libraries/react-native
- Apple App Tracking Transparency: https://developer.apple.com/documentation/apptrackingtransparency

## Sources
- https://posthog.com/docs/libraries/react-native (checked 2026-11)
- https://posthog.com/compare/best-mobile-app-analytics-tools (vendor, 2026-11)
- https://posthog.com/blog/posthog-vs-mixpanel (vendor, 2026-11)
- https://amplitude.com/compare/posthog-vs-mixpanel (vendor, 2026-11)
- https://amplitude.com/compare/best-posthog-alternatives-mobile-apps.md (vendor, 2026-11)
- https://dev.to/beton/posthog-pricing-teardown-2026-57oo (2026-11)
- https://docs.sentry.io/platforms/react-native/manual-setup/expo/ (2026-11)
- https://sentry.io/for/mobile/ (2026-11)
- https://sentry.io/for/react-native/ (2026-11)
- https://sentry.io/resources/sentry-vs-crashlytics-mobile-developers-guide (vendor, 2026-11)
- https://uxcam.com/blog/sentry-vs-crashlytics (2026-11)
- https://www.g2.com/compare/google-firebase-crashlytics-vs-sentry (2026-11)
- https://firebase.google.com/pricing — Remote Config fetch charges (2026-11)
- https://expo.dev/changelog/sdk-58 — PostHog integration (2026-11)
- https://www.revenuecat.com/docs/tools/experiments-v1/experiments-overview-v1 (2026-11)
- https://superwall.com/features/ab-testing (2026-11)
- https://firebase.google.com/support/dynamic-links-faq — Dynamic Links shutdown (2026-11)

- https://developer.apple.com/documentation/bundleresources/privacy-manifest-files (general knowledge, not re-fetched)
- https://docs.expo.dev/guides/apple-privacy/ (general knowledge, not re-fetched)
- https://firebase.google.com/docs/analytics/debugview (general knowledge, not re-fetched)

## Related
- [[Mobile Ad Monetisation]] · [[Mobile Testing in Depth]] · [[Shipping to the App Stores]]
- [[Monetisation and Payments]] · [[Retention Onboarding and Push]] · [[In-app Purchases and Subscriptions]] · [[Backend Services and Auth]] · [[App Store Optimisation]] · [[Performance and App Size]] · [[Engagement Metrics and Benchmarks]] · [[Configuration and Feature Flags]] · [[Observability Logs Metrics Traces and Uptime]] · [[GDPR and Data Protection for Small Apps]] · [[App Development MOC]]
