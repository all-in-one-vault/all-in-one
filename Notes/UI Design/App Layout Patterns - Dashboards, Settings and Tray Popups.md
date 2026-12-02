---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, layout, dashboard, settings, tray, desktop]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "Wireframes and exact sizes for the most common app screens: app shell with nav pane, data-heavy dashboards (KPI row, charts, tables), Windows 11-style settings pages, tray popups/flyouts, master-detail lists and small overlay widgets, with CSS Grid and WPF code."
use-when: ["laying out the main window of a desktop utility or web app", "building a dashboard full of numbers, charts and tables", "designing a settings page", "building a tray icon popup like the Windows quick settings flyout", "deciding sizes for nav panes, title bars and cards"]
stack: [css, tailwind, wpf, winui, xaml, csharp]
level: intermediate
verified: 2026-11-27
---

# App Layout Patterns: Dashboards, Settings and Tray Popups

Whole-screen recipes with sizes an AI can build straight away. Component details live in [[Component State Matrix]]; colours and spacing in [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]. Game HUD layouts are in [[Game UI Types and HUD Design]].

> [!summary] TL;DR
> - **App shell:** title bar 32 px (48 px with tabs/search), nav pane **48 px compact / 280–320 px open**, content max width 1000–1200 px for forms, full width for data.
> - **Dashboard:** filters bar → **KPI row (3–5 tiles)** → 1–2 primary charts → detail table. Most important number top-left. Tabular numerals, right-aligned numbers, 40 px rows.
> - **Settings:** one column, max ~1000 px, grouped cards (title + description left, control right), changes apply instantly, search at top for > 20 settings.
> - **Tray popup:** 320–380 px wide, ≤ ~600 px tall, anchored to the tray corner above the taskbar, acrylic/opaque surface, 8 px radius, opens in 167–250 ms, closes on focus loss or Esc.
> - **Every layout** needs empty, loading and error versions and must survive 200 % text and 100–200 % display scaling.

## Use this note when
- You are about to build the main window, a dashboard, a settings page or a tray flyout.
- You need concrete widths, heights and grid rules.
- Read instead: [[Mobile Layout and Navigation]] for phone layouts, [[Tray Utilities and Background Helpers Build Guide]] and [[Tray Startup Single Instance and Hotkeys]] for the tray plumbing, [[Template - WPF Tray Utility]] for a starter project.

## 1. App shell (desktop and web apps)

```
┌──────────────────────────────────────────────────────────────┐
│ ◧ App name            [ Search… Ctrl+K ]          ─  ☐  ✕    │ title bar 32 px (48 with search/tabs)
├────────┬─────────────────────────────────────────────────────┤
│ ☰      │ Page title (28/36 Semibold)          [Secondary][Primary]
│ ⌂ Home │ ─────────────────────────────────────────────────── │
│ ▦ Items│                                                     │
│ ◐ View │   content (padding 24–32 px; max-width per type)    │
│ ⚙ Sett │                                                     │
│        │                                                     │
│ ? Help │                                                     │
└────────┴─────────────────────────────────────────────────────┘
 nav 48 compact / 280–320 open
```

| Element | Size | Notes |
|---|---|---|
| Custom title bar | 32 px (standard), 48 px (tall, with search box or tabs) | Keep caption buttons system-drawn; drag region on empty space |
| Nav pane (WinUI NavigationView) | Compact 48 px, open default 320 px (`OpenPaneLength`), items ~40 px tall | Auto switches: minimal < 641 px, compact 641–1007 px, expanded ≥ 1008 px (WinUI defaults, **unverified** exact thresholds) |
| Web sidebar | 240–280 px open, 64–72 px collapsed | Collapsed shows icons + tooltips |
| Top app bar (web) | 56–64 px | Search, account, notifications |
| Content padding | 24 px (≤ 1024 px wide), 32–40 px wider | Same left edge for title and content |
| Content max width | Forms/settings ≈ 1000 px; reading 65–75ch; data/dashboards fluid | Centre or left-align consistently |
| Page header | Title + optional subtitle + actions right-aligned, 24–32 px below | One primary action |
| Minimum window | ~ 500×400 px for utilities; define `MinWidth`/`MinHeight` | Test snap layouts (half and quarter screen) |

Rules:
- **Navigation = places, toolbar = actions.** Five to seven top-level nav items; Settings and Help pinned at the bottom of the pane (Windows convention).
- Selected nav item: filled icon + 3 px accent pill on the leading edge + `text` colour label.
- Global search with **Ctrl+K** (web) or Ctrl+F / Ctrl+E; command palette for power users ([[Raycast and PowerToys Command Palette Extensions]] shows the pattern).
- Status bar (optional, 24–28 px) for connection, sync, device detected, version.

## 2. Data-heavy dashboard

