---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, diagnostics, crash, event-log, tdr, whea, stutter, csharp, discord-bot]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Build a 'why did my game crash or stutter' diagnoser for players: which Windows event IDs matter (Display 4101 TDRs, LiveKernelEvent 141/117, WHEA-Logger 18/19, Kernel-Power 41, BugCheck 1001, Application Error 1000, Resource-Exhaustion 2004, disk 129/153), reading them in C# without admin, engine logs (Unity, Unreal, Godot), a cause-ranking rules engine, stutter correlation, and a privacy-safe report bundle; plus a Discord support bot that triages uploaded reports."
use-when: ["building a crash or stutter diagnostic tool for PC gamers", "adding a 'what went wrong' panel to a gaming utility", "triaging player crash reports for your own game or community", "telling hardware instability (overclock, XMP, PSU, heat) apart from driver and game bugs", "deciding which Windows event logs and dump files to collect, and how to redact them"]
stack: [csharp, dotnet, windows-event-log, wmi, etw, typescript, discordjs]
level: intermediate
verified: 2026-12-01
---

# Game Crash and Stutter Diagnostics for Players - Event Logs, TDRs and WHEA

> [!summary] TL;DR
> - Most "the game crashed" reports fall into five buckets: **GPU driver timeout/reset (TDR)**, **hardware instability** (CPU/RAM overclock, XMP/EXPO, undervolt, heat, power), **the game's own bug**, **resources** (pagefile, disk full, VRAM), and **third-party injectors** (overlays, RGB/monitoring tools). A good diagnoser puts the user's crash in a bucket with evidence and a next step, instead of a list of 40 random events.
> - The evidence is in a handful of **Windows event log entries** you can read **without admin**: `Display` **4101** (TDR recovered), **LiveKernelEvent 141/117** in WER (GPU hang), **WHEA-Logger 18/19** (CPU/RAM machine-check errors), **Kernel-Power 41** (hard reset), **BugCheck 1001** (blue screen code), **Application Error 1000 / Application Hang 1002** (game process crash/hang with faulting module), **Resource-Exhaustion-Detector 2004** (low virtual memory), **disk 153 / stornvme 129** (storage retries/resets).
> - Read them with `EventLogReader` and an XPath time window around the crash (−10 min … +2 min), then score rules. **WHEA 18/19 near crashes almost always means unstable hardware settings**; recommend resetting overclocks/XMP before touching drivers.
> - Stutter is a different problem: capture **frametimes** ([[FPS Counter and Frametime Capture with PresentMon]]) and correlate spikes with CPU, disk, memory commit and background processes; shader compilation and asset streaming are the usual culprits, not "Windows bloat".
> - Reports leave the PC only with consent, after **redaction** (user name in paths, computer name, serial numbers). Never collect full memory dumps by default; never change registry TDR values or BIOS settings for the user.

## Use this note when
- You are building a diagnostics tab for a gaming utility, a standalone "crash doctor", or a support workflow for a game community.
- You publish a game and want players' crash reports to say "unstable RAM overclock" vs "our bug" before you spend a day on it.
- Wrong note? Crash reporting for *your own app's* code (Sentry, minidumps, symbol servers) is [[Desktop Testing Crash Reporting and CI]] and [[Bug Triage Repro and Crash Dumps]]; driver version inventory is [[GPU Driver Version Detection and Update Notifier]]; temperatures are [[GPU Telemetry - Temps, Clocks and Power]].

Part of [[Gaming Utility Apps MOC]].

---

## The crash buckets and their fingerprints

| Bucket | Typical symptoms | Strongest evidence | First advice |
|---|---|---|---|
| **GPU driver timeout (TDR)** | Screen black for 2–10 s, game closes or shows "device removed/hung" | Display 4101; WER LiveKernelEvent 141 or 117; game log `DXGI_ERROR_DEVICE_REMOVED` / `DEVICE_HUNG`; NVIDIA `nvlddmkm` 13/153 | Remove GPU overclock/undervolt, clean-install a stable driver, check GPU temps and power cables |
| **CPU/RAM instability** | Random crashes in different games, sometimes BSOD, shader compile errors, corrupt saves | WHEA-Logger 18 (fatal) / 19 (corrected) with processor/cache/memory components; BugCheck 0x124, 0x50, 0x1A, 0x3B with varied causes | Reset BIOS to defaults (XMP/EXPO, PBO/Curve Optimizer, undervolt), run a memory test, then re-enable one setting at a time |
| **Power/heat** | Whole PC reboots or switches off | Kernel-Power 41 with BugCheckCode 0; no dump; often under GPU load | Check PSU capacity and cables, temps; laptop: charger and vents |
| **Game bug** | Same place in the same game, others with same hardware affected | Application Error 1000 with the game's own module (`GameAssembly.dll`, `UnityPlayer.dll`, `<game>-Win64-Shipping.exe`); engine crash log | Verify files, update the game, report to developer with the log |
| **Injected third-party DLL** | Crash on launch or alt-tab; disappears with overlays off | Application Error 1000 with faulting module from an overlay/RGB/monitoring tool (e.g., `RTSSHooks64.dll`, `*overlay*.dll`) | Turn off that overlay for this game |
| **Out of memory / pagefile** | Crash after long sessions or on load; "out of video memory" message | Resource-Exhaustion-Detector 2004; game log out-of-memory; tiny or disabled pagefile | Re-enable system-managed pagefile, close browsers, lower texture setting |
| **Storage** | Stutters then freeze, file corruption, "failed to load asset" | Disk 153 (IO retried), stornvme 129 (reset), Ntfs 55/98, `volmgr` 161 | Check drive health (SMART), cables, free space; move game ([[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]]) |
| **Anti-cheat / launcher** | Game won't start, kicked with an error code | Anti-cheat service events, launcher logs | Follow the anti-cheat's official support page; never advise disabling it |

