---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [ui-reference, dashboard, settings]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "Settings pages and stat dashboards across desktop, web, mobile and games: written specs (no new images) for macOS/VS Code/Discord/Steam/Linear/Stripe/Vercel/NZXT CAM/game options screens, an index of the saved dashboard and settings images in other notes, and two ready layouts (per-game profile page, site health dashboard)."
use-when: ["designing a settings or preferences screen", "designing a stats, health or analytics dashboard", "laying out a game options/graphics menu", "building a per-game profile page for a gaming utility", "building a health or audit dashboard with a fix-list"]
stack: [wpf, winui, css, tailwind, roblox]
level: intermediate
---

# Dashboard and Settings Screen References

Settings and dashboards are the two screens every app has and few apps get right. This note collects **written specs** of well-known designs (no saved image; described from public knowledge as of 2026-11-28) and points to the **saved-image specs** already in this section. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Settings = searchable list of grouped rows.** Left category nav (or a single scrolling page under 20 settings), each row = label + one-line description + control on the right. Search at the top for anything over about 30 settings.
> - **Change applies instantly** for toggles and sliders (Windows, macOS, Discord); keep "Save/Apply" only for risky or slow changes (graphics restarts, driver changes), and show a sticky "unsaved changes" bar when you do (Discord).
> - **Dashboards = 3–5 KPI cards on top, one hero chart, one table or list of recent items.** Each KPI has a number, a label and a delta. One accent colour per metric, reused everywhere.
> - **Game options menus** use top tabs (General, Graphics, Audio, Controls), rows with left/right value pickers, and a description/preview pane on the right.
> - **Health dashboards** (1Password Watchtower, site audits, hardware monitors) lead with one score, then a list of fixable issues sorted by severity.

## Use this note when
- You are about to build a settings page, options menu or preferences window.
- You need a stats, health or analytics dashboard for an app, a game admin panel or a utility.
- Read instead: [[Desktop and Tray App UI References]] for whole-app shells (Fluent, NVIDIA App, Discord), [[Web and SaaS UI References]] for landing pages and SaaS dashboards with images, [[Mobile App UI References]] for phone settings/profile screens with images.

## Saved-image specs elsewhere in this section
These references have an image **and** a written spec in their own note:

| Screen | Note | What to take from it |
|---|---|---|
| Inntegrate restaurant orders dashboard | [[Web and SaaS UI References]] | Dark KPI header + light card grid, filter panel |
| User management admin table (light) | [[Web and SaaS UI References]] | Sidebar + table + filter chips + status pills; good admin/moderation list |
| Finexy finance dashboard | [[Web and SaaS UI References]] | Bento grid, 2-accent charts, surface ladder without borders |
| Synora wellbeing dashboard | [[Web and SaaS UI References]] | KPI tiles with icon, one colour per metric |
| CashPilot banking dashboard, Merci tips analytics | [[Mobile App UI References]] | Hero number on top, details in neutral cards |
| Wealth settings sheet, FitPulse settings, social analytics settings | [[Mobile App UI References]] | Avatar header, grouped icon + chevron rows |
| TravelMate profile and stats | [[Mobile App UI References]] | Profile stats row |
| Settings panel with labelled HUD buttons | [[Roblox UI References]] | Roblox toggle rows and button sizing |
| Glass notification toasts | [[Roblox UI References]] | Success / warning / error toast colours |
| Clash Royale main menu | [[Mobile Game UI References]] | Game "home dashboard" with one big Play button |

## Desktop and web settings

### macOS System Settings
> [!example]- Spec: macOS System Settings (no saved image)
> **What:** Apple's settings app (macOS 13+), iOS-style.
> **Layout:** Window ~715px wide. Left sidebar ~215px: search field on top, Apple Account row with avatar, then groups of rows with colourful 20px rounded-square icons. Right: page title 13px bold centred in the toolbar, then inset grouped "cards" (10px radius) with rows 40–44px, separators inset from the left.
> **Palette (dark):** `#1E1E1E` window (est.), `#2A2A2A` grouped card (est.), `#0A84FF` system blue, `#FFFFFF` text, `#98989D` secondary (est.); light: `#ECECEC` window, `#FFFFFF` cards, `#007AFF` blue.
> **Type:** SF Pro 13px rows, 11px footnotes under groups.
> **Components:** Colour-coded icon squares per category; switches right-aligned; "i" info buttons; footnote text under each group explaining effects.
> **Why it works:** Icons make long lists scannable; explanations live in footnotes, not dialogs.
> **Rebuild:** CSS: `.group{background:#2A2A2A;border-radius:10px}` `.row{min-height:44px;display:flex;align-items:center;padding:0 12px;border-bottom:1px solid #ffffff12}`. SwiftUI: `Form` + `.formStyle(.grouped)`.