```
┌────────────────────────────────────────────────────────────────┐
│ Overview            [Last 7 days ▾] [All projects ▾] [Export]   │ header + filters (sticky)
├───────────┬───────────┬───────────┬───────────┬────────────────┤
│ Focus time│ Sessions  │ Streak    │ Tasks done│                │ KPI row: 3–5 tiles, 96–120 px tall
│ 14.2 h ▲8%│ 37 ▼ 2%   │ 9 days    │ 52        │                │
├───────────┴───────────┴───────────┴───────────┤  Side panel    │
│ Primary chart (time series)  280–360 px tall  │  (alerts,      │
│                                               │   top items)   │
├───────────────────────────────────────────────┤  320–360 px    │
│ Table: sortable, sticky header, 40 px rows    │                │
└───────────────────────────────────────────────┴────────────────┘
```

### Hierarchy and grid
- **Reading order:** most important KPI top-left, then left-to-right, top-to-bottom (F-pattern). One focal chart, not six equal ones.
- **12-column grid**, 16–24 px gutters. KPI tiles span 3 columns each (4 per row) on ≥ 1280 px, 6 columns (2 per row) on tablets, 12 (stacked) on phones.
- **Bento variant:** mixed-size cards (2×2 hero, 1×1 stats). Define the collapse order per breakpoint explicitly; bento grids collapse badly by default (see [[UI Trends 2025-2026]]).
- Dense mode toggle (comfortable 40 px rows / compact 32 px) for power users.

### KPI tile spec

| Part | Spec |
|---|---|
| Label | 12–14 px, `text-muted`, sentence case ("Focus time") |
| Value | 28–36 px, 600–700 weight, **tabular numerals**, unit smaller (`14.2 h`) |
| Delta | 12–14 px, arrow icon **and** sign (`▲ 8 %`), green/red + icon (not colour alone); say the comparison period ("vs last week") |
| Sparkline | 24–32 px tall, no axes, last point dotted |
| Padding | 16–20 px; tile min width ~200 px |
| States | loading skeleton, "—" for no data (not 0), error icon with tooltip |

### Charts
- Pick by question: trend → line; compare categories → horizontal bar; part of whole (≤ 5 parts) → stacked bar or donut; distribution → histogram; correlation → scatter. Avoid 3D and pie with > 5 slices.
- ≤ 5–7 series per chart; label lines directly instead of a far-away legend when possible.
- Gridlines faint (1.2–1.5:1), axis labels `text-muted` 12 px, data lines 2 px, colours from a categorical palette checked against the background (≥ 3:1 for meaningful lines, WCAG 1.4.11).
- Tooltips on hover **and** keyboard focus; provide a "view as table" option for accessibility.
- Full chart palettes (light/dark hex values), gauges and library code: [[Data Visualisation and Chart Design]].
- **Real-time data:** update at most 1–2× per second for human-read numbers; briefly highlight changed values (background flash 300–600 ms) rather than animating every tick; pause updates while the user hovers a tooltip.

### Tables

| Rule | Spec |
|---|---|
| Row height | 40 px default, 32 px compact, 48–56 px touch |
| Cell padding | 12–16 px horizontal |
| Header | Sticky, 12–14 px 600 weight, sort arrow on sorted column only, `aria-sort` |
| Alignment | Text left, **numbers right**, tabular numerals, same decimals per column |
| Zebra stripes | Optional; use hover highlight instead on dense tables |
| Selection | Checkbox column 40 px; bulk action bar appears above table |
| Row actions | Visible on hover **and** focus; overflow (…) menu always available |
| Empty | "No sessions yet" + action, inside the table area |
| Pagination | 25/50/100 per page or virtualised scrolling for > 200 rows |
| Truncation | Ellipsis + full value in tooltip; never truncate numbers |

## 3. Settings page (Windows 11 style, works on web too)

```
Settings
[ 🔍 Find a setting ]

Sound                                     ← group header 14/20 Semibold, 24–32 px above
┌───────────────────────────────────────────────────────────┐
│ ◐  Default volume                           [====●---] 72%│  card: icon 20 px, title 14 px,
│    Used when no app rule matches                          │  description 12 px muted, control right
├───────────────────────────────────────────────────────────┤  gap between cards ≈ 4 px
│ ⟳  Restore device on exit                         [ On ●] │
├───────────────────────────────────────────────────────────┤
│ ▸  Per-device settings                               ˅    │  expander for sub-settings
└───────────────────────────────────────────────────────────┘
Startup
┌───────────────────────────────────────────────────────────┐
│ ⏻  Start with Windows                             [ On ●] │
└───────────────────────────────────────────────────────────┘
About · Version 1.4.2 · Check for updates
```

| Element | Spec |
|---|---|
| Container | Single column, max width ~1000 px, left-aligned, 24–40 px page padding |
| Group header | 14/20 Semibold (Windows "Body Strong"), 24–32 px above, 8 px below |
| Card | Min height ~64–70 px, padding 16 px horizontal, radius 4–8 px, `CardBackgroundFillColorDefaultBrush` + 1 px card stroke (Windows) |
| Card spacing | ~4 px between cards in a group (Windows Settings look; **unverified exact**) |
| Card content | Leading icon 20 px · title 14 px · description 12 px muted (1–2 lines) · control trailing |
| Expander | Chevron trailing; nested items indented under the header |
| Controls | Toggle for on/off, ComboBox for 3–7 options, slider + number for ranges, button for actions ("Reset") |
| Search | At top when > 20 settings; matches titles, descriptions and synonyms |
| Navigation | Left nav categories when > 2–3 screens of settings (General, Devices, Hotkeys, Rules, Updates, About) |

