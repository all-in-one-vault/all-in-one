---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, delight]
source: claude-chat
cssclasses: [sec-teardowns]
type: reference
summary: "Buildable specs for the small things that make apps feel loved — motion tokens, micro-interactions, sounds, haptics and rumble, empty, loading and error states, celebrations, AI waiting states, tray polish — plus a 12-point polish quality bar, copy-paste recipes (CSS/JS, Expo haptics, Roblox Luau tweens, discord.js replies, WPF window memory), polish by product type and common AI mistakes."
use-when: ["polishing an app before release", "choosing animation durations and easing", "adding sounds, haptics or gamepad rumble", "designing empty, loading, error or success states", "making AI or long tasks feel fast"]
level: beginner
stack: [wpf, winui3, css, lottie, rive]
---

# Delight and Polish Details

> [!summary] TL;DR
> - Use **83 / 167 / 250 ms** and `cubic-bezier(0,0,0,1)` in, `cubic-bezier(1,0,1,1)` out everywhere — consistency is itself polish.
> - **Sound off by default in gaming contexts**; 3–5 sounds max; copy WinUI's 4-variant focus-sound cycling for gamepad UIs.
> - **Every empty state teaches the next step** with one button; suggestion chips work for AI inputs.
> - Follow **NN/g's 0.1 / 1 / 10 s** limits; stream partial results; make long waits a moment (Arc Search origami).
> - **Rare, short, skippable celebrations** have measured value (Duolingo +1.7% D7).
> - Polish users notice most: **remembering state**, **human copy**, **tray icon states**, **published idle numbers**, **clean uninstall**.
> - New (2026-12-01): a **12-point quality bar** (section 10), **copy-paste recipes** for web, Expo, Roblox, Discord bots and WPF (section 11), and polish by product type — the higher the stakes, the calmer the polish (section 12).

## Use this note when
- You're finishing an app and want it to feel premium.
- You need concrete numbers for motion, sound, haptics or loading states.
- **Read instead:** [[Motion and Micro-interactions]] for theory; [[Game Feel and Juice]] for game juice; [[UI Patterns That Keep Users]] for layouts; [[Accessibility Checklist]] for reduced motion and contrast.

The small things that make an app feel loved: micro-interactions, sounds, haptics, empty states, loading and error states, celebrations. Each item has a spec you can build from. Theory of motion is in [[Motion and Micro-interactions]]; game-style juice in [[Game Feel and Juice]]; layout patterns in [[UI Patterns That Keep Users]]; accessibility in [[Accessibility Checklist]].

**Marks:** (v) verified on an official page · (3p) third-party · (gk) general knowledge · (spec) my recommended starting value.

---

## 1. Motion tokens (use everywhere)

| Token | Value | Use |
|---|---|---|
| `motion.faster` | **83 ms** (v, WinUI) | Exits, hover colour, press feedback |
| `motion.fast` | **167 ms** (v, WinUI) | Popovers, toasts, compact → expanded |
| `motion.normal` | **250 ms** (v, WinUI) | Panels, page transitions, dialogs |
| `motion.slow` | 350–500 ms (spec) | Celebrations, recap slides only |
| `ease.enter` | `cubic-bezier(0, 0, 0, 1)` "Fast Out, Slow In" (v, Fluent) | Anything appearing |
| `ease.exit` | `cubic-bezier(1, 0, 1, 1)` "Slow Out, Fast In" (v, Fluent) | Anything leaving |
| `ease.move` | `cubic-bezier(0.2, 0, 0, 1)` (Material standard — see [[Motion and Micro-interactions]]) | On-screen moves |

Respect reduced motion (`SystemParameters.ClientAreaAnimation` / `UISettings.AnimationsEnabled` on Windows, `prefers-reduced-motion` on web): swap slides for fades, keep feedback.

---

## 2. Micro-interactions catalogue

| Moment | Spec | Seen in |
|---|---|---|
| **Button press** | scale to 0.97 (or translate 2–4 px down for chunky buttons) in 83 ms, release with a slight overshoot spring | Duolingo-style chunky buttons (gk) |
| **Hover** | background tint +4–6% lightness in 83 ms; no movement | Fluent controls (gk) |
| **Checkbox complete** | box fills, tick draws as a stroke over ~150 ms, row fades/slides out after ~300 ms delay (so the user sees it) | Things custom animations + haptics (v features page; timing spec) |
| **Number change** | count up/down over 300–600 ms ease-out; never animate on every tick of a live meter | Recaps, stats (spec) |
| **Toggle** | thumb slides 167 ms ease.move; colour crossfades | WinUI ToggleSwitch (gk) |
| **Drag** | lift: shadow grows + scale 1.02; show a 2 px insertion line; drop: settle in 167 ms | Things Magic Plus (v) |
| **Copy to clipboard** | icon morphs to a tick for 1.2 s; tiny "Copied" toast | common (gk) |
| **Mode switch** | name toast 1.5 s; optional zone flash | FancyZones (v) |
| **In-window toast** | toast appears inside the window's footer, not as an OS notification; shortcut to expand | Raycast action bar (v) |
| **Progress ring** | 16–20 px ring next to item; animate only on change | Things progress pies (v) |
| **Focus ring** | 2 px accent outline with 2 px offset, keyboard focus only | WCAG (see [[Accessibility Checklist]]) |
| **Blinking-cursor landing** | after onboarding, focus the primary input so the caret blinks | Linear (3p) |
| **Accept / reject a proposal** (new) | changed region tinted ~15%; on Accept the tint fades out over 250 ms; on Reject the old value slides back in 167 ms | Cursor-style diffs (gk; timing spec) |
| **Profile switch** (new) | tray icon colour crossfades 167 ms; name toast 1.5 s; optional 60–120 ms rumble if a gamepad is active | FancyZones toast (v) + spec |
| **Live key / status icon** (new) | icon swaps instantly (no animation) — state must never lag | Stream Deck keys (gk) |
| **Usage meter tick** (new) | bar animates only when the value changes, 250 ms ease-out; colour change at 80% and 95% | spec |
| **Go-live / record start** (new) | 3-2-1 countdown optional; button turns red with a 1 Hz gentle pulse while live | OBS/Streamlabs convention (gk) |

