---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, notifications, toasts, alerts, feedback, accessibility, ux-writing]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to design one consistent feedback system for an app or game: which surface to use (inline, toast, banner, dialog, badge, inbox, OS notification), severity and colour roles, timing and stacking rules, wording, screen-reader live regions, and copy-paste code for React/Tailwind, WinUI/WPF, Windows App SDK notifications, SwiftUI, Compose, Roblox and Discord."
use-when: ["deciding whether a message should be a toast, banner, inline message, dialog or OS notification", "building a toast/snackbar component or a notification centre", "setting auto-dismiss times, stacking and queueing rules", "making status messages work with screen readers", "designing in-game notifications or Roblox toasts", "replying to Discord interactions with the right visibility"]
stack: [html, css, tailwind, react, winui, wpf, xaml, csharp, swiftui, kotlin, compose, luau, roblox, discord-js]
level: intermediate
verified: 2026-12-01
---

# Notifications, Toasts and Alerts — Designing a Feedback System

Every app talks back: "Saved", "Couldn't connect", "Update ready", "Your friend joined", "Quest complete". When each screen invents its own way to say these things, users miss the important ones and are nagged by the trivial ones. This note gives one **feedback system**: a small set of surfaces, a severity scale, timing rules and wording rules that every message in the product follows.

The per-component behaviour (keyboard map, ARIA roles) of a single toast or dialog is in [[UI Component Behaviour Specs - Navigation, Overlays and Data]]; the server side of a notification inbox (fan-out, preferences, digests) is in [[Notification System Backend - Inbox, Preferences and Fan-out]]; push delivery and deep links on mobile are in [[Push Notifications and Deep Links]].

> [!summary] TL;DR
> - **Pick the surface by "where is the user's attention, and must they act?"** Feedback about something the user just did goes **next to it (inline)**. Brief confirmations go in a **toast**. Persistent conditions (offline, trial ending, licence invalid) go in a **banner**. Only decisions that block progress get a **dialog**. Things that happen while the user is away go to an **inbox / badge / OS notification**.
> - **Four severities, one colour each, always with an icon and words:** info (neutral/blue), success (green), warning (amber), error (red). Never colour alone.
> - **Toast timing:** about 4–6 s for short text, +1 s per extra 10 words, max ~10 s; pause on hover and focus; **never auto-dismiss** an error the user must act on or a toast whose only copy of information is in it. Undo toasts live at least 5–8 s.
> - **One toast region, max 3 visible, newest closest to the edge it appears from, de-duplicate identical messages** ("Saved ×3", not three toasts).
> - **Screen readers:** status → `role="status"` (polite), errors that need action → `role="alert"` (assertive). The live region must exist in the DOM **before** the message is inserted. WCAG 2.2 SC 4.1.3 (status messages) and 2.2.1 (timing adjustable) apply.
> - **OS notifications are a privilege:** ask for permission only after the user does something that needs it, let them pick categories, and never send marketing through a channel built for alerts.

## Use this note when
- You are about to show "something happened" to the user and you are not sure where it should go.
- You are building the toast/snackbar component, a banner component, or a notification bell + inbox for an app, website, desktop tool, Discord bot dashboard or game.
- You need timings, stacking limits, colours or wording rules for feedback.
- Read instead: [[Forms and Validation UX]] for field-level errors; [[Illustration and Empty-State Art Direction]] for full-page error and offline states; [[Game UI Types and HUD Design]] for combat feedback (hit markers, damage numbers); [[Retention Onboarding and Push]] for push-notification strategy and frequency; [[Notifications Settings Logging and System Integration]] for Windows notification plumbing in desktop apps.

## 1. The feedback surfaces

| Surface | What it is | Attention cost | Lives for | Use for | Never use for |
|---|---|---|---|---|---|
| **Inline message** | Text + icon next to the thing it is about (field, card, row, button) | Low | Until the condition changes | Validation, a row that failed to sync, "Copied" next to a copy button | Global events the user can't see the source of |
| **Button / control state** | The control itself changes: spinner, tick, label "Saved" | Lowest | 1–2 s, then back to idle | Save, copy, follow, add-to-cart confirmations | Errors that need explanation |
| **Toast / snackbar** | Small floating card at a screen edge, auto-dismisses | Low–medium | 4–10 s | Confirmation of an action whose result is off-screen ("Moved to Archive · Undo"), background job finished | Errors that need a decision, critical info, long text, anything with more than one action |
| **Banner (page or app)** | Full-width strip at the top of the app or page, stays until resolved or dismissed | Medium | Until resolved | Offline, read-only mode, trial ending, licence problem, maintenance window, "New version ready · Restart" | One-off confirmations |
| **Info bar / callout** | Coloured block inside a section | Low | Static | Contextual warnings ("These settings affect all users") | Transient events |
| **Dialog (modal)** | Blocks the UI until answered | High | Until answered | Destructive confirmations, unsaved-changes, consent, "Update requires restart now" with deadline | "Saved!", tips, marketing, errors the user can't do anything about |
| **Badge / dot** | Count or dot on an icon or tab | Low | Until seen | Unread counts, new items in a tab, available update | Severity (a red dot is not an error message) |
| **Inbox / notification centre** | A list behind a bell icon; history of events | Pull, not push | Days–weeks | Mentions, comments, assignments, payouts, things that happened while away | Things the user needs right now |
| **OS notification** (Windows toast, macOS/iOS/Android notification, Web Notification) | Shown by the operating system, even when the app is in the background | High (interrupts other apps) | OS controlled | Time-sensitive events for the user: download finished, message received, timer done, "your match is ready" | Marketing, "we miss you", anything the user did not opt into |
| **Email / push digest** | Batched summary | Very low | Permanent | Weekly summaries, low-urgency activity | Security events (send those immediately) |
| **In-game notification** | Toast, ticker, centre-screen banner or diegetic cue | Varies | 1.5–5 s | Achievements, quest updates, loot, server messages | Shop pop-ups mid-combat |

### Decision guide

