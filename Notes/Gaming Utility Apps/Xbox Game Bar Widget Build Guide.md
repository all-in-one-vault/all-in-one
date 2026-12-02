---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, gaming-utility, game-bar, overlay, uwp]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Status (still supported: SDK 7.3.2607010, July 2026) and a full build guide for an Xbox Game Bar widget: UWP XAML project, Microsoft.Gaming.XboxGameBar NuGet, manifest extension, OnActivated bootstrapping, pinning/click-through, talking to a Win32 tray app through an AppService, testing, Store publishing, and when to build your own overlay instead; plus widget UI rules, an acceptance bar and a web-service-backed widget with no tray app."
use-when: ["deciding whether a Game Bar widget is worth building in 2026", "adding a telemetry, audio or profile widget to Win+G", "wiring a UWP widget to an existing WPF/WinUI tray app", "choosing between a Game Bar widget and your own overlay window", "debugging a widget that doesn't appear or activate"]
stack: [csharp, uwp, xaml, winrt, msix, game-bar]
level: intermediate
---

# Xbox Game Bar Widget Build Guide

> [!summary] TL;DR
> - **Not deprecated.** The Xbox Game Bar SDK is active. The changelog lists **7.3.2607010 (July 2026)** with enhanced notifications and **7.3.2511061 (Feb 2026)** with a recording manager API, and the changelog page was updated 2026-09-28.
> - A widget is a **UWP XAML app** with a `microsoft.gameBarUIExtension` app extension in its manifest, activated through `OnActivated` with the `ms-gamebarwidget:` protocol. It isn't WinUI 3/Windows App SDK, WPF or WinForms.
> - Your **existing C# tray app stays the brain.** Package both in one MSIX, and connect the widget to the full-trust tray process with an **AppService**. The widget only shows UI and sends commands.
> - Game Bar renders the widget in its own overlay, so **nothing loads into the game**. That's the same safety profile as your own external overlay window.
> - Build one only if your users already live in Win+G (handhelds, compact mode) or you want Store discovery. Otherwise your own click-through overlay plus a tray flyout reaches more users with less work.

## Use this note when
- You want "GPU stats", "Game volume", "Active profile" or a quick toggle as a Win+G widget next to Performance and Audio.
- You need the exact manifest, activation and IPC pieces, plus their gotchas.
- You're choosing between a widget, your own overlay and a tray flyout.

Read instead: [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Crosshair Overlay Without Injection]] for your own overlay window; [[Overlays, Widgets and Desktop Skins Build Guide]] for desktop widgets (Windows 11 Widgets board, Rainmeter-style); [[Packaging and Installers]] for MSIX basics.

## Status check (2026-11-28)

| Evidence | What it shows |
|---|---|
| Changelog: **7.3.2607010, July 2026** | New `XboxGameBarWidgetNotificationBuilder.AnimationStyle`, flip-book icons, `DetailText`, `XboxGameBarWidgetNotificationAnimationStyle` |
| Changelog: **7.3.2511061, Feb 2026** | `XboxGameBarWidgetRecordingManager` (start/stop recording, capture recent gameplay), result summary, recording state enums |
| Changelog: 7.2.240903001, Sept 2024 | `CompactModeEnabled` / `CompactModeEnabledChanged` (handheld-style compact Game Bar) |
| Changelog: 6.1.240122001, Feb 2024 | `XboxGameBarAppTargetTracker`, `XboxGameBarWidgetNotificationManager`, `XboxGameBarHotkeyWatcher`, `XboxGameBarWidgetActivity` |
| Manifest guide updated 2026-09-28 | Adds `CompactModePriorityPlacement`, `FavoriteAfterInstall` |
| Samples | `microsoft/XboxGameBarSamples` on GitHub |

No deprecation notice was found on Learn or the Xbox news site. The platform is still **UWP-only**, though. If Microsoft retires UWP XAML for new Store submissions, this SDK goes with it; that's the long-term risk to watch (**unverified**, no announcement found).

## Architecture that fits a C# tray utility

Not run — check before use.
```text
+--------------------------- one MSIX package ---------------------------+
|                                                                        |
|  GameDeck.exe (WPF/.NET 10, full trust)      GameDeckWidget (UWP XAML) |
|  - audio, telemetry, profiles, journal       - Game Bar view only      |
|  - AppServiceConnection client  <---------->  - in-proc AppService     |
|                                  ValueSet     "com.gamedeck.bridge"    |
+------------------------------------------------------------------------+
           ^                                              ^
           | Core Audio / NVML / ADLX / IGCL              | rendered by Game Bar
   Windows + GPU driver                             (Win+G overlay, pinned or not)
```

Why this shape:
- UWP runs sandboxed. It can't load your NVML/ADLX shims or Core Audio policy code reliably, and it can't reach your tray app's named pipe or localhost without capabilities and exemptions the Store won't accept (loopback is blocked for UWP by default).
- An **AppService** is the supported packaged IPC. The widget declares it, the full-trust tray process connects to it, and both sides exchange `ValueSet` messages.
- Unpackaged users can keep using the classic installer. The widget becomes a Store-only extra, which is a reasonable "Pro" or "Store edition" perk.

## Step by step