**Evidence beats guesses.** Show the event, its time relative to the crash, and why it points to the bucket. If evidence is mixed (WHEA 19 *and* 4101), say "hardware instability is most likely; fix that first, it can cause GPU timeouts too".

## Event reference (what to query)

| Log | Provider | Event ID | Meaning | Gaming relevance |
|---|---|---|---|---|
| System | `Display` | **4101** | "Display driver X stopped responding and has successfully recovered" | TDR: GPU did not finish work within 2 s (default `TdrDelay`) |
| System | `nvlddmkm` | **13**, **153**, **14** | NVIDIA driver errors (Xid / reset) | GPU faults/timeouts on NVIDIA |
| System | `amdkmdag` / `amdwddmg` | various (often 4101 companion) | AMD driver errors | GPU faults on AMD (**unverified** specific IDs) |
| Application | `Windows Error Reporting` | **1001** with `LiveKernelEvent` and code **141** / **117** / **1a8** | Live kernel dump for a GPU hang (driver timeout recovery) | Dumps in `C:\Windows\LiveKernelReports\WATCHDOG\` (admin to read) |
| System | `Microsoft-Windows-WHEA-Logger` | **18** | Fatal hardware error (machine check) | Usually the cause of a BSOD or reboot; CPU/RAM/overclock |
| System | `Microsoft-Windows-WHEA-Logger` | **19** | Corrected hardware error | Warning sign: unstable but recovered |
| System | `Microsoft-Windows-WHEA-Logger` | **17**, **47** | Corrected PCIe / memory errors | Riser cables, PCIe gen settings, RAM |
| System | `Microsoft-Windows-Kernel-Power` | **41** | System rebooted without clean shutdown | Symptom; `BugCheckCode` 0 = power loss/hard hang |
| System | `Microsoft-Windows-WER-SystemErrorReporting` (`BugCheck`) | **1001** | Blue screen with stop code and parameters | Stop code → bucket |
| Application | `Application Error` | **1000** | Process crashed: faulting app, module, exception code, offset | The game crash itself |
| Application | `Application Hang` | **1002** | Process stopped responding and was closed | Hangs, often GPU or deadlock |
| Application | `Windows Error Reporting` | **1001** (APPCRASH/BEX64) | WER bucket for the crash | Bucket ID and report folder |
| System | `Microsoft-Windows-Resource-Exhaustion-Detector` | **2004** | Low virtual memory; lists top consumers | Pagefile/memory leak |
| System | `disk` | **153** (IO retried), **7** (bad block), **51** (paging error) | Storage problems | Stutter/freeze/corruption |
| System | `stornvme` | **129** | NVMe controller reset | Freezes, drive/firmware |
| System | `Ntfs` | **55**, **98** | File system corruption detected | Corrupt game files |
| System | `Microsoft-Windows-Kernel-Processor-Power` | **37** | Firmware limited CPU speed | Thermal/power throttling |

Stop codes worth mapping:

| Stop code | Name | Usual bucket |
|---|---|---|
| `0x124` | WHEA_UNCORRECTABLE_ERROR | Hardware instability |
| `0x116` / `0x117` | VIDEO_TDR_FAILURE / VIDEO_TDR_TIMEOUT_DETECTED | GPU/driver |
| `0x1A`, `0x50`, `0x3B`, `0xA`, `0x139` with random modules | MEMORY_MANAGEMENT etc. | RAM/overclock first; driver second |
| `0xD1` with a network/audio driver | DRIVER_IRQL_NOT_LESS_OR_EQUAL | That driver |
| `0x133` | DPC_WATCHDOG_VIOLATION | Storage/driver firmware |
| `0x19C`/`0x1D4` etc. | rarer | Look up; don't guess |

Exception codes in Application Error 1000:

| Code | Meaning | Hint |
|---|---|---|
| `0xc0000005` | Access violation | Bug or memory instability (if random) |
| `0xc0000409` | Stack buffer overrun / fail-fast | Often deliberate abort by the game/anti-cheat/runtime |
| `0xc000001d` | Illegal instruction | CPU lacks an instruction set (old CPUs, AVX requirement) |
| `0xe06d7363` | C++ exception | Game bug, usually with engine log |
| `0x80000003` | Breakpoint | Assertion in game build |
| `0xc0000374` | Heap corruption | Bug or injector |
| `0xc000041d` | Unhandled exception in user callback | Often overlay/hook DLLs |

## Reading the logs in C# (no admin)

The System and Application logs are readable by standard users on default Windows installs (**unverified** on hardened corporate images). Dumps in `C:\Windows\Minidump` and `LiveKernelReports` need admin; offer an optional elevated step.

Not run — check before use.

```csharp
// CrashEvidence.cs - collects relevant events around a crash time (.NET 10, Windows)
using System.Diagnostics.Eventing.Reader;
using System.Xml.Linq;