| If… | Then use | Example |
|---|---|---|
| The message is about one field, row or control | **Inline** next to it | "Licence key must be 25 characters" |
| The user just clicked and the result is visible on the same control | **Control state** (spinner → tick) | Save button shows ✓ Saved for 1.5 s |
| The user acted and the result is off-screen or the item disappeared | **Toast** with optional single action | "Conversation archived · Undo" |
| A long job the user started finished while they're still in the app | **Toast** with "View" | "Export ready · Open folder" |
| A condition persists and affects everything | **Banner** at the top | "You're offline. Changes will sync when you reconnect." |
| The user must decide before continuing, or data will be lost | **Dialog** | "Discard unsaved changes?" |
| Something happened while the user was away or in another part of the app | **Badge + inbox** | Bell with "3" |
| It is time-sensitive and the app is probably not in front | **OS notification** (opted in) | "Your build finished in 4m 12s" |
| It is low-urgency and recurring | **Digest** | Weekly stats email |
| It is a game reward or progress | **In-game toast/banner**, queued away from combat | "Achievement unlocked: First Blood" |

**Rule of thumb:** move the message as close as possible to where the user is looking, and pick the lowest attention cost that still gets it seen.

## 2. Severity scale and visual language

Use exactly four severities (plus "neutral") everywhere: toasts, banners, inline messages, info bars and inbox items share them.

| Severity | Meaning | Icon | Light theme (text on tint) | Dark theme (text on tint) | Default surface | Auto-dismiss? |
|---|---|---|---|---|---|---|
| **Neutral** | Plain fact | none or `info` | text `#18181B` on `#F4F4F5` | text `#FAFAFA` on `#27272A` | toast | yes |
| **Info** | Useful, no action needed | `info` (i in circle) | `#1E40AF` on `#EFF6FF`, border `#BFDBFE` | `#93C5FD` on `#172554` | banner, toast | yes (toast) |
| **Success** | It worked | `check-circle` | `#166534` on `#F0FDF4`, border `#BBF7D0` | `#86EFAC` on `#052E16` | control state, toast | yes |
| **Warning** | Might go wrong, act soon | `alert-triangle` | `#92400E` on `#FFFBEB`, border `#FDE68A` | `#FCD34D` on `#422006` | banner, inline | no (banner) |
| **Error / danger** | Failed or blocked; user must act | `x-circle` / `alert-octagon` | `#991B1B` on `#FEF2F2`, border `#FECACA` | `#FCA5A5` on `#450A0A` | inline, banner, dialog | **no** |

The hex pairs are Tailwind v4 palette values (red-800 on red-50 and so on); all text-on-tint pairs above pass 4.5:1 by a wide margin (they are in the 6–10:1 range). If you use the vault's own palette, map these roles to the semantic tokens in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] instead.

**Visual rules**
- Toasts in sleek UIs are usually **neutral surfaces** (the elevated surface colour, 1 px border, shadow) with only the **icon** tinted by severity. Full-colour toasts (green box) look dated and shout. Use the tinted background for banners and info bars, not toasts.
- An error banner is the only place a strong red fill is acceptable, and even then a tinted fill with a red icon and left border usually reads as calmer and more professional.
- Pair severity icon + title word for screen-reader and colour-blind users: "Error: Payment failed" or a visually hidden "Error:" prefix.
- Elevation: toasts and snackbars are floating (shadow level 3–4 in M3 terms), banners are in the page flow (no shadow, push content down), info bars are flat.
- Radius follows your control scale: toasts 8–12 px, banners 0 (full-bleed) or 8 px (inset), info bars 6–8 px.

## 3. Toast anatomy and layout

```
┌───────────────────────────────────────────────────┐
│ [icon]  Title (one line, 14px semibold)        [×]│
│         Description (≤ 2 lines, 13–14px muted)    │
│         [Action]                                  │
└───────────────────────────────────────────────────┘
```

| Part | Spec |
|---|---|
| Width | 320–420 px desktop (356 px is a common default); full width minus 16 px margins on phones |
| Padding | 12–16 px |
| Icon | 16–20 px, aligned to the first line of text |
| Title | One line, 14 px semibold, sentence case, no full stop |
| Description | Optional, ≤ 2 lines, 13–14 px muted |
| Action | **At most one** text button ("Undo", "View", "Retry"); a second action means it should be a dialog or banner |
| Close | 24–32 px hit area, always present when duration > 6 s or when an action exists, `aria-label="Dismiss notification"` |
| Position (desktop web/app) | Bottom-right (most common) or top-right; bottom-centre for snackbars (Material). Pick one per product |
| Position (mobile) | Bottom, above the tab bar / FAB and above the safe-area inset; top on iOS-style apps only if it doesn't cover navigation |
| Position (game) | Top-centre or upper-right for rewards; never over the crosshair, minimap or health |
| Offset from edge | 16–24 px; respect `env(safe-area-inset-*)` |
| Enter | 150–250 ms slide 8–16 px + fade, decelerate easing; exit 100–150 ms fade (see [[Motion and Micro-interactions]]) |
| Reduced motion | Fade only, no slide |
| Z-order | Above page content and drawers; **below** modal dialogs, or render toasts inside the top-layer too so they stay visible over a modal |

### Stacking and queueing
- **Max 3 visible.** Extra toasts wait in a queue (FIFO) or collapse into a stack ("+2 more").
- **Newest nearest the anchored edge** (bottom-right region → newest at the bottom). Older ones move away.
- **De-duplicate:** same key within the visible window → update the existing toast and show a count (×3) instead of a new one.
- **Replace progress toasts in place:** "Uploading 3 files…" → "Uploaded 3 files" (same toast id, no flicker).
- **Pause all timers on hover and on keyboard focus** of any toast in the region, and while the window is hidden (`document.visibilityState === "hidden"`), so messages are not missed when the user tabs away.
- **Swipe to dismiss** on touch (horizontal swipe, threshold ~ 45 % of width or a flick).
- **Don't stack modal + toast for the same event.** One surface per event.

## 4. Timing rules