Rules:
- **Apply immediately**; no global Save button for toggles. Use explicit Save/Cancel only for forms with validation (accounts, network).
- **Show the default** and offer "Reset to defaults" per group plus a global reset with confirmation.
- Settings that need restart or admin say so inline ("Requires restart" link/button).
- Group by user goal, not by implementation ("When an app starts", not "Process watcher").
- Windows Community Toolkit's `SettingsCard` / `SettingsExpander` (WinUI) and WPF-UI's `CardControl` / `CardExpander` give this look for free (see [[Modern Windows Look and Fluent Design]]).
- Save settings to disk on change (debounced 300–500 ms) and survive crashes — see [[Notifications Settings Logging and System Integration]].

## 4. Tray popup / flyout

```
                                   ┌────────────────────────────┐
                                   │ Audio Switch    ● Active   │ header 48 px: name + status
                                   ├────────────────────────────┤
                                   │ Output: Headphones     ▾   │
                                   │ Volume    [=======●--] 72% │ main control, 44 px rows
                                   │ ┌──────┐┌──────┐┌──────┐   │ quick toggles 3 per row,
                                   │ │ Mute ││ Mic  ││ Auto │   │ ~96×64 px tiles
                                   │ └──────┘└──────┘└──────┘   │
                                   ├────────────────────────────┤
                                   │ Open app            ⚙      │ footer 44–48 px
                                   └────────────────────────────┘
                     taskbar ─────────────────────────────── ^ ⌨ 🔊 12:04
```

| Rule | Spec |
|---|---|
| Size | 320–380 px wide; height fits content, ≤ ~600 px (scroll inside if more) |
| Position | Near the notification area: bottom-right above a bottom taskbar, 12 px gap; **handle top/left/right taskbars and the monitor the tray is on** (use the work area of that monitor) |
| Surface | Acrylic or opaque `surface-3`, 8 px radius, 1 px stroke, flyout shadow (`shadow28`-class) |
| Open | Slide up 8–16 px + fade, 167–250 ms, `cubic-bezier(0, 0, 0, 1)`; close faster (≈ 167 ms) with fade |
| Dismiss | Click outside / focus loss, Esc, clicking the tray icon again |
| Keyboard | Focus lands on the first control; Tab cycles inside; Esc closes and returns focus |
| Content | 1 status line, 1 main control, ≤ 6 quick actions, footer with "Open app" and settings |
| Right-click menu | Native context menu: 3–7 items, toggles with check marks, **Exit last**, separator above it |
| DPI | Size in effective pixels; re-layout when moving between 100 % and 150 % monitors |
| Topmost | Topmost while open, not in taskbar/Alt-Tab (`ShowInTaskbar=False`, tool window style) |

Left-click opens the flyout, right-click opens the context menu, double-click opens the main window (common Windows convention). Plumbing is in [[Tray Utilities and Background Helpers Build Guide]].

## 5. Master-detail (projects, contacts, library items)

- List pane 280–400 px (resizable, remember width), detail pane fills the rest; below ~720 px window width, switch to list → push detail with back button.
- List rows: 48–64 px with icon/avatar 32–40 px, title, one-line secondary text, trailing status.
- Detail header: big icon, name (20–28 px), primary action (e.g. "Open", "Send invoice"), then sections as cards.
- Unsaved edits: inline "Unsaved changes · Save · Discard" bar; warn on navigation away.
- Empty detail: "Select an item" with a hint, or auto-select the first item.
- See [[Screen Blueprints - Common App and Web Screens]] for a list-detail blueprint.

## 6. Small overlay widget (FPS, status, timers)

- Corner-anchored (user picks corner), 8–16 px from edges and inside safe areas; default **top-left or top-right**, away from game HUD hot spots (minimap, kill feed) — let users move it.
- Text 14–18 px (scale with monitor), monospace or tabular numerals, 1–2 px dark outline or 60–80 % black plate.
- Opacity slider (40–100 %), click-through by default, hotkey toggle.
- Update ≤ 2×/s for readable numbers.
- Details: [[Overlays, Widgets and Desktop Skins Build Guide]] and [[Overlays, FPS Counters and Anti-Cheat Safety]].

## Decision guide

| If the app… | Use |
|---|---|
| Is a tray utility with 1–3 controls | Tray flyout + small settings window; no full dashboard |
| Has 3–7 areas | Nav pane shell |
| Shows many records | Master-detail or table with filters |
| Is about monitoring numbers | Dashboard: filters → KPIs → chart → table |
| Has > 20 settings | Settings with search and left categories |
| Runs over a game | Overlay widget, minimal, click-through |
| Needs to work on phones too | Bottom nav on compact widths (see [[Mobile Layout and Navigation]]) |

## Code

