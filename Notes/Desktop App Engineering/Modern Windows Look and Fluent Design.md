---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, fluent-design]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Copy-paste recipes for the Windows 11 look (Mica, custom title bar, Fluent type and icons, System/Light/Dark/high contrast theming) in WPF + WPF-UI 4.3, the built-in WPF Fluent theme, WinUI 3 on Windows App SDK 2.x, raw DWM, Tauri 2, Electron and Avalonia 12."
use-when: ["making a WPF or WinUI utility look native on Windows 11", "adding Mica or Acrylic to a window in any stack", "building a custom title bar that keeps Snap Layouts", "adding a System/Light/Dark theme setting that follows Windows live", "fixing white title bars, missing Mica or unreadable high contrast"]
stack: [csharp, dotnet, wpf, wpf-ui, winui3, windows-app-sdk, win32, tauri, electron, avalonia]
level: intermediate
verified: 2026-11-27
---

# Modern Windows Look and Fluent Design

How to make a Windows utility look like it belongs on Windows 11, with copy-paste code for WPF + WPF-UI (the default in [[Desktop Starter Template]]), the built-in WPF Fluent theme, WinUI 3 (Windows App SDK 2.x), raw DWM calls, Tauri 2, Electron and Avalonia. General visual design is covered in [[Visual Design Fundamentals]], [[Platform Design Languages]] and [[Motion and Micro-interactions]]. This note is the Windows-specific layer, and it is also the theming, dark mode and Mica deep dive for this section. Strings shown in the UI should come from resources (see [[Localisation for Desktop Apps]]), and the view models behind these pages follow [[MVVM and Dependency Injection]]. Accessibility implementation details now live in [[Accessibility for Desktop Apps]].

> [!summary] TL;DR
> - The Windows 11 look is **Mica on the window + a transparent custom title bar + a layered content surface + Segoe UI Variable + Segoe Fluent Icons**. That is 80% of it.
> - **WPF default:** WPF-UI **4.3.0** (`FluentWindow WindowBackdropType="Mica" ExtendsContentIntoTitleBar="True"` + `TitleBar`). Versions 4.0.3–4.2.0 are deprecated on NuGet for critical bugs, so pin 4.3.0+.
> - **WinUI 3:** Windows App SDK **2.x** (stable 2.7.0 on 2026-11-17). Use `<MicaBackdrop/>` and the built-in **`TitleBar` control**; 2.0 added custom drag regions to it.
> - **Raw Win32/WPF:** dark caption and corners need build **22000**; the Mica backdrop attribute (38) needs **22621**. Always keep a solid fallback colour.
> - Offer **System / Light / Dark**, follow live changes through `UISettings.ColorValuesChanged`, and let **high contrast override everything** with system colours.
> - Test light, dark, high contrast, transparency off, text size 150%+ and 100/150/200% DPI every release.

## Use this note when
- You are styling the main window, settings page or tray flyout of a Windows utility and want it to look native.
- You need Mica/Acrylic in WPF, WinUI, Tauri, Electron or Avalonia and want the right property name for each.
- You are building or debugging a custom title bar (drag regions, passthrough controls, Snap Layouts, inactive state).
- You are adding a theme setting, dark title bar or high contrast support.

Read instead:
- Choosing the UI stack in the first place → [[Windows Desktop Stack Picks]] and [[Cross-Platform Desktop Frameworks Compared]].
- Narrator, keyboard, UIA, text scaling in depth → [[Accessibility for Desktop Apps]] and [[Accessibility Testing for Windows Apps]].
- Colour theory, spacing and type in general → [[Visual Design Fundamentals]], [[Design Systems and Tokens]], [[Fonts & Typography]].
- Overlays and always-on-top HUD windows → [[Overlays, Widgets and Desktop Skins Build Guide]] and [[Overlays, FPS Counters and Anti-Cheat Safety]].

## The Windows 11 look in one list
1. **Mica backdrop** on the main window, visible through a **custom title bar**.
2. **Layered surfaces**: Mica base layer, then a content layer (`LayerFillColorDefaultBrush`) or cards.
3. **Segoe UI Variable** text and **Segoe Fluent Icons** glyphs.
4. **Rounded corners**: Windows 11 rounds top-level windows. WinUI's theme resources default to **`ControlCornerRadius` = 4 px** (buttons, text boxes, small controls) and **`OverlayCornerRadius` = 8 px** (windows, flyouts, dialogs, cards). Tooltips are the documented exception at 4 px. Both can be overridden in `App.xaml` (verified on the Microsoft geometry page).
5. **Light + dark + high contrast** all work, and follow the system setting by default.
6. **Subtle motion**: page transitions and hover/pressed states. No bouncy web animations.

```mermaid
flowchart TB
    W[Desktop wallpaper] --> M["Mica base layer<br/>(window backdrop, sampled once)"]
    M --> T["Custom title bar<br/>(transparent, drag region)"]
    M --> N["Navigation pane<br/>(transparent, Mica shows through)"]
    M --> C["Content layer<br/>LayerFillColorDefaultBrush"]
    C --> K["Cards / SettingsCard<br/>CardBackgroundFillColorDefaultBrush"]
    K --> F["Flyouts, menus, tray pop-up<br/>(Acrylic, transient)"]
```

## Decision guide: which recipe

| Your situation | Use | Why |
|---|---|---|
| New WPF utility, want NavigationView, cards, tray, Snap-aware title bar | **Recipe 1: WPF-UI 4.3** | Most complete Fluent kit for WPF; one dependency |
| Tiny WPF tool, no third-party UI library allowed | **Recipe 2: built-in `ThemeMode`** (+ Recipe 4 for Mica) | Ships in .NET 9/10, still experimental (`WPF0001`) |
| Flagship app, best fidelity, OK with Windows App SDK | **Recipe 3: WinUI 3** | Native controls, Mica, `TitleBar`, `SettingsCard` |
| Overlay, splash, C++ helper, or WPF window without WPF-UI | **Recipe 4: raw DWM** | Three `DwmSetWindowAttribute` calls |
| Web UI, small binary, cross-platform (notes app, authenticator) | **Recipe 5: Tauri 2** | `windowEffects` + CSS |
| Existing Electron app | **Recipe 6: Electron** | `backgroundMaterial` |
| .NET cross-platform (Windows + macOS + Linux) | **Avalonia 12** section | `TransparencyLevelHint`, themeable client-side decorations |
| Windows 10 is a must-support target | Any recipe, but **design the solid fallback first** | No Mica, no rounded corners, MDL2 icons |

## Materials: Mica vs Mica Alt vs Acrylic

| Material | Use for | Notes |
|---|---|---|
| **Mica** | Base layer of long-lived windows (main app, settings) | Opaque. Samples the wallpaper **once**, so it is cheap. Falls back to a solid colour when transparency is off, in Battery Saver, on low-end hardware, when the window is inactive, or on builds below 22000 |
| **Mica Alt** | Base layer when you have a **tabbed title bar** or need more contrast with commanding areas | Needs Windows App SDK 1.1+ on Windows 11 22000+. In WinUI: `MicaBackdrop Kind="BaseAlt"`. In DWM terms: `DWMSBT_TABBEDWINDOW` |
| **Acrylic** | Transient surfaces: flyouts, context menus, tray pop-ups | Semi-transparent blur, more expensive than Mica. `DesktopAcrylicKind.Base` or `.Thin` |

Rules from Microsoft's guidance:
- Set every layer between the window and the content to **transparent** where you want Mica to show.
- Apply the backdrop **once per window**, never to individual elements. (Windows App SDK 2.0 added `SystemBackdropElement` for a bounded in-page backdrop, such as a card or panel. Use it rarely.)
- Put Mica in the title bar by extending content into the non-client area.

### Name mapping across stacks

| Concept | WinUI 3 | WPF-UI 4.x `WindowBackdropType` | DWM `DWM_SYSTEMBACKDROP_TYPE` | Tauri `windowEffects` | Electron `backgroundMaterial` | Avalonia `TransparencyLevelHint` |
|---|---|---|---|---|---|---|
| Let the system pick | (default) | `Auto` (1) | `DWMSBT_AUTO` (0) | n/a | `auto` (default) | n/a |
| None | `null` | `None` (0) | `DWMSBT_NONE` (1) | `[]` | `none` | `None` |
| Mica | `MicaBackdrop` | `Mica` (2) | `DWMSBT_MAINWINDOW` (2) | `mica`, `micaDark`, `micaLight` | `mica` | `Mica` |
| Acrylic | `DesktopAcrylicBackdrop` | `Acrylic` (3) | `DWMSBT_TRANSIENTWINDOW` (3) | `acrylic` | `acrylic` | `AcrylicBlur` |
| Mica Alt / tabbed | `MicaBackdrop Kind="BaseAlt"` | `Tabbed` (4) | `DWMSBT_TABBEDWINDOW` (4) | `tabbed`, `tabbedDark`, `tabbedLight` | `tabbed` | n/a |

The DWM numbers come from enum order on the Microsoft page (the page lists the names, not the integers). WPF-UI's numbers are printed in its API docs.

## Quick reference: Fluent tokens you will actually use

### Type ramp (WinUI `TextBlock` styles)
Segoe UI Variable has optical sizes: **Small** (below 12 px), **Text** (body), **Display** (large titles). WinUI picks them automatically. In WPF/web, name the family explicitly (`"Segoe UI Variable Text"`, `"Segoe UI Variable Display"`), falling back to `"Segoe UI"` on Windows 10.

| Style key | Size / line height (px) | Weight | Use |
|---|---|---|---|
| `CaptionTextBlockStyle` | 12 / 16 | Regular | Title bar text, helper text, timestamps |
| `BodyTextBlockStyle` | 14 / 20 | Regular | Default body |
| `BodyStrongTextBlockStyle` | 14 / 20 | Semibold | Card headers, emphasised labels |
| `BodyLargeTextBlockStyle` | 18 / 24 | Regular | Lead paragraphs |
| `SubtitleTextBlockStyle` | 20 / 28 | Semibold | Section headers on a page |
| `TitleTextBlockStyle` | 28 / 36 | Semibold | Page title ("Settings") |
| `TitleLargeTextBlockStyle` | 40 / 52 | Semibold | Hero / onboarding |
| `DisplayTextBlockStyle` | 68 / 92 | Semibold | Rare, splash numbers |

The sizes are Microsoft's published ramp; exact line heights are from memory (**unverified** to the pixel). WPF-UI exposes similar styles; check its docs for the keys.

### Theme brushes (WinUI names; WPF-UI mirrors most of them)

