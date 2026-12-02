---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, ui-automation, flaui, playwright, tauri]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Choose and use UI automation for Windows desktop apps (FlaUI, Appium NovaWindows, WinAppDriver status), WebView2 via Playwright over CDP, and Tauri (WebdriverIO, mockIPC), with page objects, AutomationId discipline, anti-flake rules and CI wiring."
use-when: ["writing a smoke test that launches a WPF or WinUI 3 app", "choosing between FlaUI, Appium and WinAppDriver", "testing web UI inside WebView2", "end-to-end testing a Tauri app", "UI tests are flaky or break on every redesign"]
stack: [csharp, dotnet, flaui, wpf, winui, playwright, tauri, webdriverio]
level: intermediate
verified: 2026-11-27
---

# UI Automation for Desktop and Web

> [!summary] TL;DR
> - Keep UI tests **few**: launch, main flow, settings round trip, one critical path per product. Push the rest down to view-model and unit tests.
> - **FlaUI (UIA3) inside xUnit** is the default for WPF/WinUI 3. **WinAppDriver is unmaintained**; if you need WebDriver, use **Appium + NovaWindows** or **FlaUI.WebDriver**.
> - Every touched element gets a stable **`AutomationId`** (`Screen.Element`), kept in a shared constants class. Wrap screens in **page objects**.
> - **Never `Thread.Sleep`.** Wait on conditions, prefer UIA patterns (`Invoke()`) over mouse clicks, one app process and data folder per test, screenshot on failure.
> - WebView2 content: **Playwright `connectOverCDP`** with a debug port and a per-test user-data folder. Tauri: `cargo test` + Vitest with `mockIPC` + one or two WebdriverIO E2E flows. Pure web apps: [[End-to-End Web Testing with Playwright]].

## Use this note when

- You need an automated smoke test of a real desktop window.
- You're choosing a desktop automation tool in 2026.
- You're testing WebView2 or Tauri UI.
- **Read instead:** web apps in a browser → [[End-to-End Web Testing with Playwright]]; the CI matrix, `--smoke-test` mode and a ready FlaUI smoke test → [[Desktop Testing Crash Reporting and CI]]; view-model logic → [[Testing MVVM View Models]].

End-to-end UI tests are the most expensive tests you own: slow, sensitive to timing, and they need a real desktop session.

## Tool landscape (late 2026)

| Tool | Drives | Status | Use for |
|---|---|---|---|
| **FlaUI** (UIA3) | WPF, WinUI 3, WinForms, Win32 through UI Automation | Active .NET library (FlaUI.UIA3 5.0.0 newest on NuGet, checked 2026-12-01) | Your default for C# desktop apps. Tests are plain xUnit tests |
| **FlaUI.WebDriver** | Same, exposed over WebDriver (`appium:automationName` = `FlaUI`) | Community | When you want a WebDriver client but FlaUI underneath |
| **WinAppDriver** | UWP/WPF/Win32 | **Not maintained by Microsoft for years** (Appium Windows Driver README). One article says since 2020 | Avoid for new work |
| **Appium + NovaWindows driver** | UWP, WinForms, WPF, Win32 | Built for Appium 2/3 (not Appium 1). The Appium Windows Driver README points to it as a modern drop-in replacement. Shown at AppiumConf 2025 | Cross-language test suites, or if you already use Appium |
| **Playwright** (via CDP) | WebView2 content inside WPF/WinUI/Tauri on Windows | Officially documented WebView2 support. Playwright 1.65 (5 Nov 2026) is the newest seen | Testing web UI hosted in WebView2 |
| **WebdriverIO + `@wdio/tauri-service`** | Tauri v2 apps | **The approach the Tauri v2 docs recommend**. It can embed a WebDriver server in the app, which is how macOS works | Tauri E2E tests |
| `tauri-driver` | Tauri on Windows and Linux | Official, but no macOS when used directly | Selenium-style clients |
| `tauri-plugin-playwright`, `tauri-plugin-webdriver` | Tauri | Third-party 0.x plugins | Experiments only. Check their status first |

### Which tool?

| If… | Use |
|---|---|
| WPF or WinUI 3, tests in C# | FlaUI + xUnit |
| Need tests in Python/JS against a Windows app, or an existing Appium grid | Appium + NovaWindows |
| Web UI inside a desktop app (help panel, settings page in WebView2) | Playwright over CDP |
| Tauri app | WebdriverIO + `@wdio/tauri-service` for the few real E2E flows |
| Plain website or web app | Playwright test runner ([[End-to-End Web Testing with Playwright]]) |
| Roblox game | Studio play tests, not UI automation ([[Testing Roblox Games]]) |

