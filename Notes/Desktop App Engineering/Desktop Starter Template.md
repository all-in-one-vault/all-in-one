---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, starter-template]
source: claude-chat
cssclasses: [sec-desktop]
type: template
summary: "The default .NET 10 + WPF-UI + Velopack repo for small Windows utilities: project layout, global.json, Directory.Build/Packages.props, csproj, app.manifest, Program.cs start-up order, single instance, crash reporting, a WinUI 3 variant, CI and how to turn it into a dotnet new template."
use-when: ["starting a new Windows utility, tray app or productivity app", "setting up Directory.Build.props, central package versions or app.manifest", "getting the Program.cs start-up order right (Velopack, logger, single instance, host, UI)", "turning a repo into a dotnet new template", "debugging template problems like two Main methods or settings in System32"]
stack: [csharp, dotnet, wpf, wpf-ui, winui3, velopack, serilog, sentry, github-actions]
level: intermediate
verified: 2026-11-27
---

# Desktop Starter Template

This is the default stack and repo layout for Windows utilities in this vault: gaming tools, tray tools (clipboard history, focus timer), security apps such as a 2FA authenticator, and productivity apps such as a notes editor. It's opinionated on purpose, so every new app starts with tray, updates, signing and diagnostics already in place. [[Windows Desktop Stack Picks]] explains why this stack. [[From Zero to Shipped Walkthrough]] uses this template to take one small app from `dotnet new` all the way to a signed, auto-updating release.

> [!summary] TL;DR
> - **Stack:** C# 14 on **.NET 10 LTS**, **WPF + WPF-UI 4.3.0** (WinUI 3 on Windows App SDK 2.7 for flagship apps), CommunityToolkit.Mvvm 8.4.2, Generic Host, Serilog, opt-in Sentry, **Velopack 1.2.161**, Artifact Signing, GitHub Actions.
> - **Projects:** `App` (UI) → `Core` (pure `net10.0`) and `Platform` (Win32 behind interfaces), plus an optional tiny signed `Elevated` helper. Tests: xUnit + a FlaUI smoke test.
> - **`Main` order is the template:** Velopack → bootstrap logger → single instance (forward args) → settings → consent-gated Sentry → Generic Host → WPF `App`.
> - **Pin everything:** `global.json` for the SDK, `Directory.Packages.props` for packages. Never put `RuntimeIdentifier`/`SelfContained` in `Directory.Build.props`.
> - **Never store data next to the exe.** Velopack replaces `current\` on every update; data goes to `%LOCALAPPDATA%\YourCompany\MyUtility`.
> - Make it a `dotnet new` template (`.template.config/template.json`, `sourceName: MyUtility`) so each new app is one command.

## Use this note when
- You are creating a new Windows app and want the files, not the theory.
- You need a known-good `Directory.Build.props`, `Directory.Packages.props`, csproj or `app.manifest`.
- A new app misbehaves at start-up (two `Main`s, exits when the window closes, files in System32, Velopack hooks not running).

Read instead:
- Why WPF/WinUI and not Tauri/Electron → [[Windows Desktop Stack Picks]] and [[Cross-Platform Desktop Frameworks Compared]].
- The full walk from empty folder to signed release → [[From Zero to Shipped Walkthrough]].
- The release workflow (sign → pack → upload → winget) → [[Desktop Testing Crash Reporting and CI]].
- Packaging choices (Velopack vs MSIX vs Inno) → [[Packaging and Installers]].

## Default stack

| Layer | Choice (version checked 2026-11) | Alternative |
|---|---|---|
| Language/runtime | **C# 14 on .NET 10 (LTS, supported until 2028-11-14)** | Rust (security-critical core, e.g. an authenticator or file encryptor). .NET 11 (STS, 2026-11-10) only if you need a specific 11 feature |
| UI | **WPF + WPF-UI 4.3.0** (Fluent, Mica, TitleBar, NavigationView) and **WPF-UI.Tray 4.3.0** for utilities. **WinUI 3 / Windows App SDK 2.7** for flagship apps | Tauri 2 for a cross-platform or security-critical app |
| MVVM | **CommunityToolkit.Mvvm 8.4.2**, using source-generated `[ObservableProperty]` partial properties and `[RelayCommand]` | — |
| DI/hosting | `Microsoft.Extensions.Hosting` 10.x (config, logging, DI and hosted services in one place) | — |
| Logging | **Serilog 4.4** + `Serilog.Sinks.File` 7.0 + `Serilog.Extensions.Hosting` writing a rolling file in `%LOCALAPPDATA%` | MEL file provider |
| Crash reporting | **Sentry 7.1** (opt-in) | — |
| Settings | JSON in `%LOCALAPPDATA%`, atomic save, versioned with migrations. Secrets go through DPAPI | SQLite for larger data, see [[Local Data Storage and Encryption]] |
| Install + update | **Velopack 1.2.161** (Setup.exe, portable zip, deltas, GitHub Releases) | Inno Setup + your own updater, MSIX for the Store |
| Signing | **Azure Artifact Signing** via `vpk --azureTrustedSignFile` (or a `--signTemplate` on 1.2.x, see [[Code Signing and SmartScreen]]) | OV cert in a cloud HSM (needed if you are an individual outside the US/Canada) |
| Distribution | Website/GitHub + **Microsoft Store** + **winget** | — |
| CI | GitHub Actions, `windows-latest`, triggered by tags | — |
| Tests | xUnit + FlaUI smoke test | — |

Deeper notes per layer:
- MVVM and DI: [[MVVM and Dependency Injection]]
- Shell services: [[Tray Startup Single Instance and Hotkeys]]
- Settings, toasts and logs: [[Notifications Settings Logging and System Integration]]
- Paths, registry keys and `myapp://` handlers: [[Windows Paths Registry and Protocol Handlers Reference]]
- Pipes and workers: [[IPC and Background Workers]]
- Strings: [[Localisation for Desktop Apps]]
- Theme: [[Modern Windows Look and Fluent Design]]
- Keyboard, screen reader and high contrast: [[Accessibility for Desktop Apps]]

## Decision guide: which variant of the template

| If the app… | Use | Change from the default |
|---|---|---|
| Is a tray utility or gaming tool | **WPF variant (default)** | None |
| Is a flagship productivity app, Windows 11 look matters most | **WinUI 3 variant** (below) | Swap the App project; Core/Platform/tests stay |
| Needs admin for some actions | Add `MyUtility.Elevated` | Keep the UI `asInvoker`; talk over a named pipe |
| Is a security app (authenticator, file encryptor) | Rust core (C ABI or Tauri) | Replace `Core` with a Rust crate; crash-only telemetry |
| Must also run on macOS/Linux | Avalonia 12 or Tauri 2 | Different template; see [[Cross-Platform Desktop Frameworks Compared]] |
| Will be sold only in the Store | Add an MSIX packaging project | Store handles updates, so drop Velopack's update UI |

## Project dependency diagram

```mermaid
flowchart LR
    App[MyUtility.App<br/>WPF, Views, ViewModels, Shell services] --> Core[MyUtility.Core<br/>net10.0, pure logic]
    App --> Platform[MyUtility.Platform<br/>P/Invoke, registry, display, power]
    Platform --> Core
    Elevated[MyUtility.Elevated<br/>tiny admin helper exe] --> Core
    Elevated --> Platform
    CoreTests[MyUtility.Core.Tests] --> Core
    Smoke[MyUtility.SmokeTests<br/>FlaUI] -. launches .-> App
    App -. named pipe / runas .-> Elevated
```

