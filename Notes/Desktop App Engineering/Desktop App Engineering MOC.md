---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, moc]
source: claude-chat
cssclasses: [sec-desktop]
type: moc
summary: "Map of the Desktop App Engineering section: every note with a one-line summary, the 2026-11 baseline stack, a start-here order and read-this-then-that paths for tray tools, security apps, productivity apps, gaming utilities and cross-platform apps."
use-when: ["starting any Windows (or cross-platform) desktop app and wanting the right notes in the right order", "looking up which note answers a desktop question (signing, updates, tray, storage, CI)", "checking the current baseline versions before writing code"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, tauri, electron, velopack, github-actions]
level: beginner
verified: 2026-11-28
---

# Desktop App Engineering MOC

> [!summary] TL;DR
> - **Default stack (2026-11):** .NET 10 LTS + WPF + WPF-UI 4.3.0 (or WinUI 3 on Windows App SDK 2.7.0) + CommunityToolkit.Mvvm 8.4.2 + Velopack 1.2.161 + Artifact Signing (or an OV cert) + GitHub Actions. **Tauri 2** (2.12.x) is the pick when it must also run on macOS/Linux or when a security app (authenticator, file encryptor) wants a Rust core.
> - **Start with** [[From Zero to Shipped Walkthrough]], then copy [[Desktop Starter Template]].
> - **Signing:** Artifact Signing is from $9.99/month, but individuals must be in the US or Canada; organisations qualify in the US, Canada, EU, UK, Australia, NZ, Japan, South Korea, Singapore, Switzerland, Norway and Israel. Otherwise use an OV cert (max 460 days since 2026-03-01). EV no longer skips SmartScreen.
> - **Every release:** follow [[Desktop App Release Checklist]]. CI is in [[Desktop Testing Crash Reporting and CI]].
> - **Templates and real-world examples:** see "Build Kit templates and Reference Library" below, and the Worked example / FAQ / Real-world references at the end of every note.
> - This section goes deeper than the general notes [[Choosing an App Stack]], [[Web and Desktop Frameworks]] and [[Analytics Crash Reporting and Experiments]].

## Use this note when
- You are about to build, package or ship a desktop app and need the reading order.
- You have a specific desktop question and want the note that answers it (see the question table below).
- Wrong section? Mobile apps → [[Mobile Frameworks]] and [[Shipping to the App Stores]]. Game detection, overlays and display internals → [[Gaming Utility Apps MOC]]. Crypto and secrets-app design → [[Security Apps MOC]]. Selling and pricing → [[Selling Apps MOC]]. Plugins, overlays, CLI tools → [[App Types Playbook MOC]].

## Baseline as of 2026-11-28

| Piece | Version / status | Note |
|---|---|---|
| .NET | **.NET 10 LTS** (supported to 2028-11-14). .NET 11 STS shipped 2026-11-10 (also to 2028-11-14). .NET 8 and 9 left support on 2026-11-10 | [[Windows Desktop Stack Picks]] |
| WPF theming | WPF-UI **4.3.0** (4.0.3–4.2.0 are deprecated for critical bugs), or the built-in WPF Fluent `ThemeMode` | [[Modern Windows Look and Fluent Design]] |
| WinUI 3 | Windows App SDK **2.x**: 2.0 GA on 2026-04-29, now on SemVer, latest stable **2.7.0** (2026-11-17), serviced to 2027-04-29. 1.8 went out of servicing on 2026-09-24 | [[Windows Desktop Stack Picks]] |
| MVVM | CommunityToolkit.Mvvm **8.4.2** | [[MVVM and Dependency Injection]] |
| Install + update | Velopack **1.2.161** stable. The 1.3 prerelease adds cross-platform Artifact Signing, `--noStub`, and restores the previous version if an update fails | [[Packaging and Installers]] · [[Auto-Update Options]] |
| Signing | Artifact Signing (formerly Trusted Signing), or an OV cert in a cloud HSM | [[Code Signing and SmartScreen]] |
| Cross-platform | Tauri 2.12.x · Electron 45.x · Avalonia 12.1.x · Uno 6.x · MAUI 10/11 · Qt 6.12 LTS · Flutter 3.50 | [[Cross-Platform Desktop Frameworks Compared]] |

