---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, accessibility, uia]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to test accessibility of WPF/WinUI 3 apps and their web views: Accessibility Insights FastPass, Axe.Windows and FlaUI checks in CI, axe-core with Playwright for web UI, a repeatable keyboard/Narrator/NVDA/high-contrast/text-size script, common XAML fixes, and lighter checks for games and Roblox UI."
use-when: ["checking a new or changed screen for accessibility problems", "adding automated accessibility checks to UI tests", "doing the accessibility pass before a release", "fixing Narrator not reading a control or status message", "testing a Tauri, WebView2 or web app with axe-core"]
stack: [csharp, dotnet, wpf, winui, uia, axe-windows, playwright, axe-core]
level: intermediate
verified: 2026-11-28
---

# Accessibility Testing for Windows Apps

> [!summary] TL;DR
> - Run **Accessibility Insights for Windows → FastPass** (automated checks + tab stops, about 5 minutes) on every new or changed screen.
> - Automate regressions: **Axe.Windows** inside FlaUI UI tests, a FlaUI "every focusable element has a name and AutomationId" test, and **`@axe-core/playwright`** for web UI.
> - Automated checks find only part of the problems. Every release, do a **keyboard-only, Narrator (then NVDA), high-contrast, text-size 150–225% and display-scale** pass (20–30 minutes).
> - Typical fixes: `AutomationProperties.Name` on icon buttons, `LabeledBy`, live regions for status, theme resources instead of hard-coded colours, visible focus.
> - Any keyboard or screen-reader blocker is **at least S2**. Recruit one beta tester who uses assistive technology daily.

## Use this note when

- You've built or changed a screen.
- You're writing UI tests and want accessibility checks in them.
- A user says Narrator, NVDA or keyboard navigation doesn't work.
- **Read instead:** *what* good accessibility looks like → [[Accessibility Checklist]]; security-app specifics (unlock flows, secrets and screen readers) → [[Accessibility and UX of Security Apps]]; the automation library → [[UI Automation for Desktop and Web]]; web E2E setup → [[End-to-End Web Testing with Playwright]]; Roblox/game input and readability → [[Game Input and Readability]].

Accessible apps reach more buyers, avoid one-star reviews from keyboard and screen-reader users, and are easier to automate, because UI Automation powers both Narrator and [[UI Automation for Desktop and Web|FlaUI]].

## Targets

- Aim for **WCAG 2.2 level AA** as the yardstick, even for desktop apps (WCAG is written for web content but the success criteria map well to desktop UI).
- Key numbers: **4.5:1** contrast for normal text, **3:1** for large text and for UI component boundaries and focus indicators; target size at least **24×24 CSS px** (WCAG 2.2 AA, 2.5.8) and bigger for touch.
- If you sell into the EU, the European Accessibility Act has applied since 28 June 2025 to some consumer products and e-commerce services. Whether a given desktop utility falls in scope is a legal question (**unverified**, check [[Legal and Ops for Indie Software]]).

## The tools

| Tool | What it does | Where |
|---|---|---|
| **Accessibility Insights for Windows** | Free Microsoft tool. **FastPass** is a two-step check (automated checks + tab stops) meant to find common, high-impact problems in under five minutes. Also offers a live inspector and colour contrast checking | accessibilityinsights.io |
| **Axe.Windows** (NuGet) | The rules engine behind Accessibility Insights' automated checks. It takes UI Automation data and checks it against accessibility rules, and you can call it from tests | NuGet |
| **Narrator** | Built-in screen reader. `Win + Ctrl + Enter` toggles it | Windows |
| **NVDA** | Free, widely used third-party screen reader. Test with it too if you can | nvaccess.org |
| **Inspect.exe** | Windows SDK tool for browsing the UIA tree and properties | Windows SDK |
| **axe-core / `@axe-core/playwright`** | Automated checks for web UI (Tauri frontends, WebView2 panels, web apps) | npm |
| **Accessibility Insights for Web** | Browser extension: FastPass and guided assessment for web pages | Edge/Chrome store |
| Windows **colour filters** | Simulate colour-blindness (Settings > Accessibility > Colour filters) | Windows |

**Automated checks cover only part of WCAG.** The Accessibility Insights docs say plainly that most accessibility problems can only be found by manual testing. Automate what you can, and still do the manual script every release.

## Step 1: FastPass on every new or changed screen (5 minutes)

1. Run your app and open the screen.
2. Start Accessibility Insights for Windows, hover or select the app window, and choose **FastPass**.
3. **Automated checks**: fix every failure. You can file issues straight from the results.
4. **Tab stops**: tab through the screen. The tool highlights and lists each element that gets focus (it listens to UIA focus-changed events). Check that:
   - every interactive control can be reached,
   - the order matches the visual order,
   - there are no keyboard traps,
   - focus is always visible.

