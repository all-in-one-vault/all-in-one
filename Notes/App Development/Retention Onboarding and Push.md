---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, retention]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to keep mobile users after install: D1/D7/D30 benchmarks from several sources, the retention loop, a 5–7 screen onboarding blueprint, push permission priming code, respectful push templates, review prompts, churn and win-back tactics, and a week-by-week retention playbook."
use-when: ["designing onboarding for a new mobile app", "deciding when and how to ask for push permission", "writing push notifications users won't turn off", "diagnosing poor D1/D7/D30 retention", "planning cancellation and win-back flows"]
stack: [expo, react-native, ios, android, posthog]
level: intermediate
verified: 2026-11-27
---

# Retention, Onboarding and Push

> [!summary] TL;DR
> - **Median retention is low:** roughly 25% D1, 8–13% D7, 4–7% D30 across categories. Compare with your own category and history, not a single number.
> - **Day 0 and week 1 decide everything.** Optimise time-to-value (under ~60 s to the first "aha") before anything else.
> - **Onboarding:** 5–7 screens: promise → one personalising question → do the core action with sample data → result → sign-up only if there's something to save → closable paywall → contextual permission primer.
> - **Push:** your own primer screen first, after a value moment; never spend iOS's one-shot system prompt on first launch. Give an in-app settings screen with categories and frequency caps.
> - **Retention comes from investment:** saved data, history, linked devices, widgets. AI features and discounts don't fix a weak core loop.

## Use this note when
- You're designing the first-run experience or a push strategy.
- **Read instead:** [[Push Notifications and Deep Links]] for push and deep-link plumbing (APNs, FCM, Expo push, Universal Links); [[Onboarding Patterns That Work]] and [[First-Time User Experience]] for UI pattern detail; [[Retention Mechanics That Work]] and [[Core Loops, Progression and Rewards]] for game-style retention; [[Engagement Metrics and Benchmarks]] for metric definitions across products; [[Monetisation and Payments]] for the paywall.

## Retention benchmarks (rough)

| Source | Day 1 | Day 7 | Day 30 |
|---|---|---|---|
| UXCam 2026, all categories (median) | 25% | 8% | 4% |
| UXCam 2026, social apps | 40% | 18% | 12% |
| OneSignal (12 categories, 2024 data, via Stream) | 28.3% | 17.9% | 7.9% |
| Adjust (all verticals) | 26% | 13% | 7% |
| Phiture (2025–26 blend) | 25–26% | 11–13% | 5–7% |
| AppsFlyer (per-app average, D30 only) | – | – | iOS 3.7%, Android 2.1% |

**Category patterns:**
- Productivity and social apps retain best. Gaming drops fastest from D1 to D7.
- Braze puts D30 between about 1% and 15% by category, with News highest and Photo & Video lowest.

**Subscriber churn:**
- Most cancellations happen on **Day 0 and in month 1** (see [[Monetisation and Payments]]).
- That makes the first session and first week the priority.

### Metrics to watch

| Metric | Definition | Healthy direction |
|---|---|---|
| D1 / D7 / D30 retention | % of an install cohort active on day N | Up, per release |
| Stickiness | DAU ÷ MAU | 20%+ is good for most utilities (rule of thumb) |
| Time to value | Install → `aha_reached` | Down |
| Activation rate | % of installs reaching `aha_reached` in session 1 | Up |
| Push opt-in | Granted ÷ asked | Up without more prompts |
| Push opt-out / uninstall after campaign | Disables within 24 h | Down |
| Trial cancel on day 0 | % of trials cancelled the same day | Down |

## The retention loop

```mermaid
flowchart LR
    T[Trigger<br/>reminder the user chose,<br/>widget, desktop sync] --> A[Action<br/>core task in under 30 s]
    A --> R[Reward<br/>progress, streak, result]
    R --> I[Investment<br/>data, history, settings,<br/>linked devices]
    I --> T
```

For most small apps, the "investment" step is data the user doesn't want to lose: saved builds, workout logs, recipes, notes, presets, history synced across devices (see [[Offline-first and Sync]] and [[Cross-platform Companion Apps]]).