## Make the UI automatable

1. **Give every element you'll touch a stable `AutomationId`.** Don't find elements by visible text, which changes with localisation and copy edits.

Not run — check before use.
```xml
<!-- WPF and WinUI 3 -->
<Button x:Name="SaveButton"
        AutomationProperties.AutomationId="Settings.Save"
        AutomationProperties.Name="Save settings"
        Command="{Binding SaveCommand}" />
```

2. **Use a naming scheme**: `Screen.Element` (`Settings.Save`, `History.SearchBox`, `Overlay.FpsLabel`). Keep the IDs in a shared `static class AutomationIds` so both the XAML (`{x:Static}` in WPF) and the tests use the same constants.

Not run — check before use.
```csharp
// MyApp.Core/AutomationIds.cs — referenced by XAML and by MyApp.UiTests
public static class AutomationIds
{
    public static class Settings
    {
        public const string HotkeyBox = "Settings.HotkeyBox";
        public const string Save      = "Settings.Save";
        public const string Status    = "Settings.Status";
    }
    public static class Main
    {
        public const string OpenSettings = "Main.OpenSettings";
    }
}
```

Not run — check before use.
```xml
<!-- WPF: xmlns:ids="clr-namespace:MyApp.Core;assembly=MyApp.Core" -->
<Button AutomationProperties.AutomationId="{x:Static ids:AutomationIds+Settings.Save}" />
```

WinUI 3 doesn't support `{x:Static}`; use a string literal and a unit test that checks every constant appears in the XAML files (a simple text search), or set the ID in code-behind.

3. The same UI Automation tree is what Narrator reads, so good automation IDs and names also help [[Accessibility Testing for Windows Apps]].
4. Add a **test mode** launch flag (`--ui-test`) that uses a temp data folder, turns off the updater, telemetry and first-run tips, and seeds known data.

Not run — check before use.
```csharp
// App startup (WPF App.OnStartup or WinUI OnLaunched)
var opts = LaunchOptions.Parse(Environment.GetCommandLineArgs());
if (opts.UiTest)
{
    services.AddSingleton<IUpdater, NoOpUpdater>();
    services.AddSingleton<ITelemetry, NoOpTelemetry>();
    services.Configure<AppPaths>(p => p.DataDir = opts.DataDir ?? Path.GetTempPath());
    services.AddSingleton<IFirstRunTips, NeverShowTips>();
}
```

Keep the test mode harmless in shipped builds: it only disables things and redirects the data folder. Never let it bypass licence checks in a way a user could exploit; use a test licence instead.

## Page objects with FlaUI

Wrap each screen in a class so tests read like user stories, and so a UI change means updating one class rather than 20 tests.

Not run — check before use.
```csharp
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Tools;
using FlaUI.UIA3;

public sealed class AppSession : IDisposable
{
    public Application App { get; }
    public UIA3Automation Automation { get; } = new();
    public Window Main { get; }

    public AppSession(string exePath, string dataDir)
    {
        var psi = new ProcessStartInfo(exePath, $"--ui-test --data-dir \"{dataDir}\"");
        App = Application.Launch(psi);
        Main = Retry.WhileNull(() => App.GetMainWindow(Automation), TimeSpan.FromSeconds(15)).Result
               ?? throw new TimeoutException("Main window did not appear");
    }

    public void Dispose() { App.Close(); App.Dispose(); Automation.Dispose(); }
}

public sealed class SettingsPage(Window main)
{
    private AutomationElement By(string id) =>
        Retry.WhileNull(() => main.FindFirstDescendant(cf => cf.ByAutomationId(id)),
                        TimeSpan.FromSeconds(5)).Result
        ?? throw new InvalidOperationException($"Element {id} not found");

    public SettingsPage SetHotkey(string text)
    {
        By(AutomationIds.Settings.HotkeyBox).AsTextBox().Text = text;
        return this;
    }

    public SettingsPage Save() { By(AutomationIds.Settings.Save).AsButton().Invoke(); return this; }
    public string StatusText => By(AutomationIds.Settings.Status).Name;
}

public sealed class MainPage(Window main)
{
    public SettingsPage OpenSettings()
    {
        Retry.WhileNull(() => main.FindFirstDescendant(cf => cf.ByAutomationId(AutomationIds.Main.OpenSettings)),
                        TimeSpan.FromSeconds(5)).Result!.AsButton().Invoke();
        return new SettingsPage(main);
    }
}

[Trait("Category", "UI")]
public class SettingsUiTests
{
    [Fact]
    public void Saving_hotkey_shows_confirmation()
    {
        var dir = Directory.CreateTempSubdirectory("ui-").FullName;
        using var session = new AppSession(TestPaths.AppExe, dir);

        new MainPage(session.Main).OpenSettings()
            .SetHotkey("Ctrl+Shift+F9")
            .Save()
            .StatusText.ShouldBe("Saved");
    }
}
```

