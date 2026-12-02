---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, platforms]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "What Apple Liquid Glass (iOS/macOS 26–27), Material 3 and M3 Expressive, and Fluent 2 / Windows 11 each require, side by side with exact numbers (type, targets, radius, motion, elevation, icons, navigation), plus console/Steam Deck notes and when to follow the platform versus go custom."
use-when: ["starting an app for Windows, Android, iOS/macOS or the web and wanting it to feel native", "deciding whether to use system components or a custom look", "checking Liquid Glass, Material 3 Expressive or Fluent 2 rules", "porting one design across platforms"]
stack: [winui, wpf, fluent, compose, material3, swiftui, uikit]
level: intermediate
verified: 2026-11-28
---

# Platform Design Languages (Fluent 2, Material 3 Expressive and Apple Liquid Glass)

What the three big platform systems ask of you in 2025–2026, and when to follow them versus going custom (common in games). Windows implementation code lives in [[Modern Windows Look and Fluent Design]]; token structure in [[Design Systems and Tokens]].

> [!summary] TL;DR
> - **Windows 11 / Fluent 2:** Segoe UI Variable, body **14/20 epx**, Semibold for titles, **4 px control / 8 px overlay radius**, Mica main window + Acrylic flyouts, motion `cubic-bezier(0,0,0,1)` at 167/250/333 ms, Segoe Fluent Icons.
> - **Material 3 (+ Expressive, May 2025):** 48×48 dp targets, type roles Display→Label, tonal colour roles with `on-` pairs, M3 Expressive adds shape morphing, springs and bolder emphasis; **don't drop labels**.
> - **Apple Liquid Glass (26+, refined in 27):** glass only on the **navigation/control layer**, Regular by default, Clear only over media with ~35 % dim; iOS 27 adds a user **transparency slider**, so the tinted version must look good.
> - Shared basics: 44 pt / 48 dp / ~32–40 px targets, semantic colour pairs, scalable text, respect reduced motion/transparency/high contrast.
> - **Utilities follow the platform; games go custom** but keep platform conventions for store, settings and purchases.

## Use this note when
- Picking the visual language for a new product.
- You need a platform's specific number (radius, type size, motion curve).
- Read instead: [[Mobile Layout and Navigation]] for phone navigation patterns, [[Dark Mode, Glass and Neon Styles Done Right]] for glass recipes, [[UI Trends 2025-2026]] for what's in fashion.

## Side-by-side quick reference

| Spec | Windows 11 (Fluent 2) | Material 3 (Android) | Apple (iOS 26–27) |
|---|---|---|---|
| UI font | Segoe UI Variable (`wght` 100–700, auto `opsz`) | Roboto / Roboto Flex / Google Sans (brand) | SF Pro (Text/Display auto), SF Compact (watch) |
| Body text | 14/20 epx | Body Medium 14/20 sp (Body Large 16/24) | Body 17/22 pt |
| Small text min | 12 px Regular, 14 px Semibold | Label Small 11 sp | 11 pt (Caption 2) |
| Title sizes | 20/28, 28/36, 40/52, Display 68/92 | Headline 24–32, Display 36–57 | Title 3 20, Title 1 28, Large Title 34 |
| Emphasis weight | Semibold (no Bold in ramp) | Medium 500 for titles/labels | Semibold for Headline |
| Touch/click target | ~32 px mouse controls (buttons 32 px tall), 40+ px touch (**unverified** exact) | 48×48 dp, ~8 dp spacing | 44×44 pt (28 min) |
| Grid | 4 epx | 4 dp (small), 8 dp layout rhythm | 8 pt common, safe-area driven |
| Corner radius | 4 px controls, 8 px windows/flyouts/dialogs/cards | 0/4/8/12/16/28 px + full (more steps in Expressive) | Continuous "squircle" corners; concentric with device corners in 26+ |
| Elevation | Two-layer shadows `shadow2…shadow64`; Mica/Acrylic layers | Tonal surface containers (lowest→highest) + few shadows | Materials (ultra-thin→thick), Liquid Glass layer |
| Motion | `cubic-bezier(0,0,0,1)` 167/250/333 ms; 83 ms fades | Standard `(0.2,0,0,1)`; springs (damping 0.9, stiffness 700 default spatial) | Springs (`.smooth`, `.snappy`, `.bouncy`) |
| Icons | Segoe Fluent Icons / Fluent System Icons (16/20/24/28/32/48) | Material Symbols (variable: FILL, wght, GRAD, opsz) | SF Symbols (weights match text, 3 scales) |
| Primary nav | NavigationView (left pane or top), tabs in title bar | Navigation bar (3–5), rail, drawer | Floating tab bar (≤ 5), sidebar on iPad/Mac |
| Accent | User's Windows accent colour (default `#0078D4`) | Dynamic colour from wallpaper (Android 12+) or brand | App tint colour |
| Dark mode | Light/Dark/Contrast themes | Light/Dark (+ contrast levels) | Light/Dark (+ Increase Contrast, tinted icons) |

