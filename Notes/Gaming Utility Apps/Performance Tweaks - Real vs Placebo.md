---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, performance-tweaks]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Which 'game booster' tweaks are real, situational or placebo on Windows 10/11 (timer resolution, power plans and power-mode overlays, Game Mode, priority, affinity/CPU sets, RAM cleaners, HAGS), how to apply the honest ones per game session with crash-safe revert, and an A/B PresentMon harness to prove them; plus more honest tweaks (per-app GPU preference, windowed-game optimisations, driver frame caps), tweaks to refuse (VBS/HVCI, Secure Boot) and an in-game performance mode example."
use-when: ["deciding which performance features a gaming utility should offer", "switching power plan or process priority while a game runs", "answering 'does this tweak actually add FPS?'", "building a 'prove it' A/B frame-time test", "explaining Windows Game Mode or timer-resolution behaviour to users"]
stack: [csharp, dotnet, win32, powrprof, presentmon]
level: intermediate
verified: 2026-11-27
---

# Performance Tweaks: Real vs Placebo

> [!summary] TL;DR
> - **Global timer-resolution "boosters" are obsolete** since Windows 10 2004 (per-process) and Windows 11 (not guaranteed for hidden/inaudible processes). Don't sell them.
> - **Honest core:** session-scoped power plan switch, opt-in priority lowering of user-picked background apps, frame caps, frame generation/upscaling — each with auto-revert and a journal.
> - **Never touch the game process** (priority/affinity on games needs `PROCESS_SET_INFORMATION` and is anti-cheat-risky). Game Mode is Windows' own job; link to it rather than hacking registry keys.
> - **Ship proof:** ABAB PresentMon runs, show avg FPS, 1% low, frame-time SD and "no significant difference" when that's the truth.
> - Label everything Proven / Situational / Experimental.

## Use this note when
- You are scoping the "boost" or "game mode" part of a utility, or writing honest marketing about it.

Read instead: [[FPS Counter and Frametime Capture with PresentMon]] for the measurement pipeline; [[Anti-Cheat Compatibility Checklist]] for process-access rules; [[Benchmarks and Performance Tests]] for general benchmarking discipline.

