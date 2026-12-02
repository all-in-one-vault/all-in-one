---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [desktop, arm64, windows-on-arm, prism, publishing, velopack, msix]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Shipping a .NET 10 desktop app to Windows on Arm (Snapdragon X and similar): native Arm64 vs Prism x64 emulation, what breaks (drivers, injected hooks, shell extensions, GPU vendor SDKs, native DLLs), detecting emulation correctly with IsWow64Process2, testing without Arm hardware, and publishing per architecture with Velopack channels, MSIX bundles and winget manifests."
use-when: ["deciding whether to ship a native win-arm64 build", "a user on a Snapdragon laptop reports a crash or a missing feature", "checking which native dependencies have Arm64 builds", "testing an Arm64 build without owning Arm hardware", "setting up Velopack, MSIX or winget for x64 and Arm64 side by side"]
stack: [csharp, dotnet, wpf, winui3, arm64, velopack, msix, winget, github-actions]
level: intermediate
---

# Windows on ARM64 for Desktop Apps

> [!summary] TL;DR
> - **Ship a native `win-arm64` build** of any .NET app that Arm users run often. WPF, WinForms and WinUI 3 all support `win-arm64`, so it's usually one more `dotnet publish -r win-arm64`. Emulated x64 works, but .NET's JIT output has to be translated too, so start-up and battery are worse.
> - **What doesn't emulate:** kernel drivers (must be native Arm64, and an x64 installer can't install one), DLLs that get injected into native Arm64 processes (Explorer shell extensions, in-context hooks), and vendor SDKs with no Arm64 build (most NVIDIA/AMD GPU control libraries, WinRing0).
> - **Prism** (the x64 emulator in Windows 11 24H2 and later) gained AVX, AVX2, BMI, FMA and F16C for x64 apps in updates rolled out in late 2025. Emulated apps work better than before, but 32-bit x86 apps don't get those instructions.
> - **Detect emulation with `IsWow64Process2`**, not with process bitness. x64 emulation on Arm64 is not WOW64, so the "process machine" comes back as unknown. Compare the native machine (`ARM64`) with `RuntimeInformation.ProcessArchitecture`.
> - **Publish per architecture:** a separate Velopack channel per RID (`--channel win-arm64`, which creates `releases.win-arm64.json`), an `.msixbundle` for the Store, and one winget installer entry per architecture.

## Use this note when
- You are about to release and wonder whether Arm64 is worth a second build (usually yes, for .NET).
- A Snapdragon laptop user reports a bug you can't reproduce.
- You depend on native DLLs, GPU SDKs, hooks or a driver.
- Wrong note?
  - Publish flags and RIDs in the starter repo: [[Desktop Starter Template]].
  - The Arm64 runner and matrix builds in CI: [[Desktop Testing Crash Reporting and CI]].
  - Shell extensions per architecture: [[Windows Shell Extensions and Context Menus Build Guide]].
  - Native interop and `BadImageFormatException`: [[Native Interop - P-Invoke, C++ and Native AOT]].

## How Windows on Arm runs code

| Binary | Runs on Windows 11 Arm64? | How | Performance |
|---|---|---|---|
| **Arm64** (native) | Yes | Directly | Best start-up, battery and speed |
| **Arm64EC** | Yes | Native Arm64 code that can load and call x64 code in the same process | Near-native for the Arm64EC parts |
| **Arm64X** | Yes | One PE file with both Arm64 and Arm64EC/x64 code (used for DLLs loaded into both kinds of process) | Native |
| **x64** | Yes | Prism emulation, with translations cached on disk | Usually fine for UI. JIT and heavy SIMD work cost more |
| **x86 (32-bit)** | Yes | Emulation | No AVX/AVX2 support added in the late-2025 update |
| **x64/x86 kernel driver** | **No** | - | Must be native Arm64 |
| **x64 user-mode print driver, UMDF driver** | **No** | - | Must match the OS architecture |

Key rules:
- **A process has one architecture.** An x64 process can't load an Arm64 DLL, and a native Arm64 process can't load an x64 DLL (Arm64EC is the exception, by design).
- **Out-of-process is fine.** An Arm64 app can launch an x64 helper and talk to it over a named pipe ([[IPC and Background Workers]]). This is the escape hatch for an x64-only vendor SDK.
- **Low-level hooks** (`WH_KEYBOARD_LL`, `WH_MOUSE_LL`) and out-of-context `SetWinEventHook` are not injected, so they work across architectures. **In-context hooks and DLL injection** need a DLL that matches the target process.

## .NET on Arm64

| Item | Status | Note |
|---|---|---|
| WPF, WinForms on `win-arm64` | Supported (.NET 6 and later) | Same code. Publish with `-r win-arm64` |
| WinUI 3 / Windows App SDK on Arm64 | Supported | `<Platforms>x64;ARM64</Platforms>`, Windows App Runtime per architecture |
| Native AOT `win-arm64` | Supported | Cross-compiling from an x64 PC needs the MSVC Arm64 build tools in Visual Studio Installer |
| ReadyToRun `win-arm64` | Supported | Build on x64 or Arm64 |
| Framework-dependent AnyCPU app | Runs natively if the Arm64 .NET runtime is installed | The x64 runtime on an Arm64 PC installs side by side in its own folder (`Program Files\dotnet\x64`, **unverified** path on .NET 10) |
| Self-contained | Recommended | No runtime confusion. Ship one folder per RID |