Not run — check before use.
```css
/* Dashboard grid: KPI row + main + side panel, collapses at 1024 and 640 px */
.dash { display: grid; gap: 24px; padding: 24px;
        grid-template-columns: repeat(12, minmax(0, 1fr)); }
.dash > .filters { grid-column: 1 / -1; position: sticky; top: 0; z-index: 100;
                   background: var(--color-bg); padding-block: 8px; }
.kpi   { grid-column: span 3; min-height: 104px; padding: 16px 20px;
         background: var(--color-surface); border-radius: 12px; border: 1px solid var(--color-border); } /* flat: no shadow on in-page cards */
.kpi .value { font: 600 2rem/2.5rem var(--font-sans); font-variant-numeric: tabular-nums; }
.main  { grid-column: span 9; }
.side  { grid-column: span 3; }
@media (max-width: 1024px) { .kpi { grid-column: span 6; } .main, .side { grid-column: 1 / -1; } }
@media (max-width: 640px)  { .dash { padding: 16px; gap: 16px; } .kpi { grid-column: 1 / -1; } }
table.data td.num, table.data th.num { text-align: right; font-variant-numeric: tabular-nums; }
table.data tr { height: 40px; }
table.data thead th { position: sticky; top: 0; background: var(--color-surface); }
```

Not run — check before use.
```csharp
// WPF: position a tray flyout window next to the notification area on the monitor under the cursor.
// Uses System.Windows.Forms.Screen for the work area (add <UseWindowsForms>true</UseWindowsForms>).
using System.Windows;
using System.Windows.Media;
using Forms = System.Windows.Forms;

public static class FlyoutPlacement
{
    public static void PlaceNearTray(Window flyout, double gap = 12)
    {
        var cursor = Forms.Cursor.Position;                          // physical pixels
        var screen = Forms.Screen.FromPoint(cursor);
        var work = screen.WorkingArea;                               // excludes the taskbar
        var full = screen.Bounds;

        // Convert physical pixels to WPF device-independent units for this monitor
        var source = PresentationSource.FromVisual(Application.Current.MainWindow);
        Matrix m = source?.CompositionTarget?.TransformFromDevice ?? Matrix.Identity;
        Point tl = m.Transform(new Point(work.Left, work.Top));
        Point br = m.Transform(new Point(work.Right, work.Bottom));

        flyout.UpdateLayout();
        double w = flyout.ActualWidth > 0 ? flyout.ActualWidth : flyout.Width;
        double h = flyout.ActualHeight > 0 ? flyout.ActualHeight : flyout.Height;

        bool taskbarBottom = work.Bottom < full.Bottom;
        bool taskbarTop    = work.Top > full.Top;
        bool taskbarLeft   = work.Left > full.Left;

        flyout.Left = taskbarLeft ? tl.X + gap : br.X - w - gap;
        flyout.Top  = taskbarTop  ? tl.Y + gap : br.Y - h - gap;
        if (!taskbarBottom && !taskbarTop && !taskbarLeft) flyout.Top = br.Y - h - gap; // right taskbar
    }
}
// Flyout window: WindowStyle=None, ResizeMode=NoResize, ShowInTaskbar=False, Topmost=True,
// SizeToContent=Height, Width=360; close it in the Deactivated event and on Esc.
```
The DPI transform above uses the main window's monitor; for mixed-DPI setups use per-monitor DPI (`VisualTreeHelper.GetDpi` on the flyout after it is shown, or `GetDpiForMonitor`) — **check on a 100 % + 150 % two-monitor setup**.

## Worked example

**Audio switcher tray tool: main window "Home" page + tray flyout, as one coherent layout (WPF, .NET 9, dark galaxy-neon tokens).**

### Main window — 1100 × 720 (min 860 × 560)

```
┌ title bar 32 px: icon 16 · "Audio Switch" 12 px #B4B7BE ·········· ─ ☐ ✕ ┐
├ nav 280 ┬──────────────────────────────────────────────────────────────┤
│ ⌂ Home  │ Home                                  [Scan devices] [Apply]│ header 28/36 Semibold, 32 px padding
│ ▦ Rules │ ┌ Now playing ────────────────────────┐ ┌ Device ──────────┐ │ row 1: hero card span 8 / side span 4
│ ◐ Devs. │ │ Spotify · rule "Headphones"         │ │ USB Headset      │ │
│ ⌨ Keys  │ │ Volume 65 %     [=======●-----]     │ │ 48 kHz · Stereo  │ │ hero value 40 px
│         │ │ ● On (lime)  Restore on exit  ✓     │ │ Default · comms… │ │
│         │ └─────────────────────────────────────┘ └──────────────────┘ │
│         │ Recent apps                                     See all ›    │ group header 14/20 Semibold
│         │ ┌ list: 5 rows × 48 px ───────────────────────────────────┐  │
│ ⚙ Sett. │ └──────────────────────────────────────────────────────────┘  │
└─────────┴──────────────────────────────────────────────────────────────┘
```

