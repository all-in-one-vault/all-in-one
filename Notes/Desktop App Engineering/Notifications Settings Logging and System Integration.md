---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, system-integration]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Working C# code and rules for Windows desktop plumbing: Windows App SDK 2.x toasts in unpackaged WPF, versioned settings with JSON migrations, Serilog logging with PII scrubbing and opt-in telemetry, UAC helpers, services, file associations, deep links and clipboard/capture privacy, with Tauri, Electron and macOS/Linux equivalents."
use-when: ["showing toast notifications from a WPF or WinUI 3 app", "storing settings that survive updates and change shape between versions", "setting up logging, crash handlers and a diagnostics button", "running one admin action without elevating the whole app", "registering a file type or myapp:// deep link safely", "keeping copied passwords out of clipboard history"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, serilog, tauri, electron, win32]
level: intermediate
verified: 2026-11-27
---

# Notifications Settings Logging and System Integration

This is the second half of the desktop plumbing: toasts, settings storage with schema migration, logging, UAC, background services, file associations, deep links, and privacy features like clipboard-history exclusion and capture protection. The first half (tray, startup, single instance, hotkeys) is in [[Tray Startup Single Instance and Hotkeys]].

> [!summary] TL;DR
> - **Toasts:** use Windows App SDK `AppNotificationManager` + `AppNotificationBuilder`, even from **unpackaged WPF**. Order: subscribe `NotificationInvoked` → `Register()` → read `GetActivatedEventArgs()`. Call `Unregister()` on exit. Elevated processes can't show toasts. The old `Microsoft.Toolkit.Uwp.Notifications` is archived.
> - **Settings:** one immutable `Settings` record with `SchemaVersion`, `JsonNode` migrations, atomic `File.Replace` with `.bak`, 500 ms debounce, a `Changed` event, and read-only mode when the file came from a newer version. Store in `%APPDATA%`/`%LOCALAPPDATA%`, **never** in the Velopack install folder.
> - **Logging:** two-stage Serilog bootstrap, daily rolling files capped at 10 MB × 14 files (defaults are 1 GB × 31), a scrubbing enricher, message templates only (CA2254), and a "Copy diagnostics" button. Telemetry and crash reports are **opt-in**.
> - **Privilege:** the UI is `asInvoker`. Admin work goes in a whitelisted signed helper started with `Verb = "runas"` (1223 = user cancelled), or a tiny service installed under Program Files.
> - **Untrusted input:** file associations, `myapp://` links and toast arguments are all attacker-reachable. Whitelist actions and values, then route through single-instance forwarding.
> - **Apps that copy secrets** (authenticators, credential tools): set `ExcludeClipboardContentFromMonitorProcessing` + `CanIncludeInClipboardHistory=0` + `CanUploadToCloudClipboard=0`, clear only your own clipboard item, and offer `WDA_EXCLUDEFROMCAPTURE`.

## Use this note when

- You are adding notifications, settings, logs or a diagnostics screen to a Windows desktop app.
- You need one privileged action (HKLM, a service, a power plan) without running the UI as admin.
- You are registering a file type or URL scheme, or handling OAuth/licence links.
- You are building a sensitive app (a 2FA authenticator, a file encryptor) and need clipboard and screen-capture protection.

Read something else when:
- Tray icon, run-at-startup, single instance, hotkeys: [[Tray Startup Single Instance and Hotkeys]].
- Talking to a helper or service process: [[IPC and Background Workers]].
- Databases, encrypted files and encryption at rest: [[Local Data Storage and Encryption]].
- How these services get injected: [[MVVM and Dependency Injection]].
- Full tables of AppData paths, registry keys and protocol handler layouts: [[Windows Paths Registry and Protocol Handlers Reference]].
- Crash reporting (Sentry), CI and test matrices: [[Desktop Testing Crash Reporting and CI]].
- Product analytics and what to measure: [[Analytics and Metrics for a Paid Desktop App]] and [[Analytics Crash Reporting and Experiments]].
- Memory, clipboard and lock hardening for apps holding secrets: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

> Target: `net10.0-windows10.0.19041.0` (.NET 10 LTS, supported to 2028-11-14). .NET 8 and 9 left support on 2026-11-10. .NET 11 (STS) shipped 2026-11-10; stay on 10 for a paid app. The code also compiles on 8/9. Windows App SDK: current stable **2.7.0** (2026-11-17).

---

## 1. Notifications (toasts)

### Which API in 2026

| Stack | API | Status |
|---|---|---|
| WinUI 3 / Windows App SDK | `Microsoft.Windows.AppNotifications.AppNotificationManager` + `AppNotificationBuilder` | Current, recommended |
| **WPF / WinForms (.NET 6+)** | **The same Windows App SDK API**, added as a NuGet package. Works **unpackaged** | Microsoft's current WPF guidance |
| WPF with the old Community Toolkit | `Microsoft.Toolkit.Uwp.Notifications` (`ToastContentBuilder`) | **Archived**. The last NuGet release is 7.1.3 from Nov 2022, not flagged deprecated but frozen. Existing apps keep working. Don't start new code on it |
| Tauri 2 | `tauri-plugin-notification` | Works, but on Windows **only for installed apps**. In dev it shows PowerShell's name and icon |
| Electron | `new Notification()` (main process) | Needs an AppUserModelID set for unpackaged apps: `app.setAppUserModelId('YourCompany.MyUtility')` (from memory) |
| macOS (native / Tauri / Electron) | `UNUserNotificationCenter` | Needs a signed app bundle and a one-time permission prompt |
| Linux | `org.freedesktop.Notifications` over D-Bus (libnotify) | No permission prompt; actions depend on the notification daemon |

### WPF, unpackaged: full setup
**csproj additions**

Not run — check before use.
```xml
<PropertyGroup>
  <WindowsPackageType>None</WindowsPackageType>              <!-- unpackaged -->
  <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="Microsoft.WindowsAppSDK" Version="2.*" />   <!-- pin a real 2.x version, e.g. the current 2.7.0 -->
</ItemGroup>
```
The property names are standard Windows App SDK MSBuild settings (from memory, unverified on a fetched page). Windows App SDK moved to Semantic Versioning with 2.0 (GA 2026-04-29), so `2.7.0` is a normal NuGet version; 1.x used build-number versions like `1.8.260921001`.

Microsoft notes that `AppNotificationManager` **depends on the Windows App SDK Singleton package**. Test toasts from a self-contained build on a clean VM before you rely on them. If they fail there, install the Windows App SDK runtime from your installer (unverified how Velopack's `--framework` handles that; it doesn't list Windows App SDK as a bootstrappable framework).

**NotificationService**

