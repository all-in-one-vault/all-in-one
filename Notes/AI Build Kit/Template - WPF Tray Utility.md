---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, dotnet, wpf, tray, velopack]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "File-by-file .NET 10 WPF tray utility: WPF-UI Fluent window, H.NotifyIcon tray, Generic Host + DI, CommunityToolkit.Mvvm settings page, JSON settings in AppData, mutex + pipe single instance, RegisterHotKey global hotkey, Serilog, start with Windows, Velopack hooks and updates, plus tests."
use-when: ["starting a new Windows tray utility or gaming helper in C#", "an AI needs every file of a working WPF tray app to copy", "adding a global hotkey, single instance or start-with-Windows to a WPF app", "wiring Velopack, Serilog and DI into a WPF Program.cs", "fixing two-Main, app-exits-on-close or settings-in-System32 problems"]
stack: [csharp, dotnet, wpf, wpf-ui, h-notifyicon, communitytoolkit-mvvm, velopack, serilog]
level: intermediate
---

# Template - WPF Tray Utility

A complete, small tray app called **MyTray**: it sits in the notification area, opens a Fluent settings window, toggles that window with a global hotkey, starts with Windows if asked, never runs twice and updates itself with Velopack. Rename `MyTray` and `YourCompany` everywhere and you have a new product.

> [!summary] TL;DR
> - **Packages (checked 2026-11-28):** WPF-UI 4.3.0, H.NotifyIcon.Wpf 2.4.1, CommunityToolkit.Mvvm 8.4.2, Microsoft.Extensions.Hosting 10.0.15, Serilog 4.4.0 + Serilog.Extensions.Hosting 10.0.0 + Serilog.Sinks.File 7.0.0, Velopack 1.2.161.
> - **`Main` order:** Velopack → bootstrap logger → single instance → host → `App` → `host.Start()` → `app.Run()` → stop host off the UI thread.
> - **App.xaml is compiled as a `Page`, not `ApplicationDefinition`,** so WPF doesn't generate a second `Main` that calls a parameterless `App()`.
> - Tray app rules: `ShutdownMode="OnExplicitShutdown"`, closing the window hides it, only the tray's Quit ends the process and disposes the icon.
> - Data goes to `%LOCALAPPDATA%\YourCompany\MyTray\`, never next to the exe (Velopack replaces `current\` on update).
> - `LibraryImport` needs `AllowUnsafeBlocks=true` in the csproj, or you get `SYSLIB1062`.

## Use this note when
- You want a new tray utility today and need the files, not the theory.
- You're asking an AI to build one: give it this note plus [[Template - .NET Solution Conventions]].

Read instead:
- Why WPF and not WinUI/Tauri → [[Windows Desktop Stack Picks]]. For a big, window-first app → [[Template - WinUI 3 App]].
- Deep dives on each shell feature (taskbar-theme icons, Explorer restarts, hotkey conflict UX, activation focus) → [[Tray Startup Single Instance and Hotkeys]].
- The release workflow → [[Template - GitHub Actions Release Pipeline for a Windows App]].
- A full build guide for tray apps (clipboard history, screenshot tools, timers) → [[Tray Utilities and Background Helpers Build Guide]].

## What's different from [[Desktop Starter Template]]
- **Every file is here**, including view, view model, tray, hotkey, startup and update services and tests; that note shows the repo shape and leaves the services to other notes.
- **Fixes a compile trap** in the starter's `App(IServiceProvider, SingleInstance)` constructor: with App.xaml as `ApplicationDefinition`, WPF's generated `Main` calls `new App()` and fails (`CS7036`). Here App.xaml is a `Page`.
- **Single instance uses `WaitOne(0)`** so a crashed previous run (abandoned mutex) doesn't lock the user out.
- Three projects only (App, Core, Core.Tests); no Sentry, no Elevated helper. Add them from the starter when needed.
- H.NotifyIcon instead of WPF-UI.Tray, because it supports a left-click command and efficiency mode.

## File tree

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```text
MyTray/
├─ global.json, Directory.Build.props, .editorconfig, nuget.config, .gitignore   # from Solution Conventions
├─ BannedSymbols.txt                         # from Solution Conventions; Directory.Build.props needs it (CS2001)
├─ Directory.Packages.props
├─ MyTray.slnx
├─ src/
│  ├─ MyTray.Core/
│  │  ├─ MyTray.Core.csproj
│  │  ├─ Hotkeys/HotkeyGesture.cs
│  │  └─ Settings/AppSettings.cs, ISettingsStore.cs, JsonSettingsStore.cs, SettingsJsonContext.cs
│  └─ MyTray/
│     ├─ MyTray.csproj
│     ├─ app.manifest
│     ├─ appsettings.json
│     ├─ Assets/app.ico, tray.ico           # 16–256 px multi-size .ico files (binary, make your own)
│     ├─ Program.cs
│     ├─ App.xaml, App.xaml.cs
│     ├─ Hosting/ServiceRegistration.cs
│     ├─ Shell/AppIdentity.cs, AppPaths.cs, SingleInstance.cs, TrayIconService.cs,
│     │        HotkeyService.cs, StartupService.cs, ShellService.cs, ThemeHelper.cs
│     ├─ Services/UpdateOptions.cs, UpdateService.cs
│     ├─ ViewModels/SettingsViewModel.cs
│     └─ Views/MainWindow.xaml, MainWindow.xaml.cs
└─ tests/
   ├─ Directory.Build.props                 # from Solution Conventions (xunit.v3, OutputType Exe)
   └─ MyTray.Core.Tests/
      ├─ MyTray.Core.Tests.csproj
      ├─ HotkeyGestureTests.cs
      └─ JsonSettingsStoreTests.cs
```

## Commands to create and run

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```powershell
mkdir MyTray; cd MyTray
# 1. Root files: copy global.json, Directory.Build.props, tests/Directory.Build.props, .editorconfig,
#    nuget.config, .gitignore, .gitattributes, BannedSymbols.txt from [[Template - .NET Solution Conventions]]
dotnet new sln -n MyTray --format slnx
dotnet new classlib -n MyTray.Core -o src/MyTray.Core
dotnet new wpf      -n MyTray      -o src/MyTray
dotnet new xunit    -n MyTray.Core.Tests -o tests/MyTray.Core.Tests   # xunit3 isn't built in; csproj is replaced below
Remove-Item src/MyTray.Core/Class1.cs, src/MyTray/MainWindow.xaml*, tests/MyTray.Core.Tests/UnitTest1.cs
dotnet sln add src/MyTray.Core src/MyTray tests/MyTray.Core.Tests
# 2. Paste every file below (overwrite the generated csprojs, App.xaml, App.xaml.cs)
# 3. Put real app.ico and tray.ico files in src/MyTray/Assets/
dotnet restore
dotnet build -c Debug
dotnet run --project src/MyTray            # tray icon appears; window opens
dotnet run --project src/MyTray -- --minimized   # tray only
dotnet test --solution MyTray.slnx
```

Pack an installer locally (needs the `vpk` tool on the same version as the package):

Not run — check before use.
```powershell
dotnet tool install -g vpk --version 1.2.161
dotnet publish src/MyTray -c Release -r win-x64 --self-contained -p:Version=0.1.0 -o publish/win-x64
vpk pack --packId YourCompany.MyTray --packVersion 0.1.0 --packDir publish/win-x64 --mainExe MyTray.exe `
         --packTitle "My Tray" --icon src/MyTray/Assets/app.ico --outputDir Releases
# Releases/YourCompany.MyTray-win-Setup.exe installs to %LOCALAPPDATA%\YourCompany.MyTray\
```

## Root: `Directory.Packages.props`

Use the Solution Conventions file and make sure these lines are in it.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
  </PropertyGroup>
  <ItemGroup Label="App">
    <PackageVersion Include="WPF-UI" Version="4.3.0" />                       <!-- 4.0.x–4.2.0 are deprecated: never pin them -->
    <PackageVersion Include="H.NotifyIcon.Wpf" Version="2.4.1" />
    <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.2" />
    <PackageVersion Include="Microsoft.Extensions.Hosting" Version="10.0.15" />
    <PackageVersion Include="Serilog" Version="4.4.0" />
    <PackageVersion Include="Serilog.Extensions.Hosting" Version="10.0.0" />
    <PackageVersion Include="Serilog.Sinks.File" Version="7.0.0" />
    <PackageVersion Include="Velopack" Version="1.2.161" />                   <!-- vpk CLI must match -->
  </ItemGroup>
  <ItemGroup Label="Tests">
    <PackageVersion Include="xunit.v3" Version="4.0.3" />
    <PackageVersion Include="Microsoft.NET.Test.Sdk" Version="18.12.0" />
    <PackageVersion Include="xunit.runner.visualstudio" Version="4.0.1" />
  </ItemGroup>
</Project>
```

## Core project

### `src/MyTray.Core/MyTray.Core.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <RootNamespace>MyTray.Core</RootNamespace>
  </PropertyGroup>
</Project>
```

### `src/MyTray.Core/Hotkeys/HotkeyGesture.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using System.Diagnostics.CodeAnalysis;
using System.Globalization;
using System.Runtime.InteropServices;

namespace MyTray.Core.Hotkeys;

/// <summary>Win32 MOD_* values, so the platform layer can pass them straight to RegisterHotKey.</summary>
[Flags]
public enum HotkeyModifiers : uint
{
    None = 0,
    Alt = 0x0001,
    Control = 0x0002,
    Shift = 0x0004,
    Win = 0x0008,
}