### VS Code Settings editor
> [!example]- Spec: VS Code Settings (no saved image)
> **What:** The reference for searchable, large settings sets (thousands of options).
> **Layout:** Tab in the editor. Top: big search box with filter buttons ("@modified", "@ext:") and "User / Workspace" scope tabs. Left: tree of categories (~200px, collapsible). Right: one long list; each setting shows "Category: Setting Name" bold, a description paragraph, then the control (checkbox, input, dropdown) under it. A gear on hover offers "Reset Setting" and "Copy Setting ID". Icon to open the raw JSON.
> **Palette (Dark Modern):** `#1F1F1F` editor (est.), `#181818` sidebar (est.), `#0078D4` accent, `#CCCCCC` text, `#9D9D9D` description (est.), modified rows marked with a `#0078D4` left bar.
> **Type:** Segoe UI 13px; setting name semibold.
> **Components:** Modified indicator bar; scope tabs; "Edit in settings.json" link for complex values.
> **Why it works:** Search first, every setting has an ID and a reset; power users can drop to JSON.
> **Rebuild:** For apps with 50+ settings, generate the UI from a settings schema (name, type, default, description) so search, reset and JSON export are free.

### Discord User Settings
> [!example]- Spec: Discord settings overlay (no saved image)
> **What:** Full-screen settings overlay over the chat app.
> **Layout:** Left column (right-aligned within ~220px+ padding) of categories under small uppercase group headers (USER SETTINGS, APP SETTINGS, ACTIVITY SETTINGS), red "Log Out" at the bottom. Right content max ~740px wide; Esc button (circle "X" + "ESC") floating top-right.
> **Palette:** `#2B2D31` nav (est., classic dark), `#313338` content (est.), `#5865F2` blurple buttons and toggles, `#23A55A` save green, `#F23F43` destructive red, `#DBDEE1` text.
> **Type:** gg sans; headers 20px bold; group labels 12px uppercase; descriptions 14px grey.
> **Components:** "Careful — you have unsaved changes!" sticky bar slides up from the bottom with "Reset" and green "Save Changes" (shakes if you try to leave). Toggles green when on. Previews inline (theme, font size slider with live sample messages).
> **Why it works:** Live preview for appearance settings; the unsaved-changes bar makes save explicit only where needed.
> **Rebuild:** Unsaved bar: `position:fixed;bottom:20px;transform:translateY(0)` from `translateY(120%)`, 200ms ease-out. WPF: a `Border` in the bottom row of the settings `Grid`, `Visibility` bound to `IsDirty`.

### Steam settings
> [!example]- Spec: Steam settings window (no saved image)
> **What:** Steam client settings (2023 redesign).
> **Layout:** Separate window ~900 x 600px. Left list of categories (Account, Friends & Chat, Family, Security, Notifications, Interface, Library, Downloads, Storage, Cloud, In Game, Controller, Voice, Remote Play, Broadcast, Music). Right: rows with label left and toggle or dropdown right, grouped with headings; "In Game" page has the overlay hotkey, FPS counter position (Off / Top-left / Top-right / Bottom-left / Bottom-right) and "High contrast colour" option.
> **Palette:** `#1B2838` / `#171D25` bg (est.), `#2A475E` hover (est.), `#1A9FFF` toggles (est.), `#DCDEDF` text (est.).
> **Why it works:** Plain, flat, every option one level deep. The FPS-counter position picker is a simple model for an overlay utility.
> **Rebuild:** Offer the same 4-corner position choice for your overlay, plus "high contrast" and font size.
> **Type (est.):** Motiva Sans / system sans 14px rows, 12px grey helper text under some rows, 18–20px page title.
> **Components:** Category list with a highlighted (lighter blue-grey) active row; toggles that slide right and turn blue; dropdowns with a dark flyout; "Set Steam Library folders" style buttons that open a sub-dialog instead of nesting another page.
> **Grid:** Nav ~220px fixed, content scrolls on its own; rows ~44px with 16px side padding; group headings get 24px top margin.
> **Rebuild in WPF:** two-column `Grid` (`220` / `*`), left `ListBox` bound to categories, right `ScrollViewer` > `StackPanel` of `SettingRow` user controls (label, helper, control slot).