Not run — check before use.
```xml
<!-- MyUtility.App.csproj: both RIDs known to restore; per-RID native helper DLLs -->
<PropertyGroup>
  <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
  <RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>
  <SelfContained>true</SelfContained>
  <PublishReadyToRun>true</PublishReadyToRun>
</PropertyGroup>

<!-- A C++ helper DLL built for each architecture (see the C++ note for the CMake presets) -->
<ItemGroup Condition="'$(RuntimeIdentifier)' == 'win-x64'">
  <None Include="..\native\out\x64\Release\colorhelper.dll" CopyToOutputDirectory="PreserveNewest" Link="colorhelper.dll" />
</ItemGroup>
<ItemGroup Condition="'$(RuntimeIdentifier)' == 'win-arm64'">
  <None Include="..\native\out\arm64\Release\colorhelper.dll" CopyToOutputDirectory="PreserveNewest" Link="colorhelper.dll" />
</ItemGroup>
```

## Native dependency gotchas

| Dependency | Arm64 status (check each release) | What to do |
|---|---|---|
| SQLite via `SQLitePCLRaw.bundle_e_sqlite3` / `Microsoft.Data.Sqlite` | Ships `runtimes/win-arm64/native` (**unverified** for the current version) | Check the publish folder contains `e_sqlite3.dll` for Arm64 |
| SkiaSharp | Arm64 native assets available | Same check |
| WebView2 | Native Arm64 Evergreen runtime | Use the Evergreen runtime. Fixed-version runtimes are per architecture |
| sqlite-vec, ONNX Runtime, other ML DLLs | Varies | Ship the Arm64 build or turn the feature off on Arm ([[Local and On-Device Models on Windows]]) |
| **NVIDIA NVAPI, AMD ADLX, Intel IGCL** | Snapdragon PCs have Qualcomm Adreno GPUs, so these SDKs don't apply there. Arm64 builds of them are **unverified** | Detect the GPU vendor, then hide vendor features. See [[GPU Vendor Wrapper Design]] |
| Qualcomm Adreno colour control (display and colour tools) | No public vendor colour API known (**unverified**) | Fall back to Windows-level colour (gamma ramps, colour profiles) from [[Display Colour and Vibrance APIs]], and say so in the UI |
| WinRing0 and other kernel helpers | x64 only. A driver can't be emulated | Don't ship it at all ([[Antivirus False Positives]]) |
| Anti-cheat drivers (for game-adjacent tools) | Depends on the vendor (**unverified**) | Test the target games. Many still don't run on Arm |
| Explorer shell extension | Explorer is native Arm64 | Build an Arm64 (or Arm64X) DLL ([[Windows Shell Extensions and Context Menus Build Guide]]) |
| Your own C++ code | Builds with the `arm64-windows` vcpkg triplet | [[C++ for Apps - CMake, vcpkg and When to Use It]] |

**Load native DLLs defensively**, so a missing Arm64 build turns into a clear message instead of a crash:

Not run — check before use.
```csharp
// Interop/NativeArch.cs: true OS architecture, emulation check and a safe native loader.
using System.Runtime.InteropServices;

namespace MyUtility.Interop;

public static partial class NativeArch
{
    private const ushort IMAGE_FILE_MACHINE_UNKNOWN = 0x0, IMAGE_FILE_MACHINE_I386 = 0x014C,
                         IMAGE_FILE_MACHINE_AMD64 = 0x8664, IMAGE_FILE_MACHINE_ARM64 = 0xAA64;

    [LibraryImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool IsWow64Process2(IntPtr hProcess, out ushort processMachine, out ushort nativeMachine);

    [LibraryImport("kernel32.dll")] private static partial IntPtr GetCurrentProcess();

    /// The real OS architecture, even when this process is emulated (Windows 10 1709+).
    public static Architecture GetOsArchitecture()
    {
        try
        {
            if (IsWow64Process2(GetCurrentProcess(), out _, out var native))
                return native switch
                {
                    IMAGE_FILE_MACHINE_ARM64 => Architecture.Arm64,
                    IMAGE_FILE_MACHINE_AMD64 => Architecture.X64,
                    IMAGE_FILE_MACHINE_I386 => Architecture.X86,
                    _ => RuntimeInformation.OSArchitecture
                };
        }
        catch (EntryPointNotFoundException) { /* very old Windows */ }
        return RuntimeInformation.OSArchitecture;
    }

    /// x64 (or x86) process running on an Arm64 OS. Note: x64-on-Arm64 is NOT WOW64,
    /// so IsWow64Process2 reports processMachine = UNKNOWN for it; compare architectures instead.
    public static bool IsEmulated =>
        GetOsArchitecture() == Architecture.Arm64 && RuntimeInformation.ProcessArchitecture != Architecture.Arm64;

    public static string Rid => RuntimeInformation.ProcessArchitecture switch
    {
        Architecture.Arm64 => "win-arm64",
        Architecture.X64 => "win-x64",
        Architecture.X86 => "win-x86",
        var other => "win-" + other.ToString().ToLowerInvariant()
    };

    /// Loads an optional native library from the app folder. Returns false (and why) instead of throwing.
    public static bool TryLoadOptional(string fileName, out IntPtr handle, out string? reason)
    {
        var path = Path.Combine(AppContext.BaseDirectory, fileName);
        reason = null;
        if (!File.Exists(path)) { handle = 0; reason = $"{fileName} is not included in the {Rid} build"; return false; }
        if (NativeLibrary.TryLoad(path, out handle)) return true;
        reason = $"{fileName} could not be loaded ({Rid}); it may be built for another architecture";
        return false;
    }
}
```
- `BadImageFormatException` from a P/Invoke means an architecture mismatch. Check a DLL with `dumpbin /headers colorhelper.dll | findstr machine` (`AA64` = Arm64, `8664` = x64).
- Log `Arch` (`arm64`, `x64-emulated`) on every event so support sees it at once ([[Logging and Telemetry for Desktop Apps]]).
- Whether `RuntimeInformation.OSArchitecture` already reports Arm64 inside an emulated x64 .NET process is **unverified** for .NET 10. The `IsWow64Process2` route doesn't depend on it.