Typical FastPass failures in WPF/WinUI apps and what they mean:

| Failure | Usual cause | Fix |
|---|---|---|
| Name property missing / empty | Icon-only button, image | `AutomationProperties.Name` |
| Name same as ControlType | `Name="Button"` | Give a meaningful name |
| BoundingRectangle not on screen | Collapsed-but-focusable elements, off-screen panels | Set `IsTabStop=False` / `Visibility=Collapsed` properly |
| Focusable element with no keyboard access | Custom control without `Focusable`/key handling | Make it focusable and handle Enter/Space |
| Siblings with same name and control type | List items "Delete", "Delete", "Delete" | Include context: "Delete GitHub entry" |

## Step 2: automated checks in your test suite

Run Axe.Windows inside a UI test so regressions fail CI. The API below is a sketch: the `Config.Builder` / `ScannerFactory` shape is from memory, so check it against the current Axe.Windows README (**unverified**).

Not run — check before use.
```csharp
// dotnet add package Axe.Windows
using Axe.Windows.Automation;

[Trait("Category", "UI")]
public class AccessibilityScanTests
{
    [Fact]
    public void Main_window_has_no_automated_accessibility_errors()
    {
        using var session = new AppSession(TestPaths.AppExe, Directory.CreateTempSubdirectory("a11y-").FullName);

        var config = Config.Builder.ForProcessId(session.App.ProcessId)
            .WithOutputFileFormat(OutputFileFormat.A11yTest)     // writes a file Accessibility Insights can open (unverified)
            .WithOutputDirectory("TestResults/a11y")
            .Build();
        var scanner = ScannerFactory.CreateScanner(config);
        var results = scanner.Scan(null);                       // shape unverified, see README

        results.WindowScanOutputs.Sum(w => w.ErrorCount).ShouldBe(0);
    }
}
```

Scan each important screen, not just the main window: open Settings, the entry editor, the overlay configuration, then scan again. Upload the output files from CI so you can open failures in Accessibility Insights.

A cheap FlaUI-only check is already in [[Desktop Testing Crash Reporting and CI]]: every button must have a name. Extend the same idea:

Not run — check before use.
```csharp
[Fact]
public void All_interactive_elements_have_names_and_ids()
{
    using var session = new AppSession(TestPaths.AppExe, Directory.CreateTempSubdirectory("a11y-").FullName);
    var interactive = session.Main.FindAllDescendants()
        .Where(e => e.Properties.IsKeyboardFocusable.ValueOrDefault)
        .ToList();

    var problems = interactive
        .Where(e => string.IsNullOrWhiteSpace(e.Name) || string.IsNullOrWhiteSpace(e.AutomationId))
        .Select(e => $"{e.ControlType} '{e.Name}' id='{e.AutomationId}'")
        .ToList();

    problems.ShouldBeEmpty();
}

[Fact]
public void Tab_order_follows_reading_order_on_settings()
{
    using var session = new AppSession(TestPaths.AppExe, Directory.CreateTempSubdirectory("a11y-").FullName);
    new MainPage(session.Main).OpenSettings();

    var visited = new List<string>();
    for (var i = 0; i < 12; i++)
    {
        FlaUI.Core.Input.Keyboard.Type(FlaUI.Core.WindowsAPI.VirtualKeyShort.TAB);
        var focused = session.Automation.FocusedElement();
        visited.Add(focused.AutomationId);
    }

    visited.Take(4).ShouldBe(["Settings.HotkeyBox", "Settings.MicBoost", "Settings.StartWithWindows", "Settings.Save"]);
}
```

The tab-order test uses real keyboard input, so it needs an interactive desktop and focus on the app window. Keep it in the UI job. Method names are from FlaUI as last read, not re-checked (**unverified**).

### Web UI (Tauri, WebView2 panels, web apps)

Not run — check before use.
```ts
// Playwright test against the dev server, or a WebView2 page attached over CDP
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("settings page has no detectable a11y violations", async ({ page }) => {
  await page.goto("http://localhost:1420/settings");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .exclude("#third-party-widget")              // only for things you truly can't fix
    .analyze();
  expect(results.violations).toEqual([]);
});

test("dialog traps focus and returns it", async ({ page }) => {
  await page.goto("http://localhost:1420/notes");
  const opener = page.getByRole("button", { name: "Add note" });
  await opener.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});
```

Running AxeBuilder on a WebView2 page reached through `connectOverCDP` should work, because it only needs a Playwright `page`. This hasn't been confirmed for WebView2 (**unverified**). The `wcag22aa` tag name is from axe-core's tag list as last read (**unverified**).

## Step 3: manual script each release (20–30 minutes)

