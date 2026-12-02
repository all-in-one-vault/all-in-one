---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, onboarding, first-run, coach-marks, product-tour, checklist, empty-state, permissions, tutorial]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "The UI design of onboarding: which first-run surface to use (welcome screen, setup wizard, sample data, empty-state guidance, checklist, coach marks, contextual tips, permission priming, what's-new), layout and copy specs, skip/resume rules, accessible tours, game tutorial prompts, and copy-paste code for React (Popover API + checklist), Driver.js, WinUI TeachingTip, SwiftUI TipKit, Compose tooltips and Roblox tutorial highlights."
use-when: ["designing the first screens a new user sees in an app, tool, extension or game", "choosing between a product tour, checklist, sample data or contextual tips", "building coach marks or tooltips that point at UI", "designing a permission request (notifications, camera, location) that users accept", "designing a game tutorial prompt or highlight", "announcing new features to existing users"]
stack: [html, css, tailwind, react, winui, xaml, csharp, swiftui, kotlin, compose, luau, roblox]
level: intermediate
verified: 2026-12-01
---

# Onboarding and First-Run Experience Design

Onboarding is the UI that exists only to get a new user to their first success. Product strategy for that (activation metrics, flows of famous apps, psychology) lives in [[Onboarding Patterns That Work]] and [[First-Time User Experience]]; this note is the **design system** side: which surfaces to use, how they look and behave, what they say, how users skip and resume them, and how to build them accessibly on each stack.

> [!summary] TL;DR
> - **Best onboarding is the product itself:** sensible defaults, sample data or templates, and empty states that tell users the next action. Add explicit onboarding UI only where the product can't explain itself.
> - **Surface ladder (least to most interruptive):** empty-state guidance → inline hint → contextual tip (shown once, at the moment of need) → checklist → setup wizard → modal welcome → full product tour. Climb only as far as needed.
> - **Avoid front-loaded carousels and 8-step tours.** If you need a tour, 3–5 steps, each pointing at one real control, with progress ("2 of 4"), Skip and Back, and the option to replay from Help.
> - **Checklists beat tours for multi-session setup:** 3–6 tasks, the first pre-ticked ("Create account ✓"), each task links to where it's done, progress shown, dismissable, ticks itself when the user does the thing anywhere.
> - **Permission priming:** ask for OS permissions only when the user does something that needs them, preceded by a short in-app explainer with a clear benefit; respect "Not now" and offer a path back in Settings.
> - **Accessibility:** tours must move focus to the tip, be operable by keyboard (Esc closes, Tab within, arrows or buttons for next/back), not trap focus permanently, and not rely on a dimmed spotlight alone to show what is meant.

## Use this note when
- You are designing the first-run of an app, desktop tool, browser extension, Discord bot dashboard or game.
- You must choose between a tour, checklist, wizard, tips or sample content.
- You are building coach marks / tooltips / spotlights that point at real UI.
- You are designing a permission request, a "what's new" announcement or a game tutorial prompt.
- Read instead: [[Onboarding Patterns That Work]] (17 real first-run flows and ready flows by app type); [[First-Time User Experience]] (psychology, activation metrics, funnel code); [[Retention Onboarding and Push]] (push strategy); [[Game Menus Inventory Shop and Onboarding]] (game onboarding screens); [[Illustration and Empty-State Art Direction]] (empty-state visuals); [[Forms and Validation UX]] (sign-up forms).

## 1. The onboarding surfaces

