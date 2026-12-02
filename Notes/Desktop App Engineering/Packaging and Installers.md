---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, packaging]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How to get a Windows desktop app onto a PC in late 2026: Velopack end to end, MSIX (incl. package with external location and App Installer files), Inno Setup 6.6/7, WiX v7, NSIS, portable zips, winget submission and the Microsoft Store, with flag tables and error fixes."
use-when: ["choosing an installer technology for a Windows app", "packing a .NET app with Velopack vpk", "submitting a package to winget or the Microsoft Store", "deciding per-user vs per-machine install", "fixing a failed install, upgrade, uninstall or winget PR"]
stack: [csharp, dotnet, wpf, winui, velopack, msix, inno-setup, wix, nsis, winget, tauri, electron]
level: intermediate
verified: 2026-11-27
---

# Packaging and Installers

This note covers how a Windows app gets onto someone's PC: MSIX, Velopack, Inno Setup, WiX, NSIS, portable zips, winget and the Microsoft Store. Updating is in [[Auto-Update Options]] and signing in [[Code Signing and SmartScreen]]. For the whole path from `dotnet new` to a signed installer, see [[From Zero to Shipped Walkthrough]]. The CI side is in [[Desktop Testing Crash Reporting and CI]]. macOS DMG/pkg and Linux AppImage/Flatpak are in [[macOS and Linux Packaging Basics]].

> [!summary] TL;DR
> - **Default in this vault: Velopack** (`vpk pack`) → per-user `Setup.exe` (no UAC), portable zip, full + delta update packages, optional MSI, signing in one command. Stable **1.2.161**; 1.3 is a prerelease (checked 2026-11-27). Pin the `vpk` tool and the `Velopack` NuGet to the same version.
> - Add a **free Microsoft Store listing** (EXE/MSI or MSIX) — Store installs never get SmartScreen warnings — and a **winget manifest** (`wingetcreate update --submit`) for power users.
> - Use **Inno Setup 7** when you need per-machine installs, services, custom wizard pages; **WiX v7** only when a customer demands an MSI for GPO/Intune (check the OSMF fee); **MSIX** when you go Store-first or need package identity.
> - Identity values (`packId`, Inno `AppId`, MSIX `Identity Name`, winget `PackageIdentifier`, protocol name) are **forever** — pick them once.
> - Sign everything (exe, dlls, Setup.exe, uninstaller, update packages), never write user data into Velopack's `current\` folder, and test every installer on a clean VM as a standard user, including upgrade and uninstall.

## Use this note when
- You are choosing how to ship a Windows app (installer, portable, Store, winget).
- You are writing the `vpk pack` command or an Inno Setup script.
- You are submitting to winget or Partner Center and a check failed.
- You need to decide per-user vs per-machine, or how to register file types, protocols and startup at install time.
- **Read instead:** update logic → [[Auto-Update Options]]; certificates, Artifact Signing, SmartScreen → [[Code Signing and SmartScreen]]; Defender flags → [[Antivirus False Positives]]; macOS/Linux → [[macOS and Linux Packaging Basics]]; paths, registry keys, protocol handlers in depth → [[Windows Paths Registry and Protocol Handlers Reference]]; selling channels → [[Where to Sell Desktop Software]]; mobile stores → [[Shipping to the App Stores]].

Conventions used below:
- App `MyUtility`, company `YourCompany`, packId `YourCompany.MyUtility`.
- UI project `src/MyUtility.App`, target `net10.0-windows10.0.19041.0`. .NET 10 is the LTS (supported to 14 Nov 2028). .NET 8 and 9 both left support on 10 Nov 2026. .NET 11 (STS) shipped 10 Nov 2026; stay on 10 for paid apps unless you need an 11 feature.

## Decision table