**Keyboard only** (unplug the mouse):
- [ ] Every action in the main flows works with Tab, Shift+Tab, arrows, Enter, Space and Escape
- [ ] Dialogs trap focus while open and return it to the opener when closed
- [ ] Shortcuts are shown (tooltips or menus) and don't clash with screen-reader keys
- [ ] Focus is visible on every element, including in dark mode
- [ ] Gaming overlay: can you dismiss or configure it without the mouse?
- [ ] Tray menu opens with the keyboard (Win+B, arrows, Enter/Shift+F10)

**Narrator** (`Win + Ctrl + Enter`), then NVDA if you can:
- [ ] Each control announces a sensible **name, role and state** ("Auto-lock, toggle switch, on")
- [ ] Icon-only buttons have names (`AutomationProperties.Name`)
- [ ] Form fields announce their label (`AutomationProperties.LabeledBy`) and errors
- [ ] Status changes are announced: "Saved", "Copied, clears in 30 seconds", "Focus session started"
- [ ] Apps that show secrets (2FA codes, recovery keys): secrets are **not** read aloud unless the user reveals them, and the reveal state is announced
- [ ] Lists announce position ("3 of 12") and selection

**Visual settings:**
- [ ] **High contrast** / contrast themes: every element visible, with no hard-coded colours hiding text
- [ ] **Text size 150–225%** (Settings > Accessibility > Text size): nothing clipped or overlapping
- [ ] **Display scale** 100–200% and mixed-DPI monitors
- [ ] **Animation effects off**: no essential information only in motion. Overlays respect it
- [ ] **Colour filters** (deuteranopia, protanopia): status colours still distinguishable, or backed by icons/text
- [ ] Contrast checked with Accessibility Insights' colour contrast tool (4.5:1 for body text)

### Screen-reader keys you'll need

| Action | Narrator | NVDA |
|---|---|---|
| Start/stop | `Win+Ctrl+Enter` | `Ctrl+Alt+N` (if shortcut set) |
| Stop speaking | `Ctrl` | `Ctrl` |
| Read current item | `Narrator+Tab` (**unverified**) | `NVDA+Tab` |
| Next item (scan/browse) | `Narrator+Right` | Arrow keys in browse mode |
| Read window | `Narrator+W` | `NVDA+B` |
| Modifier key | Caps Lock or Insert | Insert (or Caps Lock in laptop layout) |

## Common fixes in WPF and WinUI 3

Not run — check before use.
```xml
<!-- Icon-only button -->
<Button AutomationProperties.Name="Copy code"
        AutomationProperties.AutomationId="Entry.CopyCode"
        ToolTipService.ToolTip="Copy code (Ctrl+C)">
    <FontIcon Glyph="&#xE8C8;" />
</Button>

<!-- Label association -->
<TextBlock x:Name="AutoLockLabel" Text="Auto-lock after" />
<ComboBox AutomationProperties.LabeledBy="{Binding ElementName=AutoLockLabel}" />

<!-- Announce status changes (WinUI 3 / UWP-style LiveSetting) -->
<TextBlock x:Name="StatusText"
           AutomationProperties.LiveSetting="Polite"
           Text="{x:Bind ViewModel.Status, Mode=OneWay}" />

<!-- Decorative image: keep it out of the UIA tree -->
<Image Source="/Assets/hero.png" AutomationProperties.AccessibilityView="Raw" />

<!-- Help text read after the name -->
<PasswordBox AutomationProperties.Name="Account password"
             AutomationProperties.HelpText="At least 12 characters" />
```

In WinUI 3 a live region also needs the change raised from code (for example by calling `RaiseAutomationEvent(AutomationEvents.LiveRegionChanged)` on the peer from `FrameworkElementAutomationPeer.FromElement(StatusText)`). Check that it actually speaks in Narrator. In WPF (.NET Framework 4.7.1 and later, and modern .NET), `AutomationProperties.LiveSetting` exists too, with the same need to raise the event. Treat these exact details as **unverified** and confirm them by listening in Narrator.

Not run — check before use.
```csharp
// WinUI 3 code-behind: announce after the status text changes
private void AnnounceStatus()
{
    var peer = FrameworkElementAutomationPeer.FromElement(StatusText)
               ?? FrameworkElementAutomationPeer.CreatePeerForElement(StatusText);
    peer?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);
}
```

More fixes:
- **Colours:** use theme resources (`{ThemeResource ...}` in WinUI, `SystemColors` / dynamic resources in WPF) so high-contrast themes work. Search XAML for hard-coded hex colours before release.
- **Focus visuals:** don't set `FocusVisualStyle="{x:Null}"` in WPF without replacing it with a visible style.
- **Custom controls:** override `OnCreateAutomationPeer` and return a peer with the right control type and patterns (Toggle, Value, Invoke).
- **Text scaling:** avoid fixed heights on text containers; let them grow.