| Surface | What it is | Interrupts | Best for | Avoid when |
|---|---|---|---|---|
| **Defaults + sample data** | The product opens with something real to explore (template project, demo server, example playlist) | None | Tools with a blank-canvas problem | Sample data could be mistaken for real data — label it "Example" and make it one-click removable |
| **Empty-state guidance** | The empty screen explains the area and shows the first action | None | Every list/dashboard | — (always design this) |
| **Inline hint** | A small dismissible note inside the layout ("Tip: drag files here") | Low | Explaining a non-obvious interaction in place | The hint duplicates a label |
| **Contextual tip / coach mark** | A popover attached to a control, shown once when relevant | Low–medium | New or hidden features at the moment of need | Many at once; on first launch before users act |
| **Hotspot / beacon** | A pulsing dot on a control that opens a tip on click | Low | Optional discovery | More than one or two on a screen |
| **Checklist** | A panel listing setup tasks with progress | Low (user-paced) | Multi-session setup (connect data, invite team, install) | Single-step products |
| **Setup wizard** | Linear steps that configure essentials | High | Desktop tools/installers, hardware pairing, bot set-up where config is required to work | Optional settings (put them in Settings) |
| **Welcome modal** | One dialog on first launch | High | One key choice (theme, role, import) or a legal/licence step | Marketing copy |
| **Product tour** | A sequence of coach marks through the UI | High | Complex, dense UIs with novel layout | Simple apps; users who already know the domain |
| **Video / animation** | Short demo | Medium | Gestures and spatial interactions | Long (>30 s) or required |
| **What's new** | Announcement of new features to existing users | Low–medium | Real, user-visible changes | Every minor release |
| **Permission priming** | In-app explainer before an OS permission prompt | Medium | Notifications, camera, location, contacts, accessibility, screen capture | On first launch with no context |

### Decision guide
1. Can defaults, templates or sample data remove the need? → Do that first.
2. Is the problem "what do I do on this empty screen?" → **empty-state guidance** with a primary action.
3. Must users configure something before the product works (account link, folder, API key, server)? → **short wizard** (≤ 3–4 steps) or **welcome modal** with one choice.
4. Are there several setup tasks over days? → **checklist**.
5. Is a specific feature hard to discover? → **contextual tip** triggered when the user is in the right place (or after they struggle, e.g. third manual repeat).
6. Is the whole layout unfamiliar (pro tools, editors)? → **short tour** (3–5 steps), skippable and replayable.
7. Does a feature need an OS permission? → **priming screen** right before the system prompt, triggered by the user's action.

## 2. Layout and component specs

### Welcome modal
- Width 480–560 px (desktop), full-screen sheet on phones.
- Content: app icon or small illustration, headline ≤ 6 words, one sentence, **one** primary button, one secondary text button ("Skip" / "I'll do this later").
- Never more than one modal on first launch; never stack a modal on top of a tour.

### Setup wizard
- Steps visible ("Step 2 of 3" or a stepper with labels), Back always available, the primary button names the next action ("Connect folder", not "Next" where possible).
- Each step one decision; defaults pre-selected; "Skip for now" for optional steps.
- Final step = first success ("Your first clip is ready — Open it"), not "Finish".
- Keep state if the user closes the app mid-wizard; resume where they left.

### Coach mark / tip
- Popover 240–320 px wide, 12–16 px padding, 8–12 px radius, an arrow pointing at the target, placed so it doesn't cover the target.
- Content: title (≤ 5 words), body ≤ 2 short sentences, actions: primary "Got it" / "Next", secondary "Skip tour", progress "2 of 4".
- Optional spotlight: dim the rest of the UI to ~40–60 % black with a cut-out around the target (8 px padding, matching radius). The spotlight is decoration: the tip text must still say which control it means ("Use **Export** in the top right…").
- Show each tip once; record dismissal per user (server-side if users switch devices).

### Checklist
- Location: a panel in a sidebar or a launcher button with a progress ring ("Get started 2/5") that opens a popover.
- 3–6 items, each with icon/check, short task name ("Connect your bank"), optional time estimate ("2 min"), and an action link that goes straight to the place where it's done.
- First item pre-checked (endowed progress), completed items struck or ticked but still visible, a celebratory but brief completion state, then the checklist disappears (with a way to reopen from Help).
- Auto-complete items when the user does the action anywhere in the app.

### Hotspot
- 10–12 px dot with a 2 s pulse ring (no pulse under reduced motion), accent colour, placed on the corner of the control; a button with `aria-label="New: bulk edit — learn more"`.