| Element | Token / value |
|---|---|
| Window bg | Mica; fallback `#0A0D13` |
| Nav pane | 280 px open, 48 px compact under 1008 px window width; item 40 px; selected = 3 × 16 px cyan `#03EDF7` pill + filled icon |
| Content padding | 32 px; column gap 24 px; 12-col grid, hero spans 8, device card spans 4 (stacked under 1024 px) |
| Cards | `#0F1217`, radius 8, 1 px `rgb(255 255 255 / 0.08)`, padding 24 |
| Hero value | 40 px Semibold `#FAFAFB`, tabular figures; label 14 px `#B4B7BE` |
| Slider | Width = card − 48; live apply throttled to 30 Hz, commit on release |
| On toggle | lime `#8CF834` on-state, label "On" (text, not colour alone) |
| Recent apps rows | 48 px, 32 px icon radius 6, title 14 px, last used 12 px `#9498A0`, trailing value "72 %" right-aligned tabular |
| Primary action | "Apply" accent button in the header (1 per page); "Scan devices" secondary |
| States | No device: InfoBar warning `#FF8A3F` "No output device found" + "Learn more"; no rules: empty state in the list area with "Add rule" |

### Tray flyout — 360 px wide, height to content (≈ 420 px)

| Row | Height | Content |
|---|---|---|
| Header | 48 | "Audio Switch" 14 Semibold + status chip "Active" (lime dot + text) |
| Device picker | 44 | ComboBox "Headphones — USB Headset" |
| Slider | 56 | Label + value "65 %" right + slider |
| Quick tiles | 2 × 64 + 8 gap | 3 per row, 104 × 64: Mute · Mic · Auto · Speakers · Night · Spatial; on-tile = `#13225C`-style tonal fill or cyan border + filled icon |
| Footer | 48 | "Open app" link left, settings gear right (32 × 32 hit) |

Padding 16, row gaps 8, radius 8, Acrylic (opaque `#1C1F25` fallback), opens 200 ms rise 12 px `cubic-bezier(0,0,0,1)`, closes 167 ms fade. Keyboard: focus lands on the slider (the main control), arrows ±1, PageUp/Down ±10; Esc closes and focus returns to the taskbar.

Not run — check before use.
```xml
<!-- TrayFlyout.xaml (WPF) — layout skeleton using the kit's DynamicResource brushes -->
<Window x:Class="AudioSwitch.TrayFlyout" WindowStyle="None" ResizeMode="NoResize" AllowsTransparency="True"
        Background="Transparent" ShowInTaskbar="False" Topmost="True" Width="360" SizeToContent="Height">
  <Border Background="{DynamicResource Surface3Brush}" CornerRadius="8" BorderThickness="1"
          BorderBrush="{DynamicResource BorderBrush}" Padding="16">
    <StackPanel>
      <DockPanel Height="48">
        <TextBlock Text="Audio Switch" FontSize="14" FontWeight="SemiBold" VerticalAlignment="Center"
                   Foreground="{DynamicResource TextBrush}"/>
        <TextBlock Text="● Active" DockPanel.Dock="Right" HorizontalAlignment="Right" VerticalAlignment="Center"
                   Foreground="#8CF834" FontSize="12"/>
      </DockPanel>
      <ComboBox Height="36" Margin="0,4,0,8" AutomationProperties.Name="Output device"/>
      <DockPanel Margin="0,0,0,4">
        <TextBlock Text="Volume" Foreground="{DynamicResource TextMutedBrush}"/>
        <TextBlock x:Name="ValueText" Text="65 %" HorizontalAlignment="Right" Foreground="{DynamicResource TextBrush}"/>
      </DockPanel>
      <Slider x:Name="Vol" Minimum="0" Maximum="100" Value="65" SmallChange="1" LargeChange="10"
              AutomationProperties.Name="Volume"/>
      <UniformGrid Columns="3" Margin="0,12,0,0">
        <!-- 6 ToggleButtons, each 104 x 64 with Margin 4 -->
      </UniformGrid>
      <DockPanel Height="48" Margin="0,8,0,0">
        <Button Content="Open app" Style="{DynamicResource LinkButtonStyle}"/>
        <Button Content="&#xE713;" FontFamily="Segoe Fluent Icons" Width="32" Height="32"
                HorizontalAlignment="Right" AutomationProperties.Name="Settings"/>
      </DockPanel>
    </StackPanel>
  </Border>
</Window>
```
(`LinkButtonStyle` is your own style; the "● Active" text dot is fine as decoration because the word "Active" carries the meaning.)

## What great looks like (layout acceptance)

- [ ] **Shell sizes from the tables** (title bar 32/48, nav 48/280–320 Windows or 220–260 web, top bar 48–56) and one left edge shared by page title and content.
- [ ] **Content width capped by type:** prose ≈ 65ch, settings 640–1000 px, forms 400–520 px, data fluid.
- [ ] **Hierarchy readable in 2 s:** one page title, one primary action top-right, one focal element; section gaps ≥ 2× in-card gaps.
- [ ] **Flat by default:** cards with 1 px borders or a tone step; shadows only on floating layers (menus, popovers, dialogs, flyouts) — per [[What Makes a UI Feel Sleek - Patterns and Recipes]].
- [ ] **Every region has states:** skeleton in the real layout, empty with one action, error with retry, offline.
- [ ] **Resizes cleanly:** minimum window, snapped half/quarter, 1280, 1920 and 2560 px; web at 375, 768, 1024, 1440; nothing overflows horizontally.
- [ ] **Keyboard:** Ctrl/⌘+K palette or search, visible focus, logical tab order across nav → header → content.
- [ ] **Scales:** 200 % text and 100–200 % display scaling without clipping.
- [ ] Compared with a reference in [[Sleek SaaS and Web App UI References]] (web) or [[Sleek Desktop App UI References]] (desktop).