## Windows 11 and Fluent 2

**The look in one list:** Mica window background visible through a custom title bar, layered surfaces (Mica → content layer → cards), Segoe UI Variable text and Segoe Fluent Icons, rounded corners (4/8 px), light + dark + contrast themes following the system, and subtle motion (no bouncy web animations). Full list and code: [[Modern Windows Look and Fluent Design]].

**Typography (Microsoft Learn, checked 2026-11):** ramp Caption 12/16, Body 14/20, Body Strong 14/20 Semibold, Body Large 18/24, Subtitle 20/28, Title 28/36, Title Large 40/52, Display 68/92 (effective pixels). Sentence case for all UI text, left-aligned by default, ellipsis truncation, 50–60 characters per line. Use Semibold not Bold; italics are excluded from the ramp (readability, dyslexia).

**Materials:**
- **Mica** — main window backdrop, samples the desktop wallpaper once (cheap). **Mica Alt** for tabbed title bars.
- **Acrylic** — transient surfaces (flyouts, menus, tray popups); falls back to solid when battery saver/transparency effects are off.
- **Smoke** — dimming layer behind modal dialogs.

**Motion (checked 2026-11):** Direct entrance `cubic-bezier(0,0,0,1)` at 167/250/333 ms; point-to-point `cubic-bezier(0.55,0.55,0,1)`; direct exit 167 ms with fade; gentle exit `cubic-bezier(1,0,1,1)` 167 ms; fades 83 ms linear; strong "elastic" entrance in 3 keyframes. Prefer built-in page transitions, connected animations and `AnimatedIcon` (Lottie) over custom motion.

**Elevation (Fluent 2):** two shadow layers per level — a key shadow with blur = n and y-offset = n/2, plus an ambient shadow (blur 2 on the low ramp, 8 on the high ramp). `shadow2/4` for cards, `shadow8` for raised cards/command bars/tooltips, `shadow16` for callouts and hover cards, `shadow28` for side navigation and bottom sheets, `shadow64` for dialogs. On coloured surfaces Fluent adjusts shadow opacity by background luminosity (Fluent 2 Elevation page).

**Controls and patterns:** NavigationView (left pane: compact 48 px, open 320 px by default), CommandBar, InfoBar for inline status, TeachingTip for onboarding hints, SettingsCard/SettingsExpander (Community Toolkit) for settings, ContentDialog for modals, toast notifications via App Notifications. Focus visuals are a 2 px outer + 1 px inner stroke ("reveal focus").

**Icons:** app icon at 16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256 px target sizes with light/dark unplated variants; minimum set 16/24/32/48/256. Tray/title bar icons draw at 16 px at 100 % scale up to 64 px at 400 % (Microsoft Learn, checked 2026-11).

## Apple HIG and Liquid Glass (WWDC25, iOS/iPadOS/macOS/tvOS 26+)

**What it is:** a dynamic, translucent material that forms a separate **functional layer** for controls and navigation (tab bars, sidebars, toolbars). It floats above the **content layer**, and content scrolls and peeks through underneath.

**Rules from the HIG Materials page:**
- **Don't put Liquid Glass in the content layer.** Use standard materials (ultra-thin / thin / regular / thick) for content-layer backgrounds instead. The exception: transient controls such as sliders and toggles take on a glass look while you're touching them.
- **Use it sparingly on custom controls.** System components get it automatically. Overusing it distracts from content.
- **Two variants:**
  - *Regular*: blurs and adjusts luminosity for legibility. This is the default for most components and anything text-heavy (alerts, sidebars, popovers).
  - *Clear*: highly translucent. Only use it over visually rich media (photos, video). Over bright content, add a **dark dimming layer of about 35 % opacity**.
- Use **vibrant** label/fill colours on materials. Avoid quaternary label colour on thin or ultra-thin materials because the contrast is too low.
- Don't stack glass on glass.
- Accessibility settings (Reduce Transparency, Increase Contrast, Reduce Motion) automatically change how Liquid Glass looks, so test with them on.

**Layout changes that come with it (HIG Layout and Tab bars):**
- Separate controls from content with a **scroll edge effect** instead of a solid bar background.
- Extend full-screen backgrounds under bars. A *background extension effect* can mirror and blur an image under sidebars.
- The iOS tab bar **floats** at the bottom on glass. It can **minimise on scroll**, can carry an accessory such as a mini-player and can include a dedicated **search tab** at the trailing end.
- On iPad the tab bar sits near the top and can convert to a sidebar. Aim for **5 or fewer** default tabs.
- Avoid colouring tab labels the same as bright content behind them. Prefer a monochrome bar or a clearly different accent.