| Brush key | Use |
|---|---|
| `TextFillColorPrimaryBrush` / `TextFillColorSecondaryBrush` / `TextFillColorTertiaryBrush` | Body text / descriptions / disabled-ish hints |
| `LayerFillColorDefaultBrush` | Content layer on top of Mica |
| `CardBackgroundFillColorDefaultBrush` + `CardStrokeColorDefaultBrush` | Cards and settings rows |
| `SolidBackgroundFillColorBaseBrush` | Solid window background when Mica is unavailable |
| `ControlFillColorDefaultBrush` | Button/text box fill |
| `SubtleFillColorSecondaryBrush` | Hover on list rows and icon buttons |
| `AccentFillColorDefaultBrush` / `AccentTextFillColorPrimaryBrush` | Primary button, links (follow the user's accent) |
| `SystemFillColorSuccessBrush` / `CautionBrush` / `CriticalBrush` | Status: OK, warning, error (pair with an icon) |
| `DividerStrokeColorDefaultBrush` | Separators |

Solid fallbacks often quoted for the base layer are about `#202020` (dark) and `#F3F3F3` (light) (**unverified**; prefer the brush over a hard-coded value).

### Spacing and sizes
- 4 px grid. Common gaps: 4, 8, 12, 16, 24, 36 px. Page padding 24–36 px horizontally (the `SettingsCard` sample uses 36,24).
- Control height about 32 px; `SettingsCard` minimum height about 68 px (**unverified**).
- Title bar 32 px standard, 48 px tall. Caption buttons 46 px wide (**unverified**).
- Nav pane open width 220–320 px; compact 48 px.

## Recipe 1: WPF + WPF-UI 4.3 (the default)

WPF-UI (NuGet `WPF-UI`, **4.3.0 released 2026-05-04**; 4.0.3, 4.1.0 and 4.2.0 are marked deprecated on NuGet for critical bugs, and 4.2.1 is the only other non-deprecated 4.x) gives you `FluentWindow`, `TitleBar` with Snap Layouts, `NavigationView`, cards, dialogs and snackbars. Tray support lives in the separate **`WPF-UI.Tray`** package (see [[Tray Startup Single Instance and Hotkeys]]). 4.3.0 targets .NET 8 and .NET Framework 4.6.2 and is compatible with `net10.0-windows`.

Not run — check before use.
```xml
<!-- MyUtility.App.csproj (excerpt) -->
<PropertyGroup>
  <OutputType>WinExe</OutputType>
  <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
  <UseWPF>true</UseWPF>
  <ApplicationManifest>app.manifest</ApplicationManifest>
  <ApplicationIcon>Assets\app.ico</ApplicationIcon>
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="WPF-UI" Version="4.3.0" />
  <PackageReference Include="WPF-UI.Tray" Version="4.3.0" />
</ItemGroup>
```

**App.xaml**: both dictionaries are required (verified in the WPF-UI getting-started page).

Not run — check before use.
```xml
<Application x:Class="MyUtility.App.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml">
  <Application.Resources>
    <ResourceDictionary>
      <ResourceDictionary.MergedDictionaries>
        <ui:ThemesDictionary Theme="Dark" />   <!-- start value; ThemeService switches it at runtime -->
        <ui:ControlsDictionary />
      </ResourceDictionary.MergedDictionaries>
    </ResourceDictionary>
  </Application.Resources>
</Application>
```
Remove `StartupUri` if you start the window from a generic host (the usual setup, see [[MVVM and Dependency Injection]]).

**MainWindow.xaml**: Mica, custom title bar, left navigation.

Not run — check before use.
```xml
<ui:FluentWindow x:Class="MyUtility.App.Views.MainWindow"
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml"
    xmlns:pages="clr-namespace:MyUtility.App.Views.Pages"
    Title="My Utility" Width="1000" Height="680" MinWidth="640" MinHeight="420"
    WindowBackdropType="Mica"
    WindowCornerPreference="Round"
    ExtendsContentIntoTitleBar="True"
    WindowStartupLocation="CenterScreen">
  <Grid>
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto" />
      <RowDefinition Height="*" />
    </Grid.RowDefinitions>

    <ui:TitleBar Grid.Row="0" Title="My Utility">
      <ui:TitleBar.Icon>
        <ui:ImageIcon Source="pack://application:,,,/Assets/app-32.png" />
      </ui:TitleBar.Icon>
    </ui:TitleBar>

    <!-- Navigation items and page types (names from WPF-UI samples, unverified for 4.3) -->
    <ui:NavigationView x:Name="RootNavigation" Grid.Row="1"
                       IsBackButtonVisible="Collapsed" PaneDisplayMode="Left"
                       OpenPaneLength="220">
      <ui:NavigationView.MenuItems>
        <ui:NavigationViewItem Content="Dashboard" TargetPageType="{x:Type pages:DashboardPage}"
                               Icon="{ui:SymbolIcon Home24}" />
        <ui:NavigationViewItem Content="Profiles" TargetPageType="{x:Type pages:ProfilesPage}"
                               Icon="{ui:SymbolIcon Games24}" />
      </ui:NavigationView.MenuItems>
      <ui:NavigationView.FooterMenuItems>
        <ui:NavigationViewItem Content="Settings" TargetPageType="{x:Type pages:SettingsPage}"
                               Icon="{ui:SymbolIcon Settings24}" />
      </ui:NavigationView.FooterMenuItems>
    </ui:NavigationView>
  </Grid>
</ui:FluentWindow>
```
`WindowBackdropType`, `WindowCornerPreference` and `ExtendsContentIntoTitleBar` are confirmed `FluentWindow` properties. The navigation item property names are from WPF-UI's samples and were not re-checked against 4.3 (unverified). Navigating from code is `RootNavigation.Navigate(typeof(SettingsPage))` (unverified signature). With DI, WPF-UI resolves pages through a page provider service you register (`INavigationViewPageProvider`, see [[MVVM and Dependency Injection]]; helper names unverified).

**SettingsPage.xaml**: a card-based settings page in the Windows Settings style.

Not run — check before use.
```xml
<Page x:Class="MyUtility.App.Views.Pages.SettingsPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml">
  <ScrollViewer Padding="24,16">
    <StackPanel MaxWidth="900" HorizontalAlignment="Stretch">
      <TextBlock Text="Settings" FontSize="28" FontWeight="SemiBold" Margin="0,0,0,16" />

      <TextBlock Text="Appearance" FontWeight="SemiBold" Margin="0,8,0,8" />
      <!-- CardControl Header/Icon names from WPF-UI samples (unverified for 4.3) -->
      <ui:CardControl Icon="{ui:SymbolIcon DarkTheme24}" Margin="0,0,0,4">
        <ui:CardControl.Header>
          <StackPanel>
            <TextBlock Text="App theme" />
            <TextBlock Text="Follow Windows or pick light or dark" Opacity="0.7" FontSize="12" />
          </StackPanel>
        </ui:CardControl.Header>
        <ComboBox MinWidth="160" SelectedValuePath="Tag"
                  SelectedValue="{Binding ThemeChoice, Mode=TwoWay}"
                  AutomationProperties.Name="App theme">
          <ComboBoxItem Content="Use system setting" Tag="System" />
          <ComboBoxItem Content="Light" Tag="Light" />
          <ComboBoxItem Content="Dark" Tag="Dark" />
        </ComboBox>
      </ui:CardControl>

      <ui:CardControl Icon="{ui:SymbolIcon Power24}" Margin="0,0,0,4">
        <ui:CardControl.Header>
          <TextBlock Text="Start with Windows" />
        </ui:CardControl.Header>
        <ui:ToggleSwitch IsChecked="{Binding RunAtStartup, Mode=TwoWay}"
                         AutomationProperties.Name="Start with Windows" />
      </ui:CardControl>

      <TextBlock Text="About" FontWeight="SemiBold" Margin="0,16,0,8" />
      <ui:CardExpander Icon="{ui:SymbolIcon Info24}" Header="{Binding VersionText}">
        <StackPanel>
          <ui:Button Content="Check for updates" Command="{Binding CheckForUpdatesCommand}" />
          <ui:HyperlinkButton Content="Open log folder" Command="{Binding OpenLogsCommand}" />
        </StackPanel>
      </ui:CardExpander>
    </StackPanel>
  </ScrollViewer>
</Page>
```
Note the description line uses `Opacity="0.7"`. That can drop contrast below 4.5:1 in light mode; prefer a secondary text brush (`TextFillColorSecondaryBrush` or WPF-UI's equivalent) and check it with the contrast checker in [[Accessibility for Desktop Apps]].

### WPF-UI theme switching
WPF-UI ships its own theme manager. The usual calls are below (names from the WPF-UI samples, unverified for 4.3):

Not run — check before use.
```csharp
using Wpf.Ui.Appearance;

// Follow Windows and re-theme live when the user flips light/dark:
SystemThemeWatcher.Watch(mainWindow);                 // pass the FluentWindow
// Force a theme (user override):
ApplicationThemeManager.Apply(ApplicationTheme.Dark, WindowBackdropType.Mica, updateAccent: true);
```
If those names differ in your version, the fallback is to swap the `ThemesDictionary.Theme` value and re-apply the backdrop. The generic `ThemeService` below shows the logic either way. Don't call both `SystemThemeWatcher.Watch` and your own override logic: when the user picks Light or Dark, stop the watcher (or skip it) so Windows changes don't flip your forced theme.

## Recipe 2: WPF built-in Fluent theme (.NET 9/10, no third-party UI library)

From .NET 9, `Application.ThemeMode` and `Window.ThemeMode` accept `Light`, `Dark`, `System` or `None` (the default, classic Aero2). The API is still marked experimental in .NET 10 (`[Experimental("WPF0001")]`), and the .NET 10 release notes say Fluent support is still in progress. Whether .NET 11 (STS, shipped 2026-11-10) removed the experimental flag was not checked (**unverified**). Use it for simple tools where you don't want a dependency. Use WPF-UI when you need NavigationView, cards, Snap-Layouts-aware title bars and a tray icon.

Not run — check before use.
```xml
<!-- csproj: suppress the experimental warning project-wide -->
<PropertyGroup>
  <NoWarn>$(NoWarn);WPF0001</NoWarn>
</PropertyGroup>
```

Not run — check before use.
```xml
<!-- App.xaml: setting it in XAML is the simplest path -->
<Application x:Class="MyUtility.App.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             ThemeMode="System">
</Application>
```

Not run — check before use.
```csharp
// Switching at runtime from code (raises WPF0001 unless suppressed)
#pragma warning disable WPF0001
Application.Current.ThemeMode = choice switch
{
    "Light" => ThemeMode.Light,
    "Dark"  => ThemeMode.Dark,
    _       => ThemeMode.System,
};
#pragma warning restore WPF0001
```
Rule from the docs: if the application-level value is not `None`, an individual window cannot opt back to `None`. The built-in theme does **not** give you Mica on its own (unverified for .NET 10); combine it with the DWM recipe below if you want the backdrop. You also have to build your own navigation shell (the view-model-first `ContentControl` pattern in [[MVVM and Dependency Injection]] works well).

## Recipe 3: WinUI 3 (Windows App SDK 2.x)

Windows App SDK **2.0** went stable on 2026-04-29 and is the first release on Semantic Versioning: minor versions (2.1 … 2.7.0 on 2026-11-17) are servicing/feature updates of the same side-by-side major, serviced until 2027-04-29. The next side-by-side release will be 3.0. **1.8 left servicing on 2026-09-24**, so move 1.x apps to 2.x. Package: `Microsoft.WindowsAppSDK` 2.7.0.

Not run — check before use.
```xml
<!-- MainWindow.xaml -->
<Window x:Class="MyUtility.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:controls="using:CommunityToolkit.WinUI.Controls"
        xmlns:ui="using:CommunityToolkit.WinUI">
  <Window.SystemBackdrop>
    <MicaBackdrop />            <!-- Kind="BaseAlt" for Mica Alt -->
  </Window.SystemBackdrop>

  <Grid>
    <Grid.RowDefinitions>
      <RowDefinition Height="48" />   <!-- Tall title bar: room for a search box -->
      <RowDefinition Height="*" />
    </Grid.RowDefinitions>

    <Grid x:Name="AppTitleBar" Background="Transparent">
      <Grid.ColumnDefinitions>
        <ColumnDefinition x:Name="LeftPaddingColumn" Width="0" />
        <ColumnDefinition Width="Auto" />
        <ColumnDefinition Width="*" />
        <ColumnDefinition Width="Auto" />
        <ColumnDefinition x:Name="RightPaddingColumn" Width="0" />
      </Grid.ColumnDefinitions>
      <Image Grid.Column="1" Source="ms-appx:///Assets/app-16.png" Width="16" Height="16" Margin="16,0,0,0" />
      <TextBlock x:Name="TitleBarTextBlock" Grid.Column="2" Text="My Utility"
                 Style="{StaticResource CaptionTextBlockStyle}" VerticalAlignment="Center" Margin="16,0,0,0" />
      <AutoSuggestBox x:Name="TitleBarSearchBox" Grid.Column="3" Width="260" VerticalAlignment="Center"
                      PlaceholderText="Search settings" Margin="0,0,16,0" />
    </Grid>

    <NavigationView Grid.Row="1" x:Name="Nav" IsBackButtonVisible="Collapsed" IsSettingsVisible="True"
                    PaneDisplayMode="Left">
      <NavigationView.MenuItems>
        <NavigationViewItem Content="Dashboard" Icon="Home" Tag="dashboard" />
        <NavigationViewItem Content="Profiles" Tag="profiles">
          <NavigationViewItem.Icon><FontIcon Glyph="&#xE7FC;" /></NavigationViewItem.Icon>
        </NavigationViewItem>
      </NavigationView.MenuItems>
      <Frame x:Name="ContentFrame" />
    </NavigationView>
  </Grid>
</Window>
```

Not run — check before use.
```csharp
// MainWindow.xaml.cs
using Microsoft.UI.Input;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

public sealed partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();

        // Set in the constructor, never later, or the system title bar flashes first.
        // Setting ExtendsContentIntoTitleBar in XAML is an error: do it in code.
        ExtendsContentIntoTitleBar = true;
        if (ExtendsContentIntoTitleBar)
        {
            AppWindow.TitleBar.PreferredHeightOption = TitleBarHeightOption.Tall; // must come after Extends = true
            SetTitleBar(AppTitleBar);
        }

        AppTitleBar.Loaded += (_, _) => SetPassthroughRegions();
        AppTitleBar.SizeChanged += (_, _) => SetPassthroughRegions();
        Activated += OnActivated;
    }

    // Interactive controls inside the title bar must be marked as passthrough,
    // otherwise clicks drag the window instead of focusing the search box.
    private void SetPassthroughRegions()
    {
        double scale = AppTitleBar.XamlRoot.RasterizationScale;
        RightPaddingColumn.Width = new GridLength(AppWindow.TitleBar.RightInset / scale);
        LeftPaddingColumn.Width  = new GridLength(AppWindow.TitleBar.LeftInset / scale);

        var t = TitleBarSearchBox.TransformToVisual(null);
        Rect b = t.TransformBounds(new Rect(0, 0, TitleBarSearchBox.ActualWidth, TitleBarSearchBox.ActualHeight));
        var rect = new Windows.Graphics.RectInt32(
            (int)Math.Round(b.X * scale), (int)Math.Round(b.Y * scale),
            (int)Math.Round(b.Width * scale), (int)Math.Round(b.Height * scale));

        InputNonClientPointerSource.GetForWindowId(AppWindow.Id)
            .SetRegionRects(NonClientRegionKind.Passthrough, new[] { rect });
    }

    // Title text dims when the window is inactive (title bar spec).
    private void OnActivated(object sender, WindowActivatedEventArgs args)
    {
        TitleBarTextBlock.Foreground = (SolidColorBrush)Application.Current.Resources[
            args.WindowActivationState == WindowActivationState.Deactivated
                ? "WindowCaptionForegroundDisabled" : "WindowCaptionForeground"];
    }
}
```
Notes:
- Windows App SDK 1.7 added a ready-made **`TitleBar` control** that handles most of this. **Windows App SDK 2.0 added custom drag regions to it** (per the "What's new" page). Prefer it on 2.x and fall back to the manual version above only for unusual layouts.
- `SetTitleBar(null)` resets to the default drag regions. `SetTitleBar(null)` plus `ExtendsContentIntoTitleBar = false` restores the system title bar.
- For finer control (custom tint, keeping Mica active when the window is inactive), use `MicaController` with a `SystemBackdropConfiguration`. Call `MicaController.IsSupported()` first, make sure a system `DispatcherQueue` exists (`DispatcherQueue.EnsureSystemDispatcherQueue()`), feed it `IsInputActive` and `Theme`, and **dispose the controller in `Closed`**. Once you set `TintColor`, `TintOpacity`, `LuminosityOpacity` or `FallbackColor`, the controller stops switching light/dark values for you.

### Recipe 3b: the built-in `TitleBar` control (Windows App SDK 1.7+ / 2.x)
Property and event names below are from the 1.7 docs and samples, not re-checked against 2.7 (**unverified**).

Not run — check before use.
```xml
<Grid>
  <Grid.RowDefinitions>
    <RowDefinition Height="Auto" />
    <RowDefinition Height="*" />
  </Grid.RowDefinitions>
  <TitleBar x:Name="AppTitleBar" Title="My Utility" Subtitle="Preview"
            IsBackButtonVisible="False" IsPaneToggleButtonVisible="True"
            PaneToggleRequested="AppTitleBar_PaneToggleRequested">
    <TitleBar.IconSource>
      <ImageIconSource ImageSource="ms-appx:///Assets/app-16.png" />
    </TitleBar.IconSource>
    <TitleBar.Content>
      <AutoSuggestBox PlaceholderText="Search settings" Width="320" VerticalAlignment="Center" />
    </TitleBar.Content>
  </TitleBar>
  <NavigationView x:Name="Nav" Grid.Row="1" IsPaneToggleButtonVisible="False" />
</Grid>
```

Not run — check before use.
```csharp
public MainWindow()
{
    InitializeComponent();
    ExtendsContentIntoTitleBar = true;
    SetTitleBar(AppTitleBar);   // the control computes drag and passthrough regions itself
}

private void AppTitleBar_PaneToggleRequested(TitleBar sender, object args) =>
    Nav.IsPaneOpen = !Nav.IsPaneOpen;
```
Controls placed in `Content` (and `LeftHeader`/`RightHeader`, if present in your version) are passthrough automatically, which removes the `SetRegionRects` code above.

### WinUI settings page with SettingsCard / SettingsExpander
Package: **`CommunityToolkit.WinUI.Controls.SettingsControls`**.

Not run — check before use.
```xml
<Page xmlns:controls="using:CommunityToolkit.WinUI.Controls"
      xmlns:ui="using:CommunityToolkit.WinUI">
  <ScrollViewer Padding="36,24">
    <StackPanel Spacing="4" MaxWidth="1000">
      <controls:SettingsCard Header="App theme" Description="Follow Windows or pick light or dark"
                             HeaderIcon="{ui:FontIcon Glyph=&#xE790;}">
        <ComboBox x:Name="ThemeBox" SelectedIndex="0" AutomationProperties.Name="App theme">
          <ComboBoxItem Content="Use system setting" Tag="Default" />
          <ComboBoxItem Content="Light" Tag="Light" />
          <ComboBoxItem Content="Dark" Tag="Dark" />
        </ComboBox>
      </controls:SettingsCard>

      <controls:SettingsExpander Header="Global hotkeys" Description="Shortcuts that work in any app"
                                 HeaderIcon="{ui:FontIcon Glyph=&#xE765;}">
        <ToggleSwitch IsOn="True" AutomationProperties.Name="Enable global hotkeys" />
        <controls:SettingsExpander.Items>
          <controls:SettingsCard Header="Toggle overlay" Description="Ctrl+Shift+F9" />
          <controls:SettingsCard Header="Reset to defaults" IsClickEnabled="True" Click="ResetHotkeys_Click" />
        </controls:SettingsExpander.Items>
      </controls:SettingsExpander>
    </StackPanel>
  </ScrollViewer>
</Page>
```

Not run — check before use.
```csharp
// Applying the WinUI theme override: set RequestedTheme on the window's root element.
if (App.MainWindow.Content is FrameworkElement root)
    root.RequestedTheme = tag switch { "Light" => ElementTheme.Light, "Dark" => ElementTheme.Dark, _ => ElementTheme.Default };
```
`RequestedTheme` on the root does not recolour the caption buttons drawn by the system. When the user forces a theme that differs from Windows, also set `AppWindow.TitleBar.ButtonForegroundColor` / `ButtonHoverBackgroundColor` (or use the `TitleBar` control, which follows the element theme; **unverified**).

## Recipe 4: Raw DWM on a plain WPF (or Win32) window

Use this for a WPF window without WPF-UI, for an overlay window, or for a C++ helper. All values below are from the `dwmapi.h` enum pages. Attributes 34 to 38 are worked out from enum order, because the page prints only 20 and 33.

| Attribute | Value | Minimum build | What it does |
|---|---|---|---|
| `DWMWA_USE_IMMERSIVE_DARK_MODE` | 20 | 22000 | Dark caption and frame |
| `DWMWA_WINDOW_CORNER_PREFERENCE` | 33 | 22000 | `DWMWCP_DEFAULT` 0, `DONOTROUND` 1, `ROUND` 2, `ROUNDSMALL` 3 |
| `DWMWA_BORDER_COLOR` | 34 | 22000 | COLORREF. `0xFFFFFFFE` = no border, `0xFFFFFFFF` = default |
| `DWMWA_CAPTION_COLOR` | 35 | 22000 | Caption background COLORREF |
| `DWMWA_TEXT_COLOR` | 36 | 22000 | Caption text COLORREF |
| `DWMWA_SYSTEMBACKDROP_TYPE` | 38 | **22621** | `DWMSBT_AUTO` 0, `NONE` 1, `MAINWINDOW` 2 (Mica), `TRANSIENTWINDOW` 3 (Acrylic), `TABBEDWINDOW` 4 (Mica Alt) |

Windows 10 builds sometimes accepted an undocumented attribute 19 for dark mode. It is not on the Microsoft page, so don't rely on it. COLORREF is `0x00BBGGRR` (blue in the high byte), a frequent source of "my caption is the wrong colour".

Not run — check before use.
```csharp
// DwmHelper.cs — call from Window.SourceInitialized (the HWND exists by then)
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;

internal static partial class DwmHelper
{
    private const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
    private const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
    private const int DWMWA_SYSTEMBACKDROP_TYPE = 38;

    public enum Backdrop { Auto = 0, None = 1, Mica = 2, Acrylic = 3, MicaAlt = 4 }
    public enum Corner { Default = 0, DoNotRound = 1, Round = 2, RoundSmall = 3 }

    [StructLayout(LayoutKind.Sequential)]
    private struct MARGINS { public int Left, Right, Top, Bottom; }

    [LibraryImport("dwmapi.dll")]
    private static partial int DwmSetWindowAttribute(nint hwnd, int attr, ref int value, int size);

    [LibraryImport("dwmapi.dll")]
    private static partial int DwmExtendFrameIntoClientArea(nint hwnd, ref MARGINS margins);

    private static int Build => Environment.OSVersion.Version.Build; // real build on .NET 5+

    public static void SetDarkTitleBar(Window w, bool dark)
    {
        if (Build < 22000) return;                      // Windows 10: leave the default frame
        int v = dark ? 1 : 0;
        DwmSetWindowAttribute(Hwnd(w), DWMWA_USE_IMMERSIVE_DARK_MODE, ref v, sizeof(int));
    }

    public static void SetCorners(Window w, Corner c)
    {
        if (Build < 22000) return;
        int v = (int)c;
        DwmSetWindowAttribute(Hwnd(w), DWMWA_WINDOW_CORNER_PREFERENCE, ref v, sizeof(int));
    }

    /// Returns false when the backdrop isn't available, so the caller can paint a solid background.
    public static bool TrySetBackdrop(Window w, Backdrop b)
    {
        if (Build < 22621) return false;               // attribute 38 needs 22H2+
        var hwnd = Hwnd(w);
        // WPF paints an opaque background over the DWM backdrop unless both of these are cleared
        // (WPF-specific steps are common practice, unverified against Microsoft docs).
        w.Background = Brushes.Transparent;
        HwndSource.FromHwnd(hwnd)!.CompositionTarget!.BackgroundColor = Colors.Transparent;
        var m = new MARGINS { Left = -1, Right = -1, Top = -1, Bottom = -1 };
        DwmExtendFrameIntoClientArea(hwnd, ref m);
        int v = (int)b;
        return DwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, ref v, sizeof(int)) == 0;
    }

    private static nint Hwnd(Window w) => new WindowInteropHelper(w).EnsureHandle();
}
```

Not run — check before use.
```csharp
// MainWindow.xaml.cs
public MainWindow()
{
    InitializeComponent();
    SourceInitialized += (_, _) =>
    {
        bool dark = ThemeService.IsSystemDark();
        DwmHelper.SetDarkTitleBar(this, dark);
        DwmHelper.SetCorners(this, DwmHelper.Corner.Round);
        if (!DwmHelper.TrySetBackdrop(this, DwmHelper.Backdrop.Mica))
            Background = (Brush)FindResource("FallbackWindowBackground");   // solid colour per theme
    };
}
```
Native C++ is the same three calls with `DWMWA_*` constants from `dwmapi.h`, linking `dwmapi.lib`. `LibraryImport` needs `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` in the project for source-generated marshalling in some cases (**unverified** for this exact signature); see [[Native Interop - P-Invoke, C++ and Native AOT]].

## Recipe 5: Tauri 2

Tauri 2.12.7 (crate, 2026-11-18) is current. Config (`src-tauri/tauri.conf.json`). `windowEffects` **requires `transparent: true`**:

Not run — check before use.
```json
{
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "My Utility",
        "width": 1000,
        "height": 680,
        "transparent": true,
        "decorations": true,
        "windowEffects": { "effects": ["mica"] }
      }
    ]
  }
}
```
Effect values on Windows:
- `mica`, `micaDark`, `micaLight`, `tabbed`, `tabbedDark`, `tabbedLight`: Windows 11 only.
- `acrylic`: Windows 10/11, but resizing and dragging is slow on Windows 10 1903+ and Windows 11 build 22000.
- `blur`: Windows 7/10/11, slow to resize or drag on Windows 11 build 22621.
- The `color` field only affects blur and acrylic, and only on Windows 10.

The docs also warn that decorations or shadows combined with effects may need a workaround (tao issue `#72`). The `transparent` window doc suggests `noRedirectionBitmap` to avoid a white flash on creation. Plain `mica` follows the system theme; `micaDark`/`micaLight` force one, so if your app has its own theme override, switch effects at runtime to match.

Not run — check before use.
```css
/* The web layer must not paint over the backdrop */
html, body { background: transparent; margin: 0; }
:root { color-scheme: light dark; font-family: "Segoe UI Variable Text", "Segoe UI", sans-serif; }
.content { background: color-mix(in srgb, Canvas 70%, transparent); border-radius: 8px; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
@media (forced-colors: active) { .content { background: Canvas; border: 1px solid CanvasText; } }
```

Not run — check before use.
```rust
// Switching effects at runtime: set_effects takes Option<WindowEffectsConfig>; None clears.
use tauri::{Manager, window::{Effect, EffectsBuilder}};

#[tauri::command]
fn set_backdrop(app: tauri::AppHandle, kind: String) -> Result<(), String> {
    let win = app.get_webview_window("main").ok_or("no main window")?;
    let effects = match kind.as_str() {
        "acrylic" => Some(EffectsBuilder::new().effect(Effect::Acrylic).build()),
        "none"    => None,
        _         => Some(EffectsBuilder::new().effect(Effect::Mica).build()),
    };
    win.set_effects(effects).map_err(|e| e.to_string())
}
```
`set_effects` and `EffectsBuilder` are confirmed on docs.rs. The `Effect::Mica` / `Effect::Acrylic` variant spelling is unverified. The web UI is yours to style: copy WinUI spacing (4/8 px radii, 32/48 px title bar) and use Segoe Fluent Icons via the system font. For a custom title bar set `"decorations": false` and mark the drag area with the `data-tauri-drag-region` attribute; you then draw the caption buttons yourself and **lose Snap Layouts** on the maximise button (**unverified** whether 2.12 offers a native fix).

Theme detection in Tauri: `window.matchMedia('(prefers-color-scheme: dark)')` in the web layer, or `WebviewWindow::theme()` plus the `tauri://theme-changed` event on the Rust/JS side (event name **unverified**).

## Recipe 6: Electron

Electron 45.5.0 (2026-11-24, Chromium 156) is current.

Not run — check before use.
```js
const { BrowserWindow, nativeTheme } = require('electron');

const win = new BrowserWindow({
  width: 1000, height: 680,
  backgroundMaterial: 'mica',        // 'auto' | 'none' | 'mica' | 'acrylic' | 'tabbed'
  // titleBarStyle 'hidden' + titleBarOverlay = custom title bar with native caption buttons (Snap Layouts kept)
  titleBarStyle: 'hidden',
  titleBarOverlay: { color: '#00000000', symbolColor: nativeTheme.shouldUseDarkColors ? '#fff' : '#000', height: 32 },
  webPreferences: { contextIsolation: true, sandbox: true },
});
// Change later: win.setBackgroundMaterial('acrylic');

// Follow theme changes live and recolour the caption symbols:
nativeTheme.on('updated', () => {
  win.setTitleBarOverlay({ symbolColor: nativeTheme.shouldUseDarkColors ? '#fff' : '#000' });
});
// Force a theme from your settings: nativeTheme.themeSource = 'system' | 'light' | 'dark';
```
Electron documents the material as Windows 11 22H2 and later. On Windows, `transparent` only works on frameless windows. The docs don't say whether `backgroundMaterial` needs a transparent page background, but in practice you set `body { background: transparent }` so it shows through (unverified). Mark draggable areas in CSS with `-webkit-app-region: drag` and interactive children with `-webkit-app-region: no-drag`. `nativeTheme.themeSource` also drives `prefers-color-scheme` in the renderer, so one setting themes both layers.

## Avalonia 12

Avalonia **12.0 shipped 2026-04-07** (targets .NET 10 and SkiaSharp 3.0; latest seen 12.1.4). Relevant changes for the look: **`SystemDecorations` was renamed `WindowDecorations`**, and **client-side window decorations are now themeable**. Native Wayland is a limited private preview, not general availability.

Not run — check before use.
```xml
<Window Background="Transparent"
        TransparencyLevelHint="Mica, AcrylicBlur"
        TransparencyBackgroundFallback="{DynamicResource SystemControlBackgroundAltHighBrush}">
```
The hint is a priority list (`None`, `Transparent`, `Blur`, `AcrylicBlur`, `Mica`). Read `ActualTransparencyLevel` at runtime to know what you got.

Theme switching and custom title bar in Avalonia (Avalonia 11 names, check 12's breaking-changes page; **unverified** for 12):

Not run — check before use.
```xml
<!-- App.axaml: FluentTheme follows RequestedThemeVariant -->
<Application RequestedThemeVariant="Default">   <!-- Default = follow OS; or Light / Dark -->
  <Application.Styles><FluentTheme /></Application.Styles>
</Application>

<!-- Window: extend content into the title bar area -->
<Window ExtendClientAreaToDecorationsHint="True"
        ExtendClientAreaTitleBarHeightHint="32" />
```

Not run — check before use.
```csharp
// Runtime override; ThemeVariant lives in Avalonia.Styling
Application.Current!.RequestedThemeVariant = choice switch
{
    "Light" => ThemeVariant.Light,
    "Dark"  => ThemeVariant.Dark,
    _       => ThemeVariant.Default,
};
```
For a more Windows-11-like control set on Avalonia, community libraries such as FluentAvalonia exist; check their Avalonia 12 compatibility before adopting (**unverified**). Cross-platform trade-offs: [[Cross-Platform Desktop Frameworks Compared]].

## Theming: System / Light / Dark override, live switching, accent colour

Every app gets a three-way setting: **Use system setting** (default), **Light**, **Dark**. The service below works for any WPF app and delegates the actual repaint to whichever stack you use.

```mermaid
flowchart LR
    S[Settings: ThemeChoice] --> TS[ThemeService]
    OS["Windows: AppsUseLightTheme,<br/>UISettings.ColorValuesChanged"] --> TS
    HC["High contrast on?<br/>SystemParameters.HighContrast"] --> TS
    TS -->|Effective theme| A["Apply: WPF-UI ApplicationThemeManager,<br/>or ThemeMode, or RequestedTheme"]
    TS -->|Dark flag| D["DWM caption: attribute 20"]
    TS -->|Accent| R["Accent brushes / tray icon tint"]
```

Not run — check before use.
```csharp
// ThemeService.cs (WPF; register as a singleton in DI)
using Microsoft.Win32;
using System.Windows;
using Windows.UI.ViewManagement;   // available because the TFM is net10.0-windows10.0.19041.0

public enum ThemeChoice { System, Light, Dark }
public enum EffectiveTheme { Light, Dark, HighContrast }

public sealed class ThemeService : IDisposable
{
    private readonly UISettings _ui = new();   // keep a field reference or events stop firing
    private ThemeChoice _choice = ThemeChoice.System;

    public event EventHandler<EffectiveTheme>? ThemeChanged;
    public EffectiveTheme Current { get; private set; }

    public ThemeService()
    {
        _ui.ColorValuesChanged += (_, _) => Application.Current.Dispatcher.BeginInvoke(Reapply); // fires off the UI thread
        SystemParameters.StaticPropertyChanged += (_, e) =>
        {
            if (e.PropertyName == nameof(SystemParameters.HighContrast)) Reapply();
        };
        Current = Compute();
    }

    public void SetChoice(ThemeChoice choice) { _choice = choice; Reapply(); }

    public static bool IsSystemDark()
    {
        using var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize");
        return key?.GetValue("AppsUseLightTheme") is int v && v == 0;   // 0 = dark apps
    }

    public System.Windows.Media.Color Accent()
    {
        var c = _ui.GetColorValue(UIColorType.Accent);
        return System.Windows.Media.Color.FromArgb(c.A, c.R, c.G, c.B);
    }

    private EffectiveTheme Compute()
    {
        if (SystemParameters.HighContrast) return EffectiveTheme.HighContrast;   // HC always wins
        return _choice switch
        {
            ThemeChoice.Light => EffectiveTheme.Light,
            ThemeChoice.Dark  => EffectiveTheme.Dark,
            _ => IsSystemDark() ? EffectiveTheme.Dark : EffectiveTheme.Light,
        };
    }

    private void Reapply()
    {
        var next = Compute();
        if (next == Current) return;
        Current = next;
        ThemeChanged?.Invoke(this, next);   // subscribers: WPF-UI theme manager, DwmHelper, tray icon swap
    }

    public void Dispose() { }
}
```
Wiring for WPF-UI:

Not run — check before use.
```csharp
themeService.ThemeChanged += (_, t) =>
{
    // ApplicationThemeManager/ApplicationTheme names from WPF-UI samples (unverified for 4.3)
    var wpfUiTheme = t switch
    {
        EffectiveTheme.Dark => Wpf.Ui.Appearance.ApplicationTheme.Dark,
        EffectiveTheme.HighContrast => Wpf.Ui.Appearance.ApplicationTheme.HighContrast,
        _ => Wpf.Ui.Appearance.ApplicationTheme.Light,
    };
    Wpf.Ui.Appearance.ApplicationThemeManager.Apply(wpfUiTheme);
    trayService.UseDarkIcon(t == EffectiveTheme.Dark);   // taskbar theme can differ from app theme, see gotchas
};
```
Gotchas:
- **Taskbar vs apps theme**: Windows has separate "app mode" and "Windows mode" (taskbar). The tray icon should follow the taskbar value (`SystemUsesLightTheme` in the same registry key, unverified name), not your app's.
- `UISettings` must be held in a field. A local variable gets collected and the event silently stops.
- `ColorValuesChanged` also fires on accent changes, so re-read the accent there.
- `Reapply` compares the effective theme only, so an accent-only change does not raise `ThemeChanged`. Raise a separate `AccentChanged` event if you tint UI with the accent.
- In WinUI, the matching high contrast API is `Microsoft.UI.System.ThemeSettings` (Windows App SDK 1.4+): create it with `ThemeSettings.CreateForWindowId(...)`, then read `HighContrast` / `HighContrastScheme` and handle `Changed`. Keep a reference here too.

### Quick reference: where each stack exposes theme state

| Stack | Read "is dark" | Change event | Force a theme |
|---|---|---|---|
| Win32 / WPF | `AppsUseLightTheme` registry (0 = dark) | `UISettings.ColorValuesChanged` (or `WM_SETTINGCHANGE` with `ImmersiveColorSet`) | Your own resources + DWM attribute 20 |
| WPF .NET 9/10 | `ThemeMode.System` resolves it | Handled by WPF | `Application.ThemeMode` |
| WPF-UI 4.3 | `ApplicationThemeManager.GetAppTheme()` (**unverified**) | `SystemThemeWatcher.Watch` | `ApplicationThemeManager.Apply` |
| WinUI 3 | `Application.RequestedTheme` / `ActualTheme` on an element | `FrameworkElement.ActualThemeChanged` | `root.RequestedTheme` |
| Avalonia | `ActualThemeVariant` | `ActualThemeVariantChanged` | `RequestedThemeVariant` |
| Electron | `nativeTheme.shouldUseDarkColors` | `nativeTheme.on('updated')` | `nativeTheme.themeSource` |
| Tauri / any webview | `matchMedia('(prefers-color-scheme: dark)')` | `change` on the media query list | CSS classes + window `theme` setter |
| High contrast (WPF) | `SystemParameters.HighContrast` | `SystemParameters.StaticPropertyChanged` | Never force; follow the user |
| High contrast (WinUI) | `ThemeSettings.HighContrast` | `ThemeSettings.Changed` | Never force |
| High contrast (web) | `matchMedia('(forced-colors: active)')` | `change` | Never force |

## High contrast done properly
- In high contrast the user's colours are law. Swap to **system colour brushes**, and drop Mica, gradients, brand colours and custom shadows.
- **WinUI**: give every custom brush a `HighContrast` entry in `ThemeDictionaries`:

  Not run — check before use.
  ```xml
  <ResourceDictionary.ThemeDictionaries>
    <ResourceDictionary x:Key="Default">
      <SolidColorBrush x:Key="StatusOkBrush" Color="#0F7B0F" />
    </ResourceDictionary>
    <ResourceDictionary x:Key="Light">
      <SolidColorBrush x:Key="StatusOkBrush" Color="#0F7B0F" />
    </ResourceDictionary>
    <ResourceDictionary x:Key="HighContrast">
      <SolidColorBrush x:Key="StatusOkBrush" Color="{ThemeResource SystemColorHighlightColor}" />
    </ResourceDictionary>
  </ResourceDictionary.ThemeDictionaries>
  ```
  Reference them with `{ThemeResource StatusOkBrush}`, never `StaticResource`, so they update live. If you have already made your brushes correct, set `HighContrastAdjustment="None"` to stop the system adjusting text again. Note the `Default` dictionary is what dark mode uses; a green like `#0F7B0F` is too dark on a dark background, so give dark mode its own lighter value (for example `#6CCB5F`, check contrast).
- **WPF**: check `SystemParameters.HighContrast` and use `SystemColors.WindowBrushKey`, `WindowTextBrushKey`, `HighlightBrushKey`, `HotTrackBrushKey` and `GrayTextBrushKey` via `DynamicResource`.
- **Never encode meaning in colour alone** (for example green/red status dots). Add an icon or text.
- **Tauri/Electron**: `@media (forced-colors: active)` and CSS system colours (`Canvas`, `CanvasText`, `Highlight`, `ButtonText`).
- The four Windows 11 contrast themes are **Aquatic, Desert, Dusk and Night sky**. Test at least one dark (Aquatic) and one light (Desert).

Full details and a test script are in [[Accessibility for Desktop Apps]].

## Custom title bars (Microsoft spec)
- Standard height is **32 px**. Use **48 px** (`TitleBarHeightOption.Tall` in WinUI) if you put a search box or person picture in it.
- Window icon is 16×16, placed 16 px from the edge. The title is caption-style Segoe UI Variable, 16 px after the icon.
- **All empty space must be draggable.** Right-click shows the system menu, and double-click maximises/restores.
- Elements go semi-transparent when the window is **inactive** (`WindowCaptionForegroundDisabled` in WinUI).
- If you draw your own caption buttons, use the Segoe Fluent Icons glyphs **E921** (minimise), **E922** (maximise), **E923** (restore), **E8BB** (close) and **E830** (back), with full-bleed hover backplates. Close hover is red (about `#C42B1C`, **unverified**) with white glyph.
- Keep Windows 11 **Snap Layouts** working on the maximise button. WPF-UI's `TitleBar` and WinUI's system-drawn caption buttons do this. A home-made WPF title bar built from `WindowChrome` and plain buttons usually breaks it, because the snap flyout needs the button to report itself as the maximise button (`HTMAXBUTTON`) to hit-testing (unverified detail).
- `AppWindowTitleBar` colour properties (`ButtonBackgroundColor`, `ButtonInactiveBackgroundColor`) only honour alpha when content is extended into the title bar. Check `AppWindowTitleBar.IsCustomizationSupported()` before customising on older systems.
- Caption buttons need accessible names too. System-drawn ones have them; home-made ones need `AutomationProperties.Name="Minimise"` etc.

### Snap Layouts support by stack

| Stack | Custom title bar keeps Snap Layouts? |
|---|---|
| WPF-UI `TitleBar` | Yes |
| WPF `WindowChrome` + your own buttons | Usually no, unless you handle `WM_NCHITTEST` returning `HTMAXBUTTON` (**unverified** detail) |
| WinUI `ExtendsContentIntoTitleBar` / `TitleBar` control | Yes (system caption buttons) |
| Electron `titleBarStyle: 'hidden'` + `titleBarOverlay` | Yes (native caption buttons) |
| Electron frameless + HTML buttons | No |
| Tauri `decorations: false` + HTML buttons | No (**unverified** for 2.12) |
| Avalonia `ExtendClientAreaToDecorationsHint` | Platform-drawn buttons on Windows: **unverified** |

## Dark mode checklist
- WinUI and WPF (Fluent theme / WPF-UI) follow the system theme for free. Give users an override: System / Light / Dark.
- Win32/other stacks: read `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize\AppsUseLightTheme` (0 = dark), or `UISettings` colour values. Listen for theme changes and restyle live.
- Set the **DWM dark caption** (attribute 20) on any window whose frame you don't draw yourself, or you get a white title bar on a dark app.
- Dark backgrounds are not pure black. Use the theme brushes rather than `#000000`.
- Images and illustrations: provide light/dark variants or use monochrome glyphs that take `Foreground`.
- Test **high contrast**. Use system colours there, never your brand palette.
- Scrollbars, context menus and `MessageBox` in plain WPF stay light even in dark mode unless your theme library restyles them; check them explicitly.

## Icons
- **Segoe Fluent Icons** (font, ships with Windows 11) for UI glyphs that should match the OS. On Windows 10, fall back to **Segoe MDL2 Assets** (`FontFamily="Segoe Fluent Icons, Segoe MDL2 Assets"`).
- **Fluent System Icons** (used by WPF-UI's `SymbolIcon`) for a larger, cross-platform set. See [[Icon Libraries]].
- App icon: provide a multi-size `.ico` (16, 20, 24, 32, 48, 256) plus MSIX/Store assets.
- Tray icons: Microsoft's notification-area guidance asks for 16×16, 20×20 and 24×24 versions (written for Windows 7 and not updated, but still the best rule). Make them crisp **for both light and dark taskbars**. Don't animate or flash them.
- Segoe Fluent Icons licence: the font ships with Windows; redistributing it (for example bundling it into a macOS/Linux build) is not allowed (**unverified**, check the font EULA). Use Fluent System Icons (MIT) for cross-platform builds.

### Glyph quick reference (Segoe Fluent Icons)

| Glyph | Code | Use |
|---|---|---|
| Settings (gear) | `E713` | Settings nav item |
| Home | `E80F` | Dashboard |
| Back | `E830` | Title bar back |
| Minimise / Maximise / Restore / Close | `E921` / `E922` / `E923` / `E8BB` | Caption buttons |
| Search | `E721` | Search box |
| Refresh | `E72C` | Check for updates |
| Info | `E946` | About |
| Warning | `E7BA` | Caution banner |
| Brightness | `E706` | Display / brightness pages |
| Game | `E7FC` | Profiles (used above) |
| Keyboard | `E765` | Hotkeys (used above) |
| Colour | `E790` | Theme (used above) |

Codes other than the caption glyphs above are from memory (**unverified**); confirm in the WinUI 3 Gallery icon page before shipping.

## Motion
- Use the platform's built-in transitions (WinUI page transitions, connected animations). Keep durations short, roughly 150–300 ms (rule of thumb).
- Respect the OS "Animation effects" setting: `new UISettings().AnimationsEnabled` (read-only bool). When it is false, skip custom storyboards and use instant state changes. In CSS, use `prefers-reduced-motion`. WPF also has `SystemParameters.ClientAreaAnimation`.
- Never animate a tray pop-up in a way that delays input.
- More: [[Motion and Micro-interactions]].

## Accessibility (Narrator, keyboard, contrast, scaling)
Cross-check with [[Accessibility Checklist]]. The full implementation guide (AutomationPeers, live regions, focus, text scaling, test tools) is [[Accessibility for Desktop Apps]]; the essentials stay here because they affect visual design.

**Narrator / UI Automation names**
- Image-only buttons and images **must** have `AutomationProperties.Name`. Text controls get their name from their content automatically.
- Don't put the control type in the name ("Settings", not "Settings button"). Narrator already says the role.
- Form fields: point at their visible label with `AutomationProperties.LabeledBy="{Binding ElementName=HotkeyLabel}"`. Use `AutomationProperties.HelpText` for longer hints.
- Live status ("Profile applied"): in WinUI set `AutomationProperties.LiveSetting="Polite"` on the status text so Narrator announces changes (WPF supports the same property from .NET Framework 4.7.1, unverified). After changing the text you must raise the `LiveRegionChanged` event from the element's automation peer; see [[Accessibility for Desktop Apps]].
- Localise automation names too (the WinUI `.resw` key form is `MyButton.[using:Microsoft.UI.Xaml.Automation]AutomationProperties.Name`; see [[Localisation for Desktop Apps]]).

**Keyboard**
- Every action reachable by Tab / Shift+Tab / arrows / Enter / Space / Esc. Logical tab order (`TabIndex` only to fix real problems).
- Access keys: WPF `_Settings` in `Content`, WinUI `AccessKey="S"`. Keyboard accelerators for main commands (`Ctrl+,` for settings is a common convention).
- Never remove focus visuals. WinUI's are on by default. In WPF themes check that `FocusVisualStyle` is visible in dark mode.
- Hotkey recorder controls must be operable without a mouse and announce the captured combination.
- Tray menu: reachable with Win+B → arrows → Enter/Shift+F10, so make sure the menu has items with names.

**Text scaling and DPI**
- Windows "Text size" (Settings → Accessibility) scales text up to 225%. Don't hard-code heights on rows that contain text. Use `Auto` rows and `MinHeight`, and let cards wrap.
- Per-monitor V2 DPI in `app.manifest` (see [[Desktop Starter Template]]). Test 100/150/200% and drag between monitors.

**Contrast numbers to design against (WCAG 2.2 AA):** 4.5:1 for body text, 3:1 for large text (18.66 px bold / 24 px regular and up), 3:1 for focus indicators, control borders and meaningful icons.

**Tools**
- **Accessibility Insights for Windows**: Live Inspect (the UIA tree and properties), **FastPass** (automated checks plus a Tab-stops test), event recording and a colour contrast checker. Run FastPass on every main window before each release.
- Narrator: Ctrl+Win+Enter to toggle. Do one pass through onboarding, settings and the main flow with the screen off.

## Performance and memory
- **Mica is cheap** (wallpaper sampled once). **Acrylic is expensive** (live blur): use it only for transient surfaces. Tauri `acrylic`/`blur` and Electron `acrylic` show visible lag on drag/resize on some builds.
- A tray app's window should be **closed or hidden with its content released** when not visible. WPF keeps the visual tree alive for a hidden window, so for a big settings window consider closing it and recreating it on demand. H.NotifyIcon has an "efficiency mode" helper for hidden windows (`WindowExtensions.Hide(enableEfficiencyMode: true)` per its README).
- Virtualise long lists: WPF `VirtualizingStackPanel.IsVirtualizing="True"` with `VirtualizationMode="Recycling"`. WinUI `ListView`/`ItemsRepeater` virtualise by default unless you put them inside a `StackPanel` or `ScrollViewer` that measures them at infinite height.
- Avoid `DropShadowEffect` and `BlurEffect` on large WPF elements: they force software rendering of that subtree.
- Freeze brushes and geometries you create in code (`brush.Freeze()`).
- Load icons as font glyphs or vector paths, not big PNGs at many sizes.
- Startup look: show the window only after the first layout pass (WPF `ContentRendered`, Electron `ready-to-show`, Tauri `visible: false` then `show()` after the frontend signals ready) so users never see an unstyled frame.

## Troubleshooting (symptom → cause → fix)

| Symptom | Likely cause | Fix |
|---|---|---|
| Mica never appears (solid colour) | Transparency effects off, Battery Saver, window inactive, Windows 10, or build < 22621 for DWM attribute 38 | Expected fallback. Check Settings → Personalisation → Colours → Transparency. Make sure your fallback colour looks right |
| Mica appears only in the title bar | A `Background` on the root Grid/Page/NavigationView paints over it | Set intermediate layers to `Transparent`. In WPF raw DWM: clear `Window.Background` and `CompositionTarget.BackgroundColor` |
| White flash when the window opens (Tauri/WebView2/Electron) | WebView paints white before CSS loads | Tauri: `noRedirectionBitmap` hint, show the window after the first paint. Electron: create hidden and show on `ready-to-show` |
| Can't click the search box in the title bar (WinUI) | It's inside the drag region | `InputNonClientPointerSource.SetRegionRects(Passthrough, ...)` and recompute on `SizeChanged`, or use the `TitleBar` control's `Content` |
| Whole title bar not draggable | `SetTitleBar` not called, or called with an element that has no background | Give the element `Background="Transparent"` (not null) and call `SetTitleBar` after `ExtendsContentIntoTitleBar = true` |
| System title bar flashes, then disappears | `ExtendsContentIntoTitleBar` set after the window was shown | Set it in the constructor |
| Exception setting `PreferredHeightOption` | `ExtendsContentIntoTitleBar` still false | Set extends first |
| XAML error on `ExtendsContentIntoTitleBar` (WinUI) | It is not settable in XAML on `Window` | Set it in code-behind |
| Snap Layouts flyout missing on maximise | Home-made caption buttons | Use WPF-UI `TitleBar`, WinUI system caption buttons, the 1.7+ `TitleBar` control, or Electron `titleBarOverlay` |
| White caption on a dark app | DWM dark mode not set (WPF without WPF-UI) | `DwmHelper.SetDarkTitleBar` on `SourceInitialized` and on theme change |
| Caption buttons wrong colour after forcing Light/Dark (WinUI) | System buttons follow Windows, not your `RequestedTheme` | Set `AppWindow.TitleBar.Button*Color` on theme change |
| Theme doesn't follow the system after a while | `UISettings` local was garbage-collected | Keep it in a field |
| Forced Dark flips back to Light when Windows changes | `SystemThemeWatcher` still running while the user forced a theme | Only watch when the choice is System |
| Unreadable text in high contrast | Hard-coded brushes / `StaticResource` | `ThemeResource`/`DynamicResource` + HighContrast dictionaries |
| Blurry icons at 150% | Single 16 px bitmap scaled | Multi-size `.ico`, vector glyphs |
| Squares instead of icons on Windows 10 | Segoe Fluent Icons missing | `FontFamily="Segoe Fluent Icons, Segoe MDL2 Assets"` |
| `WPF0001` build error | Experimental `ThemeMode` API used in code | `<NoWarn>$(NoWarn);WPF0001</NoWarn>` |
| NuGet warns WPF-UI package is deprecated | Using 4.0.3–4.2.0 | Update to 4.3.0 |
| Caption colour is blue-ish instead of red (DWM) | COLORREF byte order is `0x00BBGGRR` | Swap R and B |
| Avalonia 12 build error on `SystemDecorations` | Renamed in 12 | Use `WindowDecorations` |

## Testing the look
- Matrix every release: light, dark, high contrast (Aquatic and Desert at least), transparency off, 100/150/200% DPI, mixed-DPI monitors, text size 150%+, Windows 10 22H2 if supported (no Mica, no rounded corners, MDL2 icon fallback).
- A Windows 11 Home dev PC can't run Windows Sandbox or Hyper-V. Use VMware Workstation Pro (free) or VirtualBox for a Windows 10 / Windows 11 Enterprise evaluation VM. Details: [[Desktop Testing Crash Reporting and CI]].
- Take screenshots of each theme for the Store listing at the same time.
- Snapshot-test pages per theme to catch accidental regressions ([[Snapshot Testing with Verify]]; UI driving in [[UI Automation for Desktop and Web]]).

## Checklist
- [ ] Main window uses Mica (or a deliberate solid fallback) and every intermediate layer is transparent.
- [ ] Custom title bar: 32/48 px, all empty space draggable, interactive controls passthrough, inactive state dims, Snap Layouts works.
- [ ] Theme setting offers System / Light / Dark and switches live without restart.
- [ ] DWM dark caption set on every window you don't fully draw (WPF without WPF-UI, overlays, dialogs).
- [ ] High contrast: no brand colours, system brushes only, readable in Aquatic and Desert.
- [ ] Fonts: Segoe UI Variable with Segoe UI fallback; icons Segoe Fluent Icons with MDL2 fallback.
- [ ] Multi-size `.ico` and light/dark tray icons following the **taskbar** theme.
- [ ] Animations skipped when `AnimationsEnabled` is false / `prefers-reduced-motion`.
- [ ] Text size 150%+ and 200% DPI do not clip.
- [ ] Accessibility Insights FastPass passes on every main window.
- [ ] WPF-UI is 4.3.0+; Windows App SDK is 2.x (not 1.8 or older).

## Reference apps (verified)

| App | What to steal | Stack / status (from repo pages) |
|---|---|---|
| **WinUI 3 Gallery** (Microsoft) | Every control, live and with code. Also the `SampleSystemBackdropsWindow` code | WinUI. On the Store and GitHub |
| **Files** (files-community) | NavigationView + tabs in the title bar, Mica, polished settings | C#/.NET, repo topics say WinUI/WinAppSDK. MIT + MPL-2.0. Store + classic installer |
| **EarTrumpet** | Tray-first app with a flyout that feels native | Repo tagged WPF. Store + Chocolatey |
| **ModernFlyouts** | Replacing OS flyouts (volume, brightness) with Fluent ones | WPF + ModernWpf (inferred from deps). MIT. **Archived 15 Nov 2025**: study it, don't depend on it |
| **PowerToys** (Microsoft) | Settings app layout, per-module toggles, hotkey pickers | Open source. Stack details not verified here |
| **Fluent Screen Recorder** | Minimal single-purpose UI, overlay mode | UWP, MIT, Windows 10 1809+. Listed as discontinued on AlternativeTo |
| **Wintoys** (Bogdan Pătrăucean) | Dashboard of tweak "cards", Store-distributed free + IAP | Store app. Stack unverified |

More teardown notes: [[Productivity and Launcher Teardowns]], [[Gaming Utility Teardowns]], [[UI Patterns That Keep Users]].

## Key takeaways
- Mica plus a transparent custom title bar plus a layered content surface is 80% of the "Windows 11 look".
- WPF-UI 4.3 gives WPF the same look in a few lines (`FluentWindow WindowBackdropType="Mica" ExtendsContentIntoTitleBar="True"` + `TitleBar`). The built-in WPF Fluent theme works but is still experimental (`WPF0001`) in .NET 10.
- On raw Win32/WPF, dark caption and corners need build 22000, and the Mica backdrop attribute needs 22621. Always keep a solid fallback.
- Follow the title bar spec (32/48 px, drag regions, passthrough for interactive controls, Snap Layouts). It is the most common place amateur apps look wrong.
- Offer System/Light/Dark, follow live changes, and let high contrast override everything.
- Use Segoe Fluent Icons and Segoe UI Variable instead of web fonts and Material icons.
- Test light, dark, high contrast, text scaling and 100/150/200% DPI every release, and run Accessibility Insights FastPass.

## Feature ideas to reuse
- A theme override (System/Light/Dark) and an accent-colour-aware highlight, through one `ThemeService` shared by every app.
- Tray flyout in Acrylic that opens next to the clock, like EarTrumpet.
- Card-based settings page that copies PowerToys/Windows Settings: `SettingsCard`/`SettingsExpander` in WinUI, `CardControl`/`CardExpander` in WPF-UI.
- "Search settings" box in a tall title bar that jumps to the matching card.
- A hidden `--theme-test` flag that cycles light → dark → high contrast every few seconds for screenshot runs.
- A tray icon that follows the **taskbar** theme, not the app theme.
- A "Compact mode" toggle (smaller paddings, 28 px rows) for power users, like File Explorer's compact view.

## Worked example
**Goal:** give a clipboard-history tray app's settings window the Windows 11 look with WPF-UI 4.3, a System/Light/Dark choice that switches live, and a solid fallback that still looks right on Windows 10 and with transparency off.

**Step 1 — the window shell.** `FluentWindow` with Mica and a content-extended title bar; content sits on cards, never on an opaque full-window background (that hides Mica).

Not run — check before use.
```xml
<ui:FluentWindow x:Class="ClipHistory.App.Views.SettingsWindow"
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml"
    Title="Clipboard history settings" Width="760" Height="560" MinWidth="560"
    WindowBackdropType="Mica" ExtendsContentIntoTitleBar="True"
    WindowStartupLocation="CenterScreen">
  <Grid>
    <Grid.RowDefinitions><RowDefinition Height="Auto"/><RowDefinition Height="*"/></Grid.RowDefinitions>
    <ui:TitleBar Title="Clipboard history" Grid.Row="0">
      <ui:TitleBar.Icon><ui:ImageIcon Source="pack://application:,,,/Assets/app.ico"/></ui:TitleBar.Icon>
    </ui:TitleBar>
    <ScrollViewer Grid.Row="1" Padding="24,8,24,24">
      <StackPanel>
        <TextBlock Text="Appearance" FontSize="20" FontWeight="SemiBold" Margin="0,0,0,8"/>
        <ui:CardControl Header="App theme" Icon="{ui:SymbolIcon DarkTheme24}">
          <ComboBox SelectedIndex="{Binding ThemeIndex}" MinWidth="160"
                    AutomationProperties.Name="App theme">
            <ComboBoxItem Content="Use system setting"/>
            <ComboBoxItem Content="Light"/>
            <ComboBoxItem Content="Dark"/>
          </ComboBox>
        </ui:CardControl>
      </StackPanel>
    </ScrollViewer>
  </Grid>
</ui:FluentWindow>
```

**Step 2 — apply the theme choice live** and follow Windows when "Use system setting" is selected. WPF-UI's helper names are in the Unverified list, so check them against 4.3.

Not run — check before use.
```csharp
public sealed class ThemeService
{
    public void Apply(AppTheme choice, Window window)
    {
        if (choice == AppTheme.System)
        {
            Wpf.Ui.Appearance.SystemThemeWatcher.Watch(window);          // follows Windows live
            Wpf.Ui.Appearance.ApplicationThemeManager.ApplySystemTheme();
        }
        else
        {
            Wpf.Ui.Appearance.SystemThemeWatcher.UnWatch(window);
            Wpf.Ui.Appearance.ApplicationThemeManager.Apply(
                choice == AppTheme.Dark ? Wpf.Ui.Appearance.ApplicationTheme.Dark
                                        : Wpf.Ui.Appearance.ApplicationTheme.Light,
                Wpf.Ui.Controls.WindowBackdropType.Mica);
        }
    }
}
public enum AppTheme { System, Light, Dark }
```

**Step 3 — let high contrast win.** On start-up and on `SystemParameters.StaticPropertyChanged` for `HighContrast`, switch to the high-contrast dictionary and turn the backdrop off; never force your accent colour over system colours.

**Step 4 — tray icon follows the taskbar, not the app theme.** Read the taskbar's light/dark value (see [[Tray Startup Single Instance and Hotkeys]]), so a dark-themed app on a light taskbar still shows a dark icon.

**Step 5 — test matrix,** every release: light, dark, high contrast (Aquatic and Desert), transparency effects off, Windows 10 22H2 (no Mica: solid background), text size 150 %, and 100/150/200 % DPI on two monitors.

**Notes / markdown app variant:** same shell in WinUI 3 with `<MicaBackdrop/>` and the built-in `TitleBar`; keep Mica on the note list and title bar but give the editor a solid layer brush (long-form text over a translucent backdrop is tiring to read), and make sure the editor's caret and the "preview" toggle stay visible in every theme, including high contrast.

## What great looks like

Use [[Sleek Desktop App UI References]] for real-app benchmarks and [[What Makes a UI Feel Sleek - Patterns and Recipes]] for the recipes behind them. A "sleek" Windows 11 app meets all of these:

| Area | Acceptance bar |
|---|---|
| Materials | Mica (or Mica Alt) on the main window, Acrylic only for transient surfaces; solid fallback with transparency effects off and on Windows 10 |
| Theme | Follows the system light/dark setting and accent colour live, without restart; a manual override exists in Settings |
| Typography | Segoe UI Variable with the Fluent type ramp; no more than 3–4 sizes on a screen; text never below 12 px effective |
| Spacing | A 4 px grid; consistent paddings (e.g. 12/16/24) from shared resources, not per-control magic numbers |
| Controls | Built-in Fluent controls (WinUI 3 or WPF-UI) restyled through resources, not replaced with custom-drawn look-alikes |
| Motion | Short (150–300 ms), purposeful transitions using the platform easing; disabled when Animation effects is off |
| Icons | Segoe Fluent Icons or a consistent icon set; crisp at 100–200% DPI; tray icon readable on light and dark taskbars |
| Title bar | Custom title bar keeps snap layouts and caption buttons accessible ([[Window Management for Desktop Apps]]) |
| Contrast themes | Usable in Aquatic and Desert; focus visuals visible everywhere ([[Accessibility for Desktop Apps]]) |
| First impression | No white flash on open; window appears themed, sized and placed |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Faking Mica with a blurred screenshot or a static gradient | `SystemBackdrop = new MicaBackdrop()` (WinUI 3), WPF-UI `WindowBackdropType.Mica`, Tauri `windowEffects`, Electron `backgroundMaterial: 'mica'` |
| Hard-coding hex colours throughout XAML | Theme resources (`{ThemeResource ...}` / WPF-UI dynamic resources) so light, dark and high contrast all work |
| Dropping the system title bar entirely for a "clean" look | Extend content into the title bar and keep caption buttons (snap layouts, accessibility) |
| Mixing Fluent and Material icons and corner radii | One icon family; one corner-radius scale (Fluent: 4 px controls, 8 px windows/overlays) |
| Long, bouncy animations everywhere | Short, subtle motion; respect reduced motion |
| Using Acrylic on the whole main window | Mica for long-lived windows; Acrylic for flyouts and menus |
| Ignoring Windows 10 | Graceful fallback (solid background, same layout) if Windows 10 is still supported |

## Pitfalls
- **Painting over Mica.** Any non-transparent background between the window and content hides it. Fix: transparent layers, cards for content.
- **Hard-coding colours.** `#FFFFFF` text or brand colours break dark mode and high contrast. Fix: theme brushes via `DynamicResource`/`ThemeResource`.
- **Home-made caption buttons.** Lose Snap Layouts and accessible names. Fix: use the stack's title bar control or native overlay.
- **Opacity for secondary text.** Fails contrast in light mode. Fix: secondary text brush and a contrast check.
- **Acrylic everywhere.** Costs GPU/battery and lags on drag. Fix: Mica for long-lived windows, Acrylic only on flyouts.
- **Forgetting Windows 10.** No Mica, square corners, missing font. Fix: design the solid fallback first if you support 22H2.
- **Old library versions.** WPF-UI 4.0.3–4.2.0 and Windows App SDK 1.8 are deprecated / out of servicing. Fix: WPF-UI 4.3.0, Windows App SDK 2.7.0.
- **Theme only on launch.** Users flip dark mode at sunset. Fix: listen for change events and restyle live.

## FAQ
**WPF-UI or the built-in WPF Fluent theme?** WPF-UI 4.3 for a full Windows 11 look with Mica, title bar and Fluent controls today; the built-in `ThemeMode` if you want no third-party UI dependency and can accept fewer controls (its experimental status in .NET 11 is **unverified**).

**Why can't I see Mica?** Something opaque sits between the window and the content, transparency effects are off, or the OS is older than build 22621 for the backdrop attribute. Check the troubleshooting table.

**Does Mica work on Windows 10?** No. Design a solid fallback colour first and treat Mica as an enhancement.

**How do I support dark mode properly?** Theme brushes through `DynamicResource`/`ThemeResource` everywhere, a System/Light/Dark setting, and live switching. No hard-coded colours such as `#FFFFFF`.

**Do I need custom caption buttons?** No. Use the stack's title bar control so Snap Layouts, accessible names and hover states keep working; see [[Window Management for Desktop Apps]].

**Which icon font?** Segoe Fluent Icons on Windows 11 (fall back to Segoe MDL2 Assets on Windows 10), or Fluent UI System Icons as bundled vectors. See [[Icon Libraries]].

**Is Acrylic better than Mica?** For long-lived windows, no: Acrylic costs GPU and battery. Use Mica for windows and Acrylic for short-lived flyouts.

**How do I make a Tauri or Electron app look like Windows 11?** Window effects (Mica where the framework exposes it), Segoe UI Variable, Fluent spacing and theme following; the recipes above show each.

## Unverified / changes fast
- WPF-UI 4.3 API names for `NavigationViewItem`, `CardControl`, `SystemThemeWatcher`, `ApplicationThemeManager` and the page-provider registration (from samples).
- Whether WPF `ThemeMode` is still experimental (`WPF0001`) in .NET 11, and whether it applies Mica by itself.
- WinUI `TitleBar` control property/event names on Windows App SDK 2.7 (`Subtitle`, `IsPaneToggleButtonVisible`, `PaneToggleRequested`, `LeftHeader`/`RightHeader`).
- Exact type-ramp line heights, `SettingsCard` minimum height, caption button width, close-hover red and most Segoe Fluent glyph codes beyond the caption set.
- Tauri `Effect::Mica` variant spelling, theme-changed event name, and Snap Layouts with `decorations: false`.
- Avalonia 12 names for `ExtendClientAreaToDecorationsHint`, `RequestedThemeVariant` after the 12.0 breaking changes; FluentAvalonia compatibility.
- `SystemUsesLightTheme` as the taskbar registry value; WPF `LiveSetting` support level.
- Versions change fast: Windows App SDK 2.7.0 (2026-11-17), WPF-UI 4.3.0 (2026-05-04), Tauri 2.12.7 (2026-11-18), Electron 45.5.0 (2026-11-24), Avalonia 12.1.x.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — Files, PowerToys and EarTrumpet source for real Mica, title bar and settings layouts.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — navigation view, flyout and dialog behaviour to match.
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — XAML token dictionaries that map onto the Fluent brushes above.
- [[Cookbook - WPF and WinUI UI Recipes]] and [[Errors and Fixes - WPF and WinUI]] — Build Kit recipes and fixes for theming and title bars.
- [[Template - WinUI 3 App]] and [[Template - WPF Tray Utility]] — Build Kit starters with these recipes wired in.
- Design and code Windows apps (Fluent guidance hub): https://learn.microsoft.com/en-us/windows/apps/design/
- WPF-UI documentation: https://wpfui.lepo.co/
- Mica material: https://learn.microsoft.com/en-us/windows/apps/design/style/mica

## Sources
- https://learn.microsoft.com/en-us/windows/apps/design/style/mica — Mica rules and fallback conditions (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design — title bar spec: 32/48 px, drag, inactive state (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/develop/title-bar — `ExtendsContentIntoTitleBar`, `SetTitleBar`, passthrough regions (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/system-backdrop-controller (redirects to /windows/apps/develop/ui/system-backdrops) — `MicaController` rules
- https://learn.microsoft.com/en-us/windows/apps/design/style/rounded-corner — 4/8 px corner radii
- https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwmwindowattribute — DWM attributes 20 and 33
- https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwm_systembackdrop_type — backdrop enum
- https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwm_window_corner_preference — corner enum
- https://learn.microsoft.com/en-us/dotnet/desktop/wpf/whats-new/net90 — WPF Fluent theme introduced
- https://learn.microsoft.com/en-us/dotnet/desktop/wpf/whats-new/net100 — Fluent still in progress in .NET 10
- https://learn.microsoft.com/en-us/dotnet/api/system.windows.application.thememode?view=windowsdesktop-10.0 — `ThemeMode`, `WPF0001`
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingscard
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingsexpander
- https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes — HighContrast dictionaries, `HighContrastAdjustment`
- https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/winrt/microsoft.ui.system.themesettings
- https://learn.microsoft.com/en-us/dotnet/api/system.windows.systemparameters.highcontrast
- https://learn.microsoft.com/en-us/uwp/api/windows.ui.viewmanagement.uisettings.animationsenabled
- https://learn.microsoft.com/en-us/windows/apps/design/accessibility/basic-accessibility-information
- https://learn.microsoft.com/en-us/windows/win32/uxguide/winenv-notification — tray icon sizes
- https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography — type ramp (sizes)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.0 GA 2026-04-29, 2.7.0 on 2026-11-17, 1.8 servicing end 2026-09-24 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-2-0 — SemVer change, `SystemBackdropElement`
- https://learn.microsoft.com/en-us/windows/apps/whats-new/whats-new-for-developers — TitleBar custom drag regions, ApplicationData for unpackaged apps in 2.0 (checked 2026-11)
- https://accessibilityinsights.io/docs/windows/overview/
- https://v2.tauri.app/reference/config/ — `windowEffects`, `transparent`
- https://v2.tauri.app/release/ — tauri 2.12.7 on 2026-11-18 (checked 2026-11)
- https://docs.rs/tauri/latest/tauri/webview/struct.WebviewWindow.html
- https://docs.rs/tauri/latest/tauri/window/struct.EffectsBuilder.html
- https://www.electronjs.org/docs/latest/api/structures/base-window-options — `backgroundMaterial`, `titleBarOverlay`
- https://www.electronjs.org/docs/latest/api/browser-window
- https://releases.electronjs.org/ — Electron 45.5.0 on 2026-11-24 (checked 2026-11)
- https://docs.avaloniaui.net/docs/reference/controls/window
- https://docs.avaloniaui.net/docs/how-to/window-how-to
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12 on 2026-04-07, WindowDecorations rename, themeable decorations (checked 2026-11)
- https://docs.avaloniaui.net/docs/avalonia12-breaking-changes
- https://wpfui.lepo.co/documentation/getting-started.html
- https://wpfui.lepo.co/api/Wpf.Ui.Controls.FluentWindow.html
- https://wpfui.lepo.co/api/Wpf.Ui.Controls.WindowBackdropType.html
- https://www.nuget.org/packages/WPF-UI — 4.3.0 on 2026-05-04; 4.0.3–4.2.0 deprecated (checked 2026-11)
- https://github.com/HavenDV/H.NotifyIcon
- https://github.com/microsoft/WinUI-Gallery
- https://apps.microsoft.com/detail/9P3JFPWWDZRC
- https://github.com/lepoco/wpfui
- https://github.com/files-community/Files
- https://github.com/File-New-Project/EarTrumpet
- https://github.com/ModernFlyouts-Community/ModernFlyouts
- https://www.github.com/MarcAnt01/Fluent-Screen-Recorder
- https://alternativeto.net/software/fluent-screen-recorder/about
- https://www.windowscentral.com/software-apps/wintoys-streamlined-bloatware-removal-and-quick-system-tweaks
- https://bogdan-patraucean.github.io/about/wintoys

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — visual quality bar for desktop apps
- [[Desktop App Engineering MOC]]
- [[Accessibility for Desktop Apps]] — the full accessibility implementation guide
- [[Desktop Starter Template]] — where these recipes plug in
- [[MVVM and Dependency Injection]] — view models behind the pages and theme setting
- [[Tray Startup Single Instance and Hotkeys]] — tray icon and flyout
- [[Windows Desktop Stack Picks]] · [[Cross-Platform Desktop Frameworks Compared]]
- [[Localisation for Desktop Apps]] — localised automation names and right-to-left layouts
- [[Visual Design Fundamentals]] · [[Platform Design Languages]] · [[Design Systems and Tokens]] · [[Motion and Micro-interactions]] · [[Icon Libraries]] · [[Fonts & Typography]]
- [[Accessibility Checklist]] · [[Accessibility Testing for Windows Apps]]
- [[Overlays, Widgets and Desktop Skins Build Guide]]
