---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, stack-choice]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Which stack to build a Windows-first paid utility in (WPF + WPF-UI, WinUI 3, Avalonia, Tauri, Electron, C++, Python, Flutter) as of 2026-11, with versions, size/RAM trade-offs, publish options and a pick per app type."
use-when: ["choosing a UI stack for a new Windows utility or tray app", "deciding between WPF and WinUI 3", "deciding whether a security-critical core (authenticator, file encryptor) should be Rust or .NET", "checking which .NET / Windows App SDK version to target", "measuring size, idle RAM and cold start of a build"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, tauri, electron, cpp, python, flutter]
level: intermediate
verified: 2026-11-27
---

# Windows Desktop Stack Picks

How to pick a stack for a small Windows utility you plan to sell: tray tools (clipboard history, focus timer), gaming tools, security apps such as a file encryptor, productivity apps. The general framework trade-offs are in [[Choosing an App Stack]] and [[Web and Desktop Frameworks]], which also covers Tauri vs Electron in detail. Cross-platform frameworks get their own deep comparison in [[Cross-Platform Desktop Frameworks Compared]]. This note only looks at what matters for a **Windows-first paid utility**. The default stack this vault recommends is written up in [[Desktop Starter Template]], and [[From Zero to Shipped Walkthrough]] builds one from scratch.

> [!summary] TL;DR
> - **Default: C# on .NET 10 LTS + WPF + WPF-UI 4.3.0**, self-contained, untrimmed, ReadyToRun, shipped with Velopack. It is the best mix of low RAM, Windows 10/11 support, docs and tray/hotkey ease.
> - **Flagship "looks like Windows 11" app: WinUI 3 on Windows App SDK 2.x** (stable 2.7.0 on 2026-11-17). 1.x is out of servicing since 2026-09-24.
> - **Security-critical app (authenticator, file encryptor): Rust core** (Tauri 2 UI, or a C ABI `secure_core.dll` under WPF/WinUI). If you don't know Rust, .NET crypto in WPF/WinUI is the safer choice.
> - **In-game overlay or latency-critical tool: C++ (Win32/DirectX/ImGui)** as a separate exe, with a WPF settings/tray app beside it.
> - **Avoid** Electron for always-on tray tools (RAM), and Python onefile builds for anything you sell (antivirus flags).
> - **.NET 8 and 9 died on 2026-11-10.** .NET 11 (STS) shipped the same day; stay on .NET 10 LTS unless you need an 11-only feature.

## Use this note when
- You are starting a new Windows app and need to choose WPF, WinUI 3, Avalonia, Tauri, Electron, C++ or something else.
- You need the current support status of .NET, Windows App SDK, WPF Fluent, WPF-UI, Avalonia or Tauri.
- You want to decide publish options (self-contained, ReadyToRun, trimming, AOT, single-file).
- You want to measure size, RAM, cold start and idle CPU before putting numbers on a store page.

Read instead:
- macOS/Linux are first-class targets → [[Cross-Platform Desktop Frameworks Compared]].
- You've already picked .NET + WPF and want the repo layout and build files → [[Desktop Starter Template]].
- You want the whole build, step by step → [[From Zero to Shipped Walkthrough]].
- Mobile or web frameworks → [[Mobile Frameworks]] and [[Web and Desktop Frameworks]].
- Language choice in general → [[Language Picker for App Makers]].

## Where the platforms are (late 2026, checked against official pages)

| Platform | Status (checked 2026-11) | What it means for you |
|---|---|---|
| **.NET 10** | LTS. Released 2025-11-11, latest patch 10.0.15 (2026-11-10), supported until **2028-11-14** | **The only sensible baseline.** Target `net10.0-windows…` |
| **.NET 11** | STS. Released 2026-11-10 (11.0.0), supported until 2028-11-14 | Optional. STS releases now get 24 months of support (changed 2025-09-16, starting with .NET 9), LTS releases get 3 years. Both 10 and 11 end on the same day, so 11 buys features, not support time |
| **.NET 8 and .NET 9** | **Both went out of support on 2026-11-10** (final patches 8.0.34 and 9.0.23) | Move existing apps to 10 before your next release |
| **Windows App SDK** | Stable **2.7.0** (2026-11-17). The 2.0 line started 2026-04-29 (2.0.1 GA) and is serviced until 2027-04-29. 1.8 left maintenance on 2026-09-24, and 1.7 and older are out of support | New WinUI 3 projects start on 2.x. 2.0 moved to Semantic Versioning: 2.x minors are servicing/feature updates on the same package family, and the next side-by-side major will be **3.0**. Plan one SDK bump every 6 months |
| **Windows App SDK 2.0 additions** | XAML conditionals, modern storage pickers, popup/anchoring APIs, package deployment/validation APIs, refactored Windows ML, more Windows AI APIs, `ApplicationData` for unpackaged apps, `TitleBar` custom drag regions | Unpackaged apps get fewer "packaged only" surprises than on 1.x |
| **WinUI 3 OS floor** | The SDK is still backward compatible to Windows 10 1809, but Microsoft only supports it on Windows versions that are themselves still supported | In practice: Windows 11, plus Windows 10 22H2 only if you must. Windows 10 mainstream support ended 2025-10-14; the consumer ESU year ran to about 2026-10-13 (**unverified**) |
| **WPF Fluent theme** | `Application.ThemeMode` / `Window.ThemeMode` (`Light`, `Dark`, `System`, `None`) arrived in .NET 9. In the .NET 10 API docs it is **still `[Experimental("WPF0001")]`**, and the .NET 10 what's-new page says Fluent support is still in progress | Usable, but suppress `WPF0001` and expect changes. WPF-UI is the more complete option today. Status in .NET 11 **unverified** |
| **WPF-UI** (lepoco) | **4.3.0** on NuGet (2026-05-04), plus `WPF-UI.Tray` 4.3.0. Versions 4.0.3, 4.1.0 and 4.2.0 are marked deprecated on NuGet for critical bugs | `FluentWindow`, `TitleBar`, Mica, navigation, tray icon. Never pin below 4.2.1 |
| **CommunityToolkit.Mvvm** | 8.4.2 (2026-03-25) | Source-generated partial properties work on C# 14 / .NET 10 |
| **Avalonia 12** | Stable since 2026-04-07, targets `net10.0` and SkiaSharp 3.0, patches on 12.1.x. The "Accelerate" brand is retired/being reworked, the WebView is open source, and Dev Tools are still paid | Choose it only if macOS or Linux is a real goal. Details in [[Cross-Platform Desktop Frameworks Compared]] |
| **Tauri 2** | Stable since 2024-10; `tauri` crate 2.12.7 and `@tauri-apps/cli` 2.12.6 (both 2026-11-18). Official plugins for tray, updater, single instance, autostart, global shortcuts, deep links, store, window state and log | See [[Tray Startup Single Instance and Hotkeys]] |
| **Electron** | Stable **45.5.0** (2026-11-24, Chromium 156, Node 24.22). Supported stable lines on the releases page: 43, 44, 45. A new major roughly every 8 weeks | electron-builder v27 renamed the Windows signing config to `win.sign` (**unverified** whether a newer major changed it again). See [[Code Signing and SmartScreen]] |
| **Qt 6.12 LTS** | Released 2026-09-30, 6.12.1 on 2026-11-24 | C++ or Python (PySide6) with a long support window. See the cross-platform note |
| **.NET MAUI** | MAUI 11 (2026-11-10) and MAUI 10 (10.0.130) supported | On Windows it runs on WinUI 3. Only worth it if you also ship MAUI mobile |
| **Flutter** | 3.50 is the newest stable on the release-notes page (checked 2026-11) | Only if you already ship Flutter mobile |
| **Visual Studio 2026** | The IDE Microsoft's docs now assume | Community edition is free for individuals (licence terms not re-checked here) |