public sealed record Evidence(DateTimeOffset Time, string Log, string Provider, int Id, string Summary,
                              IReadOnlyDictionary<string, string> Data);

public static class CrashEvidence
{
    private static readonly (string Log, string Provider, int[] Ids)[] Queries =
    [
        ("System", "Display", [4101]),
        ("System", "nvlddmkm", [13, 14, 153]),
        ("System", "Microsoft-Windows-WHEA-Logger", [17, 18, 19, 47]),
        ("System", "Microsoft-Windows-Kernel-Power", [41]),
        ("System", "Microsoft-Windows-WER-SystemErrorReporting", [1001]),
        ("System", "Microsoft-Windows-Resource-Exhaustion-Detector", [2004]),
        ("System", "disk", [7, 51, 153]),
        ("System", "stornvme", [129]),
        ("System", "Ntfs", [55, 98]),
        ("System", "Microsoft-Windows-Kernel-Processor-Power", [37]),
        ("Application", "Application Error", [1000]),
        ("Application", "Application Hang", [1002]),
        ("Application", "Windows Error Reporting", [1001]),
    ];

    public static List<Evidence> Collect(DateTimeOffset from, DateTimeOffset to)
    {
        var results = new List<Evidence>();
        string f = from.UtcDateTime.ToString("o"), t = to.UtcDateTime.ToString("o");
        foreach (var (log, provider, ids) in Queries)
        {
            var idFilter = string.Join(" or ", ids.Select(i => $"EventID={i}"));
            var xpath = $"*[System[Provider[@Name='{provider}'] and ({idFilter}) and " +
                        $"TimeCreated[@SystemTime>='{f}' and @SystemTime<='{t}']]]";
            try
            {
                using var reader = new EventLogReader(new EventLogQuery(log, PathType.LogName, xpath));
                for (var rec = reader.ReadEvent(); rec is not null; rec = reader.ReadEvent())
                {
                    using (rec)
                    {
                        results.Add(new Evidence(
                            rec.TimeCreated is { } tc ? new DateTimeOffset(tc) : from,
                            log, provider, rec.Id, SafeDescription(rec), ParseData(rec.ToXml())));
                    }
                }
            }
            catch (EventLogNotFoundException) { }
            catch (UnauthorizedAccessException) { }       // locked-down machines: skip, report coverage
            catch (EventLogException) { }                  // provider not present on this PC
        }
        return results.OrderBy(e => e.Time).ToList();
    }

    private static string SafeDescription(EventRecord rec)
    {
        try { return rec.FormatDescription() ?? ""; } catch { return ""; }   // missing message DLLs throw
    }

    // EventData/Data name=value pairs; unnamed data gets index keys
    private static Dictionary<string, string> ParseData(string xml)
    {
        var dict = new Dictionary<string, string>();
        var doc = XDocument.Parse(xml);
        XNamespace ns = "http://schemas.microsoft.com/win/2004/08/events/event";
        var i = 0;
        foreach (var d in doc.Descendants(ns + "Data"))
        {
            var name = (string?)d.Attribute("Name") ?? $"#{i}";
            dict[name] = d.Value; i++;
        }
        return dict;
    }
}
```

Finding the crash time: when the user clicks "My game just crashed", use *now*; better, find the most recent Application Error 1000 / Hang 1002 for a known game process ([[Game Detection and Per-Game Profiles]]) or the last Kernel-Power 41 boot, and centre the window on it.

## Engine and game logs

| Engine/game type | Where | What to extract |
|---|---|---|
| Unity (player) | `%USERPROFILE%\AppData\LocalLow\<Company>\<Product>\Player.log` (and `Player-prev.log`) | Last 200 lines, `Crash!!!`, `d3d11: failed`, `out of memory`, GPU name |
| Unity crash folder | `%TEMP%\<Company>\<Product>\Crashes\` | `crash.dmp`, `error.log` |
| Unreal Engine | `%LOCALAPPDATA%\<Project>\Saved\Logs\<Project>.log`, `Saved\Crashes\` | `Fatal error`, `GPU crashed or D3D Device Removed`, `DXGI_ERROR_DEVICE_HUNG`, `Out of video memory` |
| Godot | `%APPDATA%\Godot\app_userdata\<Project>\logs\` (or custom user dir) | `ERROR:` lines, backtrace |
| Source 2 (CS2, Dota 2) | `<game>\game\bin\win64\` crash dumps (**unverified** path), console log if enabled | Exception module |
| Proton/Linux | `PROTON_LOG=1` → `~/steam-<appid>.log` | Wine errors |

Paths are patterns: resolve the company/product folder by scanning for the executable's name, and never read other folders in `AppData`.

## The rules engine: from evidence to a verdict

Not run — check before use.

```csharp
// Diagnosis.cs - scores buckets from evidence; returns ranked findings with reasons
public enum Bucket { GpuTimeout, HardwareInstability, PowerOrHeat, GameBug, Injector, Memory, Storage, Unknown }
public sealed record Finding(Bucket Bucket, int Score, List<string> Reasons, string NextStep);

