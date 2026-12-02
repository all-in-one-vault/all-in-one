---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, stack-choice, cross-platform]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Tauri 2, Electron, Avalonia 12, Uno Platform 6, .NET MAUI 10/11, Qt 6.12 LTS and Flutter desktop compared as of 2026-11: versions, size, RAM, language, licensing, native access, tray/hotkey/update/signing story per OS, and which one to pick for each kind of app."
use-when: ["an app must run on Windows plus macOS and/or Linux", "choosing between Tauri and Electron", "choosing between Avalonia, Uno and .NET MAUI for a C# app", "checking a framework's licence before selling an app", "planning tray, global hotkeys, auto-update and signing on three OSes"]
stack: [tauri, rust, electron, typescript, avalonia, uno-platform, dotnet-maui, csharp, qt, cpp, pyside6, flutter, dart]
level: intermediate
verified: 2026-11-27
---

# Cross-Platform Desktop Frameworks Compared

The Windows-only picks (WPF, WinUI 3, Win32/C++) are in [[Windows Desktop Stack Picks]]. This note is for when **macOS and/or Linux are real targets**, or when you want a stack that could get there later. It covers the seven frameworks worth considering in late 2026 and how each handles the things utilities need: tray, global hotkeys, single instance, auto-update, signing and packaging. OS packaging details (notarization, DMG, AppImage, Flatpak) are in [[macOS and Linux Packaging Basics]].

> [!summary] TL;DR
> - **Web UI, small download, security-sensitive core → Tauri 2** (2.12.x, 2026-11). Rust backend, system WebView, official plugins for tray, updater, single instance, autostart, global shortcuts, deep links. Best fit for a cross-platform **security app** such as a 2FA authenticator or file encryptor.
> - **Web UI, maximum ecosystem and identical rendering everywhere → Electron** (45.5.0 on 2026-11-24, Chromium 156). Accept ~100 MB+ downloads and high RAM; never for an always-on tray tool.
> - **C#/XAML and a native-ish desktop app on all three OSes → Avalonia 12** (stable 2026-04-07, .NET 10). The most mature .NET desktop option for macOS + Linux.
> - **C# and you also want WinUI-API compatibility or a web target → Uno Platform 6** (6.6, 2026-08). **.NET MAUI** (10 and 11) only if you already ship MAUI mobile: no official Linux desktop.
> - **C++ or Python with long-term support → Qt 6.12 LTS** (2026-09-30). Check LGPL vs commercial licence before selling.
> - **Flutter desktop** (3.50 stable listed 2026-11) only if you already have a Flutter mobile app.

## Use this note when
- A new app must run on macOS or Linux as well as Windows.
- You are torn between Tauri and Electron, or between Avalonia, Uno and MAUI.
- You need to know whether tray icons, global hotkeys and auto-update work on every OS in a framework.
- You are checking a framework's licence before you charge money.

Read instead:
- Windows-only app → [[Windows Desktop Stack Picks]] (WPF/WinUI are better there).
- General stack thinking, mobile and web → [[Choosing an App Stack]], [[Web and Desktop Frameworks]], [[Mobile Frameworks]].
- Companion apps that share code with a phone app → [[Cross-platform Companion Apps]].
- Packaging and signing per OS → [[macOS and Linux Packaging Basics]], [[Code Signing and SmartScreen]].

## Versions and status (checked 2026-11)

| Framework | Current version | Release rhythm | Language | Rendering | Licence |
|---|---|---|---|---|---|
| **Tauri 2** | `tauri` crate 2.12.7, `@tauri-apps/cli` 2.12.6 (both 2026-11-18). 2.0 stable since 2024-10 | Minor every few months, patches often | Rust backend + any web front end (TS/React/Svelte/Vue/Solid) | System WebView: WebView2 (Windows), WKWebView (macOS), WebKitGTK (Linux) | MIT / Apache-2.0 |
| **Electron** | 45.5.0 (2026-11-24), Chromium 156, Node 24.22. Stable lines listed: 43, 44, 45. Prerelease 46 | New major about every 8 weeks; latest 3 majors supported | JS/TS (Node main process + Chromium renderer) | Bundled Chromium | MIT |
| **Avalonia 12** | 12.0 stable 2026-04-07; patches on 12.1.x (12.1.4 seen) | Majors yearly-ish, frequent patches | C# / F#, XAML (WPF-like) | Skia (own renderer, SkiaSharp 3.0) | MIT core; paid Dev Tools / XPF |
| **Uno Platform 6** | 6.6 (6.6.184, 2026-08-06) | Minor every ~3 months | C#, WinUI XAML / C# Markup | Skia renderer (default) or native | Apache-2.0 core; Uno Platform Studio paid tiers |
| **.NET MAUI** | MAUI 11 (11.0.10, 2026-11-11, supported to 2028-05-09) and MAUI 10 (10.0.130, supported to 2027-05-11) | Ships with each .NET | C#, XAML | Native controls: WinUI 3 on Windows, Mac Catalyst on macOS | MIT |
| **Qt 6.12 LTS** | 6.12 LTS 2026-09-30, 6.12.1 2026-11-24 | Minor every ~6 months; LTS every few minors | C++ (Widgets/QML), Python via PySide6 | Own renderer (RHI) + native styles | LGPLv3 / GPL / commercial |
| **Flutter desktop** | 3.50 is the newest stable listed on the release-notes page (2026-11) | Quarterly-ish stables | Dart | Own renderer (Impeller/Skia) | BSD-3 |

## Comparison table

Sizes and RAM are **rough, unverified ranges** for a small app (a few screens, tray icon, settings). Measure your own builds with the method in [[Windows Desktop Stack Picks]] before quoting numbers.

