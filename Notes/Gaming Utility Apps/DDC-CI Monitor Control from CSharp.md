---
created: 2026-11-28
updated: 2026-12-01
tags: [app-building, gaming-utility, ddc-ci, monitors]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Controlling a monitor's own brightness, contrast, RGB gains, colour preset, input source and power from a C# app over DDC/CI (dxva2 Monitor Configuration API): VCP code table, capabilities-string parsing, timing rules, laptop-panel fallback, per-model quirks and a debounced worker; plus Linux/macOS routes and a cross-platform input-switch CLI."
use-when: ["adding hardware brightness or contrast sliders per monitor", "switching monitor input (PC/console) with a hotkey", "reading which VCP codes a monitor supports", "building a 'night mode' that dims the backlight instead of a gamma tint", "debugging DDC/CI calls that fail, time out or do nothing"]
stack: [csharp, dotnet, win32, dxva2, ddc-ci, mccs]
level: intermediate
verified: 2026-11-28
---

# DDC-CI Monitor Control from CSharp

> [!summary] TL;DR
> - Windows exposes DDC/CI through **`dxva2.dll`**: high-level (`GetMonitorBrightness`, `SetMonitorContrast`…) and low-level (`GetVCPFeatureAndVCPFeatureReply`, `SetVCPFeature`, capabilities string). No admin, no driver.
> - Flow: `HMONITOR` → `GetPhysicalMonitorsFromHMONITOR` → calls → `DestroyPhysicalMonitors`. One HMONITOR can hold several physical monitors.
> - **Slow and fragile:** ~40–50 ms per call, more after writes; run on a worker thread, send only the latest slider value, never from the UI thread.
> - Key VCP codes: `0x10` brightness, `0x12` contrast, `0x14` colour preset, `0x16/0x18/0x1A` RGB gain, `0x60` input source, `0x62` volume, `0xD6` power mode. Always check the capabilities string first.
> - Laptop panels don't speak DDC/CI: use WMI `WmiMonitorBrightnessMethods`. In HDR mode, Windows' "SDR brightness" is the SDR white level, not the backlight.

## Use this note when
- You want monitor-side controls (stored in the monitor itself) in a tray app or game profile.
- A user says "brightness slider does nothing on my monitor".

Read instead: [[Display Colour and Vibrance APIs]] for GPU-side colour (vibrance, gamma); [[HDR, Monitors and Multi-Monitor]] for HDR state and monitor identity.

## How DDC/CI works (enough to debug it)

- **DDC/CI** (VESA Display Data Channel Command Interface) is a small I²C protocol over the video cable (HDMI, DisplayPort, DVI, VGA). The GPU driver carries the messages.
- **MCCS** (Monitor Control Command Set) defines **VCP codes** (Virtual Control Panel): each control has a one-byte code and is either *continuous* (0…max) or *non-continuous* (a list of allowed values).
- The monitor returns a **capabilities string** (ASCII) listing the codes it supports and the allowed values for non-continuous codes, e.g. `vcp(10 12 14(05 08 0B) 16 18 1A 60(0F 11 12) D6(01 04 05))`.
- Writes go into the monitor's settings (usually saved by the monitor itself, or explicitly with `SaveCurrentSettings`). They survive PC reboots and apply to every input — tell users.
- Many monitors implement MCCS partially or wrongly; Microsoft's docs warn that behaviour can be undefined. Treat every model as "test before trust".
- Docks, KVMs, some USB-C/DisplayLink adapters and many TVs **don't pass DDC/CI**. Some monitors have DDC/CI **off by default** in their OSD.

## The two API levels

| Level | Header | Functions | Use |
|---|---|---|---|
| Physical monitor handles | `physicalmonitorenumerationapi.h` | `GetNumberOfPhysicalMonitorsFromHMONITOR`, `GetPhysicalMonitorsFromHMONITOR`, `DestroyPhysicalMonitors` | Always |
| High-level | `highlevelmonitorconfigurationapi.h` | `GetMonitorCapabilities`, `Get/SetMonitorBrightness`, `Get/SetMonitorContrast`, `Get/SetMonitorRedGreenOrBlueGain`, `Get/SetMonitorColorTemperature`, `RestoreMonitorFactoryDefaults`, `SaveCurrentMonitorSettings` | Simple sliders; Windows parses capabilities for you |
| Low-level | `lowlevelmonitorconfigurationapi.h` | `GetCapabilitiesStringLength`, `CapabilitiesRequestAndCapabilitiesReply`, `GetVCPFeatureAndVCPFeatureReply`, `SetVCPFeature`, `SaveCurrentSettings`, `GetTimingReport` | Input switching, presets, power, anything not in the high-level set |

Microsoft's low-level flow (Learn, checked 2026-11): get `HMONITOR` → physical monitors → capabilities length → capabilities string → parse → `GetVCPFeatureAndVCPFeatureReply` for continuous codes (current + max) → `SetVCPFeature`.

## VCP code reference