## Sleek web app shell (Tailwind v4 + React)

Matches the shell numbers in [[What Makes a UI Feel Sleek - Patterns and Recipes]]: sidebar 240 px, top bar 48 px, 14 px body, flat bordered surfaces. Not run — check before use.
```tsx
// AppShell.tsx — tokens: bg-canvas, bg-panel, border-line, text-ink, text-muted, bg-accent (see Tailwind @theme)
import { useState } from "react";

export function AppShell({ nav, title, actions, children }: {
  nav: { href: string; label: string; icon: React.ReactNode; current?: boolean }[];
  title: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="grid h-dvh bg-canvas text-ink text-sm"
         style={{ gridTemplateColumns: collapsed ? "56px 1fr" : "240px 1fr" }}>
      <aside className="flex flex-col border-r border-line bg-panel">
        <div className="flex h-12 items-center gap-2 px-3 font-semibold">
          <button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  onClick={() => setCollapsed(c => !c)}
                  className="grid size-8 place-items-center rounded-md hover:bg-black/5 dark:hover:bg-white/5">⟨⟩</button>
          {!collapsed && <span>Acme</span>}
        </div>
        <nav aria-label="Main" className="flex-1 space-y-0.5 px-2 py-2">
          {nav.map(i => (
            <a key={i.href} href={i.href} aria-current={i.current ? "page" : undefined}
               className="flex h-8 items-center gap-2 rounded-md px-2 text-muted hover:bg-black/5 hover:text-ink
                          aria-[current=page]:bg-accent/10 aria-[current=page]:text-ink dark:hover:bg-white/5
                          focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              <span className="size-4 shrink-0" aria-hidden>{i.icon}</span>
              {!collapsed && <span className="truncate">{i.label}</span>}
            </a>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex h-12 items-center justify-between border-b border-line px-6">
          <button className="flex h-8 w-72 items-center justify-between rounded-md border border-line px-2 text-muted">
            Search… <kbd className="text-xs">Ctrl K</kbd>
          </button>
        </header>
        <main className="min-h-0 flex-1 overflow-auto">
          <div className="mx-auto max-w-[1200px] px-6 py-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              <div className="flex gap-2">{actions}</div>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
```
Swap the `max-w-[1200px]` wrapper for `max-w-3xl` (768 px) on settings pages and remove it on full-width tables. Replace `⟨⟩` with your icon set's sidebar icon.

## Windows settings page in WinUI 3 (Community Toolkit SettingsControls)

Not run — check before use (`CommunityToolkit.WinUI.Controls.SettingsControls` package).
```xml
<Page xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      xmlns:tk="using:CommunityToolkit.WinUI.Controls">
  <ScrollViewer>
    <StackPanel MaxWidth="1000" Padding="36,24" Spacing="4" HorizontalAlignment="Stretch">
      <TextBlock Text="Settings" Style="{StaticResource TitleTextBlockStyle}" Margin="0,0,0,16"/>
      <AutoSuggestBox PlaceholderText="Find a setting" QueryIcon="Find" Margin="0,0,0,24" MaxWidth="400" HorizontalAlignment="Left"/>

      <TextBlock Text="Sound" Style="{StaticResource BodyStrongTextBlockStyle}" Margin="0,8,0,8"/>
      <tk:SettingsCard Header="Default volume" Description="Used when no app rule matches">
        <tk:SettingsCard.HeaderIcon><FontIcon Glyph="&#xE767;"/></tk:SettingsCard.HeaderIcon>
        <Slider Width="200" Minimum="0" Maximum="100" Value="72"/>
      </tk:SettingsCard>
      <tk:SettingsExpander Header="Per-device settings" Description="Override volume and format per device">
        <tk:SettingsExpander.HeaderIcon><FontIcon Glyph="&#xE7F5;"/></tk:SettingsExpander.HeaderIcon>
        <tk:SettingsExpander.Items>
          <tk:SettingsCard Header="Headphones"><ToggleSwitch/></tk:SettingsCard>
          <tk:SettingsCard Header="Speakers"><ToggleSwitch/></tk:SettingsCard>
        </tk:SettingsExpander.Items>
      </tk:SettingsExpander>

      <TextBlock Text="Startup" Style="{StaticResource BodyStrongTextBlockStyle}" Margin="0,24,0,8"/>
      <tk:SettingsCard Header="Start with Windows"><ToggleSwitch IsOn="True"/></tk:SettingsCard>
    </StackPanel>
  </ScrollViewer>
</Page>
```
Segoe Fluent Icons code points above are examples (**check** in the icon reference).

## Landing page section rhythm (for the app's website)