### Linear settings
> [!example]- Spec: Linear settings (no saved image)
> **What:** Settings inside Linear's main window.
> **Layout:** Sidebar swaps to a settings nav (Account: Preferences, Profile, Notifications, Security; Workspace: General, Members, Billing...; "Back to app" at top). Content max ~640px, centred, rows separated by 1px lines; section titles 14px semibold, setting label 13px, description 12px grey, control right.
> **Palette:** see [[Desktop and Tray App UI References]] Linear spec; accent `#5E6AD2`.
> **Why it works:** Narrow centred column reads like a document; the app's nav is replaced, not stacked, so there is no second sidebar.
> **Rebuild:** `max-width:640px;margin:0 auto`. Swap navigation instead of opening a modal.
> **Type (est.):** Inter Variable; page title ~20px semibold, section titles 14px, labels 13px, descriptions 12px at ~60% opacity.
> **Components:** Small segmented controls and compact selects (28–32px tall), toggles that save instantly with no toast, destructive actions (delete workspace) in a separate "Danger zone" block at the bottom with a confirm dialog that asks you to type the name.
> **Rebuild in Tailwind:** `<section class="mx-auto max-w-[640px] divide-y divide-white/10">` with rows `flex items-center justify-between py-3` and helper text `text-xs text-white/60`.

## Web dashboards

### Stripe Dashboard
> [!example]- Spec: Stripe Dashboard home (no saved image)
> **What:** Payments dashboard, the reference for money metrics.
> **Layout:** Left nav ~240px (Home, Balances, Transactions, Customers, Product catalogue, then products). Home: "Today" section with a big gross volume line chart comparing today vs yesterday (grey line), then "Your overview" grid of metric cards (Gross volume, Net volume, New customers, Successful payments), each with a number, percentage delta and a sparkline; date-range and compare dropdowns above.
> **Palette:** `#FFFFFF` bg, `#F6F8FA` panels (est.), `#635BFF` Stripe purple, `#0A2540` dark text, `#697386` secondary (est.), `#09825D` positive (est.), `#DF1B41` negative (est.).
> **Type:** Sohne / system UI 14px; numbers 20–28px with tabular figures.
> **Components:** Sparkline cards with a hover tooltip; "compare to previous period" dashed line; status badges (Succeeded green, Refunded grey, Failed red) in tables.
> **Why it works:** Today vs yesterday makes the number meaningful; every card links to its detail report.
> **Rebuild:** For a paid utility's admin panel: Revenue, Active licences, Trials, Refunds as KPI cards with sparklines (Chart.js `elements.point.radius:0`).

### Vercel dashboard
> [!example]- Spec: Vercel project dashboard (no saved image)
> **What:** Developer dashboard for deployments.
> **Layout:** Top bar with team/project breadcrumb switcher, tabs (Overview, Deployments, Analytics, Logs, Settings). Overview: production deployment card (preview screenshot left, domain/status/branch/commit right), then a list of recent deployments with status dots.
> **Palette:** `#000000` dark bg / `#FFFFFF` light bg, `#0A0A0A` cards (est.), `#333333` borders (est.), `#0070F3` blue (est.), `#50E3C2` ready teal (est.), `#EE0000` error.
> **Type:** Geist Sans and Geist Mono (commit hashes, logs).
> **Why it works:** The most important object (current production) is one big card with a screenshot; everything else is history.
> **Rebuild:** "Current state" hero card + history list is a strong pattern for an audio switcher ("Active output: Headphones") or a backup tool ("Last backup: 2 min ago").

### NZXT CAM / hardware monitor
> [!example]- Spec: NZXT CAM hardware dashboard (no saved image)
> **What:** PC monitoring app (temps, loads, fans, lighting).
> **Layout:** Left nav; dashboard of large circular gauges (CPU, GPU) with temperature in the centre and load % around the ring, then smaller cards for RAM, storage, network; graphs over time on a separate tab.
> **Palette:** `#16141F` bg (est.), `#211E2E` cards (est.), `#8F5CFF` brand purple (est.), `#3DDC97` OK (est.), `#FFB020` warm (est.), `#FF4D4F` hot (est.).
> **Type:** Geometric sans; gauge numbers 32–40px bold.
> **Why it works:** Gauges with traffic-light colours tell you "is it fine?" in one glance; detail graphs are one click away.
> **Rebuild:** Ring gauge: SVG `circle` with `stroke-dasharray`; WPF: `Path` arc or LiveCharts2 `PieChart` gauge. Thresholds: green under 70°C, amber 70–85°C, red over 85°C (CPU, typical, adjust per part).

