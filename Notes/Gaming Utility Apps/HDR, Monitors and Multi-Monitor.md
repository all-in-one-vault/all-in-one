---
created: 2026-11-27
updated: 2026-11-30
tags: [app-building, gaming-utility, hdr-monitors]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "How a desktop gaming utility detects and toggles Windows HDR / Advanced Color / Auto Color Management per display, reads SDR white level, controls monitors over DDC/CI, and keeps profiles attached to the right monitor across replugs, docks and identical twins."
use-when: ["detecting whether HDR or ACM is on for a specific monitor", "adding an 'HDR on for this game' profile option", "handling two or more monitors with different GPUs, refresh rates or HDR states", "keying saved settings to a monitor that survives renumbering", "deciding which colour trick is allowed in HDR"]
stack: [csharp, dotnet, win32, dxgi, displayconfig]
level: advanced
verified: 2026-11-28
---

# HDR, Monitors and Multi-Monitor

> [!summary] TL;DR
> - Detect HDR **per display** with `DisplayConfigGetDeviceInfo(GET_ADVANCED_COLOR_INFO = 9)`; Windows 11 24H2+ adds `GET_ADVANCED_COLOR_INFO_2 = 15`, `SET_HDR_STATE = 16`, `SET_WCG_STATE = 17` (enum values confirmed on Learn). Their struct layouts are given below from the SDK header, but Learn still has **no struct pages** (rechecked 2026-11-28), so they stay **unverified**: probe at runtime and fall back to type 9/10.
> - Toggle HDR with `SET_ADVANCED_COLOR_STATE = 10`, journal the original first, read back afterwards, and only do it on game start/exit (≈1 s black screen).
> - In HDR or ACM: **no gamma ramps, no classic ICC tricks**. Vendor vibrance may still work but looks different — store separate SDR and HDR values.
> - Key profiles to `monitorDevicePath` + EDID IDs, never `\\.\DISPLAYn`; choose the colour backend per adapter.
> - DDC/CI is ~40–50 ms per call and patchy between models — debounce, run on a worker, and see [[DDC-CI Monitor Control from CSharp]].

## Use this note when
- Your app has to behave correctly with HDR on, ACM on, or a mix of HDR and SDR monitors.
- You need a stable monitor identity for saved profiles.
- You are adding hardware brightness/contrast via DDC/CI (overview here; full guide in [[DDC-CI Monitor Control from CSharp]]).

Read instead: [[Windows Display Settings Cookbook]] for ready-to-paste structs and recipes; [[Display Colour and Vibrance APIs]] for colour backends.

Covers Windows HDR / Advanced Color detection, monitor DDC/CI brightness and contrast, and handling several displays. Colour APIs are in [[Display Colour and Vibrance APIs]]. Ready-to-paste P/Invoke for HDR state, HDR toggle, SDR white level, monitor names and resolution/refresh switching is in [[Windows Display Settings Cookbook]].

## Windows colour modes a utility must recognise

| Mode | What the user sees in Settings | DWM composition | How to detect | Your colour options |
|---|---|---|---|---|
| Plain SDR | "Use HDR" off, no ACM | 8-bit | Type 9: supported/enabled bits clear; DXGI `G22_P709` | All backends; gamma fallback allowed |
| SDR + ACM (Windows 11 22H2+, provisioned displays) | "Automatically manage colour for apps" on | FP16 scRGB | Type 9 `enabled` set while the display isn't HDR; type 15 reports the active colour mode (**unverified layout**) | Vendor vibrance (test); no gamma; MHC2 profiles |
| WCG (wide colour gamut, older builds) | Advanced Color on an SDR wide-gamut display | FP16 | Type 9 `wideColorEnforced` bit | As ACM |
| HDR | "Use HDR" on | FP16 scRGB → HDR10 (PQ, BT.2020) | Type 9 enabled + HDR; DXGI `G2084_P2020` | Vendor vibrance (separate value); no gamma; EXTENDED profiles |

Rule of thumb: if Advanced Color is enabled for any reason, treat the display as "no gamma, no classic ICC".

## Windows HDR / Advanced Color

**What changes when HDR is on:**
- The DWM composes in **scRGB, FP16, linear gamma** (the "canonical composition colour space"). It then converts to the HDR10 wire format.
- Windows 11 22H2+ can also run "Advanced Color" on SDR displays that are properly provisioned, with auto colour management (ACM). The display needs a valid MHC ICC profile.
- Microsoft says `SetDeviceGammaRamp` is **undefined in HDR mode**, and display ICC profiles behave differently under Advanced Color. Your vibrance or gamma tricks may misbehave, so detect HDR and warn the user or switch method.

**Detecting it from a desktop (Win32) app:**