## Start here
1. [[From Zero to Shipped Walkthrough]]: one small tray utility taken from `dotnet new` to a signed installer that auto-updates, then onto winget and the Store.
2. [[Windows Desktop Stack Picks]]: confirm the stack. If the app must run on macOS or Linux, read [[Cross-Platform Desktop Frameworks Compared]] instead.
3. [[Desktop Starter Template]]: copy the repo layout and build files.
4. [[Desktop App Release Checklist]]: open it as an issue before your first release.

## All notes

Every note below (except this MOC) ends with the same three practical sections, added 2026-11-28: a **Worked example** applied to an example app (rotating through tray tools such as a clipboard history, focus timer, audio switcher or screenshot tool, plus a notes app, a game launcher, a file-renamer CLI and a 2FA authenticator), an **FAQ**, and **Real-world references** (matching Reference Library and AI Build Kit notes plus primary docs).

Since 2026-12-01 every note also has a **What great looks like** table (an acceptance bar to check a build against) and a **Common AI mistakes** table (mistake → fix). The shorter notes also gained a second worked example in a different kind of project (Tauri mod manager, Electron SaaS client, Discord bot dashboard, Avalonia budgeting app, Python CLI, indie-game tools) and Tauri/Electron/Avalonia coverage next to the .NET code. For the visual quality bar, pair any UI work with [[Sleek Desktop App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]].

**Learn by doing**
- [[From Zero to Shipped Walkthrough]]: one small WPF tray utility (break reminder with a global hotkey, toast, single instance, settings and logs) taken from `dotnet new` to a signed Velopack installer that auto-updates, then onto winget and the Store. Its worked example maps every step onto a 2FA authenticator.

**Decide**
- [[Windows Desktop Stack Picks]]: which stack to build a Windows-first paid utility in (WPF + WPF-UI, WinUI 3, Avalonia, Tauri, Electron, C++, Python, Flutter), with versions, size and RAM trade-offs, publish options (R2R, trim, AOT) and a pick per app type.
- [[Cross-Platform Desktop Frameworks Compared]] *(new)*: Tauri 2, Electron, Avalonia 12, Uno 6, .NET MAUI 10/11, Qt 6.12 LTS and Flutter compared on size, RAM, licensing, native access, and how each handles tray, hotkeys, updates and signing on every OS; plus other options (Wails, Slint, Compose), security models, migration paths and polish per framework.
- [[Desktop Starter Template]]: the default .NET 10 + WPF-UI + Velopack repo: layout, central package versions, manifest, `Program.cs` start-up order, a WinUI 3 variant, CI, and turning it into a `dotnet new` template.