## Game options menus

### Typical PC game settings screen (Valorant / Apex / Fortnite family)
> [!example]- Spec: Game options menu pattern (no saved image)
> **What:** The common modern shooter settings layout.
> **Layout:** Top tab row (General, Controls, Crosshair, Video, Audio, Accessibility) with the active tab underlined in accent. Body: centred column ~60% width of rows; each row 48–56px: label left, value picker right (◀ value ▶ arrows, slider + number box, or On/Off segmented). Right pane (~30%) shows a description and sometimes a preview image of the selected setting. Bottom bar: "Reset to defaults" left, "Apply" or key hints (Esc Back, Enter Select) right.
> **Palette (Valorant-like):** `#0F1923` bg (est.), `#1F2731` rows (est.), `#FF4655` accent, `#ECE8E1` text; Apex-like: `#1A1A1A` with `#DA292A` red.
> **Type:** Condensed uppercase sans (DIN / Tungsten / Barlow Condensed) 14–16px labels; values 16px.
> **Components:** Row highlight on hover/focus (full-width tint); controller-friendly focus ring; preview pane for crosshair and graphics; "requires restart" tag on some rows.
> **Why it works:** Works with mouse and controller; the description pane answers "what does this do?" without tooltips.
> **Rebuild:** Roblox: `ScrollingFrame` + `UIListLayout` (Padding 4), each row a `Frame` with `UIPadding`, label `TextLabel` left, `ImageButton` arrows right; `UIScale` for phones. Bind `GuiService.SelectedObject` for gamepad focus. See [[Game UI Implementation in Engines]].

### Roblox in-experience settings
> [!example]- Spec: Roblox game settings panel (no saved image)
> **What:** The settings window most simulators ship (music, SFX, low graphics, hide others, notifications).
> **Layout:** Centred frame ~45% screen width on PC (80% on phone), title tab on the top edge, close button on the top-right corner, 5–8 rows: icon + label left, pill toggle right (green ON / red or grey OFF).
> **Palette:** Match the game's frame style; toggle `#2FB84A` on, `#E04646` or `#8C8C8C` off (est.), `#FFFFFF` labels with 2–3px dark `UIStroke`.
> **Type:** `Font.GothamBlack` / FredokaOne 20–24px, TextScaled with `UITextSizeConstraint`.
> **Why it works:** Few, high-impact options; big touch targets (at least 44px tall on phone).
> **Rebuild:** Save to the player's profile via DataStore; apply instantly on toggle. See the saved settings panel spec in [[Roblox UI References]] and [[Roblox Development MOC]].

## Ready layouts (example apps)

### Gaming utility: per-game profile page
> [!example]- Spec: Per-game profile page (layout blueprint)
> **Layout:** Fluent window. Left nav: Home, Games, Overlay, Hotkeys, Settings. Games page: left list ~260px of detected games (icon 32px, name, "Profile active" dot), search on top, "+ Add game" at the bottom. Right: header with game cover art banner (16:5) and the game name; a "Profile enabled" master toggle; card "Performance" (FPS cap slider 30–240 with live value, overlay position picker, audio output dropdown, each with a reset icon); card "When the game closes" (radio: restore desktop settings / keep); footer "Test for 10 seconds" button.
> **Palette (example brand, not NVIDIA):** `#121318` bg, `#1B1D24` cards, `#272A33` rows, `#00E5FF` accent, `#B26BFF` secondary accent, `#E8EAF0` text, `#8A8F9C` secondary text.
> **Type:** Segoe UI Variable; slider values in tabular figures.
> **Why it works:** Game first, then one card per concern; "Test for 10 seconds" removes the fear of a bad setting sticking.
> **Rebuild:** WPF UI `NavigationView`, `ListView` + `CardControl`. See [[Per-Game Profile Data Model and UI]] and [[Game Detection and Per-Game Profiles]].