---

## 3. Sound

**Platform behaviour (v, Microsoft Learn):** WinUI's `ElementSoundPlayer` has **On / Off / Auto** states; when on, standard controls play sounds automatically. Sound kinds: **Invoke** (click/Enter/A button), **Show** and **Hide** (flyouts, dialogs), **MoveNext / MovePrevious** (in-page navigation), **GoBack**, **Focus** (keyboard/gamepad focus — the only implicit sound, not played on mouse hover, and it **cycles through 4 variants** so it never sounds repetitive). App volume is set relative to system volume and **can never exceed it**. Per-control `ElementSoundMode` can be Default, FocusOnly or Off. Spatial audio turns on with sound unless disabled.

**Rules (spec):**
- Ship **3–5 sounds** maximum: success, error/warning, show, hide, (optional) milestone.
- Short: 50–200 ms for UI sounds, ≤1.5 s for celebrations.
- Quiet by default (about −18 to −24 dBFS peak relative to full scale, spec) and one master toggle in Settings.
- **Off by default for anything that runs during games** (overlays, toasts); gamers are on voice chat.
- Gamepad-driven UIs (handheld mode) benefit from focus sounds — copy the 4-variant cycling trick.
- Let users pick a sound as a cosmetic perk (Medal Premium custom clip notification sound — v; Decky's Audio Loader plugin replaces Steam Deck system sounds — v).

---

## 4. Haptics and rumble

- **Phones (gk — Apple's HIG page didn't load):** iOS offers notification feedback (success/warning/error), impact (light/medium/heavy/soft/rigid) and selection feedback; use the same type for the same kind of event, match intensity to importance, never haptics alone, and don't buzz on every tap.
- **Delight example (v):** Arc Search pairs its origami fold animation with haptics while summarising.
- **Gamepad rumble for desktop gaming tools (spec):** a single short pulse (60–120 ms, low-frequency motor ~30%) to confirm a hotkey action when the user is in a game and can't see a toast; XInput `XInputSetState`. Make it opt-in.

---

## 5. Empty states

| Rule | Spec |
|---|---|
| One per view, specific to that view | "No profiles yet" ≠ "No games detected" |
| Structure | 64–96 px illustration/icon · headline ≤6 words · one sentence · **one** button |
| Teach the next step | Command Palette: showing an empty shelf displays a tip on how to pin a command (v) |
| Tutorial content beats empty | Things "Meet Things" project (gk), Notion Getting Started page (gk) |
| Charts with no data | show a ghosted sample chart with "Your stats appear after your first session" |
| Search with no results | repeat the query, suggest a prefix mode or web search (`??` in Command Palette — v) |

---

## 6. Loading, waiting and errors

| Duration | Do this | Source |
|---|---|---|
| < 0.1 s | nothing — show the result | NN/g (v) |
| 0.1–1 s | no special feedback; avoid spinners that flash | NN/g (v) |
| 1–10 s | busy indicator or skeleton; stream partial results | NN/g (v) |
| > 10 s | **percent-done progress + cancel** | NN/g (v) |
| Waiting as delight | a looping animation tied to the content (Arc Search origami fold + haptic) | TechCrunch (v) |

**AI and long-task waiting (new, spec):**
- Stream text or partial results from the first token; show a short step list for agent tasks ("Reading 3 files… Writing changes…").
- Replace Send with **Stop** while running; Esc also stops.
- If nothing streams within ~1 s, show a shimmer placeholder the size of the expected answer.
- After 10 s, show elapsed time and a cancel; after completion, a subtle success tick (no sound in gaming contexts).

**Errors (spec):** say what happened, why, and the one thing to do; offer "Copy details" for support; never a raw exception. For setup problems, link to the health-check page (pattern 33 in [[UI Patterns That Keep Users]]).

**Optimistic UI:** apply the change instantly, roll back with a message if it fails; pair destructive actions with an **Undo toast (~5 s)** instead of a confirm dialog — except for truly irreversible actions.

---

## 7. Celebrations and peaks

| Moment | Spec | Evidence |
|---|---|---|
| Milestone (7/30/100/365) | full-screen, ≤3 s, skippable, ends on Share; one sound; confetti/particles ≤1.5 s | Duolingo milestone animations: +1.7% 7-day retention for new learners (v) |
| List cleared | calm illustration + one line; rotate images | Superhuman Inbox Zero (gk) |
| First success | small, warm: "Your first profile is live" + what's next | Linear/Duolingo patterns |
| Year recap | stats first, then fun; quiz slide; share card | Spotify Wrapped 2025 vs 2024 (see [[Consumer and Cool App Teardowns]]) |

Keep peaks rare. If everything celebrates, nothing does.

---

## 8. Small polish that users notice

- **Tray icon states:** colour/badge for the active profile, paused state, update available (gk pattern).
- **App icon:** a distinctive silhouette that reads at 16 px; Raycast's keycap icon signals "keyboard" (v).
- **Remember everything:** window size/position per monitor, last tab, last search.
- **Copy that sounds human:** "Paused while you play Valorant" beats "Process detected: suspended".
- **Seasonal touches:** a themed icon or confetti on the app's birthday; always optional.
- **Interface size slider:** scales the whole UI (Raycast added one — v).
- **Fast launch:** if you use a web UI, preload it hidden — Raycast's web-UI shell costs ~350–450 MB in beta (v), so measure.
- **Clean uninstall** and an uninstall survey with 4 options (spec).
- **Published idle numbers:** "0.1% CPU, 45 MB RAM when idle" on the site and About page — Everything publishes index time and RAM (v); vendor suites are criticised for bloat (gk).
- **Profile migration message:** "Imported 12 profiles from v1" after an upgrade (Razer Synapse 4 migrates Synapse 3 profiles — v).
- **Stream-safe touches:** blur usernames/paths on share screenshots and when OBS is detected.
- **Honest "why" tooltips:** "Switched to Valorant profile because valorant.exe started."
- **Keyboard hint chips** next to menu items (Raycast action bar — v).
- **Consistent icon set:** one stroke weight; Raycast moved to a heavier-stroke outline set (v).

---

## 9. Build recipes

- **Lottie/Rive for celebrations** — designers export, you play; keep files <200 KB.
- **WPF/WinUI:** `Storyboard` with `KeySpline="0,0,0,1"` for `ease.enter`; `CompositionAnimation` (Windows.UI.Composition) for 60/120 fps transforms off the UI thread.
- **Web UI (Tauri/Electron/WebView2):** CSS `transition: transform 167ms cubic-bezier(0,0,0,1), opacity 167ms`; animate only `transform` and `opacity`.
- **Sounds:** short WAV/OGG preloaded; play via `ElementSoundPlayer` (WinUI) or a tiny audio mixer; respect a global mute.
- **Share cards:** render a hidden XAML/HTML template to PNG at 1080×1080 and 1080×1920.

## 10. What great looks like — the polish quality bar (new, 2026-12-01)

An AI (or a reviewer) can check a build against this list. "Premium" is mostly the absence of small failures, plus three or four moments that are clearly cared for.

| # | Check | Pass looks like | Fails when |
|---|---|---|---|
| 1 | **Every press answers in ≤100 ms** | pressed state on pointer-down, not on release; optimistic change shown before the server replies | a button sits dead while a request runs |
| 2 | **One motion system** | every duration and easing comes from tokens (section 1); nothing hard-coded | three different fade speeds in one screen |
| 3 | **All states designed** | each view has default, loading, empty, error, partial, offline and "too much data" states (see [[Component State Matrix]]) | a blank white panel or a raw error string |
| 4 | **No layout shift** | skeletons are the size of the real content; images reserve their box | text jumps when data lands |
| 5 | **Interruptible animation** | a second click mid-animation reverses or retargets from the current value | the UI queues animations or ignores input |
| 6 | **Reduced motion honoured** | slides become fades, celebrations become a tick + one line | confetti for everyone |
| 7 | **Peaks are rare** | at most one celebration per session for a normal user | every action pops a toast |
| 8 | **Human copy** | errors say what happened, why, and the one fix; success copy names the thing ("Saved 'Leg day'") | "Error 500", "Success!" |
| 9 | **State is remembered** | last tab, filters, scroll, window size, draft text all survive a restart | the app opens on the home screen every time |
| 10 | **Sound and haptics opt-in where it matters** | off by default in gaming, work and security contexts; one master toggle | sounds on in a tool people run during calls |
| 11 | **Keyboard and controller paths** | every action reachable without a mouse; visible focus ring | focus disappears after a dialog closes |
| 12 | **Performance budget met** | 60 fps on a mid-range device for every animation; idle CPU ~0% | a spinner that costs 10% CPU |

**How to test it quickly:** record a 30-second screen capture of the main flow at 0.25× speed (most capture tools can slow playback). Jank, flashes of empty content and double animations are obvious when slowed down.

---

## 11. Polish recipes with code (new, 2026-12-01)

Each recipe is self-contained. All blocks: **Not run — check before use.**

### 11.1 Web: motion tokens, press feedback and reduced motion (CSS)

```css
/* tokens.css — define once, use everywhere */
:root {
  --motion-faster: 83ms;
  --motion-fast: 167ms;
  --motion-normal: 250ms;
  --ease-enter: cubic-bezier(0, 0, 0, 1);
  --ease-exit: cubic-bezier(1, 0, 1, 1);
  --ease-move: cubic-bezier(0.2, 0, 0, 1);
}

.btn {
  transition:
    transform var(--motion-faster) var(--ease-move),
    background-color var(--motion-faster) linear;
}
.btn:hover { background-color: color-mix(in oklab, var(--accent) 92%, white); }
.btn:active { transform: scale(0.97); }          /* press shows on pointer-down */
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* Chunky "game" button: drops into its shadow instead of scaling */
.btn-chunky { box-shadow: 0 4px 0 var(--accent-dark); }
.btn-chunky:active { transform: translateY(4px); box-shadow: 0 0 0 var(--accent-dark); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 11.2 Web: skeleton shimmer that never shifts layout

```css
.skeleton {
  /* give the skeleton the exact size of the content it replaces */
  border-radius: 6px;
  background: linear-gradient(90deg,
    var(--surface-2) 0%, var(--surface-3) 50%, var(--surface-2) 100%);
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}
@keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } }
```

```js
// Show the skeleton only if loading takes longer than 300 ms, and keep it at least 400 ms
// so it never "flashes" (the NN/g 0.1 / 1 s limits from section 6).
export async function withSkeleton(el, loader, { delay = 300, minShow = 400 } = {}) {
  let shownAt = 0;
  const timer = setTimeout(() => { el.classList.add('is-loading'); shownAt = performance.now(); }, delay);
  try {
    return await loader();
  } finally {
    clearTimeout(timer);
    if (shownAt) {
      const left = minShow - (performance.now() - shownAt);
      if (left > 0) await new Promise(r => setTimeout(r, left));
      el.classList.remove('is-loading');
    }
  }
}
```

### 11.3 Web: count-up number that respects reduced motion

```js
export function countUp(el, to, { from = 0, ms = 500 } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = new Intl.NumberFormat(undefined);        // locale-aware separators
  if (reduce || ms <= 0) { el.textContent = fmt.format(to); return; }
  const start = performance.now();
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  function frame(now) {
    const t = Math.min(1, (now - start) / ms);
    el.textContent = fmt.format(Math.round(from + (to - from) * easeOut(t)));
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
```

Use it for recaps, level-up totals and "you saved 3 h 12 m" cards. Never for live meters (they change too often).

### 11.4 Web: Undo toast instead of a confirm dialog

```js
// Optimistic delete with a 5 s undo window. The real delete happens only when the window closes.
export function deleteWithUndo({ item, removeFromUi, restoreToUi, commitDelete, toast }) {
  removeFromUi(item);
  let undone = false;
  const t = toast.show({
    text: `Deleted "${item.name}"`,
    action: { label: 'Undo', onClick: () => { undone = true; restoreToUi(item); t.close(); } },
    durationMs: 5000,
    pauseOnHover: true,       // timer pauses while the pointer is on the toast
  });
  t.onClose(async () => {
    if (undone) return;
    try { await commitDelete(item); }
    catch { restoreToUi(item); toast.show({ text: `Couldn't delete "${item.name}". It's back in the list.` }); }
  });
}
```

Keep the confirm dialog for things that cannot be undone on the server (account deletion, wiping a vault, sending money).

### 11.5 Web: page transitions with the View Transitions API

```js
// Progressive enhancement: browsers without the API just swap instantly.
function navigate(updateDom) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    updateDom();
    return;
  }
  document.startViewTransition(updateDom);
}
```

```css
::view-transition-old(root) { animation: 83ms var(--ease-exit) both fade-out; }
::view-transition-new(root) { animation: 167ms var(--ease-enter) both fade-in; }
@keyframes fade-out { to { opacity: 0; } }
@keyframes fade-in { from { opacity: 0; } }
/* Shared element: give the card and the detail header the same name */
.card-hero, .detail-hero { view-transition-name: hero; }
```

Same-document view transitions ship in Chromium and Safari; Firefox support arrived later — **unverified** for the exact version, check caniuse before relying on it.

### 11.6 Web: celebration with a confetti library, done politely

```js
// npm i canvas-confetti   (pin the version you test with)
import confetti from 'canvas-confetti';