/// <summary>A parsed hotkey like "Ctrl+Alt+M". Pure logic, no WPF, fully testable.</summary>
[StructLayout(LayoutKind.Auto)]   // Meziantou MA0008
public readonly record struct HotkeyGesture(HotkeyModifiers Modifiers, uint VirtualKey)
{
    public const uint VkF12 = 0x7B;   // reserved for debuggers: RegisterHotKey docs say don't use it

    public static bool TryParse(string? text, [NotNullWhen(true)] out HotkeyGesture? gesture, out string? error)
    {
        gesture = null;
        error = null;
        if (string.IsNullOrWhiteSpace(text)) { error = "Enter a hotkey such as Ctrl+Alt+M."; return false; }

        string[] parts = text.Split('+', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var mods = HotkeyModifiers.None;
        for (int i = 0; i < parts.Length - 1; i++)
        {
            HotkeyModifiers? m = parts[i].ToUpperInvariant() switch
            {
                "CTRL" or "CONTROL" => HotkeyModifiers.Control,
                "ALT" => HotkeyModifiers.Alt,
                "SHIFT" => HotkeyModifiers.Shift,
                "WIN" or "WINDOWS" => HotkeyModifiers.Win,
                _ => null,
            };
            if (m is null) { error = $"Unknown modifier '{parts[i]}'."; return false; }
            mods |= m.Value;
        }

        if (parts.Length == 0 || !TryParseKey(parts[^1], out uint vk))
        {
            error = "The last part must be a letter, digit, F1–F24 or Space.";
            return false;
        }
        if (vk == VkF12) { error = "F12 is reserved by Windows for debuggers."; return false; }

        bool isHighFunctionKey = vk is >= 0x7C and <= 0x87;   // F13–F24 are safe without modifiers
        if (mods == HotkeyModifiers.None && !isHighFunctionKey)
        {
            error = "Add at least one modifier (Ctrl, Alt, Shift or Win).";
            return false;
        }

        gesture = new HotkeyGesture(mods, vk);
        return true;
    }

    private static bool TryParseKey(string key, out uint vk)
    {
        vk = 0;
        string k = key.ToUpperInvariant();
        if (k.Length == 1 && k[0] is >= 'A' and <= 'Z') { vk = k[0]; return true; }   // VK_A..VK_Z = 'A'..'Z'
        if (k.Length == 1 && k[0] is >= '0' and <= '9') { vk = k[0]; return true; }   // VK_0..VK_9 = '0'..'9'
        if (string.Equals(k, "SPACE", StringComparison.Ordinal)) { vk = 0x20; return true; }
        if (k.Length is 2 or 3 && k[0] == 'F' && int.TryParse(k.AsSpan(1), CultureInfo.InvariantCulture, out int n) && n is >= 1 and <= 24)
        {
            vk = (uint)(0x70 + n - 1);                                                  // VK_F1 = 0x70
            return true;
        }
        return false;
    }

    public override string ToString()
    {
        var parts = new List<string>(5);
        if (Modifiers.HasFlag(HotkeyModifiers.Control)) parts.Add("Ctrl");
        if (Modifiers.HasFlag(HotkeyModifiers.Alt)) parts.Add("Alt");
        if (Modifiers.HasFlag(HotkeyModifiers.Shift)) parts.Add("Shift");
        if (Modifiers.HasFlag(HotkeyModifiers.Win)) parts.Add("Win");
        parts.Add(VirtualKey switch
        {
            0x20 => "Space",
            >= 0x70 and <= 0x87 => $"F{VirtualKey - 0x70 + 1}",
            _ => ((char)VirtualKey).ToString(),
        });
        return string.Join('+', parts);
    }
}
```

### `src/MyTray.Core/Settings/AppSettings.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
namespace MyTray.Core.Settings;

/// <summary>Everything the user can change. Mutable on purpose: the settings page edits it, the store saves it.</summary>
public sealed class AppSettings
{
    public const int CurrentVersion = 1;

    public int Version { get; set; } = CurrentVersion;
    public bool StartWithWindows { get; set; }               // opt-in, off by default
    public string ToggleHotkey { get; set; } = "Ctrl+Alt+M";
    public bool CheckForUpdates { get; set; } = true;
    public string Theme { get; set; } = "System";             // System | Light | Dark
}
```

### `src/MyTray.Core/Settings/ISettingsStore.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
namespace MyTray.Core.Settings;

public interface ISettingsStore
{
    /// <summary>Never throws: a missing or corrupt file gives defaults (and the corrupt file is kept as .bad).</summary>
    AppSettings Load();

    /// <summary>Atomic: writes a temp file, then replaces the real one.</summary>
    void Save(AppSettings settings);
}
```

### `src/MyTray.Core/Settings/SettingsJsonContext.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using System.Text.Json.Serialization;

namespace MyTray.Core.Settings;

// Source-generated JSON: faster start-up, no reflection, trim/AOT safe if you ever need it.
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(AppSettings))]
public sealed partial class SettingsJsonContext : JsonSerializerContext
{
}
```

### `src/MyTray.Core/Settings/JsonSettingsStore.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using System.Text.Json;

namespace MyTray.Core.Settings;

public sealed class JsonSettingsStore(string path) : ISettingsStore
{
    private readonly Lock _gate = new();   // System.Threading.Lock (.NET 9+)

    public AppSettings Load()
    {
        lock (_gate)
        {
            if (!File.Exists(path)) return new AppSettings();
            try
            {
                using FileStream stream = File.OpenRead(path);
                AppSettings settings = JsonSerializer.Deserialize(stream, SettingsJsonContext.Default.AppSettings)
                                       ?? new AppSettings();
                return Migrate(settings);
            }
            catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
            {
                TryKeepBadCopy();
                return new AppSettings();
            }
        }
    }

    public void Save(AppSettings settings)
    {
        ArgumentNullException.ThrowIfNull(settings);
        lock (_gate)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            string temp = path + ".tmp";
            using (FileStream stream = File.Create(temp))
            {
                JsonSerializer.Serialize(stream, settings, SettingsJsonContext.Default.AppSettings);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temp, path, overwrite: true);
        }
    }

    private static AppSettings Migrate(AppSettings s)
    {
        // Add one block per schema change, e.g. if (s.Version < 2) { s.NewThing = ...; s.Version = 2; }
        if (s.Version < AppSettings.CurrentVersion) s.Version = AppSettings.CurrentVersion;
        return s;   // a higher version (user downgraded) is kept as-is; unknown JSON fields are ignored
    }

    private void TryKeepBadCopy()
    {
        try { File.Copy(path, path + ".bad", overwrite: true); }
        catch (IOException) { /* best effort */ }
    }
}
```

## App project

### `src/MyTray/MyTray.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <AssemblyName>MyTray</AssemblyName>              <!-- MyTray.exe = what vpk pack calls mainExe -->
    <RootNamespace>MyTray</RootNamespace>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>      <!-- required by [LibraryImport] source generator -->
    <RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>
    <PublishReadyToRun>true</PublishReadyToRun>      <!-- faster cold start at logon; applies on publish -->
    <PublishTrimmed>false</PublishTrimmed>           <!-- WPF does not support trimming -->
  </PropertyGroup>

  <!-- Our own Main in Program.cs: compile App.xaml as a Page so WPF doesn't generate Main/new App() -->
  <ItemGroup>
    <ApplicationDefinition Remove="App.xaml" />
    <Page Include="App.xaml" />
  </ItemGroup>

  <ItemGroup>
    <PackageReference Include="WPF-UI" />
    <PackageReference Include="H.NotifyIcon.Wpf" />
    <PackageReference Include="CommunityToolkit.Mvvm" />
    <PackageReference Include="Microsoft.Extensions.Hosting" />
    <PackageReference Include="Serilog" />
    <PackageReference Include="Serilog.Extensions.Hosting" />
    <PackageReference Include="Serilog.Sinks.File" />
    <PackageReference Include="Velopack" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\MyTray.Core\MyTray.Core.csproj" />
  </ItemGroup>

  <ItemGroup>
    <Resource Include="Assets\*.ico" />
    <None Update="appsettings.json" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```

### `src/MyTray/app.manifest`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.0.0.0" name="YourCompany.MyTray" />
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v2">
    <security>
      <requestedPrivileges xmlns="urn:schemas-microsoft-com:asm.v3">
        <requestedExecutionLevel level="asInvoker" uiAccess="false" />   <!-- never elevate a tray app -->
      </requestedPrivileges>
    </security>
  </trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}" />       <!-- Windows 10 and 11 -->
    </application>
  </compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
      <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>
    </windowsSettings>
  </application>
</assembly>
```

### `src/MyTray/appsettings.json`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```json
{
  "Updates": {
    "RepoUrl": "https://github.com/YOUR_GITHUB_USER/MyTray",
    "Prerelease": false
  }
}
```
This file ships inside the install folder and is replaced on every update, so it holds **developer** config only. User choices go in `settings.json` under `%LOCALAPPDATA%`.

### `src/MyTray/Shell/AppIdentity.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyTray.Shell;

/// <summary>Identifiers that must NEVER change after the first public release.</summary>
public static class AppIdentity
{
    public const string DisplayName = "My Tray";
    public const string InstanceKey = "YourCompany.MyTray";   // mutex + pipe base name
    public const string RunValueName = "YourCompany.MyTray";  // HKCU Run value name
    public const int ToggleHotkeyId = 0x0001;                  // RegisterHotKey id (apps use 0x0000–0xBFFF)
}
```

### `src/MyTray/Shell/AppPaths.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.IO;

namespace MyTray.Shell;

public static class AppPaths
{
    // Velopack installs to %LOCALAPPDATA%\YourCompany.MyTray\current\ and replaces 'current' on update.
    // User data lives in a separate folder that updates never touch.
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyTray");

    public static string Logs => Path.Combine(Root, "logs");
    public static string SettingsFile => Path.Combine(Root, "settings.json");
}
```

### `src/MyTray/Shell/SingleInstance.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.IO;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text.Json;

namespace MyTray.Shell;

public sealed class ArgumentsReceivedEventArgs(IReadOnlyList<string> args) : EventArgs
{
    public IReadOnlyList<string> Args { get; } = args;
}

/// <summary>Mutex decides who is first; a per-user named pipe forwards the second launch's args.</summary>
public sealed partial class SingleInstance : IDisposable
{
    private const int MaxArgs = 32;
    private const int MaxArgLength = 32 * 1024;

    private readonly Mutex _mutex;
    private readonly string _pipeName;
    private readonly CancellationTokenSource _cts = new();

    public bool IsFirst { get; }
    public event EventHandler<ArgumentsReceivedEventArgs>? ArgumentsReceived;

    public SingleInstance(string appKey)
    {
        string sid = WindowsIdentity.GetCurrent().User?.Value ?? "nouser";
        _mutex = new Mutex(initiallyOwned: false, $@"Local\{appKey}");
        try
        {
            IsFirst = _mutex.WaitOne(0);
        }
        catch (AbandonedMutexException)
        {
            IsFirst = true;   // previous run crashed while holding it; we own it now
        }
        _pipeName = $"{appKey}.{sid}";
    }

    public void ForwardToFirst(string[] args)
    {
        try
        {
            AllowSetForegroundWindow(-1);   // ASFW_ANY: let the first instance bring its window forward
            using var client = new NamedPipeClientStream(".", _pipeName, PipeDirection.Out, PipeOptions.CurrentUserOnly);
            client.Connect(timeout: 3000);
            JsonSerializer.Serialize(client, args);
        }
        catch (Exception ex) when (ex is TimeoutException or IOException)
        {
            // First instance is starting or hung: exit quietly rather than start a second copy.
        }
    }