| Section | Height / spacing | Content |
|---|---|---|
| Nav | 56–64 px, sticky, optional glass | Logo, 3–5 links, Sign in, primary CTA |
| Hero | 80–120 px top padding; 72–96 px bottom | Eyebrow, H1 48–72 px (≤ 12 words), sub-head 18–20 px ≤ 56ch, 1 primary + 1 secondary CTA, real product image |
| Logos / proof | 48–64 px band | 5–8 real customer logos at 40–60 % opacity, or a metric |
| Features | 96–128 px between sections | Bento or 3-column grid with real UI crops |
| Deep dive | Alternating text/image rows | One idea per row |
| Pricing | Max 3 plans, one highlighted | Monthly/yearly toggle, plan details |
| FAQ + final CTA | Final CTA repeats the hero action | — |
| Footer | 4–5 link columns, legal, status | — |

Container 1080–1200 px. Copy these patterns from [[Sleek Landing Page and Marketing Site References]].

## Second worked example: Discord bot dashboard "Modules" page (web)

```
┌ top bar 56: logo · server switcher [▾ Gaming Hub] ··········· Docs · avatar ┐
├ sidebar 240 ┬──────────────────────────────────────────────────────────────┤
│ Overview    │ Modules                                 [Save changes]  ← only if dirty
│ Modules ●   │ Turn features on for Gaming Hub. Changes apply instantly.   │
│ Moderation  │ [Search modules…]  [All ▾] [Enabled ▾]                       │
│ Levels      │ ┌ Welcome ───────── [On ●] ┐ ┌ Auto-mod ─────── [Off ○] ┐  │ 2-column card grid ≥ 1024
│ Welcome     │ │ Greets new members        │ │ Blocks spam and slurs     │  │ card 1 px border, no shadow
│ Logs        │ │ #welcome · Configure ›    │ │ Needs Manage Messages ⚠   │  │
│ Premium ✦   │ └───────────────────────────┘ └───────────────────────────┘  │
└─────────────┴──────────────────────────────────────────────────────────────┘
```

| Element | Spec |
|---|---|
| Server switcher | Popover 320 px, servers you manage with 32 px icons; "Add to another server" at the bottom; current server name in the top bar |
| Module card | 1 px border, radius 10–12, padding 16–20, title 15 px semibold, description 13 px muted (2 lines max), toggle right, footer link "Configure ›" |
| Permission warning | Inline amber icon + "Needs Manage Messages" + "Fix" button that opens the bot invite with the right permission |
| Saving | Toggles apply instantly with optimistic UI and a toast "Auto-mod enabled · Undo"; forms inside "Configure" use explicit Save with dirty-state bar |
| Empty search | "No modules match 'tick'" + "Clear search" |
| Loading | Skeleton cards in the same grid |
| Mobile (< 768 px) | Sidebar becomes a top select or bottom sheet; cards 1 column |

