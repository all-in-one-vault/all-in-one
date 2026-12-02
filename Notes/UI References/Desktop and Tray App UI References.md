---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [ui-reference, desktop, tray, windows]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "Written design specs (no saved images) for well-known desktop, tray, launcher, overlay and gaming-companion apps: Windows 11 Fluent, PowerToys, Raycast, Linear, Arc, Discord, Steam, NVIDIA App, Razer Synapse, Xbox Game Bar, RTSS, 1Password and Bitwarden, with palettes and WPF/WinUI rebuild hints."
use-when: ["designing the main window of a Windows desktop utility", "designing a tray icon flyout or mini window", "building a gaming companion app (per-game profiles, overlays, launchers)", "designing a launcher or command palette", "styling a security app desktop client (password tools, 2FA authenticators)", "building an in-game overlay"]
stack: [wpf, winui, dotnet, electron, css]
level: intermediate
---

# Desktop and Tray App UI References

Written specs of well-known desktop apps, covering Windows tray utilities, gaming companion apps, launchers, overlays and security clients. **None of these has a saved image**; the specs are from public knowledge of the apps as of 2026-11-27, so check the live app before copying exact pixels. Hex values marked "est." are approximate; brand colours without "est." are the widely published brand values. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Windows look = Fluent:** Mica window (`#202020` dark / `#F3F3F3` light), cards one step lighter, 8px window/card radius, 4px control radius, Segoe UI Variable, left NavigationView, accent used only for the selected item and primary button.
> - **Gaming companions are near-black + one brand neon:** NVIDIA `#76B900`, Razer `#44D62C`, Steam blue `#66C0F4`. Big game-art tiles on the home page, dense settings on sub-pages.
> - **Tray flyouts are small (320–400px wide), anchored above the taskbar,** with 3–6 controls, no title bar, and a "Open app" link at the bottom.
> - **Launchers and command palettes** (Raycast, PowerToys Command Palette, Linear ⌘K) are a centred 640–750px panel: search field on top, grouped result list, action bar at the bottom with key hints.
> - **Overlays** stay in a corner, are translucent (55–80% black), use small monospaced or tabular numbers and never take focus unless opened with a hotkey.

## Use this note when
- You are designing a native Windows tool (WPF, WinUI 3, Avalonia, Electron/Tauri) and want it to feel at home on Windows 11.
- You are building a gaming utility (per-game profiles, FPS overlay, launcher) and want the look of NVIDIA App / Razer Synapse / Steam.
- You are designing a tray flyout, a launcher, or a security app's client.
- Read instead: [[Dashboard and Settings Screen References]] for settings pages and stat dashboards, [[Web and SaaS UI References]] for the download/landing page, [[Game HUD References]] for in-game HUD layout, [[Modern Windows Look and Fluent Design]] for the Fluent build guide.

## Windows 11 native

### Windows 11 Fluent app window (Settings app as the model)
> [!example]- Spec: Windows 11 Settings / Fluent window (no saved image)
> **What:** The reference native Windows 11 window: Settings, also the base style of PowerToys, Dev Home and WinUI 3 Gallery.
> **Layout:** Custom title bar 48px (app icon + title left, caption buttons right). Left NavigationView ~280–320px with user card at top, search box, then nav items 36px tall with 16px icons. Content: page title 28px, then stacked setting cards (full-width, 64–68px tall) with 4px gaps, grouped under 14px semibold section headers.
> **Palette (dark):** `#202020` Mica base, `#2B2B2B` card (est., really white at ~5% over Mica), `#1D1D1D` card border (est.), `#60CDFF` accent text/selected indicator in dark mode, `#0078D4` default accent (light mode buttons), `#FFFFFF` primary text, `#C5C5C5` secondary text (est.).
> **Palette (light):** `#F3F3F3` Mica base, `#FBFBFB` card, `#E5E5E5` border, `#0067C0` accent (est.), `#1A1A1A` text.
> **Type:** Segoe UI Variable. Title 28px semibold, Subtitle 20px semibold, Body 14px regular, Caption 12px. Never bold body text.
> **Components:** SettingsCard: icon 20px left, header + description, control right (ToggleSwitch, ComboBox, chevron). Selected nav item: 3px accent pill on the left + subtle fill. Corner radius 8px (window, cards), 4px (buttons, inputs).
> **Why it works:** Low contrast between layers keeps focus on content; accent appears only where you can act. Users already know it, so there is nothing to learn.
> **Rebuild:** WinUI 3: `MicaBackdrop`, `NavigationView PaneDisplayMode="Left"`, CommunityToolkit `SettingsCard` / `SettingsExpander`. WPF: WPF UI (lepoco/wpfui) `FluentWindow` + `NavigationView`, or .NET 9 WPF Fluent theme (`ThemeMode="System"`). CSS: `background:#202020;border-radius:8px;border:1px solid #ffffff0f`.