Not run — check before use.
```csharp
using Microsoft.Windows.AppLifecycle;
using Microsoft.Windows.AppNotifications;
using Microsoft.Windows.AppNotifications.Builder;

public interface INotificationService
{
    void Initialize();
    void Show(string title, string body, string? action = null, IDictionary<string, string>? args = null);
    void ShowOnce(string key, string title, string body);
    void Shutdown();
}

public sealed class NotificationService(ISettingsStore settings, IUiDispatcher ui, ILogger<NotificationService> log) : INotificationService
{
    public event Action<IDictionary<string, string>>? Invoked;

    public void Initialize()
    {
        var mgr = AppNotificationManager.Default;
        // 1) Subscribe BEFORE Register, or a click launches a NEW process to handle it.
        mgr.NotificationInvoked += OnInvoked;
        // 2) Register. Unpackaged: the process becomes the COM server; name/icon come from the shell.
        //    The overload with a display name and icon exists from Windows App SDK 1.2.
        var icon = new Uri(Path.Combine(AppContext.BaseDirectory, "Assets", "app-256.png"));
        mgr.Register("My Utility", icon);

        // 3) Only now read activation args (were we launched by a toast click while not running?)
        var activation = AppInstance.GetCurrent().GetActivatedEventArgs();
        if (activation.Kind == ExtendedActivationKind.AppNotification &&
            activation.Data is AppNotificationActivatedEventArgs a)
        {
            ui.Post(() => Invoked?.Invoke(a.Arguments));
        }
    }

    private void OnInvoked(AppNotificationManager sender, AppNotificationActivatedEventArgs e)
    {
        // Fires on a BACKGROUND thread: marshal to the UI.
        ui.Post(() => Invoked?.Invoke(e.Arguments));
    }

    public void Show(string title, string body, string? action = null, IDictionary<string, string>? args = null)
    {
        if (!settings.Current.Notifications.Enabled) return;
        if (QuietMode.ShouldStayQuiet()) { log.LogDebug("Suppressed toast (quiet mode): {Title}", title); return; }

        var b = new AppNotificationBuilder()
            .AddArgument("action", action ?? "open")
            .AddText(title)
            .AddText(body);
        if (args is not null) foreach (var (k, v) in args) b.AddArgument(k, v);
        if (action == "update-ready")
            b.AddButton(new AppNotificationButton("Restart now").AddArgument("action", "restart-update"));

        var n = b.BuildNotification();
        n.Tag = action ?? "general";    // same tag + group replaces the old toast instead of stacking
        n.Group = "myutility";
        AppNotificationManager.Default.Show(n);
        if (n.Id == 0) log.LogWarning("Toast not shown (elevated process, or notifications disabled by the user?)");
    }

    public void ShowOnce(string key, string title, string body)
    {
        if (settings.Current.ShownOnce.Contains(key)) return;
        Show(title, body);
        settings.Update(s => s with { ShownOnce = [.. s.ShownOnce, key] });
    }

    // Call on exit. Unregister() releases the COM registration for this run;
    // UnregisterAll() is for "never again" (e.g. from your uninstaller hook).
    public void Shutdown() => AppNotificationManager.Default.Unregister();
}
```
- Wire `Shutdown()` into `App.OnExit` (or the host's `ApplicationStopping`).
- In the Velopack `OnBeforeUninstallFastCallback`, call `AppNotificationManager.Default.UnregisterAll()` so no COM registration is left behind. That it is safe to call from the uninstall hook is unverified, so wrap it in try/catch.
- Checking `n.Id == 0` after `Show` to detect a silent failure is a heuristic (unverified). A more direct check is `AppNotificationManager.Default.Setting` (see the API table below) before showing.
- `QuietMode` is defined in [[Tray Startup Single Instance and Hotkeys]] (section 5).

**Routing clicks** (in the shell view model):

Not run — check before use.
```csharp
notifications.Invoked += args =>
{
    switch (args.GetValueOrDefault("action"))
    {
        case "restart-update": updates.ApplyAndRestart(); break;
        case "open-profile": nav.GoTo("profiles", args.GetValueOrDefault("id")); break;
        default: app.ShowMain(); break;
    }
};
```
Treat toast arguments like deep links: **whitelist actions** (section 7).

### AppNotification API quick reference (Windows App SDK 2.x)

| Member | What it does | Notes |
|---|---|---|
| `AppNotificationManager.Default` | Singleton manager | Use one instance per process |
| `.NotificationInvoked` event | Toast or button clicked while running | Background thread; subscribe before `Register` |
| `.Register()` / `.Register(displayName, iconUri)` | Registers the process as the activation COM server | The named overload is for unpackaged apps (1.2+) |
| `.Unregister()` / `.UnregisterAll()` | Release for this run / remove all registration | `UnregisterAll` on uninstall |
| `.Show(AppNotification)` | Show a toast | Silently does nothing when elevated |
| `.Setting` → `AppNotificationSetting` | `Enabled`, `DisabledForApplication`, `DisabledForUser`, `DisabledByGroupPolicy`, `DisabledByManifest` | Show "Notifications are off in Windows Settings" in your UI (member names from memory) |
| `.IsSupported()` | Whether toasts work in this environment | Added in a 1.x release (from memory, unverified) |
| `.RemoveByTagAsync`, `.RemoveByGroupAsync`, `.RemoveAllAsync`, `.GetAllAsync` | Manage toasts in Action Center | Remove "update ready" after the update is applied |
| `.UpdateAsync(AppNotificationProgressData, tag, group)` | Update a progress bar in place | Pair with `AppNotificationBuilder.AddProgressBar` |
| `AppNotificationBuilder` | `.AddText`, `.AddArgument`, `.AddButton`, `.SetAppLogoOverride`, `.SetHeroImage`, `.AddProgressBar`, `.SetScenario`, `.MuteAudio`, `.SetTimeStamp` | `SetScenario(Reminder/Alarm/Urgent)` changes persistence; don't abuse it |
| `AppNotification.Tag` / `.Group` | Replace instead of stack | Max 64 chars each (from memory) |
| `AppNotification.Expiration` | Auto-remove from Action Center | Set for time-limited info ("game mode on") |

### WinUI 3, packaged (MSIX)
Packaged apps need manifest entries so a click can launch the app.

The `windows.toastNotificationActivation` extension:

Not run — check before use.
```xml
<Extensions>
  <desktop:Extension Category="windows.toastNotificationActivation">
    <desktop:ToastNotificationActivation ToastActivatorCLSID="YOUR-GUID-HERE" />
  </desktop:Extension>
  <com:Extension Category="windows.comServer">
    <com:ComServer>
      <com:ExeServer Executable="MyUtility\MyUtility.exe" DisplayName="My Utility" Arguments="----AppNotificationActivated:">
        <com:Class Id="YOUR-GUID-HERE" />
      </com:ExeServer>
    </com:ComServer>
  </com:Extension>
</Extensions>
```
- Use the **same GUID** in both entries.
- The `Arguments="----AppNotificationActivated:"` value is from Microsoft's quickstart. The namespace prefixes (`desktop`, `com`) must be declared on `<Package>`, so copy them from the quickstart.
- In WinUI, register in `App.OnLaunched` in the same order: subscribe, register, read activation args.

### Gotchas from the docs
- **Elevated (admin) apps cannot show toasts.** `Show` fails silently. That is one more reason the UI must run `asInvoker`.
- `activationType="background"` is ignored for desktop apps. Your process starts, and you decide whether to show a window.
- Users can turn your notifications off in Settings > System > Notifications, and Focus / Do Not Disturb hides them. Don't put critical information *only* in a toast.

### Tauri

Not run — check before use.
```rust
app.handle().plugin(tauri_plugin_notification::init())?;   // crate needs Rust 1.90+
use tauri_plugin_notification::NotificationExt;
app.notification().builder().title("Profile applied").body("Gaming, 144 Hz").show()?;
```
Test it from the **installed** NSIS/MSI build, not `tauri dev`. JS side: `isPermissionGranted()`, `requestPermission()`, `sendNotification({ title, body })` from `@tauri-apps/plugin-notification`, with the `notification:default` permission (from memory).

### Electron

Not run — check before use.
```js
const { app, Notification } = require('electron');
app.setAppUserModelId('YourCompany.MyUtility');      // Windows: must match the Start-menu shortcut's AUMID
app.whenReady().then(() => {
  if (Notification.isSupported()) {
    const n = new Notification({ title: 'Profile applied', body: 'Gaming, 144 Hz' });
    n.on('click', () => showMain());
    n.show();
  }
});
```
- On Windows the app needs a Start-menu shortcut with the same AppUserModelID; installers like Squirrel and NSIS (electron-builder) create it (from memory).
- Clicks after the app has quit are not delivered unless you set up a toast activator (`toastXml` / COM activator); keep important actions in the app.

### macOS and Linux in brief
- **macOS:** ask permission once (`UNUserNotificationCenter.requestAuthorization`), and expect "denied". Unsigned or ad-hoc-signed builds may not show notifications at all; test the signed, notarised build ([[macOS and Linux Packaging Basics]]).
- **Linux:** send via D-Bus `org.freedesktop.Notifications.Notify`; test with `notify-send "Title" "Body"`. Actions and icons vary by desktop (GNOME, KDE, Sway with mako/dunst). Flatpak apps go through the Notification portal.

### Etiquette and accessibility
- Notify about **outcomes the user cares about**: export done, update ready, licence expiring, a profile auto-applied. Never send "tips" or marketing.
- Suppress toasts in games and presentations (`QuietMode`). Use the same `Tag`/`Group` to replace a toast rather than stack ten of them.
- **Accessibility:**
  - Narrator reads toast text, so put the meaning in the first text line.
  - Don't put information only in an image.
  - Buttons need clear verbs ("Restart now", not "OK").
  - Every toast action must also be reachable in the app. A toast disappears after a few seconds, and some users can't reach it in time.
  - More in [[Accessibility for Desktop Apps]].
- Provide a per-category setting: Updates / Profile changes / Tips (off).

### Notification budget

| Category | Default | Max frequency | Example |
|---|---|---|---|
| Update ready | On | Once per version | "Update 1.4 ready. Restart now" |
| Automatic action | On | Once per action, replace by tag | "Gaming profile applied. Undo" |
| Errors needing action | On | Once per error type per session | "Couldn't apply colour profile. Open log" |
| Licence/billing | On | 7 days and 1 day before expiry | "Your Pro trial ends tomorrow" |
| Tips / what's new | Off | Never as a toast; use an in-app banner | — |

---

## 2. Settings storage with schema migration

### Where things go

| What | Where |
|---|---|
| User settings (small JSON) | `%APPDATA%\YourCompany\MyUtility\settings.json` (Roaming), or `%LOCALAPPDATA%` for machine-specific values (monitor IDs, GPU) |
| Caches, logs, large data | `%LOCALAPPDATA%\YourCompany\MyUtility\` |
| Portable mode | `.\data\` next to the exe **if** `portable.flag` exists and the folder is writable |
| Secrets (tokens, licence keys) | **DPAPI** (`ProtectedData.Protect`, `DataProtectionScope.CurrentUser`) or Credential Manager. Never plain JSON. See [[Local Data Storage and Encryption]] |
| Velopack install folder | **Never.** `current\` is fully replaced on each update |
| macOS | `~/Library/Application Support/<bundle id>/` (settings), `~/Library/Caches/<bundle id>/`, `~/Library/Logs/<app>/` |
| Linux | `$XDG_CONFIG_HOME/myutility/` (default `~/.config`), `$XDG_CACHE_HOME`, `$XDG_STATE_HOME` (default `~/.local/state`) for logs |

Get Windows paths with `Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData)` / `LocalApplicationData`, never by building `C:\Users\...` strings. The full known-folder table is in [[Windows Paths Registry and Protocol Handlers Reference]].

**MSIX caveat:** AppData writes are **virtualised** into a per-package location and removed on uninstall. This confuses support ("where is my config?"), so add an "Open settings folder" button that opens the real path.

**Windows App SDK 2.0+** adds `ApplicationData` support for unpackaged apps (Microsoft's "what's new" lists it). That gives WinUI apps the familiar `LocalFolder` / `LocalSettings` API without MSIX. The exact factory method name wasn't confirmed on 2026-11-27 (**unverified**); plain JSON in AppData, as below, works everywhere and is easier to back up and support.

**Roaming vs local:** `%APPDATA%` (Roaming) only roams in domain environments with roaming profiles; for home users it's just another local folder. Put things you'd want on a new PC (preferences, hotkeys) there, and hardware-specific things (monitor IDs, GPU names) in Local, so a domain user's laptop doesn't apply a desktop's monitor profile.

### Which settings store

| Need | Use | Why |
|---|---|---|
| A few dozen user preferences | JSON file + `SettingsStore` below | Human-readable, easy to back up, easy migrations |
| Hundreds of records (profiles, history) | SQLite ([[Local Data Storage and Encryption]]) | Queries, partial writes, no full-file rewrite |
| Secrets | DPAPI-protected blob or Credential Manager | Bound to the Windows user |
| Admin/IT-controlled policy | `HKLM\Software\Policies\YourCompany\MyUtility` (read-only for the app) | Group Policy friendly; see [[Configuration and Feature Flags]] |
| Remote feature flags | A small signed JSON from your server, cached locally | Kill switches without a release |
| **Avoid** | `Properties.Settings` / `user.config` | Path includes the version and an evidence hash; resets on update |

### Design
- Use one immutable `record` for the current shape, with a `SchemaVersion` integer.
- Migrations operate on **`JsonNode`**, not on old C# types. Then you never keep `SettingsV1`, `SettingsV2` classes around.
- Each migration is a pure function `JsonObject -> JsonObject` that bumps the version.
- Write the file atomically with `File.Replace`, which keeps a backup.
- Unknown future versions (the user downgraded) are left untouched. Run on defaults and **don't overwrite** the file.
- Debounce saves, because sliders fire 60 changes a second.
- Raise a change event so services like hotkeys and theme react live.

```mermaid
flowchart LR
    F[settings.json] -->|parse| N[JsonObject]
    N --> V{schemaVersion}
    V -- 1 --> M1[v1->v2: split Hotkey string into object] --> M2
    V -- 2 --> M2[v2->v3: Theme string -> enum, add Notifications block] --> D
    V -- 3 --> D[Deserialize Settings]
    V -- "> 3 (newer app wrote it)" --> R[read-only mode, use defaults, don't save]
    N -- parse error --> B[rename to .bad, try .bak, else defaults]
```

### Complete `SettingsStore`

Not run — check before use.
```csharp
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

public enum ThemeChoice { System, Light, Dark }

public sealed record HotkeySetting(string Modifiers = "Ctrl+Shift", string Key = "F9");
public sealed record NotificationSettings(bool Enabled = true, bool Updates = true, bool ProfileChanges = true);

public sealed record Settings
{
    public const int CurrentVersion = 3;
    public int SchemaVersion { get; init; } = CurrentVersion;
    public bool RunAtStartup { get; init; }
    public bool CloseToTray { get; init; } = true;
    public ThemeChoice Theme { get; init; } = ThemeChoice.System;
    public HotkeySetting ToggleHotkey { get; init; } = new();
    public NotificationSettings Notifications { get; init; } = new();
    public string UpdateChannel { get; init; } = "stable";
    public bool CrashReportsConsent { get; init; }          // opt-in, see testing/CI note
    public string[] ShownOnce { get; init; } = [];
}

[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    UseStringEnumConverter = true)]
[JsonSerializable(typeof(Settings))]
internal partial class SettingsJsonContext : JsonSerializerContext { }

