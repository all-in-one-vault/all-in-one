---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, mobile]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "Phone, tablet and foldable layout rules: choosing tab bar vs rail vs drawer, Android window size classes and Apple size classes, thumb zones, touch target sizes, safe areas and edge-to-edge, standard component heights, mobile forms and gestures, plus code for CSS/PWA, Compose, SwiftUI and Roblox safe insets."
use-when: ["building a mobile app, PWA or companion app", "choosing navigation for phone and tablet", "placing buttons for one-handed use", "handling notches, home indicators and edge-to-edge", "laying out a mobile game or Roblox UI for phones"]
stack: [css, pwa, compose, material3, swiftui, flutter, roblox]
level: intermediate
verified: 2026-11-28
---

# Mobile Layout and Navigation

Navigation patterns, thumb reach, touch targets, safe areas and adaptive breakpoints for phones, tablets and foldables, plus how they carry over to mobile games. Companion-app specifics: [[Mobile Companion Apps Build Guide]] and [[Cross-platform Companion Apps]].

> [!summary] TL;DR
> - **Navigation by width:** compact (< 600 dp) → bottom bar with **3–5** labelled destinations; medium (600–839) → navigation rail; expanded+ (≥ 840) → rail or permanent drawer, two panes.
> - **Thumb:** primary and frequent actions in the lower-middle; rare/destructive up top. Bottom sheets and bottom search are thumb-friendly.
> - **Targets:** 44×44 pt iOS, 48×48 dp Android, ≥ 8 dp apart; WCAG floor 24×24 CSS px. Visual icon can be 24 px inside a 48 px hit box.
> - **Safe areas:** backgrounds bleed edge-to-edge; text and controls stay inside insets (status bar, Dynamic Island/cutout, home indicator, gesture bars). Android is edge-to-edge by default for apps targeting SDK 35+.
> - Decide layout by **window size class, not device type**, and keep functionality the same at every size.

## Use this note when
- You're building a phone/tablet app, a PWA, a companion app for a desktop tool, or a mobile game UI.
- Read instead: [[Platform Design Languages]] for visual style, [[Game Input and Readability]] for touch game controls, [[App Layout Patterns - Dashboards, Settings and Tray Popups]] for desktop screens.

## Navigation patterns

| Pattern | Use when | Notes |
|---|---|---|
| **Bottom tab bar / navigation bar** | 3–5 top-level destinations of equal importance, compact width | Material: 3–5 destinations. Apple: fewer is easier, avoid the "More" overflow tab, always label tabs, keep the bar visible except under modals |
| **Navigation rail** | Medium/expanded widths (tablets, foldables, landscape) | Replaces the bottom bar on wider windows. Secondary sources (SAP Fiori on M3) say about 3–7 destinations (unverified against m3.material.io) |
| **Navigation drawer** | Many destinations or infrequent sections | A modal drawer on compact screens, a standard (permanent) drawer on large ones. Hidden behind a hamburger it's less discoverable, so don't put core destinations only here |
| **Sidebar (iPad/Mac)** | Complex hierarchies on large screens | iPadOS tab bars can convert to a sidebar |
| **Top tabs / segmented control** | Switching views **within** one section | Not for top-level nav; 2–5 segments |
| **Toolbar** | **Actions** on current content | Apple: tab bars are for navigation, toolbars are for actions |
| **Stack (push/back)** | Drill-down hierarchy | Preserve each tab's own stack state |
| **FAB (Android)** | One primary creation action per screen | Bottom-right, 56 dp (large 96 dp); not for navigation |

Rules:
- Don't hide or disable tab items when a section is empty. Explain the empty state instead (Apple).
- Use badges only for critical info, or they lose meaning.
- Base layout decisions on **window size class, not device type**. Keep functionality the same as size changes and only show more or less of it.
- Tapping the current tab again scrolls to top / pops to root (iOS and Android convention).
- Remember scroll position and sub-page per tab.

## Adaptive breakpoints (Android window size classes)

| Width class | Range | Typical device | Nav suggestion | Layout |
|---|---|---|---|---|
| Compact | < 600 dp | Phone portrait (99.96 %) | Bottom navigation bar | 1 pane, 4-column grid, 16 dp margins |
| Medium | 600–839 dp | Tablet portrait, unfolded foldable | Navigation rail | 1–2 panes, 8 columns, 24 dp margins |
| Expanded | 840–1199 dp | Tablet landscape | Rail or drawer, two panes | List-detail, 12 columns |
| Large | 1200–1599 dp | Large tablet | Permanent drawer, multi-pane | 2–3 panes |
| Extra-large | ≥ 1600 dp | Desktop | Multi-pane | 3 panes, max content widths |