| | Tauri 2 | Electron | Avalonia 12 | Uno 6 | .NET MAUI | Qt 6.12 | Flutter |
|---|---|---|---|---|---|---|---|
| Installer size (Windows) | ~3–10 MB | ~80–150 MB | ~30–70 MB self-contained | ~30–80 MB | ~40–80 MB | ~20–60 MB | ~15–30 MB |
| Idle RAM | Low-medium (+ WebView processes) | High (150–300 MB) | Medium | Medium | Medium | Low-medium | Medium |
| Cold start | Fast | Medium-slow | Medium (fast with NativeAOT) | Medium | Medium | Fast | Fast |
| Looks native? | No (web UI you style) | No (web UI) | No (Fluent/Simple themes, consistent everywhere) | WinUI look everywhere | Yes on each OS (native controls) | Close (native styles) | No (Material/Cupertino; community Fluent) |
| Same pixels on all OSes? | No (different WebView engines) | Yes | Yes | Yes (Skia) | No | Mostly | Yes |
| Linux desktop | Yes (WebKitGTK) | Yes | Yes (X11; Wayland in private preview) | Yes (X11/Wayland via Skia, **unverified** detail) | **No official support** | Yes | Yes |
| Tray icon | Official (`tray-icon` feature) | Built in (`Tray`) | Built in (`TrayIcon`) | Via platform code (**unverified** built-in) | Community / platform code | Built in (`QSystemTrayIcon`) | Community plugins |
| Global hotkeys | Official plugin `global-shortcut` | Built in (`globalShortcut`) | Platform code / community | Platform code | Platform code | Platform code (QHotkey etc.) | Community plugins |
| Single instance | Official plugin | Built in (`app.requestSingleInstanceLock`) | DIY (mutex/pipe or socket) | DIY | DIY / WinUI `AppInstance` on Windows | `QLocalServer` / QtSingleApplication | Community plugin |
| Auto-update | Official `updater` plugin (signed manifests) | `electron-updater` / Squirrel / update.electronjs.org | Velopack (Win/macOS/Linux) | Velopack / Store | Store / Velopack (Windows) | Qt Installer Framework / Velopack / Sparkle | Community / Velopack (**unverified**) |
| Mobile too? | Yes (iOS/Android, 2.0+) | No | Yes (iOS/Android first-class in 12) | Yes + WebAssembly | Yes (main purpose) | Yes | Yes (main purpose) |
| Learning curve | Medium-high (Rust + web) | Low for web devs | Medium (WPF devs feel at home) | Medium (WinUI devs feel at home) | Medium | High (C++) / Low-medium (PySide6) | Medium (Dart) |

## Framework notes

### Tauri 2
- **What it is:** a Rust core process that owns the window and the OS, and a front end rendered in the system WebView. The two talk through commands (`#[tauri::command]`) and events.
- **Security model:** capabilities. Every plugin command must be allowed in `src-tauri/capabilities/*.json` (for example `global-shortcut:allow-register` is off by default). A good fit for security apps such as a 2FA authenticator or file encryptor: keep all crypto in Rust commands and send only individual decrypted fields to the WebView, never the whole decrypted store ([[Local Data Storage and Encryption]]).
- **Official plugins utilities need:** tray (core feature), `single-instance` (register it first), `global-shortcut`, `autostart`, `updater`, `deep-link` (on Windows enable the single-instance `deep-link` feature or each link starts a new process), `store`, `window-state`, `log`, `notification`, `clipboard-manager`, `process`.
- **WebView differences are the main risk:** WebView2 (Chromium) on Windows, WKWebView (Safari engine) on macOS, WebKitGTK on Linux. CSS and JS features differ; test all three. Linux WebKitGTK is the weakest (GPU and font issues are common, **unverified** current state).
- **Updater:** signs update bundles with its own key pair (separate from OS code signing). Keep the private key in CI secrets; losing it means users can't update.
- **Mica/Acrylic on Windows:** `windowEffects` (`mica`, `tabbed`, `acrylic`) with a transparent window. macOS vibrancy via the same API.
- **Rust help:** [[Rust for App Developers]].

### Electron
- **What it is:** Node.js main process + Chromium renderers, both bundled. Identical rendering on every OS, the biggest ecosystem, and the heaviest footprint.
- **Release treadmill:** a new major roughly every 8 weeks and only the latest three supported (43/44/45 in 2026-11). Each major is a Chromium + Node bump; budget time every two months or you fall out of security support.
- **Security baseline:** `contextIsolation: true` (default), `sandbox: true`, `nodeIntegration: false`, a strict CSP, a minimal `contextBridge` preload, and Electron **Fuses** (disable `RunAsNode`, enable ASAR integrity, `OnlyLoadAppFromAsar`).
- **Built in:** `Tray`, `globalShortcut`, `app.requestSingleInstanceLock()`, `app.setLoginItemSettings()` (autostart on Windows/macOS), `Notification`, `backgroundMaterial: 'mica'` (Windows 11 22H2+), macOS `vibrancy`.
- **Packaging:** Electron Forge (official) or electron-builder. electron-builder v27 renamed Windows signing config to `win.sign` (**unverified** for later majors).
- **When it's right:** rich editor-style productivity apps by a web developer. **When it's wrong:** anything that sits in the tray all day, overlays, anything you sell on "lightweight".

### Avalonia 12
- **What it is:** a WPF-like XAML framework with its own Skia renderer, so the UI looks the same on Windows, macOS, Linux, iOS, Android and WebAssembly.
- **Avalonia 12 (2026-04-07):** targets .NET 10 and SkiaSharp 3.0. Big rendering and binding performance gains, Android start-up improvements (NativeAOT start-up quoted at 460 ms vs 1,960 ms), the first native Linux accessibility backend in a .NET UI framework (AT-SPI2), page-based navigation controls (`ContentPage`, `DrawerPage`, `CarouselPage`, `TabbedPage`), `PipsPager`, themeable client-side window decorations, new Dispatcher APIs, overhauled focus management, and an **open-source native WebView**.
- **Breaking changes in 12:** data validation moved to the base `Control` class; `SystemDecorations` renamed `WindowDecorations`; obsolete APIs removed; Direct2D1 backend, Tizen, `Avalonia.Browser.Blazor` and netstandard2.0 (in most packages) dropped; `BinaryFormatter` usage removed. Read the breaking-changes page before upgrading from 11.
- **Wayland:** groundwork done, but in a **limited private preview** with partners in 2026-04 — X11 (XWayland) is what most Linux users get today.
- **Licensing:** the core is MIT. The "Accelerate" bundle brand is being retired/reworked; Dev Tools remain paid. **Avalonia XPF** (run existing WPF apps on macOS/Linux) is a separate commercial product.
- **Tray:** `TrayIcon` in `Application` XAML works on all three desktops. Global hotkeys are platform code (Win32 `RegisterHotKey`, macOS Carbon/`NSEvent` monitors, Linux X11 grabs) — no first-party API.
- **Update/packaging:** Velopack supports Windows, macOS and Linux (AppImage-style on Linux) from one `vpk` CLI.
- **Code reuse:** the same CommunityToolkit.Mvvm view models as WPF ([[MVVM and Dependency Injection]]).