Acceptance: an admin enables Welcome and sets its channel in under 30 s; missing permissions are explained before the toggle fails. References: [[Discord Bot Dashboard and Website UI References]] (Circle, Wick, BotGhost dashboards), [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes with app layouts

| AI tends to… | Fix |
|---|---|
| Give every card `shadow-lg` | Border or tone step; shadow only on floating layers |
| Stretch forms and settings to full width | Cap at 640–1000 px |
| Put three primary buttons in the page header | One primary, others secondary/ghost or in an overflow menu |
| Build a dashboard of 6–8 equal charts | KPI row → focal chart → table |
| Use a hamburger on desktop web | Persistent sidebar (collapsible) |
| Forget the empty, loading and error variants | Build them with the happy path |
| Hard-code 1920 px layouts | Test at 1280 and 1440, and minimum window |
| Centre-align dashboard numbers | Right-align numbers, tabular figures |
| Place tray flyout always bottom-right | Detect taskbar edge and monitor work area |

## Pitfalls

| Mistake | Fix |
|---|---|
| Dashboard with 8 equal charts | One focal chart, KPIs above, details below |
| Numbers left-aligned in proportional font | Right-align with tabular numerals |
| "0" shown when data is missing | Show "—" and a reason |
| Live numbers jitter 10×/s | Throttle to ≤ 2 updates/s |
| Settings with a Save button for toggles | Apply instantly |
| Settings grouped by code module | Group by user goal |
| Tray popup always bottom-right | Detect taskbar edge and monitor |
| Flyout steals focus forever / doesn't close | Close on deactivate and Esc |
| Context menu without Exit or with Exit at top | Exit last, after a separator |
| Content stretched to 2560 px wide forms | Max width ~1000 px for forms and settings |

## Checklist
- [ ] Shell: title bar, nav pane and content padding follow the sizes above; works at minimum window size and snapped half-screen.
- [ ] Dashboard: one focal element, KPIs with comparison period, accessible charts (table view), tabular numerals.
- [ ] Settings: grouped, searchable (if large), instant apply, reset to defaults, restart/admin notes inline.
- [ ] Tray flyout: correct on every taskbar edge and DPI, Esc/outside-click closes, keyboard reachable.
- [ ] All screens: empty, loading and error states; 200 % text; 100–200 % display scale.

## FAQ

**How wide should a tray flyout be?**
320–380 px; 360 px is a good default. Height fits the content up to about 600 px, then scrolls inside.

**Does a tray utility need a main window at all?**
For 1–3 controls, the flyout plus a small settings window is enough. Add a main window once you have rules, history or more than about 10 settings.

**Should settings have a Save button?**
Not for toggles, sliders and pickers — apply instantly and persist on change (debounced). Use Save/Cancel only for validated forms like accounts or proxy settings.

**What goes top-left on a dashboard?**
The single most important number, with its comparison period. Then the focal chart, then details. Never six equal charts.

**How do I handle the flyout on a top or left taskbar?**
Use the work area of the monitor the tray is on and anchor to the taskbar edge (see `FlyoutPlacement` above); test all four edges and mixed DPI.

**When do I switch master-detail to a single pane?**
Below about 720 px window width: list first, then push the detail with a back button.

**Where are whole-screen blueprints for these layouts?**
[[Screen Blueprints - Common App and Web Screens]] (settings with search, dashboard, list-detail, tray flyout) and [[Dashboard and Settings Screen References]] for real examples.
**Sidebar width: 240 or 320 px?**
Web SaaS: 220–260 px (240 is the common value in sleek products). Windows NavigationView: 280–320 px open by default. Pick one per product and keep labels short.

**Should a Discord bot dashboard copy Discord's layout?**
Borrow the mental model (server list → server → features) and dark tone, but use a standard web app shell; copying Discord's exact UI confuses users about which product they are in.

**Where should Save live on settings with forms?**
For instant-apply toggles, nowhere. For validated forms, a sticky bottom (or top) bar that appears only when there are unsaved changes: "Unsaved changes · Discard · Save".

## Unverified / changes fast
- WinUI NavigationView adaptive thresholds (641 / 1008 px) and default item heights are from memory of WinUI defaults.
- Windows Settings card height and 4 px card spacing are visual measurements, not published specs.
- Tray flyout sizes are conventions taken from Windows 11 quick settings, not a Microsoft rule.
- Community Toolkit SettingsControls namespace/package names (`CommunityToolkit.WinUI.Controls.SettingsControls`, `using:CommunityToolkit.WinUI.Controls`) — check the current toolkit version.
- Section spacing numbers for landing pages are distilled from references, not standards.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — settings, dashboard, list-detail and tray flyout blueprints.
- [[Dashboard and Settings Screen References]] — Discord, Steam, NZXT CAM, Stripe settings and dashboards.
- [[Desktop and Tray App UI References]] — Windows quick settings, PowerToys, EarTrumpet-style flyouts.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and EarTrumpet flyout/settings code.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — data grid, tabs, toasts behaviour.
- Windows design (NavigationView, title bar) — https://learn.microsoft.com/en-us/windows/apps/design/
- Fluent 2 — https://fluent2.microsoft.design/
- WinUI Gallery — https://github.com/microsoft/WinUI-Gallery
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — shell sizes, density and borders-vs-shadows rules used above.
- [[Sleek SaaS and Web App UI References]] — sidebars, tables, settings and empty states from Linear, Vercel, Attio, Plane.
- [[Sleek Desktop App UI References]] — Windows tray flyouts (EarTrumpet, Twinkle Tray), Files, DevToys, Flow Launcher.
- [[Sleek Landing Page and Marketing Site References]] — section rhythm and pricing layouts.
- [[Discord Bot Dashboard and Website UI References]] — bot dashboards with server pickers and module toggles.

## Sources
- Microsoft Learn – NavigationView: https://learn.microsoft.com/en-us/windows/apps/design/controls/navigationview
- Microsoft Learn – Title bar customization: https://learn.microsoft.com/en-us/windows/apps/develop/title-bar
- Microsoft Learn – Motion in Windows (flyout timings and curves; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
- Microsoft Learn – Typography in Windows (type ramp used for settings headers; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography
- Windows Community Toolkit – SettingsCard / SettingsExpander: https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingscard
- Microsoft Learn – Notifications area / tray guidance (Win32 UX guidelines): https://learn.microsoft.com/en-us/windows/win32/uxguide/winenv-notification
- NN/g – Dashboards: making charts and graphs easier to understand: https://www.nngroup.com/articles/dashboards-preattentive/
- W3C – Understanding SC 1.4.11 Non-text Contrast (chart lines): https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Tailwind CSS – breakpoints (v4.3; checked 2026-11): https://tailwindcss.com/docs/theme
- Windows Community Toolkit – SettingsExpander: https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingsexpander
- Tailwind CSS – Hover, focus and other states (aria-* variants): https://tailwindcss.com/docs/hover-focus-and-other-states

## Related
- [[Component State Matrix]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Visual Design Fundamentals]]
- [[Modern Windows Look and Fluent Design]] · [[Tray Utilities and Background Helpers Build Guide]] · [[Tray Startup Single Instance and Hotkeys]]
- [[Template - WPF Tray Utility]] · [[Screen Blueprints - Common App and Web Screens]]
- [[Overlays, Widgets and Desktop Skins Build Guide]] · [[Web and SaaS UI References]]
- [[UI Patterns That Keep Users]] · [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek SaaS and Web App UI References]] · [[Discord Bot Dashboard and Website UI References]]
- [[Navigation and Information Architecture]] — what goes in the sidebar and settings, and why
