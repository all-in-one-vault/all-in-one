---
created: 2026-11-28
updated: 2026-12-01
tags: [app-building, gaming-utility, intel, igcl, display-apis]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Saturation, hue and colour control on Intel Arc and Intel integrated graphics (including most laptop panels) through the Intel Graphics Control Library: init and enumeration, the pixel-transformation pipeline blocks, 3x3 saturation/hue matrices, restore-default, a C++ shim with flat exports and the C# side, plus the non-colour IGCL areas a gaming tool needs (per-app 3D features such as frame limit and low latency, x64 telemetry)."
use-when: ["adding vibrance or saturation for Intel Arc or Intel iGPU displays", "supporting laptop panels driven by the integrated GPU", "writing an IGCL C++ shim callable from C#", "building saturation or hue-rotation matrices for a 3x3 colour block"]
stack: [cpp, csharp, igcl, intel-arc]
level: advanced
verified: 2026-11-28
---

# Intel Arc Colour Control with IGCL

> [!summary] TL;DR
> - **IGCL** (Intel Graphics Control Library, GitHub `intel/drivers.gpu.control-library`, headers/wrapper/samples "version 1.0") talks to the runtime (`ControlLib.dll`) shipped inside the Intel driver. Performance/telemetry APIs are **64-bit only**.
> - Saturation/hue = **pixel transformation** on the display's **3×3 matrix block** (`CTL_PIXTX_BLOCK_TYPE_3X3_MATRIX`) with `ctlPixelTransformationSetConfig` and operation `CTL_PIXTX_CONFIG_OPERTAION_TYPE_SET_CUSTOM` (Intel's spelling). Undo with `..._RESTORE_DEFAULT`.
> - Intel's own sample clamps saturation to **0.75–1.25** and hue to 0–359; per-hue ("partial") saturation uses the **3D LUT** block.
> - No reliable read-back of what you wrote (no 3D LUT read-back; shared 3×3 block) — **your journal is the source of truth**.
> - This is the laptop-panel answer vibranceGUI never had: on most hybrid laptops the internal panel is on the Intel iGPU.

## Use this note when
- A display's adapter path contains `VEN_8086` and the user wants vibrance.
- You're writing `IgclBackend` for [[GPU Vendor Wrapper Design]].

Read instead: [[Display Colour and Vibrance APIs]] for all vendors side by side.

## IGCL facts (checked 2026-11)
- Repo contents: header (`igcl_api.h`), a wrapper (`cApiWrapper.cpp`, which loads `ControlLib.dll` dynamically), and samples (including `Samples/Color_Samples/Color_Sample_App.cpp`).
- The README says IGCL lets apps control and tweak display, media and 3D capabilities; the **Performance and Telemetry** APIs (engine, fan, frequency, memory, overclock, PCI, power, temperature) are limited to 64-bit applications because of a Level Zero limitation.
- It replaced Intel's OEM-only CUISDK. The runtime ships with the graphics driver, so there's nothing to redistribute except your shim (check the licence file for redistributing the wrapper source).
- Intel's consumer control app has changed name over time (Intel Graphics Command Center → Arc Control → "Intel Graphics Software", **unverified** for the latest name and date). Its colour settings write the same hardware blocks you do, so expect "overwritten by Intel's app" cases.

## The display pixel pipeline (as IGCL models it)

| Block type | Typical position | What it does | Use for |
|---|---|---|---|
| `CTL_PIXTX_BLOCK_TYPE_1D_LUT` (degamma) | First | Linearises input | Leave alone |
| `CTL_PIXTX_BLOCK_TYPE_3X3_MATRIX` | Middle | Colour space conversion matrix | **Saturation, hue, contrast CSC** |
| `CTL_PIXTX_BLOCK_TYPE_3D_LUT` | Middle (if present) | Arbitrary colour mapping | Per-hue saturation (premium feature) |
| `CTL_PIXTX_BLOCK_TYPE_1D_LUT` (regamma) | Last | Output gamma | Gamma (overlaps OS gamma/calibration) |

The real list and order come from the capability query; don't assume. (Block names from the sample; position column is a reading of typical display pipelines, **unverified** per generation.)

## Maths: saturation and hue matrices

Saturation (BT.709 luma weights; `s = 1` identity):

```text
k = 1 - s,  (r, g, b) = (0.2126, 0.7152, 0.0722)
| k*r + s   k*g       k*b     |
| k*r       k*g + s   k*b     |
| k*r       k*g       k*b + s |
```

Hue rotation by angle θ around the grey axis (standard YIQ-free form, applied in linear light):

```text
c = cos θ, s = sin θ, w = 1/3, q = sqrt(1/3)
| c + (1-c)w        (1-c)w - q*s      (1-c)w + q*s |
| (1-c)w + q*s      c + (1-c)w        (1-c)w - q*s |
| (1-c)w - q*s      (1-c)w + q*s      c + (1-c)w   |
```