### Uno Platform 6
- **What it is:** an implementation of the **WinUI 3 API** that runs on Windows, macOS, Linux, iOS, Android and WebAssembly, with a Skia renderer by default (native rendering optional).
- **Timeline:** 6.0 in 2025-05; 6.3 (2025-10) previewed .NET 10 and dropped .NET 8; 6.4 (2025-11) brought .NET 10 day-0 support and Uno Platform Studio 2.0 (AI assistant); **6.6 (2026-08)** cut XAML boilerplate, widened WinUI API coverage (projections, geometry transforms, text highlighting, spell checking, flyouts, clipboard, drag and drop, WebView2), and added screen-reader support for Skia-rendered apps.
- **When it's right:** you know WinUI, want one codebase that also has a web (WASM) version, or you're porting a UWP/WinUI app.
- **When it's wrong:** a small tray utility — the runtime is heavier than you need.
- **Licensing:** core is Apache-2.0; Uno Platform Studio (Hot Design, AI tooling) has paid tiers (**unverified** current pricing).

### .NET MAUI (10 and 11)
- **What it is:** Microsoft's cross-platform UI over native controls. On Windows it **is WinUI 3** (through the Windows App SDK); on macOS it is **Mac Catalyst** (an iPad-style app on the Mac). **No official Linux desktop.**
- **Versions:** MAUI 11 shipped with .NET 11 on 2026-11-10 (supported to 2028-05-09); MAUI 10 (10.0.130) is supported to 2027-05-11. MAUI follows an 18-month support window per version.
- **When it's right:** you are already shipping a MAUI phone app and want a desktop build from the same code.
- **When it's wrong:** desktop-first apps. Tray, global hotkeys, multi-window and custom title bars all mean per-platform code, and Mac Catalyst apps don't feel like Mac apps.

### Qt 6.12 LTS
- **What it is:** a C++ framework with Widgets (classic desktop) and QML/Qt Quick (modern, GPU-rendered), with PySide6 as the official Python binding.
- **Versions:** Qt 6.12 is the current **LTS** (2026-09-30); 6.12.1 on 2026-11-24. LTS gets extended support for commercial licensees (open-source LTS patch policy **unverified**).
- **Licensing — read this before selling:**
  - **LGPLv3** (most modules): you may sell closed-source apps if you link Qt **dynamically**, ship the licence, and let users replace the Qt libraries. Static linking or locked-down devices need care.
  - Some modules are **GPL-only** or commercial-only (check each module you use).
  - **Commercial licence**: per-developer subscription (pricing **unverified**); needed for static linking without obligations, some tools, and some modules.
  - PySide6 is LGPL too.
- **Built in:** `QSystemTrayIcon`, `QLocalServer`/`QLocalSocket` for single instance, `QSettings`, good native styles (including a Windows 11 style in Qt 6). Global hotkeys need platform code or a library like QHotkey.
- **Packaging:** `windeployqt`, `macdeployqt`, `linuxdeploy`/AppImage, or Qt Installer Framework (with its own updater).

### Flutter desktop
- **What it is:** Google's Dart UI toolkit with its own renderer. Windows, macOS and Linux desktop are stable; 3.50 is the newest stable on the release-notes page (checked 2026-11).
- **Gaps for utilities:** tray, global hotkeys, single instance, launch at login and auto-update all come from community plugins of varying quality. Multi-window support status: **unverified**.
- **When it's right:** you already have a Flutter mobile app and want a desktop companion ([[Mobile Companion Apps Build Guide]]).

## Decision guide

| If… | Pick | Why not the others |
|---|---|---|
| Security app (2FA authenticator, file encryptor) on Windows + macOS (+ Linux) | **Tauri 2** with a Rust crypto core | Electron puts Node and Chromium in the trust base; MAUI has no Linux; Avalonia is fine but crypto stays in .NET |
| Gaming utility that reads GPU state or changes display settings | **Stay Windows-only** (WPF + WPF-UI) | GPU vendor and display APIs are vendor- and OS-specific anyway ([[GPU Vendor Wrapper Design]]) |
| Productivity app you want to sell on Windows + Mac, C# skills | **Avalonia 12** | Mature desktop story on macOS and Linux; same MVVM code as WPF |
| Same, but you want a web version from the same code | **Uno Platform 6** | Avalonia's browser target exists but Uno's WinUI API + WASM story is its focus |
| Rich editor UI, web developer, size doesn't matter | **Electron** | Biggest ecosystem, identical rendering |
| Rich editor UI, but "lightweight" is a selling point | **Tauri 2** | 10x smaller download; test three WebView engines |
| Existing MAUI phone app needs a desktop build | **.NET MAUI** | Code sharing; accept no Linux |
| Existing Flutter phone app needs a desktop build | **Flutter** | Code sharing; check plugins for tray/hotkeys first |
| Hardware/vendor tool in C++, long support needed | **Qt 6.12 LTS** | LTS, native styles, C++; budget a commercial licence if LGPL doesn't fit |
| Internal tool in Python that must run on three OSes | **PySide6 (Qt)** | Port before selling; onefile builds trigger antivirus ([[Antivirus False Positives]]) |
| Tiny always-on tray helper on all three OSes | **Tauri 2** (or a native app per OS) | Lowest RAM of the cross-platform options |