## Onboarding

**Apple HIG principles:**
- People should mostly learn an app by using it. Onboarding should be fast, fun and **optional**.
- Prefer contextual tips and interactive walkthroughs over one long tutorial.
- **Ask for permissions when the feature that needs them is first used,** not at launch.
- Don't explain system behaviour or put licence text in onboarding.

**Subscription-app reality:**
- Paywall vendors find onboarding the strongest place to convert. Personalising questions, a "building your plan" loader and social proof before the paywall all lift conversion (see [[Monetisation and Payments]]).
- Balance this against the HIG: keep it short, make every screen earn its place, and let users reach value fast.

### Onboarding blueprint (5–7 screens)

| # | Screen | Goal | Track |
|---|---|---|---|
| 1 | Promise + one visual | Confirm they're in the right place | `onboarding_started` |
| 2 | One personalising question ("What do you play?" / "What do you want to track?") | Tailor the first experience | `onboarding_step_completed` |
| 3 | Do the core action with sample data | Reach "aha" before sign-up | `aha_reached` |
| 4 | Result screen | Show the payoff | – |
| 5 | Sign up (only if there's something to save) | Keep their work | `signup_completed` |
| 6 | Paywall (closable) | Convert motivated users | `paywall_viewed` |
| 7 | Contextual permission pre-prompt (optional) | Push, only if it serves them | `push_prompt_shown` |

**Worked example (gaming loadout companion):**
1. "Plan every raid build in seconds" + screenshot.
2. "Which game?" (three logos).
3. Pre-filled sample loadout; the user swaps one item and sees stats change.
4. "Your build: +12% DPS" result card.
5. "Save it? Sign in with Apple / Google / email."
6. Paywall: "Unlimited builds, sync with your PC app".
7. On the Events tab later: "Want a reminder 15 min before raid reset?" → primer → system prompt.

**Checklist:**
- [ ] Time-to-value under about 60 s (first "aha" without signup if possible).
- [ ] Ask for sign-up only when there's something to save.
- [ ] Ask for each permission in context, with a one-line benefit.
- [ ] Every step tracked as a funnel (see [[Analytics Crash Reporting and Experiments]]).
- [ ] "Skip" works, and skipping doesn't punish the user.
- [ ] Onboarding state saved, so a killed app resumes where it left off.
- [ ] Returning users (reinstall, second device) skip onboarding after sign-in.

## Push notifications

**Rules:**
- **Consent is required** before sending any notification on iOS, and on Android 13+ (runtime permission). Apple also requires an **in-app settings screen** where users can change their choice.
- Use alerts, not notifications, for error messages (Apple HIG).
- Don't use Live Activities for marketing, spam or unsolicited messages (App Review **4.5.3**, 2026-06).
- iOS **provisional authorisation** delivers quietly to Notification Centre without a prompt; useful for low-stakes updates, then upgrade to full alerts once the user engages.

**Pre-permission priming:**
- Show your own explainer screen before the system prompt, tied to a concrete benefit and shown *after* a value moment.
- The iOS system prompt can be shown only once per install, so don't waste it on first launch.
- Vendors claim priming gives 2–3× higher opt-in. **Unverified.**

Not run — check before use. (API shape from memory; check the Expo docs for your SDK, and see [[Push Notifications and Deep Links]] for the full registration code.)
```tsx
// Priming flow with expo-notifications
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

export async function maybeAskForPush(showPrimer: () => Promise<boolean>) {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return registerToken();
  if (!current.canAskAgain) return null;            // denied before: link to Settings instead
  const wantsIt = await showPrimer();               // your own screen: "Get a reminder when your raid starts?"
  track("push_prompt_shown", { accepted_primer: wantsIt });
  if (!wantsIt) return null;                        // keep the one-shot system prompt for later
  const res = await Notifications.requestPermissionsAsync();
  track("push_permission_result", { granted: res.granted });
  return res.granted ? registerToken() : null;
}

async function registerToken() {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api.savePushToken(data);                    // store per device, delete on sign-out
  return data;
}
```

When permission was denied, link to the system settings:

Not run — check before use.
```tsx
import { Linking } from "react-native";
// "Notifications are off. Turn them on in Settings to get raid reminders."
const openSettings = () => Linking.openSettings();
```

**Opt-in benchmarks (vendor data):**
- Android about 85–91% vs iOS about 44–54%.
- Android's rate falls as more devices run Android 13+ (opt-in by default ended).

**Good practice:**
- Make notifications transactional or personally relevant: reminders the user set, replies, streaks they chose.
- Let users pick categories and frequency (Android notification channels map well to this).
- Respect quiet hours and time zones. Cap the frequency (for example at most 1 non-transactional push a day).
- Measure opt-outs and uninstalls after each campaign, not just opens.
- Remove push tokens on sign-out and account deletion.
- Never put personal or sensitive data in the payload; it shows on the lock screen.

### Push templates that respect users

| Type | Example | When |
|---|---|---|
| User-set reminder | "Daily review: 3 builds to check" | At the time they chose |
| Progress | "You're on a 7-day streak" | Once, at the milestone |
| Event | "Server maintenance ends in 15 min" | Only for things they follow |
| Re-engagement | "Your saved loadout has a new patch note" | Max once a week, only with real news |
| Trial ending | "Your trial ends tomorrow" | 24 h before (honest, and reduces refunds) |
| Sync / companion | "Your focus session on the PC just finished" | Only if they enabled it |

### Server-side frequency cap (sketch)

Not run — check before use.
```ts
// before sending any non-transactional push
async function canSendMarketingPush(userId: string, tz: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date()));
  if (hour < 9 || hour >= 21) return false;                               // quiet hours in the user's zone
  const sentToday = await db.countPushes(userId, { since: hoursAgo(24), kind: "marketing" });
  if (sentToday >= 1) return false;                                       // at most 1 per day
  const prefs = await db.getNotificationPrefs(userId);
  return prefs.marketing === true;                                         // explicit opt-in per category
}
```

## Other retention channels

| Channel | Use for | Notes |
|---|---|---|
| **Widgets** (iOS WidgetKit, Android widgets, `expo-widgets` on Android in SDK 58) | Glanceable state: today's plan, streak, server status | Often better than push: visible without interrupting |
| **App Intents / Shortcuts** (alpha `expo-app-intents`) | "Hey Siri, start raid timer" | Puts the app in system search |
| **Email** | Weekly summaries, receipts, win-back with real news | Needs sign-up and consent; easy to unsubscribe |
| **Desktop companion** | Same data on PC | Strong investment loop for gaming utilities |
| **In-app "What's new"** | Show shipped improvements | Shown once per version, skippable |
| **Review prompt** | Ratings feed store ranking | `StoreKit.requestReview` / Play In-App Review API, after a success moment; the OS rate-limits it |

Review prompt in Expo:

Not run — check before use.
```tsx
import * as StoreReview from "expo-store-review";
// call after a success moment, e.g. the 3rd saved loadout, never on launch
export async function maybeAskForReview(savedCount: number) {
  if (savedCount !== 3) return;
  if (await StoreReview.hasAction()) await StoreReview.requestReview();
}
```

## Retention playbook by week

| When | Lever |
|---|---|
| Day 0 | Fast time-to-value; sample data; save their first result |
| Day 1 | One reminder they opted into; email recap if they signed up |
| Days 2–7 | Contextual tips for the second and third key features; widgets; desktop/web sync |
| Week 2–4 | Progress summary; ask for a review after a success moment |
| Month 1+ | Ship visible updates; "What's new" screen; win-back only with real news |
| Cancellation | Survey, pause option, downgrade to free instead of deleting data |

## Churn and win-back

- **Most cancelled annual subscribers never return (95%),** so prevent churn instead of chasing it.
- **Cancellation flow:** you can't intercept store cancellation, but you can show a "Manage subscription" screen in-app with: pause (Google supports subscription pause), downgrade to monthly, or a one-question survey.
- **Billing failures:** enable grace periods; show "update your payment method" in-app during grace (see [[In-app Purchases and Subscriptions]]).
- **Win-back offers:** Apple supports win-back offers for lapsed subscribers (introduced in iOS 18, from general knowledge) and Google supports win-back offers on base plans; target only users who left for a reason you've since fixed.
- **Keep the data.** A lapsed user who still has their saved builds can come back in one tap.

## Decision guide

| Symptom | Likely cause | Try |
|---|---|---|
| Low D1 (< 20%) | Slow or confusing first session | Cut onboarding screens; sample data; measure time to `aha_reached` |
| OK D1, poor D7 | No reason to return | User-set reminders, widgets, sync, a second key feature |
| OK D7, poor D30 | Novelty wore off | Progress over time, history, regular content updates |
| High trial cancel on day 0 | Users cancel "to be safe" | Honest trial reminder push, longer trial test, show value before trial |
| Low push opt-in | Asking too early or without context | Primer after a value moment, provisional auth on iOS |
| High opt-out after campaigns | Irrelevant pushes | Categories, frequency caps, personalised triggers |

## Retention levers

- **Habit loop:** trigger (a notification the user chose), action (the core task), reward (progress or streak), investment (data and history that make leaving costly).
- **Win-back:**
  - most cancelled annual subscribers never return (95%), so prevent churn instead;
  - cancellation surveys, pause options and fixing billing failures (on Android especially) are worth doing.
- **Ship updates regularly.** Apple may now remove apps that aren't updated or don't attract users (4.3, 2026-06).
- **Home-screen presence:** widgets, App Intents/Shortcuts (Expo SDK 58 added `expo-widgets` on Android and alpha `expo-app-intents`) and a desktop companion keep the app in sight without push.

## Companion apps retain differently

A phone companion to a desktop app (a tray-tool remote, a desktop app's mobile client, a loadout planner synced with a PC app) doesn't need a daily habit of its own. Its retention is "is it still paired and does it still work when I reach for it?"

| Standard app metric | Companion equivalent |
|---|---|
| D1/D7/D30 active | % of paired devices that used the app in the last 7/30 days |
| Activation (`aha_reached`) | **Pairing completed** + first remote action succeeded |
| Push opt-in | Often irrelevant; widgets and quick actions matter more |
| Churn | Unpaired, uninstalled, or desktop app uninstalled |
| Re-engagement | Desktop app shows "Your phone isn't connected" after N days |

The desktop app is the best retention channel: a small "Phone: connected / last seen 12 days ago" line in its settings, and a "re-pair" button, bring people back without a single push.

## Making onboarding resumable

Not run — check before use.

```ts
// src/onboarding/state.ts — persist the step so a killed app resumes (Zustand + AsyncStorage)
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

type Step = "welcome" | "choose_game" | "try_sample" | "result" | "signup" | "paywall" | "done";

export const useOnboarding = create<{ step: Step; go: (s: Step) => void; skipAll: () => void }>()(
  persist(
    (set) => ({
      step: "welcome",
      go: (step) => set({ step }),
      skipAll: () => set({ step: "done" }),
    }),
    { name: "onboarding-v1", storage: createJSONStorage(() => AsyncStorage) },
  ),
);

// In app/_layout.tsx: if signed in and the server says the user has data, call skipAll()
// so reinstalls and second devices don't see onboarding again.
```

Bump the storage name (`onboarding-v2`) only when you *want* everyone to see a new onboarding.

## Worked example

**App:** the Expo phone companion for "ClipStack", an example Windows clipboard-history tray tool. Problem after launch: 60% of installs never pair, and paired users stop opening the app after week 2.

**Step 1 — define activation.** `aha_reached` = first snippet sent from the phone to the PC's clipboard. Funnel: `app_opened` → `pairing_started` → `pairing_completed` → `aha_reached`. PostHog shows the biggest drop at `pairing_started` → `pairing_completed`.

**Step 2 — fix the first session (4 screens).**

| # | Screen | Change |
|---|---|---|
| 1 | "Send text from your phone to your PC clipboard" + 5-second looping clip | Was a 3-page feature carousel |
| 2 | "Open ClipStack on your PC → Settings → Phone" with a screenshot of exactly that screen | Was a text instruction |
| 3 | QR scanner, with "Can't scan? Type the 6-digit code" fallback | Fallback is new; many PCs were across the room |
| 4 | "Tap a snippet" with the PC's real pinned snippets; success haptic + "Copied on PC" toast | First success inside 60 s |

Paywall moved from screen 2 to after the third successful send, when the user taps a Pro feature (searching the full synced history).

**Step 3 — troubleshoot pairing failures inside the app.** Most failures were Windows Firewall blocking the port or the phone being on a guest network. Add a "Not connecting?" sheet that checks reachability and says which case it is (see [[Cross-platform Companion Apps]]).

**Step 4 — week-2 drop: give it a home-screen presence instead of push.**
- Android: a home-screen widget with the 3 most-used snippets (Expo SDK 58 `expo-widgets` on Android; API details **unverified**, check the SDK docs) and a Quick Settings tile (needs a native module or config plugin).
- iOS (later): App Intents so "Send my meeting link to my PC" works from Shortcuts and Spotlight (alpha `expo-app-intents`).
- Push only for one category the user opts into: "New version of the PC app" (see [[Push Notifications and Deep Links]] worked example).

**Step 5 — desktop-side nudge.** If the phone hasn't connected for 14 days and the user is still running the desktop app, the tray menu shows "Phone not connected — reconnect?" once, dismissible forever.

**Step 6 — measure for 4 weeks.** Pairing completion and 30-day active paired devices, per app version. Targets for this example (not benchmarks): pairing completion from 40% to 70%; 30-day active paired devices from 25% to 45%.

## What great looks like (first-run and push acceptance bar)

- [ ] A new user reaches the defined "aha" in **≤ 60 s** with no account, measured on a fresh install by someone who has never seen the app.
- [ ] Onboarding has **≤ 7 screens**, a visible progress indicator, a working Skip, and resumes after the app is killed.
- [ ] Each screen passes the polish bar from [[Sleek Mobile App UI References]]: one message per screen, one primary button in the thumb zone, real UI or sample data instead of stock illustrations, motion that respects reduced motion.
- [ ] Every permission is asked **in context** after a primer; denial leaves the app fully usable with a Settings link where the feature lives.
- [ ] An **in-app notification settings screen** lists each category with a toggle, plus quiet hours; Android channels match the same categories.
- [ ] Notification text is useful on the lock screen **without opening the app**, contains no personal or sensitive data, and tapping opens the exact screen it talks about (cold start included).
- [ ] Non-transactional pushes are **capped server-side** (e.g. ≤ 1/day, quiet hours in the user's time zone) and every campaign reports opt-outs and uninstalls, not only opens.
- [ ] Returning users (reinstall, new phone) skip onboarding after sign-in and keep their data.
- [ ] Onboarding copy is localised and fits with 30–40% text expansion and the largest Dynamic Type size.

## Account-less start, account later

Asking for sign-up before value kills activation. A common pattern that keeps data safe:

1. Start with **local-only data** (SQLite) or an **anonymous backend session** (Supabase anonymous sign-ins, Firebase anonymous auth).
2. When the user has something worth keeping, offer "Save your progress" → Sign in with Apple / Google / email.
3. **Link** the anonymous identity to the new account (Supabase `linkIdentity` / `updateUser`, Firebase `linkWithCredential`) so data moves with it, or upload local rows on first sign-in.
4. On iOS, if you offer third-party sign-in, Sign in with Apple (or an equivalent privacy-preserving option) is required by guideline 4.8.

Clean up anonymous accounts that never convert (for example after 30 days) so your database and costs don't grow from drive-by installs. See [[Backend Services and Auth]].

## Push permission in Flutter and native iOS

Flutter with `firebase_messaging` (primer first, then the system prompt):

Not run — check before use.

```dart
// lib/push/push_permission.dart
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';

Future<bool> askForPushInContext(BuildContext context) async {
  final fm = FirebaseMessaging.instance;
  final current = await fm.getNotificationSettings();
  if (current.authorizationStatus == AuthorizationStatus.authorized) return true;
  if (current.authorizationStatus == AuthorizationStatus.denied) {
    // iOS will not show the prompt again: point to Settings from the UI instead
    return false;
  }
  final wants = await showModalBottomSheet<bool>(
    context: context,
    builder: (_) => const PushPrimerSheet(), // "Get a reminder 15 min before your class?"
  );
  if (wants != true) return false;
  final res = await fm.requestPermission(alert: true, badge: true, sound: true);
  return res.authorizationStatus == AuthorizationStatus.authorized ||
         res.authorizationStatus == AuthorizationStatus.provisional;
}

class PushPrimerSheet extends StatelessWidget {
  const PushPrimerSheet({super.key});
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text('Never miss a class', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          const Text('We will remind you 15 minutes before. You can change this any time in Settings.'),
          const SizedBox(height: 16),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Turn on reminders')),
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Not now')),
        ]),
      );
}
```

Native iOS provisional authorisation (quiet delivery without a prompt):

Not run — check before use.

```swift
import UserNotifications

func requestQuietNotifications() async -> Bool {
    let center = UNUserNotificationCenter.current()
    let settings = await center.notificationSettings()
    guard settings.authorizationStatus == .notDetermined else {
        return settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
    }
    // No system prompt: notifications go quietly to Notification Centre with Keep/Turn Off buttons
    return (try? await center.requestAuthorization(options: [.alert, .sound, .badge, .provisional])) ?? false
}
```

## Writing notifications people keep on

| Rule | Example (good) | Example (bad) |
|---|---|---|
| Lead with the specific thing | "Leg day: 4 exercises, about 45 min" | "Time to work out!" |
| Front-load the first ~40 characters (lock-screen truncation varies) | "Chess club starts in 15 min · Room 4" | "Hey! Don't forget that today there's…" |
| One action per push, deep-linked | Opens today's workout | Opens the home tab |
| Honest, no false urgency | "Your trial ends tomorrow. You won't be charged if you cancel today." | "LAST CHANCE!!! 🔥" |
| No sensitive data on the lock screen | "You have a new message" for a health or finance app | Message preview with a diagnosis or balance |
| Respect the user's language and time zone | Localised strings, sent at local 18:00 | 03:00 UTC for everyone |
| Group and collapse | One summary for 5 likes (`thread-id` on iOS, notification groups on Android) | Five separate buzzes |

Platform features worth using: iOS **interruption levels** (`passive`, `active`, `time-sensitive` — the last needs the Time Sensitive capability and must truly be urgent), iOS **notification summaries** respect `relevance-score`, Android **channels** with sensible default importance per category, and Android 16 progress-style "live update" notifications for ongoing tasks such as deliveries or rides (general knowledge, **unverified** API names).

## In-app messages and empty states (retention without push)

- **Empty states are onboarding.** The first view of every list should say what goes there and offer the one action that fills it, with sample content if possible ([[Illustration and Empty-State Art Direction]]).
- **Contextual tips:** show a one-line tip the first time a user reaches a feature, dismissible, never more than one per session.
- **"What's new" sheet:** once per version, 3 bullets max, each linking to the feature.
- **In-app messages from a tool** (PostHog surveys, Firebase In-App Messaging, Braze): target by behaviour ("used feature X 3 times, never used Y"), cap to one per session.

## Second worked example — a casual mobile game with weak D1

**Game:** an example Unity/Godot-built casual puzzle game. D1 is 22%, D7 5%. Session-1 funnel shows 35% of players quit during a 90-second tutorial.

1. **Cut the tutorial to play:** replace 6 instruction screens with the first 3 levels designed as teaching levels (one mechanic each, impossible to fail). Text hints appear only after 8 s of no input.
2. **First win in 20 seconds:** level 1 ends in one move with a big celebration ([[Game Feel and Juice]]).
3. **Defer everything else:** no account, no push prompt, no ads before level 5; rewarded ads only when the player chooses ([[Mobile Ad Monetisation]]).
4. **Give a reason to return tomorrow:** a daily puzzle and an energy-free "come back tomorrow for a free hint" promise, shown at session end.
5. **Push primer at the right time:** after the player finishes the first daily puzzle: "Want a ping when tomorrow's puzzle is ready?" Opt-in only; one push per day at the player's chosen time.
6. **Measure:** D1 and D7 by app version, tutorial completion, levels per session. Targets (illustrative): D1 30%+, tutorial completion 85%+.

Ethics check: no streak-loss guilt notifications, no fake timers, no dark-pattern "are you sure you want to quit?" loops ([[Dark Patterns and Ethical Monetization]]).

## Common AI mistakes on onboarding and push

| Mistake | Fix |
|---|---|
| Requests notification permission in `useEffect` on app start | Primer after a value moment |
| Builds a 10-screen carousel with stock illustrations | 4–7 screens, real UI, interactive first action |
| Forces sign-up on screen 1 | Account-less start, link later |
| Sends pushes from the client on a timer | Server-side scheduling (or local notifications for user-set reminders) with caps |
| Uses the same Android channel for everything | One channel per category so users can mute selectively |
| Forgets the Expo SDK 58 change: foreground notifications now show by default | Set a notification handler deliberately ([[Push Notifications and Deep Links]]) |
| Writes streak-guilt copy ("You'll lose everything!") | Supportive copy and streak freezes |
| No settings screen to change notification choices | Required by Apple for marketing pushes; good practice everywhere |

## Pitfalls
- **Permission wall on first launch.** Users deny everything before seeing value.
- **Long tutorials.** People skip them and still don't know what to do. Use sample data instead.
- **Streak guilt.** Aggressive "you'll lose your streak!" pushes trigger uninstalls; offer streak freezes (see [[Dark Patterns and Ethical Monetization]]).
- **Treating opens as success.** Track opt-outs and uninstalls after every campaign.
- **Forgetting returning users.** A reinstall should restore data after sign-in, not restart onboarding.
- **Measuring retention on debug or internal users.** Filter test accounts out of cohorts.

## Checklist
- [ ] `aha_reached` defined and tracked.
- [ ] Onboarding ≤ 7 screens, skippable, resumable.
- [ ] Push primer and in-app notification settings screen.
- [ ] Quiet hours and frequency caps on the server.
- [ ] Review prompt after a success moment.
- [ ] Widgets or sync planned for the second release.
- [ ] Cancellation/manage-subscription screen with pause or downgrade.
- [ ] D1/D7/D30 cohort dashboard by app version and source.
- [ ] Companion apps: pairing funnel tracked; desktop app shows phone connection status.

## FAQ

**What is a good D30 retention rate?**
Medians across categories sit around 4–7%; compare against your own category and your previous releases rather than one number. Utilities and companions should track active paired devices instead.

**When should I ask for push permission?**
After a value moment and from a screen where the benefit is obvious, with your own primer first. Never on first launch on iOS, because the system prompt shows only once.

**Should onboarding come before or after sign-up?**
Let users reach the first "aha" before asking them to sign up, and ask only when there's something to save.

**Is a paywall in onboarding bad for retention?**
Not if it's closable and comes after value. Vendors report onboarding paywalls convert best; measure both onboarding and feature-gate placements.

**Do widgets really help retention?**
They keep the app visible without interrupting, which suits utilities and companions. Treat them as a second-release feature once the core loop works.

**How do I win back cancelled subscribers?**
Mostly you don't: about 95% of cancelled annual subscribers never return. Put effort into billing-failure recovery, pause and downgrade options, and only send win-back offers when you've fixed the reason they left.

**Should I use streaks?**
Only if the core action is genuinely daily, and offer streak freezes. Guilt-driven streak pushes cause uninstalls; see [[Habit and Streak Design]].

**How many onboarding screens is too many?**
Beyond about 7, completion usually falls. Every screen should either personalise, demonstrate value or collect something the user needs.

**Local notifications or server push for reminders?**
User-set reminders at fixed times work best as local scheduled notifications (no server, work offline). Use server push for things the device can't know: new content, other users' actions, desktop job completion.

**How do I make onboarding look premium?**
Real product UI on each screen, one accent colour, large type, smooth page transitions and a haptic on the first success. Compare with [[Sleek Mobile App UI References]] and [[Onboarding Patterns That Work]].

**Should kids' apps use push?**
Only for things a parent set up, with parental controls, and never for marketing. Check Apple's Kids category rules, Play Families policy and COPPA / UK Children's Code.

## Unverified / changes fast
- Vendor claims on push-priming lift (2–3×).
- Opt-in rates by platform (vendor data).
- Stickiness "20%+" rule of thumb.
- Apple win-back offer details for 2026 (from general knowledge of iOS 18).
- `expo-store-review` API names (from memory).
- `expo-widgets` (Android) API shape in SDK 58; worked-example targets are illustrative.
- Android 16 progress-style live update notifications and lock-screen truncation lengths (general knowledge, not re-checked 2026-12-01).
- Supabase `linkIdentity` / Firebase `linkWithCredential` method names (general knowledge).

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — onboarding, paywall and settings screen layouts.
- [[Reference Repos - Mobile Apps]] — open-source apps with onboarding and notification settings to copy.
- [[Platform Policies and Guidelines Directory]] — Apple notification and Live Activity rules, Play notification policies.
- Apple HIG, Onboarding: https://developer.apple.com/design/human-interface-guidelines/onboarding
- Apple HIG, Managing notifications: https://developer.apple.com/design/human-interface-guidelines/managing-notifications
- Android notification runtime permission: https://developer.android.com/develop/ui/views/notifications/notification-permission
- Android app widgets overview: https://developer.android.com/develop/ui/views/appwidgets/overview

## Sources
- https://uxcam.com/blog/mobile-app-retention-benchmarks/ (checked 2026-11)
- https://getstream.io/blog/app-retention-guide (2026-11)
- https://www.braze.com/resources/articles/mobile-app-retention (2026-11)
- https://www.adjust.com/blog/what-makes-a-good-retention-rate/ (2026-11)
- https://phiture.com/mobilegrowthstack/managing-retention-rate-benchmarks-and-expectations/ (2026-11)
- https://developer.apple.com/design/human-interface-guidelines/onboarding.md (2026-11)
- https://developer.apple.com/design/human-interface-guidelines/managing-notifications.md (2026-11)
- https://doc.batch.com/guides-and-best-practices/orchestration/how-to-improve-the-push-opt-in-rate (2026-11)
- https://documentation.onesignal.com/docs/en/prompt-for-push-permissions.md (2026-11)
- https://www.plotline.so/blog/how-to-improve-push-notification-opt-in-rates (2026-11)
- https://www.mobiloud.com/blog/push-notification-opt-in-rate (2026-11)
- https://www.pushwoosh.com/blog/increase-push-notifications-opt-in (2026-11)
- https://airship.com/?p=27774 (2026-11)
- https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/ (2026-11)
- https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026 (2026-11)
- https://expo.dev/changelog/sdk-58 (2026-11)
- https://docs.expo.dev/push-notifications/push-notifications-setup/ (2026-11)

- https://expo.dev/changelog/sdk-58.md — foreground notifications shown by default (2026-12-01)
- https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications (provisional authorisation, general knowledge)

## Related
- [[Sleek Mobile App UI References]] · [[Illustration and Empty-State Art Direction]] · [[Game Feel and Juice]] · [[Mobile Ad Monetisation]]
- [[Push Notifications and Deep Links]] · [[Monetisation and Payments]] · [[Analytics Crash Reporting and Experiments]] · [[Shipping to the App Stores]] · [[Indie Dev Playbook]] · [[Offline-first and Sync]] · [[Cross-platform Companion Apps]] · [[Onboarding Patterns That Work]] · [[Retention Mechanics That Work]] · [[UI Patterns That Keep Users]] · [[App Development MOC]]