### 1. Project setup
1. Visual Studio 2022 or later with the **Universal Windows Platform development** workload.
2. New project: **Blank App (Universal Windows)**, C#. Target the latest SDK. Minimum version **Windows 10 1903 (10.0.18362)**, per the SDK's supported-OS note.
3. NuGet: **`Microsoft.Gaming.XboxGameBar`**, pinned to the version you test.
4. Add a **Windows Application Packaging Project** that references both the UWP widget and the WPF tray app, so they ship as one MSIX.

Microsoft's newer UWP-on-.NET 9 (Native AOT) project type is an option for UWP code. Whether the Game Bar SDK supports it is **unverified**, so start with the classic UWP template the samples use.

### 2. Manifest: declare the widget

From the manifest guide, edited in the XML editor because the designer doesn't support these elements.

Not run — check before use.
```xml
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:uap3="http://schemas.microsoft.com/appx/manifest/uap/windows10/3"
  IgnorableNamespaces="uap uap3">
  <Applications>
    <Application Id="App" Executable="$targetnametoken$.exe" EntryPoint="GameDeckWidget.App">
      <uap:VisualElements DisplayName="GameDeck Widget" Description="Game volume, profile and GPU stats"
        BackgroundColor="transparent" Square150x150Logo="Assets\Square150x150Logo.png"
        Square44x44Logo="Assets\Square44x44Logo.png" AppListEntry="none" />
      <Extensions>
        <uap3:Extension Category="windows.appExtension">
          <uap3:AppExtension Name="microsoft.gameBarUIExtension"
                             Id="GameDeckMain"
                             DisplayName="GameDeck"
                             Description="Per-game volume, active profile and GPU temperature"
                             PublicFolder="GameBar">
            <uap3:Properties>
              <GameBarWidget Type="Standard">
                <HomeMenuVisible>true</HomeMenuVisible>
                <PinningSupported>true</PinningSupported>
                <ActivateAfterInstall>true</ActivateAfterInstall>
                <FavoriteAfterInstall>false</FavoriteAfterInstall>
                <Window>
                  <AllowForegroundTransparency>true</AllowForegroundTransparency>
                  <Size><Height>220</Height><Width>320</Width><MinHeight>160</MinHeight><MinWidth>260</MinWidth></Size>
                  <ResizeSupported><Horizontal>true</Horizontal><Vertical>false</Vertical></ResizeSupported>
                </Window>
              </GameBarWidget>
            </uap3:Properties>
          </uap3:AppExtension>
        </uap3:Extension>
        <!-- In-proc AppService the tray app connects to -->
        <uap:Extension Category="windows.appService">
          <uap:AppService Name="com.gamedeck.bridge" />
        </uap:Extension>
      </Extensions>
    </Application>
  </Applications>
  <!-- Also paste the Game Bar proxy/stub <Extensions> block from the manifest guide AFTER </Applications>.
       It lists Microsoft.Gaming.XboxGameBar.Private interface IDs; copy it verbatim for your SDK version. -->
</Package>
```

Rules from the guide: `Name` must be exactly `microsoft.gameBarUIExtension`; `Id` is at most 39 characters; set the initial `Size` (Game Bar needs it before loading your view); `AppListEntry="none"` hides the Start menu entry for widget-only apps. In the packaging project, the tray app's `Application` entry also needs the `runFullTrust` restricted capability.

### 3. Activation: `OnActivated`, not `OnLaunched`

Translated from the C++/WinRT sample in the activation guide.

Not run — check before use.
```csharp
// App.xaml.cs (UWP)
using Microsoft.Gaming.XboxGameBar;
using Windows.ApplicationModel.Activation;
using Windows.ApplicationModel.AppService;
using Windows.ApplicationModel.Background;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

sealed partial class App : Application
{
    private XboxGameBarWidget? _widget;               // must live as long as the App
    public static AppServiceConnection? Bridge;       // set when the tray app connects
    private BackgroundTaskDeferral? _bridgeDeferral;

    public App() { InitializeComponent(); }

    protected override void OnActivated(IActivatedEventArgs e)
    {
        XboxGameBarWidgetActivatedEventArgs? widgetArgs = null;
        if (e.Kind == ActivationKind.Protocol && e is IProtocolActivatedEventArgs p &&
            p.Uri.Scheme.Equals("ms-gamebarwidget", StringComparison.OrdinalIgnoreCase))
            widgetArgs = e as XboxGameBarWidgetActivatedEventArgs;

        if (widgetArgs is null) return;
        if (!widgetArgs.IsLaunchActivation) return;   // repeat activation: never create a second XboxGameBarWidget

        var frame = new Frame();
        Window.Current.Content = frame;
        _widget = new XboxGameBarWidget(widgetArgs, Window.Current.CoreWindow, frame);
        frame.Navigate(typeof(GameDeckWidgetPage), _widget);
        Window.Current.Activate();
        _ = EnsureTrayRunningAsync();
    }

    private static async Task EnsureTrayRunningAsync()
    {
        // Starts the packaged full-trust tray app if it isn't running. It then connects back to our AppService.
        if (Bridge is null &&
            Windows.Foundation.Metadata.ApiInformation.IsApiContractPresent("Windows.ApplicationModel.FullTrustAppContract", 1, 0))
            await Windows.ApplicationModel.FullTrustProcessLauncher.LaunchFullTrustProcessForCurrentAppAsync();
    }

    // In-proc AppService: the tray app's connection arrives here.
    protected override void OnBackgroundActivated(BackgroundActivatedEventArgs args)
    {
        if (args.TaskInstance.TriggerDetails is AppServiceTriggerDetails d && d.Name == "com.gamedeck.bridge")
        {
            _bridgeDeferral = args.TaskInstance.GetDeferral();
            args.TaskInstance.Canceled += (_, _) => { Bridge = null; _bridgeDeferral?.Complete(); };
            Bridge = d.AppServiceConnection;
            Bridge.RequestReceived += (_, req) => BridgeEvents.Raise(req.Request.Message);   // tray pushes state (temps, active profile)
        }
    }
}
```