| Method | Gives you | Notes |
|---|---|---|
| `DisplayConfigGetDeviceInfo` + `DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO` (9) | Whether advanced colour is supported or enabled per target, bits per channel, colour encoding | No DirectX needed. Pair with `QueryDisplayConfig`. Code: cookbook Recipe 7 |
| `DISPLAYCONFIG_DEVICE_INFO_GET_SDR_WHITE_LEVEL` (11) | SDR reference white for an HDR monitor | Windows 10 1709+ (confirmed on the enum page). Value is in units where 1000 = 80 nits |
| `..._GET_ADVANCED_COLOR_INFO_2`, `..._SET_HDR_STATE`, `..._SET_WCG_STATE` | Newer HDR/WCG state and separate HDR vs WCG toggles | **Values confirmed 2026-11** from the Learn enum listing order: 12 `GET_MONITOR_SPECIALIZATION`, 13 `SET_MONITOR_SPECIALIZATION`, 14 `SET_RESERVED1`, 15 `GET_ADVANCED_COLOR_INFO_2`, 16 `SET_HDR_STATE`, 17 `SET_WCG_STATE`. **Still unverified:** minimum build and struct layouts. Rechecked 2026-11-28: the Learn struct pages for `DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO_2` and `DISPLAYCONFIG_SET_HDR_STATE` return 404, the wingdi header index lists neither, and the windows-rs Display module index didn't show them either. Layouts from the SDK header are in the next subsection |
| `IDXGIOutput6::GetDesc1` → `ColorSpace` | `G2084_P2020` = HDR, `G22_P709` = SDR | Can't distinguish SDR+ACM from plain SDR |
| WinRT `AdvancedColorInfo` | SDR / WCG / HDR kind, plus events | Only usable from UWP/CoreWindow apps, per Microsoft |

**HDR toggle in your app:** `DISPLAYCONFIG_DEVICE_INFO_SET_ADVANCED_COLOR_STATE` (10) or the newer `SET_HDR_STATE` can switch HDR on or off per display. That gives you a "turn HDR on for this game" profile option. Always restore the original state, journal it before the change, and read the state back afterwards (on ACM-capable systems type 10 may toggle Advanced Color rather than HDR specifically; unverified, so test).

### Types 15–17 on Windows 11 24H2+ (layouts unverified)

These layouts are written **from memory of `wingdi.h` in Windows SDK 10.0.26100**, guarded by `NTDDI_WIN11_GE` (24H2). Learn has no page for them (2026-11-28). Open your installed SDK's `wingdi.h`, search for `_DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO_2`, and compare field by field before shipping.

Not run — check before use.
```c
// As remembered from wingdi.h (SDK 10.0.26100) - UNVERIFIED, compare with your SDK.
typedef enum _DISPLAYCONFIG_ADVANCED_COLOR_MODE {
    DISPLAYCONFIG_ADVANCED_COLOR_MODE_SDR,   // 0: plain SDR
    DISPLAYCONFIG_ADVANCED_COLOR_MODE_WCG,   // 1: SDR + Advanced Color (ACM / wide colour)
    DISPLAYCONFIG_ADVANCED_COLOR_MODE_HDR    // 2: HDR
} DISPLAYCONFIG_ADVANCED_COLOR_MODE;

typedef struct _DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO_2 {    // type 15
    DISPLAYCONFIG_DEVICE_INFO_HEADER header;                 // 20 bytes
    union {
        struct {
            UINT32 advancedColorSupported       : 1;  // bit 0
            UINT32 advancedColorActive          : 1;  // bit 1
            UINT32 reserved1                    : 1;  // bit 2
            UINT32 advancedColorLimitedByPolicy : 1;  // bit 3
            UINT32 highDynamicRangeSupported    : 1;  // bit 4
            UINT32 highDynamicRangeUserEnabled  : 1;  // bit 5
            UINT32 wideColorSupported           : 1;  // bit 6
            UINT32 wideColorUserEnabled         : 1;  // bit 7
            UINT32 reserved                     : 24;
        };
        UINT32 value;
    };
    DISPLAYCONFIG_COLOR_ENCODING      colorEncoding;
    UINT32                            bitsPerColorChannel;
    DISPLAYCONFIG_ADVANCED_COLOR_MODE activeColorMode;
} DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO_2;                   // 36 bytes

typedef struct _DISPLAYCONFIG_SET_HDR_STATE {                // type 16
    DISPLAYCONFIG_DEVICE_INFO_HEADER header;
    union { struct { UINT32 enableHdr : 1; UINT32 reserved : 31; }; UINT32 value; };
} DISPLAYCONFIG_SET_HDR_STATE;                               // 24 bytes

typedef struct _DISPLAYCONFIG_SET_WCG_STATE {                // type 17
    DISPLAYCONFIG_DEVICE_INFO_HEADER header;
    union { struct { UINT32 enableWcg : 1; UINT32 reserved : 31; }; UINT32 value; };
} DISPLAYCONFIG_SET_WCG_STATE;                               // 24 bytes
```