| Message | Duration | Why |
|---|---|---|
| Control-state confirmation (✓ Saved) | 1–2 s, then revert | The user is already looking at it |
| Toast, title only (≤ 6 words) | 4 s | Short to read |
| Toast with description | 5–7 s | ~ 200–250 words per minute reading speed plus time to notice |
| Toast with an action (Undo) | 6–10 s, or until dismissed | Time to decide; undo must not vanish while reaching for it |
| Error the user must act on | **No auto-dismiss** → use inline, banner or a persistent toast | WCAG 2.2.1 Timing Adjustable |
| Banner | Until the condition is resolved; dismissible ones stay dismissed for that condition | Persistent conditions |
| OS notification | Let the OS decide; on Windows use `scenario` only for real alarms/reminders/calls | System rules |
| Game reward toast | 2.5–4 s; achievement banner 3–5 s | Quick reads during play |

**Formula** (if you want one): `duration_ms = clamp(4000, 2000 + words × 300, 10000)`; add 3 s if there is an action. Compose's `SnackbarDuration.Short` and `.Long` are 4 s and 10 s (Compose source, re-check), and Sonner's default toast duration is 4 s; both sit inside this range.

**Accessibility:** WCAG 2.2 SC 2.2.1 (Level A) requires that time limits can be turned off, adjusted or extended, unless the content is purely informational and also available elsewhere. In practice: every message that auto-dismisses must either be non-essential, or also recorded somewhere persistent (notification centre, activity log, the changed UI itself). Offer a "Keep notifications on screen longer" setting in apps where toasts carry real information (some screen-reader users and people with cognitive disabilities need it).

## 5. Wording

| Rule | Bad | Good |
|---|---|---|
| Say what happened, in past tense, with the object | "Success!" | "Invoice sent to Acme Ltd" |
| Errors: what failed + why (if known) + what to do | "Error 500" | "Couldn't save changes. Check your connection and try again." + Retry |
| No blame, no jokes in errors | "Oops! You broke it" | "That file is too large (max 25 MB)" |
| Actions are verbs | "OK" | "Undo", "View", "Retry", "Restart now" |
| Don't repeat the button label | "Saved successfully. The item has been saved." | "Saved" |
| Use the user's words, not internal ones | "Webhook 4xx from upstream" | "Slack didn't accept the message. Reconnect Slack in Settings." |
| Numbers and names, not "item(s)" | "1 item(s) deleted" | "Deleted 3 photos" (use ICU plurals, see [[Localisation Layout - RTL and Text Expansion]]) |
| Notifications from others: actor + verb + object | "New activity" | "Priya commented on Q3 roadmap" |
| OS notifications: title = what, body = detail | "MyApp" / "Something happened" | "Export finished" / "report-2026-12.pdf · 4.2 MB" |

Keep titles under ~40 characters so they survive translation (+30–40 % length in German) and narrow screens.

## 6. Accessibility

| Need | How |
|---|---|
| Screen readers announce status | Container with `role="status"` (implicit `aria-live="polite"`, `aria-atomic="true"`), present in the DOM at page load. Insert messages into it |
| Urgent errors | `role="alert"` (assertive). Use sparingly: it interrupts whatever is being read |
| Don't steal focus | Toasts never move focus. Dialogs do (and return it on close) |
| Reach the toast action by keyboard | Provide a hotkey to jump to the toast region (Sonner uses Alt+T) or put the action somewhere persistent too (Undo also in the Edit menu / Ctrl+Z) |
| Time to read | Pause on hover/focus; global setting for longer durations; no auto-dismiss for errors (SC 2.2.1) |
| Status messages are programmatically exposed | SC 4.1.3 Status Messages (AA): messages that are not focused must be announced via live regions |
| Interruptions | SC 2.2.4 (AAA): users can postpone or suppress interruptions — a "Do not disturb" or "Pause notifications" setting satisfies it |
| Colour | Icon + text label for severity; contrast ≥ 4.5:1 for text, 3:1 for the icon and border (SC 1.4.11) |
| Motion | Respect `prefers-reduced-motion`: fade, no slide/bounce |
| Desktop native | WinUI `InfoBar` and Windows App SDK notifications are exposed to Narrator; in WPF raise `AutomationPeer.RaiseNotificationEvent` (or set a `LiveSetting` on a text block and raise `LiveRegionChanged`) |
| Mobile native | iOS: `AccessibilityNotification.Announcement("…").post()` (SwiftUI, iOS 17+) or `UIAccessibility.post(notification: .announcement, …)`; Android/Compose: snackbars are announced by the Material3 host; custom views use `Modifier.semantics { liveRegion = LiveRegionMode.Polite }` |

## 7. The notification centre (inbox)

When events pile up (comments, mentions, payouts, reports, friend requests), give them a home:

- **Bell icon** in the top bar (web/desktop) or a tab (mobile), with an **unread count badge** (cap at "9+" or "99+").
- **Panel:** 360–420 px popover on desktop, full screen on mobile. Tabs: **All / Unread / Mentions** (or per category). Header actions: "Mark all as read", settings cog.
- **Row:** avatar or type icon (32–40 px) · actor + verb + object in one sentence with the object in bold · relative time ("2 h", absolute on hover) · unread dot (8 px, accent) · optional inline action (Accept / Decline). Click → deep link to the object and mark read.
- **Group** bursts: "Priya and 4 others liked your post"; group by day headers ("Today", "Yesterday", "Earlier").
- **Empty state:** "You're all caught up" with a small illustration ([[Illustration and Empty-State Art Direction]]).
- **Preferences page:** a matrix of **category × channel** (in-app, email, push, Discord DM) with sensible defaults, plus quiet hours. The backend model is in [[Notification System Backend - Inbox, Preferences and Fan-out]].
- **Retention:** keep 30–90 days; older items can be archived.

```ts
// Data model the UI needs (Not run — check before use.)
type Severity = "neutral" | "info" | "success" | "warning" | "error";
interface InboxItem {
  id: string;
  category: "mention" | "comment" | "billing" | "system" | "social";
  actor?: { name: string; avatarUrl?: string };
  verb: string;              // "commented on"
  object: { label: string; href: string };
  createdAt: string;         // ISO 8601
  readAt?: string;
  groupKey?: string;         // for "and 4 others"
  severity?: Severity;
  actions?: { id: "accept" | "decline" | "view"; label: string }[];
}
```

## 8. OS notifications and permission