**What changed at WWDC26 (iOS 27 / macOS 27, June 2026)** — from press coverage, not yet checked against the HIG text:
- A **Liquid Glass slider** in Settings lets users run from very clear to fully tinted.
- Glass diffuses busy content behind it more, with darker edges and brighter specular highlights for separation.
- A **uniform toolbar** across the top when content scrolls under floating bars (adjustable with the existing scroll edge effect APIs).
- Sharper app icons with optional refraction layers built in **Icon Composer**; new API for icons in menus on macOS/iPadOS (hidden by default).
- macOS 27: sidebar refinements and window corner radius updates.
- Apps using standard components get most changes without recompiling (MacRumors, 2026-06-10).

**Core Apple numbers:**
- Controls: 44×44 pt default, 28×28 pt minimum on iOS. macOS 28/20, tvOS 66/56, visionOS 60/28 (centres at least 60 pt apart).
- Padding: about 12 pt around bezelled controls and about 24 pt around borderless ones.
- Text: iOS body 17 pt, minimum 11 pt. Support Dynamic Type up to about 200 % (accessibility sizes go further).
- Type styles (default size): Large Title 34, Title 1 28, Title 2 22, Title 3 20, Headline 17 Semibold, Body 17, Callout 16, Subheadline 15, Footnote 13, Caption 1 12, Caption 2 11 (long-standing HIG values; **unverified** for iOS 27).
- tvOS safe area: 60 pt top/bottom and 80 pt sides.

Note: Wikipedia reports that critics found early Liquid Glass betas hard to read in places and that Apple revised it during the betas. The HIG changelog shows Liquid Glass guidance updates in Sept 2025 and Dec 2025. A June 2026 tab-bar update changed only terminology and art.

## Material 3 and Material 3 Expressive (Google, May 2025)

**Material 3 base:**
- Tokens come in three tiers (`md.ref`, `md.sys`, component), and colour roles come in `x` / `on-x` pairs: primary/on-primary, primary-container/on-primary-container, secondary, tertiary, error, surface, surface-container (lowest, low, default, high, highest), on-surface, on-surface-variant, outline, outline-variant, inverse-surface (see [[Design Systems and Tokens]]).
- Type roles: Display / Headline / Title / Body / Label × L/M/S (exact sizes in [[Visual Design Fundamentals]]).
- Touch targets are **48×48 dp** minimum, about 9 mm, with about 8 dp between targets. A 24 dp icon sits inside 48 dp of padding.
- Spacing sits on a 4 dp grid for small elements and an 8 dp rhythm for layout.
- Window size classes and navigation choices are in [[Mobile Layout and Navigation]].
- State layers: hover 8 %, focus 10 %, pressed 10 %, dragged 16 % overlays (from memory, see [[Component State Matrix]]).
- Motion: 16 duration tokens (50–1000 ms), emphasized/standard easings, springs (see [[Motion and Micro-interactions]]).