public static class Diagnosis
{
    private static readonly string[] InjectorModules =
        ["rtsshooks", "overlay", "gameoverlayrenderer", "discord_hook", "nvspcap", "reshade", "dxgi.dll"];

    public static List<Finding> Rank(IReadOnlyList<Evidence> ev, string? gameExe)
    {
        var s = Enum.GetValues<Bucket>().ToDictionary(b => b, _ => (score: 0, reasons: new List<string>()));
        void Add(Bucket b, int pts, string why) { var x = s[b]; x.score += pts; x.reasons.Add(why); s[b] = x; }

        foreach (var e in ev)
        {
            switch (e.Provider, e.Id)
            {
                case ("Display", 4101):
                    Add(Bucket.GpuTimeout, 40, $"{e.Time:t} GPU driver stopped responding and recovered (Display 4101)"); break;
                case ("nvlddmkm", _):
                    Add(Bucket.GpuTimeout, 25, $"{e.Time:t} NVIDIA driver error {e.Id}"); break;
                case ("Windows Error Reporting", 1001) when e.Summary.Contains("LiveKernelEvent"):
                    Add(Bucket.GpuTimeout, 35, $"{e.Time:t} Live kernel event (GPU hang report)"); break;
                case ("Microsoft-Windows-WHEA-Logger", 18):
                    Add(Bucket.HardwareInstability, 70, $"{e.Time:t} Fatal hardware error (WHEA 18)"); break;
                case ("Microsoft-Windows-WHEA-Logger", 19 or 47):
                    Add(Bucket.HardwareInstability, 30, $"{e.Time:t} Corrected hardware error (WHEA {e.Id})"); break;
                case ("Microsoft-Windows-WHEA-Logger", 17):
                    Add(Bucket.HardwareInstability, 15, $"{e.Time:t} Corrected PCIe error (riser/slot/PCIe gen)"); break;
                case ("Microsoft-Windows-Kernel-Power", 41):
                    var code = e.Data.GetValueOrDefault("BugcheckCode", "0");
                    if (code == "0") Add(Bucket.PowerOrHeat, 40, $"{e.Time:t} PC lost power or hard-reset with no blue screen");
                    else Add(Bucket.HardwareInstability, 15, $"{e.Time:t} Unexpected restart after a blue screen");
                    break;
                case ("Microsoft-Windows-WER-SystemErrorReporting", 1001):
                    var stop = e.Summary.ToLowerInvariant();
                    if (stop.Contains("0x00000124")) Add(Bucket.HardwareInstability, 60, $"{e.Time:t} Blue screen 0x124 (WHEA)");
                    else if (stop.Contains("0x00000116") || stop.Contains("0x00000117")) Add(Bucket.GpuTimeout, 50, $"{e.Time:t} Blue screen VIDEO_TDR");
                    else Add(Bucket.HardwareInstability, 15, $"{e.Time:t} Blue screen (see code)");
                    break;
                case ("Application Error", 1000):
                    var app = e.Data.GetValueOrDefault("#0", "").ToLowerInvariant();
                    var module = e.Data.GetValueOrDefault("#3", "").ToLowerInvariant();
                    if (gameExe is not null && !app.Equals(gameExe, StringComparison.OrdinalIgnoreCase)) break;
                    if (InjectorModules.Any(module.Contains))
                        Add(Bucket.Injector, 60, $"{e.Time:t} Game crashed inside {module} (an overlay/hook)");
                    else if (module is "ntdll.dll" or "kernelbase.dll")
                        Add(Bucket.GameBug, 15, $"{e.Time:t} Crash in a Windows system module (often the game itself or memory instability)");
                    else
                        Add(Bucket.GameBug, 35, $"{e.Time:t} Game crashed in its own module {module}");
                    break;
                case ("Microsoft-Windows-Resource-Exhaustion-Detector", 2004):
                    Add(Bucket.Memory, 60, $"{e.Time:t} Windows ran low on virtual memory"); break;
                case ("disk", _) or ("stornvme", 129) or ("Ntfs", _):
                    Add(Bucket.Storage, 30, $"{e.Time:t} Storage warning ({e.Provider} {e.Id})"); break;
                case ("Microsoft-Windows-Kernel-Processor-Power", 37):
                    Add(Bucket.PowerOrHeat, 10, $"{e.Time:t} CPU speed limited by firmware (heat/power)"); break;
            }
        }

        // Instability explains many other symptoms: boost it if it co-occurs with random game-bug crashes
        if (s[Bucket.HardwareInstability].score > 0 && s[Bucket.GameBug].score > 0)
            Add(Bucket.HardwareInstability, 10, "Hardware errors and game crashes appear together");

        return s.Where(kv => kv.Value.score > 0)
                .OrderByDescending(kv => kv.Value.score)
                .Select(kv => new Finding(kv.Key, kv.Value.score, kv.Value.reasons, NextStepFor(kv.Key)))
                .DefaultIfEmpty(new Finding(Bucket.Unknown, 0, ["No relevant Windows events in the crash window"],
                                            "Check the game's own log and report it to the developer"))
                .ToList();
    }