### Website admin: site health dashboard
> [!example]- Spec: Site health dashboard (layout blueprint)
> **Layout:** Header card: big score ring (0–100) left, 1-line verdict ("Good, 3 things to fix"), "Run check" button right. Below: 4 KPI tiles (Broken links, Slow pages, Failing checks, Missing alt text) each with count and a severity colour stripe. Then a list "Fix these first" sorted by severity: page favicon, page name, issue chip, "Open page" button. Footer: last check time.
> **Palette:** `#0F1115` bg, `#171A21` cards, `#3B82F6` primary, `#22C55E` OK, `#F59E0B` warning, `#EF4444` failing, `#E6E8EE` text.
> **Type:** Inter / Segoe UI Variable; score 48px semibold tabular.
> **Why it works:** Turns maintenance into a short to-do list (the 1Password Watchtower model, also used by site-audit tools); severity order means the most urgent item is first.
> **Rebuild:** See [[Data Visualisation and Chart Design]] for the score ring and KPI tiles. Show the page and the issue, not raw logs.

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Search at the top of settings | macOS, VS Code, Windows Settings | More than about 30 settings |
| Row = label + description + control right | All settings refs | Every settings row |
| Instant apply + undo/reset per setting | Windows, macOS, VS Code | Cheap, reversible settings |
| Sticky "unsaved changes" bar | Discord | Batch edits, slow or risky changes |
| Live preview next to the control | Discord appearance, game crosshair/graphics panes | Visual settings (theme, colour filters, crosshair) |
| KPI cards with delta + sparkline | Stripe, Finexy, Synora | Any metrics dashboard |
| "Current state" hero card + history list | Vercel | Status-centric utilities (active profile, last backup) |
| Score + fix-list sorted by severity | 1Password Watchtower, site health blueprint | Health/security dashboards |
| Traffic-light gauges | NZXT CAM | Hardware/temperature monitors |
| Top tabs + description pane | Shooter options menus | Game settings, controller-friendly UIs |
| 4-corner position picker | Steam FPS counter | Overlay placement |

## Worked example
**Rebuild one reference: the site health dashboard (1Password Watchtower model) as a WPF page for a website admin tool.** Chosen because it combines the three strongest patterns in this note: one score, KPI tiles, and a fix-list sorted by severity.

**Layout grid (page inside a `NavigationView`, window 1100 x 720 min):**
- Page padding 24px, content max width 960px, left-aligned under the page title.
- Row 1: header card, 152px tall, 3 columns: score ring `140` / verdict `*` / button `Auto`.
- Row 2: 4 KPI tiles in a `UniformGrid` (`Columns=4`), 12px gaps, 96px tall. Below 900px window width switch to `Columns=2`.
- Row 3: "Fix these first" card, fills remaining height, `ListView` rows 56px (favicon 24px, page name, issue chip, action button).
- Footer text row: "Last checked 2026-11-28 14:02" 12px secondary.
- Spacing scale 4 / 8 / 12 / 16 / 24; card radius 8px (Windows 11 overlay/container radius), controls 4px.

**Tokens:**

| Token | Value | Use |
|---|---|---|
| Bg | `#0F1115` | Page background |
| Card | `#171A21` | Cards and tiles |
| CardStroke | `#262A33` | 1px card border |
| Text | `#E6E8EE` | Primary text |
| TextMuted | `#9AA1AE` | Secondary text, footnotes |
| Primary | `#3B82F6` | "Run check" button, links |
| Ok | `#22C55E` | Score 80+, checks passing |
| Warn | `#F59E0B` | Broken links, slow pages |
| Danger | `#EF4444` | Failing checks |
| Track | `#2A2F3A` | Score ring track |

**Components:** score ring (two `Ellipse` with `StrokeDashArray`), verdict `TextBlock` pair, accent button, 4 KPI tiles with a 4px left severity stripe plus an icon and text label (never colour alone), issue chip (`Border` radius 10, tinted background), fix-list `ListView`, footer timestamp.

**Ring maths:** for a 120px ellipse with `StrokeThickness=10`, the stroke centre line is π x 110 ≈ 345.6px = 34.56 thickness units. Score 82 → dash `0.82 x 34.56 = 28.34`, gap `100`. Rotate -90° so the ring starts at 12 o'clock.