C# with a runtime probe, so a wrong guess fails safe (falls back to type 9/10) instead of misreporting:

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public static partial class AdvancedColor2
{
    [StructLayout(LayoutKind.Sequential)] public struct LUID { public uint Low; public int High; }
    [StructLayout(LayoutKind.Sequential)]
    public struct DISPLAYCONFIG_DEVICE_INFO_HEADER { public int type; public uint size; public LUID adapterId; public uint id; }

    [StructLayout(LayoutKind.Sequential)]
    public struct GET_ADVANCED_COLOR_INFO_2
    {
        public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
        public uint value;                    // bitfield union
        public int colorEncoding;
        public uint bitsPerColorChannel;
        public int activeColorMode;           // 0 SDR, 1 WCG, 2 HDR (unverified ordering)
        public bool HdrSupported   => (value & (1u << 4)) != 0;
        public bool HdrUserEnabled => (value & (1u << 5)) != 0;
        public bool WcgSupported   => (value & (1u << 6)) != 0;
        public bool LimitedByPolicy=> (value & (1u << 3)) != 0;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct SET_STATE { public DISPLAYCONFIG_DEVICE_INFO_HEADER header; public uint value; }   // HDR (16) and WCG (17) share this shape

    public const int GET_ADVANCED_COLOR_INFO_2 = 15, SET_HDR_STATE = 16, SET_WCG_STATE = 17;
    private const int ERROR_NOT_SUPPORTED = 50, ERROR_INVALID_PARAMETER = 87;

    [LibraryImport("user32.dll")] private static partial int DisplayConfigGetDeviceInfo(ref GET_ADVANCED_COLOR_INFO_2 p);
    [LibraryImport("user32.dll")] private static partial int DisplayConfigSetDeviceInfo(ref SET_STATE p);

    /// Returns null when the OS doesn't know type 15 (pre-24H2) or rejects our size: caller falls back to type 9.
    public static GET_ADVANCED_COLOR_INFO_2? TryGet(LUID adapter, uint targetId)
    {
        System.Diagnostics.Debug.Assert(Marshal.SizeOf<GET_ADVANCED_COLOR_INFO_2>() == 36);
        var info = new GET_ADVANCED_COLOR_INFO_2
        {
            header = new() { type = GET_ADVANCED_COLOR_INFO_2, size = (uint)Marshal.SizeOf<GET_ADVANCED_COLOR_INFO_2>(), adapterId = adapter, id = targetId }
        };
        int rc = DisplayConfigGetDeviceInfo(ref info);
        if (rc is ERROR_NOT_SUPPORTED or ERROR_INVALID_PARAMETER) return null;   // size mismatch also lands here
        if (rc != 0) return null;
        if (info.activeColorMode is < 0 or > 2 || info.bitsPerColorChannel is 0 or > 16) return null;   // sanity check on a guessed layout
        return info;
    }

    /// HDR on/off without touching WCG/ACM (type 16). Always read back with TryGet afterwards.
    public static bool TrySetHdr(LUID adapter, uint targetId, bool enable)
    {
        var s = new SET_STATE { header = new() { type = SET_HDR_STATE, size = (uint)Marshal.SizeOf<SET_STATE>(), adapterId = adapter, id = targetId }, value = enable ? 1u : 0u };
        return DisplayConfigSetDeviceInfo(ref s) == 0;
    }
}
```

How to use it:
- **Tell HDR from ACM:** `activeColorMode == 2` means HDR; `1` means SDR with Advanced Color (ACM/WCG); `0` means plain SDR. That resolves the "Advanced Color enabled ≠ HDR" pitfall below on 24H2+.
- **"HDR on for this game":** prefer type 16 when `TryGet` works, so you don't flip ACM by accident. Otherwise use type 10 as before.
- **Policy-limited:** if bit 3 is set (for example, battery-saver HDR policy on laptops, **unverified** trigger), show "Windows is limiting HDR on this display" instead of retrying.
- **Validation test:** on a 24H2 machine with one HDR monitor, toggle HDR in Settings and confirm bits 4/5 and `activeColorMode` follow; toggle "Automatically manage colour for apps" on an ACM-capable laptop and confirm `activeColorMode` becomes 1. If either fails, your layout is wrong.

```mermaid
flowchart LR
  G[Game profile wants HDR=on] --> R{Read GET_ADVANCED_COLOR_INFO}
  R -- not supported --> S[Skip, show 'HDR not supported on this monitor']
  R -- already on --> N[No-op]
  R -- off --> J[Journal original=off] --> T[SET_ADVANCED_COLOR_STATE on] --> V{Read back enabled?}
  V -- yes --> OK[Re-apply vibrance profile after ~1 s]
  V -- no --> F[Show 'Windows refused HDR toggle']
  X[Game exits] --> RS[Restore journaled state]
```

**HDR gotchas for utilities:**
- Screenshots and captures of HDR content look washed out unless you capture FP16 and tone-map (see [[Launchers, Capture and Integrations]]).
- SDR white level is user-set (often around 200 nits on desktop HDR monitors, per Microsoft). Read it rather than assume 80.
- A window straddling two displays is reported using the display that contains the window's centre.
- Toggling HDR resets gamma ramps and can reset vendor colour settings; re-apply your profile afterwards.
- Vendor vibrance applied in HDR looks stronger or weaker than in SDR on many setups (observation from community reports; unverified). Store separate HDR and SDR values per profile.

### Other Windows HDR features your users will mention
- **Auto HDR** (Windows 11): the OS up-converts SDR DirectX 11/12 games to HDR. It is a user setting in Settings → Display → HDR and the Xbox Game Bar; there is no public per-game API for a third-party app to toggle it (**unverified** — none found). Don't try registry hacks; link to the setting instead.
- **Windows HDR Calibration app** (Microsoft Store): writes an HDR profile (EXTENDED subtype) for the monitor. Respect it: never overwrite EXTENDED profiles.
- **SDR content brightness slider** in HDR mode changes the **SDR white level** (type 11), not the monitor backlight. A "brightness" feature in HDR should read/explain this rather than send DDC commands blindly.
- **RTX HDR** (NVIDIA App) and AMD/Intel equivalents are driver filters that make SDR games look HDR. They interact with your vibrance level; show a hint when HDR is on.
- **Dolby Vision / HDR10+ / HGIG on TVs**: the TV's own tone mapping. Nothing a Windows app controls.

### DXGI check (C++), useful in a native shim or test tool

Not run — check before use.
```cpp
// Returns true if the output that contains `hmon` is currently composed in HDR10 (PQ / BT.2020).
#include <dxgi1_6.h>
#include <wrl/client.h>
using Microsoft::WRL::ComPtr;

bool IsOutputHdr(HMONITOR hmon) {
    ComPtr<IDXGIFactory6> factory;
    if (FAILED(CreateDXGIFactory2(0, IID_PPV_ARGS(&factory)))) return false;
    ComPtr<IDXGIAdapter1> adapter;
    for (UINT a = 0; factory->EnumAdapters1(a, &adapter) != DXGI_ERROR_NOT_FOUND; ++a) {
        ComPtr<IDXGIOutput> out;
        for (UINT o = 0; adapter->EnumOutputs(o, &out) != DXGI_ERROR_NOT_FOUND; ++o) {
            ComPtr<IDXGIOutput6> out6;
            DXGI_OUTPUT_DESC1 d{};
            if (SUCCEEDED(out.As(&out6)) && SUCCEEDED(out6->GetDesc1(&d)) && d.Monitor == hmon)
                return d.ColorSpace == DXGI_COLOR_SPACE_RGB_FULL_G2084_NONE_P2020;   // HDR10
        }
    }
    return false;
}
// DXGI caches outputs: create a new factory after WM_DISPLAYCHANGE or check IDXGIFactory1::IsCurrent().
```

## Monitor DDC/CI (brightness, contrast, input) via Monitor Configuration API

> Full guide with VCP code table, capabilities parsing and quirks: [[DDC-CI Monitor Control from CSharp]].

**Flow** (`dxva2.dll`, highlevelmonitorconfigurationapi.h):
1. Get an `HMONITOR` via `EnumDisplayMonitors` or `MonitorFromWindow`.
2. `GetNumberOfPhysicalMonitorsFromHMONITOR` → `GetPhysicalMonitorsFromHMONITOR`. One HMONITOR can map to several physical monitors.
3. `GetMonitorCapabilities` checks for flags such as `MC_CAPS_BRIGHTNESS`.
4. `GetMonitorBrightness(min, cur, max)` then `SetMonitorBrightness`. Contrast works the same way.
5. `DestroyPhysicalMonitors` when done.

**Realities:**
- Each call takes **about 40–50 ms**. Run them on a worker thread and debounce slider drags.
- The units are arbitrary per vendor, so show percentages of min to max.
- Microsoft warns that many monitors only partly implement MCCS over I²C, so behaviour can be undefined. Validate per model.
- If a setting gets disabled, calls fail with `ERROR_DISABLED_MONITOR_SETTING`.
- Low-level VCP codes are available via `SetVCPFeature` (for example input source switching), but behaviour is vendor-specific.
- Laptop internal panels usually don't speak DDC/CI. The WMI `WmiMonitorBrightnessMethods` class is the usual route there (unverified for all devices).

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public static class Ddc
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct PHYSICAL_MONITOR { public IntPtr h; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string desc; }

    [DllImport("dxva2.dll", SetLastError = true)] static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr hMon, out uint n);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr hMon, uint n, [Out] PHYSICAL_MONITOR[] a);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool DestroyPhysicalMonitors(uint n, PHYSICAL_MONITOR[] a);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool GetMonitorCapabilities(IntPtr h, out uint caps, out uint colorTemps);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool GetMonitorBrightness(IntPtr h, out uint min, out uint cur, out uint max);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool SetMonitorBrightness(IntPtr h, uint v);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool GetMonitorContrast(IntPtr h, out uint min, out uint cur, out uint max);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool SetMonitorContrast(IntPtr h, uint v);
    // Low-level (lowlevelmonitorconfigurationapi.h)
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool GetVCPFeatureAndVCPFeatureReply(IntPtr h, byte code, IntPtr type, out uint cur, out uint max);
    [DllImport("dxva2.dll", SetLastError = true)] static extern bool SetVCPFeature(IntPtr h, byte code, uint value);

    public const uint MC_CAPS_BRIGHTNESS = 0x2, MC_CAPS_CONTRAST = 0x4;
    public const byte VCP_BRIGHTNESS = 0x10, VCP_CONTRAST = 0x12, VCP_INPUT_SOURCE = 0x60;

    /// Runs `action` for each physical monitor behind an HMONITOR and always frees the handles.
    public static void ForEachPhysical(IntPtr hMon, Action<PHYSICAL_MONITOR> action)
    {
        if (!GetNumberOfPhysicalMonitorsFromHMONITOR(hMon, out var n) || n == 0) return;
        var mons = new PHYSICAL_MONITOR[n];
        if (!GetPhysicalMonitorsFromHMONITOR(hMon, n, mons)) return;
        try { foreach (var m in mons) action(m); }
        finally { DestroyPhysicalMonitors(n, mons); }
    }

    public static bool TrySetBrightnessPercent(IntPtr hMon, int pct)
    {
        bool any = false;
        ForEachPhysical(hMon, m =>
        {
            if (!GetMonitorCapabilities(m.h, out var caps, out _) || (caps & MC_CAPS_BRIGHTNESS) == 0) return;
            if (!GetMonitorBrightness(m.h, out var lo, out var cur, out var hi) || hi <= lo) return;
            uint target = (uint)(lo + (hi - lo) * Math.Clamp(pct, 0, 100) / 100);
            if (target == cur) { any = true; return; }                       // idempotent: save a 50 ms call
            any |= SetMonitorBrightness(m.h, target);
        });
        return any;
    }

    /// Input switching (VCP 0x60). Values are vendor-specific (commonly 0x0F DP1, 0x11 HDMI1, 0x12 HDMI2) - beta feature.
    public static bool TrySetInput(IntPtr hMon, uint inputCode)
    {
        bool ok = false;
        ForEachPhysical(hMon, m => ok |= SetVCPFeature(m.h, VCP_INPUT_SOURCE, inputCode));
        return ok;
    }
}
```

**Debounced slider pattern** (DDC/CI is ~50 ms per call):

Not run — check before use.
```csharp
private readonly System.Threading.Channels.Channel<int> _brightness =
    System.Threading.Channels.Channel.CreateBounded<int>(new System.Threading.Channels.BoundedChannelOptions(1)
    { FullMode = System.Threading.Channels.BoundedChannelFullMode.DropOldest });

// UI: slider.ValueChanged += (_, _) => _brightness.Writer.TryWrite(slider.Value);
// Worker (start once):
async Task BrightnessWorker(IntPtr hMon, CancellationToken ct)
{
    await foreach (var pct in _brightness.Reader.ReadAllAsync(ct))
    {
        Ddc.TrySetBrightnessPercent(hMon, pct);   // only the latest value is ever sent
        await Task.Delay(60, ct);
    }
}
```

**Laptop panel brightness via WMI (untested sketch; admin requirement unverified):**

Not run — check before use.
```csharp
using System.Management;
static void SetLaptopBrightness(byte pct)
{
    using var cls = new ManagementClass(@"root\WMI", "WmiMonitorBrightnessMethods", null);
    foreach (ManagementObject o in cls.GetInstances())
        using (o) o.InvokeMethod("WmiSetBrightness", new object[] { (uint)1, pct });   // timeout 1 s, brightness 0-100
}
```

## Multi-monitor handling checklist
- **Identify displays stably.** `\\.\DISPLAYn` can renumber after a reboot or replug. Store the monitor's EDID-based target name too: `DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME` gives the friendly name and device path (cookbook Recipe 5). Persist `monitorDevicePath` + EDID vendor/product; resolve the GDI name at apply time.
- **Apply to the game's monitor only** as an option. vibranceGUI has "affect primary monitor only" logic, and it compares the game's `Screen.DeviceName` with the current foreground screen before reverting.
- **Re-apply on topology change.** Handle `WM_DISPLAYCHANGE`, resume from sleep and HDR toggles. Gamma ramps are explicitly reset by these events.
- **Mixed vendors** (for example an NVIDIA dGPU plus an Intel iGPU driving different monitors): pick the backend per display adapter, not per machine. Get the adapter from `DISPLAYCONFIG_DEVICE_INFO_GET_ADAPTER_NAME` or DXGI. Router design: [[GPU Vendor Wrapper Design]].
- **Per-monitor DPI** for your own UI, and don't place overlays across monitor boundaries.
- **Identical twin monitors:** same EDID IDs, different `monitorDevicePath` (it includes the connector instance). Never match on EDID alone when a path match exists.
- **Clone/duplicate mode:** one source, two targets; colour changes may apply to both. Show the targets grouped.

## Edge cases and failure modes

| Case | Symptom | Handling |
|---|---|---|
| Monitor in standby | DDC/CI calls fail or time out | Retry after wake; don't show an error for a sleeping monitor |
| KVM switch / dock | Monitor disappears and reappears with a new path | Match by EDID fallback; keep journal entries dirty until seen again |
| HDR toggled by the user mid-game | Vibrance looks different, gamma ramp gone | DisplayWatcher re-reads HDR state and re-applies the HDR variant |
| TV over HDMI | DDC/CI absent; HDR toggles slow (2–5 s) | Mark DDC unsupported; extend post-toggle delay |
| USB-C/DisplayLink adapters | Vendor GPU APIs don't see the display | Router falls to gamma or unsupported |
| Monitor "OSD lock" | `ERROR_DISABLED_MONITOR_SETTING` | Tell the user to unlock the OSD |

## Decision guide

| Situation | Do this |
|---|---|
| Profile asks for vibrance, display in HDR | Apply the profile's **HDR** vibrance value via the vendor API; if none saved, use the SDR value × 0.7 as a starting suggestion (a rough heuristic, unverified) and show a hint |
| Profile asks for gamma boost, display in HDR or ACM | Skip; status "Shadow boost unavailable in HDR" |
| Profile asks HDR on, monitor reports not supported | Skip with reason; don't retry |
| User toggles HDR mid-game | DisplayWatcher re-reads state ~1 s later, picks the matching value set |
| Same profile used on a laptop panel + external monitor | Scope "game's monitor" by default; route each display to its own backend |
| Two identical monitors | Match `monitorDevicePath` first, EDID only as fallback; ask the user once if ambiguous |
| Display disappears while a profile is active | Keep the journal entry dirty; restore when it returns |

## Quick reference

| Item | Value / API |
|---|---|
| HDR info | `DisplayConfigGetDeviceInfo`, type 9 `GET_ADVANCED_COLOR_INFO`; bits: 0 supported, 1 enabled, 2 wideColorEnforced, 3 forceDisabled |
| HDR toggle | `DisplayConfigSetDeviceInfo`, type 10 `SET_ADVANCED_COLOR_STATE` (value bit0 = enable) |
| SDR white level | type 11; `nits = value / 1000 × 80` |
| Newer types (24H2+) | 15 `GET_ADVANCED_COLOR_INFO_2` (36 bytes; `activeColorMode` 0 SDR / 1 WCG / 2 HDR), 16 `SET_HDR_STATE` and 17 `SET_WCG_STATE` (24 bytes, bit0 = enable); layouts **unverified**, probe and fall back |
| Monitor name / identity | type 2 `GET_TARGET_NAME` → `monitorFriendlyDeviceName`, `monitorDevicePath`, `edidManufactureId`, `edidProductCodeId` |
| Adapter path (vendor) | type 4 `GET_ADAPTER_NAME` → `adapterDevicePath` contains `VEN_10DE` (NVIDIA), `VEN_1002` (AMD), `VEN_8086` (Intel) |
| DXGI HDR colour space | `DXGI_COLOR_SPACE_RGB_FULL_G2084_NONE_P2020` |
| Display change signal | `WM_DISPLAYCHANGE` (0x007E) / `SystemEvents.DisplaySettingsChanged` |
| DDC/CI | `dxva2.dll`: `GetMonitorBrightness`, `SetVCPFeature`; ~40–50 ms per call |

## Worked example

**Goal:** add "Turn HDR on for this game" to a per-game profile tray utility. When Forza Horizon (an HDR-capable game) starts, the HDR TV switches to HDR; any colour setting in the profile uses its HDR value; when the game exits, HDR goes back to what it was. The SDR monitor next to it is never touched. Two hard rules: HDR toggles only on **game start/exit** (never on alt-tab), and the app must ignore the display-change storm it causes.

**Step 1 — extend the profile.** Per display: `HdrMode { Leave, On, Off }` plus, if the profile has a colour module, `SdrVibrance` and `HdrVibrance` (nullable). Default `Leave`. Model details in [[Per-Game Profile Data Model and UI]].

**Step 2 — read state with the best available type.** Try type 15 (24H2+, layout unverified, probed); fall back to type 9 (`GET_ADVANCED_COLOR_INFO`), where "enabled and not wideColorEnforced" is the closest you get to "HDR on".

**Step 3 — toggle, suppress, wait, re-read, re-apply.**

Not run — check before use.
```csharp
public enum HdrMode { Leave, On, Off }

public sealed class HdrSessionController
{
    private readonly IStateJournal _journal;
    private readonly IAdvancedColorReader _reader;        // wraps type 15 probe + type 9 fallback
    private readonly IAdvancedColorWriter _writer;        // type 16 if probe works, else type 10
    private readonly DisplayEventGate _gate;              // swallows WM_DISPLAYCHANGE caused by us
    private readonly Action<DisplayTarget> _reapplyColour; // runs the profile's colour pass (if any) for one display

    public HdrSessionController(IStateJournal j, IAdvancedColorReader r, IAdvancedColorWriter w,
                                DisplayEventGate gate, Action<DisplayTarget> reapply)
        => (_journal, _reader, _writer, _gate, _reapplyColour) = (j, r, w, gate, reapply);

    /// Game process STARTED (not merely focused).
    public async Task OnGameStartAsync(DisplayTarget d, HdrMode wanted)
    {
        if (wanted == HdrMode.Leave) return;
        var state = _reader.Read(d);
        if (!state.HdrSupported) { Status.Set(d, "HDR not supported on this display"); return; }
        if (state.LimitedByPolicy) { Status.Set(d, "Windows is limiting HDR on this display"); return; }

        bool want = wanted == HdrMode.On;
        if (state.HdrOn == want) return;                                   // already right: no black screen

        string key = $"hdr:{d.DevicePath}";
        if (!_journal.Contains(key)) _journal.RecordAndFlush(key, state.HdrOn);   // original BEFORE the toggle

        using (_gate.Suppress(TimeSpan.FromSeconds(2)))                     // our own display events are ignored
        {
            if (!_writer.SetHdr(d, want)) { Status.Set(d, "Windows refused the HDR change"); return; }
            await Task.Delay(d.IsTv ? 3000 : 1200);                         // TVs resync slower (2–5 s)
        }

        var after = _reader.Read(d);
        if (after.HdrOn != want) { Status.Set(d, "HDR change didn't stick"); return; }
        _reapplyColour(d);                                                  // toggling HDR resets vendor colour and gamma
    }

    /// Game process EXITED, app quitting, or journal found dirty at launch.
    public async Task RestoreAsync(DisplayTarget d)
    {
        string key = $"hdr:{d.DevicePath}";
        if (!_journal.TryGet<bool>(key, out var original)) return;
        using (_gate.Suppress(TimeSpan.FromSeconds(2)))
        {
            _writer.SetHdr(d, original);
            await Task.Delay(d.IsTv ? 3000 : 1200);
        }
        if (_reader.Read(d).HdrOn == original) _journal.Remove(key);       // keep dirty if it didn't work
        _reapplyColour(d);
    }
}

/// Counts down a suppression window; DisplayWatcher checks IsSuppressed before re-applying profiles.
public sealed class DisplayEventGate
{
    private long _untilTicks;
    public bool IsSuppressed => Environment.TickCount64 < Interlocked.Read(ref _untilTicks);
    public IDisposable Suppress(TimeSpan t)
    {
        Interlocked.Exchange(ref _untilTicks, Environment.TickCount64 + (long)t.TotalMilliseconds);
        return new Release(this, t);
    }
    private sealed class Release(DisplayEventGate g, TimeSpan t) : IDisposable
    {
        // Extend the window from the moment the toggle finished, so late events are still ignored.
        public void Dispose() => Interlocked.Exchange(ref g._untilTicks, Environment.TickCount64 + (long)t.TotalMilliseconds);
    }
}
```

**Step 4 — pick the value set.** After every HDR state read, the colour pass picks `HdrVibrance` when `activeColorMode == 2` (or DXGI `G2084_P2020` on pre-24H2), otherwise `SdrVibrance`. If HDR is on and `HdrVibrance` is null, change nothing and show "Add an HDR value" — never reuse the SDR value silently.

**Step 5 — crash path.** The HDR journal entry lives in the same journal as every other module's changes, so the watchdog and restore-on-launch both put HDR back. Test by killing the app while the game runs.

**Step 6 — manual test.** TV + SDR monitor; start the game → TV goes HDR once (one black flash), SDR monitor unchanged; alt-tab ten times → no further flashes; quit the game → TV back to SDR; repeat with the app killed mid-game.

## Pitfalls
- **Treating "Advanced Color enabled" as "HDR".** With ACM on, an SDR monitor reports Advanced Color enabled. Fix: use type 15 `activeColorMode` on 24H2+ (or DXGI colour space on older builds) to tell HDR from ACM, and test both.
- **Trusting a guessed struct layout.** A wrong size returns `ERROR_INVALID_PARAMETER`, and a wrong field order returns plausible garbage. Fix: assert the size, sanity-check `activeColorMode` and `bitsPerColorChannel`, and fall back to type 9/10.
- **Toggling HDR on alt-tab.** One second of black each time. Fix: HDR changes only on game start/exit.
- **Reacting to your own display change.** Toggling HDR fires `WM_DISPLAYCHANGE`, which re-applies profiles, which toggles again. Fix: suppress your own events for ~1–2 s.
- **Assuming 80-nit SDR white.** Users set 200+ nits. Fix: read type 11.
- **Matching monitors on EDID only.** Twin monitors share EDID. Fix: device path first.
- **Caching DXGI outputs forever.** Stale after hot-plug. Fix: recreate the factory on display change.
- **Sending DDC/CI from the UI thread.** Freezes the tray menu for 50 ms per call. Fix: worker + latest-value channel.

## Testing
- One HDR monitor and one SDR monitor side by side: toggle HDR on one, verify the other's profile is untouched.
- An ACM-capable laptop or monitor (Windows 11 22H2+): toggle "Automatically manage colour for apps" and confirm the app switches to "no gamma" mode.
- Unplug/replug the cable of the game monitor while a profile is active.
- Sleep/resume with a DDC brightness change pending.
- Test a dock with two identical monitors (the twin case).

## Performance notes
- Cache `QueryDisplayConfig` results; refresh only on display events.
- DDC/CI: one call per slider *settle*, not per pixel of drag (channel pattern above).
- HDR toggles take about a second of black screen: only at game start/exit.

## Key takeaways
- Detect HDR per display before touching gamma or ICC. Gamma ramps are undefined in HDR.
- `DisplayConfig*` gives desktop apps HDR state, SDR white level and an HDR toggle without DirectX.
- DDC/CI is slow and inconsistent between monitors, so build in debouncing, per-model quirks and a "test it" button.
- Key profiles by stable monitor identity, not by display index.

## Feature ideas to reuse
- "Auto-HDR on for these games" profiles, using the DisplayConfig set-HDR state, with automatic revert.
- A hardware brightness slider per monitor in the tray flyout, similar to Twinkle Tray (not verified in this research).
- A "Night mode for real": dim the monitor backlight via DDC/CI instead of a gamma tint.
- An input-source switch hotkey (VCP 0x60) for console/PC setups. Mark it beta, since it varies by vendor.
- An HDR state indicator plus a "your vibrance tweak may look different in HDR" hint.
- Separate SDR and HDR vibrance values per profile, chosen automatically.

## FAQ

**Can toggling HDR from a utility trigger anti-cheat?** It's a Windows display-configuration call (`DisplayConfigSetDeviceInfo`) with no access to the game. Do it before the game's window appears or after it exits, because a mode change under a running game can crash or minimise some titles ([[Anti-Cheat Compatibility Checklist]]).

**Why does my vibrance look stronger (or weaker) in HDR?** HDR composition is linear scRGB with PQ output, so the same driver saturation step lands differently. That's why profiles store separate SDR and HDR values.

**Is there an API to turn on Auto HDR per game?** None public was found. Link users to Settings → Display → HDR instead of writing registry keys.

**How do I tell HDR from ACM on an SDR laptop?** On 24H2+ use type 15's `activeColorMode` (probed, layout unverified); earlier, compare DXGI `ColorSpace` (`G2084_P2020` only in HDR). Type 9's "enabled" bit alone can't tell them apart.

**Which monitor does a game "belong" to?** The display containing the centre of the game window's rectangle (`MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST)`), resolved to a device path. Re-check on `EVENT_SYSTEM_MOVESIZEEND` if the user drags the game.

**Why does the brightness slider do nothing in HDR?** In HDR, Windows' "SDR content brightness" is the SDR white level (type 11), and many monitors lock DDC brightness. Explain this in the UI ([[DDC-CI Monitor Control from CSharp]]).

**What about two identical monitors?** Identity is `monitorDevicePath` first (includes the connector instance), EDID IDs second. Ask the user once if both are ambiguous after a dock change.

**Can I sell "auto HDR switching" as a Pro feature?** Yes; it's a common request because Windows doesn't switch HDR per game. Keep restore and crash safety in the free tier ([[Blueprint - Build a Display Colour Utility]]).

## Unverified / changes fast
- Wait times after an HDR toggle (1.2 s monitor, 3 s TV) in the worked example are starting values, not measurements.
- Struct layouts for types 15–17 (`GET_ADVANCED_COLOR_INFO_2`, `SET_HDR_STATE`, `SET_WCG_STATE`) and the `DISPLAYCONFIG_ADVANCED_COLOR_MODE` values: written from memory of SDK 10.0.26100 `wingdi.h`. Learn has no struct pages (rechecked 2026-11-28). Minimum build assumed to be Windows 11 24H2 (26100).
- What sets `advancedColorLimitedByPolicy` (battery or power policy suspected).
- Whether type 10 toggles HDR or ACM/WCG on ACM-capable systems (read back after setting).
- No public Auto HDR toggle API (none found).
- Vendor vibrance strength in HDR vs SDR (community observation).
- WMI laptop brightness admin requirement.
- 24H2+ ACM behaviour changes between cumulative updates (forum reports).

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — Twinkle Tray (per-monitor DDC/CI brightness, monitor identity across replugs), PowerToys (multi-monitor-aware utilities).
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Magpie and gamescope (HDR-aware presentation), vibranceGUI's "primary monitor only" logic (no licence: study only).
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `QueryDisplayConfig`, `DisplayConfigGetDeviceInfo` marshalling.
- [[Template - WPF Tray Utility]] — where the display watcher and event gate live.
- Microsoft Learn, using DirectX with Advanced Color / HDR: https://learn.microsoft.com/en-us/windows/win32/direct3darticles/high-dynamic-range
- Microsoft Learn, `DISPLAYCONFIG_DEVICE_INFO_TYPE`: https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ne-wingdi-displayconfig_device_info_type
- DirectX blog, Auto Color Management: https://devblogs.microsoft.com/directx/auto-color-management

## Sources
Rechecked 2026-11-28:
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ns-wingdi-displayconfig_get_advanced_color_info_2 and https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ns-wingdi-displayconfig_set_hdr_state — both 404
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ — header index lists no `_2`, `SET_HDR_STATE`, `SET_WCG_STATE` or `ADVANCED_COLOR_MODE` pages; only `DISPLAYCONFIG_DEVICE_INFO_TYPE` among the enums
- https://microsoft.github.io/windows-docs-rs/doc/windows/Win32/Devices/Display/index.html — visible part lists only `DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO` and `SET_ADVANCED_COLOR_STATE` (page truncated, so not conclusive)

Checked 2026-11:
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ne-wingdi-displayconfig_device_info_type — enum order including 12–17 (page updated 2025-05)
- https://learn.microsoft.com/windows/win32/wcs/advanced-color-icc-profiles — STANDARD/EXTENDED subtypes, ACM
- https://devblogs.microsoft.com/directx/auto-color-management — ACM introduction
- https://learn.microsoft.com/en-us/windows/win32/monitor/using-the-low-level-monitor-configuration-functions — DDC/CI low-level flow
Earlier research (2026-11, first pass):
- https://learn.microsoft.com/en-us/windows/win32/direct3darticles/high-dynamic-range
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ne-wingdi-displayconfig_device_info_type
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-querydisplayconfig
- https://learn.microsoft.com/en-us/windows/win32/monitor/using-the-high-level-monitor-configuration-functions
- https://learn.microsoft.com/en-us/windows/win32/api/highlevelmonitorconfigurationapi/nf-highlevelmonitorconfigurationapi-setmonitorbrightness
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/nf-wingdi-setdevicegammaramp
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs

## Related
- [[Windows Display Settings Cookbook]] — structs and recipes (identity, HDR toggle, SDR white)
- [[Display Colour and Vibrance APIs]] — what each colour API does in HDR
- [[DDC-CI Monitor Control from CSharp]] — monitor brightness/contrast/input
- [[GPU Vendor Wrapper Design]] — per-adapter backend routing
- [[Launchers, Capture and Integrations]] — HDR-correct capture (FP16)
- [[Per-Game Profile Data Model and UI]] — `DisplayRef` and separate HDR values