## Comparison table

Sizes and RAM are **rough, unverified ranges** for a small "hello world plus a few screens" utility. Measure your own build (see [[#How to measure size and RAM yourself]]) before you put numbers on a store page.

| Stack | Ships as | Installer/binary size | Idle RAM | Native Windows look | Learning curve | Best for |
|---|---|---|---|---|---|---|
| **C# + WinUI 3 (Windows App SDK 2.x)** | Self-contained folder, or framework-dependent plus the Windows App SDK runtime | Medium (tens of MB self-contained) | Medium | 5/5. Real Fluent controls, Mica, NavigationView, SettingsCard | Medium-high: XAML, packaged vs unpackaged quirks | A flagship Windows-only app that should feel like Windows 11 |
| **C# + WPF + WPF-UI / built-in Fluent theme** | Self-contained folder (no runtime install) or framework-dependent (.NET Desktop Runtime needed) | Small framework-dependent, larger self-contained | Low-medium | 4/5. Very close to Fluent, Mica through WPF-UI | Medium. Huge amount of docs and answers | Utilities, tray apps, tools that must also run on Windows 10 |
| **C# + Avalonia 12** | Self-contained folder | Medium | Medium | 3/5. Fluent theme, but not native controls | Medium (WPF-like XAML) | You want Linux/macOS later with one codebase |
| **C# + WinForms (.NET 10)** | Self-contained or framework-dependent | Small-medium | Low | 2/5. Classic Win32 look; dark mode support was experimental in .NET 9 (**unverified** status in 10) | Low | Internal tools, quick admin panels. Not for screenshots that sell |
| **Rust + Tauri 2** | Single exe plus WebView2 (preinstalled on Windows 11, bootstrapped on 10) | Small (a few MB) | Low-medium, but WebView2 adds processes | 2/5. A web UI you style yourself | Medium-high (Rust plus web) | Small, secure, web-styled apps. A Rust core for a security app |
| **Electron** | Folder with bundled Chromium + Node | Large (about 100 MB or more) | High | 2/5. Web UI | Low if you know web | Rich UI, fastest for web developers. Avoid for always-on tray tools |
| **C++ Win32 / Dear ImGui** | Single exe, optional VC++ runtime | Tiny (KB to a few MB) | Very low | Win32 looks dated. ImGui looks like a dev tool | High | Overlays, FPS/benchmark tools, anything latency-sensitive |
| **C++ Qt 6.12 (Widgets or QML)** | Folder with Qt DLLs (`windeployqt`) | Medium (20–60 MB, **unverified**) | Low-medium | 3/5. Windows 11 style exists in Qt 6, not full Fluent | High | Cross-platform C++ apps, hardware/vendor tools |
| **Python + PySide6 / CustomTkinter** (PyInstaller/Nuitka) | Folder with an embedded interpreter | Medium-large | Medium | PySide6: 3/5 (Qt styles). CTk: 2/5 | Low | Prototypes and internal tools. **Worst for antivirus false positives** |
| **Flutter desktop** | Folder with the engine DLL | Medium | Medium | 2/5 (a community Fluent package exists, quality unverified) | Medium (Dart) | You already ship Flutter mobile |

### Deployment and runtime notes per stack

| Stack | Runtime dependency | Per-user install possible? | Admin needed? | Gotcha |
|---|---|---|---|---|
| WPF self-contained | None | Yes (Velopack, `%LocalAppData%`) | No | Larger download. Velopack delta updates cancel most of that out |
| WPF framework-dependent | .NET 10 Desktop Runtime | Yes. Velopack can bootstrap the runtime with `--framework net10.0-x64-desktop` (the docs show this format, e.g. `net8.0-x64-desktop`) | Runtime install may prompt | A user without the runtime gets an error unless you bootstrap it |
| WinUI 3 unpackaged | Windows App SDK runtime, or self-contained (`WindowsAppSDKSelfContained=true`) | Yes | No if self-contained | Notifications depend on the Singleton package even when self-contained. See [[Notifications Settings Logging and System Integration]] |
| WinUI 3 packaged (MSIX) | Pulled in by the package dependency | Per-user by design | No | AppData virtualisation, and it must be signed |
| Tauri 2 | WebView2 Evergreen | Yes (NSIS per-user) | No | The WebView2 bootstrapper needs internet unless you embed the offline installer (Tauri's `bundle.windows.webviewInstallMode` with `embedBootstrapper` / `offlineInstaller` / `fixedRuntime`; names **unverified** for 2.12) |
| Electron | None | Yes | No | Big updates unless you use differential NSIS |
| C++ Win32 | VC++ Redistributable unless statically linked (`/MT`) | Yes | No | Static CRT avoids the redist but each DLL carries its own CRT |
| Qt | Qt DLLs beside the exe | Yes | No | LGPL: link dynamically and let users swap Qt DLLs, or buy a commercial licence |

## Decision guide

| If… | Then pick | Because |
|---|---|---|
| It lives in the tray all day and must use little RAM | **WPF + WPF-UI** | Tens of MB idle, mature tray/hotkey libraries, Windows 10 + 11 |
| Screenshots must scream Windows 11 and Windows 10 is optional | **WinUI 3 (Windows App SDK 2.x)** | Real Fluent controls, Mica, `TitleBar`, `SettingsCard` |
| It draws over a game or must react in under a frame | **C++ overlay exe + WPF settings app** | No managed runtime, no GC pauses, no injection |
| The core is security-critical (encrypted store, crypto) and you know Rust | **Rust core + Tauri 2**, or Rust `cdylib` under WPF/WinUI | Memory safety, small attack surface, no Node in the trust base |
| Same, but you don't know Rust | **WPF/WinUI with .NET crypto** (`AesGcm`, Argon2id via a vetted library, DPAPI) | Learning crypto and Rust at once is the bigger risk |
| macOS/Linux is a real goal and you want XAML/C# | **Avalonia 12** | Same MVVM code, Skia-rendered, mature desktop story |
| macOS/Linux is a real goal and web UI is fine | **Tauri 2** | Small bundles, official plugins for tray/updater/single instance |
| You are a web developer shipping a rich editor UI | **Electron** (or Tauri if size matters) | Fastest path; accept the RAM |
| It's an internal script that grew a window | **Python + PySide6**, then port before selling | Fast to write, painful to ship ([[Automation Scripts and When to Graduate]]) |
| You already ship a Flutter or MAUI mobile app | **Flutter desktop / MAUI** | Code sharing beats native polish here |

## Decision flowchart

```mermaid
flowchart TD
    A[New Windows utility] --> B{Must run on macOS or Linux too?}
    B -- Yes --> C{Native-feeling UI matters?}
    C -- Yes --> AV[Avalonia 12]
    C -- No, web UI fine --> T[Tauri 2]
    B -- No --> D{Runs inside or over a game,<br/>needs very low latency or RAM?}
    D -- Yes --> CPP[C++ Win32 / ImGui overlay<br/>+ WPF settings app]
    D -- No --> E{Security-critical core<br/>such as an encrypted store?}
    E -- Yes --> F{Comfortable with Rust?}
    F -- Yes --> T2[Rust core + Tauri 2 UI<br/>or Rust core + WinUI/WPF via C ABI]
    F -- No --> W3a[WinUI 3 or WPF<br/>with .NET crypto]
    E -- No --> G{Lives in the tray all day?}
    G -- Yes --> WPF[WPF + WPF-UI]
    G -- No --> H{Screenshots must scream Windows 11?}
    H -- Yes --> WINUI[WinUI 3 / Windows App SDK 2.x]
    H -- No --> WPF
```

## Stack notes

### C# / .NET (recommended default for these app types)
- **WinUI 3**
  - The best native look. You get `MicaBackdrop`, a title bar that extends into content, `AppInstance` for single instance, `AppNotificationManager` for toasts, and the Community Toolkit's `SettingsCard`/`SettingsExpander`.
  - Downsides: the packaged vs unpackaged choice changes how resources, notifications and file paths behave. Trimming has known problems: Microsoft's own single-instance doc says to set `PublishTrimmed=false` if Release builds crash.
  - Localisation in unpackaged apps needs a manually built `resources.pri`. See [[Localisation for Desktop Apps]].
  - Windows App SDK 2.x adds `ApplicationData` for unpackaged apps and custom drag regions on `TitleBar`, which removes two classic unpackaged workarounds (check the 2.x release notes before relying on either).
- **WPF**
  - Mature and simple to deploy. There are three ways to get the modern look:
    1. The built-in Fluent theme (`Application.ThemeMode`), since .NET 9. It is still experimental (`WPF0001`) in .NET 10.
    2. **WPF-UI** (lepoco/wpfui, MIT, NuGet `WPF-UI` 4.3.0). It gives you `FluentWindow` (`WindowBackdropType` = `None`/`Auto`/`Mica`/`Acrylic`/`Tabbed`), `TitleBar` with Snap Layouts, `NavigationView` with a DI-friendly `INavigationService`, Snackbar, Dialog, and Fluent System Icons. The `WPF-UI.Tray` package adds a tray `NotifyIcon`.
    3. **ModernWpf**: older, and its maintenance status is unverified. Prefer WPF-UI for new work.
  - WPF has no built-in toasts, but it can call the Windows App SDK `AppNotificationManager` (Microsoft's WPF guide covers this).
  - WPF can host WinUI-style controls only through XAML Islands, which is fiddly; don't plan on mixing them.
- **WinForms**: still supported on .NET 10 and fine for internal tools, but it won't sell on looks.
- **Avalonia**: choose it only when cross-platform is a real goal. It uses the same MVVM toolkit ([[MVVM and Dependency Injection]]), so most view-model code carries over.
- **Target .NET 10 LTS.** Moving to .NET 11 is optional and buys you nothing for a utility unless you need a specific feature. If you do move, plan to jump to .NET 12 LTS within its support window (.NET 11 support ends 2028-11-14).

### Rust + Tauri 2
- A good fit for a **security-critical core** (authenticator, file encryptor):
  - Memory-safe crypto in Rust and a small binary.
  - A capability-based permission model: every plugin command must be granted in `src-tauri/capabilities/*.json`. For example, `global-shortcut:allow-register` is not enabled by default.
- The UI is web tech, so you hand-build the Fluent look ([[Modern Windows Look and Fluent Design]]). Tauri supports `windowEffects` (`mica`, `tabbed`, `acrylic`), which need a transparent window.
- The single-instance plugin must be registered first. Deep links on Windows start a new process unless you enable the single-instance `deep-link` feature.
- WebView2 memory counts against you: add `msedgewebview2.exe` children when you compare RAM.
- More in [[Rust for App Developers]] and [[Cross-Platform Desktop Frameworks Compared]].

### Electron
- Fine for productivity apps with rich UI. Use **electron-builder v27** or Electron Forge.
- Turn on Electron Fuses and context isolation.
- `backgroundMaterial: 'mica'` gives you Mica on Windows 11 22H2 and later.
- Never use it for a gaming overlay or an always-running tray tool, because of the RAM cost.
- Majors arrive about every 8 weeks and only the latest three are supported, so budget a Chromium bump every two months.

### C++ (Win32 / ImGui)
- Best for in-game style overlays and anything that must run in a few MB of RAM.
- Dear ImGui is immediate-mode: very fast to iterate, but it will never look like a consumer Windows app. Use it for tool panels, not for the UI you show on the sales page.
- A realistic split for a gaming utility: a **C++ overlay exe** (topmost layered window, no injection) plus a **WPF settings/tray app**. The two talk over a named pipe ([[IPC and Background Workers]]). Anti-cheat rules are in [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Anti-Cheat Compatibility Checklist]].
- P/Invoke and C++ interop details: [[Native Interop - P-Invoke, C++ and Native AOT]].

### Python
- **PySide6** (LGPL) for real apps, **CustomTkinter** (MIT) for quick tools.
- Packaging is where Python hurts. PyInstaller and Nuitka `--onefile` builds get flagged by antivirus a lot. See [[Antivirus False Positives]]. If you sell a Python tool, plan to port the shipped product. See [[Python for Tools and Automation]].

### Flutter desktop
- Only worth it if you share code with a Flutter mobile app. Tray, hotkeys and toasts rely on community plugins of varying quality (unverified).

## Recommendation by app type

| App | Pick | Why | What would change the pick |
|---|---|---|---|
| **Tray tools** (clipboard history, focus timer, audio switcher, screenshot tool) | **WPF + WPF-UI** | Tens of MB idle, mature tray and hotkey libraries, Windows 10 + 11 | If the Windows 11 look is the selling point and Windows 10 doesn't matter, WinUI 3 |
| **Gaming utilities** (game launcher, display tool, FPS limiter UI, fan tools, overlays) | **WPF + WPF-UI** for the UI, plus a small **C++** helper only if needed | Low RAM, per-user install, easy tray and hotkeys. Low-level code stays in a separate signed helper | A true in-game overlay. Then the overlay itself is C++/DirectX and the settings app stays WPF. See [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| **Security apps** (2FA authenticator, file encryptor) | **Rust core** + **Tauri 2** UI, *or* **WinUI 3/WPF** with .NET crypto (`AesGcm`, PBKDF2/Argon2, DPAPI) | Memory safety and a small attack surface, with no Node runtime in the trust base. See [[Local Data Storage and Encryption]] and [[TOTP Authenticator Build Guide]] | If you don't know Rust, the .NET route is safer than learning crypto and Rust at the same time. If a macOS build is planned, Tauri wins |
| **Productivity tools** | **WinUI 3** for the flagship look, **WPF** if you need Windows 10 polish fast | A Fluent look sells on screenshots | If the tool needs a heavy rich-text or web editor, Tauri or WebView2 inside WPF |
| **Command palette / launcher plugins** | Whatever the host requires | PowerToys/Raycast define the stack | See [[Raycast and PowerToys Command Palette Extensions]] |

One stack across all apps beats the "best" stack per app. **C# + WPF/WinUI + Velopack** is the default template in [[Desktop Starter Template]].

## How to measure size and RAM yourself

Do this for every candidate and every release. Put the numbers in your release notes so regressions are visible.

**1. Build comparable outputs**

Not run — check before use.
```powershell
# Framework-dependent (needs the .NET 10 Desktop Runtime on the target PC)
dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained false -o out/fd

# Self-contained folder (no runtime needed)
dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained true -o out/sc

# Self-contained + ReadyToRun (faster cold start, larger files)
dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained true -p:PublishReadyToRun=true -o out/sc-r2r

# Folder size in MB
"{0:N1} MB" -f ((Get-ChildItem out/sc -Recurse | Measure-Object Length -Sum).Sum / 1MB)
```
Measure the **installer** size too (the Velopack `Setup.exe` in `Releases\`), and the size of a **delta update** between two builds. Delta size is what users download every week.

**2. Measure RAM properly**

| Metric | Where | What it means | Use it for |
|---|---|---|---|
| **Memory (active private working set)** | Task Manager, Details tab | Private pages currently in RAM. Windows trims it when you minimise | What users see and complain about |
| **Private bytes / Commit size** | Task Manager (add the column) or Process Explorer | All memory committed to your process, in RAM or not | Leak detection: it should go flat after warm-up |
| **GC heap size** | `dotnet-counters monitor -n MyUtility.App --counters System.Runtime` | The managed heap only | Telling managed leaks from native ones |
| **Total for multi-process apps** | Add up every child (WebView2, Electron renderers, `msedgewebview2.exe`) | What the app really costs | Comparing Tauri or Electron against WPF fairly |

Steps:
1. Install the tool with `dotnet tool install -g dotnet-counters`.
2. Start the app minimised to tray, wait 2 minutes, then record the numbers.
3. Open the main window, use every page, close it to tray, wait 2 minutes, and record them again.
4. Leave it running overnight. Private bytes should not climb. If they do, take a dump with `dotnet-dump collect -p <pid>` and look for event-handler leaks (see the gotchas in [[MVVM and Dependency Injection]]).
5. Cold-start time: the median of 5 launches after a reboot, using a stopwatch log line from `Main` to the first `Window.ContentRendered`.

A script that records the multi-process total, so Tauri/Electron comparisons are fair:

Not run — check before use.
```powershell
# Sum private bytes of the app and all its child processes (WebView2, renderers)
param([string]$Name = "MyUtility")
$root = Get-Process -Name $Name -ErrorAction Stop | Select-Object -First 1
$all = Get-CimInstance Win32_Process
function Get-Tree($procId) {
    $procId
    $all | Where-Object ParentProcessId -eq $procId | ForEach-Object { Get-Tree $_.ProcessId }
}
$ids = Get-Tree $root.Id
$total = ($ids | ForEach-Object { (Get-Process -Id $_ -ErrorAction SilentlyContinue).PrivateMemorySize64 } |
          Measure-Object -Sum).Sum
"{0} processes, {1:N1} MB private" -f $ids.Count, ($total / 1MB)
```

**3. Idle CPU**: a tray app should sit at 0% CPU and 0 wake-ups when nothing is happening. Use timers sparingly. Prefer OS events (`SystemEvents.PowerModeChanged`, WMI events, `RegisterPowerSettingNotification`) over polling. Deeper tooling: [[Profiling CPU and Memory]] and [[Performance and App Size]].

## Publish options: ReadyToRun, trimming and Native AOT

| Option | WPF | WinUI 3 | Tauri/Rust | Notes |
|---|---|---|---|---|
| **Self-contained** | Supported | Supported (`WindowsAppSDKSelfContained`) | Native binary already | The default here, because there is no runtime to install |
| **ReadyToRun** (`PublishReadyToRun`) | Supported | Supported | n/a | Faster start-up, bigger files. Worth it for tray apps launched at logon |
| **Trimming** (`PublishTrimmed`) | **Not supported** for WPF | Possible, with known crashes (Microsoft's single-instance doc says to turn it off if Release builds crash) | n/a | Keep it `false` unless you test every page in a Release build |
| **Native AOT** | Not supported for WPF (unverified for .NET 10) | Experimental or limited (unverified) | Rust is AOT by nature | Don't plan a product around .NET AOT for XAML UI yet. Avalonia 12 supports NativeAOT (its Android NativeAOT start-up figures are in the cross-platform note) |
| **Single-file** (`PublishSingleFile`) | Works with care (native libraries get extracted or need `IncludeNativeLibrariesForSelfExtract`) | Not recommended | n/a | Velopack is happy with a folder, and folders cause fewer antivirus flags ([[Antivirus False Positives]]) |
| **Composite R2R / tiered PGO** | Default tiered PGO is on in .NET 8+ | Same | n/a | Leave defaults; measure before tuning |

## Interop: a Rust core under a C# UI

For a security app (authenticator, file encryptor) you can keep the **crypto in Rust** and the **UI in WinUI/WPF**:
1. **Expose a C ABI from Rust**: a `cdylib` crate with `#[no_mangle] pub extern "C" fn store_open(path: *const u8, len: usize, pw: *const u8, pw_len: usize, out_handle: *mut u64) -> i32`. (On Rust edition 2024 the attribute is written `#[unsafe(no_mangle)]`.)
2. **Call it from C#** with `[LibraryImport("secure_core")]` (source-generated P/Invoke) and pass `ReadOnlySpan<byte>` buffers. Return error codes, never panic across the boundary (wrap the body in `std::panic::catch_unwind`).
3. **Generate bindings** instead of writing them by hand: csbindgen (Cysharp) generates C# `DllImport` code from Rust `extern "C"` functions, and uniffi or interoptopus are alternatives (all unverified here).
4. **Memory rules**:
   - Whoever allocates frees. Export `secure_free_buffer(ptr, len)`.
   - Zero secrets on both sides: `zeroize` in Rust, `CryptographicOperations.ZeroMemory` in C#.
5. **Ship** `secure_core.dll` next to the exe, signed with the same identity ([[Code Signing and SmartScreen]]).

A minimal sketch of both sides:

Not run — check before use.
```rust
// secure_core/src/lib.rs  (Cargo.toml: [lib] crate-type = ["cdylib"])
use std::panic::catch_unwind;

pub const OK: i32 = 0;
pub const ERR_BAD_ARGS: i32 = 1;
pub const ERR_PANIC: i32 = 99;

#[unsafe(no_mangle)]
pub extern "C" fn store_open(
    path: *const u8, path_len: usize,
    pw: *const u8, pw_len: usize,
    out_handle: *mut u64,
) -> i32 {
    let result = catch_unwind(|| {
        if path.is_null() || pw.is_null() || out_handle.is_null() {
            return ERR_BAD_ARGS;
        }
        // SAFETY: caller guarantees the buffers are valid for the given lengths.
        let _path = unsafe { std::slice::from_raw_parts(path, path_len) };
        let _pw = unsafe { std::slice::from_raw_parts(pw, pw_len) };
        // ... derive key, open the encrypted store, keep it in a handle table ...
        unsafe { *out_handle = 1 };
        OK
    });
    result.unwrap_or(ERR_PANIC)
}
```

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

internal static partial class SecureCore
{
    [LibraryImport("secure_core")]
    private static unsafe partial int store_open(byte* path, nuint pathLen, byte* pw, nuint pwLen, out ulong handle);

    public static unsafe ulong Open(ReadOnlySpan<byte> pathUtf8, Span<byte> passwordUtf8)
    {
        try
        {
            fixed (byte* p = pathUtf8)
            fixed (byte* w = passwordUtf8)
            {
                int rc = store_open(p, (nuint)pathUtf8.Length, w, (nuint)passwordUtf8.Length, out ulong h);
                if (rc != 0) throw new InvalidOperationException($"store_open failed: {rc}");
                return h;
            }
        }
        finally
        {
            System.Security.Cryptography.CryptographicOperations.ZeroMemory(passwordUtf8);
        }
    }
}
```

If that is too much ceremony, use Tauri for the whole app and let Tauri commands be the boundary.

## Quick reference

| Task | Command / setting |
|---|---|
| New WPF app | `dotnet new wpf -n MyUtility.App` |
| New WinUI 3 app | Install the WinUI templates (VS workload "WinUI application development"), then `dotnet new winui -n MyApp` (**unverified** template short name; VS "Blank App, Packaged (WinUI 3 in Desktop)" always works) |
| New Avalonia app | `dotnet new install Avalonia.Templates` then `dotnet new avalonia.mvvm -n MyApp` |
| New Tauri app | `npm create tauri-app@latest` (or `cargo create-tauri-app`) |
| New Electron app | `npm init electron-app@latest my-app` (Electron Forge) |
| Target framework (WPF/WinUI) | `net10.0-windows10.0.19041.0` |
| WinUI 3 unpackaged | `<WindowsPackageType>None</WindowsPackageType>` + `<WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>` |
| Suppress WPF Fluent warning | `<NoWarn>$(NoWarn);WPF0001</NoWarn>` |
| Check outdated packages | `dotnet list package --outdated` |
| Which SDKs/runtimes are installed | `dotnet --list-sdks`, `dotnet --list-runtimes` |
| Pin SDK | `dotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature` |

## Errors and fixes

| Error / symptom | Stack | Cause | Fix |
|---|---|---|---|
| `error WPF0001: 'System.Windows.Application.ThemeMode' is for evaluation purposes only` | WPF .NET 9/10 | Experimental API | `<NoWarn>$(NoWarn);WPF0001</NoWarn>` or `#pragma warning disable WPF0001` |
| `NETSDK1100` / "To build a project targeting Windows on this operating system, set EnableWindowsTargeting" | Any `-windows` TFM on Linux CI | Building Windows TFMs off Windows | Build on `windows-latest`, or set `<EnableWindowsTargeting>true</EnableWindowsTargeting>` for restore-only jobs |
| `NETSDK1045: The current .NET SDK does not support targeting .NET 10.0` | Any | Old SDK on the machine/runner | Install the .NET 10 SDK; pin it with `global.json` + `actions/setup-dotnet` |
| "This application requires the Windows App Runtime" dialog | WinUI 3 framework-dependent unpackaged | Runtime not installed | Ship self-contained, or run the Windows App Runtime installer from your setup |
| `Class not registered (0x80040154)` at start-up | WinUI 3 unpackaged | Bootstrapper not initialised / wrong runtime version | Use the auto-initialiser (default in templates) or call `Bootstrap.Initialize` with the 2.x version; or go self-contained |
| Blank white window | Tauri / WebView2 | WebView2 runtime missing (old Windows 10, offline) | Embed the bootstrapper or the offline installer |
| `PlatformNotSupportedException` on `ProtectedData` | Core library on `net10.0` | DPAPI is Windows-only | Keep DPAPI calls in the Windows-only Platform project |

## Worked example
**Goal:** pick and lock in the stack for a focus-timer tray app, then prove the pick with numbers before writing features. The same steps work for a file-encryptor app (swap the tray budget for a security budget).

**Step 1 — write the constraints down as a decision record.** One screen, in the repo as `docs/adr/0001-ui-stack.md`, so a later AI session does not "helpfully" port the app to Electron.

| Constraint | Focus-timer tray app | File encryptor |
|---|---|---|
| Always running? | Yes, from logon | No, opened on demand (plus an Explorer "Encrypt" context-menu verb) |
| Idle RAM budget | Under 60 MB private bytes (**own target**, not a Microsoft figure) | Under 150 MB |
| OS floor | Windows 10 22H2 + 11 | Windows 11 (Windows 10 optional) |
| Native calls | `RegisterHotKey`, `SHQueryUserNotificationState`, Windows App SDK toasts | DPAPI, Windows Hello (`UserConsentVerifier`), shell context-menu registration |
| Look | Fluent-ish settings window, tray menu | Must look like Windows 11 on screenshots |
| Pick (from the decision guide) | **WPF + WPF-UI 4.3, .NET 10 LTS** | **WinUI 3 on Windows App SDK 2.x, .NET 10 LTS** (or Rust core, see [[#Interop: a Rust core under a C# UI]]) |

**Step 2 — pin the toolchain** so CI and the dev box agree.

Not run — check before use.
```json
{
  "sdk": { "version": "10.0.100", "rollForward": "latestFeature" }
}
```

**Step 3 — set the publish shape in the app project** (self-contained, ReadyToRun, untrimmed, folder output for Velopack).

Not run — check before use.
```xml
<!-- src/FocusTimer.App/FocusTimer.App.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishReadyToRun>true</PublishReadyToRun>
    <PublishTrimmed>false</PublishTrimmed>          <!-- WPF does not support trimming -->
    <PublishSingleFile>false</PublishSingleFile>    <!-- folders cause fewer AV flags -->
    <InvariantGlobalization>false</InvariantGlobalization>
    <NoWarn>$(NoWarn);WPF0001</NoWarn>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="WPF-UI" Version="4.3.0" />
    <PackageReference Include="WPF-UI.Tray" Version="4.3.0" />
    <PackageReference Include="CommunityToolkit.Mvvm" Version="8.4.2" />
  </ItemGroup>
</Project>
```

**Step 4 — add the `--perf-report` flag** from [[#Feature ideas to reuse]] so every build can print its own numbers.

Not run — check before use.
```csharp
// src/FocusTimer.App/PerfReport.cs
using System.Diagnostics;

internal static class PerfReport
{
    private static readonly Stopwatch Since = Stopwatch.StartNew(); // started from Main

    public static string Capture(string stage)
    {
        using var p = Process.GetCurrentProcess();
        p.Refresh();
        return string.Join(" | ",
            $"stage={stage}",
            $"elapsedMs={Since.ElapsedMilliseconds}",
            $"privateMB={p.PrivateMemorySize64 / 1048576.0:N1}",
            $"workingSetMB={p.WorkingSet64 / 1048576.0:N1}",
            $"gcHeapMB={GC.GetTotalMemory(false) / 1048576.0:N1}",
            $"runtime={Environment.Version}");
    }
}

// In App.OnStartup: if (e.Args.Contains("--perf-report")) log first line on ContentRendered,
// then again 120 s after the window is hidden to tray.
```

**Step 5 — measure the candidates** with the publish commands and the child-process script in [[#How to measure size and RAM yourself]]. Record a row per build in `docs/perf.md`:

| Build | Folder MB | Setup.exe MB | Delta MB | Cold start (median of 5) | Idle private MB (tray, 2 min) |
|---|---|---|---|---|---|
| WPF sc + R2R | fill in | fill in | fill in | fill in | fill in |
| WinUI 3 sc | fill in | fill in | fill in | fill in | fill in |
| Tauri 2 (sum of children) | fill in | fill in | fill in | fill in | fill in |

**Step 6 — decide and freeze.** If WPF meets the idle budget, the ADR says "WPF + WPF-UI; revisit only if a Windows App SDK feature becomes a selling point". Copy the result into the project's own notes and start from [[Desktop Starter Template]] or [[Template - WPF Tray Utility]].

## What great looks like

| Area | Acceptance bar |
|---|---|
| Choice recorded | A short ADR names the stack, the alternatives, and the deciding requirements (tray, hotkeys, overlays, size, Store, team skills) |
| Current runtime | .NET 10 LTS (supported to 2028-11) unless an .NET 11 STS feature is needed; Windows App SDK on a serviced 2.x release; Electron within the latest three majors; Tauri on the current 2.x minor |
| Measured, not assumed | Installer size, cold/warm start and idle memory measured for the chosen stack on a reference laptop ([[Performance and Startup Time for Desktop Apps]]) |
| Native feel | Fluent styling, Mica where appropriate, dark/light/high contrast, snap layouts, crisp at all DPIs; visual bar from [[Sleek Desktop App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]] |
| Distribution path | Signing, updater and packaging decided with the stack (Velopack, MSIX/Store, Tauri updater, electron-updater) and proven in a spike |
| Arm64 | Native Arm64 build planned or a documented reason why not ([[Windows on ARM64 for Desktop Apps]]) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Starting a new app on WinForms or UWP | WPF (+ WPF-UI) or WinUI 3 for .NET; UWP is in maintenance |
| Targeting .NET 8 or .NET 9 | Both left support on 2026-11-10; use .NET 10 LTS |
| Recommending WinUI 3 Native AOT and WPF Native AOT as equals | WinUI 3 supports Native AOT (since Windows App SDK 1.6); WPF does not support AOT or trimming |
| Choosing Electron for a tray utility | Size and RAM cost; WPF/WinUI 3 or Tauri |
| Assuming WinUI 3 apps must be MSIX-packaged | Unpackaged and self-contained Windows App SDK deployment are supported |
| Quoting framework sizes from old blog posts | Measure your own build; numbers change with every release |
| Ignoring the Store as a distribution channel | MSIX/Store gives warning-free installs and handles updates; worth it alongside direct downloads |

## Pitfalls

| Gotcha | Stack | Symptom | Fix |
|---|---|---|---|
| `WPF0001` build error | WPF .NET 9/10 | The build fails when you set `ThemeMode` in code | `<NoWarn>$(NoWarn);WPF0001</NoWarn>` or a `#pragma` |
| Trimmed Release build crashes | WinUI 3 / WPF | Works in Debug, crashes after publish | `PublishTrimmed=false` |
| Running on 1.x Windows App SDK | WinUI 3 | No fixes after 2026-09-24 | Move to 2.x and check the release notes for breaking changes |
| Still on .NET 8 or 9 | Any .NET | No security patches after 2026-11-10 | Retarget to `net10.0-windows10.0.19041.0` |
| Jumping to .NET 11 "because it's newest" | Any .NET | Must move again to .NET 12 before 2028-11-14 | Stay on LTS for paid apps unless an 11 feature pays for the extra migration |
| Pinning WPF-UI 4.0.3–4.2.0 | WPF | NuGet shows deprecated (critical bugs) | Use 4.3.0 (or at least 4.2.1) |
| WebView2 missing | Tauri / WPF+WebView2 | Blank window on old Windows 10 | Bundle the bootstrapper or the offline installer |
| `TreatWarningsAsErrors` plus analyser updates | Any .NET | CI breaks after an SDK bump | Pin the SDK with `global.json`. Bump on purpose |
| Mixing WinForms and WPF types | WPF tray via `NotifyIcon` | Ambiguous `Application`/`MessageBox` | Use the `WPF-UI.Tray` or `H.NotifyIcon.Wpf` package instead of WinForms |
| Electron RAM in the tray | Electron | 150-300 MB idle (unverified range) | Wrong stack for tray utilities |
| Comparing RAM of one process only | Tauri / Electron | Tauri "looks" tiny | Sum every child process (script above) |
| Picking per-app "best" stacks | All | Five codebases, five release pipelines | One stack, one template, one pipeline |

## Key takeaways
- **.NET 10 LTS** is the only supported .NET LTS left. **Windows App SDK 2.x** is the WinUI baseline, and 1.x is out of support.
- WPF is not dead. The built-in Fluent theme is still experimental, and **WPF-UI 4.3** fills the gaps (Mica, title bar, navigation, tray).
- Python and onefile packers cost you the most antivirus pain. Rust, C# and C++ cost the least.
- Measure size, idle RAM (private bytes), cold start and delta-update size on every release. Don't quote numbers from blog posts.
- Keep XAML apps self-contained, untrimmed and in a folder. Use ReadyToRun if start-up time matters.

## Feature ideas to reuse
- Split the "core" library (crypto, game hooks, file logic) from the UI project so you can swap UI stacks later.
- Keep a privileged helper exe separate from the UI exe (see [[Notifications Settings Logging and System Integration]] and [[IPC and Background Workers]]).
- A `--perf-report` CLI flag that prints start-up time, working set and GC heap to the log, so users can attach it to bug reports.
- A Rust `secure_core.dll` behind a C ABI, so the same crypto ships in a Tauri build and a WinUI build.

## FAQ
**Is WPF dead? Should a new app be WinUI 3 instead?**
No. WPF is still shipped and serviced with .NET 10 LTS and is the better fit for a small tray utility that must also run on Windows 10. Choose WinUI 3 when the Windows 11 look is part of what you sell ([[Modern Windows Look and Fluent Design]]).

**Should I target .NET 11 because it is newer?**
Not for a paid utility. .NET 10 LTS and .NET 11 STS both end on 2028-11-14, so 11 gives you features but no extra support time, and you would have to move again to .NET 12.

**My app is still on .NET 8 or 9. How urgent is it?**
Both lost security patches on 2026-11-10. Retarget to `net10.0-windows10.0.19041.0` before your next release and rerun the full test pass; [[Errors and Fixes - .NET Build and Runtime]] covers the usual breaks.

**Can I trim or Native-AOT a WPF app to make it smaller?**
No. Trimming is not supported for WPF, and Native AOT for XAML UI is not a safe product plan yet. Use self-contained + ReadyToRun and let Velopack delta updates keep downloads small.

**Framework-dependent or self-contained?**
Self-contained for anything you sell: no "install .NET first" support tickets. Framework-dependent is fine for internal tools, or if you bootstrap the runtime through Velopack ([[Packaging and Installers]]).

**Is Tauri really smaller than WPF in RAM?**
The exe is smaller, but WebView2 runs several `msedgewebview2.exe` processes. Sum the whole process tree with the script above before comparing.

**Rust or .NET for a security app's crypto?**
Rust if you already know it; .NET (`AesGcm`, Argon2id from a vetted library, DPAPI) if you don't. Learning crypto and a new language together is the bigger risk ([[Local Data Storage and Encryption]]).

**What about the Windows App SDK 1.x project I already have?**
1.8 left maintenance on 2026-09-24. Move to 2.x, read the 2.0 release notes for breaking changes, and plan a minor bump every few months.

## Unverified / changes fast
- **Nuitka's licence changed (checked on PyPI 2026-12-01):** Nuitka 4.x is listed as AGPL-3.0-or-later; older releases were Apache-2.0. Read the current LICENSE (and any exception covering compiled output) before shipping a commercial build made with it, or use PyInstaller instead.
- Size and RAM ranges in the comparison table are rough and **unverified**; measure your own builds.
- Native AOT for WPF/WinUI on .NET 10, and WPF Fluent theme status in .NET 11: **unverified**.
- electron-builder's current major and whether `win.sign` is still the key: **unverified**.
- Tauri `webviewInstallMode` option names for 2.12 and the `dotnet new winui` template short name: **unverified**.
- Windows 10 consumer ESU end date (about 2026-10-13): **unverified**.
- Fast-moving versions: Windows App SDK (monthly-ish 2.x minors), Electron (8-week majors), Tauri 2.x minors, WPF-UI, Avalonia 12.x. Re-check before each new project.
- The idle-RAM budgets in the worked example are example targets, not published numbers.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (WinUI 3 + C++), Files (WinUI 3), ShareX (WinForms) show which stack big Windows utilities actually chose and why.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — how display/fan/overclock tools split a native helper from the UI.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — stack and process-split decisions in shipped desktop and password apps.
- [[Template - WPF Tray Utility]] and [[Template - WinUI 3 App]] — the Build Kit starting points for the two default picks; [[Template - Tauri 2 Desktop App]] and [[Template - Electron App]] for the web-UI routes.
- [[Official Documentation Directory]] — where the .NET, Windows App SDK and framework docs live.
- .NET support policy: https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core
- Windows App SDK release channels: https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels
- WPF what's new in .NET 10: https://learn.microsoft.com/en-us/dotnet/desktop/wpf/whats-new/net100

## Sources
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 8/9 end 2026-11-10; .NET 10 LTS patch 10.0.15, end 2028-11-14; .NET 11 STS released 2026-11-10 (checked 2026-11)
- https://devblogs.microsoft.com/dotnet/dotnet-sts-releases-supported-for-24-months/ — STS extended to 24 months from .NET 9 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — stable 2.7.0 (2026-11-17), 2.0 serviced to 2027-04-29, 1.8 out 2026-09-24 (checked 2026-11)
- https://learn.microsoft.com/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-2-0 — 2.0.1 GA 2026-04-29, SemVer, next side-by-side 3.0, 2.0 features (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/stable-channel (now redirects to the release-channels page)
- https://learn.microsoft.com/dotnet/api/system.windows.application.thememode — `WPF0001` experimental
- https://learn.microsoft.com/en-us/dotnet/desktop/wpf/whats-new/net90
- https://learn.microsoft.com/en-us/dotnet/desktop/wpf/whats-new/net100
- https://github.com/lepoco/wpfui
- https://www.nuget.org/packages/WPF-UI — 4.3.0 (2026-05-04); 4.0.3–4.2.0 deprecated (checked 2026-11)
- https://www.nuget.org/packages/WPF-UI.Tray
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 (2026-03-25) (checked 2026-11)
- https://wpfui.lepo.co/api/Wpf.Ui.Controls.WindowBackdropType.html
- https://wpfui.lepo.co/api/Wpf.Ui.INavigationService.html
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12 stable 2026-04-07, targets .NET 10 (checked 2026-11)
- https://avaloniaui.net/blog/retiring-accelerate
- https://docs.avaloniaui.net/docs/avalonia12-breaking-changes
- https://v2.tauri.app/release/ — tauri 2.12.7 / CLI 2.12.6 on 2026-11-18 (checked 2026-11)
- https://v2.tauri.app/plugin/global-shortcut/
- https://v2.tauri.app/plugin/single-instance/
- https://v2.tauri.app/plugin/deep-linking/
- https://v2.tauri.app/reference/config/
- https://releases.electronjs.org/ — Electron 45.5.0 (2026-11-24), Chromium 156; stable lines 43/44/45 (checked 2026-11)
- https://www.electronjs.org/docs/latest/api/structures/base-window-options
- https://www.electron.build/docs/features/code-signing/code-signing-win
- https://www.qt.io/blog/tag/releases — Qt 6.12 LTS 2026-09-30, 6.12.1 2026-11-24 (checked 2026-11)
- https://dotnet.microsoft.com/en-us/platform/support/policy/maui — MAUI 11 (2026-11-10), MAUI 10.0.130 (checked 2026-11)
- https://docs.flutter.dev/release/release-notes — Flutter 3.50 newest stable listed (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/applifecycle/applifecycle-single-instance
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/mrtcore/localize-strings
- https://docs.velopack.io/packaging/bootstrapping

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — visual quality bar for desktop apps
- [[Desktop App Engineering MOC]]
- [[Cross-Platform Desktop Frameworks Compared]] — Tauri, Electron, Avalonia, Uno, MAUI, Qt, Flutter in depth
- [[Desktop Starter Template]] — the default stack as files
- [[From Zero to Shipped Walkthrough]] — build one end to end
- [[Choosing an App Stack]] · [[Web and Desktop Frameworks]] · [[Language Picker for App Makers]]
- [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Rust for App Developers]]
- [[Modern Windows Look and Fluent Design]] · [[Tray Startup Single Instance and Hotkeys]]
- [[Packaging and Installers]] · [[Antivirus False Positives]] · [[Code Signing and SmartScreen]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[Python Desktop Apps with PySide6]] — the Python path in depth · [[WebView2 in WPF and WinUI 3 Apps]] — hybrid web UI inside a .NET app