Combine as `M = Hue × Saturation` and write once — the block holds a single matrix, so a second write (e.g. a contrast CSC) replaces the first. Whether the 3×3 block sits after degamma (linear) or on gamma-encoded values changes how strong a given `s` looks; test visually and map your 0–100 % slider to `s = 1.00…1.25`.

## Code: C++ shim (flat C exports)

Field and struct names follow `Color_Sample_App.cpp` as summarised in this vault's first research pass; **check every name against `igcl_api.h`** before building.

Not run — check before use.
```cpp
// IgclShim.cpp - x64 DLL. Add igcl_api.h and cApiWrapper.cpp from intel/drivers.gpu.control-library.
#include "igcl_api.h"
#include <vector>
#include <mutex>
#include <cstring>

static ctl_api_handle_t g_api = nullptr;
static std::vector<ctl_display_output_handle_t> g_displays;   // active + attached only
static std::mutex g_lock;

#define SHIM extern "C" __declspec(dllexport) int __cdecl

static void SaturationMatrix(double s, float m[3][3]) {
    const double r = 0.2126, g = 0.7152, b = 0.0722, k = 1.0 - s;
    m[0][0] = (float)(k*r + s); m[0][1] = (float)(k*g);     m[0][2] = (float)(k*b);
    m[1][0] = (float)(k*r);     m[1][1] = (float)(k*g + s); m[1][2] = (float)(k*b);
    m[2][0] = (float)(k*r);     m[2][1] = (float)(k*g);     m[2][2] = (float)(k*b + s);
}

SHIM igclshim_init() {
    std::lock_guard<std::mutex> l(g_lock);
    try {
        ctl_init_args_t args{}; args.Size = sizeof(args); args.AppVersion = CTL_MAKE_VERSION(CTL_IMPL_MAJOR_VERSION, CTL_IMPL_MINOR_VERSION);
        ctl_result_t r = ctlInit(&args, &g_api);
        if (r != CTL_RESULT_SUCCESS) return (int)r;

        uint32_t nDev = 0; ctlEnumerateDevices(g_api, &nDev, nullptr);            // count
        std::vector<ctl_device_adapter_handle_t> devs(nDev);
        ctlEnumerateDevices(g_api, &nDev, devs.data());                            // handles
        g_displays.clear();
        for (auto d : devs) {
            uint32_t nOut = 0; ctlEnumerateDisplayOutputs(d, &nOut, nullptr);
            std::vector<ctl_display_output_handle_t> outs(nOut);
            ctlEnumerateDisplayOutputs(d, &nOut, outs.data());
            for (auto o : outs) {
                ctl_display_properties_t p{}; p.Size = sizeof(p);
                if (ctlGetDisplayProperties(o, &p) != CTL_RESULT_SUCCESS) continue;
                bool active   = (p.DisplayConfigFlags & CTL_DISPLAY_CONFIG_FLAG_DISPLAY_ACTIVE) != 0;
                bool attached = (p.DisplayConfigFlags & CTL_DISPLAY_CONFIG_FLAG_DISPLAY_ATTACHED) != 0;
                if (active && attached) g_displays.push_back(o);
            }
        }
        return 0;
    } catch (...) { return -1; }                                                   // never let C++ exceptions cross the ABI
}

SHIM igclshim_display_count(int* count) { std::lock_guard<std::mutex> l(g_lock); *count = (int)g_displays.size(); return 0; }

// Finds the 3x3 matrix block id via the capability query (two calls: count, then blocks).
static ctl_result_t Find3x3(ctl_display_output_handle_t disp, uint32_t* blockId) {
    ctl_pixtx_pipe_get_config_t q{}; q.Size = sizeof(q);
    q.QueryType = CTL_PIXTX_CONFIG_QUERY_TYPE_CAPABILITY;
    ctl_result_t r = ctlPixelTransformationGetConfig(disp, &q);                   // fills NumBlocks
    if (r != CTL_RESULT_SUCCESS) return r;
    std::vector<ctl_pixtx_block_config_t> blocks(q.NumBlocks);
    q.pBlockConfigs = blocks.data();
    if ((r = ctlPixelTransformationGetConfig(disp, &q)) != CTL_RESULT_SUCCESS) return r;
    for (auto& b : blocks)
        if (b.BlockType == CTL_PIXTX_BLOCK_TYPE_3X3_MATRIX) { *blockId = b.BlockId; return CTL_RESULT_SUCCESS; }
    return CTL_RESULT_ERROR_UNSUPPORTED_FEATURE;
}

// percent: 100 = identity; clamped to 75..125 like Intel's sample.
SHIM igclshim_set_saturation(int index, int percent) {
    std::lock_guard<std::mutex> l(g_lock);
    try {
        if (index < 0 || index >= (int)g_displays.size()) return (int)CTL_RESULT_ERROR_INVALID_ARGUMENT;
        auto disp = g_displays[index];
        uint32_t id = 0; ctl_result_t r = Find3x3(disp, &id);
        if (r != CTL_RESULT_SUCCESS) return (int)r;

        double s = (percent < 75 ? 75 : percent > 125 ? 125 : percent) / 100.0;
        ctl_pixtx_block_config_t block{}; block.Size = sizeof(block);
        block.BlockId = id; block.BlockType = CTL_PIXTX_BLOCK_TYPE_3X3_MATRIX;
        SaturationMatrix(s, block.Config.MatrixConfig.Matrix);                    // check field path in igcl_api.h
        // Pre/post offsets stay zero.

        ctl_pixtx_pipe_set_config_t set{}; set.Size = sizeof(set);
        set.OpertaionType = CTL_PIXTX_CONFIG_OPERTAION_TYPE_SET_CUSTOM;          // sic
        set.NumBlocks = 1; set.pBlockConfigs = &block;
        return (int)ctlPixelTransformationSetConfig(disp, &set);
    } catch (...) { return -1; }
}

SHIM igclshim_restore_default(int index) {
    std::lock_guard<std::mutex> l(g_lock);
    try {
        if (index < 0 || index >= (int)g_displays.size()) return (int)CTL_RESULT_ERROR_INVALID_ARGUMENT;
        ctl_pixtx_pipe_set_config_t set{}; set.Size = sizeof(set);
        set.OpertaionType = CTL_PIXTX_CONFIG_OPERTAION_TYPE_RESTORE_DEFAULT;
        return (int)ctlPixelTransformationSetConfig(g_displays[index], &set);
    } catch (...) { return -1; }
}

SHIM igclshim_shutdown() {
    std::lock_guard<std::mutex> l(g_lock);
    g_displays.clear();
    if (g_api) { ctlClose(g_api); g_api = nullptr; }
    return 0;
}
```