**Build**
- [[MVVM and Dependency Injection]]: CommunityToolkit.Mvvm 8.4.2 with the .NET 10 Generic Host, navigation and dialog services, testable view models, and the Avalonia, Tauri and Electron equivalents.
- [[Modern Windows Look and Fluent Design]]: Mica, custom title bar, Fluent type and icons, and System/Light/Dark/high-contrast theming in WPF-UI, the WPF `ThemeMode`, WinUI 3, raw DWM, Tauri, Electron and Avalonia.
- [[Accessibility for Desktop Apps]] *(new)*: UI Automation names and peers, live announcements, keyboard and focus, high contrast, text scaling, DPI, reduced motion, tray and toast access, test tools, automated checks in CI (FlaUI, axe-core), VoiceOver/Orca, and UK/EU/US procurement context.
- [[Tray Startup Single Instance and Hotkeys]]: a full tray app skeleton, opt-in run at startup, single instance with argument hand-off, conflict-aware `RegisterHotKey`, quiet mode while gaming, and the Tauri, Electron, macOS and Linux equivalents.
- [[Notifications Settings Logging and System Integration]]: toasts in unpackaged WPF, versioned settings with migrations, Serilog with PII scrubbing, opt-in telemetry, UAC helpers, services, file associations, deep links and capture privacy.
- [[Windows Paths Registry and Protocol Handlers Reference]] *(new)*: Known Folders, Run and App Paths keys, Uninstall entries, complete file-type registration, URL protocol handlers, AppUserModelID, MSIX manifest snippets and virtualisation, safe deep-link parsing, loopback vs scheme OAuth sign-in with PKCE, and the macOS and Linux equivalents.
- [[IPC and Background Workers]]: a secure length-prefixed JSON named-pipe protocol (same user and across elevation), hosted services and channels inside a desktop app, and the Tauri, Electron and Avalonia equivalents.
- [[Local Data Storage and Encryption]]: where settings, databases, logs and secrets go; atomic writes; JSON and SQLite migrations; DPAPI; and an AES-256-GCM envelope-encrypted vault file.
- [[Localisation for Desktop Apps]]: resx and a bindable Loc service for WPF and Avalonia, MRT Core for WinUI 3 (including unpackaged apps), i18n for Tauri and Electron, ICU plurals, RTL, pseudo-localisation and Store listings.
- [[Window Management for Desktop Apps]] *(new)*: per-monitor DPI v2, safe save/restore with `GetWindowPlacement`, DPI changes, close-to-tray and bringing windows to the front, always-on-top and click-through overlays that never take focus, tray-anchored popups, snap layouts with custom title bars (WPF and WinUI 3), the Avalonia/Tauri/Electron equivalents, responsive minimum sizes and flicker-free showing.
- [[Logging and Telemetry for Desktop Apps]] *(new)*: `ILogger` + Serilog with a fixed EventId schema, rolling limits, SessionId and unclean-exit crash correlation, a previewed diagnostics bundle, an opt-in counted-events telemetry queue, opt-in crash reporting per stack (Sentry for .NET, Rust, Electron), tauri-plugin-log and electron-log, consent copy, when client OpenTelemetry is worth it, and EU/UK GDPR rules.
- [[Performance and Startup Time for Desktop Apps]] *(new)*: cold vs warm vs logon start, a start-up timeline with EventSource markers, measuring ReadyToRun vs Native AOT vs trimming on your own build, deferred start-up work, splash rules, budgets per stack, runtime responsiveness and a UI-hang watchdog, Tauri and Electron start-up, tray-app memory budgets and a CI start-up gate.
- [[In-App Licensing Engineering]] *(new)*: the client side of licensing: a pure licence evaluator and state machine, feature gates, Ed25519 verification with key rotation (C#, Rust for Tauri, Node for Electron), Microsoft Store add-on licensing, a clock-rollback guard, online and offline activation, activation UX, a refresh worker, trial clocks, machine-ID privacy, UI per state and tests with a fake clock.

- [[WebView2 in WPF and WinUI 3 Apps]] *(new 2026-12-01)*: when a hybrid UI fits, Evergreen vs Fixed runtime, user data folder in LocalAppData, one shared environment, virtual-host local content, a typed JSON message bridge with origin checks, navigation/permission lockdown, CSP, the WPF airspace problem, process crashes and memory, and OAuth in the system browser.
- [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] *(new 2026-12-01)*: UI vs data virtualisation, WPF settings that keep it on (and what breaks it), batched collection updates and streaming via channels, background filtering, SQLite keyset paging, WinUI 3 `ItemsView`/`ListView` (no first-party DataGrid), Avalonia DataGrid vs licensed TreeDataGrid, TanStack Virtual for Tauri/Electron.
- [[Document Files - Open, Save, Recent Files and Autosave]] *(new 2026-12-01)*: revision-based dirty tracking, Save / Don't Save / Cancel, atomic saves with `File.Replace`, versioned formats and migrations, recovery autosave and crash detection, external-change detection, cloud-sync folders, recent files and jump lists, drag and drop, and Tauri/Electron equivalents.
- [[Printing and PDF Export in Desktop Apps]] *(new 2026-12-01)*: PDF-first printing, library licences (QuestPDF community licence under $1M; PDFsharp 6.5.0 listed as AGPL), QuestPDF invoice, WPF `PrintDialog` + `FlowDocument`, WinUI 3 `PrintManagerInterop`, WebView2 `PrintToPdfAsync`, Electron `printToPDF`, Tauri and PySide6 options, A4 vs Letter, tagged and PDF/A output.
- [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] *(new 2026-12-01)*: one data object with private + HTML (CF_HTML header) + TSV + PNG formats, paste priority and sanitising, busy-clipboard retries, delayed rendering, drag source/target in WPF and WinUI 3, Electron `clipboard`/`startDrag`, Tauri clipboard plugin and drop events.
- [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] *(new 2026-12-01)*: a command registry feeding menus, context menus, toolbars, palette and shortcuts; standard shortcuts per OS; AltGr and keyboard-layout traps; WPF dispatcher, WinUI `KeyboardAccelerator`, Avalonia, Electron and Tauri menus; command palette scoring; customisable shortcuts.
- [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] *(new 2026-12-01)*: choosing single/tabs/multi-window/docking, a workspace model, tab behaviour spec, WinUI 3 `TabView` tear-out, AvalonDock 5.1 layouts, Dock.Avalonia 12.2, Electron `WebContentsView` tabs, Tauri windows, session restore and per-tab memory.
- [[Python Desktop Apps with PySide6]] *(new 2026-12-01)*: PySide6 6.12 on Windows/macOS/Linux: when Python fits, uv layout, Widgets vs QML, workers and QtAsyncio, models for big tables, theming, QSettings/keyring, single instance and tray, pytest-qt, pyside6-deploy/Nuitka/PyInstaller folder builds, signing, antivirus and LGPL compliance.

**Ship**
- [[Packaging and Installers]]: Velopack end to end, MSIX (including package with external location and App Installer files), Inno Setup, WiX v7, NSIS, portable zips, winget submission and the Microsoft Store.
- [[Auto-Update Options]]: a complete Velopack update service (channels, kill switch, What's new), the Tauri 2 updater, electron-updater, Store/App Installer, Sparkle and Linux options, UX rules and error fixes.
- [[Code Signing and SmartScreen]]: Artifact Signing vs OV/EV, eligibility by country, prices, OIDC setup for GitHub Actions, exact commands per tool, SmartScreen reputation rules and an error-to-fix table.
- [[Antivirus False Positives]]: why utilities get flagged (packers, hooks, WinRing0, injection, PUA tweaks), stack-specific friction (Velopack, Tauri NSIS, Electron, Go, Python), enterprise ASR rules, a shipped-file diff script, a release-day scan workflow, an AV FAQ page template, where to submit, and how winget and Smart App Control react.
- [[macOS and Linux Packaging Basics]] *(new)*: Developer ID signing, hardened runtime, notarytool, stapling, DMG/pkg and Gatekeeper fixes; Info.plist, Tauri and electron-builder configs, a CI keychain script; AppImage, Flatpak/Flathub with MetaInfo, Snap, deb/rpm, `.desktop` files, Wayland caveats and per-OS UI conventions.
- [[Windows on ARM64 for Desktop Apps]] *(new)*: native Arm64 vs Prism x64 emulation, what can't be emulated (drivers, injected DLLs, vendor GPU SDKs), detecting emulation with `IsWow64Process2`, Arm64 builds for WPF, WinUI 3, Avalonia, Tauri and Electron, measuring the benefit, NPUs, testing without Arm hardware, and per-architecture Velopack channels, MSIX bundles and winget entries.

**Repeat every release**
- [[Desktop Testing Crash Reporting and CI]]: the test matrix, clean-VM testing on Windows 11 Home, xUnit/FlaUI smoke tests, Sentry and WER LocalDumps, and complete GitHub Actions workflows (build → sign → release → winget).
- [[Desktop App Release Checklist]]: one-time setup and per-release steps to copy into every release issue, a release-day timeline, staged rollout with a kill-switch JSON, per-stack blocks (WPF, WinUI 3, Avalonia, Tauri, Electron), winget and Store items, a three-OS Tauri release workflow, optional macOS and Linux steps, and a bad-release runbook.

## If you are building X, read A → B → C

| Building | Read in this order |
|---|---|
| **Windows tray tool** (clipboard history, focus timer, audio switcher, screenshot tool) | [[From Zero to Shipped Walkthrough]] → [[Tray Startup Single Instance and Hotkeys]] → [[Window Management for Desktop Apps]] (tray popups) → [[Notifications Settings Logging and System Integration]] → [[Performance and Startup Time for Desktop Apps]] → [[Packaging and Installers]] → outside: [[Tray Utilities and Background Helpers Build Guide]], [[Clipboard Managers Build Guide]] |
| **Gaming tray utility** (game launcher, FPS overlay, per-game profiles) | [[From Zero to Shipped Walkthrough]] → [[Tray Startup Single Instance and Hotkeys]] → [[Window Management for Desktop Apps]] (overlays, tray popups) → [[Performance and Startup Time for Desktop Apps]] (logon start, idle memory) → [[IPC and Background Workers]] (elevated helper) → [[Windows on ARM64 for Desktop Apps]] (no vendor GPU SDKs on Snapdragon) → [[Antivirus False Positives]] → [[Code Signing and SmartScreen]] → outside the section: [[Game Detection and Per-Game Profiles]], [[Anti-Cheat Compatibility Checklist]] |
| **Security app** (2FA authenticator, file encryptor) | [[Cross-Platform Desktop Frameworks Compared]] (Tauri vs .NET) → [[Local Data Storage and Encryption]] → [[Notifications Settings Logging and System Integration]] (clipboard and capture protection) → [[IPC and Background Workers]] → [[Auto-Update Options]] → [[Code Signing and SmartScreen]] → outside: [[Security Apps MOC]], [[TOTP Authenticator Build Guide]], [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]], [[Secure Auto-Update and Supply-Chain Safety]] |
| **Productivity app to sell** (launcher, notes, timer) | [[Windows Desktop Stack Picks]] → [[Desktop Starter Template]] → [[MVVM and Dependency Injection]] → [[Modern Windows Look and Fluent Design]] → [[Window Management for Desktop Apps]] → [[Accessibility for Desktop Apps]] → [[Localisation for Desktop Apps]] → [[In-App Licensing Engineering]] → [[Logging and Telemetry for Desktop Apps]] → [[Packaging and Installers]] → outside: [[Where to Sell Desktop Software]], [[Licensing and Anti-Piracy]] |
| **Cross-platform app** (Windows + macOS + Linux) | [[Cross-Platform Desktop Frameworks Compared]] → [[Tray Startup Single Instance and Hotkeys]] (Tauri/Electron parts) → [[Windows Paths Registry and Protocol Handlers Reference]] → [[macOS and Linux Packaging Basics]] → [[Auto-Update Options]] → [[Desktop Testing Crash Reporting and CI]] (matrix builds) |
| **App with deep links / file types** (open `myapp://` links, double-click files) | [[Windows Paths Registry and Protocol Handlers Reference]] → [[Tray Startup Single Instance and Hotkeys]] (hand-off) → [[Notifications Settings Logging and System Integration]] |
| **First release of anything** | [[Packaging and Installers]] → [[Code Signing and SmartScreen]] → [[Antivirus False Positives]] → [[Desktop Testing Crash Reporting and CI]] → [[Desktop App Release Checklist]] |
| **Paid app with Pro tier** | [[In-App Licensing Engineering]] → outside: [[Licensing and Anti-Piracy]] → [[Licence Server and Activation Backend]] → [[Free vs Pro Feature Splits]] → back in: [[Logging and Telemetry for Desktop Apps]] (never log keys) |
| **Document-based editor** (notes, diagrams, level editor) | [[Document Files - Open, Save, Recent Files and Autosave]] → [[Undo Redo and Command History]] → [[Windows Paths Registry and Protocol Handlers Reference]] (file types) → [[Tray Startup Single Instance and Hotkeys]] (open-file hand-off) → [[WebView2 in WPF and WinUI 3 Apps]] (preview panes) → [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] |
| **Data-heavy tool** (log viewer, file browser, mod list, transactions) | [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] → [[Local Data Storage and Encryption]] (SQLite) → [[Performance and Startup Time for Desktop Apps]] → [[Accessibility for Desktop Apps]] |
| **Python team building a desktop tool** | [[Python Desktop Apps with PySide6]] → [[Antivirus False Positives]] → [[Code Signing and SmartScreen]] → [[Packaging and Installers]] → [[macOS and Linux Packaging Basics]] → outside: [[Python for Tools and Automation]] |
| **Editor or power-user tool** (IDE-like, level editor, database client, notes) | [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] → [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] → [[Document Files - Open, Save, Recent Files and Autosave]] → [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] → [[Undo Redo and Command History]] → [[Window Management for Desktop Apps]] |
| **Business tool with documents to hand out** (invoices, reports, timesheets) | [[Printing and PDF Export in Desktop Apps]] → [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] (Excel round trips) → [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] → [[Localisation for Desktop Apps]] (formats per region) |
| **Supporting Snapdragon / Arm laptops** | [[Windows on ARM64 for Desktop Apps]] → [[Desktop Starter Template]] (RIDs) → [[Desktop Testing Crash Reporting and CI]] (Arm runner) → [[Auto-Update Options]] (channels) |

## How the notes connect

```mermaid
flowchart TD
    W[From Zero to Shipped Walkthrough] --> T[Desktop Starter Template]
    S[Windows Desktop Stack Picks] --> T
    X[Cross-Platform Frameworks Compared] --> S
    T --> M[MVVM and DI]
    T --> L[Modern Look and Fluent Design]
    L --> A11Y[Accessibility for Desktop Apps]
    T --> TR[Tray, Startup, Single Instance, Hotkeys]
    T --> N[Notifications, Settings, Logging]
    TR --> PATHS[Paths, Registry, Protocol Handlers]
    N --> PATHS
    TR --> IPC[IPC and Background Workers]
    N --> D[Local Data Storage and Encryption]
    L --> LOC[Localisation]
    T --> P[Packaging and Installers]
    X --> MAC[macOS and Linux Packaging]
    P --> U[Auto-Update Options]
    P --> C[Code Signing and SmartScreen]
    MAC --> C
    C --> AV[Antivirus False Positives]
    U --> CI[Testing, Crash Reporting and CI]
    C --> CI
    CI --> R[Release Checklist]
    AV --> R
    TR --> WM[Window Management]
    L --> WM
    N --> LOG[Logging and Telemetry]
    CI --> LOG
    T --> PERF[Performance and Startup Time]
    TR --> PERF
    D --> LIC[In-App Licensing Engineering]
    LIC --> LOG
    P --> ARM[Windows on ARM64]
    ARM --> CI
```

## Which note answers which question

| Question | Note |
|---|---|
| "Which UI framework should I use?" | [[Windows Desktop Stack Picks]] · [[Cross-Platform Desktop Frameworks Compared]] |
| "How do I stop the app opening twice and pass it a file?" | [[Tray Startup Single Instance and Hotkeys]] |
| "My hotkey fails with error 1409." | [[Tray Startup Single Instance and Hotkeys]] |
| "Where do settings, logs and caches go?" | [[Windows Paths Registry and Protocol Handlers Reference]] · [[Local Data Storage and Encryption]] |
| "How do I change the shape of my settings later?" | [[Notifications Settings Logging and System Integration]] |
| "How do I register `myapp://` links safely?" | [[Windows Paths Registry and Protocol Handlers Reference]] |
| "How do I store secrets or an encrypted data file safely?" | [[Local Data Storage and Encryption]] |
| "How does my UI talk to an admin helper?" | [[IPC and Background Workers]] |
| "Why is there a SmartScreen warning even though I signed it?" | [[Code Signing and SmartScreen]] |
| "Can I use Artifact Signing from my country?" | [[Code Signing and SmartScreen]] |
| "Why did Defender delete my installer?" | [[Antivirus False Positives]] |
| "Why was my winget PR labelled Validation-Unattended-Failed?" | [[Packaging and Installers]] |
| "How do I test on a clean PC with Windows 11 Home?" | [[Desktop Testing Crash Reporting and CI]] |
| "Why didn't the update produce a delta?" | [[Auto-Update Options]] and [[Packaging and Installers]] |
| "How do I follow dark mode and high contrast?" | [[Modern Windows Look and Fluent Design]] · [[Accessibility for Desktop Apps]] |
| "Does Narrator read my custom control?" | [[Accessibility for Desktop Apps]] |
| "How do I notarize the Mac build?" | [[macOS and Linux Packaging Basics]] |
| "My window opened off-screen after unplugging a monitor." | [[Window Management for Desktop Apps]] |
| "How do I make an overlay that never steals focus?" | [[Window Management for Desktop Apps]] · [[Overlays, Widgets and Desktop Skins Build Guide]] |
| "What should the diagnostics zip contain?" | [[Logging and Telemetry for Desktop Apps]] |
| "Is OpenTelemetry worth it in a desktop client?" | [[Logging and Telemetry for Desktop Apps]] |
| "Should I use ReadyToRun or Native AOT?" | [[Performance and Startup Time for Desktop Apps]] |
| "Why does my tray icon appear late after logon?" | [[Performance and Startup Time for Desktop Apps]] |
| "What does the app show when a subscription lapses offline?" | [[In-App Licensing Engineering]] |
| "How do I stop clock rollback resetting trials?" | [[In-App Licensing Engineering]] |
| "Do I need a separate Arm64 build?" | [[Windows on ARM64 for Desktop Apps]] |
| "How do I roll out an update to 10% of users first?" | [[Desktop App Release Checklist]] |
| "Loopback or custom scheme for OAuth sign-in?" | [[Windows Paths Registry and Protocol Handlers Reference]] |
| "Why does my Tauri/Electron window flash white on open?" | [[Performance and Startup Time for Desktop Apps]] · [[Window Management for Desktop Apps]] |
| "How do I verify licences in Tauri or Electron?" | [[In-App Licensing Engineering]] |
| "How do I check accessibility automatically in CI?" | [[Accessibility for Desktop Apps]] |
| "How do I show HTML or a web UI inside my WPF/WinUI app safely?" | [[WebView2 in WPF and WinUI 3 Apps]] |
| "My list with 100,000 rows freezes." | [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] |
| "Which DataGrid for WinUI 3 or Avalonia?" | [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] |
| "A crash during save corrupted a user's file." | [[Document Files - Open, Save, Recent Files and Autosave]] |
| "How do I add autosave and crash recovery?" | [[Document Files - Open, Save, Recent Files and Autosave]] |
| "How do I package a PySide6 app without antivirus flags?" | [[Python Desktop Apps with PySide6]] |
| "How do I add Print and Export to PDF, and which PDF library can I use in a paid app?" | [[Printing and PDF Export in Desktop Apps]] |
| "Why does my copied table paste into Excel as one cell?" | [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] |
| "How do I let users drag items out of my app into Explorer or email?" | [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] |
| "Why does my Ctrl+Alt shortcut type a character on German keyboards?" | [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] |
| "How do I build a command palette and customisable shortcuts?" | [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] |
| "Tabs, multiple windows or docking panes?" | [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] |
| "How do I restore open tabs and the panel layout on next start?" | [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] |
| "What makes a desktop UI look polished?" | [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Modern Windows Look and Fluent Design]] |