| Platform | Permission | Rich features | Notes (checked 2026-12-01 unless stated) |
|---|---|---|---|
| **Windows 10/11** | None required for packaged/unpackaged apps using Windows App SDK `AppNotificationManager`; users control per-app in Settings → System → Notifications | Buttons, inputs, images, progress bars, `scenario` (reminder, alarm, incomingCall, urgent) | Clicking a toast activates the app with arguments; register the activation handler before calling `Register()` |
| **macOS** | `UNUserNotificationCenter.requestAuthorization` | Actions, categories, interruption levels | First request shows a system prompt once |
| **iOS / iPadOS** | Same API; provisional authorisation lets you deliver quietly to Notification Centre without asking first | Interruption levels: `passive`, `active` (default), `timeSensitive`, `critical` (critical needs an Apple entitlement) | Ask after a meaningful action ("Notify me when it ships"), not at first launch |
| **Android** | Android 13+ (API 33) needs runtime `POST_NOTIFICATIONS`; channels (API 26+) are user-controllable categories | Actions, progress, big picture, messaging style | Create one channel per category with an honest name — users block the channel, not the app |
| **Web** | `Notification.requestPermission()` from a user gesture; Chrome shows a quieter prompt for sites that get many denials | Actions only via service-worker `showNotification` | iOS/iPadOS 16.4+ supports Web Push only for web apps added to the Home Screen |
| **Roblox** | N/A in-experience; `StarterGui:SetCore("SendNotification", …)` shows a core-UI toast | Title, text, icon, duration, up to two buttons with a callback | Roblox also offers **Experience Notifications** sent through Open Cloud for opted-in players (details and rate limits **unverified**; check the Creator Docs) |
| **Discord** | Bots can't push OS notifications; they post messages or DMs | Ephemeral replies (only the invoking user sees them) | Use ephemeral for confirmations and errors, public for results others need |

**Permission UX (all platforms):**
1. Never ask at first launch.
2. Show a **pre-permission explainer** in your own UI tied to a concrete benefit ("Get a notification when your export is ready?") with "Turn on" / "Not now".
3. Only call the system prompt after "Turn on". If denied, show how to enable it later in Settings, and don't ask again on every launch.
4. Provide categories and quiet hours inside the app.

## 9. Game and Roblox notifications

Games produce many events at once (loot, XP, quest steps, achievements, chat, server messages). Rules:

- **Route by priority:** P0 (game-changing: "Boss spawned", "Round starts in 10") → centre-top banner with sound; P1 (progress: quest step, level up) → side ticker; P2 (loot, currency) → compact feed near the inventory/currency counter; P3 (social: friend joined) → small corner toast or the chat.
- **Combat lock:** queue P1–P3 while in combat or a cutscene; release them in a burst-safe way afterward (merge "+120 coins" ×5 into "+600 coins").
- **Durations:** ticker items 2.5–3 s, banners 3–4 s, achievement cards 4–5 s with a sound sting. Total screen time per burst ≤ 6 s.
- **Position:** keep the centre clear; never cover health, ammo, minimap or the crosshair ([[Game UI Types and HUD Design]]). On phones keep away from the thumbs' control zones.
- **Juice:** scale-in 0.9 → 1.0 with a slight overshoot for rewards, a coin-fly to the counter ([[Game Feel and Juice]]), and a distinct sound per priority level.
- **Never** use a toast or pop-up to sell during play. Shop prompts belong in menus; aggressive purchase prompts also run into platform and consumer-law rules ([[Dark Patterns and Ethical Monetization]]).

## 10. Code

### React + Tailwind v4: a minimal accessible toast system (no library)
Not run — check before use.

```tsx
// toast.tsx — React 19, Tailwind v4
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type Severity = "neutral" | "info" | "success" | "warning" | "error";
type Toast = { id: string; key?: string; title: string; description?: string; severity: Severity;
  action?: { label: string; onClick: () => void }; duration: number; count: number };

const Ctx = createContext<{ show: (t: Partial<Toast> & { title: string }) => string; dismiss: (id: string) => void } | null>(null);
export const useToast = () => { const c = useContext(Ctx); if (!c) throw new Error("ToastProvider missing"); return c; };

const MAX_VISIBLE = 3;
const durationFor = (t: { title: string; description?: string; action?: unknown; severity?: Severity }) => {
  if (t.severity === "error" && t.action) return Infinity;           // must act → stays
  const words = `${t.title} ${t.description ?? ""}`.trim().split(/\s+/).length;
  return Math.min(10_000, Math.max(4_000, 2_000 + words * 300)) + (t.action ? 3_000 : 0);
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [paused, setPaused] = useState(false);

  const dismiss = useCallback((id: string) => setToasts(ts => ts.filter(t => t.id !== id)), []);
  const show = useCallback((input: Partial<Toast> & { title: string }) => {
    const id = input.id ?? crypto.randomUUID();
    setToasts(ts => {
      const existing = input.key ? ts.find(t => t.key === input.key) : undefined;
      if (existing) return ts.map(t => t === existing ? { ...t, ...input, id: t.id, count: t.count + 1 } : t);
      const t: Toast = { severity: "neutral", count: 1, duration: durationFor(input), ...input, id } as Toast;
      return [...ts, t];
    });
    return id;
  }, []);

  // pause when the tab is hidden
  useEffect(() => {
    const onVis = () => setPaused(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const visible = toasts.slice(0, MAX_VISIBLE);
  return (
    <Ctx.Provider value={{ show, dismiss }}>
      {children}
      {/* The live region exists from first render; messages are inserted into it. */}
      <section aria-label="Notifications" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(356px,calc(100vw-2rem))] flex-col gap-2"
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
        <ol role="status" aria-live="polite" className="flex flex-col gap-2">
          {visible.map(t => <ToastItem key={t.id} t={t} paused={paused} onDone={() => dismiss(t.id)} />)}
        </ol>
        {toasts.length > MAX_VISIBLE && (
          <p className="pointer-events-auto self-end text-xs text-zinc-500">+{toasts.length - MAX_VISIBLE} more</p>
        )}
      </section>
    </Ctx.Provider>
  );
}

const icon: Record<Severity, string> = { neutral: "", info: "ℹ", success: "✓", warning: "!", error: "✕" };
const tint: Record<Severity, string> = {
  neutral: "text-zinc-500", info: "text-blue-600 dark:text-blue-400", success: "text-green-600 dark:text-green-400",
  warning: "text-amber-600 dark:text-amber-400", error: "text-red-600 dark:text-red-400",
};
const srPrefix: Record<Severity, string> = { neutral: "", info: "Info: ", success: "Success: ", warning: "Warning: ", error: "Error: " };

function ToastItem({ t, paused, onDone }: { t: Toast; paused: boolean; onDone: () => void }) {
  const remaining = useRef(t.duration);
  const started = useRef(Date.now());
  useEffect(() => { remaining.current = t.duration; }, [t.duration, t.count]);
  useEffect(() => {
    if (paused || !Number.isFinite(remaining.current)) return;
    started.current = Date.now();
    const h = setTimeout(onDone, remaining.current);
    return () => { clearTimeout(h); remaining.current -= Date.now() - started.current; };
  }, [paused, onDone, t.count]);

  return (
    <li className="pointer-events-auto flex gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-lg
                   motion-safe:animate-[toast-in_200ms_cubic-bezier(0,0,0,1)]
                   dark:border-zinc-800 dark:bg-zinc-900">
      {icon[t.severity] && <span aria-hidden className={`mt-0.5 size-4 text-sm font-bold ${tint[t.severity]}`}>{icon[t.severity]}</span>}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          <span className="sr-only">{srPrefix[t.severity]}</span>{t.title}{t.count > 1 && <span className="ml-1 text-zinc-500">×{t.count}</span>}
        </p>
        {t.description && <p className="mt-0.5 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{t.description}</p>}
        {t.action && (
          <button onClick={() => { t.action!.onClick(); onDone(); }}
            className="mt-2 rounded-md text-sm font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-400">
            {t.action.label}
          </button>
        )}
      </div>
      <button onClick={onDone} aria-label="Dismiss notification"
        className="-m-1 grid size-7 place-items-center rounded-md text-zinc-500 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-800">×</button>
    </li>
  );
}
```