```mermaid
flowchart TD
    A[Must run on macOS and/or Linux] --> B{UI technology you know?}
    B -- Web --> C{Size / RAM a selling point?}
    C -- Yes --> TA[Tauri 2]
    C -- No --> EL[Electron]
    B -- C# / XAML --> D{Need mobile or web from same code?}
    D -- Existing MAUI mobile app --> MA[.NET MAUI - no Linux]
    D -- Web WASM too --> UN[Uno Platform 6]
    D -- Desktop first --> AV[Avalonia 12]
    B -- C++ or Python --> QT[Qt 6.12 LTS / PySide6]
    B -- Dart --> FL[Flutter desktop]
```

## Picks by app type

| App | Pick | Notes |
|---|---|---|
| Windows tray tool (clipboard history, audio switcher, focus timer) | **Windows-only WPF** | Cross-platform buys nothing when the features are Windows shell and Core Audio APIs. See [[Tray Utilities and Background Helpers Build Guide]] |
| Notes / markdown app | **Tauri 2** (web editor components, small download) or **Avalonia 12** for a C# team | Keep storage, Markdown parsing and sync in a portable core; see the worked example below |
| 2FA authenticator or file encryptor | **Tauri 2 + Rust core** if macOS is planned; otherwise Rust core under WPF/WinUI | Crypto in Rust commands; the WebView never sees all the secrets at once. See [[TOTP Authenticator Build Guide]] |
| Productivity apps to sell | **Avalonia 12** if Mac buyers matter, else WinUI 3/WPF | Mac users pay for utilities; Linux users mostly don't (**unverified** generalisation) |
| Companion apps for games | Tauri 2 or Flutter (if there is a phone app) | See [[Gaming Companion and Creator Economy Teardowns]] |

## Tray, hotkeys, single instance and update per framework

| Need | Tauri 2 | Electron | Avalonia 12 | Qt 6 |
|---|---|---|---|---|
| Tray icon + menu | `TrayIconBuilder` (feature `tray-icon`) | `new Tray(icon)` + `Menu.buildFromTemplate` | `<TrayIcon.Icons>` in `App.axaml` | `QSystemTrayIcon` + `QMenu` |
| Global hotkey | `tauri-plugin-global-shortcut` | `globalShortcut.register('CommandOrControl+Shift+K', fn)` | Platform code per OS | QHotkey or platform code |
| Single instance | `tauri-plugin-single-instance` (register first) | `app.requestSingleInstanceLock()` + `second-instance` event | Mutex + named pipe (Windows), Unix socket (macOS/Linux) | `QLocalServer` |
| Start at login | `tauri-plugin-autostart` | `app.setLoginItemSettings({ openAtLogin: true })` (Windows/macOS) | Run key / LaunchAgent / XDG autostart `.desktop` | Same as Avalonia |
| Deep links `myapp://` | `tauri-plugin-deep-link` | `app.setAsDefaultProtocolClient('myapp')` | Registry / `Info.plist` / `.desktop` `MimeType` | Same as Avalonia |
| Auto-update | `tauri-plugin-updater` (signed JSON manifest) | `electron-updater` (GitHub/S3/generic) | Velopack | Velopack / Qt Installer Framework / Sparkle (macOS) |
| Notifications | `tauri-plugin-notification` | `new Notification({...})` | Platform code / community | `QSystemTrayIcon::showMessage` |

Windows-specific registration details (Run key, protocol keys, AppData folders) are in [[Windows Paths Registry and Protocol Handlers Reference]]; the Windows tray/hotkey implementation in C# is in [[Tray Startup Single Instance and Hotkeys]].

## Signing and packaging per OS (summary)

| OS | Signing | Typical formats | Notes |
|---|---|---|---|
| Windows | Authenticode: Artifact Signing (orgs in US/CA/EU/UK/AU/NZ/JP/KR/SG/CH/NO/IL; **individuals US/Canada only**, from $9.99/month) or OV cert in a cloud HSM (max 460 days since 2026-03-01) | NSIS / MSI / MSIX / Velopack Setup.exe | EV no longer bypasses SmartScreen. See [[Code Signing and SmartScreen]] |
| macOS | Apple Developer ID (Apple Developer Program, $99/yr, **unverified** 2026 price) + **notarization** (`notarytool`) + stapling; hardened runtime | `.dmg`, `.pkg`, `.app` in a zip | Unnotarized apps are blocked by Gatekeeper by default |
| Linux | Usually unsigned binaries; repos sign packages (GPG); Flatpak/Snap stores sign | AppImage, Flatpak (Flathub), Snap, `.deb`/`.rpm` | Pick one or two formats; AppImage + Flatpak covers most users |

Full steps: [[macOS and Linux Packaging Basics]].

## Code

### Tauri 2: tray + single instance + global shortcut (Rust side)

Not run — check before use.
```rust
// src-tauri/src/lib.rs
// Cargo.toml: tauri = { version = "2", features = ["tray-icon"] }
//             tauri-plugin-single-instance = "2"
//             tauri-plugin-global-shortcut = "2"
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

pub fn run() {
    tauri::Builder::default()
        // Single instance MUST be the first plugin registered.
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let open = MenuItem::with_id(app, "open", "Open", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;

            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "quit" => app.exit(0),
                    "open" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    _ => {}
                })
                .build(app)?;

            let toggle = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyK);
            app.global_shortcut().on_shortcut(toggle, |app, _sc, event| {
                if event.state() == ShortcutState::Pressed {
                    if let Some(w) = app.get_webview_window("main") {
                        let visible = w.is_visible().unwrap_or(false);
                        let _ = if visible { w.hide() } else { w.show() };
                    }
                }
            })?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```
Grant the plugin in `src-tauri/capabilities/default.json` (for example `"global-shortcut:allow-register"`) if the front end registers shortcuts too. Plugin API names follow the Tauri 2 docs; re-check against 2.12 (**unverified** exact signatures).

### Electron: tray + single instance + global shortcut (main process)