## Build Kit templates and Reference Library

Use these alongside the section: the **AI Build Kit** has copy-ready templates and fix lists written for coding agents, and the **Reference Library** has real repos, case studies, postmortems and official doc links.

| Need | AI Build Kit | Reference Library |
|---|---|---|
| Start a tray utility | [[Template - WPF Tray Utility]] · [[Template - .NET Solution Conventions]] | [[Reference Repos - Windows Desktop Apps]] (PowerToys, Files, ShareX, EarTrumpet) |
| Start a WinUI 3 or cross-platform app | [[Template - WinUI 3 App]] · [[Template - Tauri 2 Desktop App]] · [[Template - Electron App]] | [[Architecture Case Studies - Desktop, Editors and Security Apps]] |
| CI, signing and release | [[Template - GitHub Actions Release Pipeline for a Windows App]] · [[Release Readiness Checklist - Any App]] · [[Definition of Done Checklists per App Type]] | [[Postmortems - Supply Chain and Update Failures]] (CrowdStrike, hijacked updaters such as Notepad++) · [[Platform Policies and Guidelines Directory]] |
| UI code and fixes | [[Cookbook - WPF and WinUI UI Recipes]] · [[Errors and Fixes - WPF and WinUI]] | [[UI Component Behaviour Specs - Inputs and Selection]] · [[UI Component Behaviour Specs - Navigation, Overlays and Data]] |
| Win32, interop and everyday C# | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] · [[Cookbook - CSharp Everyday Tasks]] · [[Errors and Fixes - .NET Build and Runtime]] | [[Reference Repos - Gaming Utilities and Hardware Tools]] |
| Packaging errors | [[Errors and Fixes - Git, CI and Windows Packaging]] | [[Official Documentation Directory]] |
| Security, data and performance | [[Secure Coding Quick Checks by Stack]] · [[Data Formats and Serialisation Cheat Sheet]] · [[Performance Budgets and Measurement Recipes]] | [[Reference Repos - Security and Password Apps]] · [[Postmortems - Security Breaches in Password Managers and Auth]] · [[Postmortems - Outages, Data Loss and Bad Deploys]] |