Check the FlaUI calls against the version you install. These come from documented patterns, not a changelog.

### Packaged (MSIX) WinUI 3 apps

A packaged app can't just be started by exe path. Launch it by its AppUserModelID (FlaUI has `Application.LaunchStoreApp(aumid)`, **unverified** in the current version), or test the **unpackaged** build of the same app in CI and keep one manual check of the packaged install in [[Beta Testing and Manual QA]].

### Timing rules that prevent flaky tests

- **Never `Thread.Sleep`.** Wait for a condition with `Retry.WhileNull` / `Retry.WhileFalse`, or poll for the state you expect.
- Use `Invoke()` (the UIA invoke pattern) rather than simulated mouse clicks where possible. It doesn't depend on screen position or DPI.
- For toggles and checkboxes use `Toggle()` / `IsChecked`; for text use the Value pattern (`.Text =`) rather than typing keys.
- Each test gets its own data folder and its own app process.
- Take a screenshot on failure (FlaUI can capture a window) and attach it to the CI artefacts.
- Close modal dialogs in `Dispose` even when the test failed, or the next test inherits a stuck window. Better: kill the process tree.

Not run — check before use.
```csharp
public sealed class UiFailureCapture(AppSession session) : IDisposable
{
    public void Dispose()
    {
        // xUnit v3: TestContext.Current.TestState tells you whether the test failed (API shape unverified)
        if (TestContext.Current.TestState?.Result == TestResult.Failed)
        {
            var dir = Path.Combine("TestResults", "screenshots");
            Directory.CreateDirectory(dir);
            var file = Path.Combine(dir, $"{TestContext.Current.Test?.TestDisplayName}.png");
            FlaUI.Core.Capturing.Capture.Element(session.Main).ToFile(file);
        }
    }
}
```

### Running FlaUI in CI

UI Automation needs a real, unlocked desktop session. Options:

| Option | Notes |
|---|---|
| GitHub-hosted `windows-latest` | Reports vary on whether a full interactive desktop is available; simple FlaUI tests often work but resolution and DPI are fixed (**unverified** for 2026 images). Fine for a launch smoke test |
| Self-hosted runner on a spare PC or VM, run **interactively** (not as a service), auto-login, screen lock off | The reliable route for a real suite |
| Run UI tests by hand before releases | Acceptable for a solo dev with 5–10 UI tests |

Not run — check before use.
```yaml
# separate job so a UI flake never blocks the unit-test signal
ui-smoke:
  runs-on: windows-latest            # or [self-hosted, windows, interactive]
  needs: dotnet
  timeout-minutes: 15
  steps:
    - uses: actions/checkout@v7      # major version unverified
    - uses: actions/setup-dotnet@v6
      with: { global-json-file: global.json }
    - run: dotnet publish src/MyApp.Wpf -c Release -o out/app
    - run: dotnet test --project tests/MyApp.UiTests -c Release -- --retry-failed-tests 2
      env:
        MYAPP_EXE: ${{ github.workspace }}\out\app\MyApp.exe
    - uses: actions/upload-artifact@v4
      if: failure()
      with: { name: ui-screenshots, path: '**/TestResults/screenshots/**' }
```

The retry flag needs `Microsoft.Testing.Extensions.Retry` in the UI test project ([[Solo Developer Testing Strategy]]).

## Appium with NovaWindows (optional)

Use this if you want one WebDriver-based suite across tools or languages. Capabilities look like this (driver name taken from the project; install command **unverified**):

Not run — check before use.
```json
{
  "platformName": "Windows",
  "appium:automationName": "NovaWindows",
  "appium:app": "C:\\build\\MyApp\\MyApp.exe"
}
```

Not run — check before use.
```powershell
npm i -g appium
appium driver install --source=npm appium-novawindows-driver   # package name unverified, check the repo README
appium
```

For a solo C# developer, FlaUI inside xUnit is simpler: no Node server and no extra protocol hop.

## Playwright for WebView2 (WPF/WinUI hosts and Tauri on Windows)

Playwright connects to WebView2 through the Chrome DevTools Protocol with `connectOverCDP`. The app's WebView2 must start with a remote debugging port:

Not run — check before use.
```csharp
// Microsoft.Playwright + xUnit
[Fact, Trait("Category", "UI")]
public async Task Help_panel_search_finds_article()
{
    var userData = Directory.CreateTempSubdirectory("wv2-").FullName;   // one per test: parallel runs collide otherwise
    var psi = new ProcessStartInfo(TestPaths.AppExe, "--ui-test");
    psi.Environment["WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"] = "--remote-debugging-port=9222";
    psi.Environment["WEBVIEW2_USER_DATA_FOLDER"] = userData;
    using var app = Process.Start(psi)!;

    using var pw = await Playwright.CreateAsync();
    var browser = await RetryAsync(() => pw.Chromium.ConnectOverCDPAsync("http://localhost:9222"));
    var page = browser.Contexts[0].Pages[0];

    await page.GetByRole(AriaRole.Searchbox).FillAsync("hotkeys");
    await Assertions.Expect(page.GetByRole(AriaRole.Link, new() { Name = "Changing hotkeys" })).ToBeVisibleAsync();

    app.Kill(entireProcessTree: true);
}
```

`RetryAsync` stands for your own small retry helper, because the debug port takes a moment to open. Pick a different port per parallel worker.

Not run — check before use.
```csharp
static async Task<T> RetryAsync<T>(Func<Task<T>> action, int attempts = 30, int delayMs = 250)
{
    for (var i = 1; ; i++)
    {
        try { return await action(); }
        catch when (i < attempts) { await Task.Delay(delayMs); }
    }
}
```

Only enable the debug port in test mode. A shipped app with `--remote-debugging-port` open lets any local process drive it, which is a real risk for any app that holds secrets or personal data.

**Tauri on Windows uses WebView2**, so the same environment-variable trick should let Playwright attach to a Tauri app on Windows. That's an inference from how both products work, not something the Tauri docs state (**unverified**). The official Tauri route is WebdriverIO.

## Tauri: test most of it without the app

1. **Rust commands**: plain `cargo test` on the functions behind `#[tauri::command]`. Keep the command bodies as thin wrappers. See [[Testing TypeScript, Python and Rust Code]].
2. **Frontend logic**: Vitest, with Tauri IPC mocked:

Not run — check before use.
```ts
// settings.test.ts
import { beforeEach, afterEach, expect, test } from "vitest";
import { mockIPC, clearMocks } from "@tauri-apps/api/mocks";
import { invoke } from "@tauri-apps/api/core";
import { loadProfiles } from "./profiles";

beforeEach(() => {
  mockIPC((cmd) => {
    if (cmd === "list_profiles") return [{ name: "Streaming", exe: "obs64.exe" }];
  });
});
afterEach(() => clearMocks());

test("loads profiles from the backend", async () => {
  const profiles = await loadProfiles(invoke);
  expect(profiles.map((p) => p.name)).toEqual(["Streaming"]);
});
```

3. **Browser-only E2E**: run Playwright against the Vite dev server with the IPC mocked, for layout and flow tests that don't need the real backend.
4. **One or two real E2E flows** with WebdriverIO + `@wdio/tauri-service`, following the Tauri v2 WebDriver guide. A sketch of the config shape (**unverified**, follow the guide):

Not run — check before use.
```ts
// wdio.conf.ts — shape only; option names unverified, copy from the Tauri/WebdriverIO docs
export const config = {
  runner: "local",
  specs: ["./e2e/**/*.e2e.ts"],
  maxInstances: 1,
  services: [["tauri", { /* app binary path, build options */ }]],
  capabilities: [{ browserName: "tauri" }],
  framework: "mocha",
  reporters: ["spec"],
};
```

## Electron apps: Playwright drives the real app

Playwright can launch an Electron app, give you its windows as normal `Page` objects, and run code in the main process. Keep the same rules: few flows, a fresh user-data folder per test, no sleeps.

Not run — check before use.
```ts
// e2e/history.spec.ts — Playwright Test 1.65 with Electron
import { test, expect, _electron as electron, type ElectronApplication, type Page } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let app: ElectronApplication;
let win: Page;

test.beforeEach(async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "clipapp-"));
  app = await electron.launch({
    args: ["."],                                  // or the path to the built main.js
    env: { ...process.env, CLIPAPP_USER_DATA: dataDir, CLIPAPP_TEST_MODE: "1" },
  });
  win = await app.firstWindow();
  await win.waitForLoadState("domcontentloaded");
});

test.afterEach(async ({}, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    await win.screenshot({ path: testInfo.outputPath("failure.png") });
  }
  await app.close();
});

test("new clipboard text appears at the top of history", async () => {
  await app.evaluate(({ clipboard }) => clipboard.writeText("hello from test"));
  await expect(win.getByRole("listitem").first()).toHaveText(/hello from test/);
});

test("history survives a restart", async () => {
  await app.evaluate(({ clipboard }) => clipboard.writeText("persist me"));
  await expect(win.getByRole("listitem").first()).toHaveText(/persist me/);
  const dataDir = await app.evaluate(({ app }) => app.getPath("userData"));
  await app.close();

  app = await electron.launch({ args: ["."], env: { ...process.env, CLIPAPP_USER_DATA: dataDir } });
  win = await app.firstWindow();
  await expect(win.getByRole("listitem").first()).toHaveText(/persist me/);
});
```