### Permission priming screen
- Illustration or icon of the benefit, headline with the benefit ("Get notified when your export finishes"), one sentence about what you will and won't do ("Only for exports and replies. No marketing."), primary "Turn on notifications" (then show the OS prompt), secondary "Not now".
- If the OS permission was denied before, the primary button opens system Settings with instructions.

### Game tutorial prompts
- Short imperative text near the action ("Jump: Space / A") with the input glyph for the current device, a pointing arrow or ghost hand, and highlight on the relevant HUD element; disappear as soon as the player does it (learn by doing).
- One new mechanic at a time; never block with long text; offer "skip tutorial" for returning players (see [[First-Time User Experience]]).

## 3. Copy rules

| Do | Don't |
|---|---|
| Name the benefit: "Import your playlists so you don't start from zero" | "Welcome to the all-in-one solution for…" |
| Use the user's words and the real button labels | Internal feature names |
| One action per message | Three links in a tip |
| "Skip" / "I'll do this later" | Guilt copy ("No thanks, I don't like saving time") |
| Say how long it takes ("2 minutes") | Hide that a step needs a credit card or admin rights |
| Celebrate briefly and point to the next step | Confetti on every click |

## 4. Rules for skipping, resuming and re-entry
- Every onboarding surface can be skipped or dismissed; skipping must not break the product.
- Never re-show a dismissed tour automatically. Offer "Replay tour" in Help.
- Resume interrupted wizards/checklists where they stopped.
- Returning users and users on a second device: don't re-onboard; store progress on the account.
- Respect user expertise: if someone has already done the thing (imported data, used the shortcut), don't teach it.
- Don't gate the product behind a tour or a video.

## 5. Accessibility
- **Focus:** when a tip opens, move focus to it (its heading or first button); when it closes, return focus to the target or the element that triggered it.
- **Keyboard:** Esc closes; Tab cycles within the tip; Next/Back are real buttons; don't trap focus in a non-modal tip (Tab past it should return to the page).
- **Semantics:** non-modal tips as `role="dialog"` with `aria-modal="false"` and an accessible name, or the HTML Popover API (`popover="manual"`), which handles top-layer rendering; spotlight tours that block the page are modal and must trap focus correctly.
- **Target reference:** describe the target in text ("the Export button in the toolbar") — screen-reader and low-vision users can't see the arrow.
- **Motion:** no pulsing hotspots or animated arrows under reduced motion.
- **Timing:** tips never auto-advance on a timer (WCAG 2.2.1).
- **Zoom/reflow:** at 400 % zoom tips must not cover the target permanently; fall back to a docked panel.
- **Contrast:** the dimmed overlay must still leave the target and tip at ≥ 4.5:1 text contrast.

## 6. Measuring (lightly)
Track, with consent and minimal data: completion of each checklist item, tour step drop-off, time to first success, and how many users reopen tips from Help. Remove steps nobody needs. See [[Analytics Crash Reporting and Experiments]] and [[First-Time User Experience]] for funnels.

## 7. Code

### React + Tailwind v4: an accessible coach mark with the Popover API

The HTML Popover API (`popover` attribute, `showPopover()`) is Baseline and renders in the top layer. CSS anchor positioning makes arrow placement easy where supported; this example positions with JavaScript so it works everywhere.

Not run — check before use.