    public void StartListening() => _ = Task.Run(async () =>
    {
        while (!_cts.IsCancellationRequested)
        {
            try
            {
                await using var server = new NamedPipeServerStream(_pipeName, PipeDirection.In, 1,
                    PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await server.WaitForConnectionAsync(_cts.Token);
                string[] args = await JsonSerializer.DeserializeAsync<string[]>(server, cancellationToken: _cts.Token) ?? [];
                if (args.Length <= MaxArgs && args.All(a => a.Length <= MaxArgLength))
                {
                    ArgumentsReceived?.Invoke(this, new ArgumentsReceivedEventArgs(args));   // raised on a pool thread: marshal to the UI
                }
            }
            catch (OperationCanceledException) { break; }
            catch (Exception ex) when (ex is IOException or JsonException) { /* bad client: keep listening */ }
        }
    });

    public void Dispose()
    {
        _cts.Cancel();
        if (IsFirst) _mutex.ReleaseMutex();   // must run on the thread that acquired it (Main)
        _mutex.Dispose();
        _cts.Dispose();
    }

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool AllowSetForegroundWindow(int dwProcessId);
}
```

### `src/MyTray/Shell/TrayIconService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows.Controls;
using System.Windows.Media.Imaging;
using CommunityToolkit.Mvvm.Input;
using H.NotifyIcon;
using H.NotifyIcon.Core;   // PopupActivationMode lives here

namespace MyTray.Shell;

public sealed class TrayIconService : IDisposable
{
    private TaskbarIcon? _icon;

    public void Create(Action onOpen, Action onQuit)
    {
        var menu = new ContextMenu();
        menu.Items.Add(Item("_Open", onOpen));
        menu.Items.Add(new Separator());
        menu.Items.Add(Item("_Quit", onQuit));

        _icon = new TaskbarIcon
        {
            ToolTipText = AppIdentity.DisplayName,
            IconSource = new BitmapImage(new Uri("pack://application:,,,/Assets/tray.ico")),
            ContextMenu = menu,
            MenuActivation = PopupActivationMode.RightClick,
            NoLeftClickDelay = true,                       // no double-click wait
            LeftClickCommand = new RelayCommand(onOpen),
        };
        // Created in code, not in the visual tree, so it must be forced into existence.
        _icon.ForceCreate(enablesEfficiencyMode: false);
    }

    public void SetToolTip(string text)
    {
        if (_icon is not null) _icon.ToolTipText = text;
    }

    private static MenuItem Item(string header, Action action)
    {
        var item = new MenuItem { Header = header };
        item.Click += (_, _) => action();
        return item;
    }

    public void Dispose()
    {
        _icon?.Dispose();   // removes the icon now, so no ghost icon stays until mouse-over
        _icon = null;
    }
}
```

### `src/MyTray/Shell/HotkeyService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;
using System.Windows.Interop;
using Microsoft.Extensions.Logging;
using MyTray.Core.Hotkeys;

namespace MyTray.Shell;

public enum HotkeyResult { Ok, InUse, Failed }

public sealed class HotkeyPressedEventArgs(int id) : EventArgs
{
    public int Id { get; } = id;
}

/// <summary>RegisterHotKey on a message-only window. Create and use on the UI thread only.</summary>
public sealed partial class HotkeyService(ILogger<HotkeyService> logger) : IDisposable
{
    private const int WmHotkey = 0x0312;
    private const uint ModNoRepeat = 0x4000;
    private const int ErrorHotkeyAlreadyRegistered = 1409;
    private static readonly nint HwndMessage = new(-3);

    private readonly HashSet<int> _registered = [];
    private HwndSource? _source;

    public event EventHandler<HotkeyPressedEventArgs>? Pressed;

    private HwndSource Source => _source ??= CreateSource();

    public HotkeyResult Register(int id, HotkeyGesture gesture)
    {
        Unregister(id);
        if (RegisterHotKey(Source.Handle, id, (uint)gesture.Modifiers | ModNoRepeat, gesture.VirtualKey))
        {
            _registered.Add(id);
            if (logger.IsEnabled(LogLevel.Information))
            {
                logger.LogInformation("Hotkey {Id} registered as {Gesture}", id, gesture);
            }
            return HotkeyResult.Ok;
        }

        int error = Marshal.GetLastPInvokeError();
        logger.LogWarning("RegisterHotKey {Gesture} failed with {Error}", gesture, error);
        return error == ErrorHotkeyAlreadyRegistered ? HotkeyResult.InUse : HotkeyResult.Failed;
    }

    public void Unregister(int id)
    {
        if (_registered.Remove(id) && _source is not null) UnregisterHotKey(_source.Handle, id);
    }

    private HwndSource CreateSource()
    {
        var parameters = new HwndSourceParameters("MyTray.Hotkeys")
        {
            ParentWindow = HwndMessage,   // message-only window: invisible, no taskbar entry
            WindowStyle = 0,
            Width = 0,
            Height = 0,
        };
        var source = new HwndSource(parameters);
        source.AddHook(WndProc);
        return source;
    }

    private nint WndProc(nint hwnd, int msg, nint wParam, nint lParam, ref bool handled)
    {
        if (msg == WmHotkey)
        {
            Pressed?.Invoke(this, new HotkeyPressedEventArgs((int)wParam));
            handled = true;
        }
        return 0;
    }

    public void Dispose()
    {
        foreach (int id in _registered.ToArray()) Unregister(id);
        _source?.Dispose();
        _source = null;
    }

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool RegisterHotKey(nint hWnd, int id, uint fsModifiers, uint vk);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool UnregisterHotKey(nint hWnd, int id);
}
```

### `src/MyTray/Shell/StartupService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Diagnostics.CodeAnalysis;
using System.IO;
using Microsoft.Win32;

namespace MyTray.Shell;

/// <summary>Start with Windows via HKCU\...\Run (per user, no admin). Opt-in only.</summary>
public sealed class StartupService
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";

    [SuppressMessage("Performance", "CA1822:Mark members as static", Justification = "Injected service; keep it an instance API")]
    public bool IsEnabled()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKey);
        return key?.GetValue(AppIdentity.RunValueName) is string;
    }

    [SuppressMessage("Performance", "CA1822:Mark members as static", Justification = "Injected service; keep it an instance API")]
    public void SetEnabled(bool enabled)
    {
        using RegistryKey key = Registry.CurrentUser.CreateSubKey(RunKey);
        if (enabled) key.SetValue(AppIdentity.RunValueName, $"\"{LauncherPath()}\" --minimized");
        else key.DeleteValue(AppIdentity.RunValueName, throwOnMissingValue: false);
    }

    /// <summary>Called from the Velopack uninstall hook: leave nothing behind.</summary>
    public static void RemoveRegistration()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKey, writable: true);
        key?.DeleteValue(AppIdentity.RunValueName, throwOnMissingValue: false);
    }

    // Velopack layout: <root>\MyTray.exe (stable stub) and <root>\current\MyTray.exe (replaced on update).
    // Point the Run key at the stub so it survives updates.
    private static string LauncherPath()
    {
        string exe = Environment.ProcessPath ?? throw new InvalidOperationException("No process path");
        string dir = Path.GetDirectoryName(exe)!;
        if (string.Equals(Path.GetFileName(dir), "current", StringComparison.OrdinalIgnoreCase))
        {
            string stub = Path.Combine(Path.GetDirectoryName(dir)!, Path.GetFileName(exe));
            if (File.Exists(stub)) return stub;
        }
        return exe;   // dev build or portable copy
    }
}
```

### `src/MyTray/Shell/ThemeHelper.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Wpf.Ui.Appearance;

namespace MyTray.Shell;

public static class ThemeHelper
{
    public static void Apply(string theme)
    {
        switch (theme)
        {
            case "Light": ApplicationThemeManager.Apply(ApplicationTheme.Light); break;
            case "Dark": ApplicationThemeManager.Apply(ApplicationTheme.Dark); break;
            default: ApplicationThemeManager.ApplySystemTheme(); break;
        }
    }
}
```

### `src/MyTray/Shell/ShellService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MyTray.Core.Hotkeys;
using MyTray.Core.Settings;
using MyTray.Services;
using MyTray.Views;

namespace MyTray.Shell;

/// <summary>Owns the tray icon, hotkey, main window and the only Quit path.</summary>
public sealed class ShellService(
    IServiceProvider services,
    TrayIconService tray,
    HotkeyService hotkeys,
    SingleInstance instance,
    AppSettings settings,
    UpdateService updates,
    ILogger<ShellService> logger) : IDisposable
{
    private MainWindow? _window;
    private bool _quitting;

    public void Start(string[] args)
    {
        ThemeHelper.Apply(settings.Theme);
        tray.Create(onOpen: ShowMainWindow, onQuit: Quit);

        hotkeys.Pressed += (_, e) => { if (e.Id == AppIdentity.ToggleHotkeyId) ToggleMainWindow(); };
        if (HotkeyGesture.TryParse(settings.ToggleHotkey, out HotkeyGesture? g, out _))
        {
            hotkeys.Register(AppIdentity.ToggleHotkeyId, g.Value);
        }

        instance.ArgumentsReceived += (_, e) => _ = Application.Current.Dispatcher.BeginInvoke(() => HandleActivation(e.Args));
        instance.StartListening();

        if (!args.Contains("--minimized")) ShowMainWindow();
        if (settings.CheckForUpdates) _ = CheckForUpdatesQuietlyAsync();
        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation("Started {Version}", typeof(ShellService).Assembly.GetName().Version);
        }
    }

    public void ShowMainWindow()
    {
        _window ??= services.GetRequiredService<MainWindow>();
        _window.Show();
        if (_window.WindowState == WindowState.Minimized) _window.WindowState = WindowState.Normal;
        _window.Activate();
    }

    private void ToggleMainWindow()
    {
        if (_window is { IsVisible: true, IsActive: true }) _window.Hide();
        else ShowMainWindow();
    }

    private void HandleActivation(IReadOnlyList<string> args)
    {
        // A second launch (Start menu, desktop shortcut) means "show me". Parse deep links here if you add any.
        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation("Activated by second instance with {Count} args", args.Count);
        }
        ShowMainWindow();
    }

    private async Task CheckForUpdatesQuietlyAsync()
    {
        try
        {
            string? version = await updates.CheckAndDownloadAsync();
            if (version is not null) tray.SetToolTip($"{AppIdentity.DisplayName} – update {version} ready");
        }
        catch (Exception ex)   // network errors must never crash a tray app
        {
            logger.LogWarning(ex, "Background update check failed");
        }
    }

    public void Quit()
    {
        if (_quitting) return;
        _quitting = true;
        if (_window is not null) { _window.AllowClose = true; _window.Close(); }
        Dispose();
        Application.Current.Shutdown();
    }

    public void Dispose()
    {
        hotkeys.Dispose();
        tray.Dispose();
    }
}
```

### `src/MyTray/Services/UpdateOptions.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyTray.Services;