## Code: C# backend side

Not run — check before use.
```csharp
public sealed class IgclBackend : IColorBackend
{
    public string Name => "Intel IGCL (experimental)";
    private readonly NativeWorker _worker = new("igcl");
    private bool _ready;
    private readonly Dictionary<string, int> _indexByDevicePath = new();   // filled by matching (see below)

    public bool TryAttach(DisplayIdentity d, out string reason)
    {
        if (!_ready)
        {
            int r;
            try
            {
                var t = _worker.Run(() => IgclShim.igclshim_init());
                r = t.Wait(2000) ? t.Result : -2;                                 // -2 = timed out
            }
            catch (AggregateException e) when (e.InnerException is DllNotFoundException) { reason = "IgclShim.dll missing"; return false; }
            if (r != 0) { reason = "Intel driver control library unavailable"; return false; }
            _ready = true;
        }
        if (!_indexByDevicePath.ContainsKey(d.DevicePath)) { reason = "Display not driven by Intel graphics"; return false; }
        reason = "ok"; return true;
    }

    public ColorCaps GetCaps(DisplayIdentity d) =>
        new(new Dictionary<ColorFeature, IntRange> { [ColorFeature.Saturation] = new IntRange(75, 125, 100) },
            Name, "Intel experimental: read-back not supported");

    public ColorState Read(DisplayIdentity d) => new(Saturation: StateJournal.OriginalSaturation(d.DevicePath) ?? 100);

    public void Write(DisplayIdentity d, ColorState s)
    {
        if (s.Saturation is not { } v) return;
        int idx = _indexByDevicePath[d.DevicePath];
        int rc = v == 100 ? _worker.Run(() => IgclShim.igclshim_restore_default(idx)).Result
                          : _worker.Run(() => IgclShim.igclshim_set_saturation(idx, v)).Result;
        if (rc != 0) throw new InvalidOperationException($"IGCL set failed: {rc}");
    }

    public void Dispose() { if (_ready) _worker.Run(() => IgclShim.igclshim_shutdown()).Wait(1000); _worker.Dispose(); }
}
```

**Matching IGCL outputs to Windows displays:** IGCL's display properties include target/OS identifiers (field names **unverified**; look for an OS display ID or `Os_display_encoder_handle` in `ctl_display_properties_t`). If you can't map directly, match by order among displays whose CCD adapter path contains `VEN_8086`, and confirm with the user on multi-monitor Intel setups. Note: with IGCL the "default" is restore-default rather than a read value, so the journal records `100` (identity) as the original unless Intel's app had already changed it.

## Mapping IGCL outputs to Windows displays (the robust way)

Matching "by order" breaks as soon as a laptop has an Intel internal panel plus an Intel-driven USB-C monitor. A sturdier route, **unverified** field names, check in `igcl_api.h`:

1. **Adapter.** `ctlGetDeviceProperties(hDevice, &ctl_device_adapter_properties_t)`. Intel's samples allocate `pDeviceID` as a buffer of `sizeof(LUID)` and set `device_id_size = sizeof(LUID)` before the call; on Windows the returned bytes are the adapter **LUID**. CCD's `DISPLAYCONFIG_PATH_TARGET_INFO.adapterId` is the same LUID (`LowPart`, `HighPart`). Also check `pci_vendor_id == 0x8086` for sanity.
2. **Output.** `ctl_display_properties_t` carries an OS-side encoder/target identifier (remembered as `Os_display_encoder_handle.WindowsDisplayEncoderID`). Compare it with CCD's `targetInfo.id` for paths on the matching LUID.
3. **Fallback.** If either field is missing on a driver, match by order among CCD paths on that LUID, and show the user a "Is this the right screen?" flash (briefly set 125 % on the candidate and ask).
4. **Re-map on change.** Re-run init + matching on `WM_DISPLAYCHANGE`, resume from sleep, dock/undock and driver updates; IGCL handles are not stable across those.

The shim should export the identifiers so C# does the matching (keep logic in C#, where it's testable):

Not run — check before use.
```cpp
// Added to IgclShim.cpp. Writes adapter LUID parts and the OS target id for output `index`.
SHIM igclshim_display_ids(int index, uint32_t* luidLow, int32_t* luidHigh, uint32_t* osTargetId) {
    std::lock_guard<std::mutex> l(g_lock);
    try {
        if (index < 0 || index >= (int)g_displays.size()) return (int)CTL_RESULT_ERROR_INVALID_ARGUMENT;
        // g_adapterOf[index] must be filled during init (store the device handle next to each output).
        ctl_device_adapter_properties_t ap{}; ap.Size = sizeof(ap);
        LUID luid{}; ap.pDeviceID = &luid; ap.device_id_size = sizeof(LUID);          // names: check header
        ctl_result_t r = ctlGetDeviceProperties(g_adapterOf[index], &ap);
        if (r != CTL_RESULT_SUCCESS) return (int)r;
        *luidLow = luid.LowPart; *luidHigh = luid.HighPart;

        ctl_display_properties_t p{}; p.Size = sizeof(p);
        if ((r = ctlGetDisplayProperties(g_displays[index], &p)) != CTL_RESULT_SUCCESS) return (int)r;
        *osTargetId = (uint32_t)p.Os_display_encoder_handle.WindowsDisplayEncoderID; // name: unverified
        return 0;
    } catch (...) { return -1; }
}
```

## P/Invoke surface and matrix helpers in C#

The note's C# backend calls `IgclShim.*` but never declared it. Keep the declarations in one class and keep the matrix maths in C# too, so it can be unit-tested without Intel hardware (the shim can take a 9-float matrix instead of a percent once you trust it).

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

internal static partial class IgclShim
{
    private const string Dll = "IgclShim.dll";          // ship next to the exe, x64 only
    [LibraryImport(Dll)] internal static partial int igclshim_init();
    [LibraryImport(Dll)] internal static partial int igclshim_display_count(out int count);
    [LibraryImport(Dll)] internal static partial int igclshim_display_ids(int index, out uint luidLow, out int luidHigh, out uint osTargetId);
    [LibraryImport(Dll)] internal static partial int igclshim_set_saturation(int index, int percent);
    [LibraryImport(Dll)] internal static partial int igclshim_restore_default(int index);
    [LibraryImport(Dll)] internal static partial int igclshim_shutdown();
}

public static class ColorMatrix3
{
    // BT.709 luma weights; s = 1 is identity.
    public static float[,] Saturation(double s)
    {
        const double r = 0.2126, g = 0.7152, b = 0.0722; double k = 1 - s;
        return new float[,] {
            { (float)(k*r + s), (float)(k*g),     (float)(k*b)     },
            { (float)(k*r),     (float)(k*g + s), (float)(k*b)     },
            { (float)(k*r),     (float)(k*g),     (float)(k*b + s) } };
    }