```css
/* app.css — Tailwind v4 */
@import "tailwindcss";
@keyframes toast-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { @keyframes toast-in { from { opacity: 0; } to { opacity: 1; } } }
```

Usage: `const { show } = useToast(); show({ title: "Moved to Archive", key: "archive", action: { label: "Undo", onClick: restore } });`

**Library route:** Sonner (2.x at the time of writing, used by shadcn/ui) already implements stacking, swipe, pause-on-hover, `Alt+T` focus hotkey and promise toasts: `toast.promise(save(), { loading: "Saving…", success: "Saved", error: "Couldn't save" })`. Radix Toast and React Aria's `useToastRegion` are headless alternatives with strong accessibility.

### Page/app banner (HTML)
Not run — check before use.

```html
<div role="status" class="banner banner--warning">
  <svg aria-hidden="true" class="banner__icon"><use href="#alert-triangle"/></svg>
  <p><strong>You're offline.</strong> Changes are saved on this device and will sync when you reconnect.</p>
  <button type="button" class="banner__action">Retry now</button>
</div>
<style>
.banner{display:flex;gap:.75rem;align-items:center;padding:.625rem 1rem;border-block-end:1px solid var(--b);background:var(--bg);color:var(--fg);font-size:.875rem}
.banner--warning{--bg:#FFFBEB;--fg:#92400E;--b:#FDE68A}
@media (prefers-color-scheme:dark){.banner--warning{--bg:#422006;--fg:#FCD34D;--b:#78350F}}
.banner__icon{inline-size:1rem;block-size:1rem;flex:none}
.banner__action{margin-inline-start:auto;font-weight:600;text-decoration:underline}
</style>
```

### WinUI 3: InfoBar (persistent) and Windows App SDK OS notification
Not run — check before use.

```xml
<!-- Inside the page, above content: a persistent banner -->
<InfoBar x:Name="LicenceBar" IsOpen="True" Severity="Warning"
         Title="Licence expires in 3 days"
         Message="Renew to keep automatic profile switching."
         IsClosable="True">
  <InfoBar.ActionButton>
    <Button Content="Renew" Click="Renew_Click"/>
  </InfoBar.ActionButton>
</InfoBar>
```

```csharp
// App startup (Windows App SDK 1.x). Package: Microsoft.WindowsAppSDK
using Microsoft.Windows.AppNotifications;
using Microsoft.Windows.AppNotifications.Builder;

var manager = AppNotificationManager.Default;
manager.NotificationInvoked += (_, e) =>
{
    // e.Argument like "action=openFolder&path=..." — dispatch to the UI thread
    var args = e.Arguments; // IDictionary<string,string>
};
manager.Register(); // register handlers BEFORE this call

// Later: export finished
var n = new AppNotificationBuilder()
    .AddArgument("action", "openExport")
    .AddText("Export finished")
    .AddText("report-2026-12.mp4 · 412 MB")
    .AddButton(new AppNotificationButton("Open folder").AddArgument("action", "openFolder"))
    .BuildNotification();
manager.Show(n);

// On exit
manager.Unregister();
```

### WPF: snackbar-style toast with screen-reader announcement
Not run — check before use.

```csharp
// Announce a status message to Narrator/NVDA without moving focus (.NET 6+ WPF)
using System.Windows.Automation;
using System.Windows.Automation.Peers;

public static void Announce(UIElement anyElementInWindow, string text, bool important = false)
{
    var peer = UIElementAutomationPeer.FromElement(anyElementInWindow)
               ?? UIElementAutomationPeer.CreatePeerForElement(anyElementInWindow);
    peer?.RaiseNotificationEvent(
        AutomationNotificationKind.Other,
        important ? AutomationNotificationProcessing.ImportantMostRecent
                  : AutomationNotificationProcessing.MostRecent,
        text, "AppStatus");
}
```

Pair it with a `Border` in an overlay `Grid` (bottom-right, 16 px margin, `CornerRadius="8"`, `DropShadowEffect`), driven by a `DispatcherTimer` that stops on `MouseEnter` and `GotKeyboardFocus`. Libraries: WPF UI (`Snackbar` control) and ModernWpf provide ready ones.

### SwiftUI: lightweight toast + announcement
Not run — check before use.