public sealed class UpdateOptions
{
    public string RepoUrl { get; set; } = "";
    public bool Prerelease { get; set; }
}
```

### `src/MyTray/Services/UpdateService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Velopack;
using Velopack.Sources;

namespace MyTray.Services;

public sealed class UpdateService(IOptions<UpdateOptions> options, ILogger<UpdateService> logger)
{
    private readonly UpdateManager _manager = new(
        new GithubSource(options.Value.RepoUrl, accessToken: null, prerelease: options.Value.Prerelease));
    private UpdateInfo? _pending;

    /// <summary>False when running from the IDE or a plain folder: updates only work in an installed copy.</summary>
    public bool IsInstalled => _manager.IsInstalled;
    public bool IsUpdateReady => _pending is not null;

    /// <summary>Returns the downloaded version, or null if up to date / not installed.</summary>
    public async Task<string?> CheckAndDownloadAsync()
    {
        if (!_manager.IsInstalled) return null;
        UpdateInfo? info = await _manager.CheckForUpdatesAsync();
        if (info is null) return null;

        await _manager.DownloadUpdatesAsync(info);
        _pending = info;
        string version = info.TargetFullRelease.Version.ToString();
        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation("Update {Version} downloaded", version);
        }
        return version;
    }

    public void ApplyAndRestart()
    {
        if (_pending is not null) _manager.ApplyUpdatesAndRestart(_pending);
    }
}
```

### `src/MyTray/Hosting/ServiceRegistration.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MyTray.Core.Settings;
using MyTray.Services;
using MyTray.Shell;
using MyTray.ViewModels;
using MyTray.Views;

namespace MyTray.Hosting;

public static class ServiceRegistration
{
    public static IServiceCollection AddMyTray(this IServiceCollection services, IConfiguration config)
    {
        services.Configure<UpdateOptions>(config.GetSection("Updates"));

        services.AddSingleton<ISettingsStore>(_ => new JsonSettingsStore(AppPaths.SettingsFile));
        services.AddSingleton(sp => sp.GetRequiredService<ISettingsStore>().Load());   // AppSettings

        services.AddSingleton<TrayIconService>();
        services.AddSingleton<HotkeyService>();
        services.AddSingleton<StartupService>();
        services.AddSingleton<UpdateService>();
        services.AddSingleton<ShellService>();

        services.AddSingleton<SettingsViewModel>();
        services.AddSingleton<MainWindow>();   // one window, hidden not destroyed
        return services;
    }
}
```

### `src/MyTray/Program.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Globalization;
using System.IO;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MyTray.Hosting;
using MyTray.Shell;
using Serilog;
using Serilog.Events;
using Velopack;

namespace MyTray;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        // 1. Velopack FIRST: on install/update/uninstall it runs the hook and exits the process.
        VelopackApp.Build()
            .OnBeforeUninstallFastCallback(_ => StartupService.RemoveRegistration())
            .Run();

        // 2. Bootstrap logger so start-up crashes leave a file.
        Directory.CreateDirectory(AppPaths.Logs);
        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Debug()
            .WriteTo.File(Path.Combine(AppPaths.Logs, "startup-.log"),
                          formatProvider: CultureInfo.InvariantCulture,
                          rollingInterval: RollingInterval.Day, retainedFileCountLimit: 3)
            .CreateBootstrapLogger();

        try
        {
            // 3. Single instance: a second launch forwards its args and exits.
            using var instance = new SingleInstance(AppIdentity.InstanceKey);
            if (!instance.IsFirst)
            {
                instance.ForwardToFirst(args);
                return 0;
            }

            // 4. Generic Host: DI, config (appsettings.json), logging.
            using IHost host = BuildHost(args, instance);

            // 5. WPF: create App before starting the host so Application.Current exists.
            var app = new App(host.Services);
            app.InitializeComponent();
            host.Start();
            int exitCode = app.Run();

            // 6. Stop hosted services off the UI thread (avoids a Dispatcher deadlock).
            Task.Run(() => host.StopAsync(TimeSpan.FromSeconds(5))).GetAwaiter().GetResult();
            return exitCode;
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Fatal start-up error");
            return 1;
        }
        finally
        {
            Log.CloseAndFlush();
        }
    }

    private static IHost BuildHost(string[] args, SingleInstance instance)
    {
        HostApplicationBuilder builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
        {
            Args = args,
            ContentRootPath = AppContext.BaseDirectory,   // the Run key starts us in System32
        });
        builder.Services.AddSerilog((_, lc) => lc
            .MinimumLevel.Information()
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .Enrich.FromLogContext()
            .WriteTo.File(Path.Combine(AppPaths.Logs, "app-.log"),
                          formatProvider: CultureInfo.InvariantCulture,
                          rollingInterval: RollingInterval.Day,
                          retainedFileCountLimit: 7,
                          fileSizeLimitBytes: 10 * 1024 * 1024,
                          rollOnFileSizeLimit: true));
        builder.Services.AddSingleton(instance);
        builder.Services.AddMyTray(builder.Configuration);
        return builder.Build();
    }
}
```

### `src/MyTray/App.xaml`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Application x:Class="MyTray.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml"
             ShutdownMode="OnExplicitShutdown">
  <Application.Resources>
    <ResourceDictionary>
      <ResourceDictionary.MergedDictionaries>
        <ui:ThemesDictionary Theme="Dark" />   <!-- replaced at runtime by ThemeHelper -->
        <ui:ControlsDictionary />
      </ResourceDictionary.MergedDictionaries>
    </ResourceDictionary>
  </Application.Resources>
</Application>
```
No `StartupUri`: the shell decides whether to show a window.

### `src/MyTray/App.xaml.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using System.Windows.Threading;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MyTray.Shell;

namespace MyTray;

public partial class App : Application
{
    private readonly IServiceProvider _services;
    private readonly ILogger<App> _logger;

    public App(IServiceProvider services)
    {
        _services = services;
        _logger = services.GetRequiredService<ILogger<App>>();
        DispatcherUnhandledException += OnDispatcherUnhandledException;
        AppDomain.CurrentDomain.UnhandledException += (_, e) =>
            _logger.LogCritical(e.ExceptionObject as Exception, "Unhandled (AppDomain)");
        TaskScheduler.UnobservedTaskException += (_, e) =>
        {
            _logger.LogError(e.Exception, "Unobserved task exception");
            e.SetObserved();
        };
    }

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        _services.GetRequiredService<ShellService>().Start(e.Args);
    }

    private void OnDispatcherUnhandledException(object sender, DispatcherUnhandledExceptionEventArgs e)
    {
        _logger.LogError(e.Exception, "Unhandled UI exception");
        e.Handled = true;   // keep the tray app alive
        MessageBox.Show("Something went wrong. Details were written to the log.", AppIdentity.DisplayName,
                        MessageBoxButton.OK, MessageBoxImage.Warning);
    }
}
```

### `src/MyTray/ViewModels/SettingsViewModel.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using MyTray.Core.Hotkeys;
using MyTray.Core.Settings;
using MyTray.Services;
using MyTray.Shell;

namespace MyTray.ViewModels;

public sealed partial class SettingsViewModel : ObservableObject
{
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;
    private readonly StartupService _startup;
    private readonly HotkeyService _hotkeys;
    private readonly UpdateService _updates;
    private readonly bool _loading;

    public SettingsViewModel(AppSettings settings, ISettingsStore store, StartupService startup,
                             HotkeyService hotkeys, UpdateService updates)
    {
        _settings = settings;
        _store = store;
        _startup = startup;
        _hotkeys = hotkeys;
        _updates = updates;

        _loading = true;
        StartWithWindows = startup.IsEnabled();   // registry is the truth (user may have changed it)
        ToggleHotkey = settings.ToggleHotkey;
        CheckForUpdates = settings.CheckForUpdates;
        Theme = settings.Theme;
        UpdateStatus = updates.IsInstalled ? "" : "Updates work in the installed app only.";
        _loading = false;
    }

    public IReadOnlyList<string> Themes { get; } = ["System", "Light", "Dark"];
    public string VersionText { get; } = $"Version {typeof(SettingsViewModel).Assembly.GetName().Version?.ToString(3)}";