    public static float[,] Multiply(float[,] a, float[,] b)
    {
        var m = new float[3, 3];
        for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++)
            m[i, j] = a[i, 0] * b[0, j] + a[i, 1] * b[1, j] + a[i, 2] * b[2, j];
        return m;
    }

    /// Slider 0..100 (UI) -> s 1.00..1.25 (Intel's sample range). 0 = off/identity.
    public static double SliderToS(int slider) => 1.0 + Math.Clamp(slider, 0, 100) / 400.0;
}
// Test ideas: Saturation(1) == identity; every row of Saturation(s) sums to 1 (grey stays grey);
// Multiply(Saturation(a), Saturation(b)) ≈ Saturation(a*b).
```

The "rows sum to 1" property matters: it is what keeps white white. If a hand-built matrix fails it, users see a colour cast that they will blame on the app, not on the maths.

## Worked example

**Scenario:** an example display colour utility on a hybrid laptop. The internal panel is driven by the Intel iGPU (`VEN_8086`), the external 165 Hz monitor by an NVIDIA dGPU. The CS2 profile says "internal panel 120 % vibrance, external 70 % DVC".

1. **Classify each display.** For every CCD path, read the adapter LUID and the adapter's PnP path (see [[Windows Display Settings Cookbook]]). Internal panel → adapter path contains `VEN_8086` → route to `IgclBackend`. External → `VEN_10DE` → `NvapiBackend`. The router lives in [[GPU Vendor Wrapper Design]].
2. **Attach IGCL lazily.** Only call `igclshim_init` when an Intel display actually appears, so NVIDIA-only desktops never load `ControlLib.dll`.
3. **Map outputs** with `igclshim_display_ids` and the LUID + target id match above; store `devicePath → igclIndex`.
4. **Journal the original.** IGCL has no reliable read-back, so journal "identity (100)" unless the journal from a previous crash already has an entry; never overwrite an existing original.
5. **Apply.** Slider 80 → `s = 1.20` → percent 120 → `igclshim_set_saturation(idx, 120)`, on the native worker thread with a 2 s timeout.
6. **Revert.** Game leaves the foreground → `igclshim_restore_default(idx)`. App exits or the watchdog fires → same. Next launch with a non-empty journal → restore before anything else.

Not run — check before use.
```csharp
public sealed class HybridLaptopProfileStep
{
    private readonly IgclBackend _intel; private readonly IColorBackend _nvidia;
    private readonly IStateJournal _journal;

    public HybridLaptopProfileStep(IgclBackend intel, IColorBackend nvidia, IStateJournal journal)
        => (_intel, _nvidia, _journal) = (intel, nvidia, journal);