public interface ISettingsStore
{
    Settings Current { get; }
    event Action<Settings, Settings>? Changed;      // (old, new)
    void Update(Func<Settings, Settings> mutate);
    Task FlushAsync();
    string FolderPath { get; }
}

public sealed class SettingsStore : ISettingsStore, IAsyncDisposable
{
    private readonly string _path;
    private readonly ILogger<SettingsStore> _log;
    private readonly object _gate = new();
    private readonly Timer _debounce;
    private Settings _current;
    private bool _dirty;
    private bool _readOnly;          // file came from a newer version: never overwrite it

    public event Action<Settings, Settings>? Changed;
    public Settings Current => _current;
    public string FolderPath { get; }

    private static readonly SortedDictionary<int, Func<JsonObject, JsonObject>> Migrations = new()
    {
        // v1 stored the hotkey as one string "Ctrl+Shift+F9"
        [1] = o =>
        {
            var s = o["hotkey"]?.GetValue<string>() ?? "Ctrl+Shift+F9";
            var i = s.LastIndexOf('+');
            o.Remove("hotkey");
            o["toggleHotkey"] = new JsonObject
            {
                ["modifiers"] = i > 0 ? s[..i] : "Ctrl+Shift",
                ["key"] = i > 0 ? s[(i + 1)..] : s
            };
            return o;
        },
        // v2 had theme as free text ("dark", "Dark", "system") and no notifications block
        [2] = o =>
        {
            var t = o["theme"]?.GetValue<string>()?.Trim().ToLowerInvariant();
            o["theme"] = t switch { "dark" => "Dark", "light" => "Light", _ => "System" };
            o["notifications"] ??= new JsonObject { ["enabled"] = true, ["updates"] = true, ["profileChanges"] = true };
            return o;
        },
    };

    public SettingsStore(IAppPaths paths, ILogger<SettingsStore> log)
    {
        _log = log;
        FolderPath = paths.SettingsDir;                   // handles portable mode
        _path = Path.Combine(FolderPath, "settings.json");
        _current = Load();
        _debounce = new Timer(_ => _ = FlushAsync(), null, Timeout.Infinite, Timeout.Infinite);
    }

    private Settings Load()
    {
        foreach (var candidate in new[] { _path, _path + ".bak" })
        {
            if (!File.Exists(candidate)) continue;
            try
            {
                var node = JsonNode.Parse(File.ReadAllText(candidate)) as JsonObject
                           ?? throw new JsonException("root is not an object");
                int v = node["schemaVersion"]?.GetValue<int>() ?? 1;

                if (v > Settings.CurrentVersion)
                {
                    _log.LogWarning("settings.json is schema {V}, newer than this app ({Cur}). Read-only.", v, Settings.CurrentVersion);
                    _readOnly = true;
                    return new Settings();
                }
                bool migrated = false;
                for (; v < Settings.CurrentVersion; v++)
                {
                    node = Migrations[v](node);
                    node["schemaVersion"] = v + 1;
                    migrated = true;
                }
                var s = node.Deserialize(SettingsJsonContext.Default.Settings) ?? new Settings();
                if (migrated)
                {
                    File.Copy(candidate, candidate + $".v{s.SchemaVersion - 1}.old", overwrite: true);   // keep pre-migration copy
                    _current = s; _dirty = true; _ = FlushAsync();
                    _log.LogInformation("Migrated settings to schema {V}", s.SchemaVersion);
                }
                return s;
            }
            catch (Exception ex) when (ex is JsonException or InvalidOperationException or FormatException or KeyNotFoundException)
            {
                _log.LogWarning(ex, "Corrupt settings file {File}; moving aside", candidate);
                TryMove(candidate, candidate + ".bad");
            }
        }
        return new Settings();
    }

    public void Update(Func<Settings, Settings> mutate)
    {
        Settings old, @new;
        lock (_gate)
        {
            old = _current;
            @new = mutate(old) with { SchemaVersion = Settings.CurrentVersion };
            if (@new == old) return;           // records compare by value (arrays by reference: replace arrays, don't mutate)
            _current = @new;
            _dirty = true;
        }
        _debounce.Change(500, Timeout.Infinite);   // save 500 ms after the last change
        Changed?.Invoke(old, @new);
    }

    public async Task FlushAsync()
    {
        Settings snapshot;
        lock (_gate)
        {
            if (!_dirty || _readOnly) return;
            snapshot = _current; _dirty = false;
        }
        try
        {
            Directory.CreateDirectory(FolderPath);
            var tmp = _path + ".tmp";
            await using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
                await JsonSerializer.SerializeAsync(fs, snapshot, SettingsJsonContext.Default.Settings);

            if (File.Exists(_path))
                File.Replace(tmp, _path, _path + ".bak", ignoreMetadataErrors: true);   // atomic swap + backup on NTFS
            else
                File.Move(tmp, _path);
        }
        catch (IOException ex)
        {
            // OneDrive/AV briefly locking the file is common: retry once later
            _log.LogWarning(ex, "Settings save failed; will retry");
            lock (_gate) _dirty = true;
            _debounce.Change(2000, Timeout.Infinite);
        }
    }

    private static void TryMove(string from, string to) { try { File.Move(from, to, overwrite: true); } catch { } }

    public async ValueTask DisposeAsync() { await _debounce.DisposeAsync(); await FlushAsync(); }
}
```
**Notes**
- `File.Replace` needs the destination to exist and to be on the same volume. That's why the first save uses `File.Move`. On non-NTFS volumes such as FAT USB sticks in portable mode it may throw (unverified). Catch the error and fall back to `File.Move(tmp, path, overwrite: true)`.
- The source-generated `JsonSerializerContext` keeps you trim- and AOT-friendly and avoids reflection at startup.
- **Two concurrent flushes:** the `Timer` callback and an explicit `FlushAsync()` (e.g. on exit) can overlap and race on `settings.json.tmp`. Guard `FlushAsync` with a `SemaphoreSlim(1,1)` in production code.
- **Unknown properties survive?** No. Deserialising into `Settings` drops keys this version doesn't know, so a newer-version file migrated down would lose data. That's why the newer-schema case is read-only.
- **Change notification:** services subscribe to `Changed` and compare the fields they care about:

  Not run — check before use.
  ```csharp
  settings.Changed += (o, n) => { if (o.ToggleHotkey != n.ToggleHotkey) hotkeys.Rebind(...); if (o.Theme != n.Theme) theme.Apply(n.Theme); };
  ```
  This is a lightweight stand-in for `IOptionsMonitor<T>` without the configuration system's file watcher. If you also want manual edits picked up, add a `FileSystemWatcher` on the folder. Debounce it, and ignore events caused by your own writes by comparing a hash.
- **Export/import:** export `Current` through the same serializer. On import, run the same migration pipeline, so a v1 export from an old PC still works.
- Test migrations with golden files: `tests/fixtures/settings.v1.json`, `.v2.json`, plus garbage and empty files. Snapshot-test the migrated output with Verify ([[Snapshot Testing with Verify]]).

### Migration rules of thumb

| Change | Migration needed? | How |
|---|---|---|
| Add a property with a default | No | Missing JSON keys get the record default |
| Rename a property | Yes | Copy old key to new key, remove old |
| Change type (string → enum/object) | Yes | Parse and rewrite, with a fallback value |
| Remove a property | No (but bump if you want a clean file) | Unknown keys are ignored on read |
| Split one setting into several | Yes | As in migration `[1]` above |
| Change a default | Only if existing users should get the new default | Usually no: respect what they had |

### Tauri equivalent
`tauri-plugin-store`:
- Register with `.plugin(tauri_plugin_store::Builder::new().build())`.
- Use `app.store("settings.json")?` with `get` and `set` on `serde_json::Value`.
- From JS: `load('settings.json', { autoSave: false })`. Auto-save debounces at 100 ms by default.
- Permission: `store:default`.

The plugin has no migrations, so add a `schemaVersion` key and migrate in Rust at startup with `serde_json::Value`, using the same idea as above. The store file lives in the app data directory (`app.path().app_data_dir()`; on Windows `%APPDATA%\<bundle identifier>`, from memory).

### Electron equivalent
`app.getPath('userData')` (Windows `%APPDATA%\<app name>`, macOS `~/Library/Application Support/<app name>`, Linux `~/.config/<app name>`) plus either your own JSON with the same atomic-write pattern (`fs.writeFile` to `.tmp`, then `fs.rename`) or the `electron-store` package, which has a `migrations` option keyed by app version.

---

## 3. Logging (Serilog)

**Packages** (versions seen Nov 2026):
- `Serilog` 4.4.0
- `Serilog.Sinks.File` 7.0.0
- `Serilog.Extensions.Hosting`: pick the major that matches your `Microsoft.Extensions.Hosting` (10.x for .NET 10; 11.0.0 is the latest, for .NET 11)
- `Serilog.Settings.Configuration`, only if you want `ReadFrom.Configuration`
- Optional: `Serilog.Sinks.Async` (moves file I/O off the calling thread), `Serilog.Sinks.Debug` (Visual Studio output window), `Serilog.Sinks.OpenTelemetry` (if you run an OTLP backend; see [[Observability Logs Metrics Traces and Uptime]])

### Two-stage bootstrap (logs even if the host fails to build)

Not run — check before use.
```csharp
using Serilog;
using Serilog.Events;