    [ObservableProperty] public partial bool StartWithWindows { get; set; }
    [ObservableProperty] public partial string ToggleHotkey { get; set; }
    [ObservableProperty] public partial bool CheckForUpdates { get; set; }
    [ObservableProperty] public partial string Theme { get; set; }
    [ObservableProperty] public partial string UpdateStatus { get; set; }

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasHotkeyError))]
    public partial string? HotkeyError { get; set; }
    public bool HasHotkeyError => !string.IsNullOrEmpty(HotkeyError);

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(RestartToUpdateCommand))]
    public partial bool UpdateReady { get; set; }

    partial void OnStartWithWindowsChanged(bool value)
    {
        if (_loading) return;
        _startup.SetEnabled(value);
        _settings.StartWithWindows = value;
        _store.Save(_settings);
    }

    partial void OnCheckForUpdatesChanged(bool value)
    {
        if (_loading) return;
        _settings.CheckForUpdates = value;
        _store.Save(_settings);
    }

    partial void OnThemeChanged(string value)
    {
        if (_loading) return;
        ThemeHelper.Apply(value);
        _settings.Theme = value;
        _store.Save(_settings);
    }

    [RelayCommand]
    private void ApplyHotkey()
    {
        if (!HotkeyGesture.TryParse(ToggleHotkey, out HotkeyGesture? gesture, out string? error))
        {
            HotkeyError = error;
            return;
        }

        HotkeyResult result = _hotkeys.Register(AppIdentity.ToggleHotkeyId, gesture.Value);
        HotkeyError = result switch
        {
            HotkeyResult.Ok => null,
            HotkeyResult.InUse => $"{gesture} is already used by another app. Pick another.",
            _ => $"Windows refused {gesture}.",
        };
        if (result != HotkeyResult.Ok) return;

        ToggleHotkey = gesture.Value.ToString();   // normalised spelling
        _settings.ToggleHotkey = ToggleHotkey;
        _store.Save(_settings);
    }

    [RelayCommand]
    private async Task CheckNowAsync()
    {
        if (!_updates.IsInstalled) return;
        UpdateStatus = "Checking…";
        try
        {
            string? version = await _updates.CheckAndDownloadAsync();
            UpdateReady = _updates.IsUpdateReady;
            UpdateStatus = version is null ? "You're up to date." : $"Version {version} is ready.";
        }
        catch (Exception ex)
        {
            UpdateStatus = $"Couldn't check for updates: {ex.Message}";
        }
    }

    [RelayCommand(CanExecute = nameof(UpdateReady))]
    private void RestartToUpdate() => _updates.ApplyAndRestart();
}
```

### `src/MyTray/Views/MainWindow.xaml`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<ui:FluentWindow x:Class="MyTray.Views.MainWindow"
                 xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                 xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                 xmlns:d="http://schemas.microsoft.com/expression/blend/2008"
                 xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
                 xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml"
                 xmlns:vm="clr-namespace:MyTray.ViewModels"
                 mc:Ignorable="d"
                 d:DataContext="{d:DesignInstance Type=vm:SettingsViewModel}"
                 Title="My Tray" Width="560" Height="600" MinWidth="420" MinHeight="400"
                 WindowStartupLocation="CenterScreen"
                 ExtendsContentIntoTitleBar="True"
                 WindowBackdropType="Mica"
                 WindowCornerPreference="Round">
  <Grid>
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto" />
      <RowDefinition Height="*" />
    </Grid.RowDefinitions>

    <ui:TitleBar Grid.Row="0" Title="My Tray" />

    <ScrollViewer Grid.Row="1" Padding="24,8,24,24" VerticalScrollBarVisibility="Auto">
      <StackPanel>
        <ui:TextBlock Text="Settings" FontTypography="Subtitle" Margin="0,0,0,16" />

        <ui:CardControl Header="Start with Windows" Margin="0,0,0,8">
          <ui:ToggleSwitch IsChecked="{Binding StartWithWindows}"
                           AutomationProperties.Name="Start with Windows" />
        </ui:CardControl>

        <ui:CardControl Header="Show or hide hotkey" Margin="0,0,0,8">
          <StackPanel Orientation="Horizontal">
            <ui:TextBox Width="170" Text="{Binding ToggleHotkey, UpdateSourceTrigger=PropertyChanged}"
                        PlaceholderText="Ctrl+Alt+M" AutomationProperties.Name="Hotkey" />
            <ui:Button Margin="8,0,0,0" Content="Apply" Command="{Binding ApplyHotkeyCommand}" />
          </StackPanel>
        </ui:CardControl>

        <ui:InfoBar Title="Hotkey" Message="{Binding HotkeyError}" IsOpen="{Binding HasHotkeyError}"
                    Severity="Warning" IsClosable="False" Margin="0,0,0,8" />

        <ui:CardControl Header="Theme" Margin="0,0,0,8">
          <ComboBox Width="170" ItemsSource="{Binding Themes}" SelectedItem="{Binding Theme}"
                    AutomationProperties.Name="Theme" />
        </ui:CardControl>

        <ui:CardControl Header="Check for updates automatically" Margin="0,0,0,8">
          <ui:ToggleSwitch IsChecked="{Binding CheckForUpdates}"
                           AutomationProperties.Name="Check for updates automatically" />
        </ui:CardControl>

        <StackPanel Orientation="Horizontal" Margin="0,8,0,0">
          <ui:Button Content="Check now" Command="{Binding CheckNowCommand}" />
          <ui:Button Margin="8,0,0,0" Appearance="Primary" Content="Restart to update"
                     Command="{Binding RestartToUpdateCommand}" />
        </StackPanel>
        <TextBlock Margin="0,8,0,0" Text="{Binding UpdateStatus}" TextWrapping="Wrap" />
        <TextBlock Margin="0,24,0,0" Opacity="0.7" Text="{Binding VersionText}" />
      </StackPanel>
    </ScrollViewer>
  </Grid>
</ui:FluentWindow>
```

### `src/MyTray/Views/MainWindow.xaml.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.ComponentModel;
using MyTray.ViewModels;
using Wpf.Ui.Appearance;
using Wpf.Ui.Controls;

namespace MyTray.Views;

public partial class MainWindow : FluentWindow
{
    public MainWindow(SettingsViewModel viewModel)
    {
        InitializeComponent();
        DataContext = viewModel;
        SystemThemeWatcher.Watch(this);   // follow Windows light/dark while "System" is selected
    }

    /// <summary>Set by ShellService.Quit; otherwise the close button only hides to tray.</summary>
    public bool AllowClose { get; set; }

    protected override void OnClosing(CancelEventArgs e)
    {
        if (!AllowClose)
        {
            e.Cancel = true;
            Hide();
        }
        base.OnClosing(e);
    }
}
```

## Tests

### `tests/MyTray.Core.Tests/MyTray.Core.Tests.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <!-- tests/Directory.Build.props turns this off, but IDE0005 (warning in .editorconfig) needs it -->
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
  </PropertyGroup>
  <!-- xunit.v3 package and OutputType come from tests/Directory.Build.props -->
  <ItemGroup>
    <ProjectReference Include="..\..\src\MyTray.Core\MyTray.Core.csproj" />
  </ItemGroup>
</Project>
```

### `tests/MyTray.Core.Tests/HotkeyGestureTests.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using MyTray.Core.Hotkeys;

namespace MyTray.Core.Tests;

public sealed class HotkeyGestureTests
{
    [Theory]
    [InlineData("Ctrl+Alt+M", HotkeyModifiers.Control | HotkeyModifiers.Alt, 0x4Du, "Ctrl+Alt+M")]
    [InlineData(" shift + win + 5 ", HotkeyModifiers.Shift | HotkeyModifiers.Win, 0x35u, "Shift+Win+5")]
    [InlineData("Ctrl+F9", HotkeyModifiers.Control, 0x78u, "Ctrl+F9")]
    [InlineData("F13", HotkeyModifiers.None, 0x7Cu, "F13")]
    public void TryParse_Valid(string text, HotkeyModifiers mods, uint vk, string normalised)
    {
        Assert.True(HotkeyGesture.TryParse(text, out HotkeyGesture? g, out _));
        Assert.Equal(mods, g.Value.Modifiers);
        Assert.Equal(vk, g.Value.VirtualKey);
        Assert.Equal(normalised, g.Value.ToString());
    }

    [Theory]
    [InlineData("")]
    [InlineData("M")]            // no modifier
    [InlineData("Ctrl+F12")]     // reserved
    [InlineData("Hyper+M")]      // unknown modifier
    [InlineData("Ctrl+Tab")]     // unsupported key in this template
    public void TryParse_Invalid(string text)
    {
        Assert.False(HotkeyGesture.TryParse(text, out _, out string? error));
        Assert.False(string.IsNullOrEmpty(error));
    }
}
```

### `tests/MyTray.Core.Tests/JsonSettingsStoreTests.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using MyTray.Core.Settings;

namespace MyTray.Core.Tests;

public sealed class JsonSettingsStoreTests : IDisposable
{
    private readonly string _dir = Path.Combine(Path.GetTempPath(), "MyTrayTests", Guid.NewGuid().ToString("N"));
    private string FilePath => Path.Combine(_dir, "settings.json");

    [Fact]
    public void Load_MissingFile_ReturnsDefaults()
    {
        AppSettings s = new JsonSettingsStore(FilePath).Load();
        Assert.Equal("Ctrl+Alt+M", s.ToggleHotkey);
        Assert.False(s.StartWithWindows);
    }

    [Fact]
    public void SaveThenLoad_RoundTrips()
    {
        var store = new JsonSettingsStore(FilePath);
        store.Save(new AppSettings { StartWithWindows = true, ToggleHotkey = "Ctrl+Shift+K", Theme = "Dark" });

        AppSettings loaded = store.Load();
        Assert.True(loaded.StartWithWindows);
        Assert.Equal("Ctrl+Shift+K", loaded.ToggleHotkey);
        Assert.Equal("Dark", loaded.Theme);
        Assert.False(File.Exists(FilePath + ".tmp"));
    }

    [Fact]
    public void Load_CorruptFile_ReturnsDefaultsAndKeepsCopy()
    {
        Directory.CreateDirectory(_dir);
        File.WriteAllText(FilePath, "{ not json");

        AppSettings s = new JsonSettingsStore(FilePath).Load();

        Assert.Equal(AppSettings.CurrentVersion, s.Version);
        Assert.True(File.Exists(FilePath + ".bad"));
    }

