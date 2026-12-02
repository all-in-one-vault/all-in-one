---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, accessibility]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How to implement accessibility in WPF, WinUI 3, Avalonia 12 and Tauri/Electron apps: UI Automation names and peers, live announcements, keyboard and focus, high contrast, text scaling, DPI, reduced motion, tray and toast access, plus test tools and a release checklist."
use-when: ["making a desktop app usable with Narrator or NVDA", "adding keyboard support, focus handling or access keys", "supporting high contrast, text size and reduced motion settings", "writing a custom control that needs an AutomationPeer", "running an accessibility pass before a release"]
stack: [csharp, dotnet, wpf, winui3, avalonia, uia, tauri, electron, html]
level: intermediate
verified: 2026-11-27
---

# Accessibility for Desktop Apps

The build-side guide to accessibility for this section's kinds of app: tray utilities (clipboard history, audio switcher), gaming tools, notes apps and security apps such as a 2FA authenticator. It covers what code to write in WPF, WinUI 3 (Windows App SDK 2.x), Avalonia 12 and webview stacks (Tauri 2, Electron). Visual rules (contrast, high contrast palettes, motion) are summarised here and shown in context in [[Modern Windows Look and Fluent Design]]. How to *test* is expanded in [[Accessibility Testing for Windows Apps]], the cross-platform design checklist is [[Accessibility Checklist]], and security-app specifics (password fields, lock screens) are in [[Accessibility and UX of Security Apps]].

> [!summary] TL;DR
> - Windows assistive tech reads your app through **UI Automation (UIA)**. Every interactive element needs a **name**, a correct **role** (control type) and **state**. Image-only buttons need `AutomationProperties.Name`.
> - Announce status changes with a **live region** (`AutomationProperties.LiveSetting="Polite"` + raise `LiveRegionChanged`) or a **UIA notification** (`RaiseNotificationEvent`). Toasts alone are not enough.
> - Everything works from the **keyboard**: logical Tab order, visible focus, Enter/Esc on dialogs, no traps, access keys, and focus moved sensibly after navigation.
> - Respect **high contrast** (system colours only), **text size** (up to 225%), **per-monitor DPI**, and **reduced motion**.
> - Contrast targets (WCAG 2.2 AA): **4.5:1** body text, **3:1** large text, **3:1** for control borders, focus rings and meaningful icons; pointer targets at least **24×24 px**.
> - Before each release: **Accessibility Insights for Windows FastPass** on every main window, then one **Narrator** run through the main flow.

## Use this note when
- You are building the UI of a desktop app and want it usable by keyboard and screen-reader users from day one.
- You wrote a custom control (hotkey recorder, colour slider, volume curve editor) and Narrator says nothing useful.
- A user or Store reviewer reports "can't use it with the keyboard" or "unreadable in high contrast".
- You are doing the accessibility pass on the release checklist ([[Desktop App Release Checklist]]).

Read instead:
- Test methods, tooling depth and automated checks in CI → [[Accessibility Testing for Windows Apps]] and [[UI Automation for Desktop and Web]].
- Design-level checklist for any platform → [[Accessibility Checklist]].
- Game HUD readability and input remapping → [[Game Input and Readability]].
- Security-app lock/unlock and clipboard specifics (authenticators, encrypted stores) → [[Accessibility and UX of Security Apps]] and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

## How Windows accessibility works (one picture)

```mermaid
flowchart LR
    App["Your app<br/>(WPF / WinUI / Avalonia / WebView)"] -->|"AutomationPeers expose<br/>name, role, state, patterns"| UIA["UI Automation core"]
    UIA --> N["Narrator"]
    UIA --> NV["NVDA / JAWS"]
    UIA --> VA["Voice Access"]
    UIA --> T["Test tools<br/>Accessibility Insights, FlaUI"]
    App -->|"LiveRegionChanged /<br/>Notification events"| UIA
```

- **Peers**: each control has an `AutomationPeer` that answers "what are you?" (control type), "what's your name?", "what can you do?" (patterns: Invoke, Toggle, Value, RangeValue, ExpandCollapse, Selection).
- Built-in controls already have correct peers. **You only write peers for custom controls** or when a built-in one is repurposed.
- WebView2 (Tauri, Electron uses Chromium directly) maps HTML + ARIA to UIA, so semantic HTML gets you most of the way.
- Avalonia uses UIA on Windows, NSAccessibility on macOS and, since **Avalonia 12 (2026-04-07)**, an **AT-SPI2** backend on Linux.

## Quick reference: properties by stack

| Need | WPF | WinUI 3 | Avalonia 12 | HTML (Tauri/Electron) |
|---|---|---|---|---|
| Accessible name | `AutomationProperties.Name` | `AutomationProperties.Name` | `AutomationProperties.Name` | visible text, `aria-label`, `<label for>` |
| Name from a visible label | `AutomationProperties.LabeledBy="{Binding ElementName=L}"` | `AutomationProperties.LabeledBy="{x:Bind L}"` | `AutomationProperties.LabeledBy` | `aria-labelledby` |
| Extra hint | `AutomationProperties.HelpText` | `AutomationProperties.HelpText` (also `FullDescription`) | `AutomationProperties.HelpText` | `aria-describedby` |
| Stable test id | `AutomationProperties.AutomationId` | `AutomationProperties.AutomationId` | `AutomationProperties.AutomationId` | `id` / `data-testid` |
| Announce changes | `AutomationProperties.LiveSetting` + `LiveRegionChanged` | `AutomationProperties.LiveSetting` + `LiveRegionChanged` | **unverified** | `aria-live="polite"` / `role="status"` |
| One-off announcement | `AutomationPeer.RaiseNotificationEvent` | `AutomationPeer.RaiseNotificationEvent` | **unverified** | write into a `role="status"` element |
| Hide decoration | `AutomationProperties.IsOffscreenBehavior` / not focusable; peer returns `IsControlElement=false` | `AutomationProperties.AccessibilityView="Raw"` | `AutomationProperties.AccessibilityView` (**unverified**) | `aria-hidden="true"` |
| Heading level | `AutomationProperties.HeadingLevel` (.NET Core 3.0+, **unverified**) | `AutomationProperties.HeadingLevel` | **unverified** | `<h1>`…`<h6>` |
| Access key | `_Save` in `Content` | `AccessKey="S"` | `_Save` / `AccessKey` (**unverified**) | `accesskey` (avoid; use shortcuts) |
| Keyboard shortcut | `KeyBinding` / `InputBindings` | `KeyboardAccelerator` | `KeyBinding` / `HotKey` | `keydown` handler, `aria-keyshortcuts` |