"Game booster" features sell, but many are placebo or outdated. If you ship a tweak, ship a **measurement** with it. Use frame times from PresentMon, see [[Overlays, FPS Counters and Anti-Cheat Safety]] (it has a C# PresentMon reader and a 1%-low calculator).

## Verdict table

| Tweak | What it actually does | Verdict | Evidence |
|---|---|---|---|
| **Timer resolution apps** (force 0.5 ms / 1 ms globally) | Since **Windows 10 2004**, `timeBeginPeriod` no longer changes timer resolution for *other* processes. Since **Windows 11**, a minimised, occluded or inaudible process isn't guaranteed the higher resolution | **Mostly obsolete** as a "global" tweak. Games that need 1 ms request it themselves | Microsoft timeBeginPeriod docs (re-checked); Bruce Dawson's analysis |
| Registry `GlobalTimerResolutionRequests=1` | Reportedly restores the old global behaviour (Windows 11) | **Don't ship it.** The source author didn't verify it and advises against setting it on user machines | Reader comment on Dawson's post (unverified) |
| **Power plan → High / Ultimate Performance** | Ultimate Performance (2018, built for Workstations) aims to remove "micro-latencies" from fine-grained power management. Microsoft warned it uses more power | **Situational.** It can help some CPUs or latency-sensitive workloads. Mostly wasted power on desktops for gaming. Measure it | Microsoft announcement via press coverage; Bitsum |
| **Per-app power-plan switching** (Process Lasso Performance Mode) | Switches to a high-performance plan only while chosen apps run, and back afterwards | **Reasonable.** Honest version of the above with auto-revert | Bitsum |
| **Process priority / ProBalance** | Lowers priority of background hogs temporarily | **Real for CPU-saturated systems** (Bitsum cites a stress-test responsiveness win). Small effect on typical gaming | Bitsum (vendor claim) |
| **CPU affinity / CPU sets per game** | Pins threads to chosen cores (useful on hybrid or multi-CCD CPUs) | **Niche but real.** Can also hurt. Offer it with a revert | Bitsum feature list |
| **"RAM cleaner" / standby-list purge** | Forces the OS to drop cached memory | **Mostly placebo** unless a known stutter bug exists. Windows reuses standby memory on demand (general OS behaviour; no source checked here) | – (unverified) |
| **Kill background processes** (Razer Cortex-style boost) | Closes apps you choose | **Helps only if those apps use CPU, GPU or bandwidth.** Make the list explicit | Razer Cortex page (vague on mechanics) |
| **Disable HPET / `bcdedit` tweaks, "network throttling" registry keys, "Win32PrioritySeparation"** | Various | **Unverified. Don't ship without your own A/B data.** Risky to revert | – |
| **Frame generation / upscaling** (Lossless Scaling LSFG, AMD AFMF) | Genuine extra frames or lower render cost | **Real** (perceived smoothness), with added latency and artefacts | Steam page; AMD |
| **Frame limiter / capping** (RTSS, driver caps) | Steadier frame pacing | **Real**, and often the best "smoothness" tweak | RTSS feature set |
| **EcoQoS for *your own* background helpers** | Tells Windows a process isn't foreground-critical (lower clocks / efficient cores) | **Real and honest**, but only for your tool, never for games | Microsoft `SetProcessInformation` docs |

```mermaid
flowchart TD
  T[Proposed tweak] --> Q1{Documented OS / vendor mechanism?}
  Q1 -- no --> X[Don't ship, or 'Experimental' + mandatory A/B]
  Q1 -- yes --> Q2{Revertible exactly, incl. after a crash?}
  Q2 -- no --> X
  Q2 -- yes --> Q3{Needs admin or touches the game process?}
  Q3 -- touches game --> AC["Check Anti-Cheat Compatibility Checklist, usually no"]
  Q3 -- admin --> H[Separate opt-in elevated helper]
  Q3 -- neither --> Q4{A/B shows a significant change?}
  H --> Q4
  Q4 -- yes --> P[Ship as 'Proven' with the result card]
  Q4 -- no --> M[Myth Buster page instead]
```

## Timer resolution in detail (from Microsoft docs)
- `timeBeginPeriod(uPeriod)` must be paired with `timeEndPeriod` using the same value.
- Before 2004 it was global, and the lowest request across processes won. From 2004 it only applies to processes that called it.
- Windows 11 drops the guarantee for invisible or inaudible windowed processes. `SetProcessInformation` documents this behaviour, and lets a process explicitly opt *out* of honouring its own requests (`PROCESS_POWER_THROTTLING_IGNORE_TIMER_RESOLUTION`) to save power.
- Higher resolution **costs power** and can increase scheduler overhead. It doesn't improve QPC accuracy.
- **Implication:** a tray app that calls `timeBeginPeriod(1)` only speeds up its *own* `Sleep()` calls. Marketing it as an FPS boost would be dishonest.

## Honest tweak #1: session-scoped power plan

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public static class PowerPlans
{
    // Built-in scheme GUIDs (well-known values from powercfg /list; Ultimate Performance is hidden by default).
    public static readonly Guid Balanced = new("381b4222-f694-41f0-9685-ff5bb260df2e");
    public static readonly Guid HighPerformance = new("8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c");
    public static readonly Guid PowerSaver = new("a1841308-3541-4fab-bc81-f71556f20b4a");

    [DllImport("powrprof.dll")] private static extern uint PowerGetActiveScheme(IntPtr root, out IntPtr guidPtr);
    [DllImport("powrprof.dll")] private static extern uint PowerSetActiveScheme(IntPtr root, ref Guid scheme);
    [DllImport("kernel32.dll")] private static extern IntPtr LocalFree(IntPtr h);

    public static Guid GetActive()
    {
        uint r = PowerGetActiveScheme(IntPtr.Zero, out var p);
        if (r != 0) throw new System.ComponentModel.Win32Exception((int)r);
        try { return Marshal.PtrToStructure<Guid>(p); } finally { LocalFree(p); }   // caller frees with LocalFree
    }

    public static bool TrySetActive(Guid scheme)
    {
        uint r = PowerSetActiveScheme(IntPtr.Zero, ref scheme);
        return r == 0;     // fails on managed PCs where policy locks the plan; don't retry
    }
}

// Usage inside the profile engine:
//   on game start:  _savedPlan = PowerPlans.GetActive(); journal it; PowerPlans.TrySetActive(PowerPlans.HighPerformance);
//   on game exit:   PowerPlans.TrySetActive(_savedPlan);
//   on laptops on battery (SystemInformation.PowerStatus.PowerLineStatus == Offline): skip, and say why.
```

- Switching plans works for standard users on default Windows configurations in typical testing; group policy can block it (unverified across editions).
- Windows 11's Settings "Power mode" slider is an overlay on top of the plan, and changing plans may not move the slider (unverified). Show the plan name you set, not the slider.
- Journal the original plan before switching, so a crash doesn't leave the user on High Performance forever (journal pattern: [[Project Walkthrough - Gaming Tray Utility]]).

### Power plan vs Windows 11 "Power mode" (overlay schemes)

Windows 10/11 has two layers: the classic **power plan** (scheme GUID, `PowerSetActiveScheme`) and a **power mode overlay** (the Settings slider: Best power efficiency / Balanced / Best performance) applied on top of the Balanced plan. Many modern laptops ship only Balanced and rely on the overlay.

| Overlay | GUID (community-documented, **unverified**) |
|---|---|
| Best power efficiency | `961cc777-2547-4f9d-8174-7d86181b8a7a` |
| Balanced (no overlay) | `00000000-0000-0000-0000-000000000000` |
| Best performance | `ded574b5-45a0-4f42-8737-46345c09c238` |

- Reading: `PowerGetEffectiveOverlayScheme(out Guid)` (powrprof) is the function community tools use; setting: `PowerSetActiveOverlayScheme(Guid)` is **undocumented** (the Learn pages I tried returned 404 in 2026-11). Treat both as experimental, feature-detect with `NativeLibrary.TryGetExport`, and fall back to "open Settings → System → Power" (`ms-settings:powersleep`).
- On laptops prefer the overlay (it's what OEM tuning expects); on desktops a plan switch is fine.
- Never set either while on battery without asking.

Not run — check before use.
```csharp
internal static class PowerOverlay
{
    [DllImport("powrprof.dll", EntryPoint = "PowerGetEffectiveOverlayScheme")] private static extern uint GetEffective(out Guid g);
    [DllImport("powrprof.dll", EntryPoint = "PowerSetActiveOverlayScheme")]    private static extern uint SetActive(Guid g);

    public static bool IsAvailable() =>
        NativeLibrary.TryLoad("powrprof.dll", out var h) && NativeLibrary.TryGetExport(h, "PowerSetActiveOverlayScheme", out _);

    public static Guid? TryGet() { try { return GetEffective(out var g) == 0 ? g : null; } catch (EntryPointNotFoundException) { return null; } }
    public static bool TrySet(Guid g) { try { return SetActive(g) == 0; } catch (EntryPointNotFoundException) { return false; } }
}
// Journal TryGet() before changing; restore on game exit. Undocumented: disable the feature if it ever throws.
```

## Windows Game Mode (what it is, what you can do)

- **Game Mode** (Settings → Gaming → Game Mode, on by default in Windows 11) prioritises the foreground game: it limits background Windows Update activity/notifications and can reserve CPU resources for games that ask (Microsoft's description; mechanism details **unverified**).
- There is **no public API to toggle Game Mode** for another app (none found). Don't flip the per-user registry value some guides mention (`HKCU\Software\Microsoft\GameBar\AutoGameModeEnabled`, **unverified**); link to `ms-settings:gaming-gamemode` instead.
- Games themselves can query it: `HasExpandedResources(out BOOL)`, `GetExpandedResourceExclusiveCpuCount(out ULONG)` and `ReleaseExclusiveCpuSets()` in `expandedresources.h` (Windows 10+). Your *utility* doesn't benefit from calling them — they describe the calling process.
- Honest feature: show "Game Mode: on/off" in your diagnostics and a button to the setting.

## Other system toggles users ask about

| Setting | What it does | Verdict for your app |
|---|---|---|
| Hardware-accelerated GPU scheduling (HAGS) | GPU manages its own scheduling queue (Settings → Display → Graphics); needed for DLSS Frame Generation on NVIDIA | Show the state; don't toggle (needs reboot, admin; **unverified** registry) |
| Variable refresh rate (Windows VRR toggle) | Lets DX11/12 windowed games use VRR | Show; link to Settings |
| Optimizations for windowed games | Flip-model upgrade for old DX10/11 windowed games | Show; link |
| Memory integrity (HVCI) | Security; small perf cost in some benchmarks | **Never** suggest turning off — some anti-cheats require it on |
| Core parking / `bcdedit` / HPET | Folklore, risky revert | Don't ship |
| Visual effects off | Desktop animations | Placebo for games |

## Honest tweak #2: background process priority (opt-in)

Not run — check before use.
```csharp
/// Lowers priority of user-chosen background apps during a game; restores afterwards.
/// Only for processes the user picked - never the game itself, never protected processes.
public sealed class BackgroundDeprioritiser
{
    private readonly Dictionary<int, System.Diagnostics.ProcessPriorityClass> _saved = new();

    public void Apply(IEnumerable<string> processNames)
    {
        foreach (var name in processNames)
        foreach (var p in System.Diagnostics.Process.GetProcessesByName(name))
            using (p)
            {
                try { _saved.TryAdd(p.Id, p.PriorityClass); p.PriorityClass = System.Diagnostics.ProcessPriorityClass.BelowNormal; }
                catch (System.ComponentModel.Win32Exception) { /* access denied: elevated or protected; skip and report */ }
                catch (InvalidOperationException) { /* exited */ }
            }
    }

    public void Revert()
    {
        foreach (var (pid, prio) in _saved)
            try { using var p = System.Diagnostics.Process.GetProcessById(pid); p.PriorityClass = prio; } catch { }
        _saved.Clear();
    }
}
```

Changing priority needs `PROCESS_SET_INFORMATION` on the target, which is more than the query-only rule in [[Anti-Cheat Compatibility Checklist]]. That's acceptable for apps like a browser or launcher the user picked, but **never** do it to a game or anything anti-cheat related.

**Priority classes** (for user-picked background apps only):

| `ProcessPriorityClass` | Win32 constant | Use |
|---|---|---|
| `Idle` | `IDLE_PRIORITY_CLASS` `0x40` | Heavy background jobs (renders, archivers) |
| `BelowNormal` | `BELOW_NORMAL_PRIORITY_CLASS` `0x4000` | Browsers, launchers, chat during games (the default choice) |
| `Normal` | `NORMAL_PRIORITY_CLASS` `0x20` | Restore target |
| `AboveNormal` / `High` | `0x8000` / `0x80` | Don't — that's what booster folklore does to games |
| `RealTime` | `0x100` | Never (can starve input and audio) |

**CPU sets for your own process:** if your tray app does any real work during games (it shouldn't), you can keep it off the cores a game prefers with `SetProcessDefaultCpuSets(GetCurrentProcess(), ids, count)` after reading `GetSystemCpuSetInformation`. EcoQoS (below) is usually enough and simpler.

## Honest tweak #3: make your own tool light (EcoQoS)
Your tray app and its helpers should cost nothing during games. Microsoft's guidance: EcoQoS suits work that doesn't contribute to the foreground experience, and shouldn't be used for performance-critical or foreground work. So: EcoQoS on the watchdog and any background scanner; normal QoS on the code path that applies profiles on alt-tab. Code: `EcoQos.EnableForCurrentProcess()` in Step 8 of [[Project Walkthrough - Gaming Tray Utility]].

## How to ship tweaks honestly
1. **Snapshot before changing** (power plan GUID, priorities, registry values) and offer one-click **revert all**.
2. **Measure:** run a 60 s PresentMon capture with the tweak off and on. Show avg FPS, 1% low and frame-time variance, plus "no significant difference" when that's the result.
3. **Scope tweaks to the game session** (apply on start, revert on exit), as Process Lasso's Performance Mode does.
4. **Never require admin for the basic app.** Elevate a separate helper only for opt-in system tweaks.
5. **Label clearly:** "Proven / Situational / Experimental."

### A/B harness ("Prove it" mode)

Not run — check before use.
```csharp
public sealed record RunResult(double AvgFps, double Low1, double FrameTimeStdMs, int Frames);

/// Alternate A and B runs (ABAB...) to cancel out warm-up and thermal drift. Untested sketch.
public static async Task<(RunResult A, RunResult B, bool Significant)> ProveItAsync(
    string presentMonExe, string game, Func<Task> applyB, Func<Task> revertToA, int seconds = 60, int pairs = 2)
{
    var a = new List<double>(); var b = new List<double>();
    for (int i = 0; i < pairs; i++)
    {
        await revertToA(); a.AddRange(await CaptureAsync(presentMonExe, game, seconds));
        await applyB();    b.AddRange(await CaptureAsync(presentMonExe, game, seconds));
    }
    await revertToA();
    RunResult Summ(List<double> ms) { var s = new FrameStats(int.MaxValue); ms.ForEach(s.Add); var c = s.Compute();
                                      return new RunResult(c.Avg, c.Low1Pct, c.StdDevMs, ms.Count); }
    var ra = Summ(a); var rb = Summ(b);
    // Crude significance: Welch's t on frame times; |t| > 3 and > 2 % change in mean.
    double ma = a.Average(), mb = b.Average();
    double va = a.Sum(x => (x - ma) * (x - ma)) / (a.Count - 1), vb = b.Sum(x => (x - mb) * (x - mb)) / (b.Count - 1);
    double t = (ma - mb) / Math.Sqrt(va / a.Count + vb / b.Count);
    bool sig = Math.Abs(t) > 3 && Math.Abs(ma - mb) / ma > 0.02;
    return (ra, rb, sig);
}

static async Task<List<double>> CaptureAsync(string exe, string game, int seconds)
{
    var frames = new List<double>();
    using var pm = new PresentMonReader(exe, game, seconds);   // from the Overlays note
    pm.FrameMs += ms => { lock (frames) frames.Add(ms); };
    await Task.Delay(TimeSpan.FromSeconds(seconds + 2));
    return frames;
}
```

Frame times are autocorrelated, so the t-test overstates confidence; the 2 % practical threshold and ABAB ordering matter more. Tell users to repeat the same in-game scene (a benchmark mode or a fixed walk).

## More honest tweaks worth shipping

These are documented Windows or driver settings with a real, measurable effect in specific situations. Each one is per-app, reversible and needs no access to the game process.

| Tweak | Mechanism | When it helps | How to apply honestly |
|---|---|---|---|
| **Per-app GPU preference (hybrid laptops)** | Windows Settings → System → Display → Graphics stores per-app choices under `HKCU\Software\Microsoft\DirectX\UserGpuPreferences`, value name = full exe path, data like `GpuPreference=2;` (2 = high performance) | Laptops where a game runs on the iGPU by mistake: often the biggest real "boost" a tool can give | Read first, journal, write only the `GpuPreference` part, keep other `key=value;` pairs in the same string; tell the user the game must restart |
| **Optimizations for windowed games** | Same key, `SwapEffectUpgradeEnable=1;` per app (or the global toggle in Graphics settings) upgrades old blt-model DX10/11 games to flip model | Older DX10/11 games in borderless/windowed (`Composed: Copy with GPU GDI` in PresentMon) | Show it only when PresentMon reports a copy-model `PresentMode`; A/B it; revert per app |
| **Driver frame cap per game** | NVIDIA DRS (NvAPI profiles), AMD ADLX, Intel IGCL `CTL_3D_FEATURE_FRAME_LIMIT` | Uneven frame pacing, heat/noise, laptops on battery | Cap a few FPS under the refresh rate with VRR; show frame-time SD before/after |
| **Background recording off while not wanted** | Windows Game Bar "Record what happened" setting | Weak GPUs or laptops where the encoder and disk writes compete | Link to the Settings page rather than writing the registry; explain the trade (no instant replay) |
| **Close or pause chosen apps** | User-picked list; ask the app to close (`WM_CLOSE`) or leave it alone | Browsers with video, sync clients, launcher updaters using disk or CPU | Never kill silently; never touch anti-cheat, audio, voice-chat or security processes |
| **Pause your own work** | Your tray app enters "game mode": stops polling, telemetry uploads, update checks | Always | Free, honest and the first thing to do |

The `UserGpuPreferences` string format is as remembered from the Windows Settings implementation and community documentation — **verify** by changing the setting in Windows and reading the value back on the target build before writing it from code.

Not run — check before use.
```csharp
// Per-app GPU preference with journal-friendly read/modify/write. HKCU only: no admin needed.
using Microsoft.Win32;

public static class GpuPreference
{
    const string KeyPath = @"Software\Microsoft\DirectX\UserGpuPreferences";

    public static string? Read(string exePath)
    {
        using var k = Registry.CurrentUser.OpenSubKey(KeyPath);
        return k?.GetValue(exePath) as string;                     // e.g. "GpuPreference=2;" or null
    }

    /// pref: 0 = let Windows decide, 1 = power saving, 2 = high performance. Returns the previous raw string for the journal.
    public static string? Write(string exePath, int pref)
    {
        using var k = Registry.CurrentUser.CreateSubKey(KeyPath, writable: true);
        string? previous = k.GetValue(exePath) as string;
        var parts = (previous ?? "").Split(';', StringSplitOptions.RemoveEmptyEntries)
                                    .Where(p => !p.StartsWith("GpuPreference=", StringComparison.OrdinalIgnoreCase))
                                    .Append($"GpuPreference={pref}");
        k.SetValue(exePath, string.Join(";", parts) + ";", RegistryValueKind.String);
        return previous;
    }

    public static void Restore(string exePath, string? previous)
    {
        using var k = Registry.CurrentUser.CreateSubKey(KeyPath, writable: true);
        if (previous is null) k.DeleteValue(exePath, throwOnMissingValue: false);
        else k.SetValue(exePath, previous, RegistryValueKind.String);
    }
}
```

## Tweaks to refuse, even though users ask

| Request | Why refuse | What to say |
|---|---|---|
| Turn off Memory Integrity (HVCI), VBS or Core Isolation | Real but small FPS effect on some systems, large security cost, and **some anti-cheats now require it**: FACEIT made IOMMU and VBS mandatory for players above 3,000 Elo in August 2025 and is rolling it out further; TPM 2.0 and Secure Boot became mandatory for FACEIT on 2025-11-25 | "Your anti-cheat or security may need this on. We don't change it." |
| Disable Windows Defender / real-time protection | Security; also looks like malware behaviour to AV engines scanning your app | Never |
| Disable Secure Boot or TPM for "performance" | No performance effect; breaks FACEIT and Vanguard requirements on Windows 11 | Never |
| `bcdedit` tweaks (`useplatformclock`, `disabledynamictick`, HPET) | Boot-level, hard to revert, mixed or negative evidence | Myth Buster page only |
| Raise the game's priority to Realtime/High | Opens the game process with set-information rights; can starve audio and input; anti-cheat risk | "Windows already boosts the foreground game." |
| "Clean RAM" every N minutes | Throws away useful cache; can cause stutter | Myth Buster page |
| Registry "network throttling" / Nagle tweaks for lower ping | Mostly no effect on modern games (UDP); hard to test | Show real ping/packet-loss diagnostics instead |

## What great looks like

- [ ] Every tweak has a label (Proven / Situational / Experimental / Myth) backed by a linked A/B result or a documented mechanism.
- [ ] Every change is per-session or per-app, journalled before it is made, and reverted on game exit, app exit, crash recovery and uninstall. A "Revert everything" button exists and works offline.
- [ ] Nothing opens the game process beyond `PROCESS_QUERY_LIMITED_INFORMATION`; no driver, no service unless clearly needed and opt-in.
- [ ] Admin-only tweaks live in a separate, signed, opt-in helper with a clear prompt reason; the tray app itself is never elevated.
- [ ] The A/B result card shows run-to-run noise and says "no measurable difference" when that is the result.
- [ ] Battery awareness: no high-performance plan on battery unless the user overrides it per game.
- [ ] Marketing copy uses the same labels as the app; no "up to +X % FPS" without a reproducible test and hardware listed.

## Statistics for the A/B card (small runs, honest answer)

Four runs (ABAB) are too few for textbook tests, but a simple rule works: compare the difference between A and B with the spread inside A and inside B.

Not run — check before use.
```csharp
public static class AbVerdict
{
    /// a and b: average FPS of each run (2+ runs each). Returns a user-facing verdict.
    public static string Judge(IReadOnlyList<double> a, IReadOnlyList<double> b)
    {
        double ma = a.Average(), mb = b.Average();
        double noise = Math.Max(Range(a), Range(b));                  // run-to-run spread
        double delta = mb - ma, pct = 100 * delta / ma;
        if (Math.Abs(pct) < 2 || Math.Abs(delta) <= noise)
            return $"No measurable difference ({pct:+0.0;-0.0} %, within run-to-run noise of {noise:0.0} FPS)";
        return pct > 0 ? $"B faster by {pct:0.0} % (noise {noise:0.0} FPS)"
                       : $"B slower by {-pct:0.0} % (noise {noise:0.0} FPS)";
    }
    static double Range(IReadOnlyList<double> x) => x.Max() - x.Min();
}
```

Run the same check on P1 lows. A tweak that raises average FPS but lowers 1% lows is a smoothness regression; say so.

## Second worked example: an indie game's built-in "Performance mode"

Context: an indie game (Unity or Godot) gets reviews saying "stutters on my laptop". The developer adds a performance panel inside the game. Same honesty rules, different place: here the game is your own code, so you can measure from inside.

What to ship:
1. **A built-in benchmark scene** (fixed camera path, 60 s) that records frame times with the engine's own timing (`Time.unscaledDeltaTime` in Unity, `Performance.get_monitor(Performance.TIME_PROCESS)` and frame delta in Godot) and shows avg FPS, P1 low and stutter count with the same definitions as [[FPS Counter and Frametime Capture with PresentMon]].
2. **Real levers only:** frame cap (with VRR hint), render scale / upscaler, shadow and post-processing quality, VSync mode. Each shows its measured effect after the user runs the benchmark.
3. **A "laptop on battery" preset** that caps to 30/40 FPS and lowers render scale, suggested when `SystemInfo.batteryStatus` (Unity) reports discharging.
4. **A hybrid-GPU check:** if the renderer reports the integrated GPU while a discrete GPU exists, show a one-time tip linking to Windows Graphics settings (don't write the registry from a game).
5. **No "booster" buttons** that claim to change Windows. A game shouldn't change system power plans or priorities.

The engine side is covered in [[Performance and Profiling in Engines]] and [[Performance Budgets and Measurement Recipes]].

## Common AI mistakes with performance tweaks

| Mistake | Fix |
|---|---|
| Writing a "booster" that sets `timeBeginPeriod(1)` and claims FPS gains | Since Windows 10 2004 it only affects your own process |
| Setting `HIGH_PRIORITY_CLASS` on the game | Don't open the game process; Windows boosts the foreground app |
| Enabling "Ultimate Performance" permanently with `powercfg -duplicatescheme` and never removing it | Session-scoped plan switch with journal; delete any scheme you created on uninstall |
| Suggesting "disable Core Isolation for FPS" | Refuse; anti-cheats (FACEIT) now require VBS/TPM/Secure Boot |
| Bundling registry "tweak packs" from forums | Each key needs a documented mechanism, a revert and an A/B result |
| Measuring with one run each | ABAB minimum; report noise |
| Closing processes by name list with `Process.Kill()` | User-picked list, polite close, never security/anti-cheat/voice apps |
| Requiring admin for the whole app | Separate opt-in elevated helper only for the tweaks that need it |

## Edge cases and failure modes
- **Laptops on battery:** High Performance drains fast and may be overridden by the OEM's own power software. Skip on battery.
- **OEM utilities** (Armoury Crate, Lenovo Vantage...) may switch plans themselves. Detect "plan changed by someone else" and stop fighting.
- **Crash while tweaked:** journal and restore on next launch, same as display values.
- **Thermal throttling** makes the second run slower than the first; ABAB ordering mitigates it.
- **Placebo by measurement:** a run with the overlay drawing at high Hz is itself a tweak. Keep the overlay off or constant during A/B runs.

## Testing
- Unit-test the stats (known frame-time arrays → known 1% lows).
- Verify revert after a kill: set High Performance via a game profile, End task the app, relaunch, plan restored.
- Compare your A/B result against PresentMon's own capture app for the same runs.

## Worked example

Goal: add an opt-in "Game session tweaks" panel to a "game mode" tray app's per-game profile (here `SessionBoost`): switch to High Performance while the game runs (desktop or plugged-in laptop only), lower the priority of user-picked background apps, and keep the tray app itself on EcoQoS. Every change is written to a journal *before* it is made, reverted when the game exits, and reverted on next launch if the app crashed. Other per-game settings the app may have (audio device, overlay, display colour) are separate modules and untouched by this panel.

### Step 1 — the journal (same pattern as any restore-on-crash journal)

Not run — check before use.
```csharp
// src/SessionBoost.Core/Tweaks/TweakJournal.cs
using System.Text.Json;

public sealed record TweakJournalEntry(
    DateTimeOffset At, string Game,
    Guid? OriginalPowerPlan, Guid? AppliedPowerPlan,
    Dictionary<int, string> OriginalPriorities);  // pid -> ProcessPriorityClass name

public static class TweakJournal
{
    private static readonly string PathOnDisk = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SessionBoost", "tweak-journal.json");

    public static void Write(TweakJournalEntry e)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(PathOnDisk)!);
        string tmp = PathOnDisk + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(e));
        File.Move(tmp, PathOnDisk, overwrite: true);       // atomic-enough replace: never a half-written journal
    }

    public static TweakJournalEntry? Read() =>
        File.Exists(PathOnDisk) ? JsonSerializer.Deserialize<TweakJournalEntry>(File.ReadAllText(PathOnDisk)) : null;

    public static void Clear() { try { File.Delete(PathOnDisk); } catch (IOException) { } }
}
```

### Step 2 — apply on game start, with the battery and policy checks

`SystemInformation.PowerStatus.PowerLineStatus` (WinForms) or `GetSystemPowerStatus` (`SYSTEM_POWER_STATUS.ACLineStatus`: `0` offline, `1` online, `255` unknown) tells you whether a laptop is on battery. Skip the plan switch on battery and say so in the tray tooltip.

Not run — check before use.
```csharp
// src/SessionBoost.Core/Tweaks/SessionTweaks.cs
public sealed class SessionTweaks(BackgroundDeprioritiser deprioritiser)
{
    private TweakJournalEntry? _active;