    public void Dispose()
    {
        if (Directory.Exists(_dir)) Directory.Delete(_dir, recursive: true);
    }
}
```

## How to extend
1. **A second page (e.g. Profiles):** replace the window body with WPF-UI `NavigationView` + pages registered in DI. The pattern is in [[MVVM and Dependency Injection]] and [[Modern Windows Look and Fluent Design]].
2. **Your own tray instead of H.NotifyIcon:** keep the `TrayIconService` API (`Create`, `SetToolTip`, `Dispose`) and swap the body for `Wpf.Ui.Tray.Controls.NotifyIcon` (WPF-UI.Tray 4.3.0) or raw `Shell_NotifyIconW`. Re-add the icon on the `TaskbarCreated` message if you go raw. Code for both: [[Tray Startup Single Instance and Hotkeys]].
3. **Light/dark tray glyph:** read `SystemUsesLightTheme` under `HKCU\...\Themes\Personalize` and swap `IconSource`; listen for `SystemEvents.UserPreferenceChanged`. Same note.
4. **More hotkeys:** add ids to `AppIdentity`, settings properties, and a branch in `ShellService`'s `Pressed` handler. Never use low-level keyboard hooks ([[Antivirus False Positives]], [[Anti-Cheat Compatibility Checklist]]).
5. **Background work (polling a device, a folder, a web API):** add a `BackgroundService` and `services.AddHostedService<T>()`. Marshal UI updates through `Application.Current.Dispatcher`. See [[IPC and Background Workers]].
6. **Toasts:** see [[Notifications Settings Logging and System Integration]].
7. **Crash reports:** add Sentry with consent, as in [[Desktop Starter Template]].
8. **Release:** tag `v0.1.0` with [[Template - GitHub Actions Release Pipeline for a Windows App]].

## Checklist
- [ ] Renamed `MyTray`/`YourCompany` everywhere; `AppIdentity` values chosen and **frozen**.
- [ ] Real `app.ico` and `tray.ico` (16, 20, 24, 32 px at least for the tray).
- [ ] Closing the window hides it; tray **Quit** removes the icon instantly.
- [ ] Second launch focuses the first window; no second tray icon.
- [ ] Hotkey conflict shows the InfoBar instead of failing silently.
- [ ] Start with Windows is off by default; ticking it writes the Run value pointing at the Velopack stub.
- [ ] Logs appear in `%LOCALAPPDATA%\YourCompany\MyTray\logs`, settings in `settings.json` there.
- [ ] Installed with Setup.exe, updated to a newer tag, settings survived.
- [ ] Uninstall removes the Run value.
- [ ] `dotnet build -c Release` has zero warnings.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `CS7036` no argument given for parameter 'services' of 'App.App(IServiceProvider)' | App.xaml compiled as `ApplicationDefinition`, so WPF's generated `Main` calls `new App()` | Keep the `ApplicationDefinition Remove` + `Page Include` lines |
| `CS0017` more than one entry point | Same cause, if you also added a parameterless ctor | Same fix, or set `<StartupObject>MyTray.Program</StartupObject>` |
| `SYSLIB1062` project must be updated with AllowUnsafeBlocks | `[LibraryImport]` without unsafe enabled | `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` |
| App exits when the window closes | `ShutdownMode` default | `ShutdownMode="OnExplicitShutdown"` in App.xaml |
| Tray icon never appears | `TaskbarIcon` made in code but not forced | Call `ForceCreate(...)` after setting properties |
| Ghost tray icon after quitting | Icon not disposed | `ShellService.Quit` disposes `TrayIconService` before `Shutdown()` |
| `IOException: Cannot locate resource 'assets/tray.ico'` | Icon not a `Resource` | `<Resource Include="Assets\*.ico" />` and the exact pack URI |
| Settings/logs in `C:\Windows\System32` | Relative paths when started by the Run key | Use `AppPaths` (absolute) and `ContentRootPath = AppContext.BaseDirectory` |
| Hotkey never fires | Registered from a non-UI thread or window disposed | Register from the UI thread only; keep `HotkeyService` a singleton |
| `RegisterHotKey` returns false, error 1409 | Combo owned by another app | Shows "already used"; pick another |
| `appsettings.json` not found | Not copied to output | `<None Update="appsettings.json" CopyToOutputDirectory="PreserveNewest" />` |
| Updates never found | Running from `bin\` (not installed) or wrong `RepoUrl` | Test with Setup.exe; check the GitHub release has `releases.win.json` |
| Velopack hooks don't run | `VelopackApp.Build().Run()` not first in `Main` | Move it to line one |
| `NETSDK1031` self-contained requires a RuntimeIdentifier | `SelfContained` set without `-r` | Pass `-r win-x64 --self-contained` on publish only |
| `MVVMTK0045`/partial property errors | Old LangVersion or toolkit | C# 13+ (`LangVersion latest`) and CommunityToolkit.Mvvm 8.4+ |
| Exit hangs | Host stopped on the UI thread | Keep the `Task.Run(() => host.StopAsync(...))` line |
| `MSB4025` An XML comment cannot contain '--' | `--flag` written inside a `<!-- -->` comment | Reword the comment; no double dash inside XML comments |
| `CS2001` Source file '...BannedSymbols.txt' could not be found | Root `Directory.Build.props` adds it as `AdditionalFiles` | Copy `BannedSymbols.txt` from Solution Conventions |
| `EnableGenerateDocumentationFile` error in the test project | `tests/Directory.Build.props` sets `GenerateDocumentationFile=false` while IDE0005 is a warning | `<GenerateDocumentationFile>true</GenerateDocumentationFile>` in the test csproj |

## Build check (2026-11-28)
- **SDK:** .NET SDK 10.0.404 on Windows 11 (`global.json` 10.0.100 + `latestFeature`), with every root file from [[Template - .NET Solution Conventions]], including its global analyzers (Meziantou.Analyzer 2.0.250, BannedApiAnalyzers 4.14.0). Placeholder `.ico` files.
- **Commands:** the "Commands to create and run" block (except `dotnet run`), `dotnet restore`, `dotnet build -c Release`, `dotnet build -c Debug`, `dotnet test --solution MyTray.slnx` (Release and Debug), `dotnet list package --outdated`.
- **Result:** restore resolved every pinned version as written (no audit warnings). Release and Debug builds have 0 warnings and 0 errors. 12 of 12 tests passed in MTP mode.
- **What changed and why:**
  - `MyTray.csproj`: the comment had `--mainExe` in it. `--` is not allowed inside an XML comment, so the project would not load (`MSB4025`).
  - File tree and commands: added `BannedSymbols.txt` (missing gives `CS2001`) and `tests/Directory.Build.props`. Changed `dotnet new xunit3` to `xunit`, because xunit3 is not a built-in template.
  - `HotkeyGesture`: `[StructLayout(LayoutKind.Auto)]` (MA0008), `string.Equals(..., Ordinal)` (MA0006), and `int.TryParse(span, CultureInfo.InvariantCulture, out n)` (MA0011).
  - `SingleInstance.ArgumentsReceived` and `HotkeyService.Pressed` are now `EventHandler<T>` with `ArgumentsReceivedEventArgs` and `HotkeyPressedEventArgs` (MA0046). `ShellService` handlers were updated to match, and the `BeginInvoke` result is now discarded with `_ =` (MA0134).
  - Information-level logs with computed arguments are wrapped in `logger.IsEnabled(LogLevel.Information)` (CA1873, new in the .NET 10 analyzers).
  - `Program.cs`: added `formatProvider: CultureInfo.InvariantCulture` on both Serilog File sinks (CA1305). Host setup moved to `BuildHost`, because `Main` was over 60 lines (MA0051).
  - `StartupService`: CA1822 is suppressed with a justification on `IsEnabled` and `SetEnabled`, so it stays an injectable instance API. `SettingsViewModel.VersionText` became a get-only auto-property, because XAML needs an instance property (CA1822).
  - Test csproj: set `GenerateDocumentationFile=true` (see the last row of the table above).
- **Now proven by the compiler:** H.NotifyIcon `NoLeftClickDelay`, `LeftClickCommand`, `ForceCreate(enablesEfficiencyMode:)`, and `PopupActivationMode` in `H.NotifyIcon.Core` (removing that `using` gives `CS0103`). Velopack `GithubSource`, `UpdateManager` and `DownloadUpdatesAsync`. All WPF-UI XAML names in `MainWindow.xaml`. Metadata shows `InfoBar.IsOpen` uses plain `PropertyMetadata` and binds OneWay by default, so the read-only `HasHotkeyError` binding is valid (REA inspection of Wpf.Ui 4.3.0).
- **Still unverified:** the app was never launched. Not tested: the tray icon and menu, the hotkey, the single-instance pipe, theme switching, the Run key, the Velopack install/update/uninstall hooks, and the `vpk pack` block.

## Worked example
**Extend this template with a real feature: a per-app volume profile page.** Goal: when an app's window comes to the front (say a video-call app), MyTray applies that app's profile (here a system volume level); when the user leaves the app, it puts the default back. This is the core loop of any utility with per-app settings — audio, display, input or focus rules. The audio calls are in [[Hotkeys, Audio, Input and RGB]]; the same pattern for games (launchers, anti-cheat, fullscreen) is covered in [[Game Detection and Per-Game Profiles]].

Files added or touched:

| File | Change |
|---|---|
| `src/MyTray.Core/Profiles/AppProfile.cs` | new: one profile |
| `src/MyTray.Core/Profiles/ProfileMatcher.cs` | new: pure "which profile fits this exe?" logic |
| `src/MyTray.Core/Settings/AppSettings.cs` + `SettingsJsonContext.cs` | add `Profiles`, `DefaultVolume`, bump `CurrentVersion` to 2 |
| `src/MyTray/Shell/ForegroundWatcher.cs` | new: `SetWinEventHook(EVENT_SYSTEM_FOREGROUND)` |
| `src/MyTray/Services/IVolumeApplier.cs`, `ProfileService.cs` | new: apply/restore |
| `src/MyTray/ViewModels/ProfilesViewModel.cs`, `Views/ProfilesPage.xaml(.cs)` | new: the page |
| `Hosting/ServiceRegistration.cs`, `Shell/ShellService.cs`, `Views/MainWindow.xaml(.cs)` | wire it in |
| `tests/MyTray.Core.Tests/ProfileMatcherTests.cs` | new tests |

**Step 1 — the model (Core, no WPF).** Keep it a mutable class so the page can edit it in place, like `AppSettings`.

Not run — check before use.
```csharp
namespace MyTray.Core.Profiles;

/// <summary>One app: matched by its exe file name, e.g. "zoom.exe".</summary>
public sealed class AppProfile
{
    public string ExeName { get; set; } = "";          // file name only, compared case-insensitively
    public string DisplayName { get; set; } = "";
    public int Volume { get; set; } = 50;                // 0–100, the UI slider value
    public bool Enabled { get; set; } = true;
}
```

**Step 2 — settings schema v2.** Add two properties to `AppSettings`, bump the version, and register the new type with the JSON source generator. Old v1 files load fine because missing JSON fields keep their defaults; the migration block only documents the step.

Not run — check before use.
```csharp
// AppSettings.cs — changed lines only
public const int CurrentVersion = 2;
public int DefaultVolume { get; set; } = 50;
public List<AppProfile> Profiles { get; set; } = [];   // needs: using MyTray.Core.Profiles;

// SettingsJsonContext.cs — add next to [JsonSerializable(typeof(AppSettings))]
[JsonSerializable(typeof(List<AppProfile>))]

// JsonSettingsStore.Migrate — add above the existing catch-all line
if (s.Version < 2) { s.Profiles ??= []; s.Version = 2; }
```

**Step 3 — pure matching logic, so it is unit-testable.**

Not run — check before use.
```csharp
namespace MyTray.Core.Profiles;

public static class ProfileMatcher
{
    /// <summary>Returns the enabled profile whose ExeName equals the file name of <paramref name="exePath"/>.</summary>
    public static AppProfile? Match(IEnumerable<AppProfile> profiles, string? exePath)
    {
        if (string.IsNullOrWhiteSpace(exePath)) return null;
        string file = Path.GetFileName(exePath);
        return profiles.FirstOrDefault(p => p.Enabled &&
            string.Equals(p.ExeName, file, StringComparison.OrdinalIgnoreCase));
    }