Values from the MCCS standard as commonly implemented (from memory of MCCS 2.2; **verify** against each monitor's capabilities string).

| Code | Name | Type | Notes |
|---|---|---|---|
| `0x04` | Restore factory defaults | Write-only | Destructive; confirm first |
| `0x05` | Restore factory brightness/contrast | Write-only | |
| `0x08` | Restore factory colour | Write-only | |
| `0x0C` | Colour temperature request | Continuous | Kelvin steps; rarely right |
| `0x10` | Luminance (brightness) | Continuous | The one everyone wants |
| `0x12` | Contrast | Continuous | |
| `0x14` | Select colour preset | Non-continuous | e.g. `0x01` sRGB, `0x05` 6500 K, `0x0B` User 1 (vendor-specific) |
| `0x16` / `0x18` / `0x1A` | Video gain red / green / blue | Continuous | Often only in "User" preset |
| `0x52` | Active control | Read | Which control changed via OSD |
| `0x60` | Input source | Non-continuous | Common: `0x0F` DP1, `0x10` DP2, `0x11` HDMI1, `0x12` HDMI2, `0x1B` USB-C (vendor-specific!) |
| `0x62` | Speaker volume | Continuous | Monitor speakers/headphone jack |
| `0x87` | Sharpness | Continuous | |
| `0x8D` | Audio mute | Non-continuous | `0x01` mute, `0x02` unmute |
| `0xAC` / `0xAE` | Horizontal / vertical frequency | Read | Diagnostics |
| `0xB6` | Display technology type | Read | |
| `0xC9` | Firmware level | Read | Log it for quirk tables |
| `0xD6` | Power mode | Non-continuous | `0x01` on, `0x04` off/standby, `0x05` off (hard); waking needs the monitor to still listen |
| `0xDC` | Display mode / picture preset | Non-continuous | Vendor "FPS/RTS/Movie" modes on some monitors |
| `0xDF` | VCP version | Read | MCCS version (e.g. `0x0202`) |
| `0xE0–0xFF` | Manufacturer specific | Any | Undocumented; avoid |

## Code

### P/Invoke and a safe physical-monitor wrapper

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Text;

internal static class Dxva2
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct PHYSICAL_MONITOR { public IntPtr hPhysicalMonitor;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string szPhysicalMonitorDescription; }

    public enum MC_VCP_CODE_TYPE { MC_MOMENTARY = 0, MC_SET_PARAMETER = 1 }

    [DllImport("dxva2.dll", SetLastError = true)] public static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr hMon, out uint n);
    [DllImport("dxva2.dll", SetLastError = true)] public static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr hMon, uint n, [Out] PHYSICAL_MONITOR[] a);
    [DllImport("dxva2.dll", SetLastError = true)] public static extern bool DestroyPhysicalMonitors(uint n, PHYSICAL_MONITOR[] a);
    [DllImport("dxva2.dll", SetLastError = true)] public static extern bool GetCapabilitiesStringLength(IntPtr h, out uint len);
    [DllImport("dxva2.dll", SetLastError = true, CharSet = CharSet.Ansi)]
    public static extern bool CapabilitiesRequestAndCapabilitiesReply(IntPtr h, StringBuilder buf, uint len);
    [DllImport("dxva2.dll", SetLastError = true)]
    public static extern bool GetVCPFeatureAndVCPFeatureReply(IntPtr h, byte code, out MC_VCP_CODE_TYPE type, out uint cur, out uint max);
    [DllImport("dxva2.dll", SetLastError = true)] public static extern bool SetVCPFeature(IntPtr h, byte code, uint value);
    [DllImport("dxva2.dll", SetLastError = true)] public static extern bool SaveCurrentSettings(IntPtr h);

    [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
    public delegate bool MonitorEnumProc(IntPtr hMon, IntPtr hdc, IntPtr rect, IntPtr data);
    [DllImport("user32.dll")] public static extern bool EnumDisplayMonitors(IntPtr hdc, IntPtr clip, MonitorEnumProc cb, IntPtr data);
}

/// Owns the physical monitor handles for one HMONITOR. Dispose to free them. Not thread-safe: use from the DDC worker only.
public sealed class PhysicalMonitorSet : IDisposable
{
    private readonly Dxva2.PHYSICAL_MONITOR[] _mons;
    public IReadOnlyList<Dxva2.PHYSICAL_MONITOR> Monitors => _mons;

    public PhysicalMonitorSet(IntPtr hMonitor)
    {
        if (!Dxva2.GetNumberOfPhysicalMonitorsFromHMONITOR(hMonitor, out var n) || n == 0) { _mons = Array.Empty<Dxva2.PHYSICAL_MONITOR>(); return; }
        _mons = new Dxva2.PHYSICAL_MONITOR[n];
        if (!Dxva2.GetPhysicalMonitorsFromHMONITOR(hMonitor, n, _mons)) _mons = Array.Empty<Dxva2.PHYSICAL_MONITOR>();
    }
    public void Dispose() { if (_mons.Length > 0) Dxva2.DestroyPhysicalMonitors((uint)_mons.Length, _mons); }
}
```

### Capabilities string and VCP parsing

Not run — check before use.
```csharp
public static class DdcCaps
{
    /// Reads the capabilities string. Slow (can take 1-3 s on some monitors): cache it per monitor model + firmware.
    public static string? Read(IntPtr hPhysical)
    {
        if (!Dxva2.GetCapabilitiesStringLength(hPhysical, out var len) || len == 0) return null;
        var sb = new StringBuilder((int)len);
        return Dxva2.CapabilitiesRequestAndCapabilitiesReply(hPhysical, sb, len) ? sb.ToString() : null;
    }