**M3 Expressive (announced 13 May 2025):**
- It's an evolution of M3, not a new major version ("not M4"). It shipped with about 15 new or updated components, including **button groups**, flexible/short navigation bars, new loading indicators and split buttons.
- Its levers, per Google's research write-up: **colour, shape, size, containment, motion**. Coverage also mentions emphasised typography (heavier, larger headlines).
- **Shape morphing:** corners round or sharpen on state change. There is a broader shape library (35 shapes in the Expressive library per launch coverage, **unverified**).
- **Spring-based motion.** Compose's `MotionScheme` splits motion tokens into **spatial** (position, size) and **effects** (opacity, colour), each fast/default/slow. Not every component has moved to springs yet. Some still use the duration+easing tokens.
- **Research (Google's own):** 46 studies with more than 18,000 participants. In eye tracking, people found key elements (e.g. the Send button) **up to 4× faster**, and users aged 45+ performed on par with younger users. Ages 18–24 preferred expressive designs up to 87 % of the time.
- **Google's own cautions:** expressive design is not one-size-fits-all (banking should stick to established patterns). Breaking familiar patterns or removing text labels **hurt usability**. Functionality comes first. A strong minority prefers calmer UI.
- **Library status (2026-11):** Compose Material3 stable is 1.4.x with Expressive APIs partly behind experimental annotations; Wear Compose Material3 1.5 was the first full Expressive release; an alpha `material3-a2ui` module for agent-generated UI appeared in release notes (**unverified** dates and versions — check the release page).

## Consoles, TV and Steam Deck

- **Xbox / TV:** 10-foot UI — text ≥ 26 px at 1080p (XAG 101), safe area margins (tvOS 60/80 pt; keep HUD inside title-safe), focus-driven navigation with obvious focus states, A = confirm / B = back.
- **Steam Deck:** 1280×800 (16:10) 7-inch screen held close; Valve's Deck Verified review checks that text is legible, that the game shows controller glyphs matching the input, and that an on-screen keyboard appears for text entry (Valve requires it for Verified). Support aspect ratios beyond 16:9/16:10. The often-quoted "minimum ~9 px font at 1280×800" is **unverified**; design for ≥ 12–14 px.
- Details: [[Game Input and Readability]] and [[Steam Tools Build Guide]].

## When to follow the platform vs go custom

| Situation | Recommendation |
|---|---|
| Utility/productivity app | Follow the platform closely and use system components (you get Liquid Glass, Mica, accessibility and high contrast for free) |
| Branded consumer app | System navigation and controls, with brand expressed in colour, type and illustration |
| Gaming utility (overlays, launchers, mod managers) | Platform shell (Fluent on Windows) + custom accent and a few hero visuals; see [[Dark Mode, Glass and Neon Styles Done Right]] |
| Cross-platform app (Electron, Tauri, Flutter) | One brand system, but platform-correct navigation, shortcuts, window controls and dialogs per OS |
| Game (in-game UI) | Custom UI is fine. Still honour safe areas, minimum sizes, text sizes, controller conventions and OS accessibility settings |
| Game (store, settings, account, purchases) | Lean toward platform conventions, because trust and familiarity matter most here |

## WPF on Windows 11 (the vault's default desktop stack)

WPF doesn't get Fluent automatically. Three routes, in order of effort:

| Route | What you get | Watch out |
|---|---|---|
| .NET 9+ built-in Fluent theme (`Application.ThemeMode="System"`, or merge `PresentationFramework.Fluent` dictionaries) | Fluent-styled standard controls, light/dark following Windows, accent colour, Mica via `ThemeMode` on Windows 11 | Marked experimental in .NET 9 (**unverified** status in .NET 10); some controls still look classic |
| WPF UI (lepoco/wpfui) | `FluentWindow`, Mica/Acrylic, NavigationView, Snackbar, Fluent icons | Third-party; pin the version, check licence (MIT) |
| Hand-rolled | Full control | You must build every state and high-contrast support yourself ([[Component State Matrix]]) |

Either way, keep the numbers from the Fluent column: 14/20 body, Semibold titles, 4/8 px radius, 32 px control height, 167/250/333 ms motion.

## Worked example

**The same "Habits" screen of a habit tracker on three platforms — shared tokens, native shells.**

Shared (from [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] galaxy-neon layer): accent cyan `#03EDF7` with `#0A0D13` on-accent, surfaces `#0A0D13` / `#0F1217` / `#15181E`, text `#FAFAFB` / `#B4B7BE`, success lime `#8CF834`. Content: list of habits, each with a streak count and a reminder on/off switch; one "Add habit" action.

| Element | Windows (WinUI 3) | Android companion (Compose M3) | iOS companion (SwiftUI) |
|---|---|---|---|
| Shell | `NavigationView` left, "Habits" selected, Mica | `NavigationSuiteScaffold` → bottom bar on phones (3 tabs) | `TabView` floating Liquid Glass tab bar (3 tabs) |
| Title | "Habits" Title 28/36 Semibold | `TopAppBar` Headline Small 24 sp | `.navigationTitle("Habits")` Large Title 34 pt |
| Row | `ListView` item 48 px; icon 32; text Body 14/20 + Caption 12/16 | `ListItem` two-line 72 dp; Body Large 16 sp + Body Medium 14 sp | `List` row ≥ 44 pt; Body 17 + Subheadline 15 |
| Switch | `ToggleSwitch` 40 × 20 | `Switch` (52 × 32 dp track) | `Toggle` (51 × 31 pt) tinted cyan |
| Primary action | `CommandBar` "Add habit" button (accent) top-right | `FloatingActionButton` 56 dp, cyan container | Toolbar `+` button top-right (no FAB on iOS) |
| Corner radius | 4 controls / 8 cards | 12–16 dp cards (M3 medium/large shape) | Continuous corners, system default |
| Motion | `cubic-bezier(0,0,0,1)` 250 ms list entrance | M3 `MotionScheme.standard()` springs | Default SwiftUI `.smooth` spring |
| Accent rule | Accent in selected nav pill, switch-on, slider | Brand colour scheme with `primary = #03EDF7`, `onPrimary = #0A0D13` | `.tint(...)` with cyan `#03EDF7` (SwiftUI has no built-in hex initialiser; see code) on controls only; tab bar stays monochrome |
| Empty state | "No habits yet" + "Add habit" button in the content area | Same copy, FAB still present | Same copy, `ContentUnavailableView` |

Not run — check before use.
```kotlin
// Compose: brand the M3 scheme with the shared tokens (dark)
private val BrandDark = darkColorScheme(
    primary = Color(0xFF03EDF7), onPrimary = Color(0xFF0A0D13),
    background = Color(0xFF0A0D13), surface = Color(0xFF0F1217),
    surfaceContainer = Color(0xFF15181E), onSurface = Color(0xFFFAFAFB),
    onSurfaceVariant = Color(0xFFB4B7BE), outline = Color(0xFF767A82),
    tertiary = Color(0xFF8CF834), onTertiary = Color(0xFF0A0D13),
)
@Composable fun AppTheme(content: @Composable () -> Unit) =
    MaterialTheme(colorScheme = BrandDark, content = content)
```

Not run — check before use.
```swift
// SwiftUI: system shell, brand only through tint
struct HabitsView: View {
    @State private var habits: [Habit] = []
    var body: some View {
        NavigationStack {
            List(habits) { h in
                Toggle(isOn: .constant(h.remindersOn)) {
                    VStack(alignment: .leading) {
                        Text(h.name).font(.body)
                        Text("\(h.streak)-day streak").font(.subheadline).foregroundStyle(.secondary)
                    }
                }
            }
            .overlay { if habits.isEmpty { ContentUnavailableView("No habits yet", systemImage: "checklist") } }
            .navigationTitle("Habits")
            .toolbar { Button("Add habit", systemImage: "plus") { } }
        }
        .tint(Color(red: 3/255, green: 237/255, blue: 247/255))
    }
}
```
What stays identical: the copy, the data, the order of rows, the token values. What changes: navigation container, row height, type ramp, primary-action placement. That split is the rule for every cross-platform screen.

## What great looks like (platform-fit acceptance)

- [ ] **A native user would not guess it is cross-platform:** window controls, menus, shortcuts, dialogs, settings location and navigation all follow the OS.
- [ ] **System components first:** custom controls only where no system control fits, and then with full keyboard, screen-reader and high-contrast support.
- [ ] **Brand lives in tokens** (accent, type for headings, illustration), not in replacing navigation or controls.
- [ ] **Platform numbers respected:** Fluent 4/8 px radii and 32 px controls; M3 48 dp targets and shape scale; Apple 44 pt targets and text styles.
- [ ] **OS settings honoured:** dark/light, accent (Windows), dynamic colour (Android, if chosen), Dynamic Type/font scale, Reduce Motion/Transparency, Increase Contrast/high contrast.
- [ ] **Platform-correct shortcuts:** Ctrl on Windows/Linux, ⌘ on macOS; Settings = Ctrl+, / ⌘,; Quit = Alt+F4 / ⌘Q; Find = Ctrl+F / ⌘F.
- [ ] Compared with a shipped reference: [[Sleek Desktop App UI References]] (Windows/macOS), [[Sleek Mobile App UI References]] (iOS/Android).

## Control equivalents across platforms

| Need | Windows (WinUI 3) | macOS (SwiftUI/AppKit) | iOS (SwiftUI) | Android (Compose M3) | Web (Radix/shadcn) |
|---|---|---|---|---|---|
| Modal confirm | `ContentDialog` | `.alert` / `NSAlert` sheet on window | `.alert` / `.confirmationDialog` | `AlertDialog` | `AlertDialog` (Radix) |
| Non-blocking status | `InfoBar` (inline), App Notification | Inline banner; `UNUserNotification` | Inline; toast-like banners are custom | `Snackbar` | Toast (Sonner) |
| On/off | `ToggleSwitch` | `Toggle` (switch style) / checkbox in forms | `Toggle` | `Switch` | `Switch` (`role="switch"`) |
| 2–5 exclusive options | `RadioButtons` / `SelectorBar` | Segmented `Picker` | Segmented `Picker` | `SingleChoiceSegmentedButtonRow` | `ToggleGroup` / Tabs |
| Navigation | `NavigationView` | `NavigationSplitView` sidebar | `TabView` / `NavigationStack` | `NavigationSuiteScaffold` | Sidebar + top bar |
| Command search | `AutoSuggestBox` in title bar | Spotlight-like palette (custom) / `.searchable` | `.searchable` | `SearchBar` | `cmdk` palette |
| Settings | Settings page in app (`SettingsCard`) | **Settings window** (⌘,) with tabs/toolbar | Settings screen in app (or iOS Settings bundle) | Settings screen (preference list) | `/settings` page |
| Context actions | `MenuFlyout` on right-click | Context menu (right-click / two-finger) | `.contextMenu` (long-press) | `DropdownMenu` / long-press | `DropdownMenu` / `ContextMenu` |
| Date picking | `CalendarDatePicker` | `DatePicker` (field/graphical) | `DatePicker` | `DatePicker` dialog | Native `<input type="date">` or Radix-based picker |
| Progress | `ProgressRing` / `ProgressBar` | `ProgressView` | `ProgressView` | `CircularProgressIndicator` / `LinearProgressIndicator` (Expressive `LoadingIndicator`) | Skeleton / progress bar |

## macOS conventions (often missed by Windows-first developers)

- **Menu bar is mandatory** for document/desktop apps: App menu (About, Settings… ⌘,, Hide, Quit ⌘Q), File, Edit (Undo/Redo/Cut/Copy/Paste/Select All must work), View, Window, Help.
- **Traffic-light buttons top-left**; unified toolbar with title; sidebar with vibrancy (`NSVisualEffectView` / `.background(.sidebar)`-type materials).
- **Settings is a separate window** opened by ⌘, with a toolbar of panes (General, Appearance, Shortcuts…), changes apply instantly (no OK/Apply).
- Sheets slide from the window's title bar for document-modal tasks; alerts are short with the default button on the right.
- Menu bar extras (tray equivalent) use template images (monochrome, adapt to light/dark).
- Type: SF Pro, body 13 pt on macOS (not 17 pt like iOS); controls are smaller (regular push button ~22–28 pt tall depending on size and macOS version, **check**).

## Linux desktops in one table

| Desktop | Toolkit | Look | Notes |
|---|---|---|---|
| GNOME | GTK 4 + libadwaita | Header bars (title + controls in one bar), adaptive layouts, 6–12 px radii (**check** current Adwaita) | Follow GNOME HIG; dark style via `AdwStyleManager` |
| KDE Plasma | Qt 6 / Kirigami | Breeze style, traditional menus, toolbars | Respect the user's colour scheme |
| Cross-platform (Electron/Tauri) | Web | Your design system | Use native window frame or a correct custom title bar per desktop |

## Electron / Tauri: per-OS shell, one design system

Electron window that looks right on Windows 11 and macOS. Not run — check before use.
```js
// main.js (Electron)
const { app, BrowserWindow, nativeTheme } = require("electron");
const isMac = process.platform === "darwin";

function createWindow() {
  const win = new BrowserWindow({
    width: 1100, height: 720, minWidth: 860, minHeight: 560,
    titleBarStyle: isMac ? "hiddenInset" : "hidden",          // mac: inset traffic lights; win: custom bar
    ...(isMac ? { trafficLightPosition: { x: 16, y: 18 }, vibrancy: "sidebar" }
              : { titleBarOverlay: { color: "#00000000", symbolColor: nativeTheme.shouldUseDarkColors ? "#FFFFFF" : "#000000", height: 40 },
                  backgroundMaterial: "mica" }),             // Windows 11 22H2+; check Electron version support
    webPreferences: { preload: __dirname + "/preload.js" },
  });
  win.loadFile("index.html");
}
app.whenReady().then(createWindow);
```
In the renderer: reserve 40 px (Windows) or ~52 px (macOS) for the title area with `-webkit-app-region: drag` on empty space and `no-drag` on buttons; on Windows leave the right ~138 px for the caption-button overlay (read `navigator.windowControlsOverlay.getTitlebarAreaRect()` rather than hard-coding).

## Roblox and Discord as "platforms"

Both have their own conventions players already know (Jakob's law):

| Platform | Conventions to keep | Where to be custom |
|---|---|---|
| Roblox | Top bar belongs to Roblox (menu, chat, backpack); Esc opens Roblox menu; purchase prompts are Roblox's own; left/right rail HUD buttons; red dot = claimable; X close top-right of modals | Panel style, colours, fonts (Builder Sans and supported families), icons, animations |
| Discord bots | Slash commands, ephemeral replies, buttons/selects/modals, embeds and Components V2 layout; Discord's theme renders your message | Embed colour, copy, images, dashboard website styling |

See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Sleek Game and Roblox UI References]].