Rules:
- **Core** has no Windows or UI references, so it targets plain `net10.0` and its tests run fast anywhere.
- **Platform** is the only project that talks to Win32. Expose it through interfaces such as `IDisplayService` and `IStartupRegistration` so view models can be tested against fakes ([[Test Doubles Mocking and OS Seams]]).
- **Elevated** exists only if you need admin rights. It must stay small, validate every argument, and be signed.

## Folder structure

Not run — check before use.
```
MyUtility/
├─ .github/workflows/
│  ├─ ci.yml                  # build + test on PRs
│  └─ release.yml             # tag v* → publish, sign, vpk pack, upload, winget
├─ src/
│  ├─ MyUtility.App/          # WPF UI project
│  │  ├─ Assets/              # app.ico (16–256), tray-light.ico, tray-dark.ico
│  │  ├─ Views/               # MainWindow.xaml, Pages/*.xaml
│  │  ├─ ViewModels/          # ShellViewModel, SettingsViewModel ...
│  │  ├─ Shell/               # TrayService, HotkeyService, SingleInstance, StartupService
│  │  ├─ Services/            # NavigationService, DialogService, UpdateService
│  │  ├─ Strings/             # Resources.resx (+ Resources.de.resx …)
│  │  ├─ app.manifest         # asInvoker, PerMonitorV2, supportedOS, longPathAware
│  │  ├─ App.xaml(.cs)        # resources + host wiring; no StartupUri
│  │  ├─ Program.cs           # VelopackApp → logger → single instance → host → UI
│  │  └─ MyUtility.App.csproj
│  ├─ MyUtility.Core/         # pure logic, no UI refs (profiles, rules, licence check, settings model)
│  ├─ MyUtility.Platform/     # P/Invoke + Windows APIs behind interfaces
│  └─ MyUtility.Elevated/     # optional tiny helper exe for admin-only actions (signed)
├─ tests/
│  ├─ MyUtility.Core.Tests/
│  └─ MyUtility.SmokeTests/   # FlaUI: launch, open settings, quit
├─ signing/metadata.json      # Artifact Signing endpoint/account/profile (no secrets)
├─ store/                     # Store listing text, screenshots, MSI/EXE return codes
├─ winget/                    # manifest templates
├─ docs/                      # CHANGELOG.md, PRIVACY.md, AV-FAQ.md (hashes)
├─ .template.config/template.json   # makes this repo a `dotnet new` template
├─ .editorconfig
├─ .gitignore
├─ global.json                # pins the SDK
├─ Directory.Build.props      # Version, Company, Product, nullable, analyzers
├─ Directory.Packages.props   # central package versions
└─ MyUtility.slnx
```

## Step 1: scaffold it with `dotnet new`

Not run — check before use.
```powershell
mkdir MyUtility; cd MyUtility
dotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature
dotnet new gitignore
dotnet new editorconfig
dotnet new sln -n MyUtility                       # .NET 10 SDK writes .slnx by default (unverified; use --format slnx to be explicit)

dotnet new wpf       -n MyUtility.App       -o src/MyUtility.App
dotnet new classlib  -n MyUtility.Core      -o src/MyUtility.Core
dotnet new classlib  -n MyUtility.Platform  -o src/MyUtility.Platform
dotnet new console   -n MyUtility.Elevated  -o src/MyUtility.Elevated
dotnet new xunit     -n MyUtility.Core.Tests -o tests/MyUtility.Core.Tests
dotnet new xunit     -n MyUtility.SmokeTests -o tests/MyUtility.SmokeTests

dotnet sln add (Get-ChildItem -Recurse -Filter *.csproj)

dotnet add src/MyUtility.App       reference src/MyUtility.Core src/MyUtility.Platform
dotnet add src/MyUtility.Platform  reference src/MyUtility.Core
dotnet add src/MyUtility.Elevated  reference src/MyUtility.Core src/MyUtility.Platform
dotnet add tests/MyUtility.Core.Tests reference src/MyUtility.Core
```
On the .NET 10 SDK, `dotnet package add` is the new noun-first spelling and the old `dotnet add package` still works. With central package management you add a `<PackageReference Include="..."/>` without a version and keep the version in `Directory.Packages.props`.

There is no built-in `dotnet new xunit3` template on the .NET 10 SDK (checked 2026-11-28 with SDK 10.0.404). Use `dotnet new xunit` and swap the package references to the xUnit v3 packages pinned below, exactly as [[Template - .NET Solution Conventions]] and [[Template - WPF Tray Utility]] do (both build-checked).

> [!warning] Build-check findings (2026-11-28)
> The AI Build Kit templates that grew out of this note were compiled with the .NET 10 SDK. Three problems found there also apply here and are now fixed above: `GenerateDocumentationFile` must be `true` (with `CS1591` suppressed) or Release builds fail; XML comments can't contain `--` (`MSB4025`); and the `App` constructor trap below. If you use Meziantou analyzers, events should be `EventHandler<T>` rather than `Action<T>` (`MA0046`). For a version that compiles end to end, start from [[Template - WPF Tray Utility]].

## Step 2: shared build files

### `global.json`

Not run — check before use.
```json
{ "sdk": { "version": "10.0.100", "rollForward": "latestFeature" } }
```
This pins the SDK feature band, so a new SDK on the CI runner doesn't change analyser warnings under you. Bump it on purpose. `latestFeature` allows any 10.0.1xx/2xx/3xx patch or feature band at or above `10.0.100`; use `latestPatch` to stay strictly inside the 10.0.1xx band.

### `Directory.Build.props`

Not run — check before use.
```xml
<Project>
  <PropertyGroup>
    <!-- Identity: one place for version + metadata (stamped into every exe/dll version resource) -->
    <Version>1.0.0</Version>                       <!-- CI overrides: -p:Version=1.2.3 -->
    <Company>YourCompany</Company>
    <Product>My Utility</Product>
    <Authors>YourCompany</Authors>
    <Copyright>© 2026 YourCompany</Copyright>
    <NeutralLanguage>en-US</NeutralLanguage>

    <!-- Language and quality -->
    <LangVersion>latest</LangVersion>              <!-- C# 14 on the .NET 10 SDK -->
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <EnableNETAnalyzers>true</EnableNETAnalyzers>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <GenerateDocumentationFile>true</GenerateDocumentationFile> <!-- needed so IDE0005 (unused usings) is checked in build; false + IDE0005 as warning fails with "EnableGenerateDocumentationFile" -->
    <NoWarn>$(NoWarn);CS1591</NoWarn>               <!-- don't demand XML docs on every public member -->

    <!-- Reproducible builds -->
    <Deterministic>true</Deterministic>
    <ContinuousIntegrationBuild Condition="'$(GITHUB_ACTIONS)' == 'true'">true</ContinuousIntegrationBuild>
    <DebugType>portable</DebugType>                <!-- PDBs for Sentry symbol upload; vpk excludes *.pdb by default -->

    <!-- Don't fail the build on the experimental WPF ThemeMode API -->
    <NoWarn>$(NoWarn);WPF0001</NoWarn>
  </PropertyGroup>
</Project>
```
**Gotcha:** don't put `RuntimeIdentifier` or `SelfContained` in `Directory.Build.props`. Every class library and test project inherits it, which causes restore and test-host problems. Put them in the App project, or pass them to `dotnet publish`.

`LangVersion=latest` follows the SDK, so pinning `global.json` also pins the C# version. Static analysis settings in depth: [[Static Analysis and Nullable Reference Types]].

### `Directory.Packages.props` (central package management)