### Tray flyout (Quick Settings, volume mixer style)
> [!example]- Spec: Windows 11 tray flyout (no saved image)
> **What:** The pop-up that opens from a tray icon: Quick Settings, Wi-Fi list, EarTrumpet volume mixer, and the model for an audio-switcher or profile-switcher tray utility.
> **Layout:** 360px wide (Quick Settings), height fits content, anchored 12px above the taskbar on the icon's side. Top: 2–3 rows of 3 toggle tiles (each ~96 x 48px, icon + label). Middle: 1–2 sliders with leading icon. Bottom strip 48px: battery/status left, edit + settings icons right.
> **Palette (dark):** `#2C2C2C` acrylic flyout (est.), `#3A3A3A` off tile (est.), accent fill on on-state tiles (`#60CDFF` est. in dark), `#FFFFFF` text, `#9D9D9D` secondary (est.).
> **Type:** Segoe UI Variable 12–14px; tile labels 12px.
> **Components:** Acrylic background with 1px light border, 8px radius, shadow `0 8px 16px #00000042`; slider track 4px with a 20px thumb that has an accent centre dot; tiles split into toggle and chevron halves.
> **Why it works:** Everything is one click from the taskbar, with no window to manage. It closes on focus loss, so it never clutters the screen.
> **Rebuild:** WPF: borderless `Window` (`WindowStyle=None`, `AllowsTransparency`, `ShowInTaskbar=False`, `Topmost`), positioned from `SystemParameters.WorkArea`, hide on `Deactivated`. Tray icon: H.NotifyIcon. WinUI 3: H.NotifyIcon.WinUI + `DesktopAcrylicBackdrop`. Audio-switcher flyout: device icon + name row, volume slider 0–100%, "Use for this app" toggle, "Open app" link. See [[Tray Utilities and Background Helpers Build Guide]].

### PowerToys (settings app + Command Palette)
> [!example]- Spec: PowerToys (no saved image)
> **What:** Microsoft's open-source utility suite: a Fluent settings app plus small tool UIs (Command Palette / Run, FancyZones editor, Color Picker).
> **Layout:** Settings: left nav lists every utility with its own colourful icon; each utility page = hero card (illustration + one-line description + "Enable" toggle) then SettingsCards. Command Palette: centred floating panel ~700px wide, search box 48px, results list with icon + title + subtitle, details pane on the right for some results, footer with key hints.
> **Palette:** Follows the Windows theme (see Fluent spec); utility icons are bright gradients (blue, purple, orange).
> **Type:** Segoe UI Variable, same ramp as Settings.
> **Components:** "Enable [tool]" toggle at the top of every page; shortcut editor shows key caps (`Win` + `Shift` + `C`) as rounded 4px boxes.
> **Why it works:** One host app for many tools, each with the same page shape, so adding a tool costs no new UI. The hero toggle means "turn this off" is always obvious.
> **Rebuild:** Copy the "one page per feature, master toggle at top" pattern for a multi-feature gaming utility. Key-cap control: `Border CornerRadius=4 Padding=6,2 Background=#3A3A3A`.

## Launchers and productivity

### Raycast
> [!example]- Spec: Raycast launcher (no saved image)
> **What:** Keyboard launcher / command palette for macOS (Windows version in beta during 2025–2026, unverified status).
> **Layout:** Floating window ~750 x 475px, centred upper third of the screen. Search field 56px with no visible border; result list grouped by section headers ("Suggestions", "Commands"); each row 40px: 20px icon, title, grey subtitle, right-aligned type label ("Command", "Application"). Bottom action bar 40px: current item's primary action with its shortcut, and "Actions ⌘K".
> **Palette:** `#1C1C1E` window (est.), `#2C2C2E` selected row (est.), `#FF6363` brand red, `#FFFFFF` text, `#8E8E93` secondary (est.), translucent vibrancy behind.
> **Type:** SF Pro / Inter 14px rows, 12px section headers in grey.
> **Components:** 12px window radius, 1px inner border `#FFFFFF14`, heavy soft shadow; key-hint chips (⌘, ↵) in rounded 4px grey boxes; extensions show list, grid or detail views inside the same frame.
> **Why it works:** Zero chrome, everything keyboard-first, the next action always visible in the footer. It feels instant.
> **Rebuild:** WPF: borderless `Window` with `WindowChrome`, global hotkey via `RegisterHotKey`, `ListBox` with `VirtualizingStackPanel`. CSS: `width:750px;border-radius:12px;backdrop-filter:blur(30px);background:#1C1C1ECC`.

### Linear
> [!example]- Spec: Linear desktop app (no saved image)
> **What:** Issue tracker (Electron desktop + web), the reference for "fast, calm, dark" product UI.
> **Layout:** Left sidebar ~240px (workspace switcher, Inbox, My issues, Teams with nested views), main list of rows 36–40px (status icon, ID, title, labels, assignee avatar, priority icon), optional right detail panel. ⌘K command menu centred like Raycast.
> **Palette (dark):** `#08090A` app bg (est.), `#0F1011` sidebar (est.), `#1C1D1F` hover/selected (est.), `#5E6AD2` brand indigo, `#F7F8F8` text (est.), `#8A8F98` secondary (est.).
> **Type:** Inter (Inter Display for headings) 13px rows, 12px meta; very tight, low contrast hierarchy.
> **Components:** Tiny 14px icons for status (circle states: empty, half, check), 1px row separators barely visible, 6px radius, keyboard shortcuts in every tooltip and menu.
> **Why it works:** Density without noise; status is shown by icon shape, not colour alone. Motion is quick (about 150ms) and never blocks.
> **Rebuild:** Good model for a notes, recipe or game-profile list: `ListView` rows 36px, icon + title + right-aligned meta. Tokens: `--bg:#08090A;--panel:#0F1011;--accent:#5E6AD2`.