Height classes: compact < 480 dp (phone landscape), medium 480–899 dp, expanded ≥ 900 dp. In phone landscape the width is often medium but the height is compact, so avoid two-pane layouts there.

**Apple size classes** (per axis: compact or regular): iPhone portrait = compact width / regular height; iPhone landscape = compact (or regular on Max/Plus models) width / compact height; iPad full screen = regular/regular; iPad split view and Slide Over can be compact width. Lay out by size class and respond to window resizing on iPad and Mac (iPadOS 26 windowing makes arbitrary sizes common).

## Standard component sizes

| Component | Android (M3) | iOS |
|---|---|---|
| Top app bar | 64 dp (small); medium/large app bars grow on scroll | Nav bar 44 pt; large title adds ~52 pt (**unverified**) |
| Bottom nav bar | 80 dp (M3); Expressive "short" bar ~64 dp (**unverified**) | Floating Liquid Glass tab bar (iOS 26+); classic bar 49 pt + home indicator |
| Bottom sheet | Top corners 28 dp, drag handle 32×4 dp, max width 640 dp (**unverified**) | Sheet detents `.medium` / `.large`, grabber visible when resizable |
| FAB | 56 dp (large 96 dp, small 40 dp) | — (use a toolbar or prominent button) |
| List item | 56 dp one-line, 72 dp two-line, 88 dp three-line | 44 pt minimum row |
| Text field | 56 dp | 44 pt+ |
| Button | 40 dp visual height inside a 48 dp target | 44–50 pt prominent buttons |

## Thumb zones

- Steven Hoober watched more than 1,300 people use phones (2013). **49 %** held the phone one-handed, **36 %** cradled it (held in one hand, tapped with the other) and **15 %** used two hands. Grip changes often, and the share of one-handed use may be higher with today's larger phones (Smashing, 2020).
- **Easy zone:** the lower-middle of the screen. **Hard:** the top corners and, for right-handers, the extreme bottom corners, which are less accurate.
- Put primary and frequent actions in the lower half (bottom bar, FAB, bottom sheets). Put rare or destructive actions higher up.
- Bottom sheets and bottom-anchored search are thumb-friendly. On iOS 26+ a tab bar can include a dedicated search tab at its trailing end (Apple HIG).
- Hoober's later work found people tap more accurately at the **centre** of the screen and less at the edges, so give edge targets extra size (unverified exact figures).
- The "75 % of interactions are thumb-driven" figure is attributed to both Josh Clark and Hoober in different sources (unverified origin).

## Touch target sizes

| Source | Size |
|---|---|
| Apple HIG (iOS) | 44×44 pt default, 28×28 pt absolute minimum |
| Material / Android | 48×48 dp (about 9 mm), about 8 dp spacing |
| WCAG 2.2 SC 2.5.8 (AA) | 24×24 CSS px **or** enough spacing that 24 px circles centred on each target don't overlap. Exceptions: inline links, equivalent control elsewhere, user-agent default, essential |
| WCAG 2.5.5 (AAA) | 44×44 CSS px |
| Apple game touch controls | Frequent controls ≥ 44×44 pt, menus ≥ 28×28 pt |

The touch area can be bigger than the visible icon: pad a 24 px icon to a 44–48 px hit box. Spacing matters as much as size. Apple suggests about 12 pt of padding around bezelled controls and about 24 pt around borderless ones.

## Safe areas and edge-to-edge