```tsx
import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Step = { target: string; title: string; body: string };

export function Tour({ id, steps, onDone }: { id: string; steps: Step[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const pop = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const step = steps[i];

  useLayoutEffect(() => {
    const t = document.querySelector<HTMLElement>(step.target);
    const p = pop.current;
    if (!t || !p) return;
    t.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const r = t.getBoundingClientRect();
    const w = 300;
    setPos({ top: r.bottom + 12 + window.scrollY, left: Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12) + window.scrollX });
    p.showPopover();
    p.querySelector<HTMLElement>("h2")?.focus();
    t.setAttribute("data-tour-active", "true");
    return () => t.removeAttribute("data-tour-active");
  }, [i, step.target]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  function finish() {
    pop.current?.hidePopover();
    try { localStorage.setItem(`tour:${id}`, "done"); } catch {}
    document.querySelector<HTMLElement>(step.target)?.focus();
    onDone();
  }

  return (
    <div ref={pop} popover="manual" role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-body"
      style={{ position: "absolute", top: pos.top, left: pos.left, width: 300, margin: 0 }}
      className="rounded-xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
      <p className="mb-1 text-xs text-zinc-500">{i + 1} of {steps.length}</p>
      <h2 id="tour-title" tabIndex={-1} className="font-semibold outline-none">{step.title}</h2>
      <p id="tour-body" className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{step.body}</p>
      <div className="mt-4 flex items-center gap-2">
        <button onClick={finish} className="text-sm text-zinc-500 underline">Skip tour</button>
        {i > 0 && <button onClick={() => setI(i - 1)} className="ml-auto h-8 rounded-md border px-3 text-sm">Back</button>}
        <button onClick={() => (i < steps.length - 1 ? setI(i + 1) : finish())}
          className={`${i > 0 ? "" : "ml-auto"} h-8 rounded-md bg-indigo-600 px-3 text-sm font-medium text-white`}>
          {i < steps.length - 1 ? "Next" : "Done"}
        </button>
      </div>
    </div>
  );
}
```

```css
/* Highlight the current target without a full-page overlay (non-modal tour). */
[data-tour-active="true"] {
  outline: 3px solid #6366F1;
  outline-offset: 4px;
  border-radius: 8px;
  position: relative;
  z-index: 1;
}
@media (prefers-reduced-motion: no-preference) {
  [data-tour-active="true"] { transition: outline-offset 150ms ease-out; }
}
```

Usage: `{!seen && <Tour id="editor-v1" steps={[{ target: "#new-btn", title: "Create a project", body: "Use New in the top left to start from a template." }, …]} onDone={…} />}` where `seen` is read from storage (wrap in try/catch) or, better, from the user's account.

### React: self-completing setup checklist

Not run — check before use.

```tsx
type Task = { id: string; label: string; minutes?: number; href: string; done: boolean };

export function SetupChecklist({ tasks, onHide }: { tasks: Task[]; onHide: () => void }) {
  const done = tasks.filter(t => t.done).length;
  const pct = Math.round((done / tasks.length) * 100);
  return (
    <aside aria-labelledby="setup-h" className="w-80 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex items-center justify-between">
        <h2 id="setup-h" className="font-semibold">Get set up</h2>
        <button onClick={onHide} className="text-sm text-zinc-500 underline">Hide</button>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <progress max={tasks.length} value={done} aria-label={`${done} of ${tasks.length} setup tasks done`} className="h-2 flex-1 accent-indigo-600" />
        <span className="text-sm tabular-nums text-zinc-600">{pct}%</span>
      </div>
      <ol className="mt-4 space-y-1">
        {tasks.map(t => (
          <li key={t.id}>
            <a href={t.href} aria-label={`${t.label}${t.done ? " (done)" : ""}`}
              className="flex items-center gap-3 rounded-lg p-2 hover:bg-zinc-50 dark:hover:bg-white/5">
              <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full border text-xs ${t.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-zinc-300"}`}>{t.done ? "✓" : ""}</span>
              <span className={`flex-1 text-sm ${t.done ? "text-zinc-400 line-through" : ""}`}>{t.label}</span>
              {!t.done && t.minutes && <span className="text-xs text-zinc-500">{t.minutes} min</span>}
            </a>
          </li>
        ))}
      </ol>
      {done === tasks.length && <p role="status" className="mt-3 text-sm text-emerald-700">All set. You can reopen this list from Help.</p>}
    </aside>
  );
}
```

Mark tasks done from real events (server: "first invoice sent"), not from clicks on the checklist.

### Driver.js tour (if you prefer a library)

Not run — check before use. `driver.js` 1.14.0 on npm (2026-12-01).

```ts
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