### 4. The widget page: send commands, react to Game Bar state

Not run — check before use.
```csharp
// GameDeckWidgetPage.xaml.cs (UWP). XAML: a Slider named Volume, a TextBlock named Status, a TextBlock named Temp.
using Microsoft.Gaming.XboxGameBar;
using Windows.Foundation.Collections;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
using Windows.UI.Xaml.Navigation;

public sealed partial class GameDeckWidgetPage : Page
{
    private XboxGameBarWidget? _widget;
    public GameDeckWidgetPage() { InitializeComponent(); }

    protected override void OnNavigatedTo(NavigationEventArgs e)
    {
        _widget = e.Parameter as XboxGameBarWidget;
        if (_widget is null) return;
        _widget.RequestedThemeChanged += async (_, _) => await Dispatcher.RunAsync(default, ApplyTheme);
        _widget.PinnedChanged += async (_, _) => await Dispatcher.RunAsync(default, UpdateChrome);
        _widget.ClickThroughEnabledChanged += async (_, _) => await Dispatcher.RunAsync(default, UpdateChrome);
        BridgeEvents.Received += msg => _ = Dispatcher.RunAsync(default, () =>
        {
            if (msg.TryGetValue("tempC", out var t)) Temp.Text = $"{t:0} °C";
            if (msg.TryGetValue("profile", out var p)) Status.Text = $"Profile: {p}";
        });
        ApplyTheme(); UpdateChrome();
    }

    private void ApplyTheme() => RequestedTheme = _widget!.RequestedTheme;

    /// Pinned + click-through: hide controls, show a compact read-only line (the user can't click it anyway).
    private void UpdateChrome()
    {
        bool readOnly = _widget!.Pinned && _widget.ClickThroughEnabled;
        Volume.Visibility = readOnly ? Visibility.Collapsed : Visibility.Visible;
    }

    private async void Volume_ValueChanged(object sender, Windows.UI.Xaml.Controls.Primitives.RangeBaseValueChangedEventArgs e)
    {
        if (App.Bridge is null) { Status.Text = "Start GameDeck to control game volume"; return; }
        var msg = new ValueSet { ["cmd"] = "setVolume", ["percent"] = (int)e.NewValue };
        var resp = await App.Bridge.SendMessageAsync(msg);           // tray applies it via Core Audio + journal
        Status.Text = resp.Status == Windows.ApplicationModel.AppService.AppServiceResponseStatus.Success
            ? (string)resp.Message["result"] : "Tray app not responding";
    }
}

public static class BridgeEvents
{
    public static event Action<ValueSet>? Received;
    public static void Raise(ValueSet m) => Received?.Invoke(m);
}
```

Event and property names (`Pinned`, `PinnedChanged`, `ClickThroughEnabled`, `RequestedTheme`) come from the `XboxGameBarWidget` API page. Re-check the exact member names against the SDK version you install.

### 5. The tray side: connect to the widget's AppService

Not run — check before use.
```csharp
// In GameDeck (WPF, .NET 10, packaged full trust). Needs a Windows TFM, e.g. net10.0-windows10.0.19041.0, for WinRT projections.
using Windows.ApplicationModel;
using Windows.ApplicationModel.AppService;
using Windows.Foundation.Collections;

public sealed class WidgetBridge : IAsyncDisposable
{
    private AppServiceConnection? _conn;
    private readonly IGameDeckCommands _commands;   // your existing engine facade
    public WidgetBridge(IGameDeckCommands commands) => _commands = commands;

    public async Task<bool> ConnectAsync()
    {
        _conn = new AppServiceConnection
        {
            AppServiceName = "com.gamedeck.bridge",
            PackageFamilyName = Package.Current.Id.FamilyName      // throws when unpackaged: catch and skip the widget feature
        };
        _conn.RequestReceived += OnRequest;
        _conn.ServiceClosed += (_, _) => _conn = null;               // widget closed: reconnect next time the widget launches us
        return await _conn.OpenAsync() == AppServiceConnectionStatus.Success;
    }

    private async void OnRequest(AppServiceConnection sender, AppServiceRequestReceivedEventArgs args)
    {
        var deferral = args.GetDeferral();
        try
        {
            var m = args.Request.Message;
            string result = m["cmd"] as string switch
            {
                "setVolume"   => await _commands.SetGameVolumeAsync((int)m["percent"]),
                "getState"    => await _commands.DescribeStateAsync(),
                _             => "unknown command"
            };
            await args.Request.SendResponseAsync(new ValueSet { ["result"] = result });
        }
        finally { deferral.Complete(); }
    }

    public Task PushAsync(double tempC, string profile) =>
        _conn is null ? Task.CompletedTask
                      : _conn.SendMessageAsync(new ValueSet { ["tempC"] = tempC, ["profile"] = profile }).AsTask();

    public ValueTask DisposeAsync() { _conn?.Dispose(); return ValueTask.CompletedTask; }
}
```