## Games, overlays and Roblox

Desktop accessibility tools don't see inside a game's rendered UI. Lighter checks still help:
- Readable text at 1080p on a 15-inch laptop and on a phone; UI scale option if text is small ([[Game Input and Readability]]).
- Colour-blind check with Windows colour filters or a simulator on screenshots; never use colour alone for team/rarity.
- All actions available without precise timing where possible; remappable keys in PC games.
- Roblox: test on a phone in Studio's device emulator and a real phone; tap targets big enough; text not clipped with large system font sizes where Roblox respects them (**unverified** behaviour). See [[Roblox UI References]] and [[UI Development]].

## Track it

- Add an **"Accessibility"** label to issues. Any bug that blocks keyboard or screen-reader users is at least **S2** ([[Bug Triage Repro and Crash Dumps]]).
- Add the manual script to the release QA pass ([[Beta Testing and Manual QA]]).
- If possible, recruit at least one beta tester who uses a screen reader or keyboard every day. They'll find more in a week than automated checks find in a year.

## Accessibility checks for other product types

The Windows tools above don't reach phones, browsers, Discord or game engines. Each platform has its own automated layer, and each still needs a human pass.

| Product | Automated check | Manual check each release |
|---|---|---|
| Web app / SaaS / marketing site | `@axe-core/playwright` 4.14.x on every key page and every open dialog state; keyboard tests for menus and dialogs | Keyboard-only, NVDA + Firefox or Chrome, VoiceOver + Safari, 200% zoom, reflow at 320 px wide ([[Web Accessibility WCAG 2.2 AA]]) |
| Browser extension | axe on the popup, options and side panel pages (they are ordinary pages in Playwright, see [[Browser Extension End-to-End Testing]]); content-script UI injected into a fixture page | Popup reachable by keyboard shortcut, focus lands inside the popup, injected UI doesn't steal focus from the host page |
| Flutter app | `meetsGuideline(...)` in widget tests: `androidTapTargetGuideline`, `iOSTapTargetGuideline`, `labeledTapTargetGuideline`, `textContrastGuideline` | TalkBack and VoiceOver on real devices, largest system font, dark mode |
| React Native / Expo | Testing Library queries by role and label (`getByRole("button", { name: "Save" })`) fail when labels are missing; eslint-plugin-react-native-a11y (**unverified** current name and status) | Same device pass as Flutter ([[Mobile Accessibility and Localisation for Expo and Flutter]]) |
| Native Android | Espresso `AccessibilityChecks.enable()` runs the Accessibility Test Framework on every view action | TalkBack, Switch Access, font scale 200% |
| Native iOS | XCUITest `try app.performAccessibilityAudit()` (Xcode 15 / iOS 17 and later) | VoiceOver rotor, Dynamic Type at the largest accessibility size |
| Discord bot | Lint your own message payloads in unit tests: every button has a text label (not emoji only), images have descriptions, no information only in colour of an embed side bar | Read a few replies with a screen reader in the Discord desktop client |
| Roblox game | Unit-test UI builders for minimum text size and that `TextScaled` text has a `UITextSizeConstraint` max/min; no automated screen-reader checks exist | Phone emulator at small screen sizes, colour-blind filters on screenshots ([[Roblox UI References]]) |
| Godot / Unity game | Unit-test settings: UI scale, subtitle toggle and key remapping persist; contrast of HUD colours checked in a test using the same palette constants | Play a level with subtitles on, sound off, and a remapped control scheme |

### Gate on "no new violations", not "zero violations", for an existing app

An older app may have dozens of known axe issues. Failing CI on all of them blocks every PR; ignoring them lets new ones in. Commit a baseline of known violation IDs per page and fail only on new ones, then shrink the baseline as fixes land.