WPF's `LiveSetting` and the `LiveRegionChanged` event need .NET Framework 4.7.1+ or any modern .NET; `RaiseNotificationEvent` arrived for WPF in .NET Core 3.0 / .NET Framework 4.8 (**unverified** exact version). All are present on .NET 10.

## Names and roles: the rules
- Every **interactive** element has a name. Text buttons get it from their content; icon buttons, image buttons, sliders and text boxes usually don't.
- **Don't include the role** in the name: "Settings", not "Settings button". Narrator reads the role.
- **Keep names short and stable**. Put state in state (toggle on/off), not in the name ("Mute", not "Mute (currently on)").
- **Text boxes**: name from their visible label via `LabeledBy`. A placeholder is not a label (it disappears and is low contrast).
- **Localise names** with the rest of the UI ([[Localisation for Desktop Apps]]).
- **Decorative images**: hide them from the tree so screen-reader users don't hear "image, image, image".
- **Lists**: give each item a meaningful name (override `ToString()` on the item model or set `AutomationProperties.Name` in the item template), otherwise Narrator reads the type name, for example `MyUtility.Core.Profile`.

Not run — check before use.
```xml
<!-- WPF: icon button, labelled text box, list item names -->
<Button Command="{Binding OpenSettingsCommand}" AutomationProperties.Name="Settings"
        ToolTip="Settings (Ctrl+,)">
  <TextBlock FontFamily="Segoe Fluent Icons, Segoe MDL2 Assets" Text="&#xE713;" />
</Button>

<TextBlock x:Name="HotkeyLabel" Text="Toggle overlay shortcut" />
<TextBox Text="{Binding Hotkey, UpdateSourceTrigger=PropertyChanged}"
         AutomationProperties.LabeledBy="{Binding ElementName=HotkeyLabel}"
         AutomationProperties.HelpText="Press the keys you want to use, then Enter" />

<ListBox ItemsSource="{Binding Profiles}">
  <ListBox.ItemContainerStyle>
    <Style TargetType="ListBoxItem">
      <Setter Property="AutomationProperties.Name" Value="{Binding DisplayName}" />
    </Style>
  </ListBox.ItemContainerStyle>
</ListBox>
```

## Announcing changes: live regions and notifications

Use a **live region** for a status line that changes ("Profile applied", "3 games detected"). Use a **notification event** for a one-off message with no visible text element, or when you need control over interruption.

Not run — check before use.
```csharp
// WPF: status text marked as a live region, raised when the text changes
// XAML: <TextBlock x:Name="StatusText" Text="{Binding StatusText}"
//                  AutomationProperties.LiveSetting="Polite" />
using System.Windows.Automation;
using System.Windows.Automation.Peers;

public static class A11y
{
    public static void AnnounceLiveRegion(UIElement element)
    {
        var peer = UIElementAutomationPeer.FromElement(element)
                   ?? UIElementAutomationPeer.CreatePeerForElement(element);
        peer?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);
    }

    // One-off announcement without a visible element (.NET Core 3.0+ WPF; unverified exact availability)
    public static void Notify(UIElement anyElementInWindow, string message, string activityId)
    {
        var peer = UIElementAutomationPeer.FromElement(anyElementInWindow)
                   ?? UIElementAutomationPeer.CreatePeerForElement(anyElementInWindow);
        peer?.RaiseNotificationEvent(
            AutomationNotificationKind.ActionCompleted,
            AutomationNotificationProcessing.ImportantMostRecent,
            message, activityId);
    }
}

// In the view's code-behind, hook the VM property change (view concern, so code-behind is fine):
// vm.PropertyChanged += (_, e) => { if (e.PropertyName == nameof(vm.StatusText)) A11y.AnnounceLiveRegion(StatusText); };
```

Not run — check before use.
```csharp
// WinUI 3 equivalent
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;

var peer = FrameworkElementAutomationPeer.FromElement(StatusText)
           ?? FrameworkElementAutomationPeer.CreatePeerForElement(StatusText);
peer.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);

// or a notification:
peer.RaiseNotificationEvent(AutomationNotificationKind.ActionCompleted,
    AutomationNotificationProcessing.ImportantMostRecent, "Profile applied", "ProfileApplied");
```

| `AutomationNotificationProcessing` | Use for |
|---|---|
| `ImportantMostRecent` | Result of the user's action ("Saved") — replaces older queued ones |
| `ImportantAll` | Errors the user must hear, all of them |
| `MostRecent` | Frequent progress ticks; only the newest is read |
| `All` | Rare; queue everything |
| `CurrentThenMostRecent` | Read the current one, then only the latest |

Rules:
- `Polite` waits for Narrator to finish; `Assertive` interrupts. Use `Assertive` only for errors.
- Don't announce every progress percent. Announce start, 25/50/75%, and done, or use `MostRecent`.
- The `activityId` groups related notifications so a newer one can replace an older one.
- Web: `<div role="status" aria-live="polite">` and change its text; `role="alert"` for errors.

## Custom controls: writing an AutomationPeer

Example: a **hotkey recorder** control (common in gaming utilities). Without a peer Narrator calls it "custom" with no value. Expose it as an **Edit** control with a **Value** pattern so it reads "Toggle overlay shortcut, edit, Ctrl+Shift+F9".

Not run — check before use.
```csharp
// WPF
using System.Windows;
using System.Windows.Automation;
using System.Windows.Automation.Peers;
using System.Windows.Automation.Provider;
using System.Windows.Controls;

public class HotkeyBox : Control
{
    public static readonly DependencyProperty ComboTextProperty =
        DependencyProperty.Register(nameof(ComboText), typeof(string), typeof(HotkeyBox),
            new PropertyMetadata("", OnComboChanged));
    public string ComboText { get => (string)GetValue(ComboTextProperty); set => SetValue(ComboTextProperty, value); }

    public HotkeyBox() { Focusable = true; IsTabStop = true; }

    protected override AutomationPeer OnCreateAutomationPeer() => new HotkeyBoxAutomationPeer(this);

    private static void OnComboChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        if (UIElementAutomationPeer.FromElement((UIElement)d) is HotkeyBoxAutomationPeer p)
            p.RaisePropertyChangedEvent(ValuePatternIdentifiers.ValueProperty, e.OldValue, e.NewValue);
    }
}

public sealed class HotkeyBoxAutomationPeer(HotkeyBox owner) : FrameworkElementAutomationPeer(owner), IValueProvider
{
    private HotkeyBox Box => (HotkeyBox)Owner;

    protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Edit;
    protected override string GetClassNameCore() => nameof(HotkeyBox);
    protected override bool IsKeyboardFocusableCore() => true;

    public override object? GetPattern(PatternInterface p) =>
        p == PatternInterface.Value ? this : base.GetPattern(p);

    // IValueProvider
    public string Value => string.IsNullOrEmpty(Box.ComboText) ? "None" : Box.ComboText;
    public bool IsReadOnly => true;                 // set by key presses, not by typing text
    public void SetValue(string value) => throw new ElementNotEnabledException();
}
```