const tour = driver({
  showProgress: true,
  allowClose: true,
  overlayOpacity: 0.5,
  nextBtnText: "Next", prevBtnText: "Back", doneBtnText: "Done",
  steps: [
    { element: "#new-btn", popover: { title: "Create a project", description: "Start from a template or a blank project." } },
    { element: "#share-btn", popover: { title: "Invite your team", description: "Share with edit or view access." } },
    { element: "#help-btn", popover: { title: "Replay this tour", description: "Find this tour again under Help." } },
  ],
  onDestroyed: () => markTourSeen("projects-v1"),
});
tour.drive();
```

Check the library's focus management with a screen reader before shipping; add `aria-live` text if steps change without focus moving.

### WinUI 3: TeachingTip for a contextual tip

Not run — check before use.

```xml
<Button x:Name="RecordButton" Content="Record" />
<TeachingTip x:Name="HotkeyTip"
             Target="{x:Bind RecordButton}"
             Title="Record without leaving your game"
             Subtitle="Press Win+Alt+R at any time. You can change the shortcut in Settings."
             PreferredPlacement="Bottom"
             IsLightDismissEnabled="False"
             ActionButtonContent="Change shortcut"
             CloseButtonContent="Got it"
             ActionButtonClick="HotkeyTip_ActionButtonClick"
             Closed="HotkeyTip_Closed" />
```

```csharp
// Show after the user's first manual recording, not on first launch.
private void OnFirstRecordingSaved()
{
    if (!_settings.Get<bool>("tip.hotkey.seen")) HotkeyTip.IsOpen = true;
}
private void HotkeyTip_Closed(TeachingTip sender, TeachingTipClosedEventArgs args) => _settings.Set("tip.hotkey.seen", true);
private void HotkeyTip_ActionButtonClick(TeachingTip sender, object args) { sender.IsOpen = false; Frame.Navigate(typeof(ShortcutsPage)); }
```

### SwiftUI: TipKit (iOS 17+) with a rule

Not run — check before use.

```swift
import TipKit