- Always lay out inside the system **safe area**, which excludes the status bar, Dynamic Island/notch, rounded corners, home indicator, and on Android the system bars and display cutouts.
- Backgrounds can (and on iOS 26 should) bleed under bars and to the edges. **Controls and text must not.**
- **Android 15+ makes apps edge-to-edge by default when they target SDK 35**, and Android 16 disables the opt-out (`windowOptOutEdgeToEdgeEnforcement`) for apps targeting SDK 36 on Android 16 devices (Android 16 behaviour-changes docs, checked 2026-12-01). Handle `WindowInsets` (system bars, display cutout, IME) in every screen.
- Typical iPhone insets: status bar area ≈ 47–62 pt on notch/Dynamic Island models, home indicator ≈ 34 pt (**unverified**, varies by model — always read the insets, never hard-code).
- **Keyboard (IME):** scroll the focused field above the keyboard; keep the primary button visible above it (`imePadding()` in Compose, `.safeAreaInset`/keyboard avoidance in SwiftUI, `interactive-widget=resizes-content` or `dvh` units on the web).
- **macOS:** don't put critical controls at the very bottom of a window, because people often move windows partly off-screen.
- **tvOS:** keep primary content 60 pt from the top and bottom and 80 pt from the sides, because of overscan.
- **Games:** keep HUD and virtual buttons inside safe areas and away from the home indicator and Dynamic Island. Test 16:10, 19.5:9, 20:9 and 4:3 (Apple "Designing for games").
- **Roblox:** `ScreenGui.ScreenInsets` (`CoreUISafeInsets` keeps UI clear of Roblox's top bar buttons, `DeviceSafeInsets` only of the notch) and `GuiService:GetGuiInset()`; the top bar is about 58 px tall in the current Roblox UI (**unverified**). See [[UI Development]].

## Mobile forms and input

- One column, labels above fields, 16 px+ input text (iOS Safari zooms into inputs with font-size < 16 px).
- Use the right keyboard: `inputmode="numeric"`, `type="email"`, `autocomplete="one-time-code"` for SMS codes, `autocomplete="new-password"`.
- Primary button full-width at the bottom (thumb zone), sticky above the keyboard for long forms.
- Avoid dropdowns for < 5 options (use segmented controls or radio chips); use native date/time pickers.

## Gestures

- Don't override **system edge gestures** (back swipe from the left edge on iOS, both edges on Android gesture navigation, home swipe from the bottom).
- Every gesture needs a visible alternative (button or menu). Swipe-to-delete needs undo.
- Pull-to-refresh only on lists that actually refresh; long-press for secondary menus, never for primary actions.

## Mobile games and landscape

- Landscape games: movement stick bottom-left, actions bottom-right, menus/currency top, pause top-left or top-right; keep the centre 40–50 % clear for the action.
- Portrait casual games: play area centre, primary action bottom-centre, currency/settings top.
- Scale UI with the **shorter screen side**, not the longer one (Roblox: `UIScale` driven by viewport height; Unity: Canvas Scaler match height for landscape).
- Details: [[Game Input and Readability]] and [[Mobile Game UI References]].

## Decision guide

| If… | Then… |
|---|---|
| 2 destinations | Top tabs/segmented control, no bottom bar |
| 3–5 destinations on phone | Bottom navigation bar / tab bar |
| 6+ destinations | Bottom bar with 4 + "More" is a last resort; better regroup, or drawer + bottom bar for top 4 |
| Tablet / foldable unfolded | Navigation rail + list-detail |
| Desktop-class window | Permanent drawer/sidebar |
| One main creation action | FAB (Android) or prominent toolbar button (iOS) |
| Companion app to a desktop tool | Bottom bar with 3–4 tabs: Status, Profiles, Settings |

## Code

Not run — check before use.
```html
<!-- PWA / mobile web: edge-to-edge with safe-area padding and a bottom nav -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<style>
  body { min-height: 100dvh; margin: 0; background: var(--color-bg); }
  .app-header { padding: calc(env(safe-area-inset-top) + 8px) 16px 8px; }
  .bottom-nav {
    position: fixed; inset: auto 0 0 0; display: grid; grid-template-columns: repeat(4, 1fr);
    padding-bottom: env(safe-area-inset-bottom); background: var(--color-surface);
    border-top: 1px solid var(--color-border);
  }
  .bottom-nav a { min-height: 56px; display: grid; place-items: center; gap: 2px; font-size: 12px; }
  .bottom-nav a[aria-current="page"] { color: var(--color-primary); font-weight: 600; }
  main { padding: 16px max(16px, env(safe-area-inset-left)) calc(72px + env(safe-area-inset-bottom)); }
  input, select, textarea { font-size: 16px; } /* prevents iOS zoom on focus */
</style>
```

Not run — check before use.
```kotlin
// Compose: one scaffold that shows a bottom bar, rail or drawer based on window size class
// (material3-adaptive-navigation-suite)
@Composable
fun AppNav(current: Dest, onSelect: (Dest) -> Unit, content: @Composable () -> Unit) {
    NavigationSuiteScaffold(
        navigationSuiteItems = {
            Dest.entries.forEach { d ->
                item(
                    selected = d == current,
                    onClick = { onSelect(d) },
                    icon = { Icon(if (d == current) d.filledIcon else d.outlinedIcon, contentDescription = null) },
                    label = { Text(d.label) },
                )
            }
        }
    ) { content() }
}
```

Not run — check before use.
```lua
-- Roblox: keep a mobile HUD clear of the top bar and notch, and scale by the short side
local Players = game:GetService("Players")
local gui = Instance.new("ScreenGui")
gui.ResetOnSpawn = false
gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")

local scale = Instance.new("UIScale")
scale.Parent = gui
local camera = workspace.CurrentCamera
local function rescale()
	local short = math.min(camera.ViewportSize.X, camera.ViewportSize.Y)
	scale.Scale = math.clamp(short / 720, 0.6, 1.4) -- design at 720 px short side
end
camera:GetPropertyChangedSignal("ViewportSize"):Connect(rescale)
rescale()
```

## Worked example

**Two phone screens: a habit-tracker PWA (compact width) and the Roblox shop on a phone in landscape.**

### A. Habit-tracker PWA — "Today" tab (390 × 844 CSS px, iPhone-class)

| Region | Spec |
|---|---|
| Header | `padding-top: calc(env(safe-area-inset-top) + 8px)`, title "Today" 28 px/34 bold `#FAFAFB`, sync chip right: 8 px lime `#8CF834` dot + "Synced" 14 px `#B4B7BE` |
| Hero card | `#0F1217`, radius 20, padding 20, margin 16; current habit "Drink water" 20 px; big value "65 %" of the daily goal 56 px/1 bold tabular; slider full width, track 6 px, thumb 28 px with a 48 px hit area, fill cyan `#03EDF7` |
| Habit list | Rows 64 px (two-line: habit 16 px, streak 14 px `#9498A0`), 32 px habit icon radius 8, trailing "done today" switch 52 × 32; separators 1 px `#23272C` inset 64 px |
| Primary action | "Log today" 52 px tall full width, cyan with `#0A0D13` text, sticky 16 px above the bottom nav |
| Bottom nav | 4 tabs Today · Habits · Stats · Settings, 56 px + `env(safe-area-inset-bottom)`, label 12 px always shown, selected = filled icon + `#03EDF7` label + 32 × 4 indicator pill |
| Offline | Banner below header, 40 px, `#1C1F25` with orange `#FF8A3F` icon "Offline · Saved on this phone, will sync later · Retry"; slider stays usable and changes queue |

Thumb check: slider (y ≈ 340–390) and Log today (y ≈ 700) are in the reachable lower-middle for one hand; rare "Delete account" sits in Settings, top of the screen.

Not run — check before use.
```css
.hero { margin: 16px; padding: 20px; border-radius: 20px; background: #0F1217; }
.hero .value { font: 700 56px/1 "Inter Variable", system-ui; font-variant-numeric: tabular-nums; color: #FAFAFB; }
input[type="range"].log { width: 100%; height: 48px; accent-color: #03EDF7; touch-action: pan-y; }
.apply { position: sticky; bottom: calc(72px + env(safe-area-inset-bottom)); margin: 0 16px;
         min-height: 52px; width: calc(100% - 32px); border-radius: 14px;
         background: #03EDF7; color: #0A0D13; font-weight: 700; }
.bottom-nav a[aria-current="page"] { color: #03EDF7; }
.bottom-nav a[aria-current="page"]::before { content: ""; width: 32px; height: 4px; border-radius: 2px; background: currentColor; }
@media (min-width: 600px) { .bottom-nav { display: none; } /* switch to a rail at medium width */ }
```

### B. Roblox shop on a phone in landscape (e.g. 844 × 390 viewport)

- Height class is compact: no two-pane layout. Shop modal fills `UDim2.new(1, -32, 1, -24)` inside `CoreUISafeInsets`, 2 tile columns, tile 260 × 200, horizontal page tabs at the top.
- Close button 48 × 48 at top-right **inside** the inset (the Roblox top bar owns the top-left).
- Buy buttons span the tile width at 48 px tall — bottom of each tile, where the right thumb rests.
- Scale: the `UIScale` from the code above designs at a 720 px short side, so 390 / 720 ≈ 0.54 → clamp hits 0.6; give text a phone bonus (body 20 px at design size → 12 px on screen is too small, so raise the floor: use 22–24 px design-size text in the shop).

## What great looks like (acceptance checklist)

A mobile screen is ready when all of these pass on a real device (or simulator) at the smallest and largest supported sizes:

- [ ] **Navigation matches width class:** bar < 600 dp, rail 600–839, rail/drawer + two panes ≥ 840; switching size keeps the current destination and scroll position.
- [ ] **Every tappable thing ≥ 44 pt / 48 dp hit area**, ≥ 8 dp apart; nothing interactive within the bottom inset or under the Dynamic Island/cutout.
- [ ] **Insets read, not guessed:** status bar, cutout, home indicator/gesture bar, IME. Rotate the device and open the keyboard on every form; the focused field and primary button stay visible.
- [ ] **Text scales to 200 %** (iOS Accessibility XXL / Android font scale 2.0) without clipping or overlap; single-line labels truncate with an ellipsis, body text wraps.
- [ ] **One primary action per screen**, in the lower half; destructive actions away from it and confirmable or undoable.
- [ ] **Back works everywhere:** Android system back / predictive back closes sheets, then pops the stack, then leaves; iOS edge swipe is never blocked.
- [ ] **Loading, empty, error and offline states** exist for each tab ([[Component State Matrix]], [[Illustration and Empty-State Art Direction]]).
- [ ] **Dark mode and Reduce Motion/Transparency** checked; haptics used only for confirmations and errors.
- [ ] **Matches platform idiom:** iOS uses SF Symbols, large titles, sheets with detents; Android uses Material 3 components, predictive back, M3 shapes. Compare with [[Sleek Mobile App UI References]].

## Screen anatomy (copyable numbers)

| Layer | iOS (pt) | Android M3 (dp) | Notes |
|---|---|---|---|
| Side margin | 16 (20 on larger phones) | 16 compact, 24 medium | Readable content width ≤ 672 pt/dp on tablets |
| Title | Large title 34 pt bold, collapses to 17 pt inline | Top app bar title 22 sp (small), 28–36 sp (medium/large) | Large titles on root screens only |
| Section header | 13 pt uppercase or 15–17 pt semibold | 14 sp `titleSmall` | 24–32 above, 8 below |
| Card | Radius 12–20, padding 16 | Radius 12 (medium) – 16 (large), padding 16 | One radius family per app |
| List row | ≥ 44 pt; 60–72 with subtitle | 56 / 72 / 88 | Leading icon 24–40, trailing chevron/switch |
| Primary button | 50 pt tall, radius 12–14 (or capsule) | 40 dp visual inside 48 target; 56 for hero | Full width on phones, max 400 wide on tablets |
| Bottom bar | Tab bar (floating glass on iOS 26+) | 80 dp nav bar | Labels always on |
| Sheet | Detents `.medium` / `.large`, radius ~ system | Modal bottom sheet, 28 dp top corners | Drag handle visible when resizable |

## Overlay choice: sheet, dialog, full screen or push?

| If the task… | Use | Why |
|---|---|---|
| Is a quick choice or short form related to the current screen (share, filter, pick) | Bottom sheet (partial height) | Keeps context, thumb-friendly |
| Needs a decision the user must make now (delete? discard?) | Alert / dialog with 2 actions | Interrupts on purpose |
| Is a multi-step flow or long form (create account, checkout) | Full-screen modal (iOS `.fullScreenCover`, Android full-screen dialog/new destination) | Space and clear exit (Cancel / X) |
| Drills into detail of an item | Push onto the stack | Back gesture returns |
| Is a transient confirmation ("Saved") | Snackbar/toast, 4–6 s, with Undo | Non-blocking |

Never stack a sheet on a sheet on phones; replace the content or push inside the sheet.

## Text scaling and dynamic type

- **iOS:** use text styles (`.body`, `.headline`) so Dynamic Type works; test at the largest accessibility size. Switch horizontal rows to vertical stacks when `dynamicTypeSize.isAccessibilitySize` is true.
- **Android:** use `sp` for text; Android 14+ scales large fonts non-linearly up to 200 %, so headings grow less than body (Android docs). Never set fixed heights on text containers.
- **Web/PWA:** use `rem`, never block zoom (`user-scalable=no` fails WCAG 1.4.4).
- **Games/Roblox:** offer a UI scale setting (80–150 %) because OS text size does not reach engine UI.

## Haptics map

| Event | iOS | Android | Rule |
|---|---|---|---|
| Toggle / selection change | `UISelectionFeedbackGenerator` / SwiftUI `.sensoryFeedback(.selection, trigger:)` | `HapticFeedbackConstants.CLOCK_TICK` / `SEGMENT_TICK` (**check** per API level) | Light, frequent OK |
| Success (saved, purchased) | `.sensoryFeedback(.success, …)` | `CONFIRM` (API 30+) | Once per completed task |
| Error / blocked | `.sensoryFeedback(.error, …)` | `REJECT` (API 30+) | Pair with visible message |
| Long-press menu | system default | `LONG_PRESS` | Let the system do it |

Respect the system haptics setting; never use haptics as the only signal.

## Native code: SwiftUI and Compose

SwiftUI tab app with sticky primary action and a sheet with detents. Not run — check before use (uses the `Tab` API from iOS 18+).
```swift
struct RootView: View {
    @State private var showAdd = false
    var body: some View {
        TabView {
            Tab("Groups", systemImage: "person.3") { GroupsView(showAdd: $showAdd) }
            Tab("Activity", systemImage: "clock") { ActivityView() }
            Tab("Account", systemImage: "person.crop.circle") { AccountView() }
        }
        .sheet(isPresented: $showAdd) {
            AddExpenseView()
                .presentationDetents([.medium, .large])
                .presentationDragIndicator(.visible)
        }
    }
}

struct GroupsView: View {
    @Binding var showAdd: Bool
    var body: some View {
        NavigationStack {
            List { /* rows ≥ 44 pt */ }
                .navigationTitle("Groups")
                .safeAreaInset(edge: .bottom) {
                    Button { showAdd = true } label: {
                        Text("Add expense").font(.headline).frame(maxWidth: .infinity, minHeight: 50)
                    }
                    .buttonStyle(.borderedProminent)
                    .padding(.horizontal, 16).padding(.bottom, 8)
                }
        }
    }
}
```

Compose edge-to-edge screen with IME-safe primary button and modal sheet. Not run — check before use.
```kotlin
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()                     // required look for targetSdk 35+, cannot opt out at 36
        super.onCreate(savedInstanceState)
        setContent { AppTheme { GroupsScreen() } }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GroupsScreen() {
    var showSheet by rememberSaveable { mutableStateOf(false) }
    Scaffold(
        topBar = { TopAppBar(title = { Text("Groups") }) },
        bottomBar = {
            Button(
                onClick = { showSheet = true },
                modifier = Modifier.fillMaxWidth().navigationBarsPadding().imePadding()
                    .padding(horizontal = 16.dp, vertical = 8.dp).heightIn(min = 48.dp)
            ) { Text("Add expense") }
        },
    ) { inner ->
        LazyColumn(contentPadding = inner) { /* ListItem rows 56–72 dp */ }
    }
    if (showSheet) {
        ModalBottomSheet(onDismissRequest = { showSheet = false }) { AddExpenseForm() }
    }
}
```

## Second worked example: an expense-splitting app across three width classes (SwiftUI + Compose)

| Width | Navigation | Layout of "Groups" | Primary action |
|---|---|---|---|
| Compact phone (390 pt / 412 dp) | Bottom bar: Groups · Activity · Account | Single list; group row 72 (avatar stack 32, name 17/16, "You are owed £24.50" 15/14 in green or "You owe" in amber + text, never colour alone) | "Add expense" sticky at bottom, full width, 50 pt / 48 dp |
| Medium (foldable unfolded, 673 dp) | Navigation rail (3 items + FAB at top of rail) | List 360 dp + detail pane | FAB "Add expense" in the rail |
| Expanded (tablet landscape 1194 pt / 1280 dp) | Sidebar (iPad) / permanent drawer (Android) | List 360 + detail flexible (max content 720) | Toolbar button top-right of detail; keyboard shortcut ⌘N / Ctrl+N |

Details:
- **Amounts:** tabular figures, currency from locale (`£24.50`, `$24.50`, `24,50 €`), sign + word ("You are owed") so meaning is not colour-only. Large balance on the group detail: 34–40 pt bold, cents smaller.
- **Add expense sheet:** amount field first with numeric keyboard (`.keyboardType(.decimalPad)` / `KeyboardType.Decimal`), payer picker as segmented control (≤ 4 people) or list, split options as chips; "Save" in the sheet's top-right on iOS and as a bottom button on Android.
- **Offline:** expenses queue locally with a small "Pending sync" clock icon on the row.
- **Acceptance:** at font scale 200 %, the group row wraps to three lines and stays tappable; the sheet's Save button is visible with the keyboard open; rail appears at 600 dp without restarting the activity.

References to imitate: Copilot, Revolut and Flighty screens in [[Sleek Mobile App UI References]]; component behaviour in [[UI Component Behaviour Specs - Navigation, Overlays and Data]].

## Common AI mistakes on mobile layout

| AI tends to… | Fix |
|---|---|
| Hard-code `paddingTop: 44` / `paddingBottom: 34` | Read safe-area / `WindowInsets` |
| Use a hamburger drawer for 4 destinations | Bottom bar |
| Put the primary button at the top-right only (desktop habit) | Bottom, full width on phones (iOS sheets may keep Save top-right) |
| Build icon-only tab bars | Labels on every tab |
| Use web `vh` for full-height layouts | `dvh`/`svh` on the web; platform insets natively |
| Set `font-size: 14px` on inputs | 16 px on mobile web |
| Write `if (isTablet)` checks | Window size classes |
| Forget Android predictive back and IME | `BackHandler`/`OnBackPressedCallback` only when needed; `imePadding()` |
| Copy iOS UI to Android (or the reverse) | Platform idioms; shared tokens, native components |

## Pitfalls

| Mistake | Fix |
|---|---|
| Hamburger menu hiding core destinations | Bottom bar for top 3–5 |
| Icon-only tabs | Always label tabs |
| Hard-coded status bar / home indicator heights | Read insets (`env()`, `WindowInsets`, safe area) |
| Controls under the gesture bar | Pad by the bottom inset |
| Two panes in phone landscape | Check height class too |
| Custom edge swipes | Leave edges to the OS |
| Inputs at 14 px on iOS web | 16 px minimum to avoid auto-zoom |
| Scaling a mobile game UI by width | Scale by the short side |

## Key takeaways

- Use a bottom bar for 3–5 destinations on phones, a rail on tablets and foldables, and a drawer or sidebar for large screens or many sections.
- Decide layout by window size class (600 / 840 / 1200 / 1600 dp), not by "is tablet".
- Put frequent actions in the lower-middle thumb zone and rare or destructive ones high.
- Targets: 44 pt (iOS) and 48 dp (Android), with 24 px as the WCAG legal floor. Spacing counts.
- Content can go edge to edge, but controls stay in the safe area.

## FAQ

**Bottom tab bar or hamburger menu for a companion app?**
Bottom bar with 3–5 labelled tabs. A hamburger hides core destinations and gets used less; keep it only for rarely used sections.

**What's the minimum touch target I should design to?**
48 dp / 44 pt for anything tapped often; never below the WCAG 24 px floor. The visible icon can be 24 px inside the larger hit box.

**Do I need to handle safe areas in a PWA?**
Yes: `viewport-fit=cover` plus `env(safe-area-inset-*)` padding on headers, bottom nav and sticky buttons. Never hard-code notch or home-indicator heights.

**Should I build separate tablet layouts?**
Build by window size class: one pane under 600 dp, rail + list-detail from 840 dp. Functionality stays the same; only the arrangement changes.

**How should a Roblox UI scale on phones?**
Scale the whole UI with a `UIScale` from the short side of the viewport, clamp it, and raise text sizes for phones so nothing drops below about 12–14 px on screen. See [[Game Input and Readability]].

**Is edge-to-edge mandatory on Android?**
For apps targeting SDK 35+ it is the default, and targeting SDK 36 disables the opt-out on Android 16 devices (Android docs, checked 2026-12-01). Handle `WindowInsets` on every screen.

**Where should destructive actions go on mobile?**
Away from the thumb's easy zone — top area or behind a confirmation — and always with undo if possible.
**Bottom sheet or new screen for a form?**
Sheet for ≤ 3 fields related to the current screen; full screen or push for longer flows or anything needing the keyboard for long.

**How do I support foldables properly?**
Use window size classes, avoid placing content across the hinge when the posture is half-opened (Jetpack WindowManager `FoldingFeature`), and keep state on configuration change.

**Should a PWA mimic native tab bars?**
Yes for layout (bottom nav, labels, safe-area padding), but keep web conventions for links and back. Do not fake iOS Liquid Glass in CSS.

**How big should a mobile game's pause or close button be?**
48 × 48 pt/dp minimum, inside the safe area, in a corner the action controls do not use. See [[Game Input and Readability]].

## Unverified / changes fast
- iOS bar heights and inset values per model; M3 Expressive nav bar height.
- Roblox top bar height and `ScreenInsets` defaults.
- Hoober centre-accuracy figures.
- **Updated 2026-12-01:** Android 16 behaviour-changes docs confirm `windowOptOutEdgeToEdgeEnforcement` is deprecated and disabled for apps targeting API 36 on Android 16 devices (still honoured on Android 15 devices). The Android 16 summary page words this as "removed".
- SwiftUI `Tab` API (iOS 18+) and `.sensoryFeedback` (iOS 17+) availability: check deployment target.
- Android haptic constants per API level.

## Real-world references
- [[Mobile App UI References]] — 17 mobile concepts (onboarding, dashboards, settings) with specs.
- [[Mobile Game UI References]] — landscape game layouts inside safe areas.
- [[Screen Blueprints - Common App and Web Screens]] — onboarding, sign-in and settings blueprints that adapt to phone widths.
- [[Reference Repos - Mobile Apps]] — Expo Router and Bluesky social-app navigation code.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, drawers and bottom sheets.
- Material 3 — https://m3.material.io/
- Apple HIG — https://developer.apple.com/design/human-interface-guidelines/
- Roblox Creator Docs, UI — https://create.roblox.com/docs/ui
- [[Sleek Mobile App UI References]] — 57 shipped apps (Flighty, Opal, Copilot, Revolut, Airbnb) plus official Liquid Glass and M3 Expressive images.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — spacing, type and colour defaults that apply on mobile too.
- [[Sleek Game and Roblox UI References]] — mobile game menus and HUDs inside safe areas.

## Sources
- Apple HIG – Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Apple HIG – Layout (safe areas, size classes): https://developer.apple.com/design/human-interface-guidelines/layout
- Apple HIG – Accessibility (control sizes, spacing): https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG – Game controls: https://developer.apple.com/design/human-interface-guidelines/game-controls
- Android Developers – Use window size classes: https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes
- Android Developers – Navigation bar: https://developer.android.com/develop/ui/compose/components/navigation-bar
- Android Developers – Display content edge-to-edge: https://developer.android.com/develop/ui/views/layout/edge-to-edge
- Android Developers – Compose Material 3 releases (navigation suite 1.5; checked 2026-11): https://developer.android.com/jetpack/androidx/releases/compose-material3
- SAP Fiori for Android – Navigation rail (M3-derived): https://www.sap.com/design-system/fiori-design-android/v25-8/components/m3-standard-components/navigation-rail/usage
- W3C – Understanding SC 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- Google Accessibility – Touch target size: https://support.google.com/accessibility/android/answer/7101858
- MDN – env() safe-area-inset: https://developer.mozilla.org/en-US/docs/Web/CSS/env
- Roblox Creator Docs – ScreenGui.ScreenInsets: https://create.roblox.com/docs/reference/engine/classes/ScreenGui
- UXmatters – Steven Hoober, How Do Users Really Hold Mobile Devices?: https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- Smashing Magazine – The Thumb Zone: https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/
- Smashing Magazine – How To Design Mobile Apps For One-Hand Usage: https://www.smashingmagazine.com/2020/02/design-mobile-apps-one-hand-usage/
- Android Developers – Behavior changes: apps targeting Android 16 (edge-to-edge opt-out disabled; checked 2026-12-01): https://developer.android.com/about/versions/16/behavior-changes-16
- Android Developers – Font scaling (non-linear scaling to 200 %): https://developer.android.com/guide/topics/ui/look-and-feel/fonts-in-xml
- Apple Developer – presentationDetents: https://developer.apple.com/documentation/swiftui/view/presentationdetents(_:)
- Android Developers – Bottom sheets in Compose: https://developer.android.com/develop/ui/compose/components/bottom-sheets

## Related
- [[Platform Design Languages]] · [[Laws of UX]] · [[Game Input and Readability]]
- [[Mobile Companion Apps Build Guide]] · [[Cross-platform Companion Apps]] · [[Web Apps and PWAs Build Guide]]
- [[Mobile App UI References]] · [[Mobile Game UI References]] · [[UI Development]]
- [[UI Review Checklist]] · [[UI Design MOC]]
- [[Sleek Mobile App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
