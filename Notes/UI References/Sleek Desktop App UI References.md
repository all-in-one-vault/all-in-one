---
created: 2026-11-30
updated: 2026-12-01
tags: [ui-reference, desktop, fluent, windows-11, macos, tray]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "39 desktop app references with images and written specs: official Windows 11 Fluent materials (Mica, Acrylic, layering, 8px/4px geometry), WinUI Gallery, Files, DevToys, Flow Launcher, tray flyouts (EarTrumpet, Twinkle Tray, Cap), macOS menu bar apps (Ice, Stats), Notion Calendar command menu, Zed, Warp, Things, 1Password 8, Dia, Unigram and more, with XAML/SwiftUI/CSS rebuild hints."
use-when: ["designing a Windows 11 or macOS desktop app that should feel native and sleek", "building a tray flyout, menu bar popover or launcher", "choosing Mica vs Acrylic and the right corner radius", "designing a command bar or command palette for a desktop app", "studying open-source Fluent, Tauri or Electron apps"]
stack: [winui, wpf, xaml, swiftui, tauri, electron, css]
level: intermediate
verified: 2026-11-30
---

# Sleek Desktop App UI References

Images of desktop apps known for polished UI, plus Microsoft's own Fluent guidance images. This note adds **images** to the image-free written specs in [[Desktop and Tray App UI References]] (Raycast, Linear, Arc, Discord, Steam, NVIDIA App, 1Password, Bitwarden are described there in text). Web-app screens are in [[Sleek SaaS and Web App UI References]]; rules and recipes in [[What Makes a UI Feel Sleek - Patterns and Recipes]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Windows 11 sleek = Mica base + content layer + 8px/4px radii.** Top-level containers (windows, flyouts, dialogs) use 8px corners, in-page controls 4px (Microsoft Learn, checked 2026-11-30). Acrylic is for transient surfaces only (menus, flyouts).
> - **Motion on Windows:** entrance/point-to-point 167/250/333ms with `cubic-bezier(0,0,0,1)`, exits 167ms, fades 83ms linear (Microsoft Learn motion page, checked 2026-11-30).
> - **Settings pages are stacks of setting cards** (icon, title, description, control right, 4px gaps) — WinUI Gallery, Files, DevToys.
> - **Tray flyouts and menu-bar popovers:** one row per item, big numbers, no chrome, close on focus loss (EarTrumpet, Twinkle Tray, Stats, Cap).
> - **Keyboard-first:** palettes with bold matched text and keycaps (Files, Notion Calendar), numbered result hotkeys (Flow Launcher), shortcuts printed in menus (File Explorer).
> - **macOS sleek = system components** (sidebar list, grouped Form, traffic lights) with colour only in glyphs (Things, Ice, 1Password).

## Use this note when
- You are building a WinUI 3, WPF, SwiftUI, Tauri or Electron app and want it to feel native and premium.
- You need images and specs for tray flyouts, launchers, command bars, settings pages or inspectors.
- Read instead: [[Desktop and Tray App UI References]] for text specs of gaming companions and security apps; [[Modern Windows Look and Fluent Design]] for implementation; [[Cookbook - WPF and WinUI UI Recipes]] for ready XAML; [[Tray Startup Single Instance and Hotkeys]] for tray mechanics.

## Windows 11 Fluent: materials, geometry and layering