struct ShareTip: Tip {
    @Parameter static var savedWorkouts: Int = 0
    var title: Text { Text("Share a workout") }
    var message: Text? { Text("Send a summary card to friends from the share button.") }
    var image: Image? { Image(systemName: "square.and.arrow.up") }
    var rules: [Rule] { [#Rule(Self.$savedWorkouts) { $0 >= 2 }] }   // only after 2 saved workouts
}

struct WorkoutDetail: View {
    let shareTip = ShareTip()
    var body: some View {
        ScrollView { /* … */ }
            .toolbar {
                ToolbarItem {
                    ShareLink(item: summaryURL) { Image(systemName: "square.and.arrow.up") }
                        .popoverTip(shareTip)
                }
            }
    }
}

@main struct FitApp: App {
    init() { try? Tips.configure([.displayFrequency(.daily)]) }   // at most one tip per day
    var body: some Scene { WindowGroup { RootView() } }
}
// Elsewhere, after saving: ShareTip.savedWorkouts += 1
```

### Jetpack Compose: a rich tooltip on first use

Not run — check before use. Tooltip APIs in Material 3 have changed between versions; check your BOM.

```kotlin
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FilterButtonWithTip(showTip: Boolean, onTipDismissed: () -> Unit, onClick: () -> Unit) {
    val state = rememberTooltipState(isPersistent = true)
    LaunchedEffect(showTip) { if (showTip) state.show() }
    TooltipBox(
        positionProvider = TooltipDefaults.rememberRichTooltipPositionProvider(),
        tooltip = {
            RichTooltip(
                title = { Text("Filter by distance") },
                action = { TextButton(onClick = { state.dismiss(); onTipDismissed() }) { Text("Got it") } }
            ) { Text("Show only runs between two distances.") }
        },
        state = state
    ) {
        IconButton(onClick = onClick) { Icon(Icons.Default.FilterList, contentDescription = "Filter") }
    }
}
```

### Roblox (Luau): tutorial highlight + prompt that completes by doing

Not run — check before use.

```lua
--!strict
-- Shows "Open the Shop" prompt with a pulsing outline around the Shop button; completes when the shop opens.
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local hud = player:WaitForChild("PlayerGui"):WaitForChild("HUD") :: ScreenGui
local shopButton = hud:WaitForChild("ShopButton") :: GuiButton
local shopFrame = player.PlayerGui:WaitForChild("Shop"):WaitForChild("Main") :: Frame

if player:GetAttribute("TutorialShopDone") then return end

local ring = Instance.new("UIStroke")
ring.Thickness = 4; ring.Color = Color3.fromHex("FFE066"); ring.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
ring.Parent = shopButton
local pulse = TweenService:Create(ring, TweenInfo.new(0.8, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true), { Transparency = 0.6 })
pulse:Play()

local prompt = Instance.new("TextLabel")
prompt.AnchorPoint = Vector2.new(0, 0.5)
prompt.Position = UDim2.new(1, 12, 0.5, 0)
prompt.Size = UDim2.fromOffset(220, 44)
prompt.BackgroundColor3 = Color3.fromHex("1B1B2F"); prompt.BackgroundTransparency = 0.1
prompt.TextColor3 = Color3.fromHex("FFFFFF"); prompt.Font = Enum.Font.GothamBold; prompt.TextSize = 18
prompt.Text = if UserInputService.TouchEnabled then "Tap the Shop to buy your first pet" else "Click the Shop to buy your first pet"
prompt.Parent = shopButton
Instance.new("UICorner", prompt).CornerRadius = UDim.new(0, 10)

local conn: RBXScriptConnection
conn = shopFrame:GetPropertyChangedSignal("Visible"):Connect(function()
	if shopFrame.Visible then
		conn:Disconnect()
		pulse:Cancel(); ring:Destroy(); prompt:Destroy()
		player:SetAttribute("TutorialShopDone", true) -- also save server-side via a validated RemoteEvent
	end
end)
```

Respect a reduced-motion setting if your experience offers one (stop the pulse); keep prompts short and near the target; don't block other HUD buttons.

## Worked example — first run of a team task-board web app

**Context:** an example project-management SaaS ("Tasklane"): new workspace owners must create a board, invite teammates and connect a chat integration. Most value appears once two people collaborate.

**Plan (surface ladder):**

| Moment | Surface | Spec |
|---|---|---|
| Sign-up done | Welcome modal (one choice) | "What are you planning?" — 4 template cards (Product roadmap, Sprint board, Content calendar, Blank). Primary: "Use template". Secondary: "Start blank" |
| Board opens | Sample data | Template cards labelled "Example" with a banner "These are example tasks — Clear examples" |
| Same screen | Checklist (collapsed launcher "Get started 1/5") | ✓ Create workspace · Add your first task (1 min) · Invite a teammate (1 min) · Connect chat (2 min) · Set a due date |
| First task created | Contextual tip on the "Assign" avatar slot | "Assign it to someone — tasks with owners get done" · Got it |
| User tries to invite | Inline form, no tip | Email field, role select, "Send invite" |
| Third visit, no integration yet | Hotspot on "Integrations" in the sidebar | Tip opens on click only |
| 2 weeks later, new feature | What's new | One small "New" badge on "Timeline" + a changelog entry; no modal |

**Visual tokens:** tips white `#FFFFFF` with `#E4E4E7` border, 12 px radius, shadow `0 10px 30px rgb(0 0 0 / .12)`; accent `#4F46E5`; checklist progress bar 8 px; hotspot 10 px `#4F46E5` with a 2 s pulse (off under reduced motion).

**Copy samples:** "Invite a teammate — boards work best with two or more people." · "Clear examples" · "Get started 3/5".

**Accessibility:** checklist launcher is a button with `aria-expanded`; tips are non-modal popovers that take focus and return it; examples banner is a `role="status"` region when examples are cleared.

## Second worked example — permission priming in a mobile running app (SwiftUI)

**Context:** an example running app ("Stride") needs location (for routes) and notifications (for weekly summaries). Asking for both on first launch would get many denials.

**Plan:**
1. First launch: no permission prompts. Home shows "Start a run" and a sample route on the map labelled "Example".
2. User taps **Start a run** → priming sheet: map icon, "Track your route and pace", "Location is used only during runs. You can stop it any time.", primary **Allow location**, secondary **Run without GPS** (manual distance). Primary triggers `CLLocationManager.requestWhenInUseAuthorization()`.
3. After the first finished run → summary screen with an inline card: "Want a weekly summary every Sunday?" → **Turn on** shows the notification prompt; **Not now** hides the card for 14 days.
4. If location was denied: the Start button shows a banner "Location is off — Open Settings" linking to `UIApplication.openSettingsURLString`.

Not run — check before use.

```swift
struct LocationPrimingSheet: View {
    var onAllow: () -> Void
    var onSkip: () -> Void
    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "map.fill").font(.system(size: 44)).foregroundStyle(.tint).accessibilityHidden(true)
            Text("Track your route and pace").font(.title2.bold()).multilineTextAlignment(.center)
            Text("Location is used only while a run is active. You can stop it any time in Settings.")
                .multilineTextAlignment(.center).foregroundStyle(.secondary)
            Button(action: onAllow) { Text("Allow location").frame(maxWidth: .infinity, minHeight: 44) }
                .buttonStyle(.borderedProminent)
            Button("Run without GPS", action: onSkip)
        }
        .padding(24)
        .presentationDetents([.medium])
    }
}
```

Text matches the `NSLocationWhenInUseUsageDescription` string so the system prompt and the priming sheet say the same thing.

## What great looks like (acceptance checklist)
- [ ] A new user reaches a first success (the product's core value) without reading anything, using defaults, templates or sample data.
- [ ] Every empty state explains the area and offers the next action.
- [ ] At most one interruptive surface on first launch; tours ≤ 5 steps; wizards ≤ 4 steps.
- [ ] Every surface is skippable; skipping never blocks features; dismissals persist across devices for signed-in users.
- [ ] Tips appear at the moment of need (triggered by context), once.
- [ ] Checklists auto-complete from real actions and disappear when done, with a way back.
- [ ] OS permissions are requested only after a user action that needs them, after a priming screen, with a Settings path if denied.
- [ ] Tours manage focus, work with keyboard and screen readers, and describe targets in words.
- [ ] No animation under reduced motion; no timed auto-advance.
- [ ] Replay/reopen available from Help.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| 5-screen intro carousel before sign-up | Users skip it and remember nothing | Show value inside the product; one welcome choice at most |
| 10-step product tour on first launch | Fatigue; users close it at step 2 | 3–5 steps, or contextual tips over time |
| Asking for every permission at launch | High denial rate; often permanent on iOS | Prime at the moment of need |
| Tooltips with no way to dismiss | Blocks UI, frustrates | Close button + Esc + "Got it" |
| Tour steps pointing at elements that are off-screen or not rendered yet | Broken arrows, crashes | Scroll into view; wait for the element; skip missing steps |
| Storing "seen" only in localStorage | Repeats on every device/browser; fails in private mode | Store on the account; wrap storage in try/catch |
| Sample data mixed with real data unlabeled | Users delete or export fake data | Label "Example" and offer one-click clear |
| Gamified confetti for trivial steps | Patronising | Brief confirmation; celebrate real milestones only |
| Spotlight overlay as the only indicator | Screen-reader users don't know what's meant | Name the target in the text |
| Re-onboarding returning users after an update | Annoying | What's-new badge/changelog instead |

## FAQ

**Should we have a product tour at all?** Only if the layout is genuinely novel or dense. For most apps, contextual tips and good empty states work better and annoy less.

**Checklist or wizard?** Wizard when the product cannot work without setup (choose a folder, link an account) and the steps take under ~2 minutes together; checklist when setup spans sessions or is optional.

**When should tips appear?** When the user is in the right context and would benefit now: after a related action, after repeated manual work, or when they open a feature for the first time — never all on first launch.

**How do I handle onboarding for teams?** Different paths for the workspace creator (setup) and invited members (orientation: "This is your team's board"). Invited users should land directly in the shared content.

**What about "What's new" modals?** Use a badge + changelog for most releases; a modal only for big changes that affect how people work, and only once.

**How do Discord bots onboard?** On `guildCreate`, send one setup message to the system channel or the inviter with a single "Set up" button that opens a modal or the dashboard; see [[Onboarding Patterns That Work]] for code.

**How do browser extensions onboard?** Open a welcome page on install (`runtime.onInstalled`) with one setup action and a "pin the extension" hint; see [[Browser Extension UI References]].

**Do games need a separate tutorial level?** Usually not: teach in the first level with prompts that complete on action, and let returning players skip. See [[First-Time User Experience]].

## Pitfalls
- **Tours that break after a redesign** — tie steps to stable `data-tour` attributes, not CSS classes, and test them in CI.
- **Layering:** tips under modals or behind sticky headers; use the top layer (Popover API) or a portal with a high z-index.
- **Mobile keyboards** covering tips that point at inputs; place tips above inputs on phones.
- **Localisation** lengthens tip text by 30–50 %; allow tips to grow, don't fix heights ([[Localisation Layout - RTL and Text Expansion]]).
- **Analytics over-collection** on onboarding steps — collect only what you'll act on, with consent.
- **Dark patterns:** pre-ticked marketing opt-ins in onboarding forms or confirm-shaming copy are illegal or risky in the UK/EU and erode trust (see [[Dark Patterns and the Law - Regulation Tracker]]).

## Unverified / changes fast
- Package versions on npm 2026-12-01: `driver.js` 1.14.0, `shepherd.js` 16.0.0, `react-joyride` 3.2.0, `@reactour/tour` 3.8.0 — APIs and accessibility behaviour vary; test with a screen reader.
- CSS anchor positioning cross-browser status — **unverified** for late 2026; the example uses JavaScript positioning.
- TipKit API (`Tips.configure`, `#Rule`, `popoverTip`) as of iOS 17/18 — check for iOS 26 changes.
- Material 3 Compose `TooltipBox`/`RichTooltip` signatures changed across versions — check your BOM.
- WinUI `TeachingTip` properties are long-stable but check Windows App SDK release notes.

## Real-world references
- [[Onboarding Patterns That Work]] — step-by-step first runs of 17 apps and flows by app type.
- [[First-Time User Experience]] — psychology, activation, Roblox FTUE principles.
- [[Illustration and Empty-State Art Direction]] — empty states that onboard.
- [[Mobile App UI References]] and [[Sleek SaaS and Web App UI References]] — onboarding and empty-state screens.
- Apple HIG "Onboarding" and TipKit docs; Material Design onboarding guidance; Microsoft TeachingTip docs; WAI-ARIA APG dialog pattern.

## Sources
- npm registry — driver.js, shepherd.js, react-joyride, @reactour/tour versions (checked 2026-12-01).
- MDN, Popover API (`popover` attribute, `showPopover()`) — Baseline status not re-checked 2026-12-01.
- Apple Developer Documentation: TipKit; Microsoft Learn: TeachingTip (API names from docs as remembered).

## Related
- [[UI Design MOC]] · [[Navigation and Information Architecture]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]] · [[Loading, Progress and Perceived Performance]]
- [[Forms and Validation UX]] · [[Component State Matrix]] · [[Accessibility Checklist]] · [[Motion and Micro-interactions]] · [[Laws of UX]]
- [[Game Menus Inventory Shop and Onboarding]] · [[Game Input and Readability]] · [[Retention Onboarding and Push]] · [[UI Sound Design and Haptic Feedback]]