    private static string NextStepFor(Bucket b) => b switch
    {
        Bucket.HardwareInstability => "Load BIOS defaults (turn off XMP/EXPO, PBO/Curve Optimizer and undervolts), test, then re-enable one at a time.",
        Bucket.GpuTimeout => "Remove GPU overclock/undervolt, install the latest stable driver cleanly, check GPU temperature and power cables.",
        Bucket.PowerOrHeat => "Check PSU wattage and cabling, temperatures and laptop charger; a sudden off under load is power, not software.",
        Bucket.Injector => "Turn off the named overlay or hook for this game and test again.",
        Bucket.Memory => "Set the page file to 'System managed', close heavy apps, lower texture quality.",
        Bucket.Storage => "Check the drive's health (SMART) and free space; consider moving the game.",
        Bucket.GameBug => "Verify game files, update the game, send the game's log to the developer.",
        _ => "Collect the game's log and report it."
    };
}
```

Data indices (`#0`, `#3`) for Application Error 1000 follow the classic layout (app name, app version, app timestamp, module name, …); confirm on a real event before shipping, and prefer parsing by position *and* sanity-checking that `#3` ends in `.dll` or `.exe`.

## Stutter diagnostics (frametime spikes)

Crashes leave events; stutters do not. Approach:
1. **Capture frametimes** with PresentMon during a session ([[FPS Counter and Frametime Capture with PresentMon]]). Define a spike as a frame > 2.5× the rolling median and > 25 ms.
2. **Sample context at 4 Hz** alongside: system CPU %, the game's CPU %, disk read MB/s for the game process, memory commit vs limit, GPU utilisation and VRAM ([[GPU Telemetry - Temps, Clocks and Power]]), and the top 3 other processes by CPU.
3. **Correlate**: for each spike, look at the ±500 ms context.

| Pattern | Likely cause | Advice |
|---|---|---|
| Spikes on first visit to areas/effects, fewer on replay | Shader compilation | Let shader pre-compilation finish; don't clear shader caches often; DX12 games improve after the first run |
| Spikes with disk reads by the game | Asset streaming | Install on SSD/NVMe; free space; DirectStorage games need NVMe for full effect |
| Spikes with another process CPU burst | Background task (updater, antivirus scan, browser) | Name the process; schedule scans; [[Performance Tweaks - Real vs Placebo]] |
| Spikes with VRAM at 95–100 % | VRAM overcommit | Lower textures |
| Regular spikes every N seconds | Polling software (RGB, monitoring at high rates), USB device reconnects | Lower polling or close it |
| Spikes with commit near limit | Memory pressure | Pagefile, close apps, 16 GB+ RAM |
| Random spikes, high DPC latency | Driver issue (network, audio, storage) | LatencyMon-style analysis; update that driver |
| Uniform judder, no spikes | Frame pacing / VRR / refresh mismatch | Cap FPS below refresh with VRR on |

DPC/ISR latency measurement needs kernel ETW sessions (admin). Offer it as an optional "advanced" scan, or link users to established tools instead of reimplementing them.

## Report bundle: what to collect, and how to keep it private

| Item | Default | Why |
|---|---|---|
| Ranked findings + evidence list | Yes | The point of the tool |
| OS build, CPU, GPU, RAM size/speed, driver versions | Yes | Context ([[GPU Driver Version Detection and Update Notifier]]) |
| Game log tail (last 300 lines) | Ask | Can contain player names, chat |
| Event entries (provider, ID, time, data) | Yes, redacted | Evidence |
| Minidumps | Ask, admin | Large, may contain memory content |
| Full memory dumps | **Never** by default | Contain everything in memory |
| Running process list | Names only, ask | Detect injectors; privacy |
| Computer name, user name, serial numbers, IPs | **Never** | Personal data |

Redaction rules:
- Replace `C:\Users\<name>\` with `%USERPROFILE%\`.
- Remove machine name, domain, MAC/IP addresses, serial numbers (WMI `SerialNumber` fields), email-like strings.
- Show the user the full report text before upload; one click to copy instead of upload.
- Uploads go to an endpoint you run, with retention limits ([[GDPR and Data Protection for Small Apps]]).

Not run — check before use.

```csharp
// Redactor.cs - minimum redaction before showing/uploading a report
using System.Text.RegularExpressions;

public static partial class Redactor
{
    [GeneratedRegex(@"(?i)[A-Z]:\\Users\\[^\\\s""]+")] private static partial Regex UserPath();
    [GeneratedRegex(@"\b(?:\d{1,3}\.){3}\d{1,3}\b")] private static partial Regex Ipv4();
    [GeneratedRegex(@"\b[\w.+-]+@[\w-]+\.[\w.]+\b")] private static partial Regex Email();
    [GeneratedRegex(@"\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b")] private static partial Regex Mac();