Not run — check before use.
```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
  </PropertyGroup>
  <ItemGroup Label="App">
    <PackageVersion Include="Velopack"                      Version="1.2.161" /> <!-- keep vpk CLI on the same version -->
    <PackageVersion Include="WPF-UI"                        Version="4.3.0" />
    <PackageVersion Include="WPF-UI.Tray"                   Version="4.3.0" />
    <PackageVersion Include="CommunityToolkit.Mvvm"         Version="8.4.2" />
    <PackageVersion Include="Microsoft.Extensions.Hosting"  Version="10.0.0" />  <!-- any 10.0.x patch; latest patch unverified -->
    <PackageVersion Include="Serilog"                       Version="4.4.0" />
    <PackageVersion Include="Serilog.Sinks.File"            Version="7.0.0" />
    <PackageVersion Include="Serilog.Extensions.Hosting"    Version="10.0.0" />  <!-- match the M.E.Hosting major; 11.0.0 is latest (for .NET 11). 10.x patch unverified -->
    <PackageVersion Include="Sentry"                        Version="7.1.0" />
    <PackageVersion Include="System.Security.Cryptography.ProtectedData" Version="10.0.0" /> <!-- DPAPI; version unverified -->
  </ItemGroup>
  <ItemGroup Label="Tests">
    <PackageVersion Include="Microsoft.NET.Test.Sdk"        Version="18.0.0" />  <!-- unverified -->
    <PackageVersion Include="xunit.v3"                      Version="3.2.0" />   <!-- unverified -->
    <PackageVersion Include="xunit.runner.visualstudio"     Version="3.1.0" />   <!-- unverified -->
    <PackageVersion Include="FlaUI.UIA3"                    Version="5.0.0" />   <!-- FlaUI v5.0.0 release; NuGet version unverified -->
  </ItemGroup>
</Project>
```
Versions marked unverified are placeholders. Run `dotnet list package --outdated` after scaffolding and pin what it reports. WPF-UI 4.0.3, 4.1.0 and 4.2.0 are deprecated on NuGet for critical bugs; never pin them. Keep the `vpk` CLI tool on exactly the same version as the `Velopack` package (`dotnet tool install -g vpk --version 1.2.161`).

## Step 3: the App project

### `src/MyUtility.App/MyUtility.App.csproj`

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <AssemblyName>MyUtility</AssemblyName>          <!-- exe = MyUtility.exe; pass the same name to vpk's mainExe option (no double hyphen allowed inside XML comments) -->
    <RootNamespace>MyUtility.App</RootNamespace>
    <StartupObject>MyUtility.App.Program</StartupObject>   <!-- our Main, not the XAML-generated one -->
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>

    <!-- Publish defaults (CI passes the same on the command line) -->
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishReadyToRun>true</PublishReadyToRun>     <!-- faster cold start at logon -->
    <PublishTrimmed>false</PublishTrimmed>          <!-- WPF trimming is unsupported -->
    <SatelliteResourceLanguages>en;de;fr</SatelliteResourceLanguages> <!-- only ship languages you translate -->
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Velopack" />
    <PackageReference Include="WPF-UI" />
    <PackageReference Include="WPF-UI.Tray" />
    <PackageReference Include="CommunityToolkit.Mvvm" />
    <PackageReference Include="Microsoft.Extensions.Hosting" />
    <PackageReference Include="Serilog" />
    <PackageReference Include="Serilog.Sinks.File" />
    <PackageReference Include="Serilog.Extensions.Hosting" />
    <PackageReference Include="Sentry" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\MyUtility.Core\MyUtility.Core.csproj" />
    <ProjectReference Include="..\MyUtility.Platform\MyUtility.Platform.csproj" />
  </ItemGroup>

  <ItemGroup>
    <Resource Include="Assets\**\*.png;Assets\**\*.ico" />
    <InternalsVisibleTo Include="MyUtility.SmokeTests" />
  </ItemGroup>
</Project>
```
`MyUtility.Core.csproj` targets `net10.0`. `MyUtility.Platform.csproj` targets `net10.0-windows10.0.19041.0` and sets `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` if you use `LibraryImport` with pointers.

**ARM64:** Windows on Arm laptops are common in 2026. Publish a second RID (`-r win-arm64`) and pack it as its own Velopack channel (for example `--channel win-arm64`) rather than shipping x64 under emulation. Velopack channel naming per RID: see [[Auto-Update Options]]. Native dependency checks, emulation detection and Arm64 testing: [[Windows on ARM64 for Desktop Apps]].

### `src/MyUtility.App/app.manifest`

Not run — check before use.
```xml
<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.0.0.0" name="YourCompany.MyUtility"/>

  <!-- Never elevate the UI. Admin work goes to MyUtility.Elevated -->
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v2">
    <security>
      <requestedPrivileges xmlns="urn:schemas-microsoft-com:asm.v3">
        <requestedExecutionLevel level="asInvoker" uiAccess="false" />
      </requestedPrivileges>
    </security>
  </trustInfo>

  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <!-- Windows 10 and Windows 11 share this GUID (value from VS's manifest template; unverified this session) -->
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}" />
    </application>
  </compatibility>

  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <!-- WPF on .NET is per-monitor aware already; stating it keeps behaviour explicit (unverified whether required) -->
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
      <!-- Paths over 260 chars (also needs the OS LongPathsEnabled policy) -->
      <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>
    </windowsSettings>
  </application>

  <!-- Modern common controls, used if you show TaskDialog / WinForms dialogs -->
  <dependency>
    <dependentAssembly>
      <assemblyIdentity type="win32" name="Microsoft.Windows.Common-Controls" version="6.0.0.0"
                        processorArchitecture="*" publicKeyToken="6595b64144ccf1df" language="*" />
    </dependentAssembly>
  </dependency>
</assembly>
```

| Manifest setting | Why it's there | What breaks without it |
|---|---|---|
| `asInvoker` | UI never elevates | UAC prompt at every logon start; drag-and-drop from Explorer blocked (UIPI) |
| `supportedOS` Win10/11 GUID | OS stops applying compatibility shims | `GetVersionEx`-style APIs lie, some APIs behave as Windows 8 |
| `PerMonitorV2` | Crisp text when moving between monitors with different scaling | Blurry bitmap-scaled UI on the second monitor |
| `longPathAware` | Paths over 260 chars | `PathTooLongException` in deep user folders (also needs the OS policy) |
| Common-Controls v6 | Themed `TaskDialog` / WinForms dialogs | `TaskDialog` throws, dialogs look like Windows 2000 |

### `App.xaml` (tray app: no `StartupUri`, explicit shutdown)

Not run — check before use.
```xml
<Application x:Class="MyUtility.App.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml"
             ShutdownMode="OnExplicitShutdown">
  <Application.Resources>
    <ResourceDictionary>
      <ResourceDictionary.MergedDictionaries>
        <ui:ThemesDictionary Theme="Dark" />   <!-- replaced at runtime by the theme service -->
        <ui:ControlsDictionary />
      </ResourceDictionary.MergedDictionaries>
    </ResourceDictionary>
  </Application.Resources>
</Application>
```
`ShutdownMode="OnExplicitShutdown"` matters. Without it, closing the last window ends a tray app.

### `Program.cs`: the start-up order that matters

Not run — check before use.
```csharp
using System.IO;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MyUtility.App.Shell;
using MyUtility.Core.Settings;
using Serilog;
using Velopack;

