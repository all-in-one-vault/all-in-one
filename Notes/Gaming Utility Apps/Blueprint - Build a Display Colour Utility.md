---
created: 2026-11-27
updated: 2026-11-30
tags: [app-building, gaming-utility, blueprint]
source: claude-chat
cssclasses: [sec-gaming]
type: template
summary: "The architecture, build order, milestones, crash-safe reset design, test matrix and risk list for a sellable multi-vendor display colour utility (per-game vibrance, saturation, gamma and HDR profiles)."
use-when: ["planning a vibrance, saturation or display-profile app before writing code", "choosing the stack and module boundaries for a Windows tray utility", "designing crash-safe restore so users never get stuck with oversaturated colours", "scoping MVP vs paid features and milestones"]
stack: [csharp, dotnet, winforms, wpf, winui3, win32]
level: intermediate
verified: 2026-11-27
---

# Blueprint: Build a Display Colour Utility

> [!summary] TL;DR
> - **Stack:** C# on **.NET 10 LTS** with WinForms (or WPF) for v1 — every API here is a P/Invoke away and `NotifyIcon` is built in. (.NET 8 and 9 reached end of support on 2026-11-10; **verify** on the .NET support policy page.)
> - **Architecture:** ForegroundWatcher + ProcessWatcher + DisplayWatcher → ProfileEngine → DisplayController → per-display backend (NVAPI / ADLX / IGCL / gamma / null), with a **StateJournal** written *before* the first change.
> - **Crash safety = three layers:** restore on quit, a watchdog process that restores when the app dies, and restore-on-next-launch when the journal is dirty. Plus a panic hotkey.
> - **Stay user-mode, no admin, no injection** — that's your marketing, not a limitation.
> - **Ship order:** NVIDIA prototype → safe core → profiles UI → AMD/Intel/gamma → polish → sign and ship (~9 evenings-weeks).

## Use this note when
- You are about to start a display colour utility (vibrance, saturation, gamma, HDR profiles) and need the plan, module list and order.
- For other gaming tools (overlays, FPS counters, profile switchers, monitors) start from [[Gaming Utility Apps MOC]] instead; the crash-safety design below still applies.
- You are scoping v1 vs later versions, or estimating effort.

Read instead: [[Project Walkthrough - Gaming Tray Utility]] for the code; [[GPU Vendor Wrapper Design]] for backends; [[App Building Hub]] for the general app-building checklist.

A step-by-step plan for a sellable display colour tray utility (think "vibranceGUI, but modern"): per-game vibrance, saturation, gamma and HDR profiles, multi-vendor, safe reset. It builds on [[Display Colour and Vibrance APIs]], [[HDR, Monitors and Multi-Monitor]] and [[Game Detection and Per-Game Profiles]].

## 0. Requirements (write these down before coding)

| ID | Requirement | Why |
|---|---|---|
| R1 | Never leave the user's colours changed after quit, crash, kill, logoff or power loss | The #1 fear and the #1 support cost |
| R2 | No admin for core features; no drivers; no access to game processes beyond query/synchronize | Anti-cheat compatibility and trust |
| R3 | Works per display, across NVIDIA desktop, AMD, Intel (experimental) and a labelled gamma fallback | Hybrid laptops and mixed desktops |
| R4 | Idle CPU 0 %, working set < 60 MB | "Bloat is the enemy" |
| R5 | Apply within ~300 ms of a game coming to the front, one driver call per display | Feels instant, no flicker |
| R6 | Profiles survive monitor renumbering, app upgrades and moving games between drives | Profiles outlive versions |
| R7 | Every "unsupported" has a human reason | Cuts support emails |
| R8 | HDR-aware: separate HDR values, no gamma in HDR | Modern monitors |

**This note is the plan; the code is elsewhere:**
- [[Project Walkthrough - Gaming Tray Utility]]: the full C# build of a per-game profile tray utility in 13 steps (tray, watcher, engine, journal, watchdog, hotkeys, auto-start); its display colour module is the code for this plan.
- [[GPU Vendor Wrapper Design]]: NVAPI/ADLX/IGCL backends and the per-display router.
- [[Per-Game Profile Data Model and UI]]: settings schema, matcher, storage, screens.
- [[Windows Display Settings Cookbook]]: display identity, resolution/refresh switching, HDR toggle.
- [[Anti-Cheat Compatibility Checklist]]: the rules the app must never break.