export function celebrate(kind = 'milestone') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // the tick + copy still show
  if (sessionStorage.getItem('celebrated')) return;                     // max one per session
  sessionStorage.setItem('celebrated', '1');
  confetti({
    particleCount: kind === 'milestone' ? 90 : 40,
    spread: 70,
    startVelocity: 35,
    ticks: 120,                 // short: about 1.5 s
    origin: { y: 0.7 },
    disableForReducedMotion: true,
  });
}
```

### 11.7 Mobile (Expo / React Native): haptics that match the event

```ts
// npx expo install expo-haptics
import * as Haptics from 'expo-haptics';

export const haptic = {
  select: () => Haptics.selectionAsync(),                                      // picker ticks, tab changes
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),         // toggles, small confirms
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), // task done, saved
  warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};
// Rules: one haptic per user action, never on scroll, never on a timer, and a Settings toggle.
```

On the web, `navigator.vibrate()` exists on Android browsers but not on iOS Safari (gk) — treat it as a bonus, never the only feedback.

### 11.8 Roblox (Luau): button press, reward pop and count-up

```lua
--!strict
-- StarterPlayerScripts/UiPolish.lua (ModuleScript). Client-only visuals; never trust it for rewards.
local TweenService = game:GetService("TweenService")

local UiPolish = {}