    /// Parses "vcp(10 12 14(05 08) 60(0F 11))" into code -> allowed values (empty list = continuous / unspecified).
    public static Dictionary<byte, List<byte>> ParseVcp(string caps)
    {
        var result = new Dictionary<byte, List<byte>>();
        int start = caps.IndexOf("vcp(", StringComparison.OrdinalIgnoreCase);
        if (start < 0) return result;
        int i = start + 4, depth = 1; byte? lastCode = null; bool inValues = false; var token = new StringBuilder();

        void Flush()
        {
            if (token.Length == 0) return;
            if (byte.TryParse(token.ToString(), System.Globalization.NumberStyles.HexNumber, null, out var b))
            {
                if (inValues && lastCode is { } c) result[c].Add(b);
                else { result[b] = new List<byte>(); lastCode = b; }
            }
            token.Clear();
        }

        for (; i < caps.Length && depth > 0; i++)
        {
            char ch = caps[i];
            if (ch == '(') { Flush(); depth++; inValues = depth == 2; }
            else if (ch == ')') { Flush(); depth--; inValues = false; }
            else if (char.IsWhiteSpace(ch)) Flush();
            else token.Append(ch);
        }
        return result;
    }
}
// Some monitors return codes without spaces ("101214"); if ParseVcp finds only one huge token, split it into 2-char pairs.
```

### The DDC worker: one thread, latest value wins, timing gaps

Not run — check before use.
```csharp
using System.Threading.Channels;

public sealed record DdcCommand(string MonitorKey, IntPtr HMonitor, byte Code, uint Value);

/// All DDC/CI traffic goes through here. Coalesces commands per (monitor, code) so a dragged slider sends ~1 write.
public sealed class DdcWorker : IAsyncDisposable
{
    private readonly Channel<DdcCommand> _queue = Channel.CreateUnbounded<DdcCommand>(new() { SingleReader = true });
    private readonly Task _loop;
    private readonly CancellationTokenSource _cts = new();
    public event Action<DdcCommand, bool>? Completed;

    public DdcWorker() => _loop = Task.Run(() => RunAsync(_cts.Token));

    public void Enqueue(DdcCommand c) => _queue.Writer.TryWrite(c);

    private async Task RunAsync(CancellationToken ct)
    {
        var pending = new Dictionary<(string, byte), DdcCommand>();
        while (await _queue.Reader.WaitToReadAsync(ct))
        {
            while (_queue.Reader.TryRead(out var c)) pending[(c.MonitorKey, c.Code)] = c;    // latest wins
            foreach (var c in pending.Values.ToList())
            {
                bool ok = false;
                using (var set = new PhysicalMonitorSet(c.HMonitor))
                    foreach (var m in set.Monitors)
                        ok |= Dxva2.SetVCPFeature(m.hPhysicalMonitor, c.Code, c.Value);
                Completed?.Invoke(c, ok);
                await Task.Delay(60, ct);            // DDC/CI needs a gap after writes; 50 ms+ is the usual guidance
            }
            pending.Clear();
        }
    }

    public async ValueTask DisposeAsync() { _queue.Writer.TryComplete(); _cts.CancelAfter(2000); try { await _loop; } catch (OperationCanceledException) { } }
}
```

### Reading a continuous value as a percentage

Not run — check before use.
```csharp
public static int? ReadPercent(IntPtr hPhysical, byte code)
{
    if (!Dxva2.GetVCPFeatureAndVCPFeatureReply(hPhysical, code, out _, out var cur, out var max) || max == 0) return null;
    return (int)Math.Round(cur * 100.0 / max);
}
public static uint FromPercent(uint max, int pct) => (uint)Math.Round(max * Math.Clamp(pct, 0, 100) / 100.0);
```

### Laptop panel fallback (WMI)

Not run — check before use.
```csharp
using System.Management;   // NuGet System.Management