Hubs: [[AI Build Kit MOC]] · [[Reference Library MOC]].

## Pitfalls (across the section)
- **Starting on an unsupported runtime.** .NET 8 and 9 have been out of support since 2026-11-10. New apps target .NET 10 LTS.
- **Pinning a deprecated package.** WPF-UI 4.0.3–4.2.0 are marked deprecated, and Windows App SDK 1.8 is out of servicing. Check the versions in the baseline table.
- **Assuming EV fixes SmartScreen.** It no longer does. Sign every file with one identity, and use the Store if the warning hurts sales.
- **Assuming Artifact Signing works for any individual.** Individuals must be in the US or Canada. Check [[Code Signing and SmartScreen]] before you build the CI around it.
- **Shipping without the checklist.** Most bad releases are a forgotten timestamp, a stale winget hash or a skipped clean-VM test.
- **Buying a multi-year certificate expecting one file.** Certificates issued from 2026-03-01 last at most 460 days (CA/B Forum CSC-31); multi-year deals mean reissues.
- **Choosing .NET 11 by default.** It is STS (released 2026-11-10, two years of support). Stay on .NET 10 LTS unless an .NET 11 feature is needed.

## Remaining gaps (not yet written)
- None of the gaps listed on 2026-11-28 remain. Logging and telemetry, performance and start-up, window management, in-app licensing and Windows on ARM64 now have their own notes (see "All notes").
- 2026-12-01: added WebView2 hybrid UIs, large lists and data grids, document files (save/autosave/recovery) and Python + PySide6; then a second batch the same day: printing and PDF export, clipboard and drag-and-drop data exchange, menus/shortcuts/command routing, and tabs/multi-window/docking. Possible next notes: in-app search and indexing (SQLite FTS5 for desktop data), first-run onboarding and empty states for desktop apps, audio/media playback in desktop apps, real measured start-up and memory numbers for WPF vs WinUI 3 vs Avalonia on .NET 10 (the performance note gives targets, not measurements), and an Arm64 hands-on test report from a real Snapdragon device.