Not run — check before use.
```ts
// tests/a11y.spec.ts — Playwright + axe with a committed baseline per page
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";

const baseline: Record<string, string[]> = JSON.parse(
  fs.readFileSync("tests/a11y-baseline.json", "utf8"),   // { "/settings": ["color-contrast#.muted-hint"] }
);

const pages = ["/", "/settings", "/billing"];

for (const path of pages) {
  test(`a11y: no new violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    const found = violations
      .filter(v => v.impact === "serious" || v.impact === "critical")
      .flatMap(v => v.nodes.map(n => `${v.id}#${n.target.join(" ")}`));

    const known = new Set(baseline[path] ?? []);
    const fresh = found.filter(f => !known.has(f));
    expect(fresh, `New accessibility violations:\n${fresh.join("\n")}`).toEqual([]);
  });
}
```

Notes: the `wcag22aa` tag exists in axe-core's tag list (checked 2026-12-01). Moderate and minor findings are reported but not gated here; review them before each release. Selectors in the baseline break when markup changes, which is a feature: a changed element gets re-checked.

### Scan every state, not just the first paint

Axe only sees the DOM that exists when `analyze()` runs. Open each dialog, menu, error state and empty state, then scan again. A sign-up form with no errors shown can pass while its error messages have no `aria-describedby` link.

## Decision guide

| Situation | Do |
|---|---|
| New screen | FastPass before merging |
| UI test suite exists | Add Axe.Windows scan + names/IDs test per key screen |
| Web UI | `@axe-core/playwright` in E2E tests + a keyboard test for dialogs |
| Before release | Manual script (keyboard, Narrator, contrast, text size, scale) |
| User reports a screen-reader problem | Reproduce with Narrator and NVDA, inspect with Inspect.exe, fix name/role/state |
| Game UI | Readability, colour-blind and input checks; no UIA tools |

## Axe.Windows API (confirmed 2026-11-28)

The Axe.Windows automation reference confirms the shape sketched in Step 2, with two changes worth knowing:

| API | Fact |
|---|---|
| `Config.Builder.ForProcessId(int)` | Static; throws `AxeWindowsAutomationException` for a bad process ID |
| `.WithOutputFileFormat(OutputFileFormat.A11yTest)` | Values: `None`, `A11yTest` |
| `.WithOutputDirectory(dir)` | Default is an `AxeWindowsOutputFiles` folder in the current directory |
| `ScannerFactory.CreateScanner(config)` | Returns `IScanner` |
| `scanner.ScanAsync(ScanOptions?, CancellationToken)` | Preferred; `Scan(ScanOptions?)` blocks. Pass `null` for defaults |
| `ScanAll` | **Removed in 2.0**; old samples using it won't compile |
| `ScanOutput.WindowScanOutputs` | One `WindowScanOutput` per top-level window, with `ErrorCount`, `Errors` (`ScanResult` with `Rule` and `Element`) and `OutputFile` (`A11yTest` and `Sarif` paths) |

Under xUnit v3 the analyzer rule `xUnit1051` asks you to pass `TestContext.Current.CancellationToken` to `ScanAsync` rather than `CancellationToken.None` (it's an error under warnings-as-errors in [[Template - .NET Solution Conventions]]).

## Worked example

**Target: an example audio-switcher tray tool's settings window and tray menu.** The app lives in the notification area, opens a small settings window (per-app profile list, mic boost slider, hotkey box, "Start with Windows"), and shows a status line such as "Applied discord.exe (50)". Typical accessibility bugs for this kind of app: an icon-only "Add profile" button with no name, a slider that Narrator reads as "slider, 50" with no label, and a status change that nobody hears.

**Step 1 — FastPass by hand first.** Open Settings, run FastPass. Expected first-run failures: `Name property missing` on the add/remove icon buttons; `Siblings with same name` on three "Remove" buttons in the profile list. Fix in XAML:

Not run — check before use.
```xml
<Button AutomationProperties.AutomationId="Settings.AddProfile"
        AutomationProperties.Name="Add app profile"
        ToolTip="Add app profile">
    <TextBlock FontFamily="Segoe Fluent Icons" Text="&#xE710;" />
</Button>

<TextBlock x:Name="MicBoostLabel" Text="Mic boost level" />
<Slider AutomationProperties.AutomationId="Settings.MicBoost"
        AutomationProperties.LabeledBy="{Binding ElementName=MicBoostLabel}"
        Minimum="0" Maximum="63" SmallChange="1" LargeChange="8"
        Value="{Binding SelectedProfile.Level}" />

<!-- in the profile list item template: name includes the app -->
<Button AutomationProperties.Name="{Binding Exe, StringFormat='Remove profile for {0}'}"
        AutomationProperties.AutomationId="{Binding Exe, StringFormat='Settings.Remove.{0}'}"
        Command="{Binding DataContext.RemoveCommand, RelativeSource={RelativeSource AncestorType=ListBox}}"
        CommandParameter="{Binding}" />

<TextBlock x:Name="StatusText" AutomationProperties.LiveSetting="Polite"
           Text="{Binding StatusText}" />
```

**Step 2 — lock it in with an automated scan per screen.** One UI test opens Settings and runs Axe.Windows, failing with a readable list instead of just a count:

Not run — check before use.
```csharp
using Axe.Windows.Automation;