local PRESS = TweenInfo.new(0.083, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local RELEASE = TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out) -- slight overshoot

-- Adds a UIScale to the button and squashes it on press.
function UiPolish.bindPress(button: GuiButton)
	local scale = button:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = button
	button.MouseButton1Down:Connect(function()
		TweenService:Create(scale, PRESS, { Scale = 0.94 }):Play()
	end)
	local function release()
		TweenService:Create(scale, RELEASE, { Scale = 1 }):Play()
	end
	button.MouseButton1Up:Connect(release)
	button.MouseLeave:Connect(release)
end

-- "Pop" a reward frame in: scale from 0.6 to 1 with overshoot, then settle.
function UiPolish.pop(frame: GuiObject)
	local scale = frame:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = frame
	scale.Scale = 0.6
	frame.Visible = true
	TweenService:Create(scale, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

-- Count a TextLabel up to a value over `seconds` using a NumberValue tween.
function UiPolish.countUp(label: TextLabel, from: number, to: number, seconds: number)
	local value = Instance.new("NumberValue")
	value.Value = from
	local conn = value.Changed:Connect(function(v: number)
		label.Text = string.format("%d", math.floor(v + 0.5))
	end)
	local tween = TweenService:Create(value, TweenInfo.new(seconds, Enum.EasingStyle.Quart, Enum.EasingDirection.Out), { Value = to })
	tween.Completed:Once(function()
		conn:Disconnect()
		value:Destroy()
		label.Text = string.format("%d", to)
	end)
	tween:Play()
end

return UiPolish
```

Roblox-specific polish: number abbreviations (1.2K, 3.4M, 5.6B) on currency labels, a soft "pop" sound on claim, a camera shake of a few studs only for rare drops, and a settings toggle for UI sounds and screen shake. House-style UI references: [[Sleek Game and Roblox UI References]], [[UI Development]].

### 11.9 Discord bot (discord.js v14): polish inside chat

```js
// Not run — check before use. discord.js v14.
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';

export async function handleDaily(interaction, economy) {
  // 1. Answer inside 3 s: defer if work might be slow; ephemeral for personal results.
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const result = await economy.claimDaily(interaction.user.id);   // server-side cooldown check
  if (!result.ok) {
    // 2. Human error copy with the exact time left, using Discord's relative timestamp.
    const ts = Math.floor(result.nextClaimAt / 1000);
    return interaction.editReply(`Already claimed. Next daily <t:${ts}:R>.`);
  }

  // 3. Name the thing, show the streak, offer one next action.
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`remind:${interaction.user.id}`)
      .setLabel('Remind me tomorrow').setStyle(ButtonStyle.Secondary),
  );
  return interaction.editReply({
    content: `+${result.coins} coins · streak ${result.streak} day${result.streak === 1 ? '' : 's'}` +
      (result.streak % 7 === 0 ? ' · weekly bonus unlocked' : ''),
    components: [row],
  });
}