### Arc browser
> [!example]- Spec: Arc browser (no saved image)
> **What:** Chromium browser with a vertical sidebar; development moved to Dia in 2025 (Arc is in maintenance, unverified current status).
> **Layout:** Left sidebar ~250px tinted with the "Space" colour gradient: URL bar on top, pinned favourites as a 4-column icon grid, pinned tabs, then today's tabs; Space switcher dots at the bottom. Web content sits inset in a card with 8px radius and an 8px margin all round, so the sidebar colour frames the page.
> **Palette:** user-chosen per Space, e.g. `#F6D4E1` to `#C7D2FE` gradient (est.); content card `#FFFFFF`; text `#1F1F1F`.
> **Type:** System font 13px tabs.
> **Components:** Frameless window, no traditional tab strip; command bar (Ctrl+T) as a centred palette; split view.
> **Why it works:** Personal colour per Space gives identity; inset content card makes the app feel like an object, not a frame.
> **Rebuild:** Inset-card trick for any tool: outer window gets the brand gradient, inner `Border Margin=8 CornerRadius=8 Background=White`. Ardia ([[Web and SaaS UI References]]) copies this look.

## Gaming companions

### Discord
> [!example]- Spec: Discord desktop (no saved image)
> **What:** Voice/chat app; the reference dark layout gamers know.
> **Layout:** 4 columns: server rail 72px (48px round server icons, squircle on hover/active with a white pill indicator on the left), channel list 240px, chat (flex), member list 240px. User panel 52px at the bottom of the channel list (avatar, name, mic/deafen/settings). Settings are a full-screen overlay with a left category list and Esc to close.
> **Palette (classic dark, pre-2025 refresh):** `#1E1F22` server rail, `#2B2D31` channel list, `#313338` chat, `#5865F2` blurple, `#23A55A` online green, `#F23F43` red, `#F0B232` idle yellow, `#DBDEE1` text.
> **Type:** gg sans 16px messages, 12px uppercase category headers.
> **Components:** Unread pill indicators, mention badges (red circle with count), hover toolbars on messages, rounded 8px embeds with a coloured left bar.
> **Why it works:** Spatial layout never changes, so muscle memory builds. Status dots and unread pills give constant small reasons to look.
> **Rebuild:** Server-rail pattern suits a "game list" sidebar in a profile app. Note Discord added darker theme options (Dark/Onyx) in 2025; check the live values (unverified).

### Steam client and Steam overlay
> [!example]- Spec: Steam client + overlay (no saved image)
> **What:** Valve's launcher (library redesign 2022) and in-game overlay (Shift+Tab, redesigned 2023).
> **Layout:** Library: left game list ~280px with search/filter; home shelf of "Recent games" big portrait capsules (600 x 900 art) in horizontal rows; game page = full-width hero art + big green "PLAY" button + stats row (last played, playtime, achievements). Overlay: dimmed game behind, a top taskbar of tools (achievements, guides, browser, notes, FPS counter, recordings), each opening a movable window that can be pinned over the game.
> **Palette:** `#171A21` top bar, `#1B2838` store bg, `#2A475E` panels, `#66C0F4` link blue, `#C7D5E0` text, `#75B022` to `#588A1B` PLAY button gradient (est.).
> **Type:** "Motiva Sans" 14px; game titles 32px+ bold.
> **Components:** Capsule art as the main visual; achievement progress bars; pinned overlay windows with adjustable opacity; FPS counter in a chosen corner with a small "high contrast" option.
> **Why it works:** Game art does the visual work, UI stays dark and quiet. Pinnable translucent overlay windows are the model for in-game notes or a quick-settings panel.
> **Rebuild:** Library grid: `ItemsControl` + `WrapPanel`, capsule `Image Stretch=UniformToFill` in `Border CornerRadius=4`. Overlay window: see [[Overlays, FPS Counters and Anti-Cheat Safety]].

