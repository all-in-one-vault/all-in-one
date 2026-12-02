---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, windows, desktop, csharp]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Twenty-eight checked open-source Windows desktop repos (PowerToys, Files, EarTrumpet, Flow Launcher, WPF UI, Velopack and more; added 2026-12-01: sleek GPL apps QuickLook, Lively, Screenbox, FluentFlyout and Wino Mail as read-only UI references, plus winget-cli, Uno Platform and MahApps.Metro) with licence, activity as of 2026-11, the exact folders worth reading for tray, settings, updater, IPC and plugin patterns, and what you may legally copy into a paid closed-source app."
use-when: ["looking for a real app that already solved a tray, hotkey, settings or updater problem", "deciding whether code from a GitHub repo can go into a paid closed-source app", "studying how a big WPF or WinUI 3 app is laid out before starting your own", "picking a plugin or extension pattern for a launcher or toolbox app", "finding a Fluent settings page to copy the layout of"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, cpp, electron, win32]
level: intermediate
---

# Reference Repos - Windows Desktop Apps

This note points an AI (or a developer) at real, well-run Windows desktop codebases to learn from before building a utility, a tray app, a launcher or a toolbox. Every repo below was checked on GitHub on 2026-11-28 for existence, licence and recent activity. Folder names come from the live repo tree on that date.

> [!summary] TL;DR
> - **Best overall study repo:** `microsoft/PowerToys` (MIT). Its `src/runner` folder is a textbook tray host with auto-start, centralised hotkeys, hotkey conflict detection, elevation restart and module loading.
> - **Copy freely (with the licence notice):** PowerToys, Files, Flow Launcher, WinUI Gallery, WPF UI, Velopack, Windows Terminal, Notepads, DevToys, UniGetUI, Twinkle Tray, H.NotifyIcon, Avalonia samples, Windows App SDK samples. All MIT.
> - **Read only, never paste into a closed app:** ShareX (GPL-3.0), Ditto (GPL-3.0), AutoHotkey (GPL-2.0). EarTrumpet uses a *modified* MIT licence that bans named companies, so read its LICENSE before copying anything.
> - **For a WPF tray utility** (the vault default): read WPF UI `src/Wpf.Ui.Tray` and the gallery, H.NotifyIcon, EarTrumpet's flyout and `Interop/`, then PowerToys `src/runner` for the grown-up version.
> - **For an updater:** Velopack `samples/CSharpWpf` is the shortest path from zero to a working delta updater.
> - **Archived:** ModernFlyouts (archived 2024-11). Use it as a historical reference for flyout UI only.

## Use this note when

- You are about to build a Windows tray app, launcher, toolbox or file utility and want to see how a mature project structured the same thing.
- You need to know whether a snippet from a repo can legally go into a paid, closed-source app.
- You want a known-good example of a Fluent settings page, a first-run screen, a plugin loader or an auto-updater.

Read something else when:
- You want the step-by-step code for tray, startup, single instance and hotkeys: [[Tray Startup Single Instance and Hotkeys]].
- You are choosing between WPF, WinUI 3, Avalonia, Tauri and Electron: [[Windows Desktop Stack Picks]] and [[Cross-Platform Desktop Frameworks Compared]].
- You need gaming or hardware repos: [[Reference Repos - Gaming Utilities and Hardware Tools]].
- You need password manager and crypto repos: [[Reference Repos - Security and Password Apps]].

## How an AI should use this note

- **Open it before writing a tray, hotkey, settings, updater, IPC or plugin feature** for a Windows app, to find a project that already solved it.
- **Pick the entry by problem, not fame:** use the Decision guide table near the end, then the Quick pick. One small repo (H.NotifyIcon, Velopack samples) beats skimming PowerToys for a one-feature app.
- **Check the licence line before any code moves.** MIT = copy with the notice in a third-party notices file. GPL (ShareX, Ditto, AutoHotkey) = read only. EarTrumpet's modified MIT = read its LICENSE first.
- **Check activity and archive status on GitHub on the day you use it.** Lines here say "checked 2026-11-28"; ModernFlyouts is archived.
- **Open the named folders and files, not the whole repo.** Each entry lists the exact paths; start there and follow references outwards (see "How to study a repo fast").
- **Cite like this:** "Pattern from microsoft/PowerToys `src/runner/centralized_hotkeys.cpp` (MIT, checked 2026-11-28)". Put the same line in the code comment and in THIRD-PARTY-NOTICES if code was copied.
- **Hand off to the how-to notes for the actual build:** [[Tray Startup Single Instance and Hotkeys]], [[Template - WPF Tray Utility]], [[Auto-Update Options]].

## Quick pick