namespace MyUtility.App;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        // 1. Velopack FIRST. During install/update/uninstall it runs the hook and exits the process.
        //    Fast callbacks have hard time limits (install/uninstall 30 s, update 15 s).
        VelopackApp.Build()
            .OnFirstRun(_ => FirstRun.MarkPending())                       // show onboarding later
            .OnBeforeUninstallFastCallback(_ => ShellRegistration.RemoveAll()) // Run key, myapp://, file assoc
            .Run();

        // 2. Bootstrap logger: catches anything that fails before the host exists.
        Directory.CreateDirectory(AppPaths.Logs);
        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Debug()
            .WriteTo.File(Path.Combine(AppPaths.Logs, "startup-.log"),
                          rollingInterval: RollingInterval.Day, retainedFileCountLimit: 3)
            .CreateBootstrapLogger();

        try
        {
            // 3. Single instance: forward args (file path, myapp:// link) and leave.
            using var instance = new SingleInstance("YourCompany.MyUtility");
            if (!instance.IsFirst)
            {
                instance.ForwardToFirst(args);
                return 0;
            }

            // 4. Settings before anything optional: crash-report consent lives there.
            var settingsStore = new JsonSettingsStore(AppPaths.SettingsFile);
            var settings = settingsStore.Load();          // migrates old versions, never throws

            // 5. Sentry only with consent (null = not asked yet, false = said no).
            using IDisposable? sentry = settings.CrashReportsConsent == true
                ? CrashReporting.Init(settings)
                : null;

            // 6. Generic Host: DI, config, logging, hosted services.
            var builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
            {
                Args = args,
                ContentRootPath = AppContext.BaseDirectory,   // the Run key starts us in System32
            });
            builder.Services.AddSerilog((services, lc) => lc
                .MinimumLevel.Information()
                .MinimumLevel.Override("Microsoft", Serilog.Events.LogEventLevel.Warning)
                .Enrich.FromLogContext()
                .WriteTo.File(Path.Combine(AppPaths.Logs, "app-.log"),
                              rollingInterval: RollingInterval.Day,
                              retainedFileCountLimit: 7,
                              fileSizeLimitBytes: 10 * 1024 * 1024,
                              rollOnFileSizeLimit: true));
            builder.Services.AddSingleton<ISettingsStore>(settingsStore);
            builder.Services.AddSingleton(settings);
            builder.Services.AddMyUtilityApp();           // views, view models, shell services (see MVVM note)

            using var host = builder.Build();

            // 7. WPF. Create App BEFORE starting the host so Application.Current exists for services.
            var app = new App(host.Services, instance);
            app.InitializeComponent();
            host.Start();                                 // IHostedService.StartAsync — keep them fast
            int exitCode = app.Run();

            // 8. Stop hosted services off the UI thread to avoid a dispatcher deadlock.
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
}
```

Why each step sits where it does:

| Step | Must come before | Reason |
|---|---|---|
| 1 Velopack | Everything | Install/update/uninstall hooks run and exit the process; anything earlier (logging to a file, a mutex) can block or leave files behind |
| 2 Bootstrap logger | Single instance | A crash in pipe/mutex code must still leave a log |
| 3 Single instance | Settings, host | A second copy must not read/write settings or start hosted services |
| 4 Settings | Sentry | Consent is a setting |
| 5 Sentry | Host | Start-up crashes in DI wiring are captured (if consented) |
| 6 Host build | App | Services and logging exist when `App` constructs |
| 7 `new App` before `host.Start()` | Hosted services | Services that touch `Application.Current.Dispatcher` need it to exist |
| 8 Stop host off UI thread | Exit | Avoids a deadlock when a hosted service posts to the Dispatcher during shutdown |

### `App.xaml.cs`

> [!warning] Compile trap (found 2026-11-28)
> This constructor takes parameters, so it only compiles if `App.xaml` is **not** the `ApplicationDefinition`. With the default build action, WPF generates a `Main` that calls `new App()` and the build fails with `CS7036`. Set `App.xaml`'s build action to `Page` (or add `<EnableDefaultApplicationDefinition>false</EnableDefaultApplicationDefinition>` and include it as a `Page`) and keep your own `Program.Main`. The complete, fixed version is in [[Template - WPF Tray Utility]].

Not run — check before use.
```csharp
using System.Windows;
using System.Windows.Threading;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MyUtility.App.Shell;

namespace MyUtility.App;

public partial class App : Application
{
    private readonly SingleInstance _instance;
    public IServiceProvider Services { get; }
    public static new App Current => (App)Application.Current;

    public App(IServiceProvider services, SingleInstance instance)
    {
        Services = services;
        _instance = instance;
        DispatcherUnhandledException += OnDispatcherUnhandledException;
        AppDomain.CurrentDomain.UnhandledException += (_, e) =>
            Services.GetRequiredService<ILogger<App>>().LogCritical(e.ExceptionObject as Exception, "Unhandled (AppDomain)");
        TaskScheduler.UnobservedTaskException += (_, e) =>
        {
            Services.GetRequiredService<ILogger<App>>().LogError(e.Exception, "Unobserved task exception");
            e.SetObserved();
        };
    }

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var shell = Services.GetRequiredService<ShellService>();

        // Second launches arrive on a pipe thread: marshal to the UI thread.
        _instance.ArgumentsReceived += args => Dispatcher.BeginInvoke(() => shell.HandleActivation(args));
        _instance.StartListening();

        shell.Start(startMinimized: e.Args.Contains("--minimized"), args: e.Args);
    }

    private void OnDispatcherUnhandledException(object s, DispatcherUnhandledExceptionEventArgs e)
    {
        Services.GetRequiredService<ILogger<App>>().LogError(e.Exception, "Unhandled UI exception");
        Sentry.SentrySdk.CaptureException(e.Exception);   // no-op when Sentry isn't initialised
        e.Handled = true;                                  // keep the tray app alive; show a friendly error
        Services.GetRequiredService<Services.IDialogService>().ShowError("Something went wrong", e.Exception.Message);
    }
}
```
`ShellService` owns the tray icon, hotkeys and the main window. `Shutdown()` is only ever called from its Quit command. The services are built in [[Tray Startup Single Instance and Hotkeys]].

Note: `app.Run()` calls `OnStartup` with the args WPF reads from the command line, which match `args` passed to `Main` for a normal launch. Velopack-specific arguments never reach here because `VelopackApp.Run()` exits first for hook invocations.

### `Shell/AppPaths.cs`

Not run — check before use.
```csharp
namespace MyUtility.App.Shell;

public static class AppPaths
{
    // Velopack installs to %LocalAppData%\YourCompany.MyUtility\current\ and REPLACES 'current' on update.
    // Never store user data next to the exe. Use a separate folder:
    public static string Root { get; } = IsPortable()
        ? Path.Combine(Directory.GetParent(AppContext.BaseDirectory.TrimEnd('\\'))!.FullName, "data") // beside the stub, not in current\ (portable layout unverified)
        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyUtility");

    public static string Logs => Path.Combine(Root, "logs");
    public static string SettingsFile => Path.Combine(Root, "settings.json");
    public static string Data => Path.Combine(Root, "data");

    private static bool IsPortable() =>
        File.Exists(Path.Combine(AppContext.BaseDirectory, "portable.flag"));
}
```
Velopack's own install root is `%LocalAppData%\<packId>\` (here `YourCompany.MyUtility`), which is different from the data root `%LocalAppData%\YourCompany\MyUtility`. Keeping them apart means uninstalling the app does not silently delete user data unless you choose to. All the standard folders and when to use each are in [[Windows Paths Registry and Protocol Handlers Reference]].

### `Shell/SingleInstance.cs` (compact working version)

Not run — check before use.
```csharp
using System.IO.Pipes;
using System.Security.Principal;
using System.Text.Json;

namespace MyUtility.App.Shell;

public sealed class SingleInstance : IDisposable
{
    private readonly Mutex _mutex;
    private readonly string _pipeName;
    private readonly CancellationTokenSource _cts = new();
    public bool IsFirst { get; }
    public event Action<string[]>? ArgumentsReceived;

    public SingleInstance(string appId)
    {
        // Mutex: Local\ = per logon session. Pipe names are machine-wide, so add the user SID.
        string sid = WindowsIdentity.GetCurrent().User?.Value ?? "nouser";
        _mutex = new Mutex(initiallyOwned: true, $@"Local\{appId}", out bool created);
        IsFirst = created;
        _pipeName = $"{appId}.{sid}";
    }