```swift
import SwiftUI

struct ToastData: Equatable { var title: String; var systemImage: String = "checkmark.circle.fill"; var tint: Color = .green }

struct ToastModifier: ViewModifier {
    @Binding var toast: ToastData?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func body(content: Content) -> some View {
        content.overlay(alignment: .bottom) {
            if let toast {
                Label(toast.title, systemImage: toast.systemImage)
                    .font(.subheadline.weight(.semibold))
                    .symbolRenderingMode(.multicolor)
                    .padding(.horizontal, 16).padding(.vertical, 12)
                    .background(.regularMaterial, in: Capsule())
                    .shadow(radius: 8, y: 4)
                    .padding(.bottom, 24)
                    .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
                    .task(id: toast) {
                        AccessibilityNotification.Announcement(toast.title).post()   // iOS 17+
                        try? await Task.sleep(for: .seconds(4))
                        withAnimation { self.toast = nil }
                    }
            }
        }
        .animation(.snappy, value: toast)
    }
}
extension View { func toast(_ t: Binding<ToastData?>) -> some View { modifier(ToastModifier(toast: t)) } }
```

### Jetpack Compose: snackbar with Undo
Not run — check before use.

```kotlin
@Composable
fun InboxScreen(vm: InboxViewModel) {
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    Scaffold(snackbarHost = { SnackbarHost(snackbar) }) { padding ->
        InboxList(Modifier.padding(padding), onArchive = { item ->
            vm.archive(item)
            scope.launch {
                val result = snackbar.showSnackbar(
                    message = "Conversation archived",
                    actionLabel = "Undo",
                    withDismissAction = true,
                    duration = SnackbarDuration.Long   // action present → give time
                )
                if (result == SnackbarResult.ActionPerformed) vm.unarchive(item)
            }
        })
    }
}
```

### Roblox (Luau): queued, de-duplicated toasts for a simulator
Not run — check before use.

```lua
-- StarterPlayerScripts/ToastController.client.lua
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local GuiService = game:GetService("GuiService")

local player = Players.LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "Toasts"; gui.ResetOnSpawn = false; gui.DisplayOrder = 50
gui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets
gui.Parent = player:WaitForChild("PlayerGui")

local holder = Instance.new("Frame")
holder.AnchorPoint = Vector2.new(0.5, 0); holder.Position = UDim2.new(0.5, 0, 0, 12)
holder.Size = UDim2.new(0, 360, 0, 200); holder.BackgroundTransparency = 1; holder.Parent = gui
local list = Instance.new("UIListLayout"); list.Padding = UDim.new(0, 8)
list.HorizontalAlignment = Enum.HorizontalAlignment.Center; list.SortOrder = Enum.SortOrder.LayoutOrder; list.Parent = holder

local COLORS = { info = Color3.fromHex("#3B82F6"), success = Color3.fromHex("#22C55E"),
                 warning = Color3.fromHex("#F59E0B"), error = Color3.fromHex("#EF4444"), reward = Color3.fromHex("#FACC15") }
local MAX_VISIBLE, order = 3, 0
local active = {} -- key -> {frame, label, count, expires}

local function reducedMotion()
	local ok, v = pcall(function() return GuiService.ReducedMotionEnabled end) -- property name unverified
	return ok and v == true
end

local function make(kind, text)
	local f = Instance.new("Frame")
	f.Size = UDim2.new(1, 0, 0, 44); f.BackgroundColor3 = Color3.fromHex("#18181B"); f.BackgroundTransparency = 0.05
	Instance.new("UICorner", f).CornerRadius = UDim.new(0, 10)
	local s = Instance.new("UIStroke", f); s.Color = COLORS[kind] or COLORS.info; s.Thickness = 2
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1; l.Size = UDim2.new(1, -24, 1, 0); l.Position = UDim2.new(0, 12, 0, 0)
	l.Font = Enum.Font.GothamBold; l.TextSize = 18; l.TextColor3 = Color3.new(1, 1, 1)
	l.TextXAlignment = Enum.TextXAlignment.Left; l.TextTruncate = Enum.TextTruncate.AtEnd; l.Text = text; l.Parent = f
	return f, l
end

local function show(kind, text, key, seconds)
	key = key or text
	seconds = seconds or 3
	local a = active[key]
	if a then -- de-duplicate: bump count and extend
		a.count += 1; a.label.Text = string.format("%s  ×%d", text, a.count); a.expires = os.clock() + seconds
		return
	end
	-- evict oldest when over the limit
	local n = 0; for _ in pairs(active) do n += 1 end
	if n >= MAX_VISIBLE then
		local oldestKey, oldestT = nil, math.huge
		for k, v in pairs(active) do if v.expires < oldestT then oldestKey, oldestT = k, v.expires end end
		if oldestKey then active[oldestKey].frame:Destroy(); active[oldestKey] = nil end
	end
	order += 1
	local frame, label = make(kind, text); frame.LayoutOrder = order; frame.Parent = holder
	local entry = { frame = frame, label = label, count = 1, expires = os.clock() + seconds }
	active[key] = entry
	if not reducedMotion() then
		local scale = Instance.new("UIScale", frame); scale.Scale = 0.9
		TweenService:Create(scale, TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	end
	task.spawn(function()
		while os.clock() < entry.expires do task.wait(0.1) end
		if active[key] == entry then active[key] = nil; frame:Destroy() end
	end)
end

-- Server → client: ReplicatedStorage.Remotes.Toast:FireClient(player, "reward", "+120 Coins", "coins")
game:GetService("ReplicatedStorage"):WaitForChild("Remotes"):WaitForChild("Toast").OnClientEvent:Connect(show)
```

For a one-off system-style message, `StarterGui:SetCore("SendNotification", { Title = "Codes", Text = "Code redeemed!", Duration = 4 })` works without any UI, but it can't be styled.

### Discord (discord.js v14): ephemeral confirmations, public results
Not run — check before use.

```js
import { MessageFlags } from "discord.js";

// Confirmation/error only the invoking user should see
await interaction.reply({ content: "✅ Reminder set for 18:00 (your time).", flags: MessageFlags.Ephemeral });

// Long job: defer, then edit the same message (the "progress toast" pattern)
await interaction.deferReply({ flags: MessageFlags.Ephemeral });
const report = await buildReport(interaction.guildId);
await interaction.editReply({ content: `📄 Report ready: ${report.url}` });
```