### NVIDIA App (and its Alt+Z overlay)
> [!example]- Spec: NVIDIA App (no saved image)
> **What:** NVIDIA's 2024 replacement for GeForce Experience + Control Panel: drivers, game optimisation, Graphics settings (global + per-program), RTX Video, Digital Vibrance, overlay. The closest commercial reference for a per-game profile app.
> **Layout:** Left icon+label nav ~220px (Home, Drivers, Graphics, System, Redeem, Settings). Home: hero banner + grid of detected games as cover tiles with an "Optimise" status. Graphics: tabs "Program Settings / Global Settings"; a game picker on the left, a long list of setting rows on the right, each with a value dropdown and an info icon. System > Display has Digital Vibrance and colour sliders. Overlay (Alt+Z): a horizontal bar of round action buttons centred near the top (record, instant replay, screenshot, filters, statistics, settings), with the game dimmed behind.
> **Palette:** `#76B900` NVIDIA green, `#000000` / `#121212` backgrounds (est.), `#1E1E1E` panels (est.), `#2A2A2A` rows (est.), `#FFFFFF` text, `#A3A3A3` secondary (est.).
> **Type:** NVIDIA Sans / Trebuchet-like sans; headings 24px bold, rows 14px.
> **Components:** Green filled primary buttons with square-ish 2–4px corners; green toggles; game tiles 3:4 with a status chip; statistics overlay = small corner text block (FPS, GPU %, temps) in white or green on a translucent black box.
> **Why it works:** Per-game first: users find their game, then change settings. One brand colour on black makes every "on" state obvious.
> **Rebuild:** Per-game settings app home: detected game tiles grid; game page: setting cards (0–100% sliders, dropdowns) and an "apply on launch" toggle. WPF: `Slider` with a custom accent track. See [[Per-Game Profile Data Model and UI]].

### Razer Synapse 4
> [!example]- Spec: Razer Synapse (no saved image)
> **What:** Razer's peripheral and lighting app (Synapse 4, 2024+).
> **Layout:** Top bar with device tabs (mouse, keyboard, headset images); left module nav; main = big device render centre with clickable hotspots (buttons to remap), setting panels on the right. Chroma Studio: timeline + colour wheel + effect layers.
> **Palette:** `#000000` / `#111111` bg (est.), `#1F1F1F` panels (est.), `#44D62C` Razer green, `#FFFFFF` text, `#8C8C8C` secondary (est.).
> **Type:** Razer's condensed sans (Roboto / "Razer F5" style) uppercase tab labels 12–13px.
> **Components:** Device render as navigation; green outlined selection boxes; profile dropdown at the top ("Default profile") with per-game profile linking.
> **Why it works:** The physical device is the menu; profiles that switch per game are the "magic" feature.
> **Rebuild:** For a peripheral or monitor tool, show the device (or monitor outline) and put settings around it. Profile dropdown in the title area, always visible.

### Xbox Game Bar (Win+G)
> [!example]- Spec: Xbox Game Bar (no saved image)
> **What:** Windows' built-in overlay with widgets (Performance, Audio, Capture, Resources).
> **Layout:** Top-centre home bar of widget icons; widgets are separate floating cards the user can drag and pin; pinned widgets stay over the game when the bar closes.
> **Palette:** `#1F1F1F` cards at about 85% opacity (est.), `#107C10` Xbox green, `#FFFFFF` text; the Performance widget uses a line graph in accent colour.
> **Components:** Widget title bar with pin, transparency and close buttons; performance graph 60s window with CPU/GPU/VRAM/RAM/FPS tabs.
> **Why it works:** Pinned widgets give an "always-on" stat display without a third-party overlay.
> **Rebuild:** Game Bar widgets can be built with the Xbox Game Bar SDK (UWP). For your own overlay, copy the pin + opacity controls.
> **Type (est.):** Segoe UI Variable 12–14px; big stat numbers 24–28px semibold with tabular figures in the Performance widget.
> **Grid:** Home bar ~56px tall, icons 24px with 16px gaps; widgets default 320–400px wide with an 8px radius and a 32px title strip.
> **Why the pin matters:** the bar is "open to configure, close to play"; a pinned widget is the only part left on screen, so it carries no buttons except on hover.
> **Rebuild in WPF:** one borderless `Window` per widget, `Topmost=True`, `ShowInTaskbar=False`; when pinned and the bar is closed, add `WS_EX_TRANSPARENT | WS_EX_LAYERED` via `SetWindowLong` so clicks pass through to the game.

### RTSS / MSI Afterburner on-screen display
> [!example]- Spec: RTSS OSD (no saved image)
> **What:** RivaTuner Statistics Server's on-screen display, the classic FPS/temps overlay.
> **Layout:** Top-left text block, 4–8 lines: "GPU 65°C 98%", "CPU 54°C 40%", "RAM 12 GB", "FPS 144", frametime graph under it (thin line, about 200px wide).
> **Palette:** user-set; common defaults `#FF8C00` orange labels, `#FFFFFF` or `#00FF00` values (est.), no background or a translucent black box.
> **Type:** Small bitmap or tabular font 12–16px with a 1px dark outline so it reads over any scene.
> **Why it works:** Information-dense, zero interaction, never steals input.
> **Rebuild:** Use tabular figures (`font-variant-numeric:tabular-nums` / WPF `Typography.NumeralAlignment="Tabular"`) so numbers don't jitter. Never inject into games; use a transparent click-through topmost window (see [[Overlays, FPS Counters and Anti-Cheat Safety]]).

## Security apps