    public void ForwardToFirst(string[] args)
    {
        try
        {
            NativeMethods.AllowSetForegroundWindow(NativeMethods.ASFW_ANY); // we are the foreground launch; let the first instance take focus
            using var client = new NamedPipeClientStream(".", _pipeName, PipeDirection.Out, PipeOptions.CurrentUserOnly);
            client.Connect(timeout: 3000);
            JsonSerializer.Serialize(client, args);
        }
        catch (Exception ex) when (ex is TimeoutException or IOException)
        {
            // First instance is starting or hung. Exit quietly; don't start a second copy.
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
                var args = await JsonSerializer.DeserializeAsync<string[]>(server, cancellationToken: _cts.Token) ?? [];
                ArgumentsReceived?.Invoke(args);
            }
            catch (OperationCanceledException) { break; }
            catch (Exception) { /* bad client: keep listening */ }
        }
    });

    public void Dispose()
    {
        _cts.Cancel();
        if (IsFirst) _mutex.ReleaseMutex();   // must run on the thread that created it (Main)
        _mutex.Dispose();
    }
}

internal static partial class NativeMethods
{
    public const int ASFW_ANY = -1;
    [System.Runtime.InteropServices.LibraryImport("user32.dll")]
    [return: System.Runtime.InteropServices.MarshalAs(System.Runtime.InteropServices.UnmanagedType.Bool)]
    public static partial bool AllowSetForegroundWindow(int dwProcessId);
}
```
`PipeOptions.CurrentUserOnly` makes Windows check that both ends run as the same user **and at the same elevation**. That stops another user (or a non-elevated process talking to an elevated one) from injecting arguments. Treat forwarded args as untrusted anyway: they can carry `myapp://` links. The full version, with activation and focus handling, is in [[Tray Startup Single Instance and Hotkeys]]. Pipe protocols in general are covered in [[IPC and Background Workers]].

Two small hardening points for a paid app:
- `JsonSerializer.Serialize(client, args)` writes until the client disposes; the server reads to end of stream. If you later send multiple messages per connection, add length-prefix framing.
- Cap what you accept (for example at most 32 args, each at most 32 KB) before acting on them.

### `Shell/CrashReporting.cs`

Not run — check before use.
```csharp
namespace MyUtility.App.Shell;

public static class CrashReporting
{
    public static IDisposable Init(AppSettings s) => Sentry.SentrySdk.Init(o =>
    {
        o.Dsn = "https://<key>@o<org>.ingest.sentry.io/<project>";
        o.IsGlobalModeEnabled = true;          // recommended for client apps
        o.AutoSessionTracking = true;          // release health (crash-free sessions); default is false
        o.SendDefaultPii = false;              // default false — keep it that way
        o.TracesSampleRate = 0.0;              // no performance tracing in a utility
        o.Release = $"myutility@{typeof(CrashReporting).Assembly.GetName().Version}";
        o.SetBeforeSend((ev, _) => Scrubber.Scrub(ev));  // strip user paths, window titles; return null to drop
    });
}
```
A Sentry DSN is not a secret (it only allows sending events), but don't hard-code it in a public repo you don't want spammed; inject it at build time with a `-p:SentryDsn=...` property if that matters. More in [[Analytics Crash Reporting and Experiments]].

## Step 3b (optional): the WinUI 3 variant of the App project

Use this for a flagship productivity app. `Core`, `Platform`, tests and CI stay the same.

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <TargetPlatformMinVersion>10.0.17763.0</TargetPlatformMinVersion>
    <UseWinUI>true</UseWinUI>
    <AssemblyName>MyUtility</AssemblyName>
    <RootNamespace>MyUtility.App</RootNamespace>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>

    <!-- Unpackaged + self-contained: Velopack ships the folder, no MSIX, no runtime install -->
    <WindowsPackageType>None</WindowsPackageType>
    <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>

    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishReadyToRun>true</PublishReadyToRun>
    <PublishTrimmed>false</PublishTrimmed>          <!-- Microsoft's own docs: turn off if Release crashes -->

    <!-- Our own Main, so Velopack and single instance run first -->
    <DefineConstants>$(DefineConstants);DISABLE_XAML_GENERATED_MAIN</DefineConstants>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.WindowsAppSDK" />  <!-- 2.7.0 in Directory.Packages.props -->
    <PackageReference Include="Microsoft.Windows.SDK.BuildTools" />
    <PackageReference Include="Velopack" />
    <PackageReference Include="CommunityToolkit.Mvvm" />
    <PackageReference Include="Microsoft.Extensions.Hosting" />
    <PackageReference Include="Serilog.Extensions.Hosting" />
    <PackageReference Include="Serilog.Sinks.File" />
  </ItemGroup>
</Project>
```

WinUI 3 `Program.cs` differences (the rest of the order is identical):

Not run — check before use.
```csharp
[STAThread]
public static int Main(string[] args)
{
    VelopackApp.Build().Run();                 // still first
    WinRT.ComWrappersSupport.InitializeComWrappers();

    // Single instance: WinUI has AppInstance.FindOrRegisterForKey, or reuse the mutex + pipe class above.
    var keyInstance = Microsoft.Windows.AppLifecycle.AppInstance.FindOrRegisterForKey("YourCompany.MyUtility");
    if (!keyInstance.IsCurrent)
    {
        var activation = Microsoft.Windows.AppLifecycle.AppInstance.GetCurrent().GetActivatedEventArgs();
        keyInstance.RedirectActivationToAsync(activation).AsTask().Wait();   // see the WinUI single-instance doc for the STA-safe pattern
        return 0;
    }

    Microsoft.UI.Xaml.Application.Start(p =>
    {
        var context = new Microsoft.UI.Dispatching.DispatcherQueueSynchronizationContext(
            Microsoft.UI.Dispatching.DispatcherQueue.GetForCurrentThread());
        SynchronizationContext.SetSynchronizationContext(context);
        _ = new App();                         // build the host inside App, as in the WPF version
    });
    return 0;
}
```
Microsoft's single-instance doc warns that blocking `.Wait()` on `RedirectActivationToAsync` from an STA thread can deadlock and shows a helper that waits on a separate thread; copy that pattern. Packaged-vs-unpackaged differences for toasts and resources: [[Notifications Settings Logging and System Integration]] and [[Localisation for Desktop Apps]].

## Step 4: repo hygiene files

### `.editorconfig` highlights (add to the generated file)

Not run — check before use.
```ini
[*.cs]
dotnet_diagnostic.CA2007.severity = none        # ConfigureAwait: UI app, we want the context back
dotnet_diagnostic.CA1848.severity = suggestion  # LoggerMessage delegates: nice, not mandatory
dotnet_diagnostic.CA1303.severity = none        # literal strings: we localise via resx instead
dotnet_diagnostic.CA2000.severity = warning     # dispose objects (pipes, streams, mutexes)
dotnet_diagnostic.VSTHRD100.severity = error    # no async void except event handlers (if using VS threading analyzers)
csharp_style_namespace_declarations = file_scoped:warning
csharp_prefer_braces = when_multiline:suggestion
dotnet_style_require_accessibility_modifiers = always:warning

