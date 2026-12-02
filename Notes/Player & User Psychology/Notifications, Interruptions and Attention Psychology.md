---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, notifications, interruptions, attention, push, permissions, quiet-hours]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "The psychology of notifications and interruptions (interruption cost and resumption, attention residue, notification fatigue, variable rewards, trust budgets) and how to design permission asks, notification types, timing, batching, quiet hours, frequency caps and copy for mobile apps, games, Discord bots, desktop tools and browser extensions, with a per-user notification budget scheduler (TypeScript), an Expo permission-priming flow, minors' defaults (Instagram Teen Accounts sleep mode, EU DSA guidelines) and examples for a habit app and a Discord reminder bot."
use-when: ["deciding when and how to ask for notification permission", "designing push, email, in-app, toast or Discord DM notifications", "users are disabling notifications or uninstalling after pushes", "setting frequency caps, quiet hours and digests", "building notifications for an app children may use"]
stack: [typescript, react-native, expo, discord-js, sql]
level: intermediate
verified: 2026-12-01
---

# Notifications, Interruptions and Attention Psychology

> [!summary] TL;DR
> - **Every notification spends trust.** It interrupts something the user chose to do. Interrupted work is resumed later — in one widely quoted study about 23 minutes later on average, with huge variation (Gloria Mark's workplace research) — and on-screen attention now shifts about every 47 seconds on average (Mark, 2016–2020 studies). Send only what is worth that cost.
> - **The test for every notification:** *Would the user be annoyed if they missed this?* If no, it belongs in an in-app inbox, a digest or nowhere.
> - **Ask for permission at a moment of value, after a priming screen** (iOS asks once per install; Android 13+ requires runtime `POST_NOTIFICATIONS`). iOS provisional authorisation delivers quietly to Notification Centre first — a good default for non-urgent apps.
> - **Starting caps:** at most 1 marketing/engagement push per day (often 2–4 per week is better), batch social events (one "3 people liked…" not three pushes), quiet hours 21:00–08:00 local by default, and back off automatically when a user ignores several in a row.
> - **Minors need quieter defaults.** Instagram Teen Accounts mute notifications 10 PM–7 AM and remind teens to leave after 60 minutes a day (Meta, v); EU DSA Art. 28 guidelines push for engagement notifications to be off by default for minors ([[Dark Patterns and the Law - Regulation Tracker]]).
> - **Measure the cost, not just the open rate:** track opt-outs, notification-disable rate, uninstalls within 24 h of a send, and long-term retention of notified vs holdout users.

## Use this note when

- You're designing push notifications, emails, in-app messages, desktop toasts, Discord DMs or pings.
- You're deciding when to ask for notification permission.
- Users turn off notifications or uninstall after sends.
- You need frequency caps, quiet hours, digests or a preference centre.
- **Read instead:** implementation of push and deep links → [[Push Notifications and Deep Links]] and [[Retention Onboarding and Push]]; backend fan-out, inbox and preferences → [[Notification System Backend - Inbox, Preferences and Fan-out]]; in-app toasts and alert UI → [[Notifications, Toasts and Alerts - Designing a Feedback System]]; Windows toasts → [[Notifications Settings Logging and System Integration]]; win-back messages → [[Churn, Lapsed Users and Win-back Psychology]]; streak reminders → [[Habit and Streak Design]].

---

## 1. The psychology of interruption

| Concept | What it says | Design meaning |
|---|---|---|
| **Interruption cost** | Interrupted tasks take time to resume; in Mark's workplace observation research, interrupted work was resumed the same day 81.9% of the time, after ~23 minutes on average (Gallup interview with Mark); a 2008 CHI paper with Gudith and Klocke is often cited for related figures (sources differ) | Each push can cost more than a second of the user's attention |
| **Attention shifting** | Average screen attention before switching fell from ~2.5 minutes (early 2000s) to ~47 seconds (2016–2020 studies) (Mark, TED interview) | Users are already fragmented; don't add to it carelessly |
| **Attention residue** | Part of attention stays on the previous task after switching (Leroy 2009) | Notifications during focused work hurt even if dismissed |
| **Variable reward** | Unpredictable rewards drive checking (Skinner; Eyal's "Hook") | Social notifications can create compulsive checking; use with care |
| **Notification fatigue / habituation** | Repeated low-value alerts get ignored, then disabled | Relevance falls with volume; cap and back off |
| **Alarm fatigue (healthcare research)** | When most alerts are false, people ignore true ones | Keep critical alerts rare so they still work |
| **Phantom vibrations / checking habits** | Many people check phones dozens of times a day; constant availability raises stress (Kushlev & Dunn 2015: fewer email checks → lower stress) | Batching and digests are better for users |
| **Autonomy (SDT)** | Control over what you get improves acceptance | Granular preferences, easy pause, snooze |
| **Reactance** | Pressure triggers resistance | Guilt copy ("You're letting your streak die!") backfires for many |

### 1.1 The value-to-interruption test

Score each notification type before shipping:

| Question | 0 | 1 | 2 |
|---|---|---|---|
| User asked for it (alarm, reminder they set)? | No | Implied | Explicitly |
| Time-sensitive (loses value within an hour)? | No | Within a day | Within an hour |
| Personal (about them or something they own)? | Generic | Relevant | Directly theirs |
| Actionable (they can do something now)? | No | Maybe | Yes, one tap |
| Would they be annoyed to miss it? | No | Somewhat | Yes |

**8–10:** push. **5–7:** push only if opted in to that category, or batch into a digest. **0–4:** in-app inbox or don't send.

---

## 2. Notification types and channels

| Type | Example | Default channel | Default on? |
|---|---|---|---|
| **Transactional** | Payment received, order shipped, password changed | Push + email | On (security ones can't be turned off) |
| **User-scheduled** | Reminders the user set, timers | Push / local notification | On (they asked) |
| **Social direct** | Someone replied to you, DM, friend request | Push (batched) | On, adjustable |
| **Social ambient** | Someone liked your post, friend is online | In-app; optional digest | Off or digest |
| **Game timers** | Crops ready, energy full | Local notification | Opt-in during play |
| **Engagement / re-engagement** | "Your plant misses you", "New levels!" | Push, max 1/day | Opt-in, conservative |
| **Marketing** | Sale, new product | Email (consented) / push opt-in | Off unless consented (UK PECR / EU ePrivacy for email) |
| **Critical/system** | Security alert, outage | Push + email | On |

Channels compared:

| Channel | Interrupts? | Good for | Notes |
|---|---|---|---|
| Mobile push | Yes | Time-sensitive, personal | iOS focus modes and summaries can delay (gk) |
| Local notification | Yes | Timers, reminders | No server; works offline |
| Email | Low | Receipts, digests, updates | Consent rules for marketing |
| In-app inbox / badge | No (until opened) | Everything non-urgent | Underused; cheap trust |
| Desktop toast | Yes | Finished tasks, downloads | Respect Focus Assist/Do Not Disturb and fullscreen games |
| Browser extension badge | Low | Counts, status | Preferable to `chrome.notifications` for most cases |
| Discord DM | Yes | Personal, opted-in reminders | DMs from bots feel intrusive; users can block |
| Discord channel ping | Yes, for many people | Events | `@everyone`/role pings sparingly; use opt-in roles |
| Roblox in-experience notification | Low–medium | Experience updates to followers | Roblox Experience Notifications have platform rules and caps (check docs) |

---

## 3. Permission asks

### 3.1 Platform facts (gk, check current docs)

- **iOS:** the system prompt can be shown once; after "Don't Allow" the user must change it in Settings. **Provisional authorisation** (`.provisional`, iOS 12+) delivers quietly to Notification Centre without a prompt; the user then chooses "Keep" or "Turn off". Time-sensitive and critical levels need entitlements/justification.
- **Android 13+ (API 33):** runtime permission `POST_NOTIFICATIONS`; older versions are on by default. If denied twice, the system stops showing the dialog (gk). Notification channels let users disable categories.
- **Web push:** browsers penalise permission prompts shown without a user gesture (Chrome's quieter permission UI for sites with low acceptance, gk).
- **Desktop:** Windows toasts need an AUMID/shortcut; users control per-app in Settings; Focus/Do Not Disturb suppresses banners.

### 3.2 Psychology of the ask

| Do | Why |
|---|---|
| Ask **after** the user experiences value (first reminder set, first order placed) | Context makes the benefit obvious (Fogg: prompt when motivation is high) |
| **Prime** with your own screen first explaining exactly what you'll send and how often | Avoids burning the one-time system prompt; sets expectations |
| Tie the ask to a user action ("Remind me at 7 PM" → then ask) | Permission feels like part of their choice |
| Offer **"Not now"** on the priming screen; re-offer later in context | Respects autonomy; keeps the system prompt unburned |
| Name **frequency** ("at most one a day") | Reduces fear of spam |

Typical opt-in rates differ hugely by app category and platform (Android pre-13 was opt-out). Benchmarks are vendor-published and vary; treat any single number as **unverified**.

### 3.3 Expo / React Native permission priming

Not run — check before use. Uses `expo-notifications` (check the current SDK's API; method names below follow recent Expo docs from general knowledge).

```tsx
// NotificationPrimer.tsx
import * as Notifications from "expo-notifications";
import { Platform, View, Text, Pressable } from "react-native";
import { useState } from "react";

type Props = { reason: string; frequency: string; onDone: (granted: boolean) => void };

export function NotificationPrimer({ reason, frequency, onDone }: Props) {
  const [busy, setBusy] = useState(false);

  async function enable() {
    setBusy(true);
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return onDone(true);
    if (!current.canAskAgain) {
      // The system prompt can't be shown again; send them to Settings with an explanation.
      setBusy(false);
      return onDone(false);
    }
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("reminders", {
        name: "Reminders you set",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const res = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true, provideAppNotificationSettings: true },
    });
    setBusy(false);
    onDone(res.granted);
  }

  return (
    <View style={{ padding: 24, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: "600" }}>Want a reminder?</Text>
      <Text>{reason}</Text>
      <Text style={{ opacity: 0.7 }}>{frequency} You can change this any time in Settings.</Text>
      <Pressable accessibilityRole="button" disabled={busy} onPress={enable}
        style={{ padding: 14, borderRadius: 10, backgroundColor: "#3b5bdb" }}>
        <Text style={{ color: "#fff", textAlign: "center" }}>Turn on reminders</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => onDone(false)} style={{ padding: 14 }}>
        <Text style={{ textAlign: "center" }}>Not now</Text>
      </Pressable>
    </View>
  );
}

// Usage: right after the user sets their first habit time.
// <NotificationPrimer reason="We'll remind you at 7:00 PM to do your 5-minute stretch."
//   frequency="One reminder a day, only on days you haven't done it yet." onDone={...} />
```

---

## 4. Timing, batching and caps

### 4.1 Starting values

| Rule | Starting value | Notes |
|---|---|---|
| Engagement pushes per user | ≤ 1/day; often 2–4/week | Tune by holdout test |
| Social pushes | Batch window 15–60 min; max 1 per batch | "Alex and 2 others replied" |
| Quiet hours | 21:00–08:00 local by default; user-editable | Stricter for minors (22:00–07:00 at least) |
| Back-off | After 3–5 ignored pushes in a row, halve frequency; after 10, stop engagement pushes | Resume when the user returns |
| Send-time | User's own habit time (when they usually open) | Learn per user; fall back to local evening |
| Win-back sequence | 2–4 messages over 30–90 days, then stop | [[Churn, Lapsed Users and Win-back Psychology]] |
| Game timers | Notify only for timers the player started; max 1 per session end | "Your crops are ready" once, not per crop |
| Discord pings | Role-based opt-in; at most one `@role` ping per event | Never `@everyone` for routine messages |
| Desktop toasts | Only on completion of user-started long tasks or errors needing action | Suppress during fullscreen apps/games |

### 4.2 Copy rules

| Do | Don't |
|---|---|
| Say what happened and why it matters ("Your export finished — 42 files") | Vague teasers ("Something's waiting for you…") |
| Use the user's own goal ("Time for your 5-minute stretch") | Guilt ("You're letting yourself down") |
| One clear action (deep link to the exact screen) | Open the home screen |
| Be specific about social events ("Sam replied to your comment") | Fake social proof ("People are talking about you!") |
| Kind streak reminders with an out ("Still time today — or use a freeze") | Threats ("Your streak will DIE") |

Guilt-heavy copy may raise short-term opens and long-term opt-outs (gk; Duolingo's playful-guilt owl is a known exception tied to brand, and even it offers controls).

---

## 5. Code: per-user notification budget scheduler (TypeScript)

Not run — check before use. Decides whether to send now, delay to after quiet hours, batch, or drop. Plug it in front of any push/email/DM sender ([[Notification System Backend - Inbox, Preferences and Fan-out]] covers fan-out and inbox storage).

```ts
// budget.ts
export type Category = "transactional" | "user_scheduled" | "social_direct" | "social_ambient" | "engagement" | "marketing";

export type Prefs = {
  timeZone: string;                    // IANA, e.g. "Europe/London"
  quietStart: number; quietEnd: number;  // hours 0–23 local, e.g. 21 and 8
  enabled: Partial<Record<Category, boolean>>;
  isMinor: boolean;
};

export type History = {
  sentToday: Partial<Record<Category, number>>;
  ignoredInARow: number;               // engagement/social pushes not opened
  lastEngagementAt?: number;
};

export type Decision =
  | { action: "send" }
  | { action: "delay"; until: number }
  | { action: "batch"; windowMs: number }
  | { action: "inbox_only"; reason: string }
  | { action: "drop"; reason: string };

const DAILY_CAP: Record<Category, number> = {
  transactional: Infinity, user_scheduled: Infinity,
  social_direct: 10, social_ambient: 0, engagement: 1, marketing: 1,
};

function localHour(now: number, tz: string): number {
  return Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(now));
}

function inQuietHours(hour: number, start: number, end: number): boolean {
  return start > end ? hour >= start || hour < end : hour >= start && hour < end;
}

function nextQuietEnd(now: number, prefs: Prefs): number {
  // Step forward in 15-minute increments until we leave quiet hours (simple and DST-safe).
  let t = now;
  for (let i = 0; i < 96; i++) {
    t += 15 * 60_000;
    if (!inQuietHours(localHour(t, prefs.timeZone), prefs.quietStart, prefs.quietEnd)) return t;
  }
  return now + 12 * 3_600_000;
}

export function decide(cat: Category, prefs: Prefs, hist: History, now = Date.now()): Decision {
  const critical = cat === "transactional";
  if (!critical && prefs.enabled[cat] === false) return { action: "inbox_only", reason: "category off" };

  // Minors: engagement and marketing pushes off by default; quiet hours at least 22–07.
  if (prefs.isMinor && (cat === "engagement" || cat === "marketing")) return { action: "inbox_only", reason: "minor default" };
  const qs = prefs.isMinor ? Math.min(prefs.quietStart, 22) : prefs.quietStart;
  const qe = prefs.isMinor ? Math.max(prefs.quietEnd, 7) : prefs.quietEnd;

  if (cat === "social_ambient") return { action: "inbox_only", reason: "ambient goes to inbox/digest" };

  const sent = hist.sentToday[cat] ?? 0;
  if (sent >= DAILY_CAP[cat]) return { action: "inbox_only", reason: "daily cap" };

  if (cat === "engagement") {
    if (hist.ignoredInARow >= 10) return { action: "drop", reason: "user ignores engagement pushes" };
    if (hist.ignoredInARow >= 4 && hist.lastEngagementAt && now - hist.lastEngagementAt < 2 * 86_400_000)
      return { action: "drop", reason: "back-off: every other day" };
  }

  if (!critical && cat !== "user_scheduled" && inQuietHours(localHour(now, prefs.timeZone), qs, qe)) {
    return { action: "delay", until: nextQuietEnd(now, { ...prefs, quietStart: qs, quietEnd: qe }) };
  }

  if (cat === "social_direct") return { action: "batch", windowMs: 15 * 60_000 };
  return { action: "send" };
}
```

Tests to write: quiet hours that cross midnight; DST changes (use a zone like `Europe/London` on the last Sunday of March/October); a minor never receives engagement pushes; the back-off triggers after the configured ignores ([[Habit and Streak Design]] has DST test patterns).

---

## 6. Platform-specific notes

| Platform | Advice |
|---|---|
| **Mobile games** | Local notifications for player-started timers only; one "ready" notification per timer group; no fake "Your village is under attack!" when it isn't |
| **Roblox** | Experience Notifications go to players who opted in; Roblox applies its own caps and rules (check the current docs); don't spam friend invites — [[Social Features - Invites, Parties and Friends in Roblox]] |
| **Discord bots** | Prefer ephemeral replies and opt-in roles; DMs only for things the user asked for (reminders, ticket updates); handle DM-disabled errors gracefully; never `@everyone` |
| **Desktop/tray tools** | Toasts only for completion of long tasks the user started, or errors needing action; suppress in fullscreen/game mode; a "do not disturb while gaming" toggle ([[Overlays, FPS Counters and Anti-Cheat Safety]] for fullscreen detection ideas) |
| **Browser extensions** | Badge text over notifications; notifications only for events the user opted in to; Chrome Web Store reviews notice spammy behaviour ([[Browser Extension Teardowns]]) |
| **Web apps/SaaS** | Email digests (daily/weekly) with per-category settings; in-app inbox; web push only after a clear opt-in on a relevant page |

---

## 6a. Notification inventory template

Before launch, list every message the product can send. Anything that doesn't fit this table doesn't ship.

| ID | Trigger | Category | Channel | Score (0–10, section 1.1) | Default on? | Cap | Quiet hours apply? | Deep link | Copy (example) | Owner |
|---|---|---|---|---|---|---|---|---|---|---|
| N01 | User-set reminder time reached, task not done | user_scheduled | Local push | 9 | Yes (they asked) | 1/day | No (user chose the time) | `/today` | "Time for your 5-minute stretch" | Product |
| N02 | Friend replied to your post | social_direct | Push (batched 15 min) | 8 | Yes | 10/day | Yes | `/post/{id}#reply` | "Sam replied: 'Nice build!'" | Product |
| N03 | New weekly content | engagement | Push | 5 | Opt-in | 1/week | Yes | `/whats-new` | "3 new levels in the Desert" | Growth |
| N04 | Payment failed | transactional | Email + push | 10 | Yes, can't disable | n/a | No | `/billing` | "Your payment didn't go through — update your card" | Billing |
| N05 | Weekly summary | engagement | Email digest | 6 | Opt-in | 1/week | n/a | `/stats` | "Your week: 4 sessions, 2 new records" | Growth |

Review the inventory quarterly: delete types with high disable rates and low action rates.

### 6b. Notification metrics (definitions)

| Metric | Definition | Use |
|---|---|---|
| Delivery rate | Delivered ÷ sent (provider receipts) | Technical health |
| Open / action rate | Opened (or deep-link reached) ÷ delivered | Relevance |
| Disable rate | Users who turned off a category or all notifications within 24 h of a send ÷ recipients | Cost |
| Uninstall-after-send | Uninstalls within 24 h ÷ recipients | Severe cost |
| Holdout lift | Retention (D7/D30) of notified group − holdout group | True value |
| Complaint rate | Support tickets / reviews mentioning notifications per 10k recipients | Qualitative cost |

---

## 7. Notifications and minors

- **Instagram Teen Accounts:** sleep mode on by default 10 PM–7 AM (notifications muted, DM auto-replies) and a reminder to leave after 60 minutes a day; under-16s need a parent to loosen protections (v: Meta Family Center and Instagram announcements, 2024–2025).
- **EU DSA Art. 28 guidelines (2025):** recommend that features like streaks and engagement-driving notifications be off by default for minors (see [[Dark Patterns and the Law - Regulation Tracker]] for the exact status).
- **UK Children's Code:** high-privacy defaults and no nudge techniques that encourage children to weaken protections or extend use.

**Defaults for under-18s:** engagement/marketing pushes off; quiet hours at least 22:00–07:00 (school nights earlier for under-13s: 20:00–07:00 is a reasonable starting point); social notifications from friends only; no streak-loss warnings at night.

---

## Decision guide

| If… | Do this |
|---|---|
| Opt-in rate is low | Move the ask after a value moment; add a priming screen; use iOS provisional |
| Opt-outs spike after a campaign | Cut frequency; check copy for guilt/hype; check relevance targeting |
| Users complain about "too many" | Batch social, cap engagement to ≤ 1/day, add a digest option |
| Important alerts get missed | Reduce noise elsewhere; separate channels/categories; allow critical alerts only for truly critical events |
| Desktop users disable toasts | Only notify on completion/errors; respect fullscreen and Focus |
| Discord members mute the bot | Move announcements to opt-in roles; stop DMs except requested reminders |
| Audience includes children | Minor defaults (section 7); parent visibility |

---

## What great looks like

- [ ] Every notification type passes the **value-to-interruption test** (≥ 8 for push).
- [ ] Permission asked **after a value moment** with a priming screen and "Not now".
- [ ] **Per-category preferences** in-app (and Android channels) plus a **pause all** option.
- [ ] **Quiet hours** in the user's time zone by default; stricter for minors.
- [ ] Social events **batched**; engagement pushes **capped** and **backed off** when ignored.
- [ ] Every push **deep-links** to the exact screen it mentions.
- [ ] An **in-app inbox** holds everything, so dropping a push never loses information.
- [ ] Copy is specific and kind — no guilt, no fake urgency.
- [ ] Metrics include **disable rate, opt-out rate and uninstall-after-send**, with a **holdout group** for engagement pushes.
- [ ] Desktop: no toasts in fullscreen games; extensions: badge before notifications.

---

## Worked example: a habit app's reminder system

**Situation.** A mobile stretching-habit app sends a daily 9 AM push to everyone and a "Don't break your streak!" push at 11 PM. 30% of users disable notifications in week one.

**Changes.**
1. **Ask after first habit set:** "We'll remind you at 7:00 PM, only on days you haven't stretched." Priming screen → system prompt. iOS: provisional by default if the user taps "Not now" (quiet delivery to Notification Centre).
2. **User-chosen time** replaces 9 AM; if no choice, learn the typical open hour over the first week.
3. **No reminder** if the habit is already done today (no "reminder to do what you did").
4. **Streak warning** moved to 7 PM, kind copy with the freeze option; never after 21:00.
5. **Budget scheduler** (section 5) in front of all sends; engagement pushes ≤ 1/day; back-off after 4 ignored.
6. **Holdout:** 10% of new users get no engagement pushes (reminders they set still fire) to measure true lift.

**Expected effects (to verify).** Lower disable rate (target < 15% in week one), equal or better D30 retention vs before; if the holdout retains as well as the notified group, engagement pushes aren't earning their cost.

---

## Worked example 2: a Discord reminder and events bot

**Situation.** A community events bot pings `@everyone` for every event and DMs every member a day before; members mute the channel and some servers remove the bot.

**Changes.**
1. **Opt-in roles** per event type (`/notify subscribe raids`); events ping only that role, once, 30 minutes before.
2. **DMs only on request:** `/remindme event:<id> before:1h`; handle `50007` (cannot send messages to this user) by falling back to an ephemeral notice next time they use the bot.
3. **Digest:** a weekly "This week's events" message posted once to an announcements channel, no ping.
4. **Quiet hours** per member (`/notify quiet 22-08`) using their stated time zone; reminders inside quiet hours are moved to the end, or dropped if the event has passed.
5. **Admin dashboard metric:** role subscription counts and mute signals (members leaving roles) per week.

**discord.js sketch (safe DM with fallback).** Not run — check before use.

```ts
import { Client, DiscordAPIError, RESTJSONErrorCodes } from "discord.js";

export async function safeDm(client: Client, userId: string, content: string, onFail: (reason: string) => Promise<void>) {
  try {
    const user = await client.users.fetch(userId);
    await user.send({ content, allowedMentions: { parse: [] } });   // never mass-mention in DMs
  } catch (e) {
    if (e instanceof DiscordAPIError && e.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser) {
      await onFail("dms_closed");     // remember; show an in-server ephemeral hint next time
    } else {
      throw e;
    }
  }
}
```

See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Features That Make a Great Bot]].

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Asking for notification permission on first launch | Low acceptance; burns the one-time iOS prompt | Ask after a value moment with a primer |
| Sending at a fixed server time (e.g. 9 AM UTC) | 3 AM for some users | User's local time; quiet hours |
| A push per like/comment | Fatigue, opt-outs | Batch and digest |
| Guilt or fake-urgency copy | Short-term opens, long-term opt-outs; dark pattern for minors | Specific, kind, actionable |
| No in-app record of notifications | Dropped pushes lose information | In-app inbox |
| Measuring only open rate | Hides the damage | Disable rate, uninstalls, holdout retention |
| `@everyone` from bots | Server-wide mute; bot removal | Opt-in roles |
| Same defaults for teens | Regulatory and wellbeing risk | Minor defaults |

## FAQ

**How many push notifications is too many?** It depends on value. For engagement messages, start at ≤ 1/day and test lower; transactional and user-scheduled messages don't count toward that cap.

**Should I use iOS provisional authorisation?** For apps where notifications are helpful but not urgent, yes — users see value before deciding. For alarms/reminders they explicitly set, ask directly with a primer.

**Do push notifications improve retention?** Relevant, personal ones usually do; generic ones often help short-term and hurt long-term. Only a holdout test tells you for your app.

**What's a good opt-in rate?** It varies widely by category and platform; compare with yourself over time rather than with vendor benchmarks.

**Can I send marketing pushes?** With consent and an easy opt-out; email marketing has explicit consent rules in the UK/EU (PECR/ePrivacy) and CAN-SPAM rules in the US.

**What about notification sounds and badges?** Badges are less interruptive and good for counts; sounds should be reserved for user-scheduled or critical events.

## Pitfalls

- Time-zone bugs send reminders at night; store IANA zones, not offsets.
- Duplicate sends from retries; use idempotency keys per notification.
- Deep links that open the wrong screen or a login wall waste the interruption.
- Badge counts that never clear train users to ignore them.
- Silent failures when tokens expire; prune invalid tokens and keep the inbox as the source of truth.
- Focus modes and OS summaries (iOS Scheduled Summary) can delay non-time-sensitive pushes; don't rely on exact delivery times for those (gk).

## Unverified / changes fast

- Gloria Mark's 23-minute figure: sources disagree on which study it comes from and stress the large variance; treat as illustrative.
- Platform permission behaviour (iOS provisional, Android 13, Chrome quiet UI, iOS summaries) is from general knowledge; check current docs.
- Roblox Experience Notifications caps and rules: check the current Creator docs (**unverified** here).
- DSA Art. 28 guideline wording on notifications for minors: summary only; see the regulation tracker.
- Research citations (Leroy 2009, Kushlev & Dunn 2015) are from general knowledge.

## Real-world references

- [[Consumer and Cool App Teardowns]] — Duolingo reminders and BeReal's single daily push.
- [[Browser Extension Teardowns]] — badges over notifications.
- [[Messaging and Community Platform Teardowns]] — Slack's notification preferences model.
- [[Platform Policies and Guidelines Directory]] — Apple, Google, Discord policy links.

## Sources

- Gloria Mark figures: news.gallup.com/businessjournal/23146 (interview); ted.com podcast transcript "Why a digital detox won't reset your attention span"; scienceblog.com "23 minutes return focus interruption" (checked 2026-12-01).
- Instagram Teen Accounts: familycenter.meta.com/instagram-safety; about.fb.com/news/2024/09/instagram-teen-accounts and 2025 update; techcrunch.com 2024-09-17 (checked 2026-12-01).
- Platform behaviour and other research: general knowledge, not re-checked on 2026-12-01.

## Related

- [[Player & User Psychology MOC]] · [[Retention Mechanics That Work]] · [[Habit and Streak Design]] · [[Churn, Lapsed Users and Win-back Psychology]]
- [[Digital Wellbeing and Healthy Engagement Design]] · [[Designing for Children and Teens - Developmental Psychology]] · [[Cooperation, Gifting and Social Play Psychology]]
- [[Push Notifications and Deep Links]] · [[Retention Onboarding and Push]] · [[Notification System Backend - Inbox, Preferences and Fan-out]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]]