## Second worked example: one Tauri/Electron "Preferences" screen on Windows and macOS

| Aspect | Windows 11 | macOS |
|---|---|---|
| How it opens | Gear in the left nav or Ctrl+, → in-window settings page | App menu → Settings… (⌘,) → separate 680 × auto window |
| Structure | Left nav (General, Appearance, Shortcuts, Updates); page with `SettingsCard`-style rows: icon 20, title 14/20, description 12/16 muted, control right-aligned | Toolbar tabs with icons at the top (General, Appearance, Shortcuts, Updates); form rows with right-aligned labels and left-aligned controls (classic macOS forms) |
| Controls | Toggle switches (40 × 20), combo boxes 32 px tall, 4 px radius | Checkboxes for on/off in forms is still common; popup buttons; 6 px radius (est.) |
| Apply model | Instant apply; no Save button | Instant apply; window has no OK/Cancel |
| Typography | Segoe UI Variable 14 px body | SF Pro 13 pt body |
| Material | Mica window background | Window background (no vibrancy on settings panes usually) |
| Shortcuts list | "Ctrl+Shift+K" | "⇧⌘K" with symbols in the system order (⌃ ⌥ ⇧ ⌘) |
| Danger zone | "Reset all settings" button at the bottom, `ContentDialog` confirm | Same, `NSAlert`-style sheet |

