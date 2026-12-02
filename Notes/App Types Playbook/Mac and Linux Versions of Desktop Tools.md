---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, macos, linux, cross-platform, tray]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Port a Windows tray utility to macOS and Linux: framework choice (Avalonia for C#, Tauri for web UI), menu-bar and StatusNotifierItem tray icons, global hotkeys (Carbon, X11, Wayland portal limits), autostart (LaunchAgents/SMAppService, XDG autostart, Flatpak background portal), Windows-to-Mac/Linux API map (registry, DPAPI, pipes, toasts, display colour), and packaging per OS, with C# code for a cross-platform tray app and autostart helper."
use-when: ["making a Mac or Linux version of a Windows tray tool", "adding a menu-bar icon, global hotkey or start-at-login on macOS or Linux", "mapping Windows APIs (registry, DPAPI, named pipes) to Mac/Linux equivalents", "deciding which features can't be ported (vendor GPU controls, shell menus)", "packaging a desktop tool for macOS and Linux"]
stack: [csharp, dotnet, avalonia, tauri, rust, macos, linux]
level: intermediate
---

# Mac and Linux Versions of Desktop Tools

> [!summary] TL;DR
> - **Port the engine, rebuild the shell.** Keep the core library OS-neutral behind interfaces (`ITray`, `IHotkeys`, `IAutostart`, `ISecretStore`, `IKeepAwake`), then add Mac/Linux implementations. C# devs: **Avalonia** (same XAML style, tray built in). Web UI: **Tauri 2** (tray, global-shortcut, autostart plugins). See [[Cross-Platform Desktop Frameworks Compared]].
> - **Tray:** macOS menu bar (`NSStatusItem`; hide the Dock icon with `LSUIElement`). Linux **StatusNotifierItem/AppIndicator** over D-Bus; **GNOME shows no tray icons without the AppIndicator extension**, so always also have a normal window or a CLI.
> - **Global hotkeys:** macOS Carbon `RegisterEventHotKey` works without extra permission; event taps need Accessibility/Input Monitoring. Linux X11 `XGrabKey` works; **Wayland blocks global grabs** — use the XDG **GlobalShortcuts portal** where supported, or let users bind a desktop shortcut to `yourapp --toggle`.
> - **Autostart:** macOS `SMAppService` (13+) or a LaunchAgent plist; Linux `~/.config/autostart/*.desktop` (or a systemd user unit); Flatpak apps use the **Background portal**.
> - **Some features don't port:** Wayland blocks global key grabs and screen reading without portals; vendor GPU controls (display colour, overclocking) have no macOS API and work on Linux only in some sessions. Explorer context menus and Windows Services have different equivalents (Finder extensions, launchd/systemd).

## Use this note when
- You have a Windows tool (tray utility, overlay, clipboard tool, CLI) and want Mac or Linux users.
- Wrong note? Packaging, signing and notarisation in depth: [[macOS and Linux Packaging Basics]]. Framework comparison: [[Cross-Platform Desktop Frameworks Compared]]. Windows tray plumbing: [[Tray Utilities and Background Helpers Build Guide]] and [[Tray Startup Single Instance and Hotkeys]]. Phone versions: [[Cross-platform Companion Apps]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Your Windows app is... | Port it with | Notes |
|---|---|---|
| WPF/WinForms tray tool, C# engine | **Avalonia 12** + same engine | Rewrite views; ViewModels mostly carry over ([[MVVM and Dependency Injection]]) |
| WinUI 3 app | Avalonia or Uno Platform | WinUI itself is Windows-only |
| Electron/Tauri app | Same framework, per-OS shims | Tauri plugins cover tray, shortcuts, autostart, notifications |
| CLI tool | `dotnet publish -r osx-arm64` / `linux-x64` | Easiest win: ship CLI first ([[CLI Tools Build Guide]]) |
| Uses vendor GPU APIs (NVAPI/ADL) | Mac: **drop feature**; Linux: X11/NVIDIA only | Be honest on the store page |
| Explorer shell extension | Finder Sync / Quick Actions (Swift); Nautilus/Dolphin scripts | Separate small native projects |
| Windows Service | launchd daemon / systemd system unit | Different install and security model |

Start with **Linux X11 + KDE** and **macOS on Apple Silicon** for testing; then GNOME Wayland (the most restrictive).

---

## Windows → macOS → Linux API map

| Need | Windows | macOS | Linux |
|---|---|---|---|
| Tray / menu bar | `NotifyIcon`, `Shell_NotifyIcon` | `NSStatusItem` (SwiftUI `MenuBarExtra` 13+) | StatusNotifierItem (D-Bus), libayatana-appindicator; XEmbed legacy |
| Hide from taskbar/Dock | No taskbar button | `LSUIElement = true` in Info.plist | No window = no task entry |
| Global hotkey | `RegisterHotKey` | Carbon `RegisterEventHotKey`; `CGEventTap` (permission) | X11 `XGrabKey`; Wayland **GlobalShortcuts portal** |
| Start at login | HKCU `Run` / `StartupTask` | `SMAppService.mainApp` / LaunchAgent plist | XDG autostart `.desktop`; systemd `--user`; Flatpak Background portal |
| Settings storage | `%APPDATA%` / registry | `~/Library/Application Support/<id>/` (plist or JSON) | `$XDG_CONFIG_HOME` (`~/.config/<app>/`) |
| Cache/logs | `%LOCALAPPDATA%` | `~/Library/Caches/<id>`, `~/Library/Logs/<id>` | `$XDG_CACHE_HOME`, `$XDG_STATE_HOME` |
| Secrets | DPAPI / Credential Manager | **Keychain** | **Secret Service** (libsecret: GNOME Keyring, KWallet) |
| IPC / single instance | Named pipes | Unix domain socket | Unix domain socket in `$XDG_RUNTIME_DIR` |
| Notifications | Toasts (`AppNotificationManager`) | `UNUserNotificationCenter` (signed bundle) | `org.freedesktop.Notifications` (`notify-send`) |
| Clipboard | Win32 clipboard | `NSPasteboard` | X11 selections / Wayland `wl-clipboard` (focus rules) |
| Background service | Windows Service | launchd daemon/agent | systemd unit |
| Open URL/file | `ShellExecute` | `open` | `xdg-open` |
| Screen capture | WGC | ScreenCaptureKit (permission) | PipeWire via ScreenCast portal (Wayland) |
| Display colour | NVAPI/ADL/IGCL, gamma ramps | Gamma tables only (`CGSetDisplayTransferByTable`), no saturation API | NVIDIA X11 `DigitalVibrance`; AMD CTM via DRM; gamma via X11/compositor |

.NET note: `NamedPipeServerStream` works on macOS/Linux by using a Unix domain socket under the hood, so a simple pipe-based single-instance check can stay cross-platform (pipe ACL APIs are Windows-only).

---

## Folder layout

Not run — check before use.
```text
StayAwake/
  src/StayAwake.Core/                # engine, settings, interfaces below (net10.0, no OS refs)
  src/StayAwake.Platform.Windows/    # RegisterHotKey, Run key, DPAPI, SetThreadExecutionState
  src/StayAwake.Platform.Mac/        # LaunchAgent, Keychain via `security`, Carbon hotkey (interop), caffeinate
  src/StayAwake.Platform.Linux/      # XDG autostart, libsecret via `secret-tool`, X11 hotkey, systemd-inhibit
  src/StayAwake.Desktop/             # Avalonia app: tray, settings window
  packaging/mac/Info.plist  packaging/linux/stayawake.desktop  packaging/linux/flatpak/
```

Not run — check before use.
```csharp
// StayAwake.Core/Platform.cs
public interface IAutostart { bool IsEnabled { get; } void Enable(string exePath); void Disable(); }
public interface ISecretStore { void Set(string key, string value); string? Get(string key); void Delete(string key); }
public interface IGlobalHotkeys : IDisposable { bool TryRegister(string id, string gesture, Action onPressed); }
public interface IKeepAwake : IDisposable { bool IsSupported { get; } string? WhyNot { get; } bool Active { get; } void Start(bool keepDisplayOn); void Stop(); }
```
Every feature checks `IsSupported` and the UI shows `WhyNot` ("Needs systemd-logind on this Linux system") instead of a broken toggle.

---

## Minimal working example 1: cross-platform tray app (Avalonia)

Not run — check before use.
```xml
<!-- App.axaml -->
<Application xmlns="https://github.com/avaloniaui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             x:Class="StayAwake.Desktop.App"
             RequestedThemeVariant="Default">
  <TrayIcon.Icons>
    <TrayIcons>
      <TrayIcon Icon="/Assets/tray.png" ToolTipText="StayAwake">
        <TrayIcon.Menu>
          <NativeMenu>
            <NativeMenuItem Header="Keep awake for 1 hour" Click="OnOneHour" />
            <NativeMenuItem Header="Allow sleep" Click="OnAllowSleep" />
            <NativeMenuItemSeparator />
            <NativeMenuItem Header="Settings…" Click="OnSettings" />
            <NativeMenuItem Header="Quit" Click="OnQuit" />
          </NativeMenu>
        </TrayIcon.Menu>
      </TrayIcon>
    </TrayIcons>
  </TrayIcon.Icons>
</Application>
```

Not run — check before use.
```csharp
// App.axaml.cs
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;

namespace StayAwake.Desktop;

public partial class App : Application
{
    public override void Initialize() => AvaloniaXamlLoader.Load(this);

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            desktop.ShutdownMode = ShutdownMode.OnExplicitShutdown;   // tray app: closing windows doesn't quit
            if (!TrayIconLikelyVisible())
                new SettingsWindow().Show();                          // GNOME without AppIndicator: show a window
        }
        base.OnFrameworkInitializationCompleted();
    }

    private static bool TrayIconLikelyVisible()
    {
        if (!OperatingSystem.IsLinux()) return true;
        var desktopName = Environment.GetEnvironmentVariable("XDG_CURRENT_DESKTOP") ?? "";
        return !desktopName.Contains("GNOME", StringComparison.OrdinalIgnoreCase); // crude; offer a setting too
    }

    private void OnOneHour(object? s, EventArgs e) { /* engine.KeepAwakeFor(TimeSpan.FromHours(1)) */ }
    private void OnAllowSleep(object? s, EventArgs e) { /* engine.Stop() */ }
    private void OnSettings(object? s, EventArgs e) => new SettingsWindow().Show();
    private void OnQuit(object? s, EventArgs e) =>
        (ApplicationLifetime as IClassicDesktopStyleApplicationLifetime)?.Shutdown();
}

public class SettingsWindow : Window { public SettingsWindow() { Title = "StayAwake"; Width = 420; Height = 300; } }
```

Not run — check before use.
```csharp
// Program.cs
using Avalonia;

namespace StayAwake.Desktop;

internal static class Program
{
    [STAThread]
    public static void Main(string[] args) =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .With(new MacOSPlatformOptions { ShowInDock = false })   // menu-bar only on macOS (option name unverified)
            .StartWithClassicDesktopLifetime(args);
}
```
On macOS also set `LSUIElement` to `true` in the bundle's `Info.plist` so no Dock icon flashes at launch. Use a monochrome **template** image for the menu bar so it adapts to light/dark (Avalonia support for template icons **unverified**).

## Minimal working example 2: start at login per OS (C#)

Not run — check before use.
```csharp
using System.Runtime.Versioning;

public static class Autostart
{
    const string AppId = "com.example.stayawake";
    const string AppName = "StayAwake";

    public static void Enable(string exePath)
    {
        if (OperatingSystem.IsWindows()) EnableWindows(exePath);
        else if (OperatingSystem.IsMacOS()) EnableMac(exePath);
        else if (OperatingSystem.IsLinux()) EnableLinux(exePath);
    }

    [SupportedOSPlatform("windows")]
    static void EnableWindows(string exe)
    {
        using var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", writable: true)!;
        key.SetValue(AppName, $"\"{exe}\" --tray");
    }

    static void EnableMac(string exe)
    {
        // LaunchAgent. For a signed .app on macOS 13+, SMAppService.mainApp.register() (Swift) is the modern route
        // and shows your app by name in Login Items; plists show as a generic background item.
        var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Library", "LaunchAgents");
        Directory.CreateDirectory(dir);
        File.WriteAllText(Path.Combine(dir, $"{AppId}.plist"), $"""
            <?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
            <plist version="1.0">
            <dict>
              <key>Label</key><string>{AppId}</string>
              <key>ProgramArguments</key><array><string>{System.Security.SecurityElement.Escape(exe)}</string><string>--tray</string></array>
              <key>RunAtLoad</key><true/>
              <key>ProcessType</key><string>Interactive</string>
            </dict>
            </plist>
            """);
    }

    static void EnableLinux(string exe)
    {
        if (Environment.GetEnvironmentVariable("FLATPAK_ID") is not null)
            throw new NotSupportedException("Inside Flatpak, request autostart via the Background portal instead.");

        var configHome = Environment.GetEnvironmentVariable("XDG_CONFIG_HOME")
                         ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".config");
        var dir = Path.Combine(configHome, "autostart");
        Directory.CreateDirectory(dir);
        File.WriteAllText(Path.Combine(dir, $"{AppId}.desktop"), $"""
            [Desktop Entry]
            Type=Application
            Name={AppName}
            Exec="{exe}" --tray
            Icon=stayawake
            X-GNOME-Autostart-enabled=true
            NoDisplay=false
            """);
    }

    public static void Disable()
    {
        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        if (OperatingSystem.IsWindows())
            Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true)?.DeleteValue(AppName, false);
        else if (OperatingSystem.IsMacOS())
            File.Delete(Path.Combine(home, "Library", "LaunchAgents", $"{AppId}.plist"));
        else
            File.Delete(Path.Combine(Environment.GetEnvironmentVariable("XDG_CONFIG_HOME") ?? Path.Combine(home, ".config"),
                "autostart", $"{AppId}.desktop"));
    }
}
```
In an AppImage, use the `$APPIMAGE` env var as `exePath` (the mounted path changes every run).

## Minimal working example 3: secrets via OS tools (simple, no native bindings)

Not run — check before use.
```csharp
using System.Diagnostics;

public sealed class CliSecretStore : ISecretStore
{
    const string Service = "com.example.stayawake";

    public void Set(string key, string value)
    {
        if (OperatingSystem.IsMacOS())
            Run("security", ["add-generic-password", "-U", "-s", Service, "-a", key, "-w", value]); // value visible in ps briefly: see note
        else if (OperatingSystem.IsLinux())
            Run("secret-tool", ["store", "--label", $"StayAwake {key}", "service", Service, "account", key], stdin: value);
    }

    public string? Get(string key) =>
        OperatingSystem.IsMacOS() ? Run("security", ["find-generic-password", "-s", Service, "-a", key, "-w"])?.TrimEnd('\n')
        : OperatingSystem.IsLinux() ? Run("secret-tool", ["lookup", "service", Service, "account", key])
        : null;

    public void Delete(string key)
    {
        if (OperatingSystem.IsMacOS()) Run("security", ["delete-generic-password", "-s", Service, "-a", key]);
        else if (OperatingSystem.IsLinux()) Run("secret-tool", ["clear", "service", Service, "account", key]);
    }

    static string? Run(string file, string[] args, string? stdin = null)
    {
        var psi = new ProcessStartInfo(file) { RedirectStandardOutput = true, RedirectStandardInput = stdin is not null, UseShellExecute = false };
        foreach (var a in args) psi.ArgumentList.Add(a);
        using var p = Process.Start(psi)!;
        if (stdin is not null) { p.StandardInput.Write(stdin); p.StandardInput.Close(); }
        var output = p.StandardOutput.ReadToEnd();
        p.WaitForExit();
        return p.ExitCode == 0 ? output : null;
    }
}
```
For anything sensitive (licence keys, API tokens, 2FA secrets), use native bindings (Security framework, libsecret D-Bus) instead of CLIs: on macOS `security ... -w value` exposes the value in the process list for a moment. `Microsoft.Identity.Client.Extensions.Msal`'s cache helper wraps Keychain and libsecret and is another option (**unverified** for non-MSAL use). See [[Local Data Storage and Encryption]].

---

## Global hotkeys in practice
- **macOS:** Carbon `RegisterEventHotKey` (via interop or a library) needs no permission and is what most menu-bar apps use. Anything that reads all key events (`CGEventTap`, libuiohook/**SharpHook**) needs **Accessibility** or **Input Monitoring** permission; show a guide screen that opens System Settings.
- **Linux X11:** `XGrabKey` on the root window; works on KDE/GNOME X11 sessions and under XWayland only for XWayland windows.
- **Linux Wayland:** no global key grabs by design. The **`org.freedesktop.portal.GlobalShortcuts`** portal lets apps request shortcuts that the user approves (KDE Plasma supports it; GNOME support arrived later, **unverified** version). Fallback that always works: a CLI flag (`stayawake --toggle`) the user binds in their desktop's keyboard settings, delivered to the running instance over your single-instance socket.

## Packaging per OS (summary)

| OS | Format | Must do | Updates |
|---|---|---|---|
| macOS | `.app` in a **DMG** (or `.pkg`) | Developer ID signing, hardened runtime, **notarisation** + stapling (Apple Developer Program, about USD 99/year) | Velopack, Sparkle, Tauri updater |
| Linux | **AppImage** (portable) | Executable bit, `.desktop` + icon inside | AppImageUpdate / Velopack |
| Linux | **Flatpak** on Flathub | Manifest, sandbox permissions, portals for tray/autostart/files | Flathub handles it |
| Linux | `.deb` / `.rpm` | Dependencies, `.desktop` in `/usr/share/applications` | Your own apt/yum repo or none |
| Linux | Snap | Confinement interfaces | Snap Store |

Full steps (codesign flags, notarytool, Flatpak manifests): [[macOS and Linux Packaging Basics]]. Builds need a Mac for signing/notarising; GitHub Actions `macos-latest` runners work ([[Git and GitHub Workflow for a Solo Dev]]).

Not run — check before use.
```bash
# Publish Avalonia app for each target (folder output; bundle afterwards)
dotnet publish src/StayAwake.Desktop -c Release -r osx-arm64 --self-contained -o out/osx-arm64
dotnet publish src/StayAwake.Desktop -c Release -r osx-x64   --self-contained -o out/osx-x64
dotnet publish src/StayAwake.Desktop -c Release -r linux-x64 --self-contained -o out/linux-x64
```

---

## Feature ideas for this type
1. **Menu-bar quick toggles** with a popover (Bartender/Stats-style menu-bar apps on macOS).
2. **"Works on Wayland" honesty panel** showing which features are available in the current session.
3. **CLI + desktop shortcut binding helper** that writes the KDE/GNOME shortcut for the user (with confirmation).
4. **Per-OS appearance**: SF Symbols-style template icons on macOS, symbolic icons on GNOME.
5. **Settings sync** across Windows/Mac/Linux via a JSON export or your backend ([[Offline-first and Sync]]).
6. **Linux-first niches** the Windows tools don't serve, such as a PipeWire-aware audio switcher or a Wayland-friendly clipboard history.
7. **macOS Shortcuts / Raycast actions** for your commands ([[Raycast and PowerToys Command Palette Extensions]]).
8. **Flatpak-friendly file access** through the file-chooser portal, no broad filesystem permission.
9. **Tray-less mode** on GNOME: a small always-available window or a GNOME extension later.
10. **One licence, three OSes** (Sublime Text / Beyond Compare model) ([[Licensing and Anti-Piracy]]).

## Good existing examples to study
- **Avalonia samples** (tray), **Tauri plugin examples** (tray, global-shortcut, autostart).
- **Syncthing / KeePassXC** (Qt, three OSes, tray, autostart, secret storage).
- **Stats** (macOS menu-bar monitor), **CopyQ** (clipboard on all three, Wayland caveats), **Flameshot** (screenshots on all three, Wayland portal caveats).

## Worked example
**Build a small real one end to end: port the StayAwake tray utility to macOS and Linux.** The Windows version (in [[Tray Utilities and Background Helpers Build Guide]]) calls `SetThreadExecutionState`. Here the engine gets the `IKeepAwake` interface from the folder layout above with three implementations, the shell becomes Avalonia, and you ship a notarised DMG plus an AppImage.

1. Add `IKeepAwake` to Core; move the Windows code into `Platform.Windows`.
2. macOS: hold a child `caffeinate -d -i -w <pid>` process (built into macOS; `-w` makes it exit if your app dies).
3. Linux: hold `systemd-inhibit` for sleep/idle; on desktops without systemd-logind, fall back to `xdg-screensaver suspend <window id>` (X11 only) and report `WhyNot`.
4. Avalonia tray with **Keep awake** (checkable), **Start at login** (using the `Autostart` helper above) and **Quit**.
5. Publish per RID, bundle `.app`, sign + notarise, make a DMG; build an AppImage for Linux.
6. Test matrix: macOS Apple Silicon, KDE X11, GNOME Wayland (with and without the AppIndicator extension).

Not run — check before use.
```csharp
// StayAwake.Core/IKeepAwake.cs  (expanded form of the one-liner in Platform.cs)
public interface IKeepAwake : IDisposable
{
    bool IsSupported { get; }
    string? WhyNot { get; }
    bool Active { get; }
    void Start(bool keepDisplayOn);
    void Stop();
}
```

Not run — check before use.
```csharp
// Platform.Mac/MacKeepAwake.cs
using System.Diagnostics;

public sealed class MacKeepAwake : IKeepAwake
{
    Process? _p;
    public bool IsSupported => File.Exists("/usr/bin/caffeinate");
    public string? WhyNot => IsSupported ? null : "caffeinate not found";
    public bool Active => _p is { HasExited: false };

    public void Start(bool keepDisplayOn)
    {
        Stop();
        var psi = new ProcessStartInfo("/usr/bin/caffeinate") { UseShellExecute = false };
        psi.ArgumentList.Add(keepDisplayOn ? "-di" : "-i");      // -d display, -i idle sleep
        psi.ArgumentList.Add("-w"); psi.ArgumentList.Add(Environment.ProcessId.ToString());
        _p = Process.Start(psi);
    }

    public void Stop() { if (Active) { _p!.Kill(); _p.WaitForExit(2000); } _p?.Dispose(); _p = null; }
    public void Dispose() => Stop();
}
```

Not run — check before use.
```csharp
// Platform.Linux/LinuxKeepAwake.cs
using System.Diagnostics;

public sealed class LinuxKeepAwake : IKeepAwake
{
    Process? _p;
    static readonly string? Inhibit = new[] { "/usr/bin/systemd-inhibit", "/bin/systemd-inhibit" }.FirstOrDefault(File.Exists);
    public bool IsSupported => Inhibit is not null;
    public string? WhyNot => IsSupported ? null : "Needs systemd-logind (systemd-inhibit). Not available on this system.";
    public bool Active => _p is { HasExited: false };

    public void Start(bool keepDisplayOn)
    {
        Stop();
        var psi = new ProcessStartInfo(Inhibit!) { UseShellExecute = false };
        psi.ArgumentList.Add($"--what={(keepDisplayOn ? "idle:sleep" : "sleep")}");
        psi.ArgumentList.Add("--who=StayAwake");
        psi.ArgumentList.Add("--why=User asked to keep the PC awake");
        psi.ArgumentList.Add("--mode=block");
        psi.ArgumentList.Add("sleep"); psi.ArgumentList.Add("infinity");   // hold the lock until killed
        _p = Process.Start(psi);
    }

    public void Stop() { if (Active) { _p!.Kill(entireProcessTree: true); _p.WaitForExit(2000); } _p?.Dispose(); _p = null; }
    public void Dispose() => Stop();
}
```
On GNOME and KDE, an `idle` inhibitor through logind stops automatic suspend; whether it also stops the screen blanking depends on the desktop (**unverified**). The more reliable display route is the D-Bus `org.freedesktop.ScreenSaver.Inhibit` call (Tmds.DBus package), which is a good v1.1. If the app crashes, the child holds the lock: register `AppDomain.CurrentDomain.ProcessExit` to call `Stop`, and on Linux consider `prctl(PR_SET_PDEATHSIG)` via a tiny wrapper (**unverified** from .NET).

Not run — check before use.
```csharp
// Desktop/App.axaml.cs - pick the implementation and wire the tray item
IKeepAwake keep = OperatingSystem.IsMacOS() ? new MacKeepAwake()
                : OperatingSystem.IsLinux() ? new LinuxKeepAwake()
                : new WindowsKeepAwake();

var item = new NativeMenuItem("Keep awake") { ToggleType = NativeMenuItemToggleType.CheckBox, IsEnabled = keep.IsSupported };
if (!keep.IsSupported) item.Header = $"Keep awake (unavailable: {keep.WhyNot})";
item.Click += (_, _) => { if (keep.Active) keep.Stop(); else keep.Start(keepDisplayOn: true); item.IsChecked = keep.Active; };
```

Packaging (run on a Mac for the macOS part):

Not run — check before use.
```bash
dotnet publish src/StayAwake.Desktop -c Release -r osx-arm64 --self-contained -p:UseAppHost=true -o out/osx-arm64
# Make StayAwake.app/Contents/{MacOS,Resources,Info.plist}; Info.plist has CFBundleIdentifier and LSUIElement=true
codesign --force --deep --options runtime --timestamp --sign "Developer ID Application: YOUR NAME (TEAMID)" StayAwake.app
hdiutil create -volname StayAwake -srcfolder StayAwake.app -ov -format UDZO StayAwake.dmg
xcrun notarytool submit StayAwake.dmg --keychain-profile "notary" --wait
xcrun stapler staple StayAwake.dmg

# Linux AppImage
dotnet publish src/StayAwake.Desktop -c Release -r linux-x64 --self-contained -o AppDir/usr/bin
# AppDir needs AppRun, stayawake.desktop and stayawake.png at its root
./appimagetool-x86_64.AppImage AppDir StayAwake-x86_64.AppImage
```
`--deep` signing is discouraged for complex bundles; sign nested binaries inside-out if notarisation complains (details in [[macOS and Linux Packaging Basics]]). The notary keychain profile is created once with `xcrun notarytool store-credentials`, so no Apple password lives in scripts.

## What great looks like (acceptance bar)
| Area | macOS | Linux |
|---|---|---|
| Feels native | Menu-bar template icon (monochrome PDF/SVG), Settings window on Cmd+, , standard Edit menu so Cmd+C/V work in text fields, SF-style symbols | Symbolic icons that recolour with the theme, follows light/dark (`org.freedesktop.appearance.color-scheme` portal), libadwaita-like spacing on GNOME and Breeze look on KDE |
| Hardware | Universal or separate arm64 + x64 builds; Apple Silicon first | x64 and arm64 (Raspberry Pi / ARM laptops) builds where cheap |
| Trust | Developer ID signed, hardened runtime, notarised and stapled; no Gatekeeper warning on first open | Flathub-verified app ID (reverse DNS you control), AppStream metadata, minimal sandbox permissions |
| Permissions | Asks for Accessibility / Screen Recording / Input Monitoring only when a feature needs it, with a guide screen and "Open System Settings" button | Uses portals (file chooser, screenshot, global shortcuts, background) instead of broad `--filesystem=home` |
| Start at login | `SMAppService.mainApp` toggle that reflects System Settings > Login Items | XDG autostart or Background portal; toggle reflects reality |
| Updates | Sparkle (EdDSA-signed appcast) or Velopack; App Store builds update via the store | Flathub/Snap update automatically; AppImage offers AppImageUpdate or a "new version" notice |
| Honesty | Feature matrix shows what is Windows-only | "Works on Wayland" panel shows available features in this session |
| Support | Logs in `~/Library/Logs/<App>`; crash reports opt-in | Logs in `$XDG_STATE_HOME/<app>` or the journal; `--verbose` flag |

## What the best cross-platform desktop tools do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| One licence for every OS | Sublime Text, Beyond Compare, JetBrains | Users switch machines; licences should follow them |
| Native shell, shared core | 1Password (Rust core, native UIs), Syncthing (Go core, multiple UIs) | The best ports rebuild UI, not logic |
| Consistent settings sync across OSes | VS Code Settings Sync, Obsidian Sync | Cross-OS users expect identical setup |
| First-class Linux packaging | Signal, Obsidian, Discord (Flatpak/deb/AppImage) | Linux users trust Flathub and distro repos |
| Platform-specific delights | Raycast (macOS-first polish), KDE Connect (Linux-first) | A port that feels native earns reviews |
| Graceful degradation | Flameshot and CopyQ explaining Wayland limits | Honest messaging beats silent breakage |

## macOS: notarise and staple from CI
Not run — check before use.
```bash
# Requires: Developer ID Application certificate in the keychain, an App Store Connect API key for notarytool
APP="dist/StayAwake.app"
codesign --force --deep --options runtime --timestamp \
  --entitlements entitlements.plist --sign "Developer ID Application: Example Ltd (TEAMID1234)" "$APP"
ditto -c -k --keepParent "$APP" StayAwake.zip
xcrun notarytool submit StayAwake.zip --key AuthKey.p8 --key-id "$ASC_KEY_ID" --issuer "$ASC_ISSUER_ID" --wait
xcrun stapler staple "$APP"
spctl --assess --type execute --verbose "$APP"     # should say "accepted, source=Notarized Developer ID"
# Then build the DMG (create-dmg or hdiutil), sign and notarise the DMG too.
```
`--deep` is discouraged by Apple for complex bundles (sign nested code inside-out instead, from memory); for .NET apps sign every `.dylib` and the main executable explicitly. .NET apps under hardened runtime usually need `com.apple.security.cs.allow-jit` (and sometimes `allow-unsigned-executable-memory`) entitlements (**unverified** for current .NET; test). Details: [[macOS and Linux Packaging Basics]].

## macOS: Info.plist essentials for a menu-bar tool
```xml
<key>CFBundleIdentifier</key><string>com.example.stayawake</string>
<key>CFBundleShortVersionString</key><string>1.4.0</string>
<key>CFBundleVersion</key><string>140</string>
<key>LSUIElement</key><true/>                        <!-- no Dock icon, menu bar only -->
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHumanReadableCopyright</key><string>© 2026 Example Ltd</string>
<key>NSAppleEventsUsageDescription</key><string>Used to pause media apps when you lock the screen.</string> <!-- only if you send Apple Events -->
```
Every privacy-sensitive API needs its usage-description string or macOS terminates the app when the API is first used.

## Second worked example: shipping the Linux version on Flathub (desktop tool distribution)
A different job from writing code: getting a cross-platform .NET (Avalonia) or Tauri tool into the main Linux store with correct metadata and a tight sandbox. Flathub requires an app ID you control (`io.github.you.StayAwake` for GitHub-hosted projects), AppStream metadata, a desktop file and icons.

Not run — check before use.
```yaml
# io.github.you.StayAwake.yml  (flatpak-builder manifest)
app-id: io.github.you.StayAwake
runtime: org.freedesktop.Platform
runtime-version: "24.08"
sdk: org.freedesktop.Sdk
command: stayawake
finish-args:
  - --share=ipc
  - --socket=wayland
  - --socket=fallback-x11
  - --talk-name=org.kde.StatusNotifierWatcher        # tray icon (SNI)
  - --talk-name=org.freedesktop.ScreenSaver          # inhibit idle (keep awake)
  - --talk-name=org.freedesktop.PowerManagement.Inhibit
modules:
  - name: stayawake
    buildsystem: simple
    sources:
      - type: archive
        url: https://github.com/you/stayawake/releases/download/v1.4.0/stayawake-linux-x64.tar.gz
        sha256: "<sha256>"
        only-arches: [x86_64]
      - type: file
        path: io.github.you.StayAwake.metainfo.xml
      - type: file
        path: io.github.you.StayAwake.desktop
      - type: file
        path: io.github.you.StayAwake.svg
    build-commands:
      - install -Dm755 stayawake -t /app/bin/                     # self-contained .NET / Tauri binary
      - cp -r lib /app/lib/stayawake || true                       # any bundled native libs
      - install -Dm644 io.github.you.StayAwake.metainfo.xml -t /app/share/metainfo/
      - install -Dm644 io.github.you.StayAwake.desktop -t /app/share/applications/
      - install -Dm644 io.github.you.StayAwake.svg /app/share/icons/hicolor/scalable/apps/io.github.you.StayAwake.svg
```
```xml
<!-- io.github.you.StayAwake.metainfo.xml -->
<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>io.github.you.StayAwake</id>
  <name>StayAwake</name>
  <summary>Keep your computer awake while chosen apps run</summary>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>MIT</project_license>
  <developer id="io.github.you"><name>Example Developer</name></developer>
  <description>
    <p>StayAwake stops your computer sleeping while a game, download or presentation runs, then lets it sleep again.</p>
    <ul><li>Per-app rules</li><li>Timer mode</li><li>Works on Wayland and X11</li></ul>
  </description>
  <launchable type="desktop-id">io.github.you.StayAwake.desktop</launchable>
  <url type="homepage">https://github.com/you/stayawake</url>
  <url type="bugtracker">https://github.com/you/stayawake/issues</url>
  <screenshots><screenshot type="default"><image>https://raw.githubusercontent.com/you/stayawake/main/docs/screenshot.png</image><caption>Main window</caption></screenshot></screenshots>
  <content_rating type="oars-1.1"/>
  <releases><release version="1.4.0" date="2026-12-01"><description><p>Per-app rules and a new tray menu.</p></description></release></releases>
</component>
```
```ini
# io.github.you.StayAwake.desktop
[Desktop Entry]
Type=Application
Name=StayAwake
Comment=Keep your computer awake while chosen apps run
Exec=stayawake
Icon=io.github.you.StayAwake
Categories=Utility;
StartupNotify=false
```
Validate with `flatpak run --command=flatpak-builder-lint org.flatpak.Builder manifest io.github.you.StayAwake.yml` and `appstreamcli validate io.github.you.StayAwake.metainfo.xml`, test with `flatpak-builder --user --install --force-clean build-dir io.github.you.StayAwake.yml`, then open a submission PR to `flathub/flathub` (process as remembered, **unverified**). Keep-awake inside Flatpak should use the Inhibit portal (`org.freedesktop.portal.Inhibit`) rather than talking to ScreenSaver directly where possible; Flathub reviewers ask you to justify every `--talk-name` and filesystem permission.

## Common AI mistakes when porting to macOS and Linux
1. **Porting Windows APIs line by line** (registry, named pipes with Windows paths, DPAPI) instead of putting them behind interfaces.
2. **Assuming a tray exists** on GNOME or that Wayland allows global hotkeys and screen reading.
3. **Unsigned or un-notarised macOS builds**, which users cannot open without workarounds.
4. **`--filesystem=home` in Flatpak** "to make it work", which reviewers reject or users distrust.
5. **Hard-coded `~/.config`** instead of `$XDG_CONFIG_HOME` with fallback, or `%APPDATA%` logic on macOS.
6. **Case-insensitive path assumptions** on Linux (and on case-sensitive APFS volumes).
7. **Shipping only x64 for macOS** in an Apple Silicon world.
8. **Colour icons in the macOS menu bar** instead of template images.
9. **Missing usage-description strings**, so macOS kills the app on first permission request.
10. **Promising Windows-only features** (vendor GPU colour controls, Explorer menus) on other OSes.

---

## Pitfalls
- **Assuming a tray exists on Linux** → GNOME users see nothing and think it crashed. Show a window on first run and in GNOME sessions.
- **Wayland global hotkeys "don't work"** → they never will via X11 tricks. Portal or desktop-bound CLI commands.
- **Hardcoded `C:\` paths and `\` separators** → use `Path.Combine` and per-OS folders.
- **Case-sensitive filesystems** on Linux → `Assets/Tray.png` ≠ `assets/tray.png`.
- **Unsigned/un-notarised Mac builds** → "app is damaged" Gatekeeper errors. Notarise every release.
- **LaunchAgent pointing at a translocated path** (app run from Downloads) → autostart breaks. Ask users to move the app to `/Applications` first.
- **AppImage autostart with the temporary mount path** → use `$APPIMAGE`.
- **Porting features that can't work** (vendor GPU controls on macOS, global key grabs on Wayland) → refunds. Hide them and say why on the store page.
- **Testing only on X11** → Wayland users report broken capture, clipboard and hotkeys.
- **Flatpak sandbox permissions** must be justified; use portals.
- **Missing AppStream metadata** keeps the app out of software centres or shows it badly.
- **Hardened runtime and .NET JIT** need the right entitlements; test the notarised build, not the debug build.
- **Usage-description keys** are mandatory for privacy-sensitive APIs on macOS.

## Checklist
- [ ] Engine has no Windows-only references; platform services behind interfaces
- [ ] Every feature reports `IsSupported` + reason per OS/session
- [ ] Tray tested on macOS, KDE, GNOME (with and without AppIndicator), and a window fallback exists
- [ ] Hotkeys: Carbon on macOS; X11 grab; Wayland portal or CLI binding
- [ ] Autostart on/off works per OS (incl. Flatpak portal, AppImage path)
- [ ] Secrets in Keychain/Secret Service, not plain files
- [ ] Signed + notarised Mac build; AppImage and/or Flatpak for Linux
- [ ] Store page lists per-OS feature differences
- [ ] macOS: signed inside-out, notarised, stapled; `spctl --assess` passes on a clean Mac
- [ ] macOS: template menu-bar icon; usage-description strings for every permission used
- [ ] Linux: AppStream metainfo and desktop file validate; Flatpak permissions minimal
- [ ] Feature matrix published (what works on each OS and on Wayland)

## Quick reference
| Thing | Value |
|---|---|
| macOS no Dock icon | `LSUIElement = true` (Info.plist) |
| macOS login item (modern) | `SMAppService.mainApp.register()` (macOS 13+) |
| macOS LaunchAgent folder | `~/Library/LaunchAgents/` |
| Linux autostart | `~/.config/autostart/<id>.desktop` |
| Linux systemd user unit | `~/.config/systemd/user/<name>.service`, `systemctl --user enable --now` |
| Linux secrets CLI | `secret-tool store/lookup/clear` |
| macOS secrets CLI | `security add-/find-/delete-generic-password` |
| Wayland hotkeys | `org.freedesktop.portal.GlobalShortcuts` |
| Keep awake per OS | `SetThreadExecutionState` / `caffeinate -di -w <pid>` / `systemd-inhibit --what=idle:sleep` |
| Runtime IDs | `osx-arm64`, `osx-x64`, `linux-x64`, `linux-arm64` |

## FAQ
**Avalonia or Tauri for the port?**
Avalonia if the Windows app is C#/XAML (ViewModels and the engine carry over). Tauri if your UI is already web tech or you want very small bundles. See [[Cross-Platform Desktop Frameworks Compared]].

**Do I need a Mac to ship a Mac version?**
Yes for signing, notarising and real testing; a GitHub Actions `macos-latest` runner covers builds and notarisation, but test on real hardware at least once per release.

**What does Apple charge?**
The Apple Developer Program is about USD 99 a year (local-currency prices in the UK, EU and elsewhere vary, **unverified**). It is needed for Developer ID signing and notarisation even outside the Mac App Store.

**Can I sell through the Mac App Store?**
Yes, but App Store apps are sandboxed: global hotkeys via event taps, LaunchAgents and some file access need different APIs or are not allowed. Direct DMG sales avoid that; Apple's commission applies only to App Store sales.

**Which Linux format should I pick first?**
AppImage for a quick portable download; Flatpak on Flathub for discovery and updates (free, reviewed). `.deb` only if users ask.

**Why does my tray icon not appear on Ubuntu?**
Ubuntu ships an AppIndicator extension, but vanilla GNOME has no tray. Always have a window fallback and a CLI.

**Will global hotkeys work on Wayland?**
Only through the GlobalShortcuts portal where the desktop supports it, or a desktop-bound shortcut that runs `yourapp --toggle`.

**Can I use one licence key for all three OSes?**
Yes, and users like it. Keep licence checks in the shared engine ([[Licensing and Anti-Piracy]]).
**Do I need the Mac App Store?**
No. Developer ID + notarisation outside the store is common for utilities, especially ones that need Accessibility permission or synthetic input, which the sandboxed store version may not allow.

**Flatpak, Snap, AppImage or .deb?**
Flathub (Flatpak) for the widest desktop reach and auto-updates; AppImage for a portable download; .deb/.rpm when a distro-native install matters; Snap mainly for Ubuntu-centric audiences.

**How do I update a non-store macOS app?**
Sparkle (the standard for native apps, EdDSA-signed appcast), Velopack for .NET, or the Tauri updater. Always verify signatures before installing an update.

---

## Unverified / changes fast
- Avalonia `MacOSPlatformOptions.ShowInDock` name and template-icon support; Avalonia 12 tray behaviour on GNOME.
- GNOME's GlobalShortcuts portal support version; KDE/GNOME tray defaults in current releases.
- Vendor GPU control support on Linux (NVIDIA X11 only, AMD partial, Wayland mostly none).
- Apple Developer Program price in local currencies; `SpecialFolder` mappings on macOS in current .NET (use explicit paths).
- MSAL cache helper as a general secret store.
- .NET hardened-runtime entitlements; `codesign --deep` guidance; Flathub submission flow and linter command.
- Freedesktop runtime version current on Flathub (24.08 used here; newer branches release yearly).

## Real-world references
- [[Template - Tauri 2 Desktop App]] — the AI Build Kit starter if the port uses web UI.
- [[Template - .NET Solution Conventions]] — how to split Core and Platform projects.
- [[Reference Repos - Windows Desktop Apps]] — cross-platform desktop repos (KeePassXC, Syncthing) to study.
- [[Official Documentation Directory]] — Apple, freedesktop and Avalonia docs entry points.
- Avalonia docs: https://docs.avaloniaui.net/
- Apple notarisation: https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution
- XDG Desktop Portal docs: https://flatpak.github.io/xdg-desktop-portal/docs/
- AppImage docs: https://docs.appimage.org/

## Sources
- No new web pages were read for this note; it builds on [[macOS and Linux Packaging Basics]] and [[Cross-Platform Desktop Frameworks Compared]] (both checked 2026-11) and on memory for the API map. Treat OS-version specifics as **unverified**.
- https://docs.avaloniaui.net/docs/reference/controls/tray-icon — Avalonia TrayIcon (not fetched this session).
- https://specifications.freedesktop.org/autostart-spec/latest/ — XDG autostart (not fetched this session).
- https://flatpak.github.io/xdg-desktop-portal/docs/ — portals incl. Background and GlobalShortcuts (not fetched this session).
- https://docs.flathub.org/docs/for-app-authors/requirements — Flathub requirements (from memory, not re-fetched 2026-12-01).
- https://www.freedesktop.org/software/appstream/docs/ — AppStream metainfo format (from memory).
- https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution — notarisation (from memory).
- https://sparkle-project.org/documentation/ — Sparkle updates (from memory).

## Related
- [[macOS and Linux Packaging Basics]] · [[Cross-Platform Desktop Frameworks Compared]] · [[Tray Utilities and Background Helpers Build Guide]]
- [[Tray Startup Single Instance and Hotkeys]] · [[Local Data Storage and Encryption]] · [[MVVM and Dependency Injection]]
- [[Hotkeys, Audio, Input and RGB]] · [[Cross-platform Companion Apps]]
- [[CLI Tools Build Guide]] · [[Licensing and Anti-Piracy]] · [[Offline-first and Sync]]
- [[App Types Playbook MOC]]
- [[Finder and Linux File Manager Extensions Build Guide]] — porting Explorer context menus and thumbnails