[*.xaml]
indent_size = 4
```

### `.gitignore` additions (on top of `dotnet new gitignore`)

Not run — check before use.
```
# build outputs
publish/
Releases/          # vpk output
*.nupkg
# signing: never commit keys or certs
*.pfx
*.p12
*.snk
signing/*.secret.*
# local settings
*.user
.vs/
launchSettings.local.json
```
Commit `signing/metadata.json`. It holds only the endpoint, account name and profile name, no secrets.

### `signing/metadata.json`

Not run — check before use.
```json
{
  "Endpoint": "https://eus.codesigning.azure.net",
  "CodeSigningAccountName": "YOUR_ACCOUNT_NAME",
  "CertificateProfileName": "YOUR_PROFILE_NAME"
}
```
The endpoint must match the region your Artifact Signing account lives in (for example `eus` = East US, `weu` = West Europe, `neu` = North Europe). Artifact Signing Public Trust is open to organisations in the US, Canada, EU, UK, Australia, New Zealand, Japan, South Korea, Singapore, Switzerland, Norway and Israel, but to **individuals only in the US and Canada**. Setup details: [[Code Signing and SmartScreen]].

### `.github/workflows/ci.yml` (PR build + test)

Not run — check before use.
```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - run: dotnet restore
      - run: dotnet build -c Release --no-restore
      - run: dotnet test tests/MyUtility.Core.Tests -c Release --no-build
      # Smoke test needs a published app; it runs in release.yml after install.
```
The tag-triggered `release.yml` (publish → sign → `vpk pack` → upload → winget) lives in [[Desktop Testing Crash Reporting and CI]]. Action major versions (`@v4`) are as of writing; check for newer majors (**unverified**).

## Step 5: make it a `dotnet new` template

Once the skeleton builds, turn the repo into a template so every new app starts as one command.

`.template.config/template.json`:

Not run — check before use.
```json
{
  "$schema": "http://json.schemastore.org/template",
  "author": "YourCompany",
  "classifications": [ "Desktop", "WPF", "Tray" ],
  "identity": "YourCompany.Templates.TrayUtility",
  "name": "YourCompany tray utility (WPF + Velopack)",
  "shortName": "yc-tray",
  "sourceName": "MyUtility",
  "preferNameDirectory": true,
  "tags": { "language": "C#", "type": "solution" },
  "symbols": {
    "Company":  { "type": "parameter", "datatype": "string", "defaultValue": "YourCompany", "replaces": "YourCompany" },
    "Product":  { "type": "parameter", "datatype": "string", "defaultValue": "My Utility",  "replaces": "My Utility" },
    "AppGuid":  { "type": "generated", "generator": "guid", "replaces": "00000000-0000-0000-0000-000000000000",
                  "parameters": { "defaultFormat": "D" } }
  },
  "sources": [ { "modifiers": [ { "exclude": [ "**/bin/**", "**/obj/**", "Releases/**", "publish/**", ".vs/**" ] } ] } ]
}
```

Not run — check before use.
```powershell
dotnet new install .\                 # from the template repo root
dotnet new yc-tray -n GameBoost       # renames MyUtility → GameBoost everywhere, incl. file names
dotnet new uninstall .\
```
- `sourceName` replaces that text in file names **and** file contents, which is why the template uses `MyUtility` consistently.
- Use the generated GUID for the Inno `AppId` or any other per-app identifier.
- Template engine details are from general knowledge and weren't re-checked this session (unverified).
- Pass parameters on the command line: `dotnet new yc-tray -n GameBoost --Company "Acme Tools" --Product "Game Boost"` (parameter switch casing follows the symbol name; **unverified** whether a short alias is generated).

The other reuse route is a shared NuGet package, `YourCompany.Desktop.Shell`, holding Tray/Hotkey/SingleInstance/Settings. Do this once you have two apps and the code has stopped changing.

## What every app ships with on day one
- `Program.cs` order: **`VelopackApp.Build().Run()`**, then the bootstrap logger, then the single-instance check (forwarding args), then settings, then Sentry if the user consented, then the host, then the UI.
- **Shell services** (see [[Tray Startup Single Instance and Hotkeys]]):
  - `TrayService`: menu with Open / Settings / Quit, and an icon that swaps for light or dark taskbars.
  - `StartupService`: HKCU Run key, opt-in, launched with `--minimized`.
  - `HotkeyService`: `RegisterHotKey`, a conflict UI, rebindable keys.
  - `SingleInstance`: mutex plus named pipe.
- **Integration** (see [[Notifications Settings Logging and System Integration]]):
  - `NotificationService`: AppNotificationManager, suppressed while a fullscreen game runs.
  - `SettingsStore`: versioned JSON with migrations, export and import.
  - `Diagnostics`: "Copy diagnostics", "Open logs" and a `--smoke-test` mode.
- **UI baseline** (see [[Modern Windows Look and Fluent Design]]):
  - `FluentWindow` + Mica + `TitleBar`, and a left `NavigationView`.
  - A card-based Settings page and a theme override.
  - An About page (version, licences, check for updates).
  - Keyboard-reachable everything, `AutomationProperties.Name` on icon buttons, high-contrast check ([[Accessibility for Desktop Apps]]).
- **Update UX**: background check, a "Restart to update" badge, a What's-new dialog. See [[Auto-Update Options]].
- **Release pipeline**: [[Desktop Testing Crash Reporting and CI]] and [[Desktop App Release Checklist]].

## Per-app variations
- **Gaming utility**
  - Add `MyUtility.Platform` wrappers for display and power APIs, plus a quiet mode for fullscreen games (`SHQueryUserNotificationState` returning `QUNS_RUNNING_D3D_FULL_SCREEN` or `QUNS_BUSY`).
  - Keep a low idle RAM budget (no WebView).
  - Never inject, and never ship WinRing0 ([[Antivirus False Positives]]).
  - An overlay, if you need one, is a separate exe.
  - Game detection and display specifics: [[Game Detection and Per-Game Profiles]] and [[Windows Display Settings Cookbook]].
- **Security app** (2FA authenticator, file encryptor)
  - Swap Core for a Rust crate (via the C ABI, or as the Tauri backend).
  - Add auto-lock, clipboard clearing (and skip clipboard history with `CanIncludeInClipboardHistory = 0`), `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` and data backups.
  - Keep telemetry to crash-only with an allow-list. The encrypted-file format is in [[Local Data Storage and Encryption]]. Hardening: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- **Productivity tool**
  - Use WinUI 3 for the best look.
  - Add file associations, `myapp://` deep links and a Store listing.
  - Localise early ([[Localisation for Desktop Apps]]).

## Quick reference

| Task | Command |
|---|---|
| Install the template | `dotnet new install .\` (from the template repo) |
| New app from template | `dotnet new yc-tray -n GameBoost` |
| Restore + build | `dotnet build -c Release` |
| Run tests | `dotnet test` |
| Outdated packages | `dotnet list package --outdated` |
| Vulnerable packages | `dotnet list package --vulnerable --include-transitive` |
| Publish x64 | `dotnet publish src/MyUtility.App -c Release -r win-x64 -o publish/win-x64 -p:Version=1.2.3` |
| Publish ARM64 | `dotnet publish src/MyUtility.App -c Release -r win-arm64 -o publish/win-arm64 -p:Version=1.2.3` |
| Install vpk | `dotnet tool install -g vpk --version 1.2.161` |
| Pack | `vpk pack -u YourCompany.MyUtility -v 1.2.3 -p publish/win-x64 -e MyUtility.exe` |
| Smoke test | `MyUtility.exe --smoke-test` (exit code 0 = pass) |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Two `Main` methods / CS0017 | WPF generates `Main` from `App.xaml` | Set `<StartupObject>MyUtility.App.Program</StartupObject>`, or change App.xaml's build action to `Page` |
| CS0017 in WinUI 3 | XAML-generated `Main` | Add `DISABLE_XAML_GENERATED_MAIN` to `DefineConstants` |
| App exits when the window closes | Default `ShutdownMode=OnLastWindowClose` | `ShutdownMode="OnExplicitShutdown"` |
| Settings or log files appear in `C:\Windows\System32` | Started from the Run key with the wrong working directory | Use absolute `AppPaths`, and set `ContentRootPath = AppContext.BaseDirectory` |
| Settings lost after update | Data was stored in Velopack's `current\` folder | Use `%LOCALAPPDATA%\YourCompany\MyUtility` |
| Hang on exit | `host.StopAsync().Wait()` on the UI thread while a hosted service posts to the Dispatcher | Stop the host from `Task.Run` after `app.Run()` returns |
| `NETSDK` restore errors in test projects | `RuntimeIdentifier`/`SelfContained` set in `Directory.Build.props` | Move them to the App csproj |
| `NU1008: Projects that use central package version management should not define the version on the PackageReference items` | A csproj still has `Version=` | Remove it; keep versions in `Directory.Packages.props` |
| `NU1010` / "PackageReference items do not define a corresponding PackageVersion" | Package missing from `Directory.Packages.props` | Add a `<PackageVersion>` line |
| `NU1903`/`NU1904` vulnerability warning fails the build | `TreatWarningsAsErrors` + NuGet audit | Update the package; as a last resort `<WarningsNotAsErrors>NU1903</WarningsNotAsErrors>` |
| Velopack hooks never run | `VelopackApp.Build().Run()` isn't the first line, or you call it after `new App()` | Call it first in `Main` |
| Second instance starts anyway in another session | `Local\` mutex is per session (by design) | That's correct for a per-user tray app |
| Pipe connect fails between elevated helper and UI | `CurrentUserOnly` also checks the elevation level | Use a different pipe with an explicit `PipeSecurity` for the helper ([[IPC and Background Workers]]) |
| `AbandonedMutexException` on start | Previous instance crashed while holding the mutex | Catch it, treat as "we are first" (the mutex is now owned) |
| `ApplicationException: Object synchronization method was called from an unsynchronized block of code` on exit | `ReleaseMutex` called on a different thread than `Main` | Dispose `SingleInstance` on the `Main` thread (the `using` in `Main` does this) |

## Worked example
**Goal:** turn the template into a notes / markdown app's repo in about 30 minutes, keeping the parts that are the same as a clipboard-history tray app built from the same template and changing the parts that are not.

**Step 1 — generate and rename.** The template's `sourceName` is `MyUtility`, so one command renames projects, namespaces and the pack ID.

Not run — check before use.
```powershell
dotnet new yc-tray -n MdNotes -o C:\src\MdNotes     # "MdNotes" is a placeholder product name
cd C:\src\MdNotes
git init; git add .; git commit -m "chore: scaffold from desktop template"
```

**Step 2 — fix the forever identifiers now** and write them into `docs/identifiers.md`: `packId` `MdNotes`, single-instance key `MdNotes-SingleInstance-<GUID>`, URL protocol `mdnotes`, AppUserModelID `YourCompany.MdNotes`, data folder `%LOCALAPPDATA%\YourCompany\MdNotes`. Never change them after v1 ([[Desktop App Release Checklist]]).

**Step 3 — reshape the projects for a document app.**

| Template project | Clipboard-history tray app | Notes / markdown app |
|---|---|---|
| `App` | Tray-first, history popup, settings window | Window-first (note list + editor), tray quick-capture |
| `Core` | History items, pinning, retention rules | Note model, Markdown parsing (Markdig), search index, sync format (pure `net10.0`, portable) |
| `Platform` | `AddClipboardFormatListener`, `RegisterHotKey`, `SendInput` paste | `.md` file association, jump lists, WebView2 preview, file-change watcher |
| `Elevated` | **Delete it.** Clipboard access needs no admin | **Delete it.** A notes app should never need admin |

**Step 4 — tighten the defaults that differ.** Crash reporting must never capture note contents, so disable Sentry attachments and scrub every event; logs must never contain note titles, text or file paths.

Not run — check before use.
```csharp
// Program.cs (notes app variant): consent-gated Sentry with no payloads that could hold user content
if (settings.CrashReportsConsented)
{
    SentrySdk.Init(o =>
    {
        o.Dsn = "YOUR_SENTRY_DSN";
        o.Release = $"mdnotes@{AppVersion.Current}";
        o.SendDefaultPii = false;
        o.AttachStacktrace = true;
        o.MaxBreadcrumbs = 0;                  // breadcrumbs can carry UI text
        o.SetBeforeSend((evt, _) =>
        {
            evt.User = new SentryUser();       // no user identifiers
            evt.ServerName = null;             // no machine name
            return evt;
        });
    });
}
```
(Sentry option names follow the .NET SDK as used in [[Desktop Testing Crash Reporting and CI]]; check them against the SDK version you pin.)

**Step 5 — pin, build, smoke-test.** Run `dotnet list package --outdated --vulnerable`, update `Directory.Packages.props`, then `dotnet build` and `dotnet run --project src/MdNotes.App -- --smoke-test`. Tag `v0.1.0` and confirm CI produces a signed `Setup.exe` that installs as a standard user on the clean VM.

**Step 6 — record the project** in the vault's `Projects/` folder with the identifiers and stack decisions, so later AI sessions don't re-decide them.

## What great looks like

| Area | Acceptance bar |
|---|---|
| First run | `git clone` → `dotnet build` → F5 works on a clean machine with only the .NET 10 SDK (pinned in `global.json`) and Visual Studio/VS Code |
| Structure | Core (no UI types), Platform/Windows (interop), App (UI) and Tests projects; `Directory.Build.props` holds version, metadata, analyzers and nullable settings |
| Quality gates | Nullable enabled, warnings as errors in CI, analyzers on (CA2254, CA1848 and the trimming/AOT analyzers where relevant), formatting enforced |
| Built-in plumbing | Generic Host, logging with EventIds, settings with versioned migrations, single instance, tray, crash handlers, `--smoke-test` and `--exit-after-startup` switches |
| Release-ready | CI builds, tests, publishes per RID (x64 and Arm64), signs, packs with Velopack and uploads a draft release from a tag |
| Look | Light/dark/high contrast, Mica, Fluent controls, crisp icons at all DPIs from the first commit, so new screens inherit polish ([[Sleek Desktop App UI References]], [[What Makes a UI Feel Sleek - Patterns and Recipes]]) |
| Docs | README with build, run, release and "rename the template" steps; `docs/logging.md` with EventId ranges |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Template targeting `net8.0-windows` | `net10.0-windows10.0.19041.0` (or later TFM) on the .NET 10 SDK; .NET 8 is out of support |
| One giant project with UI and logic mixed | Core/Platform/App/Tests split so logic is testable and portable |
| Leaving template names (`MyUtility`, `YourCompany`) in identifiers that ship | Rename `packId`, AUMID, protocol, data folder and AssemblyName before v1; they're permanent after |
| No `global.json` | Pin the SDK so CI and developer machines build the same way |
| Secrets in `appsettings.json` | No secrets in a desktop client; user secrets for development only |
| Adding every NuGet package "for later" | Start lean; each package adds start-up time, size and AV surface |

## Pitfalls
- **Changing identifiers after release.** `packId`, the single-instance key, the URL protocol and the `AppId` GUID are forever; changing them breaks updates, deep links and uninstall ([[Desktop App Release Checklist]]).
- **Putting `RuntimeIdentifier`/`SelfContained` in `Directory.Build.props`.** Test hosts and libraries break. Keep them in the App csproj.
- **Letting the SDK float.** Without `global.json`, a new runner SDK can turn new analyser warnings into errors overnight.
- **Mismatched `vpk` and `Velopack` versions.** Pack with exactly the package version you reference.
- **Doing work in `IHostedService.StartAsync`.** It blocks start-up; start background loops in `ExecuteAsync` of a `BackgroundService` instead.
- **Logging secrets or user content.** Never log note text, stored secrets, licence keys or tokens; scrub before Sentry.
- **Shipping Debug PDBs inside the package.** `vpk` excludes `*.pdb` by default; upload them to Sentry instead.
- **Starting the WinUI variant with packaged defaults.** The VS template is packaged (MSIX); flip `WindowsPackageType=None` before you write any path or notification code.

## Checklist (new app)
- [ ] `dotnet new yc-tray -n <Name>`, then build, then run.
- [ ] Choose `packId`, the single-instance key, the URL protocol and the `AppId` GUID, and **never change them** ([[Desktop App Release Checklist]]).
- [ ] Replace icons: `app.ico` (16–256) and the tray light/dark icons.
- [ ] Set the Sentry DSN, or remove Sentry.
- [ ] Fill in `signing/metadata.json`. Add the CI secrets (`AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`).
- [ ] `dotnet list package --outdated` and `--vulnerable`; pin what it reports.
- [ ] Decide x64 only or x64 + ARM64.
- [ ] First tag `v0.1.0` produces a signed Setup.exe. Install it on a clean VM as a standard user ([[Desktop Testing Crash Reporting and CI]]).

## Key takeaways
- One template for every app: **.NET 10 + WPF-UI (or WinUI 3) + Velopack + Artifact Signing + GitHub Actions + Store/winget**.
- Keep Core / Platform / UI / Elevated as separate projects from day one. That keeps admin code small and makes a later UI swap possible.
- The `Main` order is the template: Velopack, logger, single instance, settings, consent-gated Sentry, host, UI.
- Pin the SDK (`global.json`) and package versions (`Directory.Packages.props`). Never store data next to the exe.
- Bake in diagnostics, opt-in crash reporting and update UX before the first paid user.

## Feature ideas to reuse
- A `dotnet new` template (`.template.config`) built from this repo, so a new app is one command.
- A shared NuGet package `YourCompany.Desktop.Shell` with the Tray/Hotkey/SingleInstance/Settings services.
- A `--smoke-test` flag: build the host, load settings, open and close the main window, exit 0. CI runs it after a silent install.
- A first-run onboarding page that asks for crash-report consent, start-with-Windows and a hotkey, all unchecked by default.

## FAQ
**WPF-UI or WinUI 3 for a new app from this template?** WPF-UI for tray utilities and small tools; the WinUI 3 variant for a flagship, window-first app such as a notes editor. See [[Windows Desktop Stack Picks]].

**Why is `Core` `net10.0` and not `net10.0-windows`?** So it can be tested on any CI runner and reused by a future Avalonia or CLI front end. Windows-only code goes in `Platform`.

**Can I drop the Generic Host to start faster?** You can, but measure first: the host adds little on .NET 10 and gives you DI, logging and background services. See [[Performance and Startup Time for Desktop Apps]].

**Where do the version numbers live?** One `<Version>` in `Directory.Build.props`; CI checks the tag matches. Package versions live in `Directory.Packages.props`.

**Should every app ship the elevated helper?** No. Only add it when a feature truly needs admin, and keep it tiny and signed; see [[IPC and Background Workers]].

**Is .NET 8 still OK for an existing app built from an older template?** No: .NET 8 and 9 left support on 2026-11-10. Move to .NET 10 LTS (supported to 2028-11-14) before the next release.

**How do I update the template itself?** Edit the template repo, bump its version, reinstall with `dotnet new install <path> --force`, then port changes to existing apps by hand; templates don't update apps created from them.

**Does the template work for ARM64?** Add `win-arm64` to the publish matrix and a separate Velopack channel; see [[Windows on ARM64 for Desktop Apps]].

## Unverified / changes fast
- Package versions marked unverified in `Directory.Packages.props` (Microsoft.Extensions.Hosting patch, Serilog.Extensions.Hosting 10.x, ProtectedData, test packages, FlaUI.UIA3) — run `dotnet list package --outdated`.
- `.slnx` as the default for `dotnet new sln` on the .NET 10 SDK: **unverified** (pass `--format slnx`).
- xUnit v3 template name, `dotnet new` parameter switch names: **unverified**.
- The `supportedOS` GUID and whether the `dpiAware` entries are required for WPF on .NET: **unverified** this session.
- Portable-mode layout under Velopack: **unverified**.
- GitHub Action major versions in `ci.yml`: **unverified**.
- WinUI 3 `Program.cs` sketch follows Microsoft's single-instance doc pattern from memory; compare with the doc before use.
- Fast-moving: Windows App SDK 2.x minors, WPF-UI, Velopack 1.3 (prerelease as of 2026-11), Sentry SDK majors.

## Real-world references
- [[Template - WPF Tray Utility]] and [[Template - WinUI 3 App]] — the AI Build Kit versions of this template, written for coding agents.
- [[Template - .NET Solution Conventions]] — solution layout, central package management and naming rules shared with every .NET project.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — the agent instructions file to drop into a repo made from this template.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Files and ShareX layouts to compare against.
- [[Errors and Fixes - .NET Build and Runtime]] — build errors you hit when changing TFMs, RIDs or central package versions.
- Custom templates for `dotnet new`: https://learn.microsoft.com/en-us/dotnet/core/tools/custom-templates
- Central package management: https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management

## Sources
- https://docs.velopack.io/getting-started/csharp
- https://docs.velopack.io/packaging/signing — `--azureTrustedSignFile`, `--signParams`, `--signTemplate`, `--signParallel`, metadata.json fields (checked 2026-11)
- https://docs.velopack.io/reference/cs/Velopack/VelopackApp
- https://docs.velopack.io/packaging/operating-systems/windows
- https://docs.velopack.io/reference/cli/content/vpk-windows
- https://github.com/velopack/velopack/releases — 1.2.161 stable, 1.3 prerelease (checked 2026-11)
- https://github.com/lepoco/wpfui
- https://wpfui.lepo.co/documentation/getting-started.html
- https://www.nuget.org/packages/WPF-UI — 4.3.0 (2026-05-04); 4.0.3–4.2.0 deprecated (checked 2026-11)
- https://www.nuget.org/packages/WPF-UI.Tray
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 (2026-03-25) (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.7.0 stable (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/stable-channel
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14 (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart — eligibility by country, regions/endpoints (checked 2026-11)
- https://github.com/azure/artifact-signing-action
- https://docs.sentry.io/platforms/dotnet/guides/wpf/
- https://docs.sentry.io/platforms/dotnet/configuration/options/
- https://github.com/serilog/serilog-extensions-hosting
- https://github.com/serilog/serilog-sinks-file
- https://learn.microsoft.com/en-us/dotnet/api/system.io.pipes.pipeoptions
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-allowsetforegroundwindow
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/applifecycle/applifecycle-single-instance

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — visual quality bar for desktop apps
- [[Desktop App Engineering MOC]]
- [[Windows Desktop Stack Picks]] — why this stack
- [[From Zero to Shipped Walkthrough]] — this template used end to end
- [[MVVM and Dependency Injection]] · [[Tray Startup Single Instance and Hotkeys]] · [[Notifications Settings Logging and System Integration]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Accessibility for Desktop Apps]]
- [[Packaging and Installers]] · [[Auto-Update Options]] · [[Code Signing and SmartScreen]]
- [[Desktop Testing Crash Reporting and CI]] · [[Desktop App Release Checklist]]
- [[Performance and Startup Time for Desktop Apps]] · [[Logging and Telemetry for Desktop Apps]] · [[In-App Licensing Engineering]] · [[Windows on ARM64 for Desktop Apps]]
- [[Cross-Platform Desktop Frameworks Compared]] — when the template is the wrong starting point
- [[Full-stack Starter Template for a Solo Dev]] · [[Git and GitHub Workflow for a Solo Dev]]