public static class HostFactory
{
    public static IHost Build(string[] args)
    {
        var paths = new AppPaths();                       // %LOCALAPPDATA%\YourCompany\MyUtility or .\data in portable mode
        var logFile = Path.Combine(paths.LogDir, "myutility-.log");

        // Stage 1: bootstrap logger, usable before DI exists
        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Information()
            .WriteTo.File(logFile, rollingInterval: RollingInterval.Day, retainedFileCountLimit: 7)
            .CreateBootstrapLogger();

        try
        {
            var builder = Host.CreateApplicationBuilder(args);
            builder.Services.AddSingleton<IAppPaths>(paths);

            // Stage 2: the real logger replaces the bootstrap one completely
            builder.Services.AddSerilog((services, lc) => lc
                .MinimumLevel.Information()
                .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
                .MinimumLevel.Override("System.Net.Http", LogEventLevel.Warning)
                .Enrich.FromLogContext()
                .Enrich.WithProperty("AppVersion", AppInfo.Version)
                .Enrich.With(new PrivacyScrubber())
                .Destructure.ByTransforming<LicenceInfo>(l => new { l.Tier, l.ExpiresUtc, Key = "***" })
                .WriteTo.File(
                    logFile,
                    rollingInterval: RollingInterval.Day,
                    rollOnFileSizeLimit: true,
                    fileSizeLimitBytes: 10 * 1024 * 1024,   // default is 1 GB: far too big for a utility
                    retainedFileCountLimit: 14,             // default 31
                    shared: false,                          // true only if several processes write the same file
                    flushToDiskInterval: TimeSpan.FromSeconds(5),
                    outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {SourceContext}: {Message:lj}{NewLine}{Exception}"));

            AppServices.Register(builder.Services);         // settings, tray, hotkeys, notifications, workers
            return builder.Build();
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Host failed to build");
            Log.CloseAndFlush();
            throw;
        }
    }
}
```
- **Default file-sink options:** `fileSizeLimitBytes` is 1 GB (null means unlimited), `retainedFileCountLimit` is 31, and each event is flushed unless `buffered: true`. With `rollOnFileSizeLimit`, the sink writes `log_001` and so on.
- On exit, call `await Log.CloseAndFlushAsync()` in `finally`. That's the pattern the Hosting README shows.
- An elevated helper or a service should log to **its own file**, for example `myutility-helper-.log`, rather than sharing one with `shared: true`. Sharing one file across different integrity levels causes ACL headaches.
- A user-facing "Verbose logging" toggle in Settings that flips a `LoggingLevelSwitch` to `Debug` for this session only is the single most useful support feature. Turn it off on restart.

### What to log at which level

| Level | Use for | Example |
|---|---|---|
| `Verbose` / `Debug` | Only with the verbose toggle | "Hotkey message received id=3" |
| `Information` | Lifecycle and user-visible outcomes | "Started 1.4.2 (stable, installed)", "Applied profile Gaming" |
| `Warning` | Recovered problems | "Settings save failed; will retry", "Hotkey Ctrl+Shift+F9 in use" |
| `Error` | Failed operation the user noticed | "Couldn't apply colour profile: driver returned 0x80070057" |
| `Fatal` | Process about to die | Unhandled exception, host build failure |

### Privacy scrubber
Scrub **property values** before any sink sees them. The message renders from properties, so this also cleans the rendered text.

Not run — check before use.
```csharp
using Serilog.Core;
using Serilog.Events;

public sealed class PrivacyScrubber : ILogEventEnricher
{
    private static readonly string Profile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
    private static readonly string User = Environment.UserName;
    private static readonly string[] SecretNames = ["password", "token", "licenceKey", "licenseKey", "secret", "masterKey"];

    public void Enrich(LogEvent e, ILogEventPropertyFactory f)
    {
        foreach (var (name, value) in e.Properties.ToList())
        {
            if (SecretNames.Any(s => name.Contains(s, StringComparison.OrdinalIgnoreCase)))
            {
                e.AddOrUpdateProperty(f.CreateProperty(name, "***"));
                continue;
            }
            if (value is ScalarValue { Value: string s })
            {
                var clean = s.Replace(Profile, "%USERPROFILE%", StringComparison.OrdinalIgnoreCase);
                if (User.Length > 2) clean = clean.Replace(User, "<user>", StringComparison.OrdinalIgnoreCase);
                if (!ReferenceEquals(clean, s)) e.AddOrUpdateProperty(f.CreateProperty(name, clean));
            }
        }
    }
}
```
- The scrubber can't see text baked into the message template (`$"Opened {path}"` with string interpolation). **Always log with templates** (`log.LogInformation("Opened {Path}", path)`). Add an analyzer rule (CA2254) to enforce this.
- Exception messages and stack traces can also contain paths. For crash reports, scrub in Sentry's `SetBeforeSend` as well ([[Desktop Testing Crash Reporting and CI]]).
- **Never log** secrets, user document contents, licence keys, clipboard contents, window titles of other apps, or full file paths.
- The scrubber only handles top-level scalar properties. Structured (destructured) objects need `Destructure.ByTransforming<T>` (as with `LicenceInfo` above) or a custom `IDestructuringPolicy`.

### PII scrubbing quick reference

| Data | Risk | Treatment |
|---|---|---|
| User profile path, username | Identifies the person | Replace with `%USERPROFILE%` / `<user>` (scrubber) |
| Email, licence key, order ID | Personal data / secrets | Never log; log a hash prefix if you must correlate |
| Passwords, tokens, encrypted user data | Secrets | Never log; property-name filter as a backstop |
| Machine name | Identifies the device | Omit, or a salted hash |
| IP address | Personal data under GDPR | Don't collect client-side; strip at the server |
| Other apps' window titles / exe names | Reveals what the user does | Only the game exe you matched, and only if needed |
| Monitor / GPU model | Fine | Useful for support |

### Telemetry and crash reports (opt-in)
- **Off until the user says yes.** Ask once, in onboarding or the first crash dialog, with a link to exactly what is sent. Store the answer (`CrashReportsConsent` above).
- **Crash reports:** Sentry's .NET SDK, initialised only when consented; scrub in `SetBeforeSend`; set the release to the app version and channel. Setup in [[Desktop Testing Crash Reporting and CI]].
- **Usage events:** a handful of counted events ("profile applied", "hotkey used") are enough. No free-text, no paths. What to measure for a paid app: [[Analytics and Metrics for a Paid Desktop App]].
- **Legal:** a desktop app sending crash data from EU/UK users needs a privacy notice and a lawful basis; consent is the simplest. See [[GDPR and Data Protection for Small Apps]].
- **Offline-tolerant:** queue events to disk and send later; never block the UI on telemetry, and drop the queue if it grows past a cap.
- **Avoid** the Windows Event Log for app logging: creating an event source needs admin, and users can't easily send you the entries.

### Global exception handlers (WPF)

Not run — check before use.
```csharp
// In App constructor, after InitializeComponent()
DispatcherUnhandledException += (_, e) =>
{
    Log.Error(e.Exception, "Unhandled UI exception");
    // SentrySdk.CaptureException(e.Exception) if the user consented
    e.Handled = IsRecoverable(e.Exception);        // keep running for e.g. a failed command; crash for corrupt state
    if (!e.Handled) EmergencyShutdown();
};
AppDomain.CurrentDomain.UnhandledException += (_, e) =>
{
    Log.Fatal(e.ExceptionObject as Exception, "Unhandled non-UI exception (terminating={T})", e.IsTerminating);
    Log.CloseAndFlush();
};
TaskScheduler.UnobservedTaskException += (_, e) =>
{
    Log.Error(e.Exception, "Unobserved task exception");
    e.SetObserved();
};

static void EmergencyShutdown()
{
    try { ((App)Current).DisposeTrayIcon(); } catch { }     // avoid the ghost icon
    Log.CloseAndFlush();
}
```
- WinUI 3 uses `Application.UnhandledException` (`e.Handled = true` to continue).
- Tauri: use `tauri-plugin-log`, which on Windows writes to `{LocalAppData}/{bundleIdentifier}/logs`, with `.max_file_size(...)` and `.rotation_strategy(...)`. Add a Rust panic hook that logs before aborting.
- Electron: `electron-log` (main and renderer) writes to `%APPDATA%\<app>\logs` on Windows (from memory); add `process.on('uncaughtException')` in main and `render-process-gone` handlers.
- `IsRecoverable` is yours to define: a typical rule is "exceptions from a command handler are recoverable; `OutOfMemoryException`, `StackOverflowException`-adjacent and anything from settings or data-file loading are not". Guidance on result types and resilience: [[Error Handling Result Types and Resilience]].

### Diagnostics UI
- **Help > Open log folder**: `Process.Start("explorer.exe", paths.LogDir)`.
- **Help > Copy diagnostics** copies a block to the clipboard and shows a preview first. It includes:
  - app version and channel, OS build (`Environment.OSVersion` plus the `DisplayVersion` registry value), .NET version
  - DPI per monitor, theme, high contrast on/off
  - whether the app is installed (`UpdateManager.IsInstalled`) or portable
  - settings with secrets stripped
  - the last 200 log lines, scrubbed
- Crash dumps for hard native crashes: [[Bug Triage Repro and Crash Dumps]].
- A complete diagnostics-bundle builder (zip with preview and a support code) and the SessionId crash-correlation flow are in [[Logging and Telemetry for Desktop Apps]].

### Log locations by platform

| Platform | Conventional log folder |
|---|---|
| Windows (.NET) | `%LOCALAPPDATA%\YourCompany\MyUtility\logs\` |
| Windows (Tauri `tauri-plugin-log`) | `%LOCALAPPDATA%\<bundle identifier>\logs\` |
| macOS | `~/Library/Logs/<App Name>/` |
| Linux | `$XDG_STATE_HOME/myutility/` (default `~/.local/state/myutility/`) |

---

## 4. Elevation / UAC: only when needed

- Manifest the UI as **`asInvoker`**. Elevating the whole app causes these problems:
  - Toasts break.
  - Drag-and-drop from Explorer breaks (UIPI blocks a lower-integrity process from sending messages to a higher one).
  - The single-instance pipe breaks (`CurrentUserOnly` also compares elevation).
  - Per-user paths change.
  - It looks like malware.
- **app.manifest (core):**

  Not run — check before use.
  ```xml
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v2">
    <security><requestedPrivileges xmlns="urn:schemas-microsoft-com:asm.v3">
      <requestedExecutionLevel level="asInvoker" uiAccess="false" />
    </requestedPrivileges></security>
  </trustInfo>
  ```
- When an action really needs admin (writing HKLM, changing a service, a system power plan tweak), **relaunch a small signed helper elevated for that action only**:

  Not run — check before use.
  ```csharp
  public static class Elevation
  {
      public static bool IsElevated()
      {
          using var id = System.Security.Principal.WindowsIdentity.GetCurrent();
          return new System.Security.Principal.WindowsPrincipal(id).IsInRole(System.Security.Principal.WindowsBuiltInRole.Administrator);
      }

      /// Runs MyUtility.Elevated.exe with a whitelisted verb. Returns the helper's exit code, or null if the user cancelled UAC.
      public static async Task<int?> RunHelperAsync(string verb, params string[] args)
      {
          if (!HelperVerbs.Allowed.Contains(verb)) throw new ArgumentException("Unknown verb", nameof(verb));
          var psi = new ProcessStartInfo(Path.Combine(AppContext.BaseDirectory, "MyUtility.Elevated.exe"))
          {
              UseShellExecute = true,            // required for Verb = "runas"
              Verb = "runas",
              WindowStyle = ProcessWindowStyle.Hidden,
          };
          psi.ArgumentList.Add(verb);
          foreach (var a in args) psi.ArgumentList.Add(a);
          try
          {
              using var p = Process.Start(psi)!;
              await p.WaitForExitAsync();
              return p.ExitCode;
          }
          catch (System.ComponentModel.Win32Exception ex) when (ex.NativeErrorCode == 1223)   // ERROR_CANCELLED
          {
              return null;                       // user clicked "No": not an error, don't log as one
          }
      }
  }
  ```
- The helper must **re-validate every argument**. Treat it as an attack surface: any same-user process can launch it, and the user then sees your signed UAC prompt.
  - Accept only a fixed verb list and typed parameters.
  - Never accept paths to run, never take a script, never pass arguments to `cmd`.
- If you need a conversation rather than one-shot verbs, see the elevated-helper protocol in [[IPC and Background Workers]].
- Show the **UAC shield** on buttons that will prompt. In WPF, use `System.Drawing.SystemIcons.Shield` converted to an `ImageSource`, or a Segoe Fluent shield glyph.
- **`IsElevated()` caveat:** with UAC on, an admin user's normal token is *filtered*, so `IsInRole(Administrator)` returns false until elevated. That's what you want for "am I elevated now?"; to ask "could this user elevate without a password?", check the token elevation type instead (`GetTokenInformation` with `TokenElevationType`, from memory).
- Helper exit codes: define them (`0` ok, `2` bad args, `3` not supported, `10+` specific failures) and map them to user messages in the UI.

### Elevation decision guide

| Need | Best option | Avoid |
|---|---|---|
| Occasional admin action (user present) | `runas` helper with fixed verbs | Elevating the main app |
| Admin action at every logon, no prompt | Scheduled task "At log on", "Run with highest privileges", created once from an elevated step | A service for something trivial |
| Continuous privileged work (driver-level settings, monitoring) | Tiny Windows service in Program Files + `CurrentUserOnly`-style pipe ACL | Service binary in `%LocalAppData%` |
| Per-user settings only | No elevation at all | — |
| macOS equivalent | `SMAppService.daemon` / privileged helper with authorisation | Asking for the admin password in your own UI |
| Linux equivalent | polkit action (`pkexec` helper) | `sudo` in scripts |

---

## 5. Background services

Most utilities **do not need a service**. The tray app *is* the background process. Use a service only for privileged work that must happen without UAC prompts (applying a system setting at boot, for example), and keep it tiny.

**.NET Worker as a Windows Service** (Microsoft's documented steps):

Not run — check before use.
```bash
dotnet package add Microsoft.Extensions.Hosting.WindowsServices   # SDK 10 syntax; SDK 9-: dotnet add package
```

Not run — check before use.
```csharp
var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddWindowsService(o => o.ServiceName = "MyUtility Helper");
builder.Services.AddHostedService<HelperWorker>();
builder.Build().Run();

public sealed class HelperWorker(ILogger<HelperWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try { /* serve the named pipe; see IPC note */ await Task.Delay(Timeout.Infinite, ct); }
        catch (OperationCanceledException) { }
        catch (Exception ex)
        {
            log.LogCritical(ex, "Helper crashed");
            Environment.Exit(1);    // non-zero exit so the Service Control Manager's recovery actions kick in
        }
    }
}
```
- The csproj uses `OutputType exe`, `RuntimeIdentifier win-x64` and `PlatformTarget x64`, published self-contained and single-file. The docs' sample uses ReadyToRun.
- Install and recovery, from an **elevated** installer step:

  Not run — check before use.
  ```bat
  sc.exe create "MyUtility Helper" binpath= "C:\Program Files\MyUtility\MyUtility.Helper.exe" start= auto
  sc.exe failure "MyUtility Helper" reset= 0 actions= restart/60000/restart/60000/run/1000
  sc.exe start "MyUtility Helper"
  rem uninstall:
  sc.exe stop "MyUtility Helper"
  sc.exe delete "MyUtility Helper"
  ```
  - The space after `binpath=` and `start=` is required by `sc.exe`.
  - `start= auto` is my addition. The docs' example only shows `binpath=`.
  - Consider `start= delayed-auto` for anything not needed in the first minute after boot; it doesn't slow logon.
- **Install a service binary to Program Files**, not to `%LocalAppData%` (Velopack's per-user location). A service running as SYSTEM from a user-writable folder is a privilege-escalation hole: any user process could replace the exe. This is a big reason to pair Velopack (UI) with a small Inno Setup or MSI step for the service, or to avoid the service entirely.
- **Lighter alternatives:**
  - A **scheduled task** "At log on, run with highest privileges", created once from an elevated step. It runs the helper without UAC prompts.
  - Or keep everything in the tray app and accept the occasional UAC prompt.
- MSIX supports services only in limited scenarios (unverified for your case). That is a reason to choose Velopack or Inno for system-tweak tools.
- Prefer a **virtual service account** (`NT SERVICE\MyUtility Helper`) or `LocalService` over `LocalSystem` when the work allows it (from memory: `sc.exe config ... obj= "NT SERVICE\MyUtility Helper"`).

### Service error codes

| Code | Name | Meaning | Fix |
|---|---|---|---|
| 1053 | `ERROR_SERVICE_REQUEST_TIMEOUT` | Service didn't report "started" in time | `AddWindowsService`; do heavy work after `ExecuteAsync` starts |
| 1060 | `ERROR_SERVICE_DOES_NOT_EXIST` | Name wrong or not installed | Check `sc.exe query "MyUtility Helper"` |
| 1073 | `ERROR_SERVICE_EXISTS` | Already installed | Treat as success on reinstall, or `sc.exe config` |
| 1072 | `ERROR_SERVICE_MARKED_FOR_DELETE` | Deleted while a handle is open (Services console open) | Close `services.msc`, retry, or reboot |
| 5 | `ERROR_ACCESS_DENIED` | `sc.exe` not elevated | Run from the elevated installer step |

---

## 6. File associations

**Unpackaged, per-user (no admin):**

Not run — check before use.
```csharp
using Microsoft.Win32;
using System.Runtime.InteropServices;

public static partial class FileAssociation
{
    const string Ext = ".myprofile";
    const string ProgId = "YourCompany.MyUtility.Profile";