Not run — check before use.
```xml
<Page x:Class="SiteAdmin.Views.HealthPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      Background="#0F1115">
  <Page.Resources>
    <SolidColorBrush x:Key="Card" Color="#171A21"/>
    <SolidColorBrush x:Key="CardStroke" Color="#262A33"/>
    <SolidColorBrush x:Key="Text" Color="#E6E8EE"/>
    <SolidColorBrush x:Key="TextMuted" Color="#9AA1AE"/>
    <SolidColorBrush x:Key="Primary" Color="#3B82F6"/>
    <SolidColorBrush x:Key="Ok" Color="#22C55E"/>
    <SolidColorBrush x:Key="Warn" Color="#F59E0B"/>
    <SolidColorBrush x:Key="Danger" Color="#EF4444"/>
    <SolidColorBrush x:Key="Track" Color="#2A2F3A"/>

    <Style x:Key="CardBorder" TargetType="Border">
      <Setter Property="Background" Value="{StaticResource Card}"/>
      <Setter Property="BorderBrush" Value="{StaticResource CardStroke}"/>
      <Setter Property="BorderThickness" Value="1"/>
      <Setter Property="CornerRadius" Value="8"/>
      <Setter Property="Padding" Value="16"/>
    </Style>

    <!-- KPI tile: Tag carries the severity brush for the stripe -->
    <Style x:Key="KpiTile" TargetType="Border" BasedOn="{StaticResource CardBorder}">
      <Setter Property="Margin" Value="0,0,12,0"/>
      <Setter Property="Height" Value="96"/>
    </Style>
  </Page.Resources>

  <ScrollViewer VerticalScrollBarVisibility="Auto">
    <Grid Margin="24" MaxWidth="960" HorizontalAlignment="Left">
      <Grid.RowDefinitions>
        <RowDefinition Height="Auto"/>   <!-- title -->
        <RowDefinition Height="152"/>    <!-- header card -->
        <RowDefinition Height="Auto"/>   <!-- KPI tiles -->
        <RowDefinition Height="*"/>      <!-- fix list -->
        <RowDefinition Height="Auto"/>   <!-- footer -->
      </Grid.RowDefinitions>

      <TextBlock Text="Site health" FontSize="28" FontWeight="SemiBold"
                 Foreground="{StaticResource Text}" Margin="0,0,0,16"/>

      <!-- Header card -->
      <Border Grid.Row="1" Style="{StaticResource CardBorder}">
        <Grid>
          <Grid.ColumnDefinitions>
            <ColumnDefinition Width="140"/>
            <ColumnDefinition Width="*"/>
            <ColumnDefinition Width="Auto"/>
          </Grid.ColumnDefinitions>
          <Grid Width="120" Height="120" HorizontalAlignment="Left">
            <Ellipse Stroke="{StaticResource Track}" StrokeThickness="10"/>
            <Ellipse Stroke="{StaticResource Ok}" StrokeThickness="10"
                     StrokeDashArray="28.34 100" StrokeDashCap="Round"
                     RenderTransformOrigin="0.5,0.5">
              <Ellipse.RenderTransform><RotateTransform Angle="-90"/></Ellipse.RenderTransform>
            </Ellipse>
            <TextBlock Text="82" FontSize="40" FontWeight="SemiBold"
                       Typography.NumeralAlignment="Tabular"
                       Foreground="{StaticResource Text}"
                       HorizontalAlignment="Center" VerticalAlignment="Center"/>
          </Grid>
          <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="16,0">
            <TextBlock Text="Good, 3 things to fix" FontSize="20" FontWeight="SemiBold"
                       Foreground="{StaticResource Text}"/>
            <TextBlock Text="Fix the failing checkout check first. It takes about a minute."
                       FontSize="14" Foreground="{StaticResource TextMuted}" Margin="0,4,0,0"
                       TextWrapping="Wrap"/>
          </StackPanel>
          <Button Grid.Column="2" Content="Run check" Padding="16,8"
                  Background="{StaticResource Primary}" Foreground="White"
                  BorderThickness="0" VerticalAlignment="Center"/>
        </Grid>
      </Border>

      <!-- KPI tiles -->
      <UniformGrid Grid.Row="2" Columns="4" Margin="0,12,-12,12">
        <Border Style="{StaticResource KpiTile}">
          <DockPanel>
            <Border DockPanel.Dock="Left" Width="4" CornerRadius="2" Background="{StaticResource Warn}" Margin="0,0,12,0"/>
            <StackPanel>
              <TextBlock Text="Broken links" Foreground="{StaticResource TextMuted}" FontSize="13"/>
              <TextBlock Text="5" FontSize="28" FontWeight="SemiBold" Foreground="{StaticResource Text}"/>
            </StackPanel>
          </DockPanel>
        </Border>
        <Border Style="{StaticResource KpiTile}">
          <DockPanel>
            <Border DockPanel.Dock="Left" Width="4" CornerRadius="2" Background="{StaticResource Warn}" Margin="0,0,12,0"/>
            <StackPanel>
              <TextBlock Text="Slow pages" Foreground="{StaticResource TextMuted}" FontSize="13"/>
              <TextBlock Text="2" FontSize="28" FontWeight="SemiBold" Foreground="{StaticResource Text}"/>
            </StackPanel>
          </DockPanel>
        </Border>
        <Border Style="{StaticResource KpiTile}">
          <DockPanel>
            <Border DockPanel.Dock="Left" Width="4" CornerRadius="2" Background="{StaticResource Danger}" Margin="0,0,12,0"/>
            <StackPanel>
              <TextBlock Text="Failing checks" Foreground="{StaticResource TextMuted}" FontSize="13"/>
              <TextBlock Text="1" FontSize="28" FontWeight="SemiBold" Foreground="{StaticResource Text}"/>
            </StackPanel>
          </DockPanel>
        </Border>
        <Border Style="{StaticResource KpiTile}">
          <DockPanel>
            <Border DockPanel.Dock="Left" Width="4" CornerRadius="2" Background="{StaticResource Primary}" Margin="0,0,12,0"/>
            <StackPanel>
              <TextBlock Text="Missing alt text" Foreground="{StaticResource TextMuted}" FontSize="13"/>
              <TextBlock Text="4" FontSize="28" FontWeight="SemiBold" Foreground="{StaticResource Text}"/>
            </StackPanel>
          </DockPanel>
        </Border>
      </UniformGrid>

      <!-- Fix list -->
      <Border Grid.Row="3" Style="{StaticResource CardBorder}">
        <DockPanel>
          <TextBlock DockPanel.Dock="Top" Text="Fix these first" FontSize="16" FontWeight="SemiBold"
                     Foreground="{StaticResource Text}" Margin="0,0,0,8"/>
          <ListView ItemsSource="{Binding Issues}" Background="Transparent" BorderThickness="0">
            <ListView.ItemTemplate>
              <DataTemplate>
                <Grid Height="56">
                  <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="40"/>
                    <ColumnDefinition Width="*"/>
                    <ColumnDefinition Width="Auto"/>
                    <ColumnDefinition Width="Auto"/>
                  </Grid.ColumnDefinitions>
                  <Image Source="{Binding Favicon}" Width="24" Height="24"/>
                  <TextBlock Grid.Column="1" Text="{Binding ItemName}" VerticalAlignment="Center"
                             Foreground="{StaticResource Text}" FontSize="14"/>
                  <Border Grid.Column="2" CornerRadius="10" Padding="8,2" Margin="8,0"
                          Background="{Binding SeverityTint}" VerticalAlignment="Center">
                    <TextBlock Text="{Binding IssueLabel}" FontSize="12" Foreground="{Binding SeverityBrush}"/>
                  </Border>
                  <Button Grid.Column="3" Content="Open page" Padding="12,6"
                          Command="{Binding FixCommand}"/>
                </Grid>
              </DataTemplate>
            </ListView.ItemTemplate>
          </ListView>
        </DockPanel>
      </Border>

      <TextBlock Grid.Row="4" Text="{Binding LastCheckedText}" FontSize="12"
                 Foreground="{StaticResource TextMuted}" Margin="0,12,0,0"/>
    </Grid>
  </ScrollViewer>
</Page>
```