    public string Apply(string game, GameTweakSettings s)
    {
        Guid? original = null, applied = null;
        var notes = new List<string>();

        if (s.HighPerformancePlan)
        {
            if (System.Windows.Forms.SystemInformation.PowerStatus.PowerLineStatus == System.Windows.Forms.PowerLineStatus.Offline)
                notes.Add("on battery: power plan unchanged");
            else
            {
                original = PowerPlans.GetActive();
                if (original != PowerPlans.HighPerformance) applied = PowerPlans.HighPerformance;
            }
        }

        // 1) journal FIRST, 2) then change. A crash between the two leaves a harmless journal.
        _active = new TweakJournalEntry(DateTimeOffset.UtcNow, game, original, applied, new());
        TweakJournal.Write(_active);

        if (applied is Guid plan && !PowerPlans.TrySetActive(plan))
        { notes.Add("power plan locked by policy"); _active = _active with { AppliedPowerPlan = null }; }

        if (s.BackgroundApps.Count > 0)
        {
            deprioritiser.Apply(s.BackgroundApps);        // never contains the game; enforced in the profile editor
            _active = _active with { OriginalPriorities = deprioritiser.SavedSnapshot() };
        }
        TweakJournal.Write(_active);
        return notes.Count == 0 ? "Session tweaks on" : string.Join("; ", notes);
    }