    public static void Register(string launcherPath)     // use the Velopack root stub path
    {
        using (var ext = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{Ext}"))
        {
            ext.SetValue("", ProgId);
            using var owp = ext.CreateSubKey("OpenWithProgids"); owp.SetValue(ProgId, Array.Empty<byte>(), RegistryValueKind.None);
        }
        using (var prog = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{ProgId}"))
        {
            prog.SetValue("", "My Utility profile");
            using (var icon = prog.CreateSubKey("DefaultIcon")) icon.SetValue("", $"\"{launcherPath}\",0");
            using var cmd = prog.CreateSubKey(@"shell\open\command");
            cmd.SetValue("", $"\"{launcherPath}\" \"%1\"");
        }
        SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, IntPtr.Zero, IntPtr.Zero);
    }

    public static void Unregister()
    {
        Registry.CurrentUser.DeleteSubKeyTree($@"Software\Classes\{ProgId}", throwOnMissingSubKey: false);
        using var ext = Registry.CurrentUser.OpenSubKey($@"Software\Classes\{Ext}", writable: true);
        if (ext?.GetValue("") as string == ProgId) ext.DeleteValue("", false);
        SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, IntPtr.Zero, IntPtr.Zero);
    }

    const int SHCNE_ASSOCCHANGED = 0x08000000;   // shlobj.h values, from memory
    const uint SHCNF_IDLIST = 0x0000;