Rules: errors → ephemeral, with what to do ("I need the **Manage Roles** permission. Ask a server admin to grant it."); results that others need → public message; never DM users unprompted.

## Worked example — a desktop screen recorder's feedback map

**Product:** a Windows tray screen-recording tool (WinUI 3), with recordings saved locally and an optional cloud upload.

| Event | Surface | Severity | Copy | Duration / dismissal |
|---|---|---|---|---|
| Recording started via hotkey (app hidden) | OS notification **off by default**; instead a 2 s on-screen overlay "● REC" in the corner | neutral | "Recording · Ctrl+Shift+R to stop" | 2 s overlay, then a small red dot stays |
| Recording saved (app hidden) | OS notification | success | "Recording saved" / "clip-2026-12-01-1432.mp4 · 1:42 · 84 MB" + buttons **Open** / **Show in folder** | OS default |
| Recording saved (app open on Library) | New row animates in at top + toast | success | "Recording saved" + View | 5 s |
| Upload progress | Inline progress in the row; app-level toast only if the user navigated away | info | "Uploading… 42 %" (updated in place) | Replaced by result |
| Upload failed (network) | Inline row error + toast with Retry | error | "Upload failed — no connection" / Retry | Toast persists until dismissed; row keeps error icon |
| Disk nearly full | Banner at top of the main window (InfoBar Warning) | warning | "Less than 2 GB free on D:. New recordings may stop early." + "Change folder" | Until space > 5 GB |
| Licence expires in 3 days | InfoBar | warning | "Your licence expires on 4 December 2026" + Renew | Dismiss hides for 24 h |
| New version downloaded | Badge on the Settings icon + banner on next open | info | "Version 3.2 is ready · Restart to update" | Until restart |
| Hotkey conflict at startup | Inline in Settings → Hotkeys + one toast at startup | warning | "Ctrl+Shift+R is used by another app. Pick a new shortcut." + "Change" | Toast 8 s; inline stays |
| Delete recording | Remove row + toast with Undo (file moved to Recycle Bin) | neutral | "Deleted clip-…mp4" + Undo | 8 s |
| Permanently delete 40 recordings | **Dialog** | danger | "Delete 40 recordings permanently? This can't be undone." Buttons: "Delete 40 recordings" (danger) / Cancel | Until answered |

Implementation notes: a single `FeedbackService` with `Toast(...)`, `Banner(...)`, `Os(...)` methods enforces the table; every call takes a `key` for de-duplication. Narrator hears toasts via `RaiseNotificationEvent`. A Settings toggle "Show notifications when the app is in the background" controls OS notifications; "Keep messages on screen longer" doubles toast durations.

## Second worked example — a Roblox tycoon's event feed

**Product:** a mobile-first Roblox tycoon. Events: cash ticks (several per second), upgrade purchased, rebirth available, friend joined, server event ("Golden rush in 30 s"), daily reward ready.

| Event | Priority | Surface | Spec |
|---|---|---|---|
| Cash income ticks | — | **No toast.** Animate the cash counter (count-up, +$ fly-up from the dropper) | Counter pulse ≤ 4 per second |
| Upgrade bought | P2 | Control state on the buy pad + small "+1 Conveyor" toast | 2.5 s, de-dupe key "upgrade" |
| Rebirth available | P1 | Badge (pulsing dot) on the Rebirth HUD button + one toast "Rebirth ready — ×2 cash" | Toast 4 s; badge until opened |
| Daily reward ready | P1 | Badge on the Daily button; no toast if already shown this session | — |
| Server event in 30 s | P0 | Top-centre banner with countdown and a sound sting | Stays until the event starts |
| Friend joined | P3 | Small corner toast with avatar | 3 s; muted in a Settings toggle |
| Purchase failed (not enough cash) | Error, inline | Shake the price label red + "Need $1.2K more" under it | 2 s; no global toast |
| Gamepass purchased | Success | Centre reward card with the item, then "Owned" state | 3 s, tap to close |

All P1–P3 toasts are queued while the player is in the obby section or a cutscene (attribute `InCombat`/`InCutscene` on the player) and merged when released. Text uses `TextScaled` off with fixed sizes (18–22 px) and `UITextSizeConstraint` so it stays readable on phones ([[Game Input and Readability]]).

## What great looks like (acceptance checklist)
- [ ] A written **feedback map** exists: each event → surface, severity, copy, duration.
- [ ] Only one toast region and one banner slot in the app; max 3 toasts visible; de-duplication by key.
- [ ] Toasts pause on hover, focus and hidden tab; errors needing action don't auto-dismiss.
- [ ] Every auto-dismissed message is non-essential or also recorded somewhere (inbox, row state, log).
- [ ] Severity shown by icon + word + colour; text contrast ≥ 4.5:1 in light and dark.
- [ ] Live region present at load; status = polite, urgent errors = assertive; focus never stolen by a toast.
- [ ] Undo exists for destructive actions that can be reversed; dialogs only for irreversible or blocking decisions.
- [ ] OS notification permission asked only after a related user action, with categories and quiet hours in Settings.
- [ ] Reduced motion respected; toasts above safe-area insets on mobile; not covering key HUD in games.
- [ ] Copy follows the wording rules: object named, past tense, error says what to do.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| A toast for every action, including ones visible on screen | Noise; users stop reading toasts | Use control state or inline feedback; toast only when the result is off-screen |
| Errors as auto-dismissing toasts | User misses the error and can't act; fails SC 2.2.1 when essential | Inline or banner; persistent toast with Retry |
| `alert()` / modal dialog for "Saved!" | Blocks the user for nothing | Control state ✓ or toast |
| Creating the `aria-live` element at the same time as the message | Most screen readers don't announce content inserted with a brand-new live region | Render the empty region at load; insert messages into it |
| Using `role="alert"` for everything | Interrupts screen-reader users constantly | `role="status"` by default; alert only for urgent errors |
| Full-colour green/red toast boxes | Loud, dated, often low contrast (white on `#22C55E` is ~2.3:1) | Neutral surface, tinted icon; tinted backgrounds only on banners with dark text |
| Two or three buttons in a toast | Decisions don't belong in a transient surface | One action max; otherwise dialog or banner |
| Stacking unlimited toasts | Covers content, causes panic | Max 3, queue or collapse |
| Asking for push permission on first launch | High denial rate and often permanent | Pre-permission explainer after a relevant action |
| Game reward pop-ups during combat | Covers threats, breaks flow | Queue during combat, merge, release after |
| Notification badge that never clears | Users learn to ignore it | Clear on view; cap at 9+/99+ |
| Discord bot replying publicly with errors | Clutters channels, embarrasses users | Ephemeral replies for errors and confirmations |