    public void Revert()
    {
        if (_active is null) return;
        if (_active.OriginalPowerPlan is Guid orig && _active.AppliedPowerPlan is Guid ours
            && PowerPlans.GetActive() == ours)            // only restore if nobody else changed it meanwhile
            PowerPlans.TrySetActive(orig);
        deprioritiser.Revert();
        TweakJournal.Clear();
        _active = null;
    }
}
```

`BackgroundDeprioritiser.SavedSnapshot()` is a small addition to the class above: return `_saved` as `pid → priority name`. The profile editor should refuse to add the profile's own game exe, anything in the anti-cheat titles list, and any process running as SYSTEM (`Win32Exception` on `PriorityClass` access tells you).

### Step 3 — recover after a crash

On startup, before anything else touches power or priorities:

Not run — check before use.
```csharp
if (TweakJournal.Read() is { } j)
{
    if (j.OriginalPowerPlan is Guid orig && j.AppliedPowerPlan is Guid ours && PowerPlans.GetActive() == ours)
        PowerPlans.TrySetActive(orig);
    foreach (var (pid, prio) in j.OriginalPriorities)
        try
        {
            using var p = System.Diagnostics.Process.GetProcessById(pid);   // pid may be reused: check the name too in real code
            p.PriorityClass = Enum.Parse<System.Diagnostics.ProcessPriorityClass>(prio);
        }
        catch { /* gone or access denied: nothing to restore */ }
    TweakJournal.Clear();
    tray.ShowInfo("Restored your power plan after an unexpected exit.");
}
```

The same file is read by the watchdog helper, so if the main app is killed mid-game, the watchdog can restore the plan without waiting for the next launch.

### Step 4 — notice when someone else changes the plan

Register for `GUID_POWERSCHEME_PERSONALITY` (`245d8541-3943-4422-b025-13a784f679b7`) with `RegisterPowerSettingNotification(hwnd, ref guid, DEVICE_NOTIFY_WINDOW_HANDLE = 0)`. Windows then sends `WM_POWERBROADCAST` (`0x0218`) with `wParam = PBT_POWERSETTINGCHANGE` (`0x8013`) and a `POWERBROADCAST_SETTING` (`Guid PowerSetting; uint DataLength; byte Data[]`) whenever the active scheme personality changes. If it changes during a session and it wasn't you, set `AppliedPowerPlan = null` in the journal so you don't "restore" over the OEM tool or the user. Register `GUID_ACDC_POWER_SOURCE` (`5d3e9a59-e9d5-4b00-a6bd-ff34ff516548`) the same way to revert the plan if a laptop is unplugged mid-session.

### Step 5 — keep the tray app itself light (EcoQoS struct)

Not run — check before use.
```csharp
[StructLayout(LayoutKind.Sequential)]
struct PROCESS_POWER_THROTTLING_STATE
{
    public uint Version;      // PROCESS_POWER_THROTTLING_CURRENT_VERSION = 1
    public uint ControlMask;  // which bits you are setting
    public uint StateMask;    // 1 = on, 0 = off for each controlled bit
}
const int ProcessPowerThrottling = 4;                     // PROCESS_INFORMATION_CLASS
const uint PROCESS_POWER_THROTTLING_EXECUTION_SPEED = 0x1;