    public static string Apply(string text)
    {
        text = UserPath().Replace(text, "%USERPROFILE%");
        text = text.Replace(Environment.MachineName, "<PC>", StringComparison.OrdinalIgnoreCase);
        text = text.Replace(Environment.UserName, "<USER>", StringComparison.OrdinalIgnoreCase);
        text = Ipv4().Replace(text, "<IP>");
        text = Email().Replace(text, "<EMAIL>");
        text = Mac().Replace(text, "<MAC>");
        return text;
    }
}
```

## Things a diagnoser must never do
- Change `TdrDelay`/`TdrLevel` registry values. Raising the timeout hides a real problem and can make hangs worse; at most, explain what it is.
- Disable anti-cheat, Windows Defender or memory integrity "to fix crashes".
- Delete event logs, WER reports or crash dumps (users and developers need them).
- Flash BIOS, change BIOS settings, or apply undervolts. Give instructions; the user acts.
- Claim certainty. Use "most likely" with the evidence.

## Decision guide

| If the evidence shows… | Tell the user… |
|---|---|
| WHEA 18/19 any time in the last week | Hardware settings are unstable; reset to defaults first, before drivers or reinstalling the game |
| 4101/LiveKernelEvent and no WHEA | GPU/driver: remove GPU tuning, check temps and power, clean driver install |
| Kernel-Power 41 with BugcheckCode 0, nothing else | Power or hard hang: PSU, cables, temps |
| Application Error 1000 in an overlay DLL | That overlay; turn it off for this game |
| Application Error 1000 in the game module, repeated at the same place | Game bug; verify files, report |
| 2004 low memory | Pagefile and memory pressure |
| Disk/NVMe warnings | Drive health |
| Nothing | Look at the game's log; collect a report for the developer |

## What great looks like (acceptance bar)
- [ ] One click "Diagnose my last crash" returns a ranked verdict with evidence lines and one clear next step, in under 3 s.
- [ ] Works without admin; optional elevated scan for dumps is clearly separated.
- [ ] Covers the event table above; missing providers are skipped silently and listed under "coverage".
- [ ] Stutter mode correlates spikes with context and names the top suspect.
- [ ] Report preview, redaction, copy-or-upload choice; nothing leaves without consent.
- [ ] Never changes system settings; advice only.
- [ ] Rule tests with recorded event XML fixtures for each bucket.

---

## Worked example: "Why did my game crash?" panel in a gaming tray utility

1. **Trigger:** the profile engine already sees game start/stop ([[Game Detection and Per-Game Profiles]]). When a known game's process exits with a non-zero exit code within 2 s of an Application Error 1000/Hang 1002 for that executable, show a toast: "Elden Ring closed unexpectedly. Want a quick check?"
2. **Collect:** `CrashEvidence.Collect(crashTime - 10 min, crashTime + 2 min)`, plus the last 7 days of WHEA events (instability may show earlier).
3. **Rank:** `Diagnosis.Rank(evidence, "eldenring.exe")`.
4. **Show:** a card per finding: icon, title ("Unstable hardware settings, most likely"), evidence bullets with times, next step, "Learn more" link to your help page. Keep raw events behind "Details".
5. **Context strip:** GPU, driver version, CPU, RAM speed (if XMP/EXPO is on, say so: WMI `Win32_PhysicalMemory.ConfiguredClockSpeed` vs `Speed`; **unverified** that these reflect XMP on all boards).
6. **History:** store each diagnosis (bucket, time, game) locally; after three crashes, show a pattern ("All 3 crashes had WHEA errors").
7. **Report:** "Copy report" puts redacted Markdown on the clipboard for forums/Discord.

Example output:

```text
Most likely: Unstable hardware settings (score 110)
- 21:14 Fatal hardware error (WHEA 18), processor core
- 21:14 Game crashed in its own module eldenring.exe
- Mon 19:02 Corrected hardware error (WHEA 19)
Next step: Load BIOS defaults (turn off XMP/EXPO, PBO/Curve Optimizer and undervolts), test, then re-enable one at a time.

Also possible: Game bug (score 35)
```

## Second worked example: a Discord support bot that triages crash reports for a game community (TypeScript)

A game studio's Discord server receives dozens of "game crashed" messages a day. The tool from the first example (or a small CLI you ship with the game) exports a JSON report; the bot reads attached reports and replies with a triage summary, tagging likely-hardware cases so developers spend time only on real bugs.

Report JSON shape (produced on the player's PC after redaction):

```json
{
  "schema": 1,
  "game": { "exe": "yourgame.exe", "version": "1.4.2" },
  "system": { "os": "Windows 11 26100", "gpu": "GeForce RTX 4070", "driver": "581.xx", "cpu": "Ryzen 7 7800X3D", "ramGb": 32 },
  "findings": [ { "bucket": "HardwareInstability", "score": 110, "reasons": ["WHEA 18 at 21:14"] } ],
  "engineLogTail": "..."
}
```

Not run — check before use.

```ts
// triage-bot.ts - reads attached crash reports and replies with a summary (discord.js 14, Node 22)
import { Client, Events, GatewayIntentBits, EmbedBuilder, type Message } from "discord.js";
import { z } from "zod";