### 1Password 8
> [!example]- Spec: 1Password 8 desktop (no saved image)
> **What:** Password manager desktop client (Electron + Rust core).
> **Layout:** 3 panes: sidebar ~220px (account/vault switcher, categories: Logins, Passwords, Identities, Watchtower), item list ~320px (favicon, title, username, 52px rows), detail pane (big icon, title, fields as label/value rows with copy and reveal buttons, website link, tags). Quick Access (Ctrl+Shift+Space) is a Raycast-like centred search panel.
> **Palette:** `#0572EC` brand blue (est.), `#1A1D23` dark bg (est.), `#22262E` panels (est.), `#FFFFFF` text, `#30C85E` strong-password green (est.), `#E5484D` Watchtower alert (est.).
> **Type:** System UI / Inter 14px fields; field labels 11px uppercase grey.
> **Components:** Lock screen = centred account avatar + password field + Windows Hello button; password field shown as dots with coloured digits/symbols when revealed; Watchtower cards with severity colours.
> **Why it works:** Copy actions are one click from the list; the lock screen is simple and trusted; Watchtower turns security into a to-do list.
> **Rebuild:** The 3-pane list/detail suits any item manager (notes, recipes, 2FA accounts). WPF: 3-column `Grid` (220 / 320 / *), `ListView` virtualised, detail fields as `ItemsControl` of label/value rows with `Button` copy icons.

### Bitwarden desktop
> [!example]- Spec: Bitwarden desktop (no saved image)
> **What:** Open-source password manager client.
> **Layout:** Same 3-pane model as 1Password; left filters (All items, Favourites, Types, Folders, Collections), list, detail with "Edit" button.
> **Palette:** `#175DDC` brand blue, `#FFFFFF` / `#1F242E` (dark, est.) bg, `#F3F6F9` light panels (est.), `#212529` text.
> **Type:** Open Sans / system 14px.
> **Why it works:** Plain, predictable, trustworthy; brand blue only on primary actions.
> **Rebuild:** A good "safe default" look for the first release of any list/detail app; differentiate later with motion and polish.
> **Grid (est.):** filters ~220px, list ~320px with 48px rows (favicon 24px, name, username in grey), detail pane flex with fields as label-above-value blocks.
> **Components:** Lock screen with master password field, "Unlock with Windows Hello" button and a log-out link; generator dialog with length slider and character-set checkboxes; copy buttons next to each field with a short "Copied" toast; clipboard auto-clear setting.
> **Why it also works:** being open source, its UI choices are visible in code (github.com/bitwarden/clients), which makes it a learning reference for a list/detail app's screen list and flows.
> **Rebuild in WPF:** same 3-column `Grid` as 1Password (`220` / `320` / `*`); detail fields as an `ItemsControl` of `Label` + read-only `TextBox` + icon `Button` (Copy, Reveal), with `AutomationProperties.Name` on each icon button.

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Left nav + stacked setting cards | Windows Settings, PowerToys, NVIDIA App | Any utility with more than 5 settings |
| One master toggle at the top of each feature page | PowerToys, NVIDIA overlay settings | Multi-feature utilities |
| Per-game list first, settings second | NVIDIA App Graphics, Razer profiles, Steam library | Per-game profile / overlay apps |
| Centred command palette with key hints footer | Raycast, PowerToys Command Palette, Linear, 1Password Quick Access | Power-user tools, launchers |
| Tray flyout 320–400px, closes on focus loss | Windows Quick Settings, EarTrumpet | Background utilities |
| Near-black + one neon brand colour | NVIDIA, Razer, Steam, Xbox | Gaming companions |
| 3-pane list/detail | 1Password, Bitwarden, Linear, Discord | Notes, inventories, item managers |
| Pinnable translucent widgets over the game | Steam overlay, Xbox Game Bar | In-game overlays |
| Tabular numbers with outline | RTSS, Steam FPS counter | Any live stat overlay |
| Inset content card framed by a tinted window | Arc | Branded productivity apps |

## Worked example
**Rebuild one reference: the Windows 11 tray flyout (Quick Settings model) as an example game-clip recorder tray panel, in WPF.** Chosen because the tray flyout is the screen users of a background utility see most, and the Quick Settings layout is already familiar to every Windows 11 user.

**Layout grid (flyout 360 x auto, anchored bottom-right above the taskbar):**
- Outer `Border`: 360px wide, 8px radius, 1px border, 12px margin from the work-area edge, drop shadow.
- Row 1 (56px): active game row: 32px game icon, game name 14px semibold, "Replay buffer on" caption 12px, replay toggle right.
- Row 2 (tiles, 2 x 48px rows, 8px gaps): 3 toggle tiles per row (each ~104 x 48px): "Auto-clip", "Overlay", "Mic", "Cursor", "Webcam", "Pause".
- Row 3 (2 x 44px): sliders with a leading icon and a right-aligned value: Game volume 0–100%, Mic volume 0–100%.
- Row 4 footer (48px, slightly darker strip): capture-monitor picker left, "Open app" link and settings icon right.
- Padding 16px inside, spacing scale 4 / 8 / 12 / 16.