public static class LaptopBrightness
{
    public static int? Get()
    {
        using var s = new ManagementObjectSearcher(@"root\WMI", "SELECT CurrentBrightness FROM WmiMonitorBrightness");
        foreach (ManagementObject o in s.Get()) using (o) return Convert.ToInt32(o["CurrentBrightness"]);
        return null;                                      // no internal panel (desktop) or driver doesn't expose it
    }
    public static void Set(byte pct)
    {
        using var cls = new ManagementClass(@"root\WMI", "WmiMonitorBrightnessMethods", null);
        foreach (ManagementObject o in cls.GetInstances())
            using (o) o.InvokeMethod("WmiSetBrightness", new object[] { (uint)1, pct });   // timeout 1 s, 0-100
    }
}
```

## Flags, enums, structs and error codes

The high-level API returns bit flags and enums you have to decode. Values below are from `highlevelmonitorconfigurationapi.h` / `lowlevelmonitorconfigurationapi.h` as remembered; confirm against the SDK headers (10.0.26100) before shipping.

**`GetMonitorCapabilities` → `pdwMonitorCapabilities` (MC_CAPS_*)**

| Flag | Value | Meaning |
|---|---|---|
| `MC_CAPS_NONE` | `0x0` | Nothing supported via high-level API |
| `MC_CAPS_MONITOR_TECHNOLOGY_TYPE` | `0x1` | `GetMonitorTechnologyType` works |
| `MC_CAPS_BRIGHTNESS` | `0x2` | Brightness slider |
| `MC_CAPS_CONTRAST` | `0x4` | Contrast slider |
| `MC_CAPS_COLOR_TEMPERATURE` | `0x8` | Colour-temperature presets |
| `MC_CAPS_RED_GREEN_BLUE_GAIN` | `0x10` | RGB gain |
| `MC_CAPS_RED_GREEN_BLUE_DRIVE` | `0x20` | RGB drive (black level) |
| `MC_CAPS_DEGAUSS` | `0x40` | CRT only |
| `MC_CAPS_DISPLAY_AREA_POSITION` / `_SIZE` | `0x80` / `0x100` | Analogue geometry |
| `MC_CAPS_RESTORE_FACTORY_DEFAULTS` | `0x400` | Factory reset |
| `MC_CAPS_RESTORE_FACTORY_COLOR_DEFAULTS` | `0x800` | Colour-only reset |

**`MC_COLOR_TEMPERATURE` (second out-param of `GetMonitorCapabilities` is a bit mask of these):** `MC_COLOR_TEMPERATURE_UNKNOWN` 0, `4000K` 1, `5000K` 2, `6500K` 3, `7500K` 4, `8200K` 5, `9300K` 6, `10000K` 7, `11500K` 8. The bit for a temperature is `1 << value`.

**`MC_GAIN_TYPE` / `MC_DRIVE_TYPE`:** `MC_RED_GAIN` 0, `MC_GREEN_GAIN` 1, `MC_BLUE_GAIN` 2 (same order for drive).

**`MC_TIMING_REPORT`** (filled by `GetTimingReport`): `DWORD dwHorizontalFrequencyInHZ; DWORD dwVerticalFrequencyInHZ; BYTE bTimingStatusByte;` — sequential layout, default packing. Useful for diagnostics ("the monitor itself says 143.98 Hz") and as a cheap "is DDC alive?" probe that doesn't touch settings.

**Errors.** Every dxva2 function returns `BOOL`; on `FALSE` call `Marshal.GetLastWin32Error()`. Common results (values **unverified** — map by name from `winerror.h`):

| Name | Typical cause | Message to user |
|---|---|---|
| `ERROR_GRAPHICS_DDCCI_VCP_NOT_SUPPORTED` | Code not implemented | "Your monitor doesn't support this control" |
| `ERROR_GRAPHICS_DDCCI_INVALID_DATA` | Garbled reply, often from a dock/KVM | "Connection to the monitor is unreliable — try a direct cable" |
| `ERROR_GRAPHICS_I2C_ERROR_TRANSMITTING_DATA` / `_RECEIVING_DATA` | Monitor asleep, cable or adapter | Retry once after 200 ms, then give up |
| `ERROR_GRAPHICS_I2C_NOT_SUPPORTED` / `ERROR_GRAPHICS_I2C_DEVICE_DOES_NOT_EXIST` | No DDC path (DisplayLink, TV, some USB-C) | "This connection doesn't pass monitor controls" |
| `ERROR_GRAPHICS_MCA_INVALID_CAPABILITIES_STRING` | Malformed caps string | Fall back to probing a short list of codes |
| `ERROR_DISABLED_MONITOR_SETTING` | OSD lock, eco/HDR mode locks the control | "The monitor has locked this setting" |

**Matching an `HMONITOR` to a stable identity.** `HMONITOR` values change across replugs and sessions. Call `GetMonitorInfoW` with `MONITORINFOEXW` to get `szDevice` (`\\.\DISPLAY2`), then match that GDI name against CCD's `DISPLAYCONFIG_SOURCE_DEVICE_NAME.viewGdiDeviceName` to reach the `DISPLAYCONFIG_TARGET_DEVICE_NAME.monitorDevicePath` (stable per port + EDID). Store profiles and quirks against the device path plus EDID manufacturer/product code, never against the `HMONITOR` or the description string ("Generic PnP Monitor" is common). The CCD calls are in [[Windows Display Settings Cookbook]].

## Decision guide

| Want | Use | Note |
|---|---|---|
| Brightness/contrast slider | High-level `Get/SetMonitorBrightness` (Windows parses caps) | Fallback to VCP `0x10`/`0x12` if high-level fails |
| Input switch hotkey | `SetVCPFeature(0x60, value)` with values from the caps string | Mark beta; per-model values |
| Night mode | Lower `0x10` (and optionally gains) on a schedule | Better than a gamma tint: no colour banding, works in HDR |
| Laptop panel | WMI `WmiSetBrightness` | Not DDC |
| Brightness in HDR | Explain SDR white level (Settings) vs monitor backlight | Many HDR monitors lock `0x10` in HDR mode |
| Per-game monitor preset | `0x14` or `0xDC` with caps values | Vendor-specific; offer "learn from current" |

## Worked example

**Goal:** a monitor-control tray app (here `MonitorControl`, in the spirit of Twinkle Tray) gets a per-game "monitor brightness" override. When CS2 comes to the front, the main monitor goes to 100 % brightness and the "FPS" picture preset; when the game leaves, the monitor returns exactly to what the user had. If the app crashes, the next start restores it.

**Step 1 — probe once per monitor and cache.** On first run (and when a new monitor device path appears), read the caps string on the DDC worker, parse it, and save a `MonitorDdcInfo` keyed by device path + EDID product code + firmware (`0xC9`). Never read caps on every game switch: some monitors take 1–3 s.

**Step 2 — journal before writing.** Before the first write for a session, read the current values of every code the profile touches and write them to the crash journal (the `StateJournal` from [[Project Walkthrough - Gaming Tray Utility]]). Values written to the monitor persist in the monitor; without a journal a crash leaves the user's monitor changed for good.

**Step 3 — apply through the worker.** Enqueue commands; the worker coalesces and spaces them.

**Step 4 — revert on game exit, app exit and next start.**

Not run — check before use.
```csharp
public sealed record MonitorDdcInfo(string DevicePath, string Caps, IReadOnlyDictionary<byte, List<byte>> Vcp);