[Trait("Category", "UI")]
public class SettingsAccessibilityTests
{
    [Fact]
    public async Task Settings_window_has_no_axe_errors()
    {
        using var session = new AppSession(TestPaths.AppExe, Directory.CreateTempSubdirectory("a11y-").FullName);
        new TrayPage(session).OpenSettings();                       // page object from the UI automation note

        var outDir = Path.Combine("TestResults", "a11y", "settings");
        var config = Config.Builder.ForProcessId(session.App.ProcessId)
            .WithOutputFileFormat(OutputFileFormat.A11yTest)
            .WithOutputDirectory(outDir)
            .Build();
        var output = await ScannerFactory.CreateScanner(config)
            .ScanAsync(null, TestContext.Current.CancellationToken);

        var errors = output.WindowScanOutputs
            .SelectMany(w => w.Errors)
            .Select(e => $"{e.Rule} on {e.Element}")
            .ToList();
        Assert.True(errors.Count == 0, "Axe.Windows errors:\n" + string.Join("\n", errors));
    }
}
```

`RuleInfo`/`ElementInfo` `ToString()` output isn't documented; if it prints type names, pick their description and name properties from IntelliSense.

**Step 3 — test the slider's keyboard behaviour and announced value** with FlaUI: focus the slider by AutomationId, press Right three times, and check the `RangeValue` pattern reads 53 from 50. That proves `SmallChange` works from the keyboard, not only with the mouse.

**Step 4 — the live region, by ear.** Automated tools don't prove speech. With Narrator on (`Win+Ctrl+Enter`), switch to a Discord window and back; Narrator should say "Applied discord.exe (50)" once. If it says nothing, raise the event from code after the status changes (WPF: `UIElementAutomationPeer.FromElement(StatusText)?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged)`, **unverified** that WPF needs it in every case — listen and decide). If it speaks on *every* alt-tab, the debounce in the view model is broken ([[Testing MVVM View Models]]).

**Step 5 — tray menu.** `Win+B` focuses the notification area; arrow to the icon, `Shift+F10` or `Enter` opens the menu; every item must be reachable and named. This can't be scanned easily, so it's on the manual script.

**Step 6 — high contrast.** Switch to a contrast theme; the slider track and the status text must remain visible. Search XAML for hard-coded hex colours (for example a brand `#7C3AED` accent) and move them to theme resources with a high-contrast override.

Result: two automated tests (scan + names/IDs) guard regressions; the Narrator and tray checks stay on the release script in [[Beta Testing and Manual QA]].

### Second worked example: a Flutter habit-tracker app

**Target:** the "Today" screen of a Flutter habit tracker: a list of habits with round check buttons, a streak counter, and a floating "Add habit" button. Typical bugs: 32×32 check buttons (below the 48×48 dp Android guideline), icon-only buttons with no semantics label, and a pale grey streak count that fails contrast.

**Step 1 — guideline tests in the widget suite.** These run with `flutter test`, no device needed:

Not run — check before use.
```dart
// test/today_screen_a11y_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:habits/screens/today_screen.dart';
import 'fakes.dart';

void main() {
  testWidgets('Today screen meets tap target, label and contrast guidelines',
      (tester) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(MaterialApp(home: TodayScreen(repo: FakeHabitRepo.withThree())));
    await tester.pumpAndSettle();

    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(iOSTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
    handle.dispose();
  });

  testWidgets('check button announces habit name and state', (tester) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(MaterialApp(home: TodayScreen(repo: FakeHabitRepo.withThree())));
    await tester.pumpAndSettle();

    expect(
      tester.getSemantics(find.byKey(const Key('check-drink-water'))),
      matchesSemantics(
        label: 'Drink water',
        isButton: true,
        hasCheckedState: true,
        isChecked: false,
        hasTapAction: true,
        hasEnabledState: true,
        isEnabled: true,
        isFocusable: true,
      ),
    );
    handle.dispose();
  });
}
```

`matchesSemantics` flag names change between Flutter releases; if a named argument doesn't exist, check the current `flutter_test` API (**unverified** against the newest stable on 2026-12-01).

**Step 2 — fixes.** Wrap the check icon in an `IconButton` (which enforces a 48×48 minimum by default in Material 3) or set `constraints: const BoxConstraints(minWidth: 48, minHeight: 48)`; add `Semantics(label: habit.name, checked: habit.doneToday, button: true, child: ...)` or `tooltip:`; move the streak colour to a theme token with at least 4.5:1 contrast against the card.

**Step 3 — device pass.** TalkBack on a mid-range Android and VoiceOver on an iPhone: swipe through the list, double-tap a habit, confirm "Drink water, checked" is announced, and that the streak update ("Streak 5 days") is announced with `SemanticsService.announce` or a live region. Then set the largest system font and check nothing is clipped.

**Result:** four guideline checks and one semantics test guard regressions on every PR; the screen-reader and font-size pass stays on the release script.

## Pitfalls