    [LibraryImport("shell32.dll")]
    private static partial void SHChangeNotify(int wEventId, uint uFlags, IntPtr dwItem1, IntPtr dwItem2);
}
```
- Call `Register` from Velopack's `OnAfterInstallFastCallback` (and again after updates). Call `Unregister` from `OnBeforeUninstallFastCallback`.
- Inno Setup: `[Registry]` entries plus `ChangesAssociations=yes`.
- **MSIX:** `uap:FileTypeAssociation` in the manifest.
- **Windows App SDK (unpackaged):** `ActivationRegistrationManager.RegisterForFileTypeActivation(...)` writes equivalent registration and gives you `ExtendedActivationKind.File` activations (from memory; check the signature).
- Windows 10/11 won't let you **force** yourself as the default handler. The user picks in Settings (the `UserChoice` key is hash-protected), so offer an "Open Default apps settings" button: `Process.Start(new ProcessStartInfo("ms-settings:defaultapps") { UseShellExecute = true })`.
- Route the opened file through single-instance forwarding, so a double-click while the app runs opens it in the existing window.
- Treat opened files as untrusted: cap the size you read, parse with a strict schema, and never execute anything from them.
- **macOS:** `CFBundleDocumentTypes` in `Info.plist`; files arrive through `application(_:open:)` / Electron `open-file` / Tauri `RunEvent::Opened`. **Linux:** a `.desktop` file with `MimeType=application/x-myprofile;` plus a shared-mime-info XML (`xdg-mime install`).

## 7. Deep links (`myapp://`)

**Registration (unpackaged, per-user):**
```
HKCU\Software\Classes\myapp                     (Default) = "URL:My Utility"
                                                URL Protocol = ""   (empty string value)
HKCU\Software\Classes\myapp\shell\open\command  (Default) = "C:\...\MyUtility.exe" "%1"
```
- Point the command at the Velopack root stub (as with the Run key), quoted, with `"%1"` quoted.
- **MSIX:** `uap:Protocol`.
- **Windows App SDK (unpackaged):** `ActivationRegistrationManager.RegisterForProtocolActivation(scheme, logo, displayName, exePath)` (from memory) and handle `ExtendedActivationKind.Protocol`.
- **Tauri:** the deep-link plugin. On Windows the URL arrives as an argument to a *new* process, so enable the single-instance plugin's `deep-link` feature ([[Tray Startup Single Instance and Hotkeys]]).
- **Electron:** `app.setAsDefaultProtocolClient('myapp')`; on Windows/Linux the URL arrives in `second-instance`'s `commandLine`, on macOS in the `open-url` event.
- **macOS:** `CFBundleURLTypes` in `Info.plist`. **Linux:** `.desktop` file with `MimeType=x-scheme-handler/myapp;`, then `xdg-mime default myutility.desktop x-scheme-handler/myapp`.

**Use cases:**
- Licence activation from your web store (`myapp://activate?code=...`).
- "Open in app" links from your docs.
- OAuth: prefer a **loopback redirect** (`http://127.0.0.1:<random port>/callback`) for OAuth in native apps, with PKCE. RFC 8252 ("OAuth 2.0 for Native Apps") describes loopback, private-use URI schemes and claimed HTTPS schemes; loopback avoids another app squatting your scheme. That this is the current best practice for every provider is unverified here. More in [[Auth Protocols OAuth OIDC JWT and Passkeys]].

**Treat every deep link as untrusted input.** Any web page can trigger it, so validate it:

Not run — check before use.
```csharp
public sealed record DeepLink(string Action, IReadOnlyDictionary<string, string> Query);

public static class DeepLinkParser
{
    private static readonly HashSet<string> Actions = new(StringComparer.OrdinalIgnoreCase) { "open", "profile", "activate", "settings" };
    private static readonly System.Text.RegularExpressions.Regex SafeValue = new(@"^[A-Za-z0-9_\-\.]{1,128}$");

    public static bool TryParse(string raw, out DeepLink? link)
    {
        link = null;
        if (raw.Length > 2048) return false;
        if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri)) return false;
        if (!uri.Scheme.Equals("myapp", StringComparison.OrdinalIgnoreCase)) return false;

        var action = uri.Host;                                    // myapp://profile?id=gaming
        if (!Actions.Contains(action)) return false;

        var q = System.Web.HttpUtility.ParseQueryString(uri.Query);
        var dict = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (string? k in q.Keys)
        {
            if (k is null || dict.Count >= 8) return false;
            var v = q[k] ?? "";
            if (!SafeValue.IsMatch(v)) return false;               // no paths, no spaces, no script
            dict[k] = v;
        }
        link = new DeepLink(action.ToLowerInvariant(), dict);
        return true;
    }
}
```
- **Never** run paths, commands or URLs taken from a link.
- **Confirm destructive or paid actions** ("Activate licence for sam@example.com?").
- Rate-limit them: ignore more than 5 links in 10 s.
- `SafeValue` allows dots, so `..` passes the regex; that's fine only because values are never used as paths. If a value ever becomes part of a path, reject `..` explicitly.

---

## 8. Privacy features for sensitive apps (authenticators, anything that copies secrets)

### Keep secrets out of clipboard history and cloud clipboard
Windows defines three registered clipboard formats for this (`RegisterClipboardFormat`):

| Format name | Data | Effect |
|---|---|---|
| `ExcludeClipboardContentFromMonitorProcessing` | any | Excluded from **both** clipboard history and cloud sync, and from clipboard monitors |
| `CanIncludeInClipboardHistory` | DWORD `0` / `1` | 0 keeps the item out of history (Win+V). Doesn't affect sync |
| `CanUploadToCloudClipboard` | DWORD `0` / `1` | 0 blocks cloud sync. Doesn't affect history |

Not run — check before use.
```csharp
public static void CopySecret(string secret, TimeSpan clearAfter)
{
    var data = new System.Windows.DataObject();
    data.SetText(secret);
    data.SetData("ExcludeClipboardContentFromMonitorProcessing", new MemoryStream(new byte[] { 0 }));
    data.SetData("CanIncludeInClipboardHistory", new MemoryStream(BitConverter.GetBytes(0)));
    data.SetData("CanUploadToCloudClipboard", new MemoryStream(BitConverter.GetBytes(0)));
    System.Windows.Clipboard.SetDataObject(data, copy: true);

    uint seq = GetClipboardSequenceNumber();
    _ = Task.Delay(clearAfter).ContinueWith(_ => System.Windows.Application.Current.Dispatcher.Invoke(() =>
    {
        // Only clear if the clipboard still holds OUR item (don't wipe something the user copied since)
        if (GetClipboardSequenceNumber() == seq) System.Windows.Clipboard.Clear();
    }));
}
[System.Runtime.InteropServices.DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
```
- That WPF's `DataObject` writes a `MemoryStream` as the raw HGLOBAL bytes of a custom registered format is from memory. Verify by copying, pressing **Win+V**, and checking that the item is absent.
- `Clipboard.SetDataObject` can throw `COMException` (`CLIPBRD_E_CANT_OPEN`, `0x800401D0`) when another app holds the clipboard. Retry 3–5 times with a 50 ms delay.
- Third-party clipboard managers may ignore these formats. The auto-clear is your real defence; tell users which managers are known to respect the exclusion only after testing them.
- Full hardening for apps holding secrets (memory, lock on idle, clipboard): [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

### Hide windows from screenshots and recordings
`SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)`:
- `WDA_EXCLUDEFROMCAPTURE` = `0x11`. It needs Windows 10 version 2004 or later; on older builds it behaves like `WDA_MONITOR` (a black box).
- It only works on a top-level window owned by your process, while DWM composition is on.
- Microsoft says plainly it is **not a security boundary or DRM**: a camera, or anything below DWM, still sees the screen.

Not run — check before use.
```csharp
[DllImport("user32.dll", SetLastError = true)] static extern bool SetWindowDisplayAffinity(IntPtr hWnd, uint affinity);
const uint WDA_NONE = 0x0, WDA_EXCLUDEFROMCAPTURE = 0x11;
// after the window has an HWND (SourceInitialized):
SetWindowDisplayAffinity(new WindowInteropHelper(this).Handle, settings.Current.HideFromCapture ? WDA_EXCLUDEFROMCAPTURE : WDA_NONE);
```
Make it a setting (default **on** for windows that show secrets, **off** elsewhere). It also blocks *legitimate* screen sharing in support calls, so say so in the UI. (`HideFromCapture` isn't in the sample `Settings` record above; add it with a migration-free default.)

Cross-platform: Electron `win.setContentProtection(true)` and Tauri `window.set_content_protected(true)` map to the same API on Windows and `NSWindow.sharingType = .none` on macOS (from memory); there is no equivalent on Linux/Wayland.

---

## Decision guide

| If… | Then… |
|---|---|
| New WPF or WinUI app needs toasts | Windows App SDK `AppNotificationManager` (pin 2.x) |
| Old app on `Microsoft.Toolkit.Uwp.Notifications` | Keep it working; migrate when you next touch notifications |
| App sometimes runs elevated | Move elevated work to a helper; toasts only from the `asInvoker` UI |
| Settings are a few dozen values | JSON + `SettingsStore` |
| Settings include lists of hundreds of items | SQLite for the lists, JSON for preferences |
| Need logs from users | Serilog file sink + "Copy diagnostics"; Sentry only with consent |
| One admin action | `runas` helper with fixed verbs |
| Admin work at every boot | Scheduled task with highest privileges, or a tiny service in Program Files |
| Custom document type | Per-user `HKCU\Software\Classes` association + single-instance forwarding |
| Web-to-app links (licence, docs) | `myapp://` with a strict parser and confirmation for paid actions |
| OAuth sign-in | Loopback redirect + PKCE, not a custom scheme |
| App that copies secrets (authenticator, credential tool) | Clipboard exclusion formats + auto-clear + capture exclusion toggle |

## Checklist

- [ ] UI manifest is `asInvoker`; nothing in the UI path needs admin.
- [ ] Toasts: subscribe → register → read activation args; `Unregister()` on exit; `UnregisterAll()` on uninstall; tested on a clean VM as a standard user.
- [ ] Every toast action also exists in the app; per-category toggles; quiet mode respected.
- [ ] Settings in AppData (not the install folder), atomic write with `.bak`, migrations tested with golden files, read-only for newer schemas.
- [ ] Secrets never in `settings.json`; DPAPI or Credential Manager instead.
- [ ] Serilog file sink size-capped and retention set; scrubber enricher on; CA2254 enabled.
- [ ] Global exception handlers log, dispose the tray icon and flush.
- [ ] "Open log folder" and "Copy diagnostics" (with preview) in Help/About.
- [ ] Telemetry and crash reports are opt-in, documented, scrubbed.
- [ ] Elevated helper validates a fixed verb list; returns documented exit codes; 1223 handled as "cancelled".
- [ ] Any service binary is under Program Files with restart-on-failure recovery.
- [ ] File association and `myapp://` registered per-user, removed on uninstall, routed through single-instance forwarding, parsed with a whitelist.
- [ ] Apps that copy secrets: copied secrets absent from Win+V, auto-cleared only if still ours, capture exclusion explained.

## Quick reference

### APIs by task

| Task | .NET / Windows API | Tauri 2 | Electron 45 |
|---|---|---|---|
| Show toast | `AppNotificationManager.Default.Show` | `tauri-plugin-notification` | `new Notification().show()` |
| Settings file path | `Environment.GetFolderPath(SpecialFolder.ApplicationData)` | `app.path().app_data_dir()` | `app.getPath('userData')` |
| Settings store | `SettingsStore` (this note) | `tauri-plugin-store` | own JSON / `electron-store` |
| Logging | Serilog | `tauri-plugin-log` | `electron-log` |
| Secrets | `ProtectedData.Protect` (DPAPI) | `keyring` crate / Stronghold | `safeStorage.encryptString` |
| Elevate one action | `ProcessStartInfo { Verb = "runas" }` | sidecar + `runas` | `sudo-prompt`-style package (unverified) |
| File association | `HKCU\Software\Classes\.ext` | `bundle.fileAssociations` in config | electron-builder `fileAssociations` |
| Deep link | `HKCU\Software\Classes\myapp` | `tauri-plugin-deep-link` | `app.setAsDefaultProtocolClient` |
| Capture exclusion | `SetWindowDisplayAffinity(..., 0x11)` | `set_content_protected(true)` | `win.setContentProtection(true)` |

### Registry layout (HKCU)

| Key | Values |
|---|---|
| `Software\Classes\.myprofile` | `(Default)` = ProgID; `OpenWithProgids\<ProgID>` (empty, `REG_NONE`) |
| `Software\Classes\<ProgID>` | `(Default)` = friendly name; `DefaultIcon`; `shell\open\command` = `"exe" "%1"` |
| `Software\Classes\myapp` | `(Default)` = `URL:My Utility`; `URL Protocol` = empty string; `shell\open\command` |
| `Software\Microsoft\Windows\CurrentVersion\Run` | Startup entry ([[Tray Startup Single Instance and Hotkeys]]) |

Full reference: [[Windows Paths Registry and Protocol Handlers Reference]].

### Error codes and messages

| Code / message | Meaning | Fix |
|---|---|---|
| `Win32Exception` 1223 `ERROR_CANCELLED` | User declined UAC | Return null; show "Cancelled" |
| `0x800401D0` `CLIPBRD_E_CANT_OPEN` | Clipboard held by another app | Retry 3–5 times, 50 ms apart |
| `IOException` "being used by another process" (32 `ERROR_SHARING_VIOLATION`) | OneDrive/AV locking `settings.json` | Retry after 2 s (done in `FlushAsync`) |
| `File.Replace` `IOException` / `PlatformNotSupportedException` | Non-NTFS volume or different volume | Fall back to `File.Move(tmp, path, overwrite: true)` |
| 1053 | Service start timeout | See service error table |
| `n.Id == 0` after `Show` | Toast not shown (heuristic) | Check `AppNotificationManager.Default.Setting`, elevation, Focus |
| CA2254 warning | Interpolated log message | Use a message template |

---

## 9. Troubleshooting (errors and fixes)

| Symptom | Likely cause | Fix |
|---|---|---|
| Toast never appears | App runs elevated, or the user disabled notifications, or Focus/DND is on | Run `asInvoker`. Check Settings > Notifications. Log the `Show` result |
| Clicking a toast starts a second process | `NotificationInvoked` subscribed **after** `Register()` | Subscribe first |
| Toast shows "PowerShell" (Tauri) or a generic name | Running a dev build / not installed | Test the installed build |
| Toast click does nothing when the app was closed | Not reading `GetActivatedEventArgs()` at startup | Handle the `AppNotification` activation kind in startup |
| Toasts work on dev PC, not on a clean VM | Windows App SDK runtime / Singleton dependency missing | Test the self-contained build; ship the runtime if needed |
| Toasts show an old app name or icon after a rebrand | Cached registration from an earlier `Register` | `UnregisterAll()` once, then register with the new name |
| Electron toast never shows on Windows | AppUserModelID missing or not matching the shortcut | `app.setAppUserModelId`, installed build with Start-menu shortcut |
| Settings reset after update | Settings stored next to the exe (Velopack replaces `current\`) | Store in AppData |
| `settings.json.bad` files appear | Corruption from a crash mid-write or a manual edit | Atomic write is in place. Inspect the `.bad` file; the `.bak` was used |
| Downgraded app wipes new settings | Old version overwrote newer schema | Read-only mode when `schemaVersion > Current` |
| Settings saved twice / `.tmp` left behind | Debounce flush and exit flush overlapped | `SemaphoreSlim` around `FlushAsync` |
| Log folder grows to GB | Default 1 GB file limit, `retainedFileCountLimit` 31 | Set `fileSizeLimitBytes`, `rollOnFileSizeLimit`, lower retention |
| Logs contain the username | Interpolated strings bypass the scrubber | Message templates only; CA2254 |
| Log file empty after a crash | Process died before the flush interval | `Log.CloseAndFlush()` in every fatal path; shorter `flushToDiskInterval` |
| UAC prompt then nothing happens | Helper crashed or rejected args | Log in the helper's own file; return meaningful exit codes |
| `Win32Exception 1223` in logs | User cancelled UAC | Not an error: return null and show "Cancelled" |
| Drag-drop from Explorer is ignored | App elevated (UIPI) | Don't elevate the UI |
| File double-click opens a new copy | No single-instance forwarding | Forward args over the pipe |
| Association registered but Explorer shows old icon | Shell cache | `SHChangeNotify(SHCNE_ASSOCCHANGED, ...)`. Sign out/in as a last resort |
| Double-click opens another app, not yours | User's default (`UserChoice`) points elsewhere | Offer "Open Default apps settings" (`ms-settings:defaultapps`) |
| Deep link opens browser "Open MyUtility?" every time | Normal browser behaviour | Users can tick "always allow". Not under your control |
| Deep link does nothing after an update | Command points at an old versioned path | Point at the Velopack stub; re-register after updates |
| Copied secret (code, password) shows in Win+V | Formats not set, or set after `SetText` failed | Check with Win+V; set the three formats in the same `DataObject` |
| Secrets window shows as a black box in Teams share | `WDA_EXCLUDEFROMCAPTURE` working as designed | Explain it in Settings, with a toggle |
| Service won't start (error 1053) | Not using `AddWindowsService`, or a slow startup | Add `AddWindowsService`; do heavy work after `ExecuteAsync` starts |

## 10. Testing tips

- **Toasts:**
  - Test on a clean Windows 11 VM as a **standard user**. Windows 11 Home has no Sandbox or Hyper-V, so use VMware Workstation Pro (free) or VirtualBox 7. See [[Desktop Testing Crash Reporting and CI]].
  - Test with notifications disabled for the app, with Do Not Disturb on, and while a full-screen game runs.
- **Settings migrations:** golden-file unit tests for each version. Also cover a truncated file, a 0-byte file, a file locked by another process (open it with `FileShare.None` in the test), and a schema from the future.
- **Logging:** a unit test with an in-memory sink asserts that the scrubber removes the profile path and `password` properties.
- **Associations and deep links:** after install, run `start myapp://profile?id=gaming` from cmd, and `start myapp://profile?id=..\..\evil`, which must be rejected. Then uninstall and check that `HKCU\Software\Classes` is clean.
- **UAC:** cancel the prompt (no error dialog), approve it (the action works), and run as a standard user with an admin password (over-the-shoulder elevation). Paths must still resolve for the *original* user.
- **Clipboard:** copy a secret, press Win+V (absent), wait for the timer (cleared), then copy something else before the timer fires (not cleared).
- **Property tests** for the deep-link parser (random strings never throw, never produce a path): [[Property-Based Testing and Fuzzing]].

## Worked example
**Goal:** a 2FA authenticator's "Copy code" button, done properly: the one-time code stays out of clipboard history and cloud clipboard, a toast confirms without naming the account, and after 30 seconds the clipboard is cleared **only if it still holds our item**.

**Step 1 — write the clipboard with the opt-out formats** described in section 8. The three extra formats tell Windows clipboard history, cloud clipboard and clipboard monitors to skip this item.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows;

public sealed class SecretClipboard(IToastService toasts, TimeProvider time)
{
    [DllImport("user32.dll")] private static extern uint GetClipboardSequenceNumber();

    private uint _ourSequence;
    private CancellationTokenSource? _pendingClear;

    public void CopySecret(string secret, TimeSpan clearAfter)
    {
        var data = new DataObject();
        data.SetData(DataFormats.UnicodeText, secret);
        data.SetData("ExcludeClipboardContentFromMonitorProcessing", new MemoryStream(new byte[] { 0 }));
        data.SetData("CanIncludeInClipboardHistory", new MemoryStream(BitConverter.GetBytes(0)));   // DWORD 0
        data.SetData("CanUploadToCloudClipboard",   new MemoryStream(BitConverter.GetBytes(0)));   // DWORD 0
        Clipboard.SetDataObject(data, copy: true);   // WPF raw-bytes behaviour for MemoryStream: see Unverified list
        _ourSequence = GetClipboardSequenceNumber();

        toasts.Show("Code copied", $"Clears in {clearAfter.TotalSeconds:0} seconds");   // no issuer or account name
        _pendingClear?.Cancel();
        _pendingClear = new CancellationTokenSource();
        _ = ClearLaterAsync(clearAfter, _pendingClear.Token);
    }

    private async Task ClearLaterAsync(TimeSpan delay, CancellationToken ct)
    {
        try { await Task.Delay(delay, time, ct); } catch (OperationCanceledException) { return; }
        await Application.Current.Dispatcher.InvokeAsync(() =>
        {
            // Only clear if nothing new was copied since (the user may have copied something else)
            if (GetClipboardSequenceNumber() == _ourSequence) Clipboard.Clear();
        });
    }
}
```

**Step 2 — the toast** uses the Windows App SDK `AppNotificationBuilder` set up in section 1, with a `Tag` so a second copy replaces the first toast instead of stacking. Clicking it opens the app on the account list, never on the copied account (the toast argument is untrusted input; whitelist `action=open`).

**Step 3 — lock cleans up too.** On auto-lock or `SessionSwitch` (lock screen), cancel the pending timer and clear the clipboard if the sequence number still matches.

**Step 4 — test on the clean VM:** copy a code, press `Win+V` (it must not appear in history), sign in to the same Microsoft account on a second PC with cloud clipboard on (it must not sync), copy some other text within 30 s (it must survive), and lock the PC (our item must be gone).

**Audio-switcher tray app variant:** the same section 1 toast code with a "Switched to Headset" toast, but rate-limited (one per minute at most) and suppressed when `SHQueryUserNotificationState` says a fullscreen game is running; the tray tooltip carries the state instead.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Notifications | Toasts come from the correct app identity (name and icon), are actionable, route clicks to the right place, respect Do Not Disturb and per-app settings, and are never the only place important information appears |
| Settings | One settings model with defaults, versioning and migrations; changes apply live without restart; a search box once there are more than ~20 settings; reset to defaults per section |
| Logging | Structured, capped, scrubbed logs with EventIds ([[Logging and Telemetry for Desktop Apps]]) |
| System integration | Start with Windows, jump lists, file associations and protocol handlers registered per user and removed on uninstall ([[Windows Paths Registry and Protocol Handlers Reference]]) |
| Respect | Power-aware (pauses on battery saver where sensible), quiet during fullscreen games and presentations, no stolen focus |
| Look | Settings pages follow the Windows 11 Settings pattern (cards, grouped sections, clear descriptions); see [[Sleek Desktop App UI References]] |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Showing toasts from an unpackaged app without an AUMID/shortcut or Windows App SDK registration | Register with `AppNotificationManager` (Windows App SDK) or set a consistent AUMID |
| Using `MessageBox` for non-blocking information | Toasts, InfoBars or inline status |
| Notifications for every minor event | Only for events the user would want to know when the app isn't in front; offer per-type toggles |
| Settings saved on every keystroke synchronously | Debounced, atomic writes off the UI thread |
| Settings that need a restart without saying so | Apply live, or show "Restart to apply" clearly |
| Toasts while a fullscreen game runs | Check `SHQueryUserNotificationState` / quiet hours before showing |

## Pitfalls

- **Elevated UI.** Silent toast failures, broken drag-drop, broken single-instance pipe. Keep the UI `asInvoker`.
- **Registering toasts before subscribing.** Clicks spawn a second process.
- **Settings in the install folder or `Properties.Settings`.** Lost on every update.
- **Mutating arrays inside a record.** `with` copies the reference; change detection (`@new == old`) misses it. Always replace arrays.
- **Interpolated log messages.** The scrubber can't see them, and they defeat structured search.
- **Default Serilog limits.** 1 GB × 31 files can fill a small SSD.
- **Telemetry on by default.** Breaks trust and, for EU/UK users, likely the law.
- **A service in `%LocalAppData%`.** Local privilege escalation.
- **Deep-link values used as paths or commands.** Any web page can send them.
- **Clearing the clipboard unconditionally.** Wipes whatever the user copied after your secret.
- **Relying on capture exclusion as security.** It is a courtesy, not a boundary.

## FAQ
**Which toast API should an unpackaged WPF app use in 2026?** Windows App SDK `AppNotificationManager` and `AppNotificationBuilder`. `Microsoft.Toolkit.Uwp.Notifications` is archived.

**Why do my toasts never appear?** The most common causes are an elevated process, registering before subscribing to `NotificationInvoked`, or running from a build without a proper AppUserModelID/Start-menu identity. See the troubleshooting section.

**Where should settings live?** `%APPDATA%` or `%LOCALAPPDATA%` under your company and app name, never the install folder or `Properties.Settings`. Paths in [[Windows Paths Registry and Protocol Handlers Reference]].

**How do I change the settings format later?** Bump `SchemaVersion` and add a `JsonNode` migration step; a build that sees a newer version opens read-only. More in [[Local Data Storage and Encryption]].

**Is telemetry allowed if I mention it in the privacy policy?** For UK/EU users, telemetry should be opt-in; a privacy-policy mention alone is weak. See [[Logging and Telemetry for Desktop Apps]] (general guidance, not legal advice).

**When does my app need admin rights?** Almost never for a utility. Put the rare admin action in a signed helper started with `Verb = "runas"`, and treat error 1223 as "user cancelled". See [[IPC and Background Workers]].

**Are `myapp://` links safe to act on?** Only after whitelisting the action and validating every value; any web page can send one. Parsing code in [[Windows Paths Registry and Protocol Handlers Reference]].

**Does hiding the window from screenshots make the secrets safe?** No. `WDA_EXCLUDEFROMCAPTURE` is a courtesy against accidental screen sharing, not a security boundary.

## Unverified / changes fast

- Windows App SDK MSBuild property names (`WindowsPackageType`, `WindowsAppSDKSelfContained`) and whether Velopack can bootstrap the Windows App SDK runtime.
- `AppNotificationManager.IsSupported()`, `AppNotificationSetting` member names, `Tag`/`Group` length limits, and the `n.Id == 0` heuristic.
- The factory method for `ApplicationData` in unpackaged apps (Windows App SDK 2.0+).
- `ActivationRegistrationManager.RegisterFor...Activation` signatures.
- Serilog package versions (Serilog 4.4.0, Sinks.File 7.0.0, Extensions.Hosting 11.0.0) as seen in Nov 2026; check NuGet before pinning.
- `tauri-plugin-notification` Rust 1.90+ requirement and permission names; Tauri store/log default paths.
- Electron AppUserModelID / Start-menu shortcut requirement, `electron-log` paths, `setContentProtection` mapping.
- WPF `DataObject` writing a `MemoryStream` as raw bytes for custom formats; behaviour of third-party clipboard managers.
- RFC 8252 loopback as the universal best practice (provider-specific rules vary).
- Versions to re-check every release: Windows App SDK (2.7.0 on 2026-11-17), Tauri (2.12.7 on 2026-11-18), Electron (45.5.0 on 2026-11-24), .NET (10.0.15 LTS patch on 2026-11-10).

## Key takeaways
- **Toasts:** Windows App SDK `AppNotificationManager` works unpackaged from WPF. Subscribe, then `Register()`, then read activation args. Call `Unregister()` on exit. It does nothing in elevated processes.
- **Settings:** a versioned record plus `JsonNode` migrations, written atomically with `File.Replace` and a backup, debounced, with change events. Read-only when the file is from a newer version.
- **Logging:** a two-stage Serilog bootstrap, size-capped rolling files, a scrubbing enricher, templates only, and one-click diagnostics.
- **Privilege:** the UI is `asInvoker`. Privileged work goes in a whitelisted helper or a tiny service installed under Program Files.
- **Associations, deep links and toast arguments** are all untrusted input. Whitelist them, then route them through single-instance forwarding.
- **Apps that copy secrets:** exclude copied secrets from clipboard history and cloud sync, clear only your own clipboard item, and offer capture exclusion with a clear explanation.

## Feature ideas to reuse
- A "Copy diagnostics" button that bundles version, OS build, DPI, theme, install type, scrubbed settings and the last 200 log lines, with a preview before copying.
- Notification categories with per-category toggles, plus "Don't notify while gaming" on by default.
- Settings export/import that runs through the migration pipeline, so old exports always import.
- A `settings.json` "safe mode": launch with `--reset-settings` to start on defaults while keeping the old file as `.bak`.
- An "Open settings folder" / "Open log folder" pair in About, which saves hours of support.
- Toast "Undo" for automatic actions (profile auto-applied, then Undo).
- A clipboard auto-clear countdown in the tray tooltip for an authenticator or any app that copies secrets.
- A deep-link "test page" on your website that tries `myapp://` links, for support.
- A session-only "Verbose logging" switch that resets on restart.
- A progress toast for long exports that updates in place (`UpdateAsync`) and turns into "Done. Open folder".

## Real-world references
- [[Reference Repos - Security and Password Apps]] — KeePassXC and Bitwarden clipboard clearing and history opt-out in practice.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and EarTrumpet for toasts, settings files and file associations.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — clipboard and local-data leaks in shipped products.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] and [[Secure Coding Quick Checks by Stack]] — Build Kit recipes for clipboard, UAC and input validation.
- [[Template - WPF Tray Utility]] — the Build Kit tray template that already wires toasts and settings.
- App notifications (Windows App SDK): https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/notifications/app-notifications/app-notifications-quickstart
- Clipboard formats (including the history and cloud opt-out formats): https://learn.microsoft.com/en-us/windows/win32/dataxchg/clipboard-formats

## Sources
All checked 2026-11 unless noted.
- https://learn.microsoft.com/en-us/windows/apps/develop/notifications/app-notifications/app-notifications-dotnet?pivots=wpf — Windows App SDK toasts from unpackaged WPF; subscribe-then-register order.
- https://learn.microsoft.com/en-us/windows/apps/develop/notifications/app-notifications/app-notifications-quickstart — packaged manifest entries, `----AppNotificationActivated:`, elevated-process limitation.
- https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/winrt/microsoft.windows.appnotifications.appnotificationmanager.register — `Register(displayName, iconUri)` overload (1.2+).
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.0 GA 2026-04-29, SemVer, 2.7.0 on 2026-11-17, servicing dates.
- https://learn.microsoft.com/en-us/windows/apps/whats-new/whats-new-for-developers — 2.0 adds `ApplicationData` for unpackaged apps and TitleBar drag regions.
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/archive/windows/notificationsoverview — old toolkit archived.
- https://www.nuget.org/packages/Microsoft.Toolkit.Uwp.Notifications — last release 7.1.3 (Nov 2022).
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/applifecycle/applifecycle-single-instance — activation kinds, `GetActivatedEventArgs`.
- https://v2.tauri.app/plugin/notification/ — installed-app requirement on Windows.
- https://v2.tauri.app/plugin/store/ — store API, 100 ms auto-save debounce, `store:default`.
- https://v2.tauri.app/plugin/logging/ — log folder, size and rotation options.
- https://v2.tauri.app/plugin/single-instance/ · https://v2.tauri.app/plugin/deep-linking/ — deep links arrive in a new process on Windows.
- https://v2.tauri.app/release/ — tauri 2.12.7 (2026-11-18).
- https://releases.electronjs.org/ — Electron 45.5.0 (2026-11-24).
- https://github.com/serilog/serilog-sinks-file — default 1 GB / 31 files, `rollOnFileSizeLimit`, `shared`.
- https://github.com/serilog/serilog-extensions-hosting — two-stage bootstrap, `CloseAndFlushAsync`.
- https://github.com/serilog/serilog-aspnetcore — bootstrap logger pattern.
- https://www.nuget.org/packages/Serilog — 4.4.0.
- https://learn.microsoft.com/en-us/dotnet/core/extensions/windows-service — `AddWindowsService`, `sc.exe create`/`failure`, publish settings.
- https://learn.microsoft.com/en-us/dotnet/standard/security/how-to-use-data-protection — DPAPI `ProtectedData`.
- https://learn.microsoft.com/en-us/windows/win32/dataxchg/clipboard-formats — the three clipboard-history/cloud formats.
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity — `WDA_EXCLUDEFROMCAPTURE` 0x11, Win10 2004+, not a security boundary.
- https://learn.microsoft.com/en-us/dotnet/api/system.io.pipes.pipeoptions — `CurrentUserOnly` elevation check.
- https://docs.velopack.io/reference/cs/Velopack/VelopackApp — install/uninstall hooks.
- https://docs.sentry.io/platforms/dotnet/configuration/filtering/ — `SetBeforeSend` scrubbing.
- https://www.rfc-editor.org/rfc/rfc8252 — OAuth for native apps (loopback, schemes); not re-fetched 2026-11.
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14 (10.0.15 on 2026-11-10), .NET 11 STS 2026-11-10, .NET 8/9 end 2026-11-10.

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — visual quality bar for desktop apps
- [[Logging and Telemetry for Desktop Apps]] — EventId schema, session and crash correlation, diagnostics bundle, opt-in telemetry queue, OpenTelemetry on the client.
- [[Tray Startup Single Instance and Hotkeys]] — tray, startup, single instance, hotkeys, quiet mode.
- [[IPC and Background Workers]] · [[Local Data Storage and Encryption]] · [[MVVM and Dependency Injection]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Accessibility for Desktop Apps]] · [[macOS and Linux Packaging Basics]] · [[Cross-Platform Desktop Frameworks Compared]]
- [[Desktop Testing Crash Reporting and CI]] · [[Bug Triage Repro and Crash Dumps]] · [[Observability Logs Metrics Traces and Uptime]]
- [[Analytics and Metrics for a Paid Desktop App]] · [[GDPR and Data Protection for Small Apps]] · [[Configuration and Feature Flags]]
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Secure Auto-Update and Supply-Chain Safety]]