Keep the message set tiny and versioned (`["v"] = 1`). Validate every incoming value on the tray side: clamp percents and ignore unknown commands. The tray app remains the only code that touches audio devices and GPU APIs, and it journals every change exactly as in [[Project Walkthrough - Gaming Tray Utility]].

### 6. Run and debug
1. Set the packaging project as the startup project and deploy. Use *Debug → Other Debug Targets* or project properties → "Do not launch, but debug my code when it starts" so the debugger attaches when Game Bar activates the widget.
2. Press **Win+G**, open the widget menu and pick your widget. If it's missing, check that the manifest `Name` is exact, the proxy/stub block is present, and Game Bar is updated (the SDK isn't backwards compatible with old Game Bar builds, per the June 2020 note).
3. Test pinned, pinned + click-through, compact mode (`CompactModeEnabled`), light/dark theme, and closing Game Bar while the tray keeps running.

### 7. Publish
- Submit the MSIX to the **Microsoft Store** through Partner Center like any packaged app. Individual developer accounts are free since 2025-09-10. Listing assets are covered in [[Store Listing and Screenshots for a Gaming Utility]].
- Game Bar's in-overlay **Widget Store** lists widgets that are in the Microsoft Store. Whether inclusion is automatic or curated is **unverified**: check the Game Bar SDK docs or ask through the SDK feedback channel before promising "find us in Game Bar".
- `runFullTrust` is a restricted capability, so explain in the submission notes why the tray component needs it (GPU driver colour APIs).

## Useful SDK APIs for a gaming utility

| API | Use | Caution |
|---|---|---|
| `XboxGameBarWidget` (`TryResizeWindowAsync`, `Pinned`, `ClickThroughEnabled`, `SettingsClicked`, `RequestedTheme`, `CompactModeEnabled`) | Layout and chrome | Resize calls: SDK fixes in 2020 for threading; call from the UI thread |
| `XboxGameBarAppTargetTracker` (2024) | Which app has focus, so you can show "Profile: Valorant" | You already detect this in the tray; don't duplicate logic |
| `XboxGameBarHotkeyWatcher` (2024) | Hotkeys while Game Bar is up | Keep `RegisterHotKey` in the tray as the main path |
| `XboxGameBarWidgetNotificationManager` + builder (2024, enhanced 2026-07) | "Profile applied" toasts inside Game Bar | Rate-limit; one per game launch |
| `XboxGameBarWidgetActivity` (2024) | Keep the widget alive during long tasks | Use only while actually measuring |
| `XboxGameBarWidgetRecordingManager` (2026-02) | Start/stop Game Bar recordings, capture recent gameplay | Ask the user first; clips are their data |

## Decision guide

| Situation | Do this |
|---|---|
| Your users mostly play on desktop PCs with a mouse | Tray flyout + your own overlay; skip the widget |
| Handheld PCs (ROG Ally, Legion Go) where Game Bar compact mode is the main UI | Build the widget; support compact mode |
| You want Microsoft Store discovery anyway | Widget as a Store-edition perk, sharing the tray engine |
| You need per-pixel overlay drawing (crosshair, FPS graph) | Your own overlay window ([[Crosshair Overlay Without Injection]]); Game Bar widgets are panels, not HUD layers |
| You were planning to put GPU calls inside the UWP widget | Don't: keep them in the full-trust tray and use the AppService |
| Unpackaged installer only (no MSIX) | No widget. Packaging with external location ("sparse package") might work but is **unverified** for Game Bar |

## Checklist
- [ ] SDK version pinned and listed in release notes; tested against the current Game Bar.
- [ ] Manifest: exact extension name, `Id` ≤ 39 chars, initial `Size`, proxy/stub block, `AppListEntry="none"` if widget-only.
- [ ] `XboxGameBarWidget` created once, on launch activation only.
- [ ] All GPU and display work happens in the full-trust tray; the widget only sends validated commands.
- [ ] Widget shows a clear state when the tray isn't running or is unpackaged.
- [ ] Pinned + click-through layout is read-only and readable over bright and dark games.
- [ ] Store notes justify `runFullTrust`; the privacy policy covers recording APIs if used.

## Worked example

**Goal:** ship "GameDeck Store Edition": an existing WPF game-companion tray app (per-game audio scenes, GPU temperature, profiles) plus a Game Bar widget, in one MSIX, while the classic unpackaged installer keeps working without the widget.

**Step 1 — solution layout.**