## Arm64 by framework (Tauri, Electron, Avalonia, WinUI 3, WPF)

| Stack | Arm64 build | Notes |
|---|---|---|
| WPF / WinForms (.NET 10) | `dotnet publish -r win-arm64` | ReadyToRun works; Native AOT is not supported for WPF |
| WinUI 3 (Windows App SDK 2.x) | `-p:Platform=ARM64` or `-r win-arm64` | Self-contained Windows App SDK avoids a per-architecture runtime install; MSIX bundles combine both |
| Avalonia 12 | `-r win-arm64`; Native AOT supported | SkiaSharp and HarfBuzzSharp ship Arm64 natives; check any extra native package |
| Tauri 2 | `rustup target add aarch64-pc-windows-msvc`, then `tauri build --target aarch64-pc-windows-msvc` | Needs the MSVC Arm64 build tools; WebView2 is native Arm64. Updater keys in `latest.json` are `windows-aarch64` (**unverified** exact key; check your generated file) |
| Electron | `electron-builder --win --arm64` or Electron Forge `--arch=arm64` | Native Node modules must be rebuilt for Arm64 (`@electron/rebuild --arch=arm64`); prebuilt binaries for Arm64 Windows are often missing |
| Flutter / Qt / others | Check the toolchain | Outside this section; the same "every native piece per architecture" rule applies |

Not run — check before use.
```powershell
# Tauri 2: build both Windows architectures on an x64 machine with the MSVC Arm64 tools installed.
rustup target add x86_64-pc-windows-msvc aarch64-pc-windows-msvc
npm run tauri build -- --target x86_64-pc-windows-msvc
npm run tauri build -- --target aarch64-pc-windows-msvc
# Installers land in src-tauri/target/<triple>/release/bundle/{nsis,msi}/
```

Not run — check before use.
```json
// package.json (electron-builder): one NSIS installer per architecture, so each stays small.
{
  "build": {
    "appId": "com.example.notesapp",
    "win": {
      "target": [{ "target": "nsis", "arch": ["x64", "arm64"] }],
      "artifactName": "${productName}-${version}-win-${arch}-Setup.${ext}"
    },
    "nsis": { "oneClick": true, "perMachine": false }
  }
}
```
A single NSIS installer containing both architectures is possible but doubles the download; per-architecture installers are the better default.

## Measuring the Arm64 benefit

The case for a native build is start-up time and battery. Measure it instead of claiming it.

Not run — check before use.
```powershell
# Cold-ish start timing: launch N times, wait for the main window, kill, repeat.
param([string]$Exe, [int]$Runs = 10)
$times = foreach ($i in 1..$Runs) {
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $p = Start-Process $Exe -ArgumentList '--smoke-test' -PassThru
    while ($p.MainWindowHandle -eq 0 -and -not $p.HasExited) { Start-Sleep -Milliseconds 20; $p.Refresh() }
    $sw.Stop(); $sw.ElapsedMilliseconds
    if (-not $p.HasExited) { $p.Kill(); $p.WaitForExit() }
    Start-Sleep -Seconds 2
}
$sorted = $times | Sort-Object
"median {0} ms, p90 {1} ms" -f $sorted[[int]($Runs/2)], $sorted[[int]($Runs*0.9)-1]
```
Run it for the x64 build (emulated) and the Arm64 build on the same device and paste both numbers in the release issue. The first emulated run is slower because Prism caches translations on disk; report the median of later runs as well as run one. For battery, use `powercfg /srumutil` or Task Manager's "Power usage" column over a one-hour idle in the tray (**unverified** that SRUM reports per-app energy on every Arm device).