    /// <summary>Accepts "C:\Apps\zoom.exe" or "zoom.exe"; returns "zoom.exe", or null if it isn't an .exe.</summary>
    public static string? NormaliseExeName(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return null;
        string file = Path.GetFileName(input.Trim().Trim('"'));
        return file.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? file : null;
    }
}
```

**Step 4 — watch the foreground window.** `SetWinEventHook` with `WINEVENT_OUTOFCONTEXT` needs no DLL injection and no admin, so it is anti-cheat friendly ([[Anti-Cheat Compatibility Checklist]]). The callback runs on the thread that installed the hook, which must pump messages — the WPF UI thread does. Keep the delegate in a field or the GC collects it and the app crashes later. Use `QueryFullProcessImageName` with `PROCESS_QUERY_LIMITED_INFORMATION`: `Process.MainModule` throws for elevated and protected processes.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

namespace MyTray.Shell;

public sealed class ForegroundChangedEventArgs(string? exePath) : EventArgs
{
    public string? ExePath { get; } = exePath;
}

/// <summary>Raises ForegroundChanged (on the UI thread) when another app's window comes to the front.</summary>
public sealed partial class ForegroundWatcher : IDisposable
{
    private const uint EventSystemForeground = 0x0003;
    private const uint WinEventOutOfContext = 0x0000;
    private const uint ProcessQueryLimitedInformation = 0x1000;

    private readonly WinEventProc _callback;   // field: stops the GC collecting the delegate
    private nint _hook;

    public ForegroundWatcher() => _callback = OnWinEvent;

    public event EventHandler<ForegroundChangedEventArgs>? ForegroundChanged;

    public void Start()   // call on the UI thread
    {
        if (_hook != 0) return;
        _hook = SetWinEventHook(EventSystemForeground, EventSystemForeground, 0,
            Marshal.GetFunctionPointerForDelegate(_callback), 0, 0, WinEventOutOfContext);
    }

    private void OnWinEvent(nint hook, uint evt, nint hwnd, int idObject, int idChild, uint thread, uint time)
    {
        if (hwnd == 0) return;
        _ = GetWindowThreadProcessId(hwnd, out uint pid);
        ForegroundChanged?.Invoke(this, new ForegroundChangedEventArgs(TryGetExePath(pid)));
    }

    private static string? TryGetExePath(uint pid)
    {
        nint h = OpenProcess(ProcessQueryLimitedInformation, false, pid);
        if (h == 0) return null;   // e.g. a protected system process
        try
        {
            char[] buffer = new char[1024];
            int size = buffer.Length;
            return QueryFullProcessImageNameW(h, 0, buffer, ref size) ? new string(buffer, 0, size) : null;
        }
        finally { CloseHandle(h); }
    }

    public void Dispose()
    {
        if (_hook != 0) { UnhookWinEvent(_hook); _hook = 0; }
    }

    [UnmanagedFunctionPointer(CallingConvention.Winapi)]
    private delegate void WinEventProc(nint hook, uint evt, nint hwnd, int idObject, int idChild, uint thread, uint time);

    [LibraryImport("user32.dll")]
    private static partial nint SetWinEventHook(uint min, uint max, nint hmod, nint proc, uint pid, uint tid, uint flags);
    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool UnhookWinEvent(nint hook);
    [LibraryImport("user32.dll")]
    private static partial uint GetWindowThreadProcessId(nint hwnd, out uint pid);
    [LibraryImport("kernel32.dll", SetLastError = true)]
    private static partial nint OpenProcess(uint access, [MarshalAs(UnmanagedType.Bool)] bool inherit, uint pid);
    [LibraryImport("kernel32.dll", StringMarshalling = StringMarshalling.Utf16)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool QueryFullProcessImageNameW(nint h, uint flags, [Out] char[] name, ref int size);
    [LibraryImport("kernel32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool CloseHandle(nint h);
}
```

**Step 5 — apply and restore.** Hide the platform code behind an interface so the service is testable and the Windows Core Audio (`IAudioEndpointVolume`) code lives elsewhere ([[Hotkeys, Audio, Input and RGB]] covers the real calls). Only call the audio API when the value actually changes: alt-tabbing fires many foreground events.

Not run — check before use.
```csharp
using Microsoft.Extensions.Logging;
using MyTray.Core.Profiles;
using MyTray.Core.Settings;
using MyTray.Shell;

namespace MyTray.Services;

public interface IVolumeApplier
{
    void Apply(int volume);   // 0–100
}

/// <summary>Placeholder until the real Core Audio code is added: logs only.</summary>
public sealed class LoggingVolumeApplier(ILogger<LoggingVolumeApplier> logger) : IVolumeApplier
{
    public void Apply(int volume) => logger.LogInformation("Volume -> {Value}", volume);
}

public sealed class ProfileService(ForegroundWatcher watcher, IVolumeApplier applier, AppSettings settings) : IDisposable
{
    private int? _current;

    public AppProfile? Active { get; private set; }
    public event EventHandler? ActiveChanged;

    public void Start()
    {
        watcher.ForegroundChanged += OnForegroundChanged;
        watcher.Start();
    }

    private void OnForegroundChanged(object? sender, ForegroundChangedEventArgs e)
    {
        // Ignore our own window, so opening the settings page doesn't flip the profile back.
        if (string.Equals(e.ExePath, Environment.ProcessPath, StringComparison.OrdinalIgnoreCase)) return;

        AppProfile? match = ProfileMatcher.Match(settings.Profiles, e.ExePath);
        int target = match?.Volume ?? settings.DefaultVolume;
        if (target != _current) { applier.Apply(target); _current = target; }
        if (!ReferenceEquals(match, Active)) { Active = match; ActiveChanged?.Invoke(this, EventArgs.Empty); }
    }

    public void Dispose()
    {
        watcher.ForegroundChanged -= OnForegroundChanged;
        watcher.Dispose();
        applier.Apply(settings.DefaultVolume);   // never leave the system at an app's level after Quit
    }
}
```

**Step 6 — the view model.** Same `_store.Save(_settings)` pattern as `SettingsViewModel`.

Not run — check before use.
```csharp
using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using MyTray.Core.Profiles;
using MyTray.Core.Settings;

namespace MyTray.ViewModels;

public sealed partial class ProfilesViewModel(AppSettings settings, ISettingsStore store) : ObservableObject
{
    public ObservableCollection<AppProfile> Profiles { get; } = new(settings.Profiles);

    [ObservableProperty] public partial string NewExe { get; set; } = "";
    [ObservableProperty] public partial string? Error { get; set; }
    [ObservableProperty] public partial AppProfile? Selected { get; set; }

    [RelayCommand]
    private void Add()
    {
        string? exe = ProfileMatcher.NormaliseExeName(NewExe);
        if (exe is null) { Error = "Enter an app .exe name, e.g. zoom.exe, or paste its full path."; return; }
        if (Profiles.Any(p => string.Equals(p.ExeName, exe, StringComparison.OrdinalIgnoreCase)))
        { Error = $"{exe} already has a profile."; return; }

        var profile = new AppProfile { ExeName = exe, DisplayName = Path.GetFileNameWithoutExtension(exe) };
        Profiles.Add(profile);
        Selected = profile;
        NewExe = "";
        Error = null;
        Save();
    }

    [RelayCommand]
    private void Remove(AppProfile? profile)
    {
        if (profile is null) return;
        Profiles.Remove(profile);
        Save();
    }

    [RelayCommand]
    private void Save()
    {
        settings.Profiles = [.. Profiles];
        store.Save(settings);
    }
}
```

**Step 7 — the page and wiring.** A `UserControl` hosted in a `TabControl` keeps the change small; move to WPF-UI `NavigationView` once you have three or more pages ([[Modern Windows Look and Fluent Design]]). Save on slider release (`Thumb.DragCompleted` or a Save button), not on every tick.

Not run — check before use.
```xml
<!-- Views/ProfilesPage.xaml -->
<UserControl x:Class="MyTray.Views.ProfilesPage"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml">
  <DockPanel Margin="24,8,24,24">
    <StackPanel DockPanel.Dock="Top" Orientation="Horizontal" Margin="0,0,0,8">
      <ui:TextBox Width="260" Text="{Binding NewExe, UpdateSourceTrigger=PropertyChanged}"
                  PlaceholderText="zoom.exe or full path" AutomationProperties.Name="App exe" />
      <ui:Button Margin="8,0,0,0" Appearance="Primary" Content="Add app" Command="{Binding AddCommand}" />
    </StackPanel>
    <TextBlock DockPanel.Dock="Top" Text="{Binding Error}" Foreground="OrangeRed" TextWrapping="Wrap" />
    <StackPanel DockPanel.Dock="Bottom" Orientation="Horizontal" Margin="0,8,0,0">
      <ui:Button Content="Save" Command="{Binding SaveCommand}" />
      <ui:Button Margin="8,0,0,0" Content="Remove" Command="{Binding RemoveCommand}"
                 CommandParameter="{Binding Selected}" />
    </StackPanel>
    <ListView ItemsSource="{Binding Profiles}" SelectedItem="{Binding Selected}">
      <ListView.ItemTemplate>
        <DataTemplate>
          <Grid Margin="0,4">
            <Grid.ColumnDefinitions>
              <ColumnDefinition Width="Auto" /><ColumnDefinition Width="160" /><ColumnDefinition Width="*" /><ColumnDefinition Width="40" />
            </Grid.ColumnDefinitions>
            <CheckBox IsChecked="{Binding Enabled}" AutomationProperties.Name="Enabled" />
            <TextBlock Grid.Column="1" Text="{Binding ExeName}" VerticalAlignment="Center" />
            <Slider Grid.Column="2" Minimum="0" Maximum="100" Value="{Binding Volume}"
                    IsSnapToTickEnabled="True" TickFrequency="1" AutomationProperties.Name="Volume" />
            <TextBlock Grid.Column="3" Text="{Binding Volume}" HorizontalAlignment="Right" />
          </Grid>
        </DataTemplate>
      </ListView.ItemTemplate>
    </ListView>
  </DockPanel>
</UserControl>
```

Not run — check before use.
```csharp
// Views/ProfilesPage.xaml.cs
namespace MyTray.Views;
public partial class ProfilesPage : System.Windows.Controls.UserControl
{
    public ProfilesPage() => InitializeComponent();
}

// MainWindow.xaml: wrap the existing ScrollViewer (Grid.Row="1") like this
//   <TabControl Grid.Row="1">
//     <TabItem Header="Settings"> ...existing ScrollViewer, without Grid.Row... </TabItem>
//     <TabItem Header="App profiles"><views:ProfilesPage x:Name="ProfilesHost" /></TabItem>
//   </TabControl>
// with xmlns:views="clr-namespace:MyTray.Views"

// MainWindow.xaml.cs: take the second view model and hand it to the page
public MainWindow(SettingsViewModel viewModel, ProfilesViewModel profiles)
{
    InitializeComponent();
    DataContext = viewModel;
    ProfilesHost.DataContext = profiles;
    SystemThemeWatcher.Watch(this);
}

// ServiceRegistration.AddMyTray: add
services.AddSingleton<ForegroundWatcher>();
services.AddSingleton<IVolumeApplier, LoggingVolumeApplier>();
services.AddSingleton<ProfileService>();
services.AddSingleton<ProfilesViewModel>();

// ShellService: inject ProfileService profiles; at the end of Start(): profiles.Start();
// in Dispose(), before tray.Dispose(): profiles.Dispose();
// optional: profiles.ActiveChanged += (_, _) => tray.SetToolTip(profiles.Active is { } p
//               ? $"{AppIdentity.DisplayName} – {p.DisplayName}" : AppIdentity.DisplayName);
```