    public void Apply(IEnumerable<(DisplayIdentity Display, int SliderPercent)> targets)
    {
        foreach (var (d, slider) in targets)
        {
            IColorBackend backend = d.AdapterPath.Contains("VEN_8086", StringComparison.OrdinalIgnoreCase) ? _intel : _nvidia;
            if (!backend.TryAttach(d, out var why)) { Log.Warn($"{d.FriendlyName}: {why}"); continue; }

            string key = $"sat:{d.DevicePath}";
            if (!_journal.Contains(key)) _journal.Record(key, backend.Read(d).Saturation ?? 100);   // first write only

            int value = backend == _intel ? (int)Math.Round(ColorMatrix3.SliderToS(slider) * 100) : slider;
            backend.Write(d, new ColorState(Saturation: value));
        }
    }
}
```

**What to check by hand:** with the game in front, the internal panel looks more saturated and greys stay neutral; Alt+Tab out restores within one debounce period (~500 ms); killing the app from Task Manager and relaunching puts the panel back to normal; Intel's own control app showing its default saturation value after restore (the exact number it displays is **unverified**).

## Beyond colour: what else IGCL gives a gaming tool

Colour is one small part of IGCL. The same shim and the same `ctlInit` handle unlock the features most gaming utilities actually need on Intel hardware, so design the shim as an **Intel backend**, not a "saturation DLL".

### 3D features (per-game driver settings)

`ctl_3d_feature_t` in `igcl_api.h` (checked 2026-12-01) lists these features, which map closely to the toggles in Intel's own control app:

| Enumerator | What a utility would use it for |
|---|---|
| `CTL_3D_FEATURE_FRAME_LIMIT` | Driver-level FPS cap per game (the most requested "booster" feature that actually works, see [[Performance Tweaks - Real vs Placebo]]) |
| `CTL_3D_FEATURE_LOW_LATENCY` | Low-latency mode toggle |
| `CTL_3D_FEATURE_FRAME_PACING`, `CTL_3D_FEATURE_FRAME_GENERATION`, `CTL_3D_FEATURE_FRAME_GENERATION_CONTROL` | Pacing and frame-generation driver controls (newer drivers) |
| `CTL_3D_FEATURE_ENDURANCE_GAMING` | Battery-saving mode on laptops |
| `CTL_3D_FEATURE_GAMING_FLIP_MODES`, `CTL_3D_FEATURE_ADAPTIVE_SYNC_PLUS`, `CTL_3D_FEATURE_VRR_WINDOWED_BLT` | VSync/flip behaviour and VRR options |
| `CTL_3D_FEATURE_ANISOTROPIC`, `CTL_3D_FEATURE_CMAA`, `CTL_3D_FEATURE_MSAA`, `CTL_3D_FEATURE_TEXTURE_FILTERING_QUALITY`, `CTL_3D_FEATURE_SHARPENING_FILTER`, `CTL_3D_FEATURE_ADAPTIVE_TESSELLATION` | Image-quality overrides |
| `CTL_3D_FEATURE_APP_PROFILES`, `CTL_3D_FEATURE_APP_PROFILE_DETAILS`, `CTL_3D_FEATURE_GLOBAL_OR_PER_APP` | Read and write per-application driver profiles |
| `CTL_3D_FEATURE_LIVE_STATE` | Query what is currently active (useful for an "is it actually on?" indicator) |
| `CTL_3D_FEATURE_PREBUILT_SHADER_DOWNLOAD`, `CTL_3D_FEATURE_EMULATED_TYPED_64BIT_ATOMICS` | Niche; leave alone |

The call is `ctlGetSet3DFeature(adapterHandle, &args)` with a `ctl_3d_feature_getset_t` that names the feature, get or set, and (for per-app values) an application name. The struct's field names and whether the app name is the exe file name are **unverified** here: read the struct in the header version you build against, and run Intel's 3D feature sample first.

**Why prefer driver profiles over "applying on foreground":** a driver per-app profile takes effect when the game starts, without your app racing the game's swap-chain creation. Your app writes the profile once when the user saves it, and the driver does the rest even if your app is closed. That is also the pattern NVIDIA's DRS (NvAPI profiles) and AMD's ADLX 3D settings follow; see [[GPU Vendor Wrapper Design]].

### Telemetry

IGCL's performance and telemetry APIs (engine utilisation, frequency, power, temperature, fan, memory) are 64-bit only. The power telemetry call fills a `ctl_power_telemetry_t` (a `_v2` struct also exists in current headers). Counters are mostly **cumulative energy and activity counters plus timestamps**: you sample twice and divide the deltas by the elapsed time to get watts or utilisation. Never display a single sample as a rate. Full sampling design, units and smoothing are in [[GPU Telemetry - Temps, Clocks and Power]].

### Decision table: which IGCL area for which feature

| Product feature | IGCL area | Alternative |
|---|---|---|
| Per-game FPS cap on Intel | 3D feature `FRAME_LIMIT` (per app) | RTSS-style injection (not allowed in anti-cheat-safe tools) |
| "Is low latency on?" badge | `LOW_LATENCY` + `LIVE_STATE` | None |
| GPU temperature / power in an overlay | Telemetry (x64) | PresentMon service telemetry |
| Laptop battery mode when unplugged | `ENDURANCE_GAMING` | Windows power mode APIs |
| Saturation / hue | Pixel transformation (this note) | Windows ACM/MHC2 or nothing |

## What great looks like

- [ ] One `IntelBackend` wraps `ctlInit`/`ctlClose` once per process; every feature (colour, 3D features, telemetry) shares the API handle.
- [ ] Capability-first: the UI only shows an Intel option after the capability query says the block or feature exists on that adapter and driver.
- [ ] Every write is journalled before it happens, with the prior value or "driver default", and is restored on exit, crash recovery and uninstall.
- [ ] Error codes are mapped to user-facing text ("Your Intel driver is too old for this feature — version X or newer"), never shown as raw `0x4000000…` numbers.
- [ ] x64-only build; the installer refuses 32-bit Windows cleanly.
- [ ] No polling faster than 1 Hz for telemetry in the tray; 4–10 Hz only while an overlay is visible.
- [ ] Hybrid laptops tested: Intel iGPU drives the panel, NVIDIA/AMD dGPU renders the game. The Intel backend acts on the panel; frame caps go to the GPU that renders the game.
- [ ] Driver update test: install a newer Intel driver with the app running; the app re-initialises on `WM_DISPLAYCHANGE`/device-change without crashing.

## Second worked example: per-game FPS cap in a laptop battery helper

Context: a small tray tool for laptop gamers ("BatteryPlay") caps FPS on battery to stretch play time. Most such laptops have an Intel iGPU; some run games on it directly (handheld-style thin laptops). The feature is a driver frame limit, not a colour change.

Flow:
1. On start, `ctlInit` and enumerate adapters. Keep the Intel adapter handle only if `CTL_3D_FEATURE_FRAME_LIMIT` reports as supported (query the feature caps first).
2. The user picks games and a cap (30/40/45/60). Save the plan in the app's own settings first.
3. On power-source change (`RegisterPowerSettingNotification` with `GUID_ACDC_POWER_SOURCE`), write the per-app frame limit for each listed exe on battery, and restore the journalled values on AC.
4. Show the state honestly: "Cap applies next time the game starts" if the driver only reads profiles at launch (behaviour **unverified** — test whether a running game picks up the change).
5. On uninstall, restore every journalled value. Never leave a hidden cap behind; users will blame their GPU.

Not run — check before use.
```csharp
// The C# side of a flat shim export: int Igcl_SetFrameLimit(const wchar_t* exeName, int fps /*0 = off*/)
internal static partial class IgclShim
{
    [LibraryImport("IgclShim.dll", StringMarshalling = StringMarshalling.Utf16)]
    internal static partial int Igcl_SetFrameLimit(string exeName, int fps);
}

