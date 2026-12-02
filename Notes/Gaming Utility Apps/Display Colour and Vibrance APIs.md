---
created: 2026-11-27
updated: 2026-11-30
tags: [app-building, gaming-utility, display-apis]
source: claude-chat
cssclasses: [sec-gaming]
type: reference
summary: "Every way a Windows app can change saturation, vibrance, gamma or colour profiles (NVAPI DVC by function ID, AMD ADLX custom colour, Intel IGCL 3x3 matrix, SetDeviceGammaRamp, ICC/MHC2, DDC/CI), with limits, IDs, code and a per-display decision guide."
use-when: ["adding a vibrance or saturation slider to a gaming utility", "choosing which colour API to call for a given GPU and display", "deciding whether a gamma-ramp fallback is safe", "debugging why a colour change silently did nothing or got overwritten", "planning HDR / Auto Color Management behaviour for a colour tool"]
stack: [csharp, dotnet, cpp, win32, nvapi, adlx, igcl]
level: advanced
verified: 2026-11-27
---

# Display Colour and Vibrance APIs

> [!summary] TL;DR
> - **Real vibrance = vendor driver API.** NVIDIA: NVAPI DVC (undocumented, reached by function ID through `nvapi_QueryInterface`). AMD: ADLX `IADLXDisplayCustomColor`. Intel: IGCL pixel-transformation 3×3 matrix block. Pick the backend **per display**, not per machine.
> - **`SetDeviceGammaRamp` cannot do saturation.** It is a per-channel curve, fails silently, is reset by display events and is undefined in HDR. Use it only as a clearly labelled "Shadow boost" fallback, and never when Advanced Color/HDR is on.
> - **ICC/MHC2 profiles are for calibration**, not per-alt-tab toggles. Under Windows Advanced Color / Auto Color Management (ACM) the ICC APIs report sRGB and an MHC2-tagged profile drives the GPU pipeline instead.
> - **Always read → journal original → write only if different → read back → restore on exit.** Expect the NVIDIA App, Adrenalin, Intel's control app and display events to overwrite you.
> - Monitor-side controls (brightness/contrast/RGB gain) go through DDC/CI, which is slow (~40–50 ms per call): see [[DDC-CI Monitor Control from CSharp]].

## Use this note when
- You need to know **which API changes colour on which hardware** and what each one can and can't do.
- You are writing or reviewing the colour backend of a vibrance/saturation app.
- A colour change "worked" (returned success) but nothing changed on screen, or it reverted by itself.

Read instead: [[GPU Vendor Wrapper Design]] for the complete backend code and router; [[Intel Arc Colour Control with IGCL]] for the Intel deep dive; [[HDR, Monitors and Multi-Monitor]] for HDR detection and multi-monitor identity; [[Windows Display Settings Cookbook]] for resolution/refresh/HDR toggles; [[Project Walkthrough - Gaming Tray Utility]] for the finished app.

How a Windows utility can change saturation, vibrance, gamma and colour profiles, vendor by vendor. HDR, monitor DDC/CI and multi-monitor handling are in [[HDR, Monitors and Multi-Monitor]]. The full app design is in [[Blueprint - Build a Display Colour Utility]], the code-level build in [[Project Walkthrough - Gaming Tray Utility]], and the wrapper architecture (with complete NVAPI, ADLX and IGCL code) in [[GPU Vendor Wrapper Design]].

## Where each knob sits in the Windows colour pipeline

Knowing the order explains most "why did my change look wrong / vanish" reports. This is a simplified model (the exact hardware block order differs by GPU generation; **unverified** per vendor).

| Stage (in order) | Who controls it | APIs that touch it | Notes |
|---|---|---|---|
| 1. App renders | The game | In-game gamma/brightness | Games in exclusive fullscreen can set their own gamma ramp |
| 2. DWM composition | Windows | — | SDR: 8-bit sRGB-ish. HDR/Advanced Color: FP16 scRGB, linear |
| 3. OS colour management (Advanced Color / ACM) | Windows | ICC + MHC2 profile association (`ColorProfileAddDisplayAssociation`) | Only active when Advanced Color is on (HDR, or ACM on SDR) |
| 4. Driver colour space conversion (CSC) | GPU driver | NVAPI DVC / hue, ADLX custom colour, IGCL 3×3 matrix | This is where "digital vibrance" lives |
| 5. Output LUT / regamma | GPU driver + OS | `SetDeviceGammaRamp`, ICC VCGT calibration curves, IGCL 1D LUT | Shared by calibration tools, Night Light and gamma apps — last writer wins |
| 6. Monitor processing | Monitor firmware | DDC/CI VCP codes (brightness `0x10`, contrast `0x12`, gains `0x16/0x18/0x1A`) | Stored in the monitor; survives PC reboot |

Practical consequences:
- A gamma ramp (stage 5) and a calibration profile's VCGT curve fight over the same LUT. Your write can wipe a user's calibration — always read and restore it.
- Vibrance (stage 4) stacks with the NVIDIA App's *RTX Dynamic Vibrance* filter, which is applied to the game image (Freestyle, closer to stage 1/2). Two "vibrance" sliders can both be on.
- Night Light and the Windows accessibility colour filters also act late in the pipeline; users who run them will see your colours shifted.

## The options at a glance

| Route | What it changes | Works on | Persists after your app exits? | Risk / gotchas |
|---|---|---|---|---|
| NVIDIA NVAPI DVC (Digital Vibrance Control) | Driver-side saturation ("vibrance") per display | Desktop GeForce. Not laptop GPUs in practice (vibranceGUI notes the laptop drivers lack it; on Optimus laptops the panel is usually driven by the iGPU) | Yes, until something resets it | **Resolved:** DVC is *not* in NVIDIA's public, documented NVAPI. NvAPIWrapper calls its structs "Private" and reaches the functions by ID through the driver's query-interface export |
| AMD ADLX `IADLXDisplayCustomColor` | Saturation, brightness, contrast, hue, colour temperature | Radeon, Windows 10+ | Yes | Modern SDK. Legacy ADL still works for older code paths |
| AMD ADL (legacy) | Same via `ADL_Display_Color_*` (as used by older tools) | Older and current Radeon | Yes | The legacy SDK is documented on GPUOpen. New code should use ADLX |
| Intel IGCL | Display, media, 3D, power and telemetry controls | Intel graphics, with the binaries shipped in the driver | Yes | **Resolved:** Intel's own colour sample does hue/saturation through `ctlPixelTransformationSetConfig` on the 3×3 matrix block. The perf/telemetry APIs are 64-bit only |
| `SetDeviceGammaRamp` (GDI) | 3×256 LUT per display | Any GPU whose driver supports downloadable ramps | No. It resets on display events | Microsoft "strongly recommend[s]" against it: silent failure, and undefined in HDR |
| ICC / colour profile association | The OS applies the profile (calibration) | All | Yes | Meant for calibration, not quick toggles. It changes behaviour under Advanced Color |
| Monitor DDC/CI (Dxva2) | The monitor's own brightness, contrast, RGB gain | External monitors that implement MCCS | Yes, stored in the monitor | Slow (about 40–50 ms per call). Many monitors implement it badly |