## NPUs and Copilot+ PCs

Most Arm64 Windows laptops sold since 2024 are Copilot+ PCs with an NPU. For on-device AI features:
- Windows ML in Windows App SDK 2.0 was refactored (per the 2.0 release notes) and is the Microsoft-supported route to run ONNX models on CPU, GPU or NPU; check that execution providers exist for the target silicon.
- Don't make the NPU a requirement: fall back to CPU, show which device runs the model, and keep the feature optional. Details in [[Local and On-Device Models on Windows]].

## Testing without Arm hardware

| Option | Cost | Good for | Limits |
|---|---|---|---|
| **GitHub Actions `windows-11-arm` runner** | Free for public repos; billed for private repos (**unverified** current pricing) | Build, unit tests, `--smoke-test`, start-up timing on real Arm64 | No interactive UI, no GPU features. Labels in [[Desktop Testing Crash Reporting and CI]] |
| **Windows 11 on Arm in Parallels Desktop** on an Apple Silicon Mac | Parallels licence + a Mac | Interactive UI testing, installers, updates | Virtual GPU: no Adreno-specific behaviour |
| **Azure Arm64 VMs** (Ampere or Cobalt based sizes) | Pay per hour | Long soak tests, RDP UI checks | Windows 11 client images for Arm in Azure are **unverified**; server images behave differently for desktop features |
| **Second-hand Snapdragon X laptop or Surface** | One-off purchase | Everything, including GPU, battery, sleep, hotkeys in games | Costs money, but the most honest test |
| QEMU/UTM emulating Arm64 on an x64 PC | Free | Proving it boots | Very slow. Not for timings |
| Windows Dev Kit 2023 / Snapdragon Dev Kit | - | - | Discontinued or cancelled. Don't plan around them |

Minimum Arm64 test pass before each release:
- [ ] Install from the Arm64 `Setup.exe`. The app runs natively (Task Manager > Details > "Architecture" column shows ARM64).
- [ ] Update from the previous Arm64 version on the Arm64 channel.
- [ ] Tray icon, global hotkeys, toasts, start at logon.
- [ ] Every feature that uses a native DLL either works or is hidden with a message.
- [ ] Start-up timing against the x64 build under emulation ([[Performance and Startup Time for Desktop Apps]]).
- [ ] Installing the **x64** build on Arm shows the "native version available" banner.

## Publishing multiple architectures

### Velopack: one channel per architecture

Velopack's channel docs say that if you ship several architectures (win-x64, win-arm64), you need channel names that don't collide. Publishing with `--channel win-arm64` creates `releases.win-arm64.json`.

| Release type | x64 channel | Arm64 channel |
|---|---|---|
| Stable | `win-x64` (or the default `win` if you started without a channel) | `win-arm64` |
| Beta | `win-x64-beta` | `win-arm64-beta` |

Not run — check before use.
```powershell
# build/Publish-All.ps1: publish and pack both architectures from one version.
param([Parameter(Mandatory)][string]$Version, [string]$Channel = "")   # "" = stable, "beta" = beta
$ErrorActionPreference = "Stop"
foreach ($rid in @("win-x64", "win-arm64")) {
    $out = "publish/$rid"
    dotnet publish src/MyUtility.App -c Release -r $rid --self-contained true `
        -p:PublishReadyToRun=true -p:Version=$Version -o $out
    if ($LASTEXITCODE -ne 0) { throw "publish $rid failed" }

    $ch = if ($Channel) { "$rid-$Channel" } else { $rid }
    vpk pack --packId MyUtility --packVersion $Version --packDir $out --mainExe MyUtility.exe `
        --runtime $rid --channel $ch --outputDir "releases/$rid"
    if ($LASTEXITCODE -ne 0) { throw "vpk pack $rid failed" }
}
# Sign before packing (or let vpk sign with your signing parameters): see Code Signing and SmartScreen.
```
- `vpk pack` flag names (`--packId`, `--packVersion`, `--packDir`, `--mainExe`, `--runtime`, `--channel`) match Velopack's CLI reference as found on 2026-11-28. Check `vpk pack -h` on your version.
- If your x64 users are already on the default `win` channel, keep x64 there and add only `win-arm64`. Moving existing users between channels needs one release that sets the new channel ([[Auto-Update Options]]).
- Sign every EXE and DLL in both folders. Antivirus reputation is per file hash, so the Arm64 files start with no reputation ([[Code Signing and SmartScreen]]).

### Moving emulated users to native

Not run — check before use.
```csharp
// Shown once on start-up when an x64 build runs on an Arm64 PC.
public sealed class ArchitectureAdvisor(ISettingsStore settings, INotifier notifier)
{
    public void CheckOnce()
    {
        if (!NativeArch.IsEmulated || settings.Current.ArmBannerDismissed) return;
        notifier.ShowBanner(
            "A native Arm64 version of MyUtility is available. It starts faster and uses less battery.",
            action: ("Download", "https://example.com/download?arch=arm64"),
            onDismiss: () => settings.Update(s => s with { ArmBannerDismissed = true }));
    }
}
```
- The safe default is a download link to the Arm64 installer, which installs over the same `packId`. Switching an existing install to another architecture's channel in place (`UpdateOptions.ExplicitChannel = "win-arm64"`) may work, but it is **unverified**. Test it before relying on it.
- Settings and data in `%LOCALAPPDATA%` are shared, because the folder doesn't depend on architecture.