WinUI differences: override `GetPatternCore(PatternInterface)` instead of `GetPattern`, and the namespaces are `Microsoft.UI.Xaml.Automation*`. Avalonia: override `OnCreateAutomationPeer()` returning a `ControlAutomationPeer` subclass (**unverified** member names for 12).

### Which control type and pattern for common custom controls

| Custom control | Control type | Pattern(s) |
|---|---|---|
| Hotkey recorder | Edit | Value (read-only) |
| Volume / brightness slider (custom drawn) | Slider | RangeValue (`Minimum`, `Maximum`, `Value`, `SmallChange`, `LargeChange`) |
| Tile that toggles a tweak | Button or CheckBox | Toggle (`ToggleState`) |
| Expandable card | Group / custom | ExpandCollapse |
| Colour swatch picker | List + ListItem | Selection / SelectionItem |
| Per-game profile row with actions | ListItem | Invoke on child buttons, not the row |
| Canvas curve editor | Custom | Expose points as children (each a Slider), or provide a parallel table view |

If a custom control is too hard to expose, **offer an equivalent accessible path** (numeric input next to the curve editor).

## Keyboard and focus

### Rules
1. **Tab order follows reading order** (left→right, top→bottom). Fix layout order before reaching for `TabIndex`.
2. **Visible focus** on every focusable element in every theme. Contrast of the focus indicator at least 3:1.
3. **Enter = default action, Esc = cancel/close** in dialogs and flyouts.
4. **No keyboard traps**: you can always Tab out, and Esc closes pop-ups.
5. **Arrow keys inside composite controls** (lists, radio groups, tabs, nav views); Tab moves between controls.
6. **Access keys** for menu-like commands, **accelerators** for frequent actions (Ctrl+S, Ctrl+F, Ctrl+, for settings, F1 for help).
7. **After navigation or closing a dialog, put focus somewhere sensible**: the new page's heading/first control, or back on the button that opened the dialog.
8. **Every mouse-only gesture has a keyboard alternative** (drag-to-reorder → "Move up/down" commands; hover-only buttons → also visible on focus).

Not run — check before use.
```xml
<!-- WPF dialog: Enter/Esc, Tab cycles inside, focus starts in the first field -->
<Window ... FocusManager.FocusedElement="{Binding ElementName=NameBox}"
        KeyboardNavigation.TabNavigation="Cycle">
  <StackPanel Margin="24">
    <Label Content="_Profile name" Target="{Binding ElementName=NameBox}" />   <!-- Alt+P focuses the box -->
    <TextBox x:Name="NameBox" Text="{Binding Name}" />
    <StackPanel Orientation="Horizontal" HorizontalAlignment="Right" Margin="0,16,0,0">
      <Button Content="_Save" IsDefault="True" Command="{Binding SaveCommand}" />    <!-- Enter -->
      <Button Content="Cancel" IsCancel="True" Margin="8,0,0,0" />                   <!-- Esc -->
    </StackPanel>
  </StackPanel>
  <Window.InputBindings>
    <KeyBinding Key="F1" Command="{Binding HelpCommand}" />
  </Window.InputBindings>
</Window>
```

Not run — check before use.
```xml
<!-- WinUI 3: accelerators and access keys -->
<Button Content="Save" AccessKey="S" Command="{x:Bind ViewModel.SaveCommand}">
  <Button.KeyboardAccelerators>
    <KeyboardAccelerator Modifiers="Control" Key="S" />
  </Button.KeyboardAccelerators>
</Button>
```
WinUI shows accelerator text in tooltips automatically (`KeyboardAcceleratorPlacementMode`); press Alt to show access-key tips. `ContentDialog` already handles Enter/Esc and focus return.

Moving focus after navigation:

Not run — check before use.
```csharp
// WPF view code-behind
Loaded += (_, _) => PageTitle.Focus();               // TextBlock needs Focusable="True" for this
// WinUI
Loaded += (_, _) => FirstControl.Focus(FocusState.Programmatic);
```

### Global hotkeys and screen readers
- Don't default to combinations screen readers use: **Caps Lock** and **Insert** are the Narrator/NVDA modifiers; Narrator also uses Win+Ctrl+Enter, Win+Ctrl+N.
- Avoid Win+letter shortcuts (reserved by Windows) and Ctrl+Alt+Delete-style combos.
- Make every global hotkey **configurable and disable-able**, and show conflicts in plain text. Implementation: [[Tray Startup Single Instance and Hotkeys]] and [[Hotkeys, Audio, Input and RGB]].

## High contrast (contrast themes)

When a contrast theme is on, the user's colours win. Swap every custom brush to system colours and drop Mica, gradients and brand colours. Windows 11 ships **Aquatic, Desert, Dusk and Night sky**.

| System colour (WinUI `SystemColor…Color` / WPF `SystemColors.…BrushKey` / CSS) | Use |
|---|---|
| `SystemColorWindowColor` / `WindowBrushKey` / `Canvas` | Backgrounds |
| `SystemColorWindowTextColor` / `WindowTextBrushKey` / `CanvasText` | Text |
| `SystemColorHotlightColor` / `HotTrackBrushKey` / `LinkText` | Links |
| `SystemColorGrayTextColor` / `GrayTextBrushKey` / `GrayText` | Disabled text |
| `SystemColorHighlightColor` / `HighlightBrushKey` / `Highlight` | Selection background, focus |
| `SystemColorHighlightTextColor` / `HighlightTextBrushKey` / `HighlightText` | Selected text |
| `SystemColorButtonFaceColor` / `ControlBrushKey` / `ButtonFace` | Button background |
| `SystemColorButtonTextColor` / `ControlTextBrushKey` / `ButtonText` | Button text and borders |