[DllImport("kernel32.dll", SetLastError = true)]
static extern bool SetProcessInformation(IntPtr hProcess, int cls, ref PROCESS_POWER_THROTTLING_STATE info, uint size);

static void EnableEcoQosForSelf()
{
    var s = new PROCESS_POWER_THROTTLING_STATE
    { Version = 1, ControlMask = PROCESS_POWER_THROTTLING_EXECUTION_SPEED, StateMask = PROCESS_POWER_THROTTLING_EXECUTION_SPEED };
    SetProcessInformation(System.Diagnostics.Process.GetCurrentProcess().Handle, ProcessPowerThrottling,
                          ref s, (uint)Marshal.SizeOf<PROCESS_POWER_THROTTLING_STATE>());
}
```

Call it on the watchdog and on the main process while no game is in front; switch it off (`StateMask = 0`) for the brief moment a profile is applied on alt-tab if you measure any delay. Only ever on your own process.

### Step 6 — prove it, then label it

Run the A/B harness with "session tweaks" as B and nothing as A. On a typical desktop GPU-bound game, expect "no significant difference" for the power plan; publish that honestly on the Myth Buster page and label the feature **Situational**. If a user's CPU-bound title shows a real gain, the result card says so for *their* PC only.

## Pitfalls
- **Changing the game's priority/affinity.** Anti-cheat risk and often access denied. Fix: only user-picked non-game processes.
- **Leaving High Performance on after a crash.** Fix: journal the original plan/overlay; restore on next launch.
- **Fighting OEM software.** Armoury Crate etc. switch plans back. Fix: detect "changed by someone else" and stop.
- **Measuring with the overlay changing.** The overlay is itself a variable. Fix: keep it constant during A/B.
- **One run each.** Thermal drift and shader caches dominate. Fix: ABAB with warm-up, same scene.
- **Calling `timeBeginPeriod(1)` and claiming FPS.** Only your process benefits. Fix: don't claim it.
- **Suggesting HVCI off for FPS.** Weakens security and breaks some anti-cheats. Fix: never.
- **Restoring over someone else's change.** The user or OEM tool picked a new plan mid-session and you "restore" the old one. Fix: only restore if the active plan is still the one you set.
- **Trusting a pid after a restart.** Pids are reused, so a crash-recovery priority restore could hit an unrelated process. Fix: store the exe name with the pid and check both.
- **Writing the journal after the change.** A crash in between loses the original value. Fix: journal first, change second.

## FAQ

**Does turning on an overlay, instant replay or a colour setting cost FPS?**
It depends on the feature: driver colour settings run in the display pipeline (no measurable cost expected), while overlays and background recording can cost a little. Offer the A/B benchmark in [[FPS Counter and Frametime Capture with PresentMon]] so users can check on their own PC.

**Should the app raise the game's priority?**
No. It needs `PROCESS_SET_INFORMATION` on the game, which breaks the query-only rule in [[Anti-Cheat Compatibility Checklist]], and on modern Windows it rarely helps.

**Is "Ultimate Performance" worth offering?**
Only as a situational, measured option on desktops. On laptops it drains the battery and OEM tools may override it; prefer the Settings power-mode overlay there.

**Can I turn Game Mode on or off for the user?**
There's no public API to toggle it. Show its state in diagnostics and link to `ms-settings:gaming-gamemode`.

**Do timer-resolution tools still work?**
Not globally since Windows 10 2004; each process gets only what it asks for, and Windows 11 can ignore requests from hidden or silent processes. Don't sell them as FPS boosts.

**Does any of this need admin?**
Plan switching and lowering priority of your own user's apps usually don't. Anything that does should go in a separate opt-in elevated helper, never the tray app itself.

**What happens if the app crashes mid-game?**
The journal records the original plan and priorities before any change, and the watchdog or next launch restores them, the same way display colour is restored.

**Can I advertise "boosts FPS"?**
Only for a tweak that your A/B harness shows as significant, and only as "on our test PC". Otherwise say "keeps background apps out of the way" and link the Myth Buster page. See [[Store Listing and Screenshots for a Gaming Utility]].

**Should the app tell users to turn off Memory Integrity or VBS for more FPS?**
No. The effect is small on most systems, the security cost is real, and some anti-cheats now require these features (FACEIT requires TPM 2.0 and Secure Boot from 2025-11-25 and is rolling out VBS/IOMMU requirements). Leave security settings alone.

**What's the single most useful real "boost" on laptops?**
Making sure the game runs on the discrete GPU and the laptop is plugged in. Per-app GPU preference plus a "you're on battery" warning fixes more low-FPS complaints than any registry tweak.

**Does turning off Xbox Game Bar or background recording help?**
Background recording uses the GPU's video encoder and some disk writes; on weak GPUs or laptops turning it off can help a little. Measure with the A/B harness and link to the Windows setting rather than changing it silently.

## Quick reference

| Item | Value |
|---|---|
| Balanced plan | `381b4222-f694-41f0-9685-ff5bb260df2e` |
| High performance plan | `8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c` |
| Power saver plan | `a1841308-3541-4fab-bc81-f71556f20b4a` |
| Ultimate Performance (hidden template) | `e9a42b02-d5df-448d-aa00-03f14749eb61` (`powercfg -duplicatescheme`; **unverified**, community-documented) |
| Plan APIs | `PowerGetActiveScheme` (free with `LocalFree`), `PowerSetActiveScheme` |
| Overlay APIs | `PowerGetEffectiveOverlayScheme`, `PowerSetActiveOverlayScheme` (undocumented) |
| Settings links | `ms-settings:powersleep`, `ms-settings:gaming-gamemode`, `ms-settings:display-advancedgraphics` |
| EcoQoS | `SetProcessInformation(ProcessPowerThrottling = 4)` with `PROCESS_POWER_THROTTLING_EXECUTION_SPEED` `0x1` |
| Ignore timer requests | `PROCESS_POWER_THROTTLING_IGNORE_TIMER_RESOLUTION` `0x4` |
| Game Mode query (for games) | `HasExpandedResources`, `GetExpandedResourceExclusiveCpuCount` |
| Plan-change notification | `RegisterPowerSettingNotification` with `GUID_POWERSCHEME_PERSONALITY` `245d8541-3943-4422-b025-13a784f679b7`; `WM_POWERBROADCAST 0x0218`, `PBT_POWERSETTINGCHANGE 0x8013` |
| AC/DC change | `GUID_ACDC_POWER_SOURCE` `5d3e9a59-e9d5-4b00-a6bd-ff34ff516548` |
| EcoQoS struct | `PROCESS_POWER_THROTTLING_STATE { Version = 1, ControlMask, StateMask }` |

## Unverified / changes fast
- Power-mode overlay GUIDs and the overlay set API (undocumented; Learn pages 404 in 2026-11).
- Ultimate Performance template GUID.
- Game Mode mechanism details and registry value.
- HAGS registry/requirements; whether `ms-settings:display-advancedgraphics` is the current deep link.
- Bitsum's ProBalance claims (vendor claims).

- Exact `UserGpuPreferences` value format on current Windows 11 builds (read back after changing it in Settings).
- FACEIT's VBS/IOMMU rollout schedule below 3,000 Elo (waves announced, dates change).

## Key takeaways
- Global timer-resolution tools were neutered by Windows 10 2004 and Windows 11. Don't sell them as FPS boosts.
- Per-app, auto-reverting changes (power plan, priority, affinity) are the honest core of the "booster" category.
- Real smoothness wins come from frame caps, frame generation and upscaling, not registry folklore.
- A built-in A/B benchmark builds trust and differentiates you from snake-oil boosters.

## Feature ideas to reuse
- "Prove it" mode: an automatic A/B frame-time test for any tweak, with a shareable result card.
- Session-scoped power plan switch with auto-revert, and a battery-aware skip on laptops.
- A background-hog list showing which apps actually used CPU or GPU during your last session.
- A tweak "receipt" listing what changed and when, with revert buttons.
- A Myth Buster help page that explains why you *don't* offer certain tweaks. This is a trust and SEO asset.
- "Your tool's own cost" panel: show the app's CPU and memory during the last game session (should be ~0).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — PresentMon and CapFrameX for measuring tweaks; nvidiaProfileInspector for driver-profile settings that are real (frame caps) rather than folklore.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (Awake, power-related utilities) for clean, reversible system-setting changes.
- [[Performance Budgets and Measurement Recipes]] — run-to-run noise, percentiles and honest reporting behind the A/B harness.
- [[Template - WPF Tray Utility]] — where the journal, watchdog and tray notifications live.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `WM_POWERBROADCAST`, `RegisterPowerSettingNotification` and `SetProcessInformation` interop.
- timeBeginPeriod (per-process behaviour since Windows 10 2004): https://learn.microsoft.com/en-us/windows/win32/api/timeapi/nf-timeapi-timebeginperiod
- SetProcessInformation / EcoQoS: https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-setprocessinformation
- RegisterPowerSettingNotification: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerpowersettingnotification

- [[Performance and Profiling in Engines]] — measuring inside your own game.
- [[Intel Arc Colour Control with IGCL]] — the `FRAME_LIMIT` 3D feature for Intel driver caps.

## Sources
- https://learn.microsoft.com/en-us/windows/win32/api/timeapi/nf-timeapi-timebeginperiod
- https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-setprocessinformation
- https://randomascii.wordpress.com/2020/10/04/windows-timer-resolution-the-great-rule-change/
- https://bitsum.com/
- https://bitsum.com/company-news/microsoft-announces-ultimate-performance-mode-to-prevent-micro-latencies-sound-familiar/
- https://www.howtogeek.com/368781/how-to-enable-ultimate-performance-power-plan-in-windows-10/
- https://www.razer.com/cortex
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://www.amd.com/en/products/software/adrenalin/hypr-rx.html
- https://www.guru3d.com/download/rtss-rivatuner-statistics-server-download
- https://raw.githubusercontent.com/GameTechDev/PresentMon/main/README-ConsoleApplication.md
- https://learn.microsoft.com/en-us/windows/win32/api/expandedresources/ — Game Mode expanded resources API (not re-checked 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/procthread/cpu-sets — CPU sets (not re-checked 2026-11)

- https://support.faceit.com/hc/en-us/articles/23117181142556 — FACEIT Windows Security Requirements FAQ: TPM 2.0 and Secure Boot mandatory from 2025-11-25 (search result, 2026-12-01)
- https://support.faceit.com/hc/en-us/articles/22851956652956-Known-issues-with-Anti-Cheat-Requirements — IOMMU/VBS partial rollout since 2025-04, mandatory above 3,000 Elo from 2025-08 (search result, 2026-12-01)

## Related
- [[FPS Counter and Frametime Capture with PresentMon]] — measuring tweaks
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — `PresentMonReader`, `FrameStats`
- [[Anti-Cheat Compatibility Checklist]] — process-access limits
- [[Project Walkthrough - Gaming Tray Utility]] — `EcoQos`, the journal pattern and a power-plan module
- [[Per-Game Profile Data Model and UI]] — `SessionExtras.PowerPlan`
- [[Benchmarks and Performance Tests]] — benchmarking discipline
- [[Marketing a PC Utility]] — honest claims sell better long-term
- [[Network Ping, Jitter and Packet Loss Monitor for Games]] — which network "boosters" are placebo and what really helps