| Project | Type | Output |
|---|---|---|
| `GameDeck` | WPF, `net10.0-windows10.0.19041.0` | `GameDeck.exe` (full trust) |
| `GameDeckWidget` | Blank App (Universal Windows), C# | UWP widget |
| `GameDeck.Package` | Windows Application Packaging Project | the MSIX; references both |
| `GameDeck.Core` | .NET class library | audio scenes, telemetry, profiles, journal (unchanged) |

Make `GameDeckWidget` the **entry point** of the packaging project, so Game Bar activates it, and launch the tray through the `windows.fullTrustProcess` extension.

**Step 2 — package manifest additions** (packaging project, XML editor). Capabilities are declared once per package in `<Capabilities>`, not per `Application`, so `runFullTrust` goes there.

Not run — check before use.
```xml
<!-- Namespaces on <Package>:
     xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
     xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
     and add desktop rescap to IgnorableNamespaces -->
<Application Id="App" Executable="$targetnametoken$.exe" EntryPoint="GameDeckWidget.App">
  <!-- VisualElements + Game Bar extension + AppService exactly as in step 2 above -->
  <Extensions>
    <desktop:Extension Category="windows.fullTrustProcess" Executable="GameDeck\GameDeck.exe" />
  </Extensions>
</Application>

<Capabilities>
  <Capability Name="internetClient" />
  <rescap:Capability Name="runFullTrust" />
</Capabilities>
```

**Step 3 — the tray app learns whether it is packaged.** `Package.Current` throws when there is no identity, so test first with `GetCurrentPackageFullName`. Unpackaged: skip the bridge entirely. Packaged: start the bridge after the engine is ready.

**Step 4 — one tray process only.** Game Bar may start the tray through `FullTrustProcessLauncher` while the user's autostart copy is already running. The second instance signals the first (named event), then exits; the first opens the AppService connection.

**Step 5 — a tiny versioned protocol,** validated on the tray side, with telemetry pushed at 1 Hz only while the bridge is connected.

Not run — check before use.
```csharp
// GameDeck (WPF). Startup pieces for the Store edition.
using System.Runtime.InteropServices;
using Windows.Foundation.Collections;

public static class PackageInfo
{
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
    static extern int GetCurrentPackageFullName(ref uint length, char[]? name);
    const int APPMODEL_ERROR_NO_PACKAGE = 15700;

    public static bool IsPackaged()
    {
        uint len = 0;
        return GetCurrentPackageFullName(ref len, null) != APPMODEL_ERROR_NO_PACKAGE;  // 122 (buffer too small) = packaged
    }
}

/// Version 1 of the widget <-> tray messages. Unknown keys are ignored, bad values are clamped.
public static class BridgeProtocol
{
    public const int Version = 1;

    public static (string Cmd, int Percent)? Parse(ValueSet m)
    {
        if (!m.TryGetValue("v", out var v) || v is not int ver || ver > Version) return null;   // newer widget: refuse politely
        if (!m.TryGetValue("cmd", out var c) || c is not string cmd) return null;
        int percent = m.TryGetValue("percent", out var p) && p is int i ? Math.Clamp(i, 0, 100) : 0;
        return cmd is "setVolume" or "getState" or "resetAll" ? (cmd, percent) : null;
    }

    public static ValueSet State(double? tempC, string profile, int percent) => new()
    {
        ["v"] = Version, ["tempC"] = tempC ?? double.NaN, ["profile"] = profile, ["percent"] = percent
    };
}

public sealed class StoreEditionHost(WidgetBridge bridge, ITelemetry telemetry, IProfileState state) : IAsyncDisposable
{
    private readonly CancellationTokenSource _cts = new();

    public async Task StartAsync()
    {
        if (!PackageInfo.IsPackaged()) return;                       // classic installer: no widget, no error
        if (!await bridge.ConnectAsync()) return;                   // widget not installed or Game Bar off
        _ = PushLoopAsync(_cts.Token);
    }

    private async Task PushLoopAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));   // 1 Hz: enough for a temp readout
        while (await timer.WaitForNextTickAsync(ct))
        {
            try { await bridge.PushAsync(telemetry.GpuTempC ?? double.NaN, state.ActiveProfileName); }
            catch (Exception) { /* widget closed: ServiceClosed sets the connection to null; keep looping */ }
        }
    }

    public async ValueTask DisposeAsync() { _cts.Cancel(); await bridge.DisposeAsync(); }
}
```

In `WidgetBridge.OnRequest` (step 5 of the build guide), call `BridgeProtocol.Parse` first and answer `"unsupported"` when it returns null. `resetAll` maps to the same code as the tray's panic hotkey. The widget page in step 4 must then add `["v"] = 1` to every `ValueSet` it sends, or `Parse` rejects the message.

**Step 6 — test matrix before submitting.**

| Case | Expected |
|---|---|
| Win+G, open widget, tray not running | Tray starts via full-trust launch, widget shows state within 2 s |
| Tray already running from autostart | No second tray icon; widget connects to the first |
| Widget pinned + click-through over a game | Slider hidden, temp and profile readable |
| Close Game Bar | Tray keeps running; push loop stops sending without errors |
| Classic (unpackaged) install | No widget code path runs; no exceptions in the log |
| Profile's headset unplugged | Slider disabled, status "Device not found"; no exception |
| Game on second monitor | Temp and profile still describe the foreground game, not the monitor Game Bar opened on |