**Step 8 — tests.** The matcher is pure, so it gets real tests; the hook is checked by hand.

Not run — check before use.
```csharp
using MyTray.Core.Profiles;

namespace MyTray.Core.Tests;

public sealed class ProfileMatcherTests
{
    private static readonly AppProfile Zoom = new() { ExeName = "zoom.exe", Volume = 80 };
    private static readonly AppProfile Off = new() { ExeName = "spotify.exe", Enabled = false };

    [Theory]
    [InlineData(@"C:\Users\sam\AppData\Roaming\Zoom\bin\Zoom.exe")]
    [InlineData("ZOOM.EXE")]
    public void Match_ByFileName_IgnoresCaseAndFolder(string path) =>
        Assert.Same(Zoom, ProfileMatcher.Match([Zoom, Off], path));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(@"C:\Users\sam\AppData\Roaming\Spotify\Spotify.exe")]   // disabled profile
    [InlineData(@"C:\Windows\explorer.exe")]
    public void Match_NoEnabledProfile_ReturnsNull(string? path) =>
        Assert.Null(ProfileMatcher.Match([Zoom, Off], path));

    [Theory]
    [InlineData("\"C:\\Apps\\app.exe\"", "app.exe")]
    [InlineData("notes.txt", null)]
    public void NormaliseExeName_Works(string input, string? expected) =>
        Assert.Equal(expected, ProfileMatcher.NormaliseExeName(input));
}
```

**Manual test:** run `dotnet run --project src/MyTray`, add `notepad.exe` at 90, focus Notepad → the log shows `Volume -> 90`; focus Explorer → `Volume -> 50`; Quit → `Volume -> 50` again. Then swap `LoggingVolumeApplier` for the real one.

**Watch for:** apps that open their main window from a second exe (launchers, updaters, multi-process browsers — let users add more than one exe per profile later); apps that briefly lose focus to a pop-up or splash screen (add a 300–500 ms debounce if the volume jumps); and elevated apps, where `OpenProcess` can still succeed with limited rights but the hook never sees UIPI-blocked windows **(unverified for every case, including anti-cheat-protected games)**.

## What great looks like
Added 2026-12-01; not part of the 2026-11-28 build check.

- [ ] Starts to the tray in < 1 s, uses ≈ 0% CPU and < ~60 MB RAM idle; no timers running while nothing happens.
- [ ] Single instance: a second launch shows the existing window (named pipe or mutex + message).
- [ ] Tray icon is crisp at 100–200% scaling and in light and dark taskbars; tooltip says the app name and state.
- [ ] Left click opens the flyout next to the tray; right click shows a short menu (open, settings, pause, quit).
- [ ] Global hotkey configurable, conflicts reported, and works after sleep/resume.
- [ ] Start with Windows is opt-in and uses the per-user Run key or a startup task; uninstall removes it.
- [ ] Settings saved atomically; corrupt settings fall back to defaults with a log entry.
- [ ] Notifications are useful and rare; a "do not disturb" toggle exists.
- [ ] Signed build, crash logs in `%LOCALAPPDATA%`, diagnostics export ([[Reusable Feature Blueprints]]).
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], Windows section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Using `System.Windows.Forms.NotifyIcon` plus a hidden WPF window hack without disposing | Ghost tray icons after exit | Dispose the icon on shutdown (the template's tray service) |
| Polling with `DispatcherTimer` every 100 ms | Battery drain, CPU wake-ups | OS events (WinEvent hooks, `SystemEvents`) |
| `Application.Current.Shutdown()` from a background thread | Crash or hang | Dispatch to the UI thread |
| Registering hotkeys without unregistering | Hotkey stays taken after crash/restart issues | Unregister on exit; handle registration failure |
| Writing settings next to the exe | Fails under Program Files | `%APPDATA%` or `%LOCALAPPDATA%` |
| Showing a window on startup when launched by "start with Windows" | Annoying | Check a `--minimized` argument |
| `ShowInTaskbar` true for the flyout | Taskbar clutter | Flyout as a tool window without a taskbar button |

## Pitfalls
- **Changing `AppIdentity` or the Velopack `packId` after release** breaks single instance, the Run key and updates for existing users.
- **Hide-to-tray surprise.** Tell users once ("My Tray is still running in the tray") the first time they close the window.
- **Saving settings from the constructor.** The `_loading` flag stops the `On…Changed` hooks from writing during start-up.
- **Doing slow work in `OnStartup`.** The tray icon should appear in well under a second; push update checks and scans to background tasks ([[Performance and Startup Time for Desktop Apps]]).
- **Letting exceptions from background tasks vanish.** Every fire-and-forget (`_ = ...`) wraps its own try/catch and logs.
- **Pinning a deprecated WPF-UI version.** 4.0.0–4.2.0 are marked deprecated for critical bugs on NuGet; use 4.3.0.

## FAQ
**Can I target .NET 8 instead of .NET 10?**
Yes, but .NET 8 support ends on 2026-11-10, so a new product should start on .NET 10 (LTS, supported to 2028-11). On .NET 8 you lose `System.Threading.Lock` (use `object`), C# 14 partial properties (use `[ObservableProperty]` fields) and the 10.0.x hosting packages.

**How do I rename MyTray?**
Replace `MyTray` and `YourCompany` in file names, namespaces, csproj `AssemblyName`/`RootNamespace`, `AppIdentity`, `AppPaths`, `app.manifest` and the `vpk pack --packId`. Do it before the first public release; `AppIdentity` and `packId` are frozen after that.

**Where do settings and logs live?**
`%LOCALAPPDATA%\YourCompany\MyTray\settings.json` and `...\logs\`. The install folder (`%LOCALAPPDATA%\YourCompany.MyTray\current\`) is replaced on every update, so nothing the user changes may live there.

**Why H.NotifyIcon and not WinForms `NotifyIcon`?**
H.NotifyIcon gives WPF context menus that follow the theme, a left-click command without the double-click delay, and efficiency mode. WinForms `NotifyIcon` works but pulls in `UseWindowsForms` and draws old-style menus. See [[Tray Startup Single Instance and Hotkeys]].

**Does this app need admin rights?**
No. The manifest is `asInvoker`, the Run key is per-user (HKCU) and RegisterHotKey works unelevated. If one feature truly needs admin, put it in a separate elevated helper exe, never elevate the tray app.

**Will anti-cheat flag it?**
Not by design: no DLL injection, no low-level keyboard hook, no reading game memory. Foreground detection with `SetWinEventHook(WINEVENT_OUTOFCONTEXT)` is passive. Sign the exe and read [[Anti-Cheat Compatibility Checklist]] and [[Antivirus False Positives]].

**How do I add a second page?**
Follow the [[#Worked example]]: a `UserControl` in a `TabControl` for two pages, WPF-UI `NavigationView` for three or more.

**Can it run without Velopack (portable zip)?**
Yes. `UpdateService.IsInstalled` is false outside an install, so updates switch off and the Settings page says so. `StartupService` falls back to the current exe path.

**Why is `App.xaml` a `Page`?**
So WPF doesn't generate its own `Main` calling `new App()`; this template's `Program.Main` creates `App(IServiceProvider)` itself. See the first rows of [[#Common errors and fixes]].

## Unverified / changes fast
- Runtime behaviour: built but never run. This covers tray click and menu, the hotkey, second-instance forwarding, the Run key and the Velopack update flow ([[#Build check (2026-11-28)]]).
- `dotnet new xunit3` is not built into SDK 10.0.404 (it needs the `xunit.v3.templates` package). This note uses `dotnet new xunit` and replaces the csproj.
- H.NotifyIcon.Wpf 2.5.0 beta exists. Re-check the tray API when it goes stable.
- Velopack 1.3 is still prerelease (1.3.39, 2026-10-17); when it goes stable, check hook and signing changes.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI tray apps to compare shell code with (PowerToys-style tray, settings and hotkey patterns).
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — overlay and per-app/per-game profile tools: study how they detect the foreground app and restore state.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how bigger desktop apps split UI, services and background work.
- [[Postmortems - Supply Chain and Update Failures]] — why the update path and signing deserve tests before 1.0.
- https://github.com/lepoco/wpfui — WPF-UI source, samples and the `NavigationView` gallery.
- https://github.com/HavenDV/H.NotifyIcon — tray icon library used here.
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook — `SetWinEventHook`, out-of-context callbacks need a message loop (used in the worked example).
- https://docs.velopack.io/ — install layout, hooks and update API.

## Sources
- https://www.nuget.org/packages/H.NotifyIcon.Wpf — 2.4.1, net10.0-windows7.0 + net462 (checked 2026-11-28)
- https://github.com/HavenDV/H.NotifyIcon — XAML properties, `ForceCreate`, efficiency-mode API (checked 2026-11-28)
- https://www.nuget.org/packages/WPF-UI — 4.3.0 (2026-05-04); 4.0.0–4.2.0 deprecated (checked 2026-11-28)
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 (checked 2026-11-28)
- https://www.nuget.org/packages/Velopack — 1.2.161 stable, 1.3.39 prerelease (checked 2026-11-28)
- https://www.nuget.org/packages/Microsoft.Extensions.Hosting — 10.0.15 (checked 2026-11-28)
- https://www.nuget.org/packages/Serilog.Extensions.Hosting — 10.0.0 for .NET 10 (checked 2026-11-28)
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey — `MOD_NOREPEAT`, F12 reserved (via [[Tray Startup Single Instance and Hotkeys]], checked 2026-11-27)
- https://docs.velopack.io/getting-started/csharp — `VelopackApp.Build().Run()` first (via [[Desktop Starter Template]])

## Related
- [[Template - .NET Solution Conventions]] · [[Template - GitHub Actions Release Pipeline for a Windows App]] · [[Template - WinUI 3 App]]
- [[Desktop Starter Template]] · [[Windows Desktop Stack Picks]] · [[Tray Startup Single Instance and Hotkeys]]
- [[MVVM and Dependency Injection]] · [[Testing MVVM View Models]] · [[Modern Windows Look and Fluent Design]]
- [[Auto-Update Options]] · [[Code Signing and SmartScreen]] · [[Notifications Settings Logging and System Integration]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Hotkeys, Audio, Input and RGB]]
- [[Template - Stream Deck Plugin]] — control the tray app from Stream Deck keys · [[Template - Avalonia App]] — cross-platform alternative