**Tokens (an example brand, not NVIDIA):**

| Token | Value | Use |
|---|---|---|
| FlyoutBg | `#1B1D24` | Flyout surface (use acrylic on WinUI) |
| FlyoutStroke | `#FFFFFF1A` | 1px border |
| Footer | `#15171D` | Footer strip |
| TileOff | `#272A33` | Off-state tile |
| TileOn | `#00E5FF` | On-state tile fill |
| TileOnText | `#00141A` | Text on on-state tile |
| Accent2 | `#B26BFF` | Slider thumb ring, secondary highlight |
| Text | `#E8EAF0` | Primary text |
| TextMuted | `#8A8F9C` | Captions, values |
| Shadow | `#00000066` | Drop shadow colour |

**Components:** borderless topmost window, active-game row, 6 toggle tiles (`ToggleButton` with a custom template), 2 sliders with value labels, monitor `ComboBox`, "Open app" hyperlink button, settings icon button. Tray icon via H.NotifyIcon (`TaskbarIcon`).

**Behaviour:** opens on left click of the tray icon, closes on `Deactivated` and on Esc, remembers nothing about position (always re-anchors to `SystemParameters.WorkArea`), no taskbar entry, focus goes to the first toggle so keyboard users can Tab through.

Not run — check before use.
```xml
<Window x:Class="ClipRecorder.TrayFlyout"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        ShowInTaskbar="False" Topmost="True" ResizeMode="NoResize"
        SizeToContent="Height" Width="384"
        Deactivated="OnDeactivated" KeyDown="OnKeyDown">
  <Window.Resources>
    <SolidColorBrush x:Key="FlyoutBg" Color="#1B1D24"/>
    <SolidColorBrush x:Key="FlyoutStroke" Color="#1AFFFFFF"/>
    <SolidColorBrush x:Key="Footer" Color="#15171D"/>
    <SolidColorBrush x:Key="TileOff" Color="#272A33"/>
    <SolidColorBrush x:Key="TileOn" Color="#00E5FF"/>
    <SolidColorBrush x:Key="TileOnText" Color="#00141A"/>
    <SolidColorBrush x:Key="Text" Color="#E8EAF0"/>
    <SolidColorBrush x:Key="TextMuted" Color="#8A8F9C"/>

    <Style x:Key="Tile" TargetType="ToggleButton">
      <Setter Property="Height" Value="48"/>
      <Setter Property="Margin" Value="4"/>
      <Setter Property="Foreground" Value="{StaticResource Text}"/>
      <Setter Property="Background" Value="{StaticResource TileOff}"/>
      <Setter Property="FontSize" Value="12"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="ToggleButton">
            <Border x:Name="Bd" Background="{TemplateBinding Background}" CornerRadius="4">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsChecked" Value="True">
                <Setter TargetName="Bd" Property="Background" Value="{StaticResource TileOn}"/>
                <Setter Property="Foreground" Value="{StaticResource TileOnText}"/>
              </Trigger>
              <Trigger Property="IsKeyboardFocused" Value="True">
                <Setter TargetName="Bd" Property="BorderBrush" Value="{StaticResource Text}"/>
                <Setter TargetName="Bd" Property="BorderThickness" Value="2"/>
              </Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>

  <!-- 12px transparent margin leaves room for the shadow -->
  <Border Margin="12" CornerRadius="8" Background="{StaticResource FlyoutBg}"
          BorderBrush="{StaticResource FlyoutStroke}" BorderThickness="1">
    <Border.Effect>
      <DropShadowEffect BlurRadius="16" ShadowDepth="8" Direction="270" Opacity="0.4" Color="Black"/>
    </Border.Effect>
    <StackPanel>
      <!-- Active game -->
      <Grid Margin="16,12" Height="56">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="44"/>
          <ColumnDefinition Width="*"/>
          <ColumnDefinition Width="Auto"/>
        </Grid.ColumnDefinitions>
        <Image Source="{Binding ActiveGame.Icon}" Width="32" Height="32" HorizontalAlignment="Left"/>
        <StackPanel Grid.Column="1" VerticalAlignment="Center">
          <TextBlock Text="{Binding ActiveGame.Name}" FontSize="14" FontWeight="SemiBold" Foreground="{StaticResource Text}"/>
          <TextBlock Text="Replay buffer on" FontSize="12" Foreground="{StaticResource TextMuted}"/>
        </StackPanel>
        <CheckBox Grid.Column="2" IsChecked="{Binding ActiveGame.ReplayEnabled}"
                  VerticalAlignment="Center" AutomationProperties.Name="Replay buffer enabled"/>
      </Grid>

      <!-- Toggle tiles -->
      <UniformGrid Columns="3" Margin="12,0">
        <ToggleButton Style="{StaticResource Tile}" Content="Auto-clip"  IsChecked="{Binding AutoClip}"/>
        <ToggleButton Style="{StaticResource Tile}" Content="Overlay"    IsChecked="{Binding OverlayOn}"/>
        <ToggleButton Style="{StaticResource Tile}" Content="Mic"        IsChecked="{Binding MicOn}"/>
        <ToggleButton Style="{StaticResource Tile}" Content="Cursor"     IsChecked="{Binding CursorOn}"/>
        <ToggleButton Style="{StaticResource Tile}" Content="Webcam"     IsChecked="{Binding WebcamOn}"/>
        <ToggleButton Style="{StaticResource Tile}" Content="Pause"      IsChecked="{Binding Paused}"/>
      </UniformGrid>

      <!-- Sliders -->
      <Grid Margin="16,12,16,4" Height="44">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="88"/><ColumnDefinition Width="*"/><ColumnDefinition Width="44"/>
        </Grid.ColumnDefinitions>
        <TextBlock Text="Game" VerticalAlignment="Center" Foreground="{StaticResource Text}"/>
        <Slider Grid.Column="1" Minimum="0" Maximum="100" Value="{Binding GameVolume}"
                VerticalAlignment="Center" IsSnapToTickEnabled="True" TickFrequency="1"
                AutomationProperties.Name="Game volume"/>
        <TextBlock Grid.Column="2" Text="{Binding GameVolume, StringFormat={}{0}%}" TextAlignment="Right"
                   VerticalAlignment="Center" Foreground="{StaticResource TextMuted}"
                   Typography.NumeralAlignment="Tabular"/>
      </Grid>
      <Grid Margin="16,0,16,12" Height="44">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="88"/><ColumnDefinition Width="*"/><ColumnDefinition Width="44"/>
        </Grid.ColumnDefinitions>
        <TextBlock Text="Mic" VerticalAlignment="Center" Foreground="{StaticResource Text}"/>
        <Slider Grid.Column="1" Minimum="0" Maximum="100" Value="{Binding MicVolume}"
                VerticalAlignment="Center" AutomationProperties.Name="Mic volume"/>
        <TextBlock Grid.Column="2" Text="{Binding MicVolume, StringFormat={}{0}%}" TextAlignment="Right"
                   VerticalAlignment="Center" Foreground="{StaticResource TextMuted}"
                   Typography.NumeralAlignment="Tabular"/>
      </Grid>

      <!-- Footer -->
      <Border Background="{StaticResource Footer}" CornerRadius="0,0,8,8" Height="48">
        <DockPanel Margin="16,0" LastChildFill="False">
          <ComboBox DockPanel.Dock="Left" Width="160" VerticalAlignment="Center"
                    ItemsSource="{Binding Monitors}" SelectedItem="{Binding SelectedMonitor}"
                    AutomationProperties.Name="Capture monitor"/>
          <Button DockPanel.Dock="Right" Content="&#xE713;" FontFamily="Segoe Fluent Icons"
                  Width="32" Height="32" Background="Transparent" BorderThickness="0"
                  Foreground="{StaticResource Text}" AutomationProperties.Name="Settings"
                  Command="{Binding OpenSettingsCommand}"/>
          <Button DockPanel.Dock="Right" Content="Open app" Background="Transparent" BorderThickness="0"
                  Foreground="{StaticResource TileOn}" Margin="0,0,8,0" VerticalAlignment="Center"
                  Command="{Binding OpenAppCommand}"/>
        </DockPanel>
      </Border>
    </StackPanel>
  </Border>
</Window>
```