- **Trusting a green automated scan.** It covers a fraction of issues. Fix: manual script every release.
- **Names that repeat** ("Delete" ×20). Screen-reader users can't tell them apart. Fix: contextual names.
- **Hard-coded colours.** Invisible in high contrast. Fix: theme resources.
- **Hiding focus** for looks. Keyboard users get lost. Fix: visible custom focus style.
- **Reading secrets aloud.** A risk for any app that shows secrets (2FA codes, recovery keys). Fix: masked by default, announce reveal state.
- **Status only as colour or animation.** Missed by many users. Fix: text + live region.
- **Testing Narrator only on your dev PC with the mouse.** You miss keyboard traps. Fix: unplug the mouse.

- **Scanning only the first paint.** Errors, dialogs and menus are never checked. Fix: scan each state.
- **Disabling a rule globally to get green.** Fix: exclude a specific selector with a comment and an issue link, never a whole rule.
- **Emoji-only buttons in Discord or game UIs.** Screen readers read emoji names, often badly. Fix: text labels with optional emoji.
- **Testing mobile accessibility only in the simulator.** Fix: one real-device TalkBack/VoiceOver run per release.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding `aria-label` to everything, including elements with visible text | Prefer visible labels and native elements; `aria-label` only where there is no visible text |
| Using `role="button"` on a `div` without keyboard handling | Use `<button>`; if not possible, add `tabindex="0"` and Enter/Space handlers, and test them |
| Writing `expect(violations.length).toBe(0)` with no message | Print rule IDs and targets so the failure is actionable |
| Setting `AutomationProperties.Name` to the same text as the visible label plus "button" | Narrator adds the role itself; don't repeat it |
| Claiming "accessible" after an automated scan only | Report the scan as partial evidence and list the manual checks still to do |

## Checklist

- [ ] FastPass clean on every changed screen
- [ ] Axe.Windows scan and names/IDs test in the UI job
- [ ] axe-core scan for web UI
- [ ] Keyboard-only pass done
- [ ] Narrator (and ideally NVDA) pass done
- [ ] High contrast, 200% text, 150–200% scale, colour filters checked
- [ ] Status messages announced via live regions

- [ ] Every interactive state (dialogs, errors, empty states) scanned, not just the first paint
- [ ] Baseline of known violations committed and shrinking, or zero violations gated
- [ ] Mobile: guideline tests (Flutter) or role/label queries (React Native) in the unit suite; one real-device screen-reader pass

### What great looks like

- No serious or critical axe findings on any page or state; zero Axe.Windows errors on every key window.
- Every interactive control has a name, role and state that make sense read aloud out of context.
- The whole main flow works with keyboard only, on every platform that has a keyboard.
- Text survives 200% size (web zoom, Windows text size, largest mobile font) without clipping.
- Status changes are announced once, not on every refresh.
- The release QA log records who did the screen-reader pass, with which reader and version.

## Quick reference

| Property | Use |
|---|---|
| `AutomationProperties.Name` | What the element is called |
| `AutomationProperties.AutomationId` | Stable ID for tests |
| `AutomationProperties.LabeledBy` | Link a label to a field |
| `AutomationProperties.HelpText` | Extra hint |
| `AutomationProperties.LiveSetting` | Polite/Assertive announcements |
| `AutomationProperties.AccessibilityView="Raw"` | Hide decorative elements |
| `OnCreateAutomationPeer` | Custom control semantics |

## FAQ

**Is a clean FastPass enough to call a screen accessible?** No. Accessibility Insights says most issues need manual testing; FastPass plus the keyboard/Narrator/contrast script is the minimum.

**Which Axe.Windows call should my tests use?** `ScannerFactory.CreateScanner(config).ScanAsync(null, ct)`; `ScanAll` was removed in 2.0 (automation reference, checked 2026-11-28).

**Can these scans run on GitHub Actions?** They need a real interactive desktop session like other UI tests; hosted Windows runners can work for simple apps but are flaky for focus-dependent tests ([[UI Automation for Desktop and Web]], [[Desktop Testing Crash Reporting and CI]]).

**Why does Narrator read my button as just "button"?** It has no accessible name. Set `AutomationProperties.Name` (and an `AutomationId` for tests) on icon-only controls.

**How do I make status messages speak?** Put the text in an element with `AutomationProperties.LiveSetting="Polite"` and, where needed, raise `LiveRegionChanged` from its automation peer; then listen in Narrator to confirm.

**Should I test with NVDA as well as Narrator?** Yes if you can; they differ in what they announce and NVDA is popular. Narrator first because it ships with Windows.

**What contrast ratio do I need?** 4.5:1 for normal text, 3:1 for large text, UI component boundaries and focus indicators (WCAG 2.2 AA).

**How do I test a WebView2 or Tauri UI?** Use `@axe-core/playwright` against the dev server or over CDP, plus keyboard tests for dialogs; see [[End-to-End Web Testing with Playwright]].