// 4. After a button is used, disable it so nobody double-clicks a stale action.
export async function disableClicked(interaction) {
  const rows = interaction.message.components.map(row => {
    const r = ActionRowBuilder.from(row);
    r.components.forEach(c => { if (c.data.custom_id === interaction.customId) c.setDisabled(true); });
    return r;
  });
  await interaction.update({ components: rows });
}
```

Chat-specific polish: ephemeral replies for anything personal; `<t:unix:R>` timestamps instead of "in 23 hours"; one accent colour across embeds; progress edits ("Generating… 2/3") on long jobs; buttons disabled after use or when they time out; autocomplete on every free-text option. More in [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Teardowns - What the Top Bots Do Right]].

### 11.10 Desktop (WPF): remember window placement per monitor

```csharp
// Not run — check before use. Saves and restores bounds; falls back if the monitor is gone.
public static class WindowMemory
{
    public static void Restore(Window w, Rect? saved)
    {
        if (saved is not Rect r) return;
        var virt = new Rect(SystemParameters.VirtualScreenLeft, SystemParameters.VirtualScreenTop,
                            SystemParameters.VirtualScreenWidth, SystemParameters.VirtualScreenHeight);
        if (!virt.IntersectsWith(r)) return;              // monitor unplugged: keep default position
        w.Left = r.Left; w.Top = r.Top; w.Width = r.Width; w.Height = r.Height;
    }
    public static Rect Capture(Window w) =>
        w.WindowState == WindowState.Normal
            ? new Rect(w.Left, w.Top, w.Width, w.Height)
            : w.RestoreBounds;                             // save normal bounds even when maximised
}
```

---

## 12. Polish by product type (new, 2026-12-01)

| Product | The 3 polish moments that matter most | Calm or loud? | See also |
|---|---|---|---|
| Roblox simulator / tycoon | claim pop + sound, rarity reveal (egg/crate), rebirth screen with count-up | loud, but with a settings toggle | [[Game Feel and Juice]], [[Sleek Game and Roblox UI References]] |
| Indie game (Godot/Unity) | hit-stop and screen shake on impact, score count with pitch-rising ticks, run-end recap | loud | [[Game Feel and Juice]], [[Game UI Implementation in Engines]] |
| Discord bot | instant ephemeral ack, relative timestamps, disabled-after-use buttons | calm | [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] |
| Productivity web/SaaS | optimistic edits, Undo toasts, command palette with shortcut chips | calm | [[Sleek SaaS and Web App UI References]] |
| Mobile habit/consumer app | streak tick + haptic, milestone screen, share card | warm | [[Sleek Mobile App UI References]], [[Habit and Streak Design]] |
| Security tool | clear lock/unlock states, copy-and-clear ring, calm error copy | calm, never playful | [[Accessibility and UX of Security Apps]] |
| Desktop tray tool | tray icon states, no-focus toasts, remembered placement | silent | [[Sleek Desktop App UI References]] |
| Marketing site | fast first paint, one hero animation, real product screenshots | confident | [[Sleek Landing Page and Marketing Site References]] |

**Rule of thumb:** the more money, safety or work is at stake, the calmer the polish. The more the product is play, the louder — but always skippable.

---

## 13. Common AI mistakes when "adding polish" (new)

| Mistake | Why it hurts | Do this instead |
|---|---|---|
| Adding `transition: all 0.3s ease` to everything | animates layout properties, causes jank, feels slow | animate only `transform` and `opacity` with tokens |
| Confetti on every success | peaks lose value; looks cheap | one celebration per real milestone |
| Spinner for every request | flashes under 300 ms feel slower | delay 300 ms, minimum show 400 ms (11.2) |
| Generic copy ("Something went wrong") | users can't act | what, why, one fix, "Copy details" |
| Animations that block input | the app feels laggy | make animations interruptible; never `await` an animation before handling the next click |
| Forgetting reduced motion | accessibility failure, motion sickness | one global media query + check in JS celebrations |
| Haptics on scroll or timers | buzzing phone; uninstalls | one haptic per deliberate action |
| Client-side reward logic in Roblox "for the animation" | exploiters grant themselves rewards | server decides; client only animates the result |
| Ephemeral missing on personal bot replies | spams channels, leaks info | ephemeral for anything about one user |
| Dark mode as an inverted light theme | muddy contrast, glowing shadows | separate tokens per theme ([[Dark Mode, Glass and Neon Styles Done Right]]) |

---

## 14. Worked example 2 — polish pass on a Roblox simulator and a Discord economy bot (new)

### A. Roblox pet simulator: the egg-hatch moment

| Beat | Time | Spec |
|---|---|---|
| Press "Hatch" | 0 ms | button squashes to 0.94 (11.8); server validates currency and rolls the pet **before** any animation |
| Anticipation | 0–900 ms | egg wobbles 3 times, each wobble larger; camera FOV narrows 70 → 62 |
| Reveal | 900 ms | white flash 83 ms; pet model scales in with `Back` easing; rarity banner colour (Common grey, Rare blue, Epic purple, Legendary gold) |
| Rare drop | +0–600 ms | for Legendary+ only: sunburst rotation behind the pet, short sparkle burst, server-wide chat message "X hatched a Legendary!" (social proof) |
| Settle | 1.5–2.5 s | "Equip" (primary) and "Hatch again" (secondary) buttons fade in; **Skip** works at any point |
| Settings | — | "Fast hatch" toggle (owners of a pass get triple hatch and the toggle; the toggle itself is free — never sell the removal of annoyance you created) |

Odds disclosure for paid eggs follows [[Monetisation Policy, Safety and Age Rules]]; systems in [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]].

### B. Discord economy bot: the daily-claim moment

| Element | Spec |
|---|---|
| Ack | `deferReply` ephemeral within the 3 s window; answer in under 1 s normally |
| Success | "+250 coins · streak 6 days · 1 day to weekly bonus" — progress toward the next peak in the same line |
| Peak | day 7: an embed with the server's accent colour and one image; days 1–6: plain text |
| Failure | "Already claimed. Next daily in 3 hours" via `<t:…:R>` |
| Reminder | opt-in button "Remind me tomorrow" → one DM, never repeated unless re-enabled |
| Cooldown | server-side, keyed on user ID; survives restarts (stored in the database, not memory) |

Full bot patterns: [[Discord Bot Features That Make a Great Bot]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Key takeaways

- Use **83/167/250 ms** and **`(0,0,0,1)` in / `(1,0,1,1)` out** — consistency is itself polish.
- **Sound off by default in gaming contexts**; 3–5 sounds max; copy WinUI's focus-sound cycling for gamepad UIs.
- **Every empty state teaches the next step** with one button.
- **Follow NN/g's 0.1 / 1 / 10 s limits** for loading feedback; make long waits a moment.
- **Rare, short, skippable celebrations** have measurable retention value.

## Checklist
- [ ] Motion tokens defined once and used everywhere; reduced motion respected
- [ ] Every list/view has a specific empty state with one action
- [ ] Loading: nothing under 1 s, skeleton 1–10 s, progress + cancel over 10 s
- [ ] Errors say what, why and the one fix; "Copy details" button
- [ ] Destructive actions use Undo toasts (except truly irreversible ones)
- [ ] Sounds: ≤5, quiet, master toggle, off by default during games
- [ ] Toasts and overlays never take focus
- [ ] Window size/position and last view remembered per monitor
- [ ] Tray icon shows state (active profile, paused, update)
- [ ] Idle CPU/RAM measured and published
- [ ] Uninstall tested on a clean VM

## Worked example

**Polish pass on three example apps — an audio-switcher tray tool, a recipe web app and a 2FA authenticator** — the same tokens and rules above, turned into a spec an AI can build from. Build guides: [[Tray Utilities and Background Helpers Build Guide]], [[Secure Clipboard and Auto-Clear]].

### A. Audio-switcher tray tool: the profile-switch moment

| Element | Spec |
|---|---|
| Trigger | `valorant.exe` starts (process watcher) or hotkey **Ctrl+Alt+A** cycles output devices |
| Tray icon | 16/20/24/32 px variants; colour dot bottom-right crossfades 167 ms to the profile colour (Headset red `#FF4655`, Speakers grey `#9AA0A6`); paused state = hollow ring |
| Toast | in-house borderless window, 280×56 px, bottom-right above the taskbar, 12 px margin, 8 px corner radius, Mica/acrylic fallback to `#202020` at 92% opacity; text "Valorant profile · Headset"; shows 1.5 s, fade in 167 ms `ease.enter`, fade out 83 ms `ease.exit`; `WS_EX_NOACTIVATE` + `WS_EX_TRANSPARENT` so it never steals focus or clicks |
| Fullscreen rule | if the foreground window is exclusive/borderless fullscreen, skip the toast and (if opted in) send a 90 ms rumble at 30% low-frequency motor |
| Why tooltip | hovering the tray icon: "Headset — switched 14:02 because valorant.exe started" |
| Sound | a short confirmation chirp on the *new* device is opt-in (Settings → Feedback → "Play a test sound on switch", off) |
| Undo | toast has no buttons (it is click-through); undo is **Ctrl+Alt+Z** "Revert to previous device" for 10 s |