Not run — check before use.
```ts
// main.ts
import { app, BrowserWindow, Tray, Menu, globalShortcut, nativeImage } from "electron";
import path from "node:path";

let win: BrowserWindow | null = null;
let tray: Tray | null = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) { win.show(); win.focus(); }
  });

  app.whenReady().then(() => {
    win = new BrowserWindow({
      width: 900, height: 600, show: false,
      backgroundMaterial: "mica",            // Windows 11 22H2+
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });
    win.loadFile("index.html");
    win.on("close", (e) => { e.preventDefault(); win?.hide(); }); // close to tray

    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "tray.png")));
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Open", click: () => win?.show() },
      { label: "Quit", click: () => { win?.destroy(); app.quit(); } },
    ]));

    globalShortcut.register("CommandOrControl+Shift+K", () => {
      if (!win) return;
      win.isVisible() ? win.hide() : win.show();
    });
  });

  app.on("will-quit", () => globalShortcut.unregisterAll());
}
```

### Avalonia 12: tray icon in `App.axaml`

Not run — check before use.
```xml
<Application xmlns="https://github.com/avaloniaui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             x:Class="MyApp.App"
             RequestedThemeVariant="Default">
  <Application.Styles>
    <FluentTheme />
  </Application.Styles>
  <TrayIcon.Icons>
    <TrayIcons>
      <TrayIcon Icon="/Assets/tray.ico" ToolTipText="My App" Command="{Binding ShowCommand}">
        <TrayIcon.Menu>
          <NativeMenu>
            <NativeMenuItem Header="Open" Command="{Binding ShowCommand}" />
            <NativeMenuItemSeparator />
            <NativeMenuItem Header="Quit" Command="{Binding QuitCommand}" />
          </NativeMenu>
        </TrayIcon.Menu>
      </TrayIcon>
    </TrayIcons>
  </TrayIcon.Icons>
</Application>
```
For a tray-only start, set `desktop.ShutdownMode = ShutdownMode.OnExplicitShutdown` in `OnFrameworkInitializationCompleted` (the Avalonia equivalent of the WPF rule in [[Desktop Starter Template]]).

## Quick reference

| Framework | Create | Run dev | Build/package |
|---|---|---|---|
| Tauri 2 | `npm create tauri-app@latest` | `npm run tauri dev` | `npm run tauri build` (NSIS/MSI on Windows, `.app`/`.dmg` on macOS, AppImage/`.deb`/`.rpm` on Linux) |
| Electron (Forge) | `npm init electron-app@latest my-app -- --template=vite-typescript` | `npm start` | `npm run make` |
| Electron (builder) | add `electron-builder` | `npm start` | `npx electron-builder --win --mac --linux` |
| Avalonia 12 | `dotnet new install Avalonia.Templates` → `dotnet new avalonia.mvvm -n MyApp` | `dotnet run` | `dotnet publish -r win-x64` / `osx-arm64` / `linux-x64` then `vpk pack` |
| Uno 6 | `dotnet new install Uno.Templates` → `dotnet new unoapp -n MyApp` | `dotnet run -f net10.0-desktop` (**unverified** TFM name) | `dotnet publish -f net10.0-desktop -r <rid>` |
| .NET MAUI | `dotnet workload install maui` → `dotnet new maui -n MyApp` | `dotnet build -t:Run -f net10.0-windows10.0.19041.0` | `dotnet publish -f net10.0-maccatalyst` / Windows MSIX or unpackaged |
| Qt 6 (CMake) | Qt Creator wizard or `qt-cmake` | Qt Creator | `cmake --build` then `windeployqt` / `macdeployqt` / `linuxdeploy` |
| PySide6 | `pip install pyside6` | `python main.py` | `pyside6-deploy` (Nuitka-based) or PyInstaller (folder mode) |
| Flutter | `flutter create --platforms=windows,macos,linux my_app` | `flutter run -d windows` | `flutter build windows` / `macos` / `linux` |

## Errors and fixes

| Symptom | Framework | Cause | Fix |
|---|---|---|---|
| Blank white window on Windows 10 | Tauri | WebView2 runtime missing | Embed the WebView2 bootstrapper or offline installer in the bundle config |
| Works on Windows, broken CSS on macOS | Tauri | WKWebView lacks a feature WebView2 has | Test in Safari; add fallbacks; avoid bleeding-edge CSS |
| Second app copy opens on deep link (Windows) | Tauri | Single-instance `deep-link` feature off | Enable the feature and register single-instance first |
| `Not allowed. Command not found` / permission error from a plugin call | Tauri | Capability not granted | Add the permission to `src-tauri/capabilities/*.json` |
| App flagged "damaged and can't be opened" on macOS | Any | Not signed/notarized, or quarantine on an unsigned download | Sign with Developer ID, notarize, staple ([[macOS and Linux Packaging Basics]]) |
| `libwebkit2gtk-4.1.so.0: cannot open shared object file` | Tauri on Linux | WebKitGTK missing | Depend on it in `.deb`/`.rpm`, or ship Flatpak/AppImage with the runtime |
| Huge update every release | Electron | Full-installer updates | Enable differential updates (NSIS web/blockmap) in electron-builder |
| Security warning "Electron Security Warning (Insecure Content-Security-Policy)" in dev | Electron | No CSP | Add a strict CSP meta tag/header |
| `SystemDecorations` not found after upgrade | Avalonia 12 | Renamed | Use `WindowDecorations` |
| Validation attributes stop showing errors after upgrade | Avalonia 12 | Data validation moved to `Control` | Follow the 12 breaking-changes guide |
| Mac app looks like an iPad app | .NET MAUI | Mac Catalyst | Expected; pick Avalonia if Mac polish matters |
| LGPL compliance question from a customer | Qt / PySide6 | Static linking or no relink path | Link dynamically, ship licence texts and Qt source offer, or buy commercial |

## Worked example
**Goal:** decide whether an example notes / markdown app should be cross-platform from v1, and set the project up so the answer can change later without a rewrite.

**Step 1 — score the real requirements** (a sample plan, 2026-11):