| Format/tool | Output | Install scope | Admin? | Auto-update | Best for | Watch out |
|---|---|---|---|---|---|---|
| **Velopack** | `Setup.exe`, portable zip, full + delta packages, optional MSI | Per-user (`%LOCALAPPDATA%\{packId}`); MSI can be per-machine | No (MSI per-machine: yes) | Built in | **Default for indie utilities** (C#, Rust, JS, C++, Python SDKs) | Not for apps that must install drivers or services machine-wide (do that as a separate, explicit step) |
| **MSIX** | `.msix` / `.msixbundle` | Per-user, containerised | No | Store, or App Installer file | Store apps, clean install/uninstall, package identity | AppData virtualisation. Limits on services, drivers and shell extensions. Must be signed |
| **Inno Setup** (6.6 / 7.1) | `setup.exe` | Per-user or per-machine | Optional | None (pair with your own updater) | Classic installer with full control, services, registry | You write Pascal script for anything custom |
| **WiX v7** | `.msi` / bundles | Usually per-machine | Usually | None | Enterprise/IT deployment (GPO, Intune) | Steep learning curve. **OSMF fee** if revenue is at least US$10k/yr |
| **NSIS** | `setup.exe` | Either | Optional | None by itself (electron-updater and Tauri use it) | Electron (electron-builder default), Tauri | Old-school script language |
| **Tauri bundler** | NSIS `setup.exe` and/or WiX `.msi` | Either | Optional | Tauri updater | Tauri apps (Tauri 2.12.7, 18 Nov 2026) | Pick NSIS for per-user installs |
| **electron-builder** | NSIS `setup.exe`, portable, MSI, AppX | Either | Optional | electron-updater | Electron apps (Electron 45.5.0, 24 Nov 2026) | Large output (~100 MB+); NSIS differential updates only |
| **Portable zip** | `.zip` | None | No | Manual or in-app | Power users, USB sticks | Where settings go (portable flag) |

### Picking one

```mermaid
flowchart TD
    A[New Windows app] --> B{Needs kernel driver,<br/>machine-wide service<br/>or HKLM at install?}
    B -- Yes --> C{Customer asks for MSI<br/>for GPO/Intune?}
    C -- Yes --> W[WiX v7 MSI<br/>check OSMF fee]
    C -- No --> I[Inno Setup 7<br/>per-machine + own updater]
    B -- No --> D{Store-first, wants<br/>package identity?}
    D -- Yes --> M[MSIX<br/>Store signs it]
    D -- No --> E{Stack?}
    E -- ".NET / C++ / Python" --> V[Velopack<br/>Setup.exe + portable + deltas]
    E -- Tauri --> T[Tauri bundler NSIS<br/>+ Tauri updater]
    E -- Electron --> N[electron-builder NSIS<br/>+ electron-updater]
    V --> S[Also: Store listing as EXE<br/>+ winget manifest]
    T --> S
    N --> S
    I --> S
```

The default in this vault is **Velopack + a Store EXE listing + winget**. Use MSIX only when you go Store-first. Use Inno Setup or WiX only when the product truly needs machine-wide pieces.

## Decision guide

| If… | Then… |
|---|---|
| Small .NET tray utility, sold direct | Velopack `Setup.exe` + portable zip; Store EXE listing; winget |
| You want zero SmartScreen friction on day one | Microsoft Store listing (MSIX or EXE). Signing alone does not remove the warning for a new publisher |
| A business customer says "we need an MSI" | Try `vpk pack --msi --instLocation PerMachine` first; WiX v7 only if their tooling rejects it |
| You need a Windows service, driver or HKLM keys | Inno Setup 7 per-machine (or WiX), or a separate elevated helper installer — see [[IPC and Background Workers]] |
| You need share target, background tasks, or other identity-only APIs but ship via Velopack | MSIX **package with external location** (sparse package) |
| App is Tauri | Tauri bundler NSIS (`"targets": ["nsis"]`) + Tauri updater |
| App is Electron | electron-builder NSIS + electron-updater, or Electron Forge + Squirrel / update.electronjs.org |
| You also ship macOS/Linux | Velopack (it packs for all three) or the framework's own bundler — see [[macOS and Linux Packaging Basics]] |
| Users run from USB sticks / locked-down PCs | Portable zip with a `portable.flag` marker |

## Per-user vs per-machine

| | Per-user | Per-machine |
|---|---|---|
| Location | `%LOCALAPPDATA%\Programs\…` or `%LOCALAPPDATA%\{packId}` | `C:\Program Files\…` |
| UAC prompt | No | Yes |
| Registry | `HKCU` only (Run key, `HKCU\Software\Classes` for file types/protocols) | `HKLM` and `HKCU` |
| Services, drivers, firewall rules | No | Yes |
| Self-update without admin | Yes (Velopack, Tauri NSIS per-user, electron-updater) | Needs elevation or a service |
| Other users on the PC | Must install separately | Shared |
| Locked-down corporate PCs | Often blocked by AppLocker on `%LOCALAPPDATA%` (**unverified** per company) | Preferred by IT |

Rule of thumb: **per-user** for consumer utilities (silent updates, no UAC fatigue); **per-machine** only for services/drivers or IT-managed deployment.

## Velopack end to end (recommended default)

### 1. Pin the tool and the library to the same version
Keep the `vpk` CLI and the `Velopack` NuGet package on the same version. The stable release is **1.2.161** (29 Sep 2026). Velopack 1.3 is still a prerelease (latest seen 1.3.39, 17 Oct 2026); it signs directly with Artifact Signing on Windows, Linux and macOS without signtool. `vpk` is a .NET tool built for net8.0, and it also runs on the .NET 9 and 10 SDKs.

Not run — check before use.
```powershell
# Repo-local tool manifest, so CI and every dev machine use the same vpk
dotnet new tool-manifest
dotnet tool install vpk --version 1.2.161
dotnet tool restore            # in CI
dotnet vpk --help              # local-tool form; or install globally: dotnet tool install -g vpk --version 1.2.161
```

### 2. Project file
Not run — check before use.
```xml
<!-- src/MyUtility.App/MyUtility.App.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <StartupObject>MyUtility.App.Program</StartupObject>  <!-- our own Main, see below -->
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishTrimmed>false</PublishTrimmed>
    <Version>1.2.0</Version>
    <Company>YourCompany</Company>
    <Product>My Utility</Product>
    <FileDescription>My Utility</FileDescription>   <!-- blank version info looks suspicious to AV -->
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Velopack" Version="1.2.161" />
    <PackageReference Include="WPF-UI" Version="4.3.0" />
  </ItemGroup>
</Project>
```
WPF normally generates `Main` from `App.xaml`. Setting `StartupObject` lets your own `Program.Main` win. Another option is to change `App.xaml` to a `Page` item, which is a common pattern but not re-checked here.

### 3. Program.cs with the install hooks
`VelopackApp.Build()...Run()` **must run first**. During install, update and uninstall, Velopack starts your exe with special arguments. `Run()` handles those, runs your hook, and exits the process. On a normal launch it simply returns.

Not run — check before use.
```csharp
// src/MyUtility.App/Program.cs
using Velopack;
using Microsoft.Win32;

namespace MyUtility.App;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        VelopackApp.Build()
            // Windows-only "fast callbacks": short time budget (30 s install/uninstall, 15 s update), no UI.
            .OnAfterInstallFastCallback(v => ShellRegistration.RegisterProtocolAndFileTypes())
            .OnAfterUpdateFastCallback(v => ShellRegistration.RegisterProtocolAndFileTypes()) // re-point after update
            .OnBeforeUninstallFastCallback(v =>
            {
                ShellRegistration.Unregister();       // file types, myapp:// protocol
                StartupRegistration.Remove();          // HKCU Run value
            })
            .OnFirstRun(v => FirstRunFlag.Set())       // show onboarding on first normal launch
            .OnRestarted(v => WhatsNewFlag.Set(v))     // after ApplyUpdatesAndRestart
            .SetAutoApplyOnStartup(true)               // default: a downloaded update applies on next start
            .Run();

        // Normal launch from here on: single instance, host, UI.
        if (!SingleInstance.TryAcquire(args)) return 0;   // see [[Tray Startup Single Instance and Hotkeys]]

        var app = new App();
        app.InitializeComponent();
        return app.Run();
    }
}

static class StartupRegistration
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    public static void Remove()
    {
        using var key = Registry.CurrentUser.OpenSubKey(RunKey, writable: true);
        key?.DeleteValue("MyUtility", throwOnMissingValue: false);
    }
}
```
The hook names (`OnAfterInstallFastCallback`, `OnAfterUpdateFastCallback`, `OnBeforeUpdateFastCallback`, `OnBeforeUninstallFastCallback`, `OnFirstRun`, `OnRestarted`, `SetAutoApplyOnStartup`, `SetArgs`, `SetLogger`, `SetLocator`) are all checked against the Velopack C# reference. The `ShellRegistration`, `FirstRunFlag`, `WhatsNewFlag` and `SingleInstance` classes are your own code (registry details: [[Windows Paths Registry and Protocol Handlers Reference]]).

**What to do in each hook (and what not to):**

| Hook | Do | Don't |
|---|---|---|
| `OnAfterInstallFastCallback` | Register protocol/file types under `HKCU\Software\Classes`, write a "installed" marker | Show UI, make network calls, take longer than ~30 s |
| `OnAfterUpdateFastCallback` | Re-register shell entries, run quick data migrations that must happen before first launch | Heavy migrations (do them on normal launch with a progress UI) |
| `OnBeforeUninstallFastCallback` | Remove Run value, protocol, file types, scheduled tasks | Delete user data without asking (offer "Remove my data" in-app instead) |
| `OnFirstRun` | Set a flag for onboarding | Block the UI thread |
| `OnRestarted` | Flag "What's new" | Assume it always fires — updates can also apply on exit or next start |

### 4. Publish and pack
Not run — check before use.
```powershell
$v = "1.2.0"
dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained -p:Version=$v -o publish

dotnet vpk pack `
  --packId YourCompany.MyUtility `
  --packVersion $v `
  --packDir publish `
  --mainExe MyUtility.exe `
  --packTitle "My Utility" `
  --packAuthors "YourCompany" `
  --icon src/MyUtility.App/Assets/app.ico `
  --releaseNotes docs/release-notes/$v.md `
  --shortcuts "Desktop,StartMenuRoot" `
  --delta BestSpeed `
  --splashImage assets/installer-splash.png `
  --outputDir Releases `
  --azureTrustedSignFile signing/metadata.json     # or --signParams / --signTemplate, see Code Signing note
```

### `vpk pack` (Windows) flag reference
Verified against the `vpk` Windows CLI reference page (checked 2026-11-27) unless marked.

| Flag | Meaning | Default |
|---|---|---|
| `-u/--packId`, `-v/--packVersion`, `-p/--packDir` | Required identity, SemVer version, publish folder | — |
| `-e/--mainExe` | The exe Velopack launches | Guessed |
| `-r/--runtime` | Target RID, e.g. `win-x64`, `win-arm64` | none listed |
| `--packTitle`, `--packAuthors` | Display name (shortcut names) and author (needed for `StartMenu` shortcut folder) | — |
| `-i/--icon` | Setup/uninstall icon | — |
| `--releaseNotes` | Markdown file shipped with the release (readable later as `VelopackAsset.NotesMarkdown` / `NotesHTML`) | — |
| `-c/--channel` | Release channel name | `win` |
| `--delta` | `None`, `BestSpeed`, `BestSize` (values from earlier docs; the current page does not enumerate them) | `BestSpeed` |
| `-s/--splashImage`, `--splashProgressColor` | Installer splash; colour as hex in code (e.g. `#3B82F6`) or `None` to hide | — |
| `--shortcuts` | `Desktop`, `StartMenuRoot`, `StartMenu`, `Startup`, `None` | `Desktop,StartMenuRoot` |
| `--aumid` | Explicit AppUserModelID (matters for toasts and taskbar grouping) | derived |
| `-f/--framework` | Prerequisites to bootstrap, e.g. `net10.0-x64-desktop,webview2,vcredist143-x64` | none |
| `--exclude`, `--noDefaultExclude` | Regex of files to leave out | `.*\.pdb` |
| `--noPortable`, `--noInst` | Skip the portable zip / the Setup.exe | both built |
| `--skipVeloAppCheck` | Don't fail if `VelopackApp.Run()` isn't detected in the exe | off |
| `--msi` | Also build an MSI (Velopack's own WiX v7 fork) | off |
| `--msiVersion` | Override the MSI product version | packVersion |
| `--msiTopBanner`, `--msiDialogBackground` | MSI banner (493×58 BMP) and welcome/finish background (493×312 BMP). Renamed in 1.2.158 | — |
| `--instLocation` | `PerUser` (`%LocalAppData%\{packId}`, no elevation), `PerMachine` (`Program Files\{publisher}\{packTitle}`, elevation), `Either` (user chooses) | `Either` |
| `--instWelcome`, `--instLicense`, `--instReadme`, `--instConclusion` | Extra installer pages (RTF or Markdown; readme also plain text) | — |
| `--signParams/-n` | Arguments passed to `signtool.exe sign` (omit the word `sign`, use absolute paths) | — |
| `--signTemplate` | Custom command; `{{file}}` = one file per call, `{{file...}}` = batch | — |
| `--signExclude` | Regex of files not to sign | — |
| `--signParallel` | Files per signtool call; `1` disables batching | 10 |
| `--azureTrustedSignFile` | Artifact Signing `metadata.json` (Windows-only in 1.2.x; cross-platform from 1.3) | — |
| `-o/--outputDir` | Where artefacts go | `Releases` |
| `-y`, `--verbose`, `--skip-updates` | Global options | — |

**Velopack 1.3 prerelease additions** (from the GitHub releases page, 2026-10): `--noStub` (omit the Windows launcher stub — don't use it if your Run key/shortcuts point at the stub), failed Windows updates restore the previous version, MSI uninstall cleanup fixed and user data preserved on MSI upgrades, delta download progress, release notes exposed on `UpdateManager`, Win7 import shims on x86/x64. **1.2.158** removed the bsdiff fallback, so zstd is the only delta format.

**`--framework` bootstrapping:** use it only for framework-dependent builds. For a self-contained publish (this template), leave it off. Add `webview2` if you host WebView2, and `vcredist143-x64` if a native helper needs the VC++ runtime.

### Other `vpk` subcommands

| Command | Purpose |
|---|---|
| `vpk download github\|gitea\|s3\|az\|local\|http` | Fetch the previous release into `Releases/` so a delta can be built |
| `vpk upload github\|gitea\|s3\|az\|local` | Publish the release (e.g. `vpk upload github --repoUrl … --publish --releaseName … --tag v1.2.0 --token …`; check `vpk upload github -h`) |
| `vpk pack` | Build installer + packages |
| `vpk [osx\|linux] pack` | Cross-platform packing (see [[macOS and Linux Packaging Basics]]; exact sub-verb form **unverified**, run `vpk -h`) |

### 5. What lands in `Releases/`
The typical names are below. Check your own output, because the exact file names were not re-verified:
```
Releases/
  YourCompany.MyUtility-win-Setup.exe        # per-user installer, no UAC
  YourCompany.MyUtility-win-Portable.zip     # same signed binaries, portable
  YourCompany.MyUtility-1.2.0-full.nupkg     # full update package
  YourCompany.MyUtility-1.2.0-delta.nupkg    # only if the previous release was in Releases/ when you packed
  releases.win.json                          # the update feed for channel "win"
  YourCompany.MyUtility-win-DeploymentTool.msi  # only with --msi (name unverified)
```
**Deltas need the previous release.** Velopack only builds a delta when an older release already sits in `--outputDir`. In CI, run `vpk download github` before `vpk pack` (see [[Desktop Testing Crash Reporting and CI]]).

### 6. Install layout on the user's PC
```
%LocalAppData%\YourCompany.MyUtility\
  Update.exe                 # Velopack's updater
  MyUtility.exe              # small stub that launches current\MyUtility.exe  <- point shortcuts/Run key here
  current\                   # replaced completely on every update
    MyUtility.exe
    *.dll
    sq.version
```
- The root stub exists so shortcuts and launchers can point at a path that **survives updates**. Point your HKCU Run value at the stub. The docs don't say this about Run keys directly; it follows from what the stub is for. The `--shortcuts Startup` location is a documented alternative to a Run key.
- **Never write user data into `current\`**, because it is wiped on update. Settings go in `%APPDATA%`, logs in `%LOCALAPPDATA%\YourCompany\MyUtility\logs` (see [[Notifications Settings Logging and System Integration]], [[Local Data Storage and Encryption]] and [[Windows Paths Registry and Protocol Handlers Reference]]).
- Custom location: `Setup.exe --installto D:\Apps\MyUtility` (the only Setup.exe argument the installer docs list). MSI equivalent: `msiexec /i MyApp.msi /qn VELOPACK_INSTALLDIR="D:\Apps\MyApp"`.
- Setup.exe is a **one-click** installer: no wizard, installs fast, launches the app.
- Shortcuts are created at install and removed at uninstall. `--packTitle` sets their names.

### 7. Velopack's own logs (first stop for support)
- `%LocalAppData%\velopack\velopack_{appid}.log` holds app and update operations. Setup writes `%LocalAppData%\velopack\velopack.log`.
- To route Velopack's messages into Serilog, implement `IVelopackLogger` and pass it to `VelopackApp.Build().SetLogger(...)`.
- Add both paths to your "Copy diagnostics" bundle.

### 8. Channels
- Stable builds go out on the default `win` channel. Beta builds are packed with `-c beta` and uploaded as GitHub prereleases (`vpk upload github --pre`).
- The app picks a channel with `UpdateOptions.ExplicitChannel`. The code is in [[Auto-Update Options]].
- Velopack migrates existing Squirrel.Windows and Clowd.Squirrel installs on their first update.

## MSIX

**When:** Store-first apps, apps that want package identity (share target, some notification and background APIs), and IT customers who like clean uninstall.

**WinUI 3 single-project MSIX:** the WinUI template is packaged by default. To ship it unpackaged under Velopack instead, set `<WindowsPackageType>None</WindowsPackageType>`. Then the Windows App SDK runtime must be bootstrapped, either self-contained with `<WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>` or through the runtime installer. These property names are the long-standing ones; re-check them against the Windows App SDK deployment docs for 2.x. Windows App SDK **2.0** (29 Apr 2026, current patch **2.7.0** on 17 Nov 2026) moved to SemVer and aligns the framework package family name with the **major** version, so 2.x minor updates are in-place servicing; 1.8 left servicing on 24 Sep 2026. 2.0 also added `ApplicationData` for unpackaged apps.

**`Package.appxmanifest` essentials.** The shape below is from memory, so validate it in Visual Studio's manifest designer:

Not run — check before use.
```xml
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
         xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
         xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
         xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
         IgnorableNamespaces="uap desktop rescap">
  <Identity Name="YourCompany.MyUtility" Publisher="CN=YourCompany" Version="1.2.0.0" />  <!-- 4-part version -->
  <Properties>
    <DisplayName>My Utility</DisplayName>
    <PublisherDisplayName>YourCompany</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources><Resource Language="en-us" /></Resources>   <!-- list real languages, see [[Localisation for Desktop Apps]] -->
  <Applications>
    <Application Id="App" Executable="MyUtility.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="My Utility" Description="My Utility"
          Square150x150Logo="Assets\Square150x150Logo.png" Square44x44Logo="Assets\Square44x44Logo.png"
          BackgroundColor="transparent" />
      <Extensions>
        <desktop:Extension Category="windows.startupTask">
          <desktop:StartupTask TaskId="MyUtilityStartup" Enabled="false" DisplayName="My Utility" />
        </desktop:Extension>
        <uap:Extension Category="windows.protocol"><uap:Protocol Name="myutility" /></uap:Extension>
      </Extensions>
    </Application>
  </Applications>
  <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
```
- The `Publisher` must **exactly** match the subject of the signing certificate. For Store submissions, Partner Center gives you the value. With Artifact Signing, the CN is your validated legal name and can't be customised; signtool error `0x8007000b` means the manifest publisher doesn't match the certificate subject.
- MSIX versions have four parts, and the last part is reserved for the Store, so keep it at `0`.
- **AppData is virtualised**, and data is deleted on uninstall. Add an "Open data folder" button so support can find files.
- MSIX signing loops over every file plus the manifest; that is expected.

### Building and installing an MSIX outside Visual Studio
Not run — check before use.
```powershell
# Pack a folder that already contains AppxManifest.xml + your files (Windows SDK tools)
makeappx pack /d .\msix-layout /p .\out\MyUtility_1.2.0.0_x64.msix /o
# Sign (publisher in manifest must equal cert subject)
signtool sign /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 /dlib "C:\Tools\ArtifactSigning\x64\Azure.CodeSigning.Dlib.dll" /dmdf .\signing\metadata.json .\out\MyUtility_1.2.0.0_x64.msix
# Install for testing (current user)
Add-AppxPackage .\out\MyUtility_1.2.0.0_x64.msix
# Remove
Get-AppxPackage YourCompany.MyUtility | Remove-AppxPackage
```

### Package with external location (sparse package)
An unpackaged or Velopack app can register a small signed identity package that points at its install folder. That gives it package identity (share target, some background and notification APIs, Windows AI APIs that require identity) while you keep your own installer and updater.
- The identity package contains only a manifest (with `uap10:AllowExternalContent="true"` and a `<Properties><uap10:AllowExternalContent>` style declaration — exact element names **unverified**, follow the "Grant package identity by packaging with external location" docs) and logos.
- Your exe needs an embedded application manifest with a `<msix>` element naming the package identity (**unverified** exact form).
- Register at first run with `PackageManager.AddPackageByUriAsync(..., new AddPackageOptions { ExternalLocationUri = installDir })`, and unregister on uninstall.
- It must be signed with the same identity your users trust. It is advanced; read the Windows App SDK deployment docs before relying on it.

### App Installer file (`.appinstaller`) for MSIX sideloading
Hosts an MSIX on your own server with update checks handled by Windows.

Not run — check before use.
```xml
<?xml version="1.0" encoding="utf-8"?>
<AppInstaller xmlns="http://schemas.microsoft.com/appx/appinstaller/2018"
              Uri="https://example.com/myutility/MyUtility.appinstaller" Version="1.2.0.0">
  <MainPackage Name="YourCompany.MyUtility" Publisher="CN=YourCompany" Version="1.2.0.0"
               ProcessorArchitecture="x64"
               Uri="https://example.com/myutility/MyUtility_1.2.0.0_x64.msix" />
  <UpdateSettings>
    <OnLaunch HoursBetweenUpdateChecks="12" />
    <AutomaticBackgroundTask />
  </UpdateSettings>
</AppInstaller>
```
- Users install via the `.appinstaller` URL; the `ms-appinstaller:` protocol was disabled by default in Dec 2023 for abuse reasons, so link the file directly (**unverified** whether that default changed since).
- Serve with MIME type `application/appinstaller` (and `application/msix` for packages) — **unverified** exact types for your host.

## Inno Setup (still excellent)

- **6.6.0 (Jan 2026)** added installer **dark mode** through `WizardStyle` and the `IsDarkInstallMode`/`IsWinDark` script functions.
- **Inno Setup 7** (7.0 beta May 2026, 7.1.1 on 28 Oct 2026) adds a 64-bit compiler and 64-bit installers (`SetupArchitecture=x64`), plus a built-in "stellar" style. Breaking changes:
  - `{sysnative}` is unavailable in 64-bit installers.
  - `EnableFsRedirection` was removed.
  - The IDE is now `ISIDE.exe`.

### Full per-user script with signing, opt-in startup, association and cleanup
Not run — check before use.
```ini
#define AppVer "1.2.0"

[Setup]
AppId={{8C1F6E2A-1234-4B5C-9D7E-ABCDEF012345}      ; never change after v1
AppName=My Utility
AppVersion={#AppVer}
AppPublisher=YourCompany
AppPublisherURL=https://example.com
AppSupportURL=https://example.com/support
VersionInfoVersion={#AppVer}
DefaultDirName={localappdata}\Programs\My Utility
DefaultGroupName=My Utility
DisableProgramGroupPage=yes
PrivilegesRequired=lowest                     ; per-user, no UAC
PrivilegesRequiredOverridesAllowed=dialog     ; let power users pick all-users
WizardStyle=modern dynamic                    ; "dynamic" follows dark mode (6.6+; check help for exact values)
SetupArchitecture=x64                          ; Inno 7: 64-bit installer
OutputBaseFilename=MyUtility-{#AppVer}-Setup
OutputDir=out
Compression=lzma2/max
SolidCompression=yes
UninstallDisplayIcon={app}\MyUtility.exe
ChangesAssociations=yes
SignTool=artifactsign                         ; name defined in the IDE or on the ISCC command line
SignedUninstaller=yes

[Tasks]
Name: "desktopicon"; Description: "Create a &desktop shortcut"; Flags: unchecked
Name: "startup";     Description: "Start My Utility when I sign in"; Flags: unchecked   ; opt-in, unchecked
Name: "assoc";       Description: "Open .myprofile files with My Utility"

[Files]
Source: "..\publish\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{userprograms}\My Utility"; Filename: "{app}\MyUtility.exe"
Name: "{userdesktop}\My Utility";  Filename: "{app}\MyUtility.exe"; Tasks: desktopicon

[Registry]
; Run at sign-in (opt-in task); removed on uninstall
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; \
  ValueName: "MyUtility"; ValueData: """{app}\MyUtility.exe"" --minimized"; Tasks: startup; Flags: uninsdeletevalue
; File association
Root: HKCU; Subkey: "Software\Classes\.myprofile"; ValueType: string; ValueData: "YourCompany.MyUtility.Profile"; \
  Tasks: assoc; Flags: uninsdeletevalue
Root: HKCU; Subkey: "Software\Classes\YourCompany.MyUtility.Profile"; ValueType: string; ValueData: "My Utility profile"; \
  Tasks: assoc; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\YourCompany.MyUtility.Profile\shell\open\command"; ValueType: string; \
  ValueData: """{app}\MyUtility.exe"" ""%1"""; Tasks: assoc
; Deep link protocol
Root: HKCU; Subkey: "Software\Classes\myutility"; ValueType: string; ValueData: "URL:My Utility"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\myutility"; ValueType: string; ValueName: "URL Protocol"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\myutility\shell\open\command"; ValueType: string; ValueData: """{app}\MyUtility.exe"" ""%1"""

[Run]
Filename: "{app}\MyUtility.exe"; Description: "Launch My Utility"; Flags: nowait postinstall skipifsilent

[UninstallRun]
; ask the running app to quit before files are removed
Filename: "{app}\MyUtility.exe"; Parameters: "--quit"; Flags: runhidden; RunOnceId: "QuitApp"

[UninstallDelete]
Type: filesandordirs; Name: "{localappdata}\YourCompany\MyUtility\logs"   ; logs only; keep user settings
```

**Defining the sign tool.** The `SignTool` directive takes a name plus optional parameters. The command behind that name is defined in the IDE under **Tools > Configure Sign Tools**, or on the compiler command line. The placeholders are:
- `$f`: the quoted file name. Required.
- `$p`: the directive's parameters.
- `$q`: a quote character.
- `$$`: a literal `$`.

Several `SignTool` lines run in order, which is useful for dual signing. Example tool definition (Artifact Signing via dlib):
```
artifactsign=signtool.exe sign /v /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 /dlib "C:\Tools\ArtifactSigning\x64\Azure.CodeSigning.Dlib.dll" /dmdf "C:\build\signing\metadata.json" $f
```
On the command line, Inno 6 used `ISCC.exe "/Sartifactsign=..." setup.iss`. The current help page describes the option as `--signtool`/`-s`. Run `ISCC /?` on your version before scripting it (unverified for 7.x).

**Why use the directive instead of signing afterwards:** with `SignTool`, Inno signs Setup, the uninstaller and the uninstaller's temporary self-copies. If you only sign the finished `setup.exe` by hand, those copies stay unsigned, and security software may block them.

**Silent switches:** `/VERYSILENT /SUPPRESSMSGBOXES /NORESTART` (no UI), `/SILENT` (progress only), `/CURRENTUSER` or `/ALLUSERS` to force scope when `PrivilegesRequiredOverridesAllowed` allows it, `/LOG="path"` for a log.

## WiX v7
- Released **6 Apr 2026**. Heat was removed.
- The **Open Source Maintenance Fee** EULA must be accepted explicitly. It is free below US$10k/year gross revenue from projects that use WiX; above that you pay the fee.
- Pick it only when a customer requires an MSI for GPO/Intune. Velopack's `--msi` output (built on Velopack's own WiX v7 fork) may be enough for simple "we need an MSI" requests; test it with the customer's tooling first.
- MSI silent install: `msiexec /i MyUtility.msi /qn /l*v install.log`. Uninstall: `msiexec /x {ProductCode} /qn`.

## NSIS, Tauri bundler and electron-builder (brief)

Tauri `src-tauri/tauri.conf.json` — per-user NSIS installer. Not run — check before use.
```json
{
  "bundle": {
    "active": true,
    "targets": ["nsis"],
    "windows": {
      "nsis": { "installMode": "currentUser", "languages": ["English"] },
      "webviewInstallMode": { "type": "downloadBootstrapper" }
    }
  }
}
```
- `installMode`: `currentUser` (default, no UAC), `perMachine`, `both`. WebView2 options include `downloadBootstrapper`, `embedBootstrapper`, `offlineInstaller`, `fixedRuntime`, `skip` (**unverified** exact list for 2.12).
- NSIS silent switch is `/S`; Tauri's NSIS installer also accepts `/P` for passive (**unverified**).

electron-builder `electron-builder.yml`. Not run — check before use.
```yaml
appId: com.yourcompany.myutility
productName: My Utility
win:
  target: [nsis, portable]
  publisherName: YourCompany      # must match the cert subject; electron-updater checks it
nsis:
  oneClick: true
  perMachine: false
  allowElevation: false
  createDesktopShortcut: false
publish:
  provider: github
  owner: YourCompany
  repo: MyUtility
```

## winget
- Users run `winget install YourCompany.MyUtility`. IT admins and power users like it.
- **First submission:** `wingetcreate new <installer-url>` builds the manifest interactively and can open the PR to `microsoft/winget-pkgs` for you. Install it with `winget install wingetcreate`. Komac (`winget install komac`, a Rust CLI) is a popular alternative with the same idea (**unverified** current flags).
- **Every release after that** (verified flags):

  Not run — check before use.
  ```powershell
  wingetcreate update YourCompany.MyUtility `
    --urls https://github.com/YourCompany/MyUtility/releases/download/v1.2.0/YourCompany.MyUtility-win-Setup.exe `
    --version 1.2.0 `
    --release-notes-url https://github.com/YourCompany/MyUtility/releases/tag/v1.2.0 `
    --submit `
    --token $env:WINGET_PAT
  ```
  - Other flags: `-d/--display-version`, `--release-date`, `-o/--out`, `-p/--prtitle`, `-r/--replace`, `-i/--interactive`, `-f/--format`, `-n/--no-open`.
  - The number of `--urls` must match the number of installer nodes in the existing manifest.
  - Tokens passed with `--token` can end up in logs, so use a secret with minimal scope. The exact scope needed is unverified; the README suggests `repo` for testing.
- **Requirements:**
  - A **silent install**: Inno `/VERYSILENT`, NSIS `/S`, MSI `/q`. Velopack's Setup.exe is one-click with no wizard, but its silent switch isn't on the installer docs page (**unverified**; check `Setup.exe --help` and set `InstallerSwitches` in the manifest to match). Velopack's MSI with `/qn` is a documented silent route.
  - A stable `PackageIdentifier` (`Publisher.Package`), the installer's SHA256, and schema **1.12.0** (as of the last check; the schema version moves — use what `wingetcreate` generates).
  - The installer must install and uninstall cleanly for **both admins and non-admins**, come **directly from the publisher's release location** (no redirector/shortener), use **HTTPS**, and be virus-free.
- `Publisher` and `PackageName` should match the Add/Remove Programs entry so `winget upgrade` can match the installed app.

### Manual submission steps (when not using `--submit`)
1. `winget validate <manifest-folder>` — fix any line it reports.
2. Test in Windows Sandbox: `powershell .\Tools\SandboxTest.ps1 <manifest-folder>` from a winget-pkgs clone. **Windows 11 Home has no Sandbox** — use a Pro VM or rely on the PR pipeline.
3. Fork `microsoft/winget-pkgs`, then `git clone --filter=blob:none --no-checkout <your-fork>`, `git sparse-checkout set manifests\y\YourCompany`, `git checkout -b myutility-1.2.0`.
4. Put files in `manifests/<lowercase first letter>/<Publisher>/<App>/<version>/`. `PackageIdentifier` and `PackageVersion` must match the path.
5. **One package version per PR.** Commit, push, open the PR. The bot runs validation and labels the PR; a moderator approves.
6. `Needs-Author-Feedback` PRs are closed by the bot after **10 days** without a reply.

Minimal installer manifest, trimmed (multi-file manifests also have `version` and `defaultLocale` files):

Not run — check before use.
```yaml
PackageIdentifier: YourCompany.MyUtility
PackageVersion: 1.2.0
InstallerType: exe
Scope: user
InstallModes: [silent, silentWithProgress]
Installers:
  - Architecture: x64
    InstallerUrl: https://github.com/YourCompany/MyUtility/releases/download/v1.2.0/YourCompany.MyUtility-win-Setup.exe
    InstallerSha256: <SHA256>
    InstallerSwitches:
      Silent: <check your installer>
      SilentWithProgress: <check your installer>
ManifestType: installer
ManifestVersion: 1.12.0
```

### winget PR labels → fix

| Label | Meaning | Fix |
|---|---|---|
| `Manifest-Validation-Error` | YAML/schema syntax error | Run `winget validate`; regenerate with `wingetcreate` |
| `Manifest-Path-Error` | Wrong folder structure | `manifests/<letter>/<Publisher>/<App>/<version>/`, matching the IDs |
| `PullRequest-Error` | Files outside `manifests/` or more than one package/version in the PR | One version per PR |
| `Error-Hash-Mismatch` / `Validation-Hash-Verification-Failed` | `InstallerSha256` doesn't match the URL (often a re-uploaded asset behind the same URL) | Never overwrite a released file; recompute with `Get-FileHash -Algorithm SHA256` |
| `Error-Installer-Availability` | Service couldn't download the installer | Check the URL is public; don't block Azure IP ranges |
| `Validation-HTTP-Error` | Installer URL not HTTPS | Use HTTPS |
| `Validation-Indirect-URL` / `Validation-Domain` / `Validation-Unapproved-URL` | URL is a redirector or not on the publisher's release domain | Link the direct release asset; comment on the PR if you think it's a false detection |
| `Validation-Unattended-Failed` | Install timed out — not silent | Fix `InstallerSwitches`; test the silent install locally |
| `Validation-Uninstall-Error` | Uninstall left things behind | Clean up Run keys, shortcuts, ARP entry |
| `Validation-Executable-Error` | Couldn't find the installed app | Make sure the install actually lands and registers ARP |
| `Validation-VCRuntime-Dependency` / `Validation-MSIX-Dependency` | Missing runtime dependency | Self-contain, or declare `Dependencies` in the manifest |
| `Validation-Defender-Error` | Defender flagged something after install | Reproduce with a full scan; submit a false positive — see [[Antivirus False Positives]] |
| `Binary-Validation-Error` | Failed the multi-AV Installers Scan | Remove the code flagged as PUA; debugging/low-level tools may simply not be allowed |
| `URL-Validation-Error` | URL returned 403/404 or failed reputation | Fix the URL or submit it at the Microsoft Security Intelligence portal |
| `Needs-Author-Feedback` | You need to act | Reply within 10 days |
| `Azure-Pipeline-Passed` → `Validation-Completed` | Good | Wait for merge |

## Microsoft Store
- **Registration is free** for individuals (since Sep 2025, about 200 markets, ID plus selfie verification). Company accounts became free in 2026.
- You can submit **MSIX** *or* **MSI/EXE**. For MSI/EXE you need:
  - A **versioned HTTPS URL** that you host, e.g. `https://example.com/downloads/1.2.0/setup.exe`. The binary at that URL must **never change** after submission.
  - A **standalone/offline installer**, not a downloader stub.
  - **Silent install** switches. MSI uses `/qn` automatically.
  - Optionally, a mapping of installer return codes to Store messages.
- Velopack's Setup.exe fits the EXE route if you host it at a versioned URL. A GitHub release asset URL is versioned by tag, but test that Partner Center accepts the redirect (unverified).
- Store-installed apps never get SmartScreen download warnings (Microsoft's SmartScreen reputation page, checked 2026-11). That is the single best fix for new-publisher friction (see [[Code Signing and SmartScreen]]).
- Revenue share if you use Microsoft's commerce: 15% for apps, 12% for games. For Store licensing vs your own licence keys, see [[Monetisation and Payments]] and [[Where to Sell Desktop Software]].
- The Store submission API can automate updates. Its support for EXE/MSI listings is unverified here, so start with manual submissions.

| | MSIX listing | MSI/EXE listing |
|---|---|---|
| Who signs | Microsoft re-signs | **You** sign; Store links to your hosted file |
| Hosting | Microsoft | You (versioned, immutable URL) |
| Updates | Automatic through the Store | Your own updater (Velopack) or new submission |
| Store commerce / in-app purchases | Yes | Your own payments only (**unverified** for 2026 changes) |
| Package identity | Yes | No (unless you add a sparse package) |
| Best for | Store-first apps | Existing Velopack/Inno apps adding Store discovery |

## Portable builds
Ship the same signed binaries as a zip. Velopack builds it for you unless you pass `--noPortable`. Detect portable mode and keep everything next to the exe:

Not run — check before use.
```csharp
public static class AppPaths
{
    static readonly string ExeDir = AppContext.BaseDirectory;

    // Portable if a marker file sits next to the exe AND the folder is writable.
    public static bool IsPortable { get; } =
        File.Exists(Path.Combine(ExeDir, "portable.flag")) && IsWritable(ExeDir);

    public static string DataDir => IsPortable
        ? Path.Combine(ExeDir, "data")
        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "YourCompany", "MyUtility");

    public static string LogDir => IsPortable
        ? Path.Combine(ExeDir, "data", "logs")
        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyUtility", "logs");

    static bool IsWritable(string dir)
    {
        try
        {
            var probe = Path.Combine(dir, $".probe-{Guid.NewGuid():N}");
            File.WriteAllText(probe, ""); File.Delete(probe); return true;
        }
        catch { return false; }
    }
}
```
- Velopack's `UpdateManager.IsPortable` tells you whether you were started from its portable bundle. Combine it with your own flag if you also hand out a plain zip.
- In portable mode, **don't** write the Run key or register associations unless the user explicitly asks, and offer to undo them.
- Zips downloaded from the internet carry Mark-of-the-Web; Windows propagates it to extracted files, so SmartScreen and Smart App Control still check the exe. Sign the binaries inside the zip, not just the zip.

## Testing installs (clean machine every release)
Windows 11 Home has no Windows Sandbox and no Hyper-V. Use VMware Workstation Pro (free since Nov 2024), VirtualBox 7, or a spare PC. Details are in [[Desktop Testing Crash Reporting and CI]]. For each installer:
1. Snapshot a clean VM. Sign in as a **standard user** with a non-ASCII name (`José Ü`).
2. Download the installer **through a browser** so it gets Mark-of-the-Web, which makes SmartScreen behave the way it will for customers.
3. Install, launch, set a few settings, toggle start-with-Windows, open a `.myprofile` file, click a `myutility://` link.
4. Install N+1 over it. Settings must survive, and the Run key and associations must still work, because the stub path hasn't changed.
5. Uninstall. Check Add/Remove Programs, Start menu, `HKCU\...\Run`, `HKCU\Software\Classes`, and `%LOCALAPPDATA%`. Only user data you chose to keep should remain.
6. Run the silent install the way winget will, and check the exit code.
7. If you ship an MSI: install per-machine from an elevated prompt with `/qn /l*v`, then upgrade and uninstall the same way.

## Quick reference

| Task | Command |
|---|---|
| Verify a signature | `signtool verify /pa /v MyUtility.exe` or `Get-AuthenticodeSignature .\MyUtility.exe \| Format-List` |
| Hash for winget/Store/SHA256SUMS | `Get-FileHash .\Setup.exe -Algorithm SHA256` |
| Validate winget manifest | `winget validate .\manifests\y\YourCompany\MyUtility\1.2.0` |
| Test winget install locally | `winget install --manifest .\manifests\y\YourCompany\MyUtility\1.2.0` (needs `winget settings --enable LocalManifestFiles` as admin) |
| Velopack custom install dir | `Setup.exe --installto D:\Apps\MyUtility` |
| Velopack MSI silent | `msiexec /i MyApp.msi /qn VELOPACK_INSTALLDIR="D:\Apps\MyApp"` |
| MSI verbose log | `msiexec /i app.msi /l*v install.log` |
| Inno silent | `Setup.exe /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /LOG="inno.log"` |
| NSIS silent | `setup.exe /S` |
| MSIX install / remove | `Add-AppxPackage x.msix` / `Get-AppxPackage Name \| Remove-AppxPackage` |
| Remove Mark-of-the-Web for a test | `Unblock-File .\Setup.exe` (don't do this when testing SmartScreen) |
| See ARP entry name | `Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* \| Select DisplayName, Publisher, DisplayVersion` |

## Checklist
- [ ] `packId` / `AppId` / MSIX identity / winget ID / protocol name chosen and written in the repo README.
- [ ] `vpk` tool version == `Velopack` NuGet version.
- [ ] `VelopackApp.Build().Run()` is the first line of `Main`; `StartupObject` set for WPF.
- [ ] Version info (Company, Product, FileDescription) filled in.
- [ ] Previous release downloaded before `vpk pack` (deltas).
- [ ] All binaries, Setup.exe, uninstaller and MSI signed and timestamped.
- [ ] Run key and shortcuts point at the stub, not `current\`.
- [ ] Startup option unchecked by default; no bundled offers.
- [ ] Clean-VM install → upgrade → uninstall as a standard user passed.
- [ ] Silent install tested and exit code 0.
- [ ] `SHA256SUMS.txt` published next to the downloads.
- [ ] winget PR and Store submission updated (versioned, immutable URLs).

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| App crashes instantly after install, works from `dotnet run` | Trimming, or a missing self-contained runtime | `PublishTrimmed=false`. Publish `--self-contained -r win-x64`. Test the *published* folder |
| Install hooks never run | `VelopackApp.Build().Run()` isn't the first line of `Main`, or WPF's generated `Main` is used | Set `StartupObject` and move the call to the very top |
| `vpk pack` fails saying it can't find VelopackApp | Hook call missing or the exe was trimmed/obfuscated | Add the call; `--skipVeloAppCheck` only if you really bootstrap differently |
| No `-delta.nupkg` produced | Previous release wasn't in `Releases/` at pack time | `vpk download github` (or copy the last release) before `vpk pack` |
| Old `--msiBanner`-style flag rejected | MSI options renamed in 1.2.158 | Use `--msiTopBanner` / `--msiDialogBackground` |
| Start-with-Windows stops working after an update | Run value points into `current\` or a versioned folder | Point it at the root stub `%LocalAppData%\{packId}\MyUtility.exe` |
| "Where are my settings?" on MSIX | AppData virtualisation | "Open data folder" button. Document the package path |
| signtool `0x8007000b` on MSIX | Manifest `Publisher` ≠ certificate subject | Copy the exact subject into `Identity Publisher` |
| `Add-AppxPackage` error `0x800B0109` | Certificate not trusted on the test PC (self-signed test cert) | Install the test cert into Trusted People, or sign with a public cert |
| Uninstaller flagged by AV | Uninstaller or its temp copy unsigned | Use the Inno `SignTool` directive, not post-hoc signing |
| winget PR fails validation | Silent switch wrong, hash mismatch, or ARP name differs | See the label table above. Run the silent install locally. Recompute SHA256. Align Publisher/PackageName |
| Store rejects an EXE update | Binary at the old URL changed, or a downloader stub was used | New versioned URL per release. Offline installer only |
| Setup shows "Unknown publisher" | Setup.exe not signed, or signed without a timestamp | Sign with timestamp. Verify with `signtool verify /pa /v` |
| Signed but still "Windows protected your PC" | New publisher/hash has no SmartScreen reputation yet (EV no longer bypasses it) | Expected for weeks; add a Store listing; see [[Code Signing and SmartScreen]] |
| File association missing in "Open with" | Shell not notified | `ChangesAssociations=yes` (Inno), or call `SHChangeNotify` after registering yourself |
| MSI per-machine install fails silently | Not elevated, or Group Policy blocks | Run from an elevated prompt with `/l*v` and read the log |

## Worked example
**Goal:** ship a screenshot tray tool 1.5.0 three ways from one signed build: Velopack `Setup.exe` + portable zip on GitHub, a winget update PR, and a Store EXE listing that points at a new versioned URL.

**Step 1 — publish once, pack once.**

Not run — check before use.
```powershell
$v = "1.5.0"
dotnet publish src\Snip.App -c Release -r win-x64 --self-contained -p:Version=$v -o publish
# sign the publish folder first (see Code Signing note), then:
vpk download github --repoUrl https://github.com/YourCompany/Snip -o Releases   # previous release, so a delta is produced (default channel "win")
vpk pack --packId Snip --packVersion $v --packDir publish --mainExe Snip.exe `
         --packTitle "Snip" --packAuthors "YourCompany" --icon assets\app.ico `
         --releaseNotes docs\release-notes\$v.md -o Releases   # default channel, so files are named Snip-win-*
Get-ChildItem Releases | Select-Object Name, Length
```
Check that the output has `Setup.exe`, a portable zip, the full package and a delta package. No delta means the previous release wasn't downloaded first.

**Step 2 — upload to a new GitHub release** (`v1.5.0`) and never replace an asset after publishing.

**Step 3 — update winget.** With an existing package, `wingetcreate` updates URL, version and hash in one go.

Not run — check before use.
```powershell
$url = "https://github.com/YourCompany/Snip/releases/download/v1.5.0/Snip-win-Setup.exe"
wingetcreate update YourCompany.Snip --version 1.5.0 --urls $url --submit
```
For the first submission the installer manifest looks roughly like this (field names per the winget schema; the Velopack silent switch is **unverified**, so test it with `SandboxTest.ps1`):

Not run — check before use.
```yaml
PackageIdentifier: YourCompany.Snip
PackageVersion: 1.5.0
InstallerType: exe
Scope: user
InstallModes: [silent]
InstallerSwitches:
  Silent: --silent        # unverified for Velopack Setup.exe
  SilentWithProgress: --silent
Installers:
  - Architecture: x64
    InstallerUrl: https://github.com/YourCompany/Snip/releases/download/v1.5.0/Snip-win-Setup.exe
    InstallerSha256: <SHA256 FROM SHA256SUMS.txt>
ManifestType: installer
ManifestVersion: 1.12.0   # match the current schema when you submit
```

**Step 4 — update the Store EXE listing** with the new versioned URL (never the "latest" redirect) and the silent switch, then submit.

**Step 5 — clean-VM pass** as a standard user: install from Edge download, install with `winget install YourCompany.Snip`, update from 1.4.x, uninstall. Confirm the Run key, protocol handler and Start menu shortcut are removed but `%LOCALAPPDATA%\YourCompany\Snip` survives unless the user chose to delete data.

**2FA authenticator variant:** same flow, plus an MSIX for the Store if you want package identity (Windows Hello and toasts get simpler), and no portable zip by default: a portable authenticator invites users to keep the only copy of their 2FA secrets on a USB stick without backups.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Install | Per-user install without UAC (unless per-machine by design), under 30 seconds, no reboot, Start-menu shortcut with the right AUMID |
| Silent | Silent install and uninstall switches work with no UI for winget and IT deployment |
| Upgrade | In-place upgrade keeps settings; Add/Remove Programs shows the right name, publisher, version, icon and size |
| Uninstall | Removes app files, shortcuts, Run keys, protocol and file associations; asks before deleting user data; winget validation passes |
| Signed | Installer, uninstaller and every payload file signed and timestamped |
| Channels | The same version is available as Setup.exe (Velopack/Inno), winget, and MSIX/Store where it makes sense; hashes published |
| Small and clean | No single-file self-extractor tricks, no bundled offers, no unexpected runtime downloads without explaining them |
| Cross-platform | DMG/pkg and AppImage/Flatpak follow their own conventions ([[macOS and Linux Packaging Basics]]) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Recommending a per-machine MSI with admin rights for a consumer utility | Per-user install (Velopack, Inno per-user, MSIX) |
| Single-file self-extracting publish to "make one exe" | Folder publish inside a normal installer; avoids AV and start-up costs |
| Writing files next to the exe at run time | Use `%LOCALAPPDATA%`; the install folder is replaced on update |
| Overwriting a released installer at the same URL | New version, new URL; winget and the Store pin hashes |
| Changing `packId`/AppId/MSIX identity after release | Permanent identifiers; changing them orphans installs |
| Using WiX v3 syntax in new projects | WiX v4+/v5+ (or Velopack/Inno); check the current major's docs |
| Forgetting the WebView2 runtime for Tauri/WebView2 apps on older or locked-down PCs | Choose a WebView2 install mode deliberately and test on a machine without it |

## Pitfalls
- `packId`, Inno `AppId`, the MSIX identity, the winget `PackageIdentifier` and the protocol name are **forever**. Changing them creates a "new app", strands updates and splits reviews.
- Never ship debug symbols or `appsettings.Development.json` by accident. Velopack excludes `*.pdb` by default; upload PDBs to your crash reporter instead.
- Don't put anything you need to keep in the Velopack `current\` folder.
- A per-user installer cannot write HKLM or install services. If you need that, use a separate elevated helper or a per-machine Inno/WiX package (see [[IPC and Background Workers]]).
- Keep the installer UI boring and honest: no bundled offers and no pre-checked startup. This matters for [[Antivirus False Positives]] as much as for users.
- Re-uploading a fixed file under the same release URL breaks winget hashes and Store EXE listings. Always bump the version.
- Using `--noStub` (Velopack 1.3) silently breaks Run keys and shortcuts that point at the stub.
- Testing with `Unblock-File` or a USB copy hides Mark-of-the-Web, so you never see the SmartScreen prompt customers see.
- Switching signing identity (OV → Artifact Signing) changes the publisher name; plan it — see [[Auto-Update Options]].

## Key takeaways
- **Velopack** gives you installer, portable zip, delta updates and signing in one command. It is the default in this vault. Pin `vpk` and the NuGet package to the same version (1.2.161 stable today).
- Add a **Store** listing (free) for SmartScreen-free installs and discoverability, plus a **winget** manifest for power users. Automate both with `wingetcreate update --submit`.
- Use Inno Setup when you need services, per-machine installs or custom wizard pages, and sign through the `SignTool` directive. Use WiX only for MSI customers.
- Sign *everything*: app exe and dlls, Setup.exe, the uninstaller, update packages.
- Test every installer on a clean VM as a standard user, including upgrade and uninstall.

## Feature ideas to reuse
- One release workflow that outputs Setup.exe, portable.zip, `SHA256SUMS.txt`, the Store EXE URL and the winget PR from the same signed binaries.
- An installer option "Start with Windows" that is **unchecked by default**.
- A `--quit` CLI switch so installers and uninstallers can close the running tray app gracefully.
- A "Repair install" button in About that re-runs the shell registration (`ShellRegistration.RegisterProtocolAndFileTypes()`).
- A `docs/release-notes/<version>.md` convention that feeds `--releaseNotes`, the GitHub release body and the in-app What's-new dialog.

## FAQ
**Velopack or MSIX for a new paid utility?** Velopack for direct downloads (fast updates, no packaging rules); MSIX if you go Store-first or need package identity. Many apps ship both: Velopack on the website, Store listing as EXE or MSIX.

**Per-user or per-machine?** Per-user unless you need a service, HKLM or all-users install. Per-user means no UAC prompt on install or update.

**Do I need an MSI?** Only when a business customer deploys through Intune or Group Policy and asks for one. Velopack can emit an MSI; WiX v7 is the full-control option (check the OSMF fee).

**Why was my winget PR labelled `Validation-Unattended-Failed`?** The installer showed UI or waited for input in silent mode. Fix the silent switch and test with `SandboxTest.ps1`; table of labels above.

**Can I re-upload a fixed installer under the same version?** No. It breaks winget hashes and Store listings and confuses the updater. Bump the version.

**Where does the app's data go so updates don't wipe it?** `%LOCALAPPDATA%\YourCompany\AppName`, never Velopack's `current\` folder. See [[Windows Paths Registry and Protocol Handlers Reference]] and [[Local Data Storage and Encryption]].

**Is a portable build worth shipping?** For utilities, yes: some users and IT departments want no installer. It can't auto-update through the installer path, so show an "Update available" link instead.

**How do Store installs avoid SmartScreen?** The Store distributes and vouches for the package, so no reputation prompt appears; that's why this section recommends a Store listing even for direct-download apps. See [[Code Signing and SmartScreen]].

## Unverified / changes fast
- Velopack Setup.exe silent switch (not on the installer docs page); exact `Releases/` file names; `vpk` cross-platform sub-verbs; `--delta` value names on the current page.
- Velopack 1.3 is a prerelease — flags such as `--noStub` may change before stable.
- winget manifest schema version (1.12.0 at last check); Komac flags; whether GitHub release redirects ever trip `Validation-Indirect-URL`.
- Sparse-package manifest element names; `.appinstaller` MIME types and the `ms-appinstaller:` protocol default.
- Tauri NSIS `/P` passive switch and WebView2 install-mode list for 2.12.
- Store EXE/MSI commerce options and submission API support for EXE/MSI.
- Inno Setup 7 ISCC sign-tool switch form; `WizardStyle` dynamic value names.
- Versions: Velopack 1.2.161 / 1.3.39-pre, Windows App SDK 2.7.0, Tauri 2.12.7, Electron 45.5.0, Inno 7.1.1, WiX v7 — all as of 2026-11-27.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — how PowerToys (WiX/MSIX), ShareX (Inno) and others package and publish to winget.
- [[Postmortems - Supply Chain and Update Failures]] — tampered or hijacked installers and updaters, and why signed, versioned, never-replaced assets matter.
- [[Platform Policies and Guidelines Directory]] — Microsoft Store and winget policies.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the Build Kit pipeline that runs the pack, sign and winget steps.
- [[Errors and Fixes - Git, CI and Windows Packaging]] — `vpk`, MSIX and winget error fixes.
- [[Store Fees and Alternative Distribution 2026]] — what each distribution route costs.
- Velopack packaging docs: https://docs.velopack.io/
- winget manifest reference: https://learn.microsoft.com/en-us/windows/package-manager/package/manifest
- MSIX overview: https://learn.microsoft.com/en-us/windows/msix/overview

## Sources
- https://docs.velopack.io/ — overview (checked 2026-11)
- https://docs.velopack.io/getting-started/csharp — `VelopackApp` hooks
- https://docs.velopack.io/packaging/signing — `--signParams`, `--signTemplate` `{{file}}`/`{{file...}}`, `--signParallel` 10, `--azureTrustedSignFile` cross-platform from 1.3, mac signing flags (checked 2026-11)
- https://docs.velopack.io/reference/cli/content/vpk-windows — full Windows `vpk pack` flag list incl. `--signExclude`, `--aumid`, `--msiTopBanner`, `--instLocation` default `Either`, download/upload subcommands (checked 2026-11)
- https://docs.velopack.io/packaging/installer — one-click Setup.exe, `--installto`, MSI `PerUser`/`PerMachine`/`Either`, `VELOPACK_INSTALLDIR` (checked 2026-11)
- https://docs.velopack.io/reference/cs/Velopack/VelopackAsset — `NotesMarkdown`, `NotesHTML` (checked 2026-11)
- https://docs.velopack.io/migrating/squirrel
- https://docs.velopack.io/packaging/deltas
- https://docs.velopack.io/packaging/bootstrapping
- https://docs.velopack.io/packaging/operating-systems/windows
- https://docs.velopack.io/integrating/shortcuts
- https://docs.velopack.io/troubleshooting/debugging
- https://docs.velopack.io/reference/cs/Velopack/VelopackApp
- https://github.com/velopack/velopack/releases — 1.2.161 stable, 1.3.39 prerelease changes, 1.2.158 bsdiff removal and MSI flag renames (checked 2026-11)
- https://www.nuget.org/packages/vpk
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.0 current, patch 2.7.0 (17 Nov 2026), 1.8 servicing ended 24 Sep 2026 (checked 2026-11)
- https://learn.microsoft.com/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-2-0 — SemVer, package family name per major version
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation — Store apps never warned; EV no longer bypasses (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/faq — signtool `0x8007000b` meaning, MSIX signing loop, no custom CN (checked 2026-11)
- https://jrsoftware.org/files/is7-whatsnew.htm
- https://jrsoftware.org/ishelp/topic_setup_signtool.htm
- https://groups.google.com/g/innosetup-announce/c/svrvZCO0M3Q
- https://jrsoftware.org/isdl.php
- https://docs.firegiant.com/wix/whatsnew/releasenotes/
- https://www.firegiant.com/blog/2026/2/6/wix-v700-rc1-is-here/
- https://learn.microsoft.com/en-us/windows/package-manager/package/manifest
- https://learn.microsoft.com/en-us/windows/package-manager/package/repository — submission steps, one manifest per PR, expectations, full label list, 10-day close (checked 2026-11)
- https://github.com/microsoft/winget-create
- https://github.com/microsoft/winget-create/blob/main/doc/update.md
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/create-app-submission
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/upload-app-packages
- https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/
- https://blogs.windows.com/windowsdeveloper/2026/05/07/publish-to-microsoft-store-as-a-company-now-with-free-registration-and-faster-onboarding/
- https://www.windowscentral.com/microsoft/windows-11/microsoft-store-drops-fees-for-individual-developers-apple-still-charges-usd99-per-year
- https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/
- https://v2.tauri.app/release/ — Tauri 2.12.7 (18 Nov 2026) (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 (24 Nov 2026) (checked 2026-11)
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 14 Nov 2028, .NET 11 STS 10 Nov 2026, .NET 8/9 ended 10 Nov 2026 (checked 2026-11)

## Related
- [[Auto-Update Options]] — what happens after install
- [[Code Signing and SmartScreen]] — certificates, Artifact Signing, reputation
- [[Antivirus False Positives]] — when Defender or winget's AV scan flags you
- [[macOS and Linux Packaging Basics]] — DMG, pkg, notarization, AppImage, Flatpak
- [[Cross-Platform Desktop Frameworks Compared]] — what each framework's bundler produces
- [[Windows Paths Registry and Protocol Handlers Reference]] — Run keys, `HKCU\Software\Classes`, AppData
- [[Desktop Testing Crash Reporting and CI]] — the release workflow
- [[Desktop App Release Checklist]]
- [[From Zero to Shipped Walkthrough]]
- [[Secure Auto-Update and Supply-Chain Safety]]
- [[Where to Sell Desktop Software]]
- [[Desktop App Engineering MOC]]