*(Screenshot `sleek-desktop-app-ui-references-01-windows-11-mica-material-shown-on-stacked-app-wind.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/materials_mica_hero_1880.png -->

> [!example]- Spec: Windows 11 Mica material (Microsoft Learn)
> **What:** Official illustration of Mica: the window base layer picks up a faint tint from the desktop wallpaper.
> **Layout:** Two stacked windows. Front window: 32px title bar with caption buttons, a top tab row ("Text" items, first selected with a short accent underline, back arrow left, gear right), large "Page Title" at 28px, empty content. The left half of the illustration shows the window over a blue wallpaper, the right half over a pink one, and the window tint changes accordingly.
> **Palette:** `#F7F9FB` Mica over blue, `#FBF8F8` Mica over pink, `#F1F4F6` content layer, `#9FBBD0` wallpaper, `#005FB8` accent underline (est.).
> **Type:** Segoe UI Variable; Title 28px semibold; body 14px.
> **Components:** Mica base, top NavigationView (tabs), title bar with integrated content.
> **Why it works:** The tint is subtle (a few percent) so the app feels personal to the user's desktop without hurting contrast.
> **Rebuild:** WinUI 3: `<Window.SystemBackdrop><MicaBackdrop/></Window.SystemBackdrop>` plus `ExtendsContentIntoTitleBar = true`. WPF (.NET 9+ Fluent theme) or WPF UI library: `WindowBackdropType="Mica"`. Mica Alt: `MicaBackdrop Kind="BaseAlt"` for tabbed title bars.

Source: [Microsoft Learn: Materials](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)

*(Screenshot `sleek-desktop-app-ui-references-02-acrylic-menu-flyout-over-a-windows-11-bloom-wallpa.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/materials_acrylic_hero_1880.png -->

> [!example]- Spec: Windows 11 Acrylic flyout (Microsoft Learn)
> **What:** Acrylic (frosted, blurred) used for a transient menu over the window and wallpaper.
> **Layout:** Window edge with caption buttons; a menu flyout (4 items) overlapping the window and the wallpaper; the selected item has a light fill and a 3px tall-pill accent bar on the left.
> **Palette:** `#F9F9F9` window, acrylic tint ~`#FCFCFC` at 60–80% with blur (est.), `#2F5FAB` / `#94B9D3` bloom wallpaper, `#005FB8` selection pill.
> **Type:** Segoe UI Variable 14px.
> **Components:** Flyout with 8px radius, shadow (elevation 16 in Fluent terms, est.), selection indicator pill.
> **Why it works:** Acrylic is reserved for transient surfaces (menus, flyouts), so glass means "temporary" to the user.
> **Rebuild:** WinUI: flyouts already use acrylic by default; custom: `Background="{ThemeResource AcrylicInAppFillColorDefaultBrush}"`. Window-level: `DesktopAcrylicBackdrop`. CSS equivalent: `backdrop-filter:blur(30px) saturate(150%);background:rgb(252 252 252/.75)`.

Source: [Microsoft Learn: Materials](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)

*(Screenshot `sleek-desktop-app-ui-references-03-windows-11-layering-diagram-with-base-window-conte.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/layering_elevation_hero_1880.png -->

> [!example]- Spec: Windows 11 layering and elevation (Microsoft Learn)
> **What:** Shows the two-layer model: base (Mica) and content layer (cards), plus raised flyouts.
> **Layout:** Window with a slightly darker base, a lighter content card area with a button, two cards below, and a menu flyout raised with a stronger shadow overlapping the edge.
> **Palette:** `#F9F9F9` base, `#FDFDFD` content layer, `#E5E5E5` strokes (est.), `#A0BFD6` wallpaper.
> **Type:** Segoe UI Variable 12–14px.
> **Components:** Content layer with 1px stroke, cards, flyout with shadow.
> **Why it works:** Depth is built from 2–3 near-white tones plus shadow only on raised elements; flat elements never get shadows.
> **Rebuild:** WinUI resources: `LayerFillColorDefaultBrush` for the content layer, `CardBackgroundFillColorDefaultBrush` + `CardStrokeColorDefaultBrush` for cards. CSS: base `#F3F3F3`, layer `rgb(255 255 255/.5)` with `1px rgb(0 0 0/.06)` border.

Source: [Microsoft Learn: Layering and elevation](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/layering)

*(Screenshot `sleek-desktop-app-ui-references-04-windows-11-geometry-example-with-8px-window-and-4p.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/geometry_hero_1880.png -->

> [!example]- Spec: Windows 11 geometry: rounded corners (Microsoft Learn)
> **What:** Official corner-radius guidance shown on a dialog, a list and a NavigationView.
> **Layout:** Dialog-like card with text and two buttons (accent filled + neutral), a list with a selected item marked by a left pill, and a window with "App title", back button, hamburger, search box, nav item with selection pill, and "Page title".
> **Palette:** `#F3F3F3` base, `#F9F9F9` content, `#005FB8` accent button, `#E7EFF5` selection tint (est.).
> **Type:** Segoe UI Variable; Page title 28px semibold; body 14px.
> **Components:** 8px radius on top-level containers (windows, flyouts, dialogs); 4px on in-page controls (buttons, list backplates); 0px where elements meet straight edges (Microsoft Learn, checked 2026-11-30).
> **Why it works:** Two radii only, used consistently, is most of what makes Fluent look coherent.
> **Rebuild:** XAML: `OverlayCornerRadius=8`, `ControlCornerRadius=4` (default theme resources). CSS tokens `--radius-overlay:8px;--radius-control:4px`.

Source: [Microsoft Learn: Geometry](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry)

*(Screenshot `sleek-desktop-app-ui-references-05-windows-11-dark-mica-window-with-compact-left-navi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/style/images/materials/mica-dark-theme.png -->

> [!example]- Spec: Windows 11 Mica in dark theme (Microsoft Learn)
> **What:** Dark-theme Mica window with a compact left navigation rail.
> **Layout:** Title bar with back arrow, app icon circle and title, caption buttons. Left rail 48px with hamburger, search icon and 5 circle icons (one selected with an accent pill on its left edge), settings icon at the bottom. Content layer (slightly lighter, rounded top-left corner) with "Title".
> **Palette:** `#202020`-ish base tinted by blue wallpaper (`#232735`), `#2B2B2B` content layer (est.), `#60CDFF` dark-theme accent (est.), `#FFFFFF` text.
> **Type:** Segoe UI Variable; Title 28px semibold.
> **Components:** Compact NavigationView (`PaneDisplayMode="LeftCompact"`), content layer with top-left 8px radius.
> **Why it works:** In dark mode Mica is nearly black with a hint of colour; the rounded content layer corner separates nav from content.
> **Rebuild:** `<NavigationView PaneDisplayMode="LeftCompact" IsBackButtonVisible="Visible">`; content `Border CornerRadius="8,0,0,0" Background="{ThemeResource LayerFillColorDefaultBrush}"`.

Source: [Microsoft Learn: Mica](https://learn.microsoft.com/en-us/windows/apps/design/style/mica)

*(Screenshot `sleek-desktop-app-ui-references-06-winui-navigationview-in-left-mode-with-pane-title-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/controls/images/navigation-view-left-style.png -->

> [!example]- Spec: WinUI NavigationView left mode
> **What:** Standard left navigation pane anatomy.
> **Layout:** Back button, hamburger + "Pane Title", AutoSuggestBox search, "Menu Item1" (selected, filled), header "Actions", "Menu Item2", "Menu Item3", Settings pinned to the bottom. Content: "Sample Page 1" with an image and text.
> **Palette:** `#F5F5F5` pane, `#FFFFFF` content, `#0078D4` sample image, `#D8DBDD` strokes.
> **Type:** Segoe UI Variable 14px items; 28px page title.
> **Components:** Pane header, search, item headers, footer Settings item.
> **Why it works:** Every Windows user already knows this layout, so a new app is learnable instantly.
> **Rebuild:** `<NavigationView PaneTitle="Pane Title" IsSettingsVisible="True"><NavigationView.AutoSuggestBox><AutoSuggestBox QueryIcon="Find"/></NavigationView.AutoSuggestBox>...`.

Source: [Microsoft Learn: NavigationView](https://learn.microsoft.com/en-us/windows/apps/design/controls/navigationview)

*(Screenshot `sleek-desktop-app-ui-references-07-windows-11-custom-title-bar-with-app-icon-title-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/basics/images/titlebar/titlebar-overview.png -->

> [!example]- Spec: Windows 11 title bar with menu (Microsoft Learn)
> **What:** Title bar guidance: icon, title, caption buttons, menu bar below.
> **Layout:** 32px title bar (outlined in orange in the illustration): app icon circle + "App title" left, minimise/maximise/close right; under it a menu bar (File, Edit, Format, View, Help) and a gear at the far right.
> **Palette:** `#F7F9FC` Mica, `#EEF4F9` title bar area, `#1A1A1A` text.
> **Type:** Segoe UI Variable 12px title; 14px menu.
> **Components:** Standard 32px title bar height; menu bar.
> **Why it works:** The title bar blends into Mica instead of being a separate coloured strip.
> **Rebuild:** WinUI: `ExtendsContentIntoTitleBar = true; SetTitleBar(AppTitleBar);` with a 32px `Grid`; WinUI 1.6+ `TitleBar` control (check version). WPF: `WindowChrome CaptionHeight="32"`.

Source: [Microsoft Learn: Title bar design](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design)

*(Screenshot `sleek-desktop-app-ui-references-08-windows-11-fluent-controls-in-dark-theme-including.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/images/color_dark_controls_940.png -->

> [!example]- Spec: Fluent controls in dark theme (Microsoft Learn)
> **What:** Reference sheet of WinUI controls in dark theme.
> **Layout:** InfoBar with info icon, title and action button; dialog card with accent "Text" and neutral "Text" buttons; password box with reveal; text box with clear; number box with spin; search box with dropdown; rich text with toolbar (B I U ...); toggles Off/On; slider; checkboxes and radios; media transport bar.
> **Palette:** `#202020` base, `#2D2D2D` controls, `#60CDFF` accent (est.), `#FFFFFF` text, `#4E6773` accent bottom border hint.
> **Type:** Segoe UI Variable 14px.
> **Components:** Text inputs show focus as a 2px accent underline; accent appears only on checked/filled states.
> **Why it works:** Accent colour marks "on/selected/primary" and nothing else.
> **Rebuild:** Use default WinUI styles; accent comes from the user's Windows accent (`SystemAccentColorLight2` in dark). CSS: `--accent:#60CDFF` (dark), `#005FB8` (light) as fallbacks (est.).

Source: [Microsoft Learn: Color](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/color)


## Windows apps and utilities

*(Screenshot `sleek-desktop-app-ui-references-09-winui-3-gallery-settings-page-with-setting-cards-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/app-settings/images/appsettings-layout-navpane-desktop.png -->

> [!example]- Spec: WinUI 3 Gallery settings page
> **What:** Canonical Windows 11 settings page built from setting cards.
> **Layout:** Title bar with back, app icon, "WinUI 3 Gallery", centred search "Search controls and samples...". Left NavigationView (Home, Fundamentals, Design, Accessibility, Controls header, All, Basic input, Collections, Date & time, Dialogs & flyouts, Layout, Media, Menus & toolbars, Motion; Settings selected at bottom). Content: H1 "Settings", section "Appearance & behavior" with cards (App theme + ComboBox "Use system setting"; Navigation style + "Left"; Sound + toggle Off with expander chevron; Manage samples + "Clear recents"/"Remove favorites"), section "About" with app card and version "2.8.0".
> **Palette:** `#F3F3F3` base (Mica), `#FBFBFB` cards, `#E5E5E5` card strokes, `#005FB8` accent (est.).
> **Type:** Segoe UI Variable; H1 28px semibold; section 14px semibold; card title 14px, description 12px grey.
> **Components:** Setting card = icon (20px) + title + description + control right-aligned; 4px vertical gap between cards; expander cards.
> **Why it works:** The pattern scales to dozens of settings and matches the Windows Settings app.
> **Rebuild:** CommunityToolkit `SettingsCard` / `SettingsExpander`: `<controls:SettingsCard Header="App theme" Description="Select which app theme to display" HeaderIcon="{ui:FontIcon Glyph=&#xE790;}"><ComboBox/></controls:SettingsCard>`; stack with `Spacing="4"`.

Source: [Microsoft Learn: App settings](https://learn.microsoft.com/en-us/windows/apps/design/app-settings/guidelines-for-app-settings)

*(Screenshot `sleek-desktop-app-ui-references-10-winui-3-gallery-home-page-with-hero-banner-link-ti.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/microsoft/WinUI-Gallery/HEAD/.github/assets/Screenshot-light.png -->

> [!example]- Spec: WinUI 3 Gallery home
> **What:** Home page of Microsoft's showcase app: hero, link tiles, sample grid.
> **Layout:** NavigationView left with search. Content: hero banner with abstract blue art and text "Windows App SDK 1.6 / WinUI 3 Gallery"; a horizontal row of link tiles overlapping the hero bottom (Getting started, Windows design, WinUI GitHub, Community Toolkit, Template Studio, Code samples) each with icon, title, 2-line text and external-link glyph; "Recently added samples" 3-column grid of cards (colourful 32px icon, title, description, blue "new" dot).
> **Palette:** `#EFF4F9` / `#CFD8E2` hero, `#FDFDFE` cards, `#204683` art (est.), `#005FB8` dots.
> **Type:** Segoe UI Variable; hero title 28px semibold; card titles 14px semibold.
> **Components:** Hero with overlapping tile row; status dot on new items.
> **Why it works:** Home = orientation; tiles bridge the hero and content with overlap.
> **Rebuild:** Hero `Grid` with `Image Stretch="UniformToFill"` + tiles `ScrollViewer HorizontalScrollMode="Enabled"` placed with negative top margin.

Source: [GitHub: microsoft/WinUI-Gallery](https://github.com/microsoft/WinUI-Gallery)

*(Screenshot `sleek-desktop-app-ui-references-11-windows-11-file-explorer-with-acrylic-context-menu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://learn.microsoft.com/en-us/windows/apps/design/style/images/acrylic-transient-context-menu.png -->

> [!example]- Spec: File Explorer acrylic context menu
> **What:** The Windows 11 context menu on acrylic, with shortcuts.
> **Layout:** Tabbed File Explorer window (tab "This PC" + "+"), command bar (New, cut, copy, paste, rename, share, delete, Sort, View, ...), address bar + search, nav pane (Home, account, Desktop, Downloads, Documents, Pictures, Music, Videos with pin glyphs), drive with usage bar. Context menu: View, Sort by, Group by (submenu chevrons), separator, Add a network location, Undo Move (Ctrl+Z), Properties (Alt+Enter), separator, Show more options (Shift+F10).
> **Palette:** `#FFFFFF` window, acrylic menu tinted pink/blue from wallpaper, `#1942C8` / `#B4285A` wallpaper (est.).
> **Type:** Segoe UI Variable 12–14px; shortcuts right-aligned grey.
> **Components:** Menu with icons, separators, right-aligned accelerators.
> **Why it works:** Shortcuts shown inside menus teach power use without a manual.
> **Rebuild:** `<MenuFlyoutItem Text="Undo Move" Icon="Undo"><MenuFlyoutItem.KeyboardAccelerators><KeyboardAccelerator Modifiers="Control" Key="Z"/></MenuFlyoutItem.KeyboardAccelerators></MenuFlyoutItem>` (accelerator text shows automatically).

Source: [Microsoft Learn: Acrylic](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic)

*(Screenshot `sleek-desktop-app-ui-references-12-files-app-for-windows-with-tabs-tags-details-list-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://files.community/screenshots/home/hero-app-light.webp -->

> [!example]- Spec: Files app (Fluent file manager)
> **What:** Open-source Windows file manager in full Fluent style.
> **Layout:** Tabs in the title bar (3 tabs), breadcrumb (Local Disk (C:) > Users > Alex > Downloads), search; command bar (New, cut/copy/paste/rename/share/delete, Extract), sort/group/view controls; sidebar (Home, Pinned folders, Drives tree, Cloud Drives, Network, Settings); details list (Name, Tag, Date modified) with coloured tag chips ("Important" green, "Work" red); dual pane with thumbnail grid; status bar "16 items | 1 item selected | 386.42 MiB".
> **Palette:** `#F9F9F9` / `#ECECEE` Mica layers, `#FDFBFA` content, `#0F6CBD` selection (est.), tag green `#16A34A`, red `#DC2626` (est.).
> **Type:** Segoe UI Variable 12–14px.
> **Components:** Tags with colour dots, tabs in title bar, status bar.
> **Why it works:** Feels native but adds power features (tabs, tags, dual pane) without breaking the Fluent grid.
> **Rebuild:** `TabView` in title bar (`TabView.TabStripHeader`), `BreadcrumbBar`, `CommandBar`, `ListView` with `GridView`-like header; status `Grid` 24px.

Source: [GitHub: files-community/Files](https://files.community)

*(Screenshot `sleek-desktop-app-ui-references-13-files-app-command-palette-with-matched-text-and-ke.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://files.community/screenshots/home/feature-palette-dark.webp -->

> [!example]- Spec: Files command palette (dark)
> **What:** Command palette in the address bar, dark theme.
> **Layout:** Address bar turns into a palette input with accent outline (typed "toggle"); dropdown list of commands with the matched word in bold ("**Toggle** dual pane mode") and keycap shortcuts on the right (Ctrl + Shift + S, Ctrl + B, F11, F12). Selected row has an accent bar on the left and lighter fill.
> **Palette:** `#2C2C2C` list, `#303337` rows, `#60CDFF` accent outline (est.), `#FFFFFF` text, `#6D797E` keycap borders.
> **Type:** Segoe UI Variable 14px; keycaps 12px.
> **Components:** Keycaps as bordered boxes joined by "+".
> **Why it works:** Search + shortcuts in one place; bold match shows why each result appears.
> **Rebuild:** `AutoSuggestBox` with a custom `ItemTemplate`: `TextBlock` with `Run FontWeight="SemiBold"` for the match + `ItemsControl` of `Border CornerRadius="4" BorderThickness="1"` keycaps.

Source: [GitHub: files-community/Files](https://files.community)

*(Screenshot `sleek-desktop-app-ui-references-14-devtoys-developer-utility-app-with-tool-grid-on-da.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/DevToys-app/DevToys/HEAD/assets/hero-screenshot.png -->

> [!example]- Spec: DevToys (dark Fluent)
> **What:** Utility suite home: grouped nav and a grid of tool cards.
> **Layout:** Title bar with back and app name. Left pane: search "Type to search for tools...", All tools (selected), expandable groups (Converters, Encoders / Decoders, Formatters, Generators, Graphic, Testers, Text), footer Support the development, Manage extensions, Settings. Content: header band with a subtle purple texture "Welcome to DevToys" + version; 2-column grid of tool cards (48px icon tile, bold title, 2-line description, pin icon top-right).
> **Palette:** `#202020` base, `#2B2B2B` cards (est.), `#343335` card hover, `#3B2B49` header texture, `#FFFFFF`.
> **Type:** Segoe UI Variable; header 28px bold; card title 14px semibold.
> **Components:** Pin-to-favourites on each tool card.
> **Why it works:** Many small tools become findable via search, groups and pins.
> **Rebuild:** `GridView` with `ItemsWrapGrid MaximumRowsOrColumns="2"`; card `Border CornerRadius="4" Padding="16" Background="{ThemeResource CardBackgroundFillColorDefaultBrush}"`.

Source: [GitHub: DevToys-app/DevToys](https://github.com/DevToys-app/DevToys)

*(Screenshot `sleek-desktop-app-ui-references-15-flow-launcher-on-windows-showing-clipboard-history.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Jack251970/Flow.Launcher.Plugin.ClipboardPlus/HEAD/images/screenshot1_light.png -->

> [!example]- Spec: Flow Launcher with clipboard plugin
> **What:** Keyboard launcher (Raycast-style for Windows) with result list and preview pane.
> **Layout:** Window ~740px: query "cb" with the plugin name as grey ghost text, plugin icon top-right; result list (icon 32px, title, grey subtitle with timestamp + source app, hotkey hint Alt+1..Alt+6 on the right); selected row with accent bar and grey fill; right preview pane with the text and "Words count: 3".
> **Palette:** `#F3F3F3` window (Mica), `#FDFDFD` preview, `#3D64A5` accent (est.), `#D7DEE2` strokes.
> **Type:** Segoe UI Variable; query 20px; titles 14px; subtitles 12px.
> **Components:** Numbered hotkeys per result; ghost completion text.
> **Why it works:** Every result is reachable by one chord; preview avoids opening items.
> **Rebuild:** WPF: borderless `Window` with `WindowChrome`, `TextBox` FontSize 20, `ListBox` with `ItemTemplate` grid `32 / * / Auto`; global hotkey via `RegisterHotKey`.

Source: [GitHub: Jack251970/Flow.Launcher.Plugin.ClipboardPlus](https://github.com/Jack251970/Flow.Launcher.Plugin.ClipboardPlus)


## Tray flyouts and small panels

*(Screenshot `sleek-desktop-app-ui-references-16-eartrumpet-per-app-volume-tray-flyout-above-the-wi.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/File-New-Project/EarTrumpet/HEAD/Graphics/hero.gif -->

> [!example]- Spec: EarTrumpet volume tray flyout
> **What:** Per-app volume mixer flyout opened from the tray (Windows 11 style).
> **Layout:** Flyout anchored bottom-right above the taskbar, ~340px wide: header with device name and collapse chevron; master row (speaker icon, slider, value "100" large); per-app rows (app icon, slider, value; muted rows greyed with a crossed speaker).
> **Palette:** `#152249` acrylic dark tinted by wallpaper, `#2983EF` / `#1751E6` wallpaper bleed, `#FFFFFF` slider fill and text, `#8A94A6` muted (est.).
> **Type:** Segoe UI Variable; device 14px; values 20px for master, 16px rows.
> **Components:** Slider thumb as a vertical pill; numeric value right-aligned with fixed width.
> **Why it works:** One row per app, big numbers, no chrome: matches the Windows Quick Settings feel.
> **Rebuild:** Borderless window, acrylic (`DesktopAcrylicBackdrop` / WPF UI `Acrylic`), positioned using `SHAppBarMessage(ABM_GETTASKBARPOS)` and the work area; close on deactivate. See [[Desktop and Tray App UI References]] for the full flyout pattern.

Source: [GitHub: File-New-Project/EarTrumpet](https://github.com/File-New-Project/EarTrumpet)

*(Screenshot `sleek-desktop-app-ui-references-17-twinkle-tray-monitor-brightness-flyout-and-dark-se.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/xanderfrangos/twinkle-tray/gh-pages/assets/img/tt-screenshot-w11.jpg -->

> [!example]- Spec: Twinkle Tray brightness flyout and settings
> **What:** Monitor brightness tray app: flyout with one slider per monitor plus a settings window.
> **Layout:** Flyout bottom-right: 3 monitor rows (monitor icon + name + slider + value 42/96/39), footer "Adjust Brightness" + icons (link, display off, settings). Settings window: left nav (General, Monitor Settings selected, DDC/CI Features, Time Adjustments, Hotkeys & Shortcuts, Updates), content "All Displays" with per-monitor info blocks (name, internal name, method DDC/CI with green check, brightness, range).
> **Palette:** `#272B33` settings, `#1A1F31` flyout acrylic, `#4665AC` slider accent (est.), `#22C55E` OK check.
> **Type:** Segoe UI Variable; flyout names 12px; values 16px.
> **Components:** Flyout footer action row; diagnostic info in settings.
> **Why it works:** The flyout does the job in one glance; detail lives in settings.
> **Rebuild:** Electron/WPF: transparent window + blur; slider `Slider Width="200" TickFrequency="1" IsMoveToPointEnabled="True"`.

Source: [GitHub: xanderfrangos/twinkle-tray](https://github.com/xanderfrangos/twinkle-tray)

*(Screenshot `sleek-desktop-app-ui-references-18-cap-screen-recorder-floating-panel-with-source-cam.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/CapSoftware/Cap/refs/heads/main/apps/web/public/landing-cover.png -->

> [!example]- Spec: Cap screen recorder panel
> **What:** Small floating control panel for a screen recorder (Tauri app).
> **Layout:** White panel ~280px with 16–20px radius: logo + gear; segmented Screen / Window; "Camera" label + select row ("Opal C1", "On" in blue); "Microphone" label + select row ("No Audio", "Off" in red); full-width blue "Start Recording"; text link "Open Cap on Web". Background shows the editor with a transcript.
> **Palette:** `#FFFFFF`, `#F3F4F6` rows (est.), `#4785FF` primary (est.), `#EF4444` off state, `#6B7280` labels.
> **Type:** Inter / SF; labels 13px grey; values 14px.
> **Components:** State words (On/Off) coloured inside the select rows.
> **Why it works:** Everything needed before recording, nothing else; state is readable at a glance.
> **Rebuild:** Tauri window `decorations:false, transparent:true`; panel `rounded-2xl bg-white shadow-2xl p-4 w-72 space-y-3`.

Source: [GitHub: CapSoftware/Cap](https://github.com/CapSoftware/Cap)

*(Screenshot `sleek-desktop-app-ui-references-19-stats-macos-menu-bar-app-popovers-for-cpu-gpu-ram-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.mac-stats.com/assets/images/popups.png -->

> [!example]- Spec: Stats macOS menu bar popovers
> **What:** Seven menu-bar popovers of a system monitor, light and dark.
> **Layout:** Row of ~280px popovers: CPU (ring gauges for system/user/idle, usage history chart, details list, top processes), GPU, RAM (gauge + segmented usage bar), Network (up/down speeds, history bars), Battery (battery icon, %, details), Sensors (long temperature list), Combined modules.
> **Palette:** `#FFFFFF` / `#565657` popovers, `#6E80BC` charts (est.), `#BA99B8`, `#22C55E` battery.
> **Type:** SF Pro 11–13px; numbers tabular.
> **Components:** Ring gauges, mini histories, label/value rows, top-5 process lists.
> **Why it works:** Each popover follows the same structure (summary → chart → details → processes).
> **Rebuild:** SwiftUI `MenuBarExtra(...).menuBarExtraStyle(.window)`; rings `Circle().trim(from:0,to:p).stroke(lineWidth:6)`.

Source: [GitHub: exelban/stats](https://github.com/exelban/stats)

*(Screenshot `sleek-desktop-app-ui-references-20-ice-macos-menu-bar-manager-with-hidden-sections-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/4423085c-4e4b-4f3d-ad0f-90a217c03470 -->

> [!example]- Spec: Ice menu bar manager settings
> **What:** macOS menu bar organiser: zones plus a settings window.
> **Layout:** Top: the menu bar split into labelled zones "Always Hidden" (red), "Hidden" (yellow), "Visible" (green). Settings window: traffic lights, sidebar with large "Ice" title and items (General selected, Menu Bar Layout, Menu Bar Appearance, Hotkeys, Advanced, Updates, About); content "General" with grouped rows (title + grey description + switch/popup right).
> **Palette:** `#2E323A` window, `#46494C` selected item, `#7A7B80` text secondary, zone colours red/yellow/green.
> **Type:** SF Pro 13px; descriptions 11px.
> **Components:** Grouped form sections (macOS `Form` with `.grouped` style).
> **Why it works:** Uses system components entirely, so it looks native and needs little design.
> **Rebuild:** SwiftUI `NavigationSplitView` + `Form { Toggle("Launch at login", isOn:$x) }.formStyle(.grouped)`.

Source: [GitHub: jordanbaird/Ice](https://github.com/jordanbaird/Ice)

*(Screenshot `sleek-desktop-app-ui-references-21-ice-bar-showing-hidden-menu-bar-icons-in-a-strip-b.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/f1429589-6186-4e1b-8aef-592219d49b9b -->

> [!example]- Spec: Ice Bar secondary strip
> **What:** A secondary bar that reveals hidden menu bar icons below the real menu bar.
> **Layout:** macOS menu bar top-right (Bluetooth, Wi-Fi, battery 79%, clock); beneath, a dark rounded strip with hidden status items (CPU/RAM mini graphs, icons).
> **Palette:** `#1E1E1E` strip at ~85% opacity (est.), purple wallpaper.
> **Type:** SF Pro 12px.
> **Components:** Floating strip aligned to the right edge.
> **Why it works:** Solves notch overflow with a familiar-looking bar.
> **Rebuild:** `NSPanel` with `.nonactivatingPanel`, `level = .statusBar`, corner radius 8.

Source: [GitHub: jordanbaird/Ice](https://github.com/jordanbaird/Ice)


## Command bars and launchers

*(Screenshot `sleek-desktop-app-ui-references-22-notion-calendar-command-menu-with-single-key-short.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/spoqsaf9291f/2ItBjFZd3R2I67mzVoTASl/72d8bd113282cacf75c742070e510e18/command-bar.png -->

> [!example]- Spec: Notion Calendar command menu
> **What:** Command palette with single-letter shortcuts.
> **Layout:** White palette ~620px: input "Type a command...", rows "Share availabilities... S", "Meet with... F", "Show Notion database... O"; selected row grey with a 4px blue left bar; single-key chips right. Overlay: dark keycaps "⌘ / Ctrl" + "K".
> **Palette:** `#FFFFFF`, `#F5F5F5` selected, `#2383E2` accent bar (est.), `#3B3C3C` keycaps.
> **Type:** Inter; rows 18px in this illustration (app ~14px).
> **Components:** One-letter shortcuts shown per action.
> **Why it works:** Calm, big type; every action has a memorable key.
> **Rebuild:** Row `relative px-6 h-14 flex items-center aria-selected:bg-neutral-100 aria-selected:before:absolute aria-selected:before:left-0 aria-selected:before:inset-y-0 aria-selected:before:w-1 aria-selected:before:bg-blue-500`.

Source: [Notion: Calendar product page](https://www.notion.com/product/calendar)

*(Screenshot `sleek-desktop-app-ui-references-23-notion-calendar-day-view-with-tinted-events-and-dr.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/spoqsaf9291f/3gsh1imLdjdG5xSZ3Tuq7L/c74e3b3cb334171f0b2e296a44850a67/time-drag.png -->

> [!example]- Spec: Notion Calendar drag to reschedule
> **What:** Day view with tinted event blocks; one being dragged.
> **Layout:** Black background (marketing crop); red day badge "17"; hour labels left; events as blocks with a 4px left colour bar and tinted fill (blue solid "Q4 results share", light-blue "Coffee Chat", green "Prep for All Hands", yellow "Lunch with Rob"); dragged copy outlined with a grab cursor.
> **Palette:** `#31A3E3` blue, `#E2F9FF` light blue, `#D1F1D9` green, `#FAECBB` yellow, `#EB5757` day badge (est.).
> **Type:** Inter; event title 14px semibold; time 13px.
> **Components:** Left colour bar + tint = calendar colour; time inline.
> **Why it works:** Tint + bar keeps text dark and readable while colour still identifies the calendar.
> **Rebuild:** Event `border-l-4 border-sky-500 bg-sky-50 text-sky-900 rounded-md px-2 py-1`.

Source: [Notion: Calendar product page](https://www.notion.com/product/calendar)

*(Screenshot `sleek-desktop-app-ui-references-24-zed-code-editor-with-agent-panel-and-rust-source-o.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://zed.dev/img/home/og.webp -->

> [!example]- Spec: Zed editor with agent panel
> **What:** Native GPU-rendered editor with an AI agent panel.
> **Layout:** Marketing frame (dark grid, logo, italic serif headline). Editor window: title bar with branch, left agent panel (prompt, "Thinking" notes, file reads), right code editor with tabs (thread_view.rs, gpui.rs, zed.rs active), breadcrumb path, Rust code.
> **Palette:** `#0D0F13` frame, `#32353F` window, `#292D32` panels, `#C8CCD4` code text (est.), `#9AB6FF` headline (est.).
> **Type:** Zed Plex Mono / Lilex for code (est.); italic serif headline in marketing.
> **Components:** Agent transcript beside code; compact tabs.
> **Why it works:** Very low chrome; panels are separated by 1px lines and slight tone changes only.
> **Rebuild:** Two `div`s with `border-r border-white/5`; tabs `h-8 text-xs px-3 border-r border-white/5 data-[active]:bg-white/5`.

Source: [Zed: homepage](https://zed.dev)

*(Screenshot `sleek-desktop-app-ui-references-25-lapce-code-editor-with-file-explorer-completion-po.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/lapce/lapce/blob/master/extra/images/screenshot.png?raw=true -->

> [!example]- Spec: Lapce editor (Rust)
> **What:** Native code editor with VS Code-like structure.
> **Layout:** Left icon tabs, "Open Editors" and "File Explorer" tree with coloured file-type icons; tabs (editor.rs, doc.rs, Settings); Rust code with completion popup (kind icons f/v); terminal panel; status bar (red "Insert" mode badge, branch "master", errors 0, "Ln 1130, Col 18, Char 41964", LF, Rust).
> **Palette:** `#292C33` editor, `#22252A` panels, `#060607` frame, `#E06C75` mode badge (est.).
> **Type:** Inter 12px UI; mono 13px code.
> **Components:** Mode badge in status bar; completion kind icons.
> **Why it works:** Familiar layout with clear tone steps between panels.
> **Rebuild:** Status bar `h-6 text-[11px] flex items-center gap-3 px-2 bg-[#21252B]`.

Source: [GitHub: lapce/lapce](https://github.com/lapce/lapce)

*(Screenshot `sleek-desktop-app-ui-references-26-warp-terminal-with-agent-conversation-and-inline-c.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/9976b2da-2edd-4604-a36c-8fd53719c6d4 -->

> [!example]- Spec: Warp terminal agent and diff review
> **What:** Terminal with an AI agent and a code review pane.
> **Layout:** Window over a grid background with logo. Title bar search "Search sessions, agents, files...", diff stats "+413 -56". Left: agent conversation blocks with green checks and file paths. Right: "Uncommitted changes" with Commit button; diff with red/green lines and an inline comment box ("References should now be called..." + blue "Comment").
> **Palette:** `#252B2D` panels, `#1F2123` editor, `#314A83` selection, `#2EA043` added / `#F85149` removed (est.).
> **Type:** Mono 13px; UI 12px.
> **Components:** Blocks (command + output as a unit); inline review comments.
> **Why it works:** Terminal output becomes structured, reviewable units.
> **Rebuild:** Block `rounded-md border border-white/5 p-3 space-y-1`; diff rows `bg-green-500/10` / `bg-red-500/10`.

Source: [GitHub: warpdotdev/Warp](https://github.com/warpdotdev/Warp)

*(Screenshot `sleek-desktop-app-ui-references-27-wave-terminal-with-tiled-blocks-for-terminal-chart.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/wavetermdev/waveterm/HEAD/assets/wave-screenshot.webp -->

> [!example]- Spec: Wave terminal tiled workspace
> **What:** Terminal with tiled widgets (terminal, CPU chart, tips, web, help, file preview, AI chat).
> **Layout:** Tab bar; tiled grid of blocks each with a small header (icon, title, controls); focused block outlined in green; right icon rail of widgets.
> **Palette:** `#131215` frame, `#272828` block headers, `#58C142` focus green (est.), `#555854` borders.
> **Type:** Inter 12px; mono 12px.
> **Components:** Block headers with consistent controls.
> **Why it works:** Uniform block frames make a busy layout navigable.
> **Rebuild:** CSS grid with `grid-template-areas`; blocks `border border-white/10 rounded-md focus-within:border-green-500`.

Source: [GitHub: wavetermdev/waveterm](https://github.com/wavetermdev/waveterm)


## macOS and cross-platform apps

*(Screenshot `sleek-desktop-app-ui-references-28-things-3-sidebar-with-inbox-today-upcoming-anytime.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://static.culturedcode.com/things/videos/2026-06-25-meet-things-remastered-2/meettheallnewthings-poster-e.jpg -->

> [!example]- Spec: Things 3 sidebar (poster)
> **What:** The famous Things sidebar shown large in a tilted poster.
> **Layout:** Window with traffic lights (outlined); sidebar list: Inbox (blue tray icon), Today (yellow star), Upcoming (red calendar), Anytime (teal stack), Someday (beige box); content header with blue circle progress icon and a title.
> **Palette:** `#F5F6F8` sidebar, `#FFFFFF` content, `#1A7CF9` Inbox, `#FFD60A` star, `#FF3B30` Upcoming, `#30B0C7` Anytime (est.).
> **Type:** SF Pro Rounded-like bold for nav in the poster; app uses SF Pro 13–14px.
> **Components:** Coloured glyph per smart list; no other colour in the chrome.
> **Why it works:** Colour = meaning (each list has its colour), the rest is white space.
> **Rebuild:** SwiftUI `List { Label("Today", systemImage:"star.fill").foregroundStyle(.yellow) }.listStyle(.sidebar)`.

Source: [Cultured Code: Things](https://culturedcode.com/things/)

*(Screenshot `sleek-desktop-app-ui-references-29-1password-8-watchtower-security-score-gauge-and-st.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/2h488pz7kgfv/igUi4bNQaHl3maRpPwyJF/973e964673d04df8ac3bc43928621712/universal-watchtower-product-ui-1248x832.webp -->

> [!example]- Spec: 1Password 8 Watchtower
> **What:** Security dashboard inside a password manager.
> **Layout:** Sidebar: account switcher, Profile, All Items, Favorites, Watchtower (selected with a blue outline pill), CATEGORIES, VAULTS (Private, Family, Kids with shared icons), Archive, Recently Deleted. Toolbar: back/forward, search, blue "+ New Item". Content: H1 "Watchtower" + explanation + "Share My Score"; semicircle gauge "1127 FANTASTIC" (teal-to-blue gradient); "Overall Password Strength" green bar; stat cards "4 Passkeys available", "6 Two-factor authentication" each with "Show Items →".
> **Palette:** `#F7F7F7` sidebar, `#FFFFFF`, `#0572EC` blue (est.), `#1BA27A` → `#2E6BE6` gauge (est.), `#3CB043` strength.
> **Type:** SF Pro; H1 22px bold; stats 32px.
> **Components:** Score gauge; stat cards with action links.
> **Why it works:** Turns security hygiene into a score and short to-do cards.
> **Rebuild:** Gauge SVG arc `stroke-dasharray`; cards `rounded-xl border p-4` with number `text-3xl font-semibold`.

Source: [1Password: Password manager product page](https://1password.com/product/password-manager)

*(Screenshot `sleek-desktop-app-ui-references-30-1password-browser-extension-popup-with-password-ge.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/2h488pz7kgfv/68OWsfIIKneBAYdDiVVRZk/74962969041dce66c559caaa3ee17bfc/universal-password-generator-product-ui-1248x832.webp -->

> [!example]- Spec: 1Password browser popup with generator
> **What:** Extension popup: suggestions list + password generator.
> **Layout:** Header: account, search, blue "+ New Item". Left list: Suggestions dropdown, selected "Generate Password nytimes.com" (blue filled row), Identity. Right: Copy, refresh icon, blue Autofill; generated password with coloured characters (digits blue, symbols red); green strength line; rows Type (Random Password stepper), Characters slider + "20", Numbers toggle on, Symbols toggle on, "Use as default" off.
> **Palette:** `#FFFFFF`, `#0572EC` blue, `#E5484D` symbols, `#1F9D55` strength (est.).
> **Type:** SF Pro / Inter 13px; password in mono.
> **Components:** Character-class colouring in the password; inline steppers.
> **Why it works:** Colouring helps people read passwords; controls are all visible.
> **Rebuild:** Split password chars: `/\d/` → `text-blue-600`, `/[^A-Za-z0-9]/` → `text-red-500`.

Source: [1Password: Password manager product page](https://1password.com/product/password-manager)

*(Screenshot `sleek-desktop-app-ui-references-31-1password-share-a-link-to-this-item-dialog-with-ex.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/2h488pz7kgfv/7hpZonYmcCeIrwF6RZRG9M/2a3735cb95d35414a0eef195acdd944a/universal-item-sharing-product-ui-1248x832.webp -->

> [!example]- Spec: 1Password share link dialog
> **What:** Sharing dialog with expiry, recipients and one-time view.
> **Layout:** App dimmed behind. Dialog ~300px: title + close, item row (logo, name, email), "Link expires after" popup "7 days" and "Available to" popup "Only some people...", email token + "+ Add email", hint, checkbox "Can be viewed only 1 time per person", footer "Share Link" (ghost with icon) and "Copy Link" (blue).
> **Palette:** `#FFFFFF`, `#B8B5B6` dimmed app, `#0572EC` primary.
> **Type:** SF Pro 13px.
> **Components:** Native popup buttons; token field.
> **Why it works:** Safe defaults (7 days, specific people) with clear wording.
> **Rebuild:** SwiftUI `.sheet` with `Picker` (menu style), `Toggle(.checkbox)`.

Source: [1Password: Password manager product page](https://1password.com/product/password-manager)

*(Screenshot `sleek-desktop-app-ui-references-32-dia-browser-window-with-minimal-toolbar-and-editor.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.sanity.io/images/e5fj2khm/production/0e06e3b0397bb8e9737cbe96ad6170e9e43844d5-2282x1516.png -->

> [!example]- Spec: Dia browser minimal chrome
> **What:** AI browser with almost no chrome.
> **Layout:** Window with a thin mint focus outline; toolbar: sidebar toggle, back/forward, reload, breadcrumb "Made with Dia / The Friday Brief - April 17", share icon. Content: an editorial page (yellow serif title over a painting, vertical date/time text). "Made with Dia" pill bottom-right.
> **Palette:** `#F7F7F7` chrome, `#000000` frame, `#B5E3C8` focus outline (est.).
> **Type:** SF Pro 12px chrome; serif in content.
> **Components:** Breadcrumb title instead of URL bar.
> **Why it works:** Chrome is reduced to one 36px row, giving the page nearly the whole window.
> **Rebuild:** Toolbar `h-9 flex items-center gap-2 px-3 text-xs text-neutral-500`.

Source: [Dia: homepage](https://www.diabrowser.com)

*(Screenshot `sleek-desktop-app-ui-references-33-dia-browser-with-horizontal-favicon-tabs-and-a-sli.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.sanity.io/images/e5fj2khm/production/686bbe82168ca24ae80bd375a54dcd5d84cec1e4-1744x1191.png -->

> [!example]- Spec: Dia with tabs and slide deck
> **What:** Browser window showing tabs and a generated slide deck.
> **Layout:** macOS window with a horizontal tab strip of small favicon + text tabs, breadcrumb, Share and blue "Chat" buttons; left slide thumbnails, main slide "Introducing Decks" (blue second word), black "Present" button bottom-left.
> **Palette:** `#FFFFFF`, `#F6F6F6` chrome, `#0A84FF` blue, `#090909` Present.
> **Type:** SF Pro; slide 40px semibold.
> **Components:** Compact tabs with truncation.
> **Why it works:** Neutral chrome, one blue action.
> **Rebuild:** Tab `max-w-[120px] truncate h-7 px-2 text-xs rounded-md data-[active]:bg-white`.

Source: [Dia: homepage](https://www.diabrowser.com)

*(Screenshot `sleek-desktop-app-ui-references-34-two-dia-browser-windows-with-pink-and-mint-tinted-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.sanity.io/images/e5fj2khm/production/a7d00e4699171e3827f316d9b89642504154c443-1096x711.png -->

> [!example]- Spec: Dia profiles with tinted sidebars
> **What:** Two browser windows for two profiles, each with a tinted sidebar.
> **Layout:** Back window "Work" tinted pink; front "Personal" tinted mint. Sidebar: profile switcher, pinned favicon tiles (3 large squares), vertical tab list (selected tab white pill), "+ New Tab", Files at bottom. Content: article "Ischia The Volcanic Island" with a bordered 2x2 stats table.
> **Palette:** `#F9E1E1` work tint, `#DDF3E6` personal tint (est.), `#FFFFFF` content.
> **Type:** SF Pro 12px sidebar; article H1 28px bold.
> **Components:** Profile colour applied to the whole sidebar.
> **Why it works:** You always know which profile you are in without reading anything.
> **Rebuild:** CSS var per profile `--profile-tint`; sidebar `background:color-mix(in srgb,var(--profile-tint) 25%,white)`.

Source: [Dia: homepage](https://www.diabrowser.com)

*(Screenshot `sleek-desktop-app-ui-references-35-unigram-telegram-client-for-windows-with-chat-list.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/unigramdev/Unigram/HEAD/Screenshots/Screen.light.png -->

> [!example]- Spec: Unigram (Telegram for Windows)
> **What:** Fluent messaging client: chat list with stories and folders, chat view.
> **Layout:** Title bar "Telegram"; stories row of avatars with rings; search; folder tabs (All Chats selected pill, Groups 6, WORK 2, Bots); chat rows (48px avatar, name, preview, time, unread badge); chat pane with patterned green wallpaper, white/green bubbles with reactions, a checklist message, composer pill with emoji and blue mic button.
> **Palette:** `#F3F3F3` list, `#86B08B` / `#C3CEAB` wallpaper, `#FFFFFF` bubbles, `#E1FEC6` outgoing (est.), `#3390EC` accent (est.).
> **Type:** Segoe UI Variable 14px; previews 13px grey.
> **Components:** Folder tabs with counts; reaction chips.
> **Why it works:** Native Fluent chrome with Telegram's identity only in content.
> **Rebuild:** `ListView` with `ItemTemplate` grid `48 / * / Auto`; `PersonPicture` for avatars; `InfoBadge` for unread.

Source: [GitHub: unigramdev/Unigram](https://github.com/unigramdev/Unigram)

*(Screenshot `sleek-desktop-app-ui-references-36-spacedrive-cross-platform-file-explorer-with-thumb.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/spacedriveapp/spacedrive/HEAD/docs/public/SDGridView.webp -->

> [!example]- Spec: Spacedrive file explorer (dark)
> **What:** Cross-platform file manager (Tauri) in dark mode.
> **Layout:** Sidebar: "All Devices" dropdown, locations, Devices, Locations, footer (Sync, Jobs, Customize, Settings). Toolbar: back/forward, path "Downloads", search, tags, "Views". Grid of thumbnails with filename + size; selected item has blue label. Right inspector: preview, filename, sections DETAILS / DATES / STORAGE / TAGS with small-caps labels.
> **Palette:** `#1C1C25` panels, `#14131A` grid bg, `#3F3F4B` borders, `#2599FF` selection (est.).
> **Type:** Inter 12px; small-caps section labels 10px.
> **Components:** Inspector with grouped metadata.
> **Why it works:** Media-first grid plus inspector, like Finder's gallery view done in a web stack.
> **Rebuild:** `grid grid-cols-[220px_1fr_280px]`; thumbs `grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-4`.

Source: [GitHub: spacedriveapp/spacedrive](https://github.com/spacedriveapp/spacedrive)

*(Screenshot `sleek-desktop-app-ui-references-37-beekeeper-studio-sql-editor-with-table-list-and-re.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/279769/203650152-4a34af1f-8a38-47cf-a273-d34d1c84feeb.png -->

> [!example]- Spec: Beekeeper Studio SQL client
> **What:** Database client: entities list, query editor, results grid.
> **Layout:** Left rail icons; connection select; Filter; PINNED (2) and ENTITIES (22) lists with yellow table icons; tabs with close; SQL editor; Save + yellow "Run" split button; results grid; bright blue status bar ("[DEV] local Sqlite", Result 1, 1000 rows, 0.045 seconds, Download).
> **Palette:** `#181818` panels, `#010101` editor, `#F7C948` run (est.), `#2F9BF0` status bar (est.).
> **Type:** Inter 12px; mono 13px.
> **Components:** Coloured status bar showing environment.
> **Why it works:** The status bar colour warns which database you are on.
> **Rebuild:** Status bar `h-7 bg-sky-500 text-white text-xs flex items-center gap-4 px-3`; use red for production.

Source: [GitHub: beekeeper-studio/beekeeper-studio](https://github.com/beekeeper-studio/beekeeper-studio)

*(Screenshot `sleek-desktop-app-ui-references-38-superhuman-go-inline-suggestion-popover-correcting.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/vwfkeyj6n9ac/11sX23AwujdMh1r7DhwRjG/a4aaed695be871cd91ebc8df4a4ab16c/card-go-inline-suggestions-bento-21x9-dark-2x__1_.png -->

> [!example]- Spec: Superhuman inline AI suggestion
> **What:** Small AI suggestion popover inside another app.
> **Layout:** Document with an underlined phrase; white popover ~340px with 16px radius: label "Average response time" + info icon, actions (check, X, more), inline diff "48 hours" struck through red → "36 hours" purple, footer "Knowledge Checker · 2 sources".
> **Palette:** `#FFFFFF`, `#E5484D` removed, `#7C3AED` inserted (est.), `#6B7280` meta.
> **Type:** Inter 14px; meta 12px.
> **Components:** Inline diff; source count.
> **Why it works:** Suggests a change, shows evidence, accepts in one click.
> **Rebuild:** `<del class="text-red-500">48 hours</del> <ins class="text-violet-600 no-underline">36 hours</ins>`.

Source: [Superhuman: homepage](https://superhuman.com)

*(Screenshot `sleek-desktop-app-ui-references-39-discord-voice-call-stage-with-live-stream-and-part.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.prod.website-files.com/6257adef93867e50d84d30e2%2F6763b611120b46189e164b4a_Discord_Website_Refresh_EN-poster-00001.jpg -->

> [!example]- Spec: Discord call stage
> **What:** Call layout: one large stream tile and participant tiles.
> **Layout:** Large 16:9 stream tile with red "LIVE" pill top-right and a presenter label chip bottom-left; row of 3 tiles below (avatar on purple, webcam, avatar on lavender) with name chips; all 16px radius.
> **Palette:** `#ED4245` LIVE (est.), `#7B5BE0` purple tile (est.), `#B7C0F0` lavender, green gradient backdrop.
> **Type:** gg sans 14px name chips.
> **Components:** Name chips on dark translucent background.
> **Why it works:** Big focus tile + small tiles is the clearest call hierarchy.
> **Rebuild:** `grid grid-cols-3 gap-2` under `aspect-video rounded-2xl`; chip `absolute bottom-3 left-3 rounded-md bg-black/50 px-2 text-sm text-white`.

Source: [Discord: homepage](https://discord.com)

## Patterns across these references

| Pattern | Seen in | Use it for |
|---|---|---|
| Mica base + lighter content layer with 8px top-left corner | Windows 11 guidance, WinUI Gallery, Files | Every Windows 11 main window |
| Acrylic only on transient surfaces | File Explorer menus, EarTrumpet, Twinkle Tray | Flyouts, menus, tray panels |
| 8px containers / 4px controls | Fluent geometry | Consistent corner language |
| Setting cards with 4px gaps | WinUI Gallery, DevToys, Files | Settings pages |
| Accent only on selection pill, toggles and primary button | All Fluent screens | Keeping accent meaningful |
| Palette with bold match + keycaps | Files, Notion Calendar, Flow Launcher | Command palettes |
| Numbered result hotkeys | Flow Launcher | Launchers and pickers |
| One row per thing with big numbers | EarTrumpet, Twinkle Tray, Stats | Tray flyouts and menu bar popovers |
| Colour in glyphs only | Things, 1Password, Ice | macOS-style sidebars |
| Environment-coloured status bar | Beekeeper Studio | Tools that touch prod vs dev |
| Per-profile tint | Dia | Multi-account apps |
| Inspector panel for selection details | Spacedrive, Trigger.dev, Zed | Media and data tools |

## Worked example
**Rebuild an EarTrumpet/Quick Settings-style tray flyout (image d13) for an example per-game FPS-limit utility in WinUI 3, with Fluent motion timings.** Chosen because tray flyouts are the most common desktop-utility surface and this one shows every sleek rule at small size.

**Layout:** 360px wide, auto height, 8px radius, Acrylic backdrop; header row (title + settings button); one row per game (icon 24px, name, slider 30–240, value 48px right-aligned, tabular digits); footer with "Open app" link. Opens above the tray with a 167ms slide+fade (`cubic-bezier(0,0,0,1)`), closes on deactivate.

Not run — check before use.
```xml
<!-- FlyoutWindow.xaml (WinUI 3, Windows App SDK 1.6+) -->
<Window x:Class="FpsTray.FlyoutWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Window.SystemBackdrop><DesktopAcrylicBackdrop/></Window.SystemBackdrop>
  <Grid x:Name="Root" Padding="16" RowSpacing="12">
    <Grid.RowDefinitions><RowDefinition Height="Auto"/><RowDefinition Height="*"/><RowDefinition Height="Auto"/></Grid.RowDefinitions>
    <Grid.RenderTransform><TranslateTransform x:Name="Slide" Y="12"/></Grid.RenderTransform>

    <Grid>
      <TextBlock Text="Frame limits" Style="{StaticResource BodyStrongTextBlockStyle}" VerticalAlignment="Center"/>
      <Button HorizontalAlignment="Right" Style="{StaticResource SubtleButtonStyle}" ToolTipService.ToolTip="Settings (Ctrl+,)">
        <FontIcon Glyph="&#xE713;" FontSize="16"/>
      </Button>
    </Grid>

    <ItemsRepeater Grid.Row="1" ItemsSource="{x:Bind Games}">
      <ItemsRepeater.Layout><StackLayout Spacing="4"/></ItemsRepeater.Layout>
      <ItemsRepeater.ItemTemplate>
        <DataTemplate x:DataType="local:GameLimit" xmlns:local="using:FpsTray">
          <Grid ColumnSpacing="12" Padding="8" CornerRadius="4"
                Background="{ThemeResource CardBackgroundFillColorDefaultBrush}">
            <Grid.ColumnDefinitions><ColumnDefinition Width="24"/><ColumnDefinition Width="*"/><ColumnDefinition Width="48"/></Grid.ColumnDefinitions>
            <Image Source="{x:Bind Icon}" Width="24" Height="24"/>
            <StackPanel Grid.Column="1" Spacing="2">
              <TextBlock Text="{x:Bind Name}" Style="{StaticResource CaptionTextBlockStyle}"/>
              <Slider Minimum="30" Maximum="240" StepFrequency="1" Value="{x:Bind Limit, Mode=TwoWay}"
                      AutomationProperties.Name="{x:Bind Name}"/>
            </StackPanel>
            <TextBlock Grid.Column="2" Text="{x:Bind Limit, Mode=OneWay}" FontSize="20" FontWeight="SemiBold"
                       HorizontalAlignment="Right" VerticalAlignment="Center"
                       Typography.NumeralAlignment="Tabular"/>
          </Grid>
        </DataTemplate>
      </ItemsRepeater.ItemTemplate>
    </ItemsRepeater>

    <HyperlinkButton Grid.Row="2" Content="Open FPS Tray" HorizontalAlignment="Left"/>
  </Grid>
</Window>
```
```csharp
// FlyoutWindow.xaml.cs — show near the tray with Fluent entrance timing. Not run — check before use.
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media.Animation;
using Windows.Graphics;

public sealed partial class FlyoutWindow : Window
{
    public FlyoutWindow()
    {
        InitializeComponent();
        var presenter = OverlappedPresenter.CreateForContextMenu(); // no title bar, no resize
        AppWindow.SetPresenter(presenter);
        AppWindow.IsShownInSwitchers = false;
        Activated += (_, e) => { if (e.WindowActivationState == WindowActivationState.Deactivated) AppWindow.Hide(); };
    }

    public void ShowAboveTray()
    {
        var area = DisplayArea.GetFromWindowId(AppWindow.Id, DisplayAreaFallback.Primary).WorkArea;
        const int w = 360, h = 420, margin = 12;
        AppWindow.MoveAndResize(new RectInt32(area.X + area.Width - w - margin, area.Y + area.Height - h - margin, w, h));
        AppWindow.Show();
        Activate();

        var ease = new CubicBezierEase { ControlPoint1 = new(0, 0), ControlPoint2 = new(0, 1) }; // cubic-bezier(0,0,0,1)
        var slide = new DoubleAnimation { From = 12, To = 0, Duration = TimeSpan.FromMilliseconds(167), EasingFunction = ease };
        var fade  = new DoubleAnimation { From = 0, To = 1, Duration = TimeSpan.FromMilliseconds(167), EasingFunction = ease };
        Storyboard.SetTarget(slide, Slide); Storyboard.SetTargetProperty(slide, "Y");
        Storyboard.SetTarget(fade, Root);   Storyboard.SetTargetProperty(fade, "Opacity");
        var sb = new Storyboard(); sb.Children.Add(slide); sb.Children.Add(fade); sb.Begin();
    }
}
```
**Adapting it:** `OverlappedPresenter.CreateForContextMenu` and DPI scaling of the 360px width should be checked on your Windows App SDK version; position for a top or side taskbar too (see [[Tray Startup Single Instance and Hotkeys]]). WPF version: borderless `Window` with WPF UI's `FluentWindow` + `WindowBackdropType="Acrylic"`. Respect "Animation effects" off in Windows settings (`UISettings.AnimationsEnabled`).

## FAQ
**Mica or Acrylic for my main window?** Mica. Acrylic costs more GPU and is meant for transient surfaces; Mica samples the wallpaper once (Microsoft Learn, checked 2026-11-30).

**Can WPF look like this?** Yes: .NET 9+ ships a Fluent theme for WPF, and the WPF UI library provides `FluentWindow`, Mica/Acrylic backdrops and NavigationView-like controls. Check versions in [[Modern Windows Look and Fluent Design]].

**What font should a Windows app use?** Segoe UI Variable (system). Do not ship Inter for a native Windows app; it reads as "web app".

**How do I make an Electron/Tauri app feel native?** Use the OS font stack, native title-bar overlay (Electron `titleBarOverlay`; Tauri `decorations:false` + custom drag region), system accent colour, 8px window radius on Windows 11, and Mica via `backgroundMaterial: 'mica'` (Electron on Windows 11; **check current Electron docs**).

**Where should settings live?** A settings page in the main window (setting cards), opened from the tray flyout's gear and with `Ctrl+,`.

**What size is a tray flyout?** About 320–380px wide; height fits content up to ~60% of the work area, then scroll.

## Pitfalls
- **Acrylic on the whole app window.** Fix: Mica for windows, Acrylic for flyouts.
- **Mixed corner radii (2px, 6px, 12px).** Fix: 8px containers, 4px controls.
- **Custom title bar without drag regions or caption buttons.** Fix: use `SetTitleBar` / `WindowChrome` and test snap layouts (hover maximise).
- **Accent colour hardcoded.** Fix: use the system accent resources so the app matches the user's Windows colour.
- **Tray flyout that does not close on focus loss.** Fix: hide on `Deactivated`.
- **Web fonts in a native app.** Fix: Segoe UI Variable (Windows), SF Pro (macOS) via system font.
- **Animations ignoring the OS setting.** Fix: check `UISettings.AnimationsEnabled` / `prefers-reduced-motion`.

## Unverified / changes fast
- WinUI API names (`MicaBackdrop`, `DesktopAcrylicBackdrop`, `TitleBar` control, `OverlappedPresenter.CreateForContextMenu`) depend on Windows App SDK version; confirm against current docs.
- Electron `backgroundMaterial` support and options (**unverified**, check electronjs.org).
- Images of third-party apps are from their READMEs or sites on 2026-11-30 and may show older versions.
- Things "2026 remastered" poster: the image file is from culturedcode.com's current Things page; feature details not checked.

## Real-world references
- Microsoft Learn: Materials, Mica, Acrylic, Layering, Geometry, Motion, NavigationView, Title bar, App settings guidance — https://learn.microsoft.com/en-us/windows/apps/design/ (checked 2026-11-30).
- WinUI 3 Gallery (github.com/microsoft/WinUI-Gallery) — every control with code.
- Files (github.com/files-community/Files), DevToys, Flow Launcher, EarTrumpet, Twinkle Tray — open-source Windows apps to study (check licences).
- Ice, Stats — open-source macOS menu bar apps (SwiftUI/AppKit).
- [[Modern Windows Look and Fluent Design]] · [[Cookbook - WPF and WinUI UI Recipes]] · [[Template - WinUI 3 App]] · [[Template - WPF Tray Utility]] · [[Accessibility for Desktop Apps]].

## Sources
- Microsoft Learn design pages listed above — images and the 8px/4px radius and motion timing facts (checked 2026-11-30).
- GitHub READMEs and project sites: microsoft/WinUI-Gallery, files-community (files.community), DevToys-app/DevToys, File-New-Project/EarTrumpet, xanderfrangos/twinkle-tray, Jack251970/Flow.Launcher.Plugin.ClipboardPlus, CapSoftware/Cap, jordanbaird/Ice, exelban/stats, warpdotdev/Warp, wavetermdev/waveterm, lapce/lapce, spacedriveapp/spacedrive, beekeeper-studio, unigramdev/Unigram (checked 2026-11-30).
- Product sites: notion.com/product/calendar, 1password.com, culturedcode.com/things, diabrowser.com, zed.dev, superhuman.com, discord.com, raycast via SaaSFrame (checked 2026-11-30).

## Related
- [[UI References MOC]] · [[Desktop and Tray App UI References]] · [[Dashboard and Settings Screen References]]
- [[Sleek SaaS and Web App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Modern Windows Look and Fluent Design]] · [[Window Management for Desktop Apps]] · [[Dark Mode, Glass and Neon Styles Done Right]] · [[Motion and Micro-interactions]]
- [[Terminal and TUI App UI References]] · [[Game Launcher, Library and Mod Manager UI References]]
- [[Creative Tool and Editor UI References]] — editors, timelines, node graphs and photo libraries
