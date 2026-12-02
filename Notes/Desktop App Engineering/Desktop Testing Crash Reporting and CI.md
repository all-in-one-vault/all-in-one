---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, quality]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Test matrix, clean-VM testing on Windows 11 Home, xUnit/FlaUI/smoke tests, opt-in crash reporting (Sentry, WER LocalDumps) and complete GitHub Actions workflows that build, sign with Artifact Signing, release with Velopack and update winget."
use-when: ["setting up CI for a .NET or Tauri desktop app", "testing an installer on a clean PC when you only have Windows 11 Home", "adding crash reporting or telemetry to a desktop app", "debugging a failing release, signing or OIDC step in GitHub Actions", "writing UI smoke tests with FlaUI"]
stack: [csharp, dotnet, wpf, winui, tauri, github-actions, velopack, sentry, flaui]
level: intermediate
verified: 2026-11-27
---

# Desktop Testing Crash Reporting and CI

> [!summary] TL;DR
> - Test as a **standard user on a clean VM** at several DPIs, themes and locales. On Windows 11 Home (no Sandbox, no Hyper-V) use **VMware Workstation Pro (free)** or **VirtualBox 7** with the 90-day Windows 11 Enterprise evaluation ISO and snapshots.
> - Every app gets a headless `--smoke-test` mode. CI runs it against the **published** exe with `Start-Process -Wait -PassThru`, because PowerShell does not wait for GUI exes.
> - UI smoke tests: **FlaUI v5 (UIA3)**. Don't start new work on WinAppDriver. Run **Accessibility Insights FastPass** and a Narrator pass every release.
> - Crash reports are **opt-in**, scrubbed in `SetBeforeSend`, symbolicated (upload PDBs, don't ship them) and tagged with release + channel. Sentry .NET 7.x for managed code; **WER LocalDumps** for native crashes on test machines.
> - One tag-triggered workflow on `windows-latest` (Windows Server 2025): test → publish → smoke test → `azure/login` over OIDC (`environment: release`) → `vpk download` → `vpk pack` + sign → verify publisher and timestamp → SHA256SUMS → `vpk upload` → winget.
> - Velopack **1.2.161** (stable) signs through `--signTemplate` / `--signParams`, or `--azureTrustedSignFile` on Windows only. **1.3** (prerelease) makes `--azureTrustedSignFile` work on Windows, Linux and macOS.

## Use this note when
- You are setting up CI for a new desktop app, or copying the workflows into a new repo.
- You need to test an installer, an upgrade or an uninstall on a clean machine and only have Windows 11 Home.
- You are adding crash reporting or telemetry and want it to be private by default.
- A release run failed (signing 403, OIDC subject error, no deltas, winget PR rejected) and you need the fix.
- You want FlaUI UI tests or an accessibility regression guard.

Read something else for: tool choice and metric strategy in general → [[Analytics Crash Reporting and Experiments]]; signing setup → [[Code Signing and SmartScreen]]; packaging flags → [[Packaging and Installers]]; update logic → [[Auto-Update Options]]; the per-release tick list → [[Desktop App Release Checklist]]; testing strategy and unit-test craft → [[Solo Developer Testing Strategy]], [[Unit Testing in .NET]], [[Testing MVVM View Models]]; general UI automation → [[UI Automation for Desktop and Web]]; reading dumps → [[Bug Triage Repro and Crash Dumps]].

## Test matrix (things web devs forget)

| Dimension | Test |
|---|---|
| OS | Windows 11 current and previous feature update. Windows 10 22H2 only if you still support it (it is out of mainstream support) |
| Architecture | x64. Add **Arm64** (Snapdragon laptops) if you ship an Arm64 build; x64 emulation works but test hotkeys, hooks and native helpers there |
| DPI | 100%, 125%, 150%, 200%, and **mixed-DPI multi-monitor**: drag the window between screens, and open the tray menu on each |
| Theme | Light, dark, **high contrast** (Aquatic and Desert), transparency effects off (the Mica fallback), accent colour changes while running |
| Text size | Settings > Accessibility > Text size at 150% or more. Nothing clipped |
| Account | **Standard (non-admin) user**, a username with spaces or unicode (`C:\Users\José Ü\`), OneDrive-redirected Documents/Desktop |
| Locale | Non-English UI, comma decimal separator (de-DE), a long-string language (de, fi), RTL (ar-SA) if you localise. See [[Localisation for Desktop Apps]] |
| Install | Fresh install, upgrade from N-1 and N-5, uninstall (does it leave only user data?), reinstall, portable zip |
| Security | Smart App Control on, Defender on, **controlled folder access** on, Mark-of-the-Web on the download |
| Gaming | Fullscreen exclusive vs borderless game running, and anti-cheat games running. Does the hotkey or overlay still behave? Do toasts and update prompts stay quiet? See [[Anti-Cheat Compatibility Checklist]] |
| Power | Sleep/resume, hibernate, battery saver, the PC running for **days** (tray app memory leaks, timer drift) |
| Network | Offline at launch, captive portal, proxy, metered connection (the updater should respect it) |
| Input | Keyboard only, Narrator on, touch or pen if you claim it. See [[Accessibility Checklist]] and [[Accessibility for Desktop Apps]] |
| Multi-instance | Second launch, launch with a file argument, launch with a `myutility://` link (see [[IPC and Background Workers]] and [[Windows Paths Registry and Protocol Handlers Reference]]) |
| Cross-platform builds | If you ship macOS/Linux (Tauri, Electron, Avalonia): Gatekeeper on a downloaded DMG, notarization stapled, AppImage on a distro without your dev libraries. See [[macOS and Linux Packaging Basics]] |

### Which tests run where

| Test | Runs on | Blocks the release? |
|---|---|---|
| xUnit unit tests (Core, migrations, parsing) | Every PR, every tag (hosted runner) | Yes |
| `dotnet format --verify-no-changes`, vulnerable-package check | Every PR | Yes |
| Headless `--smoke-test` against the published exe | Every PR and every tag | Yes |
| FlaUI UI smoke tests | Separate job (hosted runner or self-hosted VM) | No at first; yes once stable |
| Clean-VM install/upgrade/uninstall | Your VM, per release candidate | Yes (manual tick in [[Desktop App Release Checklist]]) |
| Accessibility Insights FastPass + Narrator pass | Your VM or dev box, per release | Yes for UI changes |
| Long-run memory/handle check | Your PC, a few days before a big release | Judgement call |

## Clean machines when you only have Windows 11 Home

Facts:
- **Windows Sandbox** works only on Pro, Enterprise and Education. It is not supported on Home.
- **Hyper-V** can't be installed on Windows 10/11 Home.

Your realistic options:

| Option | Cost | Good for | Notes |
|---|---|---|---|
| **VMware Workstation Pro** | **Free** for commercial, educational and personal use (Broadcom, from 17.5.2, announced 11 Nov 2024) | The main test VM, with snapshots and linked clones | Download needs a Broadcom Support Portal account and a trade-compliance form |
| **VirtualBox 7** | Free | Second hypervisor, scripting with `VBoxManage` | 7.0 added virtual **TPM 1.2/2.0** and **Secure Boot**, which Windows 11 setup needs |
| **Windows 11 Enterprise evaluation ISO** | Free for 90 days (registration needed) | A legal, time-boxed guest OS for the VM | After expiry the PC **shuts down every hour**. Rebuild from the ISO and keep snapshots. 26H2 x64/Arm64 and LTSC 2024 ISOs are offered |
| Microsoft's ready-made dev VMs | — | — | Downloads have been unavailable since Oct 2024, per secondary reports. Treat them as discontinued |
| **A spare PC or old laptop** | Hardware you have | Real GPU, real fullscreen games, sleep/resume, multi-monitor DPI | Reset with "Reset this PC" or keep a disk image |
| **Upgrade to Windows 11 Pro** | Licence cost | Unlocks Sandbox and Hyper-V on your dev box | Sandbox is the quickest throwaway install test |
| A Windows license you own, in a VM | Licence cost | Long-lived test VM without the 90-day clock | — |
| **GitHub-hosted `windows-latest` runner** | Free for public repos | Automated install/launch smoke tests on Windows Server 2025 | Server SKU, admin user, no SmartScreen/MotW behaviour like a home PC. Good for "does it start", not for "what does a customer see" |

**VM workflow (do this once, then reuse it every release):**
1. Install Windows 11 from the evaluation ISO in VMware or VirtualBox. Enable TPM 2.0 and Secure Boot in VM settings.
2. Finish setup, install updates, and turn on **Smart App Control** if the VM allows it (it can only be enabled on a clean install).
3. Create a **standard user** for testing. Settings > Accounts > Other users, or from an elevated prompt:

   Not run — check before use.
   ```powershell
   net user Tester * /add          # prompts for a password; don't add to Administrators
   ```
   Make a second one with a unicode name like `José Ü` to catch path bugs.
4. Take a snapshot named **"clean"**. Never install your app before this point.
5. For each release candidate: revert to "clean", sign in as Tester, download the installer **through Edge** (so Mark-of-the-Web and SmartScreen behave as they do for customers), then run the install/upgrade/uninstall script in [[Packaging and Installers]].
6. Keep a second snapshot, **"N-1 installed"**, so upgrade tests take seconds.
7. Optional: on the VM, turn on **WER LocalDumps** for your exe (see Crash reporting below) so any crash leaves a dump you can open later.

### Scripting the VM (VirtualBox)

Not run — check before use.
```powershell
# Revert to the clean snapshot and boot headless, then open the GUI when you want to click through.
$vm = "Win11-Test"
& VBoxManage snapshot $vm restore "clean"
& VBoxManage startvm $vm --type headless
# copy the release candidate in (needs Guest Additions and a user with a password)
& VBoxManage guestcontrol $vm copyto --username Tester --password "YOUR_TEST_PASSWORD" `
    --target-directory "C:\Users\Tester\Downloads" ".\Releases\YourCompany.MyUtility-win-Setup.exe"
```
The `guestcontrol` route skips Mark-of-the-Web. Use it for fast upgrade loops, and still do one **Edge download** per release to see what customers see. The `guestcontrol copyto` syntax changed between VirtualBox versions (**unverified** for 7.1/7.2), so check `VBoxManage guestcontrol --help`.

## Automation

### Unit tests (xUnit) for the bits that break silently
Settings migration is the classic silent breaker. Test every historic shape:

Not run — check before use.
```csharp
// tests/MyUtility.Core.Tests/SettingsMigrationTests.cs
using System.Text.Json.Nodes;
using MyUtility.Core.Settings;
using Xunit;

public class SettingsMigrationTests
{
    [Fact]
    public void V1_file_migrates_to_current_and_keeps_values()
    {
        var v1 = JsonNode.Parse("""{ "Version": 1, "RunAtStartup": true, "Hotkey": "Ctrl+Shift+F9" }""")!.AsObject();

        var migrated = SettingsMigrator.Migrate(v1);           // your code: applies v1->v2->v3 steps in order

        Assert.Equal(SettingsMigrator.CurrentVersion, (int)migrated["Version"]!);
        Assert.True((bool)migrated["Startup"]!["Enabled"]!);   // v2 moved RunAtStartup under Startup
        Assert.Equal("Ctrl+Shift+F9", (string)migrated["Hotkeys"]!["ToggleOverlay"]!);
    }

    [Theory]
    [InlineData("")]                       // empty file
    [InlineData("{ not json")]             // corrupt
    [InlineData("""{ "Version": 999 }""")] // from a newer app version (user downgraded)
    public void Bad_or_future_files_fall_back_to_defaults_without_throwing(string content)
    {
        var dir = Directory.CreateTempSubdirectory();
        File.WriteAllText(Path.Combine(dir.FullName, "settings.json"), content);

        var store = new JsonSettingsStore(dir.FullName);
        var s = store.Load();

        Assert.NotNull(s);
        Assert.True(File.Exists(Path.Combine(dir.FullName, "settings.json.bad")) || content.Contains("999"));
    }
}
```
Other high-value unit tests:
- hotkey string parsing and round-tripping
- deep-link URL validation (reject unknown actions)
- the kill-switch version comparison
- licence key validation
- anything with dates, culture or number formatting, run under `de-DE` via `CultureInfo.CurrentCulture`
- time-based logic with `FakeTimeProvider` (`Microsoft.Extensions.TimeProvider.Testing`) so a 25-minute timer test runs in milliseconds (see [[From Zero to Shipped Walkthrough]])

### Tests that touch WPF objects need an STA thread
xUnit runs tests on MTA thread-pool threads. Creating a `Window`, a `DispatcherObject` or most WPF controls there throws `InvalidOperationException: The calling thread must be STA`. Options:
- Keep view models free of WPF types and test them normally (best; see [[Testing MVVM View Models]]).
- Use the `Xunit.StaFact` package and mark the few UI-object tests `[StaFact]` / `[WpfFact]` (attribute names per that package; **unverified** against its current major).
- Never call `.Result` or `.Wait()` on a task that needs the dispatcher inside a test: there is no message loop running, so it deadlocks (see errors table).

### `--smoke-test` mode in the app
Every app gets a headless self-test that CI can run against the *published* exe:

Not run — check before use.
```csharp
// Program.Main, after VelopackApp.Build().Run()
if (args.Contains("--smoke-test"))
    return SmokeTest.Run();

static class SmokeTest
{
    public static int Run()
    {
        try
        {
            using var host = AppHost.Build(args: [], smokeTest: true);   // real DI graph, real config
            host.Services.GetRequiredService<ISettingsStore>().Load();
            host.Services.GetRequiredService<MainViewModel>();             // resolves the whole VM graph
            _ = Path.GetFullPath(AppPaths.DataDir);
            Log.Information("Smoke test OK {Version}", typeof(SmokeTest).Assembly.GetName().Version);
            return 0;
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Smoke test failed");
            return 1;
        }
        finally { Log.CloseAndFlush(); }
    }
}
```
A WPF/WinUI exe is a GUI-subsystem program, so **PowerShell does not wait for it** and `$LASTEXITCODE` stays empty. Run it with `Start-Process -Wait -PassThru` and check `.ExitCode`, as the workflow below does.

What a good smoke test catches: a missing native DLL after trimming or single-file changes, a DI registration typo, a broken `appsettings.json`, a resource dictionary that fails to load, and a crash in static constructors. What it doesn't catch: anything that needs a real window, a real desktop session or user input. That is the FlaUI job.

Companion flags worth adding to every app (all cheap):

| Flag | Does | Used by |
|---|---|---|
| `--smoke-test` | Build the host, resolve the graph, load settings, exit 0/1 | CI |
| `--test-mode` | Temp data dir, no tray hint, no updater, no telemetry, quit on window close | FlaUI tests |
| `--no-first-run` | Skip onboarding/consent screens | FlaUI tests |
| `--diagnostics` | Print version, paths, OS build, DPI, culture, GPU, then exit | Support emails |
| `--no-telemetry` | Hard-off for crash reports and analytics | Enterprise users, privacy-minded users |

### UI smoke test with FlaUI (UIA3)
FlaUI **v5.0.0** is current. It added .NET 8 and dropped netstandard, .NET Core 3.1 and .NET 5. It drives the app through UI Automation, the same tree Narrator uses, so setting `AutomationProperties.AutomationId` pays off twice.

WinAppDriver is still on GitHub (1.2.1 stable, a 1.3 RC), but the Appium Windows driver's maintainers say Microsoft hasn't maintained it for years. Don't start new work on it.

Not run — check before use.
```csharp
// tests/MyUtility.SmokeTests/MainWindowTests.cs
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Tools;
using FlaUI.UIA3;
using Xunit;

public sealed class MainWindowTests : IDisposable
{
    readonly Application _app;
    readonly UIA3Automation _automation = new();

    public MainWindowTests()
    {
        var exe = Environment.GetEnvironmentVariable("MYUTILITY_EXE")
                  ?? Path.GetFullPath(@"..\..\..\..\..\publish\MyUtility.exe");
        _app = Application.Launch(exe, "--test-mode --no-first-run");   // test mode: temp data dir, no tray hint, no updater
    }

    [Fact]
    public void Opens_settings_and_toggles_theme()
    {
        var window = _app.GetMainWindow(_automation, TimeSpan.FromSeconds(20));
        Assert.NotNull(window);
        Assert.Equal("My Utility", window.Title);

        window.FindFirstDescendant(cf => cf.ByAutomationId("Nav_Settings"))!.AsButton().Invoke();

        var themeCombo = Retry.WhileNull(
            () => window.FindFirstDescendant(cf => cf.ByAutomationId("Settings_Theme")),
            timeout: TimeSpan.FromSeconds(5)).Result?.AsComboBox();
        Assert.NotNull(themeCombo);

        themeCombo!.Select("Dark");
        Assert.Equal("Dark", themeCombo.SelectedItem?.Text);
    }

    [Fact]
    public void Every_button_has_an_accessible_name()
    {
        var window = _app.GetMainWindow(_automation, TimeSpan.FromSeconds(20));
        var unnamed = window.FindAllDescendants(cf => cf.ByControlType(FlaUI.Core.Definitions.ControlType.Button))
                            .Where(b => string.IsNullOrWhiteSpace(b.Name))
                            .Select(b => b.AutomationId)
                            .ToList();
        Assert.True(unnamed.Count == 0, "Unnamed buttons: " + string.Join(", ", unnamed));
    }

    public void Dispose()
    {
        _app.Close();          // sends WM_CLOSE; your app must really exit in --test-mode, not hide to tray
        _app.Dispose();
        _automation.Dispose();
    }
}
```
These are the usual FlaUI calls (`Application.Launch`, `GetMainWindow`, `FindFirstDescendant(cf => ...)`, `Retry.WhileNull`, `AsButton().Invoke()`, `AsComboBox().Select`). Check them against the v5 API before copying. They come from FlaUI's documented patterns, not from a v5 changelog.

UI tests need an **interactive desktop session**. GitHub's hosted Windows runners can usually run FlaUI, but keep UI tests in a separate job that is allowed to be flaky at first, and always keep the headless `--smoke-test`.

**Making FlaUI tests stable:**
- Give every control you touch an `AutomationId` (WPF: `AutomationProperties.AutomationId="Settings_Theme"`; WinUI: same attached property). Never find by display text, which changes with language.
- Wait with `Retry.WhileNull` / `Retry.WhileFalse`, never `Thread.Sleep`.
- Tray-only apps have no main window on start. In `--test-mode`, open the main window on start, or find the tray icon through the taskbar's notification area (fragile; avoid).
- WPF-UI's `NavigationView` items and `ContentDialog`s may appear as custom controls in the UIA tree. Use Accessibility Insights Live Inspect to see the real control types before writing selectors.
- Mark UI tests `[Trait("Category", "UI")]` so `--filter "Category!=UI"` keeps them out of the main job.

### Tauri and Electron equivalents (brief)

| Layer | Tauri 2 | Electron |
|---|---|---|
| Unit tests | `cargo test` for Rust commands; Vitest for the frontend | Vitest/Jest for main and renderer logic |
| E2E | WebDriver via `tauri-driver` (Windows and Linux; macOS has no WebKit WebDriver) | Playwright's Electron support (`_electron.launch`) |
| Smoke test | A `--smoke-test` CLI flag handled in `main.rs` before the window is built | `app.commandLine.hasSwitch('smoke-test')` in main, then `app.exit(0)` |
| Crash capture | `sentry` crate + JS SDK (Tauri integration **unverified**) | Built-in `crashReporter` (Crashpad minidumps) + Sentry Electron SDK |

The `tauri-driver` platform limits are from memory of the Tauri docs (**unverified** this pass). Playwright marks Electron support as experimental.

### Accessibility checks in the test plan
- Run **Accessibility Insights for Windows FastPass** on the main window and Settings each release. It runs automated checks against more than 60 requirements, plus a tab-stops test.
- Use Live Inspect to confirm names and roles in the UIA tree.
- Do a manual Narrator pass of the main flows (Win+Ctrl+Enter). Do a keyboard-only pass with no mouse. Do a high-contrast pass.
- The automated FlaUI "every button has a name" test above catches regressions between manual passes.
- Deeper guidance: [[Accessibility for Desktop Apps]], [[Accessibility Testing for Windows Apps]].

## Performance and memory (tray apps run for days)

| Check | How | Budget (suggested, not a standard) |
|---|---|---|
| Cold start to first window | Log a `Stopwatch` from `Main` to `ContentRendered`/`Activated`. Compare per release | < 1 s on a mid-range PC |
| Idle RAM in tray | Task Manager "Memory (active private working set)" after 10 min hidden | Tens of MB for WPF/WinUI, not hundreds |
| Idle CPU | Should be ~0%. No polling timers faster than needed | No wake-ups every few ms |
| Leaks | `dotnet-counters monitor -n MyUtility --counters System.Runtime` over hours. Watch GC heap size and gen-2 count | Flat after warm-up |
| Handle/GDI leaks | Task Manager columns "Handles", "GDI objects", "User objects" | Flat; tray icon swaps are a classic GDI leak |
| Hotkey latency in game | Press the hotkey in a fullscreen game. Feel and measure frame drops | No visible hitch |
| Installer size | Size of `Setup.exe` and the full `.nupkg` per release | Track the trend; a sudden +50 MB means a dependency crept in |
| Update size | Size of the delta `.nupkg` | Small for code-only changes; a full-size delta means deltas are broken |

Not run — check before use.
```powershell
dotnet tool install -g dotnet-counters
dotnet tool install -g dotnet-trace
dotnet-counters monitor -n MyUtility --counters System.Runtime
dotnet-trace collect -n MyUtility --duration 00:00:30     # open the .nettrace in Visual Studio or PerfView
```
Tips:
- When hidden to tray, stop animations, timers and bindings to live data.
- Dispose `Icon`/`HICON` when swapping tray icons.
- Use `PeriodicTimer` rather than tight loops.
- Avoid loading WebView2 at startup. Load it lazily only when that page opens.
- ReadyToRun publishing can cut start-up JIT time for self-contained builds. Measure it, because it also grows the size.
- More on profiling: [[Profiling CPU and Memory]] and [[Benchmarks and Performance Tests]]. A start-up timeline, publish-option comparison and a CI start-up gate script are in [[Performance and Startup Time for Desktop Apps]].

## Crash reporting

### Options at a glance

| Option | Catches | Where data goes | Cost | Use for |
|---|---|---|---|---|
| **Sentry .NET 7.x** | Managed exceptions, unobserved tasks, release health (sessions) | Sentry cloud or self-hosted | Free developer tier; paid above (**unverified** quotas) | Production crash reports from consenting users |
| **Sentry Native / Crashpad** | Native crashes in C++ helpers | Sentry | Same | C++ helpers, GPU vendor wrappers |
| **Serilog file log** | Whatever you log, including `Log.Fatal` from global handlers | User's disk (`%LocalAppData%\YourCompany\MyUtility\logs`) | Free | First thing to ask for in support; "Copy diagnostics" button |
| **Velopack log** | Install, update, uninstall steps | `%LocalAppData%\velopack\velopack_<packId>.log` (Setup writes `velopack.log`) | Free | "Update failed" and "install failed" reports |
| **WER LocalDumps** | Any user-mode crash of your exe that you don't handle yourself | Local folder, default `%LOCALAPPDATA%\CrashDumps` | Free, needs admin to enable | Test VMs, power users helping you debug |
| **Windows Event Log** | "Application Error" (event 1000) and ".NET Runtime" (event 1026) entries | Local Event Viewer | Free | Quick triage when a user says "it just vanished" |
| **Task Manager live dump / ProcDump** | Hangs and high-CPU states (no crash needed) | Local file | Free | "It froze" reports |
| **Electron `crashReporter`** | Renderer and main process native crashes (minidumps) | Your upload URL or Sentry | Free + backend | Electron apps |

### Sentry (.NET) setup
Sentry .NET is on major version **7** (7.1.0 released 26 Nov 2026). In the WPF `App` constructor:

Not run — check before use.
```csharp
// dotnet add package Sentry
public partial class App : Application
{
    public App()
    {
        if (Consent.CrashReportsAllowed)                   // opt-in from first run, see below
        {
            SentrySdk.Init(o =>
            {
                o.Dsn = "https://<key>@o<org>.ingest.sentry.io/<project>";
                o.IsGlobalModeEnabled = true;             // recommended for client apps (single user, one process)
                o.SendDefaultPii = false;                 // default false; Sentry's WPF sample sets true, we don't
                o.AutoSessionTracking = true;             // release health for desktop apps (default false)
                o.TracesSampleRate = 0.0;                 // no performance tracing unless you need it
                o.Release = $"myutility@{AppInfo.Version}";
                o.Environment = AppInfo.Channel;          // "stable" / "beta"
                o.SetBeforeSend((ev, hint) => CrashScrubber.Scrub(ev));
            });
        }

        DispatcherUnhandledException += (_, e) =>
        {
            Log.Fatal(e.Exception, "Unhandled UI exception");
            SentrySdk.CaptureException(e.Exception);
            e.Handled = true;                              // keep running if the state is still safe; else show "restart" dialog
        };
        TaskScheduler.UnobservedTaskException += (_, e) => { SentrySdk.CaptureException(e.Exception); e.SetObserved(); };
        // AppDomain.CurrentDomain.UnhandledException is hooked by the SDK itself (per the WPF guide).
    }
}

static class CrashScrubber
{
    static readonly string UserProfile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);

    public static SentryEvent? Scrub(SentryEvent ev)
    {
        ev.User = new SentryUser();                       // no username, no IP
        ev.ServerName = null;                             // machine name
        if (ev.Message?.Formatted is { } m) ev.Message = new SentryMessage { Formatted = Redact(m) };
        foreach (var ex in ev.SentryExceptions ?? Enumerable.Empty<SentryException>())
            if (ex.Value is not null) ex.Value = Redact(ex.Value);
        ev.SetExtra("breadcrumbs_scrubbed", true);
        return ev;                                         // return null to drop the event entirely
    }

    static string Redact(string s) => s.Replace(UserProfile, "%USERPROFILE%", StringComparison.OrdinalIgnoreCase);
}
```
Sentry's own WPF guide uses `SendDefaultPii = true` and `TracesSampleRate = 1.0` for first setup. For a shipped product, keep PII off and tracing low or off. The property names on `SentryEvent` used in the scrubber (`SentryExceptions`, `ServerName`, `User`) are typical but **unverified** against 7.x, so check them with IntelliSense. The verified pieces are the `SetBeforeSend` signature (`Func<SentryEvent, Hint, SentryEvent?>`, return null to drop) and the four options.

The DSN is not a secret in the password sense (it ships inside the app and only allows sending events), but treat it as a placeholder in notes and rotate it if spam arrives.

**Symbols:** upload PDBs for every release so stack traces show file and line. Use Sentry CLI `debug-files upload`, or the Sentry MSBuild integration with an auth token in CI. The exact property names are **unverified**, so check Sentry's .NET "debug information files" docs. Velopack excludes `*.pdb` from the package by default, which is what you want: ship without PDBs, upload them to Sentry.

**WinUI 3:** hook `Application.UnhandledException` as well.

**Rust/Tauri:** the `sentry` crate plus the frontend JS SDK. The Tauri-specific integration is unverified.

**Avalonia:** hook `AppDomain.CurrentDomain.UnhandledException`, `TaskScheduler.UnobservedTaskException`, and wrap `Dispatcher.UIThread` work; Avalonia has no `DispatcherUnhandledException` equivalent in the WPF form (**unverified** for Avalonia 12's new Dispatcher APIs).

### Native crashes (C++ helpers, drivers, GPU)
Windows Error Reporting **LocalDumps** collects dumps on test machines. It is off by default and needs admin to enable. Values go under `HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps` (global) or a per-app subkey `...\LocalDumps\MyUtility.exe`, which overrides the global values (confirmed against Microsoft Learn, checked 2026-11):

| Value | Type | Default | Meaning |
|---|---|---|---|
| `DumpFolder` | REG_EXPAND_SZ | `%LOCALAPPDATA%\CrashDumps` | Where dumps go; the crashing process must be able to write there |
| `DumpCount` | REG_DWORD | 10 | Max dumps kept; oldest is replaced |
| `DumpType` | REG_DWORD | 1 | 0 = custom, 1 = mini, 2 = full |
| `CustomDumpFlags` | REG_DWORD | `0x00000121` | `MINIDUMP_TYPE` flags, used only when `DumpType` = 0 |

Not run — check before use.
```powershell
# Elevated PowerShell on a TEST machine: full dumps for MyUtility.exe, keep 5.
$k = 'HKLM:\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\MyUtility.exe'
New-Item -Path $k -Force | Out-Null
New-ItemProperty -Path $k -Name DumpFolder -PropertyType ExpandString -Value '%LOCALAPPDATA%\CrashDumps' -Force | Out-Null
New-ItemProperty -Path $k -Name DumpCount  -PropertyType DWord -Value 5 -Force | Out-Null
New-ItemProperty -Path $k -Name DumpType   -PropertyType DWord -Value 2 -Force | Out-Null
```
Caveats from the same page: apps that do their own crash reporting are **not supported** by LocalDumps (so a managed exception your handler swallows produces no dump), and no dump is collected if automatic debugging (AeDebug) is configured. Open the dumps in Visual Studio or WinDbg with your PDBs ([[Bug Triage Repro and Crash Dumps]]). Sentry Native / Crashpad is the production route (setup unverified). Windows 11 Task Manager can also write a **live memory dump** of a hung process (right-click > Create live memory dump file).

### Scrubbing rules (before anything leaves the machine)
- File paths (they contain usernames), window titles, clipboard content, game names if the user didn't consent, licence keys, and anything derived from stored secrets or user documents.
- **Apps holding secrets or private documents** (authenticators, notes apps): use an **allow-list** of fields, not a block-list. Never attach logs automatically.
- Logs follow the same rules: redact `%USERPROFILE%`, never log secrets or tokens, cap file size and age (the walkthrough uses 7 files of 5 MB). The full logging setup is in [[Notifications Settings Logging and System Integration]].

## Telemetry: opt-in ethics
- **Default:** crash reports are opt-in at first run, on one clear screen ("Send anonymous crash reports? [Yes] [No]"). Usage analytics are **off by default**, or not collected at all.
- Say exactly what is sent, link a privacy page, and offer "View what we send" (the last payloads).
- No PII, no hardware serials, no lists of installed games or apps. That data is sensitive for gamers and can fingerprint them.
- **Security and notes apps: never send anything derived from user content** (secrets, note text, URLs, usernames). Crash reports go through an allow-list, not a block-list.
- Respect an enterprise policy key and a `--no-telemetry` flag. Honour "No" permanently across updates.
- GDPR/UK GDPR: telemetry with identifiers needs a lawful basis, and consent is the simplest. This is general guidance, not legal advice. See [[GDPR and Data Protection for Small Apps]].
- Store the consent choice in settings with a version number (`ConsentVersion: 1`). If you later send something new, ask again instead of assuming the old "Yes" covers it.
- Sample: an app with 1,000 users does not need every crash twice. Sentry's `SampleRate` and rate limits keep you in the free tier; dedupe on your side by not re-reporting the same exception in a loop.
- What to measure if you do collect anonymous usage (with consent): see [[Analytics and Metrics for a Paid Desktop App]] and [[Observability Logs Metrics Traces and Uptime]].

## CI/CD with GitHub Actions

### Pipeline overview
```mermaid
flowchart TD
    PR[Pull request] --> CI[ci.yml: build, test,<br/>vuln check, format]
    TAG[git tag v1.2.0 + push] --> R[release.yml]
    R --> T[Test + publish self-contained]
    T --> SM[Smoke test published exe]
    SM --> L[azure/login OIDC<br/>environment: release]
    L --> D[vpk download github<br/>previous release for deltas]
    D --> P[vpk pack + sign]
    P --> V[Verify signatures<br/>publisher + timestamp]
    V --> H[SHA256SUMS.txt]
    H --> U[vpk upload github<br/>+ gh release upload hashes]
    U --> A[upload-artifact: Releases/]
    U --> W[winget job:<br/>wingetcreate update --submit]
    U --> S[Store: new versioned URL<br/>manual or API]
```

### `.github/workflows/ci.yml` (every PR and push to main)

Not run — check before use.
```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
env:
  DOTNET_NOLOGO: true
  DOTNET_CLI_TELEMETRY_OPTOUT: true
jobs:
  build-test:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: '10.0.x'
      - run: dotnet restore
      - run: dotnet build -c Release --no-restore -warnaserror
      - run: dotnet test -c Release --no-build --logger trx --results-directory TestResults --filter "Category!=UI"
      - name: Vulnerable packages
        shell: pwsh
        run: |
          $out = dotnet list package --vulnerable --include-transitive 2>&1 | Out-String
          Write-Host $out
          if ($out -match 'has the following vulnerable packages') { exit 1 }
      - name: Format check
        run: dotnet format --verify-no-changes --no-restore
      - name: Publish + headless smoke test
        shell: pwsh
        run: |
          dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained -o publish
          $p = Start-Process .\publish\MyUtility.exe -ArgumentList '--smoke-test' -Wait -PassThru
          if ($p.ExitCode -ne 0) { throw "Smoke test exit code $($p.ExitCode)" }
      - if: always()
        uses: actions/upload-artifact@v7
        with:
          name: test-results
          path: TestResults
```

### Optional: a separate UI-test job
Not run — check before use.
```yaml
  ui-tests:
    runs-on: windows-latest
    needs: build-test
    continue-on-error: true          # flip to false once the tests are stable
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: '10.0.x'
      - shell: pwsh
        run: |
          dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained -o publish
          $env:MYUTILITY_EXE = (Resolve-Path .\publish\MyUtility.exe).Path
          dotnet test tests/MyUtility.SmokeTests -c Release --filter "Category=UI" --logger trx --results-directory TestResults
      - if: failure()
        uses: actions/upload-artifact@v7
        with:
          name: ui-test-results
          path: TestResults
```

### NuGet caching
`actions/setup-dotnet` can cache the NuGet folder when the repo has lock files. Add `<RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>` to `Directory.Build.props`, commit the generated `packages.lock.json` files, then:

Not run — check before use.
```yaml
      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: '10.0.x'
          cache: true
          cache-dependency-path: '**/packages.lock.json'
      - run: dotnet restore --locked-mode     # fails if the lock file is stale: a feature, not a bug
```
The `cache` input names are from setup-dotnet's docs as last read (**unverified** for v6). On a small solution, caching saves well under a minute; skip it if it causes trouble.

### `.github/workflows/release.yml` (tag `v*` builds, signs, publishes)

Not run — check before use.
```yaml
name: release
on:
  push:
    tags: ['v*.*.*']
permissions:
  contents: write        # create GitHub release, upload assets
  id-token: write        # OIDC to Azure for Artifact Signing
concurrency:
  group: release
  cancel-in-progress: false
env:
  PACK_ID: YourCompany.MyUtility
  VPK_VERSION: 1.2.161           # keep equal to the Velopack NuGet version
  DOTNET_NOLOGO: true
jobs:
  release:
    runs-on: windows-latest      # signing tools require Windows
    environment: release         # OIDC subject: repo:YourCompany/MyUtility:environment:release
    outputs:
      version: ${{ steps.ver.outputs.version }}
      prerelease: ${{ steps.ver.outputs.prerelease }}
    steps:
      - uses: actions/checkout@v7

      - name: Version from tag
        id: ver
        shell: pwsh
        run: |
          $v = '${{ github.ref_name }}'.TrimStart('v')
          if ($v -notmatch '^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$') { throw "Tag '$v' is not SemVer" }
          $pre = if ($v.Contains('-')) { 'true' } else { 'false' }
          $chan = if ($pre -eq 'true') { 'beta' } else { 'win' }
          "version=$v"    >> $env:GITHUB_OUTPUT
          "prerelease=$pre" >> $env:GITHUB_OUTPUT
          "channel=$chan" >> $env:GITHUB_OUTPUT

      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: '10.0.x'

      - name: Test
        run: dotnet test -c Release -p:Version=${{ steps.ver.outputs.version }} --filter "Category!=UI"

      - name: Publish
        run: dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained -p:Version=${{ steps.ver.outputs.version }} -o publish

      - name: Smoke test published exe
        shell: pwsh
        run: |
          $p = Start-Process .\publish\MyUtility.exe -ArgumentList '--smoke-test' -Wait -PassThru
          if ($p.ExitCode -ne 0) { throw "Smoke test failed: $($p.ExitCode)" }

      - name: Azure login (OIDC)
        uses: azure/login@v3
        with:
          client-id: ${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: ${{ secrets.AZURE_TENANT_ID }}
          subscription-id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}

      - name: Install vpk
        run: dotnet tool install -g vpk --version ${{ env.VPK_VERSION }}

      - name: Download previous release (enables delta packages)
        shell: pwsh
        run: |
          $pre = if ('${{ steps.ver.outputs.prerelease }}' -eq 'true') { '--pre' } else { '' }
          vpk download github --repoUrl https://github.com/${{ github.repository }} --token ${{ secrets.GITHUB_TOKEN }} -c ${{ steps.ver.outputs.channel }} -o Releases $pre
          if ($LASTEXITCODE -ne 0) { Write-Warning "No previous release found (first release?)"; $global:LASTEXITCODE = 0 }

      # Velopack 1.2.x: sign through signtool + Artifact Signing dlib, passed as a template.
      - name: Install Artifact Signing client tools
        shell: pwsh
        run: |
          winget install -e --id Microsoft.Azure.ArtifactSigningClientTools --accept-source-agreements --accept-package-agreements --disable-interactivity
          $dlib = Get-ChildItem "$env:ProgramFiles","${env:ProgramFiles(x86)}","$env:LOCALAPPDATA" -Recurse -Filter Azure.CodeSigning.Dlib.dll -ErrorAction SilentlyContinue |
                  Where-Object FullName -match '\\x64\\' | Select-Object -First 1
          $signtool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin" -Recurse -Filter signtool.exe |
                  Where-Object FullName -match '\\x64\\' | Sort-Object FullName -Descending | Select-Object -First 1
          if (-not $dlib -or -not $signtool) { throw "Signing tools not found" }
          "DLIB=$($dlib.FullName)"         >> $env:GITHUB_ENV
          "SIGNTOOL=$($signtool.FullName)" >> $env:GITHUB_ENV

      - name: Pack and sign
        shell: pwsh
        run: |
          $v = '${{ steps.ver.outputs.version }}'
          $notes = "docs/release-notes/$v.md"; if (-not (Test-Path $notes)) { "Release $v" | Set-Content $notes }
          $tmpl = "`"$env:SIGNTOOL`" sign /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 /d `"My Utility`" /dlib `"$env:DLIB`" /dmdf `"$PWD\signing\metadata.json`" {{file}}"
          vpk pack `
            --packId $env:PACK_ID --packVersion $v --packDir publish --mainExe MyUtility.exe `
            --packTitle "My Utility" --packAuthors "YourCompany" `
            --icon src/MyUtility.App/Assets/app.ico --releaseNotes $notes `
            --channel ${{ steps.ver.outputs.channel }} --outputDir Releases `
            --signTemplate $tmpl
          # Alternative: --azureTrustedSignFile signing/metadata.json (Windows-only in 1.2.x; cross-platform from 1.3)

      - name: Verify signatures (publisher + timestamp)
        shell: pwsh
        run: |
          $expected = 'CN=YourCompany*'
          $zip = Get-ChildItem Releases -Filter *Portable.zip | Select-Object -First 1
          Expand-Archive $zip.FullName -DestinationPath verify -Force
          $files = @(Get-ChildItem Releases -Filter *Setup.exe) + @(Get-ChildItem verify -Recurse -Include *.exe,MyUtility*.dll)
          $bad = foreach ($f in $files) {
            $s = Get-AuthenticodeSignature $f.FullName
            if ($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notlike $expected -or -not $s.TimeStamperCertificate) {
              "$($f.Name): $($s.Status) $($s.SignerCertificate.Subject)"
            }
          }
          if ($bad) { $bad; throw "Unsigned or mis-signed files" }
          & $env:SIGNTOOL verify /pa /all /tw (Get-ChildItem Releases -Filter *Setup.exe).FullName
          if ($LASTEXITCODE -ne 0) { throw "signtool verify failed ($LASTEXITCODE)" }

      - name: SHA256SUMS
        shell: pwsh
        run: |
          Get-ChildItem Releases -File | Where-Object Name -notlike '*.txt' | Get-FileHash -Algorithm SHA256 |
            ForEach-Object { "{0}  {1}" -f $_.Hash.ToLower(), (Split-Path $_.Path -Leaf) } |
            Set-Content Releases\SHA256SUMS.txt -Encoding ascii

      - name: Upload to GitHub Releases
        shell: pwsh
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          $v = '${{ steps.ver.outputs.version }}'
          $pre = if ('${{ steps.ver.outputs.prerelease }}' -eq 'true') { '--pre' } else { '' }
          vpk upload github --repoUrl https://github.com/${{ github.repository }} --token $env:GH_TOKEN `
            --publish --releaseName "My Utility $v" --tag "v$v" -c ${{ steps.ver.outputs.channel }} -o Releases $pre
          gh release upload "v$v" Releases\SHA256SUMS.txt --clobber

      - uses: actions/upload-artifact@v7
        with:
          name: releases-${{ steps.ver.outputs.version }}
          path: Releases

  winget:
    needs: release
    if: needs.release.outputs.prerelease == 'false'
    runs-on: windows-latest
    steps:
      - name: Update winget manifest
        shell: pwsh
        env:
          WINGET_PAT: ${{ secrets.WINGET_PAT }}      # classic PAT for the account that forks winget-pkgs
        run: |
          $v = '${{ needs.release.outputs.version }}'
          $url = "https://github.com/${{ github.repository }}/releases/download/v$v/YourCompany.MyUtility-win-Setup.exe"
          Invoke-WebRequest https://aka.ms/wingetcreate/latest -OutFile wingetcreate.exe
          .\wingetcreate.exe update YourCompany.MyUtility --urls $url --version $v `
            --release-notes-url "https://github.com/${{ github.repository }}/releases/tag/v$v" --submit --token $env:WINGET_PAT
```
Notes on the workflow:
- **Action majors** as of late 2026: `checkout@v7`, `setup-dotnet@v6`, `azure/login@v3`, `upload-artifact@v7`, `artifact-signing-action@v2`. Velopack's own sample still shows v4 actions. For supply-chain safety, **pin to full commit SHAs** with a comment giving the version. See [[Secure Auto-Update and Supply-Chain Safety]].
- **OIDC subject:** because federated credentials don't support wildcards, the job uses `environment: release`. Add a required reviewer to that environment if you want a manual "go" before signing.
- **`vpk download github` before `pack`** is what makes delta packages possible. On the very first release it finds nothing, and the step tolerates that.
- **Prereleases:** a tag like `v1.3.0-beta.1` goes to the `beta` channel as a GitHub prerelease (`--pre`), and the winget job is skipped.
- **Signing route (corrected 2026-11-27):** Velopack's signing docs list three Windows routes, all of which exist in 1.2.161: `--signParams` (arguments passed to signtool), `--signTemplate` (any command, with `{{file}}` or `{{file...}}` for batches) and `--azureTrustedSignFile metadata.json` (Artifact Signing). The docs say that **from Velopack 1.3** `--azureTrustedSignFile` also works on **Linux and macOS**; in 1.2.x treat it as Windows-only. This workflow uses the template route because it makes the signtool and dlib paths explicit.
  - `--signParallel <n>` sets how many files go to one signtool call (default 10). Set `--signParallel 1` if the dlib or a token-based cert chokes on batches.
  - Two steps are **unverified on hosted runners**: that `winget` is available on `windows-latest`, and where the client tools install the dlib.
  - If either fails, fetch the dlib another way (the `Microsoft.ArtifactSigning.Client` NuGet package is one route, **unverified** name), or switch to `--azureTrustedSignFile`.
  - Option B for non-Velopack builds: sign `publish\` with `azure/artifact-signing-action@v2` (inputs in [[Code Signing and SmartScreen]]).
- **The winget job** needs an existing manifest (create the first one with `wingetcreate new`). The asset file name `YourCompany.MyUtility-win-Setup.exe` is the typical Velopack name, so confirm it in your `Releases/` folder.
- **winget validation** runs your installer through antivirus scans, a silent install as admin **and** non-admin, and an uninstall check. Labels such as `Validation-Unattended-Failed`, `Error-Hash-Mismatch` or `Validation-Indirect-URL` tell you what to fix (table in [[Packaging and Installers]] and [[From Zero to Shipped Walkthrough]]). The bot closes a `Needs-Author-Feedback` PR after **10 days**.
- **Store:** submit the new versioned Setup URL in Partner Center. Automating EXE/MSI submissions through the Store API is unverified here.

### Cross-platform matrix builds (Avalonia + Velopack)
For an Avalonia 12 or other .NET cross-platform app, build each OS on its own runner. Sign on Windows with Artifact Signing, sign and notarize on macOS with Developer ID (see [[macOS and Linux Packaging Basics]]).

Not run — check before use.
```yaml
name: release-xplat
on:
  push:
    tags: ['v*.*.*']
permissions:
  contents: write
  id-token: write
jobs:
  build:
    strategy:
      fail-fast: false
      matrix:
        include:
          - os: windows-latest     # Windows Server 2025, x64
            rid: win-x64
            exe: MyUtility.exe
          - os: windows-11-arm     # Windows 11 Arm64 runner
            rid: win-arm64
            exe: MyUtility.exe
          - os: macos-latest       # macOS 26, Arm64
            rid: osx-arm64
            exe: MyUtility
          - os: ubuntu-latest      # Ubuntu 26.04, x64
            rid: linux-x64
            exe: MyUtility
    runs-on: ${{ matrix.os }}
    environment: release
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: '10.0.x'
      - name: Publish
        shell: pwsh
        run: |
          $v = '${{ github.ref_name }}'.TrimStart('v')
          dotnet publish src/MyUtility.Desktop -c Release -r ${{ matrix.rid }} --self-contained -p:Version=$v -o publish
      - run: dotnet tool install -g vpk --version 1.2.161
      - name: Pack (unsigned here; add the signing flags per OS)
        shell: pwsh
        run: |
          $v = '${{ github.ref_name }}'.TrimStart('v')
          vpk pack --packId YourCompany.MyUtility --packVersion $v --packDir publish `
                   --mainExe ${{ matrix.exe }} --channel ${{ matrix.rid }} --outputDir Releases
          # Windows: --signTemplate ... or --azureTrustedSignFile signing/metadata.json
          # macOS:   --signAppIdentity "Developer ID Application: YOUR NAME" --notaryProfile YOUR_PROFILE
      - uses: actions/upload-artifact@v7
        with:
          name: releases-${{ matrix.rid }}
          path: Releases
```
- Use a **separate channel per RID** (as above) so each OS gets its own update feed; Velopack's default channel names per OS may already differ (**unverified**: check `vpk pack --help` for the default `--channel`).
- `vpk` on macOS and Linux needs the matching OS: build the macOS `.pkg` on a macOS runner, and the AppImage on Linux.
- macOS signing needs the Developer ID certificate imported into a temporary keychain and a notarytool profile; both are secrets. Keep them in the `release` environment.

### Tauri release workflow (`tauri-apps/tauri-action@v1`)

Not run — check before use.
```yaml
name: release-tauri
on:
  push:
    tags: ['v*.*.*']
permissions:
  contents: write
jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7          # check the current major before copying (not verified this pass)
        with:
          node-version: lts/*
          cache: npm
      - uses: dtolnay/rust-toolchain@stable
      - uses: swatinem/rust-cache@v2         # version not verified this pass
        with:
          workspaces: './src-tauri -> target'
      - run: npm ci
      - run: cargo install artifact-signing-cli   # used by bundle.windows.signCommand
      - uses: tauri-apps/tauri-action@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}           # updater key (not Authenticode)
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}
          AZURE_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}                               # for artifact-signing-cli
          AZURE_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
          AZURE_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
        with:
          tagName: v__VERSION__
          releaseName: 'My Utility v__VERSION__'
          releaseBody: 'See the changelog for details.'
          releaseDraft: true                 # review, then publish manually
          prerelease: false
          uploadUpdaterJson: true            # v1 renamed this from includeUpdaterJson
```
tauri-action v1 also dropped Tauri v1 support, renamed `assetNamePattern` to `releaseAssetNamePattern`, and removed `includeRelease` and `includeDebug`. The updater docs require `bundle.createUpdaterArtifacts: true` and confirm the two `TAURI_SIGNING_*` variables. Electron's equivalent is `electron-builder --publish always`.

This workflow uses a client secret for `artifact-signing-cli`. Prefer OIDC (`azure/login@v3` with `id-token: write`, then let the CLI pick up the Azure CLI credential) where the tool supports `DefaultAzureCredential`; whether `artifact-signing-cli` does is **unverified**.

### Tauri cross-platform matrix (Tauri 2.12)

Not run — check before use.
```yaml
jobs:
  build:
    strategy:
      fail-fast: false
      matrix:
        include:
          - platform: windows-latest
            args: ''
          - platform: macos-latest            # Arm64; add --target x86_64-apple-darwin for Intel
            args: '--target aarch64-apple-darwin'
          - platform: ubuntu-24.04            # pin the distro your AppImage should support
            args: ''
    runs-on: ${{ matrix.platform }}
    steps:
      - uses: actions/checkout@v7
      - if: matrix.platform == 'ubuntu-24.04'
        run: |
          sudo apt-get update
          sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf
      - uses: actions/setup-node@v7
        with:
          node-version: lts/*
      - uses: dtolnay/rust-toolchain@stable
        with:
          targets: ${{ matrix.platform == 'macos-latest' && 'aarch64-apple-darwin' || '' }}
      - run: npm ci
      - uses: tauri-apps/tauri-action@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}
          APPLE_CERTIFICATE: ${{ secrets.APPLE_CERTIFICATE }}                 # base64 .p12
          APPLE_CERTIFICATE_PASSWORD: ${{ secrets.APPLE_CERTIFICATE_PASSWORD }}
          APPLE_SIGNING_IDENTITY: ${{ secrets.APPLE_SIGNING_IDENTITY }}
          APPLE_ID: ${{ secrets.APPLE_ID }}
          APPLE_PASSWORD: ${{ secrets.APPLE_APP_SPECIFIC_PASSWORD }}
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
        with:
          tagName: v__VERSION__
          releaseName: 'My Utility v__VERSION__'
          releaseDraft: true
          args: ${{ matrix.args }}
```
The Linux package list (`libwebkit2gtk-4.1-dev` and friends) and the `APPLE_*` variable names follow Tauri 2's prerequisites and macOS signing docs as last read (**unverified** this pass). Building the AppImage on an older Ubuntu than your users run is the usual way to keep glibc compatibility.

### Electron (electron-builder) in one job per OS

Not run — check before use.
```yaml
jobs:
  build:
    strategy:
      matrix:
        os: [windows-latest, macos-latest, ubuntu-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: lts/*
          cache: npm
      - run: npm ci
      - run: npx electron-builder --publish always
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          CSC_LINK: ${{ secrets.MAC_CERT_P12_BASE64 }}          # macOS only
          CSC_KEY_PASSWORD: ${{ secrets.MAC_CERT_PASSWORD }}
          APPLE_ID: ${{ secrets.APPLE_ID }}
          APPLE_APP_SPECIFIC_PASSWORD: ${{ secrets.APPLE_APP_SPECIFIC_PASSWORD }}
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
```
Windows signing for electron-builder with Artifact Signing uses its `win.azureSignOptions` config block (**unverified** key name for the current electron-builder major); check the electron-builder code-signing docs before relying on it. Electron 45.5.0 was the latest stable on 2026-11-24.

## Quick reference

### GitHub-hosted runner labels (checked 2026-11 against actions/runner-images)

| Label | Image | Arch | Use for |
|---|---|---|---|
| `windows-latest` / `windows-2025` / `windows-2025-vs2026` | Windows Server 2025 with VS 2026 | x64 | .NET builds, signing, Velopack Windows packs |
| `windows-2022` | Windows Server 2022 | x64 | Older toolchains only |
| `windows-11-arm` / `windows-11-vs2026-arm` | Windows 11 Arm64 | arm64 | Native Arm64 builds and tests (no `-latest` alias) |
| `macos-latest` / `macos-26` | macOS 26 | arm64 | macOS builds, signing, notarization |
| `macos-26-intel` / `macos-latest-large` | macOS 26 | x64 | Intel-only builds (large runners may be paid) |
| `ubuntu-latest` / `ubuntu-26.04` | Ubuntu 26.04 | x64 | Linux builds, Tauri/Electron Linux |
| `ubuntu-24.04`, `ubuntu-22.04` | Older Ubuntu | x64 | AppImage builds that must run on older glibc |
| `ubuntu-24.04-arm`, `ubuntu-26.04-arm` | Ubuntu Arm64 | arm64 | Linux Arm64 |

`-latest` labels move without warning when GitHub migrates images. Pin the explicit label (`windows-2025`) in release workflows, and let CI use `-latest` so you hear about the migration early.

### Permissions and auth

| Need | Workflow setting |
|---|---|
| Create a GitHub release, upload assets | `permissions: contents: write` |
| OIDC to Azure (Artifact Signing) | `permissions: id-token: write` + `azure/login@v3` with `client-id`, `tenant-id`, `subscription-id` |
| Federated credential subject for an environment job | `repo:OWNER/REPO:environment:ENVNAME` |
| Federated credential subject for a tag push without an environment | `repo:OWNER/REPO:ref:refs/tags/v1.2.3` (one exact tag; no wildcards, which is why this note uses an environment) |
| Federated credential subject for a branch | `repo:OWNER/REPO:ref:refs/heads/main` |
| Open winget-pkgs PRs | Classic PAT with `public_repo` on the account that owns your winget-pkgs fork, stored as `WINGET_PAT` (scope **unverified** for fine-grained tokens) |
| Manual approval before signing | Environment `release` with a required reviewer |

### Commands you run by hand

| Task | Command |
|---|---|
| Run unit tests without UI tests | `dotnet test -c Release --filter "Category!=UI"` |
| Run only UI tests | `dotnet test tests/MyUtility.SmokeTests --filter "Category=UI"` |
| Smoke-test a published GUI exe | `(Start-Process .\publish\MyUtility.exe -ArgumentList '--smoke-test' -Wait -PassThru).ExitCode` |
| Check signature + timestamp | `Get-AuthenticodeSignature .\Setup.exe \| Format-List *` and `signtool verify /pa /all /tw .\Setup.exe` |
| Artifact Signing timestamp health | `curl http://timestamp.acs.microsoft.com` (200 = healthy) |
| Hash a release folder | `Get-ChildItem Releases -File \| Get-FileHash -Algorithm SHA256` |
| Validate a winget manifest | `winget validate <path-to-manifest-folder>` |
| Test a winget manifest in Sandbox (Pro only) | `.\Tools\SandboxTest.ps1 manifests\y\YourCompany\MyUtility\1.0.0` in a winget-pkgs clone |
| Watch .NET counters | `dotnet-counters monitor -n MyUtility --counters System.Runtime` |
| Trace 30 s | `dotnet-trace collect -n MyUtility --duration 00:00:30` |
| Check vulnerable packages | `dotnet list package --vulnerable --include-transitive` |

## Errors and fixes

| Symptom / message | Likely cause | Fix |
|---|---|---|
| Smoke-test step passes instantly even when the app is broken | PowerShell didn't wait for the GUI exe, so `$LASTEXITCODE` was empty | `Start-Process -Wait -PassThru` and check `.ExitCode` |
| `azure/login` fails with no matching federated identity / `AADSTS700213: No matching federated identity record found for presented assertion subject` | Subject mismatch (tag-based credential, but the job runs in an environment, or vice versa; or repo renamed / owner case differs) | One credential with `environment:release`, and `environment: release` on the job. Copy the subject from the error text into the credential |
| `AADSTS700016: Application with identifier ... was not found in the directory` | Wrong `AZURE_CLIENT_ID` or `AZURE_TENANT_ID`, or the secrets live on the wrong environment | Re-copy the app registration's client and tenant IDs; put the secrets on the `release` environment the job uses |
| `azure/login` error about missing `ACTIONS_ID_TOKEN_REQUEST_URL` | `id-token: write` permission missing (or the PR comes from a fork) | Add `permissions: id-token: write`; never sign on fork PRs |
| Signing step **403** | Wrong region endpoint, missing **Artifact Signing Certificate Profile Signer** role, identity validation not Completed, or profile inactive | Fix `signing/metadata.json` (exact `https://<region>.codesigning.azure.net`), the role assignment, and check the profile status in the portal |
| `No certificates were found that met all the given criteria.` | signtool is looking in the local cert store, not using the dlib | Check `/dlib` path, dlib version and `/dmdf` path in the template |
| `SignerSign() failed. (-2147024846/0x80070032)` | Old signtool | Use the newest Windows SDK signtool (the workflow picks the highest version) |
| signtool says it succeeded but the file shows no signature | Some file types have no Signature tab; or the wrong file was checked | `signtool verify /v /debug /pa <file>` |
| `Azure.Identity.CredentialUnavailableException` | Credential chain can't find a credential outside Azure | Make sure `azure/login` ran in the same job; add `"ExcludeCredentials": ["ManagedIdentityCredential"]` to `metadata.json` |
| No delta in `Releases/` | `vpk download github` skipped, found nothing, or pointed at the wrong channel | Same `-c` for download and pack. Use `--pre` for beta |
| `vpk download github` warns no releases found | First release, wrong `--repoUrl`, or the previous release is a draft | Expected on v1.0.0; otherwise publish the previous draft or fix the URL |
| `vpk pack` refuses the version | A package with the same or higher version is already in `Releases/` (exact message **unverified**) | Bump the tag; never reuse a version number |
| `vpk upload github` creates a draft | `--publish` missing | Add `--publish` (or publish the draft manually) |
| Tests pass locally, fail on runner with culture errors | Runner culture differs | Set `CultureInfo` in tests explicitly. Add a de-DE test run |
| `InvalidOperationException: The calling thread must be STA` | A test created a WPF object on an MTA thread | Keep WPF types out of view models; use `[StaFact]` from Xunit.StaFact for the rest |
| Test hangs forever | `.Result`/`.Wait()` on code that posts back to a dispatcher with no message loop | `await` all the way; inject `TimeProvider`/`IDispatcher` abstractions in view models |
| FlaUI `GetMainWindow` returns null / element not found | App still starting, tray-only app has no main window, missing `AutomationId`, or localised text used as a selector | Increase timeout, open a window in `--test-mode`, add `AutomationId`s, use Live Inspect |
| FlaUI tests time out on runner | No interactive desktop, or the app hid to tray | Run UI tests in a separate job. `--test-mode` disables hide-to-tray |
| winget PR labelled `Validation-Unattended-Failed` | Installer showed UI or waited for input | Velopack Setup is silent with `--silent` (check `InstallerSwitches` in the manifest); test the silent install on a VM |
| winget PR labelled `Error-Hash-Mismatch` / `Validation-Hash-Verification-Failed` | The file at the URL changed after the manifest was made | Never overwrite a release asset; new version, new URL |
| winget PR labelled `Validation-Indirect-URL` / `Validation-Unapproved-URL` | Redirector or wrong domain | Use the direct GitHub release asset URL |
| winget PR labelled `Binary-Validation-Error` / `Validation-Defender-Error` | An antivirus engine flagged the installer | See [[Antivirus False Positives]]; submit to WDSI, then comment on the PR |
| winget PR rejected for other reasons | Silent switch, hash or ARP name mismatch | Test the silent install on a VM. Align manifest Publisher/PackageName |
| Release built from wrong commit | Tag pushed before the version bump commit | Tag only from main after CI is green. The workflow validates SemVer |
| `windows-latest` build suddenly breaks with toolchain errors | GitHub migrated the `-latest` image (e.g. to Windows Server 2025 with VS 2026) | Pin `windows-2025` in release workflows; fix forward in CI |

## Checklist
- [ ] `--smoke-test`, `--test-mode` and `--diagnostics` implemented and run in CI.
- [ ] Unit tests for settings migrations, parsing, deep links, kill switch, culture.
- [ ] UI tests tagged `Category=UI` and run in their own job.
- [ ] Clean VM with "clean" and "N-1 installed" snapshots; standard test user; unicode test user.
- [ ] Crash reports opt-in, scrubbed, symbols uploaded, release and channel tagged.
- [ ] `release` environment with OIDC federated credential `repo:OWNER/REPO:environment:release`.
- [ ] Release workflow pins action SHAs and the `vpk` version equals the Velopack NuGet version.
- [ ] Signatures verified (publisher + timestamp) before upload; `SHA256SUMS.txt` attached.
- [ ] winget manifest exists (first one via `wingetcreate new`), `WINGET_PAT` stored.
- [ ] Release workflow uses an explicit runner label, not `-latest`.

## Worked example
**Goal:** go from a real crash report to a regression test for a screenshot tray tool. Report: "1.4.2 crashes when I unplug my second monitor and then use my 'both screens' capture preset."

**Step 1 — read the crash event.** Sentry groups it under `InvalidOperationException` in `CapturePresetRunner.Run`, release `snip@1.4.2`, channel `stable`, 37 users. Breadcrumbs (scrubbed) show `DisplayChanged` immediately before. The symbolicated stack points at a lookup of a display by device name that no longer exists.

**Step 2 — reproduce on the clean VM.** Restore the "1.4.2 installed" snapshot, add a second virtual monitor, save a capture preset that includes display 2, remove the monitor, run the preset. The app crashes and WER LocalDumps writes a `.dmp` in `%LOCALAPPDATA%\CrashDumps` (configured in the section above), which confirms it isn't a Sentry artefact.

**Step 3 — make the display list injectable** (it probably already is if you followed [[MVVM and Dependency Injection]]) and write the failing test first.

Not run — check before use.
```csharp
// tests/Snip.Core.Tests/CapturePresetRunnerTests.cs
using Microsoft.Extensions.Logging.Abstractions;
using Snip.Core;
using Xunit;

public class CapturePresetRunnerTests
{
    sealed class FakeDisplays : IDisplayService
    {
        public List<DisplayInfo> Current { get; } = new();
        public List<(string Device, int DelayMs)> Captured { get; } = new();
        public IReadOnlyList<DisplayInfo> GetDisplays() => Current;
        public void Capture(string device, int delayMs) => Captured.Add((device, delayMs));
    }

    [Fact]
    public void Run_skips_a_display_that_was_unplugged()
    {
        var displays = new FakeDisplays();
        displays.Current.Add(new DisplayInfo(@"\\.\DISPLAY1", IsPrimary: true));
        var preset = new CapturePreset("Both screens", new Dictionary<string, int>
        {
            [@"\\.\DISPLAY1"] = 0,            // capture delay in ms
            [@"\\.\DISPLAY2"] = 500          // monitor no longer present
        });
        var runner = new CapturePresetRunner(displays, NullLogger<CapturePresetRunner>.Instance);

        var result = runner.Run(preset);

        Assert.Equal([(@"\\.\DISPLAY1", 0)], displays.Captured);
        Assert.Equal(1, result.SkippedDisplays);
    }
}
```

**Step 4 — fix, then guard the class of bug.** Change `Run` to look displays up with `TryGetValue`, log a warning with a fixed EventId (see [[Logging and Telemetry for Desktop Apps]]), and re-read the display list on `WM_DISPLAYCHANGE` before capturing. Add a second test that fires the display-changed event mid-run.

**Step 5 — ship 1.4.3 through the normal pipeline.** The release workflow runs the new test, the smoke test and the signature check. After release, watch the Sentry issue: mark it "resolved in next release" so a recurrence in 1.4.3 reopens it automatically.

**Notes app variant:** the same loop for "my notes database fails to open after update": keep a folder of real (test-data) notes databases from every released schema version under `tests/fixtures/notes-db/`, and make a test open and migrate each one with the current code. Never attach a user's real notes to a bug report.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Unit tests | Core logic (settings migrations, licence evaluator, parsers) covered with fast tests using fakes and `FakeTimeProvider`; run on every push |
| UI smoke | The packaged app starts with `--smoke-test` on a Windows runner (and Arm64 runner), opens its main window and exits 0 |
| Accessibility | Automated name/role checks (FlaUI or axe-core) on main windows in CI ([[Accessibility for Desktop Apps]]) |
| Install tests | Silent install, N-1 → N update and uninstall run in CI or on a scripted VM every release |
| Crash reporting | Opt-in; release and SessionId tagged; symbols uploaded per build; crash-free sessions tracked per release with an alert on regression |
| Release pipeline | Tag → build → test → publish per RID → sign → verify signatures → pack → upload draft → hashes, all reproducible from the tag |
| Speed | PR CI under ~10 minutes; flaky tests quarantined and fixed, not retried forever |
| Performance gate | Start-up median compared with the previous release ([[Performance and Startup Time for Desktop Apps]]) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| UI tests that use `Thread.Sleep` for timing | Wait for UIA conditions (element exists/enabled) with timeouts |
| Running UI automation on a runner without an interactive desktop | Hosted Windows runners or a self-hosted agent running in an interactive session |
| Enabling crash reporting by default without consent | Opt-in; respect the setting before `SentrySdk.Init` |
| Not uploading PDBs/dSYMs | Upload symbols in the release job so stacks resolve |
| Signing in a job that untrusted PRs can trigger | Signing only in a protected `release` environment on tags |
| `actions/checkout` + secrets in `pull_request_target` workflows | Never expose secrets to fork PR code |
| Testing only on the developer machine | Clean VM, standard user, browser-downloaded installer |

## Pitfalls
- **Testing only as admin.** Your dev account is an admin; customers often aren't. Per-user installs, Run keys and toasts behave differently for elevated processes.
- **Testing only from Visual Studio.** Toasts (Windows App SDK Singleton), Velopack `IsInstalled`, deltas and the root stub only work from an installed build.
- **Skipping the Edge download.** Files copied into the VM have no Mark-of-the-Web, so you never see the SmartScreen prompt your customers will.
- **Shipping PDBs** in the package. They grow the download and leak paths; upload them to Sentry instead.
- **Opt-out telemetry.** It is a trust killer for gaming and security apps, and a legal risk in the EU/UK.
- **Long-lived secrets for signing.** Use OIDC; if a tool forces a client secret, scope it to the signer role only and rotate it.
- **Reusing a version number** after a broken release. Velopack, winget and SmartScreen all key on the version or hash; ship 1.2.1 instead.
- **Letting UI tests block releases on day one.** They will be flaky. Keep them advisory until they have passed 20 runs in a row.

## Key takeaways
- Test as a **standard user on a clean VM** at multiple DPIs and themes. On Windows 11 Home that means VMware Workstation Pro (free) or VirtualBox 7 with the 90-day Enterprise evaluation ISO and snapshots.
- Keep a headless `--smoke-test` in every app and run it against the **published** exe in CI.
- FlaUI v5 for UI smoke tests. Accessibility Insights FastPass and a Narrator pass every release.
- Crash reporting is opt-in, scrubbed (`SetBeforeSend`), symbolicated, and tagged with release and channel.
- One tag-triggered workflow: test, publish, smoke test, OIDC login (environment-scoped), download the previous release, pack and sign, verify publisher and timestamp, hash, upload, then winget and Store.

## Feature ideas to reuse
- A `--smoke-test`, `--test-mode` (temp data dir, no tray, no updater) and `--diagnostics` CLI mode in every app.
- An in-app "Report a problem" that pre-fills logs and diagnostics, with a preview before sending.
- A FlaUI "every interactive control has a name" test as a cheap accessibility regression guard.
- A nightly scheduled workflow that installs the latest release on a runner, launches it, checks for updates against the live feed, and alerts if anything fails.
- A start-up time and idle-RAM number logged per release, plotted in the changelog repo so regressions are obvious.
- A reusable workflow (`workflow_call`) shared by all your apps, so a fix to signing lands everywhere at once.

## FAQ
**I only have Windows 11 Home. How do I get a clean test machine?** Use VMware Workstation Pro (free) or VirtualBox 7 with the 90-day Windows 11 Enterprise evaluation ISO and a "clean" snapshot. Windows Sandbox and Hyper-V need Pro or higher.

**Which UI test tool in 2026?** FlaUI v5 with UIA3 for WPF and WinUI 3. Don't start new work on WinAppDriver. Keep UI tests advisory until they pass 20 runs in a row; see [[UI Automation for Desktop and Web]].

**Sentry or something else for crash reporting?** Sentry .NET is the default here: managed exceptions, release health, PDB symbolication. Add WER LocalDumps on test machines for native crashes. All crash reporting stays opt-in.

**How do I test code that waits 25 minutes?** Inject `TimeProvider` and use `FakeTimeProvider` from `Microsoft.Extensions.TimeProvider.Testing` in tests. See [[Unit Testing in .NET]].

**Why does my WPF test throw "The calling thread must be STA"?** xUnit runs on MTA threads; use an STA test attribute or run the code on a dedicated STA thread, as shown above.

**What should the smoke test check?** That the published exe starts, builds the host, loads settings, opens and closes the main window and exits 0, within a time limit. Run it on the installed build, not only from `bin\`.

**Which runner should the release build use?** `windows-latest` (Windows Server 2025 at last check) for Windows; add `windows-11-arm` only if you ship Arm64 and want native tests. Labels move, so check the runner-images list.

**How long do I keep crash data?** Only as long as you need to fix issues; set a retention period in Sentry and state it in the privacy policy. Guidance in [[Logging and Telemetry for Desktop Apps]].

## Unverified / changes fast
- **Action majors** (`checkout@v7`, `setup-dotnet@v6`, `azure/login@v3`, `upload-artifact@v7`, `setup-node@v4`, `rust-cache@v2`): check the releases pages before copying; pin SHAs.
- **Runner labels** were checked 2026-11 against actions/runner-images; `-latest` aliases move.
- Whether `winget` is preinstalled on `windows-latest`, and where the Artifact Signing client tools put `Azure.CodeSigning.Dlib.dll`.
- Sentry `SentryEvent` property names in 7.x; Sentry PDB upload property names; Sentry free-tier quotas.
- `setup-dotnet` cache input names in v6; `Xunit.StaFact` attribute names; `VBoxManage guestcontrol` syntax.
- `vpk pack` exact error text for a duplicate version; default channel names per OS.
- Tauri Linux dependency list, `APPLE_*` variable names, `tauri-driver` platform support; electron-builder `azureSignOptions`.
- Whether `artifact-signing-cli` supports `DefaultAzureCredential`/OIDC.
- Velopack 1.3 is a **prerelease** as of 2026-11; its cross-platform `--azureTrustedSignFile` may change before stable.

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — CrowdStrike's 2024-07-19 content update shows what skipping staged testing on real machines costs.
- [[Postmortems - Supply Chain and Update Failures]] — CI and build-pipeline compromises; why signing uses OIDC and pinned actions.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys' and Files' GitHub Actions and UI-test setups.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the Build Kit release workflow this note's YAML matches.
- [[Errors and Fixes - Git, CI and Windows Packaging]] — runner, signing and packaging errors.
- [[Testing MVVM View Models]] and [[Solo Developer Testing Strategy]] — what to unit test and what to leave to the clean VM.
- WER LocalDumps: https://learn.microsoft.com/en-us/windows/win32/wer/collecting-user-mode-dumps
- GitHub Actions OIDC with Azure: https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect

## Sources
- https://docs.sentry.io/platforms/dotnet/guides/wpf/ — WPF setup, global mode, unhandled exception hooks (checked 2026-11)
- https://docs.sentry.io/platforms/dotnet/configuration/options/ — option names
- https://docs.sentry.io/platforms/dotnet/configuration/filtering/ — `SetBeforeSend` signature
- https://docs.sentry.io/platforms/dotnet/configuration/releases/ — release naming
- https://github.com/getsentry/sentry-dotnet/releases — 7.x version
- https://github.com/azure/artifact-signing-action and https://github.com/Azure/artifact-signing-action/releases — action major v2
- https://learn.microsoft.com/en-us/azure/artifact-signing/how-to-signing-integrations — signtool + dlib route
- https://learn.microsoft.com/en-us/azure/artifact-signing/faq — error codes (403, `0x80070032`, "No certificates were found"), timestamp health check, `ExcludeCredentials` (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart — regions/endpoints, Signer role, eligibility (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect — OIDC with azure/login
- https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation-create-trust — federated credential subjects
- https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool — signtool verify flags
- https://docs.velopack.io/packaging/signing — `--signParams`, `--signTemplate`, `--azureTrustedSignFile` (cross-platform from 1.3), `--signParallel`, macOS `--signAppIdentity`/`--notaryProfile` (checked 2026-11)
- https://github.com/velopack/velopack/releases — 1.2.161 stable, 1.3 prerelease (checked 2026-11)
- https://docs.velopack.io/getting-started/csharp
- https://docs.velopack.io/distributing/github-actions
- https://docs.velopack.io/distributing/deploy-cli
- https://docs.velopack.io/reference/cli/content/vpk-windows
- https://github.com/actions/runner-images — runner labels and `-latest` targets (checked 2026-11)
- https://github.com/actions/checkout/releases
- https://github.com/actions/setup-dotnet/releases
- https://github.com/Azure/login/releases
- https://github.com/actions/upload-artifact/releases
- https://github.com/microsoft/winget-create
- https://github.com/microsoft/winget-create/blob/main/doc/update.md
- https://learn.microsoft.com/en-us/windows/package-manager/package/repository — winget validation, labels, 10-day author feedback rule, SandboxTest.ps1 (checked 2026-11)
- https://github.com/tauri-apps/tauri-action
- https://github.com/tauri-apps/tauri-action/releases
- https://v2.tauri.app/plugin/updater/
- https://v2.tauri.app/distribute/sign/windows/
- https://v2.tauri.app/release/ — Tauri 2.12.7 (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 latest stable (checked 2026-11)
- https://github.com/FlaUI/FlaUI/releases — FlaUI v5
- https://github.com/microsoft/WinAppDriver/releases
- https://github.com/appium/appium-windows-driver
- https://accessibilityinsights.io/docs/windows/overview/
- https://learn.microsoft.com/en-us/windows/win32/wer/collecting-user-mode-dumps — LocalDumps values, defaults, caveats (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/
- https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/get-started/install-hyper-v
- https://knowledge.broadcom.com/external/article?articleNumber=368667 — VMware Workstation Pro free
- https://www.virtualbox.org/wiki/Changelog-7.0 — TPM and Secure Boot
- https://www.microsoft.com/en-us/evalcenter/evaluate-windows-11-enterprise
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14, .NET 11 STS released 2026-11-10 (checked 2026-11)

## Related
- [[From Zero to Shipped Walkthrough]] — the whole pipeline on one small app
- [[Desktop App Release Checklist]] — tick list that uses these workflows
- [[Code Signing and SmartScreen]] · [[Packaging and Installers]] · [[Auto-Update Options]] · [[Antivirus False Positives]]
- [[macOS and Linux Packaging Basics]] · [[Cross-Platform Desktop Frameworks Compared]]
- [[Accessibility for Desktop Apps]] · [[Accessibility Testing for Windows Apps]]
- [[UI Automation for Desktop and Web]] · [[Testing MVVM View Models]] · [[Solo Developer Testing Strategy]] · [[Unit Testing in .NET]]
- [[Bug Triage Repro and Crash Dumps]] · [[Analytics Crash Reporting and Experiments]] · [[Profiling CPU and Memory]]
- [[Logging and Telemetry for Desktop Apps]] · [[Performance and Startup Time for Desktop Apps]] · [[Windows on ARM64 for Desktop Apps]] (Arm64 test pass)
- [[Git and GitHub Workflow for a Solo Dev]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[Desktop App Engineering MOC]]