## 1. Architecture

```text
┌──────────────── Tray App (user mode, no admin) ────────────────┐
│ UI (settings window + tray flyout)                              │
│   │                                                            │
│ ProfileEngine ◄── ForegroundWatcher (SetWinEventHook)          │
│   │            ◄── ProcessWatcher (poll 1–2 s)                 │
│   │            ◄── DisplayWatcher (WM_DISPLAYCHANGE, resume,   │
│   │                 HDR state, vendor change events)           │
│   ▼                                                            │
│ DisplayController ── IDisplayBackend[] per adapter:            │
│   │                   NvapiBackend │ AdlxBackend │ IgclBackend │
│   │                   GammaFallback │ DdcBackend (brightness)  │
│   ▼                                                            │
│ StateJournal (originals + "dirty" flag on disk)                │
└────────────────────────────────────────────────────────────────┘
        ▲ watches parent PID
┌───────┴──────── Watchdog (tiny process) ───────────────────────┐
│ If the tray app dies uncleanly → read journal → restore originals │
└────────────────────────────────────────────────────────────────┘
```

**Profile engine states:**

```mermaid
stateDiagram-v2
  [*] --> Recovering: launch
  Recovering --> Idle: journal clean / restored
  Idle --> GameActive: foreground matches profile
  GameActive --> GameActive: other profile matches (switch)
  GameActive --> Idle: non-game in front (OnFocusLossAndExit) / restore
  GameActive --> Backgrounded: non-game in front (OnExitOnly)
  Backgrounded --> GameActive: game back in front
  Backgrounded --> Idle: game process exits / restore
  GameActive --> GameActive: display/power event / re-apply
  Idle --> Paused: user disables
  GameActive --> Paused: user disables / restore
  Paused --> Idle: user enables
  Idle --> [*]: Quit / restore + mark clean
```

**Stack options** (see [[Choosing an App Stack]]):

| Stack | Pros | Cons |
|---|---|---|
| C# .NET 10 LTS with WinForms or WPF | Fastest P/Invoke. vibranceGUI, NvAPIWrapper.Net and ADLX's C# binding are already in C#. `NotifyIcon` is built in | Ship self-contained (larger download) |
| C# + WinUI 3 | Modern Fluent look | Tray icon needs a library: **H.NotifyIcon** (MIT; packages `H.NotifyIcon.WinUI` and `H.NotifyIcon.Wpf`; a `TaskbarIcon` XAML element, with Windows 11 efficiency-mode helpers). More packaging friction |
| Rust (`windows` crate + a tray crate) | Tiny binary, no runtime | You'll write the NVAPI/ADLX FFI yourself (ADLX has a Rust binding, `amd-adlx`) |