## What great looks like

A Game Bar widget feels native when it behaves like Microsoft's own Performance and Audio widgets. Acceptance bar:

| Area | Bar |
|---|---|
| First open | Content visible in under 1 s after Win+G; a skeleton state, not a blank panel, while the tray connects |
| Sizes | Looks right at the minimum size, the default size and compact mode; text never clips at 150 % scaling |
| Pinned states | Three layouts tested: unpinned (full controls), pinned (controls, semi-transparent), pinned + click-through (read-only summary, high contrast over bright and dark scenes) |
| Theme | Follows `RequestedTheme` live; no hard-coded white or black backgrounds; uses the system accent sparingly |
| Input | Fully usable with a controller (focus visuals, `XYFocus` navigation, A/B work), touch (40 px targets) and mouse |
| Settings | A settings button (`SettingsSupported` in the manifest) opens a settings view; settings are not crammed into the main panel |
| Failure states | "Tray not running", "Unpackaged edition", "Device not found", "Not supported on this GPU" each have a clear one-line message and, where possible, a fix button |
| Resource use | No timers when Game Bar is closed; no work while the widget is hidden; push rate ≤ 1 Hz |
| Notifications | At most one per game launch; never during a match unless the user asked (e.g. "recording saved") |
| Privacy | Recording-manager features only after the user turns them on; clip paths never sent anywhere |

## Widget UI rules that keep users

- **One job per widget.** "Game volume", "Active profile", "GPU temp" can be one compact widget, but a full settings app inside Game Bar is not what users open Win+G for. Deep settings belong in the tray app ([[App Layout Patterns - Dashboards, Settings and Tray Popups]]).
- **Glanceable first.** The pinned + click-through layout is the one players see most: one or two numbers, a label, a status colour. Design that state first, then add controls for the unpinned state.
- **Use Game Bar's chrome.** Don't draw your own title bar or close button; Game Bar provides them. Use the settings button hook (`SettingsClicked`) instead of a gear inside your content.
- **Respect transparency.** Pinned widgets can be transparent (`AllowForegroundTransparency`). Text needs a subtle backplate or outline to stay readable over a game; test over a snow map and a night map.
- **Controller first on handhelds.** Compact mode is mostly used with a controller. Every control must be reachable with the D-pad and show a visible focus rectangle.
- See [[Sleek Game and Roblox UI References]] and [[Sleek Desktop App UI References]] for compact panel patterns, and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] for focus and overlay behaviour.

## Second worked example: a stats widget backed by a web service (no tray app)

Context: a small SaaS tracks a team's scrims (match results, schedule, notes) and has a web dashboard and a Discord bot. Players want "next scrim in 25 min, map: Ascent" and "last result" inside Win+G without alt-tabbing. Nothing on the PC needs changing, so there is **no full-trust tray app at all**: the widget is a plain UWP app that calls the service's HTTPS API.

What changes compared with the tray design:
- **Capabilities:** only `internetClient`. No `runFullTrust`, which makes Store review simpler.
- **Sign-in:** use `XboxGameBarWebAuthenticationBroker.AuthenticateAsync` (listed in the SDK changelog) so the OAuth window shows inside Game Bar rather than behind the game. Use authorization code + PKCE; the widget is a public client and must not contain a client secret.
- **Token storage:** `Windows.Security.Credentials.PasswordVault` (per-user, per-app), never a settings file. Store the refresh token only; keep the access token in memory.
- **Polling:** every 60 s while the widget is visible, back off to every 5 min when pinned + click-through, and stop when hidden. Use `ETag`/`If-None-Match` so unchanged data costs nothing.
- **Same data as the bot:** the backend already serves the Discord bot ([[Discord Bot Architecture and Scaling]]); add a read-only `/me/next-scrim` endpoint scoped to the signed-in user, rate-limited per token.

Not run — check before use.
```csharp
// ScrimWidgetPage.xaml.cs (UWP). XAML: TextBlocks NextScrim, LastResult, Status.
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json;
using Windows.Security.Credentials;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

public sealed partial class ScrimWidgetPage : Page
{
    private static readonly HttpClient Http = new() { BaseAddress = new Uri("https://api.example-scrims.test/") };
    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromSeconds(60) };
    private string? _etag;

    public ScrimWidgetPage()
    {
        InitializeComponent();
        _timer.Tick += async (_, _) => await RefreshAsync();
        Loaded += async (_, _) => { await RefreshAsync(); _timer.Start(); };
        Unloaded += (_, _) => _timer.Stop();
    }

    private async Task RefreshAsync()
    {
        string? access = await TokenStore.GetAccessTokenAsync();      // refreshes via the stored refresh token if needed
        if (access is null) { Status.Text = "Sign in to see your team's scrims"; return; }

        using var req = new HttpRequestMessage(HttpMethod.Get, "me/next-scrim");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", access);
        if (_etag is not null) req.Headers.IfNoneMatch.Add(new EntityTagHeaderValue(_etag));

        try
        {
            using var resp = await Http.SendAsync(req);
            if (resp.StatusCode == System.Net.HttpStatusCode.NotModified) return;
            if (!resp.IsSuccessStatusCode) { Status.Text = $"Service unavailable ({(int)resp.StatusCode})"; return; }
            _etag = resp.Headers.ETag?.Tag;
            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var root = doc.RootElement;
            NextScrim.Text = root.TryGetProperty("next", out var n) ? n.GetString() : "No scrim scheduled";
            LastResult.Text = root.TryGetProperty("last", out var l) ? l.GetString() : "";
            Status.Text = "";
        }
        catch (HttpRequestException) { Status.Text = "Offline"; }
    }
}

static class TokenStore
{
    const string Resource = "ScrimWidget";
    public static Task<string?> GetAccessTokenAsync()
    {
        var vault = new PasswordVault();
        try
        {
            var cred = vault.Retrieve(Resource, "refresh");
            cred.RetrievePassword();
            // Exchange cred.Password (refresh token) for an access token at your token endpoint; cache it in memory until expiry.
            return Task.FromResult<string?>(null); // placeholder: implement the refresh call for your identity provider
        }
        catch (Exception) { return Task.FromResult<string?>(null); }   // Retrieve throws when nothing is stored
    }
}
```