public sealed class BatteryCapService
{
    private readonly ISettingsJournal _journal;   // writes {exe, previous} before changing anything
    public BatteryCapService(ISettingsJournal journal) => _journal = journal;

    public void OnPowerSourceChanged(bool onBattery, IReadOnlyList<(string Exe, int Cap)> plan)
    {
        foreach (var (exe, cap) in plan)
        {
            int target = onBattery ? cap : _journal.PreviousFrameLimit(exe) ?? 0;
            if (onBattery) _journal.RememberFrameLimit(exe);
            int rc = IgclShim.Igcl_SetFrameLimit(exe, target);
            if (rc != 0) Log.Warn($"IGCL frame limit for {exe} failed: 0x{rc:X8}");
        }
    }
}
```

`ISettingsJournal` and `Log` are your app's own types. The shim function, not shown, fills `ctl_3d_feature_getset_t` for `CTL_3D_FEATURE_FRAME_LIMIT` with the app name and value — write it from Intel's sample once you've confirmed the struct fields.

## Common AI mistakes with IGCL

| Mistake | Fix |
|---|---|
| Calling `ctlInit` per operation | Init once, close on exit; the init is not cheap and leaks if not closed |
| Building x86 because "it's a small tool" | Telemetry is x64-only; ship x64 |
| Assuming the 3×3 block is free to overwrite | It may carry Intel's own CSC; journal, and restore with the restore-default operation |
| Inventing struct fields from NVAPI/ADLX memory | Copy names from the exact `igcl_api.h` you compile against; it changes between releases |
| Treating every `ctl_result_t` failure as fatal | Map `UNSUPPORTED_FEATURE`/`UNSUPPORTED_VERSION` to "not available on this PC" |
| Writing settings for the wrong GPU on hybrid laptops | Map displays to adapters by LUID; map games to the GPU that renders them |
| Shipping `ControlLib.dll` | It's part of the driver; ship only your shim |

## Pitfalls
- **"OPERATION" vs `OPERTAION`.** Intel's enum and field are misspelled. Copy names from the header.
- **Overwriting contrast.** Contrast CSC and hue/saturation share the first 3×3 block. Fix: compose one matrix.
- **Assuming read-back.** You can't read the 3D LUT; the matrix read path may not reflect Intel's app. Fix: journal + "overwritten?" heuristic based on Intel app process running (**unverified** process name).
- **32-bit builds.** Telemetry needs x64; ship x64 only.
- **Over-saturating.** Beyond 1.25 colours clip badly on SDR panels. Fix: keep Intel's range.
- **HDR.** Matrix behaviour in HDR is driver-dependent. Fix: separate HDR value; test.
- **Exceptions across the ABI.** Fix: `try/catch(...)` in every export (done above).

## Checklist
- [ ] Shim builds x64 against the current `igcl_api.h`; every name checked.
- [ ] `restore_default` tested after a crash (watchdog) and on next launch.
- [ ] Laptop: internal panel on iGPU gets IGCL, external on dGPU gets NVAPI/ADLX (router per display).
- [ ] UI badge "Intel experimental" + feedback link.

## Quick reference

| Step | Function | Notes |
|---|---|---|
| Init | `ctlInit(&ctl_init_args_t, &hApi)` | Set `Size`, `AppVersion` |
| Devices | `ctlEnumerateDevices(hApi, &n, handles)` | Call twice |
| Outputs | `ctlEnumerateDisplayOutputs(hDev, &n, handles)` | Call twice |
| Filter | `ctlGetDisplayProperties` | `..._DISPLAY_ACTIVE` and `..._DISPLAY_ATTACHED` |
| Capabilities | `ctlPixelTransformationGetConfig` + `CTL_PIXTX_CONFIG_QUERY_TYPE_CAPABILITY` | Call twice |
| Set | `ctlPixelTransformationSetConfig` + `..._OPERTAION_TYPE_SET_CUSTOM` | 3×3 block |
| Reset | same + `..._OPERTAION_TYPE_RESTORE_DEFAULT` | |
| Close | `ctlClose(hApi)` | |
| Runtime | `ControlLib.dll` in the driver | x64 |

## FAQ

**Is IGCL safe with anti-cheat?** It changes display hardware state through Intel's own user-mode library and the driver, the same path Intel's control app uses; it never touches a game process. List `IgclShim.dll`/`ControlLib.dll` in your allowed-API list ([[Anti-Cheat Compatibility Checklist]]).

**Does this cover Intel integrated graphics or only Arc?** IGCL targets both Arc discrete and recent Intel integrated graphics on current drivers; older iGPUs or old drivers may fail `ctlInit` or lack the 3×3 block. Treat "capability query found no 3×3 block" as "not supported", not as an error.

**Why is there no read-back of the current saturation?** The shared 3×3 block may hold Intel's own CSC and there is no 3D LUT read-back, so a read would not tell you the user's "real" setting. Your journal is the source of truth.

**What happens if Intel's control app also changes saturation?** The last writer wins. Re-apply your profile on foreground change, and show "Intel Graphics Software changed colour" if your value no longer seems to hold (heuristic, **unverified**).

**Does it work with HDR on?** Driver-dependent. Keep a separate HDR value in the profile and default it to off until tested on that machine ([[HDR, Monitors and Multi-Monitor]]).

**Can I ship `ControlLib.dll`?** No need: it ships with the Intel driver. You ship only your shim; check the repo licence before redistributing `cApiWrapper.cpp` inside it.

**Why x64 only?** IGCL's performance/telemetry APIs are 64-bit only, and a single x64 build is simpler to support. ARM64 Windows devices don't use Intel GPUs.

**Is this a selling point?** Yes: vibranceGUI never supported Intel, and most hybrid laptops drive the built-in panel from the iGPU. Market it as "works on your laptop screen", badged experimental until you have test coverage ([[Gaming Utility Teardowns]]).

**Can IGCL cap FPS per game?**
Yes, through the 3D feature `CTL_3D_FEATURE_FRAME_LIMIT`, on drivers that report it. It's a driver setting, not an injected limiter, so it's in the same safety category as Intel's own app. Check the support flag before showing the option.

**Is IGCL useful on a desktop with an NVIDIA or AMD card?**
Only if the CPU's integrated GPU is enabled and drives a display. Otherwise the Intel adapter isn't present and the backend simply reports "no Intel GPU".

**Which IGCL features are safe in anti-cheat titles?**
All of them in principle, because they talk to the driver, not the game. Still journal and restore, and avoid changing settings while a competitive match is running (apply on launch, not mid-game).

## Unverified / changes fast
- Exact struct/field names in the shim (`ctl_pixtx_pipe_get_config_t`, `Config.MatrixConfig.Matrix`, `NumBlocks`, `pBlockConfigs`, `OpertaionType`, `AppVersion`) — from memory of the sample and header.
- Block order per GPU generation; matrix applied in linear vs encoded space.
- Name and colour behaviour of Intel's current control app.
- How IGCL display properties map to CCD targets.
- IGCL behaviour in HDR.
- `ctlGetDeviceProperties` LUID buffer pattern (`pDeviceID`, `device_id_size`) and `Os_display_encoder_handle.WindowsDisplayEncoderID` (remembered from the samples).

- Field names of `ctl_3d_feature_getset_t` and whether per-app values key on the exe name (not read from the header on 2026-12-01).
- Whether a running game picks up a changed per-app frame limit without a restart.
- Which driver versions first report `FRAME_GENERATION`, `FRAME_GENERATION_CONTROL` and `LIVE_STATE`.

## Real-world references
- Intel IGCL repo and samples (primary): https://github.com/intel/drivers.gpu.control-library — read `Samples/Color_Samples/Color_Sample_App.cpp` before building the shim.
- IGCL API reference: https://intel.github.io/drivers.gpu.control-library/
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — vibranceGUI (no licence: study only, never copy) shows the gap IGCL fills; LibreHardwareMonitor for multi-vendor adapter detection.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `LibraryImport`, x64-only native DLL loading.
- [[Template - WPF Tray Utility]] — where the backend and native worker sit in the app.
- Microsoft Learn, `DISPLAYCONFIG_PATH_TARGET_INFO` (adapter LUID + target id for matching): https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ns-wingdi-displayconfig_path_target_info

## Sources
- https://github.com/intel/drivers.gpu.control-library — IGCL 1.0 headers, wrapper and samples; 64-bit-only perf/telemetry (checked 2026-11)
- https://raw.githubusercontent.com/intel/drivers.gpu.control-library/master/Samples/Color_Samples/Color_Sample_App.cpp — 3×3 matrix saturation, 0.75–1.25 clamp, 3D LUT partial saturation, RESTORE_DEFAULT (first pass 2026-11)
- https://intel.github.io/drivers.gpu.control-library/ — API reference (first pass 2026-11)

- https://github.com/intel/drivers.gpu.control-library/blob/master/include/igcl_api.h — `ctl_3d_feature_t` enumerators (checked 2026-12-01); `ctl_power_telemetry_t` and `_v2` forward declarations seen

## Related
- [[GPU Vendor Wrapper Design]] — router, worker, other backends
- [[Display Colour and Vibrance APIs]] — vendor comparison and pipeline order
- [[Windows Display Settings Cookbook]] — adapter path (`VEN_8086`) and identity
- [[HDR, Monitors and Multi-Monitor]] — HDR caveats
- [[Blueprint - Build a Display Colour Utility]] — Intel as the differentiator
- [[Native Interop - P-Invoke, C++ and Native AOT]] — shim build and P/Invoke