**Recommendation for a solo seller:** WinForms (or WPF) on .NET 10 LTS for v1, because every API in this section is a P/Invoke away and the tray is built in. Revisit WinUI 3 for a v2 visual refresh. (Earlier drafts said .NET 8 LTS; .NET 8 support ended 2026-11-10 per Microsoft's lifecycle — **verify** — so new projects should target .NET 10, supported until November 2028.)

### Decision guide: stack

| If… | Then |
|---|---|
| You want v1 in weeks and know C# | WinForms on .NET 10 (this blueprint) |
| You want a Fluent look from day one | WPF + WPF-UI or WinUI 3 + H.NotifyIcon; budget extra packaging time ([[Modern Windows Look and Fluent Design]]) |
| Download size matters a lot (< 10 MB) | Native AOT is not supported for WinForms/WPF; consider Rust (`windows` crate) or C++ for a v2 ([[Windows Desktop Stack Picks]]) |
| You also want macOS/Linux | Not this app: vendor colour APIs are Windows-only. Linux has `nvidia-settings` DVC via X11 (out of scope) |

### MVP vs Pro split (suggestion)

| Free tier | Pro (one-time) |
|---|---|
| 1 GPU vendor's vibrance, 3 game profiles, panic hotkey, crash-safe reset | Unlimited profiles, per-monitor scope, HDR-aware values, resolution/refresh per game, Steam/Epic import, profile import/export, Intel experimental, DDC/CI brightness |

Never put crash safety behind the paywall. See [[Free vs Pro Feature Splits]] and [[Pricing Models for Desktop Utilities]].

## 2. Build steps

1. **Skeleton tray app**
   - Single instance via a named `Mutex` (`Local\<App>-<guid>`); a second launch signals the first through a named event to show its window.
   - Tray icon with a menu: On/Off, current profile, Open, Reset now, Quit.
   - Settings stored as JSON in `%APPDATA%\<App>\settings.json`; logs and journal in `%LOCALAPPDATA%\<App>\`.
   - *Done when:* the app starts hidden with `--tray`, survives a double launch, and Quit removes the icon.
2. **Backends behind one interface**

   Not run — check before use.
   ```csharp
   interface IDisplayBackend {
     bool Supports(DisplayId d);
     ColorState Read(DisplayId d);              // vibrance/saturation/hue/gamma
     void Write(DisplayId d, ColorState s);     // idempotent: skip if equal
     (int Min, int Max, int Default) VibranceRange(DisplayId d);
   }
   ```

   - **NVIDIA:** NvAPIWrapper.Net (LGPL, credit it) or your own NVAPI shim (pure C# by function ID: see [[GPU Vendor Wrapper Design]]).
   - **AMD:** ADLX `IADLXDisplayCustomColor` (a C++ shim DLL is simplest).
   - **Intel:** IGCL pixel transforms (3×3 matrix block; experimental tier).
   - **Fallback:** a gamma ramp labelled "Shadow boost."
   - The refined version of this interface (capabilities + reasons, per-display router, worker thread) is in [[GPU Vendor Wrapper Design]].
   - *Done when:* a console test prints each display's backend, range and current value.
3. **Display identity**
   - Enumerate with `QueryDisplayConfig`.
   - Key each display by its target device path (`monitorDevicePath`) plus EDID IDs, and resolve `\\.\DISPLAYn` at apply time for the vendor calls.
   - Choose the backend per adapter.
   - Code: [[Windows Display Settings Cookbook]] Recipe 5.
4. **Foreground watcher**
   - `EVENT_SYSTEM_FOREGROUND` out-of-context.
   - Resolve the full exe path (query-limited access only).
   - Debounce about 200 ms.
5. **Profile engine**
   - Rules: exe path or name → per-display `ColorState`, an optional HDR toggle and an optional resolution.
   - Default profile = the snapshot of the user's original values.
   - Scoring and merge rules: [[Per-Game Profile Data Model and UI]].
6. **StateJournal (crash safety core)**
   - Before the *first* write to any display, persist the originals and `dirty=true` (atomic write: temp file + flush + rename).
   - Keep the *first* original per display (switching between two game profiles must not overwrite it).
   - After restoring the defaults, set `dirty=false`. If a journaled display is unplugged, stay dirty and retry when it returns.
7. **Safe reset paths:** see section 3 below.
8. **Re-apply triggers**
   - `SystemEvents.DisplaySettingsChanged`, resume (`PowerModeChanged`), HDR toggle, ADLX change events.
   - Re-apply the *current* profile (gamma ramps get reset by these).
   - Ignore display events for ~1 s after your own mode/HDR changes, or you'll loop.
9. **Startup**
   - Opt-in "Start with Windows." `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` (what vibranceGUI uses) is simple and needs no admin. Quote the exe path and add `--tray`.
   - MSIX builds use a StartupTask instead.
   - Start minimised to the tray.
10. **UI**
    - Main window: displays (cards with a live preview swatch), profiles list, "Add game" (running-process picker, Steam/Epic import), hotkeys, About/Licence.
    - Tray flyout: current profile, quick vibrance slider, Reset.
    - Check it against [[UI Review Checklist]].
11. **Hotkeys:** toggle on/off, cycle profile, and a **panic reset** (`RegisterHotKey` + `MOD_NOREPEAT`). Skip F12 and `MOD_WIN` combos.
12. **Packaging and selling**
    - Code-sign the exe, offer a portable zip plus an installer, and add an update check.
    - Licence keys or a Steam release, see [[Monetisation and Payments]].
    - Credit third-party licences (LGPL/MIT) in About.

### Milestones

| Milestone | Scope | Rough effort (solo, evenings) |
|---|---|---|
| M1 Prototype | Tray + NVAPI backend + one hard-coded game | 1 week |
| M2 Safe core | Journal, watchdog, recover-on-launch, panic hotkey | 1 week |
| M3 Profiles | JSON model, matcher, settings UI, process picker | 2 weeks |
| M4 Multi-vendor | ADLX shim, IGCL experimental, gamma fallback, router | 2 weeks |
| M5 Polish | First-run wizard, Steam/Epic import, HDR awareness, resolution per game | 2 weeks |
| M6 Ship | Signing, installer, licence, website, compatibility page | 1 week |

(Effort numbers are a rough estimate, not measured.)

## 3. Safe reset on exit or crash

| Scenario | Handler | Action |
|---|---|---|
| Normal quit (tray → Quit) | Your Quit command | Restore originals, clear the journal, unhook, exit |
| Windows logoff or shutdown | `SystemEvents.SessionEnding` / `WM_QUERYENDSESSION` / `WM_ENDSESSION` | Restore quickly (a few hundred ms max) |
| Managed exception | `AppDomain.UnhandledException`, `Application.ThreadException`, `TaskScheduler.UnobservedTaskException` | Log, restore, exit |
| Process exit | `AppDomain.ProcessExit` | Restore if still dirty |
| **Hard kill / native crash / power loss** | No handler runs | (a) **Watchdog** process restores on unexpected parent exit. (b) On **next launch**, if `dirty=true`, restore before anything else |
| Driver or vendor app overwrote values | DisplayWatcher | Re-apply the profile or show "overwritten" |
| User panic | Panic hotkey / tray "Reset now" | Restore originals immediately |
| Monitor unplugged while dirty | Display change handler | Keep entry dirty; restore when it reappears |
| Driver update/restart mid-game | Display change + SDK errors | Back off 5 s, re-enumerate, re-apply |

Not run — check before use.
```csharp
// Watchdog sketch: started by the main app with its PID as an argument.
var parent = Process.GetProcessById(int.Parse(args[0]));
parent.WaitForExit();                       // returns on any kind of exit
var j = Journal.Load();
if (j?.Dirty == true) { DisplayController.Restore(j.Originals); Journal.MarkClean(); }
```

The production version (single-instance watchdog, owner-PID check, EcoQoS, restore-on-launch) is Step 8 of [[Project Walkthrough - Gaming Tray Utility]].

**Also document a manual escape hatch:** "If colours look wrong, press Ctrl+Alt+R, or open the NVIDIA Control Panel / AMD Adrenalin and reset colour settings."

## 4. Test matrix

| Area | Cases |
|---|---|
| GPUs | NVIDIA desktop, NVIDIA laptop (expect unsupported), AMD, Intel iGPU, hybrid laptop |
| Displays | Single, dual mixed refresh, HDR on/off, monitor unplugged mid-game, sleep/resume |
| Games | Borderless, exclusive fullscreen, launcher → game exe handoff, games with anti-cheat (verify no injection; run the [[Anti-Cheat Compatibility Checklist]] protocol) |
| Failure | Kill via Task Manager mid-profile → watchdog restores; reboot while dirty → restored on next launch |
| Competing apps | NVIDIA App filters, Adrenalin, f.lux/Night Light, vibranceGUI also running |
| Session | Sign out / shut down with a profile active; fast user switching; RDP into the machine |
| Upgrade | Install v1.1 over v1.0 with a dirty journal (the new version must still restore) |

## 5. Risks and mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| NVIDIA changes/removes private DVC functions | Low–medium | Fail soft, detect at startup, gamma fallback, ship fixes fast |
| Users stuck with oversaturated colours | Medium without journal | Journal + watchdog + launch recovery + panic hotkey + manual escape doc |
| Anti-cheat false positive | Low if checklist followed | External-only design, signed binaries, public compatibility table |
| HDR makes vibrance look wrong | Medium | Detect HDR per display, show a hint, separate HDR profile values |
| Support load from odd setups | High | Diagnostics export, activity log, "why unsupported" reasons |

## Checklist before v1.0
- [ ] Journal written and flushed before the first colour write; first original per display kept.
- [ ] Watchdog restores within ~1 s of End task; next launch restores if both died.
- [ ] Panic hotkey and tray "Reset now" work with the main window closed.
- [ ] Every display shows Applied / Overwritten / Unsupported (with reason) / Paused / HDR.
- [ ] No admin prompt; no handles to games beyond query/synchronize ([[Anti-Cheat Compatibility Checklist]]).
- [ ] HDR on → no gamma, separate HDR value.
- [ ] Display change / resume / HDR toggle re-apply, with self-event suppression.
- [ ] Settings survive corruption (backup + defaults) and schema migration tests pass.
- [ ] Signed exe and DLLs; SmartScreen reputation plan ([[Code Signing and SmartScreen]]).
- [ ] Public "What we touch" page and dated compatibility table.
- [ ] Diagnostics export with no personal paths or window titles.

## Worked example

**Goal:** turn milestones M1 and M2 into a vertical slice one developer can finish in about two weeks of evenings: one NVIDIA display, one hard-coded game (`cs2.exe`), and the full crash-safety stack working before any UI exists. Everything after this is "more profiles, more vendors, nicer screens".

**Step 1 — project layout (one solution, four projects).**

| Project | Type | Holds |
|---|---|---|
| `DisplayColour.App` | WinForms, `net10.0-windows`, `<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>` | Tray icon, startup order, hotkeys |
| `DisplayColour.Core` | Class library | `ProfileEngine`, `StateJournal`, `IDisplayBackend`, models — no Win32 |
| `DisplayColour.Native` | Class library | `NvapiBackend`, CCD identity, WinEvent hook (all P/Invoke) |
| `DisplayColour.Watchdog` | Console, `WinExe` output (no window) | Waits for the parent, restores from the journal |

Keeping `Core` free of P/Invoke means the engine and journal get fast unit tests with a fake backend ([[Template - .NET Solution Conventions]]).

**Step 2 — the startup order is the safety design.** Write it as code first, even with empty methods, so nobody later moves "show the window" above "recover".

Not run — check before use.
```csharp
// DisplayColour.App/Program.cs
internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        using var single = new Mutex(true, @"Local\DisplayColour-6f1c2a3e", out bool first);
        if (!first) { SignalExistingInstance(); return 0; }              // named EventWaitHandle "Local\DisplayColour-show"

        ApplicationConfiguration.Initialize();
        var paths   = AppPaths.Create();                                   // %APPDATA%\DisplayColour, %LOCALAPPDATA%\DisplayColour
        var log     = Log.Open(paths.LogFile);
        var journal = new StateJournal(paths.JournalFile);
        var backends = BackendRouter.Create(log);                          // NVAPI only in M1; others return "unsupported"

        // 1. Recover BEFORE anything else can write colours.
        if (journal.IsDirty)
        {
            log.Info("Dirty journal found at launch: restoring originals");
            backends.RestoreAll(journal.Originals);                        // displays that are missing stay dirty
            journal.MarkCleanIfEmpty();
        }

        // 2. Last-chance handlers (cheap, idempotent).
        AppDomain.CurrentDomain.UnhandledException += (_, _) => backends.RestoreAll(journal.Originals);
        Application.ThreadException += (_, e) => { log.Error(e.Exception); backends.RestoreAll(journal.Originals); };
        Microsoft.Win32.SystemEvents.SessionEnding += (_, _) => backends.RestoreAll(journal.Originals);

        // 3. Watchdog second, so a hard kill from here on is covered.
        Watchdog.StartFor(Environment.ProcessId, paths.WatchdogExe);

        // 4. Only now the engine, watcher, tray and hotkeys.
        var engine = new ProfileEngine(backends, journal, HardCodedProfiles.Cs2Only());
        using var watcher = new ForegroundWatcher(engine.OnForeground);     // EVENT_SYSTEM_FOREGROUND, out-of-context
        using var tray = new TrayIcon(engine, journal);
        Hotkeys.RegisterPanic(tray.Handle, () => engine.PanicReset());     // Ctrl+Alt+R, MOD_NOREPEAT

        Application.Run(tray.Context);                                      // returns after tray → Quit

        engine.RestoreAndStop();                                            // normal quit path
        journal.MarkCleanIfEmpty();
        return 0;
    }
}
```

**Step 3 — the journal's on-disk contract.** Small, versioned and written atomically. A future v1.3 must still read a v1.0 journal (test matrix row "Upgrade").

```json
{
  "schema": 1,
  "dirty": true,
  "writtenUtc": "2026-11-28T19:42:10Z",
  "originals": [
    { "devicePath": "\\\\?\\DISPLAY#GSM5B7F#5&1a2b3c4d&0&UID4353#{e6f07b5f-ee97-4a90-b076-33f57bf4eaa7}",
      "backend": "nvapi", "vibrance": 50, "hue": 0, "hdrValue": null }
  ]
}
```

(Example device path shape only; the GUID is the monitor device interface class.) Write with `File.WriteAllText(tmp)` → `FileStream.Flush(true)` → `File.Move(tmp, path, overwrite: true)`; the full class is Step 7 of [[Project Walkthrough - Gaming Tray Utility]].

**Step 4 — the M2 acceptance tests, run by hand on real hardware.**

| Test | Expected |
|---|---|
| CS2 in front → Alt+Tab to desktop | Vibrance changes within ~300 ms, returns within one debounce |
| End task DisplayColour.App in Task Manager while CS2 is in front | Watchdog restores within ~1 s; journal clean |
| End task both processes, then relaunch | Restored at launch before the tray icon appears |
| Unplug the monitor while dirty, quit, replug, relaunch | Journal stays dirty until the monitor returns, then restores |
| Press Ctrl+Alt+R with no window open | Instant restore, toast "Colours reset" |
| Sign out with CS2 in front | Colours normal at next sign-in |

**Step 5 — only then M3.** Replace `HardCodedProfiles.Cs2Only()` with the JSON model from [[Per-Game Profile Data Model and UI]]. Because the startup order and journal already exist, the profiles UI can't break the safety guarantee.

**Effort check (estimate, not measured):** Step 1–2 one evening, NVAPI backend two to three evenings ([[GPU Vendor Wrapper Design]]), journal + watchdog two evenings, the tests one evening.

## Pitfalls
- **Journal after write.** A crash between write and journal leaves colours changed forever. Fix: journal first, flush to disk, then write.
- **Overwriting the first original.** Switching CS2 → Valorant records CS2's value as "original". Fix: keep the first entry per display.
- **Feature creep before safety.** Profiles UI before the watchdog means early users get stuck. Fix: M2 (safe core) before M3.
- **Vendor checks in the UI.** `if (nvidia)` scattered everywhere. Fix: capabilities + reasons from the router.
- **Admin to "make it work".** Breaks R2 and drag-and-drop. Fix: optional elevated helper only for opt-in extras.
- **Per-alt-tab mode/HDR changes.** Black screens. Fix: mode/HDR only on game start/exit.
- **Starting on .NET 8 in late 2026.** Out of support. Fix: .NET 10 LTS.

## FAQ

**Will this get users banned in Valorant, CS2 or Fortnite?** The design never opens a game process beyond query/synchronize, never injects and never loads a driver, which is the same footprint as vibranceGUI and the vendors' own control panels. No anti-cheat vendor certifies third-party tools, so publish a dated compatibility table rather than a "100 % safe" promise ([[Anti-Cheat Compatibility Checklist]]).

**WinForms or WPF for v1?** Either works on .NET 10. WinForms is less code for a tray-first app; WPF (with WPF UI) looks more modern for the settings window. The engine and backends don't care, so pick by the UI you want to ship ([[Template - WPF Tray Utility]]).

**Why a separate watchdog process instead of just `ProcessExit`?** `ProcessExit` and exception handlers don't run on End task, a native crash in a vendor DLL or a power loss. Only a second process (plus restore-on-launch) covers those.

**How does it handle two monitors on different GPUs?** Each display gets its own backend from the router by adapter vendor ID, so an Intel laptop panel and an NVIDIA external monitor are both supported in one profile ([[GPU Vendor Wrapper Design]], [[Intel Arc Colour Control with IGCL]]).

**What about HDR?** Profiles keep separate SDR and HDR values; gamma ramps are never used in HDR. See [[HDR, Monitors and Multi-Monitor]].

**Do NVIDIA laptops work?** Often not for DVC when the internal panel is wired to the iGPU (Optimus); the panel then goes through IGCL or AMD. A MUX switch set to dGPU-only usually makes DVC available (**unverified** per model). Show the reason instead of failing silently.

**What do I charge, and where?** Anchor on Steam utilities in [[Gaming Utility Teardowns]]; a one-time Pro unlock fits this kind of tool. Selling routes and payment processors are in [[Where to Sell Desktop Software]] and [[Pricing Models for Desktop Utilities]].

**Can I start from vibranceGUI's code?** No. Its repo has no licence, so it's all-rights-reserved by default: read it to learn what calls it makes, then write your own ([[Reference Repos - Gaming Utilities and Hardware Tools]]).

## Unverified / changes fast
- .NET support dates (check https://dotnet.microsoft.com/platform/support/policy/dotnet-core before choosing).
- NVIDIA private DVC functions (could change in any driver).
- Effort estimates (rough estimate, not measured).
- Price points (anchored on Steam utilities in 2026-11; see [[Gaming Utility Teardowns]]).

## Key takeaways
- Put each vendor behind its own backend, and choose the backend per display adapter.
- A journal plus a watchdog plus restore-on-next-launch makes "never stuck with oversaturated colours" a real guarantee.
- Stay user-mode, non-admin and injection-free. That is a selling point, not a limitation.
- Re-apply on display, power and HDR events, because others will overwrite you.

## Feature ideas to reuse
- Live preview swatch and before/after split screenshot per profile.
- "Overwritten by NVIDIA App, re-apply?" detection.
- Per-game HDR auto-toggle and per-game resolution/refresh switching with revert (recipes in [[Windows Display Settings Cookbook]]).
- Profile export/import plus a community gallery.
- First-run wizard: detect the GPU → test the vibrance range → import Steam games → choose a hotkey.
- An Intel iGPU and laptop "experimental support" tier as a differentiator (IGCL saturation is confirmed by Intel's sample).
- "Test this profile for 10 s on the desktop" button.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — vibranceGUI (no licence: study only), NVIDIA/nvapi headers, nvidiaProfileInspector, LibreHardwareMonitor's multi-vendor detection.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and Twinkle Tray (tray utilities at scale), H.NotifyIcon, WPF UI, Velopack for updates.
- [[Template - WPF Tray Utility]] — the skeleton (single instance, tray, auto-start, settings, logs) this blueprint assumes.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — WinEvent hooks, `RegisterHotKey`, CCD calls.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — signed builds for milestone M6.
- [[Postmortems - Supply Chain and Update Failures]] — why the update channel and signing need care (CCleaner, ASUS Live Update).
- .NET support policy (primary): https://dotnet.microsoft.com/platform/support/policy/dotnet-core
- NVIDIA NVAPI headers (primary, MIT): https://github.com/NVIDIA/nvapi

## Sources
- https://github.com/juv/vibranceGUI
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/common/RegistryController.cs
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://vibrancegui.com/
- https://github.com/falahati/NvAPIWrapper
- https://gpuopen.com/manuals/adlx/adlx-index/
- https://github.com/intel/drivers.gpu.control-library
- https://github.com/HavenDV/H.NotifyIcon
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/nf-wingdi-setdevicegammaramp
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ne-wingdi-displayconfig_device_info_type
- https://dotnet.microsoft.com/platform/support/policy/dotnet-core — .NET lifecycle (not re-fetched 2026-11; dates from memory, **verify**)

## Related
- [[Project Walkthrough - Gaming Tray Utility]] — the code for this plan
- [[GPU Vendor Wrapper Design]] — backends and router
- [[Per-Game Profile Data Model and UI]] — settings schema and screens
- [[Windows Display Settings Cookbook]] — identity, modes, HDR
- [[Anti-Cheat Compatibility Checklist]] — non-negotiable rules
- [[DDC-CI Monitor Control from CSharp]] — Pro feature: hardware brightness
- [[Intel Arc Colour Control with IGCL]] — the Intel/laptop differentiator
- [[Tray Startup Single Instance and Hotkeys]] — tray, single instance, startup basics
- [[Packaging and Installers]], [[Code Signing and SmartScreen]], [[Auto-Update Options]]
- [[Pricing Models for Desktop Utilities]], [[Where to Sell Desktop Software]], [[Marketing a PC Utility]]