### MSIX and the Microsoft Store
- Build one `.msix` per architecture and combine them into an `.msixbundle` (or upload an `.msixupload`). The Store serves the right one.
- A WinUI 3 app's Windows App Runtime dependency is per architecture as well. Self-contained Windows App SDK avoids that dependency ([[Packaging and Installers]]).
- Don't ship an x64-only package if you have native Arm64 binaries. Store users on Arm get the emulated one.

### winget
- One manifest version with two installers, one per `Architecture` (`x64` and `arm64`), each with its own URL and SHA-256. winget picks the native one, and falls back to x64 on Arm if no `arm64` entry exists.
- Updating the manifest means updating **both** hashes. A stale hash fails validation ([[Packaging and Installers]]).

Not run — check before use.
```yaml
# manifests/m/MyCompany/MyUtility/1.6.0/MyCompany.MyUtility.installer.yaml (fragment)
PackageIdentifier: MyCompany.MyUtility
PackageVersion: 1.6.0
InstallerType: exe
Scope: user
InstallerSwitches:
  Silent: "--silent"
Installers:
  - Architecture: x64
    InstallerUrl: https://github.com/MyCompany/MyUtility/releases/download/v1.6.0/MyUtility-win-x64-Setup.exe
    InstallerSha256: REPLACE_WITH_SHA256_X64
  - Architecture: arm64
    InstallerUrl: https://github.com/MyCompany/MyUtility/releases/download/v1.6.0/MyUtility-win-arm64-Setup.exe
    InstallerSha256: REPLACE_WITH_SHA256_ARM64
ManifestType: installer
ManifestVersion: 1.10.0
```
- The manifest schema version (`1.10.0`) and Velopack's silent switch are **unverified**. Copy them from your last accepted winget PR.

### Download page
- Browsers' user-agent strings on Windows on Arm don't reliably say "Arm" (**unverified** per browser).
- In Chromium-based browsers, `navigator.userAgentData.getHighEntropyValues(["architecture", "bitness"])` returns `architecture: "arm"` on Arm PCs. Use it to pre-select the download, and always show both buttons ("Windows x64" and "Windows Arm64").

Not run — check before use.
```typescript
// Download page: pick the default button. Falls back to x64 when the API isn't available (Firefox, Safari).
async function detectWindowsArch(): Promise<"arm64" | "x64"> {
  const uaData = (navigator as any).userAgentData;
  if (uaData?.getHighEntropyValues) {
    const v = await uaData.getHighEntropyValues(["architecture", "bitness"]);
    if (v.platform === "Windows" && v.architecture === "arm") return "arm64";
  }
  return "x64";
}
```

### CI
Use a matrix with `windows-latest` for x64 and `windows-11-arm` for Arm64, so the Arm64 tests and smoke test run on real Arm64. You can also cross-publish `win-arm64` on an x64 runner, but then the Arm64 build is never executed in CI. The full workflow is in [[Desktop Testing Crash Reporting and CI]].

## Decision guide

| If… | Then… |
|---|---|
| Pure managed .NET app (WPF, WinUI 3) | Ship native Arm64. It's nearly free |
| App depends on an x64-only SDK for one feature | Ship native Arm64 and disable that feature, or move it to an x64 helper process over IPC |
| App's main feature needs an x64-only SDK (e.g. NVAPI GPU telemetry or colour control) | Ship x64 only, say "not supported on Arm PCs" on the store page, and detect Arm to explain inside the app |
| You ship a kernel driver | Native Arm64 driver signed for Arm64, plus an Arm64 installer. Or avoid drivers |
| Shell extension | Arm64 or Arm64X DLL for Explorer |
| C++ helper that must load x64 plugins | Arm64EC |
| No Arm hardware | GitHub Arm runner for automated checks plus a Parallels VM for UI checks. Buy a used device once sales justify it |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| `BadImageFormatException` / `DllNotFoundException` only on Arm | x64 native DLL in the Arm64 build | Per-RID native items in the csproj. Check with `dumpbin` |
| App runs but feels slow on Snapdragon | x64 build under emulation | Ship and promote the Arm64 build |
| Feature silently missing on Arm | Vendor SDK not present (no NVIDIA/AMD GPU) | Detect the vendor and show why the feature is unavailable |
| Shell menu entry missing on Arm | x64 shell extension DLL | Build Arm64 or Arm64X |
| Hotkey hook works on x64 but not Arm | In-context hook DLL injected into native processes | Use `WH_KEYBOARD_LL` or `RegisterHotKey` ([[Tray Startup Single Instance and Hotkeys]]) |
| Arm64 users get x64 updates | Same channel for both architectures | Per-RID channels |
| winget installs x64 on Arm | No `arm64` installer entry | Add the entry with its own hash |
| Cross-compiled AOT build fails on x64 PC | Missing Arm64 build tools | Visual Studio Installer: add the MSVC Arm64 build tools |
| Driver install fails on Arm | x64 driver or x64 setup installing a driver | Native Arm64 driver and installer |