Implementation per stack (code in [[Modern Windows Look and Fluent Design]]):
- **WinUI**: a `HighContrast` entry in `ThemeDictionaries` for each custom brush; reference with `{ThemeResource}`; detect with `ThemeSettings.HighContrast` (Windows App SDK 1.4+).
- **WPF**: `SystemParameters.HighContrast` + `SystemParameters.StaticPropertyChanged`; brushes via `{DynamicResource {x:Static SystemColors.WindowBrushKey}}`. WPF-UI 4.3 has a `HighContrast` application theme (name from samples, **unverified**).
- **Web**: `@media (forced-colors: active)`; Chromium already forces system colours, so mostly fix borders that disappear (add `border: 1px solid ButtonText`) and SVG icons (`fill: currentColor`). Use `forced-color-adjust: none` only on things like colour swatches where the real colour is the content.
- **Icons**: monochrome glyph fonts recolour automatically; full-colour PNG icons do not. Provide an outline variant or put them on a `ButtonFace` plate.
- Never convey state by colour only (red/green dots): add text or a glyph.

## Text size, DPI and layout

- **Text size** (Settings → Accessibility → Text size) goes from 100% to **225%**. Read it with `UISettings.TextScaleFactor` (1.0–2.25) and listen to `UISettings.TextScaleFactorChanged`.
- **WinUI** scales text automatically (`IsTextScaleFactorEnabled` is true by default). Don't turn it off.
- **WPF** does not follow the Text size setting for its default font in all cases (**unverified**; test it). If it doesn't, apply the factor yourself to the root `FontSize`.
- **Web**: Chromium-based webviews generally honour it through the system font scale (**unverified** for WebView2 and Electron 45); always use `rem`/`em`, not fixed px heights.
- **Layout rules**: `Auto` rows, `MinHeight` not `Height`, `TextWrapping="Wrap"`, scroll containers on every page, no text in images, test at 225% text with 200% DPI.
- **DPI**: declare **PerMonitorV2** in `app.manifest` (see [[Desktop Starter Template]]); test 100/125/150/200% and drag between mixed-DPI monitors. Overlays and tray flyouts are the usual offenders.

Not run — check before use.
```csharp
// WPF: follow the Windows "Text size" setting (only if testing shows WPF ignores it)
using Windows.UI.ViewManagement;

public sealed class TextScaleService
{
    private readonly UISettings _ui = new();    // keep in a field, or events stop
    private const double BaseFontSize = 14;

    public TextScaleService()
    {
        Apply();
        _ui.TextScaleFactorChanged += (_, _) => Application.Current.Dispatcher.BeginInvoke(Apply);
    }

    private void Apply()
    {
        // Assumes your styles use DynamicResource "AppFontSize" (your own key)
        Application.Current.Resources["AppFontSize"] = BaseFontSize * _ui.TextScaleFactor;
    }
}
```

Not run — check before use.
```xml
<!-- app.manifest excerpt -->
<application xmlns="urn:schemas-microsoft-com:asm.v3">
  <windowsSettings>
    <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
  </windowsSettings>
</application>
```

## Motion, flashing and timing
- Respect **Animation effects**: WinUI/WPF `new UISettings().AnimationsEnabled`, WPF `SystemParameters.ClientAreaAnimation`, CSS `prefers-reduced-motion`. When off, use instant state changes.
- Nothing flashes more than **3 times per second** (WCAG 2.3.1). This matters for FPS overlays and RGB previews.
- No auto-dismissing content the user must read in under ~5 seconds without a way to extend it; snackbars/toasts with important info stay until dismissed or are repeated in the UI.
- Auto-lock timers (security apps such as an authenticator): warn before locking and let the user extend (see [[Accessibility and UX of Security Apps]]).

## Contrast numbers to design against

| Item | WCAG 2.2 AA requirement |
|---|---|
| Body text (< 24 px regular, < 18.66 px bold) | **4.5:1** |
| Large text (≥ 24 px regular or ≥ 18.66 px bold) | **3:1** |
| UI component boundaries (text box border, toggle track) and meaningful icons | **3:1** against adjacent colours (1.4.11) |
| Focus indicator | Visible, not hidden behind other content (2.4.11, AA); 3:1 recommended (2.4.13 is AAA) |
| Pointer targets | At least **24×24 CSS px** or enough spacing (2.5.8, new in 2.2) |
| Disabled controls | Exempt, but still make them recognisable |

Tips: Fluent secondary text brushes are designed to pass on their own surfaces; `Opacity="0.7"` on text often fails in light mode. Check your accent-on-Mica combinations in both themes. Tools: Accessibility Insights colour contrast analyser, or any WCAG checker from [[Colour & Palette Tools]].

## Tray icons, toasts and background apps
- **Tray icon tooltip text is its accessible name.** Make it say the app name and state ("Audio Switcher: Headset").
- Users reach the tray with **Win+B**, then arrows, then **Enter** (primary action) or **Shift+F10 / Menu key** (context menu). Test both.
- The **context menu** must have text items (no icon-only items), with access keys if possible.
- A tray **flyout window** must take focus when opened, support Esc to close, and return focus afterwards.
- **Toasts**: Narrator reads them automatically. Keep the text self-contained, give action buttons real text, and never put the *only* copy of important information in a toast (users can turn notifications off or have Focus/Do not disturb on). Toast setup: [[Notifications Settings Logging and System Integration]].
- **Overlays** that are click-through (`WS_EX_TRANSPARENT`) are invisible to assistive tech by design; mirror their information in the main window or tray tooltip.

## Webview stacks (Tauri 2, Electron)
- Use **semantic HTML first** (`<button>`, `<label>`, `<input type="checkbox">`, headings, lists). ARIA only to fill gaps; "no ARIA is better than bad ARIA".
- Custom `div` buttons need `role="button"`, `tabindex="0"`, Enter **and** Space handlers. Better: use `<button>`.
- Respect `prefers-color-scheme`, `prefers-reduced-motion`, `forced-colors`, and use `:focus-visible` styles that meet 3:1.
- Native window parts (title bar overlay, menus, tray) are accessible through the framework; your HTML title-bar buttons are not unless you name them.
- Electron: Chromium enables its accessibility tree when an AT is detected; `app.setAccessibilitySupportEnabled(true)` forces it (useful for automated tests). Electron 45.5.0 (2026-11-24) is current.
- Automated checks: **axe-core** via Playwright (`@axe-core/playwright`) against the dev server or packaged app. See [[UI Automation for Desktop and Web]].