The host name above uses the reserved `.test` domain as a placeholder. `System.Text.Json` availability in a classic UWP project depends on the package version you reference (**verify**); `Windows.Data.Json` is the built-in fallback.

Design notes:
- **Privacy:** the widget shows team data, so sign-out must clear the vault entry and the cached view. Say in the Store listing what data the widget reads.
- **Anti-cheat:** none of this touches the PC's games. The widget is a network client like a browser tab.
- **Same pattern works for:** a Discord server's event schedule, a tournament bracket, a game's public status API, a stream's chat-command queue. If the data lives on a server, skip the tray app.

## Common AI mistakes with Game Bar widgets

| Mistake | Fix |
|---|---|
| Generating a WinUI 3 or WPF "widget" project | Game Bar hosts UWP XAML only; WinUI 3 is not supported here |
| Putting GPU, audio-policy or file-system work in the UWP project | Full-trust tray + AppService |
| Handling `OnLaunched` only | Widgets activate through `OnActivated` with the `ms-gamebarwidget:` protocol |
| Creating `XboxGameBarWidget` on every activation | Only when `IsLaunchActivation` is true |
| Forgetting the proxy/stub registration block | Copy it from the manifest guide for your SDK version |
| Calling the tray over `localhost` HTTP | UWP loopback is blocked by default; use AppService |
| Storing tokens in `ApplicationData.LocalSettings` | `PasswordVault` |
| Running timers while the widget is hidden | Stop on `Unloaded`/visibility change |
| Claiming "works with all games" | Game Bar can't show over exclusive-fullscreen games on some setups and users can disable it; say "when Game Bar is available" |

## Pitfalls
- **Putting logic in the widget.** UWP sandboxing breaks native shims and file access. Fix: thin widget, fat tray.
- **Creating `XboxGameBarWidget` on every activation.** The guide says you must not on repeat activations. Fix: check `IsLaunchActivation`.
- **Forgetting the initial window size.** Game Bar needs it to lay out chrome before loading your view. Fix: always set `Window/Size`.
- **Missing the proxy/stub block.** Interop with Game Bar's private interfaces fails. Fix: paste the block from the guide for your SDK version.
- **Expecting cleanup on close.** `Window.Closed` doesn't fire for the last widget; `OnSuspending` does. Fix: save state in `OnSuspending`.
- **Assuming everyone has Game Bar.** Many users disable it, and some anti-cheat troubleshooting guides tell players to turn overlays off. Fix: the widget is optional; every feature also works from the tray.
- **Unbounded AppService messages.** Fix: one small `ValueSet` per tick, and push at most 1 Hz.

## FAQ

**Is a Game Bar widget safe with anti-cheat?**
Yes, in the same way your own external overlay is: Game Bar draws the widget in its own Microsoft process, and nothing loads into the game. The actual changes (volume, telemetry reads) still happen in the tray through Windows and driver APIs, so the rules in [[Anti-Cheat Compatibility Checklist]] still apply to the tray side.

**Can I build the widget with WinUI 3 or WPF instead of UWP?**
No. Game Bar hosts UWP XAML views only. Keep WPF for the tray and write the widget as a thin UWP page ([[Template - WinUI 3 App]] covers WinUI, which does not fit here).