**Do Roblox and game UIs need this?** UIA tools can't see inside rendered game UI; do readability, colour-blind and input checks instead ([[Game Input and Readability]]).

**How do I add accessibility checks to an old app without blocking every PR?** Commit a baseline of current violations and fail only on new ones (code above), then fix the baseline down over time.

**What's the mobile equivalent of Axe.Windows?** Flutter's `meetsGuideline` matchers, Espresso `AccessibilityChecks` on Android, and `performAccessibilityAudit()` in XCUITest on iOS 17+. None replace a TalkBack/VoiceOver pass.

**Can a Discord bot be accessible?** Yes, within Discord's UI: text labels on buttons and select options, descriptions on images, no meaning carried only by embed colour or emoji, and short replies that read well aloud.

**Does an AI-generated accessibility fix need a manual check?** Yes. Automated tools confirm structure; only a screen reader confirms the announcement makes sense.

## Unverified / changes fast

- Axe.Windows `Config.Builder` / `ScannerFactory` API and output format option (confirmed against the automation reference on 2026-11-28; `ScanAsync` preferred, `ScanAll` removed in 2.0; Axe.Windows 2.4.2 was the newest on NuGet on 2026-12-01).
- WinUI/WPF live-region event details; FlaUI focus/keyboard method names.
- axe-core `wcag22aa` tag; Narrator key for "read current item".
- EU Accessibility Act scope for desktop utilities.

- Flutter `matchesSemantics` named arguments and the guideline constant names on the newest stable; eslint-plugin-react-native-a11y status; XCUITest `performAccessibilityAudit` availability per Xcode version.
- `@axe-core/playwright` 4.14.1 was the latest on npm on 2026-12-01.

## Real-world references

- [[Template - WPF Tray Utility]] and [[Template - WinUI 3 App]] — app templates to add AutomationIds and scans to from day one.
- [[Cookbook - WPF and WinUI UI Recipes]] — UI recipes; check each against the fixes above.
- [[UI Component Behaviour Specs - Inputs and Selection]] — expected keyboard behaviour for sliders, lists and inputs.
- [[Reference Repos - Windows Desktop Apps]] — open-source desktop apps to compare UIA trees with (Inspect.exe).
- [[Definition of Done Checklists per App Type]] — where the accessibility pass belongs in "done".
- Axe.Windows automation reference — https://github.com/microsoft/axe-windows/blob/main/docs/AutomationReference.md
- Microsoft accessibility testing guidance — https://learn.microsoft.com/windows/apps/design/accessibility/accessibility-testing
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/

## Sources

- https://github.com/microsoft/axe-windows/blob/main/docs/AutomationReference.md — `Config.Builder`, `ScannerFactory`, `ScanAsync`/`Scan`, `ScanAll` removed in 2.0, result types (checked 2026-11-28)
- https://accessibilityinsights.io/docs/windows/getstarted/fastpass/ — FastPass steps
- https://www.accessibilityinsights.io/docs/windows/getstarted/automatedchecks
- https://accessibilityinsights.io/docs/windows/overview/
- https://accessibilityinsights.io/docs/windows/reference/faq/ — most issues need manual testing
- https://devblogs.microsoft.com/engineering-at-microsoft/accessibility-insights-for-windows/
- https://learn.microsoft.com/en-us/windows/uwp/accessibility/accessibility-testing
- https://dev.to/vitalyskadorva/accessible-web-testing-with-playwright-and-axe-core-2kg1
- https://www.w3.org/TR/WCAG22/ — WCAG 2.2 criteria and contrast/target numbers (from memory, not re-fetched 2026-11)

- https://github.com/dequelabs/axe-core/blob/develop/doc/API.md — tag list includes `wcag22aa`, `EN-301-549`, `best-practice`; `resultTypes` behaviour (checked 2026-12-01)
- https://registry.npmjs.org/@axe-core/playwright — 4.14.1 latest (checked 2026-12-01); https://api.nuget.org — Axe.Windows 2.4.2, FlaUI.UIA3 5.0.0 latest (checked 2026-12-01)
- https://api.flutter.dev/flutter/flutter_test/meetsGuideline.html — guideline matchers (from memory, not re-fetched 2026-12-01)
- https://developer.android.com/guide/topics/ui/accessibility/testing — Espresso accessibility checks (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Accessibility Checklist]] · [[Accessibility and UX of Security Apps]]
- [[UI Automation for Desktop and Web]] · [[End-to-End Web Testing with Playwright]]
- [[Beta Testing and Manual QA]] · [[UI Review Checklist]] · [[Game Input and Readability]]

- [[Web Accessibility WCAG 2.2 AA]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Accessibility for Desktop Apps]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