**Adapting it:** move the brushes into the theme dictionaries from [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] so light mode works; bind the ring's `StrokeDashArray` through a converter (score → `"{dash} 100"`); sort `Issues` Failing → Slow → Broken links → Missing alt text. Keep raw logs out of this list; link to them from the detail page.

## Pitfalls
- **Settings without descriptions.** "Enable D3D hook" means nothing to most users. Fix: one plain-English line under every label.
- **Everything behind Save.** Users toggle, close and lose changes. Fix: instant apply, or a sticky unsaved bar.
- **Dashboards with no comparison.** "1,204" alone says nothing. Fix: show delta vs previous period.
- **Colour-only severity.** Fix: add icons and text ("Failing") next to colour; see [[Accessibility Checklist]].
- **Deep nesting.** More than 2 levels of settings pages loses people. Fix: flat categories + search.
- **No reset.** Fix: reset per setting and "Reset all" with confirmation.
- **Gauges for everything.** Rings waste space for non-percentage data. Fix: gauges only for bounded values (temp, load %); numbers + sparklines otherwise.

## FAQ
**Should settings save instantly or need a Save button?**
Instantly for cheap, reversible things (toggles, sliders, theme). Use Save/Apply only for slow or risky changes such as a display mode or driver change, and then show a sticky "unsaved changes" bar like Discord's.