| Repo | Best for | Licence | Stack |
|---|---|---|---|
| [microsoft/PowerToys](https://github.com/microsoft/PowerToys) | Tray host, module system, settings app, hotkeys, updater | MIT | C++ runner, C# WinUI 3 settings |
| [files-community/Files](https://github.com/files-community/Files) | Large WinUI 3 app structure, MVVM, background tasks | MIT (plus an MPL licence file, see block) | C#, WinUI 3 |
| [File-New-Project/EarTrumpet](https://github.com/File-New-Project/EarTrumpet) | Tray flyout UI, Core Audio interop, add-ons | Modified MIT (excluded entities) | C#, WPF |
| [xanderfrangos/twinkle-tray](https://github.com/xanderfrangos/twinkle-tray) | Tray brightness flyout, DDC/CI, per-monitor rules | MIT | JavaScript, Electron, React |
| [HavenDV/H.NotifyIcon](https://github.com/HavenDV/H.NotifyIcon) | The tray icon library itself | MIT | C#, WPF / WinUI |
| [lepoco/wpfui](https://github.com/lepoco/wpfui) | Fluent WPF controls, gallery, tray, DI templates | MIT | C#, WPF |
| [microsoft/WinUI-Gallery](https://github.com/microsoft/WinUI-Gallery) | Every WinUI 3 control with sample code | MIT | C#, WinUI 3 |
| [CommunityToolkit/Windows](https://github.com/CommunityToolkit/Windows) | SettingsCard / SettingsExpander and other WinUI helpers | MIT per `License.md` (see block) | C#, WinUI 3 / UWP |
| [microsoft/WindowsAppSDK-Samples](https://github.com/microsoft/WindowsAppSDK-Samples) | Official samples for app lifecycle, notifications, windowing | MIT | C#, C++ |
| [velopack/velopack](https://github.com/velopack/velopack) | Installer + delta auto-update, samples for WPF/WinForms/Avalonia | MIT | Rust core, C# SDK |
| [Devolutions/UniGetUI](https://github.com/Devolutions/UniGetUI) | Package-manager front end, secure settings, Avalonia port | MIT | C#, WinUI 3 + Avalonia |
| [Flow-Launcher/Flow.Launcher](https://github.com/Flow-Launcher/Flow.Launcher) | Plugin system, plugin store, launcher window | MIT | C#, WPF |
| [DevToys-app/DevToys](https://github.com/DevToys-app/DevToys) | Extension API, tool-per-page toolbox, cross-platform shell | MIT | C#, Blazor hybrid |
| [microsoft/terminal](https://github.com/microsoft/terminal) | Settings model, JSON settings UI, ConPTY, rendering | MIT | C++, C++/WinRT |
| [0x7c13/Notepads](https://github.com/0x7c13/Notepads) | Small, polished Fluent app; session restore | MIT | C#, UWP |
| [AvaloniaUI/Avalonia.Samples](https://github.com/AvaloniaUI/Avalonia.Samples) | Minimal samples incl. tray icon and MVVM | MIT | C#, Avalonia |
| [ShareX/ShareX](https://github.com/ShareX/ShareX) | Capture, hotkeys, uploader plugins (read only) | GPL-3.0 | C#, WinForms (+ Avalonia port) |
| [sabrogden/Ditto](https://github.com/sabrogden/Ditto) | Clipboard history, clipboard formats (read only) | GPL-3.0 | C++, MFC |
| [AutoHotkey/AutoHotkey](https://github.com/AutoHotkey/AutoHotkey) | Low-level keyboard hooks and hotkey engine (read only) | GPL-2.0 | C++ |
| [ModernFlyouts-Community/ModernFlyouts](https://github.com/ModernFlyouts-Community/ModernFlyouts) | Flyout UI history (archived) | MIT | C#, WPF |
| [microsoft/CsWin32](https://github.com/microsoft/CsWin32) | Source-generated Win32 P/Invoke (added 2026-11-28) | MIT | C# source generator |
| [CommunityToolkit/dotnet](https://github.com/CommunityToolkit/dotnet) | MVVM Toolkit (`CommunityToolkit.Mvvm`), Guard helpers (added 2026-11-28) | MIT | C#, .NET |

## Licence rules in one table

For a **paid, closed-source** app (the default for this vault — see [[Open Source, Closed Source and Licences]]):

| Licence | Can you copy code into a closed app? | What you must do |
|---|---|---|
| MIT, BSD-2/3, ISC | Yes | Keep the copyright and licence text in a third-party notices file shipped with the app |
| Apache-2.0 | Yes | Same, plus keep any `NOTICE` file content and mark files you changed |
| MPL-2.0 | Yes, for whole unmodified files or as a library | If you change an MPL file, publish that file's source. Your own files stay closed |
| LGPL | Only as a separately replaceable library (dynamic link) | Ship the licence, allow relinking |
| GPL-2.0 / GPL-3.0 | **No** | Read for ideas only, then write your own code from scratch |
| AGPL-3.0 | **No** (stricter than GPL: covers network use) | Same as GPL |
| "Modified MIT" / custom | Read it first | EarTrumpet's licence excludes named companies; others may add conditions |
| No licence file | **No** | Default copyright: all rights reserved |

"Read for ideas" means: learn the approach (which Win32 API, which event order, which edge case), close the tab, then write your own version. Do not keep the GPL file open while typing your version.

---

## Group 1 — Tray, startup, single instance and hotkeys

Read with: [[Tray Startup Single Instance and Hotkeys]], [[Template - WPF Tray Utility]], [[Tray Utilities and Background Helpers Build Guide]], [[Desktop and Tray App UI References]].

### microsoft/PowerToys

- **URL:** https://github.com/microsoft/PowerToys
- **Licence:** MIT. Safe to copy with notice.
- **Stack:** C++ for the runner and most low-level modules; C# with WinUI 3 for the settings app and newer modules; WiX installer.
- **Activity (2026-11):** pushed 2026-11-28; release feed shows v0.103 preview builds dated 2026-11-13. About 141k stars. Very active.
- **What to study:**
  - `src/runner` — the tray host process. Files worth opening one by one: `tray_icon.cpp` (tray icon and menu), `auto_start_helper.cpp` (run-at-login via a scheduled task, which is how PowerToys starts elevated without a UAC prompt each boot), `centralized_hotkeys.cpp` and `centralized_kb_hook.cpp` (one keyboard hook shared by every module instead of one per module), `hotkey_conflict_detector.cpp` (tells the user when two shortcuts collide), `restart_elevated.cpp` (relaunch as admin and back), `powertoy_module.cpp` (how a module DLL is loaded and given its settings), `settings_window.cpp` (launching the separate settings process), `bug_report.cpp` (zip logs for the user).
  - `src/modules/interface` — the contract each module implements. A clean example of "host + plug-in modules" for a utility suite.
  - `src/settings-ui` — `Settings.UI` (the WinUI 3 settings app), `Settings.UI.Library` (settings models and JSON serialisation), `Settings.UI.Controls`, `QuickAccess.UI` (the tray quick-access flyout), and `OOBE` UI tests. This is the best public example of a Fluent settings app with a left nav, per-module pages and a first-run experience.
  - `src/common` — `logger/`, `notifications/`, `updating/`, `Themes/`, `GPOWrapper/` (group policy switches for enterprise), `Telemetry/`. Each is a small, reusable subsystem.
  - `src/Update` — the stand-alone updater executable.
  - `src/modules/powerdisplay` — a newer module with its own `PowerDisplay.Ipc`, `PowerDisplay.Cli` and `PowerDisplay.Lib` projects. The name and project split suggest monitor control (brightness / DDC-style); worth reading next to [[DDC-CI Monitor Control from CSharp]]. **Unverified** what it ships in a stable build.
  - `src/modules/awake`, `colorPicker`, `alwaysontop`, `fancyzones` — small modules that each show one pattern (power requests, screen picking, topmost windows, window snapping).
  - `AGENTS.md` at the root — Microsoft's own instructions for AI coding agents in a huge repo. Good model for your own [[CLAUDE.md and AGENTS.md Templates per Project Type]].
- **What NOT to copy:** the full multi-process architecture for a one-feature app (it exists because PowerToys has 30+ modules); the WiX installer pipeline (use Velopack or MSIX for a solo app, see [[Packaging and Installers]]); Microsoft telemetry wiring.

### File-New-Project/EarTrumpet

- **URL:** https://github.com/File-New-Project/EarTrumpet
- **Licence:** GitHub shows NOASSERTION. The LICENSE file is MIT-style text that first names "Excluded Entities" who get no rights. For anyone else it reads as MIT, but because it is not standard MIT, **read the whole LICENSE and keep it verbatim** if you reuse anything. Safer: learn the pattern, write your own.
- **Stack:** C#, WPF, .NET; Core Audio COM interop; Microsoft Store package.
- **Activity (2026-11):** commits up to 2026-11-22. The last tagged GitHub release is 2.3.0.0 (2023-08-06); Store builds are newer.
- **What to study:**
  - `EarTrumpet/UI` — the tray flyout that opens next to the taskbar, sized and placed by taskbar position. This is the closest public match to a "quick-settings slider flyout" (volume, brightness, timer).
  - `EarTrumpet/Interop` — Core Audio, taskbar position and window-composition P/Invoke done carefully. Read with [[Native Interop - P-Invoke, C++ and Native AOT]].
  - `EarTrumpet/DataModel` — wrapping noisy COM device/session events into view models.
  - `EarTrumpet/Extensibility` and `Addons/EarTrumpet.Actions` — a small add-on model (actions/triggers) inside a tray app.
  - `EarTrumpet/Diagnosis` — collecting a diagnostic dump the user can send.
  - `AppSettings.cs` and `Features.cs` — simple settings and feature flags.
- **What NOT to copy:** code itself, without the licence; older .NET Framework project style (`packages.config`). Build new projects on SDK-style .NET 10.

### xanderfrangos/twinkle-tray

- **URL:** https://github.com/xanderfrangos/twinkle-tray
- **Licence:** MIT.
- **Stack:** Electron, React, Node; native helpers for DDC/CI and WMI.
- **Activity (2026-11):** commits up to 2026-11-25; latest release v1.18.0-beta2 (2026-08-13). About 9.4k stars.
- **What to study:**
  - `src/Monitors.js` — enumerating monitors and matching DDC/CI handles to display names. Same problem every monitor-control app has.
  - `src/vcp-codes.js` — a named list of VCP codes (brightness, contrast, input source).
  - `src/monitor-rules.json` — per-model quirks. Copy the idea: a data file of monitor quirks you can update without a code release.
  - `src/electron.js` — tray icon, flyout window positioning, hotkeys, idle dimming.
  - `src/panel.js` and `src/components` — the slider flyout UI.
- **What NOT to copy:** Electron for a small tray utility if you are a C# shop — it costs 100+ MB of RAM. Use this repo for *behaviour*, then build in WPF. See [[Template - WPF Tray Utility]].

### HavenDV/H.NotifyIcon

- **URL:** https://github.com/HavenDV/H.NotifyIcon
- **Licence:** MIT.
- **Stack:** C#; packages for WPF, WinUI 3, Uno and MAUI.
- **Activity (2026-11):** commits up to 2026-11-09; v2.5.0-beta.3 (2026-09-12).
- **What to study:** `src/libs` (the tray icon core: `Shell_NotifyIcon` wrapper, context menus, efficiency mode, taskbar-recreated handling) and `src/apps` (sample apps). This is the library the vault's tray template uses.
- **What NOT to copy:** nothing to avoid; just pin the NuGet version and read the release notes before upgrading a beta.

### sabrogden/Ditto (read only)

- **URL:** https://github.com/sabrogden/Ditto
- **Licence:** GPL-3.0. **Do not copy into a closed app.**
- **Stack:** C++, MFC, SQLite.
- **Activity (2026-11):** commits up to 2026-10-01 (build 146).
- **What to study (for ideas):** `src/` — clipboard listener, the `CF_*Aggregator` classes (how to merge several clipboard formats), SQLite history storage, global hotkey to open the paste window, "paste into the previous window" focus tricks. Useful when designing [[Secure Clipboard and Auto-Clear]] — and as a warning: a clipboard history tool will happily store copied passwords unless the app that copied them sets the "exclude from history" clipboard formats.
- **What NOT to copy:** any code. MFC UI style.

### AutoHotkey/AutoHotkey (read only)

- **URL:** https://github.com/AutoHotkey/AutoHotkey
- **Licence:** GPL-2.0. **Do not copy.**
- **Stack:** C++.
- **Activity (2026-11):** commits up to 2026-11-15; v2.0.32 released 2026-11-20.
- **What to study (for ideas):** `source/hook.cpp`, `source/hotkey.cpp` and `source/keyboard_mouse.cpp` — 20 years of edge cases for `WH_KEYBOARD_LL`, `RegisterHotKey`, modifier tracking, key-up suppression and sending input. If a hotkey misbehaves in games or with AltGr layouts, the answer is usually somewhere in these files.
- **What NOT to copy:** code; input injection in game contexts (anti-cheat flags it — see [[Anti-Cheat Compatibility Checklist]]).

### ModernFlyouts-Community/ModernFlyouts (archived)

- **URL:** https://github.com/ModernFlyouts-Community/ModernFlyouts
- **Licence:** MIT.
- **Stack:** C#, WPF.
- **Activity:** **archived**, last push 2024-11-17. Do not depend on it.
- **What to study:** how it replaced the Windows volume/brightness OSD with a Fluent flyout. Historical interest only; Windows 11 changed the OSD and some hooks no longer apply.
- **What NOT to copy:** OSD-replacement hacks; they break across Windows builds.

---

## Group 2 — Settings UI, Fluent look and app structure

Read with: [[Modern Windows Look and Fluent Design]], [[App Layout Patterns - Dashboards, Settings and Tray Popups]], [[MVVM and Dependency Injection]], [[Template - WinUI 3 App]].

### lepoco/wpfui (WPF UI) and its gallery

- **URL:** https://github.com/lepoco/wpfui
- **Licence:** MIT (root also has `ThirdPartyNotices.txt` — keep it if you vendor code).
- **Stack:** C#, WPF, .NET.
- **Activity (2026-11):** commits up to 2026-11-17; latest release 4.3.0 (2026-05-04). About 9.8k stars.
- **What to study:**
  - `src/Wpf.Ui` — the control library: `FluentWindow`, Mica/Acrylic backdrops, `NavigationView`, `CardControl`, `CardExpander`, snackbar, dialogs, theme watcher.
  - `src/Wpf.Ui.Gallery` — the gallery app. Open it, find the control you want, then read its page XAML. Fastest way to copy a Fluent layout into WPF.
  - `src/Wpf.Ui.Tray` — a minimal tray package.
  - `src/Wpf.Ui.DependencyInjection` and `src/Wpf.Ui.Abstractions` — navigation with `Microsoft.Extensions.Hosting` and page view models.
  - `src/Wpf.Ui.Extension.Template.Fluent` / `.Compact` / `.Blank` — the Visual Studio templates. Start a new tray app from `Compact`.
  - `src/Wpf.Ui.ToastNotifications` and `src/Wpf.Ui.FlaUI` (UI-test helpers, see [[UI Automation for Desktop and Web]]).
- **What NOT to copy:** do not fork the library; reference the NuGet package so you get fixes. Check the 4.x release notes before upgrading.

### microsoft/WinUI-Gallery

- **URL:** https://github.com/microsoft/WinUI-Gallery
- **Licence:** MIT.
- **Stack:** C#, WinUI 3, Windows App SDK.
- **Activity (2026-11):** commits up to 2026-11-26.
- **What to study:** `WinUIGallery/Samples` and `WinUIGallery/Pages` (each control page plus its sample XAML and C#), `WinUIGallery/Helpers` (theme helpers, window helpers, title-bar customisation), `NativeMethods.txt` (it uses CsWin32 source-generated P/Invoke — a pattern worth copying), `Package.appxmanifest` (MSIX packaging).
- **What NOT to copy:** the gallery's own navigation shell for a small utility (it is built for hundreds of pages).

### CommunityToolkit/Windows

- **URL:** https://github.com/CommunityToolkit/Windows
- **Licence:** `License.md` in the root; the toolkit is MIT under the .NET Foundation. GitHub's detector shows NOASSERTION, so **read `License.md` once** before vendoring.
- **Stack:** C#, WinUI 3 and UWP.
- **Activity (2026-11):** commits up to 2026-11-26; v8.3 preview tags in 2026-04.
- **What to study:** `components/` — especially the `SettingsControls` component (`SettingsCard`, `SettingsExpander`), which is what PowerToys-style settings pages are built from. Also `Segmented`, `TokenizingTextBox`, `Sizers`.
- **What NOT to copy:** nothing to avoid; use the NuGet packages.

### files-community/Files

- **URL:** https://github.com/files-community/Files
- **Licence:** GitHub reports MIT; the root holds both `LICENSE-MIT` and `LICENSE-MPL`. Some files may be MPL-2.0. **Check the header of any file before copying it.**
- **Stack:** C#, WinUI 3, Windows App SDK.
- **Activity (2026-11):** commits up to 2026-11-26; v4.3 released 2026-10-11. About 46.9k stars.
- **What to study:**
  - `src/Files.App` — a large WinUI 3 app split into view models, services, actions and helpers. Good for "how do I stop a WinUI app becoming one 5,000-line file".
  - `src/Files.App.Server` and `src/Files.App.BackgroundTasks` — moving work out of the UI process.
  - `src/Files.App.Controls` — custom controls library.
  - `src/Files.SourceGenerators` — source generators to cut boilerplate (settings properties, commands).
  - `src/Files.App.Launcher`, `Files.App.OpenDialog`, `Files.App.SaveDialog` — shell integration helpers.
  - `AGENTS.md` — another real-world agent instruction file.
- **What NOT to copy:** the shell-replacement integration if you are not a file manager; it is complex and support-heavy.

### 0x7c13/Notepads

- **URL:** https://github.com/0x7c13/Notepads
- **Licence:** MIT.
- **Stack:** C#, UWP.
- **Activity (2026-11):** last release v1.5.6.0 (2025-03-28), master commits to 2026-03. Slow but alive.
- **What to study:** `src/` — session snapshot and restore (reopen tabs after a crash or reboot), a small tabbed Fluent UI, and `PRIVACY.md` as a short honest privacy statement.
- **What NOT to copy:** UWP as a platform for new apps. Port the ideas to WinUI 3 or WPF.

### microsoft/terminal

- **URL:** https://github.com/microsoft/terminal
- **Licence:** MIT.
- **Stack:** C++, C++/WinRT, XAML Islands / WinUI.
- **Activity (2026-11):** commits up to 2026-11-25; Windows Terminal Preview v1.26 (2026-11-11).
- **What to study:** `src/cascadia` — the settings model (JSON file with defaults + user layer + profiles, and a settings UI that edits the same JSON). This "JSON on disk is the source of truth, the UI is just an editor" approach is worth copying for power-user apps. Also `src/renderer` (GPU text rendering) and `src/winconpty` (pseudo console) if you ever host a shell.
- **What NOT to copy:** C++/WinRT for a solo C# project; the build system.

### DevToys-app/DevToys

- **URL:** https://github.com/DevToys-app/DevToys
- **Licence:** MIT.
- **Stack:** C#, .NET, Blazor hybrid UI hosted in native shells for Windows, macOS and Linux.
- **Activity (2026-11):** last commit 2026-09-29; v2.0.9.0 (2026-01-08). Slower pace.
- **What to study:** `src/app/dev/DevToys.Api` — the public extension API (each tool is a self-describing "GUI tool" with inputs and outputs). `src/app/dev/DevToys.Core` and `DevToys.Business` — tool discovery and the built-in tools. `src/app/dev/platforms/desktop` — one UI codebase hosted per OS.
- **What NOT to copy:** Blazor hybrid if you want a native Windows feel and low memory.

### AvaloniaUI/Avalonia.Samples

- **URL:** https://github.com/AvaloniaUI/Avalonia.Samples
- **Licence:** MIT.
- **Stack:** C#, Avalonia (some F#).
- **Activity (2026-11):** commits up to 2026-11-23.
- **What to study:** `src/Avalonia.Samples/DesktopIntegration/TrayIcon` (cross-platform tray), `MVVM/`, `Routing/BasicViewLocatorSample`, `Testing/` (headless UI tests), `CompleteApps/`. Small, one-idea-per-sample.
- **What NOT to copy:** nothing to avoid; check each sample's target Avalonia version against yours.

### microsoft/WindowsAppSDK-Samples

- **URL:** https://github.com/microsoft/WindowsAppSDK-Samples
- **Licence:** MIT.
- **Stack:** C# and C++, Windows App SDK.
- **Activity (2026-11):** commits up to 2026-11-21.
- **What to study:** the app lifecycle samples (single instancing with `AppInstance.FindOrRegisterForKey` and activation redirection), app notifications, windowing (`AppWindow`), unpackaged vs packaged deployment. The official answer for WinUI 3 single instance.
- **What NOT to copy:** sample-grade error handling.

---

### microsoft/CsWin32

- **URL:** https://github.com/microsoft/CsWin32
- **Licence:** MIT (per the repo sidebar, checked 2026-11-28). Safe to use; it is a build-time source generator, so the generated code is yours.
- **Stack:** C# Roslyn source generator that reads Win32 metadata (`.winmd`) and emits strongly typed P/Invoke signatures, structs and `SafeHandle` types with XML docs.
- **Activity (2026-11):** not archived; releases page showed v0.3.371 dated 10 Nov and v0.3.369 dated 6 Nov (year not printed by GitHub, so read as the current year). About 2.5k stars. Still a 0.x version number.
- **What to study:** `src` (the generator), `test` and `integration-tests` (how each API shape is tested), `docs/design`. For use rather than study: add the NuGet package, list the APIs you need one per line in `NativeMethods.txt`, and the generator writes only those. WinUI Gallery uses this pattern (see its entry above).
- **Why it matters:** tray tools, clipboard managers and screenshot tools all call Win32 (`RegisterHotKey`, `Shell_NotifyIcon`, clipboard APIs). Generated signatures remove hand-written `DllImport` mistakes. Pair with [[Cookbook - Win32 and P-Invoke for Desktop Apps]] and [[Native Interop - P-Invoke, C++ and Native AOT]].
- **What NOT to copy:** nothing to copy; just do not mix generated and hand-written declarations of the same API.

### CommunityToolkit/dotnet

- **URL:** https://github.com/CommunityToolkit/dotnet
- **Licence:** MIT (`License.md`, "Copyright © .NET Foundation and Contributors", checked 2026-11-28).
- **Stack:** C#, .NET libraries shipped as NuGet packages: `CommunityToolkit.Mvvm` (the MVVM Toolkit, successor to MvvmLight), `CommunityToolkit.Diagnostics` (`Guard`, `ThrowHelper`), `CommunityToolkit.HighPerformance` (pooled buffers, `Span2D`/`Memory2D`), `CommunityToolkit.Common`.
- **Activity (2026-11):** not archived; about 3.8k stars. The commit and release dates did not show in the fetched page, so **check activity on GitHub** before depending on a new feature.
- **What to study:** `src` for the MVVM source generators (`[ObservableProperty]`, `[RelayCommand]`) and the messenger; `tests` for how each generator is checked. This is the MVVM layer most WPF and WinUI samples in this note assume.
- **Why it matters:** the default view-model layer for [[Template - WPF Tray Utility]] and [[MVVM and Dependency Injection]]; testing patterns in [[Testing MVVM View Models]].
- **What NOT to copy:** do not hand-roll `INotifyPropertyChanged` alongside the generators in the same class.

## Group 3 — Installers and auto-update

Read with: [[Auto-Update Options]], [[Packaging and Installers]], [[Secure Auto-Update and Supply-Chain Safety]], [[Template - GitHub Actions Release Pipeline for a Windows App]].

### velopack/velopack

- **URL:** https://github.com/velopack/velopack
- **Licence:** MIT.
- **Stack:** Rust core (installer, updater, delta packages), C# SDK, plus bindings for C++, JS, Python, Rust.
- **Activity (2026-11):** commits up to 2026-11-27; 1.3.x builds in 2026-10.
- **What to study:**
  - `samples/CSharpWpf`, `samples/CSharpWinForms`, `samples/CSharpAvalonia` — the smallest working update loop: `VelopackApp.Build().Run()` first thing in `Main`, `UpdateManager.CheckForUpdatesAsync`, download, apply on restart.
  - `samples/NodeJSElectron`, `samples/RustIced` — the same pattern for other stacks.
  - `src/` — how delta packages and the Rust updater work, if you need to debug.
  - `deny.toml` — `cargo-deny` supply-chain policy. Copy the idea for your own Rust code.
- **What NOT to copy:** do not host updates over plain HTTP or without code signing; see [[Code Signing and SmartScreen]].

### Devolutions/UniGetUI

- **URL:** https://github.com/Devolutions/UniGetUI (the old `marticliment/UniGetUI` URL redirects here; the project moved under Devolutions)
- **Licence:** MIT.
- **Stack:** C#, WinUI 3, with a newer `UniGetUI.Avalonia` project in the tree.
- **Activity (2026-11):** commits up to 2026-11-26; v2026.3.5-beta1 (2026-11-24). About 27.3k stars.
- **What to study:** `src/UniGetUI.Core.Settings` and `src/UniGetUI.Core.SecureSettings` (splitting normal settings from settings that need elevation or protection), `src/UniGetUI.Core.Logger`, `src/UniGetUI.Core.LanguageEngine` (community translations), `src/UniGetUI.Core.IconStore` (icon caching). Also how it shells out to winget, Scoop, Chocolatey, npm and pip — useful when you want your app installable via winget (see [[Store Fees and Alternative Distribution 2026]]).
- **What NOT to copy:** running package managers elevated without clear prompts.

PowerToys `src/Update` and `src/common/updating` (MIT, above) are the alternative "own updater exe" approach.

---

## Group 4 — IPC, background work and multi-process apps

Read with: [[IPC and Background Workers]], [[Concurrency Models - .NET, TypeScript, Python and Luau]].

| Repo | Folder | Pattern |
|---|---|---|
| PowerToys | `src/runner` + `src/modules/interface` | Host process loads module DLLs, passes JSON settings, launches the settings UI as a separate process |
| PowerToys | `src/modules/powerdisplay/PowerDisplay.Ipc` | A per-module IPC project with its own tests (**unverified** transport) |
| Files | `src/Files.App.Server`, `src/Files.App.BackgroundTasks` | Out-of-process server and background tasks for a WinUI app |
| Terminal | `src/cascadia`, `src/winconpty` | Window process vs content process, pseudo-console |
| Flow Launcher | `Flow.Launcher.Core` | Plugins run in-process (C#) or as separate processes (Python/JS via JSON-RPC) |

Lesson across all of them: keep the UI process thin, put risky or slow work (elevated tasks, hardware access, scanning) in a helper process, and talk over named pipes or JSON-RPC with a versioned message schema.

---

## Group 5 — Plugin and extension systems

Read with: [[Plugin and Extension Architectures]].

### Flow-Launcher/Flow.Launcher

- **URL:** https://github.com/Flow-Launcher/Flow.Launcher
- **Licence:** MIT.
- **Stack:** C#, WPF.
- **Activity (2026-11):** commits up to 2026-11-26; v2.1.4 (2026-09-20). About 16.1k stars.
- **What to study:**
  - `Flow.Launcher.Plugin` — the plugin SDK assembly: the small interfaces a plugin implements (query in, results out), plus an API object the host passes in. Keep your SDK this small.
  - `Flow.Launcher.Core` — plugin discovery, loading, and the JSON-RPC bridge for non-.NET plugins.
  - `Plugins/Flow.Launcher.Plugin.PluginsManager` — an in-app plugin store (install, update, uninstall from a manifest).
  - `Plugins/Flow.Launcher.Plugin.Program`, `.Explorer`, `.Shell`, `.WindowsSettings` — first-party plugins that use the same SDK as third-party ones ("eat your own dog food").
  - `Flow.Launcher` — the launcher window (show on hotkey, hide on focus loss, DPI-aware positioning).
- **What NOT to copy:** loading third-party plugin DLLs in-process inside a **security** app. A plugin in-process can read everything the app holds in memory. For a password manager, 2FA authenticator or file encryptor, no plugins, or out-of-process only.

### Other plugin examples in this note

- **DevToys** `DevToys.Api` — extension packages discovered at startup; each tool declares its own UI. Good for toolbox apps.
- **PowerToys** `src/modules/interface` — native module interface; good for a suite of utilities under one tray icon.
- **EarTrumpet** `Extensibility/` + `Addons/` — a small add-on model inside a tray app (check licence).
- **ShareX** `ShareX.UploadersLib` — many uploader destinations behind one interface (GPL-3.0, ideas only).

---

## Group 6 — Big C# apps to read for structure (read only where GPL)

### ShareX/ShareX (read only)

- **URL:** https://github.com/ShareX/ShareX
- **Licence:** GPL-3.0. **Do not copy into a closed app.**
- **Stack:** C#, WinForms; the tree now also contains `ShareX.Avalonia`.
- **Activity (2026-11):** commits up to 2026-11-27; ShareX 22.5.0 released 2026-11-27. About 41.4k stars.
- **What to study (ideas only):** project split — `ShareX.ScreenCaptureLib` (region capture), `ShareX.ScreenRecordingLib` (FFmpeg recording), `ShareX.UploadersLib`, `ShareX.HistoryLib`, `ShareX.HelpersLib`, `ShareX.NativeMessagingHost` (browser extension bridge). Hotkey settings per task, after-capture workflows, and `ShareX.Steam` (a Steam launcher stub). Also `.agents/skills` — the repo ships agent skills.
- **What NOT to copy:** any code. Huge WinForms settings dialogs — they work, but they are not the 2026 look.

---

## Decision guide

| If you are building… | Read first | Then |
|---|---|---|
| A WPF tray utility (audio, brightness, focus timer) | WPF UI `src/Wpf.Ui.Tray` + gallery, H.NotifyIcon samples | EarTrumpet `UI/`, Twinkle Tray `src/electron.js` for behaviour |
| A suite of small tools under one tray icon | PowerToys `src/runner`, `src/modules/interface` | PowerToys `src/settings-ui` |
| A launcher or command palette | Flow Launcher `Flow.Launcher.Plugin`, `Flow.Launcher.Core` | PowerToys `src/modules/cmdpal` |
| A WinUI 3 app with many pages | WinUI Gallery `Samples/`, CommunityToolkit `SettingsControls` | Files `src/Files.App` |
| A power-user app with a settings file | Terminal `src/cascadia` | PowerToys `Settings.UI.Library` |
| An app that needs auto-update | Velopack `samples/CSharpWpf` | [[Auto-Update Options]] |
| A cross-platform desktop app in C# | Avalonia.Samples | UniGetUI `UniGetUI.Avalonia`, ShareX `ShareX.Avalonia` (GPL, ideas only) |

## How to study a repo fast

1. Read `README`, `LICENSE`, and any `AGENTS.md` / `CONTRIBUTING.md` first.
2. Find the entry point (`App.xaml.cs`, `Program.cs`, `main.cpp`) and follow startup to the first window.
3. Search for the one API you care about (`Shell_NotifyIcon`, `RegisterHotKey`, `UpdateManager`) and read only those call sites.
4. Write down the pattern in your own words in a vault note, with the file path and date.
5. For GPL code, stop at step 4. More in [[Reading Other People's Code]].

## Worked example

**Task:** pick repos to learn tray + updater patterns for an audio-output switcher tray tool (WPF, .NET, sold as a closed-source paid utility), and decide the read order.

1. **Filter by licence first.** Keep only MIT entries for anything that might be copied: WPF UI, H.NotifyIcon, Velopack, PowerToys, CsWin32, CommunityToolkit. EarTrumpet is read-only until its modified LICENSE has been read; ShareX and AutoHotkey are read-only.
2. **Day 1 — tray basics (small repo first):** H.NotifyIcon samples, then WPF UI `src/Wpf.Ui.Tray`. Goal: a tray icon, a context menu and a flyout window that closes on focus loss.
3. **Day 2 — flyout behaviour:** EarTrumpet's flyout UI and `Interop/` folder, read only, for positioning above the taskbar, multi-monitor edge cases and Core Audio device events. Write your own version afterwards.
4. **Day 3 — the grown-up host:** PowerToys `src/runner`: `tray_icon.cpp`, `auto_start_helper.cpp` (run at login), `centralized_hotkeys.cpp` and `hotkey_conflict_detector.cpp`. Take the ideas (one shared hook, conflict warnings), not the multi-process design.
5. **Day 4 — updater:** Velopack `samples/CSharpWpf`: `VelopackApp.Build().Run()` first in `Main`, then `UpdateManager.CheckForUpdatesAsync`, download, apply on restart. Read [[Auto-Update Options]] and [[Secure Auto-Update and Supply-Chain Safety]] before shipping it.
6. **Day 5 — glue:** CommunityToolkit MVVM for view models; CsWin32 `NativeMethods.txt` for `RegisterHotKey` and `Shell_NotifyIcon`.
7. **Record:** list each copied snippet with its repo, path and licence in THIRD-PARTY-NOTICES, and note the decisions in the project's ADRs ([[Tray Utilities and Background Helpers Build Guide]] lists the usual ones).

---

## How to use these references (quality bar)

- [ ] **UI framework generation matches**: WPF (.NET 8/9/10), WinUI 3 (Windows App SDK), UWP (legacy, Screenbox still uses it), Avalonia or Uno. XAML looks similar across them but namespaces, controls and threading differ.
- [ ] **Licence read from the file.** The sleekest Windows apps in this note are GPL-3.0 (Files is MIT; QuickLook, Lively, Screenbox, FluentFlyout and Wino Mail are GPL-3.0). Look and learn; do not paste into a paid closed app.
- [ ] **Owner and status checked**: `lively-community/lively` now redirects to `lively-community/lively` (2026-12-01).
- [ ] **Interop generated, not hand-typed**: CsWin32 `NativeMethods.txt` instead of copied `[DllImport]` blocks from old samples.
- [ ] **High DPI, dark/light theme, keyboard access and Narrator tested** on whatever pattern you borrow. Sleek references get these right; partial copies usually break them.
- [ ] **Startup and idle cost measured**: a tray utility should start in under a second and idle near 0% CPU.
- [ ] **Notices and citations recorded.**

What great looks like: a Windows app that follows the system theme and accent colour, uses Mica/Acrylic where Windows 11 does, behaves correctly at 100–200% scaling and on multiple monitors, is fully keyboard and Narrator accessible, updates itself safely, and lists every borrowed component.

## More references: sleek Windows apps and libraries (added 2026-12-01)

Checked 2026-12-01: GitHub repo pages, commits feeds and `LICENSE` files (the API rate limit was spent on other notes); NuGet versions from the NuGet API.

| Repo | Best for | Licence | Stack | Last push |
|---|---|---|---|---|
| `QL-Win/QuickLook` | Space-bar file preview with a plugin system; shell integration | GPL-3.0 (read only) | WPF, C# | 2026-11-30 |
| `lively-community/lively` (was `lively-community/lively`) | Animated wallpapers: desktop-level windows, pause on fullscreen apps, web/video renderers | GPL-3.0 (read only) | C#/.NET (UI stack not re-checked) | 2026-09-29 |
| `huynhsontung/Screenbox` | A sleek modern media player; MVVM core split from UI | GPL-3.0 (read only) | UWP, LibVLCSharp | 2026-11-30 |
| `unchihugo/FluentFlyout` | Windows 11-style media flyout replacement | GPL-3.0 (read only) | WPF, C# | 2026-11-29 |
| `bkaankose/Wino-Mail` | Native-feeling mail client; one .NET backend with native UIs per platform | GPL-3.0 (read only) | WinUI 3 on Windows; AppKit, GTK 4 elsewhere | 2026-11-30 |
| `microsoft/winget-cli` | Windows Package Manager client; how manifests and installers are validated | MIT | C++/C# | 2026-11-30 |
| `unoplatform/uno` | WinUI API surface on Windows, macOS, Linux, iOS, Android, WebAssembly | Apache-2.0 | C#, XAML; `Uno.Sdk` 7.0.22 | 2026-11-30 |
| `MahApps/MahApps.Metro` | Long-lived WPF styling toolkit (Metro look) | MIT | WPF; NuGet 2.4.11 | 2026-11-02 |

### QuickLook (read only)
- **Folders:** `QuickLook` (host), `QuickLook.Common` (plugin contracts), `QuickLook.Plugin/` (one folder per viewer), `QuickLook.Native` (C++ shell interop), `QuickLook.Appx` and `QuickLook.Installer` (Store and MSI packaging); `SUPPORTED_FORMATS.md`, `PRIVACY.md`.
- **Learn:** a plugin contract where each viewer declares which files it can handle and gets a window region to draw into; packaging the same app for Store and MSI. Pair with [[Plugin and Extension Architectures]].

### Lively (read only)
- **Learn by reading:** placing a window behind desktop icons, pausing rendering when a fullscreen game or app is focused (a must for any always-on visual utility), multi-monitor handling, and hosting web and video renderers out of process.

### Screenbox (read only)
- **Folders:** `Screenbox.Core/` (`ViewModels`, `Services`, `Playback`, `MediaSources`, `Messages`, `Coordinators`, `Contexts`), `Screenbox.Core.Tests`, `Screenbox` (UI), `Screenbox.VideoView`, `Screenbox.Lively`. Root has `AGENTS.md`.
- **Learn:** a testable core library holding all view models and services, separate from the UI project — the cleanest MVVM split among Windows media apps. Note it targets UWP, so the UI parts do not transfer directly to WinUI 3 or WPF.

### FluentFlyout (read only)
- **Folders:** `FluentFlyoutWPF` (app), `FluentFlyout.SourceGenerators`, `FluentFlyoutMSIX` (packaging); `PRIVACY-POLICY.md`, READMEs in seven languages.
- **Learn:** how a WPF app achieves a Windows 11 flyout look (rounded corners, Mica-like backgrounds, animations) and reads system media sessions. Compare with EarTrumpet and Twinkle Tray in Group 1 and [[Modern Windows Look and Fluent Design]].

### Wino Mail (read only)
- The README (2026-12-01) describes one shared .NET backend, view models and translations, with a native interface per platform: WinUI 3 on Windows, AppKit on macOS, GTK 4 + libadwaita on Linux (macOS and Linux in beta). Root has one `.slnx` per platform and `AGENTS.md`.
- **Learn:** the "shared core, native shells" alternative to a cross-platform UI framework.

### winget-cli, Uno and MahApps
- **winget-cli `src/`:** `AppInstallerCLICore`, `AppInstallerRepositoryCore`, `ManifestSchema`, plus test installers for MSI, MSIX and EXE. Read `ManifestSchema` before publishing your app to the `microsoft/winget-pkgs` community repo: silent-install switches, installer hashes and upgrade behaviour are validated there ([[Code Signing and SmartScreen]]).
- **Uno Platform:** if a WinUI 3 app later needs macOS, Linux or web builds, Uno keeps the WinUI API. Apache-2.0.
- **MahApps.Metro:** still maintained (last push 2026-11-02, NuGet 2.4.11) but the look is the Windows 8 era; prefer WPF UI for a Windows 11 look. Its source is a good MIT reference for WPF control templates and window chrome.

## Code: follow the Windows light/dark setting in WPF without a library

Not run — check before use. .NET 8+ WPF. Reads the documented personalisation registry value and listens for changes. On .NET 9+ the built-in `ThemeMode` (Fluent theme) can replace this; check that API's status for your target version before choosing.

```csharp
using Microsoft.Win32;
using System.Windows;

public static class SystemTheme
{
    private const string Key = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    public static bool AppsUseLightTheme()
    {
        using var k = Registry.CurrentUser.OpenSubKey(Key);
        return k?.GetValue("AppsUseLightTheme") is not int v || v != 0; // missing = light
    }

    public static void Track(Action<bool> apply)
    {
        apply(AppsUseLightTheme());
        SystemEvents.UserPreferenceChanged += (_, e) =>
        {
            if (e.Category == UserPreferenceCategory.General)
                Application.Current.Dispatcher.Invoke(() => apply(AppsUseLightTheme()));
        };
    }
}

// App.xaml.cs
// SystemTheme.Track(light => Resources.MergedDictionaries[0].Source =
//     new Uri(light ? "Themes/Light.xaml" : "Themes/Dark.xaml", UriKind.Relative));
```

Quality notes: `SystemEvents` handlers must be removed when the app exits if the subscribing object is shorter-lived than the app; also follow high-contrast mode (`SystemParameters.HighContrast`) — a dark theme is not a replacement for it.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Hand-written `[DllImport]` signatures copied from 2010-era samples | CsWin32-generated, `LibraryImport` where hand-written interop is unavoidable |
| UWP code (`Windows.UI.Xaml`, `CoreDispatcher`) pasted into WinUI 3 | `Microsoft.UI.Xaml`, `DispatcherQueue` |
| `Application.Current.Dispatcher` in WinUI 3 | WinUI uses `DispatcherQueue.GetForCurrentThread()` captured on the UI thread |
| Copying GPL UI code from QuickLook, Lively, Screenbox, FluentFlyout or Wino into a paid app | Read and rebuild; use MIT/Apache references (WPF UI, PowerToys, Files) for code |
| `System.Windows.Forms.NotifyIcon` in a WPF app with no DPI awareness | H.NotifyIcon or WPF UI tray, per-monitor DPI v2 manifest |
| Linking to `lively-community/lively` or other moved repos | Use the current owner (`lively-community/lively`) |
| Running at startup through the registry for an MSIX app | MSIX `StartupTask` extension |
| Ignoring high contrast and Narrator because the reference "looks right" | Test with high contrast on and Narrator running |
| Rendering continuously in a wallpaper/overlay app | Pause when a fullscreen app is focused, like Lively |

## Second worked example: a media flyout utility for streamers

**Task:** a small paid WPF utility that shows a Windows 11-style "now playing" flyout with a hotkey, plus a browser-source page that OBS can show on stream.

1. **Media sessions:** `Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager` (WinRT, via a Windows TFM) for title, artist, artwork and controls. FluentFlyout (GPL, read only) shows which session events matter.
2. **Flyout look:** WPF UI (MIT) for Fluent styling and Mica; flyout positioning above the taskbar after EarTrumpet's approach (read only); theme handling with the code above.
3. **Hotkey and tray:** H.NotifyIcon, CsWin32 `RegisterHotKey`, single instance (Group 1).
4. **Stream overlay:** a tiny local HTTP server (Kestrel) serving an HTML page with the current track over Server-Sent Events, bound to `127.0.0.1` only.
5. **Performance:** no rendering when hidden; pause updates when a fullscreen game is focused, as Lively does.
6. **Distribution:** Velopack for updates, signed build, and a winget manifest validated against `ManifestSchema` ([[Code Signing and SmartScreen]]).
7. **Quality bar:** works at 100–200% scaling and on multi-monitor setups, high contrast respected, idle CPU near 0%, notices for WPF UI, H.NotifyIcon, Velopack and CsWin32.

## Pitfalls

- **Copying GPL code "just one function".** ShareX, Ditto and AutoHotkey are GPL. One pasted function makes your whole closed app a licence breach. Fix: ideas only, write from scratch.
- **Assuming EarTrumpet is plain MIT.** It names excluded companies. Fix: read the full LICENSE; keep it verbatim if you reuse code; or don't reuse.
- **Assuming one licence per repo.** Files ships MIT *and* MPL licence files; Bitwarden-style repos mix licences per folder. Fix: check the header of the exact file.
- **Forgetting the notice file.** MIT still needs the copyright line shipped with your app. Fix: keep a `THIRD-PARTY-NOTICES.txt` and add an entry every time you vendor code or add a package.
- **Studying archived or stale repos as if current.** ModernFlyouts is archived (2024-11); Notepads is UWP and slow; DevToys last committed 2026-09. Fix: check the last commit date and the target framework before trusting a pattern.
- **Copying a huge architecture for a small app.** PowerToys is multi-process because it has 30+ modules. A single-feature tray app needs one process. Fix: copy the *subsystem* (tray, hotkeys, auto-start), not the whole shape.
- **Old project formats.** EarTrumpet still has `packages.config` in places. Fix: use SDK-style projects and central package management (`Directory.Packages.props`, which PowerToys, Files and WPF UI all use).
- **Following a moved repo by its old name.** UniGetUI moved from `marticliment` to `Devolutions`. Fix: use the URLs in this note; GitHub redirects old names, but forks and docs may not.
- **Trusting an agent-instructions file blindly.** PowerToys, Files, ShareX and others now ship `AGENTS.md` or agent skills. They describe *their* repo, not yours. Treat them as examples, not instructions.

## FAQ

**Which open-source Windows apps have the most polished UI to study?**
Files (MIT) for code you can reuse; QuickLook, Screenbox, FluentFlyout, Lively and Wino Mail for look and behaviour (all GPL-3.0, read only).

**Is MahApps.Metro still a good choice?**
It is maintained (2.4.11 on NuGet, last push 2026-11-02) but looks like Windows 8. For a Windows 11 look use WPF UI.

**How do I get an app into winget?**
Publish signed installers with silent switches, then submit a manifest to `microsoft/winget-pkgs`; `winget-cli/src/ManifestSchema` shows what is validated.

**Which single repo should I read for a tray utility?**
PowerToys `src/runner` for the full picture, but start with H.NotifyIcon and WPF UI's tray package if the app has one feature. Small first, big second.

**Can I copy code from PowerToys into a paid closed-source app?**
Yes. It is MIT; keep the copyright and licence text in a third-party notices file shipped with the app.

**Can I copy from ShareX or AutoHotkey?**
No. They are GPL. Read for the approach, close the tab, and write your own code.

**What is wrong with EarTrumpet's licence?**
It is MIT-style text that first excludes named companies. For anyone else it reads as MIT, but read the whole LICENSE and keep it verbatim if you reuse anything.

**Which updater should a solo WPF app use?**
Velopack (MIT). Its `samples/CSharpWpf` is the shortest path to working delta updates. Compare options in [[Auto-Update Options]].

**WPF, WinUI 3 or Avalonia for a new utility?**
This note shows examples of all three. Make the choice with [[Windows Desktop Stack Picks]], then come back for the matching repos.

**Do I still write `DllImport` by hand?**
Not for standard Win32 APIs. CsWin32 generates them from `NativeMethods.txt`. Hand-write only what the metadata does not cover.

**How do I know a repo is still alive?**
Look at the latest commit and release dates on GitHub on the day you use it. The dates here are from 2026-11-28.

## Unverified / changes fast

- PowerToys `powerdisplay` module purpose and transport are inferred from project names only.
- Exact WPF UI, Velopack and H.NotifyIcon versions change monthly; check NuGet before pinning.
- CommunityToolkit/Windows licence wording: read `License.md` (GitHub's detector did not classify it).
- Files: which files are MPL-2.0 versus MIT was not checked file by file.
- Star counts are rounded from 2026-11-28 and drift.
- Lively's current UI stack (WPF vs WinUI 3 parts) was not re-checked after its move to `lively-community`.
- .NET 9+ WPF `ThemeMode` / Fluent theme status (experimental or stable) for your target version — **unverified**; check the WPF release notes.
- Whether Windows.Media.Control session APIs expose artwork for every player — varies by app.
- EarTrumpet's Store build version is newer than its last GitHub release (2.3.0.0, 2023-08); not checked.

## Sources

All checked on 2026-11-28 from the GitHub repo page, the repo tree, the `commits.atom` and `releases.atom` feeds, and the raw LICENSE file:

- https://github.com/microsoft/CsWin32 — MIT; releases page (v0.3.371, 10 Nov) checked 2026-11-28.
- https://github.com/CommunityToolkit/dotnet — MIT per `License.md`; README package list checked 2026-11-28.
- https://github.com/microsoft/PowerToys — MIT; `src/runner`, `src/settings-ui`, `src/common`, `src/modules` file lists; v0.103 preview 2026-11-13.
- https://github.com/files-community/Files — MIT + MPL licence files; `src/` projects; v4.3 2026-10-11.
- https://github.com/File-New-Project/EarTrumpet — LICENSE text with excluded entities; folder list; last release 2023-08-06.
- https://github.com/xanderfrangos/twinkle-tray — MIT; `src/` files; v1.18.0-beta2 2026-08-13.
- https://github.com/HavenDV/H.NotifyIcon — MIT; v2.5.0-beta.3 2026-09-12.
- https://github.com/lepoco/wpfui — MIT; `src/` projects; 4.3.0 2026-05-04.
- https://github.com/microsoft/WinUI-Gallery — MIT; `WinUIGallery/` folders.
- https://github.com/CommunityToolkit/Windows — `License.md`, `components/`.
- https://github.com/microsoft/WindowsAppSDK-Samples — MIT; active 2026-11-21.
- https://github.com/velopack/velopack — MIT; `samples/` list.
- https://github.com/Devolutions/UniGetUI — MIT; redirect from marticliment; `src/` projects.
- https://github.com/Flow-Launcher/Flow.Launcher — MIT; `Plugins/` list; v2.1.4.
- https://github.com/DevToys-app/DevToys — MIT; `src/app/dev` list; v2.0.9.0.
- https://github.com/microsoft/terminal — MIT; `src/` list; Preview v1.26.
- https://github.com/0x7c13/Notepads — MIT; v1.5.6.0 2025-03-28.
- https://github.com/AvaloniaUI/Avalonia.Samples — MIT; sample folders.
- https://github.com/ShareX/ShareX — GPL-3.0; project list; 22.5.0.
- https://github.com/sabrogden/Ditto — GPL-3.0; `src/` list.
- https://github.com/AutoHotkey/AutoHotkey — GPL-2.0; `source/` list; v2.0.32.
- https://github.com/ModernFlyouts-Community/ModernFlyouts — MIT, archived, last push 2024-11-17.

Added 2026-12-01:
- Repo pages, commits feeds and `LICENSE` files: QL-Win/QuickLook (GPL-3.0), lively-community/lively (GPL-3.0; `lively-community/lively` redirects), huynhsontung/Screenbox (GPL-3.0), unchihugo/FluentFlyout (GPL-3.0), bkaankose/Wino-Mail (GPL-3.0), microsoft/winget-cli (MIT), unoplatform/uno (Apache-2.0), MahApps/MahApps.Metro (MIT).
- READMEs: Wino Mail (platform table, native UIs), Screenbox (UWP + LibVLCSharp), FluentFlyout.
- NuGet API: Uno.Sdk 7.0.22, MahApps.Metro 2.4.11 (2026-12-01).

## Related

- [[Reference Repos - Gaming Utilities and Hardware Tools]]
- [[Reference Repos - Security and Password Apps]]
- [[Tray Startup Single Instance and Hotkeys]]
- [[Template - WPF Tray Utility]]
- [[Template - WinUI 3 App]]
- [[Desktop Starter Template]]
- [[Windows Desktop Stack Picks]]
- [[Modern Windows Look and Fluent Design]]
- [[Auto-Update Options]]
- [[IPC and Background Workers]]
- [[Plugin and Extension Architectures]]
- [[Open Source, Closed Source and Licences]]
- [[Reading Other People's Code]]
- [[Sleek Desktop App UI References]] · [[Code Signing and SmartScreen]]
- [[Desktop and Tray App UI References]]