Shared: tokens, copy, setting keys, the order of groups. Acceptance: a Mac user finds Settings via ⌘, without looking; a Windows user via the gear; both apply changes instantly. Reference screens: [[Sleek Desktop App UI References]] (Things, 1Password 8, Files, DevToys) and [[Dashboard and Settings Screen References]].

## Common AI mistakes with platform languages

| AI tends to… | Fix |
|---|---|
| Use one React design everywhere, including a Windows-style title bar on macOS | Per-OS shell (traffic lights left on macOS, caption buttons right on Windows) |
| Show "Ctrl" shortcuts on macOS | ⌘ symbols, macOS modifier order |
| Put a FAB in an iOS or Windows app | Toolbar button (iOS), CommandBar/accent button (Windows) |
| Add ripples in a WinUI app | Fluent pressed states, no ripples |
| Reimplement Liquid Glass in SwiftUI with blur modifiers | System containers and `glassEffect` where needed |
| Use 17 pt body on macOS | 13 pt body on macOS |
| Put Settings in a modal dialog on macOS | Separate Settings window (⌘,) |
| Ignore the user's Windows accent | Keep system controls on the system accent |

## Pitfalls

| Mistake | Fix |
|---|---|
| Material-looking app on Windows (FABs, ripples) | Use Fluent controls, 4/8 px radius, no ripples |
| Liquid Glass on content cards | Glass only on nav/controls; content uses solid or standard materials |
| Glass that only looks good fully clear | Test at fully tinted (iOS 27 slider) and Reduce Transparency |
| Hard-coded accent ignoring the user's Windows accent | Use `AccentFillColor*` brushes or let users pick |
| Expressive styling removing labels | Keep text labels on nav and actions |
| One design ported unchanged to all OSes | Same tokens, platform-specific navigation and conventions |

