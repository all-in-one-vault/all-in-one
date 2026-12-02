---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, dotnet, winui3, windows-app-sdk, mvvm]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "File-by-file WinUI 3 app on Windows App SDK 2.7 and .NET 10: one csproj that builds unpackaged (Velopack) or packaged (MSIX/Store) from a single switch, custom Main with single-instance redirection, Generic Host + DI, testable view models in a Core project, NavigationView + TitleBar, Mica, JSON settings and theme switching."
use-when: ["starting a window-first Windows 11 app in WinUI 3", "deciding packaged (MSIX/Store) vs unpackaged (Velopack) for WinUI", "wiring DI, navigation and MVVM into WinUI 3", "making WinUI 3 single-instance with AppInstance redirection", "fixing CS0017, missing Windows App Runtime or ms-appx errors in WinUI"]
stack: [csharp, dotnet, winui3, windows-app-sdk, communitytoolkit-mvvm, velopack, msix]
level: intermediate
---

# Template - WinUI 3 App

A complete WinUI 3 app called **MyApp** with a Home page and a Settings page, left `NavigationView`, the WinUI `TitleBar` control, Mica, a theme switch and settings saved as JSON. The same csproj builds **unpackaged** (self-contained, shipped with Velopack) by default, or **packaged** (MSIX for the Microsoft Store) with `-p:Packaged=true`.