Not run — check before use.
```csharp
// Anchor above the taskbar, bottom-right of the work area (taskbar at the bottom).
private void ShowFlyout()
{
    var wa = SystemParameters.WorkArea;   // DIPs, excludes the taskbar
    Show();                               // ActualHeight is known after first layout
    UpdateLayout();
    Left = wa.Right - ActualWidth;        // the 12px Border margin gives the visual gap
    Top  = wa.Bottom - ActualHeight;
    Activate();
}
private void OnDeactivated(object? sender, EventArgs e) => Hide();
private void OnKeyDown(object sender, KeyEventArgs e) { if (e.Key == Key.Escape) Hide(); }
```

**Adapting it:** on WinUI 3 swap the solid `FlyoutBg` for `DesktopAcrylicBackdrop`; for taskbars on the top or sides, read the taskbar edge with `SHAppBarMessage(ABM_GETTASKBARPOS)` and anchor to that edge. Replace the `CheckBox` with a styled toggle switch from WPF UI (`ui:ToggleSwitch`) if the app already uses that library.

## Pitfalls
- **Fighting the OS look.** A custom-chrome WPF app with Win7-style buttons looks cheap next to Settings. Fix: use WPF UI / WinUI 3 Fluent styles, 8px radius, Segoe UI Variable.
- **Neon everywhere.** Gaming apps that colour every border green lose the "on" signal. Fix: neon only for active/primary states.
- **Tray flyouts that act like windows.** Title bars, resize handles and taskbar entries feel wrong. Fix: borderless, no taskbar button, hide on deactivate, anchor to the tray corner.
- **Overlays that take focus or inject.** Stealing focus breaks games; injection can trigger anti-cheat. Fix: click-through topmost window, hotkey to interact. See [[Anti-Cheat Compatibility Checklist]].
- **Copying brand colours.** Using NVIDIA green or Razer green makes your app look like an official tool. Fix: pick your own neon (for example `#00E5FF` cyan or `#B26BFF` violet) and keep the layout pattern.
- **Hard-coded dark mode only.** Windows users switch themes. Fix: theme resources for both, follow `ThemeMode="System"`.