public sealed record DdcOverride(byte Code, uint Value);          // e.g. (0x10, 100), (0xDC, 0x0B)

public sealed class DdcProfileApplier
{
    private readonly DdcWorker _worker;
    private readonly IStateJournal _journal;                     // persists to %LOCALAPPDATA%\MonitorControl\journal.json
    private readonly Func<string, IntPtr?> _resolveHMonitor;      // device path -> current HMONITOR (re-resolved each time)

    public DdcProfileApplier(DdcWorker w, IStateJournal j, Func<string, IntPtr?> resolve)
        => (_worker, _journal, _resolveHMonitor) = (w, j, resolve);

    /// Call ON the DDC worker thread (or via a worker "read" command) — reads are blocking DDC traffic too.
    public void Apply(MonitorDdcInfo mon, IEnumerable<DdcOverride> overrides)
    {
        if (_resolveHMonitor(mon.DevicePath) is not { } hMon) return;            // monitor unplugged: skip silently
        using var set = new PhysicalMonitorSet(hMon);
        if (set.Monitors.Count == 0) return;
        var h = set.Monitors[0].hPhysicalMonitor;

        foreach (var o in overrides)
        {
            if (!mon.Vcp.TryGetValue(o.Code, out var allowed)) continue;          // monitor doesn't list this code
            if (allowed.Count > 0 && !allowed.Contains((byte)o.Value)) continue;  // non-continuous: value must be listed

            // Journal the ORIGINAL value only once per session (don't overwrite it with our own earlier write).
            string key = $"ddc:{mon.DevicePath}:{o.Code:X2}";
            if (!_journal.Contains(key) &&
                Dxva2.GetVCPFeatureAndVCPFeatureReply(h, o.Code, out _, out var cur, out var max))
            {
                _journal.Record(key, cur);
                uint v = allowed.Count == 0 ? Math.Min(o.Value, max) : o.Value;   // clamp continuous to max
                _worker.Enqueue(new DdcCommand(mon.DevicePath, hMon, o.Code, v));
            }
            else if (_journal.Contains(key))
            {
                _worker.Enqueue(new DdcCommand(mon.DevicePath, hMon, o.Code, o.Value));
            }
        }
    }

    /// Game left the foreground, app is exiting, or app started and found a non-empty journal.
    public void RevertAll()
    {
        foreach (var (key, original) in _journal.Entries("ddc:"))
        {
            var parts = key.Split(':');                       // ddc:<devicePath>:<code>  (device path has no ':' after "\\?\")
            string path = string.Join(':', parts[1..^1]);
            byte code = Convert.ToByte(parts[^1], 16);
            if (_resolveHMonitor(path) is { } hMon)
                _worker.Enqueue(new DdcCommand(path, hMon, code, original));
            _journal.Remove(key);                             // remove after enqueue; worker failures are logged, not retried forever
        }
    }
}
```

**Step 5 — tell the user what happened.** Show a toast the first time ("Monitor brightness is set by the CS2 profile and will go back when you leave the game"). In the profile editor, grey out codes the monitor didn't list and show the reason from the error table above.

**Step 6 — test matrix.** One DisplayPort monitor, one HDMI monitor, one through a USB-C dock, a laptop panel (must fall back to WMI or say "not supported"), and the monitor asleep. Record results in the shipped quirks table.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Responsiveness | Slider drags feel live (UI updates instantly from your own last value); the monitor catches up within ~300 ms of the user letting go; the UI thread never blocks |
| Correctness | Every control shown is one the monitor listed in its capabilities (or passed a probe); unsupported codes are hidden or greyed with a reason |
| Restore | Temporary changes (game profiles, night mode) are journalled before the first write and restored on game exit, app exit, crash recovery and uninstall |
| Identity | Settings follow the physical monitor and port (device path + EDID), survive replug and reboot, and keep two identical monitors apart |
| Power | No DDC traffic while displays are off, during sleep, or for 3 s after resume; the worker pauses on `GUID_CONSOLE_DISPLAY_STATE` = off |
| Diagnostics | A "Monitor info" page shows model, firmware (`0xC9`), raw capabilities string, last error name and timing report, with a copy button for support tickets |
| Quirks | A shipped, versioned quirks table (per EDID product code) can override caps, delays and input labels without a code change |
| Honesty | Laptop panels say "uses Windows brightness"; TVs and docks say "this connection doesn't pass DDC/CI"; HDR says "the monitor locks brightness in HDR" when that is detected |

## Other platforms (for a cross-platform tool)

| Platform | Route | Privileges | Notes |
|---|---|---|---|
| Windows | `dxva2.dll` Monitor Configuration API (this note) | None | Works through the GPU driver |
| Linux | `ddcutil` (GPL) or direct `/dev/i2c-*` access via the `i2c-dev` kernel module | User must be in the `i2c` group or have a udev rule | `ddcutil detect`, `ddcutil getvcp 10`, `ddcutil setvcp 10 70`; NVIDIA proprietary drivers have had I²C quirks (**unverified** current state) |
| macOS (Apple silicon) | No public API; open-source tools use private IOKit/`IOAVService` calls (e.g. `m1ddc`) | None, but private API | Not allowed in the Mac App Store; can break with macOS updates |
| macOS (Intel) | `IOI2CInterface` (deprecated) | None | Legacy only |
| Steam Deck / gamescope | Internal panel has no DDC; external monitors via `ddcutil` in desktop mode | `i2c` group | Game Mode UI can't host your app; see [[Linux and Steam Deck Display and Colour Control]] |

Licensing note: `ddcutil` and its library `libddcutil` are GPL-2.0-or-later. Calling the `ddcutil` command line as a separate process from a closed-source app is generally treated differently from linking the library; read the licence and [[Open Source, Closed Source and Licences]] before choosing.

## Second worked example: a cross-platform "switch input" CLI

Context: a small open-source CLI (`montool`) for people with one monitor shared between a PC and a console or a work laptop. It switches input from a keyboard macro, a Stream Deck button or a shell alias. No tray, no UI, so the requirements change: fast start, clear exit codes, scriptable output.

Command design:
```text
montool list                         # monitors with index, model, device id, DDC status
montool caps 1                       # parsed capabilities for monitor 1
montool get 1 0x60                   # current input value
montool set 1 0x60 0x11              # switch monitor 1 to value 0x11 (often HDMI-1; vendor-specific)
montool set 1 brightness 70          # named aliases for common codes
  --json                             # machine-readable output on every command