**Which device does a widget control on a PC with several monitors or audio devices?**
Whichever your tray decides. Game Bar opens on one display, but the game may be on another. Resolve the foreground game in the tray (`MonitorFromWindow` for per-monitor settings, the profile's audio endpoint for volume) and apply there ([[HDR, Monitors and Multi-Monitor]], [[Hotkeys, Audio, Input and RGB]]).

**Does the widget work when the display is in HDR?**
The widget does. If the tray also has HDR-sensitive features (display colour, overlay brightness), push an `hdr` flag in the state message and show "HDR on: effect is limited" instead of a control that seems broken.

**Can I sell the Store edition?**
Yes, as a paid Store app, a free app with Store add-ons, or a free app that unlocks with your own licence. Microsoft's policy has let non-game apps use their own payment system with no Store fee since 2021; Store commerce for apps is 15% (12% for games) as last checked, which is **unverified** for 2026. See [[Pricing Models for Desktop Utilities]] and [[In-App Licensing Engineering]].

**Will the widget work on handheld PCs like the ROG Ally?**
That is the strongest use case. Support `CompactModeEnabled`, use large touch targets (at least 40 px), and test with a controller only. Behaviour inside Windows' newer full-screen handheld experience is **unverified**; test on real hardware.

**What if the user has Game Bar turned off?**
Then the widget never appears. Settings → Gaming → Xbox Game Bar has the on/off switch. Every feature must also work from the tray, and the tray should never nag users to turn Game Bar on.

**Can the widget show live FPS?**
Not by itself; the sandbox can't run PresentMon. The tray can measure FPS ([[FPS Counter and Frametime Capture with PresentMon]]) and push one number per second over the AppService. Game Bar already has its own Performance widget, so only add FPS if yours shows something extra, such as the active per-game profile or the frametime of the last minute.

**Does a widget need a tray app at all?**
No. If the data comes from a web service (team schedule, stats, server status), a plain UWP widget with `internetClient` is simpler and avoids `runFullTrust`. Add a tray only when you must change something on the PC.

**How do I sign users in from inside Game Bar?**
Use `XboxGameBarWebAuthenticationBroker` (in the SDK since 2020) with OAuth authorization code + PKCE, and keep tokens in `PasswordVault`. Never embed a client secret in the widget.

**Can a widget start or save a Game Bar recording?**
Yes, since SDK 7.3.2511061 (Feb 2026) through `XboxGameBarWidgetRecordingManager`, which can start/stop recording and capture recent gameplay from the rolling buffer. Ask before using it, and keep clips on the user's PC unless they choose to share them.

## Unverified / changes fast
- Long-term UWP support for new Store submissions (no announcement found).
- Game Bar SDK support for UWP on .NET 9 / Native AOT projects.
- Whether Widget Store inclusion is automatic or curated.
- Exact member names on `XboxGameBarWidget` in SDK 7.3.x (check the API page).
- Sparse-package (unpackaged + identity) apps hosting a widget.

- `System.Text.Json` package support in classic UWP projects (version-dependent).
- Whether `XboxGameBarWebAuthenticationBroker` supports every OAuth provider's redirect rules (test with yours).

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — WindowsAppSDK-Samples and PowerToys for packaging and full-trust patterns.
- [[Template - WPF Tray Utility]] — the tray app the widget talks to.
- [[Template - WinUI 3 App]] — for comparison; WinUI 3 cannot host a Game Bar widget.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `GetCurrentPackageFullName`, named events for single-instance signalling.
- [[Platform Policies and Guidelines Directory]] — Microsoft Store policies, restricted capabilities.
- Official Game Bar widget samples (C# and C++/WinRT): https://github.com/microsoft/XboxGameBarSamples
- Creating and consuming an app service: https://learn.microsoft.com/en-us/windows/uwp/launch-resume/how-to-create-and-consume-an-app-service
- Microsoft Store policies: https://learn.microsoft.com/en-us/windows/apps/publish/store-policies

- [[Discord Bot Architecture and Scaling]] — the backend a scrim/stats widget can share with a bot.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — focus and overlay behaviour for controller-driven panels.

## Sources
Checked 2026-11-28:
- https://learn.microsoft.com/gaming/game-bar/changelog — versions 7.3.2607010 (July 2026), 7.3.2511061 (Feb 2026), 7.2.240903001, 6.1.240122001; page updated 2026-09-28
- https://learn.microsoft.com/en-us/gaming/game-bar/overview — widget = UWP XAML app rendered into Game Bar; app remains a separate process
- https://learn.microsoft.com/en-us/gaming/game-bar/guide/pkg-manifest — extension XML, required/optional properties, `AppListEntry`, proxy/stub registration (updated 2026-09-28)
- https://learn.microsoft.com/en-us/gaming/game-bar/guide/app-activation — `OnActivated`, `ms-gamebarwidget:`, `IsLaunchActivation`, `XboxGameBarWidget` lifetime and cleanup
- https://learn.microsoft.com/en-us/gaming/game-bar/api/xgb-widget — widget properties and events (via search)
- https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/ — free individual Store accounts
From knowledge, not re-checked: AppService + `FullTrustProcessLauncher` desktop-extension pattern, UWP loopback restriction.

- https://learn.microsoft.com/en-us/gaming/game-bar/changelog — re-checked 2026-12-01: 7.3.2607010 (July 2026) still newest; page updated 2026-09-28; 2020 entries list `XboxGameBarWebAuthenticationBroker`, `XboxGameBarForegroundWorker`, `SettingsSupported`, click-through and transparency.

## Related
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — your own overlay window, the main alternative
- [[Crosshair Overlay Without Injection]] — HUD-style drawing a widget can't do
- [[Project Walkthrough - Gaming Tray Utility]] — the tray engine the widget talks to
- [[GPU Telemetry - Temps, Clocks and Power]] — what the widget can display
- [[Packaging and Installers]] — MSIX and packaging projects
- [[Store Listing and Screenshots for a Gaming Utility]] — Store assets for the widget edition
- [[IPC and Background Workers]] — other IPC options and why AppService wins here