## Key takeaways

- Liquid Glass is for the **navigation/control layer only**. Use regular by default, clear only over media, and add about a 35 % dim over bright content.
- M3 Expressive adds shape, size, colour, containment and spring motion to make key actions easier to spot, but don't drop labels or familiar patterns.
- Windows 11 = Mica + Segoe UI Variable + 4/8 px radius + quick, direct motion.
- All three agree on the basics: big enough targets, semantic colour pairs, scalable text, respect for reduced motion and transparency settings.
- Games can be custom, but store and settings flows benefit from platform familiarity.

## FAQ

**Which design language should a WPF utility app follow?**
Fluent 2 / Windows 11: Segoe UI Variable, 4/8 px radius, Mica, 167–333 ms direct motion. Add the brand through one accent and a hero visual. See [[Modern Windows Look and Fluent Design]].

**Can I use Material components on a website for a Windows app?**
The website is its own platform — shadcn/ui or your own components are fine. Keep the brand tokens shared; don't try to make the site look like Windows.

**Should my iOS companion app imitate Liquid Glass manually?**
No. Use standard SwiftUI containers and you get Liquid Glass (and the iOS 27 transparency slider) for free. Custom glass usually looks wrong after the next OS update.

**Do I have to use the user's Windows accent colour?**
Not for brand elements, but system controls should keep the accent so the app feels native. A middle path: brand accent for hero and selected states, system accent elsewhere, or a setting.

**Is M3 Expressive stable to use?**
Partly — some Expressive APIs are still experimental in Compose Material3 1.4.x (**unverified** for later versions). Use stable components and adopt Expressive pieces where marked stable.

**What do games need from platform languages?**
Safe areas, minimum text sizes, controller conventions, and platform-native store/purchase flows. In-game visuals can be fully custom.

**Where do I see real Windows controls to copy?**
The WinUI Gallery app and repo show every control with its states and XAML. See [[Reference Repos - Windows Desktop Apps]].
**How should a Linux build of a Windows-first utility look?**
For Electron/Tauri: native window frame (or a header bar that matches GNOME), your design system inside, Ctrl shortcuts, and a tray icon only where the desktop supports it. For native: GTK 4 + libadwaita on GNOME. See [[Mac and Linux Versions of Desktop Tools]].

**Does the web have a platform design language?**
Not one official language, but strong conventions: logo top-left links home, account top-right, Ctrl/⌘+K palette in tools, real links that open in new tabs on middle-click, browser back works. Component libraries like shadcn/ui + Radix encode accessible behaviour.

**Is it OK to use Fluent on the web for a Windows app's website?**
You can use Fluent UI React, but most marketing sites look better with a neutral sleek system ([[Sleek Landing Page and Marketing Site References]]) and Windows screenshots that show the native app.