### Decision guide

```mermaid
flowchart TD
  S[Display to adjust] --> H{HDR / Advanced Color on?}
  H -- yes --> HV{Vendor API available?}
  HV -- yes --> V["Use vendor saturation, warn that HDR looks different"]
  HV -- no --> N[Unsupported: no gamma tricks in HDR]
  H -- no --> G{Which GPU drives this display?}
  G -- NVIDIA desktop --> NV[NVAPI DVC]
  G -- AMD --> AM[ADLX IADLXDisplayCustomColor]
  G -- Intel --> IN[IGCL 3x3 matrix block - experimental]
  G -- NVIDIA laptop / other --> GR[Gamma 'Shadow boost' fallback, clearly labelled]
```

## NVIDIA: Digital Vibrance via NVAPI

**How vibranceGUI does it** (read from its source on GitHub):
- The C# app calls a native helper, `vibranceDLL.dll`, which wraps NVAPI. Its exports include `initializeLibrary`, `enumeratePhsyicalGPUs` (sic), `getGpuSystemType`, `enumerateNvidiaDisplayHandle`, `getAssociatedNvidiaDisplayHandle`, `getDVCInfo`, `setDVCLevel`, `equalsDVCLevel` and `unloadLibrary`. They are imported with `StdCall` and mangled C++ entry-point names.
- vibranceGUI's constants: `NvapiMaxLevel = 63`, `NvapiDefaultLevel = 0`. Level 0 is the Windows/default level (shown as 50 % in NVIDIA Control Panel) and 63 is maximum.
- To find a window's display, it takes `Screen.FromHandle(hwnd).DeviceName` (for example `\\.\DISPLAY1`) and passes it to `getAssociatedNvidiaDisplayHandle`.
- It loops `enumerateNvidiaDisplayHandle(i)` until it returns -1, which gives it every display handle.
- It calls `equalsDVCLevel` first and only calls `setDVCLevel` when the level differs. That avoids redundant driver calls.