exit codes: 0 ok, 2 bad arguments, 3 monitor not found, 4 code not supported, 5 DDC error (with error name on stderr)
```

Not run — check before use.
```csharp
// Program.cs (.NET 9/10 console, Windows build). Reuses PhysicalMonitorSet, CapabilitiesParser and the P/Invoke
// declarations from the Code section above; Linux build shells out to `ddcutil` instead (same command surface).
using System.Text.Json;

static class Cli
{
    static readonly Dictionary<string, byte> Aliases = new(StringComparer.OrdinalIgnoreCase)
    { ["brightness"] = 0x10, ["contrast"] = 0x12, ["input"] = 0x60, ["volume"] = 0x62, ["power"] = 0xD6 };

    public static int Main(string[] args)
    {
        bool json = args.Contains("--json");
        var a = args.Where(x => x != "--json").ToArray();
        if (a.Length == 0) return Usage();
        try
        {
            return a[0] switch
            {
                "list" => List(json),
                "get" when a.Length == 3 => Get(int.Parse(a[1]), ParseCode(a[2]), json),
                "set" when a.Length == 4 => Set(int.Parse(a[1]), ParseCode(a[2]), ParseValue(a[3]), json),
                _ => Usage()
            };
        }
        catch (FormatException) { return Usage(); }
        catch (MonitorNotFoundException e) { Console.Error.WriteLine(e.Message); return 3; }
        catch (VcpNotSupportedException e) { Console.Error.WriteLine(e.Message); return 4; }
        catch (DdcException e) { Console.Error.WriteLine($"DDC error: {e.ErrorName}"); return 5; }
    }

    static byte ParseCode(string s) =>
        Aliases.TryGetValue(s, out var c) ? c : Convert.ToByte(s.StartsWith("0x") ? s[2..] : s, 16);

    static uint ParseValue(string s) =>
        s.StartsWith("0x", StringComparison.OrdinalIgnoreCase) ? Convert.ToUInt32(s[2..], 16) : uint.Parse(s);

    static int Set(int index, byte code, uint value, bool json)
    {
        var mon = MonitorRegistry.ByIndex(index);                     // throws MonitorNotFoundException
        if (!mon.Caps.Supports(code)) throw new VcpNotSupportedException($"Monitor {index} doesn't list VCP 0x{code:X2}");
        if (code == 0x60 && !mon.Caps.AllowedValues(code).Contains((byte)value))
            Console.Error.WriteLine($"Warning: 0x{value:X2} isn't in the monitor's listed inputs; sending anyway.");
        mon.SetVcp(code, value);                                      // synchronous here: a CLI does one write and exits
        if (json) Console.WriteLine(JsonSerializer.Serialize(new { index, code = $"0x{code:X2}", value }));
        return 0;
    }