## FAQ

**Toast or snackbar — are they different?** Material calls them snackbars (bottom, one action, short text); most web libraries call them toasts. Treat them as one component in your system and pick one name.

**Top-right or bottom-right?** Either works on desktop; consistency matters more. Bottom-right avoids covering the top bar and navigation; top-right is more noticeable. On mobile, bottom (above the tab bar) is easier to reach and swipe away.

**Should success toasts exist at all?** Only when the result isn't visible. If the list visibly updates, the list is the confirmation. Some teams (GitHub's Primer design system, for example) discourage toasts altogether because they are easy to miss; a well-placed inline message is often better.

**How do I show progress for a long task?** Inline progress where the task lives (row, card); a single updating toast if the user navigates away; an OS notification only if the app is in the background and the task took longer than ~30 s.

**What about sound?** Product apps: no sound by default except for OS notifications and real alarms. Games: a distinct, short sound per priority; let players turn notification sounds down separately ([[Game Feel and Juice]]).

**How often can I send push/OS notifications?** As few as possible: transactional (what the user asked for) are fine; promotional ones should be opt-in, rare, and easy to turn off per category. See [[Retention Onboarding and Push]].

**How do I test it?** Screen reader pass (NVDA + Firefox/Chrome, VoiceOver + Safari, Narrator for Windows apps): trigger each message and confirm it is announced once, without focus moving. Automated: axe catches missing labels but not timing; write an end-to-end test that hovers a toast and checks it is still present after its duration.

**Can one component cover banners and toasts?** Share the content model (severity, title, description, action) and tokens, but keep two components: their placement, lifetime and ARIA differ.

## Pitfalls
- **Toasts under the mobile keyboard or home indicator.** Position against the visual viewport and add the safe-area inset.
- **Toasts hidden behind a modal.** Either render toasts into the same top layer (`<dialog>`/popover top layer, or a portal after the modal) or avoid toasting while a modal is open.
- **Optimistic UI without failure feedback.** If you show "Sent" immediately, you must show a persistent error and a retry if it later fails.
- **"Undo" that doesn't really undo.** Delay the destructive server call until the toast expires, or keep a reversible soft-delete.
- **Translated text overflowing.** Allow two lines in the title area; test with pseudo-localisation.
- **Badge counts out of sync** across tabs/devices. Drive them from the server's unread count and update on focus.
- **Notification spam after reconnect.** When a client comes back online, batch missed events into one summary.
- **Windows toasts that do nothing when clicked.** Always handle activation and bring the window to the front on the UI thread.

## Unverified / changes fast
- Compose `SnackbarDuration.Short`/`Long` = 4 s / 10 s is from the Compose source as remembered; re-check the current Material3 source.
- Sonner 2.x defaults (4 s duration, `Alt+T` hotkey, 3 visible) — check the README for the version you install.
- Roblox **Experience Notifications** (Open Cloud user notifications): availability, eligibility and rate limits **unverified**; check the Roblox Creator Docs before relying on them. `GuiService.ReducedMotionEnabled` property name **unverified**.
- iOS Web Push requires Home Screen installation (true since iOS 16.4; check whether this changed).
- Chrome's quieter permission UI triggers and thresholds change without notice.
- Primer's current stance on toasts (discouraged) — re-check the Primer docs.

## Real-world references
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — toast, dialog and drawer behaviour specs.
- [[Notification System Backend - Inbox, Preferences and Fan-out]] — the inbox data side.
- [[Push Notifications and Deep Links]] · [[Retention Onboarding and Push]] — mobile push.
- [[Notifications Settings Logging and System Integration]] — desktop integration.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — Discord reply patterns.
- Fluent 2 (InfoBar, Toast), Material 3 (Snackbar), Apple HIG (Notifications), GOV.UK Design System (Notification banner), Carbon (Notification) — the public design systems with the most complete feedback guidance.

## Sources
- W3C, *WCAG 2.2* — SC 2.2.1 Timing Adjustable, 2.2.4 Interruptions, 4.1.3 Status Messages (https://www.w3.org/TR/WCAG22/), checked 2026-12.
- WAI-ARIA 1.2 — `status` and `alert` roles, live regions (https://www.w3.org/TR/wai-aria-1.2/), checked 2026-12.
- Microsoft Learn — App notifications with the Windows App SDK (`AppNotificationBuilder`) and the WinUI `InfoBar` control, checked 2026-12.
- Android Developers — notification runtime permission (API 33) and channels; Compose `SnackbarHostState`, checked 2026-12.
- Apple Developer — `UNNotificationInterruptionLevel`, `AccessibilityNotification.Announcement`, checked 2026-12.
- Flutter breaking-change note "SnackBar with action no longer auto-dismisses" (aligns with M3) — https://docs.flutter.dev/release/breaking-changes/snackbar-with-action-behavior-update, checked 2026-12-01.
- npm / socket.dev listing for `sonner` 2.0.x, checked 2026-12-01.
- discord.js guide — `MessageFlags.Ephemeral`, deferred replies, checked 2026-12.

## Related
- [[UI Design MOC]] · [[Component State Matrix]] · [[Motion and Micro-interactions]] · [[Accessibility Checklist]]
- [[Forms and Validation UX]] · [[Illustration and Empty-State Art Direction]] · [[Laws of UX]]
- [[Game UI Types and HUD Design]] · [[Game Feel and Juice]] · [[Game Menus Inventory Shop and Onboarding]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Navigation and Information Architecture]] · [[Search UX - Search Boxes, Results and Filters]]