Not run — check before use.
```html
<!-- Status line, toggle and labelled input in a Tauri/Electron UI -->
<label for="hotkey">Toggle overlay shortcut</label>
<input id="hotkey" readonly aria-describedby="hotkey-help" value="Ctrl+Shift+F9">
<p id="hotkey-help">Press the keys you want, then Enter.</p>

<button type="button" aria-pressed="false" id="mute">Mute</button>

<div role="status" aria-live="polite" id="status"></div>
<script>
  document.getElementById('mute').addEventListener('click', e => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', String(on));
    document.getElementById('status').textContent = on ? 'Muted' : 'Unmuted';
  });
</script>
<style>
  :focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
  @media (forced-colors: active) { button { border: 1px solid ButtonText; } }
</style>
```

## Testing tools

| Tool | What it does | When |
|---|---|---|
| **Accessibility Insights for Windows** | Live Inspect (UIA tree), **FastPass** (automated rules + Tab-stops test), colour contrast, event listener | Every main window, every release |
| **Inspect.exe** (Windows SDK, `C:\Program Files (x86)\Windows Kits\10\bin\<version>\x64\`) | Older UIA tree inspector | Quick checks if Accessibility Insights isn't installed |
| **AccEvent.exe** (Windows SDK) | Shows UIA events as they fire | Debug live regions/notifications that don't speak |
| **Narrator** (Win+Ctrl+Enter) | The real experience; Caps Lock+Space toggles scan mode | Main flows, before release |
| **NVDA** (free) | Second screen reader; many power users prefer it | Main flows on bigger releases |
| **Axe.Windows** (NuGet, same rules engine as Accessibility Insights) | Automated UIA scan from tests/CI | CI smoke test (API **unverified**) |
| **FlaUI** | UIA-driven UI tests; asserting names exist doubles as an a11y test | CI; see [[Desktop Testing Crash Reporting and CI]] |
| **axe-core / Playwright** | Web content rules | Tauri/Electron UIs |
| **Windows contrast themes + Text size 225%** | Visual check | Every release |

A five-minute manual script per release:
1. Unplug the mouse. Launch, complete onboarding, change a setting, apply a profile, open and close every dialog, quit, using only the keyboard.
2. Turn on Narrator and repeat step 1 with eyes closed for the main flow.
3. Switch to Aquatic, then Desert. Look for invisible borders, icons and text.
4. Set Text size to 200% and DPI to 150%. Look for clipping.
5. Turn off Animation effects. Check nothing still slides or bounces.
6. Win+B into the tray; open the menu from the keyboard.

## Automated accessibility checks in CI

Tools catch missing names, wrong roles and contrast; they never prove usability. They do stop regressions cheaply.

### WPF / WinUI 3: every focusable element has a name (FlaUI)

Not run — check before use. (FlaUI.UIA3 4.x API names; check the installed version.)
```csharp
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.UIA3;
using Xunit;

public class AccessibilitySmokeTests
{
    [Fact]
    public void Main_window_interactive_elements_have_names()
    {
        using var app = Application.Launch(@"..\..\publish\MyUtility.exe", "--ui-test --no-telemetry");
        using var automation = new UIA3Automation();
        var window = app.GetMainWindow(automation, TimeSpan.FromSeconds(10));
        Assert.NotNull(window);

        var interactive = new[] { ControlType.Button, ControlType.CheckBox, ControlType.ComboBox,
                                  ControlType.Edit, ControlType.Slider, ControlType.ListItem,
                                  ControlType.MenuItem, ControlType.RadioButton, ControlType.Hyperlink };
        var failures = window.FindAllDescendants()
            .Where(e => interactive.Contains(e.Properties.ControlType.ValueOrDefault))
            .Where(e => e.Properties.IsOffscreen.ValueOrDefault == false)
            .Where(e => string.IsNullOrWhiteSpace(e.Properties.Name.ValueOrDefault)
                        || e.Properties.Name.ValueOrDefault.Contains('.'))   // "MyApp.Models.Profile" = ToString() leak
            .Select(e => $"{e.Properties.ControlType.ValueOrDefault} AutomationId='{e.Properties.AutomationId.ValueOrDefault}'")
            .ToList();

        app.Close();
        Assert.True(failures.Count == 0, "Unnamed controls:\n" + string.Join("\n", failures));
    }
}
```
- Run it on a Windows runner with an interactive desktop session (GitHub-hosted Windows runners have one; services and some self-hosted agents don't).
- The `Contains('.')` heuristic catches type names leaking through `ToString()`; adjust it if your names legitimately contain dots (version numbers).
- Axe.Windows can run the same rule set as Accessibility Insights from tests (**unverified** API; see the testing note).

### Tauri / Electron: axe-core with Playwright

Not run — check before use.
```typescript
// tests/a11y.spec.ts — runs against the Vite dev server that serves the app's UI.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const route of ['/', '/settings', '/profiles']) {
  test(`no WCAG A/AA violations on ${route}`, async ({ page }) => {
    await page.goto(`http://localhost:1420${route}`);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map(v => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test('dark theme still meets contrast', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'none' });
  await page.goto('http://localhost:1420/');
  const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(results.violations).toEqual([]);
});
```
For Electron, Playwright can also drive the packaged app (`_electron.launch`) and run axe on its windows; Tauri apps are usually tested through the dev server plus WebDriver for the packaged build ([[UI Automation for Desktop and Web]]).

## Cross-platform: VoiceOver (macOS) and Orca (Linux)

If the app ships on macOS or Linux ([[macOS and Linux Packaging Basics]]):

| Check | macOS | Linux |
|---|---|---|
| Screen reader | VoiceOver (`Cmd+F5`); rotor (`VO+U`) lists headings, links, form controls | Orca (GNOME, `Super+Alt+S`) through AT-SPI2 |
| Keyboard | "Keyboard navigation" setting must be on for Tab to reach all controls; test both | Tab order as on Windows |
| Reduced motion | `prefers-reduced-motion` / `NSWorkspace.accessibilityDisplayShouldReduceMotion` | GNOME "Reduce animation" maps to `prefers-reduced-motion` in WebKitGTK (**unverified**) |
| Contrast | "Increase contrast" setting; `prefers-contrast: more` in web content | High-contrast GTK theme |
| Stack support | Avalonia 12 (NSAccessibility), Electron and Tauri (WKWebView) map HTML to the Mac accessibility API | Avalonia 12 AT-SPI2; Electron (Chromium) yes; Tauri on WebKitGTK has had gaps (**unverified** current state) |

## Legal and procurement context (UK, EU, US side by side)

General orientation, not legal advice. Most small consumer desktop apps aren't directly regulated, but business and public-sector buyers increasingly ask.

| Region | What applies | What buyers ask for |
|---|---|---|
| EU | The European Accessibility Act (applies from 2025-06-28) covers specific products and services (e-commerce, banking, e-books, some consumer hardware and OS); EN 301 549 is the technical standard behind it and behind public-sector procurement | EN 301 549 conformance statement |
| UK | Equality Act 2010 (reasonable adjustments); Public Sector Bodies Accessibility Regulations 2018 for public-sector websites and apps | WCAG 2.2 AA statement for public-sector work |
| US | Section 508 for federal procurement; ADA case law mostly about websites and services | An Accessibility Conformance Report (ACR) on the VPAT template |

Practical step: once the app sells to companies or public bodies, keep a short ACR/VPAT-style document listing WCAG 2.2 AA criteria and your status for each. Whether the EAA covers a given desktop app depends on what it does; check with someone qualified if the app is in one of the listed categories (**unverified** scope for general software).

## Errors and symptoms → fixes

| Symptom | Cause | Fix |
|---|---|---|
| Narrator says "button" with no name | Icon-only button without a name | `AutomationProperties.Name` |
| Narrator reads `MyApp.Models.Profile` for list items | Item has no name, falls back to `ToString()` | Override `ToString()` or set the name in the item container style |
| Narrator says "custom" on your control | No `AutomationPeer` | Override `OnCreateAutomationPeer`, return a peer with the right control type/patterns |
| Status changes are silent | `LiveSetting` set but no event raised, or element not in the tree | Raise `LiveRegionChanged` after the text changes; make sure the element is visible (not collapsed) |
| Notification event never speaks | Raised on a peer of an element not in the visual tree, or app window not focused | Raise from an element in the active window; check with AccEvent |
| Focus disappears after closing a dialog | Owner not set or focus not restored | Set dialog `Owner`; restore focus to the invoking button |
| Tab skips a custom control | `Focusable`/`IsTabStop` false | Set both true; peer returns `IsKeyboardFocusableCore() == true` |
| Tab order jumps around | Visual order differs from tree order, or random `TabIndex` values | Reorder XAML; remove `TabIndex` |
| Can't leave a text box with Tab | `AcceptsTab="True"` on a single-line box | Only allow tabs in multi-line editors, and document Ctrl+Tab to leave |
| Focus ring invisible in dark mode | Custom `FocusVisualStyle` with a dark brush | Theme-aware brush with 3:1 contrast |
| Borders vanish in high contrast | Border drawn with a brand brush that high contrast doesn't map | `HighContrast` theme dictionary / `forced-colors` border using `ButtonText` |
| Coloured PNG icons unreadable in contrast themes | Bitmaps don't recolour | Glyph fonts or SVG with `currentColor`; outline variants |
| Text clipped at 200% text size | Fixed `Height` on rows or buttons | `Auto` rows, `MinHeight`, wrapping, scroll viewer |
| Blurry or wrongly sized UI on second monitor | Not PerMonitorV2 | Manifest `dpiAwareness` PerMonitorV2 |
| Accessibility Insights: "BoundingRectangle not valid" | Collapsed/zero-size element still exposed | Hide it from the tree or remove it |
| Accessibility Insights: "Name must not include control type" | Name like "Save button" | Drop the role word |
| Webview buttons not reachable by Tab | `div` with click handler | `<button>` or `role="button"` + `tabindex="0"` + key handlers |

## Decision guide

| If… | Then |
|---|---|
| You use only built-in controls | Names on icon buttons, labels on inputs, live region for status. That's most of the work |
| You built a custom control | Write an `AutomationPeer`, or replace it with a styled built-in control (`ControlTemplate`) which keeps the peer for free |
| You can't make a visual editor accessible | Add an accessible alternative (table, numeric fields) next to it |
| You need cross-platform screen-reader support in .NET | Avalonia 12 (UIA, NSAccessibility, AT-SPI2) — see [[Cross-Platform Desktop Frameworks Compared]] |
| Your UI is HTML (Tauri/Electron) | Semantic HTML + axe-core; native parts are handled by the framework |
| You ship to the Microsoft Store | Run Accessibility Insights first; Store certification can flag accessibility issues (**unverified** how strictly in 2026) |

## Checklist
- [ ] Every interactive element has a short, role-free, localised name; inputs use `LabeledBy`.
- [ ] Decorative images hidden from the UIA tree; list items have meaningful names.
- [ ] Status changes announced via live region or notification event; errors announced assertively.
- [ ] Custom controls have peers with the right control type and patterns.
- [ ] Full keyboard operation: logical Tab order, visible focus, Enter/Esc, no traps, access keys/accelerators, focus restored after dialogs.
- [ ] Global hotkeys avoid Caps Lock/Insert/Win combos and are configurable.
- [ ] High contrast: system colours only; tested in Aquatic and Desert.
- [ ] Text size 225% and DPI 200% don't clip; PerMonitorV2 declared.
- [ ] Animations off when Animation effects is off; nothing flashes > 3/sec.
- [ ] Contrast ≥ 4.5:1 text, ≥ 3:1 UI and focus; targets ≥ 24×24 px.
- [ ] Tray tooltip names the app and state; tray menu and flyout keyboard-reachable.
- [ ] Toasts never the only place for important information.
- [ ] Accessibility Insights FastPass clean; one Narrator pass of the main flow.

## Worked example
**Goal:** make an audio-switcher tray app's settings window and its "output device switched" feedback usable with Narrator and the keyboard. The app has a list of saved output profiles (Speakers, Headset), a volume slider (0–100 %), a custom "spatial sound" swatch toggle and a tray icon.

**Step 1 — name every control that has no visible text.** The slider has a label beside it, so link them with `LabeledBy`; the icon-only "Add profile" button needs an explicit name.

Not run — check before use.
```xml
<!-- SettingsPage.xaml (WPF + WPF-UI) -->
<TextBlock x:Name="VolumeLabel" Text="Volume" />
<Slider Minimum="0" Maximum="100" SmallChange="1" LargeChange="10"
        Value="{Binding Volume}"
        AutomationProperties.LabeledBy="{Binding ElementName=VolumeLabel}"
        AutomationProperties.HelpText="Output volume for the selected profile" />

<ui:Button Icon="{ui:SymbolIcon Add24}" Command="{Binding AddProfileCommand}"
           AutomationProperties.Name="Add profile"
           ToolTip="Add profile (Ctrl+N)" />
```

**Step 2 — give the custom swatch toggle a peer** so Narrator says "Spatial sound, toggle button, on" instead of "custom control".

Not run — check before use.
```csharp
public sealed class SwatchToggle : ToggleButton
{
    protected override AutomationPeer OnCreateAutomationPeer() => new SwatchTogglePeer(this);
}

public sealed class SwatchTogglePeer(SwatchToggle owner) : ToggleButtonAutomationPeer(owner)
{
    protected override string GetClassNameCore() => nameof(SwatchToggle);
    protected override AutomationControlType GetAutomationControlTypeCore()
        => AutomationControlType.Button; // ToggleButton peer already exposes the Toggle pattern
}
```

**Step 3 — announce the hotkey profile switch.** The user presses `Ctrl+Alt+A` while a game is focused; a toast may be suppressed by Do Not Disturb, so also raise a UIA notification from the (hidden) main window when it exists, and keep the tray tooltip in sync.

Not run — check before use.
```csharp
public void AnnounceProfile(string profileName, Window? window)
{
    _tray.ToolTipText = $"Audio Switcher: {profileName}";
    if (window is null || !window.IsLoaded) return;
    var peer = UIElementAutomationPeer.FromElement(window)
               ?? UIElementAutomationPeer.CreatePeerForElement(window);
    peer?.RaiseNotificationEvent(
        AutomationNotificationKind.ActionCompleted,
        AutomationNotificationProcessing.MostRecent,
        $"Profile {profileName} applied",
        "AudioProfileChanged");
}
```

**Step 4 — keyboard pass.** Tab order: profile list → slider → swatch → Save. `Esc` closes the window to the tray, `Ctrl+N` adds a profile, arrow keys move the slider by 1 and Page Up/Down by 10. No default global hotkey uses Caps Lock or Insert (Narrator modifiers).

**Step 5 — verify.** Run Accessibility Insights FastPass on the settings window, then do the main flow with Narrator (`Win+Ctrl+Enter`) at 200 % text size and with a contrast theme on. For a security app such as a 2FA authenticator, repeat the same steps for the unlock screen and the account list; password boxes must keep `IsPassword` semantics and never put the secret in `Name` or `HelpText` (see [[Accessibility and UX of Security Apps]]).

## Worked example 2: an Avalonia 12 budgeting app on Windows, macOS and Linux

**Goal:** a cross-platform personal budgeting app with a transactions grid, a category pie chart and a "add transaction" dialog, usable with Narrator, VoiceOver and Orca.

1. **Grid.** Use the `DataGrid` with real column headers; each row's accessible name is "2026-11-30, Groceries, minus 42.10" (set via `AutomationProperties.Name` binding on the row style), so screen readers don't read raw object names.
2. **Chart alternative.** A pie chart is not accessible on its own. Next to it, a "Show as table" toggle reveals a plain list (category, amount, percent). The chart itself gets `AutomationProperties.Name="Spending by category, chart"` and `HelpText="Use Show as table for values"`.
3. **Dialog.** Focus moves to the first field on open; `Esc` cancels; validation errors are announced through a live region ("Amount must be a number") and the field gets focus.
4. **Colour.** Income/expense colours never stand alone: amounts carry a sign and an icon; colours pass 4.5:1 in light and dark themes.
5. **Test per OS:** Narrator + FlaUI smoke test on Windows, VoiceOver rotor on macOS (headings and form controls listed), Orca on Ubuntu GNOME. Note in the release issue which platform had which gap.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Names and roles | Every interactive element has a short, role-free, localised name; the automated name test passes on every main window |
| Keyboard | The main flow completes with the mouse unplugged; focus is always visible and lands somewhere sensible after every dialog and navigation |
| Announcements | Status changes speak once (no duplicates, no silence); errors are announced and focused |
| Themes | Usable in two contrast themes, at 225% text size and 200% DPI, with animations off |
| Custom controls | Each has an `AutomationPeer` with the right control type and patterns, or an accessible alternative view |
| Web UIs | axe-core reports no WCAG 2.2 A/AA violations on each route, light and dark |
| Process | FastPass + a Narrator run before each release; regressions caught by CI; a conformance summary exists if selling to organisations |
| Polish | Accessibility is part of the look, not bolted on: focus rings designed to match the visual style ([[What Makes a UI Feel Sleek - Patterns and Recipes]], [[Sleek Desktop App UI References]]) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Icon-only buttons with a `ToolTip` but no `AutomationProperties.Name` | Tooltips aren't names in every case; set the name explicitly |
| Names that include the role ("Save button") or state ("Mute on") | Role and state come from the control type and patterns |
| `FocusVisualStyle="{x:Null}"` to remove the "ugly" focus ring | Restyle it to match the design with 3:1 contrast; never remove it |
| `div onClick` buttons in Tauri/Electron UIs | `<button>`; if impossible, `role`, `tabindex` and Enter/Space handlers |
| Hard-coded colours that disappear in contrast themes | Theme resources and system colours; `forced-colors` media query in HTML |
| Fixed `Height` on text rows | `Auto` sizing, wrapping, minimum heights |
| Announcing every progress tick | Milestones only, `MostRecent` processing |
| Assuming passing FastPass means accessible | Always do a real screen-reader run |
| Default global hotkeys on Caps Lock or Insert | Those are screen-reader modifiers; pick other defaults and make them configurable |

## Pitfalls
- **Treating accessibility as a final polish step.** Custom controls built without peers are expensive to retrofit. Fix: pick built-in controls first, peers from day one.
- **Putting state in the name.** "Mute (on)" confuses and breaks automation tests. Fix: Toggle pattern.
- **Relying on colour or hover.** Fix: text/glyph plus colour; show hover-only actions on focus too.
- **Over-announcing.** Every progress tick read aloud is noise. Fix: `MostRecent`, milestones only.
- **Hard-coded brushes and opacity text.** Fails high contrast and contrast ratios. Fix: theme/system brushes.
- **Shortcut collisions with screen readers.** Fix: avoid Caps Lock/Insert modifiers by default.
- **Testing only with the tools.** FastPass passing doesn't mean it's usable. Fix: a real Narrator run.
- **Charts and canvases with no alternative.** Fix: a table view or text summary next to every visualisation.
- **Custom title bars with unnamed buttons.** Fix: keep system caption buttons or name and expose your own ([[Window Management for Desktop Apps]]).
- **Localising the UI but not the accessible names.** Fix: names come from the same resource files as visible text ([[Localisation for Desktop Apps]]).

## FAQ
**Do I need to do anything for built-in WPF or WinUI controls?** Mostly no: they ship with peers. You still have to give icon-only buttons a name, link labels with `LabeledBy`, and fix tab order.

**Live region or `RaiseNotificationEvent`?** Use a live region when a visible text element changes (a status line); use a notification for transient events with no lasting text, like "Profile applied". Don't use both for the same event or Narrator speaks twice.

**Does a tray-only app need accessibility work?** Yes. The tray menu must be reachable with `Win+B` then arrows, items need text (not glyph-only), and state changes need an announcement or tooltip update. See [[Tray Startup Single Instance and Hotkeys]].

**How do I test without a screen-reader user?** FastPass catches missing names and contrast; a 10-minute Narrator run through the main flow catches the rest. Deeper method in [[Accessibility Testing for Windows Apps]] and automated checks in [[UI Automation for Desktop and Web]].

**What contrast do I need for a dark theme?** The same WCAG 2.2 AA numbers: 4.5:1 for body text, 3:1 for large text, borders, focus rings and meaningful icons. Check accent-on-dark combinations, which often fail.

**Should the app follow Windows text size?** Yes: test at 225 %. Layouts with fixed heights clip first; use auto-sizing rows and `TextWrapping`.

**Is accessibility required for Store listing?** Store policy asks apps not to block assistive technology; whether certification tests it in depth in 2026 is **unverified** (see the list below). Build it in anyway; it also makes UI tests far easier because automation uses the same names.

**Can I put the current state into the control's name?** No. Use the Toggle or RangeValue pattern so state is reported separately, otherwise automation tests and screen readers both break.

**Do I need a VPAT?** Only when organisations ask; it's a self-assessment against WCAG (and Section 508/EN 301 549). Keep it honest; "partially supports" with notes is better than a false "supports".

**Which second screen reader should I test with?** NVDA on Windows (free, widely used). On macOS, VoiceOver is the only practical one.

## Unverified / changes fast
- FlaUI 4.x property accessors (`Properties.Name.ValueOrDefault`), `@axe-core/playwright` tag names for WCAG 2.2.
- European Accessibility Act scope for general desktop software; WebKitGTK reduced-motion and accessibility support for Tauri on Linux.
- Exact .NET version that added `RaiseNotificationEvent` and `HeadingLevel` to WPF (both present on .NET 10).
- Whether WPF follows the Windows Text size setting by default; whether WebView2/Electron 45 honour it.
- Avalonia 12 accessibility API names (live regions, notifications, `AccessibilityView`, peer class names).
- Axe.Windows NuGet API surface; Store certification strictness on accessibility in 2026.
- WPF-UI 4.3 `HighContrast` theme name.
- Inspect.exe/AccEvent.exe install path depends on the Windows SDK version.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and Files are good places to read real `AutomationProperties` use in WinUI 3 settings pages.
- [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — keyboard and focus behaviour each control should have.
- [[Cookbook - WPF and WinUI UI Recipes]] and [[Errors and Fixes - WPF and WinUI]] — Build Kit recipes that pair with this note.
- [[Template - WPF Tray Utility]] — the Build Kit tray template to add the peers and announcements to.
- [[Official Documentation Directory]] — where the Windows accessibility docs sit.
- Accessibility overview for Windows apps: https://learn.microsoft.com/en-us/windows/apps/design/accessibility/accessibility
- Custom automation peers: https://learn.microsoft.com/en-us/windows/apps/design/accessibility/custom-automation-peers
- Accessibility Insights for Windows: https://accessibilityinsights.io/docs/windows/overview/

## Sources
- https://learn.microsoft.com/en-us/windows/apps/design/accessibility/basic-accessibility-information — names, LabeledBy, HelpText, AccessibilityView (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes — contrast themes and system colours (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/winrt/microsoft.ui.system.themesettings — WinUI high contrast detection
- https://learn.microsoft.com/en-us/dotnet/api/system.windows.systemparameters.highcontrast — WPF high contrast flag
- https://learn.microsoft.com/en-us/uwp/api/windows.ui.viewmanagement.uisettings.animationsenabled — animation setting
- https://accessibilityinsights.io/docs/windows/overview/ — FastPass, Live Inspect, contrast checker
- https://www.w3.org/TR/WCAG22/ — contrast 4.5:1/3:1, non-text contrast, focus not obscured, target size 24×24, three flashes
- https://avaloniaui.net/blog/avalonia-12 — AT-SPI2 Linux accessibility backend, release 2026-04-07 (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.x current (checked 2026-11)

- https://github.com/FlaUI/FlaUI — FlaUI UIA testing (general knowledge; not re-fetched 2026-12)
- https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright — `@axe-core/playwright` (general knowledge)
- https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en — EAA applying from 2025-06-28 (general knowledge; not re-fetched)
- https://www.section508.gov/sell/acr/ — Accessibility Conformance Reports (general knowledge)

## Related
- [[Desktop App Engineering MOC]]
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — polish that stays accessible
- [[Window Management for Desktop Apps]] · [[macOS and Linux Packaging Basics]]
- [[Modern Windows Look and Fluent Design]] — theming, high contrast dictionaries, title bars
- [[Accessibility Testing for Windows Apps]] — deeper testing guide
- [[Accessibility Checklist]] — design-level checklist
- [[Accessibility and UX of Security Apps]] — password fields, lock/unlock, timeouts
- [[MVVM and Dependency Injection]] — status properties, commands and key bindings
- [[Tray Startup Single Instance and Hotkeys]] · [[Notifications Settings Logging and System Integration]]
- [[UI Automation for Desktop and Web]] · [[Desktop Testing Crash Reporting and CI]]
- [[Localisation for Desktop Apps]] · [[Game Input and Readability]] · [[Colour & Palette Tools]]
- [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] — access keys, accessible shortcut names, command palette