## Unverified / changes fast
- Package and framework versions in the baseline table were checked on 2026-11-27/28 and change monthly. Re-check NuGet, the Windows App SDK release channels page and each framework's release page before you pin.
- Artifact Signing prices: $9.99/month Basic comes from Microsoft's SmartScreen page. The pricing page showed no figures when checked, and the Premium price is **unverified**.
- Each note lists its own unverified items, mostly exact API member names, CLI flags and size/RAM figures.

## Sources
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 11 GA 2026-11-10, .NET 10 to 2028-11-14, .NET 8/9 end 2026-11-10 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.7.0 stable, 2.0 servicing dates, 1.8 out of servicing (checked 2026-11)
- https://www.nuget.org/packages/WPF-UI and https://www.nuget.org/packages/CommunityToolkit.Mvvm — WPF-UI 4.3.0, Mvvm 8.4.2 (checked 2026-11)
- https://github.com/velopack/velopack/releases — Velopack 1.2.161 stable, 1.3 prerelease changes (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart — Artifact Signing eligibility by country (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation — EV no longer bypasses SmartScreen, $9.99/month (checked 2026-11)
- https://v2.tauri.app/release/ · https://releases.electronjs.org/ · https://avaloniaui.net/blog/avalonia-12 · https://dotnet.microsoft.com/en-us/platform/support/policy/maui · https://www.qt.io/blog/tag/releases — cross-platform versions (checked 2026-11)
- https://cabforum.org/2025/11/17/ballot-csc-31-maximum-validity-reduction — 460-day code-signing cap from 2026-03-01 (re-checked 2026-12-01)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview — .NET 11 GA 2026-11-10 as STS (re-checked 2026-12-01)

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — the visual quality bar for every UI note here
- [[App Building Hub]] · [[App Development MOC]] · [[Gaming Utility Apps MOC]] · [[Security Apps MOC]] · [[Selling Apps MOC]] · [[App Types Playbook MOC]] · [[Testing & Quality MOC]] · [[Languages & Tooling MOC]]
- [[Monetisation and Payments]] · [[Indie Dev Playbook]] · [[Accessibility Checklist]] · [[Platform Design Languages]] · [[Icon Libraries]] · [[Motion and Micro-interactions]]
- [[Note Standard - AI Reference Format]]