**Left nav or one long scrolling page?**
Under about 20 settings, one page with group headings is faster. Over that, use a left category list plus search at the top (macOS, VS Code, Steam).

**How many KPI cards should a dashboard start with?**
Three to five. More than five and none of them stands out; push the rest into a detail page or a table.

**Which settings reference fits a Windows (WPF/WinUI) app best?**
Windows 11 Settings (see [[Desktop and Tray App UI References]]) for the shell, Steam for the flat category list, Discord for live preview and the unsaved bar. Blueprint 1 in [[Screen Blueprints - Common App and Web Screens]] gives the full row spec.

**How do I make a game options menu work with a controller?**
Every row must be focusable, focus must be visible (full-width tint plus outline), and left/right should change the value. In Roblox set `GuiService.SelectedObject` and use `NextSelectionUp/Down` on rows.

**Where should the description of a setting go?**
Under the label as one short line for normal apps; in a right-hand description pane for games and for settings that need a picture (crosshair, graphics quality).

**How do I show severity without relying on colour?**
Pair each colour with an icon and a word ("Failing", "Slow") and keep the sort order meaningful. Check contrast with the [[Accessibility Checklist]].

**Can I copy Stripe's or Discord's colours?**
Use their layouts freely, but pick your own brand palette (the ready layouts above use their own example tokens). Brand colours are trademarks in practice and make an app look like a clone.

## Unverified / changes fast
- All specs are from public knowledge of these apps up to 2026; none was re-checked on 2026-11-28 (web search budget was used up during this rewrite). Hex values marked "est." are approximate.
- Brand colours (`#635BFF` Stripe, `#5865F2` Discord, `#0A84FF` / `#007AFF` Apple blue, `#FF4655` Valorant) are commonly published values.
- Temperature thresholds in the NZXT spec are typical guidance, not vendor limits.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprint 1 (settings with search and sections), 8 (dashboard overview), 13 (admin table) and 18 (Roblox game settings).
- [[UI Component Behaviour Specs - Inputs and Selection]] — exact behaviour for switches, sliders, selects and the hotkey recorder used on settings rows.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, data grid, toast and empty-state rules for dashboards.
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — KPI tile spec, chart and table rules, Windows 11 settings page.
- [[Data Visualisation and Chart Design]] — sparklines, gauges and when not to use them.
- Windows 11 geometry (corner radius 8px containers / 4px controls, `ControlCornerRadius` and `OverlayCornerRadius` resources): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry (checked 2026-11-28).
- Fluent 2 design system: https://fluent2.microsoft.design/ (checked 2026-11-28).
- WCAG 2.2 target size minimum (24 x 24 CSS px): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (checked 2026-11-28).

## Sources
- https://learn.microsoft.com/en-us/windows/apps/design/style/color — Windows colour and theme guidance (checked 2026-11)
- https://code.visualstudio.com/docs/getstarted/settings — VS Code settings editor (not re-checked)
- https://developer.apple.com/design/human-interface-guidelines/ — Apple HIG (not re-checked)
- https://docs.stripe.com/dashboard/basics — Stripe Dashboard (not re-checked)
- Saved-image specs: see the notes listed in the index table above.

## Related
- [[UI References MOC]] · [[Desktop and Tray App UI References]] · [[Web and SaaS UI References]] · [[Mobile App UI References]] · [[Roblox UI References]]
- [[Notifications Settings Logging and System Integration]] · [[Modern Windows Look and Fluent Design]] · [[Design Systems and Tokens]]
- [[Per-Game Profile Data Model and UI]] · [[Data Visualisation and Chart Design]]
- [[Game Menus Inventory Shop and Onboarding]] · [[Game UI Implementation in Engines]] · [[Accessibility Checklist]]