## Checklist
- [ ] `RuntimeIdentifiers` includes `win-arm64`. Publish script builds both.
- [ ] Every native DLL exists for both architectures, or the feature degrades with a message.
- [ ] `Arch` logged and included in the diagnostics bundle.
- [ ] Arm64 test pass done (installer, update, tray, hotkeys, native features).
- [ ] Velopack per-architecture channels. Feeds checked after upload.
- [ ] Both architectures signed. Both hashes in winget.
- [ ] MSIX bundle (if using the Store) includes Arm64.
- [ ] Download page shows both buttons and pre-selects by architecture.
- [ ] Store page and docs say clearly which features need NVIDIA/AMD/Intel GPUs.

## Worked example
**Goal:** make a hardware-monitor tray app (GPU temperature, clocks and load in the tray and a small overlay) behave honestly on a Snapdragon X laptop. The app reads GPU stats through NVIDIA (NVAPI) and AMD (ADL) libraries that don't exist for Arm64 there, so the native Arm64 build must pick a backend at run time and explain what isn't available.

**Step 1 — pick the backend by what actually loads,** not by guessing from the CPU. A native Arm64 process can't load an x64 `nvapi64.dll`, and an emulated x64 process on an Arm PC won't find NVIDIA hardware anyway.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public enum GpuStatsBackend { Nvapi, Adl, PerfCounters, None }

public static class GpuStatsBackendSelector
{
    public static (GpuStatsBackend Backend, string? Note) Select()
    {
        if (TryLoad("nvapi64.dll")) return (GpuStatsBackend.Nvapi, null);
        if (TryLoad("atiadlxx.dll")) return (GpuStatsBackend.Adl, null);

        // Fallback: Windows "GPU Engine" performance counters work with any WDDM driver but give load,
        // not temperature or clocks (what Qualcomm Adreno drivers expose beyond that is unverified).
        if (PerfCounterProbe.Works()) return (GpuStatsBackend.PerfCounters,
            "Your graphics driver doesn't report temperature or clocks, so only GPU load is shown.");

        return (GpuStatsBackend.None, "GPU stats aren't available on this graphics driver.");
    }