### B. Recipe web app: empty and first-success states

- **No recipes yet** (Recipes page): 80 px cookbook icon · headline "No recipes yet" · line "Paste a link or type one in — we'll pull out the ingredients." · one button **Add a recipe** (focus goes to the URL field). Secondary text link "Import from a file".
- **Import found nothing**: different copy — "We couldn't find a recipe on that page. Paste the ingredients instead." with **Type it in…**.
- **First success**: after the first recipe saves, a 3 s inline banner "Your first recipe is saved — add it to this week's plan?" with a 16 px tick that draws over 150 ms. No confetti; this is a tool.
- **Slider feel**: the servings slider rescales ingredient amounts live with a 50 ms debounce; the numbers change with no count-up animation (live meter rule).

### C. 2FA authenticator: copy-and-clear moment

| Element | Spec |
|---|---|
| Copy button | 32×32 px icon button beside the 6-digit code; on click the copy icon morphs to a tick for 1.2 s |
| Countdown | 16 px progress ring replaces the tick and drains over the auto-clear period (default **30 s**, options 10/30/60/90 s); the code's own 30 s validity ring stays separate |
| Toast | "Code copied · clears in 30 s" in the window footer (in-window, not an OS notification, so the account name is never shown on the lock screen) |
| On clear | ring finishes, a single 83 ms fade; no sound |
| Lock animation | app lock = 250 ms fade of content to the unlock screen; never a playful animation — trust beats delight here |
| Error copy | "Couldn't reach the backup location. Your codes are fine on this device — try again in a minute." + **Copy details** |