const Report = z.object({
  schema: z.literal(1),
  game: z.object({ exe: z.string().max(64), version: z.string().max(32) }),
  system: z.object({ os: z.string().max(64), gpu: z.string().max(64), driver: z.string().max(32),
                     cpu: z.string().max(64), ramGb: z.number().int().min(1).max(4096) }),
  findings: z.array(z.object({ bucket: z.string().max(32), score: z.number(),
                               reasons: z.array(z.string().max(200)).max(20) })).max(10),
  engineLogTail: z.string().max(50_000).optional(),
});

const ADVICE: Record<string, string> = {
  HardwareInstability: "Looks like unstable hardware settings. Try BIOS defaults (XMP/EXPO, PBO, undervolts off) before reinstalling.",
  GpuTimeout: "GPU driver timeout. Remove GPU overclocks, clean-install the driver, check temps.",
  Injector: "An overlay crashed the game. Turn off the overlay named in the report.",
  Memory: "Windows ran low on memory. Set the page file to System managed.",
  Storage: "Drive warnings found. Check drive health and free space.",
  GameBug: "This looks like a game bug. A developer will look at it.",
};

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
const CRASH_CHANNEL = process.env.CRASH_CHANNEL_ID!;
const DEV_ROLE = process.env.DEV_ROLE_ID!;

client.on(Events.MessageCreate, async (msg: Message) => {
  if (msg.author.bot || msg.channelId !== CRASH_CHANNEL) return;
  const file = msg.attachments.find(a => a.name.endsWith(".json") && a.size < 200_000);
  if (!file) return;

  let report: z.infer<typeof Report>;
  try {
    const res = await fetch(file.url, { signal: AbortSignal.timeout(5000) });
    report = Report.parse(await res.json());
  } catch {
    await msg.reply("That file isn't a valid crash report. Use **Copy report** in the tool and attach the .json.");
    return;
  }

  const top = [...report.findings].sort((a, b) => b.score - a.score)[0];
  const bucket = top?.bucket ?? "Unknown";
  const embed = new EmbedBuilder()
    .setTitle(`Crash triage: ${bucket}`)
    .setDescription(ADVICE[bucket] ?? "No clear cause found. A developer will review the log.")
    .addFields(
      { name: "Game", value: `${report.game.exe} ${report.game.version}`, inline: true },
      { name: "GPU / driver", value: `${report.system.gpu} / ${report.system.driver}`, inline: true },
      { name: "Evidence", value: (top?.reasons ?? ["none"]).slice(0, 5).map(r => `• ${r}`).join("\n").slice(0, 1000) },
    )
    .setColor(bucket === "GameBug" ? 0xE5484D : 0x3E63DD);

  await msg.reply({
    embeds: [embed],
    content: bucket === "GameBug" || bucket === "Unknown" ? `<@&${DEV_ROLE}>` : undefined,
    allowedMentions: { roles: bucket === "GameBug" || bucket === "Unknown" ? [DEV_ROLE] : [] },
  });
});