    static bool TryLoad(string name)
    {
        if (!NativeLibrary.TryLoad(name, out var h)) return false;
        NativeLibrary.Free(h);
        return true;
    }
}
```
(`PerfCounterProbe` opens the `GPU Engine` counter category and checks it returns at least one instance with a utilisation value. `atiadlxx.dll` is the 64-bit ADL library name from AMD's SDK as commonly used; confirm against the SDK you ship with.)

**Step 2 — log the decision once** with architecture and emulation state (`Arch` = `arm64` or `x64-emulated`, see [[Logging and Telemetry for Desktop Apps]]), so support can see why a user's overlay shows load but no temperature.

**Step 3 — make the UI honest.** With `None`, the GPU section shows "Not supported on this graphics driver" and a link to the FAQ; alert thresholds stay editable so a later driver update can enable them. Don't hide the app's other features (CPU and RAM stats, hotkeys, per-game overlay rules) that do work.

**Step 4 — ship both architectures** with `build/Publish-All.ps1` above, separate channels `win-x64` and `win-arm64`, one winget installer entry each, and the `ArchitectureAdvisor` banner for x64 users running emulated.

**Step 5 — test without owning the hardware:** run the Arm64 build's unit tests on a `windows-11-arm` GitHub runner, and borrow or rent one real Arm laptop per release for the hands-on pass (tray, hotkey, overlay, backend message). Note the backend each device reports in the release issue.

**Notes / markdown app variant:** usually no native blockers: pure .NET, WebView2 preview, DPAPI and Windows Hello all work on Arm64. Check that every native NuGet dependency (SQLite builds, spell-check or search libraries, Argon2 if notes are encrypted) ships a `win-arm64` asset, or use a managed implementation.

## Worked example 2: an Electron markdown notes app with a native spell-check module

**Goal:** ship a native Arm64 build of an Electron notes app whose only native piece is a spell-check Node addon.

1. **Find every native module.** `npx electron-builder install-app-deps` (or `npm ls --all`) and look for packages with a `binding.gyp` or `prebuilds/` folder. Here: the spell-checker and `better-sqlite3`.
2. **Check prebuilt Arm64 binaries.** If `prebuilds/win32-arm64/` is missing, the module will be compiled on install, which needs Python and the MSVC Arm64 tools on the build machine. Prefer replacing modules that need this (Electron's built-in spell-checker via `session.setSpellCheckerLanguages` removes the addon entirely).
3. **Build on a real Arm64 runner** (`windows-11-arm`) so `@electron/rebuild` compiles for the host and the smoke test runs natively. Cross-building from x64 works, but the result is never executed in CI.
4. **Ship two installers** with the per-architecture `artifactName` above, and two entries in `latest.yml` for electron-updater (it picks by architecture; **unverified** for every electron-updater version, so test an Arm64 → Arm64 update).
5. **Verify on device:** Task Manager shows ARM64 for the main and renderer processes, spell-check underlines words, and the database opens.

Result: the only Arm-specific code is the build configuration. The app code stays the same, which is the usual outcome for web-tech stacks once native modules are handled.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Native build | Every user-facing exe and every native DLL ships as Arm64 (or Arm64X/Arm64EC by design); Task Manager shows ARM64 for all app processes |
| Honest degradation | Any feature that can't work on Arm is either hidden with a one-line reason or replaced; nothing fails silently |
| Updates | Arm64 installs only ever receive Arm64 packages (separate Velopack channel, separate `latest.json`/`latest.yml` entries, separate winget installer) |
| Speed | Native Arm64 median start-up is measured and recorded per release, and is no worse than the x64 build under emulation |
| Diagnostics | Logs and crash reports carry `arch` (`arm64`, `x64`, `x64-emulated`) and the GPU vendor |
| Distribution | Download page pre-selects the right build and always offers both; Store package is a bundle with Arm64 |
| Testing | Automated tests run on a real Arm64 runner, plus one hands-on pass on a real device each release |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Using `Environment.Is64BitOperatingSystem` or `RuntimeInformation.OSArchitecture` alone to detect Arm | Use `IsWow64Process2`'s native machine; x64-on-Arm64 is not WOW64 |
| Saying "x64 apps can't run on Windows on Arm" | Prism emulates x64 and x86 user-mode code; only drivers, injected DLLs and in-process plugins of the wrong architecture fail |
| Shipping AnyCPU and assuming .NET "just picks Arm64" | Framework-dependent AnyCPU depends on which runtime is installed; publish self-contained per RID |
| Forgetting native NuGet assets | Inspect the publish folder for `runtimes/win-arm64/native/*` or the copied DLLs; fail CI if a required one is missing |
| One update feed for both architectures | Separate channels/feeds per architecture |
| Telling users to install an NVIDIA/AMD tool on a Snapdragon PC | Detect the GPU vendor and explain what isn't available |
| Building Electron Arm64 on x64 and never running it | Build or at least smoke-test on a `windows-11-arm` runner |
| Recommending WinRing0 or a custom kernel driver for sensors | Not on Arm (or anywhere): use user-mode APIs and vendor SDKs where they exist |

 It runs, but slower, and any feature with native parts may be broken in ways you never see.
- **Detecting Arm with `Environment.Is64BitProcess`.** It says nothing about the OS. Use `IsWow64Process2`.
- **Assuming a Snapdragon PC has NVIDIA or AMD drivers.** Gaming utility features built on vendor SDKs must detect and explain.
- **One update channel for both architectures.** Arm64 installs "update" to x64 builds.
- **Forgetting reputation.** Arm64 files are new hashes for SmartScreen and antivirus, even with the same certificate.
- **Testing only in CI.** Runners have no GPU and no interactive session. Do one hands-on pass per release.
- **Benchmarking emulated x64 on its first run.** Prism's first run includes translation; compare medians of later runs, and also report the first run, which users see after each update.
- **Electron native modules compiled on the wrong host.** A module built on x64 for x64 slips into the Arm64 package; check `dumpbin /headers` on every `.node` file.
- **Arm64 Electron/Tauri installers with x64 helper exes.** Sidecar binaries (ffmpeg, a CLI helper) need Arm64 builds too, or they run emulated and slow.

## FAQ
**Is an Arm64 build worth it for a .NET app?** Usually yes: it's one more `dotnet publish -r win-arm64`, and native builds start faster and use less battery than emulated x64.

**Will my x64 build run on Snapdragon?** Most user-mode x64 code runs under Prism emulation. Kernel drivers, injected DLLs and vendor SDKs without Arm64 builds don't.

**How do I detect that I'm being emulated?** `IsWow64Process2` gives the native machine; compare it with `RuntimeInformation.ProcessArchitecture`. `Environment.Is64BitProcess` tells you nothing about the OS.

**Can I test without Arm hardware?** Partly: GitHub's Windows Arm runners for builds and unit tests, and a VM image where available (**unverified** availability and pricing). Do at least one hands-on pass on a real device per release.

**Do I need separate update channels?** Yes, otherwise Arm64 installs update to x64 builds. Use `win-x64` and `win-arm64` channels.

**What about the Microsoft Store?** Upload an `.msixbundle` (or separate packages) containing both architectures, or EXE/MSI installers per architecture. See [[Packaging and Installers]].

**Do Arm64 files need separate signing?** The same certificate, but every file is a new hash, so SmartScreen and antivirus reputation start from zero for them. See [[Code Signing and SmartScreen]] and [[Antivirus False Positives]].

**Does WinRing0 or a kernel driver work on Arm?** No: drivers must be native Arm64, and WinRing0 is blocklisted anyway.

**Should Tauri or Electron apps ship Arm64?** Yes when users run them daily. Tauri's Rust core and WebView2 are native on Arm64, so the gain is real; Electron gains too, but every native Node module must be rebuilt.

**Can one installer pick the architecture itself?** Yes (an x64 bootstrapper that downloads the right payload, or a combined NSIS installer), but per-architecture installers are simpler to sign, hash and list on winget.

**Is .NET 11 better on Arm64 than .NET 10?** Each .NET release has included Arm64 code-generation work; measure your app. Stay on .NET 10 LTS unless you need an .NET 11 feature and accept its shorter (two-year STS) support.

## Unverified / changes fast
- Tauri updater platform key name for Windows Arm64 in `latest.json`, and electron-updater's per-architecture selection on Windows.
- Per-app energy reporting through SRUM on Arm devices.
- Prism's AVX/AVX2 support for x64 apps rolled out in late 2025 on 24H2 and 25H2; sources disagree on the exact update (KB5066835 in October 2025 vs the KB5070311 preview in November 2025). 32-bit x86 apps are excluded (search results, 2026-11-28).
- NVIDIA has published an Arm "RTX Spark" porting guide, so NVIDIA-GPU Arm PCs may appear. Whether NVAPI or vendor colour APIs exist for Arm64 is **unverified**.
- GitHub Arm runner pricing for private repositories, Azure Windows 11 Arm images, the .NET x64-runtime folder on Arm64, and `RuntimeInformation.OSArchitecture` behaviour under emulation are **unverified**.
- In-place channel switching from x64 to Arm64 in Velopack is **unverified**.
- winget manifest schema version and native Arm64 asset availability in SQLitePCLRaw and other packages change often. Check each release.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — hardware utilities that had to add Arm64 builds or drop features on Snapdragon.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and others ship native Arm64; their build matrices are worth copying.
- [[Native Interop - P-Invoke, C++ and Native AOT]] — loading native libraries per architecture.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] and [[Errors and Fixes - Git, CI and Windows Packaging]] — Build Kit pipeline and fixes for a two-architecture release.
- [[Official Documentation Directory]] — Windows on Arm and .NET RID docs.
- Windows on Arm developer docs: https://learn.microsoft.com/en-us/windows/arm/overview
- `IsWow64Process2`: https://learn.microsoft.com/en-us/windows/win32/api/wow64apiset/nf-wow64apiset-iswow64process2
- .NET RID catalog: https://learn.microsoft.com/en-us/dotnet/core/rid-catalog

## Sources
- https://learn.microsoft.com/en-us/windows/arm/apps-on-arm-x86-emulation — Prism in 24H2, x86/x64 emulation (search result 2026-11-28)
- https://www.windowscentral.com/microsoft/windows-11/your-windows-11-on-arm-pc-can-now-run-even-more-x86-apps-and-games-thanks-to-microsofts-latest-prism-emulation-update and https://www.neowin.net/amp/prism-update-unlocks-avx-avx2-support-for-windows-on-arm/ — AVX/AVX2 and other instructions added to Prism for x64 apps (search results 2026-11-28)
- https://learn.microsoft.com/en-us/windows/arm/faq — drivers must be native Arm64; x64 setup can't install Arm64 drivers (search result 2026-11-28)
- https://learn.microsoft.com/windows/arm/apps-on-arm-troubleshooting-x86 — kernel, UMDF and print drivers must match the OS architecture (search result 2026-11-28)
- https://learn.microsoft.com/en-us/windows/arm/arm64ec — Arm64EC (search result 2026-11-28)
- https://docs.velopack.io/packaging/channels and https://docs.velopack.io/reference/cli/content/vpk-windows — per-architecture channels, `--runtime`, `--channel` (search results 2026-11-28)
- https://learn.microsoft.com/en-us/windows/win32/api/wow64apiset/nf-wow64apiset-iswow64process2 — `IsWow64Process2` (general knowledge; not re-fetched)

- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-2-0 — Windows App SDK 2.0 stable 2026-04-29, Windows ML refactor (search result 2026-12-01)
- https://v2.tauri.app/release/ — Tauri 2.12.x current in 2026-11 (search result 2026-12-01)

## Related
- [[Performance and Startup Time for Desktop Apps]] — the start-up measurement method
- [[Cross-Platform Desktop Frameworks Compared]] — Tauri, Electron and Avalonia trade-offs
- [[Desktop Starter Template]] — RIDs and publish commands
- [[Desktop Testing Crash Reporting and CI]] — `windows-11-arm` runner and matrix builds
- [[Packaging and Installers]] · [[Auto-Update Options]] · [[Code Signing and SmartScreen]]
- [[Native Interop - P-Invoke, C++ and Native AOT]] · [[C++ for Apps - CMake, vcpkg and When to Use It]]
- [[GPU Vendor Wrapper Design]] · [[GPU Telemetry - Temps, Clocks and Power]] — vendor GPU features on non-NVIDIA/AMD GPUs
- [[Windows Shell Extensions and Context Menus Build Guide]]
- [[Desktop App Engineering MOC]]