## FAQ
**WPF UI library or the built-in .NET 9 Fluent theme?**
WPF UI (lepoco/wpfui) gives `FluentWindow`, `NavigationView`, cards and Mica today and has more controls. The built-in `ThemeMode` Fluent theme needs no package but restyles only the standard controls; pick it for small tools, WPF UI for full apps.

**What corner radius should a Windows 11 app use?**
8px for windows, flyouts, dialogs and cards; 4px for buttons, inputs, list items, sliders and tooltips; 0 where straight edges meet or the window is maximised. WinUI exposes these as `OverlayCornerRadius` and `ControlCornerRadius`.

**How wide should a tray flyout be?**
320–400px; Quick Settings is about 360px. Keep it to 3–6 controls and put everything else behind "Open app".

**Why does my hex colour look wrong in XAML?**
XAML hex with alpha is ARGB (`#1AFFFFFF` = white at about 10%), while CSS 8-digit hex is RGBA (`#FFFFFF1A`). Convert when copying tokens between web and Windows.

**Can I make my overlay look like the NVIDIA or Steam overlay?**
Copy the pattern (corner stat block, pinnable translucent widgets, hotkey to interact) but use your own colours, and never inject into the game process. Use a topmost click-through window as in [[Overlays, FPS Counters and Anti-Cheat Safety]].

**Which reference suits a list/detail main window (notes, accounts, inventory)?**
1Password 8's 3-pane layout (220 / 320 / flex) with Quick Access as a command palette; Bitwarden for a plain, trustworthy first release. Blueprint 9 (list → detail) in [[Screen Blueprints - Common App and Web Screens]] has the full spec.

**How do I add a command palette to a WPF app?**
Borderless centred `Window` about 640–750px wide, global hotkey via `RegisterHotKey`, a search `TextBox` that filters a virtualised `ListBox`, and a footer showing the selected item's shortcut. Behaviour rules are in [[UI Component Behaviour Specs - Navigation, Overlays and Data]] (command palette).

**Mica or acrylic?**
Mica for the main window (long-lived, tinted by the wallpaper), acrylic for transient surfaces such as flyouts and menus. Both fall back to a solid colour when transparency effects are off or the device is in battery saver.

## Unverified / changes fast
- All app layouts are described from memory of public versions up to 2026; apps redesign often (Discord theme refresh 2025, NVIDIA App updates, Arc moved to maintenance). Check the live app before matching pixels.
- Hex values marked "est." are approximations. Brand colours (`#76B900`, `#44D62C`, `#5865F2`, `#5E6AD2`, `#175DDC`, `#FF6363`, `#66C0F4`, `#107C10`) are the commonly published brand values, not checked on 2026-11-27.
- Web search budget was used up during this rewrite, so no new sources were fetched for this note beyond Microsoft Learn.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprint 14 (tray flyout), 1 (settings with search), 4 (licence activation) and 9 (list → detail).
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — command palette, popover, toast and tree view behaviour.
- [[UI Component Behaviour Specs - Inputs and Selection]] — switch, slider and hotkey recorder rules used in tray panels and settings.
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — tray popup and small overlay widget layouts.
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — WinUI 3 and WPF theme dictionaries to drop these palettes into.
- Windows 11 geometry and corner radius: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry (checked 2026-11-28).
- Fluent 2 design system: https://fluent2.microsoft.design/ (checked 2026-11-28).
- WPF UI library docs: https://wpfui.lepo.co/ (checked 2026-11-28).

## Sources
- https://learn.microsoft.com/en-us/windows/apps/design/style/color — Windows colour principles: accent used sparingly, light/dark themes, darker = less important surface (checked 2026-11)
- https://fluent2.microsoft.design/ — Fluent 2 design system (not re-checked)
- https://github.com/microsoft/PowerToys — PowerToys source and UI (not re-checked)
- https://github.com/lepoco/wpfui — WPF UI Fluent controls (not re-checked)
- Public app knowledge: Raycast, Linear, Arc, Discord, Steam, NVIDIA App, Razer Synapse, Xbox Game Bar, RTSS, 1Password, Bitwarden.

## Related
- [[UI References MOC]] · [[Dashboard and Settings Screen References]] · [[Web and SaaS UI References]]
- [[Modern Windows Look and Fluent Design]] · [[Platform Design Languages]] · [[Design Systems and Tokens]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[Per-Game Profile Data Model and UI]] · [[Template - WPF Tray Utility]]
- [[Gaming Utility Teardowns]] · [[Password Manager Teardowns]]
- [[Game Launcher, Library and Mod Manager UI References]] — launcher, library and mod manager images with specs