## Unverified / changes fast
- .NET 9/10 WPF Fluent `ThemeMode` experimental status; component sizes in the worked-example table (Switch 52 × 32 dp, Toggle 51 × 31 pt) are from memory.
- iOS 27 / macOS 27 Liquid Glass details (press coverage, June 2026); re-check the HIG.
- Compose Material3 Expressive API status and versions.
- Windows touch target sizes and Steam Deck minimum font size.
- Apple type sizes for iOS 27.
- Electron `backgroundMaterial` and `titleBarOverlay` options depend on the Electron version and Windows build; check the current BrowserWindow docs.
- macOS control heights and radii marked "check"/"est." vary by macOS version and control size.
- libadwaita radius values change between GNOME releases.

## Real-world references
- [[Desktop and Tray App UI References]] — Windows 11, PowerToys, NVIDIA App and Xbox Game Bar written specs.
- [[Mobile App UI References]] — iOS/Android app concepts with SwiftUI/Compose rebuild hints.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Files, WPF UI.
- [[Reference Repos - Mobile Apps]] — expo/examples, flutter/samples.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — NavigationView, tabs, dialogs across platforms.
- Fluent 2 — https://fluent2.microsoft.design/ · Windows design — https://learn.microsoft.com/en-us/windows/apps/design/
- Material 3 — https://m3.material.io/
- Apple HIG — https://developer.apple.com/design/human-interface-guidelines/
- WinUI Gallery — https://github.com/microsoft/WinUI-Gallery
- [[Sleek Desktop App UI References]] — official Fluent material diagrams, WinUI Gallery, Files, DevToys, macOS menu-bar apps (Ice, Stats), Things, 1Password 8.
- [[Sleek Mobile App UI References]] — official iOS 26 Liquid Glass and Material 3 Expressive images plus shipped apps.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — cross-platform restraint rules and XAML tokens.
- [[Mac and Linux Versions of Desktop Tools]] — porting desktop tools beyond Windows.

## Sources
- Apple HIG – Materials (Liquid Glass): https://developer.apple.com/design/human-interface-guidelines/materials
- Apple – Adopting Liquid Glass: https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass
- Apple WWDC25 – Meet Liquid Glass (session 219): https://developer.apple.com/videos/play/wwdc2025/219/
- Apple HIG – Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Apple HIG – Layout: https://developer.apple.com/design/human-interface-guidelines/layout
- Apple HIG – Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- MacRumors – How Liquid Glass is changing in iOS 27 (checked 2026-11): https://www.macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27/
- Wikipedia – Liquid Glass: https://en.wikipedia.org/wiki/Liquid_Glass
- Google Design – Expressive Material Design research: https://design.google/library/expressive-material-design-google-research
- Google blog – Material 3 Expressive launch: https://blog.google/products/android/material-3-expressive-android-wearos-launch/
- Android Developers – Compose Material 3 releases (checked 2026-11): https://developer.android.com/jetpack/androidx/releases/compose-material3
- Android Developers – Navigation bar (M3 Expressive update): https://developer.android.com/develop/ui/compose/components/navigation-bar
- Android Developers – Wear OS M3 Expressive design language: https://developer.android.com/design/ui/wear/guides/get-started/apply
- Google Accessibility – Touch target size: https://support.google.com/accessibility/android/answer/7101858
- Microsoft Learn – Typography in Windows (checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography
- Microsoft Learn – Motion in Windows (checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
- Microsoft Learn – App icon construction (checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icon-construction
- Fluent 2 – Elevation (checked 2026-11): https://fluent2.microsoft.design/elevation
- Valve – Steam Deck recommendations (on-screen keyboard, glyphs, aspect ratios; checked 2026-11): https://partner.steamgames.com/doc/steamdeck/recommendations
- Electron – BrowserWindow options (titleBarOverlay, backgroundMaterial, vibrancy): https://www.electronjs.org/docs/latest/api/browser-window
- Apple HIG – The menu bar and Settings: https://developer.apple.com/design/human-interface-guidelines/the-menu-bar
- GNOME Human Interface Guidelines: https://developer.gnome.org/hig/
- MDN – Window Controls Overlay API: https://developer.mozilla.org/en-US/docs/Web/API/Window_Controls_Overlay_API

## Related
- [[Modern Windows Look and Fluent Design]] · [[Design Systems and Tokens]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]
- [[Mobile Layout and Navigation]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[UI Trends 2025-2026]]
- [[Accessibility Checklist]] · [[Game Input and Readability]] · [[Mobile App UI References]]
- [[UI Design MOC]]
- [[Sleek Desktop App UI References]] · [[Sleek Mobile App UI References]] · [[Mac and Linux Versions of Desktop Tools]]