> [!summary] TL;DR
> - **Versions (checked 2026-11-28):** Microsoft.WindowsAppSDK **2.7.0** (2026-11-17, 2.x serviced to 2027-04-29), Microsoft.Windows.SDK.BuildTools 10.0.28000.2957, CommunityToolkit.Mvvm 8.4.2, Microsoft.Extensions.Hosting 10.0.15, Velopack 1.2.161.
> - **One switch:** `Packaged=false` → `WindowsPackageType=None` + `WindowsAppSDKSelfContained=true` + Velopack. `Packaged=true` → MSIX, `PACKAGED` constant, no Velopack, settings in `ApplicationData`.
> - **Own `Main`** (`DISABLE_XAML_GENERATED_MAIN`) so Velopack and single-instance redirection run before any XAML.
> - **View models live in a plain `net10.0` Core project** with `INavigationService`/`IThemeService` interfaces, so they're unit-testable without WinUI.
> - Use **partial properties** with `[ObservableProperty]` (fields trigger `MVVMTK0045` under WinUI's AOT/WinRT rules). Set `ExtendsContentIntoTitleBar` **in code**, not XAML.
> - Build the app project with a platform: `-p:Platform=x64`; add `-r win-arm64` for ARM64 and `-r win-x64` for packaged builds. Build the `.slnx` **without** `-p:Platform` (it only has Any CPU; the app still gets the host RID).

## Use this note when
- The app is window-first (dashboards, editors, a flagship product) and the Windows 11 look matters most.
- You need to ship in the Microsoft Store as MSIX and outside it with an installer, from one codebase.

Read instead:
- A tray-first utility → [[Template - WPF Tray Utility]] (WPF + WPF-UI is lighter and supports tray better).
- Why WinUI vs WPF vs Avalonia → [[Windows Desktop Stack Picks]], [[Cross-Platform Desktop Frameworks Compared]].
- Fluent design, Mica rules, typography → [[Modern Windows Look and Fluent Design]].
- Packaging trade-offs (MSIX vs Velopack vs Inno) → [[Packaging and Installers]].

## What's different from [[Desktop Starter Template]]
- The starter only sketches a WinUI variant of the App csproj and `Main`. This note is a whole app: csproj with a packaged/unpackaged switch, `Package.appxmanifest`, the STA-safe redirection helper from Microsoft's single-instance doc, navigation, pages, view models, theme service and tests.
- Uses the stable **WinUI `TitleBar` control** (its drag-region behaviour changed in Windows App SDK 2.1.3) instead of a hand-made title-bar Grid.
- Core/Tests split for view models; no Platform/Elevated projects (add them from the starter if you need Win32 calls).

## Decision guide: packaged or unpackaged

| If… | Build | Why |
|---|---|---|
| You sell outside the Store, want Setup.exe + auto-update | **Unpackaged** (default) | Velopack updates, no MSIX signing rules, works like WPF |
| You list in the Microsoft Store | **Packaged** | Store installs, updates and signs MSIX for you |
| You need package identity (share target, startup task, some notifications) without the Store | Packaged sideload, or "packaged with external location" | Identity-gated APIs; see [[Notifications Settings Logging and System Integration]] |
| Both | Build twice from this csproj | Settings path and update code switch on `PACKAGED` |

## File tree

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```text
MyApp/
├─ global.json, Directory.Build.props, Directory.Build.targets, .editorconfig,
│  nuget.config, .gitignore, BannedSymbols.txt   # from Solution Conventions
├─ Directory.Packages.props                       # Conventions file + the WinUI lines below
├─ MyApp.slnx                                     # dotnet new sln -n MyApp --format slnx
├─ src/
│  ├─ MyApp.Core/                         # net10.0, no WinUI: unit-testable
│  │  ├─ MyApp.Core.csproj
│  │  ├─ Abstractions/INavigationService.cs, IThemeService.cs, PageKeys.cs
│  │  ├─ Settings/AppSettings.cs, ISettingsStore.cs, JsonSettingsStore.cs, SettingsJsonContext.cs
│  │  └─ ViewModels/HomeViewModel.cs, SettingsViewModel.cs
│  └─ MyApp/                              # WinUI 3 app
│     ├─ MyApp.csproj
│     ├─ app.manifest
│     ├─ Package.appxmanifest             # used only when Packaged=true
│     ├─ Properties/launchSettings.json
│     ├─ Assets/app.ico, Square44x44Logo.png, Square150x150Logo.png, Wide310x150Logo.png,
│     │         StoreLogo.png, SplashScreen.png   # binary images; make your own
│     ├─ Program.cs
│     ├─ App.xaml, App.xaml.cs
│     ├─ MainWindow.xaml, MainWindow.xaml.cs
│     ├─ Services/AppIdentity.cs, AppPaths.cs, NavigationService.cs, ThemeService.cs
│     └─ Views/HomePage.xaml(.cs), SettingsPage.xaml(.cs)
└─ tests/
   ├─ Directory.Build.props               # from Solution Conventions (xunit.v3, MTP)
   └─ MyApp.Core.Tests/
      ├─ MyApp.Core.Tests.csproj
      └─ ViewModelTests.cs
```

## Commands to create and run

Not run — check before use.
```powershell
mkdir MyApp; cd MyApp
# Root files from [[Template - .NET Solution Conventions]] first.
dotnet new install Microsoft.WindowsAppSDK.WinUI.CSharp.Templates   # template pack name unverified; or use VS "Blank App, Packaged (WinUI 3 in Desktop)"
dotnet new winui -n MyApp -o src/MyApp                                # template short name unverified
dotnet new classlib -n MyApp.Core -o src/MyApp.Core
dotnet new xunit3 -n MyApp.Core.Tests -o tests/MyApp.Core.Tests   # not built into the SDK: run `dotnet new install xunit.v3.templates` first, or use `dotnet new xunit` and paste the test csproj below
dotnet new sln -n MyApp --format slnx
dotnet sln MyApp.slnx add src/MyApp src/MyApp.Core tests/MyApp.Core.Tests
# Overwrite the generated files with the ones below; delete anything not in the tree.

# Whole solution (no -p:Platform here: the .slnx has no x64 platform -> MSB4126)
dotnet build MyApp.slnx -c Release

# Unpackaged (default): run straight from the CLI
dotnet build src/MyApp -c Debug -p:Platform=x64
dotnet run --project src/MyApp -p:Platform=x64
dotnet build src/MyApp -c Release -p:Platform=ARM64 -r win-arm64   # non-host arch needs the RID too

# Packaged build (needs -r, or PublishReadyToRun fails with NETSDK1094)
dotnet build src/MyApp -c Release -p:Platform=x64 -r win-x64 -p:Packaged=true

# Tests
dotnet test --solution MyApp.slnx

# Unpackaged release for Velopack
dotnet publish src/MyApp -c Release -r win-x64 -p:Platform=x64 -p:Version=0.1.0 -o publish/win-x64
vpk pack --packId YourCompany.MyApp --packVersion 0.1.0 --packDir publish/win-x64 --mainExe MyApp.exe --outputDir Releases

# Packaged MSIX, unsigned sideload layout in src/MyApp/artifacts/msix/MyApp_1.0.0.0_x64_Test/
# (sideload needs a trusted cert to install). MSBuildTreatWarningsAsErrors=false only because
# the MSIX targets warn "mspdbcmf.exe could not be found" without Visual Studio's C++ tools.
dotnet publish src/MyApp -c Release -r win-x64 -p:Platform=x64 -p:Packaged=true `
  -p:GenerateAppxPackageOnBuild=true -p:AppxPackageSigningEnabled=false `
  -p:MSBuildTreatWarningsAsErrors=false -p:AppxPackageDir=artifacts\msix\
```
If no CLI template is available, create the project in Visual Studio ("Blank App, Packaged (WinUI 3 in Desktop)") and then replace its files with these. The build, test and publish lines above were run on 2026-11-28 (see Build check); `dotnet new install`/`dotnet new winui`, `dotnet run` and `vpk pack` were not. A Store `.msixupload` (`-p:UapAppxPackageBuildMode=StoreUpload`) **fails from the CLI** without Visual Studio; use Visual Studio's "Package and Publish" wizard for Store uploads.

## Root: `Directory.Packages.props` additions

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- Microsoft.Extensions.Hosting, Serilog, Serilog.Extensions.Hosting and Serilog.Sinks.File
     are already in the Conventions file; listing them twice gives NU1506 (an error in Release). -->
<ItemGroup Label="WinUI">
  <PackageVersion Include="Microsoft.WindowsAppSDK" Version="2.7.0" />
  <PackageVersion Include="Microsoft.Windows.SDK.BuildTools" Version="10.0.28000.2957" />
  <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.2" />
  <PackageVersion Include="Velopack" Version="1.2.161" />
</ItemGroup>
```

## Core project

### `src/MyApp.Core/MyApp.Core.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <RootNamespace>MyApp.Core</RootNamespace>
    <IsAotCompatible>true</IsAotCompatible>     <!-- WinUI apps may be trimmed later; keep Core clean -->
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="CommunityToolkit.Mvvm" />
  </ItemGroup>
</Project>
```

### `src/MyApp.Core/Abstractions/INavigationService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyApp.Core.Abstractions;

public interface INavigationService
{
    bool CanGoBack { get; }
    bool NavigateTo(string pageKey, object? parameter = null);
    void GoBack();
}
```

### `src/MyApp.Core/Abstractions/IThemeService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyApp.Core.Abstractions;

public enum AppTheme { System = 0, Light = 1, Dark = 2 }

public interface IThemeService
{
    AppTheme Current { get; }
    void Apply(AppTheme theme);
}
```

### `src/MyApp.Core/Abstractions/PageKeys.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyApp.Core.Abstractions;

public static class PageKeys
{
    public const string Home = "home";
    public const string Settings = "settings";
}
```

### `src/MyApp.Core/Settings/AppSettings.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using MyApp.Core.Abstractions;

namespace MyApp.Core.Settings;

public sealed class AppSettings
{
    public const int CurrentVersion = 1;

    public int Version { get; set; } = CurrentVersion;
    public AppTheme Theme { get; set; } = AppTheme.System;
    public string? DisplayName { get; set; }
    public int WindowWidth { get; set; } = 1100;
    public int WindowHeight { get; set; } = 720;
}
```

### `src/MyApp.Core/Settings/ISettingsStore.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyApp.Core.Settings;

public interface ISettingsStore
{
    AppSettings Load();               // never throws; defaults on missing/corrupt file
    void Save(AppSettings settings);  // atomic temp-file-then-move
}
```

### `src/MyApp.Core/Settings/SettingsJsonContext.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Text.Json.Serialization;

namespace MyApp.Core.Settings;

[JsonSourceGenerationOptions(WriteIndented = true,
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    UseStringEnumConverter = true)]
[JsonSerializable(typeof(AppSettings))]
public sealed partial class SettingsJsonContext : JsonSerializerContext
{
}
```

### `src/MyApp.Core/Settings/JsonSettingsStore.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Text.Json;

namespace MyApp.Core.Settings;

public sealed class JsonSettingsStore(string path) : ISettingsStore
{
    private readonly Lock _gate = new();

    public AppSettings Load()
    {
        lock (_gate)
        {
            if (!File.Exists(path)) return new AppSettings();
            try
            {
                using FileStream stream = File.OpenRead(path);
                AppSettings s = JsonSerializer.Deserialize(stream, SettingsJsonContext.Default.AppSettings) ?? new AppSettings();
                if (s.Version < AppSettings.CurrentVersion) s.Version = AppSettings.CurrentVersion;   // add migrations here
                return s;
            }
            catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
            {
                try { File.Copy(path, path + ".bad", overwrite: true); } catch (IOException) { }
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
}
```

### `src/MyApp.Core/ViewModels/HomeViewModel.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;

namespace MyApp.Core.ViewModels;

public sealed partial class HomeViewModel : ObservableObject
{
    private readonly INavigationService _navigation;
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;

    public HomeViewModel(INavigationService navigation, AppSettings settings, ISettingsStore store)
    {
        _navigation = navigation;
        _settings = settings;
        _store = store;
        Name = settings.DisplayName ?? "";
        Greeting = "";
    }

    public ObservableCollection<string> History { get; } = [];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(GreetCommand))]
    public partial string Name { get; set; }

    [ObservableProperty] public partial string Greeting { get; set; }

    private bool CanGreet() => !string.IsNullOrWhiteSpace(Name);

    [RelayCommand(CanExecute = nameof(CanGreet))]
    private void Greet()
    {
        Greeting = $"Hello, {Name.Trim()}!";
        History.Insert(0, Greeting);
        if (History.Count > 10) History.RemoveAt(History.Count - 1);
        _settings.DisplayName = Name.Trim();
        _store.Save(_settings);
    }

    [RelayCommand]
    private void OpenSettings() => _navigation.NavigateTo(PageKeys.Settings);
}
```

### `src/MyApp.Core/ViewModels/SettingsViewModel.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;

namespace MyApp.Core.ViewModels;

public sealed partial class SettingsViewModel : ObservableObject
{
    private readonly IThemeService _theme;
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;

    public SettingsViewModel(IThemeService theme, AppSettings settings, ISettingsStore store)
    {
        _theme = theme;
        _settings = settings;
        _store = store;
        ThemeIndex = (int)settings.Theme;   // OnThemeIndexChanged sees no change in theme, harmless
    }

    /// <summary>0 = System, 1 = Light, 2 = Dark — matches the RadioButtons order in SettingsPage.xaml.</summary>
    [ObservableProperty] public partial int ThemeIndex { get; set; }

    public string VersionText { get; } =
        $"Version {typeof(SettingsViewModel).Assembly.GetName().Version?.ToString(3) ?? "dev"}";

    partial void OnThemeIndexChanged(int value)
    {
        if (value is < 0 or > 2) return;
        var theme = (AppTheme)value;
        if (theme == _settings.Theme && theme == _theme.Current) return;
        _theme.Apply(theme);
        _settings.Theme = theme;
        _store.Save(_settings);
    }
}
```

## App project

### `src/MyApp/MyApp.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <TargetPlatformMinVersion>10.0.17763.0</TargetPlatformMinVersion>
    <RootNamespace>MyApp</RootNamespace>
    <AssemblyName>MyApp</AssemblyName>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>
    <Platforms>x64;ARM64</Platforms>
    <RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>
    <UseWinUI>true</UseWinUI>
    <EnableMsixTooling>true</EnableMsixTooling>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>              <!-- [LibraryImport] -->
    <DefineConstants>$(DefineConstants);DISABLE_XAML_GENERATED_MAIN</DefineConstants>
    <PublishReadyToRun>true</PublishReadyToRun>
    <PublishTrimmed>false</PublishTrimmed>                  <!-- turn on only after testing Release thoroughly -->
    <Packaged Condition="'$(Packaged)' == ''">false</Packaged>
  </PropertyGroup>

  <!-- Unpackaged: plain exe folder, Windows App SDK runtime bundled, Velopack installer -->
  <PropertyGroup Condition="'$(Packaged)' != 'true'">
    <WindowsPackageType>None</WindowsPackageType>
    <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>
    <SelfContained>true</SelfContained>
  </PropertyGroup>

  <!-- Packaged: MSIX for the Store -->
  <PropertyGroup Condition="'$(Packaged)' == 'true'">
    <WindowsPackageType>MSIX</WindowsPackageType>
    <DefineConstants>$(DefineConstants);PACKAGED</DefineConstants>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.WindowsAppSDK" />
    <PackageReference Include="Microsoft.Windows.SDK.BuildTools" />
    <PackageReference Include="CommunityToolkit.Mvvm" />
    <PackageReference Include="Microsoft.Extensions.Hosting" />
    <PackageReference Include="Serilog" />
    <PackageReference Include="Serilog.Extensions.Hosting" />
    <PackageReference Include="Serilog.Sinks.File" />
  </ItemGroup>
  <ItemGroup Condition="'$(Packaged)' != 'true'">
    <PackageReference Include="Velopack" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\MyApp.Core\MyApp.Core.csproj" />
  </ItemGroup>

  <ItemGroup>
    <Content Include="Assets\**\*.png" CopyToOutputDirectory="PreserveNewest" />
    <Manifest Include="$(ApplicationManifest)" />
  </ItemGroup>

  <!-- Without a packaging project, VS needs this to show the MSIX launch profile -->
  <ItemGroup Condition="'$(Packaged)' == 'true'">
    <ProjectCapability Include="Msix" />
  </ItemGroup>
</Project>
```
`SelfContained` is set only for unpackaged because Velopack ships the whole folder. Checked 2026-11-28: the unpackaged x64 build picks the host RID (`win-x64`) by itself; ARM64 needs `-r win-arm64` (else `NETSDK1032`), and the packaged build needs `-r win-x64` (else `NETSDK1094` from `PublishReadyToRun`).

### `src/MyApp/app.manifest`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.0.0.0" name="YourCompany.MyApp" />
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v2">
    <security>
      <requestedPrivileges xmlns="urn:schemas-microsoft-com:asm.v3">
        <requestedExecutionLevel level="asInvoker" uiAccess="false" />
      </requestedPrivileges>
    </security>
  </trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}" />
    </application>
  </compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
    </windowsSettings>
  </application>
</assembly>
```

### `src/MyApp/Package.appxmanifest` (packaged only)

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">

  <!-- Store: Name and Publisher must match Partner Center (Product identity page) -->
  <Identity Name="YourCompany.MyApp" Publisher="CN=YOUR_PUBLISHER_ID" Version="1.0.0.0" />

  <Properties>
    <DisplayName>My App</DisplayName>
    <PublisherDisplayName>YourCompany</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>

  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>

  <Resources>
    <Resource Language="x-generate" />
  </Resources>

  <Applications>
    <Application Id="App" Executable="$targetnametoken$.exe" EntryPoint="$targetentrypoint$">
      <uap:VisualElements DisplayName="My App" Description="My App"
                          BackgroundColor="transparent"
                          Square150x150Logo="Assets\Square150x150Logo.png"
                          Square44x44Logo="Assets\Square44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="Assets\Wide310x150Logo.png" />
        <uap:SplashScreen Image="Assets\SplashScreen.png" />
      </uap:VisualElements>
    </Application>
  </Applications>

  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
```
The Store rewrites `Version` per submission rules (last part must be 0). Keep the first three parts in sync with your git tag.

### `src/MyApp/Properties/launchSettings.json`

Not run — check before use.
```json
{
  "profiles": {
    "MyApp (Unpackaged)": {
      "commandName": "Project"
    },
    "MyApp (Package)": {
      "commandName": "MsixPackage"
    }
  }
}
```
The Package profile only works when the project is built with `Packaged=true` (set `<Packaged>true</Packaged>` in the csproj while you debug the MSIX).

### `src/MyApp/Services/AppIdentity.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyApp.Services;

public static class AppIdentity
{
    public const string DisplayName = "My App";
    public const string InstanceKey = "YourCompany.MyApp.Main";   // never change after release
}
```

### `src/MyApp/Services/AppPaths.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
namespace MyApp.Services;

public static class AppPaths
{
#if PACKAGED
    // Per-package folder; removed on uninstall; roams with Store reinstall rules.
    public static string Root { get; } = Windows.Storage.ApplicationData.Current.LocalFolder.Path;
#else
    // Separate from Velopack's install folder, which is replaced on every update.
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyApp");
#endif
    public static string Logs => Path.Combine(Root, "logs");
    public static string SettingsFile => Path.Combine(Root, "settings.json");
}
```

### `src/MyApp/Services/NavigationService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Xaml.Controls;
using MyApp.Core.Abstractions;
using MyApp.Views;

namespace MyApp.Services;

public sealed class NavigationService : INavigationService
{
    private static readonly Dictionary<string, Type> Pages = new(StringComparer.Ordinal)
    {
        [PageKeys.Home] = typeof(HomePage),
        [PageKeys.Settings] = typeof(SettingsPage),
    };

    private Frame? _frame;

    public event EventHandler<PageNavigatedEventArgs>? Navigated;

    public void Initialize(Frame frame)
    {
        _frame = frame;
        _frame.Navigated += (_, e) =>
        {
            string? key = Pages.FirstOrDefault(p => p.Value == e.SourcePageType).Key;
            if (key is not null) Navigated?.Invoke(this, new PageNavigatedEventArgs(key));
        };
    }

    public bool CanGoBack => _frame?.CanGoBack ?? false;

    public bool NavigateTo(string pageKey, object? parameter = null)
    {
        if (_frame is null) throw new InvalidOperationException("Call Initialize(frame) first.");
        if (!Pages.TryGetValue(pageKey, out Type? pageType)) throw new ArgumentException($"Unknown page '{pageKey}'", nameof(pageKey));
        if (_frame.Content?.GetType() == pageType) return false;   // already there
        return _frame.Navigate(pageType, parameter);
    }

    public void GoBack()
    {
        if (_frame?.CanGoBack == true) _frame.GoBack();
    }
}

// EventHandler<T> with an EventArgs type: Meziantou MA0046 rejects Action<string> events.
public sealed class PageNavigatedEventArgs(string pageKey) : EventArgs
{
    public string PageKey { get; } = pageKey;
}
```

### `src/MyApp/Services/ThemeService.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Xaml;
using MyApp.Core.Abstractions;

namespace MyApp.Services;

public sealed class ThemeService : IThemeService
{
    private Window? _window;

    public AppTheme Current { get; private set; } = AppTheme.System;

    public void Attach(Window window) => _window = window;

    public void Apply(AppTheme theme)
    {
        Current = theme;
        if (_window?.Content is FrameworkElement root)
        {
            root.RequestedTheme = theme switch
            {
                AppTheme.Light => ElementTheme.Light,
                AppTheme.Dark => ElementTheme.Dark,
                _ => ElementTheme.Default,
            };
        }
        // Caption buttons: the TitleBar control follows the content theme. If yours don't, look up
        // AppWindow.TitleBar.PreferredTheme (unverified API name) or set ButtonForegroundColor.
    }
}
```

### `src/MyApp/Program.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Diagnostics;
using System.Runtime.InteropServices;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;
using MyApp.Services;

namespace MyApp;

public static partial class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
#if !PACKAGED
        // 1. Velopack first (install/update/uninstall hooks exit here).
        Velopack.VelopackApp.Build().Run();
#endif
        // 2. COM wrappers before any WinRT call.
        WinRT.ComWrappersSupport.InitializeComWrappers();

        // 3. Single instance: a second launch hands its activation to the first and exits.
        if (RedirectIfNotFirstInstance()) return 0;

        // 4. Start XAML with a DispatcherQueue sync context.
        Application.Start(p =>   // not "_ =>": then "_ = new App()" assigns to the lambda parameter (CS0029)
        {
            var context = new DispatcherQueueSynchronizationContext(DispatcherQueue.GetForCurrentThread());
            SynchronizationContext.SetSynchronizationContext(context);
            _ = new App();
        });
        return 0;
    }

    private static bool RedirectIfNotFirstInstance()
    {
        AppActivationArguments activation = AppInstance.GetCurrent().GetActivatedEventArgs();
        AppInstance keyInstance = AppInstance.FindOrRegisterForKey(AppIdentity.InstanceKey);

        if (keyInstance.IsCurrent)
        {
            keyInstance.Activated += (_, e) => App.OnRedirectedActivation(e);   // raised on a background thread
            return false;
        }

        RedirectActivationTo(activation, keyInstance);
        return true;
    }

    // Pattern from Microsoft's "single-instanced app" doc: wait on another thread while pumping COM,
    // because blocking the STA thread on RedirectActivationToAsync can deadlock.
    private static void RedirectActivationTo(AppActivationArguments args, AppInstance keyInstance)
    {
        nint redirectEvent = CreateEvent(0, bManualReset: true, bInitialState: false, null);
        _ = Task.Run(() =>
        {
#pragma warning disable RS0030 // Task.Wait is intentional here: runs on a pool thread, not the UI thread
            keyInstance.RedirectActivationToAsync(args).AsTask().Wait();
#pragma warning restore RS0030
            SetEvent(redirectEvent);
        });

        const uint CwmoDefault = 0;
        const uint Infinite = 0xFFFFFFFF;
        _ = CoWaitForMultipleObjects(CwmoDefault, Infinite, 1, [redirectEvent], out _);
        CloseHandle(redirectEvent);

        // Bring the first instance's window forward.
        using Process first = Process.GetProcessById((int)keyInstance.ProcessId);
        if (first.MainWindowHandle != 0) SetForegroundWindow(first.MainWindowHandle);
    }

    [LibraryImport("kernel32.dll", EntryPoint = "CreateEventW", StringMarshalling = StringMarshalling.Utf16, SetLastError = true)]
    private static partial nint CreateEvent(nint lpEventAttributes,
        [MarshalAs(UnmanagedType.Bool)] bool bManualReset,
        [MarshalAs(UnmanagedType.Bool)] bool bInitialState,
        string? lpName);

    [LibraryImport("kernel32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetEvent(nint hEvent);

    [LibraryImport("kernel32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool CloseHandle(nint hObject);

    [LibraryImport("ole32.dll")]
    private static partial int CoWaitForMultipleObjects(uint dwFlags, uint dwMilliseconds, uint nHandles,
        nint[] pHandles, out uint dwIndex);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetForegroundWindow(nint hWnd);
}
```

### `src/MyApp/App.xaml`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Application x:Class="MyApp.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Application.Resources>
    <ResourceDictionary>
      <ResourceDictionary.MergedDictionaries>
        <XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />
      </ResourceDictionary.MergedDictionaries>
      <Thickness x:Key="PagePadding">36,24,36,36</Thickness>
    </ResourceDictionary>
  </Application.Resources>
</Application>
```

### `src/MyApp/App.xaml.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Globalization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;
using MyApp.Core.ViewModels;
using MyApp.Services;
using Serilog;
using Serilog.Events;

namespace MyApp;

public partial class App : Application
{
    private readonly IHost _host;
    private MainWindow? _window;

    public static IServiceProvider Services => ((App)Current)._host.Services;

    public App()
    {
        InitializeComponent();

        Directory.CreateDirectory(AppPaths.Logs);
        HostApplicationBuilder builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
        {
            ContentRootPath = AppContext.BaseDirectory,
        });
        builder.Services.AddSerilog((_, lc) => lc
            .MinimumLevel.Information()
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .WriteTo.File(Path.Combine(AppPaths.Logs, "app-.log"),
                          formatProvider: CultureInfo.InvariantCulture,
                          rollingInterval: RollingInterval.Day, retainedFileCountLimit: 7));

        builder.Services.AddSingleton<ISettingsStore>(_ => new JsonSettingsStore(AppPaths.SettingsFile));
        builder.Services.AddSingleton(sp => sp.GetRequiredService<ISettingsStore>().Load());
        builder.Services.AddSingleton<NavigationService>();
        builder.Services.AddSingleton<INavigationService>(sp => sp.GetRequiredService<NavigationService>());
        builder.Services.AddSingleton<ThemeService>();
        builder.Services.AddSingleton<IThemeService>(sp => sp.GetRequiredService<ThemeService>());
        builder.Services.AddTransient<HomeViewModel>();
        builder.Services.AddTransient<SettingsViewModel>();
        builder.Services.AddSingleton<MainWindow>();
        _host = builder.Build();

        UnhandledException += (_, e) =>
        {
            _host.Services.GetRequiredService<ILogger<App>>().LogError(e.Exception, "Unhandled UI exception");
            e.Handled = true;
        };
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        _host.Start();
        _window = _host.Services.GetRequiredService<MainWindow>();
        _window.Closed += async (_, _) =>
        {
            await _host.StopAsync(TimeSpan.FromSeconds(5));
            _host.Dispose();
        };
        _window.Activate();
    }

    /// <summary>Called from Program when a second launch redirects to us (background thread).</summary>
    public static void OnRedirectedActivation(AppActivationArguments e)
    {
        if (Current is App { _window: { } window })
        {
            window.DispatcherQueue.TryEnqueue(window.BringToFront);
        }
    }
}
```

### `src/MyApp/MainWindow.xaml`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Window x:Class="MyApp.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="My App">
  <Window.SystemBackdrop>
    <MicaBackdrop />
  </Window.SystemBackdrop>

  <Grid>
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto" />
      <RowDefinition Height="*" />
    </Grid.RowDefinitions>

    <TitleBar x:Name="AppTitleBar"
              Title="My App"
              IsBackButtonVisible="True"
              IsBackButtonEnabled="{x:Bind ContentFrame.CanGoBack, Mode=OneWay}"
              IsPaneToggleButtonVisible="True"
              BackRequested="OnBackRequested"
              PaneToggleRequested="OnPaneToggleRequested">
      <TitleBar.IconSource>
        <ImageIconSource ImageSource="ms-appx:///Assets/Square44x44Logo.png" />
      </TitleBar.IconSource>
    </TitleBar>

    <NavigationView x:Name="NavView"
                    Grid.Row="1"
                    PaneDisplayMode="Left"
                    IsBackButtonVisible="Collapsed"
                    IsPaneToggleButtonVisible="False"
                    IsSettingsVisible="True"
                    SelectionChanged="OnSelectionChanged">
      <NavigationView.MenuItems>
        <NavigationViewItem Content="Home" Tag="home">
          <NavigationViewItem.Icon>
            <SymbolIcon Symbol="Home" />
          </NavigationViewItem.Icon>
        </NavigationViewItem>
      </NavigationView.MenuItems>

      <Frame x:Name="ContentFrame" />
    </NavigationView>
  </Grid>
</Window>
```

### `src/MyApp/MainWindow.xaml.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;
using MyApp.Services;
using Windows.Graphics;

namespace MyApp;

public sealed partial class MainWindow : Window
{
    private readonly NavigationService _navigation;
    private readonly AppSettings _settings;
    private readonly ISettingsStore _store;

    public MainWindow(NavigationService navigation, ThemeService theme, AppSettings settings, ISettingsStore store)
    {
        InitializeComponent();
        _navigation = navigation;
        _settings = settings;
        _store = store;

        // Must be in code (setting it in XAML errors) and in the constructor (avoids a flash of the system bar).
        ExtendsContentIntoTitleBar = true;
        SetTitleBar(AppTitleBar);
        AppWindow.SetIcon("Assets/app.ico");
        AppWindow.Resize(new SizeInt32(settings.WindowWidth, settings.WindowHeight));

        theme.Attach(this);
        theme.Apply(settings.Theme);

        _navigation.Initialize(ContentFrame);
        _navigation.Navigated += SyncSelection;
        _navigation.NavigateTo(PageKeys.Home);

        Closed += (_, _) => SaveWindowSize();
    }

    public void BringToFront()
    {
        AppWindow.Show();
        if (AppWindow.Presenter is OverlappedPresenter { State: OverlappedPresenterState.Minimized } p) p.Restore();
        Activate();
    }

    private void OnSelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
    {
        if (args.IsSettingsSelected) _navigation.NavigateTo(PageKeys.Settings);
        else if (args.SelectedItem is NavigationViewItem { Tag: string key }) _navigation.NavigateTo(key);
    }

    private void SyncSelection(object? sender, PageNavigatedEventArgs e)
    {
        string key = e.PageKey;
        NavView.SelectedItem = string.Equals(key, PageKeys.Settings, StringComparison.Ordinal)
            ? NavView.SettingsItem
            : NavView.MenuItems.OfType<NavigationViewItem>()
                .FirstOrDefault(i => string.Equals(i.Tag as string, key, StringComparison.Ordinal));
    }

    private void OnBackRequested(TitleBar sender, object args) => _navigation.GoBack();

    private void OnPaneToggleRequested(TitleBar sender, object args) => NavView.IsPaneOpen = !NavView.IsPaneOpen;

    private void SaveWindowSize()
    {
        if (AppWindow.Presenter is OverlappedPresenter { State: OverlappedPresenterState.Restored })
        {
            // AppWindow.Size is in physical pixels; good enough for a restore on the same monitor.
            _settings.WindowWidth = AppWindow.Size.Width;
            _settings.WindowHeight = AppWindow.Size.Height;
            _store.Save(_settings);
        }
    }
}
```

### `src/MyApp/Views/HomePage.xaml`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Page x:Class="MyApp.Views.HomePage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <ScrollViewer>
    <StackPanel Padding="{StaticResource PagePadding}" Spacing="12" MaxWidth="720" HorizontalAlignment="Left">
      <TextBlock Text="Home" Style="{StaticResource TitleTextBlockStyle}" />

      <Border Padding="16" CornerRadius="8"
              Background="{ThemeResource CardBackgroundFillColorDefaultBrush}"
              BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}" BorderThickness="1">
        <StackPanel Spacing="8">
          <TextBox Header="Your name" PlaceholderText="Sam"
                   Text="{x:Bind ViewModel.Name, Mode=TwoWay, UpdateSourceTrigger=PropertyChanged}" />
          <StackPanel Orientation="Horizontal" Spacing="8">
            <Button Content="Greet" Style="{StaticResource AccentButtonStyle}" Command="{x:Bind ViewModel.GreetCommand}" />
            <Button Content="Settings" Command="{x:Bind ViewModel.OpenSettingsCommand}" />
          </StackPanel>
          <TextBlock Text="{x:Bind ViewModel.Greeting, Mode=OneWay}" Style="{StaticResource BodyStrongTextBlockStyle}" />
        </StackPanel>
      </Border>

      <TextBlock Text="History" Style="{StaticResource SubtitleTextBlockStyle}" />
      <ListView ItemsSource="{x:Bind ViewModel.History}" SelectionMode="None" />
    </StackPanel>
  </ScrollViewer>
</Page>
```

### `src/MyApp/Views/HomePage.xaml.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.UI.Xaml.Controls;
using MyApp.Core.ViewModels;

namespace MyApp.Views;

public sealed partial class HomePage : Page
{
    // Frame creates pages with a parameterless constructor, so resolve the view model here.
    public HomeViewModel ViewModel { get; } = App.Services.GetRequiredService<HomeViewModel>();

    public HomePage() => InitializeComponent();
}
```

### `src/MyApp/Views/SettingsPage.xaml`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Page x:Class="MyApp.Views.SettingsPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <ScrollViewer>
    <StackPanel Padding="{StaticResource PagePadding}" Spacing="12" MaxWidth="720" HorizontalAlignment="Left">
      <TextBlock Text="Settings" Style="{StaticResource TitleTextBlockStyle}" />

      <Border Padding="16" CornerRadius="8"
              Background="{ThemeResource CardBackgroundFillColorDefaultBrush}"
              BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}" BorderThickness="1">
        <RadioButtons Header="App theme" SelectedIndex="{x:Bind ViewModel.ThemeIndex, Mode=TwoWay}">
          <x:String>Use system setting</x:String>
          <x:String>Light</x:String>
          <x:String>Dark</x:String>
        </RadioButtons>
      </Border>

      <TextBlock Text="{x:Bind ViewModel.VersionText}" Opacity="0.7" />
    </StackPanel>
  </ScrollViewer>
</Page>
```

### `src/MyApp/Views/SettingsPage.xaml.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.UI.Xaml.Controls;
using MyApp.Core.ViewModels;

namespace MyApp.Views;

public sealed partial class SettingsPage : Page
{
    public SettingsViewModel ViewModel { get; } = App.Services.GetRequiredService<SettingsViewModel>();

    public SettingsPage() => InitializeComponent();
}
```

## Tests

### `tests/MyApp.Core.Tests/MyApp.Core.Tests.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <!-- tests/Directory.Build.props turns this off, but IDE0005 in the build needs it
         (else "EnableGenerateDocumentationFile" error in Release). CS1591 is already silenced. -->
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
  </PropertyGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\MyApp.Core\MyApp.Core.csproj" />
  </ItemGroup>
</Project>
```

### `tests/MyApp.Core.Tests/ViewModelTests.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;
using MyApp.Core.ViewModels;

namespace MyApp.Core.Tests;

file sealed class FakeNavigation : INavigationService
{
    public List<string> Visited { get; } = [];
    public bool CanGoBack => Visited.Count > 1;
    public bool NavigateTo(string pageKey, object? parameter = null) { Visited.Add(pageKey); return true; }
    public void GoBack() { }
}

file sealed class FakeTheme : IThemeService
{
    public AppTheme Current { get; private set; }
    public int ApplyCount { get; private set; }
    public void Apply(AppTheme theme) { Current = theme; ApplyCount++; }
}

file sealed class MemoryStore : ISettingsStore
{
    public int Saves { get; private set; }
    public AppSettings Load() => new();
    public void Save(AppSettings settings) => Saves++;
}

public sealed class ViewModelTests
{
    [Fact]
    public void Greet_IsDisabledUntilNameEntered_ThenSavesName()
    {
        var store = new MemoryStore();
        var settings = new AppSettings();
        var vm = new HomeViewModel(new FakeNavigation(), settings, store);

        Assert.False(vm.GreetCommand.CanExecute(null));
        vm.Name = "  Sam ";
        Assert.True(vm.GreetCommand.CanExecute(null));

        vm.GreetCommand.Execute(null);

        Assert.Equal("Hello, Sam!", vm.Greeting);
        Assert.Equal("Sam", settings.DisplayName);
        Assert.Single(vm.History);
        Assert.Equal(1, store.Saves);
    }

    [Fact]
    public void OpenSettings_Navigates()
    {
        var nav = new FakeNavigation();
        var vm = new HomeViewModel(nav, new AppSettings(), new MemoryStore());
        vm.OpenSettingsCommand.Execute(null);
        Assert.Equal(new[] { PageKeys.Settings }, nav.Visited);
    }

    [Fact]
    public void ChangingTheme_AppliesAndSaves()
    {
        var theme = new FakeTheme();
        var store = new MemoryStore();
        var settings = new AppSettings { Theme = AppTheme.System };
        var vm = new SettingsViewModel(theme, settings, store);

        vm.ThemeIndex = (int)AppTheme.Dark;

        Assert.Equal(AppTheme.Dark, theme.Current);
        Assert.Equal(AppTheme.Dark, settings.Theme);
        Assert.Equal(1, store.Saves);
    }
}
```

## How to extend
1. **New page:** add `Views/XPage.xaml(.cs)` resolving `XViewModel` from `App.Services`, add the view model in Core, register it in `App.xaml.cs`, add a key to `PageKeys`, a line to `NavigationService.Pages`, and a `NavigationViewItem` with that `Tag`.
2. **Updates (unpackaged):** copy `UpdateOptions.cs` and `UpdateService.cs` from [[Template - WPF Tray Utility]] (they have no WPF dependency), register them, and call them from a Settings button. Wrap the registration in `#if !PACKAGED`.
3. **Tray icon:** add `H.NotifyIcon.WinUI` and hide with `AppWindow.Hide()`; see [[Tray Startup Single Instance and Hotkeys]].
4. **Toasts:** `Microsoft.Windows.AppNotifications.AppNotificationManager` works unpackaged and packaged; rules differ, see [[Notifications Settings Logging and System Integration]].
5. **Deep links / file activation:** read `AppInstance.GetCurrent().GetActivatedEventArgs()` in `OnLaunched` and in `OnRedirectedActivation` (`ExtendedActivationKind.Protocol`, `File`).
6. **Settings cards like Windows Settings:** add `CommunityToolkit.WinUI.Controls.SettingsControls` and use `SettingsCard`/`SettingsExpander` instead of the plain `Border`.
7. **Localisation:** move strings to `Strings/en-GB/Resources.resw` and use `x:Uid`; see [[Localisation for Desktop Apps]].
8. **Release:** [[Template - GitHub Actions Release Pipeline for a Windows App]] for unpackaged; Partner Center upload for packaged.

## Checklist
- [ ] Renamed `MyApp`/`YourCompany`; `AppIdentity.InstanceKey` and Velopack `packId` frozen.
- [ ] Unpackaged build runs on a clean VM with no Windows App Runtime installed (self-contained works).
- [ ] Packaged build installs, and `Identity Name`/`Publisher` match Partner Center.
- [ ] Second launch focuses the first window.
- [ ] Theme switch updates content and caption buttons; choice survives restart.
- [ ] Window size restores; settings live in `%LOCALAPPDATA%\YourCompany\MyApp` (unpackaged) or the package folder.
- [ ] Keyboard: Tab reaches every control; NavigationView items have names; contrast themes checked ([[Accessibility for Desktop Apps]]).
- [ ] Release build tested (trimming off unless proven safe).

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `CS0017` program has more than one entry point | XAML-generated `Main` plus ours | `DISABLE_XAML_GENERATED_MAIN` in `DefineConstants` |
| App starts then exits silently; event log mentions Windows App Runtime | Unpackaged framework-dependent build on a PC without the runtime | `WindowsAppSDKSelfContained=true` (default here) or install the runtime |
| `The platform 'AnyCPU' is not supported` / RID errors | No platform chosen | Build with `-p:Platform=x64` or `-r win-x64` |
| `MSB4126` solution configuration "Release\|x64" is invalid | `-p:Platform=x64` passed to the `.slnx` | Build the solution without `-p:Platform`, or build `src/MyApp` with it |
| `NETSDK1094` unable to optimize assemblies (packaged build) | `PublishReadyToRun` with no RID | Add `-r win-x64` |
| `NETSDK1032` RID 'win-x64' and PlatformTarget 'arm64' must be compatible | ARM64 build without RID | Add `-r win-arm64` |
| `NU1004` in CI locked mode after an `-r` build | `-r` on the app also wrote that RID into `MyApp.Core`'s lock file | Run plain `dotnet restore MyApp.slnx` before committing lock files |
| `NU1506` duplicate `PackageVersion` | Same package in Conventions and WinUI blocks | List each package once in `Directory.Packages.props` |
| `CS0029` cannot convert `App` to `ApplicationInitializationCallbackParams` | `Application.Start(_ => { _ = new App(); })`: `_` is the lambda parameter | Name the parameter (`p =>`) |
| `EnableGenerateDocumentationFile` error in the test project | `tests/Directory.Build.props` sets `GenerateDocumentationFile=false` but IDE0005 runs in build | `<GenerateDocumentationFile>true</GenerateDocumentationFile>` in the test csproj |
| `CA1305` on `WriteTo.File`, `MA0006`/`MA0002` on string compares, `MA0046` on `event Action<T>` | Analyzers from Conventions, errors in Release | `formatProvider: CultureInfo.InvariantCulture`, `string.Equals(..., StringComparison.Ordinal)`, `StringComparer.Ordinal`, `EventHandler<TEventArgs>` |
| `mspdbcmf.exe could not be found` fails MSIX publish | MSIX targets warn without VS C++ tools; `MSBuildTreatWarningsAsErrors` makes it fatal | `-p:MSBuildTreatWarningsAsErrors=false` on that publish, or install the VS component |
| `SYSLIB1062` | `LibraryImport` without unsafe | `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` |
| `MVVMTK0045` field-based `[ObservableProperty]` not AOT compatible in WinRT | Fields instead of partial properties | Use `public partial T Name { get; set; }` (C# 13+) |
| Error setting `ExtendsContentIntoTitleBar` in XAML | It's code-only | Set it in the window constructor |
| Title bar not draggable / buttons not clickable | `SetTitleBar` missing or interactive content not excluded | Call `SetTitleBar(AppTitleBar)`; since 2.1.3 only interactive controls are excluded from drag regions |
| `ms-appx:///Assets/...` image not found | Asset not copied | `<Content Include="Assets\**\*.png" CopyToOutputDirectory="PreserveNewest" />` |
| `ApplicationData.Current` throws `InvalidOperationException` | Called in an unpackaged build | Only under `#if PACKAGED` (as in `AppPaths`) |
| Deadlock on second launch | Blocking `RedirectActivationToAsync` on the STA thread | Use the `CoWaitForMultipleObjects` helper as written |
| `x:Bind` to `ViewModel` errors in XAML | `ViewModel` property missing or not public in code-behind | Add `public XViewModel ViewModel { get; }` |
| MSIX profile missing in VS | Built with `Packaged=false` | Set `<Packaged>true</Packaged>` while debugging packaged |
| Release build crashes, Debug fine | Trimming removed WinRT/XAML types | `PublishTrimmed=false` (default here) |

## Build check (2026-11-28)
- **Setup:** .NET SDK 10.0.404 (MSBuild 18.9), Windows SDK 10.0.26100 installed, **no Visual Studio**, no workloads. Windows App SDK **2.7.0** (with Microsoft.Windows.SDK.BuildTools 10.0.28000.2957; Microsoft.Windows.SDK.BuildTools.MSIX 1.7.251221100 came in transitively). Root files from [[Template - .NET Solution Conventions]], plain placeholder PNGs and icon. Every pinned version restored from nuget.org as written; no version changes.
- **Commands run:** `dotnet restore MyApp.slnx`; `dotnet build MyApp.slnx -c Release`; `dotnet build src/MyApp -c Release -p:Platform=x64`; `-c Debug -p:Platform=x64`; `-c Release -p:Platform=ARM64 -r win-arm64`; `-c Release -p:Platform=x64 -r win-x64 -p:Packaged=true`; `dotnet build MyApp.slnx -c Release -p:CI=true` (locked restore); `dotnet test --solution MyApp.slnx -c Release`; the unpackaged `dotnet publish` and the unsigned MSIX `dotnet publish` from the commands block.
- **Result:** 0 warnings, 0 errors for unpackaged (x64, ARM64) and packaged builds; 3/3 tests pass under MTP; unpackaged publish gives a self-contained `publish/win-x64` (about 281 MB, including `Microsoft.WindowsAppRuntime.Bootstrap.dll`); MSIX publish gives an unsigned `MyApp_1.0.0.0_x64.msix` (about 35 MB) without signing certificates. The app was not launched.
- **What changed and why:**
  - `Directory.Packages.props` additions: dropped the four packages the Conventions file already pins (`NU1506`, fatal under `MSBuildTreatWarningsAsErrors`).
  - `Program.cs`: `Application.Start(_ => { _ = new App(); })` didn't compile (`CS0029`, the discard was the lambda parameter); now `p =>`.
  - `App.xaml.cs`, `AppPaths.cs`: removed `using System.IO;` (implicit usings, `IDE0005`); added `formatProvider: CultureInfo.InvariantCulture` to the Serilog file sink (`CA1305`).
  - `NavigationService.cs` / `MainWindow.xaml.cs`: `StringComparer.Ordinal` dictionary (`MA0002`), ordinal `string.Equals` (`MA0006`), `Navigated` is now `EventHandler<PageNavigatedEventArgs>` (`MA0046`).
  - Test csproj: `GenerateDocumentationFile=true`, because the Conventions `tests/Directory.Build.props` turns it off and IDE0005-in-build then errors.
  - Commands: added `dotnet new sln`, the `-r` rules (packaged `NETSDK1094`, ARM64 `NETSDK1032`), no `-p:Platform` on the `.slnx` (`MSB4126`), and `-p:MSBuildTreatWarningsAsErrors=false` on the MSIX publish (code-less `mspdbcmf.exe` warning without Visual Studio).
  - File tree: lists the Conventions files the build actually needs (`Directory.Build.targets`, `BannedSymbols.txt`, `tests/Directory.Build.props`).
- **Confirmed by the build:** the `TitleBar` XAML (`IsBackButtonEnabled`, `BackRequested`, `PaneToggleRequested`, `IconSource`) and the `OnBackRequested(TitleBar, object)` handler signatures; partial-property `[ObservableProperty]` with CommunityToolkit.Mvvm 8.4.2; the `LibraryImport` declarations; `ApplicationData` under `PACKAGED`; the CLI MSIX properties `GenerateAppxPackageOnBuild`, `AppxPackageSigningEnabled`, `AppxPackageDir` (the last is relative to the project, so output lands in `src/MyApp/artifacts/msix/`).
- **Still unverified:** anything at run time (window, Mica, single-instance redirection, theme switch, settings file, Velopack hooks); `dotnet new` WinUI templates; `dotnet run`; `vpk pack`; installing the MSIX; Store `.msixupload` (with `-p:UapAppxPackageBuildMode=StoreUpload` the CLI wrote the file but failed with `MSB6011` mspdbcmf and `MSB4018` "System.Security.Permissions" not found, so use Visual Studio); `launchSettings.json` profiles.

## Worked example
**Extend this template with a real feature: auto-lock after idle time**, the way a secure notes or banking app locks itself. Goal: after N minutes with no mouse or keyboard input in the window (or when the window is minimised, if the user asks), MyApp clears its back stack and shows a Lock page; the user must unlock to continue. Here the example is an encrypted notes app. Memory wiping, clipboard and lock/unlock hardening are in [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]; key derivation and encryption choices are in [[Crypto Libraries - Don't Roll Your Own]].

Files added or touched:

| File | Change |
|---|---|
| `src/MyApp.Core/Security/AutoLockService.cs` | new: idle timer on `TimeProvider` (testable) |
| `src/MyApp.Core/Security/INotesUnlocker.cs` | new: the unlock check (real crypto lives elsewhere) |
| `src/MyApp.Core/ViewModels/LockViewModel.cs` | new |
| `src/MyApp.Core/Abstractions/PageKeys.cs`, `Settings/AppSettings.cs` | add `Lock` key, `AutoLockMinutes`, `LockOnMinimise` |
| `src/MyApp/Views/LockPage.xaml(.cs)` | new |
| `src/MyApp/Services/NavigationService.cs`, `App.xaml.cs`, `MainWindow.xaml.cs` | register and hook input |
| `tests/MyApp.Core.Tests/AutoLockServiceTests.cs` | new, uses `FakeTimeProvider` |

**Step 1 — settings and page key.** Add to `AppSettings`: `public int AutoLockMinutes { get; set; } = 5;` (0 = never) and `public bool LockOnMinimise { get; set; } = true;`, bump `CurrentVersion` to 2. Add `public const string Lock = "lock";` to `PageKeys`. Defaults come from the property initialisers, so old files load without a migration step.

**Step 2 — the timer, in Core.** Use .NET's built-in `TimeProvider` so tests can move time forward instead of waiting five minutes.

Not run — check before use.
```csharp
namespace MyApp.Core.Security;

/// <summary>Raises LockRequested after AutoLockMinutes without RecordActivity(). Thread-safe.</summary>
public sealed class AutoLockService : IDisposable
{
    private readonly TimeProvider _time;
    private readonly Lock _gate = new();
    private ITimer? _timer;
    private TimeSpan _timeout;

    public AutoLockService(TimeProvider time) => _time = time;

    public bool IsLocked { get; private set; }
    public event EventHandler? LockRequested;   // raised on a timer thread: marshal to the UI

    public void Configure(int minutes)
    {
        lock (_gate)
        {
            _timeout = minutes > 0 ? TimeSpan.FromMinutes(minutes) : Timeout.InfiniteTimeSpan;
            Restart();
        }
    }

    /// <summary>Call on any user input. Cheap: just moves the due time.</summary>
    public void RecordActivity()
    {
        lock (_gate) { if (!IsLocked) Restart(); }
    }

    public void LockNow()
    {
        lock (_gate)
        {
            if (IsLocked) return;
            IsLocked = true;
            _timer?.Change(Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
        }
        LockRequested?.Invoke(this, EventArgs.Empty);
    }

    public void Unlocked()
    {
        lock (_gate) { IsLocked = false; Restart(); }
    }

    private void Restart()
    {
        _timer ??= _time.CreateTimer(_ => LockNow(), null, Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
        _timer.Change(_timeout, Timeout.InfiniteTimeSpan);
    }

    public void Dispose() => _timer?.Dispose();
}

public interface INotesUnlocker
{
    /// <summary>Checks the passphrase (e.g. derive the key with Argon2id and try to decrypt a canary).</summary>
    Task<bool> TryUnlockAsync(string passphrase, CancellationToken ct = default);
}
```

**Step 3 — the lock view model.** It never stores the password in a property longer than the unlock call, and slows down repeated failures.

Not run — check before use.
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using MyApp.Core.Abstractions;
using MyApp.Core.Security;

namespace MyApp.Core.ViewModels;

public sealed partial class LockViewModel(INotesUnlocker unlocker, AutoLockService autoLock, INavigationService navigation)
    : ObservableObject
{
    private int _failures;

    [ObservableProperty] public partial string? Error { get; set; }
    [ObservableProperty] public partial bool IsBusy { get; set; }

    [RelayCommand]
    private async Task UnlockAsync(string? password)
    {
        if (string.IsNullOrEmpty(password) || IsBusy) return;
        IsBusy = true;
        try
        {
            if (_failures >= 3) await Task.Delay(TimeSpan.FromSeconds(Math.Min(30, 2 << (_failures - 3))));
            if (await unlocker.TryUnlockAsync(password))
            {
                _failures = 0;
                Error = null;
                autoLock.Unlocked();
                navigation.NavigateTo(PageKeys.Home);
            }
            else
            {
                _failures++;
                Error = "Wrong passphrase.";
            }
        }
        finally { IsBusy = false; }
    }
}
```

**Step 4 — the page.** `PasswordBox` passes its text straight to the command; nothing binds it two-way.

Not run — check before use.
```xml
<Page x:Class="MyApp.Views.LockPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <StackPanel MaxWidth="360" Spacing="12" HorizontalAlignment="Center" VerticalAlignment="Center">
    <FontIcon Glyph="&#xE72E;" FontSize="48" />
    <TextBlock Text="Notes locked" Style="{StaticResource SubtitleTextBlockStyle}" HorizontalAlignment="Center" />
    <PasswordBox x:Name="PassphraseBox" PlaceholderText="Passphrase" KeyDown="OnKeyDown"
                 AutomationProperties.Name="Passphrase" />
    <Button Content="Unlock" Style="{StaticResource AccentButtonStyle}" HorizontalAlignment="Stretch"
            Click="OnUnlockClick" IsEnabled="{x:Bind ViewModel.IsBusy, Mode=OneWay, Converter={StaticResource InvertBool}}" />
    <InfoBar Severity="Error" IsClosable="False" Message="{x:Bind ViewModel.Error, Mode=OneWay}"
             IsOpen="{x:Bind ViewModel.Error, Mode=OneWay, Converter={StaticResource NotNullToBool}}" />
  </StackPanel>
</Page>
```

Not run — check before use.
```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using MyApp.Core.ViewModels;

namespace MyApp.Views;

public sealed partial class LockPage : Page
{
    public LockViewModel ViewModel { get; } = App.Services.GetRequiredService<LockViewModel>();

    public LockPage()
    {
        InitializeComponent();
        Loaded += (_, _) => PassphraseBox.Focus(FocusState.Programmatic);
    }

    private async void OnUnlockClick(object sender, RoutedEventArgs e) => await UnlockAsync();

    private async void OnKeyDown(object sender, KeyRoutedEventArgs e)
    {
        if (e.Key == Windows.System.VirtualKey.Enter) await UnlockAsync();
    }

    private async Task UnlockAsync()
    {
        string password = PassphraseBox.Password;
        PassphraseBox.Password = "";   // clear the box straight away
        await ViewModel.UnlockCommand.ExecuteAsync(password);
    }
}
```
The two converters (`InvertBool`, `NotNullToBool`) are small `IValueConverter` classes in `App.xaml` resources; or use CommunityToolkit.WinUI.Converters (`BoolNegationConverter`, `EmptyObjectToObjectConverter`).

**Step 5 — wiring.** Register and hook input in one place: `MainWindow`.

Not run — check before use.
```csharp
// NavigationService.Pages: add
[PageKeys.Lock] = typeof(LockPage),

// App.xaml.cs, next to the other registrations:
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<AutoLockService>();
builder.Services.AddSingleton<INotesUnlocker, YourNotesUnlocker>();   // your real implementation
builder.Services.AddTransient<LockViewModel>();

// MainWindow constructor: add AutoLockService autoLock as a parameter, then
autoLock.Configure(settings.AutoLockMinutes);
autoLock.LockRequested += (_, _) => DispatcherQueue.TryEnqueue(ShowLock);

if (Content is UIElement root)
{
    // handledEventsToo: true, so input that a TextBox already handled still counts as activity
    root.AddHandler(UIElement.PointerMovedEvent, new PointerEventHandler((_, _) => autoLock.RecordActivity()), true);
    root.AddHandler(UIElement.KeyDownEvent, new KeyEventHandler((_, _) => autoLock.RecordActivity()), true);
}
AppWindow.Changed += (_, e) =>
{
    if (e.DidPresenterChange || e.DidSizeChange)
    {
        if (settings.LockOnMinimise &&
            AppWindow.Presenter is OverlappedPresenter { State: OverlappedPresenterState.Minimized })
        {
            autoLock.LockNow();
        }
    }
};

// MainWindow: new method
private void ShowLock()
{
    _navigation.NavigateTo(PageKeys.Lock);
    ContentFrame.BackStack.Clear();   // Back must not return to the unlocked page
    NavView.IsPaneVisible = false;    // set back to true after unlock (listen to Navigated)
    // also: clear the clipboard if you copied a secret, and drop decrypted data from memory
}
```

**Step 6 — tests with a fake clock.** Add `Microsoft.Extensions.TimeProvider.Testing` (10.x, version **unverified**) to the test project via `Directory.Packages.props`.

Not run — check before use.
```csharp
using Microsoft.Extensions.Time.Testing;
using MyApp.Core.Security;

namespace MyApp.Core.Tests;

public sealed class AutoLockServiceTests
{
    [Fact]
    public void Locks_AfterTimeout_WithoutActivity()
    {
        var time = new FakeTimeProvider();
        using var sut = new AutoLockService(time);
        int locks = 0;
        sut.LockRequested += (_, _) => locks++;
        sut.Configure(5);

        time.Advance(TimeSpan.FromMinutes(4));
        Assert.Equal(0, locks);
        time.Advance(TimeSpan.FromMinutes(1));
        Assert.Equal(1, locks);
        Assert.True(sut.IsLocked);
    }

    [Fact]
    public void Activity_PushesTheDeadlineBack()
    {
        var time = new FakeTimeProvider();
        using var sut = new AutoLockService(time);
        int locks = 0;
        sut.LockRequested += (_, _) => locks++;
        sut.Configure(5);

        time.Advance(TimeSpan.FromMinutes(4));
        sut.RecordActivity();
        time.Advance(TimeSpan.FromMinutes(4));
        Assert.Equal(0, locks);
    }

    [Fact]
    public void ZeroMinutes_NeverLocks()
    {
        var time = new FakeTimeProvider();
        using var sut = new AutoLockService(time);
        sut.Configure(0);
        time.Advance(TimeSpan.FromDays(1));
        Assert.False(sut.IsLocked);
    }
}
```

**Step 7 — settings UI.** In `SettingsPage.xaml` add a `NumberBox` (`Minimum="0" Maximum="120" SpinButtonPlacementMode="Inline"`) bound to a new `AutoLockMinutes` partial property on `SettingsViewModel`, whose `OnAutoLockMinutesChanged` saves settings and calls `autoLock.Configure(value)`; and a `ToggleSwitch` for `LockOnMinimise`.

**Watch for:** Windows session lock (Win+L) should also lock the notes — register with `WTSRegisterSessionNotification` and handle `WM_WTSSESSION_CHANGE`/`WTS_SESSION_LOCK` (needs a window subclass in WinUI 3), or poll `SystemEvents.SessionSwitch` from the `Microsoft.Win32.SystemEvents` package **(unverified in WinUI 3 unpackaged)**. Locking the UI is not enough by itself: the key and decrypted entries must be wiped from memory on lock, or a memory dump still shows them ([[Postmortems - Security Breaches in Password Managers and Auth]]).

## What great looks like
Added 2026-12-01; not part of the 2026-11-28 build check.

- [ ] Builds with 0 warnings in both packaged and unpackaged modes; the switch is one MSBuild property.
- [ ] View models live in the Core project, have no WinUI references and are unit-tested.
- [ ] Single instance: a second launch activates the first window and passes its arguments.
- [ ] Mica backdrop with a fallback; theme follows the system and can be overridden; title bar drag regions work with the custom `TitleBar`.
- [ ] Window size, position and state restored, clamped to visible monitors, correct at 100–200% scaling.
- [ ] Keyboard: `NavigationView` reachable, access keys on commands, focus visuals visible.
- [ ] Narrator reads every control; high-contrast themes checked.
- [ ] Startup to first frame < 1.5 s on a mid-range PC (ReadyToRun on); idle CPU ≈ 0%.
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], Windows section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| UWP APIs (`Windows.UI.Xaml`, `CoreDispatcher`, `Window.Current`) | Not available in WinUI 3 | `Microsoft.UI.Xaml`, `DispatcherQueue`, the app's window reference |
| WPF habits (`Dispatcher.Invoke`, `x:Static`, triggers) | Do not exist in WinUI | `DispatcherQueue.TryEnqueue`, `x:Bind`, VisualStateManager |
| `{Binding}` everywhere | Slower, no compile-time checks | `{x:Bind}` with `Mode=OneWay` where needed |
| Forgetting `WindowsPackageType=None` details for unpackaged | Crashes at startup looking for package identity | Follow the template's switch and bootstrapper settings |
| `ContentDialog` without `XamlRoot` | "XamlRoot must be set" exception | Set `dialog.XamlRoot = this.Content.XamlRoot` |
| `async void` everywhere | Unobserved crashes | `async Task` commands (CommunityToolkit.Mvvm `[RelayCommand]`) |
| File pickers without the window handle (unpackaged) | Picker fails | `InitializeWithWindow.Initialize(picker, hwnd)` |

## Pitfalls
- **Starting from the VS template's packaged defaults** and writing file paths that assume package identity. Decide packaged vs unpackaged first; this csproj makes both explicit.
- **Mixing settings locations.** Packaged and unpackaged builds store settings in different folders; a user switching from your website build to the Store build starts fresh unless you add import.
- **Doing heavy work in the `App` constructor.** The window should appear fast; load data after `Activate()` ([[Performance and Startup Time for Desktop Apps]]).
- **Using `Window.Current`.** It's always null in WinUI 3 desktop. Keep a reference to your window (as `App` does).
- **Calling UI from `AppInstance.Activated`.** It fires on a background thread; always `DispatcherQueue.TryEnqueue`.
- **Unpinned 2.x minor upgrades.** Windows App SDK ships minors roughly monthly with `RuntimeCompatibilityChange`-gated fixes; upgrade on purpose and retest.

## FAQ
**Should I use WinUI 3 or WPF for my next app?**
WinUI 3 for a window-first Windows 11 app where the native look matters and a ~280 MB self-contained install is acceptable; WPF + WPF-UI for tray-first utilities, smaller installs and a more mature ecosystem. See [[Windows Desktop Stack Picks]].

**Why is the unpackaged publish so big (about 281 MB)?**
`WindowsAppSDKSelfContained=true` copies the Windows App Runtime and the .NET runtime next to the exe, so the app runs on PCs without either installed. Framework-dependent builds are far smaller but fail silently where the runtime is missing.

**Can I run the same build in the Store and from my website?**
No: build twice from the same csproj, once with `-p:Packaged=true` (MSIX for Partner Center) and once without (Velopack Setup.exe). Settings live in different folders in each, see [[#Pitfalls]].

**How do I add a page?**
Follow "How to extend" item 1, or the [[#Worked example]] which adds a Lock page end to end (key, page, view model, DI, NavigationService entry).

**Why are the view models in a plain `net10.0` project?**
So xUnit can test them without WinUI, a window or a dispatcher. WinUI types stay behind `INavigationService` and `IThemeService`; see [[Testing MVVM View Models]].

**Does WinUI 3 support a tray icon?**
Not built in. Add `H.NotifyIcon.WinUI` and hide the window with `AppWindow.Hide()`; for a tray-first product use [[Template - WPF Tray Utility]] instead.

**Can I target Windows 10?**
Yes: Windows App SDK supports Windows 10 1809 (build 17763) and later. Mica falls back to a plain background on Windows 10, so test on both. **Unverified** for 2.x: check the minimum in the release notes before promising Windows 10 support.

**Do I need Visual Studio?**
Not to build, test or publish (all verified with the CLI on 2026-11-28), but you do for Store `.msixupload` packages and for the XAML designer and Hot Reload.

## Unverified / changes fast
- `dotnet new` template pack and short name for WinUI 3: **unverified**; Visual Studio's template is the safe route.
- Store `.msixupload` from the CLI (`UapAppxPackageBuildMode=StoreUpload`) failed without Visual Studio on 2026-11-28; whether adding Visual Studio's MSIX/C++ components fixes it: **unverified**.
- `AppWindow.TitleBar.PreferredTheme`: **unverified**, left as a comment (the name `PreferredTheme` and a `TitleBarTheme` type do appear in the 2.7.0 `Microsoft.UI.winmd`, but the code was not compiled against them).
- Run-time behaviour (single-instance redirection, Mica, theme, window size restore): built, not run.
- Windows App SDK 2.x: SemVer, NuGet version equals SDK version, serviced to 2027-04-29 (confirmed). 1.8 left servicing 2026-09-24.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — WinUI 3 and WPF apps to read for navigation, settings and packaging setups.
- [[Reference Repos - Security and Password Apps]] — open-source security apps (password managers, authenticators): compare their lock/unlock and auto-lock flows with the worked example.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how larger desktop apps layer UI, core and platform code.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — NavigationView, back stack and dialog behaviour rules.
- https://github.com/microsoft/WinUI-Gallery — every WinUI control with sample XAML (TitleBar, NavigationView, InfoBar, NumberBox).
- https://github.com/microsoft/WindowsAppSDK-Samples — official samples incl. app lifecycle, single instance and notifications.
- https://learn.microsoft.com/en-us/dotnet/standard/datetime/timeprovider-overview — `TimeProvider` and `FakeTimeProvider` used in the worked example.

## Sources
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — 2.7.0 stable (2026-11-17), lifecycle table (checked 2026-11-28)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-2-0 — SemVer, TitleBar drag-region change in 2.1.3, `SystemBackdropElement`, 2.7.0 fixes (checked 2026-11-28)
- https://www.nuget.org/packages/Microsoft.WindowsAppSDK — 2.7.0 (checked 2026-11-28)
- https://www.nuget.org/packages/Microsoft.Windows.SDK.BuildTools — 10.0.28000.2957 (checked 2026-11-28)
- https://learn.microsoft.com/en-us/windows/apps/develop/title-bar — `ExtendsContentIntoTitleBar` must be set in code, in the constructor (checked 2026-11-28)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/applifecycle/applifecycle-single-instance — `FindOrRegisterForKey`, `CoWaitForMultipleObjects` redirection pattern (via [[Desktop Starter Template]], from knowledge)
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 (checked 2026-11-28)

## Related
- [[Template - .NET Solution Conventions]] · [[Template - WPF Tray Utility]] · [[Template - GitHub Actions Release Pipeline for a Windows App]]
- [[Desktop Starter Template]] · [[Windows Desktop Stack Picks]] · [[Modern Windows Look and Fluent Design]]
- [[MVVM and Dependency Injection]] · [[Testing MVVM View Models]] · [[Composition Roots and Dependency Injection Design]]
- [[Packaging and Installers]] · [[Auto-Update Options]] · [[Code Signing and SmartScreen]] · [[Windows on ARM64 for Desktop Apps]]
- [[Template - Avalonia App]] — when the same app must also run on macOS and Linux