    // List(), Get() and Usage() follow the same pattern.
}
```

`MonitorRegistry`, `MonitorNotFoundException`, `VcpNotSupportedException` and `DdcException` are small types you add around the wrapper from the Code section.

What this example teaches that the tray example didn't:
- **Start-up cost matters.** Reading capabilities can take 1–3 s. Cache parsed caps per device path in `%LOCALAPPDATA%\montool\caps.json` and only re-read with `--refresh`.
- **Input switching is one-way.** After switching away, the PC may no longer see the monitor as connected (some monitors drop the link). Never read back after a `0x60` write; exit 0 once the write call returns.
- **Native AOT.** A CLI started from a hotkey should start fast; publish with Native AOT (P/Invoke via `LibraryImport` works with AOT) — see [[Native Interop - P-Invoke, C++ and Native AOT]].
- **Distribution.** winget manifest for Windows, a tarball + `ddcutil` dependency note for Linux; sign the Windows binary ([[Code Signing and SmartScreen]]).

## Common AI mistakes with DDC/CI

| Mistake | Fix |
|---|---|
| Using `SetMonitorBrightness` on a laptop and reporting success | Laptop panels have no DDC/CI; use WMI `WmiSetBrightness` and say so |
| Assuming brightness range 0–100 | Read min/max (`GetMonitorBrightness` or the VCP reply's maximum) and scale |
| Polling the monitor every second to keep the UI "in sync" | Read on open and after resume; trust your own writes |
| Hard-coding `0x0F` = DisplayPort, `0x11` = HDMI | Read allowed values from caps; let users label inputs |
| Writing on every `ValueChanged` event | Coalesce to the latest value, 50 ms+ gaps |
| Forgetting `DestroyPhysicalMonitors` | `using` wrapper |
| Calling DDC while the display is asleep | Pause on display-off and sleep; resume after a short delay |
| Promising "works with every monitor" | "Works with most monitors that have DDC/CI enabled; see the compatibility list" |

## Pitfalls
- **Calling from the UI thread.** 50 ms freezes per call. Fix: the worker above.
- **Sending every slider tick.** Monitors drop commands or lock up. Fix: coalesce; ≥ 50 ms gaps.
- **Leaking physical monitor handles.** Fix: always `DestroyPhysicalMonitors` (the `using` wrapper).
- **Hard-coding input codes.** `0x11` is HDMI1 on most but not all. Fix: read allowed values from caps; let the user label them.
- **Assuming read-after-write is immediate.** Some monitors report the old value for a second. Fix: trust your own last write for the UI.
- **Power-off with no way back.** After `0xD6 = 0x05` some monitors stop listening. Fix: use `0x04` (standby) and warn.
- **Treating failure as a bug.** OSD lock, DDC/CI disabled in the OSD, a dock or KVM. Fix: friendly reason + "Enable DDC/CI in your monitor's menu".
- **Fighting the monitor's auto-brightness/eco mode.** It overrides you. Fix: detect value drift and show "monitor is controlling brightness".
- **Waking a sleeping monitor with DDC traffic.** Fix: pause the worker on display-off/sleep power events.

## Checklist
- [ ] Caps string read once per monitor (model + firmware), cached, parsed with the no-spaces fallback.
- [ ] All calls on one worker; coalescing; ≥ 50 ms gaps.
- [ ] "Test" button per monitor that reads brightness, writes +1, writes back.
- [ ] Original values journalled before profile changes; restored on exit (they persist in the monitor otherwise).
- [ ] Quirks table (model → disabled codes) shipped and updatable.
- [ ] Laptop panel path tested on battery and AC.

## Quick reference

| API | Returns / notes |
|---|---|
| `GetNumberOfPhysicalMonitorsFromHMONITOR(h, out n)` | Count behind one HMONITOR |
| `GetPhysicalMonitorsFromHMONITOR(h, n, arr)` | Handles + description |
| `GetMonitorCapabilities(h, out caps, out temps)` | `MC_CAPS_BRIGHTNESS` `0x2`, `MC_CAPS_CONTRAST` `0x4`, … |
| `GetMonitorBrightness(h, out min, out cur, out max)` | Arbitrary units |
| `GetVCPFeatureAndVCPFeatureReply(h, code, out type, out cur, out max)` | `MC_MOMENTARY` or `MC_SET_PARAMETER` |
| `SetVCPFeature(h, code, value)` | Write |
| `SaveCurrentSettings(h)` | Ask the monitor to persist (some do automatically) |
| Error `ERROR_DISABLED_MONITOR_SETTING` | OSD lock or disabled control |
| Typical latency | 40–50 ms per call; caps string up to several seconds |

## FAQ

**Can DDC/CI get an app flagged by anti-cheat?** No known case. DDC/CI talks to the monitor through the display driver via `dxva2.dll`; it never opens or reads a game process. It still belongs in the allowed-API list in [[Anti-Cheat Compatibility Checklist]].

**Why does brightness work on one monitor but not the other?** The usual causes are DDC/CI switched off in the OSD, a dock/KVM/DisplayLink adapter in the path, or a TV. Ask the user to try a direct cable and enable "DDC/CI" in the monitor menu; then show the error name from the table above.

**Does it work in HDR mode?** Often not for brightness: many monitors lock `0x10` in HDR. The "SDR content brightness" slider in Windows is the SDR white level, a GPU-side setting covered in [[HDR, Monitors and Multi-Monitor]].

**Is DDC brightness better than a gamma-ramp dim for night mode?** Yes: it lowers the backlight, so there's no banding, no loss of contrast steps and it works with HDR and with GPU-side colour changes. The downside is speed (one write per 50 ms+) and that it persists in the monitor, so journal and restore.

**Can I control two identical monitors separately?** Yes, if you key them by `monitorDevicePath` (port-specific), not by name or EDID alone. Identical twins share EDID product codes and often serial "0".

**Why is the capabilities string empty or truncated?** Some monitors return nothing, or omit the `vcp(` block, or join codes without spaces. Use the no-spaces fallback, then probe a short list (`0x10`, `0x12`, `0x60`) with `GetVCPFeatureAndVCPFeatureReply`.

**Should I call `SaveCurrentSettings`?** Usually no. Most monitors save automatically, and saving a temporary game override makes it the new default if the app dies. Only call it for settings the user explicitly asked to keep.

**Can I sell a feature that switches monitor inputs?** Yes, but label it beta and per-model: input values in `0x60` are vendor-specific and some monitors ignore the command while the current input has a signal.

**What about laptop panels?** The internal panel has no DDC/CI. Use WMI brightness for the backlight and the GPU path (IGCL on Intel laptops, see [[Intel Arc Colour Control with IGCL]]) for saturation.

**Can I switch the monitor's input to a console from a hotkey?**
Yes, with VCP `0x60` and a value the monitor lists. Some monitors ignore input changes while the current input has a signal, and the PC may lose the monitor afterwards, so make the command fire-and-forget and offer a second hotkey on the console side only if the monitor's own button is awkward.

**Does DDC/CI work over USB-C or Thunderbolt?**
Often yes when the port carries native DisplayPort Alt Mode; usually not through DisplayLink adapters or many docks. Test the exact path, and show "this connection doesn't pass DDC/CI" rather than a generic error.

**Is there a Linux or macOS equivalent?**
Linux: `ddcutil` over `/dev/i2c-*` (user in the `i2c` group). macOS on Apple silicon: only private APIs used by open-source tools, not allowed in the Mac App Store.

## Unverified / changes fast
- Exact MCCS value assignments above (from memory of MCCS 2.2; vendor-specific in practice).
- 50 ms inter-command gap (common guidance from the DDC/CI spec as remembered; measure per model).
- WMI brightness admin requirement and coverage across laptop OEMs.
- Which docks/adapters pass DDC/CI (varies by firmware).
- Twinkle Tray / Monitorian licences (see [[Gaming Utility Teardowns]]).
- MC_CAPS, MC_COLOR_TEMPERATURE and DDC/I²C error names/values in "Flags, enums, structs and error codes" (from header memory; check the SDK).

- Current NVIDIA proprietary-driver I²C behaviour for `ddcutil` on Linux.
- Which docks and USB-C hubs pass DDC/CI (model-specific; changes with firmware).

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — Twinkle Tray (xanderfrangos/twinkle-tray): a shipping multi-monitor DDC/CI brightness tray app; study its per-monitor worker, quirks handling and UI. Check its licence before reusing anything.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — hardware-tool repos for the "probe, cache, fall back" pattern.
- [[Template - WPF Tray Utility]] — the tray-app skeleton the DDC worker plugs into.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `EnumDisplayMonitors`, `GetMonitorInfoW` and marshalling patterns used here.
- Microsoft Learn, Monitor Configuration overview: https://learn.microsoft.com/en-us/windows/win32/monitor/monitor-configuration
- Microsoft Learn, `GetVCPFeatureAndVCPFeatureReply`: https://learn.microsoft.com/en-us/windows/win32/api/lowlevelmonitorconfigurationapi/nf-lowlevelmonitorconfigurationapi-getvcpfeatureandvcpfeaturereply
- VESA MCCS standard (paid/registered download from vesa.org; code meanings above are the commonly implemented subset).

- [[Native Interop - P-Invoke, C++ and Native AOT]] — `LibraryImport` and AOT for a fast-starting CLI.
- [[Mac and Linux Versions of Desktop Tools]] — what changes when the same tool ships on Linux and macOS.
- ddcutil: https://www.ddcutil.com/
- Monitorian (C#, MIT, Windows DDC/CI brightness app worth reading): https://github.com/emoacht/Monitorian

## Sources
- https://learn.microsoft.com/en-us/windows/win32/monitor/using-the-low-level-monitor-configuration-functions — low-level flow, continuous vs non-continuous VCP codes (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/monitor/using-the-high-level-monitor-configuration-functions — high-level flow and partial-MCCS warning (first pass 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/api/highlevelmonitorconfigurationapi/nf-highlevelmonitorconfigurationapi-setmonitorbrightness — latency and error notes (first pass 2026-11)
- https://www.nirsoft.net/utils/control_my_monitor.html — ControlMyMonitor, VCP explorer (not checked 2026-11)
- https://github.com/xanderfrangos/twinkle-tray — Twinkle Tray (not checked 2026-11)

- https://www.ddcutil.com/ — Linux DDC/CI via `/dev/i2c`, `i2c` group requirement (from memory; not re-fetched 2026-12)

## Related
- [[HDR, Monitors and Multi-Monitor]] — identity, HDR and SDR white level
- [[Display Colour and Vibrance APIs]] — GPU-side colour pipeline
- [[Windows Display Settings Cookbook]] — monitor names and device paths for quirk tables
- [[Hotkeys, Audio, Input and RGB]] — hotkeys for input switching
- [[Per-Game Profile Data Model and UI]] — adding monitor brightness to profiles
- [[Gaming Utility Teardowns]] — Twinkle Tray, Monitorian, ControlMyMonitor