**What the functions really are (resolved from NvAPIWrapper's source):**

| Function | ID passed to the query-interface export | Signature (from NvAPIWrapper's delegates) |
|---|---|---|
| `NvAPI_Initialize` | `0x0150E828` | `() -> status` |
| `NvAPI_EnumNvidiaDisplayHandle` | `0x9ABDD40D` | `(uint index, out handle)` |
| `NvAPI_GetAssociatedNvidiaDisplayHandle` | `0x35C29134` | `(ANSI string "\\.\DISPLAY1", out handle)` |
| `NvAPI_GetDVCInfo` | `0x4085DE45` | `(handle, outputId, ref DVC_INFO v1 {version, current, min, max})` |
| `NvAPI_GetDVCInfoEx` | `0x0E45002D` | `(handle, outputId, ref DVC_INFO_EX v1 {version, current, min, max, default})` |
| `NvAPI_SetDVCLevel` | `0x172409B4` | `(handle, outputId, int level)` |
| `NvAPI_SetDVCLevelEx` | `0x4A82C2B1` | `(handle, outputId, ref DVC_INFO_EX with current set)` |
| `NvAPI_GetHUEInfo` / `NvAPI_SetHUEAngle` | `0x95B64341` / `0x0F5A0F22C` | hue control |
| `NvAPI_Unload` | `0xD22BDD7E` | `() -> status` |

- NvAPIWrapper's `DVCInformation` class tries the `Ex` pair first and falls back to the legacy pair, caching which one works. It exposes `CurrentLevel`, `MinimumLevel`, `MaximumLevel`, `DefaultLevel` and `NormalizedLevel` (−1..1).
- The legacy struct has no default field (NvAPIWrapper returns 0 for it).
- A searchable listing of NVIDIA's public R590 reference had no DVC types, and NvAPIWrapper names them `PrivateDisplayDVCInfo*`. Conclusion: **undocumented, driver-exported, could change.** Treat it like vibranceGUI does: read, compare, write, and fail soft.
- **Still unverified:** the export name `nvapi_QueryInterface` (universal in community wrappers, not documented by NVIDIA), and whether the `Ex` range differs from 0–63 on current drivers (read min/max at runtime; never hard-code).

Complete C# code that calls these by ID (no native DLL, no LGPL dependency) is in [[GPU Vendor Wrapper Design]].

**Off-the-shelf wrappers:**
- **NvAPIWrapper.Net** (NuGet `NvAPIWrapper.Net`, LGPL-3.0) lists "Saturation Control (Vibrance)" and "HUE Control" under Display Control. Closed-source use is generally fine if you link it dynamically, publish any changes to the library and credit it (a common reading of LGPL, not legal advice).
- The **AutoHotkey NvAPI** binding (jNizM) exposes `GetDVCInfo`, `GetDVCInfoEx`, `SetDVCLevel` and `SetDVCLevelEx`.

Not run — check before use.
```csharp
// With NvAPIWrapper.Net (API names from its DVCInformation.cs; untested sketch).
using NvAPIWrapper;
using NvAPIWrapper.Display;

NVIDIA.Initialize();
foreach (var display in Display.GetDisplays())
{
    var dvc = display.DigitalVibranceControl;          // DVCInformation; property name: verify in the library
    Console.WriteLine($"{display.Name}: {dvc.CurrentLevel} (min {dvc.MinimumLevel}, default {dvc.DefaultLevel}, max {dvc.MaximumLevel})");
    if (dvc.CurrentLevel != dvc.MaximumLevel) dvc.CurrentLevel = dvc.MaximumLevel;   // setter clamps to range
}
NVIDIA.Unload();
```

**NVIDIA App note:** the NVIDIA App offers *RTX Dynamic Vibrance*, an AI filter applied per app through the Freestyle game filters. It is a different mechanism from the classic DVC slider and the two can stack. Say in your UI which one you control.

## AMD: ADLX saturation (preferred) and legacy ADL

- ADLX is AMD's modern SDK (Windows 10+, 32/64-bit). It has bindings for C#, Java, Python and Rust (`ADLXCSharpBind`, `ADLXPybind`, `amd-adlx`). ADLX 2.0 (September 2026) adds MCP servers that expose driver features to AI agents.
- The colour interface is `IADLXDisplayCustomColor`: `IsSaturationSupported`, `GetSaturationRange`, `GetSaturation`, `SetSaturation`, plus hue, brightness, contrast and temperature equivalents. The SDK ships a `DisplayCustomColor` sample in C and C++.
- **Verified from the sample:** a global `ADLXHelper` (so interfaces stay valid until termination), `Initialize()` → `GetSystemServices()->GetDisplaysServices(&ds)` → `ds->GetDisplays(&list)` → `list->At(i, &disp)` → `ds->GetCustomColor(disp, &cc)`. `ADLX_IntRange` has `minValue`, `maxValue` and `step`. Results are checked with `ADLX_SUCCEEDED`.
- **C# binding reality:** `ADLXCSharpBind` is SWIG-generated (needs swigwin 4.0.2 + Visual Studio). The shipped C# samples are `DisplayInfo` and `DisplayEvents` and use helper calls like `ADLX.new_displaySerP_Ptr()` / `ADLX.displaySerP_Ptr_value(...)`. Custom colour isn't in the C# samples, so you'd add pointer helpers to the SWIG interface yourself, or (simpler) write a small C++ shim DLL (code in [[GPU Vendor Wrapper Design]]).
- `IADLXDisplayChangedHandling` lets you listen for display, gamma, gamut and 3D LUT changes. Use it to re-apply your level if Adrenalin or the user changes it.
- vibranceGUI's AMD path uses legacy ADL through an adapter interface (`SetSaturationOnAllDisplays`, `SetSaturationOnDisplay(level, deviceName)`). Each foreground change resets all displays to the default first, then applies the game level.

Not run — check before use.
```cpp
// ADLX (C++), names verified against mainDisplayCustomColor.cpp. Error handling trimmed; see the shim for full version.
static ADLXHelper g_ADLXHelp;                           // global, like the sample
int main() {
    if (ADLX_FAILED(g_ADLXHelp.Initialize())) return 1;
    IADLXDisplayServicesPtr ds;  g_ADLXHelp.GetSystemServices()->GetDisplaysServices(&ds);
    IADLXDisplayListPtr list;    ds->GetDisplays(&list);
    for (adlx_uint i = 0; i < list->Size(); ++i) {
        IADLXDisplayPtr disp;    if (ADLX_FAILED(list->At(i, &disp))) continue;
        IADLXDisplayCustomColorPtr cc;
        if (ADLX_FAILED(ds->GetCustomColor(disp, &cc))) continue;
        adlx_bool ok = false;    cc->IsSaturationSupported(&ok);
        if (!ok) continue;
        ADLX_IntRange r = {0};   cc->GetSaturationRange(&r);
        adlx_int cur = 0;        cc->GetSaturation(&cur);
        adlx_int target = (std::min)(cur + 30, r.maxValue);      // respect r.step if > 1
        if (target != cur) cc->SetSaturation(target);
    }
    ds = nullptr;                                        // release interfaces before Terminate
    g_ADLXHelp.Terminate();
}
```

## Intel: IGCL (Intel Graphics Control Library)

- IGCL replaces Intel's older OEM-only CUISDK. The headers, wrapper and samples are on GitHub, and the runtime ships inside the Intel graphics driver.
- Typical flow: `ctlInit` → `ctlEnumerateDevices` → `ctlEnumerateDisplayOutputs` → a display call. Both enumerate calls are made twice (count, then array).
- Skip outputs unless `ctlGetDisplayProperties` reports both `CTL_DISPLAY_CONFIG_FLAG_DISPLAY_ACTIVE` and `..._ATTACHED`.
- Display calls include `ctlGetSetDisplaySettings`, `ctlSetBrightnessSetting`, sharpness, LACE and dynamic contrast.
- **Resolved (was unverified):** `Samples/Color_Samples/Color_Sample_App.cpp` does hue/saturation by finding the `CTL_PIXTX_BLOCK_TYPE_3X3_MATRIX` block from a capability query (`CTL_PIXTX_CONFIG_QUERY_TYPE_CAPABILITY`) and calling `ctlPixelTransformationSetConfig` with `CTL_PIXTX_CONFIG_OPERTAION_TYPE_SET_CUSTOM` (Intel's spelling). It clamps saturation to 0.75–1.25. A per-hue "partial saturation" variant uses the 3D LUT block. Defaults come back with the `RESTORE_DEFAULT` operation.
- Gotchas seen in the sample: contrast CSC and hue/saturation share the same 3×3 block (the second write wins), and 3D LUT read-back isn't supported, so keep your own record of what you wrote.
- vibranceGUI says Intel iGPUs are unsupported because Intel published no API at the time. IGCL now covers it, which is a gap in the market (and the laptop-panel answer, since laptop panels are usually on the iGPU).

## Fallback: Windows gamma ramp (`SetDeviceGammaRamp`)

- Signature: `BOOL SetDeviceGammaRamp(HDC hdc, LPVOID lpRamp)`. The ramp is 3 arrays (R, G, B) of 256 `WORD`s, with the values in the high bits.
- **Limits, per Microsoft's docs:**
  - It fails **silently**: it returns TRUE but doesn't apply when the ramp trips the OS's "unreadable screen" heuristics, such as near-black or near-white ramps.
  - Any other app or the OS can overwrite it at any time. It is reset on monitor connect, resolution change and similar events.
  - It is undefined in HDR and interacts unpredictably with calibration tools.
  - It can take about 200 ms.
- Microsoft points users to ICC profiles, Night Light and the accessibility colour filters instead.
- A gamma ramp **can't** do true saturation (it is a per-channel curve). It can only brighten shadows, the "gamma boost" trick used to spot enemies. Use it only as a last-resort fallback, and re-apply on `WM_DISPLAYCHANGE`.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct GammaRamp
{
    [MarshalAs(UnmanagedType.ByValArray, SizeConst = 256)] public ushort[] R;
    [MarshalAs(UnmanagedType.ByValArray, SizeConst = 256)] public ushort[] G;
    [MarshalAs(UnmanagedType.ByValArray, SizeConst = 256)] public ushort[] B;
    public static GammaRamp Empty() => new() { R = new ushort[256], G = new ushort[256], B = new ushort[256] };
}

public static class GammaFallback
{
    [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateDC(string? drv, string dev, string? o, IntPtr dm);
    [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr hdc);
    [DllImport("gdi32.dll")] static extern bool GetDeviceGammaRamp(IntPtr hdc, ref GammaRamp r);
    [DllImport("gdi32.dll")] static extern bool SetDeviceGammaRamp(IntPtr hdc, ref GammaRamp r);

    /// gamma < 1 brightens shadows ("shadow boost"); 1.0 = identity. Clamp to 0.6..1.0 to stay readable.
    public static GammaRamp Build(double gamma)
    {
        gamma = Math.Clamp(gamma, 0.6, 1.0);
        var r = GammaRamp.Empty();
        for (int i = 0; i < 256; i++)
        {
            ushort v = (ushort)Math.Min(65535, Math.Pow(i / 255.0, gamma) * 65535 + 0.5);
            r.R[i] = r.G[i] = r.B[i] = v;
        }
        return r;
    }

    public static GammaRamp Read(string gdiName)
    {
        IntPtr dc = CreateDC(null, gdiName, null, IntPtr.Zero);
        if (dc == IntPtr.Zero) throw new InvalidOperationException($"CreateDC failed for {gdiName}");
        try { var r = GammaRamp.Empty(); return GetDeviceGammaRamp(dc, ref r) ? r : throw new InvalidOperationException("GetDeviceGammaRamp failed"); }
        finally { DeleteDC(dc); }
    }

    /// Writes, then reads back to detect the documented "returns TRUE but didn't apply" case.
    public static bool WriteVerified(string gdiName, GammaRamp ramp)
    {
        IntPtr dc = CreateDC(null, gdiName, null, IntPtr.Zero);
        if (dc == IntPtr.Zero) return false;
        try
        {
            if (!SetDeviceGammaRamp(dc, ref ramp)) return false;
            var back = GammaRamp.Empty();
            if (!GetDeviceGammaRamp(dc, ref back)) return false;
            // Drivers may quantise; allow a small tolerance on a few sample points.
            foreach (int i in new[] { 16, 64, 128, 200 })
                if (Math.Abs(back.R[i] - ramp.R[i]) > 512) return false;
            return true;
        }
        finally { DeleteDC(dc); }
    }
}
// Usage: var original = GammaFallback.Read(@"\\.\DISPLAY1");  journal it;  WriteVerified(..., Build(0.8));
// Restore with WriteVerified(name, original). Refuse to run when HDR is on for that display.
```

## ICC / colour profiles

- Windows 10 build 20348+ has `ColorProfileAddDisplayAssociation` (icm.h, Mscms.lib). It takes a scope, profile name, adapter LUID, source ID, a "set as default" flag and an "advanced colour" flag. Related functions: get, remove and set the display default.
- The adapter LUID and source ID come straight from `QueryDisplayConfig` paths (see [[Windows Display Settings Cookbook]]).
- Good for a "game profile = this ICC/LUT" feature, or for restoring a user's calibration after you are done. It is too slow for per-alt-tab toggling.
- Under Advanced Color / HDR, ICC behaviour changes in ways that aren't backwards compatible (see [[HDR, Monitors and Multi-Monitor]]).

### ICC association P/Invoke (Mscms.dll)

Signatures follow the Learn pages for the `ColorProfile*Display*` family (icm.h, Windows 10 build 20348+). Enum *values* are from memory of icm.h and are **unverified**; check the header before shipping.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

internal static class Mscms
{
    public enum WCS_PROFILE_MANAGEMENT_SCOPE { SystemWide = 0, CurrentUser = 1 }
    public enum COLORPROFILETYPE { CPT_ICC = 0, CPT_DMP = 1, CPT_CAMP = 2, CPT_GMMP = 3 }
    // Display colour mode subtypes: STANDARD = SDR (incl. Advanced Color SDR), EXTENDED = HDR. Values unverified.
    public enum COLORPROFILESUBTYPE { CPST_PERCEPTUAL = 0, CPST_RELATIVE_COLORIMETRIC = 1, CPST_SATURATION = 2,
        CPST_ABSOLUTE_COLORIMETRIC = 3, CPST_NONE = 4, CPST_RGB_WORKING_SPACE = 5, CPST_CUSTOM_WORKING_SPACE = 6,
        CPST_STANDARD_DISPLAY_COLOR_MODE = 7, CPST_EXTENDED_DISPLAY_COLOR_MODE = 8 }

    [StructLayout(LayoutKind.Sequential)] public struct LUID { public uint LowPart; public int HighPart; }

    [DllImport("mscms.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern int ColorProfileAddDisplayAssociation(WCS_PROFILE_MANAGEMENT_SCOPE scope, string profileName,
        LUID targetAdapterId, uint sourceId, [MarshalAs(UnmanagedType.Bool)] bool setAsDefault,
        [MarshalAs(UnmanagedType.Bool)] bool associateAsAdvancedColor);

    [DllImport("mscms.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern int ColorProfileRemoveDisplayAssociation(WCS_PROFILE_MANAGEMENT_SCOPE scope, string profileName,
        LUID targetAdapterId, uint sourceId, [MarshalAs(UnmanagedType.Bool)] bool dissociateAdvancedColor);

    [DllImport("mscms.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern int ColorProfileSetDisplayDefaultAssociation(WCS_PROFILE_MANAGEMENT_SCOPE scope, string profileName,
        COLORPROFILETYPE type, COLORPROFILESUBTYPE subType, LUID targetAdapterId, uint sourceId);

    // profileName is allocated by the OS; free it with LocalFree.
    [DllImport("mscms.dll", ExactSpelling = true)]
    public static extern int ColorProfileGetDisplayDefault(WCS_PROFILE_MANAGEMENT_SCOPE scope, LUID targetAdapterId,
        uint sourceId, COLORPROFILETYPE type, COLORPROFILESUBTYPE subType, out IntPtr profileName);

    [DllImport("kernel32.dll")] public static extern IntPtr LocalFree(IntPtr h);

    /// Returns the current default SDR profile file name for a display (adapter LUID + source ID from QueryDisplayConfig).
    public static string? GetDefaultSdrProfile(LUID adapter, uint sourceId)
    {
        int hr = ColorProfileGetDisplayDefault(WCS_PROFILE_MANAGEMENT_SCOPE.CurrentUser, adapter, sourceId,
                                               COLORPROFILETYPE.CPT_ICC, COLORPROFILESUBTYPE.CPST_STANDARD_DISPLAY_COLOR_MODE, out var p);
        if (hr < 0 || p == IntPtr.Zero) return null;
        try { return Marshal.PtrToStringUni(p); } finally { LocalFree(p); }
    }
}
```

Rules for a "game ICC profile" feature:
1. Read and journal the current default profile **name** for that display before changing it.
2. Associate per user (`CurrentUser`), never system-wide, so no admin is needed and other accounts are unaffected.
3. On game exit, set the journaled profile back as default; remove only associations you added.
4. Expect 0.5–2 s for the change to take effect (observed with calibration tools; **unverified** as a number).

## Advanced Color, Auto Color Management (ACM) and MHC2

- **Advanced Color** started with HDR displays in Windows 10 1709. **Windows 11 22H2** extended it to specially provisioned SDR displays as **Auto Color Management (ACM)**: the DWM composes in FP16 and colour-manages every app to the display's real gamut.
- When Advanced Color is active, Microsoft says the classic ICC profile APIs **return sRGB**, so an ICC-aware app colour-manages to sRGB and lets the OS do the rest.
- Profile associations for SDR (plain or Advanced Color SDR) use subtype **STANDARD** (the default); associations for HDR use **EXTENDED**. With no profile, Windows uses the EDID colorimetry.
- **MHC2** ("Microsoft Hardware Calibration") is a private ICC tag that carries a matrix and LUTs for the GPU's hardware colour pipeline. It is how calibration reaches the hardware when ACM/HDR is on.
- Community reports from Windows 11 24H2 (2025) say that without an MHC2 tag the OS ignores a profile's gamut data but still loads its VCGT calibration curves, and that some calibration tools (DisplayCAL/Argyll, Calibrite, EIZO ColorNavigator) misbehaved until later updates. Treat 24H2 ACM behaviour as **changes fast / test on the target build**.

What this means for a vibrance app:

| Display state | Vendor vibrance (DVC/ADLX/IGCL) | Gamma ramp | ICC/MHC2 profile |
|---|---|---|---|
| SDR, no ACM | Works as designed | Works (with limits above) | Classic ICC behaviour |
| SDR with ACM on | Usually still applied in the driver CSC; looks different because the OS now maps to the real gamut (**unverified**, test) | Don't (undefined under Advanced Color) | Needs MHC2 for hardware calibration |
| HDR on | Driver-dependent; store a separate HDR value | Never | EXTENDED subtype profiles |

Detection of the state per display: `DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO` (type 9) and, on newer builds, `GET_ADVANCED_COLOR_INFO_2` (type 15). Code in [[Windows Display Settings Cookbook]] Recipe 7.

## Comparison: what each backend can actually do

| Capability | NVAPI DVC | ADLX | IGCL | Gamma ramp |
|---|---|---|---|---|
| True saturation | Yes | Yes | Yes (3×3 matrix) | No |
| Per-hue saturation | No | No (not in custom colour) | Yes (3D LUT) | No |
| Hue rotate | Yes (`SetHUEAngle`) | Yes | Yes (matrix) | No |
| Read current value | Yes | Yes | Partially (no 3D LUT read-back) | Yes |
| Change events | No (poll) | Yes | Not seen in sample | No |
| Works in HDR | Driver-dependent (test) | Driver-dependent (test) | Driver-dependent (test) | Undefined (don't) |
| Documented / stable | No (private) | Yes | Yes | Yes, but discouraged |

## Edge cases and failure modes
- **Hybrid laptops:** the panel is on the iGPU even when games render on the dGPU. NVAPI fails for that panel; use IGCL/ADLX (AMD APU) or report unsupported.
- **Display handle staleness:** NVAPI handles and ADLX display objects go stale after hot-plug. Re-enumerate on `WM_DISPLAYCHANGE`.
- **Driver update mid-session:** the driver restarts (screen flashes), values may reset and the SDK may return errors for a few seconds. Back off and retry after 5 s.
- **Two tools fighting:** vibranceGUI, the NVIDIA App filter or Adrenalin may also write. Detect "value changed but not by me" and show it, rather than writing in a loop.
- **Remote Desktop:** vendor APIs and gamma calls fail or apply to the virtual display. Detect RDP and pause.
- **Silent gamma failure:** always read back after writing (code above).

## Testing advice
- Keep a "colour bars" test image (pure R, G, B, skin tones, greys) and a phone photo of before/after; your eyes adapt within seconds.
- Golden-path test per backend: read → write max → read → write original → read equals the first.
- Run the same test after sleep/resume and after toggling HDR.
- Check Task Manager handle count over a 10-minute alt-tab soak; DC leaks show up as GDI object growth.

## Performance notes
- Vendor saturation calls are cheap; enumeration is the slow part. Cache handles per session.
- Gamma ramps can take ~200 ms (Microsoft). Never call them from the UI thread or more than once per focus change.
- Don't poll for overwrites more than every 2–5 s.

## Worked example

**Goal:** one "Apply profile" pass for an example display colour utility on a mixed machine: NVIDIA desktop GPU driving a 1440p SDR monitor and an HDR TV, plus an AMD card driving a third monitor. The user's profile says "Vibrance 80 %" for Apex Legends on all displays. The pass must pick the right route per display, skip what it can't do safely, journal, write, and verify.

**Step 1 — one percent scale in the UI, native ranges in the backends.** Users see 0–100 % where 50 % means "driver default" (that matches NVIDIA Control Panel, which shows DVC level 0 as 50 %). Each backend maps that to its own range read at runtime:

| Backend | Native range (read at runtime) | Default | Mapping from UI % (`p`) |
|---|---|---|---|
| NVAPI DVC (legacy path) | `min`..`max`, commonly 0..63 | 0 (= 50 % in NVCP) | `p <= 50 → default`; else `default + (p-50)/50 × (max-default)` |
| NVAPI DVC (`Ex` path) | `min`..`max`, plus `default` | as reported | same formula, using reported default; below 50 % map towards `min` |
| ADLX saturation | `ADLX_IntRange{minValue,maxValue,step}` | value at first read (journal) | linear around the journalled default, rounded to `step` |
| IGCL 3×3 | `s` 0.75..1.25 (Intel sample clamp) | 1.0 | `s = 1 + (p-50)/50 × 0.25` |
| Gamma "Shadow boost" | gamma 1.0..0.6 | 1.0 | not vibrance: shown as a separate slider |

**Step 2 — classify each display.** From the CCD path for each active display, take the adapter's PnP path (`DISPLAYCONFIG_ADAPTER_NAME.adapterDevicePath`) and read the `VEN_xxxx` part: `10DE` NVIDIA, `1002` AMD, `8086` Intel. Read Advanced Color state (`DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO`, type 9). Both calls are in [[Windows Display Settings Cookbook]].

**Step 3 — apply with journal, idempotence and read-back.**

Not run — check before use.
```csharp
public enum GpuVendor { Unknown, Nvidia, Amd, Intel }

public sealed record DisplayTarget(string DevicePath, string GdiName, GpuVendor Vendor, bool AdvancedColorOn, string FriendlyName);

public sealed record ApplyResult(string DevicePath, string Status, string? Reason = null);

public sealed class VibrancePass
{
    private readonly IReadOnlyDictionary<GpuVendor, IColorBackend> _backends;   // from GpuVendor Wrapper Design
    private readonly IStateJournal _journal;

    public VibrancePass(IReadOnlyDictionary<GpuVendor, IColorBackend> backends, IStateJournal journal)
        => (_backends, _journal) = (backends, journal);

    public static GpuVendor VendorFromAdapterPath(string adapterDevicePath)
    {
        // e.g. \\?\PCI#VEN_10DE&DEV_2684&SUBSYS_...  -> NVIDIA
        int i = adapterDevicePath.IndexOf("VEN_", StringComparison.OrdinalIgnoreCase);
        if (i < 0 || i + 8 > adapterDevicePath.Length) return GpuVendor.Unknown;
        return adapterDevicePath.Substring(i + 4, 4).ToUpperInvariant() switch
        {
            "10DE" => GpuVendor.Nvidia, "1002" => GpuVendor.Amd, "8086" => GpuVendor.Intel, _ => GpuVendor.Unknown
        };
    }

    public IReadOnlyList<ApplyResult> Apply(IEnumerable<DisplayTarget> displays, int uiPercent, int? hdrUiPercent)
    {
        var results = new List<ApplyResult>();
        foreach (var d in displays)
        {
            // HDR / Advanced Color: only vendor routes, and only if the profile has an explicit HDR value.
            int? wanted = d.AdvancedColorOn ? hdrUiPercent : uiPercent;
            if (wanted is null) { results.Add(new(d.DevicePath, "Skipped", "HDR on and profile has no HDR value")); continue; }

            if (!_backends.TryGetValue(d.Vendor, out var backend) || !backend.TryAttach(d.ToIdentity(), out var why))
            { results.Add(new(d.DevicePath, "Unsupported", d.Vendor == GpuVendor.Unknown ? "Unknown GPU vendor" : why)); continue; }

            var current = backend.Read(d.ToIdentity());
            string key = $"vib:{d.DevicePath}";
            if (!_journal.Contains(key)) _journal.RecordAndFlush(key, current);           // journal BEFORE the first write

            var target = backend.FromUiPercent(d.ToIdentity(), wanted.Value);
            if (target == current) { results.Add(new(d.DevicePath, "Applied")); continue; } // idempotent: no driver call

            backend.Write(d.ToIdentity(), target);
            var back = backend.Read(d.ToIdentity());
            results.Add(back == target
                ? new(d.DevicePath, "Applied")
                : new(d.DevicePath, "Overwritten", "Driver reported a different value after writing"));
        }
        return results;
    }
}
```

**Step 4 — what the user sees.** The tray flyout lists one chip per display: "LG 27GP850 — Applied 80 %", "Samsung TV — Skipped (HDR on, no HDR value) · Add HDR value", "Dell U2723 (AMD) — Applied 80 %". Never a silent no-op.

**Step 5 — restore.** On game exit, for each `vib:` journal entry write the saved `ColorState` back through the same backend, read back, then remove the entry. If the display is gone, keep the entry until it returns.

**Step 6 — verify by eye and by numbers.** Colour-bars image before/after on each display; NVIDIA Control Panel's Digital Vibrance slider should show the mapped value (e.g. 80 %); Adrenalin's Saturation slider should move; after exit both return to their original positions.

## Pitfalls
- **Assuming a legacy DVC default.** The DVC legacy struct has no default field; assume 0 (as vibranceGUI does) only for the legacy path. Fix: prefer `GetDVCInfoEx`, read `Default` at runtime.
- **Releasing ADLX in the wrong order.** ADLX interfaces must be released before `Terminate()`, which is why the sample keeps the helper global. Fix: null every smart pointer, then terminate.
- **Searching for "OPERATION" in IGCL.** IGCL's operation enum is spelled `OPERTAION`; autocomplete won't find "OPERATION".
- **Trusting `SetDeviceGammaRamp`'s return value.** Gamma ramps above the identity curve in the shadows can trip the "unreadable screen" heuristic and be ignored silently. Fix: read back (the `WriteVerified` code above).
- **Hard-coding 0–63.** Newer drivers or the `Ex` path may report a different range. Fix: always use runtime min/max/default and a percent mapping.
- **Writing in a loop when another tool also writes.** Two apps ping-pong the same value forever. Fix: detect "changed but not by me", show a status, and re-apply at most once per focus change.
- **Using the game's monitor index instead of identity.** `\\.\DISPLAY2` can become `DISPLAY3` after a replug. Fix: key by device path; resolve the GDI name at apply time ([[Windows Display Settings Cookbook]] Recipe 5).
- **Forgetting the user's calibration.** A gamma write erases a calibrated VCGT curve. Fix: read and journal the ramp first; restore on exit; offer "calibration-safe mode" that never touches the LUT.
- **Promising vibrance on laptops.** On most Optimus/hybrid laptops the panel is on the iGPU. Fix: report "panel driven by integrated GPU" and route to IGCL/ADLX.

## Quick reference

| Vendor | Library / DLL | Read | Write | Range | Change events |
|---|---|---|---|---|---|
| NVIDIA | `nvapi64.dll` via `nvapi_QueryInterface(id)` | `NvAPI_GetDVCInfoEx` `0x0E45002D` (fallback `NvAPI_GetDVCInfo` `0x4085DE45`) | `NvAPI_SetDVCLevelEx` `0x4A82C2B1` (fallback `NvAPI_SetDVCLevel` `0x172409B4`) | Runtime min/max; legacy 0–63, default 0 | None: poll every 2–5 s |
| NVIDIA hue | same | `NvAPI_GetHUEInfo` `0x95B64341` | `NvAPI_SetHUEAngle` `0x0F5A0F22C` | 0–359 (assumed) | None |
| AMD | ADLX runtime in the driver (`amdadlx64.dll`, **unverified name**) | `IADLXDisplayCustomColor::GetSaturation` | `SetSaturation` | `GetSaturationRange` → `ADLX_IntRange{minValue,maxValue,step}` | `IADLXDisplayChangedHandling` |
| Intel | `ControlLib.dll` in the driver | `ctlPixelTransformationGetConfig` (no 3D LUT read-back) | `ctlPixelTransformationSetConfig` (3×3 matrix block, `SET_CUSTOM`) | Sample clamps 0.75–1.25 | Not seen |
| Any (GDI) | `gdi32.dll` | `GetDeviceGammaRamp` | `SetDeviceGammaRamp` | 3 × 256 `WORD` | None; reset on display events |
| Any (ICC) | `mscms.dll` | `ColorProfileGetDisplayDefault` | `ColorProfileAddDisplayAssociation` / `SetDisplayDefaultAssociation` | n/a | None |
| Monitor | `dxva2.dll` | `GetMonitorBrightness`, `GetVCPFeatureAndVCPFeatureReply` | `SetMonitorBrightness`, `SetVCPFeature` | Per monitor | None |

**Status codes you'll see first**

| Code | Meaning | What to do |
|---|---|---|
| NVAPI `-6` `NVAPI_NVIDIA_DEVICE_NOT_FOUND` | No NVIDIA GPU drives this display | Route to the next backend |
| NVAPI `-7` `END_ENUMERATION` | Normal end of a display loop | Stop enumerating |
| NVAPI `-8` `INVALID_HANDLE` | Handle stale after hot-plug | Re-enumerate once |
| NVAPI `-9` `INCOMPATIBLE_STRUCT_VERSION` | Wrong `Version` word | Fall back from `Ex` to legacy |
| NVAPI `-104` `NOT_SUPPORTED` | DVC unavailable (laptop, remote) | Mark unsupported with a reason |
| `ADLX_NOT_SUPPORTED` | Display has no custom colour | Mark unsupported |
| `ADLX_GPU_INACTIVE` / init failure | Driver restarting or no AMD GPU | Back off 5 s, retry |
| `SetDeviceGammaRamp` TRUE but read-back differs | OS heuristic rejected the ramp | Use a milder curve or report unsupported |

(NVAPI numbers from memory of `nvapi_lite_common.h`; ADLX names from the SDK headers — numeric values **unverified**.)

## FAQ

**Is changing vibrance through NVAPI, ADLX or IGCL safe with anti-cheat?** These calls go to the GPU driver, not to the game, and are the same calls the vendors' control panels and vibranceGUI make. There is no first-party certification from anti-cheat vendors, so follow [[Anti-Cheat Compatibility Checklist]] and never claim "guaranteed safe".

**Why does NVIDIA Control Panel show 50 % when my code reads level 0?** NVCP maps DVC level 0 (driver default) to 50 % and the maximum (commonly 63) to 100 %. Show users the NVCP-style percentage so the numbers match what they already know.

**Can I get vibrance on an NVIDIA laptop?** Usually not on the internal panel, because on Optimus/hybrid laptops the panel is driven by the Intel or AMD iGPU. Route it to IGCL or ADLX, or report "panel driven by integrated GPU"; external monitors wired to the dGPU often do work ([[Intel Arc Colour Control with IGCL]]).

**Does vibrance work with HDR on?** It's driver-dependent and looks different, because HDR content is composed in linear scRGB. Store a separate HDR value, default it to "don't change", and never use gamma ramps in HDR ([[HDR, Monitors and Multi-Monitor]]).

**Why did my setting revert by itself?** A display event (resolution change, hot-plug, sleep, driver update) or another app (NVIDIA App, Adrenalin, Intel's app, f.lux) wrote over it. Re-apply on those events and show "overwritten" rather than writing in a loop.

**Can I use the gamma ramp as "vibrance" on unsupported GPUs?** No: a gamma ramp is a per-channel curve and cannot change saturation. Label it "Shadow boost", keep it separate, and restore the user's calibration curve afterwards.

**Is it OK to depend on NvAPIWrapper.Net in a paid app?** LGPL-3.0 generally allows dynamic linking from closed-source apps if you credit it and publish changes to the library itself (not legal advice). The pure C# function-ID route in [[GPU Vendor Wrapper Design]] avoids the dependency.

**Should per-game colour use ICC profiles?** Not for alt-tab switching: associations take around a second and interact with Advanced Color. ICC is for calibration and for a slow "game opened / game closed" switch at most.

**What's the cheapest way to support multi-monitor correctly?** Key everything by the monitor device path, resolve `\\.\DISPLAYn` at apply time, and pick the backend per display ([[Windows Display Settings Cookbook]] Recipe 5).

## Unverified / changes fast
- The UI-percent mapping table in the worked example (the NVCP 50 % convention is widely reported; the ADLX default saturation value is read at runtime, not assumed).
- NVAPI DVC is a **private** interface; IDs and struct versions could change in any driver branch. Last checked against NvAPIWrapper's source, not NVIDIA documentation.
- The export name `nvapi_QueryInterface` (community-standard, undocumented).
- Whether the NVIDIA App will absorb the Control Panel's Digital Vibrance slider: the NVIDIA App page (checked 2026-11) lists RTX Dynamic Vibrance and RTX HDR filters but does not mention classic Digital Vibrance.
- ADLX runtime DLL name and numeric `ADLX_RESULT` values.
- ICC enum numeric values in the P/Invoke above.
- 24H2+ ACM behaviour with non-MHC2 profiles (community reports only).
- How vendor vibrance looks under ACM or HDR (driver-dependent; test per GPU).

## Key takeaways
- Use the **vendor driver API** for real vibrance and saturation: NVAPI DVC, ADLX `IADLXDisplayCustomColor`, or the IGCL 3×3 matrix block. Gamma ramps only fake it.
- NVAPI DVC is undocumented but stable in practice; IGCL saturation is now confirmed by Intel's own sample.
- Always **read and save the original value before writing**, write only when it differs, and restore it on exit.
- Map a window to a display by device name (`\\.\DISPLAYn`) and pass that to the vendor API. This is how vibranceGUI handles multi-monitor setups.
- Expect drivers, vendor apps (NVIDIA App, Adrenalin) and display events to overwrite your setting. Listen for changes and re-apply.

## Feature ideas to reuse
- A per-display "current vs target" status chip showing applied, overwritten or unsupported.
- An "Overwritten by another app, re-apply?" toast, driven by ADLX change events or polling for NVIDIA.
- Hue and colour-temperature sliders next to vibrance, since ADLX and NVAPI wrappers expose them for free.
- A "Shadow boost" gamma fallback mode for unsupported GPUs, clearly labelled as different from vibrance.
- An ICC "calibration safe" toggle that restores the user's profile when a game closes.
- Intel "per-hue saturation" (3D LUT) as a premium feature nobody else offers: boost reds and greens only.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — vibranceGUI (no licence: read to learn, never copy), NVIDIA/nvapi public headers, nvidiaProfileInspector (driver profile access), vibrantLinux and gamescope for the Linux equivalents.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `CreateDC`, struct marshalling, CCD calls used here.
- [[Template - WPF Tray Utility]] — the host app the backends plug into.
- AMD ADLX SDK and samples (primary): https://github.com/GPUOpen-LibrariesAndSDKs/ADLX and manual https://gpuopen.com/manuals/adlx/adlx-index/
- Intel IGCL (primary): https://github.com/intel/drivers.gpu.control-library
- NVIDIA NVAPI public headers (primary; DVC is not in them): https://github.com/NVIDIA/nvapi
- Microsoft Learn, `SetDeviceGammaRamp`: https://learn.microsoft.com/en-us/windows/win32/api/wingdi/nf-wingdi-setdevicegammaramp
- Microsoft Learn, Advanced Color ICC profiles: https://learn.microsoft.com/windows/win32/wcs/advanced-color-icc-profiles

## Sources
Checked 2026-11 unless noted:
- https://learn.microsoft.com/en-us/windows/win32/wcs/display-calibration-mhc — MHC2 private tag and hardware calibration pipeline
- https://learn.microsoft.com/windows/win32/wcs/advanced-color-icc-profiles — STANDARD vs EXTENDED subtypes, ICC APIs return sRGB under Advanced Color, EDID fallback
- https://devblogs.microsoft.com/directx/auto-color-management — ACM on SDR displays (October 2022)
- https://www.nvidia.com/en-us/software/nvidia-app/ — RTX Dynamic Vibrance / RTX HDR Freestyle filters, no mention of classic DVC
- https://github.com/GPUOpen-LibrariesAndSDKs/ADLX — bindings (C, C++, C#, Java, Python), MCP servers
- https://github.com/intel/drivers.gpu.control-library — IGCL 1.0 headers; performance/telemetry APIs 64-bit only
- https://www.dpreview.com/forums/post/68090162 — 24H2 profiling complaints (community)
Earlier research (2026-11, first pass):
- https://github.com/juv/vibranceGUI
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/AMD/AmdDynamicVibranceProxy.cs
- https://github.com/falahati/NvAPIWrapper
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Native/Helpers/FunctionId.cs
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Native/Delegates/Display.cs
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Display/DVCInformation.cs
- https://github.com/jNizM/NVIDIA_NvAPI
- https://docs.nvidia.com/nvapi/nvapi_8h.html
- https://raw.githubusercontent.com/NVIDIA/nvapi/main/nvapi.h
- https://www.nvidia.com/en-us/software/nvidia-app/
- https://gpuopen.com/adlx/
- https://gpuopen.com/manuals/adlx/adlx-index/
- https://github.com/GPUOpen-LibrariesAndSDKs/ADLX
- https://raw.githubusercontent.com/GPUOpen-LibrariesAndSDKs/ADLX/main/Samples/CPP/Display/DisplayCustomColor/mainDisplayCustomColor.cpp
- https://github.com/GPUOpen-LibrariesAndSDKs/ADLX/tree/main/Samples/csharp
- https://github.com/intel/drivers.gpu.control-library
- https://intel.github.io/drivers.gpu.control-library/
- https://raw.githubusercontent.com/intel/drivers.gpu.control-library/master/Samples/Color_Samples/Color_Sample_App.cpp
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/nf-wingdi-setdevicegammaramp
- https://learn.microsoft.com/en-us/windows/win32/api/icm/nf-icm-colorprofileadddisplayassociation

## Related
- [[GPU Vendor Wrapper Design]] — backends, router, error mapping
- [[Intel Arc Colour Control with IGCL]] — Intel deep dive
- [[HDR, Monitors and Multi-Monitor]] — HDR state, identity, multi-monitor rules
- [[DDC-CI Monitor Control from CSharp]] — monitor-side brightness, contrast, gains
- [[Windows Display Settings Cookbook]] — QueryDisplayConfig, HDR toggle, SDR white level
- [[Blueprint - Build a Display Colour Utility]] and [[Project Walkthrough - Gaming Tray Utility]]
- [[Anti-Cheat Compatibility Checklist]] — why driver-level colour is the safe route
- [[Native Interop - P-Invoke, C++ and Native AOT]] — marshalling background
- [[Linux and Steam Deck Display and Colour Control]] — the Linux/Gamescope equivalents of these routes