Not run — check before use.

```xml
<!-- WPF: fade-in for the profile toast using the note's motion tokens -->
<Storyboard x:Key="ToastIn">
  <DoubleAnimationUsingKeyFrames Storyboard.TargetProperty="Opacity">
    <SplineDoubleKeyFrame KeyTime="0:0:0.167" Value="1" KeySpline="0,0,0,1"/>
  </DoubleAnimationUsingKeyFrames>
  <DoubleAnimationUsingKeyFrames Storyboard.TargetProperty="(UIElement.RenderTransform).(TranslateTransform.Y)">
    <SplineDoubleKeyFrame KeyTime="0:0:0.167" Value="0" KeySpline="0,0,0,1"/>
  </DoubleAnimationUsingKeyFrames>
</Storyboard>
```

**Why these three:** they are the moments users meet every day (switch, empty screen, copy). Polishing daily moments beats polishing a once-a-year recap.

## Pitfalls
- **Celebrating everything** → nothing feels special.
- **Animations on live meters** every tick → jitter and CPU cost.
- **Haptics or rumble without opt-in** → annoying, and can interfere with games.
- **Spinners that flash under 1 s** → feel slower than nothing.
- **Mascot guilt in serious tools** → undermines trust.
- **Lottie files over ~200 KB** → slow first paint.
- **Polish before function** → a beautiful app that "does nothing" still gets one-star reviews.

## FAQ