The app's main process must honour the test variables before `app.whenReady()`:

Not run — check before use.
```ts
// main.ts (excerpt)
import { app } from "electron";
if (process.env.CLIPAPP_USER_DATA) app.setPath("userData", process.env.CLIPAPP_USER_DATA);
```

Playwright's Electron support has been marked experimental in its docs for years (**unverified** whether that label is still there in 1.65). See [[Template - Electron App]] for the project layout.

## Visual checks for desktop UI

Pixel comparisons on desktop are fragile: font smoothing, DPI, theme, accent colour and Windows build all change pixels. Use them sparingly and in a controlled place.

| Want to catch | Better tool than a screenshot diff |
|---|---|
| A control disappeared or got renamed | FlaUI query by AutomationId |
| Wrong text or value | Assert on UIA `Name` / `Value` pattern |
| View-model state wrong | Snapshot the view model ([[Snapshot Testing with Verify]]) |
| Layout broken at 200% scale or in high contrast | Screenshot **artifact** reviewed by a human, not an automated gate |
| A themed component library changed by accident | Screenshot diff on a fixed runner image, with a tolerance |

When a screenshot diff is worth it, fix everything that varies: one runner image, fixed window size, 100% scale, light theme, animations off (`SystemParameters.ClientAreaAnimation` can't be set per app, so give the app a `--no-animations` test switch), and a fixed fake clock so timestamps don't change.

Not run — check before use.
```csharp
// Save a screenshot of the window as a CI artifact (FlaUI.Core.Capturing)
using FlaUI.Core.Capturing;

var shot = Capture.Element(window);
var dir = Path.Combine("TestResults", "screens");
Directory.CreateDirectory(dir);
shot.ToFile(Path.Combine(dir, $"{nameof(Settings_window_at_200_percent)}.png"));
```

For automated diffs, Verify has image comparer add-ons (for example Verify.ImageMagick or Verify.ImageHash; **unverified** current package names and versions) that compare within a threshold instead of byte-for-byte.

## Self-hosted runner for UI tests (Windows)

Hosted runners run as a service without a real interactive desktop, so focus and keyboard tests are unreliable there. A small self-hosted runner fixes that:

1. A dedicated Windows VM (Hyper-V or a spare PC), a local standard user, auto-logon on boot (Sysinternals Autologon stores the password as an LSA secret; don't put it in a script).
2. Install the GitHub Actions runner **as a console app started at logon** (`run.cmd` from a Startup shortcut or Task Scheduler "at log on"), not as a Windows service, so it gets the interactive desktop.
3. Turn off the screen saver, screen lock and sleep; set a fixed resolution and 100% scale.
4. Label it (`runs-on: [self-hosted, windows, ui]`) and only run trusted workflows on it: never run pull requests from forks on a self-hosted runner.
5. Reset state between runs: each test uses its own temp data folder, and the job kills leftover app processes at the start.

Steps 1–3 come from common practice rather than one official document (**unverified** as a complete list; check GitHub's self-hosted runner security guidance).

## Decision guide

| Test this at UI level | Push it down |
|---|---|
| App launches and the main window appears | Validation rules → view-model tests |
| Main flow end to end (one per product) | Parsing → unit/property tests |
| Settings save and survive a restart | Migrations → integration/snapshot tests |
| Tray icon menu opens the window | Hotkey parsing → unit tests |
| Accessibility scan of key screens | Command enable/disable → view-model tests |

## Worked example

**Target: the main flow of a WPF Markdown notes editor.** The product's promise is "your notes are never lost", so its one critical UI path is: create a note, type, close the window with unsaved changes, answer the "Save changes?" dialog, restart, and find the note. Unit tests cover the Markdown parser and the autosave timer; only the real window can prove the dialog, focus and restart wiring.

**Step 1 — automation IDs and test mode.** `AutomationIds.Editor.NewNote`, `Editor.Body`, `Editor.NoteList`, `Dialog.SaveChanges.Save`, plus `--ui-test --data-dir <temp>` so every run starts with an empty notes folder and no "What's new" popup.

**Step 2 — page objects for the two screens and the dialog.**

Not run — check before use.
```csharp
public sealed class EditorPage(AppSession s)
{
    private AutomationElement By(string id) =>
        Retry.WhileNull(() => s.Main.FindFirstDescendant(cf => cf.ByAutomationId(id)), TimeSpan.FromSeconds(5)).Result
        ?? throw new InvalidOperationException($"{id} not found");

    public EditorPage NewNote() { By(AutomationIds.Editor.NewNote).AsButton().Invoke(); return this; }
    public EditorPage Type(string text) { By(AutomationIds.Editor.Body).AsTextBox().Text = text; return this; }
    public IReadOnlyList<string> NoteTitles =>
        By(AutomationIds.Editor.NoteList).AsListBox().Items.Select(i => i.Name).ToList();

    public SaveChangesDialog CloseWindow()
    {
        s.Main.Close();                                     // WM_CLOSE, like the title-bar X
        var dlg = Retry.WhileNull(() => s.Main.ModalWindows.FirstOrDefault(), TimeSpan.FromSeconds(5)).Result
                  ?? throw new InvalidOperationException("Save-changes dialog did not appear");
        return new SaveChangesDialog(dlg);
    }
}

public sealed class SaveChangesDialog(Window dlg)
{
    public void Save() =>
        dlg.FindFirstDescendant(cf => cf.ByAutomationId(AutomationIds.Dialog.SaveChangesSave))!.AsButton().Invoke();
}
```

**Step 3 — the test: one flow, two app processes, same data folder.**

Not run — check before use.
```csharp
[Trait("Category", "UI")]
public class NotesSurviveRestartTests
{
    [Fact]
    public void Unsaved_note_is_kept_when_user_chooses_save_on_close()
    {
        var dataDir = Directory.CreateTempSubdirectory("notes-ui-").FullName;

        using (var first = new AppSession(TestPaths.AppExe, dataDir))
        {
            new EditorPage(first).NewNote().Type("# Groceries\n- oat milk").CloseWindow().Save();
            Assert.True(Retry.WhileFalse(() => first.App.HasExited, TimeSpan.FromSeconds(10)).Result,
                        "App should exit after saving");
        }

        using var second = new AppSession(TestPaths.AppExe, dataDir);
        Assert.Contains("Groceries", new EditorPage(second).NoteTitles);
        Assert.True(File.Exists(Path.Combine(dataDir, "notes", "Groceries.md")));
    }
}
```

The exit check waits for the process to exit rather than sleeping; confirm `Retry.WhileFalse` returns a result with `.Result` in your FlaUI version (**unverified**).

**Step 4 — what this one test catches** that unit tests can't: the close handler not being wired to the dialog, the dialog's Save button saving the *previous* note because focus never left the editor (a classic WPF binding-update bug — `UpdateSourceTrigger=LostFocus` on the body text box), the data folder path differing between runs, and a crash on second launch from a stale lock file.

**Step 5 — keep it small.** Add at most two more UI tests (settings round trip, and "Don't save" really discards). Everything else — the parser, autosave every 30 s with a fake clock, file naming rules — lives in unit tests ([[Testing MVVM View Models]], [[Test Doubles Mocking and OS Seams]]). Run the UI job separately and upload screenshots on failure.

**Same idea elsewhere:** in a Tauri version of the editor, the flow is one WebdriverIO spec; in an Electron version, Playwright's `_electron.launch()` drives it (see [[Template - Electron App]]); in a web version, a Playwright test with `page.reload()` replaces the restart.

### Second worked example: an Electron clipboard manager

**Target:** a cross-platform clipboard history app built with Electron. Risky behaviour: history must persist across restarts, sensitive entries (copied from password managers) must not be stored, and the global shortcut must open the window focused on the search box.

1. **Unit level (Vitest):** the "is this sensitive?" filter (Windows `ExcludeClipboardContentFromMonitorProcessing` format, macOS `org.nspasteboard.ConcealedType`) as a pure function over a list of format names; the history ring buffer; search ranking.
2. **App level (Playwright `_electron`):** the two tests above, plus "a concealed entry is not shown": in test mode the main process exposes a tiny IPC hook that injects a fake clipboard read with the concealed format, because writing a real concealed format from the test is platform-specific.
3. **Global shortcut:** not automated; the main process registers it through a wrapper, and a unit test checks the wrapper is called with the configured accelerator. A manual checklist line covers "press the shortcut from another app, window opens, search box has focus".
4. **CI:** the Electron tests run on `windows-latest`, `macos-latest` and `ubuntu-latest` (Linux needs `xvfb-run`), with screenshots uploaded on failure.

Evidence for "done": three green matrix legs, the failure-screenshot folder empty, and the manual shortcut line ticked in the QA log.

## Pitfalls

- **Finding elements by text.** Breaks on copy edits and localisation. Fix: `AutomationId`.
- **Mouse clicks by coordinates.** Break on DPI and resolution. Fix: UIA patterns.
- **Shared app instance across tests.** One failure cascades. Fix: process per test.
- **Leaving dialogs open.** Next test hangs. Fix: kill the process tree in `Dispose`.
- **Debug port left on in release.** Security hole. Fix: only in `--ui-test` builds/runs.
- **Too many UI tests.** The suite takes 20 minutes and flakes. Fix: 3–10, the rest lower down.
- **Running UI tests in the same CI job as unit tests.** A flake hides real unit failures. Fix: separate job.

- **Running UI tests as a Windows service.** No interactive desktop; focus calls silently fail. Fix: runner as a console app at logon.
- **Screenshot diffs as a hard gate across machines.** Different fonts and DPI fail everything. Fix: fixed runner image and threshold, or keep screenshots as review artifacts only.
- **Electron tests sharing the default user-data folder.** One test's history leaks into the next and into the developer's real profile. Fix: a fresh folder per test via an env var.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Finding elements by display text or index | AutomationId (desktop) or role + name (web/Electron) |
| `Thread.Sleep(2000)` / `waitForTimeout` to "let it load" | Wait for the element or state you need |
| One giant test that walks the whole app | One flow per test, each starting from a fresh app |
| Reporting UI tests "passed" when they were skipped for lack of a desktop | Check the runner's summary counts; skipped is not passed |
| Clicking with mouse coordinates | UIA patterns (`Invoke`, `Toggle`, `Value`) or Playwright locators |

## Checklist

- [ ] Every interactive element has an `AutomationId` from `AutomationIds`
- [ ] `--ui-test` mode: temp data, updater/telemetry off, no tips
- [ ] Page objects for each screen used by tests
- [ ] No `Thread.Sleep` in UI tests
- [ ] Screenshot on failure uploaded by CI
- [ ] UI tests in their own project and CI job
- [ ] WebView2 debug port only in test mode

- [ ] UI tests run on an interactive desktop (self-hosted runner as a console app, or by hand before release)
- [ ] Failure screenshots and logs uploaded as CI artifacts
- [ ] Electron/WebView2 tests use a fresh user-data folder per test

### What great looks like

- 3–10 UI tests per app, each under ~30 seconds, each owning its own process and data folder.
- Zero sleeps; every wait names the condition it waits for.
- Every failing run leaves a screenshot, the app log and the test log as artifacts.
- UI flakes are rare enough to count: `qa/flaky.md` shows fewer than one new entry a month.

## Quick reference

| FlaUI | Purpose |
|---|---|
| `Application.Launch(psi)` | Start the app |
| `app.GetMainWindow(automation)` | Main window |
| `FindFirstDescendant(cf => cf.ByAutomationId(id))` | Find element |
| `Retry.WhileNull(func, timeout)` | Wait for element |
| `.AsButton().Invoke()` | Click via Invoke pattern |
| `.AsTextBox().Text = "x"` | Set text via Value pattern |
| `.AsCheckBox().IsChecked` | Read/set toggle |
| `Capture.Element(el).ToFile(path)` | Screenshot |
| `window.ModalWindows` | Find a modal dialog the window opened |

## FAQ

**FlaUI or WinAppDriver for a new WPF/WinUI app?** FlaUI inside xUnit. WinAppDriver hasn't been maintained for years; use Appium + NovaWindows only if you need WebDriver.

**How many desktop UI tests should I have?** 3–10: launch, the main flow, settings round trip, plus an accessibility scan per key screen.

**Do UI tests run on GitHub's hosted Windows runners?** Simple ones often do; focus- and keyboard-dependent tests are more reliable on a self-hosted interactive runner, or run by hand before releases.

**How do I wait without `Thread.Sleep`?** `Retry.WhileNull` / `Retry.WhileFalse` on the condition you expect, and UIA patterns (`Invoke`, `Toggle`, Value) instead of mouse clicks.

**How do I test an Electron app?** Playwright's Electron support (`_electron.launch`) — see [[Template - Electron App]]; the same few-flows rule applies.

**How do I test WebView2 content inside a WPF app?** Start the app with a remote debugging port in test mode and attach Playwright with `connectOverCDP`; never ship the port open.

**How do I test a Tauri app?** `cargo test` for commands, Vitest with `mockIPC` for the frontend, and one or two WebdriverIO E2E flows.

**Can AutomationIds double as accessibility names?** No — AutomationId is for tests, `AutomationProperties.Name` is what screen readers say. Set both ([[Accessibility Testing for Windows Apps]]).

**How do I test an Electron app end to end?** Playwright's `_electron.launch`, `firstWindow()` for the renderer and `app.evaluate` for main-process APIs such as the clipboard; a fresh user-data folder per test.

**Should desktop UI tests compare screenshots?** Rarely. Assert on UIA properties first; keep screenshots as review artifacts, and only gate on image diffs on a fixed runner with a threshold.

**Why do my FlaUI tests pass locally and fail on a self-hosted runner?** Usually the runner is a service with no interactive desktop, the screen is locked, or the scale differs. Run it as a console app at logon with lock and sleep off.

## Unverified / changes fast

- FlaUI current version; `LaunchStoreApp` and the xUnit v3 `TestState` API shape.
- Interactive desktop availability on GitHub-hosted Windows runners in 2026.
- NovaWindows npm package name; WebdriverIO Tauri service options.
- Playwright attaching to Tauri on Windows via CDP.
- FlaUI `ModalWindows` and `Retry.WhileFalse` shapes in the worked example (not run 2026-11-28).

- FlaUI.UIA3 5.0.0 was the newest on NuGet on 2026-12-01 (replaces the "not re-checked" note in the tool table).
- Playwright Electron support's "experimental" label; Verify image-comparer package names; the self-hosted runner setup list.

## Real-world references

- [[Template - WPF Tray Utility]], [[Template - WinUI 3 App]], [[Template - Tauri 2 Desktop App]] and [[Template - Electron App]] — desktop templates with test projects to add UI tests to.
- [[Errors and Fixes - WPF and WinUI]] — binding and dispatcher errors that UI tests surface.
- [[Reference Repos - Windows Desktop Apps]] — open-source desktop apps with FlaUI or Appium suites.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — expected dialog and focus behaviour to assert.
- FlaUI — https://github.com/FlaUI/FlaUI
- Playwright WebView2 guide — https://playwright.dev/docs/webview2
- Tauri WebDriver guide — https://v2.tauri.app/develop/tests/webdriver/

## Sources

- https://github.com/appium/appium-windows-driver — WinAppDriver unmaintained, points to NovaWindows
- https://raw.githubusercontent.com/appium/appium-windows-driver/master/README.md
- https://github.com/AutomateThePlanet/appium-novawindows-driver
- https://automatetheplanet.com/reviving-windows-app-automation-novawindows-driver-for-appium-2
- https://testguild.com/automation-tools-desktop/
- https://github.com/FlaUI/FlaUI.WebDriver
- https://playwright.dev/docs/webview2 — WebView2 via CDP
- https://playwright.dev/dotnet/docs/webview2
- https://learn.microsoft.com/fil-ph/microsoft-edge/webview2/how-to/playwright
- https://playwright.dev/docs/release-notes — 1.65 newest seen (checked 2026-11 via search summaries)
- https://v2.tauri.app/develop/tests/webdriver/
- https://v2.tauri.app/develop/tests/webdriver/example/webdriverio/
- https://webdriver.io/docs/desktop-testing/tauri
- https://docs.rs/crate/tauri-plugin-playwright/0.3.0/source/README.md
- https://docs.rs/crate/tauri-plugin-webdriver/0.1.2

- https://api.nuget.org/v3-flatcontainer/flaui.uia3/index.json — FlaUI.UIA3 5.0.0 newest (checked 2026-12-01)
- https://playwright.dev/docs/api/class-electron — `_electron.launch`, `firstWindow`, `evaluate` (from memory, not re-fetched 2026-12-01)
- https://docs.github.com/actions/hosting-your-own-runners — self-hosted runners and their security warnings for public repos (from memory, not re-fetched 2026-12-01)

## Related

- Added 2026-12-01: [[Testing Tauri Apps on Desktop and Mobile]] (Tauri in depth) · [[Visual Regression Testing Across Web, Desktop and Games]]
- [[Testing & Quality MOC]] · [[Desktop Testing Crash Reporting and CI]]
- [[End-to-End Web Testing with Playwright]] · [[Testing MVVM View Models]]
- [[Accessibility Testing for Windows Apps]] · [[Beta Testing and Manual QA]]
- [[Testing TypeScript, Python and Rust Code]]

- [[Template - Electron App]] · [[Clipboard Managers Build Guide]] · [[Desktop Testing Crash Reporting and CI]]