| Requirement | Weight | Tauri 2 | Avalonia 12 | WPF/WinUI (Windows only) |
|---|---|---|---|---|
| Windows 11 first-class look | High | Medium (web UI styled to Fluent) | Medium (Fluent theme) | High |
| macOS within 12 months | Medium | High | High | None |
| Markdown editor with live preview | High | High (CodeMirror and other web editors) | Medium (AvaloniaEdit) | Medium (AvalonEdit + WebView2 preview) |
| Web-clipper browser extension (native messaging) | High | High | High | High |
| Reuse existing C# skills | Medium | Low | High | High |

An example audio-switcher tray app scores the other way: Windows-only APIs (Core Audio device enumeration and default-device switching) and a 60 MB idle budget, so it stays WPF; see [[Windows Desktop Stack Picks]].

**Step 2 — keep the logic portable whatever you pick.** Put the note storage format, Markdown parsing, search and sync in a core with no UI references. In .NET that is a `net10.0` class library (not `net10.0-windows`); in Tauri it is a Rust crate the commands call.

Not run — check before use.
```xml
<!-- src/Notes.Core/Notes.Core.csproj : must build on any OS -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <IsAotCompatible>true</IsAotCompatible>
  </PropertyGroup>
  <ItemGroup>
    <!-- no WPF, WinUI, Avalonia or Windows-only packages here -->
    <PackageReference Include="Markdig" />
  </ItemGroup>
</Project>
```

**Step 3 — prove the core is portable in CI** by building and testing it on all three runners, even before any Mac UI exists.

Not run — check before use.
```yaml
# .github/workflows/core-portability.yml
on: [push, pull_request]
jobs:
  core:
    strategy:
      matrix: { os: [windows-latest, macos-latest, ubuntu-latest] }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - run: dotnet test tests/Notes.Core.Tests -c Release
```

**Step 4 — write the decision down** (`docs/adr/0002-cross-platform.md`): "Windows UI in WinUI 3 for v1; core portable; revisit Avalonia or Tauri when macOS is funded." This stops an AI session from porting the UI early.

**Step 5 — if macOS becomes real,** add an Avalonia head over the same core, or move the core to Rust and use Tauri. Either way read [[macOS and Linux Packaging Basics]] before promising a date: notarization and a paid Apple account come first.

## Other options worth knowing (not covered in depth)

| Option | What it is | When to look at it | Caution |
|---|---|---|---|
| **Wails** (Go) | Go backend + system WebView, like Tauri for Go developers | Team already writes Go; small utilities | Smaller plugin ecosystem than Tauri; tray/updater story thinner (**unverified** current state) |
| **Compose Multiplatform** (Kotlin) | JetBrains' declarative UI on JVM desktop, Android, iOS | Kotlin/Android teams | JVM runtime size; packaging via jpackage |
| **Slint** (Rust/C++/JS) | Declarative native UI toolkit, own renderer | Embedded-style or very small native apps | GPL/royalty-free/commercial licence options; check before selling |
| **Dioxus / egui / Iced** (Rust) | Rust-native UI frameworks | Tools for developers, internal apps | Less polish for consumer-grade text, accessibility varies (**unverified** per framework) |
| **Neutralinojs** | Lightweight web-UI shell | Tiny tools | Small ecosystem, limited native APIs |
| **Avalonia XPF** | Commercial runtime that runs existing WPF apps on macOS/Linux | Big WPF codebase that must reach Mac/Linux fast | Commercial licence; check pricing |

## Security model compared

| | Tauri 2 | Electron | Avalonia / Uno / MAUI / Qt / Flutter |
|---|---|---|---|
| Trust boundary | Rust core vs WebView; every IPC command and plugin permission must be allowed in capabilities | Main (Node, full OS access) vs renderer (sandboxed when configured) | One native process; no web boundary unless you embed a WebView |
| Defaults to check | Capabilities per window, CSP in `tauri.conf.json`, no wide `fs` scopes, `shell` plugin restricted | `contextIsolation`, `sandbox`, `nodeIntegration: false`, CSP, fuses, `setWindowOpenHandler`, `will-navigate` | Input validation at IPC/file boundaries; avoid loading plugins from writable folders |
| Remote content | Never load remote URLs into a window with IPC access | Never give remote content a preload with powerful APIs | If you embed a WebView, treat it like Electron's renderer |
| Supply chain | Cargo + npm dependencies (`cargo audit`, `npm audit`) | npm dependencies (large trees), Electron upgrades every 8 weeks | NuGet / vcpkg / pub dependencies |

## Migration paths

| From → To | Effort | What moves, what doesn't |
|---|---|---|
| WPF → Avalonia 12 | Medium | View models (CommunityToolkit.Mvvm) and services move as-is; XAML needs rework (different namespaces, styles, no `Triggers` in the WPF sense); Win32 interop moves behind interfaces |
| WPF → WinUI 3 | Medium | Same XAML ideas, different control set and namespaces; `x:Bind`; windowing via `AppWindow` |
| Electron → Tauri 2 | Medium-high | Frontend mostly moves; Node main-process code must be rewritten in Rust (or a sidecar); test on WKWebView/WebKitGTK |
| WinForms/WPF → Uno 6 | Medium-high | WinUI API surface; good if a web target is wanted |
| Any → keep Windows UI, add Mac later | Low now | Keep logic in a portable Core library from day one ([[Desktop Starter Template]]) |

## Polish per framework

Users judge desktop apps in the first ten seconds: crisp text, smooth motion, no white flashes, native-feeling windows. How far each framework gets you by default (visual references: [[Sleek Desktop App UI References]], [[What Makes a UI Feel Sleek - Patterns and Recipes]]):

| Framework | Default look | What to add for "sleek" |
|---|---|---|
| WPF + WPF-UI / WinUI 3 | Fluent 2 on Windows | Mica, consistent spacing tokens, motion that respects reduced motion ([[Modern Windows Look and Fluent Design]]) |
| Avalonia 12 | Fluent theme, consistent across OSes | Platform-appropriate title bars, OS accent colour, macOS menu bar conventions |
| Tauri 2 / Electron | Whatever your CSS says | A real design system (tokens, components), native title-bar overlay, hidden-until-painted windows, system font stacks per OS |
| Qt 6 | Native styles (Windows 11 style available) | QML for modern motion; careful high-DPI icons |
| Flutter | Material / Cupertino | Fluent or macOS-style packages, native window chrome plugins |