**Which durations should I hard-code first?** Define `motion.faster` 83 ms, `motion.fast` 167 ms and `motion.normal` 250 ms as resources once (XAML `Duration` resources or CSS custom properties) and reference them everywhere. See [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

**Should a gaming utility ever play sounds?** Only opt-in. Gamers are usually on voice chat, so default to silent and offer one toggle; gamepad-driven handheld UIs are the exception where focus sounds help.

**How do I show a toast over a game without breaking it?** Don't, in exclusive fullscreen. In borderless windows use a click-through, no-activate topmost window, and skip it entirely if the user turned "quiet in games" on. See [[Overlays, FPS Counters and Anti-Cheat Safety]].

**Is confetti appropriate in a security app (2FA app, password manager, file encryptor)?** No. Security apps should feel calm and predictable; save celebration for neutral milestones such as "All accounts backed up" and keep it to a small tick and one line. See [[Accessibility and UX of Security Apps]].

**What is the cheapest polish with the biggest payoff?** Remembering window position and last view, human error copy, and tray icon states. All three are under a day of work and are noticed in reviews.

**How do I respect reduced motion in WPF?** Read `SystemParameters.ClientAreaAnimation` (and `UISettings.AnimationsEnabled` on WinUI); when false, swap slides and scales for instant changes or short fades, and keep state feedback. See [[Accessibility for Desktop Apps]].

**Lottie or Rive for a celebration?** Lottie if a designer is exporting from After Effects and the animation is linear; Rive if it needs states or input (hover, progress). Either way keep files under ~200 KB and lazy-load them.

**How long should an Undo toast stay?** About 5 s, longer (8–10 s) if the action removed many items. Pause the timer while the pointer hovers the toast.

**How do I make a Roblox UI feel premium without lag?** Tween `UIScale` and transparency rather than `Size` and `Position` of many frames, reuse tweens, keep particle counts low on mobile, and let the server decide every reward while the client only animates the result (section 11.8).

**What does "polish" mean for a Discord bot that has no animations?** Speed of acknowledgement, ephemeral privacy, relative timestamps, consistent embed colour, disabled stale buttons and human error copy (section 11.9). Those are what top bots get right — see [[Discord Bot Teardowns - What the Top Bots Do Right]].

**How many celebrations per session?** One for a typical user. Track it (a session flag) and downgrade further peaks to a tick and one line.

**Should loading states use spinners or skeletons?** Skeletons for content with a known shape (lists, cards, profiles); a small spinner only inside a button that is running an action. Never both at once.

**What is the fastest way to check polish before launch?** Run the section 10 quality bar against a slowed-down screen recording of the main flow, then test with reduced motion on and with a slow network profile.

## Unverified / changes fast
- Values marked (spec) are recommendations; haptic guidance for iOS is general knowledge (the Apple HIG page didn't load).
- View Transitions browser support (Firefox version) and `navigator.vibrate` support on iOS are general knowledge as of 2026-12-01 — check caniuse.com.
- discord.js `MessageFlags.Ephemeral` replacing the older `ephemeral: true` option is from the v14 docs as remembered; check the current discord.js guide.
- Code in section 11 was not run.
- Go-live pulse and Stream Deck icon behaviour are general knowledge.

## Real-world references

- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — toast, dialog and progress behaviour specs to pair with the timings here.
- [[Screen Blueprints - Common App and Web Screens]] — empty, error and settings screen layouts.
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI apps (PowerToys and others) whose toasts and tray states you can read in code.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — tray and overlay polish in gaming tools.
- Microsoft Learn, Timing and easing — https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing
- NN/g, Response Times: The 3 Important Limits — https://www.nngroup.com/articles/response-times-3-important-limits/
- Duolingo blog, streak milestone animation — https://blog.duolingo.com/streak-milestone-design-animation/
- PowerToys source (FancyZones toast, Command Palette) — https://github.com/microsoft/PowerToys

## Sources

- https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing
- https://learn.microsoft.com/en-us/windows/apps/design/style/sound
- https://learn.microsoft.com/en-us/windows/apps/design/style/rounded-corner
- https://www.nngroup.com/articles/response-times-3-important-limits/
- https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- https://learn.microsoft.com/en-us/windows/powertoys/command-palette/overview
- https://learn.microsoft.com/en-us/windows/powertoys/fancyzones
- https://raycast.com/blog/a-fresh-look-and-feel
- https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast
- https://www.raycast.com/changelog/macos/0-66
- https://culturedcode.com/things/features/
- https://blog.duolingo.com/streak-milestone-design-animation/
- https://techcrunch.com/2024/02/23/arc-browsers-new-ai-powered-pinch-to-summarize-feature-is-clever-but-often-miss-the-mark/
- https://medal.tv/premium
- https://github.com/SteamDeckHomebrew/decky-loader
- https://www.candu.ai/blog/linear-onboarding-teardown
- https://www.voidtools.com/faq/ — published performance numbers (v)
- https://www.razer.com/synapse-4 — profile migration (checked 2026-11-27)
- https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API — View Transitions (not re-checked 2026-12-01)
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- https://docs.expo.dev/versions/latest/sdk/haptics/ — expo-haptics API
- https://create.roblox.com/docs/reference/engine/classes/TweenService — TweenService
- https://discordjs.guide/ — interactions, deferring and ephemeral replies
- https://github.com/catdad/canvas-confetti — `disableForReducedMotion` option

## Related
- [[App Teardowns MOC]] · [[UI Patterns That Keep Users]] · [[Feature Ideas Bank]] (section 9) · [[Onboarding Patterns That Work]]
- [[Motion and Micro-interactions]] · [[Game Feel and Juice]] · [[Accessibility Checklist]] · [[UI Review Checklist]]
- [[Notifications Settings Logging and System Integration]] · [[UX Patterns for AI Features]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek Game and Roblox UI References]] · [[Sleek Mobile App UI References]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Desktop App UI References]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Component State Matrix]]