client.login(process.env.DISCORD_TOKEN);
```

Notes:
- **Validate everything** with a schema and size caps; attachments are untrusted ([[Discord Bot Security, Permissions and Abuse Prevention]]).
- The **Message Content intent** is privileged; for a bot in one server it is simple to enable, for larger bots prefer a `/report` slash command with an attachment option.
- Aggregate buckets per game version in a small database; a spike of `GameBug` after a patch is a release signal ([[Analytics Crash Reporting and Experiments]]).
- Remind players in the channel topic that reports are redacted and what they contain.

---

## Common AI mistakes on crash diagnostics

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| "Increase TdrDelay to 10" as the fix for 4101 | Hides the cause; longer freezes | Find the cause (tuning, temps, driver) |
| Telling users to reinstall Windows first | Rarely the cause | Evidence-led steps; instability check first |
| Treating Kernel-Power 41 as the cause | It only says the PC didn't shut down cleanly | Look at BugcheckCode and surrounding events |
| Blaming the GPU driver when WHEA 18/19 are present | CPU/RAM instability causes driver crashes too | Fix instability first |
| Querying the whole event log without a time filter | Slow; thousands of unrelated entries | XPath with time window and provider/ID |
| Requiring admin for the basic scan | Unneeded friction | System/Application logs are readable as a user |
| Uploading full logs and dumps automatically | Privacy and law | Preview, redact, consent |
| `FormatDescription()` without try/catch | Throws when message DLLs are missing | Fallback to raw data |
| Listing 50 events with no conclusion | Users cannot act | Ranked buckets with one next step |

## Pitfalls
- **Localised Windows.** Event *descriptions* are localised; IDs and providers are not. Match on provider + ID, never on text (except the WER `LiveKernelEvent` keyword, which is in the data, not the message; check on non-English systems).
- **Clock jumps** after a hard reset (RTC drift, time sync) shift event times; widen the window around Kernel-Power 41.
- **Event log size.** Small logs roll over; old WHEA events may be gone. Record findings locally when seen.
- **Laptops with hybrid GPUs**: 4101 for the iGPU vs dGPU; check the driver name in the event.
- **Anti-cheat crashes** (`0xc0000409` at launch) are often deliberate termination; send users to the anti-cheat's support page.
- **False "injector" hits**: `dxgi.dll` in the game folder could be a mod (ReShade) or a legit wrapper; say "a DXGI wrapper in the game folder".

## Checklist
- [ ] Event provider/ID table implemented with fixtures.
- [ ] Time-window logic around detected crash.
- [ ] Engine log readers for Unity/Unreal/Godot patterns.
- [ ] Rules engine with tests per bucket and mixed cases.
- [ ] Stutter correlation with PresentMon and context sampling.
- [ ] Redaction + preview + consent.
- [ ] No system changes; advice text reviewed.

## Quick reference

| Need | Where |
|---|---|
| TDR recovered | System → `Display` 4101 |
| GPU hang dump | `C:\Windows\LiveKernelReports\WATCHDOG\` (admin) |
| Blue screen code | System → BugCheck 1001; dumps in `C:\Windows\Minidump\` (admin) |
| Hardware errors | System → WHEA-Logger 17/18/19/47 |
| Hard reset | System → Kernel-Power 41 |
| Game crash | Application → Application Error 1000 |
| Game hang | Application → Application Hang 1002 |
| WER reports | `C:\ProgramData\Microsoft\Windows\WER\ReportArchive\` and `%LOCALAPPDATA%\Microsoft\Windows\WER\` |
| Low memory | System → Resource-Exhaustion-Detector 2004 |
| Reliability history | WMI `Win32_ReliabilityRecords` (root\cimv2), if Reliability Monitor is enabled |

## FAQ
- **Can a utility read the event log without admin?** The System and Application logs, yes on standard Windows. Dumps and LiveKernelReports need admin.
- **Is WHEA 19 alone a problem?** It is a corrected error, but repeated WHEA 19s with crashes point strongly to instability (often memory or Infinity Fabric/ring overclocks).
- **The game crashes but there is no event at all.** Some games terminate themselves cleanly on errors; check the engine log and the game's own crash folder.
- **Should the tool run memory tests?** No; point to Windows Memory Diagnostic or established tools. Running stress tests from a utility risks heat and data loss.
- **Can I tell if XMP/EXPO is enabled?** Sometimes: compare configured RAM speed with JEDEC base (for example 6000 vs 4800 MT/s). Present it as "RAM is running at its XMP/EXPO speed", not as a fault.
- **Linux/Steam Deck?** `journalctl -k` for kernel GPU resets (`amdgpu: GPU reset`), MCE logs via `rasdaemon`, Proton logs; same buckets apply.
- **Can I sell this?** Yes; be careful with claims ("fixes crashes" is a promise you cannot keep). "Explains crashes" is accurate ([[Marketing a PC Utility]]).

## Unverified / changes fast
- Exact AMD driver event IDs; Source 2 crash dump folder.
- WMI RAM speed fields reflecting XMP/EXPO on every board.
- Event data field order for Application Error 1000 on the newest Windows builds.
- Readability of System/Application logs for standard users on managed devices.
- Everything in this note was written from documentation knowledge; no event IDs were re-fetched from Microsoft Learn on 2026-12-01.

## Real-world references
- Tools to study (behaviour, not code): Windows Reliability Monitor, BlueScreenView/WhoCrashed (closed-source), LatencyMon, OCCT/memory testers, PresentMon/CapFrameX ([[Reference Repos - Gaming Utilities and Hardware Tools]]).
- Docs: Microsoft Learn "Timeout Detection and Recovery (TDR)", "Bug check code reference", `EventLogReader`/`EventLogQuery` (.NET), WHEA overview. See [[Official Documentation Directory]].
- Neighbouring: [[Bug Triage Repro and Crash Dumps]], [[Desktop Testing Crash Reporting and CI]], [[Logging and Telemetry for Desktop Apps]].

## Sources
- Microsoft Learn TDR, bug check reference, WHEA and Event Log API docs: from memory, not re-fetched on 2026-12-01 (marked unverified where details matter).
- Engine log paths: Unity, Unreal and Godot documentation conventions, from memory.
- No web pages were fetched specifically for this note; see "Unverified / changes fast".

## Related
- [[Gaming Utility Apps MOC]] · [[GPU Driver Version Detection and Update Notifier]] · [[GPU Telemetry - Temps, Clocks and Power]]
- [[FPS Counter and Frametime Capture with PresentMon]] · [[Performance Tweaks - Real vs Placebo]] · [[Game Detection and Per-Game Profiles]]
- [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]] · [[Anti-Cheat Compatibility Checklist]]
- [[Bug Triage Repro and Crash Dumps]] · [[Discord Bots Build Guide]] · [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]]