## Worked example 2: desktop dashboard for a Discord bot

**Goal:** a moderation dashboard for a Discord bot team, used by moderators on Windows and macOS: live feed of flagged messages, one-click actions, tray notifications. The bot itself runs on a server ([[Discord Bot Architecture and Scaling]]).

| Requirement | Tauri 2 | Electron | Avalonia 12 |
|---|---|---|---|
| Reuse the bot's existing React web dashboard | Yes | Yes | No |
| Always-on in the tray all day | Good (low RAM) | Poor (RAM) | Good |
| Notifications on Windows + macOS | Official plugin | Built in | Platform code |
| OAuth sign-in with Discord | System browser + loopback (both web stacks fine) | Same | Same |
| Team skills: TypeScript, little Rust | Some Rust needed for tray/IPC | Pure TS | C# needed |

**Pick:** Tauri 2. The React dashboard is reused; the Rust side is small (tray, notifications, deep links, token storage in the OS keychain), and the app idles in the tray at a fraction of Electron's memory. Electron would be the pick if the team had no capacity for any Rust and RAM didn't matter.

**Build notes:** sign-in uses the system browser with PKCE ([[Windows Paths Registry and Protocol Handlers Reference]]); bot API tokens never reach the desktop app, only a per-moderator session token; actions go through the bot's own API with server-side permission checks ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## What great looks like

| Area | Acceptance bar |
|---|---|
| Decision | A written, weighted comparison of 2–3 candidates against real requirements (OSes, tray, hotkeys, size, team skills, licence), stored in the repo as an ADR |
| Proof | A spike app per finalist with tray, single instance, a hotkey, an update and a signed installer on every target OS before committing |
| Portability | Business logic in a portable core with tests that run on all target OSes in CI |
| Per-OS quality | Each OS build follows its platform conventions (menus, shortcuts, paths, title bars) and passes its own clean-machine install test |
| Currency | Framework version within its supported window (Electron: latest three majors; .NET: an in-support release; Tauri/Avalonia: current minor) |
| Licence | Licence checked for selling closed-source (Qt LGPL, Slint, commercial add-ons) before the first line of product code |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Recommending Electron for an always-on tray utility | Tauri 2, Avalonia or a native Windows stack |
| Recommending .NET MAUI for a Linux desktop app | MAUI has no official Linux desktop target; use Avalonia or Uno |
| Citing Avalonia 11 APIs (`SystemDecorations`) for new projects | Avalonia 12 renamed/removed APIs; follow the 12 docs |
| Assuming Tauri renders identically on every OS | Three WebView engines; test each |
| Treating Qt as "free for commercial use" without conditions | LGPL obligations (dynamic linking, relinking) or a commercial licence |
| Targeting .NET 8 for a new cross-platform app | .NET 8 left support on 2026-11-10; use .NET 10 LTS |
| Picking a framework from benchmarks only | Weight team skills, OS conventions and the tray/hotkey/update story |
| Putting secrets or crypto in the web layer of Tauri/Electron | Keep them in Rust or the Electron main process |

## Pitfalls
- **Choosing cross-platform "just in case".** It costs native polish and Windows-specific features (Mica, toasts, jump lists). If macOS isn't on the roadmap within a year, build Windows-only and keep your logic in a portable Core library.
- **Testing on one WebView only (Tauri).** Three engines, three sets of bugs. Put macOS and Linux in CI from day one.
- **Letting Electron fall behind.** Only three majors are supported; a six-month-old Electron is out of security support.
- **Assuming Avalonia's Wayland is ready.** It was a private preview as of 2026-04; most Linux users run your app through XWayland.
- **Picking MAUI for a desktop-first app.** No Linux and Mac Catalyst UI; tray and hotkeys are all platform code.
- **Ignoring Qt's licence until launch.** Decide LGPL (dynamic linking, relinkable) vs commercial before writing code.
- **Global hotkeys on Wayland.** Wayland does not allow apps to grab keys globally the way X11 does; use the desktop portal (`GlobalShortcuts` portal) or tell users to bind a system shortcut to `myapp --toggle` (**unverified** portal coverage per desktop).
- **One update key for everything.** Tauri's updater key, OS signing certs and Velopack channels are separate; document where each lives ([[Secure Auto-Update and Supply-Chain Safety]]).
- **Skipping the spike.** Tray, hotkeys and updates fail in framework-specific ways; prove them on every OS before committing.
- **A Go/Rust/JS "lightweight" shell with no updater or signing story.** Check distribution before UI.

## FAQ
**Is Electron ever right for these example apps?** Not for always-on tray tools (RAM and size), and a security app is better served by Tauri's Rust core. Electron fits a heavy editor-style app that needs identical rendering everywhere, which is why many Markdown notes apps ship on it; a lighter notes app gets the same web editor from Tauri with a much smaller download.

**Tauri or Avalonia for a C# developer?** Avalonia if you want to stay in C#/XAML; Tauri if the core benefits from Rust or the UI team is web-first. Both handle tray, single instance and updates; see the per-framework table above.

**Does Avalonia look native on Windows 11?** It has a Fluent theme that looks close, but Mica and some shell integration need extra work. See [[Modern Windows Look and Fluent Design]].

**Can MAUI do a Linux desktop app?** No official Linux desktop target. Use Avalonia or Uno instead.

**What about Qt licensing for a paid app?** LGPL is usable with dynamic linking and allowing relinking; otherwise buy a commercial licence. Decide before writing code; pricing is **unverified** here.

**Do I have to test on all three OSes?** If you ship there, yes, in CI from day one. Tauri uses three different WebView engines, so a pass on Windows says little about Linux.

**Can I keep one auto-updater across OSes?** Velopack covers Windows, macOS and Linux for .NET; Tauri has its own updater; Electron uses electron-updater. Details in [[Auto-Update Options]].

**Where do Windows-only features go in a cross-platform app?** Behind an interface in the UI head (`IToastService`, `IStartupService`) with a Windows implementation and a no-op or native one per OS. Pattern in [[MVVM and Dependency Injection]].

**Should a new .NET cross-platform app target .NET 10 or .NET 11?** .NET 10 (LTS, supported to 2028-11) for most products; .NET 11 (STS, released 2026-11-10, two years of support) only if you need one of its features and will move to .NET 12 in time. Check that your UI framework supports the chosen version.

**Is Wails a real alternative to Tauri?** For Go teams, yes for small tools; Tauri has the larger plugin set (tray, updater, deep links, single instance) and a security capability model.

## Unverified / changes fast
- **Nuitka's licence changed (checked on PyPI 2026-12-01):** Nuitka 4.x is listed as AGPL-3.0-or-later; older releases were Apache-2.0. Read the current LICENSE (and any exception covering compiled output) before shipping a commercial build made with it, or use PyInstaller instead.
- Wails, Slint, Compose Multiplatform and Rust UI framework details in "Other options": general knowledge, not re-checked 2026-12.
- All size/RAM/start-up figures in the comparison table: **unverified** estimates.
- Tauri plugin API signatures for 2.12, WebKitGTK quality on current distros: **unverified**.
- electron-builder current major and signing key names: **unverified**.
- Uno desktop TFM name (`net10.0-desktop`), built-in tray support, Linux Wayland detail, Uno Platform Studio pricing: **unverified**.
- Flutter 3.50 release date and multi-window status: **unverified** (the page lists 3.50 as newest stable).
- Qt open-source LTS patch policy and commercial pricing: **unverified**.
- Apple Developer Program price in 2026: **unverified**.
- Wayland global-shortcut portal coverage: **unverified**.
- Fast-moving: Electron (8-week majors), Tauri minors, Avalonia 12.x, Uno minors, MAUI with each .NET, Qt every ~6 months.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] and [[Reference Repos - Developer Tools, Editors and AI Apps]] — shipped Tauri, Electron and Avalonia apps worth reading before you choose.
- [[Reference Repos - Security and Password Apps]] — how Bitwarden (Electron), KeePassXC (Qt) and others split core and UI across OSes.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — why VS Code stayed on Electron and what that costs.
- [[Template - Tauri 2 Desktop App]] and [[Template - Electron App]] — Build Kit starters for the two web-UI routes.
- [[Official Documentation Directory]] — Tauri, Electron, Avalonia, Uno, MAUI and Qt doc links.
- Tauri 2 docs: https://v2.tauri.app/
- Electron release timelines and support: https://www.electronjs.org/docs/latest/tutorial/electron-timelines
- .NET MAUI supported platforms: https://learn.microsoft.com/en-us/dotnet/maui/supported-platforms

## Sources
- https://v2.tauri.app/release/ — tauri 2.12.7, CLI 2.12.6, 2026-11-18 (checked 2026-11)
- https://v2.tauri.app/blog/tauri-20/ — Tauri 2.0 stable 2024-10 (checked 2026-11)
- https://v2.tauri.app/plugin/global-shortcut/ · https://v2.tauri.app/plugin/single-instance/ · https://v2.tauri.app/plugin/deep-linking/ · https://v2.tauri.app/reference/config/
- https://releases.electronjs.org/ — Electron 45.5.0 (2026-11-24), Chromium 156, Node 24.22; stable lines 43/44/45 (checked 2026-11)
- https://www.electronjs.org/blog/electron-40-0 — Electron 40 (2026-01), planned cadence (checked 2026-11)
- https://www.electronjs.org/docs/latest/api/structures/base-window-options — `backgroundMaterial`
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12 (2026-04-07), .NET 10, features, Wayland private preview, WebView open source (checked 2026-11)
- https://docs.avaloniaui.net/docs/avalonia12-breaking-changes — breaking changes
- https://www.nuget.org/packages/Avalonia — 12.1.x patches (checked 2026-11)
- https://avaloniaui.net/blog/retiring-accelerate
- https://platform.uno/blog/uno-platform-6-4/ — .NET 10 support, Studio 2.0 (checked 2026-11)
- https://www.infoq.com/news/2026/08/uno-platform-6-6 and https://en.wikipedia.org/wiki/Uno_Platform — 6.6 (2026-08-06) features (checked 2026-11)
- https://dotnet.microsoft.com/en-us/platform/support/policy/maui — MAUI 11 (2026-11-10), MAUI 10.0.130, end dates (checked 2026-11)
- https://www.qt.io/blog/tag/releases — Qt 6.12 LTS (2026-09-30), 6.12.1 (2026-11-24) (checked 2026-11)
- https://docs.flutter.dev/release/release-notes — Flutter 3.50 newest stable listed (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart — Artifact Signing eligibility by country (checked 2026-11)
- https://docs.velopack.io/packaging/signing — Velopack signing/notarization flags for Windows and macOS (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview — .NET 11 GA 2026-11-10, STS (search result 2026-12-01)
- https://avaloniaui.net/blog/avalonia-12 and https://www.nuget.org/packages/Avalonia.Desktop — 12.1.x/12.2.0 listings seen 2026-12-01 (search result)

## Related
- [[Desktop App Engineering MOC]]
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] — for the bot-dashboard example
- [[Performance and Startup Time for Desktop Apps]] · [[Windows on ARM64 for Desktop Apps]]
- [[Windows Desktop Stack Picks]] — Windows-only stacks
- [[macOS and Linux Packaging Basics]] — notarization, DMG, AppImage, Flatpak
- [[Desktop Starter Template]] — the .NET template (Avalonia reuses its Core/Platform split)
- [[Choosing an App Stack]] · [[Web and Desktop Frameworks]] · [[Mobile Frameworks]] · [[Cross-platform Companion Apps]]
- [[Rust for App Developers]] · [[TypeScript Essentials for Apps]] · [[Language Picker for App Makers]]
- [[Auto-Update Options]] · [[Code Signing and SmartScreen]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[TOTP Authenticator Build Guide]] · [[Tray Utilities and Background Helpers Build Guide]]
